"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { birdAudio } from "@/lib/birdAudio";

const subscribe = (cb: () => void) => birdAudio.subscribe(() => cb());
const getSnapshot = () => birdAudio.isMuted();
const getServerSnapshot = () => false;

export default function SoundToggle() {
  const muted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const handleToggle = () => {
    birdAudio.toggleMute();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={muted ? "Sesi aç" : "Sesi kapat"}
      aria-pressed={!muted}
      className={`fixed top-4 right-4 sm:top-5 sm:right-6 z-50 flex items-center gap-2.5 min-h-[48px] min-w-[48px] px-4 py-2.5 cursor-pointer font-mono text-xs font-bold tracking-wider uppercase brutal-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F1EA] ${
        muted
          ? "bg-[#E9E4D8] text-[#141413]"
          : "bg-[#A3E635] text-[#141413]"
      }`}
    >
      {muted ? (
        <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {muted ? "SES KAPALI" : "SES AÇIK"}
      </span>
    </button>
  );
}
