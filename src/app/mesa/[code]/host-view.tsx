"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppBar, AppFooter, Avatar, Brand, CheckIcon, ErrorNote, ProgressBar, QrCode, Spinner } from "@/components/ui";
import { useOrigin } from "@/lib/client";
import { money } from "@/lib/format";
import type { PublicDiner, PublicMesa } from "@/lib/types";
import { useMesa } from "@/lib/use-mesa";

export default function HostView() {
  const { code } = useParams<{ code: string }>();
  const { mesa, error, refresh } = useMesa(code);
  const origin = useOrigin();
  const [showQrFor, setShowQrFor] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!mesa) {
    return (
      <Shell code={code}>
        {error ? <ErrorNote>{error}</ErrorNote> : <LoadingCard />}
      </Shell>
    );
  }

  const joinUrl = `${origin}/m/${mesa.code}`;
  const t = mesa.totals;
  const tipTotal = Math.round((t.itemsCents * mesa.tipBps) / 10000);
  const active = mesa.diners.filter((d) => d.status !== "choosing" || d.amountCents > 0);
  const paidCount = active.filter((d) => d.status === "paid").length;
  const unclaimed = mesa.items.filter((i) => i.claimedBy.length === 0);
  const qrDiner = mesa.diners.find((d) => d.id === showQrFor && d.status === "awaiting" && d.charge?.qrString);

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: `${mesa!.label} · ${mesa!.restaurant}`, text: "Entra y marca lo que pediste:", url: joinUrl });
      else {
        await navigator.clipboard.writeText(joinUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* el usuario canceló */
    }
  }

  return (
    <Shell code={mesa.code}>
      {/* Encabezado */}
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">{mesa.restaurant}</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{mesa.label}</h1>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted">Total con propina</p>
          <p className="text-3xl font-bold tracking-tight tabular-nums">{money(t.itemsCents + tipTotal)}</p>
        </div>
      </div>

      {mesa.status === "paid" && (
        <div className="rise mt-6 flex items-center gap-4 rounded-[var(--r-lg)] bg-ok p-5 text-white shadow-[0_20px_50px_-20px_rgba(23,121,74,0.7)]">
          <span className="pop grid size-12 shrink-0 place-items-center rounded-full bg-white text-ok">
            <CheckIcon size={24} />
          </span>
          <div>
            <p className="text-xl font-bold">Mesa pagada</p>
            <p className="text-white/85">Se cobraron {money(t.paidCents)} por CoDi, directo a la cuenta del restaurante.</p>
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Invitación */}
        {mesa.status === "open" && (
          <section className="card rise flex flex-col items-center p-6 text-center lg:sticky lg:top-24 lg:self-start" style={{ "--d": "80ms" } as React.CSSProperties}>
            <h2 className="text-lg font-semibold">Invita a la mesa</h2>
            <p className="mt-1 text-sm text-muted">Que cada quien escanee con la cámara de su celular.</p>
            <div className="mt-5 rounded-3xl border border-line bg-white p-4">
              {origin ? <QrCode value={joinUrl} size={216} label="Código para entrar a la mesa" /> : <div className="shimmer size-[216px] rounded-xl" />}
            </div>
            <p className="mt-4 text-sm text-muted">
              o entra a <span className="font-semibold text-text">{origin.replace(/^https?:\/\//, "")}/m/{mesa.code}</span>
            </p>
            <button type="button" onClick={share} className="btn btn--secondary mt-5 w-full">
              {copied ? "Enlace copiado" : "Compartir enlace"}
            </button>
            <Link href={`/m/${mesa.code}`} className="btn mt-1 w-full text-gold-deep hover:bg-gold-soft">
              Yo también voy a pagar
            </Link>
          </section>
        )}

        {/* Progreso */}
        <section className={`rise space-y-6 ${mesa.status === "paid" ? "lg:col-span-2" : ""}`} style={{ "--d": "160ms" } as React.CSSProperties}>
          <div className="card p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">Cobrado</h2>
              <p className="text-sm text-muted">
                {active.length === 0 ? "Nadie ha pagado" : `${paidCount} de ${active.length} ${active.length === 1 ? "persona pagó" : "personas pagaron"}`}
              </p>
            </div>
            <p className="mt-2 text-4xl font-bold tracking-tight tabular-nums">
              {money(t.paidCents)}
              <span className="ml-2 text-lg font-medium text-muted">de {money(t.itemsCents + tipTotal)}</span>
            </p>
            <div className="mt-4">
              <ProgressBar value={t.progress} />
            </div>

            {mesa.diners.length === 0 ? (
              <div className="mt-6 rounded-2xl bg-card-hi px-5 py-8 text-center">
                <p className="font-medium">Aún no entra nadie</p>
                <p className="mt-1 text-sm text-muted">Cuando alguien escanee el código, aparecerá aquí.</p>
              </div>
            ) : (
              <ul className="mt-6 divide-y divide-line">
                {mesa.diners.map((d, i) => (
                  <DinerRow key={d.id} d={d} index={i} mesa={mesa} onShowQr={() => setShowQrFor(d.id)} />
                ))}
              </ul>
            )}
          </div>

          {unclaimed.length > 0 && (
            <div className="card p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold">Sin elegir</h2>
                <p className="font-semibold tabular-nums text-gold-deep">{money(t.unclaimedCents)}</p>
              </div>
              <p className="mt-1 text-sm text-muted">Nadie ha marcado estos platillos todavía.</p>
              <ul className="mt-4 space-y-2">
                {unclaimed.map((i) => (
                  <li key={i.id} className="flex justify-between rounded-xl bg-card-hi px-4 py-3">
                    <span>
                      {i.qty > 1 && <span className="mr-1.5 text-muted">{i.qty}×</span>}
                      {i.name}
                    </span>
                    <span className="tabular-nums">{money(i.priceCents)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {qrDiner && <QrModal mesa={mesa} d={qrDiner} onClose={() => setShowQrFor(null)} onPaid={refresh} />}
    </Shell>
  );
}

function DinerRow({ d, index, mesa, onShowQr }: { d: PublicDiner; index: number; mesa: PublicMesa; onShowQr: () => void }) {
  const count = d.lines.length;
  const canShowQr = d.status === "awaiting" && d.charge?.kind === "qr";
  return (
    <li className="flex items-center gap-3 py-4">
      <Avatar name={d.name} index={index} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{d.name}</p>
        <p className="truncate text-sm text-muted">
          {count === 0 ? "Eligiendo platillos…" : count === 1 ? itemName(mesa, d.lines[0]!.itemId) : `${count} platillos`}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="font-semibold tabular-nums">{money(d.status === "paid" ? (d.paidCents ?? d.amountCents) : d.amountCents)}</span>
        {d.status === "paid" ? (
          <span className="chip chip--ok !py-0.5 !text-xs">
            <CheckIcon size={12} /> Pagado
          </span>
        ) : d.status === "awaiting" ? (
          canShowQr ? (
            <button type="button" onClick={onShowQr} className="chip chip--gold !py-0.5 !text-xs hover:brightness-95">
              Esperando pago · ver QR
            </button>
          ) : (
            <span className="chip chip--gold !py-0.5 !text-xs">Cobro enviado a su celular</span>
          )
        ) : (
          <span className="chip !py-0.5 !text-xs">Eligiendo</span>
        )}
      </div>
    </li>
  );
}

function QrModal({ mesa, d, onClose, onPaid }: { mesa: PublicMesa; d: PublicDiner; onClose: () => void; onPaid: () => void }) {
  const [sim, setSim] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Cobro de ${d.name}`} className="fixed inset-0 z-50 grid place-items-center bg-[rgba(15,28,49,0.55)] p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="pop card w-full max-w-sm p-7 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex justify-center"><Brand href={`/mesa/${mesa.code}`} /></div>
        <p className="text-muted">{d.name} paga</p>
        <p className="text-4xl font-bold tracking-tight tabular-nums">{money(d.amountCents)}</p>
        <div className="mx-auto mt-5 w-fit rounded-3xl border border-line p-4">
          <QrCode value={d.charge!.qrString!} size={232} label={`QR CoDi de ${d.name}`} />
        </div>
        <p className="mt-4 text-sm text-muted">Escanea con la app de tu banco, en la opción CoDi o &ldquo;Pagar con QR&rdquo;.</p>
        {mesa.mock && (
          <button
            type="button"
            disabled={sim}
            onClick={async () => {
              setSim(true);
              await fetch("/api/dev/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: mesa.code, dinerId: d.id }) });
              onPaid();
              onClose();
            }}
            className="btn btn--secondary mt-4 w-full !border-dashed text-sm"
          >
            {sim ? <Spinner /> : null} Simular pago (modo desarrollo)
          </button>
        )}
        <button type="button" onClick={onClose} className="btn mt-2 w-full text-muted hover:text-text">
          Cerrar
        </button>
      </div>
    </div>
  );
}

function itemName(m: PublicMesa, itemId: string) {
  return m.items.find((i) => i.id === itemId)?.name ?? "";
}

function Shell({ code, children }: { code: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <AppBar right={<span className="chip font-mono tracking-wider">{code?.toUpperCase()}</span>} />
      <main className="mx-auto w-[min(100%-2rem,1100px)] flex-1 py-8 sm:py-10">{children}</main>
      <AppFooter />
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="space-y-4">
      <div className="shimmer h-10 w-56 rounded-xl" />
      <div className="shimmer h-64 rounded-[var(--r-lg)]" />
    </div>
  );
}
