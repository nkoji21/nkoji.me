import { Brand42, BrandTechC, BrandYamadaUI } from "@/components/icons/brand";

/**
 * About の会話と「まとめて読む」の両方で使う、プロフィールの事実。
 * About は頻繁に書き換えないページにしたいので、使える技術の一覧ではなく
 * 「何ができるか」を、実際の経験から言える範囲で書く
 */

type Skill = {
  title: string;
  /** 見出しにない内容を足すときだけ書く */
  description?: string;
};

export const SKILLS: Skill[] = [
  {
    // 見出しで言い切れているので説明は付けない
    title: "Web プロダクトの設計・開発・運用",
  },
  {
    title: "UI デザイン・デザインシステムの設計と実装",
    description:
      "使い心地や一貫性を考えながら、デザインを実際に動くものにする。",
  },
  {
    title: "ユーザーの課題整理・プロダクトの立ち上げ",
    description:
      "使う人の話を聞き、何を作るべきなのかを考えるところから取り組む。",
  },
];

/** 重要度順。時系列ではない。どれも今も続いている */
export const ACTIVITIES = [
  {
    name: "Yamada UI",
    role: "OSS Maintainer",
    since: "2026.03",
    href: "https://yamada-ui.com/ja/docs/community",
    icon: BrandYamadaUI,
  },
  {
    name: "42 Tokyo",
    role: "Student",
    since: "2025.04",
    href: "https://42tokyo.jp/",
    icon: Brand42,
  },
  {
    name: "東京デザインテクノロジーセンター専門学校",
    /** 手札のカードは狭いので、学校自身が名乗る略称で出す（読み上げは正式名） */
    shortName: "TECH.C.",
    role: "Student",
    since: "2023.04",
    href: "https://www.tech.ac.jp/",
    icon: BrandTechC,
  },
];
