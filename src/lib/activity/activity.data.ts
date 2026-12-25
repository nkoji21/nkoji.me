import { defineLoader } from "../../../plugins/build-data";
import { getPostMeta } from "../blog";
import { describeImage, type ResponsiveImage } from "../images";
import { OG_IMAGE_SIZE, ogImagePath } from "../seo";
import {
  ACTIVITIES,
  type Activity,
  SPEAKERDECK_COVER_DIR,
  speakerDeckSlug,
} from "./activities";

export type ActivityCover = Pick<ResponsiveImage, "src" | "width" | "height"> &
  Partial<Pick<ResponsiveImage, "srcSet">>;

export type ActivityItem = Omit<Activity, "image"> & {
  cover: ActivityCover | null;
};

async function resolveCover({
  image,
  href,
}: Activity): Promise<ActivityCover | null> {
  if (image === false) return null;
  if (image) return describeImage(image);
  if (!href) return null;

  if (href.startsWith("/blog/")) {
    const slug = href.slice("/blog/".length);
    const post = await getPostMeta(slug);
    return post?.image ?? { src: ogImagePath(slug), ...OG_IMAGE_SIZE };
  }

  const deck = speakerDeckSlug(href);
  if (!deck) return null;

  const cover = `${SPEAKERDECK_COVER_DIR}/${deck}.webp`;
  try {
    return describeImage(cover);
  } catch {
    throw new Error(
      `public${cover} がありません。pnpm activity:covers で表紙を取ってきてください`,
    );
  }
}

declare const data: ActivityItem[];
export { data };

export default defineLoader<ActivityItem[]>({
  load: () =>
    Promise.all(
      ACTIVITIES.map(async ({ image, ...activity }) => ({
        ...activity,
        cover: await resolveCover({ image, ...activity }),
      })),
    ),
});
