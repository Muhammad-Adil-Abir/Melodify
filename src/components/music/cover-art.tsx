"use client";

import { useState } from "react";
import { cn, gradientFor, initials } from "@/lib/utils";

type CoverArtProps = {
  src?: string | null;
  alt: string;
  seed?: string;
  label?: string;
  className?: string;
  rounded?: string;
  sizes?: string;
  priority?: boolean;
};

/** Album/artist/playlist artwork with graceful gradient fallback. */
export function CoverArt({ src, alt, seed, label, className, rounded = "rounded-xl", priority = false }: CoverArtProps) {
  const [broken, setBroken] = useState(false);
  const seedValue = seed ?? label ?? alt;
  const showImage = Boolean(src) && !broken;

  return (
    <div
      className={cn("relative overflow-hidden bg-surface-3", rounded, className)}
      style={showImage ? undefined : { backgroundImage: gradientFor(seedValue) }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src as string}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center text-2xl font-black tracking-tight text-white/90"
        >
          {initials(label ?? alt)}
        </span>
      )}
    </div>
  );
}
