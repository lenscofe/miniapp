import type { components, paths } from "./schema";

/** Friendly aliases for the generated OpenAPI types (see `npm run api:types`). */
type Schemas = components["schemas"];

export type CatalogProduct = Schemas["CatalogProduct"];
export type CatalogVariant = Schemas["CatalogVariant"];
export type ShopSettings = Schemas["ShopSettings"];
export type PlacedOrder = Schemas["PlacedOrder"];
export type OrderSummary = Schemas["CustomerOrderSummary"];
export type OrderStatus = Schemas["OrderStatus"];
export type Fulfillment = Schemas["Fulfillment"];
export type ApiErrorBody = Schemas["Error"];
export type CheckoutRequest = NonNullable<
  paths["/v1/tg/orders"]["post"]["requestBody"]
>["content"]["application/json"];

/** The subset of settings the Mini App uses. */
export type MiniAppSettings = Pick<
  ShopSettings,
  "address" | "deliveryFeeCents" | "freeDeliveryThresholdCents" | "pickupReadyText" | "acceptingOrders"
>;
