import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { AboutDialogue, type Line } from "@/components/about/about-dialogue";
import { IconArrowUpRight, IconPaperPlane } from "@/components/icons";
import { SiteFooter } from "@/components/layout/site-footer";
import { SOCIAL_LINKS, SocialTiles } from "@/components/layout/social-links";
import { Phrases } from "@/components/ui/phrases";
import { SectionHeading } from "@/components/ui/section-heading";
import { DIALOGUE, type ScriptLine } from "@/lib/about/dialogue";
import { ACTIVITIES, SKILLS } from "@/lib/about/profile";
import { splitPhrases } from "@/lib/phrases";

export const metadata: Metadata = {
  title: "About",
  description:
    "デザインが好きなソフトウェアエンジニア。Webを中心にプロダクトをつくっています。",
};

/** 文節に分けるのはサーバーで済ませる（BudouX をブラウザに送らないため） */
const toLine = (line: ScriptLine): Line => {
  const { text, card } = typeof line === "string" ? { text: line } : line;
  return { text, phrases: splitPhrases(text), card };
};

/** 吹き出しの裏から顔を出すカード。--i で順にずらし、--tilt で少し傾けて止める */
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

const CARD = "anim-peek-up rounded-2xl border border-line bg-surface";

/**
 * 手札のカード。外側の箱が吹き出しの裏から顔を出し（入場）、内側のカードが扇に開く。
 * 動きを分けておかないと、入場の animation が扇の translate・rotate を上書きしてしまう
 */
const slot = (i: number) => ({ "--i": i }) as CSSProperties;
const SLOT = "anim-peek-up w-full lg:w-auto";
/*
 * 広い画面ではトランプのような縦長のカードにする。
 * 内側にもう 1 本線を入れた二重の枠と影で、印刷されたカードの質感を出す。
 * 下半分は吹き出しの裏に差し込むので、見出しは上に寄せる
 */
const HAND_CARD = [
  "hand-card relative block rounded-2xl border border-line bg-surface px-4 py-3",
  "lg:min-h-50 lg:px-3.5 lg:pt-3",
  "lg:shadow-[0_8px_18px_-8px_rgb(0_0_0/0.22),inset_0_0_0_4px_var(--color-surface),inset_0_0_0_5px_var(--color-line)]",
].join(" ");

/** カードの左上の印。トランプのマークの代わり */
function Suit() {
  return (
    <span
      aria-hidden="true"
      className="mb-1.5 hidden text-accent text-xs leading-none lg:block"
    >
      ◆
    </span>
  );
}

/** 中身は見出しだけ。詳しいことは吹き出しで話す */
function SkillsPanel() {
  return SKILLS.map(({ title }, i) => (
    <div key={title} data-index={i} style={slot(i)} className={SLOT}>
      <div className={HAND_CARD}>
        <Suit />
        <span className="font-bold text-foreground-strong text-sm leading-relaxed">
          <Phrases text={title} />
        </span>
      </div>
    </div>
  ));
}

function ActivitiesPanel() {
  return ACTIVITIES.map(
    ({ name, shortName, role, since, href, icon: Mark }, i) => (
      <div key={name} data-index={i} style={slot(i)} className={SLOT}>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-hover-sound
          className={`${HAND_CARD} group flex items-center gap-3 hover:bg-surface-hover lg:block`}
        >
          {/* ◆ の代わりに、リンク先のマークを角に置く。狭い画面では名前の左に並べる */}
          <Mark className="size-6 shrink-0 object-contain lg:mb-2 lg:size-5" />
          <span className="block min-w-0">
            {/*
             * 始めた年は、トランプの数字のように右上の角に置く。◆ と同じ行なので名前とは重ならない。
             * 名前が長く折り返しても隠れない（下に書くと、吹き出しの裏に押し出される）
             */}
            <span
              aria-hidden="true"
              className="absolute top-3 right-3.5 font-display text-accent text-sm leading-none"
            >
              {since.slice(0, 4)}
            </span>
            <span className="block font-bold text-foreground-strong text-sm leading-relaxed">
              {shortName ? (
                <>
                  <span aria-hidden="true">{shortName}</span>
                  <span className="sr-only">{name}</span>
                </>
              ) : (
                <Phrases text={name} />
              )}
              <IconArrowUpRight className="ml-1 inline size-3.5 align-middle text-accent lg:size-3" />
            </span>
            <span className="mt-0.5 block text-xs">
              {role}
              <span className="sr-only">（{since} から）</span>
            </span>
          </span>
        </a>
      </div>
    ),
  );
}

/**
 * スマホでは名前を見せた 44px 以上のボタンを 2 列に並べる（指で押せる大きさ）。
 * 広い画面ではアイコンのカードにして、名前はホバーとキーボードのフォーカスで吹き出しに出す。
 * title だとキーボードでは出ないため
 */
const SOCIAL =
  "group relative flex h-12 items-center gap-3 rounded-2xl px-4 text-sm transition-[background-color,scale] duration-(--duration-fast) ease-out hover:scale-105 lg:size-12 lg:justify-center lg:gap-0 lg:px-0";

function Tooltip({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground-strong px-2.5 py-1 font-bold text-background text-xs opacity-0 transition-opacity duration-(--duration-fast) ease-out group-hover:opacity-100 group-focus-visible:opacity-100 lg:block"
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
          className={`${CARD} ${SOCIAL} w-[calc(50%-0.25rem)] hover:bg-surface-hover`}
        >
          <Icon className={isWide ? "w-9 shrink-0" : "size-5 shrink-0"} />
          <span className="lg:sr-only">{label}</span>
          <Tooltip>{label}</Tooltip>
        </a>
      ))}
      {/*
       * Contact は新しいタブで開く。会話の途中で連絡先を見に行っても、ここに戻れば会話が残っている。
       * クリック音はサイト全体の仕組み（押せるものの pointerdown）で鳴る
       */}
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

/** 会話を飛ばして、一覧でまとめて読む */
function Summary() {
  return (
    <div className="anim-stagger mx-auto w-full max-w-300 px-5 pt-10 md:pt-14">
      {/* 広い画面では Skills と Activities を並べる。タブレットより狭いと縦に積む */}
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <section>
          <SectionHeading eyebrow="できること">Skills</SectionHeading>
          {/* 技術名は並べない。何ができるかを、見出しと 1 文で伝える */}
          <ul className="mt-5 flex flex-col gap-5">
            {SKILLS.map(({ title, description }) => (
              <li key={title} className="flex gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-[1lh] shrink-0 items-center text-sm md:text-base"
                >
                  <span className="size-1.5 rounded-full bg-accent" />
                </span>
                <div>
                  {/* 見出しは Activities の名前と同じ大きさにそろえ、左右の列の高さを合わせる */}
                  <h3 className="font-bold text-foreground-strong text-sm md:text-base">
                    <Phrases text={title} />
                  </h3>
                  {description ? (
                    <p className="mt-0.5 text-sm leading-relaxed">
                      <Phrases text={description} />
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
            {ACTIVITIES.map(({ name, role, since, href, icon: Mark }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-mx-3 group flex items-center gap-3.5 rounded-xl px-3 py-2 transition-colors duration-(--duration-fast) ease-out hover:bg-background-hover"
                >
                  <Mark className="size-6 shrink-0 object-contain" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-bold text-foreground-strong text-sm md:text-base">
                      <Phrases text={name} />
                      <IconArrowUpRight className="ml-1.5 inline size-3.5 align-middle text-accent transition-transform duration-(--duration-fast) ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="text-xs">
                      {role} · {since}–
                    </span>
                  </span>
                </a>
              </li>
            ))}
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
          opening={DIALOGUE.opening.map(toLine)}
          returning={DIALOGUE.returning.map(toLine)}
          prompt={toLine(DIALOGUE.prompt)}
          afterTopic={toLine(DIALOGUE.afterTopic)}
          more={{
            choice: DIALOGUE.more.choice,
            reply: toLine(DIALOGUE.more.reply),
          }}
          topics={DIALOGUE.topics.map((topic) => ({
            ...topic,
            lines: topic.lines.map(toLine),
          }))}
          panels={{
            skills: <SkillsPanel />,
            activities: <ActivitiesPanel />,
            socials: <SocialsPanel />,
          }}
          summary={<Summary />}
        />
      </div>
      <SiteFooter />
    </>
  );
}
