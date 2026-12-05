import { useEffect, useRef, useState, type FormEvent } from "react";
import { placeOrder } from "../api/client";
import { ApiError, errorMessage } from "../api/errors";
import type { CatalogProduct, Fulfillment, MiniAppSettings, PlacedOrder } from "../api/types";
import { ProductThumb } from "../components/BagArt";
import { QuantityStepper } from "../components/QuantityStepper";
import { StatusAction, StatusScreen } from "../components/StatusScreen";
import { useBackButton } from "../hooks/useBackButton";
import { cart, useCart } from "../lib/cart";
import { MAX_QTY } from "../lib/cart-core";
import { checkoutAttempt } from "../lib/checkout-attempt";
import { cn } from "../lib/cn";
import { loadContact, saveContact } from "../lib/contact";
import { formatEtb, formatGrams } from "../lib/money";
import { quote } from "../lib/pricing";
import { haptic, hapticNotify } from "../lib/telegram";

type FieldName = "name" | "phone" | "deliveryAddress" | "notes";
const FIELDS: readonly FieldName[] = ["deliveryAddress", "name", "phone", "notes"];

interface Form {
  name: string;
  phone: string;
  deliveryAddress: string;
  notes: string;
}

export function BagView({
  products,
  settings,
  telegramName,
  onBack,
  onPlaced,
  onStaleCatalog,
}: {
  /** Live catalogue, for each coffee's current photo. */
  products: CatalogProduct[];
  settings: MiniAppSettings;
  /** From the verified Telegram user, used to prefill the name. */
  telegramName: string;
  onBack: () => void;
  onPlaced: (order: PlacedOrder) => void;
  /** Called when the API says something sold out or changed, to refresh the catalogue. */
  onStaleCatalog: () => void;
}) {
  useBackButton(onBack);
  const { lines, count, subtotalCents } = useCart();
  const [fulfillment, setFulfillment] = useState<Fulfillment>("delivery");
  const [form, setForm] = useState<Form>(() => {
    const saved = loadContact();
    return {
      name: saved.name || telegramName,
      phone: saved.phone ?? "",
      deliveryAddress: saved.deliveryAddress ?? "",
      notes: "",
    };
  });
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const totals = quote(subtotalCents, fulfillment, settings);
  const photoBySlug = new Map(products.map((p) => [p.slug, p.imageUrl]));

  // Move focus to the first field the API rejected.
  useEffect(() => {
    const first = FIELDS.find((f) => errors[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [errors]);

  const update = (key: FieldName) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors(({ [key]: _removed, ...rest }) => rest);
  };

  async function place(e?: FormEvent) {
    e?.preventDefault();
    if (pending || !settings.acceptingOrders) return;
    setPending(true);
    setErrors({});
    setMessage(null);
    try {
      const order = await placeOrder({
        idempotencyKey: checkoutAttempt.key(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        fulfillment,
        deliveryAddress: fulfillment === "delivery" ? form.deliveryAddress.trim() : undefined,
        notes: form.notes.trim() || undefined,
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      });
      haptic("medium");
      checkoutAttempt.complete();
      saveContact({
        name: form.name.trim(),
        phone: form.phone.trim(),
        deliveryAddress: fulfillment === "delivery" ? form.deliveryAddress.trim() : form.deliveryAddress,
      });
      cart.clear();
      onPlaced(order);
    } catch (err) {
      hapticNotify("error");
      if (err instanceof ApiError && err.status === 422) {
        const inline: Partial<Record<FieldName, string>> = {};
        const other: string[] = [];
        for (const [key, msg] of Object.entries(err.fields)) {
          if ((FIELDS as readonly string[]).includes(key)) inline[key as FieldName] = msg;
          else other.push(msg);
        }
        setErrors(inline);
        // Problems we can't point at (e.g. the items) are shown as the summary message.
        setMessage(other[0] ?? (Object.keys(inline).length ? null : err.message));
      } else {
        if (err instanceof ApiError && err.status === 409) onStaleCatalog();
        setMessage(errorMessage(err));
      }
    } finally {
      setPending(false);
    }
  }

  if (count === 0) {
    return (
      <StatusScreen
        title="Your bag is empty."
        glyph={false}
        action={<StatusAction onClick={onBack}>Back to shop</StatusAction>}
      />
    );
  }

  const input =
    "min-h-12 w-full rounded-xl bg-surface px-3.5 text-[17px] text-mist outline-none placeholder:text-fog focus:ring-2 focus:ring-accent aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-400/70";
  const field = (k: FieldName) => ({
    name: k,
    value: form[k],
    onChange: update(k),
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${k}-error` : undefined,
    className: input,
  });
  const err = (k: FieldName) =>
    errors[k] && (
      <span id={`${k}-error`} role="alert" className="text-[13px] text-red-400">
        {errors[k]}
      </span>
    );

  return (
    <form ref={formRef} onSubmit={place} noValidate className="px-4 pt-4 pb-48">
      <button type="button" onClick={onBack} className="min-h-11 text-[17px] text-accent">
        ‹ Shop
      </button>
      <h1 className="mx-1 mt-1 mb-4 text-[34px] font-bold tracking-[-0.035em]">Your bag.</h1>

      <ul className="divide-y divide-charcoal overflow-hidden rounded-[20px] bg-surface">
        {lines.map((l) => (
          <li key={l.variantId} className="flex items-center gap-3 px-4 py-3.5">
            <ProductThumb imageUrl={photoBySlug.get(l.productSlug) ?? null} bagColor={l.bagColor} />
            <span className="min-w-0 flex-1 text-[17px]">
              {l.productName} <span className="text-[13px] text-ash">{formatGrams(l.sizeGrams)}</span>
              <span className="block text-[13px] text-ash">{formatEtb(l.priceCents * l.quantity)}</span>
            </span>
            <QuantityStepper
              quantity={l.quantity}
              label={`${l.productName} ${formatGrams(l.sizeGrams)}`}
              onDecrement={() => cart.setQuantity(l.variantId, l.quantity - 1)}
              onIncrement={() => {
                haptic();
                cart.setQuantity(l.variantId, l.quantity + 1);
              }}
              incrementDisabled={l.quantity >= MAX_QTY}
            />
          </li>
        ))}
      </ul>

      <h2 className="mx-1 mt-6 mb-2.5 text-[22px] font-bold tracking-[-0.03em]">How do you want it?</h2>
      <div
        role="group"
        aria-label="Delivery method"
        className="grid grid-cols-2 gap-1 rounded-[14px] bg-surface p-1"
      >
        {(["delivery", "pickup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={fulfillment === m}
            onClick={() => {
              setFulfillment(m);
              setErrors(({ deliveryAddress: _removed, ...rest }) => rest);
            }}
            className={cn(
              "min-h-10 rounded-[10px] text-[15px] font-semibold capitalize transition-colors",
              fulfillment === m ? "bg-smoke text-mist" : "text-ash",
            )}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {fulfillment === "delivery" ? (
          <label className="flex flex-col gap-1.5 text-[13px] text-ash">
            Delivery address
            <input
              {...field("deliveryAddress")}
              placeholder="Area, street, landmark"
              autoComplete="street-address"
              maxLength={300}
            />
            {err("deliveryAddress")}
          </label>
        ) : (
          <div className="rounded-[14px] bg-surface px-4 py-3.5 text-[15px] leading-relaxed">
            LENS Roastery
            <br />
            <span className="text-ash">
              {settings.address || "Addis Ababa"} · {settings.pickupReadyText}
            </span>
          </div>
        )}
        <label className="flex flex-col gap-1.5 text-[13px] text-ash">
          Name
          <input {...field("name")} autoComplete="name" maxLength={80} />
          {err("name")}
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] text-ash">
          Phone
          <input
            {...field("phone")}
            type="tel"
            inputMode="tel"
            placeholder="09…"
            autoComplete="tel"
            maxLength={20}
          />
          {err("phone")}
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] text-ash">
          Notes (optional)
          <input {...field("notes")} placeholder="Gate code, best time to call…" maxLength={500} />
          {err("notes")}
        </label>
      </div>

      <h2 className="mx-1 mt-6 mb-2.5 text-[22px] font-bold tracking-[-0.03em]">Payment</h2>
      <div className="divide-y divide-charcoal overflow-hidden rounded-[20px] bg-surface">
        <div className="flex items-center justify-between px-4 py-3.5 text-[17px]">
          <span>Cash on {fulfillment}</span>
          <span className="text-accent" aria-label="Selected">
            ✓
          </span>
        </div>
        <div className="flex items-center justify-between px-4 py-3.5 text-[17px] text-fog">
          <span>Chapa</span>
          <span className="text-[13px]">Coming soon</span>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[520px] border-t border-charcoal bg-[rgba(28,28,30,0.92)] px-4 pt-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        {message && (
          <p role="alert" className="mb-2.5 text-center text-[14px] text-red-300">
            {message}
          </p>
        )}
        <div className="mb-2.5 flex justify-between text-[15px]">
          <span className="text-ash">
            {count} {count === 1 ? "bag" : "bags"}
            {totals.deliveryFeeCents > 0 && ` · delivery ${formatEtb(totals.deliveryFeeCents)}`}
            {totals.freeDelivery && " · free delivery"}
          </span>
          <span className="font-semibold">{formatEtb(totals.totalCents)}</span>
        </div>
        <button
          type="submit"
          disabled={pending || !settings.acceptingOrders}
          aria-busy={pending}
          className="min-h-[54px] w-full rounded-2xl bg-accent text-[17px] font-semibold text-ink disabled:opacity-50"
        >
          {!settings.acceptingOrders ? "Orders are paused" : pending ? "Placing order…" : "Place order"}
        </button>
      </div>
    </form>
  );
}
