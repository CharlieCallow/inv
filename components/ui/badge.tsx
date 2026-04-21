import { cn } from "@/lib/cn";
import * as React from "react";

type Tone = "default" | "success" | "warning" | "danger" | "muted";

const tones: Record<Tone, string> = {
  default: "bg-primary/10 text-primary",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-800",
  muted: "bg-muted text-muted-foreground",
};

export function Badge({
  className,
  tone = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function statusTone(
  status: "draft" | "issued" | "paid" | "partially_paid" | "overdue" | "void",
): Tone {
  switch (status) {
    case "paid":
      return "success";
    case "overdue":
      return "danger";
    case "partially_paid":
    case "issued":
      return "warning";
    case "void":
    case "draft":
      return "muted";
  }
}
