import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { parseSync } from "vite";

type Comment = { index: number; text: string };

const TARGET = /\.(?:[cm]?[jt]sx?|css|ya?ml)$/;
const EXCLUDED = /(?:^|\/)pnpm-lock\.yaml$/;
const DIRECTIVE = /oxlint-disable|@ts-expect-error|^\/\/\/\s*</;
const ACTION_VERSION = /^# v\d+(?:\.\d+)*$/;

function trackedFiles() {
  return execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
}

function findByPattern(source: string, pattern: RegExp): Comment[] {
  return [...source.matchAll(pattern)].map((match) => ({
    index: match.index,
    text: match[0].trim(),
  }));
}

function findInScript(file: string, source: string): Comment[] {
  const { comments, errors } = parseSync(file, source);
  if (errors.length > 0) {
    throw new Error(`${file}: ${errors[0].message}`);
  }
  return comments.map(({ start, end }) => ({
    index: start,
    text: source.slice(start, end),
  }));
}

function findComments(file: string, source: string): Comment[] {
  if (file.endsWith(".css")) {
    return findByPattern(source, /\/\*[\s\S]*?\*\//g);
  }
  if (/\.ya?ml$/.test(file)) {
    return findByPattern(source, /(?:^|(?<=\s))#.*$/gm).filter(
      ({ text }) => !ACTION_VERSION.test(text),
    );
  }
  return findInScript(file, source);
}

const args: string[] = process.argv.slice(2);
const files = (args.length > 0 ? args : trackedFiles()).filter(
  (file) => TARGET.test(file) && !EXCLUDED.test(file),
);

const violations = files.flatMap((file) => {
  const source = readFileSync(file, "utf8");
  return findComments(file, source)
    .filter(({ text }) => !DIRECTIVE.test(text))
    .map(({ index, text }) => {
      const line = source.slice(0, index).split("\n").length;
      return `${file}:${line}  ${text.split("\n")[0]}`;
    });
});

if (violations.length > 0) {
  console.error("コメントは書けません。次のコメントを消してください。\n");
  console.error(violations.join("\n"));
  process.exitCode = 1;
}
