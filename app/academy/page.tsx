import type { Metadata } from "next";
import { AcademyLanding } from "../components/AcademyLanding";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";

export const metadata: Metadata = {
  title: "VANT",
  description: "Plataforma de desenvolvimento comercial para profissionais e empresas com cursos, trilhas de aprendizagem e inteligência artificial.",
  openGraph: {
    title: "VANT Academy | Desenvolvimento comercial para profissionais e empresas",
    description: "Plataforma de desenvolvimento comercial para profissionais e empresas com cursos, trilhas de aprendizagem e inteligência artificial.",
    type: "website",
    locale: "pt_BR",
  },
  alternates: { canonical: "/academy" },
};

export default function AcademyPage() {
  return <>
    <Header academy />
    <main><AcademyLanding standalone /></main>
    <Footer />
  </>;
}
