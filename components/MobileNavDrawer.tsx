"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";

const NAV_ITEMS = [
  { href: "#oyun-alani", idx: "[01]", label: "3D Oyun Alanı", bg: "bg-[#38BDF8]" },
  { href: "#pasaport-studyosu", idx: "[02]", label: "Kuş Pasaportu", bg: "bg-[#FACC15]" },
  { href: "#beden-dili", idx: "[03]", label: "Kuş Dili", bg: "bg-[#A3E635]" },
  { href: "#tarihce", idx: "[04]", label: "Hikaye", bg: "bg-[#A78BFA]" },
  { href: "#table-chaos-heading", idx: "[05]", label: "Masa Kaosu", bg: "bg-[#FB7185]" },
  { href: "#kisilik-testi", idx: "[06]", label: "Kişilik Testi", bg: "bg-[#FACC15]" },
  { href: "#chaos-timeline-heading", idx: "[07]", label: "Günlük Plan", bg: "bg-[#A3E635]" },
];

export default function MobileNavDrawer() {
  const [open, setOpen] = useState<boolean>(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleToggle = () => {
    setOpen((prev) => !prev);
    birdAudio.playChirp(140);
  };

  const handleNavigate = () => {
    setOpen(false);
    birdAudio.playChirp(-80);
  };

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={open ? "Menüyü kapat" : "Bölüm menüsünü aç"}
        aria-expanded={open}
        className="inline-flex items-center justify-center gap-2 min-h-[46px] min-w-[46px] px-3 py-2 cursor-pointer bg-[#FAF8F3] text-[#141413] font-mono text-xs font-extrabold uppercase brutal-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
      >
        {open ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <Menu className="w-5 h-5" aria-hidden="true" />
        )}
        <span className="hidden xs:inline">MENÜ</span>
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 z-[100] bg-[#141413]/80 backdrop-blur-xs flex flex-col justify-end sm:justify-center p-4"
                onClick={() => setOpen(false)}
              >
                <motion.nav
                  aria-label="Mobil bölüm menüsü"
                  initial={{ y: 36, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 24, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md mx-auto brutal-box-lg bg-[#F4F1EA] overflow-hidden"
                >
                  <div className="flex items-center justify-between px-5 py-4 bg-[#141413] text-[#FAF8F3] border-b-[3px] border-[#141413]">
                    <span className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#A3E635]">
                      CİCİ KUŞ • BÖLÜMLER
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Menüyü kapat"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-[#FAF8F3] text-[#141413] border-2 border-[#141413] cursor-pointer"
                    >
                      <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="p-4 flex flex-col gap-2.5 max-h-[75svh] overflow-y-auto">
                    {NAV_ITEMS.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={handleNavigate}
                        className="min-h-[52px] px-4 py-3 bg-[#FAF8F3] brutal-btn flex items-center justify-between gap-3 text-[#141413] font-display font-extrabold uppercase text-base"
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={`px-2 py-0.5 border-2 border-[#141413] font-mono text-xs font-extrabold ${item.bg}`}
                          >
                            {item.idx}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        <ArrowUpRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </motion.nav>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
