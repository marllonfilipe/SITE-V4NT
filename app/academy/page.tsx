import type { Metadata } from "next";
import { AcademyLanding } from "../components/AcademyLanding";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";

export const metadata: Metadata = {
  title: "VANT Academy | Capacitação comercial para líderes e equipes",
  description: "Mentorias e treinamentos práticos para capacitar líderes e equipes a aplicar métodos, processos e tecnologia na operação da empresa.",
  alternates: { canonical: "/academy" },
};

export default function AcademyPage() {
  return <>
    <Header academy />
    <main><AcademyLanding standalone /></main>
    <Footer />
  </>;
}
