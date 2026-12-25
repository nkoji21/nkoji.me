import type { ComponentProps } from "react";

type ImageSource = {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
};

type ImageProps = Omit<
  ComponentProps<"img">,
  "src" | "srcSet" | "width" | "height"
> & {
  image: ImageSource;
  alt: string;
  priority?: boolean;
};

export function Image({ image, alt, priority = false, ...props }: ImageProps) {
  return (
    <img
      {...props}
      {...image}
      alt={alt}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
    />
  );
}
