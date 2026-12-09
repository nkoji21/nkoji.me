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
  phrases: string[];
  card?: number;
};

export type DialogueTopic = Omit<Topic, "lines"> & { lines: Line[] };

type Props = {
  opening: Line[];
  returning: Line[];
  prompt: Line;
  afterTopic: Line;
  welcomeBack: { greeting: Line; resume: Line };
  allHeard: { thanks: Line; invite: Line };
  more: { choice: string; reply: Line };
  topics: DialogueTopic[];
  panels: Record<Exclude<TopicPanel, "none">, ReactNode>;
  summary: ReactNode;
};

const VISITED_KEY = "nkoji:about-visited";

const IRIS_DELAY = "0.4s";
const BUBBLE_DELAY = "1.2s";
const START_MS = 1700;
const LEAVE_MS = 250;
const STAGE_MS = 600;
const RETURN_TALK_MS = 400;
const RETURN_DEAL_DELAY = "0.35s";
const ENTER_MS = 1600;
const CHOICES_LEAVE_MS = 180;
const SETTLE_MS = 500;
const CHOICES_READY_MS = 600;
const SUGGESTED = 2;

const CHAR_MS = 34;
const COMMA_MS = 140;
const STOP_MS = 280;
const COMMA = new Set([..."、，,"]);
const STOP = new Set([..."。！？!?…"]);
const SILENT = new Set([..."、。，．,.！？!?…〜ー ・「」（）"]);

function joinLines(a: Line, b: Line): Line {
  return {
    text: a.text + b.text,
    phrases: [...a.phrases, ...b.phrases],
    card: b.card,
  };
}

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

function useContentHeight<T extends HTMLElement>() {
  const [height, setHeight] = useState<number>();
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
  welcomeBack,
  allHeard,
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
  const [view, setView] = useState<"talk" | "summary" | null>("talk");
  const [stage, setStage] = useState<"tall" | "band">("tall");
  const [isEntering, setIsEntering] = useState(false);
  const [switches, setSwitches] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isChoiceLeaving, setIsChoiceLeaving] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [areChoicesReady, setAreChoicesReady] = useState(false);
  const [bodyRef, bodyHeight] = useContentHeight<HTMLDivElement>();
  const [repliesRef, repliesHeight] = useContentHeight<HTMLDivElement>();
  const [heard, setHeard] = useState<ReadonlySet<string>>(new Set());
  const [isExpanded, setIsExpanded] = useState(false);
  const focusAddedRef = useRef(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isAskingMore, setIsAskingMore] = useState(false);
  const [round, setRound] = useState(0);

  const boxRef = useRef<HTMLButtonElement>(null);
  const choicesRef = useRef<HTMLUListElement>(null);

  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const visited = localStorage.getItem(VISITED_KEY) === "1";
    localStorage.setItem(VISITED_KEY, "1");
    setTimeout(
      () => setLines([...(visited ? returning : opening), prompt]),
      prefersReducedMotion() ? 0 : START_MS,
    );
  }, [opening, returning, prompt]);

  const line = lines[index];
  const length = line ? Array.from(line.text).length : 0;
  const isTyping = typed < length;
  const isLast = index === lines.length - 1;
  const showChoices =
    line !== undefined && isLast && (!isTyping || line === more.reply);

  useEffect(() => {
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
      reducedMotion ? 0 : CHOICES_READY_MS,
    );
    return () => clearTimeout(timer);
  }, [showChoices, view, reducedMotion]);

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

  useEffect(() => {
    if (isAdding || !focusAddedRef.current) return;
    focusAddedRef.current = false;
    choicesRef.current
      ?.querySelector<HTMLButtonElement>("[data-added]")
      ?.focus({ preventScroll: true });
  }, [isAdding]);

  useEffect(() => {
    if (!areChoicesReady) return;
    if (document.activeElement === boxRef.current) {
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
  const first = ordered.slice(0, SUGGESTED);
  const added = ordered.slice(SUGGESTED);
  const hasMore = added.length > 0;

  function choose(topic: DialogueTopic, fromKeyboard: boolean) {
    if (isChoiceLeaving) return;
    const nextHeard = new Set(heard).add(topic.id);
    setHeard(nextHeard);
    const hasHeardAll = (set: ReadonlySet<string>) =>
      others.every((other) => set.has(other.id));
    const thanks =
      hasHeardAll(nextHeard) && !hasHeardAll(heard)
        ? pinned.some((other) => nextHeard.has(other.id))
          ? [allHeard.thanks]
          : [allHeard.thanks, allHeard.invite]
        : [];
    if (fromKeyboard) boxRef.current?.focus({ preventScroll: true });
    setIsChoiceLeaving(true);
    setTimeout(() => {
      setIsChoiceLeaving(false);
      setIsExpanded(false);
      setIsAskingMore(false);
      setPanel("none");
      setLines([...topic.lines, ...thanks, afterTopic]);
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
    const resizes = window.matchMedia("(min-width: 48rem)").matches;
    setIsLeaving(true);
    setTimeout(() => {
      setIsLeaving(false);
      setView(null);
      setStage(next === "summary" ? "band" : "tall");
      setSwitches((count) => count + 1);
      if (next === "talk") {
        window.scrollTo({
          top: 0,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
      if (next === "talk" && line) {
        if (isLast) {
          if (isAskingMore) {
            setIsAskingMore(false);
            setIsExpanded(true);
          }
          const ask = line === more.reply ? afterTopic : line;
          setLines([joinLines(welcomeBack.greeting, ask)]);
        } else {
          setLines([
            { ...welcomeBack.resume, card: line.card },
            ...lines.slice(index),
          ]);
        }
        setIndex(0);
        setTyped(0);
        setIsSettling(true);
      }
      setTimeout(
        () => {
          if (next === "talk") {
            setIsEntering(true);
            setTimeout(() => setIsEntering(false), ENTER_MS);
            setTimeout(
              () => setIsSettling(false),
              reducedMotion ? 0 : RETURN_TALK_MS,
            );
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
          <div
            style={{ "--iris-delay": IRIS_DELAY } as CSSProperties}
            className={`relative aspect-[25/16] w-full overflow-hidden bg-(--cyan-97) @container md:aspect-auto md:transition-[height,min-height] md:duration-(--duration-slow) md:ease-in-out ${
              stage === "tall"
                ? "md:h-[calc((min(100vw,75rem)_-_2.5rem)*9/16)] lg:h-[calc(100dvh_-_12.25rem)] lg:min-h-120"
                : "md:h-[calc((min(100vw,75rem)_-_2.5rem)*11/30)] md:min-h-0"
            } ${"[--iris-unit:4.7cqw] [--iris-x:50%] [--iris-y:50%] md:[--iris-x:66%]"}`}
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
                  "absolute top-[-13.3%] left-[-51.6%] h-auto w-[151.7%] max-w-none",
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
            <div
              style={
                isEntering
                  ? ({ "--deal-delay": RETURN_DEAL_DELAY } as CSSProperties)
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
                      tabIndex={showChoices ? -1 : 0}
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
