export const MAX_LIKES_PER_REQUEST = 100;

export function parseLikeCount(body: unknown): number | null {
  if (typeof body !== "object" || body === null || !("count" in body)) {
    return null;
  }
  const { count } = body;
  if (typeof count !== "number" || !Number.isInteger(count)) return null;
  if (count < 1 || count > MAX_LIKES_PER_REQUEST) return null;
  return count;
}
