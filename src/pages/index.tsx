import { ActivityTimeline } from "@/components/activity/activity-timeline";
import { AvatarButton } from "@/components/ui/avatar-button";
import { SectionHeading } from "@/components/ui/section-heading";

export default function Home() {
  return (
    <>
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

      <section
        id="activity"
        className="anim-rise anim-delay-1400 mx-auto w-full max-w-200 scroll-mt-10 px-5 md:scroll-mt-0"
      >
        <SectionHeading eyebrow="やってきたこと">Activity</SectionHeading>
        <ActivityTimeline className="mt-8 md:mt-10" />
      </section>
    </>
  );
}
