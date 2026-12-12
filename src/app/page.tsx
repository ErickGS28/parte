import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CoinLogo } from "@/components/coin-logo";
import { SectionNav, Wordmark } from "@/components/landing";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const sections = [
  { id: "inicio", label: "Inicio" },
  { id: "problema", label: "El problema" },
  { id: "como-funciona", label: "Cómo funciona", dark: true },
  { id: "negocios", label: "Para restaurantes" },
  { id: "preguntas", label: "Preguntas", dark: true },
];

const faqs = [
  ["¿Cuánto cuesta?", "Parte no cobra comisión. Los pagos CoDi llegan directo a la cuenta del restaurante, sin intermediarios."],
  ["¿Mis comensales tienen que instalar algo?", "No. Escanean el código de la mesa, marcan lo que pidieron y pagan con la app de su banco."],
  ["¿Qué datos guarda Parte?", "Solo el nombre que escribe cada comensal y los platillos. Los datos bancarios nunca pasan por Parte; el celular del cobro push no se guarda."],
  ["¿Cómo sé que alguien pagó?", "Pey confirma cada pago CoDi con un webhook firmado y la pantalla de la mesa se actualiza en vivo."],
] as const;

export default function Home() {
  return (
    <main className="relative flex-1 overflow-clip">
      <SectionNav sections={sections} />

      {/* Navbar flotante */}
      <header className="fixed inset-x-0 top-4 z-20 mx-auto w-[min(100%-2.5rem,820px)]">
        <nav
          className="flex h-14 items-center justify-between rounded-full border border-line px-3 pl-6 shadow-[var(--shadow-float)] backdrop-blur-xl"
          style={{ background: "var(--glass)" }}
        >
          <div className="hidden items-center gap-8 text-[0.9375rem] text-soft md:flex">
            <a href="#como-funciona" className="transition-colors hover:text-text">
              Cómo funciona
            </a>
            <a href="#negocios" className="transition-colors hover:text-text">
              Para restaurantes
            </a>
            <a href="#preguntas" className="transition-colors hover:text-text">
              Preguntas
            </a>
            <a
              href="https://github.com/ErickGS28/parte"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-text"
              aria-label="Repositorio en GitHub"
            >
              <GitHubIcon />
              Repositorio
            </a>
          </div>
          {/* En móvil el único contenido es el CTA */}
          <span className="text-[0.9375rem] font-semibold text-text md:hidden">Parte</span>
          <Link href="/mesa/nueva" className="btn btn--primary !min-h-10 !px-5 text-[0.9375rem]">
            Abrir mesa
          </Link>
        </nav>
      </header>

      {/* Inicio */}
      <section id="inicio" className="relative isolate flex min-h-svh flex-col items-center justify-center px-5 pb-[4svh] pt-[calc(96px+2svh)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0" />
          <div
            className="breathe absolute left-1/2 top-[6%] aspect-square w-[min(860px,100vw)] -translate-x-1/2 rounded-full blur-2xl"
            style={{ background: "radial-gradient(circle, var(--glow-a) 0%, transparent 62%)" }}
          />
          <div
            className="absolute -left-48 -top-24 aspect-square w-[640px] rounded-full blur-3xl"
            style={{ background: "radial-gradient(circle, var(--glow-b) 0%, transparent 65%)" }}
          />
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="rise" style={delay(80)}>
            <div className="float">
              <CoinLogo
                size={260}
                priority
                className="h-auto w-[clamp(130px,min(50vw,27svh),270px)] drop-shadow-[0_18px_40px_rgba(207,164,58,0.35)]"
              />
            </div>
          </div>

          <h1 className="mt-[1svh] text-[clamp(3.8rem,min(17vw,15svh),9rem)] font-bold leading-[0.95] tracking-[-0.045em]">
            <Wordmark text="Parte" />
            <span className="sr-only">Parte, divide la cuenta y paga con CoDi</span>
          </h1>

          <p
            className="rise mt-[2svh] text-[clamp(0.75rem,1.4vw,0.95rem)] font-semibold uppercase tracking-[0.32em] text-gold-deep"
            style={delay(900)}
          >
            Divide · Paga · Listo
          </p>

          <p
            className="rise mt-[3svh] max-w-[38rem] text-[clamp(1rem,min(1.8vw,2.4svh),1.3rem)] leading-relaxed text-soft text-balance"
            style={delay(1000)}
          >
            Parte divide la cuenta del restaurante a partir de una foto del ticket. Cada comensal marca lo
            que pidió y paga su parte con CoDi, directo a la cuenta del negocio.
          </p>

          <div className="rise mt-[4svh] flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row" style={delay(1100)}>
            <Link href="/mesa/nueva" className="btn btn--primary">
              Abrir una mesa
            </Link>
            <a href="#como-funciona" className="btn btn--secondary">
              Ver cómo funciona
            </a>
          </div>

          <p className="rise mt-[3svh] text-sm text-muted" style={delay(1200)}>
            Sin apps que instalar y sin comisión. Pagos CoDi mediante la API de Pey.
          </p>
        </div>
      </section>

      {/* El problema */}
      <section id="problema" className="relative isolate flex flex-col justify-center py-[clamp(5rem,10svh,8rem)] px-5">
        {/* Fondo sutil */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0 opacity-60" />
        </div>

        <div className="mx-auto w-[min(100%-2.5rem,1180px)] sm:w-[min(100%-8rem,1180px)]">
          {/* Encabezado */}
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-[clamp(1.9rem,min(4vw,5.5svh),3.2rem)] font-bold leading-tight tracking-[-0.035em] text-balance">
              Dividir la cuenta es más difícil de lo que debería
            </h2>
            <p className="mt-4 text-[clamp(1rem,2svh,1.125rem)] leading-relaxed text-muted text-balance">
              Cada cena termina igual: alguien saca la calculadora, alguien no tiene efectivo, alguien pagó de más y nadie recuerda quién pidió qué.
            </p>
          </div>

          {/* Tarjetas del dolor */}
          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            <PainCard
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
                </svg>
              }
              title="«No traigo efectivo»"
              text="La mitad de la mesa no trae billetes y el mesero no divide la cuenta. Alguien termina pagando todo y persiguiendo a los demás por días."
            />
            <PainCard
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                </svg>
              }
              title="Cuentas en la servilleta"
              text="Dividir propina, platillos compartidos y descuentos a mano es un caos. Siempre hay un centavo de diferencia y alguien queda incómodo."
            />
            <PainCard
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              }
              title="El mesero no puede ayudar"
              text="Pedir cobros separados en hora pico incomoda a todos. Los restaurantes pierden tiempo y los comensales quedan con una experiencia fea al final de la cena."
            />
          </div>

          {/* Escena de caos — ilustración tipográfica */}
          <div className="mt-10 overflow-hidden rounded-[var(--r-lg)] border border-line bg-card p-6 sm:p-8 shadow-[var(--shadow-card)]">
            <p className="mb-5 text-sm font-medium text-muted uppercase tracking-wide">La escena típica</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { avatar: "A", color: "bg-[#12233d] text-white", msg: "Yo solo pedí las enchiladas" },
                { avatar: "L", color: "bg-[#3b6ea5] text-white", msg: "El guacamole fue para todos ¿no?" },
                { avatar: "C", color: "bg-[#cfa43a] text-[#1a1405]", msg: "¿Cuánto me toca con la propina?" },
                { avatar: "M", color: "bg-[#8a6612] text-white", msg: "Esperen, yo pago y me mandan" },
              ].map(({ avatar, color, msg }) => (
                <div key={avatar} className="flex items-start gap-3 rounded-2xl bg-card-hi px-4 py-3">
                  <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${color}`}>
                    {avatar}
                  </span>
                  <p className="text-sm leading-snug text-soft">{msg}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[var(--gold-line)] bg-gold-soft px-5 py-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gold-deep" aria-hidden>
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/>
              </svg>
              <p className="text-sm font-medium text-gold-deep">
                Parte termina con esto: cada quien paga exactamente lo suyo, en segundos, desde su banco.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section
        id="como-funciona"
        className="relative isolate flex min-h-svh flex-col justify-center pb-[5svh] pt-[calc(88px+3svh)] text-white"
        style={{ background: "linear-gradient(165deg, #0f1c31 0%, #14294a 55%, #1b335a 100%)" }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute right-[-10%] top-[-20%] -z-10 aspect-square w-[700px] rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(207,164,58,0.22) 0%, transparent 65%)" }}
        />
        <div className="mx-auto w-[min(100%-2.5rem,1180px)] sm:w-[min(100%-8rem,1180px)]">
          <h2 className="text-center text-[clamp(2rem,min(4.6vw,6svh),3.6rem)] font-bold leading-tight tracking-[-0.035em] text-balance">
            Así se divide una cuenta
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-[clamp(1rem,2.2svh,1.125rem)] text-white/70 text-balance">
            Nadie hace cuentas en la servilleta y nadie se queda debiendo.
          </p>

          {/* En móvil: carrusel horizontal para que todo quepa en una pantalla */}
          <ol className="-mx-5 mt-[6svh] flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] xl:mx-0 xl:grid xl:grid-cols-4 xl:gap-5 xl:overflow-visible xl:px-0 xl:pb-0">
            <Step n={1} title="Foto al ticket" text="Parte lee los platillos y precios. Si algo no cuadra, lo corriges con un toque.">
              <TicketMock />
            </Step>
            <Step n={2} title="Cada quien marca lo suyo" text="La mesa comparte un enlace. Lo que se pidió para todos se reparte solo.">
              <PickMock />
            </Step>
            <Step n={3} title="Paga con CoDi" text="Cada persona recibe su cobro por el monto exacto con propina y paga desde su banco.">
              <QrMock />
            </Step>
            <Step n={4} title="La mesa se cierra sola" text="El pago se confirma en el servidor y todos ven en vivo quién ya pagó.">
              <PaidMock />
            </Step>
          </ol>
          <p className="mt-2 text-center text-xs text-white/50 xl:hidden">Desliza para ver los 4 pasos</p>
        </div>
      </section>

      {/* Para restaurantes */}
      <section id="negocios" className="flex min-h-svh flex-col">
        <div className="flex flex-1 items-center pb-[5svh] pt-[calc(88px+3svh)]">
          <div
            className="mx-auto grid w-[min(100%-2.5rem,1180px)] items-center gap-10 sm:w-[min(100%-8rem,1180px)] rounded-[var(--r-lg)] border border-line p-7 sm:p-12 lg:grid-cols-[1.2fr_1fr]"
            style={{ background: "linear-gradient(160deg, #ffffff 0%, #fbf5e4 100%)" }}
          >
            <div>
              <h2 className="text-[clamp(1.8rem,min(3.5vw,5svh),2.8rem)] font-bold leading-tight tracking-[-0.03em] text-balance">
                Para el restaurante, cero comisión y cero conciliación manual.
              </h2>
              <p className="mt-4 max-w-lg text-lg text-muted">
                Cada pago llega directo a tu cuenta por CoDi y queda ligado a su mesa y a su comensal. Parte no
                toca tu dinero.
              </p>
              <Link href="/mesa/nueva" className="btn btn--dark mt-8">
                Abrir una mesa
              </Link>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-center sm:gap-4">
              {[
                ["0%", "comisión"],
                ["En vivo", "confirmación"],
                ["1 cobro", "por comensal"],
              ].map(([v, l]) => (
                <div key={l} className="card px-2 py-5">
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-xl font-bold tracking-tight text-gold-deep sm:text-2xl">{v}</dd>
                  <dd className="mt-1 text-xs text-muted sm:text-sm">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Preguntas y pie */}
      <section
        id="preguntas"
        className="relative isolate flex min-h-svh flex-col text-white"
        style={{ background: "linear-gradient(165deg, #0f1c31 0%, #14294a 100%)" }}
      >
        <div className="flex flex-1 items-center pb-[5svh] pt-[calc(88px+3svh)]">
          <div className="mx-auto grid w-[min(100%-2.5rem,1180px)] gap-10 sm:w-[min(100%-8rem,1180px)] lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="text-[clamp(1.8rem,min(3.5vw,5svh),2.8rem)] font-bold leading-tight tracking-[-0.03em] text-balance">
                Preguntas frecuentes
              </h2>
              <p className="mt-3 max-w-sm text-white/70">Lo que suelen preguntar los restaurantes y sus comensales antes de abrir la primera mesa.</p>
              <Link href="/mesa/nueva" className="btn btn--primary mt-8">
                Abrir una mesa
              </Link>
            </div>
            <div className="divide-y divide-white/12 rounded-[var(--r-lg)] border border-white/12 bg-white/[0.04]">
              {faqs.map(([q, a]) => (
                <details key={q} className="group px-6 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {q}
                    <span aria-hidden className="text-2xl font-light text-gold-hi transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-white/70">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
        <footer className="border-t border-white/12 py-8">
          <div className="mx-auto flex w-[min(100%-2.5rem,1180px)] flex-wrap items-center justify-between gap-4 text-sm text-white/60 sm:w-[min(100%-8rem,1180px)]">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.08)]">
                <CoinLogo size={34} className="h-auto w-[34px]" />
              </span>
              <div>
                <p className="text-lg font-semibold leading-none text-white">Parte</p>
                <p className="mt-1 text-xs uppercase tracking-[0.18em] text-gold-hi">Divide · Paga · Listo</p>
              </div>
            </div>
            <p>Pagos CoDi mediante la API de Pey · Hackatón México 2026</p>
          </div>
        </footer>
      </section>
    </main>
  );
}

/* ───── Tarjeta de dolor ───── */

function PainCard({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="card flex flex-col gap-4 p-6">
      <span className="grid size-11 place-items-center rounded-2xl bg-card-hi text-text">
        {icon}
      </span>
      <div>
        <h3 className="font-semibold tracking-tight text-text">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
      </div>
    </div>
  );
}

/* ───── Paso del flujo ───── */

function Step({ n, title, text, children }: { n: number; title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex w-[min(82%,320px)] shrink-0 snap-center flex-col xl:w-auto">
      <div className="flex h-[clamp(200px,28svh,230px)] flex-col justify-center rounded-[var(--r-lg)] bg-white p-5 xl:p-6 text-text shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:-translate-y-1">
        {children}
      </div>
      <div className="mt-5 flex gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/12 text-sm font-semibold text-gold-hi">
          {n}
        </span>
        <div>
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <p className="mt-1 leading-relaxed text-white/70">{text}</p>
        </div>
      </div>
    </li>
  );
}

/* ───── Ilustraciones de cada paso ───── */

function TicketMock() {
  const rows = [
    ["Enchiladas verdes", "$145.00"],
    ["Tacos al pastor", "$120.00"],
    ["Guacamole", "$90.00"],
    ["Aguas y cervezas", "$54.00"],
  ];
  return (
    <div className="text-sm">
      <div className="mb-2.5">
        <p className="font-semibold">Ticket · Mesa 4</p>
        <p className="text-xs text-muted">Leído de la foto</p>
      </div>
      <ul className="space-y-1">
        {rows.map(([item, price]) => (
          <li key={item} className="flex justify-between gap-2">
            <span className="truncate text-soft">{item}</span>
            <span className="tabular-nums">{price}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2.5 flex justify-between border-t border-dashed border-line pt-2 font-semibold">
        <span>Total</span>
        <span className="tabular-nums">$409.00</span>
      </div>
    </div>
  );
}

function PickMock() {
  const rows: [string, string[]][] = [
    ["Enchiladas verdes", ["A"]],
    ["Tacos al pastor", ["L"]],
    ["Guacamole", ["A", "C"]],
  ];
  return (
    <div className="text-sm">
      <p className="mb-2.5 font-semibold">¿Qué pediste?</p>
      <ul className="space-y-2">
        {rows.map(([item, who]) => (
          <li key={item} className="flex items-center justify-between gap-2 rounded-xl bg-card-hi px-3 py-2">
            <span className="truncate">{item}</span>
            <span className="flex -space-x-1.5">
              {who.map((w) => (
                <span key={w} className="grid size-6 place-items-center rounded-full border-2 border-white bg-text text-[0.65rem] font-semibold text-white">
                  {w}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-xs text-muted">Guacamole compartido entre 2</p>
    </div>
  );
}

function QrMock() {
  // Patrón decorativo determinista, no es un QR real.
  const cells = Array.from({ length: 81 }, (_, i) => (i * 37 + (i >> 2) * 11) % 7 < 3);
  const finder = (r: number, c: number) => (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
  return (
    <div className="flex items-center gap-4 xl:gap-5">
      <div className="grid shrink-0 grid-cols-9 gap-[3px] rounded-xl border border-line p-2.5">
        {cells.map((on, i) => {
          const r = Math.floor(i / 9);
          const c = i % 9;
          const f = finder(r, c);
          const center = f && r % 3 === 1 && c % 3 === 1;
          return <span key={i} className={`size-[9px] rounded-[2px] ${center ? "bg-gold" : f || on ? "bg-text" : "bg-transparent"}`} />;
        })}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted">Carla</p>
        <p className="text-2xl font-bold tracking-tight tabular-nums">$136.50</p>
        <p className="mt-1 text-xs text-muted">Incluye 10% de propina</p>
      </div>
    </div>
  );
}

function PaidMock() {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="grid size-14 place-items-center rounded-full bg-ok text-white shadow-[0_0_0_8px_var(--ok-soft)]">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <p className="mt-3 text-lg font-bold">Mesa pagada</p>
      <p className="text-sm text-muted">3 de 3 · $449.90 con propina</p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-fill">
        <div className="h-full w-full rounded-full bg-gradient-to-r from-gold to-gold-hi" />
      </div>
    </div>
  );
}

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.604-3.369-1.341-3.369-1.341-.454-1.155-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836a9.59 9.59 0 0 1 2.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.741 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
    </svg>
  );
}
