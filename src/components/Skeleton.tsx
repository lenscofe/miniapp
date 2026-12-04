import { cn } from "../lib/cn";

/** A pulsing placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-shimmer rounded-lg bg-charcoal", className)} />;
}
