import { beforeEach, describe, expect, it, vi } from "vitest";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

const item = {
  variantId: "v1",
  productSlug: "guji",
  productName: "Guji",
  sizeGrams: 250,
  priceCents: 95000,
  bagColor: "#3B2418",
};

describe("cart store", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("localStorage", memoryStorage());
  });

  it("persists changes to localStorage", async () => {
    const { cart, STORAGE_KEY } = await import("./cart");
    cart.add(item);
    cart.add(item);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([{ ...item, quantity: 2 }]);
    cart.clear();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([]);
  });

  it("restores a saved bag and ignores corrupt data", async () => {
    localStorage.setItem("lens.bag.v1", JSON.stringify([{ ...item, quantity: 3 }, { bad: true }]));
    const { cart } = await import("./cart");
    expect(cart.snapshot()).toEqual([{ ...item, quantity: 3 }]);
  });

  it("survives unparseable storage", async () => {
    localStorage.setItem("lens.bag.v1", "{not json");
    const { cart } = await import("./cart");
    expect(cart.snapshot()).toEqual([]);
  });

  it("notifies subscribers once per change and skips no-op writes", async () => {
    const { cart } = await import("./cart");
    const listener = vi.fn();
    const unsubscribe = cart.subscribe(listener);
    cart.add(item);
    cart.reconcile([
      {
        id: "p",
        slug: "guji",
        name: "Guji",
        roast: "medium",
        region: "",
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
        variants: [{ id: "v1", sizeGrams: 250, priceCents: 95000, inStock: true }],
      },
    ]);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    cart.setQuantity("v1", 0);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(cart.snapshot()).toEqual([]);
  });
});
