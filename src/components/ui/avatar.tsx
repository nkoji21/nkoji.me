import { ProtectedImage } from "@/components/ProtectedImage";

export function Avatar({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <ProtectedImage
      src="/na.webp"
      alt="nkoji"
      width={512}
      height={512}
      className={`rounded-full ${className ?? ""}`}
      style={style}
    />
  );
}
