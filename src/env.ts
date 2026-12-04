import { parseEnv } from "./env-schema";

/** Validated configuration. Values are inlined by Vite at build time. */
export const env = parseEnv(import.meta.env);

/** True in `vite dev`: enables the signed fake Telegram session from GET /v1/tg/dev-init. */
export const isDev = import.meta.env.DEV;
