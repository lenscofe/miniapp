import { useState } from "react";
import { cn } from "../lib/cn";
import { isLightColor } from "../lib/color";
import { Glyph } from "./Glyph";

/** Product photo, or a drawn LENS pouch in the coffee's colour when there is none (or it fails). */
export function BagArt({
  imageUrl,
  bagColor,
  name,
  className,
  priority,
}: {
  imageUrl: string | null;
  bagColor: string;
  name: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        <img
          src={imageUrl}
          alt={`${name}: LENS whole-bean coffee`}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${name} bag`}
      className={cn(
        "relative flex flex-col items-center overflow-hidden rounded-t-[22px] px-4 pt-[18%] pb-[10%]",
        className,
      )}
      style={{ background: bagColor, color: isLightColor(bagColor) ? "#1d1d1f" : "#f5f5f7" }}
    >
      <span className="absolute inset-x-0 top-0 h-[8%] border-b border-dashed border-current/30" />
      <span className="absolute inset-0 bg-[linear-gradient(100deg,transparent_30%,rgba(255,255,255,0.08)_45%,transparent_60%)]" />
      <Glyph className="w-[22%]" />
      <span className="mt-[6%] text-[clamp(8px,1.6cqw,11px)] font-semibold tracking-[0.32em]">LENS</span>
      <span className="mt-auto text-[clamp(14px,4cqw,26px)] font-bold tracking-[-0.04em]">{name}.</span>
    </div>
  );
}

/** Small square used in lists: the photo when there is one, otherwise the coffee's colour. */
export function ProductThumb({ imageUrl, bagColor }: { imageUrl: string | null; bagColor: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className="relative size-13 shrink-0 overflow-hidden rounded-xl"
      style={{ background: bagColor }}
      aria-hidden
    >
      {imageUrl && !failed && (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}
