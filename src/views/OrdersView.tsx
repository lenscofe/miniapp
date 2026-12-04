import { getMyOrders } from "../api/client";
import { errorMessage } from "../api/errors";
import type { OrderSummary } from "../api/types";
import { ExternalLink } from "../components/ExternalLink";
import { Skeleton } from "../components/Skeleton";
import { StatusAction } from "../components/StatusScreen";
import { useBackButton } from "../hooks/useBackButton";
import { useResource } from "../hooks/useResource";
import { cn } from "../lib/cn";
import { orderUrl } from "../lib/links";
import { formatEtb } from "../lib/money";
import { ORDER_STATUS_TONE, statusLabel, type StatusTone } from "../lib/order-status";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const TONE_CLASS: Record<StatusTone, string> = {
  active: "bg-accent/15 text-accent",
  ready: "bg-accent text-ink",
  done: "bg-charcoal text-ash",
  cancelled: "bg-charcoal text-fog",
};

export function OrdersView({ onBack }: { onBack: () => void }) {
  useBackButton(onBack);
  const orders = useResource(getMyOrders);

  return (
    <div className="px-4 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <button type="button" onClick={onBack} className="min-h-11 text-[17px] text-accent">
        ‹ Shop
      </button>
      <h1 className="mx-1 mt-1 mb-4 text-[34px] font-bold tracking-[-0.035em]">Your orders.</h1>

      {orders.status === "loading" && <OrdersSkeleton />}

      {orders.status === "error" && (
        <div
          role="alert"
          className="flex flex-col items-center gap-2 rounded-[20px] bg-surface px-6 py-8 text-center"
        >
          <p className="text-[17px] font-semibold">Couldn&apos;t load your orders.</p>
          <p className="text-[15px] text-ash">{errorMessage(orders.error)}</p>
          <StatusAction onClick={orders.retry}>Try again</StatusAction>
        </div>
      )}

      {orders.status === "ready" &&
        (orders.data.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-[20px] bg-surface px-6 py-8 text-center">
            <p className="text-[17px] font-semibold">No orders yet.</p>
            <p className="text-[15px] text-ash">Orders you place here will show up with live status.</p>
            <StatusAction onClick={onBack}>Browse beans</StatusAction>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-charcoal overflow-hidden rounded-[20px] bg-surface">
              {orders.data.map((o) => (
                <OrderRow key={o.code} order={o} />
              ))}
            </ul>
            <p className="mx-1 mt-3 text-[13px] text-fog">Your most recent orders. Tap one for details.</p>
          </>
        ))}
    </div>
  );
}

function OrderRow({ order }: { order: OrderSummary }) {
  return (
    <li>
      <ExternalLink href={orderUrl(order.code)} className="block px-4 py-3.5 active:bg-charcoal/60">
        <span className="flex items-center justify-between gap-3">
          <span className="text-[17px] font-semibold tracking-tight">{order.code}</span>
          <span className="text-[15px] font-semibold whitespace-nowrap">{formatEtb(order.totalCents)}</span>
        </span>
        <span className="mt-1 flex items-center justify-between gap-3">
          <span className="truncate text-[13px] text-ash">
            {formatDate(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? "bag" : "bags"} ·{" "}
            {order.fulfillment === "delivery" ? "Delivery" : "Pickup"}
          </span>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
              TONE_CLASS[ORDER_STATUS_TONE[order.status] ?? "done"],
            )}
          >
            {statusLabel(order.status)}
          </span>
        </span>
      </ExternalLink>
    </li>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : dateFormat.format(d);
}

function OrdersSkeleton() {
  return (
    <ul
      className="divide-y divide-charcoal overflow-hidden rounded-[20px] bg-surface"
      aria-busy="true"
      aria-label="Loading your orders"
    >
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex flex-col gap-2 px-4 py-3.5">
          <span className="flex justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </span>
          <span className="flex justify-between">
            <Skeleton className="h-3 w-44" />
            <Skeleton className="h-4 w-16 rounded-full" />
          </span>
        </li>
      ))}
    </ul>
  );
}
