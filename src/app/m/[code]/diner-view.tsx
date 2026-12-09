"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { CoinLogo } from "@/components/coin-logo";
import { AppFooter, Avatar, Brand, CheckIcon, ErrorNote, ProgressBar, QrCode, Spinner } from "@/components/ui";
import { api, identity, useIdentity, type DinerIdentity } from "@/lib/client";
import { money } from "@/lib/format";
import type { PublicDiner, PublicMesa } from "@/lib/types";
import { useMesa } from "@/lib/use-mesa";

export default function DinerView() {
  const { code } = useParams<{ code: string }>();
  const { mesa, setMesa, error } = useMesa(code);
  const me = useIdentity(code);

  // Si el comensal guardado no está en la mesa, se vuelve a mostrar la entrada.
  const diner = mesa && me ? mesa.diners.find((d) => d.id === me.dinerId) : undefined;

  if (!mesa || me === undefined) {
    return <Frame>{error ? <ErrorNote>{error}</ErrorNote> : <div className="shimmer mt-10 h-72 rounded-[var(--r-lg)]" />}</Frame>;
  }

  if (!me || !diner) {
    return (
      <Join
        mesa={mesa}
        onJoined={({ mesa: m, ...id }) => {
          setMesa(m);
          identity.set(code, id);
        }}
      />
    );
  }

  const index = mesa.diners.findIndex((d) => d.id === diner.id);
  if (diner.status === "paid") return <Paid mesa={mesa} d={diner} />;
  if (diner.status === "awaiting") return <Pay mesa={mesa} d={diner} me={me} index={index} onChange={setMesa} />;
  return <Choose mesa={mesa} d={diner} me={me} index={index} onChange={setMesa} />;
}

/* ───── 1. Entrar ───── */

function Join({ mesa, onJoined }: { mesa: PublicMesa; onJoined: (r: DinerIdentity & { mesa: PublicMesa }) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (mesa.status === "paid") {
    return (
      <Frame>
        <div className="rise mt-16 text-center">
          <h1 className="text-2xl font-bold">Esta mesa ya está pagada</h1>
          <p className="mt-2 text-muted">¡Gracias por venir a {mesa.restaurant}!</p>
        </div>
      </Frame>
    );
  }

  return (
    <Frame>
      <form
        className="rise flex flex-1 flex-col justify-center py-10"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            onJoined(await api<DinerIdentity & { mesa: PublicMesa }>(`/api/mesas/${mesa.code}/join`, { name }));
          } catch (err) {
            setError(err instanceof Error ? err.message : "No pudimos entrar.");
            setBusy(false);
          }
        }}
      >
        <div className="mx-auto">
          <CoinLogo size={104} priority className="h-auto w-[104px]" />
        </div>
        <p className="mt-6 text-center text-muted">{mesa.restaurant}</p>
        <h1 className="mt-1 text-center text-3xl font-bold tracking-tight">Te invitaron a {mesa.label}</h1>
        <p className="mx-auto mt-3 max-w-xs text-center text-muted">Marca lo que pediste y paga solo tu parte con CoDi.</p>

        <label className="mt-10 block">
          <span className="mb-1.5 block text-sm font-medium text-soft">¿Cómo te llamas?</span>
          <input
            className="field text-lg"
            autoFocus
            autoComplete="given-name"
            maxLength={20}
            placeholder="Tu nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
        <button className="btn btn--primary mt-4 w-full" disabled={busy || !name.trim()}>
          {busy ? <Spinner /> : null} Entrar a la mesa
        </button>

        {mesa.diners.length > 0 && (
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted">
            <span className="flex -space-x-2">
              {mesa.diners.slice(0, 5).map((d, i) => (
                <Avatar key={d.id} name={d.name} index={i} size="sm" ring />
              ))}
            </span>
            {mesa.diners.length === 1 ? "1 persona ya entró" : `${mesa.diners.length} personas ya entraron`}
          </div>
        )}
      </form>
    </Frame>
  );
}

/* ───── 2. Elegir platillos ───── */

function Choose({ mesa, d, me, index, onChange }: { mesa: PublicMesa; d: PublicDiner; me: DinerIdentity; index: number; onChange: (m: PublicMesa) => void }) {
  const [pending, setPending] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const names = new Map(mesa.diners.map((x, i) => [x.id, { name: x.name, i }]));
  const myCents = new Map(d.lines.map((l) => [l.itemId, l.cents]));

  async function toggle(itemId: string, claimed: boolean) {
    setPending(itemId);
    setError("");
    try {
      onChange(await api(`/api/mesas/${mesa.code}/claim`, { ...me, itemId, claimed }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setPending(null);
    }
  }

  async function pay() {
    setPaying(true);
    setError("");
    try {
      onChange(await api(`/api/mesas/${mesa.code}/pay`, { ...me, method: "qr" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos generar tu cobro.");
      setPaying(false);
    }
  }

  return (
    <Frame wide>
      <div className="rise flex items-center gap-3 pt-6">
        <Avatar name={d.name} index={index} size="lg" />
        <div>
          <p className="text-sm text-muted">
            {mesa.restaurant} · {mesa.label}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Hola, {d.name}. ¿Qué pediste?</h1>
        </div>
      </div>
      <p className="rise mt-3 text-muted" style={{ "--d": "60ms" } as React.CSSProperties}>
        Toca cada platillo que comiste. Si lo compartiste, márcalo también y se divide solo.
      </p>

      <ul className="mt-6 space-y-3 pb-48">
        {mesa.items.map((item, k) => {
          const claimed = item.claimedBy.includes(d.id);
          const mine = pending === item.id ? !claimed : claimed;
          const others = item.claimedBy.filter((x) => x !== d.id);
          const lockedByPaid = others.length > 0 && others.every((x) => mesa.diners.find((y) => y.id === x)?.status === "paid") && !mine;
          return (
            <li key={item.id} className="rise" style={{ "--d": `${80 + k * 30}ms` } as React.CSSProperties}>
              <button
                type="button"
                aria-pressed={mine}
                disabled={pending === item.id}
                onClick={() => toggle(item.id, !claimed)}
                className={`flex w-full items-center gap-4 rounded-[var(--r-md)] border p-4 text-left transition-all duration-200 active:scale-[0.99] ${
                  mine ? "border-gold bg-gold-soft shadow-[0_8px_24px_-14px_rgba(207,164,58,0.9)]" : "border-line bg-white hover:border-[var(--line-hover)]"
                }`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                    mine ? "border-gold bg-gold text-[#1a1405]" : "border-[var(--line-strong)] text-transparent"
                  }`}
                >
                  <CheckIcon size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {item.qty > 1 && <span className="mr-1 text-muted">{item.qty}×</span>}
                    {item.name}
                  </span>
                  {(others.length > 0 || mine) && (
                    <span className="mt-1 flex items-center gap-2 text-sm text-muted">
                      {others.length > 0 && (
                        <span className="flex -space-x-1.5">
                          {others.slice(0, 4).map((x) => (
                            <Avatar key={x} name={names.get(x)?.name ?? "?"} index={names.get(x)?.i ?? 0} size="sm" ring />
                          ))}
                        </span>
                      )}
                      {mine && others.length > 0
                        ? `Compartido · tu parte ${money(myCents.get(item.id) ?? 0)}`
                        : others.length > 0
                          ? lockedByPaid
                            ? "Ya lo pagaron"
                            : `Lo marcó ${others.map((x) => names.get(x)?.name).join(", ")}`
                          : "Solo tú"}
                    </span>
                  )}
                </span>
                <span className="font-semibold tabular-nums">{money(item.priceCents)}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Barra inferior con tu parte */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl">
        <div className="mx-auto w-[min(100%-2rem,640px)]">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted">{mesa.tipBps ? `Tu parte + ${mesa.tipBps / 100}% propina` : "Tu parte"}</p>
              <p className="text-3xl font-bold tracking-tight tabular-nums">{money(d.amountCents)}</p>
            </div>
            <button type="button" className="btn btn--primary shrink-0" disabled={paying || d.amountCents <= 0} onClick={pay}>
              {paying ? <Spinner /> : null}
              {paying ? "Generando…" : "Pagar mi parte"}
            </button>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───── 3. Pagar con CoDi ───── */

function Pay({ mesa, d, me, index, onChange }: { mesa: PublicMesa; d: PublicDiner; me: DinerIdentity; index: number; onChange: (m: PublicMesa) => void }) {
  const isPush = d.charge?.kind === "push";
  const [tab, setTab] = useState<"qr" | "push">(isPush ? "push" : "qr");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendPush() {
    setBusy(true);
    setError("");
    try {
      onChange(await api(`/api/mesas/${mesa.code}/pay`, { ...me, method: "push", phone }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar el cobro.");
    } finally {
      setBusy(false);
    }
  }

  async function switchToQr() {
    setTab("qr");
    if (d.charge?.kind === "qr") return;
    setBusy(true);
    try {
      onChange(await api(`/api/mesas/${mesa.code}/pay`, { ...me, method: "qr" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el QR.");
    } finally {
      setBusy(false);
    }
  }

  async function back() {
    setBusy(true);
    try {
      onChange(await api(`/api/mesas/${mesa.code}/cancel`, me));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame>
      <div className="rise flex flex-col items-center pt-8 text-center">
        <Avatar name={d.name} index={index} size="lg" />
        <p className="mt-4 text-muted">Tu parte, {d.name}</p>
        <p className="text-5xl font-bold tracking-tight tabular-nums">{money(d.amountCents)}</p>
        <p className="mt-1 text-sm text-muted">
          {money(d.subtotalCents)} de consumo{d.tipCents ? ` + ${money(d.tipCents)} de propina` : ""}
        </p>
      </div>

      <div className="rise mt-8 grid grid-cols-2 gap-1 rounded-full bg-fill p-1" role="tablist" style={{ "--d": "80ms" } as React.CSSProperties}>
        {(
          [
            ["qr", "Código QR"],
            ["push", "Cobro a mi celular"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => (k === "qr" ? switchToQr() : setTab("push"))}
            className={`min-h-11 rounded-full text-sm font-semibold transition-all ${tab === k ? "bg-white text-text shadow-[0_2px_8px_-2px_rgba(15,28,49,0.25)]" : "text-muted hover:text-text"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card rise mt-4 p-6 text-center" style={{ "--d": "140ms" } as React.CSSProperties}>
        {tab === "qr" ? (
          d.charge?.kind === "qr" && d.charge.qrString ? (
            <>
              <div className="mx-auto w-fit rounded-3xl border border-line p-4">
                <QrCode value={d.charge.qrString} size={236} label="Tu código QR CoDi" />
              </div>
              <p className="mx-auto mt-5 max-w-xs text-soft">Escanéalo con la app de tu banco, en CoDi o &ldquo;Pagar con QR&rdquo;. Esta pantalla se actualiza sola.</p>
              <p className="mx-auto mt-3 max-w-xs text-sm text-muted">
                ¿Vas a pagar desde este mismo celular?{" "}
                <button type="button" onClick={() => setTab("push")} className="font-semibold text-text underline decoration-gold decoration-2 underline-offset-4">
                  Recibe el cobro en tu app
                </button>
              </p>
            </>
          ) : (
            <div className="grid h-64 place-items-center">
              <Spinner className="text-gold-deep" />
            </div>
          )
        ) : isPush ? (
          <div className="py-6">
            <span className="pulse-ring mx-auto grid size-14 place-items-center rounded-full bg-gold-soft text-gold-deep">
              <PhoneIcon />
            </span>
            <p className="mt-5 text-lg font-semibold">Revisa la app de tu banco</p>
            <p className="mx-auto mt-1 max-w-xs text-muted">Te llegó una solicitud de cobro CoDi por {money(d.amountCents)}. Acéptala para pagar.</p>
          </div>
        ) : (
          <form
            className="text-left"
            onSubmit={(e) => {
              e.preventDefault();
              sendPush();
            }}
          >
            <p className="text-center text-soft">Te enviamos la solicitud de cobro directo a la app de tu banco. Es lo más fácil si estás pagando desde este celular.</p>
            <label className="mt-5 block">
              <span className="mb-1.5 block text-sm font-medium text-soft">Celular ligado a tu banco</span>
              <input
                className="field text-lg tabular-nums tracking-wide"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="55 1234 5678"
                value={phone.replace(/(\d{2})(\d{0,4})(\d{0,4})/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "))}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              />
            </label>
            <p className="mt-2 text-xs text-muted">Solo lo usamos para enviar este cobro. No lo guardamos.</p>
            <button className="btn btn--primary mt-5 w-full" disabled={busy || phone.length !== 10}>
              {busy ? <Spinner /> : null} Enviar cobro de {money(d.amountCents)}
            </button>
          </form>
        )}
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      </div>

      {(d.charge && (tab === "qr" ? d.charge.kind === "qr" : d.charge.kind === "push")) && (
        <p className="rise mt-5 flex items-center justify-center gap-2 text-sm text-muted">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-gold" />
          </span>
          Esperando la confirmación de tu banco
        </p>
      )}

      {mesa.mock && d.charge && (
        <button
          type="button"
          onClick={() => fetch("/api/dev/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: mesa.code, dinerId: d.id }) })}
          className="btn btn--secondary mt-4 w-full !border-dashed text-sm"
        >
          Simular pago (modo desarrollo)
        </button>
      )}

      <button type="button" onClick={back} disabled={busy} className="btn mt-2 w-full text-muted hover:text-text">
        Cambiar lo que elegí
      </button>
    </Frame>
  );
}

/* ───── 4. Pagado ───── */

function Paid({ mesa, d }: { mesa: PublicMesa; d: PublicDiner }) {
  const missing = mesa.diners.filter((x) => x.status !== "paid" && x.amountCents > 0);
  return (
    <Frame>
      <div className="flex flex-1 flex-col justify-center py-10 text-center">
        <span className="pop mx-auto grid size-20 place-items-center rounded-full bg-ok text-white shadow-[0_0_0_12px_var(--ok-soft)]">
          <CheckIcon size={36} />
        </span>
        <h1 className="rise mt-8 text-3xl font-bold tracking-tight" style={{ "--d": "200ms" } as React.CSSProperties}>
          ¡Listo, {d.name}!
        </h1>
        <p className="rise mt-2 text-lg text-muted" style={{ "--d": "260ms" } as React.CSSProperties}>
          Pagaste {money(d.paidCents ?? d.amountCents)} a {mesa.restaurant}.
        </p>

        <div className="card rise mt-10 p-6 text-left" style={{ "--d": "340ms" } as React.CSSProperties}>
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">{mesa.status === "paid" ? "La mesa quedó pagada" : `Así va ${mesa.label}`}</p>
            <p className="text-sm text-muted tabular-nums">{Math.round(mesa.totals.progress * 100)}%</p>
          </div>
          <div className="mt-3">
            <ProgressBar value={mesa.totals.progress} />
          </div>
          {missing.length > 0 && (
            <p className="mt-4 text-sm text-muted">
              Falta{missing.length > 1 ? "n" : ""} por pagar: {missing.map((x) => x.name).join(", ")}
            </p>
          )}
          {mesa.totals.unclaimedCents > 0 && (
            <p className="mt-1 text-sm text-muted">Sin elegir: {money(mesa.totals.unclaimedCents)} en platillos</p>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───── Marco ───── */

function Frame({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <header className="border-b border-line bg-white/80 backdrop-blur-xl">
        <div className={`mx-auto flex h-14 items-center justify-between ${wide ? "w-[min(100%-2rem,640px)]" : "w-[min(100%-2rem,480px)]"}`}>
          <Brand />
          <span className="chip">Pago con CoDi</span>
        </div>
      </header>
      <main className={`mx-auto flex flex-1 flex-col pb-10 ${wide ? "w-[min(100%-2rem,640px)]" : "w-[min(100%-2rem,480px)]"}`}>{children}</main>
      {!wide && <AppFooter narrow />}
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  );
}
