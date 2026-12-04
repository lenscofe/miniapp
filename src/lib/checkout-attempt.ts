import { uuid } from "./uuid";

/**
 * One idempotency key per checkout attempt. It is created on the first "Place order" and
 * reused for every retry (even after leaving and reopening the bag), so a request that reached
 * the server before the connection dropped can never create a second order. It is cleared only
 * once an order is confirmed.
 */
let current: string | null = null;

export const checkoutAttempt = {
  key(): string {
    current ??= uuid();
    return current;
  },
  complete() {
    current = null;
  },
};
