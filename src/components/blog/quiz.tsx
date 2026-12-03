"use client";

import { createContext, type ReactNode, use, useState } from "react";

type Answer = { index: number; correct: boolean };

type QuizState = {
  answer: Answer | null;
  choose: (answer: Answer) => void;
};

const QuizContext = createContext<QuizState | null>(null);

function useQuiz(): QuizState {
  const state = use(QuizContext);
  if (!state) throw new Error("quiz の部品は Quiz の中で使うこと");
  return state;
}

/**
 * 記事の :::quiz。remark-quiz が組み立てた問題文・選択肢・解説を受け取る。
 * 答えは 1 度だけ選べる。何度も押して正解を探せないようにするため。
 */
export function Quiz({ children }: { children?: ReactNode }) {
  const [answer, setAnswer] = useState<Answer | null>(null);

  const choose = (next: Answer) => {
    setAnswer((current) => current ?? next);
  };

  return (
    <QuizContext value={{ answer, choose }}>
      <div className="quiz">{children}</div>
    </QuizContext>
  );
}

/** 選択肢 1 つ。答えたあとは、正解を緑に、選んだ不正解を赤にする */
export function QuizChoice({
  index,
  correct,
  children,
}: {
  index?: string;
  correct?: string;
  children?: ReactNode;
}) {
  const { answer, choose } = useQuiz();
  const self = { index: Number(index), correct: correct === "true" };

  let state: "idle" | "correct" | "wrong" = "idle";
  if (answer && self.correct) state = "correct";
  else if (answer?.index === self.index) state = "wrong";

  return (
    <li>
      <button
        type="button"
        className="quiz-choice"
        data-state={state}
        disabled={answer !== null}
        onClick={() => choose(self)}
      >
        <span>{children}</span>
        {state === "correct" ? (
          <span className="quiz-mark">正解</span>
        ) : state === "wrong" ? (
          <span className="quiz-mark">あなたの答え</span>
        ) : null}
      </button>
    </li>
  );
}

/** 答えるまでは隠しておき、答えたら結果と解説を出す */
export function QuizExplanation({ children }: { children?: ReactNode }) {
  const { answer } = useQuiz();

  return (
    <div aria-live="polite">
      {answer ? (
        <div className="quiz-explanation">
          <p
            className="quiz-result"
            data-state={answer.correct ? "correct" : "wrong"}
          >
            {answer.correct ? "正解！" : "不正解"}
          </p>
          {children}
        </div>
      ) : null}
    </div>
  );
}
