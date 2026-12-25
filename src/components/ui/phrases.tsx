import { PhraseText } from "@/components/ui/phrase-text";
import { splitPhrases } from "@/lib/phrases";

export function Phrases({ text }: { text: string }) {
  return <PhraseText phrases={splitPhrases(text)} />;
}
