import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BrowserTitle } from "./components/BrowserTitle";
import { InitialScrollGuard } from "./components/InitialScrollGuard";
import "./styles/globals.css";
import "./styles/responsive.css";
import "./styles/cases.css";
import "./styles/testimonials.css";
import "./styles/diagnostic.css";
import "./styles/linkedin.css";
import "./styles/ui-polish.css";
import "./styles/ai.css";
import "./styles/platform.css";
import "./styles/academy.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://v4nt.com.br"),
  title: "VANT",
  applicationName: "VANT",
  description: "A VANT implementa processos e tecnologia e capacita líderes e equipes para operar melhor e evoluir operações comerciais B2B.",
  openGraph: { title: "VANT | Ecossistema para Operações Comerciais", description: "Implementamos processos e tecnologia e preparamos equipes para operar com método, dados e autonomia.", type: "website", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title: "VANT | Ecossistema para Operações Comerciais", description: "Implementamos processos e tecnologia e preparamos equipes para operar com método, dados e autonomia." },
  icons: { icon: "/images/vant-favicon.png", shortcut: "/images/vant-favicon.png", apple: "/images/vant-favicon.png" },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body className={`${inter.variable} antialiased`}><BrowserTitle /><InitialScrollGuard />{children}</body></html>;
}

