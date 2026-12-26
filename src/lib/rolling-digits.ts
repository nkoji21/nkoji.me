export function toRollingDigits(total: number) {
  const digits = String(total);
  const before = String(Math.max(total - 1, 0)).padStart(digits.length, " ");

  return Array.from(digits, (digit, index) => ({
    place: digits.length - index,
    digit,
    previous: before[index],
  }));
}
