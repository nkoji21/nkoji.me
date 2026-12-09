import type { Metadata } from "next";
import Image from "next/image";
import { IconArrowUpRight } from "@/components/icons";
import { SiteFooter } from "@/components/layout/site-footer";
import { SocialTiles } from "@/components/layout/social-links";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: "About",
  description:
    "デザインが好きなソフトウェアエンジニア。Webを中心にプロダクトをつくっています。",
};

const SKILLS = [
  "フロントエンドを中心としたWebプロダクト開発",
  "UIデザイン・デザインシステムの設計と実装",
  "UXリサーチからユーザー体験・要件の整理まで",
];

/** 重要度順。時系列ではない */
const ACTIVITIES = [
  {
    name: "Yamada UI",
    role: "OSS Maintainer · 2026.03–",
    href: "https://yamada-ui.com/ja/docs/community",
  },
  {
    name: "42 Tokyo",
    role: "Student · 2025.04–",
    href: "https://42tokyo.jp/",
  },
  {
    name: "東京デザインテクノロジーセンター専門学校",
    role: "Student · 2023.04–",
    href: "https://www.tech.ac.jp/",
  },
];

export default function AboutPage() {
  return (
    <>
      {/*
       * モバイルはヘッダーがないので、画面の上端から全幅で敷く。
       * デスクトップは本文と左右の端をそろえ、比率も固定する。
       * 全幅のままだと、画面が広いほど上下が切れて顔のアップになっていく
       */}
      <div className="anim-fade-in w-full md:mx-auto md:max-w-300 md:px-5">
        <div className="relative aspect-[25/16] w-full overflow-hidden md:aspect-[30/11]">
          <Image
            src="/about/vrchat.webp"
            alt=""
            width={2560}
            height={1440}
            preload
            sizes="(min-width: 75rem) 72.5rem, (min-width: 48rem) 100vw, 152vw"
            className={[
              // モバイルは横幅が狭く、そのまま cover すると顔が右に寄る。
              // 画像の右寄り（横 34〜100%・縦 10〜85%）を切り出して顔を中央に置く。
              // 幅 = 1 / 0.659、左 = -0.34 × 幅、上 = -0.1 × 画像の高さ ÷ 帯の高さ
              "absolute top-[-13.3%] left-[-51.6%] h-auto w-[151.7%] max-w-none",
              "md:inset-0 md:size-full md:object-cover",
            ].join(" ")}
          />
        </div>
      </div>

      <div className="anim-stagger mx-auto w-full max-w-300 flex-1 px-5 pt-8 md:pt-16">
        <h1 className="font-display text-2xl text-foreground-strong md:text-3xl">
          Hi, I&apos;m Naoki Kojima.
        </h1>

        <div className="mt-6 flex max-w-200 flex-col gap-4 md:mt-8 md:text-lg">
          <p>デザインが好きなソフトウェアエンジニアです！</p>
          <p>Webを中心に、さまざまなプロダクトをつくっています。</p>
          <p>
            使う人にとって心地よく、「また使いたい」と思える体験をつくることを大切にしています。
          </p>
        </div>

        <div className="mt-14 grid gap-12 md:mt-16 md:grid-cols-2 md:gap-16">
          <section>
            <SectionHeading eyebrow="できること">Skills</SectionHeading>
            <ul className="mt-5 flex flex-col gap-3">
              {SKILLS.map((skill) => (
                <li
                  key={skill}
                  className="flex gap-2.5 text-sm leading-relaxed md:text-base"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-[1lh] shrink-0 items-center"
                  >
                    <span className="size-1.5 rounded-full bg-accent" />
                  </span>
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionHeading eyebrow="いるところ">Activities</SectionHeading>
            <ul className="mt-3 flex flex-col gap-1">
              {ACTIVITIES.map(({ name, role, href }) => (
                <li key={name}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-mx-3 group flex flex-col gap-0.5 rounded-xl px-3 py-2 transition-colors duration-fast ease-out hover:bg-background-hover"
                  >
                    {/* アイコンは inline で置く。flex にすると長い名前が折り返せない */}
                    <span className="font-bold text-foreground-strong text-sm md:text-base">
                      {name}
                      <IconArrowUpRight className="ml-1.5 inline size-3.5 align-middle text-accent transition-transform duration-fast ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="text-xs">{role}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-10 md:mt-12">
          <SectionHeading eyebrow="つながる">Socials</SectionHeading>
          <div className="mt-5">
            <SocialTiles />
          </div>
        </section>
      </div>
      <SiteFooter />
    </>
  );
}
