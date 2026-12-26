import { toRollingDigits } from "@/lib/rolling-digits";

export function LikeCount({
  total,
  presses,
}: {
  total: number | null;
  presses: number;
}) {
  return (
    <span className="h-[1lh]">
      <span className="sr-only">{total}</span>
      {total === null ? null : (
        <span aria-hidden="true" className="flex tabular-nums">
          {toRollingDigits(total).map(({ place, digit, previous }) => {
            const rolling = presses > 0 && digit !== previous;
            return (
              <span key={place} className="relative overflow-hidden">
                <span
                  key={rolling ? presses : 0}
                  className={`block ${rolling ? "anim-like-digit-in" : ""}`}
                >
                  {digit}
                </span>
                {rolling ? (
                  <span
                    key={`out-${presses}`}
                    className="absolute inset-0 anim-like-digit-out"
                  >
                    {previous}
                  </span>
                ) : null}
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
