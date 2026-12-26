import { IconChat, IconEye, IconHeartOutline } from "@/components/icons";
import type { PostStat } from "@/lib/post-stats";

function Stat({
  icon: Icon,
  label,
  count,
}: {
  icon: typeof IconEye;
  label: string;
  count: number;
}) {
  if (count === 0) return null;
  return (
    <span className="flex items-center gap-1">
      <Icon className="size-4" />
      <span className="sr-only">{label}</span>
      {count.toLocaleString("ja-JP")}
    </span>
  );
}

export function PostStats({ stat }: { stat: PostStat }) {
  return (
    <p className="flex gap-3 tabular-nums">
      <Stat icon={IconHeartOutline} label="いいね" count={stat.likes} />
      <Stat icon={IconChat} label="コメント" count={stat.comments} />
      <Stat icon={IconEye} label="表示" count={stat.views} />
    </p>
  );
}
