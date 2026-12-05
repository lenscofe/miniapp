import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getCatalog, getDevInitData, getSettings, setInitData } from "./api/client";
import { errorMessage } from "./api/errors";
import type { CatalogProduct, MiniAppSettings, PlacedOrder } from "./api/types";
import { StatusAction, StatusScreen } from "./components/StatusScreen";
import { isDev } from "./env";
import { useResource } from "./hooks/useResource";
import { cart } from "./lib/cart";
import { telegramUserName } from "./lib/init-data";
import { rawInitData, startTelegram } from "./lib/telegram";
import { BagView } from "./views/BagView";
import { DoneView } from "./views/DoneView";
import { OpenInTelegramView } from "./views/OpenInTelegramView";
import { OrdersView } from "./views/OrdersView";
import { ShopSkeleton, ShopView } from "./views/ShopView";

type Session =
  | { status: "resolving" }
  | { status: "ready"; initData: string }
  | { status: "missing-init-data" }
  | { status: "outside-telegram"; detail?: string };

/**
 * Works out who the customer is: Telegram's signed initData, or a dev session in a browser.
 * The API client is given the initData before any authenticated request is made.
 */
function resolveSession(): Session {
  if (startTelegram()) {
    const initData = rawInitData();
    if (!initData) return { status: "missing-init-data" };
    setInitData(initData);
    return { status: "ready", initData };
  }
  return isDev ? { status: "resolving" } : { status: "outside-telegram" };
}

export function App() {
  const [session, setSession] = useState<Session>(resolveSession);

  useEffect(() => {
    if (session.status !== "resolving") return;
    let cancelled = false;
    getDevInitData()
      .then((initData) => {
        if (cancelled) return;
        setInitData(initData);
        setSession({ status: "ready", initData });
      })
      .catch(
        (err: unknown) =>
          !cancelled &&
          setSession({
            status: "outside-telegram",
            detail: `Development: could not get a test session from /v1/tg/dev-init (${errorMessage(err)}).`,
          }),
      );
    return () => {
      cancelled = true;
    };
  }, [session.status]);

  switch (session.status) {
    case "resolving":
      return <ShopSkeleton />;
    case "outside-telegram":
      return <OpenInTelegramView detail={session.detail} />;
    case "missing-init-data":
      return (
        <StatusScreen title="Please reopen the shop">
          Telegram didn&apos;t share your session. Close this window and open the shop again from the LENS
          bot.
        </StatusScreen>
      );
    case "ready":
      return <Storefront initData={session.initData} />;
  }
}

interface ShopData {
  products: CatalogProduct[];
  settings: MiniAppSettings;
}

type Screen =
  | { name: "shop" }
  | { name: "bag" }
  | { name: "orders" }
  | { name: "done"; code: string; totalCents: number };

function Storefront({ initData }: { initData: string }) {
  const shop = useResource<ShopData>(async (signal) => {
    const [products, settings] = await Promise.all([getCatalog(signal), getSettings(signal)]);
    return { products, settings };
  });
  const [freshProducts, setFreshProducts] = useState<CatalogProduct[] | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "shop" });
  const shopScroll = useRef(0);
  const products = freshProducts ?? shop.data?.products;

  // Keep the saved bag in line with the live catalogue (prices, sold-out sizes).
  useEffect(() => {
    if (products) cart.reconcile(products);
  }, [products]);

  // Each screen starts at the top; the shop returns to where the customer left it.
  useLayoutEffect(() => {
    window.scrollTo(0, screen.name === "shop" ? shopScroll.current : 0);
  }, [screen.name]);

  const go = (next: Screen) => {
    if (screen.name === "shop") shopScroll.current = window.scrollY;
    setScreen(next);
  };
  const toShop = () => go({ name: "shop" });

  if (shop.status === "loading") return <ShopSkeleton />;
  if (shop.status === "error") {
    return (
      <StatusScreen
        title="Couldn't load the shop."
        action={<StatusAction onClick={shop.retry}>Try again</StatusAction>}
      >
        {errorMessage(shop.error)}
      </StatusScreen>
    );
  }

  const { settings } = shop.data;

  switch (screen.name) {
    case "done":
      return (
        <DoneView
          code={screen.code}
          totalCents={screen.totalCents}
          onBack={toShop}
          onOpenOrders={() => go({ name: "orders" })}
        />
      );
    case "orders":
      return <OrdersView onBack={toShop} />;
    case "bag":
      return (
        <BagView
          products={products ?? []}
          settings={settings}
          telegramName={telegramUserName(initData)}
          onBack={toShop}
          onPlaced={(order: PlacedOrder) =>
            go({ name: "done", code: order.code, totalCents: order.totalCents })
          }
          onStaleCatalog={() => {
            getCatalog()
              .then(setFreshProducts)
              .catch(() => undefined);
          }}
        />
      );
    case "shop":
      return (
        <ShopView
          products={products ?? []}
          settings={settings}
          onOpenBag={() => go({ name: "bag" })}
          onOpenOrders={() => go({ name: "orders" })}
        />
      );
  }
}
