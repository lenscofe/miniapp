import type { OrderStatus } from "../api/types";

/** Customer-facing labels. Typed as a full Record so a new API status fails the typecheck. */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  packing: "Packing",
  out_for_delivery: "Out for delivery",
  ready_for_pickup: "Ready for pickup",
  completed: "Completed",
  cancelled: "Cancelled",
};

export type StatusTone = "active" | "ready" | "done" | "cancelled";

export const ORDER_STATUS_TONE: Record<OrderStatus, StatusTone> = {
  new: "active",
  confirmed: "active",
  packing: "active",
  out_for_delivery: "ready",
  ready_for_pickup: "ready",
  completed: "done",
  cancelled: "cancelled",
};

export function statusLabel(status: string): string {
  return ORDER_STATUS_LABEL[status as OrderStatus] ?? status.replace(/_/g, " ");
}
