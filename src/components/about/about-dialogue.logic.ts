import type { AboutData, DialogueTopic, Line } from "@/lib/about/about.data";
import type { TopicPanel } from "@/lib/about/dialogue";

export const SUGGESTED_COUNT = 2;

const CHAR_MS = 34;
const COMMA_MS = 140;
const STOP_MS = 280;
const COMMA = new Set("、，,");
const STOP = new Set("。！？!?…");

export function waitAfter(char: string | undefined) {
  if (!char) return CHAR_MS;
  if (STOP.has(char)) return STOP_MS;
  if (COMMA.has(char)) return COMMA_MS;
  return CHAR_MS;
}

type Script = Pick<
  AboutData["dialogue"],
  "afterTopic" | "welcomeBack" | "allHeard" | "more"
>;

export type Conversation = {
  lines: Line[];
  index: number;
  typed: number;
  panel: TopicPanel;
  round: number;
  heard: ReadonlySet<string>;
  isExpanded: boolean;
  isAskingMore: boolean;
};

export type ConversationAction =
  | { type: "started"; lines: Line[] }
  | { type: "typed"; count: number }
  | { type: "advanced" }
  | { type: "topicHeard"; topic: DialogueTopic }
  | { type: "topicOpened"; lines: Line[] }
  | { type: "panelShown"; panel: TopicPanel }
  | { type: "moreAsked"; script: Script }
  | { type: "moreAnswered" }
  | { type: "resumed"; script: Script };

export const INITIAL_CONVERSATION: Conversation = {
  lines: [],
  index: 0,
  typed: 0,
  panel: "none",
  round: 0,
  heard: new Set(),
  isExpanded: false,
  isAskingMore: false,
};

export function currentLine({ lines, index, typed }: Conversation) {
  const line = lines[index];
  const length = line ? Array.from(line.text).length : 0;
  return {
    line,
    length,
    isTyping: typed < length,
    isLast: index === lines.length - 1,
  };
}

const speak = (state: Conversation, lines: Line[]): Conversation => ({
  ...state,
  lines,
  index: 0,
  typed: 0,
});

function joinLines(a: Line, b: Line): Line {
  return {
    text: a.text + b.text,
    phrases: [...a.phrases, ...b.phrases],
    card: b.card,
  };
}

function resume(
  state: Conversation,
  { afterTopic, welcomeBack, more }: Script,
): Conversation {
  const { line, isLast } = currentLine(state);
  if (!line) return state;
  if (!isLast) {
    return speak(state, [
      { ...welcomeBack.resume, card: line.card },
      ...state.lines.slice(state.index),
    ]);
  }
  const question = line === more.reply ? afterTopic : line;
  return {
    ...speak(state, [joinLines(welcomeBack.greeting, question)]),
    isExpanded: state.isExpanded || state.isAskingMore,
    isAskingMore: false,
  };
}

export function reduceConversation(
  state: Conversation,
  action: ConversationAction,
): Conversation {
  switch (action.type) {
    case "started":
      return speak(state, action.lines);
    case "typed":
      return { ...state, typed: action.count };
    case "advanced": {
      const { line, length, isTyping, isLast } = currentLine(state);
      if (!line) return state;
      if (isTyping) return { ...state, typed: length };
      return isLast ? state : { ...state, index: state.index + 1, typed: 0 };
    }
    case "topicHeard":
      return { ...state, heard: new Set(state.heard).add(action.topic.id) };
    case "topicOpened":
      return {
        ...speak(state, action.lines),
        panel: "none",
        isExpanded: false,
        isAskingMore: false,
      };
    case "panelShown":
      return { ...state, panel: action.panel, round: state.round + 1 };
    case "moreAsked":
      return {
        ...speak(state, [action.script.more.reply]),
        isAskingMore: true,
      };
    case "moreAnswered":
      return { ...state, isExpanded: true, isAskingMore: false };
    case "resumed":
      return resume(state, action.script);
  }
}

export function linesForTopic(
  topic: DialogueTopic,
  topics: DialogueTopic[],
  heard: ReadonlySet<string>,
  { afterTopic, allHeard }: Script,
): Line[] {
  const nextHeard = new Set(heard).add(topic.id);
  const unpinned = topics.filter(({ pinned }) => !pinned);
  const isLastUnheard =
    unpinned.every(({ id }) => nextHeard.has(id)) &&
    !unpinned.every(({ id }) => heard.has(id));
  if (!isLastUnheard) return [...topic.lines, afterTopic];

  const hasHeardPinned = topics.some(
    ({ id, pinned }) => pinned && nextHeard.has(id),
  );
  return [
    ...topic.lines,
    allHeard.thanks,
    ...(hasHeardPinned ? [] : [allHeard.invite]),
    afterTopic,
  ];
}

export function arrangeTopics(
  topics: DialogueTopic[],
  { heard, isExpanded }: Pick<Conversation, "heard" | "isExpanded">,
) {
  const unpinned = topics.filter(({ pinned }) => !pinned);
  const ordered = [
    ...unpinned.filter(({ id }) => !heard.has(id)),
    ...unpinned.filter(({ id }) => heard.has(id)),
  ];
  const offered = isExpanded ? ordered : ordered.slice(0, SUGGESTED_COUNT);
  return {
    pinned: topics.filter(({ pinned }) => pinned),
    offered,
    hasMore: offered.length < ordered.length,
  };
}
