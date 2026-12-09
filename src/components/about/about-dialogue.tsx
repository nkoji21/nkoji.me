"use client";

import Image from "next/image";
import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Topic, TopicPanel } from "@/lib/about/dialogue";
import { playTypeSound } from "@/lib/sound";

export type Line = {
  text: string;
  /** 折り返してよい切れ目。BudouX を送らないよう、サーバーで分けておく */
  phrases: string[];
  card?: number;
};

export type DialogueTopic = Omit<Topic, "lines"> & { lines: Line[] };

type Props = {
  opening: Line[];
  returning: Line[];
  prompt: Line;
  afterTopic: Line;
  more: { choice: string; reply: Line };
  topics: DialogueTopic[];
  panels: Record<Exclude<TopicPanel, "none">, ReactNode>;
  summary: ReactNode;
};

const VISITED_KEY = "nkoji:about-visited";

/* 写真が円で開き（0.4s から 1.3s）、8 割ほど開いたところで吹き出しを出し、出きってから話す */
const IRIS_DELAY = "0.4s";
const BUBBLE_DELAY = "1.2s";
const START_MS = 1700;
const LEAVE_MS = 250;
/** 写真の高さが変わりきるまで（--duration-slow） */
const STAGE_MS = 600;
/** 会話に戻ったとき、吹き出し → カード → 返事の順に出す */
const RETURN_DEAL_DELAY = "0.35s";
const RETURN_CHOICES_DELAY_MS = 500;
const ENTER_MS = 1600;
const CHOICES_LEAVE_MS = 180;
/** 吹き出しが縮みきるまで文字を送らない。縮みながら送ると、読んでいる文が下へずれる */
const SETTLE_MS = 500;
/** 浮かび上がりきるまで選択肢を触らせない。透明なうちにホバー音が鳴ったり、Tab で選べたりする */
const CHOICES_READY_MS = 600;
/** 最初に勧める話題の数。残りは「ほかのことも聞いていい？」で付け足す */
const SUGGESTED = 2;

const CHAR_MS = 34;
const COMMA_MS = 140;
const STOP_MS = 280;
const COMMA = new Set([..."、，,"]);
const STOP = new Set([..."。！？!?…"]);
/** 記号や空白で鳴ると、話し声に聞こえない */
const SILENT = new Set([..."、。，．,.！？!?…〜ー ・「」（）"]);

function waitAfter(char: string | undefined) {
  if (!char) return CHAR_MS;
  if (STOP.has(char)) return STOP_MS;
  if (COMMA.has(char)) return COMMA_MS;
  return CHAR_MS;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** 中身の高さ。外枠の height に渡すと、height: auto では動かない伸び縮みを transition で追える */
function useContentHeight<T extends HTMLElement>() {
  const [height, setHeight] = useState<number>();
  // callback ref にして、作り直された要素（会話に戻ったときの吹き出し）も見張り直す
  const ref = useCallback((element: T | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize[0]?.blockSize ?? element.offsetHeight);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, height] as const;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    () => false,
  );
}

/** まだ出していない文字も透明で置いておく。出した分だけで組むと、折り返し位置が毎回変わる */
function TypedLine({ phrases, count }: { phrases: string[]; count: number }) {
  let rest = count;
  return (
    <span className="break-keep wrap-anywhere">
      {phrases.map((phrase, i) => {
        const chars = Array.from(phrase);
        const shown = Math.max(0, Math.min(rest, chars.length));
        rest -= chars.length;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: 同じ文節が 2 回出ることがあり、並びは変わらない
          <Fragment key={i}>
            {i > 0 ? <wbr /> : null}
            {chars.slice(0, shown).join("")}
            {shown < chars.length ? (
              <span className="opacity-0">{chars.slice(shown).join("")}</span>
            ) : null}
          </Fragment>
        );
      })}
    </span>
  );
}

const REPLY =
  "min-h-11 rounded-2xl rounded-br-sm px-4 font-bold text-sm transition-[background-color,scale,opacity] duration-(--duration-fast) ease-out active:scale-97 lg:min-h-9";

function Expanding({ children }: { children: ReactNode }) {
  const [ref, height] = useContentHeight<HTMLDivElement>();
  return (
    <div
      style={{ height }}
      // フォーカスの線が切れないよう、左右と下に余白を持たせる
      className="-mx-1 overflow-clip px-1 transition-[height] duration-(--duration-slow) ease-in-out"
    >
      <div ref={ref} className="pb-1">
        {children}
      </div>
    </div>
  );
}

export function AboutDialogue({
  opening,
  returning,
  prompt,
  afterTopic,
  more,
  topics,
  panels,
  summary,
}: Props) {
  const reducedMotion = usePrefersReducedMotion();

  const [lines, setLines] = useState<Line[]>([]);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [panel, setPanel] = useState<TopicPanel>("none");
  /*
   * 会話と一覧の切り替えは、同時に動くものを 1 つにするため 3 段に分ける。
   * 出ていく側を消す（isLeaving）→ 何も出さずに写真の高さを変える（view が null）→ 入ってくる側を出す
   */
  const [view, setView] = useState<"talk" | "summary" | null>("talk");
  const [stage, setStage] = useState<"tall" | "band">("tall");
  /** 会話に戻った直後。副作用からも読むので ref でも持つ */
  const [isEntering, setIsEntering] = useState(false);
  const enteringRef = useRef(false);
  /** 0 のうちは、ラベルを入ってくる動きで出さない。1 以上で会話が出ていれば、一覧から戻ってきたあと */
  const [switches, setSwitches] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isChoiceLeaving, setIsChoiceLeaving] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [areChoicesReady, setAreChoicesReady] = useState(false);
  const [bodyRef, bodyHeight] = useContentHeight<HTMLDivElement>();
  const [repliesRef, repliesHeight] = useContentHeight<HTMLDivElement>();
  /** 聞いた話題。画面には出さず、まだ聞いていない話題を先に勧めるのにだけ使う */
  const [heard, setHeard] = useState<ReadonlySet<string>>(new Set());
  const [isExpanded, setIsExpanded] = useState(false);
  const focusAddedRef = useRef(false);
  const [isAdding, setIsAdding] = useState(false);
  /** 「もちろん！」を言い終えるのを待っている */
  const [isAskingMore, setIsAskingMore] = useState(false);
  /** 同じ話題を選び直しても、カードの動きをやり直すための番号 */
  const [round, setRound] = useState(0);

  const boxRef = useRef<HTMLButtonElement>(null);
  const choicesRef = useRef<HTMLUListElement>(null);

  // 開発時は副作用が 2 回走り、2 回目は自分が立てた印を読んでしまうので 1 回だけ
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const visited = localStorage.getItem(VISITED_KEY) === "1";
    localStorage.setItem(VISITED_KEY, "1");
    // フックの値はハイドレーション直後だとまだサーバーの false なので、直接読む
    setTimeout(
      () => setLines([...(visited ? returning : opening), prompt]),
      prefersReducedMotion() ? 0 : START_MS,
    );
  }, [opening, returning, prompt]);

  const line = lines[index];
  const length = line ? Array.from(line.text).length : 0;
  const isTyping = typed < length;
  const isLast = index === lines.length - 1;
  // 「もちろん！」を言っている間も、選択肢は出したままにする（付け足すだけなので）
  const showChoices =
    line !== undefined && isLast && (!isTyping || line === more.reply);

  useEffect(() => {
    // 会話が見えていない間は止める。止めないと見えない文字送りの音が鳴り続ける
    if (!line || typed >= length || isSettling || view !== "talk" || isLeaving)
      return;
    if (reducedMotion) {
      setTyped(length);
      return;
    }
    const chars = Array.from(line.text);
    const timer = setTimeout(
      () => {
        const next = chars[typed];
        if (!SILENT.has(next) && typed % 2 === 0) playTypeSound();
        setTyped(typed + 1);
      },
      waitAfter(chars[typed - 1]),
    );
    return () => clearTimeout(timer);
  }, [line, typed, length, reducedMotion, isSettling, view, isLeaving]);

  useEffect(() => {
    if (!showChoices || view !== "talk") {
      setAreChoicesReady(false);
      return;
    }
    const timer = setTimeout(
      () => setAreChoicesReady(true),
      reducedMotion
        ? 0
        : CHOICES_READY_MS +
            (enteringRef.current ? RETURN_CHOICES_DELAY_MS : 0),
    );
    return () => clearTimeout(timer);
  }, [showChoices, view, reducedMotion]);

  // 「もちろん！」を言い終えて、ひと呼吸おいてから残りの話題を付け足す
  useEffect(() => {
    if (!isAskingMore || line !== more.reply || isTyping) return;
    const timer = setTimeout(
      () => {
        setIsAskingMore(false);
        setIsExpanded(true);
        setIsAdding(true);
        setTimeout(
          () => setIsAdding(false),
          reducedMotion ? 0 : CHOICES_READY_MS,
        );
      },
      reducedMotion ? 0 : 200,
    );
    return () => clearTimeout(timer);
  }, [isAskingMore, line, more.reply, isTyping, reducedMotion]);

  // キーボードで「ほかのことも」を押した人は、押したボタンが消えるので、増えた最初の選択肢へ移す
  useEffect(() => {
    if (isAdding || !focusAddedRef.current) return;
    focusAddedRef.current = false;
    choicesRef.current
      ?.querySelector<HTMLButtonElement>("[data-added]")
      ?.focus({ preventScroll: true });
  }, [isAdding]);

  // キーボードで会話を進めていた人は、選択肢が出そろったらそこへ移す
  useEffect(() => {
    if (!areChoicesReady) return;
    if (document.activeElement === boxRef.current) {
      // 切り抜いている吹き出しの中をスクロールさせない
      choicesRef.current
        ?.querySelector("button")
        ?.focus({ preventScroll: true });
    }
  }, [areChoicesReady]);

  function advance() {
    if (!line) return;
    if (isTyping) {
      setTyped(length);
      return;
    }
    if (!isLast) {
      setIndex(index + 1);
      setTyped(0);
    }
  }

  const pinned = topics.filter((topic) => topic.pinned);
  const others = topics.filter((topic) => !topic.pinned);
  const ordered = [
    ...others.filter((topic) => !heard.has(topic.id)),
    ...others.filter((topic) => heard.has(topic.id)),
  ];
  // 残りは「ほかのことも」の場所に付け足す。上の選択肢は動かず、話してみたい はいつも最後
  const first = ordered.slice(0, SUGGESTED);
  const added = ordered.slice(SUGGESTED);
  const hasMore = added.length > 0;

  function choose(topic: DialogueTopic, fromKeyboard: boolean) {
    if (isChoiceLeaving) return;
    setHeard(new Set(heard).add(topic.id));
    // キーボードの人は押した選択肢が消えるので、Enter で続きを進められる吹き出しへ移す
    if (fromKeyboard) boxRef.current?.focus({ preventScroll: true });
    // 選択肢と前のカードを消す → 吹き出しを新しい文の大きさまで縮める → 文字を送り、カードを出す
    setIsChoiceLeaving(true);
    setTimeout(() => {
      setIsChoiceLeaving(false);
      setIsExpanded(false);
      setIsAskingMore(false);
      setPanel("none");
      setLines([...topic.lines, afterTopic]);
      setIndex(0);
      setTyped(0);
      setIsSettling(true);
      setTimeout(() => {
        setIsSettling(false);
        setPanel(topic.panel);
        setRound((current) => current + 1);
      }, SETTLE_MS);
    }, CHOICES_LEAVE_MS);
  }

  function askMore(fromKeyboard: boolean) {
    focusAddedRef.current = fromKeyboard;
    setIsAskingMore(true);
    setLines([more.reply]);
    setIndex(0);
    setTyped(0);
  }

  function toggleView() {
    if (isLeaving || view === null) return;
    const next = view === "talk" ? "summary" : "talk";
    // スマホは写真の高さが変わらないので、2 段目を待たない
    const resizes = window.matchMedia("(min-width: 48rem)").matches;
    setIsLeaving(true);
    setTimeout(() => {
      setIsLeaving(false);
      setView(null);
      setStage(next === "summary" ? "band" : "tall");
      setSwitches((count) => count + 1);
      if (next === "talk") {
        // 一覧を読み進めていても、会話の頭に戻す
        window.scrollTo({
          top: 0,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
      setTimeout(
        () => {
          if (next === "talk") {
            setIsEntering(true);
            enteringRef.current = true;
            setTimeout(() => {
              setIsEntering(false);
              enteringRef.current = false;
            }, ENTER_MS);
          }
          setView(next);
        },
        resizes && !reducedMotion ? STAGE_MS : 0,
      );
    }, LEAVE_MS);
  }

  function moveFocus(event: KeyboardEvent<HTMLUListElement>) {
    const step =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? -1
          : 0;
    if (!step) return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button"),
    );
    const current = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const next = buttons[(current + step + buttons.length) % buttons.length];
    next?.focus();
    event.preventDefault();
  }

  const topicButton = (topic: DialogueTopic, isAdded = false) => (
    <button
      type="button"
      data-hover-sound
      data-added={isAdded ? "" : undefined}
      // キーボードで押されたクリックは detail が 0
      onClick={(event) => choose(topic, event.detail === 0)}
      className={`${REPLY} bg-accent text-on-accent hover:bg-accent-hover`}
    >
      {topic.choice}
    </button>
  );

  return (
    <>
      <div className="w-full md:mx-auto md:max-w-300 md:px-5">
        <div className="relative">
          {/*
           * タブレットより広い画面では、比率ではなく高さで決める（比率どうしは補間できない）。
           * 横幅は min(100vw, 75rem) から左右の余白 2.5rem を引いたもの
           */}
          <div
            style={{ "--iris-delay": IRIS_DELAY } as CSSProperties}
            className={`relative aspect-[25/16] w-full overflow-hidden bg-(--cyan-97) @container md:aspect-auto md:transition-[height,min-height] md:duration-(--duration-slow) md:ease-in-out ${
              stage === "tall"
                ? "md:h-[calc((min(100vw,75rem)_-_2.5rem)*9/16)] lg:h-[calc(100dvh_-_12.25rem)] lg:min-h-120"
                : // min-h を 0 と明示する。auto だと、戻るときに 480px へ一気に跳ぶ
                  "md:h-[calc((min(100vw,75rem)_-_2.5rem)*11/30)] md:min-h-0"
            } ${
              // 円の中心はアバターの顔。単位 × 24 で、中心から最も遠い隅まで届く
              "[--iris-unit:4.7cqw] [--iris-x:50%] [--iris-y:50%] md:[--iris-x:66%]"
            }`}
          >
            <div className="anim-iris absolute inset-0">
              <Image
                src="/about/vrchat.webp"
                alt=""
                width={2560}
                height={1440}
                preload
                sizes="(min-width: 75rem) 72.5rem, (min-width: 48rem) 100vw, 152vw"
                className={[
                  // モバイルは横幅が狭く、そのまま cover すると顔が右に寄る。
                  // 画像の右寄り（横 34〜100%・縦 10〜85%）を切り出して顔を中央に置く。
                  // 幅 = 1 / 0.659、左 = -0.34 × 幅、上 = -0.1 × 画像の高さ ÷ 帯の高さ
                  "absolute top-[-13.3%] left-[-51.6%] h-auto w-[151.7%] max-w-none",
                  // 広い画面は高さに合わせて切るので、顔のある右寄りを残す
                  "md:inset-0 md:size-full md:object-cover lg:object-[70%_40%]",
                ].join(" ")}
              />
            </div>
            <span aria-hidden="true" className="anim-iris-ring" />
          </div>

          <button
            type="button"
            data-hover-sound
            onClick={toggleView}
            className={`absolute top-3 right-3 z-10 flex min-h-11 items-center rounded-full px-4 font-bold text-foreground-strong text-xs transition-[background-color,transform] duration-(--duration-fast) ease-out hover:bg-surface active:scale-97 md:top-4 md:right-4 lg:min-h-9 border border-line bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75`}
          >
            {/* 行き（まとめて読むへ）は左から右、帰りは右から左へ流れて入れ替わる */}
            <span
              key={stage}
              className={`block ${
                isLeaving
                  ? stage === "tall"
                    ? "anim-label-out-right"
                    : "anim-label-out-left"
                  : switches > 0
                    ? stage === "band"
                      ? "anim-label-in-from-left"
                      : "anim-label-in-from-right"
                    : ""
              }`}
            >
              {stage === "tall" ? "まとめて読む" : "会話にもどる"}
            </span>
          </button>

          {view === "talk" ? (
            // 広い画面では上の端を固定する。下の端だと、選択肢が増えた分だけ全部が押し上げられる。
            // 下から 24rem は選択肢を全部広げても収まる高さ、上の 7.5rem は手札の分
            <div
              style={
                isEntering
                  ? ({
                      "--deal-delay": RETURN_DEAL_DELAY,
                      "--choices-delay": `${RETURN_CHOICES_DELAY_MS}ms`,
                    } as CSSProperties)
                  : undefined
              }
              className={`relative mx-5 mt-8 mb-2 flex flex-col transition-[opacity,translate] duration-(--duration-base) ease-out md:mx-0 lg:absolute lg:top-[max(7.5rem,calc(100%_-_24rem))] lg:left-8 lg:m-0 lg:block lg:w-[min(34rem,48%)] ${isLeaving ? "translate-y-2 opacity-0" : ""}`}
            >
              {panel !== "none" ? (
                <div
                  key={`${panel}-${round}`}
                  data-card={line?.card ?? "none"}
                  data-fan={panel === "socials" ? undefined : ""}
                  className={`order-3 mt-3 flex flex-wrap gap-2 transition-opacity duration-(--duration-base) ease-out lg:absolute lg:bottom-full lg:mt-0 ${isChoiceLeaving ? "opacity-0" : ""} ${
                    // 選択肢が出ている間は、前の話題のカードを薄くする（押せるよう消さない）。
                    // 動かして沈めると、吹き出しの上端で切り抜く位置もずれる
                    showChoices && !isChoiceLeaving ? "lg:opacity-70" : ""
                  } ${
                    panel === "socials"
                      ? "lg:inset-x-6 lg:mb-3 lg:flex-nowrap lg:items-end lg:justify-end"
                      : "lg:right-14 lg:block lg:h-24 lg:w-100"
                  }`}
                >
                  {panels[panel]}
                </div>
              ) : null}

              <div
                className="anim-bubble-in relative z-10 order-1 rounded-3xl border border-line bg-surface origin-[50%_100%] lg:origin-[100%_30%]"
                style={
                  {
                    "--delay": switches > 0 ? "0.1s" : BUBBLE_DELAY,
                  } as CSSProperties
                }
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 right-[30%] size-5 rotate-45 border-line border-t border-l bg-surface lg:top-10 lg:-right-2.5 lg:border-l-0 lg:border-r"
                />
                <div
                  style={{ height: bodyHeight }}
                  className="overflow-clip rounded-3xl transition-[height] duration-(--duration-slow) ease-in-out"
                >
                  <div ref={bodyRef}>
                    <button
                      ref={boxRef}
                      type="button"
                      onClick={advance}
                      aria-label="会話を進める"
                      // 選んでいる間は進めるものがないので、Tab で選択肢へ直接行けるようにする
                      tabIndex={showChoices ? -1 : 0}
                      // 枠が切り抜くので、フォーカスの線は内側に引く
                      className="relative block min-h-28 w-full rounded-3xl px-6 pt-7 pb-6 text-left focus-visible:outline-offset-[-4px] md:text-lg"
                    >
                      <span
                        aria-hidden="true"
                        className="block text-foreground-strong leading-relaxed"
                      >
                        {line ? (
                          <TypedLine phrases={line.phrases} count={typed} />
                        ) : null}
                      </span>
                      {line && !isTyping && !isLast ? (
                        <span
                          aria-hidden="true"
                          className="anim-hop absolute right-6 bottom-4 block size-0 border-x-[6px] border-x-transparent border-t-[8px] border-t-accent"
                        />
                      ) : null}
                    </button>
                  </div>
                </div>

                {/* 読み上げには、送り終わりを待たずに文全体を渡す */}
                <p aria-live="polite" className="sr-only">
                  {line?.text}
                </p>
              </div>

              <div
                style={{ height: repliesHeight }}
                className="order-2 overflow-clip transition-[height] duration-(--duration-slow) ease-in-out"
              >
                <div ref={repliesRef}>
                  {showChoices ? (
                    <ul
                      key={round}
                      ref={choicesRef}
                      aria-label="聞きたいこと"
                      onKeyDown={moveFocus}
                      inert={isChoiceLeaving || !areChoicesReady}
                      className={`flex flex-col items-end gap-2 px-1 pt-3 pb-1 lg:gap-1.5 transition-opacity duration-(--duration-fast) ease-out ${isChoiceLeaving ? "opacity-0" : ""}`}
                    >
                      {first.map((topic, i) => (
                        <li
                          key={topic.id}
                          className="anim-choice-in"
                          style={{ "--i": i } as CSSProperties}
                        >
                          {topicButton(topic)}
                        </li>
                      ))}

                      {hasMore ? (
                        <li
                          className="anim-choice-in self-stretch"
                          style={{ "--i": first.length } as CSSProperties}
                        >
                          <Expanding>
                            {isExpanded ? (
                              <ul
                                aria-label="ほかの話題"
                                className="flex flex-col items-end gap-2 lg:gap-1.5"
                              >
                                {added.map((topic, i) => (
                                  <li
                                    key={topic.id}
                                    className="anim-choice-in"
                                    style={{ "--i": i } as CSSProperties}
                                    inert={isAdding}
                                  >
                                    {topicButton(topic, true)}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <div
                                className="flex justify-end"
                                inert={isAskingMore}
                              >
                                <button
                                  type="button"
                                  data-hover-sound
                                  onClick={(event) =>
                                    askMore(event.detail === 0)
                                  }
                                  className={`${REPLY} border border-accent bg-surface text-accent hover:bg-surface-hover ${isAskingMore ? "opacity-50" : ""}`}
                                >
                                  {more.choice}
                                </button>
                              </div>
                            )}
                          </Expanding>
                        </li>
                      ) : null}

                      {pinned.map((topic) => (
                        <li
                          key={topic.id}
                          className="anim-choice-in"
                          style={{ "--i": first.length + 1 } as CSSProperties}
                        >
                          {topicButton(topic)}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {view === "summary" ? (
        <div
          className={`transition-opacity duration-(--duration-base) ease-out ${isLeaving ? "opacity-0" : ""}`}
        >
          {summary}
        </div>
      ) : null}
    </>
  );
}
