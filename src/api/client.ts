import createClient, { type Middleware } from "openapi-fetch";
import { env } from "../env";
import { ApiError, networkError, toApiError } from "./errors";
import type { paths } from "./schema";
import type { CheckoutRequest, MiniAppSettings } from "./types";

const TIMEOUT_MS = 20_000;

let initData: string | null = null;

/** Set once at startup; every request then carries `Authorization: tma <initData>`. */
export function setInitData(value: string | null) {
  initData = value;
}

/** fetch with a timeout: mobile networks can stall without ever failing. */
async function fetchWithTimeout(input: Request): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException("Request timed out", "TimeoutError")),
    TIMEOUT_MS,
  );
  // Follow the caller's own abort signal too.
  const onAbort = () => controller.abort(input.signal.reason);
  input.signal.addEventListener("abort", onAbort, { once: true });
  try {
    return await fetch(new Request(input, { signal: controller.signal }));
  } catch (err) {
    throw networkError(controller.signal.reason ?? err);
  } finally {
    clearTimeout(timer);
    input.signal.removeEventListener("abort", onAbort);
  }
}

const auth: Middleware = {
  onRequest({ request }) {
    if (initData) request.headers.set("Authorization", `tma ${initData}`);
    return request;
  },
};

export const api = createClient<paths>({ baseUrl: env.apiUrl, fetch: fetchWithTimeout });
api.use(auth);

/** Turns openapi-fetch's `{ data, error, response }` into a value, or throws an ApiError. */
async function call<T>(request: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  let result: Awaited<typeof request>;
  try {
    result = await request;
  } catch (err) {
    // A connection dropped mid-body, or an unparseable success body.
    throw err instanceof ApiError ? err : networkError(err);
  }
  if (result.data !== undefined && result.response.ok) return result.data;
  throw toApiError(result.response.status, result.error);
}

export async function getCatalog(signal?: AbortSignal) {
  return (await call(api.GET("/v1/catalog", { signal }))).products;
}

export async function getSettings(signal?: AbortSignal): Promise<MiniAppSettings> {
  const s = await call(api.GET("/v1/settings", { signal }));
  return {
    address: s.address,
    deliveryFeeCents: s.deliveryFeeCents,
    freeDeliveryThresholdCents: s.freeDeliveryThresholdCents,
    pickupReadyText: s.pickupReadyText,
    acceptingOrders: s.acceptingOrders,
  };
}

export async function placeOrder(body: CheckoutRequest) {
  return call(api.POST("/v1/tg/orders", { body }));
}

export async function getMyOrders(signal?: AbortSignal) {
  return (await call(api.GET("/v1/tg/orders", { signal }))).orders;
}

/**
 * DEVELOPMENT ONLY: a signed initData for a fake Telegram user, so the app can run in a normal
 * browser. The endpoint is not part of the public contract and does not exist in production.
 */
export async function getDevInitData(): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}/v1/tg/dev-init`);
  } catch (err) {
    throw networkError(err);
  }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw toApiError(res.status, body);
  const value = (body as { initData?: unknown } | null)?.initData;
  if (typeof value !== "string" || !value) throw toApiError(500, null);
  return value;
}
