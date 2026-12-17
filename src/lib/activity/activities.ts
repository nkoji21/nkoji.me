/*
 * データだけを置く。scripts/fetch-speakerdeck-covers.mts が Node で直接読むので、
 * ここでは @/ のエイリアスも、ほかのファイルの import も使わない
 */

export type Activity = {
  /** 2026.12 / 2026.03 – / 2024.08 – 2025.04 / 2012 の形で書く */
  period: string;
  name: string;
  href?: string;
  role: string;
  isOngoing: boolean;
  body: string;
  /**
   * カードに出す画像。省略すると href から決める（activity-image.ts）。
   * 資料とブログ以外で見せたい画像があるときだけ書く。false で出さない
   */
  image?: string | false;
};

/**
 * 仕事（インターン・アルバイト・業務委託）は載せない。
 * 業務委託の取引先を載せないのは、読み手に「自社も載る」と思わせないため
 */
export const ACTIVITIES: Activity[] = [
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
    image: "/activity/prism.webp",
    role: "ハッカソン · 努力賞",
    isOngoing: false,
    body: "チケット作成を自動化する Chrome 拡張機能「Prism」を作り、努力賞を受賞しました。",
  },
  {
    period: "2025.07",
    name: "技育CAMP ハッカソン Vol.8",
    href: "https://github.com/25MPOOL/HunToru",
    image: "/activity/huntoru.webp",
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

/** Speaker Deck の表紙を置く場所。public からのパス */
export const SPEAKERDECK_COVER_DIR = "/activity/speakerdeck";

/** Speaker Deck の資料なら、URL の末尾のスラッグを返す */
export function speakerDeckSlug(href: string) {
  if (!href.startsWith("https://speakerdeck.com/")) return null;
  return new URL(href).pathname.split("/").filter(Boolean).at(-1) ?? null;
}
