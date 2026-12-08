const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parse(value: string) {
  const [year, month] = value.split(".");
  return { year, month: month ? MONTHS[Number(month) - 1] : undefined };
}

/**
 * 年は見出しに出すので省き、月だけにする。日までは書かない。
 *   2026.12            → Dec
 *   2026.03 –          → Mar –
 *   2025.03 – 2025.10  → Mar – Oct
 *   2024.08 – 2025.04  → Aug – Apr 2025（年をまたぐときだけ終わりの年を残す）
 *   2012               → 空（見出しと同じになるので出さない）
 */
export function formatPeriod(period: string) {
  const [startText, endText] = period.split("–").map((s) => s.trim());
  const start = parse(startText);
  const startLabel = start.month ?? "";

  if (endText === undefined) return startLabel;
  if (endText === "") return `${startLabel} –`;

  const end = parse(endText);
  const endLabel =
    end.year === start.year
      ? end.month
      : [end.month, end.year].filter(Boolean).join(" ");
  return `${startLabel} – ${endLabel}`;
}
