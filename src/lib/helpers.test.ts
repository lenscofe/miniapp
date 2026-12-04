import { describe, expect, it } from "vitest";
import { parseEnv } from "../env-schema";
import { isLightColor } from "./color";
import { telegramUserName } from "./init-data";
import { statusLabel } from "./order-status";
import { uuid } from "./uuid";

describe("telegramUserName", () => {
  const raw = (user: unknown) => new URLSearchParams({ user: JSON.stringify(user), hash: "x" }).toString();

  it("joins first and last name", () => {
    expect(telegramUserName(raw({ id: 1, first_name: "Abebe", last_name: "Kebede" }))).toBe("Abebe Kebede");
    expect(telegramUserName(raw({ id: 1, first_name: "Dev" }))).toBe("Dev");
  });

  it("returns an empty string for missing or broken data", () => {
    expect(telegramUserName(null)).toBe("");
    expect(telegramUserName("hash=x")).toBe("");
    expect(telegramUserName("user=%7Bnot-json")).toBe("");
  });
});

describe("statusLabel", () => {
  it("maps API statuses to customer labels", () => {
    expect(statusLabel("new")).toBe("New");
    expect(statusLabel("out_for_delivery")).toBe("Out for delivery");
    expect(statusLabel("ready_for_pickup")).toBe("Ready for pickup");
    expect(statusLabel("cancelled")).toBe("Cancelled");
  });

  it("degrades gracefully for unknown statuses", () => {
    expect(statusLabel("on_hold")).toBe("on hold");
  });
});

describe("parseEnv", () => {
  const good = {
    VITE_API_URL: "https://api.lenscoffee.et/",
    VITE_WEB_URL: "https://lenscoffee.et",
    VITE_TELEGRAM_BOT_USERNAME: "@lens_coffee_bot",
  };

  it("normalises valid values", () => {
    expect(parseEnv(good)).toEqual({
      apiUrl: "https://api.lenscoffee.et",
      webUrl: "https://lenscoffee.et",
      botUsername: "lens_coffee_bot",
    });
  });

  it("lists every problem", () => {
    expect(() => parseEnv({ VITE_API_URL: "ftp://x", VITE_TELEGRAM_BOT_USERNAME: "a b" })).toThrow(
      /VITE_API_URL must be an http\(s\) URL[\s\S]*VITE_WEB_URL is required[\s\S]*VITE_TELEGRAM_BOT_USERNAME/,
    );
  });
});

describe("misc", () => {
  it("detects light bag colours", () => {
    expect(isLightColor("#C9A27A")).toBe(true);
    expect(isLightColor("#3B2418")).toBe(false);
    expect(isLightColor("#fff")).toBe(true);
    expect(isLightColor("nope")).toBe(false);
  });

  it("creates v4 uuids", () => {
    expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
