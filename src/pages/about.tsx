import type { CSSProperties } from "react";

import { AboutDialogue } from "@/components/about/about-dialogue";
import {
  IconArrowUpRight,
  IconBooks,
  IconPaperPlane,
} from "@/components/icons";
import { Brand42, BrandTechC, BrandYamadaUI } from "@/components/icons/brand";
import { SOCIAL_LINKS, SocialTiles } from "@/components/layout/social-links";
import { PhraseText } from "@/components/ui/phrase-text";
import { SectionHeading } from "@/components/ui/section-heading";
import { data as about } from "@/lib/about/about.data";
import { ACTIVITIES, BOOKSHELF } from "@/lib/about/profile";

const ACTIVITY_ICONS: Record<string, HandLinkProps["icon"]> = {
  "Yamada UI": BrandYamadaUI,
  "42 Tokyo": Brand42,
  東京デザインテクノロジーセンター専門学校: BrandTechC,
};

const activities = ACTIVITIES.map((activity, i) => ({
  ...activity,
  phrases: about.activityNames[i],
  icon: ACTIVITY_ICONS[activity.name],
}));

const TILTS = [
  "-3deg",
  "2deg",
  "-1.5deg",
  "2.5deg",
  "-2deg",
  "1.5deg",
  "-2.5deg",
];
const peek = (i: number) =>
  ({ "--i": i, "--tilt-lg": TILTS[i % TILTS.length] }) as CSSProperties;

const slot = (i: number) => ({ "--i": i }) as CSSProperties;
const SLOT = "anim-peek-up w-full lg:w-auto";
const HAND_CARD = [
  "hand-card relative block rounded-2xl border border-line bg-surface px-4 py-3",
  "lg:min-h-50 lg:px-3.5 lg:pt-3",
  "lg:shadow-[0_8px_18px_-8px_rgb(0_0_0/0.22),inset_0_0_0_4px_var(--color-surface),inset_0_0_0_5px_var(--color-line)]",
].join(" ");

function SkillsPanel() {
  return about.skills.map(({ title }, i) => (
    <div key={title.join("")} data-index={i} style={slot(i)} className={SLOT}>
      <div className={HAND_CARD}>
        <span
          aria-hidden="true"
          className="mb-1.5 hidden text-xs leading-none text-accent lg:block"
        >
          ◆
        </span>
        <span className="text-sm leading-relaxed font-bold text-foreground-strong">
          <PhraseText phrases={title} />
        </span>
      </div>
    </div>
  ));
}

type HandLinkProps = {
  index: number;
  order?: number;
  name: string;
  phrases?: string[];
  shortName?: string;
  role: string;
  since?: string;
  href: string;
  icon: (props: { className?: string }) => React.JSX.Element;
};

function HandLink({
  index,
  order = index,
  name,
  phrases = [name],
  shortName,
  role,
  since,
  href,
  icon: Mark,
}: HandLinkProps) {
  return (
    <div data-index={index} style={slot(order)} className={SLOT}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-hover-sound
        className={`${HAND_CARD} group flex items-center gap-3 hover:bg-surface-hover lg:block`}
      >
        <Mark className="size-6 shrink-0 object-contain lg:mb-2 lg:size-5" />
        <span className="block min-w-0">
          {since ? (
            <span
              aria-hidden="true"
              className="absolute top-3 right-3.5 font-display text-sm leading-none text-accent"
            >
              {since.slice(0, 4)}
            </span>
          ) : null}
          <span className="block text-sm leading-relaxed font-bold text-foreground-strong">
            {shortName ? (
              <>
                <span aria-hidden="true">{shortName}</span>
                <span className="sr-only">{name}</span>
              </>
            ) : (
              <PhraseText phrases={phrases} />
            )}
            <IconArrowUpRight className="ml-1 inline size-3.5 align-middle text-accent lg:size-3" />
          </span>
          <span className="mt-0.5 block text-xs">
            {role}
            {since ? <span className="sr-only">（{since} から）</span> : null}
          </span>
        </span>
      </a>
    </div>
  );
}

function ActivitiesPanel() {
  return activities.map((activity, i) => (
    <HandLink key={activity.name} index={i} {...activity} />
  ));
}

function BooksPanel() {
  return <HandLink index={1} order={0} icon={IconBooks} {...BOOKSHELF} />;
}

const SOCIAL =
  "group relative flex h-12 items-center gap-3 rounded-2xl px-4 text-sm transition-[background-color,scale] duration-(--duration-fast) ease-out hover:scale-105 lg:size-12 lg:justify-center lg:gap-0 lg:px-0";

function Tooltip({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 rounded-full bg-foreground-strong px-2.5 py-1 text-xs font-bold whitespace-nowrap text-background opacity-0 transition-opacity duration-(--duration-fast) ease-out group-hover:opacity-100 group-focus-visible:opacity-100 lg:block"
    >
      {children}
    </span>
  );
}

function SocialsPanel() {
  return (
    <>
      {SOCIAL_LINKS.map(({ label, href, icon: Icon, isWide }, i) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={peek(i)}
          className={`anim-peek-up ${SOCIAL} w-[calc(50%-0.25rem)] border border-line bg-surface hover:bg-surface-hover`}
        >
          <Icon className={isWide ? "w-9 shrink-0" : "size-5 shrink-0"} />
          <span className="lg:sr-only">{label}</span>
          <Tooltip>{label}</Tooltip>
        </a>
      ))}
      <a
        href="/contact"
        target="_blank"
        rel="noopener"
        style={peek(SOCIAL_LINKS.length)}
        className={`anim-peek-up ${SOCIAL} w-full justify-center bg-accent font-bold text-on-accent hover:bg-accent-hover`}
      >
        <IconPaperPlane className="size-5 shrink-0" />
        <span className="lg:sr-only">
          Contact から連絡する
          <IconArrowUpRight className="ml-1 inline size-3.5 align-middle" />
          <span className="sr-only">（新しいタブで開く）</span>
        </span>
        <Tooltip>Contact</Tooltip>
      </a>
    </>
  );
}

function Summary() {
  return (
    <div className="mx-auto w-full max-w-300 anim-stagger px-5 pt-10 md:pt-14">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <section>
          <SectionHeading eyebrow="できること">Skills</SectionHeading>
          <ul className="mt-5 flex flex-col gap-5">
            {about.skills.map(({ title, description }) => (
              <li key={title.join("")} className="flex gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-[1lh] shrink-0 items-center text-sm md:text-base"
                >
                  <span className="size-1.5 rounded-full bg-accent" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-foreground-strong md:text-base">
                    <PhraseText phrases={title} />
                  </h3>
                  {description.length > 0 ? (
                    <p className="mt-0.5 text-sm leading-relaxed">
                      <PhraseText phrases={description} />
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionHeading eyebrow="いるところ">Activities</SectionHeading>
          <ul className="mt-3 flex flex-col gap-1">
            {activities.map(
              ({ name, phrases, role, since, href, icon: Mark }) => (
                <li key={name}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group -mx-3 flex items-center gap-3.5 rounded-xl px-3 py-2 transition-colors duration-(--duration-fast) ease-out hover:bg-background-hover"
                  >
                    <Mark className="size-6 shrink-0 object-contain" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-bold text-foreground-strong md:text-base">
                        <PhraseText phrases={phrases} />
                        <IconArrowUpRight className="ml-1.5 inline size-3.5 align-middle text-accent transition-transform duration-(--duration-fast) ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                      <span className="text-xs">
                        {role} · {since}–
                      </span>
                    </span>
                  </a>
                </li>
              ),
            )}
          </ul>
        </section>
      </div>

      <section className="mt-12 lg:mt-14">
        <SectionHeading eyebrow="つながる">Socials</SectionHeading>
        <div className="mt-5">
          <SocialTiles />
        </div>
      </section>
    </div>
  );
}

export default function AboutPage() {
  return (
    <>
      <h1 className="sr-only">About</h1>
      <div className="flex-1">
        <AboutDialogue
          {...about.dialogue}
          panels={{
            skills: <SkillsPanel />,
            activities: <ActivitiesPanel />,
            books: <BooksPanel />,
            socials: <SocialsPanel />,
          }}
          summary={<Summary />}
        />
      </div>
    </>
  );
}
