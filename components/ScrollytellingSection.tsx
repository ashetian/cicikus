"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Sun, Compass, Heart, Crown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Budgie3DStage, {
  type Budgie3DAction,
  type BudgieAccessory,
  type BudgieColorway,
} from "@/components/Budgie3DStage";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface StoryChapter {
  id: string;
  index: string;
  era: string;
  title: string;
  lead: string;
  body: string;
  stageCaption: string;
  colorLabel: string;
  colorway: BudgieColorway;
  accessory: BudgieAccessory;
  action: Budgie3DAction;
  djActive: boolean;
  stageBg: string;
  accentBg: string;
  yawOffset: number;
  icon: LucideIcon;
}

const CHAPTERS: readonly StoryChapter[] = [
  {
    id: "wild-flock",
    index: "[01]",
    era: "Köken • İç Avustralya",
    title: "Vahşi Sürü",
    lead: "Avustralya'nın kavurucu çöllerinde milyonluk yeşil fırtına",
    body: "Evimizin neşesi olan o minik dost, milyonlarca yıllık göçebe bir hayatta kalma uzmanıdır. Yağmurun peşinden kilometrelerce uçan dev sürüler, kurak taşrada gökyüzünü zümrüt yeşiline boyar.",
    stageCaption: "Doğal renk: Zümrüt yeşili ve güneş sarısı kamuflaj",
    colorLabel: "FISTIK • VAHŞİ YEŞİL",
    colorway: "lime",
    accessory: "none",
    action: "idle",
    djActive: false,
    stageBg: "#A3E635",
    accentBg: "bg-[#A3E635]",
    yawOffset: -0.25,
    icon: Sun,
  },
  {
    id: "domestication",
    index: "[02]",
    era: "1840 • Avrupa Yolculuğu",
    title: "Evcilleşme",
    lead: "1840'ta Avrupa'ya ilk yolculuk ve kafes diplomasisi",
    body: "John Gould'un İngiltere'ye götürdüğü ilk muhabbet kuşları, zarif sesleri ve meraklı bakışlarıyla salonların gözdesi oldu. Kısa sürede insanları nasıl ikna edeceğini öğrenen taraf aslında kuşlardı.",
    stageCaption: "Salon çağı: İlk mavi mutasyon ve darı diplomasisi",
    colorLabel: "MAVİŞ • SALON MUTASYONU",
    colorway: "sky",
    accessory: "none",
    action: "millet_frenzy",
    djActive: false,
    stageBg: "#E9E4D8",
    accentBg: "bg-[#38BDF8]",
    yawOffset: 0.2,
    icon: Compass,
  },
  {
    id: "mirror-love",
    index: "[03]",
    era: "Yansıma • Sonsuz Flört",
    title: "Aynaya Aşık Olma",
    lead: "Karşıdaki o yakışıklı yabancıyla bitmeyen flört",
    body: "Kafes aynasında beliren kusursuz yabancıya saatlerce serenat yapmak, gagayla nazikçe selam vermek ve hiç karşılık beklemeden kur dansına kalkışmak... Aşk bazen sadece iyi parlatılmış bir camdır.",
    stageCaption: "Ayna sendromu: Karşıdaki kuş da çok yakışıklı",
    colorLabel: "LİLA • ROMANTİK DÖNEM",
    colorway: "violet",
    accessory: "sunglasses",
    action: "mirror_kiss",
    djActive: false,
    stageBg: "#FAF8F3",
    accentBg: "bg-[#A78BFA]",
    yawOffset: 0,
    icon: Heart,
  },
  {
    id: "living-room-ruler",
    index: "[04]",
    era: "Günümüz • Mutlak İktidar",
    title: "Evin Tek Hakimi",
    lead: "Salonun avizesinden insanları yöneten mutlak iktidar",
    body: "Artık ne çöl rüzgârı ne de uzak kıtalar... Oda sıcaklığı ideal, dal darısı zamanında geliyor ve ev halkı tek bir ıslıkla hizaya geçiyor. Avize tahtından salonu yöneten 35 gramlık bir hükümdarlık.",
    stageCaption: "Taht odası: Salon avizesi, disko ışıkları ve sınırsız darı",
    colorLabel: "LİMON • ALTIN HÜKÜMDAR",
    colorway: "lutino",
    accessory: "crown",
    action: "dj_headbang",
    djActive: true,
    stageBg: "#FACC15",
    accentBg: "bg-[#FACC15]",
    yawOffset: 0.3,
    icon: Crown,
  },
];

export default function ScrollytellingSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (titleRef.current) {
          gsap.fromTo(
            titleRef.current,
            { y: 18 },
            {
              y: -18,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8,
              },
            }
          );
        }

        if (progressBarRef.current) {
          gsap.fromTo(
            progressBarRef.current,
            { scaleX: 0.12 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top 60%",
                end: "bottom 75%",
                scrub: 0.5,
              },
            }
          );
        }
      });

      mm.add("(min-width: 1024px)", () => {
        const chapterEls = gsap.utils.toArray<HTMLElement>("[data-chapter-step]");
        chapterEls.forEach((el, idx) => {
          ScrollTrigger.create({
            trigger: el,
            start: "top 58%",
            end: "bottom 42%",
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });
        });
      });

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef }
  );

  const activeChapter = CHAPTERS[activeIndex] ?? CHAPTERS[0];
  const ActiveIcon = activeChapter.icon;

  const scrollToChapter = (idx: number) => {
    setActiveIndex(idx);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      return;
    }
    const el = sectionRef.current?.querySelector<HTMLElement>(
      `[data-chapter-step="${idx}"]`
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="tarihce"
      aria-labelledby="scrollytelling-heading"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-x-clip border-t-[3px] border-[#141413] bg-[#F4F1EA] py-6 text-[#141413] sm:py-16 lg:min-h-0 lg:py-24"
    >
      <div className="relative mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12">
        {/* Monumental Brutalist Header */}
        <div
          ref={titleRef}
          className="mb-3 border-b-[3px] border-[#141413] pb-3 sm:mb-12 sm:pb-8 lg:mb-16 lg:pb-10"
        >
          <div className="mb-2 inline-flex items-center gap-2 bg-[#141413] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FACC15] sm:mb-5 sm:gap-2.5 sm:px-4 sm:py-2 sm:text-xs">
            <span>[04]</span>
            <span>•</span>
            <span>ZAMAN TÜNELİ</span>
          </div>

          <h2
            id="scrollytelling-heading"
            className="font-display text-2xl font-extrabold uppercase leading-[0.96] tracking-tight text-[#141413] sm:text-6xl lg:text-7xl xl:text-8xl"
          >
            AVUSTRALYA ÇÖLLERİNDEN{" "}
            <span className="my-0.5 inline-block border-[2px] border-[#141413] bg-[#A3E635] px-2 py-0.5 shadow-[4px_4px_0_#141413] sm:my-1 sm:border-[3px] sm:px-3 sm:py-1 sm:shadow-[8px_8px_0_#141413]">
              SALONUN AVİZESİNE
            </span>
          </h2>

          <p className="mt-6 hidden max-w-2xl text-base font-semibold leading-relaxed text-[#141413]/85 sm:block sm:text-lg">
            Kurak taşranın zümrüt fırtınasından yemek masasının başköşesine uzanan
            dört perdelik görkemli yükseliş hikâyesi. Kaydırdıkça kuş hem renk
            hem karakter değiştirir.
          </p>
        </div>

        {/* Two-Column Neo-Brutalist Scrollytelling Layout */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-6 lg:grid-cols-12 lg:gap-12">
          {/* MASSIVE Sticky 3D Stage (top on mobile, right 7 cols on desktop) */}
          <div className="order-1 lg:sticky lg:top-8 lg:order-2 lg:col-span-7">
            <div className="brutal-box-lg overflow-hidden bg-[#FAF8F3]">
              {/* Stage Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#141413] bg-[#FAF8F3] px-3.5 py-2.5 sm:gap-4 sm:px-6 sm:py-4">
                <div className="flex items-center gap-2.5 sm:gap-3.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border-[2px] border-[#141413] text-[#141413] shadow-[2px_2px_0_#141413] transition-colors duration-200 sm:h-12 sm:w-12 sm:border-[3px] sm:shadow-[3px_3px_0_#141413] ${activeChapter.accentBg}`}
                  >
                    <ActiveIcon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="block font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#141413]/70 sm:text-xs">
                      {activeChapter.index} • {activeChapter.era}
                    </span>
                    <h3 className="font-display text-base font-extrabold uppercase tracking-tight text-[#141413] sm:text-2xl">
                      {activeChapter.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`brutal-tag hidden px-3 py-1 font-mono text-xs font-extrabold uppercase text-[#141413] sm:inline-block ${activeChapter.accentBg}`}
                  >
                    {activeChapter.colorLabel}
                  </span>
                  <span className="border-[2px] border-[#141413] bg-[#141413] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#FAF8F3] sm:border-[3px] sm:px-3 sm:py-1 sm:text-xs">
                    0{activeIndex + 1} — 0{CHAPTERS.length}
                  </span>
                </div>
              </div>

              {/* MASSIVE Zero-Crop 3D Canvas */}
              <div
                className="relative h-[210px] w-full border-b-[3px] border-[#141413] transition-colors duration-300 sm:h-[340px] lg:h-[68vh] lg:min-h-[560px]"
                style={{ backgroundColor: activeChapter.stageBg }}
              >
                <Budgie3DStage
                  colorway={activeChapter.colorway}
                  accessory={activeChapter.accessory}
                  action={activeChapter.action}
                  djActive={activeChapter.djActive}
                  background={activeChapter.stageBg}
                  yawOffset={activeChapter.yawOffset}
                  cameraZ={3.15}
                  rounded={false}
                />
              </div>

              {/* Stage Footer Controls & Progress */}
              <div className="flex flex-col gap-2.5 bg-[#FAF8F3] p-2.5 sm:gap-4 sm:p-5 lg:p-6">
                <div className="hidden flex-wrap items-center justify-between gap-3 lg:flex">
                  <p className="text-sm font-bold text-[#141413] sm:text-base">
                    {activeChapter.stageCaption}
                  </p>
                  <span className="font-mono text-xs font-bold uppercase text-[#141413]/70">
                    3D SÜRÜKLE • İNCELE
                  </span>
                </div>

                {/* Sharp Brutalist Scroll Progress Track */}
                <div className="hidden h-3.5 w-full overflow-hidden border-[3px] border-[#141413] bg-[#E9E4D8] lg:block">
                  <div
                    ref={progressBarRef}
                    className={`h-full origin-left transition-colors duration-200 ${activeChapter.accentBg}`}
                  />
                </div>

                {/* Accessible Chapter Quick Jump Buttons */}
                <div
                  className="grid grid-cols-4 gap-2 sm:gap-3"
                  role="tablist"
                  aria-label="Hikâye bölümleri"
                >
                  {CHAPTERS.map((chapter, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        onClick={() => scrollToChapter(idx)}
                        className={`brutal-btn min-h-[44px] cursor-pointer px-2 py-2 font-mono text-xs font-extrabold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] sm:min-h-[48px] sm:py-2.5 ${
                          isCurrent
                            ? `${chapter.accentBg} text-[#141413]`
                            : "bg-[#F4F1EA] text-[#141413] hover:bg-[#FAF8F3]"
                        }`}
                      >
                        {chapter.index}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Active Chapter Concise Story Card (< lg) */}
          <div className="order-2 lg:hidden">
            <article className="brutal-box bg-[#FAF8F3] p-3.5 sm:p-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#141413] pb-2">
                <span
                  className={`inline-flex items-center gap-1.5 border-2 border-[#141413] px-2 py-0.5 font-mono text-[11px] font-extrabold uppercase text-[#141413] ${activeChapter.accentBg}`}
                >
                  <ActiveIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{activeChapter.index}</span>
                </span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141413]/75">
                  {activeChapter.colorLabel}
                </span>
              </div>

              <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-[#141413] sm:text-2xl">
                {activeChapter.title}
              </h3>

              <p className="mt-1 text-xs font-bold leading-snug text-[#141413] sm:text-base">
                {activeChapter.lead}
              </p>

              <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#141413]/85 sm:text-sm">
                {activeChapter.body}
              </p>
            </article>
          </div>

          {/* Scrolling Chapters Column (5 cols on desktop lg+) */}
          <div className="order-2 hidden flex-col gap-8 lg:order-1 lg:col-span-5 lg:flex lg:gap-12">
            {CHAPTERS.map((chapter, idx) => {
              const Icon = chapter.icon;
              const isActive = idx === activeIndex;

              return (
                <article
                  key={chapter.id}
                  data-chapter-step={idx}
                  className={`brutal-box group p-6 transition-colors duration-200 sm:p-8 ${
                    isActive
                      ? "bg-[#FAF8F3]"
                      : "bg-[#E9E4D8] opacity-90 hover:bg-[#FAF8F3] hover:opacity-100"
                  }`}
                >
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#141413] pb-4">
                    <span
                      className={`inline-flex items-center gap-2 border-2 border-[#141413] px-3 py-1.5 font-mono text-xs font-extrabold uppercase text-[#141413] shadow-[3px_3px_0_#141413] ${
                        isActive ? chapter.accentBg : "bg-[#F4F1EA]"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{chapter.index}</span>
                    </span>

                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#141413]/75">
                      {chapter.era}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#141413] sm:text-4xl">
                    {chapter.title}
                  </h3>

                  <p className="mt-3 text-base font-bold leading-snug text-[#141413] sm:text-lg">
                    {chapter.lead}
                  </p>

                  <p className="mt-3 text-sm font-medium leading-relaxed text-[#141413]/85 sm:text-base">
                    {chapter.body}
                  </p>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t-2 border-[#141413] pt-3 font-mono text-xs font-extrabold uppercase">
                    <span>{chapter.colorLabel}</span>
                    <button
                      type="button"
                      onClick={() => scrollToChapter(idx)}
                      className={`brutal-btn min-h-[44px] cursor-pointer px-3.5 py-2 font-mono text-xs font-extrabold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                        isActive
                          ? "bg-[#141413] text-[#FAF8F3]"
                          : "bg-[#FAF8F3] text-[#141413]"
                      }`}
                    >
                      {isActive ? "Sahnede" : "Bölüme Git"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
