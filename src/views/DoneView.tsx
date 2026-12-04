import { ExternalLink } from "../components/ExternalLink";
import { orderUrl } from "../lib/links";
import { formatEtb } from "../lib/money";

export function DoneView({
  code,
  totalCents,
  onBack,
  onOpenOrders,
}: {
  code: string;
  totalCents: number;
  onBack: () => void;
  onOpenOrders: () => void;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-[radial-gradient(70%_40%_at_50%_18%,#4A2414,#000_70%)] px-7 pt-18 pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
      <div className="flex size-22 items-center justify-center rounded-full bg-accent">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#000"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
      <h1 className="mt-7 text-[34px] font-bold tracking-[-0.035em]">Order placed.</h1>
      <p className="mt-2 text-[17px] text-ash">
        Order <b className="text-mist">{code}</b> · {formatEtb(totalCents)}
      </p>
      <p className="mt-6 max-w-[300px] text-[15px] leading-relaxed text-ash">
        We&apos;ll send every update to this chat: confirmed, packing, and on its way.
      </p>
      <ExternalLink
        href={orderUrl(code)}
        className="mt-6 inline-flex min-h-11 items-center text-[17px] text-accent"
      >
        Track order ›
      </ExternalLink>
      <button type="button" onClick={onOpenOrders} className="mt-3 min-h-11 text-[17px] text-accent">
        My orders ›
      </button>
      <button type="button" onClick={onBack} className="mt-auto min-h-11 text-[17px] text-accent">
        Back to shop
      </button>
    </div>
  );
}
