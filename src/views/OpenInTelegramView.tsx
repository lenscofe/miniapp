import { StatusScreen } from "../components/StatusScreen";
import { botUrl } from "../lib/links";
import { env } from "../env";

/** Shown when the app is opened in a normal browser in production. */
export function OpenInTelegramView({ detail }: { detail?: string }) {
  return (
    <StatusScreen
      title="Open in Telegram"
      action={
        <div className="mt-2 flex flex-col items-center gap-3">
          <a
            href={botUrl()}
            className="flex min-h-12 items-center rounded-full bg-accent px-6 text-[17px] font-semibold text-ink"
          >
            Open @{env.botUsername}
          </a>
          <a href={env.webUrl} className="min-h-11 text-[17px] leading-[44px] text-accent">
            Or order on our website ›
          </a>
        </div>
      }
    >
      <p>This shop runs inside the LENS bot on Telegram. Open it there to browse and order.</p>
      {detail && <p className="mt-3 text-[13px] text-fog">{detail}</p>}
    </StatusScreen>
  );
}
