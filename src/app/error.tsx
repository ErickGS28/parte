"use client";

import Link from "next/link";
import { AppBar, AppFooter } from "@/components/ui";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <AppBar />
      <main className="mx-auto flex w-[min(100%-2rem,480px)] flex-1 flex-col items-center justify-center py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Algo salió mal</h1>
        <p className="mt-2 text-lg text-muted">No pudimos cargar esta pantalla. Tus pagos no se ven afectados.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => retry()} className="btn btn--primary">Reintentar</button>
          <Link href="/" className="btn btn--secondary">Ir al inicio</Link>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}