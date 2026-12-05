"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Camera,
  Headphones,
  Heart,
  Sparkles,
  Wheat,
  Zap,
  ArrowDown,
  MessageSquarePlus,
  Send,
  RotateCcw,
} from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";
import MobileNavDrawer from "@/components/MobileNavDrawer";
import Budgie3DStage, {
  BUDGIE_ACCESSORIES,
  BUDGIE_COLORWAYS,
  type Budgie3DAction,
  type Budgie3DStageHandle,
  type BudgieAccessory,
  type BudgieColorway,
} from "@/components/Budgie3DStage";

type BudgieAction = Budgie3DAction;

interface Particle {
  id: number;
  x: number;
  y: number;
  kind: "millet" | "heart";
}

const SPEECH_LINES: string[] = [
  "Cici kuş!",
  "Babacık!",
  "Darı ver!",
  "Ben kimim?",
  "Avize benim!",
  "Aynadaki kim ya?",
  "Kahve kupası kenarda mı?",
];

const ACTION_LABELS: Record<BudgieAction, string> = {
  idle: "MERAKLI BEKLEYİŞ",
  dj_headbang: "DJ PARTİ MODU",
  millet_frenzy: "DARI ÇILGINLIĞI",
  mirror_kiss: "AYNA AŞKI",
  puff_shock: "TÜY TOPU ŞOKU",
  backflip: "TERS TAKLA",
};

export default function HeroPlayground() {
  const [activeAction, setActiveAction] = useState<BudgieAction>("idle");
  const [colorway, setColorway] = useState<BudgieColorway>("sky");
  const [accessory, setAccessory] = useState<BudgieAccessory>("none");
  const [djActive, setDjActive] = useState<boolean>(false);
  const [speech, setSpeech] = useState<string | null>(null);
  const [customPhrase, setCustomPhrase] = useState<string>("");
  const [shaking, setShaking] = useState<boolean>(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [mobileDockTab, setMobileDockTab] = useState<"actions" | "style">("actions");

  const stageRef = useRef<HTMLDivElement | null>(null);
  const budgie3DRef = useRef<Budgie3DStageHandle | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const particleIdRef = useRef<number>(1);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      birdAudio.stopDjBeat();
    };
  }, []);

  const showSpeech = useCallback((text: string) => {
    setSpeech(text);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => {
      setSpeech(null);
    }, 2800);
  }, []);

  const scheduleReturnToIdle = useCallback((delayMs = 3600) => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setActiveAction((prev) => (prev === "dj_headbang" ? prev : "idle"));
    }, delayMs);
  }, []);

  const spawnParticles = useCallback(
    (kind: "millet" | "heart", originX?: number, originY?: number) => {
      const count = kind === "millet" ? 12 : 8;
      const created: Particle[] = Array.from({ length: count }).map((_, i) => ({
        id: particleIdRef.current++,
        x:
          originX !== undefined
            ? originX + (Math.random() - 0.5) * 30
            : 22 + Math.random() * 56 + (i % 3) * 3,
        y:
          originY !== undefined
            ? originY + (Math.random() - 0.5) * 16
            : kind === "millet"
              ? 8 + Math.random() * 14
              : 32 + Math.random() * 26,
        kind,
      }));
      setParticles((prev) => [...prev.slice(-24), ...created]);
      window.setTimeout(() => {
        const ids = new Set(created.map((p) => p.id));
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1500);
    },
    []
  );

  const triggerMillet = useCallback(
    (xPct?: number, yPct?: number) => {
      if (djActive) {
        setDjActive(false);
        birdAudio.stopDjBeat();
      }
      setActiveAction("millet_frenzy");
      birdAudio.playPeck();
      spawnParticles("millet", xPct, yPct);
      showSpeech("Darı ver! Hemen!");
      scheduleReturnToIdle(3800);
    },
    [djActive, scheduleReturnToIdle, showSpeech, spawnParticles]
  );

  const toggleDjMode = useCallback(() => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    setDjActive((prev) => {
      const next = !prev;
      if (next) {
        setActiveAction("dj_headbang");
        birdAudio.startDjBeat();
        showSpeech("Bası aç, tüyler uçsun!");
      } else {
        setActiveAction("idle");
        birdAudio.stopDjBeat();
        showSpeech("Biraz soluklanayım.");
      }
      return next;
    });
  }, [showSpeech]);

  const triggerMirror = useCallback(() => {
    if (djActive) {
      setDjActive(false);
      birdAudio.stopDjBeat();
    }
    setActiveAction("mirror_kiss");
    birdAudio.playKiss();
    spawnParticles("heart");
    showSpeech("Bu yakışıklı da kim?");
    scheduleReturnToIdle(3800);
  }, [djActive, scheduleReturnToIdle, showSpeech, spawnParticles]);

  const triggerShock = useCallback(() => {
    if (djActive) {
      setDjActive(false);
      birdAudio.stopDjBeat();
    }
    setActiveAction("puff_shock");
    birdAudio.playBoing();
    setShaking(true);
    window.setTimeout(() => setShaking(false), 420);
    showSpeech("Elektrik süpürgesi mi o?!");
    confetti({
      particleCount: 36,
      spread: 80,
      origin: { y: 0.5 },
      colors: ["#A3E635", "#FACC15", "#38BDF8", "#FB7185", "#141413"],
      disableForReducedMotion: true,
    });
    scheduleReturnToIdle(3200);
  }, [djActive, scheduleReturnToIdle, showSpeech]);

  const triggerBackflip = useCallback(() => {
    if (djActive) {
      setDjActive(false);
      birdAudio.stopDjBeat();
    }
    setActiveAction("backflip");
    birdAudio.playBoing();
    window.setTimeout(() => birdAudio.playChirp(340), 220);
    showSpeech("Hoppala! Ters takla!");
    confetti({
      particleCount: 28,
      spread: 65,
      origin: { y: 0.55 },
      colors: ["#38BDF8", "#A3E635", "#FACC15", "#141413"],
      disableForReducedMotion: true,
    });
    scheduleReturnToIdle(2800);
  }, [djActive, scheduleReturnToIdle, showSpeech]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const xPct = rect ? ((e.clientX - rect.left) / rect.width) * 100 : 50;
    const yPct = rect ? ((e.clientY - rect.top) / rect.height) * 100 : 35;

    if (activeAction === "millet_frenzy") {
      spawnParticles("millet", xPct, yPct);
      birdAudio.playPeck();
      return;
    }

    const randomLine =
      SPEECH_LINES[Math.floor(Math.random() * SPEECH_LINES.length)];
    const reactions: BudgieAction[] = [
      "millet_frenzy",
      "mirror_kiss",
      "puff_shock",
      "idle",
    ];
    const picked = reactions[Math.floor(Math.random() * reactions.length)];
    if (djActive) {
      setDjActive(false);
      birdAudio.stopDjBeat();
    }
    setActiveAction(picked);
    showSpeech(randomLine);
    if (picked === "millet_frenzy") {
      birdAudio.playPeck();
      spawnParticles("millet", xPct, yPct);
    } else if (picked === "mirror_kiss") {
      birdAudio.playKiss();
      spawnParticles("heart", xPct, yPct);
    } else if (picked === "puff_shock") {
      birdAudio.playBoing();
      setShaking(true);
      window.setTimeout(() => setShaking(false), 380);
    } else {
      birdAudio.playChirp((Math.random() - 0.5) * 300);
    }
    scheduleReturnToIdle(3000);
  };

  const handleColorSelect = (nextColor: BudgieColorway, label: string) => {
    setColorway(nextColor);
    birdAudio.playChirp(180);
    showSpeech(`${label} sahnede!`);
  };

  const handleAccessorySelect = (nextAcc: BudgieAccessory, label: string) => {
    setAccessory(nextAcc);
    birdAudio.playChirp(260);
    showSpeech(nextAcc === "none" ? "Doğal halim daha iyi." : `${label} yakıştı mı?`);
  };

  const handleCustomSpeak = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPhrase.trim();
    if (!trimmed) return;
    showSpeech(trimmed);
    birdAudio.playChirp(120);
    window.setTimeout(() => birdAudio.playChirp(320), 140);
    setCustomPhrase("");
  };

  const handleDownloadPose = () => {
    const dataUrl = budgie3DRef.current?.captureSnapshot(
      ACTION_LABELS[activeAction]
    );
    if (!dataUrl) return;

    const link = document.createElement("a");
    link.download = `cici-kus-${colorway}-${activeAction}.png`;
    link.href = dataUrl;
    link.click();

    birdAudio.playChirp(250);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <section
      id="oyun-alani"
      className="relative min-h-[100svh] w-full flex flex-col justify-between bg-[#F4F1EA] border-b-[3px] border-[#141413] overflow-x-clip"
    >
      {/* Top Brutalist Masthead Bar */}
      <header className="relative z-30 w-full border-b-[3px] border-[#141413] bg-[#FAF8F3]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-3 pr-20 sm:pr-44">
          <div className="flex items-center gap-3">
            <MobileNavDrawer />
            <a
              href="#oyun-alani"
              className="inline-flex items-center font-brand text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.04em] text-[#141413] leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              CİCİ<span className="text-[#141413] bg-[#A3E635] px-1.5 ml-1 border-2 border-[#141413]">KUŞ</span>
            </a>
          </div>

          <nav
            aria-label="Bölümler"
            className="hidden lg:flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider"
          >
            <a
              href="#pasaport-studyosu"
              className="px-3 py-2 border-2 border-transparent hover:border-[#141413] hover:bg-[#FACC15] transition-colors"
            >
              [02] Pasaport
            </a>
            <a
              href="#beden-dili"
              className="px-3 py-2 border-2 border-transparent hover:border-[#141413] hover:bg-[#A3E635] transition-colors"
            >
              [03] Kuş Dili
            </a>
            <a
              href="#tarihce"
              className="px-3 py-2 border-2 border-transparent hover:border-[#141413] hover:bg-[#A78BFA] transition-colors"
            >
              [04] Hikaye
            </a>
            <a
              href="#table-chaos-heading"
              className="px-3 py-2 border-2 border-transparent hover:border-[#141413] hover:bg-[#FB7185] transition-colors"
            >
              [05] Masa Kaosu
            </a>
            <a
              href="#kisilik-testi"
              className="px-3 py-2 border-2 border-transparent hover:border-[#141413] hover:bg-[#FACC15] transition-colors"
            >
              [06] Test
            </a>
            <a
              href="#chaos-timeline-heading"
              className="px-3 py-2 border-2 border-transparent hover:border-[#141413] hover:bg-[#38BDF8] transition-colors"
            >
              [07] Takvim
            </a>
          </nav>
        </div>
      </header>

      {/* FULL-SCREEN STAGE: Colossal Brutalist Type BEHIND + Full-Viewport 3D Budgie IN FRONT */}
      <motion.div
        ref={stageRef}
        onClick={handleStageClick}
        animate={
          shaking
            ? {
                x: [0, -12, 12, -9, 9, -4, 4, 0],
                y: [0, 5, -5, 5, -3, 0],
              }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.4 }}
        className="relative flex-1 w-full min-h-[54svh] sm:min-h-[68svh] flex items-start justify-center pt-14 sm:pt-16 overflow-hidden select-none bg-[#F4F1EA]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "linear-gradient(to right, #141413 1px, transparent 1px), linear-gradient(to bottom, #141413 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        <AnimatePresence>
          {djActive && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.22, 0.42, 0.22] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, repeat: Infinity }}
              className="pointer-events-none absolute inset-0 z-10 border-[12px] border-[#A3E635]"
            />
          )}
        </AnimatePresence>

        {/* LAYER 0: Colossal Edge-to-Edge Brutalist Typography Behind the 3D Bird */}
        <div className="pointer-events-none relative z-0 w-full px-3 sm:px-8 flex flex-col items-center justify-center text-center">
          <h1 className="font-display font-extrabold uppercase tracking-tighter leading-[0.84] text-[#141413] text-[14vw] sm:text-[13vw] lg:text-[11vw] select-none">
            <span className="block">EVİN KÜÇÜK</span>
            <span className="block my-1">
              <span className="inline-block px-3 sm:px-8 py-1 bg-[#A3E635] border-[4px] border-[#141413] shadow-[8px_8px_0_#141413]">
                KAOS
              </span>
            </span>
            <span className="block">YÖNETİCİSİ</span>
          </h1>
        </div>

        {/* LAYER 1: Full-Screen Transparent 3D Budgie Canvas Floating IN FRONT */}
        <div className="absolute inset-0 z-10 w-full h-full">
          <Budgie3DStage
            ref={budgie3DRef}
            action={activeAction}
            djActive={djActive}
            colorway={colorway}
            accessory={accessory}
            background="transparent"
            cameraZ={2.85}
            rounded={false}
          />
        </div>

        {/* Top-Left Status Badge */}
        <div className="pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-5 z-20 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#141413] text-[#A3E635] font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest">
            <span>[01]</span>
            <span>•</span>
            <span>{ACTION_LABELS[activeAction]}</span>
          </span>
        </div>

        {/* Speech Bubble */}
        <AnimatePresence>
          {speech && (
            <motion.div
              key={speech}
              initial={{ opacity: 0, y: 16, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="pointer-events-none absolute top-4 right-4 sm:top-5 sm:right-5 z-20 max-w-[240px] sm:max-w-sm px-4 py-2.5 bg-[#FACC15] border-[3px] border-[#141413] shadow-[6px_6px_0_#141413] font-display text-sm sm:text-xl font-extrabold uppercase text-[#141413]"
            >
              {speech}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Millet & Heart Particles Overlay */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <AnimatePresence>
            {particles.map((p) =>
              p.kind === "millet" ? (
                <motion.span
                  key={p.id}
                  initial={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    opacity: 1,
                    scale: 0.7,
                  }}
                  animate={{
                    top: "90%",
                    opacity: [1, 1, 0],
                    scale: 1.15,
                    rotate: 220,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.05, ease: "easeIn" }}
                  className="absolute w-4 h-4 bg-[#FACC15] border-2 border-[#141413]"
                />
              ) : (
                <motion.span
                  key={p.id}
                  initial={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    opacity: 0,
                    scale: 0.6,
                  }}
                  animate={{
                    top: `${Math.max(6, p.y - 38)}%`,
                    opacity: [0, 1, 0],
                    scale: [0.7, 1.4, 1],
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.25, ease: "easeOut" }}
                  className="absolute text-[#FB7185]"
                >
                  <Heart
                    className="w-7 h-7 fill-current stroke-[#141413] stroke-[2]"
                    aria-hidden="true"
                  />
                </motion.span>
              )
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Bottom Full-Width Brutalist Command Dock */}
      <div className="relative z-20 w-full border-t-[3px] border-[#141413] bg-[#FAF8F3]">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-8 lg:px-12 py-3 sm:py-4 flex flex-col gap-3 lg:gap-4">
          {/* Mobile Compact Tab Bar (< lg only) */}
          <div className="flex lg:hidden items-center justify-between gap-2.5">
            <div className="grid grid-cols-2 gap-2 flex-1" role="tablist" aria-label="Kontrol sekmeleri">
              <button
                type="button"
                role="tab"
                aria-selected={mobileDockTab === "actions"}
                onClick={() => setMobileDockTab("actions")}
                className={`min-h-[44px] px-2.5 py-1.5 cursor-pointer font-mono text-[11px] font-extrabold uppercase tracking-wider brutal-btn-sm ${
                  mobileDockTab === "actions"
                    ? "bg-[#141413] text-[#A3E635]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                Aksiyonlar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileDockTab === "style"}
                onClick={() => setMobileDockTab("style")}
                className={`min-h-[44px] px-2.5 py-1.5 cursor-pointer font-mono text-[11px] font-extrabold uppercase tracking-wider brutal-btn-sm ${
                  mobileDockTab === "style"
                    ? "bg-[#141413] text-[#FACC15]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                Stil &amp; Söz
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownloadPose}
              aria-label="Pozu PNG olarak indir"
              className="min-h-[44px] px-3 py-1.5 cursor-pointer bg-[#141413] text-[#FAF8F3] font-mono text-[11px] font-extrabold uppercase brutal-btn-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Camera className="w-4 h-4 text-[#A3E635]" aria-hidden="true" />
              <span>{savedNotice ? "OK" : "POZ"}</span>
            </button>
          </div>

          {/* Row 1: Colors + 3D Accessories + Custom Speech */}
          <div
            className={`${
              mobileDockTab === "style" ? "grid" : "hidden lg:grid"
            } grid-cols-1 lg:grid-cols-12 gap-3 items-center`}
          >
            {/* 5 Color Swatches */}
            <div className="lg:col-span-5 grid grid-cols-5 gap-2">
              {BUDGIE_COLORWAYS.map((item) => {
                const isSelected = colorway === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleColorSelect(item.id, item.label)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-1 sm:px-2.5 py-1.5 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer font-mono text-[10px] sm:text-xs font-bold uppercase brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      isSelected
                        ? "bg-[#141413] text-[#FAF8F3]"
                        : "bg-[#F4F1EA] text-[#141413]"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-[#141413] shrink-0"
                      style={{ backgroundColor: item.hex }}
                      aria-hidden="true"
                    />
                    <span className="truncate max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 4 3D Accessories */}
            <div className="lg:col-span-4 grid grid-cols-4 gap-2">
              {BUDGIE_ACCESSORIES.map((item) => {
                const isSelected = accessory === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAccessorySelect(item.id, item.label)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-1.5 py-1.5 cursor-pointer font-mono text-[10px] sm:text-xs font-bold uppercase brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                      isSelected
                        ? "bg-[#A3E635] text-[#141413]"
                        : "bg-[#F4F1EA] text-[#141413]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Speech Input */}
            <form
              onSubmit={handleCustomSpeak}
              className="lg:col-span-3 flex items-stretch gap-2"
            >
              <label htmlFor="custom-budgie-speech" className="sr-only">
                Kuşa söyletmek istediğin söz
              </label>
              <div className="relative flex-1">
                <MessageSquarePlus
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#141413]/60"
                  aria-hidden="true"
                />
                <input
                  id="custom-budgie-speech"
                  type="text"
                  maxLength={32}
                  value={customPhrase}
                  onChange={(e) => setCustomPhrase(e.target.value)}
                  placeholder="Kuşu konuştur..."
                  className="w-full min-h-[44px] pl-8 pr-2.5 bg-[#F4F1EA] border-2 border-[#141413] font-mono text-xs font-bold text-[#141413] placeholder:text-[#141413]/50 focus:outline-none focus:bg-[#FAF8F3]"
                />
              </div>
              <button
                type="submit"
                aria-label="Kuşa söylet"
                className="min-h-[44px] min-w-[44px] px-2.5 bg-[#FACC15] text-[#141413] brutal-btn-sm flex items-center justify-center cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          {/* Row 2: 5 Action Buttons + Desktop Pose Download */}
          <div
            className={`${
              mobileDockTab === "actions" ? "flex" : "hidden lg:flex"
            } flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 lg:gap-3 lg:pt-2.5 lg:border-t-2 lg:border-[#141413]/15`}
          >
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 flex-1 max-w-4xl">
              <button
                type="button"
                onClick={() => triggerMillet()}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 cursor-pointer font-display font-extrabold text-[11px] sm:text-sm uppercase tracking-wide brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  activeAction === "millet_frenzy"
                    ? "bg-[#FACC15] text-[#141413]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                <Wheat className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Darı</span>
              </button>

              <button
                type="button"
                onClick={toggleDjMode}
                aria-pressed={djActive}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 cursor-pointer font-display font-extrabold text-[11px] sm:text-sm uppercase tracking-wide brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  djActive
                    ? "bg-[#A3E635] text-[#141413]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                <Headphones className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{djActive ? "DJ Açık" : "DJ"}</span>
              </button>

              <button
                type="button"
                onClick={triggerMirror}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 cursor-pointer font-display font-extrabold text-[11px] sm:text-sm uppercase tracking-wide brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  activeAction === "mirror_kiss"
                    ? "bg-[#A78BFA] text-[#141413]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Ayna</span>
              </button>

              <button
                type="button"
                onClick={triggerShock}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 cursor-pointer font-display font-extrabold text-[11px] sm:text-sm uppercase tracking-wide brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  activeAction === "puff_shock"
                    ? "bg-[#FB7185] text-[#141413]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Şok Et</span>
              </button>

              <button
                type="button"
                onClick={triggerBackflip}
                className={`col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 cursor-pointer font-display font-extrabold text-[11px] sm:text-sm uppercase tracking-wide brutal-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  activeAction === "backflip"
                    ? "bg-[#38BDF8] text-[#141413]"
                    : "bg-[#F4F1EA] text-[#141413]"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Ters Takla</span>
              </button>
            </div>

            <div className="hidden lg:flex items-center justify-end gap-3 shrink-0">
              <a
                href="#pasaport-studyosu"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#141413] hover:underline py-2"
              >
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
                Keşfet
              </a>

              <button
                type="button"
                onClick={handleDownloadPose}
                className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 cursor-pointer bg-[#141413] text-[#FAF8F3] font-mono text-xs font-bold uppercase tracking-wider brutal-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <Camera
                  className="w-4 h-4 shrink-0 text-[#A3E635]"
                  aria-hidden="true"
                />
                {savedNotice ? "KAYDEDİLDİ" : "POZU İNDİR"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
