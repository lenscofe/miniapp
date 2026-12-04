import { describe, expect, it } from "vitest";
import { formatEtb, formatGrams } from "./money";

describe("formatEtb", () => {
  it("formats santim as ETB with grouping", () => {
    expect(formatEtb(125000)).toBe("1,250 ETB");
    expect(formatEtb(90000)).toBe("900 ETB");
    expect(formatEtb(0)).toBe("0 ETB");
  });

  it("keeps santim when present", () => {
    expect(formatEtb(125050)).toBe("1,250.5 ETB");
    expect(formatEtb(99)).toBe("0.99 ETB");
  });
});

describe("formatGrams", () => {
  it("uses kg for whole kilograms", () => {
    expect(formatGrams(250)).toBe("250g");
    expect(formatGrams(1000)).toBe("1kg");
    expect(formatGrams(2000)).toBe("2kg");
    expect(formatGrams(1500)).toBe("1500g");
  });
});
