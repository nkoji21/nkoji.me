import { PhraseText } from "@/components/ui/phrase-text";
import { splitPhrases } from "@/lib/phrases";

/** 文を文節に分けて、切れ目でだけ折り返す。サーバーコンポーネント用 */
export function Phrases({ text }: { text: string }) {
  return <PhraseText phrases={splitPhrases(text)} />;
}
