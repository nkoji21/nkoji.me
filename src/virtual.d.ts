declare module "subset-font" {
  export default function subsetFont(
    font: Buffer,
    text: string,
    options: { targetFormat: "woff2" },
  ): Promise<Buffer>;
}

declare module "virtual:fonts.css";

declare module "virtual:font-urls" {
  const urls: string[];
  export default urls;
}

declare module "virtual:image/*" {
  const image: import("./lib/images").ResponsiveImage;
  export default image;
}
