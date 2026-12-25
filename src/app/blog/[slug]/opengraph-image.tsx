import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getAllPostMeta, getPost } from "@/lib/blog";
import { layoutOgTitle } from "@/lib/og-title";
import { SITE_AUTHOR } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "";

export async function generateStaticParams() {
  return (await getAllPostMeta()).map(({ slug }) => ({ slug }));
}

const COLOR = {
  background: "#e1eaeb",
  surface: "#f1f6f7",
  line: "#c5d0d2",
  foreground: "#555d5d",
  foregroundStrong: "#2d3435",
  accent: "#007187",
} as const;

function readAsset(name: string) {
  return readFile(path.join(process.cwd(), "src/app/blog/[slug]", name));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const post = await getPost((await params).slug);
  const title = post?.meta.title ?? "";
  const titleLayout = layoutOgTitle(title, 944);
  const topic = post?.meta.topic ?? "";

  const [fontBold, avatar] = await Promise.all([
    readAsset("MPLUS1-Bold.ttf"),
    readAsset("avatar.jpg"),
  ]);

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 56,
        background: COLOR.background,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between",
          borderRadius: 24,
          border: `1px solid ${COLOR.line}`,
          background: COLOR.surface,
          padding: "64px 72px 56px",
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              maxHeight: titleLayout.fontSize * 1.5 * titleLayout.maxLines,
              overflow: "hidden",
              fontSize: titleLayout.fontSize,
              fontWeight: 700,
              lineHeight: 1.5,
              color: COLOR.foregroundStrong,
            }}
          >
            {titleLayout.phrases.map((phrase, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 並びは変わらない
              <span key={i} style={{ whiteSpace: "pre" }}>
                {phrase}
              </span>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* biome-ignore lint/performance/noImgElement: Satori は next/image を解釈しない */}
            <img
              src={`data:image/jpeg;base64,${avatar.toString("base64")}`}
              width={72}
              height={72}
              style={{ borderRadius: 999 }}
              alt=""
            />
            <div
              style={{ fontSize: 32, fontWeight: 700, color: COLOR.foreground }}
            >
              {SITE_AUTHOR.name}
            </div>
          </div>

          {topic && (
            <div
              style={{
                display: "flex",
                padding: "10px 28px",
                borderRadius: 32,
                border: `2px solid ${COLOR.line}`,
                fontSize: 28,
                fontWeight: 700,
                lineHeight: 1.6,
                color: COLOR.accent,
              }}
            >
              {topic}
            </div>
          )}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "M PLUS 1", data: fontBold, weight: 700, style: "normal" },
      ],
    },
  );
}
