import { SITE_URL } from "./site";

const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SITE_KEY = "0x4AAAAAAHCKegAdWFae0w64";
const TEST_SITE_KEY = "1x00000000000000000000AA";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  appearance: "interaction-only";
  size: "flexible";
  language: string;
  callback: (token: string) => void;
  "error-callback": () => boolean;
  "timeout-callback": () => void;
  "unsupported-callback": () => void;
  "before-interactive-callback": () => void;
};

type Turnstile = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | null = null;

export function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error("Turnstile を読み込めません"));
    };
    script.src = SCRIPT_URL;
    script.addEventListener("load", () =>
      window.turnstile ? resolve(window.turnstile) : fail(),
    );
    script.addEventListener("error", fail);
    document.head.appendChild(script);
  });
  return loading;
}

export async function requestTurnstileToken(
  container: HTMLElement,
  onInteractiveChange: (interactive: boolean) => void,
): Promise<string> {
  const turnstile = await loadTurnstile();
  let widgetId = "";
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("Turnstile の確認に失敗しました"));
      widgetId = turnstile.render(container, {
        sitekey: location.origin === SITE_URL ? SITE_KEY : TEST_SITE_KEY,
        action: "comment",
        appearance: "interaction-only",
        size: "flexible",
        language: "ja",
        callback: resolve,
        "error-callback": () => {
          fail();
          return true;
        },
        "timeout-callback": fail,
        "unsupported-callback": fail,
        "before-interactive-callback": () => onInteractiveChange(true),
      });
    });
  } finally {
    onInteractiveChange(false);
    if (widgetId) turnstile.remove(widgetId);
  }
}
