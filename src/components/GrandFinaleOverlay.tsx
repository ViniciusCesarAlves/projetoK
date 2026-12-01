import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Crown, RotateCw, Sparkles, X } from 'lucide-react';
import kayaporuImgSrc from '../assets/kayaporu.jpg';
import { GRAND_FINALE_SIGNATURES, LetterItem } from '../data/letters';
import { soundEngine } from '../utils/soundEngine';

interface GrandFinaleOverlayProps {
  letter: LetterItem;
  visible: boolean;
  monogram: string;
  recipientName: string;
  onClose: () => void;
}

export const GrandFinaleOverlay: React.FC<GrandFinaleOverlayProps> = ({
  letter,
  visible,
  monogram,
  recipientName,
  onClose,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });
  const lastMouseRef = useRef<{ x: number; y: number } | null>(null);
  const hasCelebratedBackRef = useRef(false);

  const paragraphs = useMemo(
    () =>
      letter.message
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [letter.message],
  );

  useEffect(() => {
    if (!visible) return;
    setIsFlipped(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
    lastMouseRef.current = null;
    hasCelebratedBackRef.current = false;

    const timer = window.setTimeout(() => {
      try {
        confetti({
          particleCount: 75,
          spread: 95,
          startVelocity: 32,
          gravity: 0.6,
          ticks: 260,
          origin: { x: 0.5, y: 0.5 },
          colors: ['#ffd984', '#ff8c24', '#fff5d6', '#f59e0b'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore
      }
    }, 200);

    const sigTimer = window.setTimeout(() => {
      soundEngine.playSignatureInkShimmer();
    }, 950);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(sigTimer);
    };
  }, [visible]);

  const handleFlip = () => {
    const nextFlipped = !isFlipped;
    soundEngine.playCardFlip3D(nextFlipped);
    setIsFlipped(nextFlipped);

    if (nextFlipped && !hasCelebratedBackRef.current) {
      hasCelebratedBackRef.current = true;
      window.setTimeout(() => {
        try {
          confetti({
            particleCount: 55,
            spread: 85,
            startVelocity: 26,
            origin: { x: 0.5, y: 0.55 },
            colors: ['#facc15', '#38bdf8', '#22c55e', '#fb923c'],
            disableForReducedMotion: true,
          });
        } catch {
          // Ignore
        }
      }, 320);
    }
  };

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
      rx: (0.5 - ny) * 4.5,
      ry: (nx - 0.5) * 5.5,
      gx: nx * 100,
      gy: ny * 100,
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="grand-finale-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center px-3 py-3 sm:px-6 sm:py-5 bg-[#030511]/78 backdrop-blur-[8px]"
          style={{ perspective: '2200px' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {/* Outer Entrance + Subtle Interactive 3D Tilt Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.38, y: 120, rotateX: 38 }}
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
              rotateX: -28,
              transition: { duration: 0.38 },
            }}
            transition={{
              opacity: { duration: 0.35 },
              scale: { duration: 0.78, ease: [0.16, 1, 0.3, 1] },
              y: { duration: 0.78, ease: [0.16, 1, 0.3, 1] },
              rotateX: { duration: 0.45, ease: 'easeOut' },
              rotateY: { duration: 0.45, ease: 'easeOut' },
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 })}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full max-w-[760px] h-[80dvh] max-h-[780px]"
          >
            {/* 3D 180-DEGREE TWO-SIDED FLIPPING ROYAL CARD */}
            <motion.div
              animate={{
                rotateY: isFlipped ? 180 : 0,
                scale: 1,
              }}
              transition={{
                duration: 0.82,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-full h-full"
            >
              {/* ================================================= */}
              {/* FRONT FACE: THE FULL SQUAD NINJA TRIBUTE LETTER   */}
              {/* ================================================= */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  pointerEvents: isFlipped ? 'none' : 'auto',
                }}
                className="absolute inset-0 w-full h-full rounded-[8px] parchment-sheet text-[#261809] overflow-hidden shadow-[0_35px_110px_rgba(0,0,0,0.9),0_0_80px_rgba(245,190,85,0.42)]"
              >
                {/* Interactive Gold Foil Glare */}
                <div
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 248, 224, 0.44) 0%, rgba(255, 220, 145, 0.08) 40%, transparent 70%)`,
                  }}
                />

                {/* Royal Triple Gold Border */}
                <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5 border-2 border-[#b8893a]/60 rounded-[4px]" />
                <div className="pointer-events-none absolute inset-4 sm:inset-5 border border-[#b8893a]/30 rounded-[3px]" />

                {/* Top Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar carta final"
                  className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 w-9 h-9 rounded-full flex items-center justify-center bg-[#3a2610]/10 hover:bg-[#3a2610]/20 text-[#593b18] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Scrollable Front Letter Content */}
                <div className="letter-scroll relative z-20 h-full overflow-y-auto px-6 py-7 sm:px-14 sm:py-10">
                  {/* Royal Wax Crest Header */}
                  <div className="flex flex-col items-center text-center mb-6 sm:mb-7">
                    <div
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-lg mb-3"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 30%, #ffe699, #c48a24 62%, #634108)',
                        boxShadow:
                          '0 8px 24px rgba(196, 142, 45, 0.55), inset 0 1px 3px rgba(255,255,255,0.6)',
                      }}
                    >
                      <span className="font-display font-bold text-2xl sm:text-3xl text-[#fff9e6] select-none">
                        {monogram}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-display tracking-[0.26em] uppercase text-[#8a5d24] font-semibold">
                      <Crown className="w-3.5 h-3.5 text-[#b88328]" />
                      <span>Carta Final • Para {recipientName}</span>
                      <Crown className="w-3.5 h-3.5 text-[#b88328]" />
                    </div>

                    <div className="mt-2.5 flex items-center gap-3 w-52">
                      <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#b8893a]/70" />
                      <Sparkles className="w-3.5 h-3.5 text-[#b8893a]" />
                      <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#b8893a]/70" />
                    </div>
                  </div>

                  {/* Heroic Greeting */}
                  {letter.greeting && (
                    <h2 className="font-serif italic font-bold text-2xl sm:text-[32px] text-[#3b2208] text-center mb-6">
                      {letter.greeting}
                    </h2>
                  )}

                  {/* Squad Letter Body */}
                  <div className="space-y-4 sm:space-y-5 font-serif text-[19px] sm:text-[22px] leading-[1.68] text-[#2b1b0a]">
                    {paragraphs.map((para, idx) => (
                      <p
                        key={idx}
                        className={`whitespace-pre-line flow-root ${
                          idx === 0 ? 'letter-dropcap' : ''
                        }`}
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  {/* Full Squad Signatures */}
                  <div className="mt-8 sm:mt-9 pt-6 border-t border-[#b8893a]/35 text-center">
                    {letter.closing && (
                      <p className="font-serif italic text-lg sm:text-xl text-[#66451e] mb-2">
                        {letter.closing}
                      </p>
                    )}

                    <p className="animate-ink-signature font-serif font-semibold italic text-xl sm:text-2xl text-[#8c4312] leading-relaxed max-w-xl mx-auto">
                      {GRAND_FINALE_SIGNATURES}
                    </p>

                    {/* Prominent Inside CTA to Flip the Card */}
                    <div className="mt-7 pb-1 flex justify-center">
                      <button
                        type="button"
                        onMouseEnter={() => soundEngine.playUiHover()}
                        onClick={handleFlip}
                        className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-[#8f5814] via-[#b87b22] to-[#8f5814] hover:from-[#a36618] hover:to-[#a36618] text-[#fff9eb] font-display text-xs sm:text-sm tracking-[0.18em] uppercase font-semibold shadow-[0_8px_25px_rgba(160,104,24,0.45)] transition-all hover:scale-[1.03]"
                      >
                        <RotateCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                        <span>Virar a carta</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ================================================= */}
              {/* BACK FACE: THE "KAYAPORU" PAINTING MASTERPIECE    */}
              {/* ================================================= */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  pointerEvents: isFlipped ? 'auto' : 'none',
                }}
                className="absolute inset-0 w-full h-full rounded-[8px] parchment-sheet p-4 sm:p-7 flex flex-col items-center justify-between overflow-hidden shadow-[0_35px_110px_rgba(0,0,0,0.9),0_0_80px_rgba(245,190,85,0.45)]"
              >
                {/* Ornate Gold Gallery Frame Border */}
                <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5 border-2 border-[#b8893a]/65 rounded-[4px]" />

                {/* Top Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar carta final"
                  className="absolute top-4 right-4 sm:top-5 sm:right-5 z-30 w-9 h-9 rounded-full flex items-center justify-center bg-[#3a2610]/12 hover:bg-[#3a2610]/22 text-[#593b18] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Full Uncropped Kayaporu Painting */}
                <div className="relative z-10 flex-1 w-full min-h-0 flex items-center justify-center p-1 sm:p-2">
                  <div className="relative h-full max-w-full flex items-center justify-center rounded-[6px] overflow-hidden border-4 border-[#c99846]/70 shadow-[0_18px_45px_rgba(38,24,9,0.35)] bg-[#efe3cc]">
                    <img
                      src={kayaporuImgSrc}
                      alt="Kayaporu — Obra especial da Squad Ninja"
                      className="max-h-full max-w-full w-auto h-full object-contain select-none"
                    />
                  </div>
                </div>

                {/* Museum Brass Nameplate */}
                <div className="relative z-10 mt-3 pt-1 flex flex-col items-center text-center shrink-0">
                  <div className="px-4 py-1 rounded-sm bg-gradient-to-r from-[#d8ad59]/35 via-[#f4d78c]/55 to-[#d8ad59]/35 border border-[#b07d2b]/50 shadow-sm">
                    <span className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#4a2f0d] font-bold">
                      “KAYAPORU” • Acervo Oficial Squad Ninja
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Bottom Floating Controls (Always Accessible Without Scrolling) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ delay: 0.25, duration: 0.45 }}
            className="mt-4 z-40 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              type="button"
              onMouseEnter={() => soundEngine.playUiHover()}
              onClick={handleFlip}
              className="group px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-[#1d1204] text-xs sm:text-sm font-display font-bold tracking-[0.16em] uppercase flex items-center gap-2 shadow-[0_0_30px_rgba(251,191,36,0.5)] transition-all hover:scale-105"
            >
              <RotateCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
              <span>{isFlipped ? 'Virar para o texto' : 'Virar a carta'}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => soundEngine.playUiHover()}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/18 border border-amber-200/30 text-amber-100 text-xs sm:text-sm font-medium backdrop-blur-md transition-all"
            >
              Guardar no Universo
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
