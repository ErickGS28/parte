"use client";

import { useSyncExternalStore } from "react";
import type { PublicMesa } from "./types";

export async function api<T = PublicMesa>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || "Algo salió mal. Intenta de nuevo.");
  return data as T;
}

/* Identidad local: el navegador recuerda quién eres en cada mesa. */
export type DinerIdentity = { dinerId: string; dinerToken: string };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const cache = new Map<string, { raw: string | null; value: DinerIdentity | null }>();

export const identity = {
  get(code: string): DinerIdentity | null {
    const raw = localStorage.getItem(`parte:diner:${code}`);
    const hit = cache.get(code);
    if (hit && hit.raw === raw) return hit.value;
    let value: DinerIdentity | null = null;
    try {
      value = JSON.parse(raw || "null");
    } catch {
      value = null;
    }
    cache.set(code, { raw, value });
    return value;
  },
  set(code: string, v: DinerIdentity) {
    localStorage.setItem(`parte:diner:${code}`, JSON.stringify(v));
    emit();
  },
  clear(code: string) {
    localStorage.removeItem(`parte:diner:${code}`);
    emit();
  },
};

/** Identidad del comensal; `undefined` mientras se renderiza en el servidor. */
export function useIdentity(code: string): DinerIdentity | null | undefined {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => identity.get(code),
    () => undefined,
  );
}

/** Origen del sitio (https://…); cadena vacía en el servidor. */
export function useOrigin(): string {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
}

export const hostToken = {
  get: (code: string) => localStorage.getItem(`parte:host:${code}`),
  set: (code: string, t: string) => localStorage.setItem(`parte:host:${code}`, t),
};
