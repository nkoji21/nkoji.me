import { IconBooks } from "@/components/icons";
import { Brand42, BrandTechC, BrandYamadaUI } from "@/components/icons/brand";

type Skill = {
  title: string;
  description?: string;
};

export const SKILLS: Skill[] = [
  {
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
    shortName: "TECH.C.",
    role: "Student",
    since: "2023.04",
    href: "https://www.tech.ac.jp/",
    icon: BrandTechC,
  },
];

export const BOOKSHELF = {
  name: "ブクログ",
  role: "読んだ本の本棚",
  href: "https://booklog.jp/users/nkoji21",
  icon: IconBooks,
};
