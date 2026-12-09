import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Parte: divide la cuenta y paga con CoDi";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const svg = await readFile(join(process.cwd(), "public", "logo.svg"), "utf8");
  const logo = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 56,
          background: "linear-gradient(135deg, #0f1c31 0%, #1b335a 100%)",
          color: "#fff",
          fontFamily: "sans-serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={300} height={279} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>Parte</div>
          <div style={{ marginTop: 18, fontSize: 36, color: "#e3c067", letterSpacing: 6 }}>DIVIDE · PAGA · LISTO</div>
          <div style={{ marginTop: 28, fontSize: 32, color: "rgba(255,255,255,0.75)", maxWidth: 560 }}>Cada quien paga lo suyo, con CoDi.</div>
        </div>
      </div>
    ),
    size,
  );
}