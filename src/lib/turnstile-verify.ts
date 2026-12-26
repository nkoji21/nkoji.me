const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type VerifyInput = { token: string; ip: string | undefined; secret: string };

export async function verifyTurnstile({ token, ip, secret }: VerifyInput) {
  const response = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret, response: token, remoteip: ip }),
  });
  const result: { success?: boolean } = await response.json();
  return result.success === true;
}
