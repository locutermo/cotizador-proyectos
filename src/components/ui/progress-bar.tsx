"use client";

import { cn } from "@/lib/utils";

export function ProgressBar({
  percent,
  color = "var(--success)",
  heightClass = "h-1.5",
  className,
}: {
  percent: number;
  color?: string;
  heightClass?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={cn(
        "w-full rounded-full bg-[var(--background)] overflow-hidden",
        heightClass,
        className
      )}
    >
      <div
        className="h-full transition-all"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}
