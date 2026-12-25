import { SITE_URL } from "./site";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

export const ogImagePath = (slug: string) => `/og/${slug}.png`;

type PageHead = {
  title?: string;
  description?: string;
  path: string;
  article?: { slug: string; publishedTime: string };
};

const SITE_DESCRIPTION = "Personal website of nkoji.";

export function pageHead({
  title,
  description = SITE_DESCRIPTION,
  path,
  article,
}: PageHead) {
  const url = `${SITE_URL}${path}`;
  const image = article
    ? { url: `${SITE_URL}${ogImagePath(article.slug)}`, ...OG_IMAGE_SIZE }
    : { url: `${SITE_URL}/opengraph-image.jpg`, width: 600, height: 600 };

  return {
    ...(title && { title }),
    link: [{ rel: "canonical", href: url }],
    meta: [
      { name: "description", content: description },
      { property: "og:title", content: title ?? "nkoji" },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:site_name", content: "nkoji" },
      { property: "og:locale", content: "ja_JP" },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:image", content: image.url },
      { property: "og:image:width", content: String(image.width) },
      { property: "og:image:height", content: String(image.height) },
      ...(article
        ? [
            {
              property: "article:published_time",
              content: article.publishedTime,
            },
          ]
        : []),
      {
        name: "twitter:card",
        content: article ? "summary_large_image" : "summary",
      },
    ],
  };
}
