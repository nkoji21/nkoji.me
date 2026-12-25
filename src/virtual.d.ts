declare module "virtual:image/*" {
  const image: import("./lib/images").ResponsiveImage;
  export default image;
}
