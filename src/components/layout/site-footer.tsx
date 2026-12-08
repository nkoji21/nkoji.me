/**
 * 各ページ側で必要なときだけ置く。
 * 左端はそのページの本文の列に揃えるので、列が細いページは max-w を渡す。
 * 幅のためだけの口にして、ほかのクラスを渡して幅の上限が消えないようにする
 */
export function SiteFooter({
  maxWidthClassName = "max-w-300",
}: {
  maxWidthClassName?: string;
}) {
  return (
    <footer
      className={`mx-auto w-full px-5 pt-16 pb-24 md:pb-10 ${maxWidthClassName}`}
    >
      <p className="text-xs text-foreground">© 2026 Naoki Kojima</p>
    </footer>
  );
}
