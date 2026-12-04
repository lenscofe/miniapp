import {
  backButton,
  hapticFeedback,
  init,
  isTMA,
  miniApp,
  openLink,
  postEvent,
  retrieveRawInitData,
  swipeBehavior,
} from "@tma.js/sdk-react";

/**
 * Thin, failure-tolerant wrapper around the Telegram Mini Apps SDK (v3).
 * Every call is guarded: older Telegram clients lack some features, and the app must keep
 * working in a regular browser (development) where none of them exist.
 */
const BLACK = "#000000";
let started: boolean | null = null;

/** Initialises the SDK once. Returns true when running inside Telegram. */
export function startTelegram(): boolean {
  if (started !== null) return started;
  started = safeValue(() => isTMA(), false);
  if (!started) return false;
  try {
    init();
  } catch (err) {
    console.warn("[tma] init failed", err);
    return started;
  }
  safe(() => miniApp.mount());
  safe(() => miniApp.setHeaderColor(BLACK));
  safe(() => miniApp.setBgColor(BLACK));
  safe(() => miniApp.setBottomBarColor(BLACK));
  safe(() => backButton.mount());
  // Scrolling the product list must not swipe the app closed.
  safe(() => swipeBehavior.mount());
  safe(() => swipeBehavior.disableVertical());
  // Open at full height. Sent directly: viewport.mount() waits on a reply some clients never send.
  safe(() => postEvent("web_app_expand"));
  safe(() => miniApp.ready());
  return started;
}

export function isInTelegram(): boolean {
  return started ?? startTelegram();
}

/**
 * The signed initData string to send as `Authorization: tma …`. Falls back to reading the launch
 * URL directly when the SDK rejects the launch parameters (its schema expects fields such as
 * `signature` that older Telegram clients do not send). The API verifies the HMAC either way.
 */
export function rawInitData(): string | null {
  return safeValue(() => retrieveRawInitData() || null, null) ?? initDataFromUrl();
}

function initDataFromUrl(): string | null {
  for (const source of [window.location.hash.slice(1), window.location.search.slice(1)]) {
    const value = safeValue(() => new URLSearchParams(source).get("tgWebAppData"), null);
    if (value) return value;
  }
  return null;
}

/** Shows Telegram's native back button while mounted. Returns the cleanup. */
export function showBackButton(onBack: () => void): () => void {
  if (!isInTelegram()) return () => {};
  let off: VoidFunction | undefined;
  safe(() => {
    backButton.show();
    off = backButton.onClick(onBack);
  });
  return () => {
    off?.();
    safe(() => backButton.hide());
  };
}

export function haptic(style: "light" | "medium" = "light") {
  if (isInTelegram()) safe(() => hapticFeedback.impactOccurred(style));
}

export function hapticNotify(type: "success" | "error" | "warning") {
  if (isInTelegram()) safe(() => hapticFeedback.notificationOccurred(type));
}

/** Opens a web page: Telegram's in-app browser inside Telegram, a new tab elsewhere. */
export function openExternal(url: string) {
  if (isInTelegram()) {
    try {
      openLink(url);
      return;
    } catch {
      // Fall through to the browser.
    }
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function safe(fn: () => void) {
  try {
    fn();
  } catch {
    // Feature unsupported on this client: ignore.
  }
}

function safeValue<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}
