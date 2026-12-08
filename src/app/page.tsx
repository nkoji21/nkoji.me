import { ActivityTimeline } from "@/components/activity/activity-timeline";
import { SiteFooter } from "@/components/layout/site-footer";
import { AvatarButton } from "@/components/ui/avatar-button";
import { SectionHeading } from "@/components/ui/section-heading";

export default function Home() {
  return (
    <>
      {/*
        ヒーローは画面いっぱいにせず、下に Activity の見出しと最初のカードの頭を覗かせる。
        続きが見えていれば、矢印で促さなくてもスクロールしてもらえる。
        高さは「画面 − 覗かせるぶん」。md ではヘッダーのぶんも引く。
        画面が低いときは min-h なので中身に合わせて伸び、重ならない

        名前 → 肩書き → アイコン の順に視線を送る。
        画面上の並びは md で左右が入れ替わるが、遅延は見せたい順に振る。
        入場（translate）と反応（scale）は別の要素に載せる。
        同じ要素に置くと、ホバーの scale が入場の translate を巻き戻してしまう
      */}
      <section className="flex min-h-[calc(100svh-11.25rem)] flex-col items-center justify-center gap-8 px-5 py-12 md:min-h-[calc(100svh-4.625rem-12.5rem)] md:flex-row md:gap-24">
        <div className="anim-float-up-spring anim-delay-700 size-45 md:order-2 md:size-64">
          <AvatarButton className="size-full" />
        </div>
        <div className="flex flex-col items-center gap-2 md:order-1 md:items-start">
          <h1 className="anim-hero-up font-display text-5xl text-foreground md:text-7xl">
            nkoji
          </h1>
          <p className="anim-hero-up anim-delay-350 font-bold text-accent tracking-logo md:text-2xl">
            Software Engineer / Designer
          </p>
        </div>
      </section>

      {/*
        頭はファーストビューに覗いているので、ヒーローに続けて最後に出す。
        アイコン（700ms から 800ms のばね）が沈んで収まりかけたころに出し始める。
        重ねるとアイコンの着地とぶつかって、どちらも目に入らない。
        中身が長いので、ヒーローほど大きくは動かさない（anim-rise）。
        列の幅はヒーロー（アイコン + 間 + 名前）とほぼ同じにして、左端を「nkoji」に揃える。
        md 以上は html の scroll-padding-top がヘッダーのぶんを空けるので、ここで重ねない
      */}
      <section
        id="activity"
        className="anim-rise anim-delay-1400 mx-auto w-full max-w-200 scroll-mt-10 px-5 md:scroll-mt-0"
      >
        <SectionHeading eyebrow="やってきたこと">Activity</SectionHeading>
        <ActivityTimeline className="mt-8 md:mt-10" />
      </section>

      <SiteFooter maxWidthClassName="max-w-200" />
    </>
  );
}
