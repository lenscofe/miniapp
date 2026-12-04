# LENS Telegram Mini App

The LENS Coffee shop inside Telegram: browse the beans, fill a bag, order for delivery or pickup
(cash on delivery/pickup), and follow your orders. It opens from the LENS bot and is served at
**https://tg.lenscoffee.et**.

It is a static single-page app (Vite + React). All data comes from the
[LENS API](../backend) (`lenscofe/backend`). The app keeps no secrets and has no server of its own.

|             |                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| **Stack**   | Vite 8, React 19, TypeScript (strict), Tailwind CSS 4, `@tma.js/sdk-react` v3, `openapi-fetch`               |
| **Size**    | about 96 KB of gzipped JS, 5.5 KB of gzipped CSS, plus a 48 KB Inter font (Latin only). No router or UI kit. |
| **Runtime** | Telegram's in-app WebViews (iOS 15+, Android WebView 100+) and Telegram Web                                  |
| **Serving** | `caddy:2-alpine` container on port 80 (SPA fallback, immutable asset caching, CSP)                           |

## How it works

```
Telegram ── opens ──► tg.lenscoffee.et (this app) ── Authorization: tma <initData> ──► API /v1/...
```

- **Auth.** Telegram signs the launch data (`initData`) with the bot token. Every API call sends it as
  `Authorization: tma <rawInitData>`, and the API checks the signature. The app never trusts its own
  copy of the user.
- **Data.** `GET /v1/catalog` and `GET /v1/settings` load in parallel, with a skeleton while loading
  and a retry screen if they fail. `POST /v1/tg/orders` places the order. `GET /v1/tg/orders` returns
  the customer's recent orders for **My orders**.
- **Checkout.** Each checkout attempt gets one `idempotencyKey` (a UUID). Retries reuse it, even after
  leaving and reopening the bag, so a flaky connection can never create a second order. The key is
  cleared only once an order is confirmed. Validation errors (422 `error.fields`) appear next to the
  fields. Conflicts such as sold out or closed (409) show the API's message and refresh the catalogue.
- **Bag.** The bag is stored in `localStorage` under `lens.bag.v1` (the same key the old site used) and
  stays in sync across tabs. When the catalogue loads, the bag is updated to match it: new prices are
  applied and removed or sold-out sizes are dropped. Prices in the bag are for display only, because
  the API re-prices every order.
- **Telegram.** On launch the app sets the header, background and bottom-bar colours to black, turns
  off vertical swipe-to-close (so scrolling can't close the app), expands to full height, and calls
  `ready()`. It shows the native back button on the bag and orders screens, gives haptic feedback,
  and opens links (order tracking) with `openLink`. Every SDK call is guarded, so a feature missing
  from an older client is skipped silently.
- **Name prefill.** The name field is filled from the Telegram user in `initData`. After a successful
  order, the name, phone and address are remembered on the device.

## Getting started

Requirements: Node 22.12+ (see `.nvmrc`), and the API running on http://localhost:4000.

```bash
cp .env.example .env     # the defaults point at the local API
npm install
npm run dev              # http://localhost:5173 (the API's CORS allows this origin)
```

### Testing in a normal browser

Outside Telegram there is no `initData`. In development (`npm run dev`, where `import.meta.env.DEV`
is true), the app calls `GET /v1/tg/dev-init` instead. The API returns `initData` signed for a fake
user ("Dev"), so the whole flow works in any browser: catalogue, bag, checkout and My orders. The
API serves that endpoint only when it is not in production, and it needs `TELEGRAM_BOT_TOKEN` set
(any value works locally).

A production build (`npm run build && npm run preview`) never calls dev-init. Outside Telegram it
shows an **Open in Telegram** screen that links to `https://t.me/<VITE_TELEGRAM_BOT_USERNAME>`.

Tip: use your browser's device toolbar (for example iPhone 14, 390×844). The layout is limited to
520px wide, like the Telegram panel.

### Testing inside Telegram

Telegram can only open **HTTPS** URLs, so expose your dev server through a tunnel:

1. **Start a tunnel** to port 5173, for example `cloudflared tunnel --url http://localhost:5173` or
   `ngrok http 5173`. You get a URL such as `https://random-name.trycloudflare.com`.
2. **Let Vite accept the host.** Add it to `server.allowedHosts` in `vite.config.ts` for the session, or
   run `npx vite --host`.
3. **Point the API at it.** In the backend's `.env`, set `MINIAPP_URL=https://random-name.trycloudflare.com`
   (this is used for CORS and for the bot's "Open shop" button), and restart the API. The API must
   also be reachable from your phone: tunnel port 4000 too, and set `VITE_API_URL` in this app's
   `.env` to that tunnel's URL.
4. **Use a test bot.** Use a bot whose token is in the backend's `TELEGRAM_BOT_TOKEN`. The signature
   on `initData` is only valid for the bot that opened the app. In [@BotFather](https://t.me/BotFather),
   choose your bot, then **Bot Settings → Menu Button**, and set the tunnel URL. You can also create a
   direct-link app with `/newapp`.
5. **Open the bot in Telegram** and tap the menu button. Inside Telegram the app uses the real
   `initData`, and dev-init is never called.

To debug in the WebView, use Telegram Desktop (beta) or Telegram for Android with WebView debugging
enabled, then `chrome://inspect`. On iOS, use Safari's Develop menu with a debug build.

## Scripts

| Script                            | What it does                                                      |
| --------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                     | Vite dev server on http://localhost:5173 (strict port)            |
| `npm run build`                   | Type-checks (`tsc -b`), then builds production files into `dist/` |
| `npm run preview`                 | Serves `dist/` on http://localhost:4173                           |
| `npm run typecheck`               | TypeScript, no output files                                       |
| `npm run lint`                    | ESLint (typescript-eslint, react-hooks, react-refresh)            |
| `npm run format` / `format:check` | Prettier (with Tailwind class sorting)                            |
| `npm test`                        | Vitest: bag, pricing, money, env and helper tests                 |
| `npm run check`                   | typecheck, lint, format:check and test (what CI runs)             |
| `npm run api:types`               | Regenerates `src/api/schema.d.ts` from the API's OpenAPI document |

`api:types` reads `../backend/openapi.json` by default. To use another source, set `OPENAPI_URL`:

```bash
OPENAPI_URL=http://localhost:4000/openapi.json npm run api:types
```

Commit the regenerated `schema.d.ts`. If the API changes in a way that breaks the client, the build
fails at compile time instead of in production.

## Environment

The `VITE_*` variables are **build-time** values: Vite writes them into the JavaScript bundle. They
are checked in `src/env-schema.ts`. Both `vite dev` and `vite build` stop with a clear message if a
variable is missing or malformed.

| Variable                     | Example                     | Purpose                                                      |
| ---------------------------- | --------------------------- | ------------------------------------------------------------ |
| `VITE_API_URL`               | `https://api.lenscoffee.et` | API base URL. All requests go here.                          |
| `VITE_WEB_URL`               | `https://lenscoffee.et`     | Website. "Track order" opens `${VITE_WEB_URL}/order/<code>`. |
| `VITE_TELEGRAM_BOT_USERNAME` | `lens_coffee_bot`           | Bot for the "Open in Telegram" link (no `@`).                |

The container also reads two **runtime** variables, used only in the Content-Security-Policy header:

| Variable          | Default                                     | Purpose                                                                                                                                               |
| ----------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CSP_CONNECT_SRC` | the `VITE_API_URL` the image was built with | Origins the app may call (`connect-src`)                                                                                                              |
| `CSP_IMG_SRC`     | empty                                       | Where product photos are stored, i.e. the public bucket origin, e.g. `https://media.lenscoffee.et` (`img-src`). Separate several origins with spaces. |

`.env` files are git-ignored except `.env.example`.

## Project structure

```
src/
  api/          schema.d.ts (generated), types.ts (aliases), client.ts (openapi-fetch + auth + timeout), errors.ts
  components/   Glyph, BagArt/ProductThumb, QuantityStepper, Skeleton, StatusScreen, ExternalLink, ErrorBoundary
  hooks/        useResource (load + cancel + retry), useBackButton (Telegram back button)
  lib/          cart (store) + cart-core (pure), pricing, money, telegram (SDK wrapper), init-data,
                order-status, checkout-attempt, contact, links, uuid, color, cn
  views/        ShopView (+ skeleton), BagView (checkout), DoneView, OrdersView, OpenInTelegramView
  App.tsx       session (Telegram / dev-init / outside Telegram) → data loading → screen state
  env.ts        validated configuration
```

Navigation is a small piece of screen state in `App.tsx` (shop → bag → done, and shop → orders).
With four screens and no deep links, a router would only add size.

## Deployment

The image is built with the `VITE_*` values as build arguments and serves `dist/` with Caddy on
port 80. TLS is handled in front of it by your edge proxy or load balancer.

```bash
docker build -t lens-miniapp \
  --build-arg VITE_API_URL=https://api.lenscoffee.et \
  --build-arg VITE_WEB_URL=https://lenscoffee.et \
  --build-arg VITE_TELEGRAM_BOT_USERNAME=lens_coffee_bot \
  .

docker run -d --name lens-miniapp -p 8080:80 \
  -e CSP_IMG_SRC=https://media.lenscoffee.et \
  lens-miniapp
```

What Caddy does (see `Caddyfile`):

- **SPA fallback.** Unknown paths serve `index.html`. A missing `/assets/*` file returns a real 404.
- **Caching.** `/assets/*` (hashed file names) gets `Cache-Control: public, max-age=31536000, immutable`.
  `index.html` and other files get `no-cache`, so a deploy reaches users right away.
- **Compression.** zstd or gzip.
- **Security headers.** A strict CSP (`script-src 'self'`, `connect-src` set to the API, `img-src` set
  to the storage host, `frame-ancestors https://web.telegram.org https://*.telegram.org`), plus HSTS,
  nosniff, Referrer-Policy and Permissions-Policy. There is deliberately **no** `X-Frame-Options`,
  because Telegram Web embeds the app in an iframe.
- **Health check.** `GET /healthz` is used by the image's Docker `HEALTHCHECK`.

After deploying, make sure the API's `MINIAPP_URL` is `https://tg.lenscoffee.et` (for CORS and the
bot's menu button), and that the bot's menu button in BotFather points to the same URL.

### CI

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests:

1. `npm ci`, `npm run check`, `npm run build`, with gzipped bundle sizes posted to the job summary.
2. A Docker image build, then a smoke test of the running container: health check, SPA fallback and
   CSP header.

### Without Docker (`npm start`)

Hosts that build with buildpacks (AletCloud app hosting) run `npm run build` then `npm start`. `npm start` runs `server.mjs`, a dependency-free Node server with the same behaviour as the Caddyfile: it listens on `$PORT`, falls back to `index.html` for client routes, caches `/assets/*` for a year, and sends the same security headers. The `VITE_*` variables must be set when the app is built, and also at runtime, where the server uses `VITE_API_URL` in the Content-Security-Policy.
