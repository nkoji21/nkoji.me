import type { Metadata } from "next";
import { IconArrowUpRight, IconCaretRight } from "@/components/icons";
import { SiteFooter } from "@/components/layout/site-footer";
import { PeekChara } from "@/components/ui/peek-chara";
import { SectionHeading } from "@/components/ui/section-heading";
import { SoundLink } from "@/components/ui/sound-link";

export const metadata: Metadata = {
  title: "Activity",
  description: "学校や OSS など、これまでやってきたことの記録。",
};

/**
 * 仕事（インターン・アルバイト・業務委託）は載せない。
 * 業務委託の取引先を載せないのは、読み手に「自社も載る」と思わせないため
 */
const ACTIVITIES = [
  {
    period: "2026.12",
    name: "ブラウザは URL をどう解釈しているのか？",
    href: "https://speakerdeck.com/nkoji21/how-browsers-interpret-urls",
    role: "専門学校 · 校内発表",
    isOngoing: false,
    body: "書籍『［作って学ぶ］ブラウザのしくみ』を読みながら Rust でブラウザを作るなかで、日本語の URL が % だらけの文字列に変わる理由を Chromium のソースまで追って発表しました。",
  },
  {
    period: "2026.07",
    name: "Progate BAR",
    href: "https://speakerdeck.com/nkoji21/zhi-ranaichang-suo-nifei-biip-munogahao-ki",
    role: "LT 登壇",
    isOngoing: false,
    body: "「知らない場所に飛び込むのが好き」という題で、はじめて LT をしました。",
  },
  {
    period: "2026.03 –",
    name: "Yamada UI",
    href: "https://yamada-ui.com/ja/docs/community",
    role: "OSS · メンテナー",
    isOngoing: true,
    body: "OSS のメンテナーになりました。",
  },
  {
    period: "2025.08",
    name: "技育CAMP ハッカソン Vol.10",
    href: "https://github.com/25MPOOL/Prism",
    role: "ハッカソン · 努力賞",
    isOngoing: false,
    body: "チケット作成を自動化する Chrome 拡張機能「Prism」を作り、努力賞を受賞しました。",
  },
  {
    period: "2025.07",
    name: "技育CAMP ハッカソン Vol.8",
    href: "https://github.com/25MPOOL/HunToru",
    role: "ハッカソン · 努力賞",
    isOngoing: false,
    body: "AI の画像認識を使った写真撮影ゲーム「HunToru」を作り、努力賞を受賞しました。",
  },
  {
    period: "2025.04 –",
    name: "42 Tokyo",
    href: "/blog/42tokyo-piscine",
    role: "学生",
    isOngoing: true,
    body: "1ヶ月間の入学試験 Piscine を経て入学しました。",
  },
  {
    period: "2024.08 – 2025.04",
    name: "InTech",
    href: "https://intech-site.vercel.app/",
    role: "Founder",
    isOngoing: false,
    body: "専門学校でサークルを立ち上げました。",
  },
  {
    period: "2023.04 –",
    name: "東京デザインテクノロジーセンター専門学校",
    href: "https://www.tech.ac.jp/",
    role: "UI/UX デザイナー専攻",
    isOngoing: true,
    body: "UI/UX デザインを専攻しています。",
  },
  {
    period: "2021.07 – 2024.04",
    name: "Rocket League",
    href: "https://liquipedia.net/rocketleague/Naoki",
    role: "e スポーツ · 選手",
    isOngoing: false,
    body: "3 人 1 組のチームで大会に出ていました。世界大会 RLCS 2021-22 Winter の APAC North 地域大会で、予選を含む 27 チーム中 8 位になりました。",
  },
  {
    period: "2012",
    name: "Minecraft サーバー運営",
    role: "個人",
    isOngoing: false,
    body: "小学3年生のとき、同時接続 50 人ほどの Minecraft サーバーを数ヶ月運営しました。サーバーの構築やプラグインの導入、YouTube での集客まで自分でやりました。",
  },
];

function isExternal(href: string) {
  return href.startsWith("http");
}

/** リンクがある項目はカード全体を押せるようにする */
function Card({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  const className = "mt-2 block rounded-2xl bg-surface px-5 py-5 md:px-5.5";

  if (!href) return <div className={className}>{children}</div>;

  /*
   * キャラをカードの「裏」に隠すための重なり作り。
   * 要素自身の背景はいちばん奥に塗られるので、-z-10 の子は必ず隠れてしまう。
   * そこで背景を ::before に逃がし、キャラをさらにその後ろへ置く。
   *   ::before（背景, -z-10） > キャラ（-z-20）
   * isolate で基準を閉じ、ページ背景まで突き抜けないようにする。
   * 角丸で切られないよう overflow は広げたままにする
   */
  const hoverClassName = [
    "group relative isolate mt-2 block px-5 py-5 md:px-5.5",
    "before:absolute before:inset-0 before:-z-10 before:rounded-2xl",
    "before:bg-surface before:transition-colors before:duration-fast",
    "before:ease-out hover:before:bg-surface-hover",
    "transition-transform duration-fast ease-out active:scale-99",
  ].join(" ");

  if (!isExternal(href)) {
    return (
      <SoundLink href={href} className={hoverClassName} data-hover-sound>
        {children}
        <PeekChara />
      </SoundLink>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={hoverClassName}
      data-hover-sound
    >
      {children}
      <PeekChara />
    </a>
  );
}

/** 年をまたぐものは開始年に置く */
function groupByYear(items: typeof ACTIVITIES) {
  const groups: { year: string; items: typeof ACTIVITIES }[] = [];
  for (const item of items) {
    const year = item.period.slice(0, 4);
    const last = groups.at(-1);
    if (last?.year === year) last.items.push(item);
    else groups.push({ year, items: [item] });
  }
  return groups;
}

export default function ActivityPage() {
  return (
    <>
      <div className="anim-stagger mx-auto w-full max-w-170 flex-1 px-5 pt-10 md:pt-16">
        <SectionHeading as="h1" eyebrow="やってきたこと">
          Activity
        </SectionHeading>

        <div className="mt-8 flex flex-col gap-7 md:mt-10">
          {groupByYear(ACTIVITIES).map(({ year, items }) => (
            <section key={year}>
              <h2 className="font-bold text-foreground-strong text-sm tracking-wider">
                {year}
              </h2>

              <ul className="mt-3.5">
                {items.map(
                  ({ period, name, href, role, isOngoing, body }, index) => (
                    <li key={name} className="flex gap-4">
                      {/* 左のレール。ドットは日付行に合わせる */}
                      <div
                        aria-hidden="true"
                        className="relative flex w-2 shrink-0 justify-center"
                      >
                        <span
                          className={`absolute top-1.5 size-2.5 rounded-full ${
                            isOngoing
                              ? "bg-accent"
                              : "border-2 border-line bg-background"
                          }`}
                        />
                        {index < items.length - 1 ? (
                          <span className="absolute top-6 bottom-0 w-px bg-line" />
                        ) : null}
                      </div>

                      <div
                        className={`min-w-0 flex-1 ${index === items.length - 1 ? "" : "pb-5"}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-accent text-xs">
                            {period}
                          </span>
                          {isOngoing ? (
                            <span className="rounded-xl bg-accent px-2 py-0.5 text-on-accent text-xs">
                              現在
                            </span>
                          ) : null}
                        </div>

                        <Card href={href}>
                          {/* アイコンは inline で置く。flex にすると長い名前が折り返せない */}
                          <p className="font-bold text-foreground-strong text-lg md:text-xl">
                            {name}
                            {href ? (
                              isExternal(href) ? (
                                <IconArrowUpRight className="ml-1.5 inline size-3.5 align-middle text-accent transition-transform duration-fast ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                              ) : (
                                <IconCaretRight className="ml-1.5 inline size-3.5 align-middle text-accent transition-transform duration-fast ease-out group-hover:translate-x-0.5" />
                              )
                            ) : null}
                          </p>
                          <p className="mt-2 text-xs">{role}</p>
                          <p className="mt-2 text-sm leading-relaxed">{body}</p>
                        </Card>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
