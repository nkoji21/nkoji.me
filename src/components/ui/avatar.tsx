import avatar from "virtual:image/na.webp";

import { ProtectedImage } from "@/components/ui/protected-image";

export function Avatar({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <ProtectedImage
      image={avatar}
      alt="nkoji"
      sizes="(min-width: 48rem) 16rem, 12rem"
      className={`rounded-full ${className ?? ""}`}
      style={style}
    />
  );
}
