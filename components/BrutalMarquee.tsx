"use client";

interface BrutalMarqueeProps {
  items: string[];
  variant?: "dark" | "lime" | "yellow";
}

export default function BrutalMarquee({
  items,
  variant = "dark",
}: BrutalMarqueeProps) {
  const bgClass =
    variant === "lime"
      ? "bg-[#A3E635] text-[#141413]"
      : variant === "yellow"
        ? "bg-[#FACC15] text-[#141413]"
        : "bg-[#141413] text-[#A3E635]";

  const trackItems = [...items, ...items, ...items, ...items];

  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden border-y-[3px] border-[#141413] py-3 select-none ${bgClass}`}
    >
      <div className="flex w-max animate-brutal-marquee items-center gap-8">
        {trackItems.map((text, idx) => (
          <span
            key={`${text}-${idx}`}
            className="inline-flex items-center gap-8 font-mono text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] whitespace-nowrap"
          >
            <span>{text}</span>
            <span className="inline-block w-2.5 h-2.5 bg-current" />
          </span>
        ))}
      </div>
    </div>
  );
}
