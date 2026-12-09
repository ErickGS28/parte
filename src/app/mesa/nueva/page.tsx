"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AppBar, AppFooter, ErrorNote, Spinner } from "@/components/ui";
import { api, hostToken } from "@/lib/client";
import { centsToInput, money, parseMoney } from "@/lib/format";

type Row = { key: number; name: string; qty: string; price: string };
type Scan = { restaurant: string | null; items: { name: string; qty: number; priceCents: number }[]; totalCents: number | null };

const TIPS = [
  { bps: 0, label: "0%" },
  { bps: 1000, label: "10%" },
  { bps: 1500, label: "15%" },
  { bps: 2000, label: "20%" },
];

let nextKey = 1;
const emptyRow = (): Row => ({ key: nextKey++, name: "", qty: "1", price: "" });

export default function NuevaMesa() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"photo" | "scanning" | "review">("photo");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [restaurant, setRestaurant] = useState("");
  const [label, setLabel] = useState("Mesa 1");
  const [tipBps, setTipBps] = useState(1000);
  const [rows, setRows] = useState<Row[]>([]);
  const [printedTotal, setPrintedTotal] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = rows.map((r) => ({ ...r, cents: parseMoney(r.price), q: Number(r.qty) }));
  const valid = parsed.filter((r) => r.name.trim() && r.cents > 0 && Number.isInteger(r.q) && r.q >= 1);
  const subtotal = valid.reduce((s, r) => s + r.cents, 0);
  const tip = Math.round((subtotal * tipBps) / 10000);
  const hasInvalid = parsed.some((r) => (r.name.trim() || r.price) && !(r.name.trim() && r.cents > 0));
  const mismatch = printedTotal !== null && subtotal > 0 && Math.abs(printedTotal - subtotal) > 100;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setPreview(URL.createObjectURL(file));
    setStep("scanning");
    try {
      const fd = new FormData();
      fd.append("image", await shrink(file));
      const res = await fetch("/api/ticket/scan", { method: "POST", body: fd });
      const data = (await res.json()) as Scan & { error?: string };
      if (!res.ok) throw new Error(data.error);
      if (!data.items.length) throw new Error("No encontramos platillos en la foto. Intenta con otra o captúralos a mano.");
      setRows(data.items.map((i) => ({ key: nextKey++, name: i.name, qty: String(i.qty), price: centsToInput(i.priceCents) })));
      if (data.restaurant) setRestaurant(titleCase(data.restaurant));
      setPrintedTotal(data.totalCents);
      setStep("review");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "No pudimos leer el ticket.");
      setStep("photo");
    }
  }

  function manual() {
    setError("");
    setRows([emptyRow(), emptyRow(), emptyRow()]);
    setPrintedTotal(null);
    setStep("review");
  }

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function open() {
    setSaving(true);
    setError("");
    try {
      const res = await api<{ code: string; hostToken: string }>("/api/mesas", {
        restaurant,
        label,
        tipBps,
        items: valid.map((r) => ({ name: r.name.trim(), qty: r.q, priceCents: r.cents })),
      });
      hostToken.set(res.code, res.hostToken);
      router.push(`/mesa/${res.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos abrir la mesa.");
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <AppBar />
      <main className="mx-auto w-[min(100%-2rem,640px)] flex-1 py-8 sm:py-12">
        <Stepper step={step === "review" ? 2 : 1} />

        {step !== "review" && (
          <section className="rise mt-8">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Toma foto al ticket</h1>
            <p className="mt-2 text-lg text-muted">Leemos los platillos y precios por ti. Después puedes corregir lo que haga falta.</p>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => onFile(e.target.files?.[0])}
            />

            {step === "photo" ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="card group mt-8 flex w-full flex-col items-center justify-center gap-4 border-2 border-dashed !border-[var(--gold-line)] px-6 py-14 text-center transition-colors hover:bg-gold-soft/40"
              >
                <span className="grid size-16 place-items-center rounded-full bg-gold-soft text-gold-deep transition-transform group-hover:scale-105">
                  <CameraIcon />
                </span>
                <span>
                  <span className="block text-lg font-semibold">Tomar o subir foto</span>
                  <span className="mt-1 block text-sm text-muted">Que se vean bien los precios. JPG o PNG.</span>
                </span>
              </button>
            ) : (
              <div className="card mt-8 overflow-hidden">
                <div className="relative h-64 bg-card-hi">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {preview && <img src={preview} alt="Ticket" className="h-full w-full object-cover opacity-60" />}
                  <div className="absolute inset-x-0 top-0 h-1/3 animate-[scan_1.8s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-[rgba(207,164,58,0.35)] to-transparent" />
                </div>
                <div className="flex items-center gap-3 p-5">
                  <Spinner className="text-gold-deep" />
                  <div>
                    <p className="font-semibold">Leyendo el ticket…</p>
                    <p className="text-sm text-muted">Esto toma unos segundos.</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4">
              <ErrorNote>{error}</ErrorNote>
            </div>

            {step === "photo" && (
              <p className="mt-6 text-center text-muted">
                ¿No tienes el ticket?{" "}
                <button type="button" onClick={manual} className="font-semibold text-text underline decoration-gold decoration-2 underline-offset-4">
                  Captura los platillos a mano
                </button>
              </p>
            )}
          </section>
        )}

        {step === "review" && (
          <section className="rise mt-8">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Revisa la cuenta</h1>
            <p className="mt-2 text-lg text-muted">Corrige lo que no coincida con el ticket. Cada comensal elegirá lo suyo.</p>

            <div className="mt-8 grid gap-4 sm:grid-cols-[1.4fr_1fr]">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-soft">Restaurante</span>
                <input className="field" value={restaurant} maxLength={40} placeholder="La Fonda de Doña Mary" onChange={(e) => setRestaurant(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-soft">Mesa</span>
                <input className="field" value={label} maxLength={20} onChange={(e) => setLabel(e.target.value)} />
              </label>
            </div>

            <div className="card mt-6 p-2 sm:p-3">
              <div className="hidden grid-cols-[1fr_64px_112px_40px] gap-2 px-2 pb-2 pt-1 text-xs font-medium uppercase tracking-wide text-muted sm:grid">
                <span>Platillo</span>
                <span className="text-center">Cant.</span>
                <span className="text-right">Importe</span>
                <span />
              </div>
              <ul className="divide-y divide-line sm:divide-y-0 sm:space-y-2">
                {rows.map((r) => {
                  const bad = (r.name.trim() || r.price) && !(r.name.trim() && parseMoney(r.price) > 0);
                  return (
                    <li key={r.key} className="grid grid-cols-[64px_1fr_40px] items-center gap-2 py-3 first:pt-1 sm:grid-cols-[1fr_64px_112px_40px] sm:py-0">
                      <input
                        className="field col-span-3 !min-h-12 !px-3 sm:col-span-1"
                        aria-label="Platillo"
                        placeholder="Platillo"
                        value={r.name}
                        maxLength={40}
                        onChange={(e) => update(r.key, { name: e.target.value })}
                      />
                      <input
                        className="field !min-h-12 !px-2 text-center tabular-nums"
                        aria-label="Cantidad"
                        inputMode="numeric"
                        value={r.qty}
                        onChange={(e) => update(r.key, { qty: e.target.value.replace(/\D/g, "").slice(0, 2) })}
                      />
                      <input
                        className={`field !min-h-12 !px-3 text-right tabular-nums ${bad ? "!border-error" : ""}`}
                        aria-label="Importe"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={r.price}
                        onChange={(e) => update(r.key, { price: e.target.value.replace(/[^\d.]/g, "") })}
                      />
                      <button
                        type="button"
                        aria-label={`Quitar ${r.name || "platillo"}`}
                        onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                        className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-fill hover:text-text"
                      >
                        <TrashIcon />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={() => setRows((rs) => [...rs, emptyRow()])}
                className="mt-2 w-full rounded-xl px-3 py-3 text-left font-medium text-gold-deep transition-colors hover:bg-gold-soft"
              >
                + Agregar platillo
              </button>
            </div>

            {mismatch && (
              <p className="mt-3 rounded-2xl bg-gold-soft px-4 py-3 text-sm text-gold-deep">
                El ticket dice {money(printedTotal!)} y los platillos suman {money(subtotal)}. Revisa que no falte nada.
              </p>
            )}

            <fieldset className="mt-8">
              <legend className="mb-2 text-sm font-medium text-soft">Propina sugerida</legend>
              <div className="grid grid-cols-4 gap-1 rounded-full bg-fill p-1">
                {TIPS.map((t) => (
                  <button
                    key={t.bps}
                    type="button"
                    aria-pressed={tipBps === t.bps}
                    onClick={() => setTipBps(t.bps)}
                    className={`min-h-11 rounded-full px-2 text-sm font-semibold transition-all ${
                      tipBps === t.bps ? "bg-white text-text shadow-[0_2px_8px_-2px_rgba(15,28,49,0.25)]" : "text-muted hover:text-text"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="card mt-8 p-6">
              <dl className="space-y-2 text-soft">
                <div className="flex justify-between">
                  <dt>Consumo</dt>
                  <dd className="tabular-nums">{money(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Propina</dt>
                  <dd className="tabular-nums">{money(tip)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-xl font-bold text-text">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{money(subtotal + tip)}</dd>
                </div>
              </dl>
              <div className="mt-5">
                <ErrorNote>{error || (hasInvalid ? "Hay platillos sin nombre o sin importe." : "")}</ErrorNote>
              </div>
              <button type="button" disabled={saving || !valid.length || hasInvalid} onClick={open} className="btn btn--primary mt-5 w-full disabled:cursor-not-allowed">
                {saving ? <Spinner /> : null}
                {saving ? "Abriendo mesa…" : "Abrir mesa"}
              </button>
              <button type="button" onClick={() => setStep("photo")} className="btn mt-2 w-full text-muted hover:text-text">
                Usar otra foto
              </button>
            </div>
          </section>
        )}
      </main>
      <AppFooter />
    </div>
  );
}

function Stepper({ step }: { step: 1 | 2 }) {
  const items = ["Ticket", "Revisar", "Cobrar"];
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Pasos">
      {items.map((label, i) => {
        const n = i + 1;
        const state = n < step ? "done" : n === step ? "now" : "next";
        return (
          <li key={label} className="flex items-center gap-2" aria-current={state === "now" ? "step" : undefined}>
            <span
              className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${
                state === "next" ? "bg-fill text-muted" : state === "now" ? "bg-text text-white" : "bg-gold text-[#1a1405]"
              }`}
            >
              {n}
            </span>
            <span className={state === "next" ? "text-muted" : "font-medium"}>{label}</span>
            {n < items.length && <span className="mx-1 h-px w-6 bg-[var(--line-strong)] sm:w-10" />}
          </li>
        );
      })}
    </ol>
  );
}

function titleCase(s: string) {
  if (s !== s.toUpperCase()) return s;
  const small = new Set(["de", "del", "la", "las", "el", "los", "y"]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Reduce la foto a ~1600 px para que suba rápido desde el celular. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 2_500_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((ok) => canvas.toBlob((b) => ok(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

function CameraIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}
