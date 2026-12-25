import {
  IconHouse,
  IconNotePencil,
  IconPaperPlane,
  IconUser,
} from "@/components/icons";

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: IconHouse },
  { href: "/about", label: "About", icon: IconUser },
  { href: "/blog", label: "Blog", icon: IconNotePencil },
  { href: "/contact", label: "Contact", icon: IconPaperPlane },
] as const;
