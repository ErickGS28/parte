import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

const description = "Divide la cuenta del restaurante a partir de una foto del ticket. Cada comensal marca lo suyo y paga con CoDi.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "Parte: cada quien paga lo suyo", template: "%s · Parte" },
  description,
  applicationName: "Parte",
  openGraph: { title: "Parte: cada quien paga lo suyo", description, siteName: "Parte", locale: "es_MX", type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}