import type { Metadata, Viewport } from "next";
import { Fredoka, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import BottomNav from "../components/layout/BottomNav";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Tempera - Sua cozinha assistida por IA, voz e gestos",
  description:
    "Plataforma culinária inteligente e acessível com controle por voz, navegação por gestos das mãos e IA personalizada para receitas.",
  keywords: ["culinária", "receitas", "IA", "acessibilidade", "voz", "gestos", "Tempera", "TCC"],
  authors: [{ name: "Grupo Tempera Etec Peruíbe" }],
};

export const viewport: Viewport = {
  themeColor: "#F57820",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${fredoka.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#FFF9F2] text-[#0C0A09] selection:bg-[#FED74C] selection:text-[#0C0A09]"
      >
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
