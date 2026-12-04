import { useEffect, useRef } from "react";
import { showBackButton } from "../lib/telegram";

/** Shows Telegram's native back button while the calling view is mounted. */
export function useBackButton(onBack: () => void) {
  const handler = useRef(onBack);
  useEffect(() => {
    handler.current = onBack;
  });
  useEffect(() => showBackButton(() => handler.current()), []);
}
