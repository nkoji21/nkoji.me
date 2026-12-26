import { BrandDiscord, BrandX } from "@/components/icons/brand";
import { Avatar } from "@/components/ui/avatar";
import { MailButton } from "@/components/ui/mail-button";

const DM_CHANNELS = [
  { label: "X", href: "https://x.com/nkoji21", icon: BrandX },
  {
    label: "Discord",
    href: "https://discord.com/users/nkoji21",
    icon: BrandDiscord,
  },
];

export default function ContactPage() {
  return (
    <div className="flex flex-1 anim-stagger flex-col items-center justify-center gap-9 px-5 py-16">
      <Avatar className="size-37 md:size-63" />

      <div className="flex flex-col items-center gap-5">
        <div className="w-63">
          <MailButton />
        </div>

        <div className="flex w-63 flex-col items-center gap-4">
          <p className="text-xs">DM でも受け付けています</p>
          <ul className="flex w-full gap-3">
            {DM_CHANNELS.map(({ label, href, icon: Icon }) => (
              <li key={label} className="flex-1">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line transition-colors duration-fast ease-out hover:bg-surface-hover"
                >
                  <Icon className="size-4.5" />
                  <span className="text-sm">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="max-w-90 text-center text-xs">
        どの記事が読まれているかを知るために、Cloudflare Web Analytics
        を使っています。Cookie は使っていません。
      </p>
    </div>
  );
}
