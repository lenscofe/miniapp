import { env } from "../env";

/** The public order-tracking page on the website. */
export function orderUrl(code: string): string {
  return `${env.webUrl}/order/${encodeURIComponent(code)}`;
}

export function botUrl(): string {
  return `https://t.me/${env.botUsername}`;
}
