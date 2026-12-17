import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";
import type {
  JSONReport,
  JSONReportSuite,
  JSONReportTest,
} from "@playwright/test/reporter";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  throw new Error("使い方: create-e2e-report.mts <results.json> <report.md>");
}

const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;

const STATUS_LABELS: Record<JSONReportTest["status"], string> = {
  expected: "✅ 成功",
  unexpected: "❌ 失敗",
  flaky: "⚠️ 不安定",
  skipped: "⏭️ スキップ",
};

const report: JSONReport = JSON.parse(await readFile(input, "utf8"));
const { stats } = report;

function collectTests(suite: JSONReportSuite, parents: string[] = []) {
  const tests = suite.specs.flatMap((spec) => {
    const file = path.relative(
      process.cwd(),
      path.join(report.config.rootDir, spec.file),
    );
    return spec.tests.map((test) => ({
      title: [...parents, spec.title].join(" › "),
      location: `${file}:${spec.line}`,
      project: test.projectName,
      status: test.status,
      duration: test.results.reduce((sum, { duration }) => sum + duration, 0),
      errors: test.results.flatMap(({ errors }) => errors),
    }));
  });
  for (const child of suite.suites ?? []) {
    tests.push(...collectTests(child, [...parents, child.title]));
  }
  return tests;
}

function formatDuration(ms: number) {
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function escapeMarkdown(text: string) {
  return text.replace(/\s+/g, " ").replace(/[\\`*_[\]<>|~#@]/g, "\\$&");
}

function codeBlock(text: string) {
  const longest = Math.max(
    2,
    ...(text.match(/`+/g) ?? []).map(({ length }) => length),
  );
  const fence = "`".repeat(longest + 1);
  return `${fence}text\n${text}\n${fence}`;
}

function formatErrors(errors: { message?: string; value?: string }[]) {
  return errors.map(({ message, value }) =>
    codeBlock(
      stripVTControlCharacters(
        message ?? value ?? "エラーの詳細がありません",
      ).trim(),
    ),
  );
}

const tests = report.suites.flatMap((suite) => collectTests(suite));
const failures = tests.filter(
  ({ status }) => status === "unexpected" || status === "flaky",
);
const total = stats.expected + stats.unexpected + stats.flaky + stats.skipped;
const passed =
  total > 0 && stats.unexpected === 0 && report.errors.length === 0;

const sections = [
  passed ? "## ✅ テストは成功しました" : "## ❌ テストは失敗しました",
  [
    "| 合計 | 成功 | 失敗 | 不安定 | スキップ | 実行時間 |",
    "| ---: | ---: | ---: | ---: | ---: | ---: |",
    `| ${total} | ${stats.expected} | ${stats.unexpected} | ${stats.flaky} | ${stats.skipped} | ${formatDuration(stats.duration)} |`,
  ].join("\n"),
];

if (tests.length > 0) {
  sections.push(
    "## 各テストの結果",
    [
      "| 結果 | テスト | ブラウザ | 場所 | 実行時間 |",
      "| --- | --- | --- | --- | ---: |",
      ...tests.map(
        ({ status, title, project, location, duration }) =>
          `| ${STATUS_LABELS[status]} | ${escapeMarkdown(title)} | ${escapeMarkdown(project)} | ${escapeMarkdown(location)} | ${formatDuration(duration)} |`,
      ),
    ].join("\n"),
  );
}

if (failures.length > 0) {
  sections.push("## エラーの詳細");
  for (const { title, location, errors } of failures) {
    sections.push(
      `### ${escapeMarkdown(title)}`,
      escapeMarkdown(location),
      ...formatErrors(errors),
    );
  }
}

if (report.errors.length > 0) {
  sections.push("## テスト以外のエラー", ...formatErrors(report.errors));
}

if (GITHUB_SERVER_URL && GITHUB_REPOSITORY && GITHUB_RUN_ID) {
  const runUrl = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
  sections.push(
    "## HTML レポート",
    `[GitHub Actions の実行ページ](${runUrl})の Artifacts にある \`playwright-report\` をダウンロードすると、ステップごとの詳細を確認できます。`,
  );
}

await writeFile(output, `${sections.join("\n\n")}\n`);
