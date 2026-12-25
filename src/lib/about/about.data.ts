import { defineLoader } from "../../../plugins/build-data";
import { splitPhrases } from "../phrases";
import { DIALOGUE, type ScriptLine, type Topic } from "./dialogue";
import { ACTIVITIES, SKILLS } from "./profile";

export type Line = { text: string; phrases: string[]; card?: number };

export type DialogueTopic = Omit<Topic, "lines"> & { lines: Line[] };

function toLine(line: ScriptLine): Line {
  const { text, card } =
    typeof line === "string" ? { text: line, card: undefined } : line;
  return { text, phrases: splitPhrases(text), card };
}

function loadAbout() {
  const { welcomeBack, allHeard, more } = DIALOGUE;
  return {
    skills: SKILLS.map(({ title, description }) => ({
      title: splitPhrases(title),
      description: splitPhrases(description ?? ""),
    })),
    activityNames: ACTIVITIES.map(({ name }) => splitPhrases(name)),
    dialogue: {
      opening: DIALOGUE.opening.map(toLine),
      returning: DIALOGUE.returning.map(toLine),
      prompt: toLine(DIALOGUE.prompt),
      afterTopic: toLine(DIALOGUE.afterTopic),
      welcomeBack: {
        greeting: toLine(welcomeBack.greeting),
        resume: toLine(welcomeBack.resume),
      },
      allHeard: {
        thanks: toLine(allHeard.thanks),
        invite: toLine(allHeard.invite),
      },
      more: { choice: more.choice, reply: toLine(more.reply) },
      topics: DIALOGUE.topics.map(
        (topic): DialogueTopic => ({
          ...topic,
          lines: topic.lines.map(toLine),
        }),
      ),
    },
  };
}

export type AboutData = ReturnType<typeof loadAbout>;

declare const data: AboutData;
export { data };

export default defineLoader<AboutData>({ load: loadAbout });
