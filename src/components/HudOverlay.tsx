import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Crown,
  Image as ImageIcon,
  List,
  Mail,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { LetterItem, PROJECT_CONFIG } from '../data/letters';
import { SEAL_PALETTES } from '../utils/textureFactory';
import { soundEngine } from '../utils/soundEngine';
import { ExperienceStage } from './UniverseCanvas';

interface HudOverlayProps {
  letters: LetterItem[];
  finaleLetter?: LetterItem;
  finaleUnlocked?: boolean;
  openedIds: Set<string>;
  stage: ExperienceStage;
  hoveredLetter: LetterItem | null;
  hoverPos: { x: number; y: number } | null;
  muted: boolean;
  onToggleMute: () => void;
  onReplayArrival: () => void;
  onReturnToSquad: () => void;
  onOpenNextUnread: () => void;
  onOpenGrandFinale: () => void;
  onSelectFromList: (letter: LetterItem) => void;
  onResetReadStatus: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  letters,
  finaleLetter,
  finaleUnlocked = false,
  openedIds,
  stage,
  hoveredLetter,
  hoverPos,
  muted,
  onToggleMute,
  onReplayArrival,
  onReturnToSquad,
  onOpenNextUnread,
  onOpenGrandFinale,
  onSelectFromList,
  onResetReadStatus,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openedCount = useMemo(
    () => letters.filter((l) => openedIds.has(l.id)).length,
    [letters, openedIds],
  );
  const totalCount = letters.length;
  const unreadCount = Math.max(0, totalCount - openedCount);
  const progressPct = totalCount > 0 ? Math.round((openedCount / totalCount) * 100) : 0;

  return (
    <>
      {/* TOP BAR & HERO TITLE */}
      <AnimatePresence>
        {stage === 'universe' && (
          <motion.header
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center pt-4 sm:pt-6 px-4"
          >
            {/* Top-right Controls */}
            <div className="pointer-events-auto w-full max-w-6xl flex items-center justify-between gap-2 mb-3 sm:mb-4">
              {/* Progress & Senders Drawer Trigger */}
              <button
                type="button"
                onMouseEnter={() => soundEngine.playUiHover()}
                onClick={() => {
                  soundEngine.playUiClick();
                  setDrawerOpen(true);
                }}
                className="group flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#0b1026]/70 hover:bg-[#131b3d]/85 border border-amber-300/25 backdrop-blur-md transition-all shadow-[0_4px_24px_rgba(0,0,0,0.4)]"
              >
                <List className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-medium text-amber-50/95">
                  {openedCount}/{totalCount} abertas
                </span>
                <div className="hidden sm:block w-14 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-300 to-amber-500 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </button>

              {/* Right Utility Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playUiHover()}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onReturnToSquad();
                  }}
                  title="Voltar para a foto da Squad"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#0b1026]/70 hover:bg-[#131b3d]/85 border border-amber-300/20 text-amber-100/90 text-xs font-medium backdrop-blur-md transition-all"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Foto da Squad</span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playUiHover()}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onReplayArrival();
                  }}
                  title="Rever chegada mágica das cartas"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#0b1026]/70 hover:bg-[#131b3d]/85 border border-amber-300/20 text-amber-100/90 text-xs font-medium backdrop-blur-md transition-all"
                >
                  <Wand2 className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Rever Chegada</span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playUiHover()}
                  onClick={onToggleMute}
                  title={muted ? 'Ativar efeitos sonoros' : 'Silenciar efeitos sonoros'}
                  className="w-9 h-9 rounded-full flex items-center justify-center bg-[#0b1026]/70 hover:bg-[#131b3d]/85 border border-amber-300/20 text-amber-200 backdrop-blur-md transition-all"
                >
                  {muted ? <VolumeX className="w-4 h-4 text-amber-200/60" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
                </button>
              </div>
            </div>

            {/* Center Celestial Title */}
            <div className="text-center max-w-xl mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/10 border border-amber-300/25 mb-2">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span className="font-display text-[10px] sm:text-[11px] tracking-[0.28em] text-amber-200/90 uppercase">
                  {PROJECT_CONFIG.headerBadge}
                </span>
              </div>

              <h1 className="font-display text-xl sm:text-3xl md:text-[34px] font-semibold tracking-wide gold-shimmer-text drop-shadow-[0_4px_24px_rgba(255,198,92,0.25)]">
                {PROJECT_CONFIG.title}
              </h1>

              <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm text-amber-100/70 font-light max-w-md mx-auto">
                {PROJECT_CONFIG.subtitle}
              </p>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* FLOATING 3D ENVELOPE HOVER TOOLTIP */}
      <AnimatePresence>
        {stage === 'universe' && hoveredLetter && hoverPos && (
          <motion.div
            key={hoveredLetter.id}
            initial={{ opacity: 0, scale: 0.9, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.16 }}
            style={{
              left: `${Math.min(Math.max(hoverPos.x, 120), window.innerWidth - 120)}px`,
              top: `${Math.max(hoverPos.y - 68, 80)}px`,
            }}
            className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full px-4 py-2.5 rounded-2xl bg-[#090d22]/88 border border-amber-300/35 backdrop-blur-md shadow-[0_12px_35px_rgba(0,0,0,0.65),0_0_20px_rgba(251,191,36,0.2)]"
          >
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              <span
                className="w-3 h-3 rounded-full shrink-0 ring-2 ring-amber-200/40"
                style={{
                  backgroundColor:
                    SEAL_PALETTES[hoveredLetter.sealPalette || 'crimson']?.main || '#9e1b24',
                }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif italic font-semibold text-base text-amber-50 leading-none">
                    {hoveredLetter.senderName}
                  </span>
                  {openedIds.has(hoveredLetter.id) ? (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-400/15 text-sky-200 border border-sky-300/25">
                      Lida
                    </span>
                  ) : (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/35">
                      Inédita ✨
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-amber-200/75 mt-1">
                  Clique para quebrar o lacre e abrir
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTTOM QUICK-ACTION PILL */}
      <AnimatePresence>
        {stage === 'universe' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="pointer-events-none fixed inset-x-0 bottom-5 sm:bottom-7 z-20 flex items-center justify-center px-4"
          >
            <div className="pointer-events-auto flex items-center gap-2.5">
              {finaleUnlocked && finaleLetter ? (
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playUiHover()}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenGrandFinale();
                  }}
                  className="group relative overflow-hidden px-6 py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 text-[#1d1204] text-xs sm:text-sm font-display font-bold tracking-[0.14em] uppercase shadow-[0_10px_40px_rgba(251,191,36,0.5)] transition-all hover:scale-105"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#4a2c04]" />
                    <span>Abrir a Grande Carta da Squad Ninja</span>
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playUiHover()}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenNextUnread();
                  }}
                  className="group relative overflow-hidden px-5 sm:px-6 py-3 rounded-full bg-gradient-to-r from-amber-500/25 via-amber-400/30 to-amber-500/25 hover:from-amber-500/35 hover:to-amber-400/40 border border-amber-300/45 text-amber-50 text-xs sm:text-sm font-medium tracking-wide backdrop-blur-md shadow-[0_8px_32px_rgba(245,180,65,0.28)] transition-all"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
                    <span>
                      Abrir próxima carta inédita{' '}
                      <strong className="text-amber-200 font-semibold">({unreadCount})</strong>
                    </span>
                  </span>
                </button>
              )}

              {openedCount > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playUiHover()}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onResetReadStatus();
                  }}
                  title="Selar todas as cartas novamente"
                  className="p-3 rounded-full bg-[#0b1026]/75 hover:bg-[#131b3d]/90 border border-amber-300/25 text-amber-200/80 hover:text-amber-100 backdrop-blur-md transition-all"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SENDERS CONSTELLATION DRAWER */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex justify-start"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-full max-w-sm h-full bg-[#080c1f]/95 border-r border-amber-300/20 p-5 sm:p-6 flex flex-col"
            >
              <div className="flex items-center justify-between pb-4 border-b border-amber-200/15">
                <div>
                  <h2 className="font-display text-base sm:text-lg text-amber-100 tracking-wide">
                    Constelação de Cartas
                  </h2>
                  <p className="text-xs text-amber-200/65 mt-0.5">
                    {openedCount} de {totalCount} lacres quebrados
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 hover:bg-white/15 text-amber-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
                {letters.map((item, idx) => {
                  const isRead = openedIds.has(item.id);
                  const sealColor =
                    SEAL_PALETTES[item.sealPalette || 'crimson']?.main || '#9e1b24';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => soundEngine.playUiHover()}
                      onClick={() => {
                        soundEngine.playUiClick();
                        setDrawerOpen(false);
                        onSelectFromList(item);
                      }}
                      className="w-full text-left p-3.5 rounded-xl bg-white/[0.04] hover:bg-amber-300/[0.1] border border-white/10 hover:border-amber-300/35 transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-display text-xs font-bold text-amber-100 shadow-inner"
                          style={{ backgroundColor: sealColor }}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-serif italic font-semibold text-lg text-amber-50 truncate group-hover:text-amber-200 transition-colors">
                            {item.senderName}
                          </p>
                          {item.senderRole && (
                            <p className="text-xs text-amber-200/60 truncate">{item.senderRole}</p>
                          )}
                        </div>
                      </div>

                      {isRead ? (
                        <CheckCircle2 className="w-4 h-4 text-sky-300/80 shrink-0" />
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 shrink-0">
                          Nova
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
