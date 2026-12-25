"use client";

import Script from "next/script";
import { useEffect } from "react";

declare global {
  interface Window {
    twttr?: { widgets: { load: (el?: HTMLElement) => void } };
  }
}

export function TweetEmbed({ url }: { url: string }) {
  useEffect(() => {
    window.twttr?.widgets.load();
  }, []);

  return (
    <div className="flex justify-center">
      <blockquote className="twitter-tweet" data-lang="ja" data-dnt="true">
        <a href={url}>{url}</a>
      </blockquote>
      <Script
        src="https://platform.twitter.com/widgets.js"
        strategy="lazyOnload"
      />
    </div>
  );
}
