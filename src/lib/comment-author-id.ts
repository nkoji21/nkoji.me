const ID_LENGTH = 8;

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" });

function toNetwork(ip: string) {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head === "" ? [] : head.split(":");
  const right = tail ? tail.split(":") : [];
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length));
  return [...left, ...zeros.fill("0"), ...right]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}

export async function toAuthorId(ip: string, now: number, secret: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${dayFormat.format(now)} ${toNetwork(ip)}`),
  );
  return btoa(String.fromCharCode(...new Uint8Array(signature))).slice(
    0,
    ID_LENGTH,
  );
}
