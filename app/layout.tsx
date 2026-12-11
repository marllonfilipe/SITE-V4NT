import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BrowserTitle } from "./components/BrowserTitle";
import { InitialScrollGuard } from "./components/InitialScrollGuard";
import "./globals.css";
import "./responsive.css";
import "./cases.css";
import "./testimonials.css";
import "./diagnostic.css";
import "./linkedin.css";
import "./ui-polish.css";
import "./ai.css";
import "./platform.css";
import "./academy.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://v4nt.com.br"),
  title: "VANT | Growth Tech para Operações Comerciais",
  applicationName: "VANT",
  description: "A VANT implementa processos e tecnologia e capacita líderes e equipes para operar melhor e evoluir operações comerciais B2B.",
  openGraph: { title: "VANT | Implementação e capacitação comercial para empresas", description: "Implementamos processos e tecnologia e preparamos equipes para operar com método, dados e autonomia.", type: "website", locale: "pt_BR" },
  icons: { icon: "/images/vant-favicon.png", shortcut: "/images/vant-favicon.png", apple: "/images/vant-favicon.png" },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body className={`${inter.variable} antialiased`}><BrowserTitle /><InitialScrollGuard />{children}</body></html>;
}

