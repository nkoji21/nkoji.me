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

/**
 * Satori は Tailwind の oklch もフォント変数も解釈しないので、
 * globals.css のトークンを 16 進で持ち直す。Figma の OGP ページと同じ値。
 */
const COLOR = {
  background: "#e1eaeb",
  surface: "#f1f6f7",
  line: "#c5d0d2",
  foreground: "#555d5d",
  foregroundStrong: "#2d3435",
  accent: "#007187",
} as const;

/** 画像と一緒に置いているファイルを読む。Satori は webp も woff2 も読めない */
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
  // カードの内側の幅。1200 - 外の余白 56×2 - 内の余白 72×2 - 枠線 1×2
  const titleLayout = layoutOgTitle(title, 944);
  const topic = post?.meta.topic ?? "";

  const [fontBold, avatar] = await Promise.all([
    // ビルド中に Google Fonts から取ると、記事が増えたときにタイムアウトで落ちた。
    // 公式の静的な ttf を同梱して、ネットワークに頼らない（ライセンスは隣の MPLUS1-OFL.txt）
    readAsset("MPLUS1-Bold.ttf"),
    // Satori は webp を読めないので、public の na.webp ではなく隣の jpg を使う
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
        {/* タイトルはカード内で縦中央に置く。1 行でも 3 行でも重心を変えない */}
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
          }}
        >
          {/*
            文節ごとの箱を並べ、箱の切れ目でだけ折り返す（理由は layoutOgTitle）。
            見積もりが外れて 4 行目に入った分は、著者行を押し出さないよう切り落とす
          */}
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
              // 同じ文節が 2 回出ることがあるので、順番を key にする
              // biome-ignore lint/suspicious/noArrayIndexKey: 並びは変わらない
              <span key={i} style={{ whiteSpace: "pre" }}>
                {phrase}
              </span>
            ))}
          </div>
        </div>

        {/*
         * 署名はタイトルと左端を揃える。行数が変わっても表情を保つ。
         * タグは同じ行の右端に置き、タイトルの行数に左右されない場所にする
         */}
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

          {/*
           * サイトの Tag（Outline）を OG の大きさに引き伸ばしたもの。
           * 縮小表示で線が消えないように、枠線だけ 2px にしている
           */}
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
