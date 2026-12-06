"use client";

import { useEffect, useRef, useState } from "react";

/** "Parte" con letras que entran una a una y después una ola dorada. */
export function Wordmark({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const total = 250 + text.length * 90 + 800;
    const t = setTimeout(() => ref.current?.classList.add("is-done"), total);
    return () => clearTimeout(t);
  }, [text]);
  return (
    <span ref={ref} className="wordmark inline-flex" aria-hidden>
      {text.split("").map((ch, i) => (
        <span key={i} className="wordmark-ch" style={{ "--i": i } as React.CSSProperties}>
          {ch}
        </span>
      ))}
    </span>
  );
}

/** Control lateral para saltar entre secciones con scroll suave. */
export function SectionNav({ sections }: { sections: { id: string; label: string; dark?: boolean }[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  const dark = sections.find((s) => s.id === active)?.dark;
  return (
    <nav
      aria-label="Secciones"
      className={`section-nav fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-1.5 rounded-full border px-1 py-3 backdrop-blur-xl transition-colors duration-300 sm:flex md:right-5 ${
        dark ? "on-dark border-white/15 bg-[#0f1c31]/85" : "border-line bg-white/70 shadow-[var(--shadow-float)]"
      }`}
    >
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={active === s.id}
          aria-label={s.label}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
            history.replaceState(null, "", `#${s.id}`);
          }}
        >
          <span className="dot" />
          <span className="tip">{s.label}</span>
        </a>
      ))}
    </nav>
  );
}
