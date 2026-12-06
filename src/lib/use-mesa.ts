"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./client";
import type { PublicMesa } from "./types";

/** Estado de la mesa en vivo: consulta cada 2 s mientras la pestaña está visible. */
export function useMesa(code: string) {
  const [mesa, setState] = useState<PublicMesa | null>(null);
  const [error, setError] = useState("");
  const alive = useRef(true);
  // Marca de la última actualización hecha por una acción del usuario.
  // Las consultas que empezaron antes se descartan para no pisar datos nuevos.
  const lastSet = useRef(0);

  const setMesa = useCallback((m: PublicMesa) => {
    lastSet.current = performance.now();
    setState(m);
  }, []);

  const refresh = useCallback(async () => {
    const started = performance.now();
    try {
      const m = await api(`/api/mesas/${code}`);
      if (alive.current && started >= lastSet.current) {
        setState(m);
        setError("");
      }
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : "Sin conexión.");
    }
  }, [code]);

  useEffect(() => {
    alive.current = true;
    const first = setTimeout(refresh, 0);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 2000);
    return () => {
      alive.current = false;
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh]);

  return { mesa, setMesa, error, refresh };
}
