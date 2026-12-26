import { useEffect, useState } from "react";

import type { PostStat } from "@/lib/post-stats";

async function fetchPostStats(signal: AbortSignal) {
  const response = await fetch("/api/stats", { signal });
  if (!response.ok) throw new Error(`/api/stats ${response.status}`);
  const { stats }: { stats: Record<string, PostStat> } = await response.json();
  return stats;
}

export function usePostStats() {
  const [stats, setStats] = useState<Record<string, PostStat>>({});

  useEffect(() => {
    const controller = new AbortController();
    fetchPostStats(controller.signal).then(setStats, () => {});
    return () => controller.abort();
  }, []);

  return stats;
}
