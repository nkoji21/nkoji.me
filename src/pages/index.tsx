import { ActivityTimeline } from "@/components/activity/activity-timeline";
import { AvatarButton } from "@/components/ui/avatar-button";
import { SectionHeading } from "@/components/ui/section-heading";

export default function Home() {
  return (
    <>
      <section className="flex min-h-[calc(100svh-11.25rem)] flex-col items-center justify-center gap-8 px-5 py-12 md:min-h-[calc(100svh-4.625rem-12.5rem)] md:flex-row md:gap-24">
        <div className="size-45 anim-float-up-spring anim-delay-700 md:order-2 md:size-64">
          <AvatarButton className="size-full" />
        </div>
        <div className="flex flex-col items-center gap-2 md:order-1 md:items-start">
          <h1 className="anim-hero-up font-display text-5xl text-foreground md:text-7xl">
            nkoji
          </h1>
          <p className="anim-hero-up font-bold tracking-logo text-accent anim-delay-350 md:text-2xl">
            Software Engineer / Designer
          </p>
        </div>
      </section>

      <section
        id="activity"
        className="mx-auto w-full max-w-200 anim-rise scroll-mt-10 px-5 anim-delay-1400 md:scroll-mt-0"
      >
        <SectionHeading eyebrow="やってきたこと">Activity</SectionHeading>
        <ActivityTimeline className="mt-8 md:mt-10" />
      </section>
    </>
  );
}
