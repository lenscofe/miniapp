/** The − n + pill used in the shop list and the bag. */
export function QuantityStepper({
  quantity,
  onDecrement,
  onIncrement,
  incrementDisabled,
  label,
}: {
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
  incrementDisabled?: boolean;
  /** Names the item for screen readers, e.g. "Guji 250g". */
  label?: string;
}) {
  return (
    <div
      className="flex items-center rounded-full bg-charcoal"
      role="group"
      aria-label={label && `${label} quantity`}
    >
      <button type="button" aria-label="Remove one" onClick={onDecrement} className="h-9 w-10 text-lg">
        −
      </button>
      <span className="min-w-4 text-center font-semibold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        aria-label="Add one"
        onClick={onIncrement}
        disabled={incrementDisabled}
        className="h-9 w-10 text-lg disabled:opacity-35"
      >
        +
      </button>
    </div>
  );
}
