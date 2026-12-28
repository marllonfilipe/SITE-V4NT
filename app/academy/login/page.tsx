import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { academyEntry } from "../paths";

export const metadata: Metadata = {
  title: "VANT Academy | Login",
  description: "Acesse sua experiência de mentorias na VANT Academy.",
};

export default function AcademyLoginPage() {
  redirect(academyEntry);
}
