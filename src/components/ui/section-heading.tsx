export function SectionHeading({
  eyebrow,
  as: Heading = "h2",
  children,
}: {
  eyebrow: string;
  as?: "h1" | "h2";
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-bold tracking-[0.16em] text-accent">
        {eyebrow}
      </p>
      <Heading className="font-display text-2xl text-foreground-strong">
        {children}
      </Heading>
    </div>
  );
}
