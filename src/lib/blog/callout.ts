export const CALLOUT_LABELS = {
  info: "補足",
  warn: "注意",
  alert: "警告",
} as const;

export type CalloutName = keyof typeof CALLOUT_LABELS;

export function isCalloutName(name: string): name is CalloutName {
  return Object.hasOwn(CALLOUT_LABELS, name);
}
