/**
 * Reads the display name from a raw Telegram initData query string. Only for prefilling the
 * form: the API verifies the signature and never trusts this client-side parse.
 */
export function telegramUserName(rawInitData: string | null): string {
  if (!rawInitData) return "";
  try {
    const user = new URLSearchParams(rawInitData).get("user");
    if (!user) return "";
    const parsed = JSON.parse(user) as { first_name?: unknown; last_name?: unknown };
    return [parsed.first_name, parsed.last_name]
      .filter((p): p is string => typeof p === "string" && p.trim() !== "")
      .map((p) => p.trim())
      .join(" ")
      .slice(0, 80);
  } catch {
    return "";
  }
}
