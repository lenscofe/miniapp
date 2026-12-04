/**
 * Validation for the build-time `VITE_*` variables. Kept free of `import.meta.env` so that
 * vite.config.ts can run the same checks and fail the build early on bad configuration.
 */
export interface AppEnv {
  /** API origin, without a trailing slash. */
  apiUrl: string;
  /** Public website origin, without a trailing slash. */
  webUrl: string;
  /** Telegram bot username, without the leading @. */
  botUsername: string;
}

type RawEnv = Record<string, string | boolean | undefined>;

function httpUrl(raw: RawEnv, key: string, problems: string[]): string {
  const value = raw[key];
  if (typeof value !== "string" || value.trim() === "") {
    problems.push(`${key} is required`);
    return "";
  }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("protocol");
    return url.href.replace(/\/+$/, "");
  } catch {
    problems.push(`${key} must be an http(s) URL (got "${value}")`);
    return "";
  }
}

export function parseEnv(raw: RawEnv): AppEnv {
  const problems: string[] = [];
  const apiUrl = httpUrl(raw, "VITE_API_URL", problems);
  const webUrl = httpUrl(raw, "VITE_WEB_URL", problems);
  const bot = typeof raw.VITE_TELEGRAM_BOT_USERNAME === "string" ? raw.VITE_TELEGRAM_BOT_USERNAME.trim() : "";
  const botUsername = bot.replace(/^@/, "");
  if (!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(botUsername)) {
    problems.push(`VITE_TELEGRAM_BOT_USERNAME must be a Telegram bot username (got "${bot}")`);
  }
  if (problems.length > 0) {
    throw new Error(`Invalid environment:\n  - ${problems.join("\n  - ")}\nSee .env.example.`);
  }
  return { apiUrl, webUrl, botUsername };
}
