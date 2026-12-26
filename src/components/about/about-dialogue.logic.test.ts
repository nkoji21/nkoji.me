import { describe, expect, it } from "vite-plus/test";

import type { DialogueTopic, Line } from "@/lib/about/about.data";

import {
  arrangeTopics,
  type Conversation,
  type ConversationAction,
  currentLine,
  INITIAL_CONVERSATION,
  linesForTopic,
  reduceConversation,
} from "./about-dialogue.logic";

const toLine = (text: string, card?: number): Line => ({
  text,
  phrases: [text],
  card,
});

const script = {
  afterTopic: toLine("ほかには？"),
  welcomeBack: { greeting: toLine("おかえり！"), resume: toLine("続きね。") },
  allHeard: { thanks: toLine("ありがとう"), invite: toLine("直接話そう") },
  more: { choice: "ほかのこと", reply: toLine("もちろん！") },
};

const toTopic = (id: string, pinned = false): DialogueTopic => ({
  id,
  choice: id,
  panel: "none",
  lines: [toLine(`${id}の話`)],
  pinned,
});

const [a, b, c] = ["a", "b", "c"].map((id) => toTopic(id));
const contact = toTopic("contact", true);
const topics = [a, b, c, contact];

const run = (actions: ConversationAction[], from: Partial<Conversation> = {}) =>
  actions.reduce(reduceConversation, { ...INITIAL_CONVERSATION, ...from });

const texts = (lines: Line[]) => lines.map(({ text }) => text);

const linesForC = (heard: string[]) =>
  texts(linesForTopic(c, topics, new Set(heard), script));

describe("会話を進める", () => {
  const started = run([
    { type: "started", lines: [toLine("一行目"), toLine("二行目")] },
  ]);

  it("話している途中なら、その行を最後まで出す", () => {
    const state = reduceConversation(started, { type: "advanced" });
    expect(state).toMatchObject({ index: 0, typed: 3 });
  });

  it("話し終えていたら次の行に進み、最後の行では止まる", () => {
    const advance = { type: "advanced" } as const;
    const second = run([advance, advance], started);
    expect(second).toMatchObject({ index: 1, typed: 0 });
    const finished = run([advance, advance], second);
    expect(finished).toMatchObject({ index: 1, typed: 3 });
  });

  it("まだ台詞がなければ何もしない", () => {
    expect(run([{ type: "advanced" }])).toEqual(INITIAL_CONVERSATION);
  });
});

describe("話題を選ぶ", () => {
  it("聞いた話題は後ろに回し、固定の話題は分ける", () => {
    const { offered, pinned, hasMore } = arrangeTopics(topics, {
      heard: new Set(["a"]),
      isExpanded: false,
    });
    expect(offered).toEqual([b, c]);
    expect(pinned).toEqual([contact]);
    expect(hasMore).toBe(true);
  });

  it("広げたら全部の話題を出す", () => {
    const { offered, hasMore } = arrangeTopics(topics, {
      heard: new Set(["a"]),
      isExpanded: true,
    });
    expect(offered).toEqual([b, c, a]);
    expect(hasMore).toBe(false);
  });

  it("全部聞き終えたときだけお礼と誘いを足す", () => {
    expect(linesForC(["a"])).toEqual(["cの話", "ほかには？"]);
    expect(linesForC(["a", "b"])).toEqual([
      "cの話",
      "ありがとう",
      "直接話そう",
      "ほかには？",
    ]);
    expect(linesForC(["a", "b", "c"])).toEqual(["cの話", "ほかには？"]);
  });

  it("連絡の話をもう聞いていたら誘わない", () => {
    expect(linesForC(["a", "b", "contact"])).toEqual([
      "cの話",
      "ありがとう",
      "ほかには？",
    ]);
  });

  it("新しい話題を開くと、広げた選択肢と前のカードを閉じる", () => {
    const state = run([{ type: "topicOpened", lines: a.lines }], {
      panel: "skills",
      isExpanded: true,
      isAskingMore: true,
    });
    expect(state).toMatchObject({
      panel: "none",
      isExpanded: false,
      isAskingMore: false,
    });
  });
});

describe("会話にもどる", () => {
  it("途中なら、聞いていた行から続ける", () => {
    const state = run([{ type: "resumed", script }], {
      lines: [toLine("一"), toLine("二", 1), toLine("三")],
      index: 1,
      typed: 1,
    });
    expect(texts(state.lines)).toEqual(["続きね。", "二", "三"]);
    expect(state.lines[0].card).toBe(1);
    expect(state).toMatchObject({ index: 0, typed: 0 });
  });

  it("質問で終わっていたら、挨拶をつけて聞き直す", () => {
    const state = run([{ type: "resumed", script }], {
      lines: [script.afterTopic],
    });
    expect(currentLine(state).line?.text).toBe("おかえり！ほかには？");
  });

  it("ほかの話題を頼んだ直後なら、選択肢を広げておく", () => {
    const state = run([
      { type: "moreAsked", script },
      { type: "resumed", script },
    ]);
    expect(currentLine(state).line?.text).toBe("おかえり！ほかには？");
    expect(state).toMatchObject({ isExpanded: true, isAskingMore: false });
  });
});
