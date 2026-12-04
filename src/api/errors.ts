import type { ApiErrorBody } from "./types";

/**
 * A failed API call, normalised from the `{ error: { code, message, fields? } }` body.
 * `status` is 0 for network failures and timeouts (no response at all).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  get isNetwork() {
    return this.status === 0;
  }
}

const FALLBACK: Record<number, string> = {
  0: "No connection. Check your internet and try again.",
  401: "Could not verify your Telegram session. Close and reopen the shop.",
  429: "Too many attempts. Please wait a moment.",
  503: "The shop is temporarily unavailable. Please try again soon.",
};

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (!value || typeof value !== "object") return false;
  const error = (value as { error?: unknown }).error;
  return !!error && typeof error === "object" && typeof (error as { message?: unknown }).message === "string";
}

export function toApiError(status: number, body: unknown): ApiError {
  if (isErrorBody(body)) {
    const { code, message, fields } = body.error;
    return new ApiError(status, code, message, fields ?? {});
  }
  return new ApiError(status, "http_error", FALLBACK[status] ?? "Something went wrong. Please try again.");
}

export function networkError(cause?: unknown): ApiError {
  const timedOut =
    cause instanceof DOMException && (cause.name === "TimeoutError" || cause.name === "AbortError");
  return new ApiError(
    0,
    timedOut ? "timeout" : "network",
    timedOut ? "The connection is slow. Please try again." : FALLBACK[0]!,
  );
}

/** A message that is always safe to show a customer. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Something went wrong. Please try again.";
}
