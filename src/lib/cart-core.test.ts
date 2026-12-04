import { describe, expect, it } from "vitest";
import type { CatalogProduct } from "../api/types";
import {
  addLine,
  cartTotals,
  MAX_LINES,
  MAX_QTY,
  reconcile,
  sanitizeLines,
  setLineQuantity,
  toCartItem,
  type CartItem,
  type CartLine,
} from "./cart-core";

const guji: CartItem = {
  variantId: "v-guji-250",
  productSlug: "guji",
  productName: "Guji",
  sizeGrams: 250,
  priceCents: 95000,
  bagColor: "#3B2418",
};
const yirga: CartItem = {
  ...guji,
  variantId: "v-yirga-500",
  productSlug: "yirgacheffe",
  productName: "Yirgacheffe",
  sizeGrams: 500,
  priceCents: 170000,
};

describe("addLine", () => {
  it("adds a new line with quantity 1 by default", () => {
    expect(addLine([], guji)).toEqual([{ ...guji, quantity: 1 }]);
  });

  it("increments an existing line instead of duplicating it", () => {
    const lines = addLine(addLine([], guji), guji, 2);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.quantity).toBe(3);
  });

  it("caps quantity at the API limit", () => {
    expect(addLine([], guji, 999)[0]!.quantity).toBe(MAX_QTY);
    expect(addLine([{ ...guji, quantity: MAX_QTY }], guji)[0]!.quantity).toBe(MAX_QTY);
  });

  it("does not exceed the API's line limit", () => {
    const full: CartLine[] = Array.from({ length: MAX_LINES }, (_, i) => ({
      ...guji,
      variantId: `v${i}`,
      quantity: 1,
    }));
    expect(addLine(full, yirga)).toHaveLength(MAX_LINES);
  });

  it("does not mutate the input", () => {
    const lines: CartLine[] = [{ ...guji, quantity: 1 }];
    addLine(lines, guji);
    expect(lines[0]!.quantity).toBe(1);
  });
});

describe("setLineQuantity", () => {
  const lines: CartLine[] = [
    { ...guji, quantity: 2 },
    { ...yirga, quantity: 1 },
  ];

  it("sets the quantity of one line", () => {
    expect(setLineQuantity(lines, guji.variantId, 5).map((l) => l.quantity)).toEqual([5, 1]);
  });

  it("removes the line at zero or below", () => {
    expect(setLineQuantity(lines, guji.variantId, 0)).toEqual([{ ...yirga, quantity: 1 }]);
    expect(setLineQuantity(lines, guji.variantId, -3)).toHaveLength(1);
  });

  it("caps at the API limit", () => {
    expect(setLineQuantity(lines, guji.variantId, 51)[0]!.quantity).toBe(MAX_QTY);
  });
});

describe("cartTotals", () => {
  it("sums bags and santim", () => {
    expect(
      cartTotals([
        { ...guji, quantity: 2 },
        { ...yirga, quantity: 1 },
      ]),
    ).toEqual({
      count: 3,
      subtotalCents: 2 * 95000 + 170000,
    });
  });

  it("is zero for an empty bag", () => {
    expect(cartTotals([])).toEqual({ count: 0, subtotalCents: 0 });
  });
});

describe("sanitizeLines", () => {
  it("keeps valid lines and drops malformed or duplicate ones", () => {
    const valid = { ...guji, quantity: 2 };
    expect(
      sanitizeLines([
        valid,
        { ...valid },
        null,
        "x",
        { ...yirga, quantity: 0 },
        { ...yirga, priceCents: "1" },
        { variantId: "x" },
      ]),
    ).toEqual([valid]);
  });

  it("returns an empty bag for non-arrays", () => {
    expect(sanitizeLines({})).toEqual([]);
    expect(sanitizeLines(undefined)).toEqual([]);
  });

  it("clamps stored quantities", () => {
    expect(sanitizeLines([{ ...guji, quantity: 500 }])[0]!.quantity).toBe(MAX_QTY);
  });
});

describe("reconcile", () => {
  const product = (overrides: Partial<CatalogProduct> = {}): CatalogProduct => ({
    id: "p1",
    slug: "guji",
    name: "Guji",
    roast: "medium",
    region: "Guji",
    process: null,
    altitude: null,
    variety: null,
    tagline: "",
    tastingNotes: [],
    description: "",
    imageUrl: null,
    details: {
      storyTitle: "",
      producer: "",
      harvest: "",
      acidity: 0,
      body: 0,
      sweetness: 0,
      brewMethods: [],
      brewGuide: [],
      gallery: [],
    },
    bagColor: "#3B2418",
    fromPriceCents: 95000,
    variants: [{ id: guji.variantId, sizeGrams: 250, priceCents: 95000, inStock: true }],
    ...overrides,
  });

  it("returns the same array when nothing changed", () => {
    const lines: CartLine[] = [{ ...guji, quantity: 1 }];
    expect(reconcile(lines, [product()])).toBe(lines);
  });

  it("refreshes prices and names from the catalogue", () => {
    const lines: CartLine[] = [{ ...guji, quantity: 2 }];
    const next = reconcile(lines, [
      product({
        name: "Guji Natural",
        variants: [{ id: guji.variantId, sizeGrams: 250, priceCents: 99000, inStock: true }],
      }),
    ]);
    expect(next).toEqual([{ ...guji, productName: "Guji Natural", priceCents: 99000, quantity: 2 }]);
  });

  it("drops sizes that were removed or sold out", () => {
    const lines: CartLine[] = [
      { ...guji, quantity: 1 },
      { ...yirga, quantity: 1 },
    ];
    expect(
      reconcile(lines, [
        product({ variants: [{ id: guji.variantId, sizeGrams: 250, priceCents: 95000, inStock: false }] }),
      ]),
    ).toEqual([]);
  });

  it("builds cart items from catalogue data", () => {
    const p = product();
    expect(toCartItem(p, p.variants[0]!)).toEqual(guji);
  });
});
