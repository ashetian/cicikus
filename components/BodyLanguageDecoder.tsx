"use client";

import { useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Feather,
  Sparkles,
  Eye,
  RotateCw,
  Wind,
  ArrowDownUp,
  Volume2,
  Check,
  Columns2,
  EyeOff,
  Heart,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";
import Budgie3DStage, { type Budgie3DAction } from "@/components/Budgie3DStage";

type SoundKey = "chirp" | "grind" | "boing" | "peck" | "kiss" | "bonk";
type BehaviorCategory = "Mutlu" | "Uyarı" | "Kaos";
type FilterCategory = "Tümü" | BehaviorCategory;

const FILTER_CATEGORIES: readonly FilterCategory[] = [
  "Tümü",
  "Mutlu",
  "Uyarı",
  "Kaos",
];

interface BehaviorItem {
  id: string;
  index: string;
  category: BehaviorCategory;
  baseVotes: number;
  title: string;
  subtitle: string;
  scientific: string;
  trueIntent: string;
  verdictTag: string;
  accent: "lime" | "yellow";
  sound: SoundKey;
  budgieAction: Budgie3DAction;
  budgieYaw: number;
  icon: LucideIcon;
}

const BEHAVIORS: readonly BehaviorItem[] = [
  {
    id: "one-leg",
    index: "[01]",
    category: "Mutlu",
    baseVotes: 67,
    title: "Tek Ayak Üstünde Durma",
    subtitle: "İnce bacak • Tam denge",
    scientific:
      "Vücut ısısını korumak ve derin dinlenme fazına geçmek için bir ayağını tüylerinin içine çeker; güvende hissettiğinin göstergesidir.",
    trueIntent:
      "\"Diğer ayağım şu an şarjda. Bu arada darı kabı hâlâ yarı dolu, gözümden kaçtı sanma.\"",
    verdictTag: "Pasif Enerji Tasarrufu",
    accent: "lime",
    sound: "chirp",
    budgieAction: "idle",
    budgieYaw: 0,
    icon: Feather,
  },
  {
    id: "beak-grind",
    index: "[02]",
    category: "Mutlu",
    baseVotes: 84,
    title: "Gaga Gıcırdatma",
    subtitle: "Akşam seansı • Ritmik tıkırtı",
    scientific:
      "Uykudan hemen önce gagasının alt ve üst parçalarını birbirine sürterek gevşeme ve tam memnuniyet sinyali verir.",
    trueIntent:
      "\"Bugün de evdeki üç insanı başarıyla eğittim. Vicdanım rahat, gözlerimi kapatıyorum.\"",
    verdictTag: "Huzurlu İmparator",
    accent: "yellow",
    sound: "grind",
    budgieAction: "mirror_kiss",
    budgieYaw: 0.18,
    icon: Sparkles,
  },
  {
    id: "eye-pinning",
    index: "[03]",
    category: "Uyarı",
    baseVotes: 42,
    title: "Göz Bebeği Küçültme",
    subtitle: "Ani odak • Lazer bakışı",
    scientific:
      "İris kaslarını hızla kasarak göz bebeğini toplu iğne ucu kadar küçültür; yüksek heyecan, merak veya yoğun uyarılma işaretidir.",
    trueIntent:
      "\"Elindeki o parlak şeyi ya bana verirsin ya da bütün odayı 90 desibel çığlığa boğarım.\"",
    verdictTag: "Yüksek İştah Alarmı",
    accent: "lime",
    sound: "boing",
    budgieAction: "millet_frenzy",
    budgieYaw: -0.15,
    icon: Eye,
  },
  {
    id: "head-turn",
    index: "[04]",
    category: "Uyarı",
    baseVotes: 29,
    title: "Kafayı 180° Çevirme",
    subtitle: "Baykuş modu • Sıfır efor",
    scientific:
      "Boyun omurlarının yüksek esnekliği sayesinde sırt tüylerinin arasına gagasını gömerek boyun kaslarını dinlendirir.",
    trueIntent:
      "\"Arkandan konuşulanları duymuyorum numarası yapıyorum ama mutfak dolabı açıldığı an ışınlanırım.\"",
    verdictTag: "Gizli Radar Modu",
    accent: "yellow",
    sound: "peck",
    budgieAction: "idle",
    budgieYaw: 2.35,
    icon: RotateCw,
  },
  {
    id: "feather-puff",
    index: "[05]",
    category: "Kaos",
    baseVotes: 93,
    title: "Tüy Kabartma",
    subtitle: "Aniden iki katı • Pofuduk küre",
    scientific:
      "Tüylerin arasına sıcak hava hapsederek termoregülasyon sağlar; kısa bir silkelenmeyle üzerindeki stresi ve tozu atar.",
    trueIntent:
      "\"Aslında 35 gramım ama şu an kendimi devasa bir şahin gibi hissediyorum. Saygı duy.\"",
    verdictTag: "Maksimum Hacim Blöfü",
    accent: "lime",
    sound: "kiss",
    budgieAction: "puff_shock",
    budgieYaw: 0,
    icon: Wind,
  },
  {
    id: "upside-down",
    index: "[06]",
    category: "Kaos",
    baseVotes: 58,
    title: "Kafese Ters Asılma",
    subtitle: "Yerçekimi iptali • Tavan akrobasisi",
    scientific:
      "Güçlü kavrama refleksi ve enerjik oyun içgüdüsüyle tavan tellerine tutunarak kas koordinasyonunu ve merakını tatmin eder.",
    trueIntent:
      "\"Kapıyı açmazsan yarasa olurum. Bak hâlâ açmadın, ters dönüp gözlerinin içine bakıyorum.\"",
    verdictTag: "Acil Özgürlük Talebi",
    accent: "yellow",
    sound: "bonk",
    budgieAction: "dj_headbang",
    budgieYaw: -0.28,
    icon: ArrowDownUp,
  },
];

const VOTES_STORAGE_KEY = "kuslar_body_language_votes_v1";
const voteListeners = new Set<() => void>();

function subscribeVotes(callback: () => void): () => void {
  voteListeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === VOTES_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    voteListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getVotesSnapshot(): string {
  try {
    return window.localStorage.getItem(VOTES_STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getVotesServerSnapshot(): string {
  return "{}";
}

function parseVotesMap(raw: string): Record<string, boolean> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      const result: Record<string, boolean> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === "boolean") {
          result[key] = value;
        }
      }
      return result;
    }
    return {};
  } catch {
    return {};
  }
}

function togglePersistedVote(id: string): boolean {
  const current = parseVotesMap(getVotesSnapshot());
  const nextValue = !current[id];
  const updated: Record<string, boolean> = {
    ...current,
    [id]: nextValue,
  };
  try {
    window.localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota / private mode failures cleanly
  }
  voteListeners.forEach((listener) => listener());
  return nextValue;
}

function triggerSound(sound: SoundKey): void {
  switch (sound) {
    case "chirp":
      birdAudio.playChirp();
      break;
    case "grind":
      birdAudio.playGrind();
      break;
    case "boing":
      birdAudio.playBoing();
      break;
    case "peck":
      birdAudio.playPeck();
      break;
    case "kiss":
      birdAudio.playKiss();
      break;
    case "bonk":
      birdAudio.playBonk();
      break;
  }
}

type ComparisonMode = "split" | "intentOnly";

export default function BodyLanguageDecoder() {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({
    "one-leg": true,
  });
  const [activeId, setActiveId] = useState<string>("one-leg");
  const [bounceCounts, setBounceCounts] = useState<Record<string, number>>({});
  const [viewMode, setViewMode] = useState<ComparisonMode>("split");
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("Tümü");

  const votesRaw = useSyncExternalStore(
    subscribeVotes,
    getVotesSnapshot,
    getVotesServerSnapshot
  );
  const votedIds = parseVotesMap(votesRaw);

  const filteredBehaviors =
    activeCategory === "Tümü"
      ? BEHAVIORS
      : BEHAVIORS.filter((item) => item.category === activeCategory);

  const revealedCount = BEHAVIORS.filter((item) => Boolean(revealedIds[item.id])).length;
  const allRevealed = revealedCount === BEHAVIORS.length;

  const activeBehavior =
    BEHAVIORS.find((item) => item.id === activeId) ?? BEHAVIORS[0];
  const activeCardAction: Budgie3DAction = activeBehavior.budgieAction;

  const handleCardPress = (item: BehaviorItem) => {
    triggerSound(item.sound);
    setActiveId(item.id);
    setBounceCounts((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] ?? 0) + 1,
    }));
    setRevealedIds((prev) => ({
      ...prev,
      [item.id]: viewMode === "intentOnly" ? true : !prev[item.id],
    }));
  };

  const handleMobileSlotSelect = (item: BehaviorItem) => {
    triggerSound(item.sound);
    setActiveId(item.id);
    setBounceCounts((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] ?? 0) + 1,
    }));
    setRevealedIds((prev) => ({
      ...prev,
      [item.id]: true,
    }));
  };

  const handleVoteToggle = (item: BehaviorItem) => {
    const isNowVoted = togglePersistedVote(item.id);
    birdAudio.playChirp(isNowVoted ? 150 : -90);
  };

  const handleCategoryChange = (category: FilterCategory) => {
    birdAudio.playPeck();
    setActiveCategory(category);
  };

  const handleToggleAll = () => {
    birdAudio.playChirp(allRevealed ? -180 : 120);
    if (allRevealed) {
      setRevealedIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    BEHAVIORS.forEach((item) => {
      next[item.id] = true;
    });
    setRevealedIds(next);
  };

  const handleModeToggle = () => {
    birdAudio.playPeck();
    setViewMode((prev) => (prev === "split" ? "intentOnly" : "split"));
  };

  const ActiveMobileIcon = activeBehavior.icon;
  const isActiveVoted = Boolean(votedIds[activeBehavior.id]);
  const activeVoteCount = activeBehavior.baseVotes + (isActiveVoted ? 1 : 0);
  const activeAccentBg =
    activeBehavior.accent === "lime" ? "bg-[#A3E635]" : "bg-[#FACC15]";
  const activeCategoryPillBg =
    activeBehavior.category === "Mutlu"
      ? "bg-[#A3E635]"
      : activeBehavior.category === "Uyarı"
        ? "bg-[#FACC15]"
        : "bg-[#FB7185]";

  return (
    <section
      id="beden-dili"
      aria-labelledby="decoder-heading"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-x-clip border-t-[3px] border-[#141413] bg-[#F4F1EA] py-4 text-[#141413] sm:py-16 lg:min-h-0 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12">
        {/* Massive Brutalist Section Header */}
        <header className="mb-3 flex flex-col gap-4 border-b-[3px] border-[#141413] pb-3 sm:mb-10 sm:gap-8 sm:pb-8 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-2 inline-flex items-center gap-2 bg-[#141413] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#A3E635] sm:mb-5 sm:gap-2.5 sm:px-4 sm:py-2 sm:text-xs">
              <span>[03]</span>
              <span>•</span>
              <span>SÖZLÜK VE ÇEVİRİ</span>
            </div>
            <h2
              id="decoder-heading"
              className="font-display text-2xl font-extrabold uppercase leading-[0.96] tracking-tight text-[#141413] sm:text-5xl xl:text-7xl"
            >
              KUŞ DİLİ &amp;{" "}
              <span className="inline-block border-[2px] border-[#141413] bg-[#FACC15] px-2 py-0.5 shadow-[4px_4px_0_#141413] sm:border-[3px] sm:px-3 sm:py-1 sm:shadow-[6px_6px_0_#141413]">
                BEDEN DİLİ
              </span>{" "}
              ÇEVİRMENİ
            </h2>
            <p className="mt-5 hidden max-w-2xl text-base font-semibold leading-relaxed text-[#141413]/85 sm:block sm:text-lg">
              Bilim insanları anatomiyi açıklar, ev sahipleri gerçeği bilir. Karta
              dokun, sesi dinle, soldaki 3D Fıstık&apos;ın anlık tepkisini ve o masum
              bakışın ardındaki{" "}
              <span className="bg-[#A3E635] px-1.5 py-0.5 font-extrabold text-[#141413]">
                asıl niyeti
              </span>{" "}
              çöz.
            </p>
          </div>

          <div className="hidden flex-wrap items-center gap-3.5 lg:flex">
            <button
              type="button"
              onClick={handleModeToggle}
              className="brutal-btn inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 bg-[#FAF8F3] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA]"
              aria-pressed={viewMode === "intentOnly"}
            >
              {viewMode === "split" ? (
                <Columns2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {viewMode === "split" ? "Yan Yana Görünüm" : "Sadece Asıl Niyet"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleAll}
              className="brutal-btn inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 bg-[#A3E635] px-5 py-3 font-mono text-xs font-extrabold uppercase tracking-wider text-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA]"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {allRevealed
                  ? "Tümünü Kapat"
                  : `Hepsini Çevir (${revealedCount}/${BEHAVIORS.length})`}
              </span>
            </button>
          </div>
        </header>

        {/* 12-Col Brutalist Split: 5 Cols Sticky 3D Fıstık Stage + 7 Cols Filter + Cards */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Sticky 3D Stage Column (5 cols) */}
          <div className="lg:sticky lg:top-8 lg:col-span-5">
            <div className="brutal-box-lg overflow-hidden bg-[#FAF8F3]">
              {/* Top Stage Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#141413] bg-[#141413] px-3.5 py-2 text-[#FAF8F3] sm:px-5 sm:py-3.5">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest sm:gap-2.5 sm:text-xs">
                  <span className="inline-block h-2.5 w-2.5 border-2 border-[#FAF8F3] bg-[#A3E635] sm:h-3 sm:w-3" />
                  <span>FISTIK • CANLI TEPKİ</span>
                </div>
                <span className="border-2 border-[#FAF8F3] bg-[#A3E635] px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase text-[#141413] sm:px-2.5 sm:text-[11px]">
                  {activeBehavior.index}
                </span>
              </div>

              {/* HUGE 3D Budgie Canvas */}
              <div className="relative h-[155px] w-full bg-[#A3E635] sm:h-[300px] lg:h-[560px]">
                <Budgie3DStage
                  colorway="lime"
                  action={activeCardAction}
                  djActive={false}
                  background="#A3E635"
                  cameraZ={3.15}
                  yawOffset={activeBehavior.budgieYaw}
                  rounded={false}
                />
              </div>

              {/* Bottom Translation Readout Bar (Desktop) */}
              <div className="hidden border-t-[3px] border-[#141413] bg-[#FAF8F3] p-4 sm:p-5 lg:block">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="brutal-tag bg-[#FACC15] px-2.5 py-1 font-mono text-[11px] font-extrabold uppercase text-[#141413]">
                    {activeBehavior.verdictTag}
                  </span>
                  <span className="font-mono text-[11px] font-bold uppercase text-[#141413]/70">
                    3D SÜRÜKLE • ÇEVİR
                  </span>
                </div>
                <p className="mt-2 font-display text-sm font-extrabold uppercase text-[#141413] sm:text-base">
                  {activeBehavior.title}
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-[#141413]/85 sm:text-base">
                  {activeBehavior.trueIntent}
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Single-Viewport Behavior Selector + Active Card (< lg) */}
          <div className="flex flex-col gap-2.5 sm:gap-4 lg:hidden">
            <div
              role="tablist"
              aria-label="Davranış seçici"
              className="grid grid-cols-6 gap-1.5"
            >
              {BEHAVIORS.map((item, idx) => {
                const isSelected = activeBehavior.id === item.id;
                const slotBg =
                  item.accent === "lime" ? "bg-[#A3E635]" : "bg-[#FACC15]";
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`${item.index} ${item.title}`}
                    onClick={() => handleMobileSlotSelect(item)}
                    className={`brutal-btn min-h-[44px] cursor-pointer px-1 py-2 font-mono text-xs font-extrabold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      isSelected
                        ? `${slotBg} text-[#141413]`
                        : "bg-[#FAF8F3] text-[#141413]"
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            <article className="brutal-box flex flex-col justify-between bg-[#FAF8F3]">
              <div className="p-3 sm:p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center border-[2px] border-[#141413] text-[#141413] shadow-[2px_2px_0_#141413] sm:h-11 sm:w-11 sm:border-[3px] ${activeAccentBg}`}
                    >
                      <ActiveMobileIcon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-extrabold text-[#141413]">
                          {activeBehavior.index}
                        </span>
                        <span
                          className={`border-2 border-[#141413] px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase leading-none text-[#141413] ${activeCategoryPillBg}`}
                        >
                          {activeBehavior.category}
                        </span>
                      </div>
                      <h3 className="truncate font-display text-base font-extrabold uppercase tracking-tight text-[#141413] sm:text-xl">
                        {activeBehavior.title}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => triggerSound(activeBehavior.sound)}
                    aria-label={`${activeBehavior.title} sesini çal`}
                    className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border-2 border-[#141413] px-2.5 py-1 font-mono text-[11px] font-extrabold uppercase text-[#141413] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${activeAccentBg}`}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dinle</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <div className="border-2 border-[#141413] bg-[#F4F1EA] p-2 sm:p-3">
                    <span className="mb-0.5 inline-block font-mono text-[9px] font-extrabold uppercase tracking-wider text-[#141413]/75 sm:text-[11px]">
                      Bilimsel Anlamı
                    </span>
                    <p className="text-[11px] font-medium leading-tight text-[#141413]/90 sm:text-xs sm:leading-snug">
                      {activeBehavior.scientific}
                    </p>
                  </div>

                  <div
                    className={`border-[2px] border-[#141413] p-2 shadow-[2px_2px_0_#141413] sm:border-[3px] sm:p-3 sm:shadow-[3px_3px_0_#141413] ${activeAccentBg}`}
                  >
                    <span className="mb-0.5 inline-block font-mono text-[9px] font-extrabold uppercase tracking-wider text-[#141413] sm:text-[11px]">
                      Asıl Niyeti
                    </span>
                    <p className="text-[11px] font-bold leading-tight text-[#141413] sm:text-xs sm:leading-snug">
                      {activeBehavior.trueIntent}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t-[3px] border-[#141413] bg-[#F4F1EA]/70 px-3 py-2 sm:px-5 sm:py-3">
                <button
                  type="button"
                  onClick={() => handleVoteToggle(activeBehavior)}
                  aria-pressed={isActiveVoted}
                  className={`brutal-btn inline-flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 font-mono text-xs font-extrabold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                    isActiveVoted
                      ? "bg-[#141413] text-[#A3E635]"
                      : "bg-[#FAF8F3] text-[#141413] hover:bg-[#FACC15]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart
                      className={`h-4 w-4 shrink-0 ${
                        isActiveVoted ? "fill-[#A3E635] text-[#A3E635]" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span>Benim Kuşum da Yapıyor</span>
                  </span>
                  <span
                    className={`border-2 px-2 py-0.5 text-[11px] font-black tabular-nums ${
                      isActiveVoted
                        ? "border-[#A3E635] bg-[#A3E635] text-[#141413]"
                        : "border-[#141413] bg-[#F4F1EA] text-[#141413]"
                    }`}
                  >
                    {activeVoteCount}
                  </span>
                </button>
              </div>
            </article>
          </div>

          {/* Right Category Filter + Brutalist Card Grid (7 cols, Desktop lg+) */}
          <div className="hidden flex-col gap-6 lg:col-span-7 lg:flex">
            {/* Category Filter Bar */}
            <div
              role="group"
              aria-label="Davranış kategorisi filtresi"
              className="flex flex-wrap items-center justify-between gap-3 border-[3px] border-[#141413] bg-[#FAF8F3] p-3 shadow-[4px_4px_0_#141413] sm:p-4"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                {FILTER_CATEGORIES.map((category) => {
                  const isActiveFilter = activeCategory === category;
                  const count =
                    category === "Tümü"
                      ? BEHAVIORS.length
                      : BEHAVIORS.filter((b) => b.category === category).length;

                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleCategoryChange(category)}
                      aria-pressed={isActiveFilter}
                      className={`brutal-btn inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-4 py-2 font-mono text-xs font-extrabold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                        isActiveFilter
                          ? "bg-[#141413] text-[#A3E635]"
                          : "bg-[#F4F1EA] text-[#141413] hover:bg-[#FACC15]"
                      }`}
                    >
                      <span>{category}</span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-black ${
                          isActiveFilter
                            ? "bg-[#A3E635] text-[#141413]"
                            : "bg-[#141413]/10 text-[#141413]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141413]/70">
                {filteredBehaviors.length} KAYIT
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {filteredBehaviors.map((item) => {
                const Icon = item.icon;
                const isRevealed = Boolean(revealedIds[item.id]);
                const isSelected = activeId === item.id;
                const bounceCount = bounceCounts[item.id] ?? 0;
                const isVoted = Boolean(votedIds[item.id]);
                const voteCount = item.baseVotes + (isVoted ? 1 : 0);
                const accentBg =
                  item.accent === "lime" ? "bg-[#A3E635]" : "bg-[#FACC15]";
                const categoryPillBg =
                  item.category === "Mutlu"
                    ? "bg-[#A3E635]"
                    : item.category === "Uyarı"
                      ? "bg-[#FACC15]"
                      : "bg-[#FB7185]";

                return (
                  <motion.article
                    key={item.id}
                    layout
                    animate={
                      bounceCount > 0
                        ? {
                            x: [0, 3, -2, 0],
                            y: [0, 3, -2, 0],
                          }
                        : { x: 0, y: 0 }
                    }
                    transition={{
                      type: "spring",
                      stiffness: 460,
                      damping: 22,
                      mass: 0.7,
                    }}
                    whileHover={{ x: -3, y: -3 }}
                    className={`brutal-box group relative flex h-full w-full flex-col justify-between transition-colors duration-150 ${
                      isSelected
                        ? "bg-[#FAF8F3] ring-4 ring-[#141413]/15"
                        : isRevealed
                          ? "bg-[#FAF8F3]"
                          : "bg-[#E9E4D8] hover:bg-[#FAF8F3]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleCardPress(item)}
                      aria-expanded={isRevealed}
                      className="flex w-full flex-1 cursor-pointer flex-col justify-between p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#141413] sm:p-6"
                    >
                      <div className="w-full">
                        <div className="mb-4 flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-12 w-12 shrink-0 items-center justify-center border-[3px] border-[#141413] text-[#141413] shadow-[3px_3px_0_#141413] transition-colors ${
                                isRevealed || isSelected ? accentBg : "bg-[#F4F1EA]"
                              }`}
                            >
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-extrabold tracking-wider text-[#141413]">
                                  {item.index}
                                </span>
                                <span
                                  className={`border-2 border-[#141413] px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase leading-none text-[#141413] ${categoryPillBg}`}
                                >
                                  {item.category}
                                </span>
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-[#141413]/70">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 border-2 border-[#141413] px-2.5 py-1 font-mono text-[11px] font-extrabold uppercase text-[#141413] ${
                              isSelected
                                ? accentBg
                                : isRevealed
                                  ? "bg-[#FAF8F3]"
                                  : "bg-[#F4F1EA]"
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {isSelected ? "Sahnede" : isRevealed ? "Çalındı" : "Dinle"}
                            </span>
                          </span>
                        </div>

                        <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-[#141413] sm:text-2xl">
                          {item.title}
                        </h3>

                        <div className="mt-4 grid grid-cols-1 gap-3">
                          {viewMode === "split" && (
                            <div className="border-2 border-[#141413] bg-[#F4F1EA] p-3.5">
                              <span className="mb-1 inline-block font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#141413]/75">
                                Bilimsel Anlamı
                              </span>
                              <p className="text-xs font-medium leading-relaxed text-[#141413]/90 sm:text-[13px]">
                                {item.scientific}
                              </p>
                            </div>
                          )}

                          <div
                            className={`border-[3px] border-[#141413] p-3.5 transition-colors duration-150 ${
                              isRevealed || viewMode === "intentOnly"
                                ? `${accentBg} shadow-[4px_4px_0_#141413]`
                                : "bg-[#FAF8F3]"
                            }`}
                          >
                            <span className="mb-1 inline-block font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#141413]">
                              Asıl Niyeti
                            </span>

                            <AnimatePresence mode="wait" initial={false}>
                              {isRevealed || viewMode === "intentOnly" ? (
                                <motion.div
                                  key="revealed"
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  transition={{ duration: 0.16 }}
                                >
                                  <p className="text-xs font-bold leading-relaxed text-[#141413] sm:text-[13px]">
                                    {item.trueIntent}
                                  </p>
                                </motion.div>
                              ) : (
                                <motion.div
                                  key="hidden"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  transition={{ duration: 0.14 }}
                                  className="flex min-h-[48px] items-center"
                                >
                                  <span className="font-mono text-xs font-bold text-[#141413]/70">
                                    Gerçek niyeti ve 3D tepkiyi görmek için tıkla...
                                  </span>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex w-full items-center justify-between gap-2 font-mono text-xs font-bold uppercase">
                        <span className="text-[#141413]/85">
                          {isRevealed ? item.verdictTag : "Çeviri bekliyor"}
                        </span>
                        <span
                          className={`border-2 border-[#141413] px-2.5 py-0.5 text-[11px] font-extrabold ${
                            isSelected
                              ? "bg-[#141413] text-[#FAF8F3]"
                              : "bg-[#FAF8F3] text-[#141413]"
                          }`}
                        >
                          {isSelected ? "Aktif" : isRevealed ? "Açık" : "Çöz"}
                        </span>
                      </div>
                    </button>

                    {/* Interactive Community Vote Bar */}
                    <div className="flex items-center justify-between gap-3 border-t-[3px] border-[#141413] bg-[#F4F1EA]/70 px-5 py-3 sm:px-6">
                      <button
                        type="button"
                        onClick={() => handleVoteToggle(item)}
                        aria-pressed={isVoted}
                        className={`brutal-btn inline-flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2 font-mono text-xs font-extrabold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                          isVoted
                            ? "bg-[#141413] text-[#A3E635]"
                            : "bg-[#FAF8F3] text-[#141413] hover:bg-[#FACC15]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Heart
                            className={`h-4 w-4 shrink-0 ${
                              isVoted ? "fill-[#A3E635] text-[#A3E635]" : ""
                            }`}
                            aria-hidden="true"
                          />
                          <span>Benim Kuşum da Yapıyor</span>
                        </span>
                        <span
                          className={`border-2 px-2 py-0.5 text-[11px] font-black tabular-nums ${
                            isVoted
                              ? "border-[#A3E635] bg-[#A3E635] text-[#141413]"
                              : "border-[#141413] bg-[#F4F1EA] text-[#141413]"
                          }`}
                        >
                          {voteCount}
                        </span>
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
