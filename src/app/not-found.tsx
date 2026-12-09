import type { Metadata } from "next";
import Link from "next/link";
import { AppBar, AppFooter } from "@/components/ui";

export const metadata: Metadata = { title: "No encontrada" };

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <AppBar />
      <main className="mx-auto flex w-[min(100%-2rem,480px)] flex-1 flex-col items-center justify-center py-16 text-center">
        <p className="text-7xl font-bold tracking-tight text-gold">404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Esta página no existe</h1>
        <p className="mt-2 text-lg text-muted">Revisa el enlace o abre una mesa nueva.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/mesa/nueva" className="btn btn--primary">Abrir una mesa</Link>
          <Link href="/" className="btn btn--secondary">Ir al inicio</Link>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}