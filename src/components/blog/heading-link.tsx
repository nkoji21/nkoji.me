import { IconCheck, IconLink } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { playSound } from "@/lib/sound";

export function HeadingLink({ id }: { id: string }) {
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  return (
    <button
      type="button"
      aria-label="リンクをコピー"
      onClick={() => {
        playSound("click");
        copyToClipboard(
          `${location.origin}${location.pathname}#${encodeURIComponent(id)}`,
        );
      }}
      className="absolute top-[0.5lh] right-full mr-1 hidden size-7 -translate-y-1/2 items-center justify-center rounded-lg text-foreground opacity-0 transition-[opacity,background-color,color] duration-fast ease-out group-hover:opacity-100 hover:bg-background-hover hover:text-foreground-strong focus-visible:opacity-100 md:flex"
    >
      {isCopied ? (
        <IconCheck className="size-4.5" />
      ) : (
        <IconLink className="size-4.5" />
      )}
    </button>
  );
}
