import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";

import matter from "gray-matter";
import sharp from "sharp";
import { normalizePath, type Plugin } from "vite";

import { compileMarkdown } from "../src/lib/blog/compile";
import { frontmatterSchema } from "../src/lib/blog/schema";
import { writeImage } from "./image-file";
import { writeFromEditor } from "./own-writes";

const PREFIX = "/__editor/";
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const MAX_BODY_BYTES = 30 * 1024 * 1024;
const LOCAL_HOST = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

class EditorError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const revisionOf = (content: string) =>
  createHash("sha256").update(content).digest("hex");

function toPostFile(slug: string) {
  if (!SLUG.test(slug)) throw new EditorError(400, "slug が正しくありません");
  return normalizePath(path.resolve("content/blog", `${slug}.md`));
}

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new EditorError(413, "大きすぎます");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const readJson = async (request: IncomingMessage) =>
  JSON.parse((await readBody(request)).toString());

function assertLocalRequest({ headers }: IncomingMessage) {
  const site = headers["sec-fetch-site"];
  if (!LOCAL_HOST.test(headers.host ?? "") || site !== "same-origin") {
    throw new EditorError(403, "このサイトの画面からだけ使えます");
  }
}

async function readPost(slug: string) {
  const file = toPostFile(slug);
  if (!existsSync(file)) throw new EditorError(404, "記事がありません");
  const content = await readFile(file, "utf8");
  return { file, content, revision: revisionOf(content) };
}

async function savePost(slug: string, request: IncomingMessage) {
  const { content, revision } = await readJson(request);
  const current = await readPost(slug);
  if (current.revision !== revision) {
    throw new EditorError(409, "ファイルがほかの場所で変更されています");
  }
  const parsed = frontmatterSchema.safeParse(matter(content).data);
  if (!parsed.success) {
    throw new EditorError(422, "題名などの書き方が正しくありません");
  }
  await writeFromEditor(current.file, content);
  return { revision: revisionOf(content) };
}

async function saveImage(
  slug: string,
  originalName: string,
  request: IncomingMessage,
) {
  toPostFile(slug);
  const image = await readBody(request);
  const content = await sharp(image, { pages: -1 })
    .rotate()
    .webp({ quality: 85, effort: 6 })
    .toBuffer();
  const directory = path.resolve("public/blog", slug);
  const fileName = await writeImage(directory, originalName, content);
  return { src: `/blog/${slug}/${fileName}` };
}

async function handle(request: IncomingMessage) {
  assertLocalRequest(request);
  const { pathname, searchParams } = new URL(
    request.url ?? "",
    "http://localhost",
  );
  const [resource, slug = ""] = pathname.slice(PREFIX.length).split("/");

  switch (`${request.method} ${resource}`) {
    case "GET posts": {
      const { content, revision } = await readPost(slug);
      return { content, revision };
    }
    case "PUT posts":
      return savePost(slug, request);
    case "POST images":
      return saveImage(slug, searchParams.get("name") ?? "", request);
    case "POST preview": {
      const { source } = await readJson(request);
      return compileMarkdown(source);
    }
    default:
      throw new EditorError(404, "見つかりません");
  }
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader("content-type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

export function editorPlugin(): Plugin {
  return {
    name: "nkoji:editor",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith(PREFIX)) return next();
        handle(request).then(
          (body) => send(response, 200, body),
          (error: Error) => {
            const status = error instanceof EditorError ? error.status : 500;
            send(response, status, { message: error.message });
          },
        );
      });
    },
  };
}
