import type { CatalogProduct } from "../api/types";

/**
 * Pure bag operations. Prices in the bag are a display snapshot; the API re-prices orders.
 * The store in cart.ts persists these lines to localStorage.
 */
export interface CartLine {
  variantId: string;
  productSlug: string;
  productName: string;
  sizeGrams: number;
  priceCents: number;
  bagColor: string;
  quantity: number;
}

export type CartItem = Omit<CartLine, "quantity">;

/** Matches the API's per-line limit. */
export const MAX_QTY = 50;
/** Matches the API's limit on distinct lines per order. */
export const MAX_LINES = 30;

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(0, Math.floor(n)));

export function addLine(lines: readonly CartLine[], item: CartItem, quantity = 1): CartLine[] {
  const existing = lines.find((l) => l.variantId === item.variantId);
  if (existing) {
    return lines.map((l) =>
      l.variantId === item.variantId ? { ...l, ...item, quantity: clampQty(l.quantity + quantity) } : l,
    );
  }
  const qty = clampQty(quantity);
  if (qty === 0 || lines.length >= MAX_LINES) return [...lines];
  return [...lines, { ...item, quantity: qty }];
}

export function setLineQuantity(lines: readonly CartLine[], variantId: string, quantity: number): CartLine[] {
  const qty = clampQty(quantity);
  return qty === 0
    ? lines.filter((l) => l.variantId !== variantId)
    : lines.map((l) => (l.variantId === variantId ? { ...l, quantity: qty } : l));
}

export function cartTotals(lines: readonly CartLine[]): { count: number; subtotalCents: number } {
  let count = 0;
  let subtotalCents = 0;
  for (const l of lines) {
    count += l.quantity;
    subtotalCents += l.priceCents * l.quantity;
  }
  return { count, subtotalCents };
}

/** Accepts only well-formed lines from untrusted storage. */
export function sanitizeLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: CartLine[] = [];
  for (const raw of value as unknown[]) {
    if (!raw || typeof raw !== "object") continue;
    const l = raw as Record<string, unknown>;
    if (
      typeof l.variantId !== "string" ||
      seen.has(l.variantId) ||
      typeof l.productSlug !== "string" ||
      typeof l.productName !== "string" ||
      typeof l.bagColor !== "string" ||
      !Number.isInteger(l.sizeGrams) ||
      !Number.isInteger(l.priceCents) ||
      !Number.isInteger(l.quantity) ||
      (l.quantity as number) <= 0
    ) {
      continue;
    }
    seen.add(l.variantId);
    out.push({
      variantId: l.variantId,
      productSlug: l.productSlug,
      productName: l.productName,
      bagColor: l.bagColor,
      sizeGrams: l.sizeGrams as number,
      priceCents: l.priceCents as number,
      quantity: clampQty(l.quantity as number),
    });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

/**
 * Brings a saved bag up to date with the live catalogue: refreshes names and prices, and drops
 * sizes that were removed or sold out since the bag was filled. Returns the same array when
 * nothing changed, so callers can skip a write.
 */
export function reconcile(
  lines: readonly CartLine[],
  products: readonly CatalogProduct[],
): readonly CartLine[] {
  const index = new Map<string, CartItem & { inStock: boolean }>();
  for (const p of products) {
    for (const v of p.variants) {
      index.set(v.id, {
        variantId: v.id,
        productSlug: p.slug,
        productName: p.name,
        sizeGrams: v.sizeGrams,
        priceCents: v.priceCents,
        bagColor: p.bagColor,
        inStock: v.inStock,
      });
    }
  }
  let changed = false;
  const next: CartLine[] = [];
  for (const line of lines) {
    const live = index.get(line.variantId);
    if (!live || !live.inStock) {
      changed = true;
      continue;
    }
    const { inStock: _inStock, ...item } = live;
    const updated = { ...line, ...item };
    if (
      updated.priceCents !== line.priceCents ||
      updated.productName !== line.productName ||
      updated.productSlug !== line.productSlug ||
      updated.sizeGrams !== line.sizeGrams ||
      updated.bagColor !== line.bagColor
    ) {
      changed = true;
    }
    next.push(updated);
  }
  return changed ? next : lines;
}

export function toCartItem(product: CatalogProduct, variant: CatalogProduct["variants"][number]): CartItem {
  return {
    variantId: variant.id,
    productSlug: product.slug,
    productName: product.name,
    sizeGrams: variant.sizeGrams,
    priceCents: variant.priceCents,
    bagColor: product.bagColor,
  };
}
