import type { ReactNode } from "react";
import { Glyph } from "./Glyph";

/** Full-height centred message: empty states, errors, "open in Telegram". */
export function StatusScreen({
  title,
  children,
  action,
  glyph = true,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  glyph?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
      {glyph && <Glyph className="w-10 text-mist" />}
      <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
      {children && <div className="max-w-[320px] text-[15px] leading-relaxed text-ash">{children}</div>}
      {action}
    </div>
  );
}

/** The primary call to action inside a StatusScreen. */
export function StatusAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-2 min-h-11 rounded-full bg-charcoal px-6 text-[17px] font-semibold text-accent"
    >
      {children}
    </button>
  );
}
