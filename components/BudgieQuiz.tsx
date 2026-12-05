"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  Check,
  Copy,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  Wheat,
} from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";
import Budgie3DStage, {
  type Budgie3DAction,
  type BudgieAccessory,
  type BudgieColorway,
} from "@/components/Budgie3DStage";

type ArchetypeId = "siren" | "mafia" | "philosopher" | "emperor";

interface QuizOption {
  id: string;
  label: string;
  archetype: ArchetypeId;
}

interface QuizQuestion {
  id: string;
  step: string;
  prompt: string;
  options: readonly QuizOption[];
}

interface ArchetypeProfile {
  id: ArchetypeId;
  title: string;
  badge: string;
  accentBg: string;
  colorway: BudgieColorway;
  accessory: BudgieAccessory;
  action: Budgie3DAction;
  summary: string;
  analysis: string;
  stats: {
    chaos: number;
    ego: number;
    millet: number;
  };
}

const QUESTIONS: readonly QuizQuestion[] = [
  {
    id: "q1",
    step: "SORU 01 • MASA OPERASYONU",
    prompt: "Masanın kenarında dolu bir kahve kupası gördün, ne yaparsın?",
    options: [
      {
        id: "q1-a",
        label: "Göz teması kurar, tek pençe darbesiyle yere yollarım.",
        archetype: "mafia",
      },
      {
        id: "q1-b",
        label: "Kupaya tünüp 90 desibel zafer çığlığı atarım.",
        archetype: "siren",
      },
      {
        id: "q1-c",
        label: "Sıcak sıvının yansımasında evrenin anlamını sorgularım.",
        archetype: "philosopher",
      },
      {
        id: "q1-d",
        label: "Kupayı pas geçer, doğrudan tepedeki avizeye konarım.",
        archetype: "emperor",
      },
    ],
  },
  {
    id: "q2",
    step: "SORU 02 • ŞAFAK VAKTİ",
    prompt: "Sabah 06:00 oldu, ev halkı hâlâ uyuyor. Planın ne?",
    options: [
      {
        id: "q2-a",
        label: "Tek kişilik alarm korosu kurar, mahalleyi ayağa kaldırırım.",
        archetype: "siren",
      },
      {
        id: "q2-b",
        label: "Sessizce darı kavanozunun kapağını sökmeye çalışırım.",
        archetype: "mafia",
      },
      {
        id: "q2-c",
        label: "Tünekte tek ayak üstünde sabah meditasyonuna geçerim.",
        archetype: "philosopher",
      },
      {
        id: "q2-d",
        label: "Kafes teline ritim tutup odaya özel parti başlatırım.",
        archetype: "emperor",
      },
    ],
  },
  {
    id: "q3",
    step: "SORU 03 • AYNA KARŞILAŞMASI",
    prompt: "Aynada kendi yansımayla göz göze geldin!",
    options: [
      {
        id: "q3-a",
        label: "Bu yakışıklı da kim deyip saatlerce derin sohbete dalarım.",
        archetype: "philosopher",
      },
      {
        id: "q3-b",
        label: "İki gaga darbesiyle bölge sınırlarımı hemen çizerim.",
        archetype: "mafia",
      },
      {
        id: "q3-c",
        label: "Tacımı düzeltir, aynadaki hayranıma el sallarım.",
        archetype: "emperor",
      },
      {
        id: "q3-d",
        label: "Ona en tiz serenadımı söyleyip düet yapmasını beklerim.",
        archetype: "siren",
      },
    ],
  },
  {
    id: "q4",
    step: "SORU 04 • YÜKSEK SES ALARMI",
    prompt: "Evde elektrik süpürgesi çalıştırıldı!",
    options: [
      {
        id: "q4-a",
        label: "Süpürgeden daha yüksek ses çıkarıp düelloyu kazanırım!",
        archetype: "siren",
      },
      {
        id: "q4-b",
        label: "Kulaklığı takmış gibi kafamı sallar, ritme eşlik ederim.",
        archetype: "emperor",
      },
      {
        id: "q4-c",
        label: "Bu gürültüye rağmen darı stoklarımı korumaya alırım.",
        archetype: "mafia",
      },
      {
        id: "q4-d",
        label: "Tüylerimi kabartıp en yüksek rafa çekilerek gözlem yaparım.",
        archetype: "philosopher",
      },
    ],
  },
];

const ARCHETYPES: Record<ArchetypeId, ArchetypeProfile> = {
  siren: {
    id: "siren",
    title: "06:00 Siren Paşası",
    badge: "DESİBEL KRALI",
    accentBg: "#FACC15",
    colorway: "lutino",
    accessory: "crown",
    action: "puff_shock",
    summary:
      "Güneş doğmadan uyanır, bütün evin biyolojik saatini tek başına yönetirsin.",
    analysis:
      "Senin için sessizlik sadece bir sonraki yüksek perdeli solo öncesi nefes alma molasıdır. Taç takman boşuna değil; evdeki herkes senin sabah programına göre uyanır, uyur ve çay demler.",
    stats: {
      chaos: 94,
      ego: 89,
      millet: 78,
    },
  },
  mafia: {
    id: "mafia",
    title: "Darı Mafyası",
    badge: "KURU YEMİŞ BARONU",
    accentBg: "#A3E635",
    colorway: "lime",
    accessory: "sunglasses",
    action: "millet_frenzy",
    summary:
      "Gözlüğünü takar, evdeki tüm darı ve çekirdek ticaretini perde arkasından yönetirsin.",
    analysis:
      "Masanın kenarındaki her nesne senin için potansiyel bir pazarlık aracıdır. Dal darı gecikirse klavyeden iki tuş eksilir, kupa yere iner. Kimseyle tartışmazsın, sadece bakışınla hizaya getirirsin.",
    stats: {
      chaos: 97,
      ego: 85,
      millet: 100,
    },
  },
  philosopher: {
    id: "philosopher",
    title: "Ayna Filozofu",
    badge: "DERİN DÜŞÜNÜR",
    accentBg: "#A78BFA",
    colorway: "violet",
    accessory: "none",
    action: "mirror_kiss",
    summary:
      "Aynadaki yansımanla evrenin sırlarını çözer, gaga gıcırdatarak bilgeliğini paylaşırsın.",
    analysis:
      "Aksesuara ihtiyacın yok; duruşun zaten başlı başına bir manifesto. Ev halkı televizyon izlerken sen en sevdiğin köşede tek ayak üzerinde varoluşsal sorgulamalar yapar, arada aynadaki dostuna öpücük yollarsın.",
    stats: {
      chaos: 68,
      ego: 92,
      millet: 82,
    },
  },
  emperor: {
    id: "emperor",
    title: "Avize İmparatoru",
    badge: "TAVAN HAKİMİ",
    accentBg: "#FB7185",
    colorway: "coral",
    accessory: "headphones",
    action: "dj_headbang",
    summary:
      "Evin en yüksek noktasını fetheder, kendi kafandaki ritimle bütün salonu yönetirsin.",
    analysis:
      "Yerde yürümek sana göre değil. Avize senin taht odan, müzik ise resmi marşındır. Aşağıdaki insanların seni indirme çabalarını yukarıdan hafif bir kafa sallayışla izler, partiye devam edersin.",
    stats: {
      chaos: 91,
      ego: 98,
      millet: 86,
    },
  },
};

function computeWinningArchetype(answers: ArchetypeId[]): ArchetypeId {
  const counts: Record<ArchetypeId, number> = {
    siren: 0,
    mafia: 0,
    philosopher: 0,
    emperor: 0,
  };

  answers.forEach((choice) => {
    counts[choice] += 1;
  });

  const order: ArchetypeId[] = ["siren", "mafia", "philosopher", "emperor"];
  let winner: ArchetypeId = order[0];
  let bestScore = -1;

  for (const id of order) {
    if (counts[id] > bestScore) {
      bestScore = counts[id];
      winner = id;
    }
  }

  return winner;
}

export default function BudgieQuiz() {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<ArchetypeId[]>([]);
  const [copied, setCopied] = useState<boolean>(false);

  const copyTimerRef = useRef<number | null>(null);
  const hasFiredConfettiRef = useRef<boolean>(false);

  const isCompleted = answers.length === QUESTIONS.length;

  const winningProfile = useMemo(() => {
    if (!isCompleted) return null;
    const winnerId = computeWinningArchetype(answers);
    return ARCHETYPES[winnerId];
  }, [answers, isCompleted]);

  useEffect(() => {
    if (isCompleted && !hasFiredConfettiRef.current) {
      hasFiredConfettiRef.current = true;
      confetti({
        particleCount: 70,
        spread: 72,
        origin: { y: 0.65 },
        colors: ["#A3E635", "#FACC15", "#38BDF8", "#A78BFA", "#FB7185"],
        disableForReducedMotion: true,
      });
    }
    if (!isCompleted) {
      hasFiredConfettiRef.current = false;
    }
  }, [isCompleted]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleAnswer = (archetype: ArchetypeId) => {
    birdAudio.playChirp();
    const nextAnswers = [...answers, archetype];
    setAnswers(nextAnswers);
    if (currentIndex < QUESTIONS.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handleRestart = () => {
    birdAudio.playBoing();
    setAnswers([]);
    setCurrentIndex(0);
    setCopied(false);
  };

  const handleCopyResult = async () => {
    if (!winningProfile) return;
    birdAudio.playPeck();

    const text = [
      `MUHABBET KUŞU KİŞİLİK TESTİ SONUCUM: ${winningProfile.title.toUpperCase()}`,
      `${winningProfile.summary}`,
      `Kaos: %${winningProfile.stats.chaos} • Ego: %${winningProfile.stats.ego} • Darı Sevdası: %${winningProfile.stats.millet}`,
    ].join("\n");

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "true");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      setCopied(true);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2400);
    } catch {
      setCopied(false);
    }
  };

  const activeQuestion = QUESTIONS[currentIndex] ?? QUESTIONS[0];
  const progressPct = isCompleted
    ? 100
    : Math.round(((currentIndex + 1) / QUESTIONS.length) * 100);

  return (
    <section
      id="kisilik-testi"
      aria-labelledby="budgie-quiz-heading"
      className="relative overflow-x-clip border-t-[3px] border-[#141413] bg-[#E9E4D8] text-[#141413] min-h-[100svh] lg:min-h-0 py-6 sm:py-16 lg:py-24 flex flex-col justify-center"
    >
      <div className="mx-auto w-full max-w-[1600px] px-3.5 sm:px-8 lg:px-12">
        {/* Brutalist Section Header */}
        <header className="mb-3 pb-3 sm:mb-10 sm:pb-8 flex flex-col gap-3 sm:gap-6 border-b-[3px] border-[#141413] lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl min-w-0">
            <div className="mb-2 sm:mb-5 inline-flex items-center gap-2 bg-[#141413] px-2.5 py-1 sm:px-4 sm:py-2 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#FACC15]">
              <span>[06]</span>
              <span>•</span>
              <span>KİŞİLİK TESTİ</span>
            </div>
            <h2
              id="budgie-quiz-heading"
              className="font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#141413] sm:text-5xl xl:text-7xl"
            >
              HANGİ{" "}
              <span className="inline-block border-[2.5px] sm:border-[3px] border-[#141413] bg-[#FACC15] px-2 py-0.5 sm:px-3 sm:py-1 shadow-[3px_3px_0_#141413] sm:shadow-[6px_6px_0_#141413]">
                MUHABBET KUŞUSUN?
              </span>
            </h2>
            <p className="hidden sm:block mt-5 max-w-2xl text-base font-semibold leading-relaxed text-[#141413]/85 sm:text-lg">
              4 kritik ev içi kriz senaryosunu yanıtla. Kahve kupası, sabah
              06:00 çığlığı ve elektrik süpürgesi karşısında{" "}
              <span className="bg-[#A3E635] px-1.5 py-0.5 font-extrabold text-[#141413]">
                gerçek kuş karakterini
              </span>{" "}
              ortaya çıkar.
            </p>
          </div>

          <div className="brutal-tag inline-flex w-fit items-center gap-2 bg-[#FAF8F3] px-3 py-1.5 sm:px-4 sm:py-2.5 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#141413]">
            <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span>
              {isCompleted
                ? "ANALİZ TAMAMLANDI"
                : `SORU ${currentIndex + 1} / ${QUESTIONS.length}`}
            </span>
          </div>
        </header>

        {/* Main Quiz Card */}
        {!isCompleted ? (
          <div className="brutal-box-lg mx-auto max-w-4xl p-4 sm:p-8 lg:p-10">
            {/* Brutalist Progress Bar */}
            <div className="mb-4 sm:mb-8">
              <div className="mb-1.5 sm:mb-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#141413]">
                <span>{activeQuestion.step}</span>
                <span className="border-2 border-[#141413] bg-[#A3E635] px-2 py-0.5 sm:px-2.5">
                  %{progressPct}
                </span>
              </div>
              <div
                className="h-4 sm:h-6 w-full border-[2.5px] sm:border-[3px] border-[#141413] bg-[#F4F1EA]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPct}
                aria-label="Test ilerleme durumu"
              >
                <div
                  className="h-full border-r-[3px] border-[#141413] bg-[#A3E635] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Question Prompt */}
            <h3 className="mb-4 sm:mb-7 font-display text-lg font-extrabold leading-tight tracking-tight text-[#141413] sm:text-3xl lg:text-4xl">
              {activeQuestion.prompt}
            </h3>

            {/* Chunky Full-Width Option Buttons */}
            <div className="grid grid-cols-1 gap-2 sm:gap-3.5">
              {activeQuestion.options.map((option, idx) => {
                const letters = ["A", "B", "C", "D"];
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleAnswer(option.archetype)}
                    className="brutal-btn group flex min-h-[46px] sm:min-h-[56px] w-full cursor-pointer items-center gap-3 sm:gap-4 bg-[#FAF8F3] px-3 py-2.5 text-left text-[#141413] hover:bg-[#FACC15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] sm:px-5 sm:py-4"
                  >
                    <span className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center border-2 sm:border-[2.5px] border-[#141413] bg-[#141413] font-mono text-xs sm:text-sm font-extrabold text-[#FAF8F3] group-hover:bg-[#FAF8F3] group-hover:text-[#141413]">
                      {letters[idx]}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-bold leading-snug sm:text-base">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : winningProfile ? (
          <div className="brutal-box-lg overflow-hidden bg-[#FAF8F3]">
            {/* Result Top Banner */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#141413] px-3.5 py-2 sm:px-8 sm:py-4"
              style={{ backgroundColor: winningProfile.accentBg }}
            >
              <div className="flex items-center gap-2 font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#141413]">
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                <span>KİMLİK TESPİTİ TAMAMLANDI</span>
              </div>
              <span className="border-2 border-[#141413] bg-[#141413] px-2.5 py-0.5 sm:px-3 sm:py-1 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#FAF8F3]">
                {winningProfile.badge}
              </span>
            </div>

            <div className="grid grid-cols-1 items-center gap-3.5 p-3.5 sm:gap-8 sm:p-8 lg:grid-cols-12 lg:gap-10">
              {/* Left: Live 3D Stage */}
              <div className="min-w-0 lg:col-span-6">
                <div className="border-[3px] border-[#141413] bg-[#F4F1EA] shadow-[5px_5px_0_#141413] sm:shadow-[8px_8px_0_#141413]">
                  <div className="relative h-[190px] w-full sm:h-[340px] lg:h-[420px]">
                    <Budgie3DStage
                      colorway={winningProfile.colorway}
                      accessory={winningProfile.accessory}
                      action={winningProfile.action}
                      djActive={winningProfile.accessory === "headphones"}
                      background="#F4F1EA"
                      cameraZ={3.0}
                    />
                  </div>
                  <div className="flex items-center justify-between border-t-[3px] border-[#141413] bg-[#141413] px-3 py-1.5 sm:px-4 sm:py-2.5 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#FAF8F3]">
                    <span>3D KARAKTER MODELİN</span>
                    <span className="text-[#A3E635]">ETKİLEŞİMLİ SAHNE</span>
                  </div>
                </div>
              </div>

              {/* Right: Archetype Breakdown, Stats, Actions */}
              <div className="flex min-w-0 flex-col gap-3 sm:gap-6 lg:col-span-6">
                <div>
                  <h3 className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-[#141413] sm:text-5xl">
                    {winningProfile.title}
                  </h3>
                  <p className="mt-2 sm:mt-4 border-l-[4px] border-[#141413] bg-[#F4F1EA] px-3 py-2 sm:px-4 sm:py-3 text-xs font-extrabold leading-snug text-[#141413] sm:text-lg">
                    {winningProfile.summary}
                  </p>
                  <p className="hidden sm:block mt-4 text-sm font-semibold leading-relaxed text-[#141413]/85 sm:text-base">
                    {winningProfile.analysis}
                  </p>
                </div>

                {/* Stat Bars: Kaos / Ego / Darı */}
                <div className="space-y-2 sm:space-y-4 border-[3px] border-[#141413] bg-[#F4F1EA] p-2.5 sm:p-5">
                  <div>
                    <div className="mb-1 sm:mb-1.5 flex items-center justify-between font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                      <span className="inline-flex items-center gap-1.5">
                        <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                        <span>KAOS GÜCÜ</span>
                      </span>
                      <span>%{winningProfile.stats.chaos}</span>
                    </div>
                    <div className="h-3.5 sm:h-5 w-full border-2 sm:border-[2.5px] border-[#141413] bg-[#FAF8F3]">
                      <div
                        className="h-full border-r-2 sm:border-r-[2.5px] border-[#141413] bg-[#FB7185]"
                        style={{ width: `${winningProfile.stats.chaos}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 sm:mb-1.5 flex items-center justify-between font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                      <span className="inline-flex items-center gap-1.5">
                        <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                        <span>EGO SEVİYESİ</span>
                      </span>
                      <span>%{winningProfile.stats.ego}</span>
                    </div>
                    <div className="h-3.5 sm:h-5 w-full border-2 sm:border-[2.5px] border-[#141413] bg-[#FAF8F3]">
                      <div
                        className="h-full border-r-2 sm:border-r-[2.5px] border-[#141413] bg-[#FACC15]"
                        style={{ width: `${winningProfile.stats.ego}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 sm:mb-1.5 flex items-center justify-between font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                      <span className="inline-flex items-center gap-1.5">
                        <Wheat className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                        <span>DARI SEVDASI</span>
                      </span>
                      <span>%{winningProfile.stats.millet}</span>
                    </div>
                    <div className="h-3.5 sm:h-5 w-full border-2 sm:border-[2.5px] border-[#141413] bg-[#FAF8F3]">
                      <div
                        className="h-full border-r-2 sm:border-r-[2.5px] border-[#141413] bg-[#A3E635]"
                        style={{ width: `${winningProfile.stats.millet}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                  <button
                    type="button"
                    onClick={handleCopyResult}
                    className="brutal-btn flex min-h-[46px] sm:min-h-[52px] cursor-pointer items-center justify-center gap-2 bg-[#A3E635] px-3 sm:px-5 py-2.5 sm:py-3 font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#141413] hover:bg-[#b2ef4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>KOPYALANDI!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>SONUCU KOPYALA</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRestart}
                    className="brutal-btn flex min-h-[46px] sm:min-h-[52px] cursor-pointer items-center justify-center gap-2 bg-[#FAF8F3] px-3 sm:px-5 py-2.5 sm:py-3 font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#141413] hover:bg-[#FACC15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3]"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>TEKRAR ÇÖZ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
