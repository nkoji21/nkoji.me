import { useEffect } from "react";

import { recordView } from "@/lib/record-view";

export function ViewRecorder({ slug }: { slug: string }) {
  useEffect(() => {
    void recordView(slug);
  }, [slug]);
  return null;
}
