"use client";

import { ChatCircle } from "@/components/icons";
import { buildWhatsAppUrl } from "@/domain/work-orders";
import { cn } from "@/lib/utils";

export function WhatsAppButton({
  phone,
  message,
  label = "WhatsApp",
  className,
}: {
  phone: string;
  message?: string;
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={buildWhatsAppUrl(phone, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-3 rounded-md text-[13px] font-medium border border-[var(--input-border)] bg-[var(--card)] hover:bg-[var(--surface-hover)] hover:border-[var(--muted-foreground)] transition-colors whitespace-nowrap",
        className
      )}
    >
      <ChatCircle size={15} />
      {label}
    </a>
  );
}
