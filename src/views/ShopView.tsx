import { useState } from "react";
import type { CatalogProduct, MiniAppSettings } from "../api/types";
import { BagArt, ProductThumb } from "../components/BagArt";
import { Wordmark } from "../components/Glyph";
import { QuantityStepper } from "../components/QuantityStepper";
import { Skeleton } from "../components/Skeleton";
import { cart, useCart } from "../lib/cart";
import { MAX_QTY, toCartItem } from "../lib/cart-core";
import { formatEtb, formatGrams } from "../lib/money";
import { haptic } from "../lib/telegram";

export function ShopView({
  products,
  settings,
  onOpenBag,
  onOpenOrders,
}: {
  products: CatalogProduct[];
  settings: MiniAppSettings;
  onOpenBag: () => void;
  onOpenOrders: () => void;
}) {
  const { count, subtotalCents } = useCart();
  const featured = products.find((p) => p.variants.some((v) => v.inStock)) ?? products[0];

  return (
    <div className="px-4 pt-4 pb-32">
      <ShopHeader onOpenOrders={onOpenOrders} />
      <h1 className="mx-1 mt-3.5 mb-4 text-[34px] font-bold tracking-[-0.035em]">Shop</h1>

      {!settings.acceptingOrders && (
        <p
          role="status"
          className="mb-4 rounded-[14px] bg-surface px-4 py-3.5 text-[15px] leading-relaxed text-ash"
        >
          We&apos;re not taking orders right now. You can still browse, and we&apos;ll be back soon.
        </p>
      )}

      {featured && (
        <div className="flex overflow-hidden rounded-3xl bg-[radial-gradient(80%_70%_at_70%_100%,#6A2E16,#1C1C1E_70%)] pt-6 pl-5">
          <div className="flex min-w-0 flex-1 flex-col pb-5">
            <span className="text-xs font-semibold text-accent">NEW HARVEST</span>
            <span className="mt-1 text-[28px] font-bold tracking-[-0.035em]">{featured.name}.</span>
            <span className="mt-0.5 text-[15px] text-ash">{featured.tagline}</span>
            <QuickAdd product={featured} className="mt-4 self-start" />
          </div>
          <BagArt
            imageUrl={featured.imageUrl}
            bagColor={featured.bagColor}
            name={featured.name}
            priority
            className="[container-type:inline-size] aspect-[6/7] w-[120px] shrink-0 self-end"
          />
        </div>
      )}

      <h2 className="mx-1 mt-7 mb-2.5 text-[22px] font-bold tracking-[-0.03em]">All beans</h2>
      {products.length === 0 ? (
        <p className="rounded-[20px] bg-surface px-4 py-6 text-center text-[15px] text-ash">
          No beans available right now. Check back soon.
        </p>
      ) : (
        <ul className="divide-y divide-charcoal overflow-hidden rounded-[20px] bg-surface">
          {products.map((p) => (
            <ProductRow key={p.id} product={p} />
          ))}
        </ul>
      )}

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[520px] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onOpenBag}
            className="flex min-h-14 w-full items-center justify-between rounded-[18px] bg-mist px-5 text-[17px] font-semibold text-ink shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
          >
            <span>View bag · {count}</span>
            <span>{formatEtb(subtotalCents)}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function ShopHeader({ onOpenOrders }: { onOpenOrders?: () => void }) {
  return (
    <div className="flex min-h-9 items-center justify-between px-1">
      <Wordmark className="text-[17px] text-mist" title="LENS" />
      {onOpenOrders && (
        <button type="button" onClick={onOpenOrders} className="-mr-1 min-h-9 px-1 text-[17px] text-accent">
          My orders
        </button>
      )}
    </div>
  );
}

function ProductRow({ product }: { product: CatalogProduct }) {
  const { lines } = useCart();
  const [variantId, setVariantId] = useState(
    () => product.variants.find((v) => v.inStock)?.id ?? product.variants[0]?.id,
  );
  const variant = product.variants.find((v) => v.id === variantId);
  const qty = lines.find((l) => l.variantId === variantId)?.quantity ?? 0;

  return (
    <li className="flex gap-3.5 p-3.5">
      <ProductThumb imageUrl={product.imageUrl} bagColor={product.bagColor} />
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold">{product.name}</p>
        <p className="mt-0.5 truncate text-[13px] text-ash">{product.tastingNotes.slice(0, 2).join(", ")}</p>
        <div role="group" aria-label={`${product.name} size`} className="mt-2 flex flex-wrap gap-1.5">
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={v.id === variantId}
              disabled={!v.inStock}
              onClick={() => setVariantId(v.id)}
              className={`min-h-8 rounded-full px-3 text-[13px] font-medium disabled:opacity-35 ${v.id === variantId ? "bg-mist text-ink" : "bg-charcoal text-silver"}`}
            >
              {formatGrams(v.sizeGrams)}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-end justify-between gap-2">
        <span className="text-[15px] font-semibold whitespace-nowrap">
          {variant ? formatEtb(variant.priceCents) : "—"}
        </span>
        {variant && <RowStepper product={product} variant={variant} qty={qty} />}
      </div>
    </li>
  );
}

function RowStepper({
  product,
  variant,
  qty,
}: {
  product: CatalogProduct;
  variant: CatalogProduct["variants"][number];
  qty: number;
}) {
  const add = () => {
    haptic();
    cart.add(toCartItem(product, variant));
  };
  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={add}
        disabled={!variant.inStock}
        aria-label={variant.inStock ? `Add ${product.name} ${formatGrams(variant.sizeGrams)}` : undefined}
        className="min-h-9 min-w-16 rounded-full bg-charcoal px-3 text-[15px] font-semibold text-accent disabled:opacity-40"
      >
        {variant.inStock ? "Add" : "Sold out"}
      </button>
    );
  }
  return (
    <QuantityStepper
      quantity={qty}
      label={`${product.name} ${formatGrams(variant.sizeGrams)}`}
      onDecrement={() => cart.setQuantity(variant.id, qty - 1)}
      onIncrement={add}
      incrementDisabled={qty >= MAX_QTY || !variant.inStock}
    />
  );
}

function QuickAdd({ product, className }: { product: CatalogProduct; className?: string }) {
  const v = product.variants.find((x) => x.inStock);
  if (!v) return null;
  return (
    <button
      type="button"
      className={`min-h-10 rounded-full bg-accent px-5 text-[15px] font-semibold text-ink ${className ?? ""}`}
      onClick={() => {
        haptic();
        cart.add(toCartItem(product, v));
      }}
    >
      Add {formatGrams(v.sizeGrams)} · {formatEtb(v.priceCents)}
    </button>
  );
}

/** Same layout as the shop, while the catalogue and settings load. */
export function ShopSkeleton() {
  return (
    <div className="px-4 pt-4 pb-32" aria-busy="true" aria-label="Loading the shop">
      <ShopHeader />
      <h1 className="mx-1 mt-3.5 mb-4 text-[34px] font-bold tracking-[-0.035em]">Shop</h1>
      <div className="flex overflow-hidden rounded-3xl bg-[radial-gradient(80%_70%_at_70%_100%,#2a1a12,#1C1C1E_70%)] pt-6 pl-5">
        <div className="flex flex-1 flex-col gap-2.5 pb-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-2 h-10 w-40 rounded-full" />
        </div>
        <Skeleton className="aspect-[6/7] w-[120px] self-end rounded-none rounded-tl-[22px]" />
      </div>
      <h2 className="mx-1 mt-7 mb-2.5 text-[22px] font-bold tracking-[-0.03em]">All beans</h2>
      <ul className="divide-y divide-charcoal overflow-hidden rounded-[20px] bg-surface">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="flex gap-3.5 p-3.5">
            <Skeleton className="size-13 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-40" />
              <div className="mt-1 flex gap-1.5">
                <Skeleton className="h-8 w-14 rounded-full" />
                <Skeleton className="h-8 w-14 rounded-full" />
                <Skeleton className="h-8 w-12 rounded-full" />
              </div>
            </div>
            <div className="flex flex-col items-end justify-between">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-9 w-16 rounded-full" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
