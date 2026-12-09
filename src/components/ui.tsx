"use client";

import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState, type ReactNode } from "react";
import { initials } from "@/lib/format";
import { CoinLogo } from "./coin-logo";

export function Brand({ href = "/", tagline = false }: { href?: string; tagline?: boolean }) {
  return (
    <Link href={href} aria-label="Parte, inicio" className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
      <CoinLogo size={34} className="h-auto w-[34px]" />
      <span className="flex flex-col leading-none">
        <span className="text-lg">Parte</span>
        {tagline && <span className="mt-1 text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-gold-deep">Divide · Paga · Listo</span>}
      </span>
    </Link>
  );
}

/** Barra superior de las pantallas de la app. */
export function AppBar({ right }: { right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-[min(100%-2rem,1100px)] items-center justify-between">
        <Brand />
        {right}
      </div>
    </header>
  );
}

/** Pie de página con la marca, para las pantallas de la app. */
export function AppFooter({ narrow = false }: { narrow?: boolean }) {
  return (
    <footer className="mt-auto border-t border-line bg-white/60 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className={`mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted ${narrow ? "w-[min(100%-2rem,480px)]" : "w-[min(100%-2rem,1100px)]"}`}>
        <span className="inline-flex items-center gap-2 font-semibold text-text">
          <Image src="/logo.svg" alt="" width={22} height={21} className="h-auto w-[22px]" />
          Parte
        </span>
        <span>Pagos CoDi con Pey · Sin comisión · Parte no toca tu dinero</span>
      </div>
    </footer>
  );
}
const avatarTones = [
  "bg-[#12233d] text-white",
  "bg-[#cfa43a] text-[#1a1405]",
  "bg-[#3b6ea5] text-white",
  "bg-[#8a6612] text-white",
  "bg-[#5a6a82] text-white",
  "bg-[#1e7a5a] text-white",
];

export function Avatar({ name, index = 0, size = "md", ring = false }: { name: string; index?: number; size?: "sm" | "md" | "lg"; ring?: boolean }) {
  const s = size === "sm" ? "size-6 text-[0.65rem]" : size === "lg" ? "size-12 text-base" : "size-9 text-sm";
  return (
    <span
      title={name}
      className={`grid shrink-0 place-items-center rounded-full font-semibold ${s} ${avatarTones[index % avatarTones.length]} ${ring ? "ring-2 ring-white" : ""}`}
    >
      {initials(name) || "?"}
    </span>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function QrCode({ value, size = 240, label }: { value: string; size?: number; label: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toString(value, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0f1c31", light: "#ffffff" } }).then(
      (s) => alive && setSvg(s),
    );
    return () => {
      alive = false;
    };
  }, [value]);
  return (
    <div
      role="img"
      aria-label={label}
      className="aspect-square [&>svg]:h-full [&>svg]:w-full"
      style={{ width: size, maxWidth: "100%" }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-fill" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-gold to-gold-hi transition-[width] duration-700 ease-[var(--ease)]"
        style={{ width: `${Math.max(value > 0 ? 3 : 0, value * 100)}%` }}
      />
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-2xl border border-[rgba(180,35,67,0.25)] bg-[rgba(180,35,67,0.06)] px-4 py-3 text-sm text-error">
      {children}
    </p>
  );
}
