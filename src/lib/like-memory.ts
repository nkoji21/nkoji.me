const toKey = (slug: string) => `likes:${slug}`;

export function rememberLikes(slug: string, total: number) {
  try {
    sessionStorage.setItem(toKey(slug), String(total));
  } catch {}
}

export function recallLikes(slug: string): number | null {
  try {
    const total = Number(sessionStorage.getItem(toKey(slug)));
    return Number.isInteger(total) && total > 0 ? total : null;
  } catch {
    return null;
  }
}

export function forgetLikes(slug: string) {
  try {
    sessionStorage.removeItem(toKey(slug));
  } catch {}
}

const toLikedKey = (slug: string) => `liked:${slug}`;

export function rememberLiked(slug: string) {
  try {
    localStorage.setItem(toLikedKey(slug), "1");
  } catch {}
}

export function hasLiked(slug: string) {
  try {
    return localStorage.getItem(toLikedKey(slug)) === "1";
  } catch {
    return false;
  }
}
