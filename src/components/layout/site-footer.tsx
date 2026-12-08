/**
 * 各ページ側で必要なときだけ置く。
 * 左端はそのページの本文の列に揃えるので、列が細いページは max-w を渡す
 */
export function SiteFooter({
  className = "max-w-300",
}: {
  className?: string;
}) {
  return (
    <footer className={`mx-auto w-full px-5 pt-16 pb-24 md:pb-10 ${className}`}>
      <p className="text-xs text-foreground">© 2026 Naoki Kojima</p>
    </footer>
  );
}
