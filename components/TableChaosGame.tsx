"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import Budgie3DStage, {
  BUDGIE_COLORWAYS,
  type BudgieColorway,
} from "@/components/Budgie3DStage";
import {
  Coffee,
  PenTool,
  KeyRound,
  Headphones,
  Wheat,
  RotateCcw,
  Sparkles,
  Trophy,
  Flame,
  Layers,
  MousePointerClick,
  Timer,
  Award,
} from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";

type ItemType = "cup" | "pen" | "keychain" | "headphones" | "millet";

interface ItemCatalogEntry {
  type: ItemType;
  label: string;
  shortLabel: string;
  shortDesc: string;
  accentBg: string;
  weightLabel: string;
}

interface TableItem {
  id: string;
  type: ItemType;
  label: string;
  slotIndex: number;
  xPercent: number;
  status: "standing" | "wobbling" | "falling";
  tiltDir: number;
}

interface RankInfo {
  level: number;
  title: string;
  minScore: number;
  nextScore: number | null;
}

const ITEM_CATALOG: readonly ItemCatalogEntry[] = [
  {
    type: "cup",
    label: "Kahve Kupası",
    shortLabel: "Kupa",
    shortDesc: "Porselen, yarı dolu",
    accentBg: "bg-[#FACC15]",
    weightLabel: "Ağır Hedef",
  },
  {
    type: "pen",
    label: "Kalem",
    shortLabel: "Kalem",
    shortDesc: "Yuvarlanmaya hazır",
    accentBg: "bg-[#A3E635]",
    weightLabel: "Hafif Hedef",
  },
  {
    type: "keychain",
    label: "Anahtarlık",
    shortLabel: "Anahtar",
    shortDesc: "Şıngırtılı metal",
    accentBg: "bg-[#FB7185]",
    weightLabel: "Sesli Hedef",
  },
  {
    type: "headphones",
    label: "Kulaklık",
    shortLabel: "Müzik",
    shortDesc: "Kablo kemirme riski",
    accentBg: "bg-[#A3E635]",
    weightLabel: "Favori",
  },
  {
    type: "millet",
    label: "Dal Darı",
    shortLabel: "Darı",
    shortDesc: "İhanet edilmez sanılırdı",
    accentBg: "bg-[#FACC15]",
    weightLabel: "Ödül",
  },
] as const;

const RANKS: readonly RankInfo[] = [
  { level: 1, title: "Acemi Tüy Yumağı", minScore: 0, nextScore: 3 },
  { level: 2, title: "Gaga Çırağı", minScore: 3, nextScore: 7 },
  { level: 3, title: "Masa Sabotajcısı", minScore: 7, nextScore: 12 },
  { level: 4, title: "Avize Lordu", minScore: 12, nextScore: 18 },
  { level: 5, title: "Kaos İmparatoru", minScore: 18, nextScore: null },
] as const;

const SLOT_POSITIONS = [14, 28, 42, 56, 70, 84] as const;
const MAX_TABLE_ITEMS = SLOT_POSITIONS.length;
const SPRINT_DURATION_SECONDS = 30;
const HIGHSCORE_STORAGE_KEY = "kuslar_table_chaos_highscore_v1";

const highScoreListeners = new Set<() => void>();

function subscribeHighScore(callback: () => void): () => void {
  highScoreListeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === HIGHSCORE_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    highScoreListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getHighScoreSnapshot(): string {
  try {
    return window.localStorage.getItem(HIGHSCORE_STORAGE_KEY) ?? "0";
  } catch {
    return "0";
  }
}

function getHighScoreServerSnapshot(): string {
  return "0";
}

function parseHighScore(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function persistHighScoreIfHigher(score: number): boolean {
  const current = parseHighScore(getHighScoreSnapshot());
  if (score <= current) return false;
  try {
    window.localStorage.setItem(HIGHSCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage quota / private mode failures cleanly
  }
  highScoreListeners.forEach((listener) => listener());
  return true;
}

function getRankForScore(score: number): RankInfo {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (score >= RANKS[i].minScore) {
      return RANKS[i];
    }
  }
  return RANKS[0];
}

function renderItemIcon(type: ItemType, className = "w-6 h-6") {
  switch (type) {
    case "cup":
      return <Coffee className={className} strokeWidth={2.4} />;
    case "pen":
      return <PenTool className={className} strokeWidth={2.4} />;
    case "keychain":
      return <KeyRound className={className} strokeWidth={2.4} />;
    case "headphones":
      return <Headphones className={className} strokeWidth={2.4} />;
    case "millet":
      return <Wheat className={className} strokeWidth={2.4} />;
  }
}

export default function TableChaosGame() {
  const [items, setItems] = useState<TableItem[]>([]);
  const [knockedCount, setKnockedCount] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [birdX, setBirdX] = useState<number>(50);
  const [birdFacing, setBirdFacing] = useState<"left" | "right">("right");
  const [birdPhase, setBirdPhase] = useState<"idle" | "hopping" | "pecking">("idle");
  const [birdColor, setBirdColor] = useState<BudgieColorway>("coral");
  const [sprintActive, setSprintActive] = useState<boolean>(false);
  const [sprintTimeLeft, setSprintTimeLeft] = useState<number>(SPRINT_DURATION_SECONDS);
  const [sprintFinalScore, setSprintFinalScore] = useState<number | null>(null);
  const [lastActionNote, setLastActionNote] = useState<string>(
    "Masanın kenarına bir eşya koy ve gagaların adaletini izle."
  );

  const highScoreRaw = useSyncExternalStore(
    subscribeHighScore,
    getHighScoreSnapshot,
    getHighScoreServerSnapshot
  );
  const highScore = parseHighScore(highScoreRaw);

  const itemsRef = useRef<TableItem[]>([]);
  const isBusyRef = useRef<boolean>(false);
  const birdXRef = useRef<number>(50);
  const knockedRef = useRef<number>(0);
  const sprintActiveRef = useRef<boolean>(false);
  const sprintEndAtRef = useRef<number>(0);
  const activeTimersRef = useRef<number[]>([]);
  const comboResetTimerRef = useRef<number | null>(null);
  const priorityItemIdRef = useRef<string | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    birdXRef.current = birdX;
  }, [birdX]);

  useEffect(() => {
    knockedRef.current = knockedCount;
  }, [knockedCount]);

  useEffect(() => {
    sprintActiveRef.current = sprintActive;
  }, [sprintActive]);

  const clearActionTimers = useCallback(() => {
    activeTimersRef.current.forEach((id) => window.clearTimeout(id));
    activeTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearActionTimers();
      if (comboResetTimerRef.current !== null) {
        window.clearTimeout(comboResetTimerRef.current);
      }
    };
  }, [clearActionTimers]);

  const currentRank = useMemo(() => getRankForScore(knockedCount), [knockedCount]);

  const currentColorObj = useMemo(
    () =>
      BUDGIE_COLORWAYS.find((c) => c.id === birdColor) ?? BUDGIE_COLORWAYS[4],
    [birdColor]
  );

  const chaosProgress = useMemo(() => {
    if (currentRank.nextScore === null) return 100;
    const span = currentRank.nextScore - currentRank.minScore;
    const progress = knockedCount - currentRank.minScore;
    return Math.min(100, Math.max(8, Math.round((progress / span) * 100)));
  }, [currentRank, knockedCount]);

  const triggerRankConfetti = useCallback(() => {
    try {
      confetti({
        particleCount: 48,
        spread: 68,
        startVelocity: 28,
        origin: { y: 0.62 },
        colors: ["#A3E635", "#FACC15", "#FB7185", "#141413", "#FAF8F3"],
        disableForReducedMotion: true,
      });
    } catch {
      // Confetti canvas fallback ignored cleanly
    }
  }, []);

  const replenishSprintSlots = useCallback(() => {
    const occupiedSlots = new Set(itemsRef.current.map((i) => i.slotIndex));
    const availableSlots = SLOT_POSITIONS.map((_, idx) => idx).filter(
      (idx) => !occupiedSlots.has(idx)
    );
    if (availableSlots.length === 0) return;

    const added: TableItem[] = availableSlots.map((slotIdx, i) => {
      const entry =
        ITEM_CATALOG[Math.floor(Math.random() * ITEM_CATALOG.length)];
      return {
        id: `${entry.type}-${Date.now()}-${slotIdx}-${i}`,
        type: entry.type,
        label: entry.label,
        slotIndex: slotIdx,
        xPercent: SLOT_POSITIONS[slotIdx],
        status: "standing",
        tiltDir: Math.random() > 0.5 ? 1 : -1,
      };
    });

    setItems((prev) => [...prev, ...added]);
  }, []);

  useEffect(() => {
    if (!sprintActive) return;

    const interval = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((sprintEndAtRef.current - Date.now()) / 1000)
      );
      setSprintTimeLeft(remaining);

      if (remaining > 0) {
        const standing = itemsRef.current.filter(
          (item) => item.status === "standing"
        ).length;
        if (standing <= 2) {
          replenishSprintSlots();
        }
        return;
      }

      window.clearInterval(interval);
      sprintActiveRef.current = false;
      setSprintActive(false);

      const finalScore = knockedRef.current;
      setSprintFinalScore(finalScore);
      const isNewRecord = persistHighScoreIfHigher(finalScore);

      birdAudio.playChirp(260);
      triggerRankConfetti();
      setLastActionNote(
        isNewRecord
          ? `30sn Hız Kaosu bitti! Yeni rekor: ${finalScore} eşya.`
          : `30sn Hız Kaosu bitti! Final skorun: ${finalScore} eşya.`
      );
    }, 250);

    return () => window.clearInterval(interval);
  }, [sprintActive, replenishSprintSlots, triggerRankConfetti]);

  const scheduleNextKnock = useCallback(() => {
    if (isBusyRef.current) return;

    const standingItems = itemsRef.current.filter((item) => item.status === "standing");
    if (standingItems.length === 0) return;

    let target = standingItems[0];
    if (priorityItemIdRef.current) {
      const prioritized = standingItems.find((i) => i.id === priorityItemIdRef.current);
      if (prioritized) {
        target = prioritized;
      }
      priorityItemIdRef.current = null;
    }

    isBusyRef.current = true;
    const targetBirdX = Math.max(10, Math.min(90, target.xPercent - 5));
    setBirdFacing(targetBirdX >= birdXRef.current ? "right" : "left");
    setBirdX(targetBirdX);
    setBirdPhase("hopping");
    setLastActionNote(`${target.label} hedefte. Yaklaşılıyor.`);

    const isSprint = sprintActiveRef.current;
    const hopDelay = isSprint ? 220 : 360;
    const pushDelay = isSprint ? 180 : 280;
    const cleanupDelay = isSprint ? 300 : 520;

    const hopTimer = window.setTimeout(() => {
      const stillExists = itemsRef.current.some(
        (i) => i.id === target.id && i.status === "standing"
      );
      if (!stillExists) {
        isBusyRef.current = false;
        setBirdPhase("idle");
        return;
      }

      setBirdPhase("pecking");
      birdAudio.playPeck();
      setItems((prev) =>
        prev.map((item) =>
          item.id === target.id ? { ...item, status: "wobbling" } : item
        )
      );
      setLastActionNote(`${target.label} kenara itiliyor.`);

      const pushTimer = window.setTimeout(() => {
        birdAudio.playBonk();

        setItems((prev) =>
          prev.map((item) =>
            item.id === target.id ? { ...item, status: "falling" } : item
          )
        );

        const prevScore = knockedRef.current;
        const nextScore = prevScore + 1;
        const prevRank = getRankForScore(prevScore);
        const nextRank = getRankForScore(nextScore);

        knockedRef.current = nextScore;
        setKnockedCount(nextScore);
        persistHighScoreIfHigher(nextScore);
        setCombo((c) => c + 1);

        if (comboResetTimerRef.current !== null) {
          window.clearTimeout(comboResetTimerRef.current);
        }
        comboResetTimerRef.current = window.setTimeout(() => {
          setCombo(0);
        }, 3600);

        if (nextRank.level > prevRank.level) {
          birdAudio.playChirp(220);
          triggerRankConfetti();
          setLastActionNote(`Yeni rütbe kazanıldı: ${nextRank.title}.`);
        } else {
          setLastActionNote(`${target.label} yerçekimine teslim oldu.`);
        }

        const cleanupTimer = window.setTimeout(() => {
          setItems((prev) => prev.filter((item) => item.id !== target.id));
          setBirdPhase("idle");
          isBusyRef.current = false;
        }, cleanupDelay);

        activeTimersRef.current.push(cleanupTimer);
      }, pushDelay);

      activeTimersRef.current.push(pushTimer);
    }, hopDelay);

    activeTimersRef.current.push(hopTimer);
  }, [triggerRankConfetti]);

  useEffect(() => {
    const hasStanding = items.some((i) => i.status === "standing");
    if (hasStanding && !isBusyRef.current && birdPhase === "idle") {
      const kickoff = window.setTimeout(
        () => {
          scheduleNextKnock();
        },
        sprintActive ? 45 : 110
      );
      return () => window.clearTimeout(kickoff);
    }
  }, [items, birdPhase, sprintActive, scheduleNextKnock]);

  const placeItem = useCallback((entry: ItemCatalogEntry) => {
    const occupiedSlots = new Set(itemsRef.current.map((i) => i.slotIndex));
    const availableSlots = SLOT_POSITIONS.map((_, idx) => idx).filter(
      (idx) => !occupiedSlots.has(idx)
    );

    if (availableSlots.length === 0) {
      setLastActionNote("Masa kenarı tamamen dolu. Sabotajın bitmesini bekle.");
      birdAudio.playChirp(-120);
      return;
    }

    const chosenSlot =
      availableSlots[Math.floor(Math.random() * availableSlots.length)];
    const newItem: TableItem = {
      id: `${entry.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: entry.type,
      label: entry.label,
      slotIndex: chosenSlot,
      xPercent: SLOT_POSITIONS[chosenSlot],
      status: "standing",
      tiltDir: Math.random() > 0.5 ? 1 : -1,
    };

    setItems((prev) => [...prev, newItem]);
  }, []);

  const fillTable = useCallback(() => {
    const occupiedSlots = new Set(itemsRef.current.map((i) => i.slotIndex));
    const availableSlots = SLOT_POSITIONS.map((_, idx) => idx).filter(
      (idx) => !occupiedSlots.has(idx)
    );

    if (availableSlots.length === 0) {
      setLastActionNote("Masa zaten eşya dolu. Gaga mesaisi sürüyor.");
      return;
    }

    const added: TableItem[] = availableSlots.map((slotIdx, i) => {
      const entry = ITEM_CATALOG[i % ITEM_CATALOG.length];
      return {
        id: `${entry.type}-${Date.now()}-${slotIdx}`,
        type: entry.type,
        label: entry.label,
        slotIndex: slotIdx,
        xPercent: SLOT_POSITIONS[slotIdx],
        status: "standing",
        tiltDir: i % 2 === 0 ? 1 : -1,
      };
    });

    birdAudio.playChirp(140);
    setItems((prev) => [...prev, ...added]);
    setLastActionNote("Masa kenarı dolduruldu. Zincirleme sabotaj başlıyor.");
  }, []);

  const handleToggleSprint = useCallback(() => {
    if (sprintActiveRef.current) {
      sprintActiveRef.current = false;
      setSprintActive(false);
      setSprintTimeLeft(SPRINT_DURATION_SECONDS);
      setLastActionNote("30sn Hız Kaosu durduruldu.");
      birdAudio.playPeck();
      return;
    }

    clearActionTimers();
    if (comboResetTimerRef.current !== null) {
      window.clearTimeout(comboResetTimerRef.current);
    }
    isBusyRef.current = false;
    priorityItemIdRef.current = null;
    knockedRef.current = 0;

    const initialItems: TableItem[] = SLOT_POSITIONS.map((xPos, slotIdx) => {
      const entry = ITEM_CATALOG[slotIdx % ITEM_CATALOG.length];
      return {
        id: `${entry.type}-sprint-${Date.now()}-${slotIdx}`,
        type: entry.type,
        label: entry.label,
        slotIndex: slotIdx,
        xPercent: xPos,
        status: "standing",
        tiltDir: slotIdx % 2 === 0 ? 1 : -1,
      };
    });

    sprintEndAtRef.current = Date.now() + SPRINT_DURATION_SECONDS * 1000;
    sprintActiveRef.current = true;
    setSprintFinalScore(null);
    setSprintTimeLeft(SPRINT_DURATION_SECONDS);
    setSprintActive(true);
    setKnockedCount(0);
    setCombo(0);
    setBirdPhase("idle");
    setItems(initialItems);
    setLastActionNote("30sn Hız Kaosu başladı! Eşyalar otomatik yenileniyor.");
    birdAudio.playChirp(200);
  }, [clearActionTimers]);

  const handleReset = useCallback(() => {
    clearActionTimers();
    if (comboResetTimerRef.current !== null) {
      window.clearTimeout(comboResetTimerRef.current);
    }
    isBusyRef.current = false;
    priorityItemIdRef.current = null;
    sprintActiveRef.current = false;
    knockedRef.current = 0;
    setSprintActive(false);
    setSprintTimeLeft(SPRINT_DURATION_SECONDS);
    setSprintFinalScore(null);
    setItems([]);
    setKnockedCount(0);
    setCombo(0);
    setBirdX(50);
    setBirdFacing("right");
    setBirdPhase("idle");
    setLastActionNote("Masa temizlendi. Yeni kaos turu için eşya bırak.");
    birdAudio.playBoing();
  }, [clearActionTimers]);

  const handlePrioritizeItem = useCallback(
    (item: TableItem) => {
      if (item.status !== "standing") return;
      priorityItemIdRef.current = item.id;
      setLastActionNote(`${item.label} sıradaki hedef olarak işaretlendi.`);
      if (!isBusyRef.current) {
        scheduleNextKnock();
      }
    },
    [scheduleNextKnock]
  );

  const handleColorSwitch = useCallback((colorId: BudgieColorway, label: string) => {
    setBirdColor(colorId);
    birdAudio.playChirp(110);
    setLastActionNote(`Masa sabotajcısı rengi değişti: ${label}.`);
  }, []);

  const standingCount = items.filter((i) => i.status === "standing").length;

  return (
    <section
      aria-labelledby="table-chaos-heading"
      className="w-full bg-[#F4F1EA] text-[#141413] border-t-[3px] border-[#141413] min-h-[100svh] lg:min-h-0 py-4 sm:py-16 lg:py-24 px-3 sm:px-8 lg:px-12 flex flex-col justify-center"
    >
      <div className="max-w-[1600px] mx-auto w-full">
        {/* Brutalist Section Header */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3 sm:gap-8 mb-3 pb-3 sm:mb-8 sm:pb-6 border-b-[3px] border-[#141413]">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3.5 sm:py-2 bg-[#141413] text-[#FACC15] font-mono text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-2 sm:mb-5">
              <span>[05]</span>
              <span>•</span>
              <span>İNTERAKTİF MİNİ OYUN</span>
            </div>

            <h2
              id="table-chaos-heading"
              className="font-display text-2xl sm:text-5xl xl:text-7xl font-extrabold uppercase tracking-tight text-[#141413] leading-[0.95]"
            >
              MASANIN KENARINDAKİ{" "}
              <span className="inline-block px-2 py-0.5 sm:px-3 sm:py-1 bg-[#FB7185] border-[2.5px] sm:border-[3px] border-[#141413] shadow-[3px_3px_0_#141413] sm:shadow-[5px_5px_0_#141413] my-0.5 sm:my-1">
                EŞYALARI DEVİR
              </span>
            </h2>

            <p className="hidden sm:block mt-5 text-base sm:text-lg font-semibold text-[#141413]/80 max-w-2xl leading-relaxed">
              Masanın kenarına bir nesne bırak. Muhabbet kuşumuz doğal içgüdüsüyle yanına
              zıplayıp yerçekimi testini başlatsın.
            </p>
          </div>

          {/* Colorway Swatches + Primary Controls */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-2 sm:gap-4">
            <div className="hidden sm:block brutal-box p-1.5 sm:p-3 bg-[#FAF8F3]">
              <div className="hidden sm:flex items-center justify-between gap-4 mb-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141413]">
                  SABOTAJCI KUŞ RENGİ
                </span>
                <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 bg-[#141413] text-[#FAF8F3]">
                  {currentColorObj.label}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2">
                {BUDGIE_COLORWAYS.map((option) => {
                  const isActive = birdColor === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleColorSwitch(option.id, option.label)}
                      aria-label={`Kuş rengini ${option.label} yap`}
                      aria-pressed={isActive}
                      className={`min-w-[44px] min-h-[44px] px-2.5 flex items-center justify-center sm:justify-start gap-2 cursor-pointer font-mono text-xs font-bold uppercase brutal-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                        isActive
                          ? "bg-[#141413] text-[#FAF8F3]"
                          : "bg-[#FAF8F3] text-[#141413]"
                      }`}
                    >
                      <span
                        className="w-4 h-4 border-2 border-[#141413] shrink-0"
                        style={{ backgroundColor: option.hex }}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-[1fr_1fr_auto] sm:flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleToggleSprint}
                aria-pressed={sprintActive}
                className={`min-h-[44px] sm:min-h-[52px] px-2.5 sm:px-5 py-1.5 sm:py-3 font-display font-extrabold text-[11px] sm:text-base uppercase tracking-wide brutal-btn-sm sm:brutal-btn inline-flex items-center justify-center gap-1.5 sm:gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA] ${
                  sprintActive
                    ? "bg-[#FB7185] text-[#141413]"
                    : "bg-[#FACC15] text-[#141413]"
                }`}
              >
                <Timer className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" strokeWidth={2.5} />
                <span className="tabular-nums truncate">
                  {sprintActive ? `${sprintTimeLeft}sn` : "30sn Hız"}
                </span>
              </button>

              <button
                type="button"
                onClick={fillTable}
                className="min-h-[44px] sm:min-h-[52px] px-2.5 sm:px-6 py-1.5 sm:py-3 bg-[#A3E635] text-[#141413] font-display font-extrabold text-[11px] sm:text-base uppercase tracking-wide brutal-btn-sm sm:brutal-btn inline-flex items-center justify-center gap-1.5 sm:gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA]"
              >
                <Layers className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" strokeWidth={2.5} />
                <span className="truncate">Doldur</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Oyunu ve skoru sıfırla"
                className="min-h-[44px] min-w-[44px] sm:min-h-[52px] px-2.5 sm:px-5 py-1.5 sm:py-3 bg-[#FAF8F3] text-[#141413] font-display font-extrabold text-xs sm:text-base uppercase tracking-wide brutal-btn-sm sm:brutal-btn inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA]"
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" strokeWidth={2.5} />
                <span className="hidden sm:inline">Sıfırla</span>
              </button>
            </div>
          </div>
        </div>

        {/* Unified Brutalist Scoreboard Strip (Mobile 3-col compact, Desktop 12-col full) */}
        <div className="my-2.5 sm:my-6">
          {/* Mobile Unified 3-Col Scoreboard */}
          <div className="sm:hidden brutal-box bg-[#FAF8F3] overflow-hidden">
            <div className="grid grid-cols-3 divide-x-[3px] divide-[#141413]">
              <div className="bg-[#FACC15] px-2.5 py-2 flex flex-col justify-center">
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#141413]/80">
                  DEVRİLEN
                </span>
                <span className="font-display text-xl font-extrabold tabular-nums leading-tight text-[#141413]">
                  {knockedCount}
                </span>
              </div>
              <div className="bg-[#FAF8F3] px-2.5 py-2 flex flex-col justify-center">
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#141413]/70">
                  REKOR
                </span>
                <span className="font-display text-xl font-extrabold tabular-nums leading-tight text-[#141413]">
                  {highScore}
                </span>
              </div>
              <div className="bg-[#141413] px-2.5 py-2 flex flex-col justify-center min-w-0">
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#A3E635]">
                  RÜTBE
                </span>
                <span className="font-display text-[11px] font-extrabold uppercase leading-tight text-[#FAF8F3] truncate">
                  {currentRank.title}
                </span>
              </div>
            </div>
            <div
              role="progressbar"
              aria-valuenow={chaosProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kaos seviyesi ilerlemesi"
              className="w-full h-2.5 bg-[#E9E4D8] border-t-[3px] border-[#141413] overflow-hidden"
            >
              <motion.div
                className="h-full bg-[#A3E635]"
                initial={false}
                animate={{ width: `${chaosProgress}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
              />
            </div>
          </div>

          {/* Desktop 12-Col Scoreboard */}
          <div className="hidden sm:grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="brutal-box bg-[#FACC15] p-5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#141413] block mb-1">
                    DEVRİLEN EŞYA
                  </span>
                  <span className="font-display text-5xl font-extrabold tracking-tight text-[#141413] tabular-nums leading-none">
                    {knockedCount}
                  </span>
                </div>
                <div className="w-14 h-14 bg-[#141413] text-[#FACC15] border-[3px] border-[#141413] flex items-center justify-center shrink-0">
                  <Trophy className="w-7 h-7" strokeWidth={2.4} />
                </div>
              </div>

              <div className="brutal-box bg-[#FAF8F3] p-5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#141413]/75 block mb-1">
                    REKOR SKOR
                  </span>
                  <span className="font-display text-5xl font-extrabold tracking-tight text-[#141413] tabular-nums leading-none">
                    {highScore}
                  </span>
                </div>
                <div className="w-14 h-14 bg-[#A3E635] text-[#141413] border-[3px] border-[#141413] flex items-center justify-center shrink-0">
                  <Award className="w-7 h-7" strokeWidth={2.4} />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 brutal-box bg-[#FAF8F3] p-5 lg:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 sm:px-3.5 sm:py-1.5 bg-[#141413] text-[#FAF8F3] font-mono text-[10px] sm:text-sm font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#A3E635]" />
                  <span>{currentRank.title}</span>
                </span>
                {sprintActive && (
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 bg-[#FB7185] text-[#141413] border-2 border-[#141413] font-mono text-[10px] sm:text-xs font-extrabold uppercase tabular-nums">
                    <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>KALAN: {sprintTimeLeft}SN</span>
                  </span>
                )}
                {!sprintActive && sprintFinalScore !== null && (
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 bg-[#A3E635] text-[#141413] border-2 border-[#141413] font-mono text-[10px] sm:text-xs font-extrabold uppercase tabular-nums">
                    <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>30SN SKORU: {sprintFinalScore}</span>
                  </span>
                )}
                {combo >= 2 && (
                  <motion.span
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 bg-[#FB7185] text-[#141413] border-2 border-[#141413] font-mono text-[10px] sm:text-xs font-extrabold uppercase"
                  >
                    <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{combo}x Seri</span>
                  </motion.span>
                )}
              </div>

              <span className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#141413]/75">
                {currentRank.nextScore !== null
                  ? `Sonraki rütbe • ${currentRank.nextScore} eşya`
                  : "Zirve Rütbe"}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={chaosProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kaos seviyesi ilerlemesi"
              className="w-full h-6 bg-[#E9E4D8] border-[3px] border-[#141413] overflow-hidden"
            >
              <motion.div
                className="h-full bg-[#A3E635] border-r-[3px] border-[#141413]"
                initial={false}
                animate={{ width: `${chaosProgress}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
              />
            </div>
          </div>
          </div>
        </div>

        {/* HUGE Neo-Brutalist Tabletop Stage */}
        <div className="brutal-box-lg bg-[#FAF8F3] overflow-hidden">
          {/* Single-Line Top Stage Bar */}
          <div className="flex flex-nowrap items-center justify-between gap-2 px-3 sm:px-8 py-2.5 sm:py-4 border-b-[3px] border-[#141413] bg-[#141413] text-[#FAF8F3]">
            <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-base font-bold min-w-0">
              <MousePointerClick className="w-4 h-4 sm:w-5 sm:h-5 text-[#A3E635] shrink-0" />
              <span className="truncate">{lastActionNote}</span>
            </div>
            <span className="font-mono text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 sm:px-3 sm:py-1 bg-[#FAF8F3] text-[#141413] border-2 border-[#141413] shrink-0 tabular-nums">
              {standingCount} • {MAX_TABLE_ITEMS}
            </span>
          </div>

          {/* Spacious Architectural Playfield */}
          <div
            className="relative h-[240px] sm:h-[420px] lg:h-[520px] w-full overflow-hidden select-none"
            style={{
              background:
                "radial-gradient(circle at 82% 18%, rgba(250,204,21,0.16), transparent 45%), #FAF8F3",
            }}
          >
            {/* Subtle architectural backdrop grid */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none opacity-[0.14]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #141413 1px, transparent 1px), linear-gradient(to bottom, #141413 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
            />

            {/* Floating Live Combo / Sprint Pill inside Arena (Mobile + Desktop) */}
            {(combo >= 2 || sprintActive) && (
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 pointer-events-none">
                {sprintActive && (
                  <span className="px-2.5 py-1 bg-[#FB7185] border-2 border-[#141413] shadow-[3px_3px_0_#141413] font-mono text-[10px] sm:text-xs font-extrabold uppercase text-[#141413] tabular-nums">
                    {sprintTimeLeft}SN
                  </span>
                )}
                {combo >= 2 && (
                  <span className="px-2.5 py-1 bg-[#FACC15] border-2 border-[#141413] shadow-[3px_3px_0_#141413] font-mono text-[10px] sm:text-xs font-extrabold uppercase text-[#141413]">
                    {combo}x SERİ
                  </span>
                )}
              </div>
            )}

            {/* Stage Title Watermark */}
            <div className="hidden sm:flex absolute inset-x-0 top-6 justify-center pointer-events-none px-3">
              <span className="px-2.5 py-0.5 sm:px-4 sm:py-1.5 bg-[#F4F1EA] border-2 border-[#141413] font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-[0.18em] text-[#141413] text-center">
                Masa Kenarı • Yerçekimi Testi
              </span>
            </div>

            {/* Placed Items on the Table Edge */}
            <AnimatePresence>
              {items.map((item) => {
                const isFalling = item.status === "falling";
                const isWobbling = item.status === "wobbling";

                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    onClick={() => handlePrioritizeItem(item)}
                    aria-label={`${item.label} öğesini hedefle`}
                    style={{ left: `${item.xPercent}%` }}
                    initial={{ y: -120, opacity: 0, scale: 0.75 }}
                    animate={
                      isFalling
                        ? {
                            y: 260,
                            x: item.tiltDir * 56,
                            rotate: item.tiltDir * 145,
                            opacity: 0,
                            scale: 0.9,
                          }
                        : isWobbling
                          ? {
                              y: [0, -6, 0],
                              rotate: [0, -14, 14, -10, 0],
                              opacity: 1,
                              scale: 1,
                            }
                          : {
                              y: 0,
                              x: 0,
                              rotate: 0,
                              opacity: 1,
                              scale: 1,
                            }
                    }
                    transition={
                      isFalling
                        ? { duration: 0.5, ease: [0.45, 0, 0.85, 0.7] }
                        : isWobbling
                          ? { duration: 0.28, ease: "easeInOut" }
                          : { type: "spring", stiffness: 320, damping: 20 }
                    }
                    className="absolute bottom-[60px] sm:bottom-[136px] -translate-x-1/2 z-20 min-w-[48px] min-h-[48px] sm:min-w-[68px] sm:min-h-[68px] px-2 py-1.5 sm:px-4 sm:py-3 bg-[#FAF8F3] border-[2.5px] sm:border-[3px] border-[#141413] shadow-[3px_3px_0_#141413] sm:shadow-[5px_5px_0_#141413] flex flex-col items-center justify-center gap-1 sm:gap-1.5 cursor-pointer hover:bg-[#FACC15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                  >
                    <span className="text-[#141413]">
                      {renderItemIcon(item.type, "w-5 h-5 sm:w-8 sm:h-8")}
                    </span>
                    <span className="font-mono text-[9px] sm:text-[11px] font-bold uppercase leading-none text-[#141413] whitespace-nowrap">
                      {item.label}
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>

            {/* HUGE 3D Budgie Character sitting completely on the tabletop (clamped 18%–82%) */}
            <motion.div
              aria-hidden="true"
              className="absolute bottom-[58px] sm:bottom-[134px] z-30 pointer-events-none -translate-x-1/2"
              animate={{
                left: `${Math.min(82, Math.max(18, birdX))}%`,
                y:
                  birdPhase === "hopping"
                    ? [0, -32, 0]
                    : birdPhase === "pecking"
                      ? [0, 6, -3, 8, 0]
                      : [0, -4, 0],
                rotate:
                  birdPhase === "pecking"
                    ? birdFacing === "right"
                      ? [0, 16, -4, 18, 0]
                      : [0, -16, 4, -18, 0]
                    : 0,
              }}
              transition={
                birdPhase === "hopping"
                  ? {
                      left: { type: "spring", stiffness: 220, damping: 22 },
                      y: { duration: 0.34, ease: "easeOut" },
                    }
                  : birdPhase === "pecking"
                    ? {
                        y: { duration: 0.26, ease: "easeInOut" },
                        rotate: { duration: 0.26, ease: "easeInOut" },
                      }
                    : {
                        left: { type: "spring", stiffness: 180, damping: 24 },
                        y: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
                      }
              }
            >
              <div className="w-36 h-36 sm:w-56 sm:h-56 lg:w-64 lg:h-64 flex items-end justify-center">
                <Budgie3DStage
                  colorway={birdColor}
                  action={birdPhase === "pecking" ? "millet_frenzy" : "idle"}
                  djActive={false}
                  background="transparent"
                  interactive={false}
                  rounded={false}
                  cameraZ={3.15}
                  yawOffset={birdFacing === "left" ? -Math.PI / 3 : Math.PI / 3}
                />
              </div>
            </motion.div>

            {/* Physical Brutalist Tabletop Surface */}
            <div className="absolute inset-x-0 bottom-0 h-[60px] sm:h-[136px] z-10 border-t-[3px] border-[#141413]">
              <div className="h-4 sm:h-7 w-full bg-[#FACC15] border-b-[3px] border-[#141413]" />
              <div className="h-full w-full bg-[#E9E4D8] px-3 sm:px-8 pt-2 sm:pt-4 flex items-start justify-between gap-4">
                <span className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#141413]">
                  Masif Masa Kenarı • Yükseklik 75 cm
                </span>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#141413]/75 hidden sm:inline">
                  İpucu: Sırasını öne almak için masadaki eşyaya tıkla
                </span>
              </div>
            </div>
          </div>

          {/* Chunky Brutalist Item Launcher Grid */}
          <div className="p-2.5 sm:p-6 lg:p-8 bg-[#F4F1EA] border-t-[3px] border-[#141413]">
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
              {ITEM_CATALOG.map((entry) => (
                <button
                  key={entry.type}
                  type="button"
                  onClick={() => placeItem(entry)}
                  className="group min-h-[54px] sm:min-h-[72px] px-1 py-1.5 sm:p-4 bg-[#FAF8F3] brutal-btn-sm sm:brutal-btn flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-3.5 text-center sm:text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA]"
                >
                  <span
                    className={`w-7 h-7 sm:w-12 sm:h-12 ${entry.accentBg} border-2 sm:border-[3px] border-[#141413] flex items-center justify-center text-[#141413] shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    {renderItemIcon(entry.type, "w-4 h-4 sm:w-6 sm:h-6")}
                  </span>
                  <span className="min-w-0 w-full sm:flex-1">
                    <span className="block font-display text-[10px] sm:text-base font-extrabold uppercase tracking-tight text-[#141413] leading-none">
                      <span className="sm:hidden">{entry.shortLabel}</span>
                      <span className="hidden sm:inline">{entry.label}</span>
                    </span>
                    <span className="hidden sm:block font-mono text-[11px] font-bold text-[#141413]/70 truncate mt-0.5">
                      {entry.shortDesc}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
