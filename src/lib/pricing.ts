import type { Fulfillment, ShopSettings } from "../api/types";

/**
 * Display-only totals for the bag. The API re-prices every order from the database and its
 * `totalCents` is what the customer pays; this mirrors the same rules so the numbers match.
 */
export interface Quote {
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  /** True when delivery is chosen and the free-delivery threshold has been reached. */
  freeDelivery: boolean;
}

type FeeSettings = Pick<ShopSettings, "deliveryFeeCents" | "freeDeliveryThresholdCents">;

export function quote(subtotalCents: number, fulfillment: Fulfillment, settings: FeeSettings): Quote {
  const qualifies =
    settings.freeDeliveryThresholdCents > 0 && subtotalCents >= settings.freeDeliveryThresholdCents;
  const deliveryFeeCents = fulfillment === "delivery" && !qualifies ? settings.deliveryFeeCents : 0;
  return {
    subtotalCents,
    deliveryFeeCents,
    totalCents: subtotalCents + deliveryFeeCents,
    freeDelivery: fulfillment === "delivery" && qualifies,
  };
}

/** Santim still needed for free delivery, or 0 when there is no threshold or it has been reached. */
export function amountToFreeDelivery(subtotalCents: number, settings: FeeSettings): number {
  if (settings.freeDeliveryThresholdCents <= 0) return 0;
  return Math.max(0, settings.freeDeliveryThresholdCents - subtotalCents);
}
