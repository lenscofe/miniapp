/**
 * Remembers the customer's details on this device after a successful order, so the next
 * checkout is one tap. Stored only in localStorage; nothing here is sent anywhere else.
 */
export interface SavedContact {
  name: string;
  phone: string;
  deliveryAddress: string;
}

const KEY = "lens.contact.v1";

export function loadContact(): Partial<SavedContact> {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    if (!v || typeof v !== "object") return {};
    const str = (x: unknown) => (typeof x === "string" ? x.slice(0, 300) : undefined);
    return { name: str(v.name), phone: str(v.phone), deliveryAddress: str(v.deliveryAddress) };
  } catch {
    return {};
  }
}

export function saveContact(contact: SavedContact) {
  try {
    localStorage.setItem(KEY, JSON.stringify(contact));
  } catch {
    // Storage unavailable: not worth bothering the customer about.
  }
}
