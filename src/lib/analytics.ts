import { SITE_URL } from "./site";

const BEACON_URL = "https://static.cloudflareinsights.com/beacon.min.js";
const TOKEN = "4b4669bbe09d45dc88baa959af55611a";
const STORAGE_KEY = "nkoji:analytics";
const QUERY_KEY = "analytics";

export function isOptedOut() {
  const requested = new URLSearchParams(location.search).get(QUERY_KEY);
  try {
    if (requested === "off" || requested === "on") {
      localStorage.setItem(STORAGE_KEY, requested);
    }
    return localStorage.getItem(STORAGE_KEY) === "off";
  } catch {
    return requested === "off";
  }
}

export function startAnalytics() {
  if (location.origin !== SITE_URL || isOptedOut()) return;
  if (document.querySelector(`script[src="${BEACON_URL}"]`)) return;

  const script = document.createElement("script");
  script.type = "module";
  script.src = BEACON_URL;
  script.dataset.cfBeacon = JSON.stringify({ token: TOKEN });
  document.head.appendChild(script);
}
