import { readFile } from "node:fs/promises";
import satori from "satori";
import sharp from "sharp";
import type { PostMeta } from "../src/lib/blog/schema";
import { layoutOgTitle } from "../src/lib/og-title";
import { OG_IMAGE_SIZE } from "../src/lib/seo";
import { SITE_AUTHOR } from "../src/lib/site";

const COLOR = {
  background: "#e1eaeb",
  surface: "#f1f6f7",
  line: "#c5d0d2",
  foreground: "#555d5d",
  foregroundStrong: "#2d3435",
  accent: "#007187",
} as const;

const BOLD_FONT =
  "node_modules/@expo-google-fonts/m-plus-1/700Bold/MPLUS1_700Bold.ttf";

export async function renderOgImage({ title, topic }: PostMeta) {
  const titleLayout = layoutOgTitle(title, 944);
  const [fontBold, avatar] = await Promise.all([
    readFile(BOLD_FONT),
    readFile("src/assets/avatar.jpg"),
  ]);

  const svg = await satori(
    <div
      style={{
        boxSizing: "border-box",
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
      ...OG_IMAGE_SIZE,
      fonts: [
        { name: "M PLUS 1", data: fontBold, weight: 700, style: "normal" },
      ],
    },
  );

  return sharp(Buffer.from(svg)).png().toBuffer();
}
