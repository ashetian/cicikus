import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Syne,
} from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Cici Kuş Atölyesi — İnteraktif Muhabbet Kuşu Deneyimi",
  description:
    "Darı at, DJ modunu aç, kuş dilini çöz ve masanın kenarındaki her şeyi devir. Toy art estetiğinde interaktif muhabbet kuşu oyun alanı.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable} ${syne.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-[#F4F1EA] text-[#141413] selection:bg-[#A3E635] selection:text-[#141413]">
        {children}
      </body>
    </html>
  );
}
