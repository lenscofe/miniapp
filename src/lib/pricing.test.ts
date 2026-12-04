import { describe, expect, it } from "vitest";
import { amountToFreeDelivery, quote } from "./pricing";

const settings = { deliveryFeeCents: 15000, freeDeliveryThresholdCents: 0 };

describe("quote", () => {
  it("adds the delivery fee for delivery", () => {
    expect(quote(190000, "delivery", settings)).toEqual({
      subtotalCents: 190000,
      deliveryFeeCents: 15000,
      totalCents: 205000,
      freeDelivery: false,
    });
  });

  it("charges nothing for pickup", () => {
    expect(quote(190000, "pickup", settings)).toMatchObject({
      deliveryFeeCents: 0,
      totalCents: 190000,
      freeDelivery: false,
    });
  });

  it("treats a zero threshold as 'no free delivery'", () => {
    expect(quote(10_000_000, "delivery", settings).deliveryFeeCents).toBe(15000);
  });

  it("waives the fee at or above the threshold", () => {
    const withThreshold = { ...settings, freeDeliveryThresholdCents: 300000 };
    expect(quote(299999, "delivery", withThreshold)).toMatchObject({
      deliveryFeeCents: 15000,
      freeDelivery: false,
    });
    expect(quote(300000, "delivery", withThreshold)).toMatchObject({
      deliveryFeeCents: 0,
      totalCents: 300000,
      freeDelivery: true,
    });
    expect(quote(300000, "pickup", withThreshold).freeDelivery).toBe(false);
  });
});

describe("amountToFreeDelivery", () => {
  it("is 0 without a threshold", () => {
    expect(amountToFreeDelivery(1000, settings)).toBe(0);
  });

  it("counts down to the threshold", () => {
    const withThreshold = { ...settings, freeDeliveryThresholdCents: 300000 };
    expect(amountToFreeDelivery(100000, withThreshold)).toBe(200000);
    expect(amountToFreeDelivery(400000, withThreshold)).toBe(0);
  });
});
