import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { LetterItem, SealPalette } from '../data/letters';
import { SEAL_PALETTES } from '../utils/textureFactory';
import { soundEngine } from '../utils/soundEngine';

interface LetterRevealOverlayProps {
  letter: LetterItem | null;
  visible: boolean;
  monogram: string;
  recipientName: string;
  currentIndex: number;
  totalCount: number;
  hasUnreadRemaining: boolean;
  readyForGrandFinale?: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

const SEAL_BADGE_STYLES: Record<SealPalette, { bg: string; ring: string; text: string }> = {
  crimson: {
    bg: 'radial-gradient(circle at 35% 30%, #d44652, #8f1620 65%, #4d070d)',
    ring: 'rgba(180, 40, 52, 0.45)',
    text: '#ffe6a3',
  },
  gold: {
    bg: 'radial-gradient(circle at 35% 30%, #f5cf76, #b57e22 65%, #634108)',
    ring: 'rgba(196, 142, 45, 0.48)',
    text: '#fff8df',
  },
  royal: {
    bg: 'radial-gradient(circle at 35% 30%, #9b6ee0, #4d2680 65%, #240d45)',
    ring: 'rgba(112, 66, 176, 0.45)',
    text: '#ffe8ad',
  },
  emerald: {
    bg: 'radial-gradient(circle at 35% 30%, #4ec999, #156647 65%, #073321)',
    ring: 'rgba(36, 130, 94, 0.45)',
    text: '#ffe8ad',
  },
  rose: {
    bg: 'radial-gradient(circle at 35% 30%, #e673a3, #962956 65%, #4a0e27)',
    ring: 'rgba(176, 62, 108, 0.45)',
    text: '#ffe8ad',
  },
  sapphire: {
    bg: 'radial-gradient(circle at 35% 30%, #639df0, #1a478a 65%, #0a2045)',
    ring: 'rgba(45, 102, 184, 0.45)',
    text: '#ffe8ad',
  },
};

export const LetterRevealOverlay: React.FC<LetterRevealOverlayProps> = ({
  letter,
  visible,
  monogram,
  recipientName,
  currentIndex,
  totalCount,
  hasUnreadRemaining,
  readyForGrandFinale = false,
  onClose,
  onPrev,
  onNext,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });
  const lastMouseRef = useRef<{ x: number; y: number } | null>(null);

  const paragraphs = useMemo(() => {
    if (!letter) return [];
    return letter.message
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [letter]);

  // Subtle celebratory stardust burst + timed signature ink sound when parchment unfolds!
  useEffect(() => {
    if (!visible || !letter) return;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
    lastMouseRef.current = null;

    const timer = window.setTimeout(() => {
      try {
        confetti({
          particleCount: 38,
          spread: 78,
          startVelocity: 24,
          gravity: 0.55,
          ticks: 220,
          scalar: 0.85,
          origin: { x: 0.5, y: 0.52 },
          colors: ['#ffd984', '#fff3d1', '#e3a842', '#f7c97e'],
          shapes: ['circle', 'star'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore if canvas-confetti fails in restricted contexts
      }
    }, 180);

    const sigDelayMs = Math.round((0.52 + paragraphs.length * 0.12) * 1000);
    const sigTimer = window.setTimeout(() => {
      soundEngine.playSignatureInkShimmer();
    }, sigDelayMs);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(sigTimer);
    };
  }, [visible, letter?.id, paragraphs.length]);

  const motes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${8 + ((i * 19) % 84)}%`,
        top: `${10 + ((i * 29) % 78)}%`,
        size: 3 + (i % 4),
        dur: `${4.2 + (i % 4) * 1.1}s`,
        delay: `${(i % 5) * 0.45}s`,
      })),
    [],
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    if (lastMouseRef.current) {
      const speed = Math.hypot(
        e.clientX - lastMouseRef.current.x,
        e.clientY - lastMouseRef.current.y,
      );
      soundEngine.playPaperTiltRustle(speed, (nx - 0.5) * 1.4);
    }
    lastMouseRef.current = { x: e.clientX, y: e.clientY };

    setTilt({
      rx: (0.5 - ny) * 5.5,
      ry: (nx - 0.5) * 6.5,
      gx: nx * 100,
      gy: ny * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
  };

  const palette: SealPalette = letter?.sealPalette || 'crimson';
  const sealStyle = SEAL_BADGE_STYLES[palette] || SEAL_BADGE_STYLES.crimson;
  const accentHex = SEAL_PALETTES[palette]?.main || '#9e1b24';

  return (
    <AnimatePresence>
      {visible && letter && (
        <motion.div
          key="letter-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: 'easeOut' }}
          className="fixed inset-0 z-30 flex flex-col items-center justify-center px-3 py-4 sm:px-6 sm:py-6 bg-[#030511]/65 backdrop-blur-[6px]"
          style={{ perspective: '1800px' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {/* Floating golden foreground dust motes */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            {motes.map((m) => (
              <span
                key={m.id}
                className="mote-particle absolute rounded-full bg-amber-200/80 shadow-[0_0_12px_rgba(255,212,120,0.9)]"
                style={
                  {
                    left: m.left,
                    top: m.top,
                    width: `${m.size}px`,
                    height: `${m.size}px`,
                    '--dur': m.dur,
                    '--delay': m.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* 3D Unfolding Parchment Sheet */}
          <motion.div
            key={letter.id}
            initial={{
              opacity: 0,
              scale: 0.36,
              y: 120,
              rotateX: 44,
              rotateY: -8,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              rotateX: tilt.rx,
              rotateY: tilt.ry,
            }}
            exit={{
              opacity: 0,
              scale: 0.45,
              y: 110,
              rotateX: -32,
              transition: { duration: 0.38, ease: [0.4, 0, 1, 1] },
            }}
            transition={{
              opacity: { duration: 0.32 },
              scale: { duration: 0.72, ease: [0.16, 1, 0.3, 1] },
              y: { duration: 0.72, ease: [0.16, 1, 0.3, 1] },
              rotateX: { duration: 0.55, ease: 'easeOut' },
              rotateY: { duration: 0.55, ease: 'easeOut' },
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full max-w-[650px] max-h-[82dvh] flex flex-col rounded-[6px] parchment-sheet text-[#261809] overflow-hidden"
          >
            {/* Animated Top Trifold Crease Shadow (unfolds & dissolves!) */}
            <motion.div
              initial={{ opacity: 0.85, scaleY: 1 }}
              animate={{ opacity: 0, scaleY: 0.05 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              style={{ transformOrigin: 'top center' }}
              className="pointer-events-none absolute inset-x-0 top-0 h-1/3 z-20 bg-gradient-to-b from-[#cbb082]/75 via-[#dfd6c3]/25 to-transparent border-b border-amber-900/15"
            />

            {/* Animated Bottom Trifold Crease Shadow */}
            <motion.div
              initial={{ opacity: 0.8, scaleY: 1 }}
              animate={{ opacity: 0, scaleY: 0.05 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              style={{ transformOrigin: 'bottom center' }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 z-20 bg-gradient-to-t from-[#c4a777]/75 via-[#dfd6c3]/20 to-transparent border-t border-amber-900/15"
            />

            {/* Interactive Holographic Gold Paper Specular Glare */}
            <div
              className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 248, 224, 0.42) 0%, rgba(255, 220, 145, 0.08) 38%, transparent 68%)`,
              }}
            />

            {/* Ornate Double Gold Foil Inner Frame */}
            <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5 border border-[#b8893a]/45 rounded-[3px]" />
            <div className="pointer-events-none absolute inset-3.5 sm:inset-5 border border-[#b8893a]/22 rounded-[2px]" />

            {/* Top Corner Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar carta"
              className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 w-9 h-9 rounded-full flex items-center justify-center bg-[#3a2610]/8 hover:bg-[#3a2610]/16 text-[#593b18] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Scrollable Parchment Body */}
            <div className="letter-scroll relative z-20 overflow-y-auto px-6 py-7 sm:px-12 sm:py-10">
              {/* Wax Crest Header */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.5 }}
                className="flex flex-col items-center text-center mb-6 sm:mb-8"
              >
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-md mb-3"
                  style={{
                    background: sealStyle.bg,
                    boxShadow: `0 6px 18px ${sealStyle.ring}, inset 0 1px 2px rgba(255,255,255,0.35)`,
                  }}
                >
                  <span
                    className="font-display font-bold text-xl sm:text-2xl tracking-wider select-none"
                    style={{ color: sealStyle.text }}
                  >
                    {monogram}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-display tracking-[0.25em] uppercase text-[#8a5d24]">
                  <span>{letter.dateLabel || `Carta ${currentIndex + 1}`}</span>
                  <span>•</span>
                  <span>Para {recipientName}</span>
                </div>

                <div className="mt-2.5 flex items-center gap-3 w-44">
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#b8893a]/60" />
                  <Sparkles className="w-3.5 h-3.5 text-[#b8893a]" />
                  <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#b8893a]/60" />
                </div>
              </motion.div>

              {/* Greeting */}
              {letter.greeting && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, duration: 0.5 }}
                  className="font-serif italic font-semibold text-2xl sm:text-[28px] text-[#3b240c] mb-5"
                >
                  {letter.greeting}
                </motion.p>
              )}

              {/* Letter Paragraphs with Editorial Drop-Cap & Line-Break Preservation */}
              <div className="space-y-4 sm:space-y-5 font-serif text-[19px] sm:text-[22px] leading-[1.68] text-[#2b1b0a]">
                {paragraphs.map((para, idx) => (
                  <motion.p
                    key={idx}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.32 + idx * 0.14, duration: 0.58, ease: 'easeOut' }}
                    className={`whitespace-pre-line flow-root ${
                      idx === 0 && para.length > 35 ? 'letter-dropcap' : ''
                    }`}
                  >
                    {para}
                  </motion.p>
                ))}
              </div>

              {/* Signature Footer */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.52 + paragraphs.length * 0.12, duration: 0.6 }}
                className="mt-8 sm:mt-10 pt-5 border-t border-[#b8893a]/25 flex flex-col items-end text-right"
              >
                {letter.closing && (
                  <p className="font-serif italic text-lg sm:text-xl text-[#66451e] mb-1">
                    {letter.closing}
                  </p>
                )}

                <div
                  key={`sig-${letter.id}`}
                  className="animate-ink-signature font-script text-4xl sm:text-[44px] leading-tight py-1"
                  style={{ color: accentHex }}
                >
                  {letter.senderName}
                </div>

                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-display text-[11px] tracking-[0.2em] uppercase text-[#7d5522] font-semibold">
                    {letter.senderName}
                  </span>
                  {letter.senderRole && (
                    <>
                      <span className="text-[#b8893a]">•</span>
                      <span className="font-serif italic text-sm text-[#7d5522]">
                        {letter.senderRole}
                      </span>
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Bottom Floating Action Bar */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ delay: 0.28, duration: 0.45 }}
            className="mt-4 sm:mt-5 z-30 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          >
            <button
              type="button"
              onMouseEnter={() => soundEngine.playUiHover()}
              onClick={() => {
                soundEngine.playUiClick();
                onPrev();
              }}
              className="px-3.5 py-2 rounded-full bg-white/8 hover:bg-white/15 border border-amber-200/20 text-amber-100/90 text-xs sm:text-sm font-medium flex items-center gap-1.5 backdrop-blur-md transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => soundEngine.playUiHover()}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/40 text-amber-100 text-xs sm:text-sm font-medium tracking-wide backdrop-blur-md shadow-[0_0_25px_rgba(245,190,88,0.2)] transition-all"
            >
              Guardar no Universo ({currentIndex + 1}/{totalCount})
            </button>

            {readyForGrandFinale ? (
              <button
                type="button"
                onMouseEnter={() => soundEngine.playUiHover()}
                onClick={() => {
                  soundEngine.playUiClick();
                  onClose();
                }}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 text-[#1f1304] text-xs sm:text-sm font-display font-bold tracking-wider uppercase flex items-center gap-2 shadow-[0_0_30px_rgba(251,191,36,0.55)] animate-pulse transition-all hover:scale-105"
              >
                <Sparkles className="w-4 h-4" />
                <span>Revelar Grande Carta da Squad!</span>
              </button>
            ) : (
              <button
                type="button"
                onMouseEnter={() => soundEngine.playUiHover()}
                onClick={() => {
                  soundEngine.playUiClick();
                  onNext();
                }}
                className="relative px-3.5 py-2 rounded-full bg-white/8 hover:bg-white/15 border border-amber-200/20 text-amber-100/90 text-xs sm:text-sm font-medium flex items-center gap-1.5 backdrop-blur-md transition-all"
              >
                <span>Próxima</span>
                <ChevronRight className="w-4 h-4" />
                {hasUnreadRemaining && (
                  <span className="w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d] animate-pulse" />
                )}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
