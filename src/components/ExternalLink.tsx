import type { ReactNode } from "react";
import { openExternal } from "../lib/telegram";

/**
 * A real link (long-press, copy and middle-click keep working) that opens through Telegram's
 * openLink when running inside Telegram.
 */
export function ExternalLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        openExternal(href);
      }}
    >
      {children}
    </a>
  );
}
