"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Ban,
  Check,
  Crown,
  Download,
  Glasses,
  Headphones,
  IdCard,
  Palette,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";
import Budgie3DStage, {
  BUDGIE_ACCESSORIES,
  BUDGIE_COLORWAYS,
  type Budgie3DStageHandle,
  type BudgieAccessory,
  type BudgieColorway,
} from "@/components/Budgie3DStage";

const ARCHETYPE_TITLES = [
  "Avize Diktatörü",
  "Darı Bağımlısı",
  "Klavye Sökücü",
  "Ayna Romantiği",
] as const;

type ArchetypeTitle = (typeof ARCHETYPE_TITLES)[number];

const ACCESSORY_ICONS: Record<BudgieAccessory, LucideIcon> = {
  none: Ban,
  sunglasses: Glasses,
  crown: Crown,
  headphones: Headphones,
};

function computePassportNumber(
  name: string,
  color: BudgieColorway,
  accessory: BudgieAccessory,
  title: ArchetypeTitle
): string {
  const seed = `${name.trim().toUpperCase()}-${color}-${accessory}-${title}`;
  let hash = 2026;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
  }
  const suffix = String(1000 + hash).slice(0, 4);
  return `CK-2026-${suffix}`;
}

export default function BudgiePassportStudio() {
  const [birdName, setBirdName] = useState<string>("MAVİŞ");
  const [color, setColor] = useState<BudgieColorway>("sky");
  const [accessory, setAccessory] = useState<BudgieAccessory>("none");
  const [title, setTitle] = useState<ArchetypeTitle>("Avize Diktatörü");
  const [downloaded, setDownloaded] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<"preview" | "edit">("preview");

  const budgieRef = useRef<Budgie3DStageHandle | null>(null);
  const downloadNoticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (downloadNoticeTimerRef.current) {
        window.clearTimeout(downloadNoticeTimerRef.current);
      }
    };
  }, []);

  const displayName = birdName.trim().length > 0 ? birdName.trim().toUpperCase() : "MAVİŞ";

  const activeColorMeta = useMemo(
    () =>
      BUDGIE_COLORWAYS.find((item) => item.id === color) ?? BUDGIE_COLORWAYS[0],
    [color]
  );

  const activeAccessoryMeta = useMemo(
    () =>
      BUDGIE_ACCESSORIES.find((item) => item.id === accessory) ??
      BUDGIE_ACCESSORIES[0],
    [accessory]
  );

  const passportNo = useMemo(
    () => computePassportNumber(displayName, color, accessory, title),
    [displayName, color, accessory, title]
  );

  const handleColorSelect = (nextColor: BudgieColorway) => {
    setColor(nextColor);
    birdAudio.playChirp(nextColor === "lutino" ? 180 : 0);
  };

  const handleAccessorySelect = (nextAccessory: BudgieAccessory) => {
    setAccessory(nextAccessory);
    birdAudio.playBoing();
  };

  const handleTitleSelect = (nextTitle: ArchetypeTitle) => {
    setTitle(nextTitle);
    birdAudio.playPeck();
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 660;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Paper base (#FAF8F3) & 6px Neo-Brutalist border (#141413)
    ctx.fillStyle = "#FAF8F3";
    ctx.fillRect(0, 0, 1080, 660);

    ctx.strokeStyle = "#141413";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 1074, 654);

    // 2. #A3E635 Header Bar
    ctx.fillStyle = "#A3E635";
    ctx.fillRect(6, 6, 1068, 92);

    ctx.fillStyle = "#141413";
    ctx.fillRect(6, 96, 1068, 5);

    ctx.font = '800 30px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#141413";
    ctx.fillText("T.C. AVİZE CUMHURİYETİ • KUŞ PASAPORTU", 36, 52);

    // Right header badge
    ctx.fillStyle = "#141413";
    ctx.fillRect(884, 26, 160, 48);
    ctx.fillStyle = "#FACC15";
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("RESMİ EVRAK", 964, 51);
    ctx.textAlign = "left";

    // 3. Left Photo Frame with hard shadow
    const photoX = 42;
    const photoY = 136;
    const photoW = 360;
    const photoH = 420;

    ctx.fillStyle = "#141413";
    ctx.fillRect(photoX + 10, photoY + 10, photoW, photoH);

    ctx.fillStyle = "#F4F1EA";
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#141413";
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    const sourceCanvas = budgieRef.current?.getCanvas() ?? null;
    if (sourceCanvas && sourceCanvas.width > 0 && sourceCanvas.height > 0) {
      const innerX = photoX + 6;
      const innerY = photoY + 6;
      const innerW = photoW - 12;
      const innerH = photoH - 60;

      const srcRatio = sourceCanvas.width / sourceCanvas.height;
      const dstRatio = innerW / innerH;
      let sx = 0;
      let sy = 0;
      let sw = sourceCanvas.width;
      let sh = sourceCanvas.height;

      if (srcRatio > dstRatio) {
        sw = sourceCanvas.height * dstRatio;
        sx = (sourceCanvas.width - sw) / 2;
      } else {
        sh = sourceCanvas.width / dstRatio;
        sy = (sourceCanvas.height - sh) / 2;
      }

      ctx.drawImage(
        sourceCanvas,
        sx,
        sy,
        sw,
        sh,
        innerX,
        innerY,
        innerW,
        innerH
      );
    }

    // Photo bottom strip
    ctx.fillStyle = "#141413";
    ctx.fillRect(photoX, photoY + photoH - 48, photoW, 48);
    ctx.fillStyle = "#FAF8F3";
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("3D VESİKALIK • CANLI POZ", photoX + photoW / 2, photoY + photoH - 23);
    ctx.textAlign = "left";

    // 4. Right Metadata Grid
    const metaX = 442;
    const metaW = 594;

    const drawField = (
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      value: string,
      bg = "#FAF8F3",
      accentDot?: string
    ) => {
      ctx.fillStyle = "#141413";
      ctx.fillRect(x + 6, y + 6, w, h);

      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#141413";
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = "#141413";
      ctx.globalAlpha = 0.68;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(label, x + 16, y + 24);
      ctx.globalAlpha = 1;

      if (accentDot) {
        ctx.fillStyle = accentDot;
        ctx.fillRect(x + 16, y + 44, 20, 20);
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 16, y + 44, 20, 20);
      }

      ctx.fillStyle = "#141413";
      ctx.font = '800 24px "Bricolage Grotesque", system-ui, sans-serif';
      const textOffset = accentDot ? 46 : 16;
      ctx.fillText(value, x + textOffset, y + 56, w - textOffset - 14);
    };

    drawField(metaX, 136, metaW, 82, "KUŞUN ADI", displayName, "#FACC15");

    const halfW = (metaW - 20) / 2;
    drawField(
      metaX,
      238,
      halfW,
      82,
      "TÜY RENGİ",
      activeColorMeta.label.toUpperCase(),
      "#FAF8F3",
      activeColorMeta.hex
    );
    drawField(
      metaX + halfW + 20,
      238,
      halfW,
      82,
      "AKSESUAR",
      activeAccessoryMeta.label.toUpperCase(),
      "#FAF8F3"
    );

    drawField(metaX, 340, metaW, 82, "RESMİ ÜNVAN", title.toUpperCase(), "#FAF8F3");

    drawField(metaX, 442, halfW, 82, "KAOS SEVİYESİ", "%99", "#A3E635");
    drawField(metaX + halfW + 20, 442, halfW, 82, "PASAPORT NO", passportNo, "#E9E4D8");

    // 5. Footer Strip
    ctx.fillStyle = "#141413";
    ctx.fillRect(42, 584, 994, 44);
    ctx.fillStyle = "#A3E635";
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(
      `OTOMATİK YETKİ • AVİZE, KLAVYE VE DARI KABINA SINIRSIZ ERİŞİM`,
      60,
      606
    );

    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "kus-pasaportu.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    birdAudio.playKiss();
    setDownloaded(true);
    if (downloadNoticeTimerRef.current) {
      window.clearTimeout(downloadNoticeTimerRef.current);
    }
    downloadNoticeTimerRef.current = window.setTimeout(() => {
      setDownloaded(false);
    }, 2400);
  };

  return (
    <section
      id="pasaport-studyosu"
      aria-labelledby="passport-studio-heading"
      className="relative overflow-x-clip border-t-[3px] border-[#141413] bg-[#F4F1EA] py-6 text-[#141413] sm:py-16 lg:py-24 min-h-[100svh] lg:min-h-0 flex flex-col justify-center"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12">
        {/* Brutalist Section Header */}
        <header className="mb-4 flex flex-col gap-3 border-b-[3px] border-[#141413] pb-4 sm:mb-10 sm:gap-5 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl min-w-0">
            <div className="mb-2.5 inline-flex items-center gap-2 bg-[#141413] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#A3E635] sm:mb-4 sm:px-4 sm:py-2 sm:text-xs">
              <span>[02]</span>
              <span>•</span>
              <span>KİMLİK STÜDYOSU</span>
            </div>
            <h2
              id="passport-studio-heading"
              className="font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#141413] sm:text-5xl xl:text-7xl"
            >
              KUŞ{" "}
              <span className="inline-block border-[3px] border-[#141413] bg-[#A3E635] px-2.5 py-0.5 shadow-[4px_4px_0_#141413] sm:px-3 sm:py-1 sm:shadow-[6px_6px_0_#141413]">
                PASAPORTU
              </span>{" "}
              &amp; KİMLİK
            </h2>
            <p className="mt-4 hidden max-w-2xl text-base font-semibold leading-relaxed text-[#141413]/85 sm:block sm:text-lg">
              Evdeki gerçek patronun resmi belgelerini hazırla. Tüy rengini seç, 3D
              aksesuarını tak, ünvanını belirle ve saniyeler içinde{" "}
              <span className="bg-[#FACC15] px-1.5 py-0.5 font-extrabold text-[#141413]">
                PNG kimliğini
              </span>{" "}
              indir.
            </p>
          </div>

          <div className="brutal-tag hidden w-fit items-center gap-2.5 bg-[#FAF8F3] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#141413] lg:inline-flex">
            <IdCard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>CANLI 3D VESİKALIK BASKI</span>
          </div>
        </header>

        {/* Mobile 1-Viewport Tab Switcher (< lg) */}
        <div className="mb-3 flex items-center gap-2 lg:hidden">
          <div className="grid flex-1 grid-cols-2 gap-2" role="tablist" aria-label="Pasaport görünümü">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "preview"}
              onClick={() => setMobileTab("preview")}
              className={`brutal-btn-sm min-h-[44px] cursor-pointer px-3 py-1.5 font-mono text-xs font-extrabold uppercase tracking-wider ${
                mobileTab === "preview"
                  ? "bg-[#141413] text-[#A3E635]"
                  : "bg-[#FAF8F3] text-[#141413]"
              }`}
            >
              Pasaport
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "edit"}
              onClick={() => setMobileTab("edit")}
              className={`brutal-btn-sm min-h-[44px] cursor-pointer px-3 py-1.5 font-mono text-xs font-extrabold uppercase tracking-wider ${
                mobileTab === "edit"
                  ? "bg-[#141413] text-[#FACC15]"
                  : "bg-[#FAF8F3] text-[#141413]"
              }`}
            >
              Düzenle
            </button>
          </div>
          <button
            type="button"
            onClick={handleDownloadPng}
            aria-label="PNG Kimlik İndir"
            className="brutal-btn-sm inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 bg-[#A3E635] px-3 py-1.5 font-mono text-xs font-extrabold uppercase text-[#141413]"
          >
            {downloaded ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>PNG</span>
          </button>
        </div>

        {/* Responsive 12-Col Neo-Brutalist Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (5 cols): Form Controls */}
          <div
            className={`min-w-0 lg:col-span-5 ${
              mobileTab === "edit" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="brutal-box p-4 sm:p-7">
              <div className="mb-4 flex items-center justify-between border-b-[3px] border-[#141413] pb-3 sm:mb-6 sm:pb-4">
                <h3 className="font-display text-lg font-extrabold uppercase tracking-tight sm:text-2xl">
                  KİMLİK AYARLARI
                </h3>
                <span className="border-2 border-[#141413] bg-[#FACC15] px-2.5 py-1 font-mono text-[11px] font-bold uppercase">
                  ADIM ADIM
                </span>
              </div>

              <div className="space-y-4 sm:space-y-6">
                {/* 1. Kuşun Adı Input */}
                <div>
                  <label
                    htmlFor="budgie-passport-name"
                    className="mb-2 block font-mono text-xs font-bold uppercase tracking-wider text-[#141413]"
                  >
                    KUŞUN ADI (MAKS. 18 KARAKTER)
                  </label>
                  <input
                    id="budgie-passport-name"
                    type="text"
                    maxLength={18}
                    value={birdName}
                    onChange={(e) => setBirdName(e.target.value)}
                    placeholder="MAVİŞ"
                    className="min-h-[48px] w-full border-[3px] border-[#141413] bg-[#F4F1EA] px-4 py-2.5 font-display text-lg font-extrabold uppercase tracking-wide text-[#141413] placeholder:text-[#141413]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3]"
                  />
                </div>

                {/* 2. 5 Colorway Buttons */}
                <div>
                  <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#141413]">
                    <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>TÜY RENGİ SEÇİMİ</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {BUDGIE_COLORWAYS.map((item) => {
                      const isSelected = color === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleColorSelect(item.id)}
                          aria-pressed={isSelected}
                          className={`brutal-btn flex min-h-[44px] cursor-pointer items-center gap-2.5 px-3 py-2 text-left font-mono text-xs font-extrabold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] ${
                            isSelected
                              ? "bg-[#141413] text-[#FAF8F3]"
                              : "bg-[#F4F1EA] text-[#141413] hover:bg-[#FAF8F3]"
                          }`}
                        >
                          <span
                            className="h-5 w-5 shrink-0 border-2 border-[#141413]"
                            style={{ backgroundColor: item.hex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. 4 3D Accessory Buttons */}
                <div>
                  <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#141413]">
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>3D AKSESUAR DONANIMI</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {BUDGIE_ACCESSORIES.map((item) => {
                      const isSelected = accessory === item.id;
                      const IconComponent = ACCESSORY_ICONS[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleAccessorySelect(item.id)}
                          aria-pressed={isSelected}
                          className={`brutal-btn flex min-h-[46px] cursor-pointer items-center gap-2.5 px-3.5 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] ${
                            isSelected
                              ? "bg-[#FACC15] text-[#141413]"
                              : "bg-[#FAF8F3] text-[#141413] hover:bg-[#E9E4D8]"
                          }`}
                        >
                          <IconComponent className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. 4 Title/Archetype Chips */}
                <div>
                  <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#141413]">
                    <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>RESMİ ÜNVAN / RÜTBE</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {ARCHETYPE_TITLES.map((item) => {
                      const isSelected = title === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleTitleSelect(item)}
                          aria-pressed={isSelected}
                          className={`brutal-btn flex min-h-[44px] cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-extrabold uppercase tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3] ${
                            isSelected
                              ? "bg-[#A3E635] text-[#141413]"
                              : "bg-[#F4F1EA] text-[#141413] hover:bg-[#FAF8F3]"
                          }`}
                        >
                          <span className="truncate">{item}</span>
                          {isSelected ? (
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. PNG Kimlik İndir Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="brutal-btn flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-3 bg-[#A3E635] px-6 py-3.5 font-display text-base font-extrabold uppercase tracking-wide text-[#141413] hover:bg-[#b2ef4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F3]"
                  >
                    {downloaded ? (
                      <>
                        <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>PASAPORT İNDİRİLDİ!</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>PNG KİMLİK İNDİR</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (7 cols): Live Official Budgie Passport Card */}
          <div
            className={`min-w-0 lg:col-span-7 ${
              mobileTab === "preview" ? "block" : "hidden lg:block"
            }`}
          >
            <article
              aria-label="Canlı Kuş Pasaportu Önizlemesi"
              className="brutal-box-lg overflow-hidden bg-[#FAF8F3]"
            >
              {/* Official Passport Header Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#141413] bg-[#A3E635] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
                <span className="font-display text-xs font-extrabold uppercase tracking-tight text-[#141413] sm:text-lg">
                  T.C. AVİZE CUMHURİYETİ • KUŞ PASAPORTU
                </span>
                <span className="border-2 border-[#141413] bg-[#141413] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FACC15] sm:px-2.5 sm:py-1 sm:text-[11px]">
                  RESMİ EVRAK
                </span>
              </div>

              {/* Passport Body */}
              <div className="p-3 sm:p-6">
                <div className="grid grid-cols-1 gap-3 sm:gap-6 md:grid-cols-12">
                  {/* Live 3D Photo Box */}
                  <div className="min-w-0 md:col-span-5">
                    <div className="border-[3px] border-[#141413] bg-[#F4F1EA] shadow-[4px_4px_0_#141413] sm:shadow-[6px_6px_0_#141413]">
                      <div className="relative h-[200px] w-full sm:h-[320px] lg:h-[380px]">
                        <Budgie3DStage
                          ref={budgieRef}
                          colorway={color}
                          accessory={accessory}
                          action="idle"
                          djActive={accessory === "headphones"}
                          background="#F4F1EA"
                          cameraZ={3.0}
                        />
                      </div>
                      <div className="flex items-center justify-between border-t-[3px] border-[#141413] bg-[#141413] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FAF8F3] sm:py-2 sm:text-[11px]">
                        <span>3D VESİKALIK</span>
                        <span className="text-[#A3E635]">ÇEVİREBİLİRSİN</span>
                      </div>
                    </div>
                  </div>

                  {/* Live Passport Metadata Fields */}
                  <div className="flex min-w-0 flex-col justify-between gap-2.5 sm:gap-4 md:col-span-7">
                    <div className="grid grid-cols-2 gap-2 sm:gap-3.5">
                      {/* Name */}
                      <div className="col-span-2 border-[3px] border-[#141413] bg-[#FACC15] p-2.5 shadow-[3px_3px_0_#141413] sm:p-3.5 sm:shadow-[4px_4px_0_#141413]">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413]/75 sm:text-[11px]">
                          KUŞUN ADI
                        </div>
                        <div className="mt-0.5 truncate font-display text-xl font-extrabold uppercase tracking-tight text-[#141413] sm:mt-1 sm:text-3xl">
                          {displayName}
                        </div>
                      </div>

                      {/* Color */}
                      <div className="border-[3px] border-[#141413] bg-[#FAF8F3] p-2.5 shadow-[3px_3px_0_#141413] sm:p-3.5 sm:shadow-[4px_4px_0_#141413]">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413]/70 sm:text-[11px]">
                          TÜY RENGİ
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-display text-sm font-extrabold uppercase text-[#141413] sm:mt-1.5 sm:gap-2 sm:text-lg">
                          <span
                            className="h-3.5 w-3.5 shrink-0 border-2 border-[#141413] sm:h-4 sm:w-4"
                            style={{ backgroundColor: activeColorMeta.hex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{activeColorMeta.label}</span>
                        </div>
                      </div>

                      {/* Accessory */}
                      <div className="border-[3px] border-[#141413] bg-[#FAF8F3] p-2.5 shadow-[3px_3px_0_#141413] sm:p-3.5 sm:shadow-[4px_4px_0_#141413]">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413]/70 sm:text-[11px]">
                          AKSESUAR
                        </div>
                        <div className="mt-1 truncate font-display text-sm font-extrabold uppercase text-[#141413] sm:mt-1.5 sm:text-lg">
                          {activeAccessoryMeta.label}
                        </div>
                      </div>

                      {/* Title */}
                      <div className="col-span-2 border-[3px] border-[#141413] bg-[#FAF8F3] p-2.5 shadow-[3px_3px_0_#141413] sm:p-3.5 sm:shadow-[4px_4px_0_#141413]">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413]/70 sm:text-[11px]">
                          RESMİ ÜNVAN
                        </div>
                        <div className="mt-0.5 truncate font-display text-base font-extrabold uppercase text-[#141413] sm:mt-1 sm:text-xl">
                          {title}
                        </div>
                      </div>

                      {/* Chaos Level */}
                      <div className="border-[3px] border-[#141413] bg-[#A3E635] p-3.5 shadow-[4px_4px_0_#141413]">
                        <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141413]/75">
                          KAOS SEVİYESİ
                        </div>
                        <div className="mt-1 font-display text-2xl font-extrabold text-[#141413]">
                          %99
                        </div>
                      </div>

                      {/* Passport No */}
                      <div className="border-[3px] border-[#141413] bg-[#E9E4D8] p-3.5 shadow-[4px_4px_0_#141413]">
                        <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141413]/70">
                          PASAPORT NO
                        </div>
                        <div className="mt-1 truncate font-mono text-base font-extrabold text-[#141413] sm:text-lg">
                          {passportNo}
                        </div>
                      </div>
                    </div>

                    {/* Official Stamp Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-[3px] border-[#141413] bg-[#141413] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#FAF8F3]">
                      <span className="text-[#A3E635]">AVİZE VE DARI KABI YETKİSİ ONAYLI</span>
                      <span>2026 BASKISI</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
