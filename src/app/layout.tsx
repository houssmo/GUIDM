import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GUIDM — Guide du dispositif médical",
  description:
    "Qualification, périmètre et classification des logiciels de santé au regard du règlement (UE) 2017/745. Un outil de travail traçable pour les affaires réglementaires.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
