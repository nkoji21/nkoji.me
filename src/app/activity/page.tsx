import type { Metadata } from "next";
import { ActivityTimeline } from "@/components/activity/activity-timeline";
import { SiteFooter } from "@/components/layout/site-footer";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: "Activity",
  description: "学校や OSS など、これまでやってきたことの記録。",
};

export default function ActivityPage() {
  return (
    <>
      <div className="anim-stagger mx-auto w-full max-w-170 flex-1 px-5 pt-10 md:pt-16">
        <SectionHeading as="h1" eyebrow="やってきたこと">
          Activity
        </SectionHeading>
        <ActivityTimeline className="mt-8 md:mt-10" />
      </div>
      <SiteFooter />
    </>
  );
}
