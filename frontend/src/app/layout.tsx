import type { Metadata, Viewport } from "next";
import { Fredoka, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import BottomNav from "../components/layout/BottomNav";
import AccessibilityProvider from "../components/layout/AccessibilityProvider";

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
  icons: {
    icon: [
      { url: '/icon.png', sizes: '32x32', type: 'image/png' },
      { url: '/tempera.webp', type: 'image/webp' },
    ],
    shortcut: '/tempera.webp',
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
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
        <AccessibilityProvider />
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
