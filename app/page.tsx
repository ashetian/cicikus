import SmoothScrollProvider from "@/components/SmoothScrollProvider";
import SoundToggle from "@/components/SoundToggle";
import HeroPlayground from "@/components/HeroPlayground";
import BrutalMarquee from "@/components/BrutalMarquee";
import BudgiePassportStudio from "@/components/BudgiePassportStudio";
import BodyLanguageDecoder from "@/components/BodyLanguageDecoder";
import ScrollytellingSection from "@/components/ScrollytellingSection";
import TableChaosGame from "@/components/TableChaosGame";
import BudgieQuiz from "@/components/BudgieQuiz";
import ChaosTimeline from "@/components/ChaosTimeline";

export default function Home() {
  return (
    <SmoothScrollProvider>
      <SoundToggle />
      <main className="flex flex-col w-full bg-[#F4F1EA] text-[#141413]">
        <HeroPlayground />
        <BrutalMarquee
          variant="dark"
          items={[
            "CİCİ KUŞ 2.0",
            "DARI VER",
            "AVİZE BENİM",
            "MASA KENARI TEHLİKEDE",
            "GICIR GICIR",
          ]}
        />
        <BudgiePassportStudio />
        <BodyLanguageDecoder />
        <BrutalMarquee
          variant="lime"
          items={[
            "AVUSTRALYA ÇÖLLERİNDEN SALONA",
            "35 GRAM SAF EGO",
            "AYNA ÖNÜ FLÖRT",
            "06:00 ZORUNLU ALARM",
          ]}
        />
        <ScrollytellingSection />
        <TableChaosGame />
        <BrutalMarquee
          variant="yellow"
          items={[
            "HANGİ MUHABBET KUŞUSUN?",
            "4 SORUDA KAOS PROFİLİN",
            "DARI MAFYASI",
            "AVİZE İMPARATORU",
          ]}
        />
        <BudgieQuiz />
        <ChaosTimeline />
      </main>
    </SmoothScrollProvider>
  );
}
