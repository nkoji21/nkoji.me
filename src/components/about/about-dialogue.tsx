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
import type { TopicPanel } from "@/lib/about/dialogue";
import { playTypeSound } from "@/lib/sound";

/** 文と、折り返してよい切れ目で区切った文節。文節はサーバーで分けておく */
export type Line = {
  text: string;
  phrases: string[];
  /** この文の間、持ち上げて見せるカードの番号 */
  card?: number;
};

export type DialogueTopic = {
  id: string;
  choice: string;
  panel: TopicPanel;
  lines: Line[];
  pinned?: boolean;
};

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

/*
 * 入場の段取り。
 * 0.4s 待ってから、アバターの顔のあたりから写真が円で開く（1.3s）。
 * 円が 8 割ほど開いた 1.2s に吹き出しを出し、出きった 1.7s に話し始める
 */
const IRIS_DELAY = "0.4s";
const BUBBLE_DELAY = "1.2s";
const START_MS = 1700;
/** 出ていく側を消しきるまで。消えてから入れ替えると、ぱっと切り替わって見えない */
const LEAVE_MS = 250;
/** 写真の高さが、帯と画面いっぱいの間で変わりきるまで（--duration-slow） */
const STAGE_MS = 600;
/** 会話に戻ったとき、カードと返事を吹き出しより遅らせる時間 */
const RETURN_DEAL_DELAY = "0.35s";
const RETURN_CHOICES_DELAY_MS = 500;
/** 戻ってきた直後の段取りが終わるまで */
const ENTER_MS = 1600;
/** 選んだ選択肢が消えるまで */
const CHOICES_LEAVE_MS = 180;
/**
 * 話題を切り替えたあと、吹き出しが新しい文の大きさに縮みきるまで待つ。
 * 縮みながら文字を送ると、右へ読んでいる文が吹き出しの縁と一緒に下へずれて、目が忙しい
 */
const SETTLE_MS = 500;
/**
 * 選択肢が出てから、触れるようになるまで（吹き出しが伸びきるまで）。
 * 透明なうちから反応すると、見えない選択肢にカーソルが触れてホバー音が鳴ったり、
 * キーボードで見えないものを選べたりしてしまう
 */
const CHOICES_READY_MS = 600;
/** 最初に勧める話題の数。残りは「ほかのことも聞いていい？」で付け足す */
const SUGGESTED = 2;

/** 1 文字ごとの間。句読点のあとは、話すときの息つぎぶん長く待つ */
const CHAR_MS = 34;
const COMMA_MS = 140;
const STOP_MS = 280;
const COMMA = new Set([..."、，,"]);
const STOP = new Set([..."。！？!?…"]);
/** 音を鳴らさない文字。記号や空白のたびに鳴ると、話し声に聞こえない */
const SILENT = new Set([..."、。，．,.！？!?…〜ー ・「」（）"]);

function waitAfter(char: string | undefined) {
  if (!char) return CHAR_MS;
  if (STOP.has(char)) return STOP_MS;
  if (COMMA.has(char)) return COMMA_MS;
  return CHAR_MS;
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * 中身の高さを見張って返す。外枠の高さをこの値で決め、CSS の transition で追わせると、
 * 中身が変わったときに枠がふわっと伸び縮みする（height: auto のままだと動かない）
 */
function useContentHeight<T extends HTMLElement>() {
  const [height, setHeight] = useState<number>();
  // 要素が作り直されるたびに見張り直す（「まとめて読む」から戻ると吹き出しは作り直される）。
  // マウント時に一度だけ見張ると、外れた古い要素の高さ 0 を拾い続けてしまう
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
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * 文字送り中の文。まだ出していない文字も透明にして置いておく。
 * 出した分だけで組むと、1 文字ごとに折り返し位置が変わって行がガタつく
 */
function TypedLine({ phrases, count }: { phrases: string[]; count: number }) {
  let rest = count;
  return (
    <span className="break-keep wrap-anywhere">
      {phrases.map((phrase, i) => {
        const chars = Array.from(phrase);
        const shown = Math.max(0, Math.min(rest, chars.length));
        rest -= chars.length;
        return (
          // 同じ文節が 2 回出ることがあるので、順番を key にする
          // biome-ignore lint/suspicious/noArrayIndexKey: 並びは変わらない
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

/**
 * 中身が変わると、高さがなめらかに伸び縮みする入れ物。
 * 付け足した話題をここに開くと、下にあるものは滑るように下がり、上にあるものは動かない
 */
function Expanding({ children }: { children: ReactNode }) {
  const [ref, height] = useContentHeight<HTMLDivElement>();
  return (
    <div
      style={{ height }}
      // 中のボタンのフォーカスの線が切れないよう、左右と下に少し余白を持たせる
      className="-mx-1 overflow-clip px-1 transition-[height] duration-(--duration-slow) ease-in-out"
    >
      <div ref={ref} className="pb-1">
        {children}
      </div>
    </div>
  );
}

const FROST =
  "border border-line bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75";

/**
 * アバターが会話で自己紹介する。
 * ノベルゲームの形は手段で、目的は「気になったことを本人に聞いている」感覚にすること。
 */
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
  /**
   * 会話と一覧の切り替えは 3 段に分ける。同時に動くものを 1 つにするため。
   * 1. 出ていく側をフェードで消す（isLeaving）
   * 2. 何も出さずに、写真の高さだけを変える（view は null、stage が次の形）
   * 3. 写真が止まってから、入ってくる側を出す（view を次のものに）
   * 写真の高さが変わっている最中に出すと、一覧は縮む写真に引っぱられ、
   * 吹き出しは（写真の高さから位置を決めているので）伸びる写真と一緒に動いてしまう
   */
  const [view, setView] = useState<"talk" | "summary" | null>("talk");
  const [stage, setStage] = useState<"tall" | "band">("tall");
  /**
   * 「まとめて読む」から会話に戻ってきた直後。吹き出し → カード → 返事の順に出すため、
   * カードと返事に待ち時間を付ける。読むのは副作用からなので ref でも持つ
   */
  const [isEntering, setIsEntering] = useState(false);
  const enteringRef = useRef(false);
  /** 切り替えた回数。ページを開いた最初は、ラベルを入ってくる動きで出さない */
  const [switches, setSwitches] = useState(0);
  /** 表示を切り替える途中。出ていく側をフェードで消している */
  const [isLeaving, setIsLeaving] = useState(false);
  /** 一度「まとめて読む」から戻ったか。戻ったあとは吹き出しを待たせずに出す */
  const [hasReturned, setHasReturned] = useState(false);
  /** 選んだ選択肢を消している途中 */
  const [isChoiceLeaving, setIsChoiceLeaving] = useState(false);
  /** 吹き出しが新しい文の大きさへ縮んでいる途中。この間は文字を送らない */
  const [isSettling, setIsSettling] = useState(false);
  /** 選択肢が出そろい、触れてよくなったか */
  const [areChoicesReady, setAreChoicesReady] = useState(false);
  const [bodyRef, bodyHeight] = useContentHeight<HTMLDivElement>();
  const [repliesRef, repliesHeight] = useContentHeight<HTMLDivElement>();
  /** 聞いた話題。画面には出さず、まだ聞いていない話題を先に勧める並び順にだけ使う */
  const [heard, setHeard] = useState<ReadonlySet<string>>(new Set());
  /** 「ほかのことも聞いていい？」で、残りの話題も全部出したか */
  const [isExpanded, setIsExpanded] = useState(false);
  /** キーボードで「ほかのことも」を押した人のフォーカスを、増えた選択肢へ移す印 */
  const focusAddedRef = useRef(false);
  /** 付け足した選択肢が浮かび上がっている途中。その間は付け足した分だけ反応させない */
  const [isAdding, setIsAdding] = useState(false);
  /** 「ほかのことも聞いていい？」を押して、「もちろん！」を言い終えるのを待っている */
  const [isAskingMore, setIsAskingMore] = useState(false);
  /** 同じ話題を選び直したときも、カードが出る動きをやり直すための番号 */
  const [round, setRound] = useState(0);

  const boxRef = useRef<HTMLButtonElement>(null);
  const choicesRef = useRef<HTMLUListElement>(null);

  // 2 回目以降かどうかは localStorage でしか分からないので、マウント後に台本を決める。
  // 読むのは 1 回だけ。開発時は副作用が 2 回走り、2 回目は自分が立てた印を読んでしまう
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const visited = localStorage.getItem(VISITED_KEY) === "1";
    localStorage.setItem(VISITED_KEY, "1");
    // 幕が開いて吹き出しが出きってから話し始める。見えないうちに送っても読めない
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setTimeout(
      () => setLines([...(visited ? returning : opening), prompt]),
      reduce ? 0 : START_MS,
    );
  }, [opening, returning, prompt]);

  const line = lines[index];
  const length = line ? Array.from(line.text).length : 0;
  const isTyping = typed < length;
  const isLast = index === lines.length - 1;
  const isChoosing = line !== undefined && isLast && !isTyping;
  // 「もちろん！」を言っている間も、選択肢は出したままにする（付け足すだけなので）
  const showChoices =
    line !== undefined && isLast && (!isTyping || line === more.reply);

  // 文字送り
  useEffect(() => {
    // 会話が画面に出ていない間（一覧を読んでいる間や、切り替えで消えかけている間）は止める。
    // 止めないと、見えない文字送りの音が鳴り続け、戻ったときには文が言い終わっている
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

  // 選択肢が浮かび上がりきるまでは、マウスにもキーボードにも反応させない
  useEffect(() => {
    // 「まとめて読む」から戻ったときも、選択肢は浮かび上がり直すので数え直す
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

  // キーボードで「ほかのことも」を押した人は、押したものが消えるので、増えた最初の選択肢へ移す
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
      // 伸びきる前の吹き出しの中を、フォーカスのためにスクロールさせない
      choicesRef.current
        ?.querySelector("button")
        ?.focus({ preventScroll: true });
    }
  }, [areChoicesReady]);

  function advance() {
    if (!line) return;
    // 送っている途中なら、まずその文を出し切る
    if (isTyping) {
      setTyped(length);
      return;
    }
    if (!isLast) {
      setIndex(index + 1);
      setTyped(0);
    }
  }

  // 返事として見せるのは、勧める 2 つと、いつも残す話題（話してみたい）。
  // 「ほかのことも聞いていい？」を押すと、残りを下に付け足す（入れ替えない）
  const pinned = topics.filter((topic) => topic.pinned);
  const others = topics.filter((topic) => !topic.pinned);
  const ordered = [
    ...others.filter((topic) => !heard.has(topic.id)),
    ...others.filter((topic) => heard.has(topic.id)),
  ];
  // 並びは「勧める 2 つ → ほかのことも（付け足した話題が開く場所） → 話してみたい」。
  // 付け足しても上の選択肢は動かず、話してみたい は滑るように下がっていつも最後に残る
  const first = ordered.slice(0, SUGGESTED);
  const added = ordered.slice(SUGGESTED);
  const hasMore = added.length > 0;

  function choose(topic: DialogueTopic, fromKeyboard: boolean) {
    setHeard(new Set(heard).add(topic.id));
    respond([...topic.lines, afterTopic], topic.panel, fromKeyboard);
  }

  function askMore(fromKeyboard: boolean) {
    focusAddedRef.current = fromKeyboard;
    // 付け足すのは「もちろん！」を言い終えてから（下の副作用）
    setIsAskingMore(true);
    setLines([more.reply]);
    setIndex(0);
    setTyped(0);
  }

  function respond(
    next: Line[],
    nextPanel: TopicPanel | null,
    fromKeyboard: boolean,
  ) {
    if (isChoiceLeaving) return;
    // キーボードで選んだ人は、押した選択肢が消えるので吹き出しへフォーカスを移し、
    // Enter で続きを進められるようにする。マウスの人のフォーカスは動かさない
    if (fromKeyboard) boxRef.current?.focus({ preventScroll: true });
    // 一度に動くのは 1 つだけにする。
    // 1. 選択肢と前のカードをフェードで消す
    // 2. 文はまだ出さずに、吹き出しを新しい文の大きさまで縮める
    // 3. 縮みきってから文字を送り、新しいカードを出す
    setIsChoiceLeaving(true);
    setTimeout(() => {
      setIsChoiceLeaving(false);
      // 話題を選んだら、次はまた短い形（勧める 2 つ）から
      setIsExpanded(false);
      setIsAskingMore(false);
      if (nextPanel !== null) setPanel("none");
      setLines(next);
      setIndex(0);
      setTyped(0);
      setIsSettling(true);
      setTimeout(() => {
        setIsSettling(false);
        if (nextPanel !== null) {
          setPanel(nextPanel);
          setRound((current) => current + 1);
        }
      }, SETTLE_MS);
    }, CHOICES_LEAVE_MS);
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
      // 会話に戻るときは、一覧を読み進めていてもページの上に戻す
      if (next === "talk") {
        window.scrollTo({
          top: 0,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
      setTimeout(
        () => {
          if (next === "talk") {
            setHasReturned(true);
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

  // 選択肢は矢印キーでも移れるようにする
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

  return (
    <>
      <div className="w-full md:mx-auto md:max-w-300 md:px-5">
        <div className="relative">
          {/*
           * 写真の高さ。タブレットより広い画面では比率ではなく高さで決め、
           * 会話と一覧を切り替えたときに高さがゆっくり変わるようにする（比率どうしは補間できない）。
           * 高さの変化は ease-in-out。ease-settle は出だしで一気に進むので、伸び縮みが「ぽっ」と見える。
           * 横幅は min(100vw, 75rem) から左右の余白 2.5rem を引いたもの
           */}
          <div
            style={{ "--iris-delay": IRIS_DELAY } as CSSProperties}
            className={`relative aspect-[25/16] w-full overflow-hidden bg-(--cyan-97) @container md:aspect-auto md:transition-[height,min-height] md:duration-(--duration-slow) md:ease-in-out ${
              stage === "tall"
                ? "md:h-[calc((min(100vw,75rem)_-_2.5rem)*9/16)] lg:h-[calc(100dvh_-_12.25rem)] lg:min-h-120"
                : // 一覧を読むときは帯に戻し、すぐ下に本文が来るようにする
                  // 最小の高さも 0 と明示する。auto のままだと、戻るときに 480px へ一気に跳ぶ
                  "md:h-[calc((min(100vw,75rem)_-_2.5rem)*11/30)] md:min-h-0"
            } ${
              // 円の中心はアバターの顔。スマホは顔を中央に切り出しているので真ん中。
              // 単位は舞台の幅の 4.7%。倍率 24 で、中心から最も遠い隅まで届く
              "[--iris-unit:4.7cqw] [--iris-x:50%] [--iris-y:50%] md:[--iris-x:66%]"
            }`}
          >
            {/* 開く前は淡い水色（cyan/97）。写真の空に近いので、空が晴れていくように見える */}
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
                  // 広い画面は画面の高さに合わせて切るので、顔のある右寄りを残す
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
            className={`absolute top-3 right-3 z-10 flex min-h-11 items-center rounded-full px-4 font-bold text-foreground-strong text-xs transition-[background-color,transform] duration-(--duration-fast) ease-out hover:bg-surface active:scale-97 md:top-4 md:right-4 lg:min-h-9 ${FROST}`}
          >
            {/*
             * ラベルは、流れる向きに抜けて、同じ向きから入れ替わる。
             * 行き（まとめて読むへ）は左から右、帰りは右から左
             */}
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
            // 吹き出し。広い画面では写真左の空に重ね、狭い画面では写真の下に置く。
            // 広い画面では上の端を固定する。下に選択肢が出たり増えたりしても、吹き出しも
            // もとからある選択肢も動かない（下の端を固定すると、増えた分だけ全部が押し上げられる）。
            // 位置は、選択肢を全部広げても舞台に収まる高さ（下から 24rem）。上には手札の分の 7.5rem を空ける。
            // 縦の短い画面でも両方が収まるよう、広い画面の返事は 36px にしている（マウスで押すので十分な大きさ）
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
              {/* 話題の情報は、吹き出しの裏から顔を出すカードで見せる。狭い画面では写真を隠さないよう、吹き出しの下に並べる */}
              {panel !== "none" ? (
                <div
                  key={`${panel}-${round}`}
                  data-card={line?.card ?? "none"}
                  // Skills と所属は手札にする（広い画面だけ。CSS の [data-fan]）。SNS はアイコンを横に並べる
                  data-fan={panel === "socials" ? undefined : ""}
                  className={`order-3 mt-3 flex flex-wrap gap-2 transition-opacity duration-(--duration-base) ease-out lg:absolute lg:bottom-full lg:mt-0 ${isChoiceLeaving ? "opacity-0" : ""} ${
                    // 選択肢が出ている間は、前の話題のカードを薄くする。
                    // 上はえぬこじの話、下はあなたの返事、と主役を分ける（消さないので押せる）。
                    // 沈めはしない。入れ物ごと動かすと、吹き出しの上端で切り抜く位置もずれる
                    showChoices && !isChoiceLeaving ? "lg:opacity-70" : ""
                  } ${
                    panel === "socials"
                      ? "lg:inset-x-6 lg:mb-3 lg:flex-nowrap lg:items-end lg:justify-end"
                      : // カードの下半分ほどを吹き出しの裏に差し込む（深さは CSS の --tuck）
                        "lg:right-14 lg:block lg:h-24 lg:w-100"
                  }`}
                >
                  {panels[panel]}
                </div>
              ) : null}

              <div
                className="anim-bubble-in relative z-10 order-1 rounded-3xl border border-line bg-surface origin-[50%_100%] lg:origin-[100%_30%]"
                style={
                  {
                    "--delay": hasReturned ? "0.1s" : BUBBLE_DELAY,
                  } as CSSProperties
                }
              >
                {/* しっぽ。狭い画面では上の写真へ、広い画面では右のアバターへ向ける */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 right-[30%] size-5 rotate-45 border-line border-t border-l bg-surface lg:top-10 lg:-right-2.5 lg:border-l-0 lg:border-r"
                />
                {/* 文や選択肢が変わっても、枠はふわっと伸び縮みする */}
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
                      // 枠が中身を切り抜くので、フォーカスの線は内側に引く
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

              {/*
               * 選択肢は吹き出しの外に、あなたの返事として右寄せで並べる。
               * 並びの高さもなめらかに変え、吹き出しがゆっくり押し上げられるようにする
               */}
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
                          <button
                            type="button"
                            data-hover-sound
                            // キーボードで押されたクリックは detail が 0 になる
                            onClick={(event) =>
                              choose(topic, event.detail === 0)
                            }
                            className={`${REPLY} bg-accent text-on-accent hover:bg-accent-hover`}
                          >
                            {topic.choice}
                          </button>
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
                                    // 付け足した分だけを順に浮かべる
                                    className="anim-choice-in"
                                    style={{ "--i": i } as CSSProperties}
                                    inert={isAdding}
                                  >
                                    <button
                                      type="button"
                                      data-hover-sound
                                      data-added=""
                                      onClick={(event) =>
                                        choose(topic, event.detail === 0)
                                      }
                                      className={`${REPLY} bg-accent text-on-accent hover:bg-accent-hover`}
                                    >
                                      {topic.choice}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <div
                                className="flex justify-end"
                                // 押したあとは、付け足すまで薄くして残す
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
                          <button
                            type="button"
                            data-hover-sound
                            onClick={(event) =>
                              choose(topic, event.detail === 0)
                            }
                            className={`${REPLY} bg-accent text-on-accent hover:bg-accent-hover`}
                          >
                            {topic.choice}
                          </button>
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
