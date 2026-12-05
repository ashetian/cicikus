"use client";

import React, { useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun,
  Croissant,
  Keyboard,
  MoonStar,
  Sparkles,
  LampCeiling,
  Music,
  Volume2,
  Clock,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Feather,
  Radio,
  Heart,
} from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";

type TimelineSoundType = "chirp" | "grind";

interface TimelineSlot {
  id: string;
  time: string;
  title: string;
  moodLabel: string;
  energyLevel: string;
  description: string;
  tacticNote: string;
  sound: TimelineSoundType;
  pitchOffset?: number;
  accent: "lime" | "yellow";
  iconKey:
    | "sun"
    | "breakfast"
    | "keyboard"
    | "nap"
    | "mirror"
    | "chandelier"
    | "grind"
    | "night";
}

const SCHEDULE_SLOTS: readonly TimelineSlot[] = [
  {
    id: "0600",
    time: "06:00",
    title: "Güneş Doğdu Alarmı",
    moodLabel: "Yüksek Desibel",
    energyLevel: "Tam Güç",
    description:
      "Perdenin arasından sızan ilk ışık huzmesiyle birlikte evdeki herkesin uyanma hakkı elinden alınır. Erteleme tuşu bulunmamaktadır.",
    tacticNote: "Kafes teline ritmik gaga vuruşu eşliğinde üç oktavlı ötüş.",
    sound: "chirp",
    pitchOffset: 220,
    accent: "yellow",
    iconKey: "sun",
  },
  {
    id: "0830",
    time: "08:30",
    title: "Kahvaltı Masasına Sızma",
    moodLabel: "Fırsatçı",
    energyLevel: "Çevik",
    description:
      "Peynir tabağına iniş izni istenmez, doğrudan alınır. Çay bardağının kenarına konarak sıcak su buharı denetlenir.",
    tacticNote: "Simit susamlarını nokta atışıyla masanın diğer ucuna fırlatma.",
    sound: "chirp",
    pitchOffset: 80,
    accent: "lime",
    iconKey: "breakfast",
  },
  {
    id: "1100",
    time: "11:00",
    title: "Klavye Tuşu Sökme Mesaisi",
    moodLabel: "Odaklı Sabotaj",
    energyLevel: "Yüksek",
    description:
      "Tam önemli bir e-posta yazılırken ESC ve Space tuşlarının altındaki mekanizma incelenir. Çıkan her tuş kişisel zafer sayılır.",
    tacticNote: "İki gaga darbesiyle tuş kapağını yerinden ayırma tekniği.",
    sound: "chirp",
    pitchOffset: -60,
    accent: "yellow",
    iconKey: "keyboard",
  },
  {
    id: "1415",
    time: "14:15",
    title: "Tek Ayak Üstünde Şekerleme",
    moodLabel: "Huzurlu Küre",
    energyLevel: "Dinlenme",
    description:
      "Tüyler kabarır, sol ayak karın tüylerinin içinde kaybolur ve boyutlar iki katına çıkar. Dünya bir süreliğine durur.",
    tacticNote: "Yarım kapalı gözlerle etrafı hâlâ kontrol etme refleksi.",
    sound: "grind",
    accent: "lime",
    iconKey: "nap",
  },
  {
    id: "1640",
    time: "16:40",
    title: "Ayna Önü Motivasyon Konuşması",
    moodLabel: "Karizmatik",
    energyLevel: "Coşkulu",
    description:
      "Aynadaki yakışıklı yabancıya baş sallayarak kur yapılır, üç farklı tonda ıslık çalınır ve cam yüzeye dostça dokunulur.",
    tacticNote: "Göz bebeklerini küçültüp büyütme ve baş tüyü kabartma.",
    sound: "chirp",
    pitchOffset: 160,
    accent: "yellow",
    iconKey: "mirror",
  },
  {
    id: "1900",
    time: "19:00",
    title: "Avize Üstü Stratejik Gözlem",
    moodLabel: "Hakimiyet",
    energyLevel: "Tetikte",
    description:
      "Salonun en yüksek noktasına konuşlanıp aşağıdaki insanların hareketleri yukarıdan sessizce onaylanır veya kınanır.",
    tacticNote: "Aşağıdan uzatılan parmağa kibirli bir yan bakış atma.",
    sound: "chirp",
    pitchOffset: 20,
    accent: "lime",
    iconKey: "chandelier",
  },
  {
    id: "2130",
    time: "21:30",
    title: "Gaga Gıcırdatma Senfonisi",
    moodLabel: "Tam Memnuniyet",
    energyLevel: "Sakin",
    description:
      "Günün tüm yaramazlıkları başarıyla tamamlanmıştır. Üst ve alt gaganın yumuşak sürtünmesi evin en huzurlu sesini üretir.",
    tacticNote: "Yumuşak gıcır-gıcır ritmiyle uyku moduna yumuşak geçiş.",
    sound: "grind",
    accent: "yellow",
    iconKey: "grind",
  },
  {
    id: "2330",
    time: "23:30",
    title: "Işıklar Kapanınca Son Çığlık",
    moodLabel: "Karanlık İtirazı",
    energyLevel: "Sürpriz",
    description:
      "Herkes tam uykuya dalmak üzereyken kafes örtüsünün altından kısa ama net bir bağımsızlık bildirisi duyulur.",
    tacticNote: "Sebepsiz tek perde tiz ötüş ve ardından mutlak sessizlik.",
    sound: "chirp",
    pitchOffset: 300,
    accent: "lime",
    iconKey: "night",
  },
] as const;

function renderSlotIcon(iconKey: TimelineSlot["iconKey"], className = "w-6 h-6") {
  switch (iconKey) {
    case "sun":
      return <Sun className={className} strokeWidth={2.4} />;
    case "breakfast":
      return <Croissant className={className} strokeWidth={2.4} />;
    case "keyboard":
      return <Keyboard className={className} strokeWidth={2.4} />;
    case "nap":
      return <MoonStar className={className} strokeWidth={2.4} />;
    case "mirror":
      return <Sparkles className={className} strokeWidth={2.4} />;
    case "chandelier":
      return <LampCeiling className={className} strokeWidth={2.4} />;
    case "grind":
      return <Music className={className} strokeWidth={2.4} />;
    case "night":
      return <Volume2 className={className} strokeWidth={2.4} />;
  }
}

function subscribeLiveClock(callback: () => void): () => void {
  const intervalId = window.setInterval(callback, 10_000);
  return () => window.clearInterval(intervalId);
}

function getLiveClockSnapshot(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function getLiveClockServerSnapshot(): string {
  return "";
}

function getSlotStartMinutes(timeStr: string): number {
  const [hhStr, mmStr] = timeStr.split(":");
  const hh = Number.parseInt(hhStr, 10);
  const mm = Number.parseInt(mmStr, 10);
  return hh * 60 + mm;
}

function findSlotIndexForTime(timeStr: string): number {
  if (!timeStr) return 0;
  const totalMinutes = getSlotStartMinutes(timeStr);
  const firstMinutes = getSlotStartMinutes(SCHEDULE_SLOTS[0].time);
  if (totalMinutes < firstMinutes) {
    return SCHEDULE_SLOTS.length - 1;
  }
  let matchedIndex = 0;
  for (let i = 0; i < SCHEDULE_SLOTS.length; i++) {
    if (totalMinutes >= getSlotStartMinutes(SCHEDULE_SLOTS[i].time)) {
      matchedIndex = i;
    }
  }
  return matchedIndex;
}

export default function ChaosTimeline() {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const liveTime = useSyncExternalStore(
    subscribeLiveClock,
    getLiveClockSnapshot,
    getLiveClockServerSnapshot
  );
  const liveSlotIndex = liveTime ? findSlotIndexForTime(liveTime) : null;

  const activeSlot = SCHEDULE_SLOTS[selectedIndex];
  const isViewingLiveSlot =
    liveSlotIndex !== null && selectedIndex === liveSlotIndex;

  const handleSelectSlot = (index: number) => {
    setSelectedIndex(index);
    const slot = SCHEDULE_SLOTS[index];
    if (slot.sound === "grind") {
      birdAudio.playGrind();
    } else {
      birdAudio.playChirp(slot.pitchOffset ?? 0);
    }
  };

  const handleDetectCurrentSlot = () => {
    const currentStr = getLiveClockSnapshot();
    const matchedIdx = findSlotIndexForTime(currentStr);
    handleSelectSlot(matchedIdx);
  };

  const handlePrev = () => {
    const nextIdx =
      selectedIndex === 0 ? SCHEDULE_SLOTS.length - 1 : selectedIndex - 1;
    handleSelectSlot(nextIdx);
  };

  const handleNext = () => {
    const nextIdx =
      selectedIndex === SCHEDULE_SLOTS.length - 1 ? 0 : selectedIndex + 1;
    handleSelectSlot(nextIdx);
  };

  const scrollToTop = () => {
    birdAudio.playChirp(180);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeHighlightBg =
    activeSlot.accent === "lime" ? "bg-[#A3E635]" : "bg-[#FACC15]";
  const activeHighlightText =
    activeSlot.accent === "lime" ? "text-[#A3E635]" : "text-[#FACC15]";

  return (
    <div className="w-full bg-[#F4F1EA] text-[#141413] border-t-[3px] border-[#141413]">
      {/* Section 7: Günlük Kaos Takvimi */}
      <section
        aria-labelledby="chaos-timeline-heading"
        className="min-h-[100svh] lg:min-h-0 py-6 sm:py-16 lg:py-24 px-3.5 sm:px-8 lg:px-12 flex flex-col justify-center"
      >
        <div className="max-w-[1600px] mx-auto w-full">
          {/* Massive Neo-Brutalist Display Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-8 pb-3 sm:pb-8 border-b-[3px] border-[#141413] mb-3 sm:mb-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2 sm:mb-5">
                <div className="inline-flex items-center gap-1.5 sm:gap-2.5 px-2.5 py-1 sm:px-3.5 sm:py-2 bg-[#141413] text-[#A3E635] font-mono text-[10px] sm:text-xs font-bold uppercase tracking-widest">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>[07]</span>
                  <span>•</span>
                  <span>06:00 — 23:30 VARDİYA PLANI</span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3.5 sm:py-2 bg-[#FAF8F3] border-[2.5px] sm:border-[3px] border-[#141413] font-mono text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#141413]">
                  <Radio
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#141413] shrink-0"
                    aria-hidden="true"
                  />
                  <span>CANLI SAAT</span>
                  <span>•</span>
                  <span className="tabular-nums bg-[#A3E635] px-1.5 py-0.5 border border-[#141413]">
                    {liveTime || "--:--"}
                  </span>
                </div>
              </div>

              <h2
                id="chaos-timeline-heading"
                className="font-display text-2xl sm:text-5xl lg:text-7xl font-extrabold uppercase tracking-tight text-[#141413] leading-[0.94]"
              >
                GÜNLÜK{" "}
                <span className="inline-block px-2 py-0.5 sm:px-3 sm:py-1 bg-[#A3E635] border-[2.5px] sm:border-[3px] border-[#141413] shadow-[3px_3px_0_#141413] sm:shadow-[6px_6px_0_#141413] my-0.5 sm:my-1">
                  KAOS
                </span>{" "}
                TAKVİMİ
              </h2>

              <p className="hidden sm:block mt-5 text-base sm:text-lg font-semibold text-[#141413]/80 max-w-2xl leading-relaxed">
                Bir muhabbet kuşunun sıradan bir günü asla sıradan değildir. Saat
                dilimlerine dokunarak vardiya raporunu ve o ana özel sesi dinle.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 self-start lg:self-auto">
              <button
                type="button"
                onClick={handleDetectCurrentSlot}
                className="min-h-[44px] sm:min-h-[52px] px-3 sm:px-5 py-2 sm:py-3 bg-[#A3E635] text-[#141413] brutal-btn flex items-center justify-center gap-2 font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <Radio className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                <span>Şu An Kuş Ne Yapıyor?</span>
              </button>

              <button
                type="button"
                onClick={handlePrev}
                aria-label="Önceki saat dilimi"
                className="min-w-[44px] min-h-[44px] sm:min-w-[52px] sm:min-h-[52px] px-3 sm:px-4 bg-[#FAF8F3] text-[#141413] brutal-btn flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.6} />
                <span className="hidden sm:inline">Önceki</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Sonraki saat dilimi"
                className="min-w-[44px] min-h-[44px] sm:min-w-[52px] sm:min-h-[52px] px-3 sm:px-4 bg-[#FACC15] text-[#141413] brutal-btn flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <span className="hidden sm:inline">Sonraki</span>
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.6} />
              </button>
            </div>
          </div>

          {/* 12-Col Brutalist Grid: Mobile Time-Chip Bar + Desktop Table + Detail Card */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 sm:gap-8 items-start">
            {/* Mobile / Tablet (< lg): Super-compact 4-col time-chip selector */}
            <div
              role="tablist"
              aria-label="Günlük muhabbet kuşu saat çizelgesi"
              className="grid grid-cols-4 gap-1.5 lg:hidden"
            >
              {SCHEDULE_SLOTS.map((slot, index) => {
                const isSelected = index === selectedIndex;
                const isCurrentLiveSlot = liveSlotIndex === index;
                const highlightText =
                  slot.accent === "lime" ? "text-[#A3E635]" : "text-[#FACC15]";

                return (
                  <button
                    key={slot.id}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    aria-label={`${slot.time} ${slot.title}`}
                    onClick={() => handleSelectSlot(index)}
                    className={`min-h-[44px] px-1.5 py-1.5 border-[2.5px] border-[#141413] flex items-center justify-center gap-1.5 font-mono text-xs font-black tabular-nums cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      isSelected
                        ? `bg-[#141413] ${highlightText} shadow-[2px_2px_0_#A3E635]`
                        : isCurrentLiveSlot
                          ? "bg-[#A3E635] text-[#141413]"
                          : "bg-[#FAF8F3] text-[#141413] hover:bg-[#E9E4D8]"
                    }`}
                  >
                    {isCurrentLiveSlot && (
                      <span
                        className={`w-1.5 h-1.5 shrink-0 ${
                          isSelected ? "bg-[#A3E635]" : "bg-[#141413]"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{slot.time}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop (lg+): Thick 3px Brutalist Schedule Table */}
            <div
              role="tablist"
              aria-label="Günlük muhabbet kuşu saat çizelgesi"
              className="hidden lg:block xl:col-span-7 brutal-box-lg bg-[#FAF8F3] overflow-hidden"
            >
              {SCHEDULE_SLOTS.map((slot, index) => {
                const isSelected = index === selectedIndex;
                const isCurrentLiveSlot = liveSlotIndex === index;
                const highlightBg =
                  slot.accent === "lime" ? "bg-[#A3E635]" : "bg-[#FACC15]";
                const highlightText =
                  slot.accent === "lime" ? "text-[#A3E635]" : "text-[#FACC15]";

                return (
                  <button
                    key={slot.id}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSlot(index)}
                    className={`w-full min-h-[88px] px-5 sm:px-7 py-5 text-left transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A3E635] ${
                      index < SCHEDULE_SLOTS.length - 1
                        ? "border-b-[3px] border-[#141413]"
                        : ""
                    } ${
                      isSelected
                        ? "bg-[#141413] text-[#FAF8F3]"
                        : isCurrentLiveSlot
                          ? "bg-[#FACC15]/25 text-[#141413] hover:bg-[#FACC15]/40"
                          : "bg-[#FAF8F3] text-[#141413] hover:bg-[#E9E4D8]"
                    }`}
                  >
                    <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                      <span
                        className={`w-12 h-12 border-[3px] border-[#141413] flex items-center justify-center shrink-0 ${
                          isSelected
                            ? `${highlightBg} text-[#141413]`
                            : isCurrentLiveSlot
                              ? "bg-[#A3E635] text-[#141413]"
                              : "bg-[#F4F1EA] text-[#141413]"
                        }`}
                      >
                        {renderSlotIcon(slot.iconKey, "w-6 h-6")}
                      </span>

                      <div className="min-w-0 flex items-baseline gap-4 sm:gap-6 flex-wrap sm:flex-nowrap">
                        <span
                          className={`font-mono text-2xl sm:text-3xl font-black tracking-tight tabular-nums shrink-0 ${
                            isSelected ? highlightText : "text-[#141413]"
                          }`}
                        >
                          {slot.time}
                        </span>
                        <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight leading-snug">
                          {slot.title}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                      {isCurrentLiveSlot && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border-2 border-[#141413] bg-[#A3E635] text-[#141413] font-mono text-[11px] font-black uppercase">
                          <span className="w-2 h-2 bg-[#141413]" aria-hidden="true" />
                          <span>ŞU AN</span>
                        </span>
                      )}
                      <span
                        className={`px-3 py-1 border-2 font-mono text-xs font-bold uppercase ${
                          isSelected
                            ? `${highlightBg} text-[#141413] border-[#FAF8F3]`
                            : "bg-[#F4F1EA] text-[#141413] border-[#141413]"
                        }`}
                      >
                        {slot.sound === "grind" ? "Gıcır" : "Cik"}
                      </span>
                      <span
                        className={`px-2.5 py-1 font-mono text-xs font-bold ${
                          isSelected
                            ? "text-[#FAF8F3]/80"
                            : "text-[#141413]/60"
                        }`}
                      >
                        [{String(index + 1).padStart(2, "0")}]
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Sharp Brutalist Detail Card */}
            <div className="xl:col-span-5 xl:sticky xl:top-8">
              <AnimatePresence mode="wait">
                <motion.article
                  key={activeSlot.id}
                  role="tabpanel"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ type: "spring", stiffness: 320, damping: 26 }}
                  className="brutal-box-lg bg-[#FAF8F3] p-4 sm:p-8"
                >
                  <div className="flex items-center justify-between gap-3 pb-3 sm:pb-6 border-b-[3px] border-[#141413]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-0.5 sm:mb-1">
                        <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#141413]/65">
                          VARDİYA [{String(selectedIndex + 1).padStart(2, "0")} •{" "}
                          {String(SCHEDULE_SLOTS.length).padStart(2, "0")}]
                        </span>
                        {isViewingLiveSlot && liveTime && (
                          <span className="px-2 py-0.5 border-2 border-[#141413] bg-[#A3E635] font-mono text-[10px] font-black uppercase text-[#141413] tabular-nums">
                            CANLI VARDİYA • {liveTime}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-2xl sm:text-4xl font-black tracking-tight text-[#141413] tabular-nums">
                        {activeSlot.time}
                      </span>
                    </div>

                    <div
                      className={`w-12 h-12 sm:w-16 sm:h-16 border-[2.5px] sm:border-[3px] border-[#141413] shadow-[3px_3px_0_#141413] sm:shadow-[4px_4px_0_#141413] flex items-center justify-center shrink-0 ${activeHighlightBg}`}
                    >
                      {renderSlotIcon(activeSlot.iconKey, "w-6 h-6 sm:w-8 sm:h-8 text-[#141413]")}
                    </div>
                  </div>

                  <h3 className="mt-3 sm:mt-6 font-display text-xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#141413] leading-[1.02]">
                    {activeSlot.title}
                  </h3>

                  <div className="mt-2.5 sm:mt-5 flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 sm:px-3.5 sm:py-1.5 bg-[#141413] text-[#FAF8F3] font-mono text-[11px] sm:text-xs font-bold uppercase">
                      Ruh Hali • {activeSlot.moodLabel}
                    </span>
                    <span
                      className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 border-2 border-[#141413] font-mono text-[11px] sm:text-xs font-bold uppercase text-[#141413] ${activeHighlightBg}`}
                    >
                      Enerji • {activeSlot.energyLevel}
                    </span>
                  </div>

                  <p className="mt-3 sm:mt-6 text-sm sm:text-lg font-medium leading-relaxed text-[#141413]/85">
                    {activeSlot.description}
                  </p>

                  <div className="mt-3 sm:mt-6 p-3 sm:p-5 bg-[#141413] text-[#FAF8F3] border-[3px] border-[#141413]">
                    <span
                      className={`block font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest mb-1 sm:mb-1.5 ${activeHighlightText}`}
                    >
                      Gözlem Notu
                    </span>
                    <p className="text-xs sm:text-base font-semibold text-[#FAF8F3]">
                      {activeSlot.tacticNote}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectSlot(selectedIndex)}
                    className={`mt-3.5 sm:mt-6 w-full min-h-[46px] sm:min-h-[54px] px-4 sm:px-5 py-2.5 sm:py-3 ${activeHighlightBg} brutal-btn font-display font-extrabold text-xs sm:text-base uppercase tracking-wide text-[#141413] flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]`}
                  >
                    <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
                    <span>
                      {activeSlot.sound === "grind"
                        ? "Gaga Gıcırdatmayı Tekrar Dinle"
                        : "Bu Saatin Ötüşünü Dinle"}
                    </span>
                  </button>
                </motion.article>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Monumental Neo-Brutalist Footer Banner */}
      <footer className="border-t-[3px] border-[#141413] bg-[#141413] text-[#FAF8F3] px-3.5 sm:px-8 lg:px-12 py-6 sm:py-12">
        <div className="max-w-[1600px] mx-auto">
          <div className="brutal-box bg-[#FAF8F3] text-[#141413] p-4 sm:p-10 lg:p-12">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 sm:gap-8">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5 bg-[#141413] text-[#FACC15] font-mono text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-2.5 sm:mb-4">
                  <Feather className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Muhabbet Kuşu Manifestosu</span>
                </div>
                <blockquote className="font-display text-lg sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#141413] leading-[1.15] sm:leading-[1.12]">
                  “Otuz beş gramlık bir bedenin içine sığan sonsuz özgüven: Masa
                  kenarındaki her şey düşebilir, her klavye tuşu sökülebilir ve her
                  sabah güneş mutlaka bizimle doğar.”
                </blockquote>
              </div>

              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Sayfanın en üstüne dön"
                className="min-h-[46px] sm:min-h-[54px] px-4 sm:px-6 py-2.5 sm:py-3.5 bg-[#FACC15] text-[#141413] font-display font-extrabold text-xs sm:text-base uppercase tracking-wide brutal-btn inline-flex items-center gap-2.5 self-start shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.6} />
                <span>Yukarı Uç</span>
              </button>
            </div>
          </div>

          {/* Giant Display Wordmark Banner */}
          <div className="mt-6 pt-5 sm:mt-10 sm:pt-8 border-t-[3px] border-[#FAF8F3]/25">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-6">
              <div className="font-display text-5xl sm:text-8xl xl:text-[9.5rem] font-extrabold uppercase tracking-tight leading-[0.86] text-[#A3E635] select-none">
                CİCİ KUŞ
              </div>

              <div className="flex flex-col sm:items-end gap-1 sm:gap-1.5 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#FAF8F3]/80 pb-1 sm:pb-2">
                <span>Kuşlar Arşivi • Gaga, Tüy ve Masum Sabotaj</span>
                <span className="inline-flex items-center gap-1.5 text-[#FACC15]">
                  <span>made with</span>
                  <Heart
                    className="w-3.5 h-3.5 fill-[#FB7185] text-[#FB7185] inline-block shrink-0"
                    aria-label="kalp"
                  />
                  <span>by ashetian — Tüm Hakları Avize Üstünde Saklıdır</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
