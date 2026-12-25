import { useEffect } from "react";

declare global {
  interface Window {
    twttr?: { widgets: { load: (el?: HTMLElement) => void } };
  }
}

const WIDGETS_URL = "https://platform.twitter.com/widgets.js";

export function TweetEmbed({ url }: { url: string }) {
  useEffect(() => {
    if (window.twttr) {
      window.twttr.widgets.load();
      return;
    }
    if (document.querySelector(`script[src="${WIDGETS_URL}"]`)) return;
    const script = document.createElement("script");
    script.src = WIDGETS_URL;
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return (
    <div className="flex justify-center">
      <blockquote className="twitter-tweet" data-lang="ja" data-dnt="true">
        <a href={url}>{url}</a>
      </blockquote>
    </div>
  );
}
