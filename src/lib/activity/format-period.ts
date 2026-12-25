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
