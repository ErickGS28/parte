"use client";

import Image from "next/image";
import { useRef } from "react";

/**
 * Logo que gira 360° sobre su eje vertical, como una moneda, al pasar el cursor
 * o al tocarlo. El giro siempre termina aunque el cursor salga antes.
 */
export function CoinLogo({ size, className = "", priority = false }: { size: number; className?: string; priority?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  function flip() {
    const el = ref.current;
    if (!el || el.classList.contains("is-flipping")) return;
    el.classList.add("is-flipping");
  }

  return (
    <span className="coin inline-block" onPointerEnter={flip} onClick={flip}>
      <span ref={ref} className="coin__face block" onAnimationEnd={(e) => e.currentTarget.classList.remove("is-flipping")}>
        <Image src="/logo.svg" alt="" width={size} height={Math.round((size * 230) / 247)} priority={priority} className={className} />
      </span>
    </span>
  );
}
