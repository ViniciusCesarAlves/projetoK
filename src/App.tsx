import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { GRAND_FINALE_LETTER, LETTERS, LetterItem, PROJECT_CONFIG } from './data/letters';
import { ExperienceStage, UniverseCanvas } from './components/UniverseCanvas';
import { LetterRevealOverlay } from './components/LetterRevealOverlay';
import { GrandFinaleOverlay } from './components/GrandFinaleOverlay';
import { HudOverlay } from './components/HudOverlay';
import { BlackHoleIntro } from './components/BlackHoleIntro';
import { soundEngine } from './utils/soundEngine';

export const App: React.FC = () => {
  // Always start every page load / refresh with all letters sealed!
  const [openedIds, setOpenedIds] = useState<Set<string>>(() => {
    try {
      localStorage.removeItem('projeto_k_opened_letters_v1');
    } catch {
      // Ignore storage errors
    }
    return new Set();
  });

  const [introActive, setIntroActive] = useState(true);
  const [hudVisible, setHudVisible] = useState(false);
  const [finaleUnlocked, setFinaleUnlocked] = useState(false);
  const [activeLetterId, setActiveLetterId] = useState<string | null>(null);
  const [stage, setStage] = useState<ExperienceStage>('universe');
  const [hoveredLetter, setHoveredLetter] = useState<LetterItem | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [muted, setMuted] = useState(false);

  const isFinaleActive = activeLetterId === GRAND_FINALE_LETTER.id;

  const activeIndex = useMemo(
    () => (activeLetterId ? LETTERS.findIndex((l) => l.id === activeLetterId) : -1),
    [activeLetterId],
  );

  const activeRegularLetter = activeIndex >= 0 ? LETTERS[activeIndex] : null;

  const allRegularOpened = useMemo(
    () => LETTERS.every((l) => openedIds.has(l.id)),
    [openedIds],
  );

  const handleCrossHorizon = useCallback(() => {
    setHudVisible(true);
    setReplayKey((k) => k + 1);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroActive(false);
    setHudVisible(true);
  }, []);

  const handleReturnToSquad = useCallback(() => {
    setHoveredLetter(null);
    setHoverPos(null);
    setHudVisible(false);
    setIntroActive(true);
  }, []);

  const handleHoverChange = useCallback(
    (letter: LetterItem | null, pos: { x: number; y: number } | null) => {
      setHoveredLetter(letter);
      setHoverPos(pos);
    },
    [],
  );

  const handleSelectLetter = useCallback((letter: LetterItem) => {
    soundEngine.unlock();
    setHoveredLetter(null);
    setHoverPos(null);
    setStage('opening');
    setActiveLetterId(letter.id);
  }, []);

  const handlePaperReadyToUnfold = useCallback(() => {
    setStage('reading');
    if (activeLetterId) {
      setOpenedIds((prev) => {
        if (prev.has(activeLetterId)) return prev;
        const next = new Set(prev);
        next.add(activeLetterId);
        return next;
      });
    }
  }, [activeLetterId]);

  const handleCloseLetter = useCallback(() => {
    setStage('universe');
    setActiveLetterId(null);

    // As soon as Kayo finishes reading the last individual letter and closes it,
    // summon the Giant Royal Squad Envelope into the center of the 3D universe!
    if (allRegularOpened && !finaleUnlocked) {
      window.setTimeout(() => {
        setFinaleUnlocked(true);
      }, 380);
    }
  }, [allRegularOpened, finaleUnlocked]);

  const handlePrevLetter = useCallback(() => {
    if (LETTERS.length === 0) return;
    const prevIdx = activeIndex <= 0 ? LETTERS.length - 1 : activeIndex - 1;
    setStage('opening');
    setActiveLetterId(LETTERS[prevIdx].id);
  }, [activeIndex]);

  const handleNextLetter = useCallback(() => {
    if (LETTERS.length === 0) return;
    const unreadAfter = LETTERS.find(
      (l, i) => i > activeIndex && !openedIds.has(l.id),
    );
    const anyUnread = LETTERS.find((l) => l.id !== activeLetterId && !openedIds.has(l.id));
    const target =
      unreadAfter || anyUnread || LETTERS[(activeIndex + 1) % LETTERS.length];
    setStage('opening');
    setActiveLetterId(target.id);
  }, [activeIndex, activeLetterId, openedIds]);

  const handleOpenNextUnread = useCallback(() => {
    soundEngine.unlock();
    const firstUnread = LETTERS.find((l) => !openedIds.has(l.id));
    const chosen =
      firstUnread || LETTERS[Math.floor(Math.random() * LETTERS.length)];
    if (chosen) {
      handleSelectLetter(chosen);
    }
  }, [openedIds, handleSelectLetter]);

  const handleOpenGrandFinale = useCallback(() => {
    soundEngine.unlock();
    handleSelectLetter(GRAND_FINALE_LETTER);
  }, [handleSelectLetter]);

  const handleResetReadStatus = useCallback(() => {
    setOpenedIds(new Set<string>());
    setFinaleUnlocked(false);
    setReplayKey((k) => k + 1);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage !== 'reading') return;
      if (e.key === 'Escape') handleCloseLetter();
      else if (!isFinaleActive && e.key === 'ArrowLeft') handlePrevLetter();
      else if (!isFinaleActive && e.key === 'ArrowRight') {
        if (allRegularOpened && !finaleUnlocked) handleCloseLetter();
        else handleNextLetter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stage,
    isFinaleActive,
    allRegularOpened,
    finaleUnlocked,
    handleCloseLetter,
    handlePrevLetter,
    handleNextLetter,
  ]);

  const hasUnreadRemaining = LETTERS.some(
    (l) => l.id !== activeLetterId && !openedIds.has(l.id),
  );

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#04050d]">
      {/* 3D Interactive Cosmos, 10 Individual Envelopes + Secret Giant Squad Finale Envelope */}
      <UniverseCanvas
        letters={LETTERS}
        finaleLetter={GRAND_FINALE_LETTER}
        finaleUnlocked={finaleUnlocked}
        recipientName={PROJECT_CONFIG.recipientName}
        monogram={PROJECT_CONFIG.monogram}
        openedIds={openedIds}
        activeLetterId={activeLetterId}
        stage={introActive ? 'opening' : stage}
        replayKey={replayKey}
        introHolding={introActive && !hudVisible}
        onHoverChange={handleHoverChange}
        onSelectLetter={handleSelectLetter}
        onPaperReadyToUnfold={handlePaperReadyToUnfold}
      />

      {/* Full-Screen Squad Hero -> Relativistic Black Hole Portal on Scroll */}
      <BlackHoleIntro
        active={introActive}
        onCrossHorizon={handleCrossHorizon}
        onComplete={handleIntroComplete}
      />

      {/* Cinematic Opening Vignette Glow during wax-seal shatter */}
      <div
        className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-700 ${
          !introActive && stage === 'opening' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255, 206, 102, 0.14) 0%, rgba(4, 6, 18, 0.55) 70%)',
        }}
      />

      {/* Top/Bottom HUD & Constellation Drawer */}
      {hudVisible && (
        <HudOverlay
          letters={LETTERS}
          finaleLetter={GRAND_FINALE_LETTER}
          finaleUnlocked={finaleUnlocked}
          openedIds={openedIds}
          stage={stage}
          hoveredLetter={hoveredLetter}
          hoverPos={hoverPos}
          muted={muted}
          onToggleMute={handleToggleMute}
          onReplayArrival={() => {
            soundEngine.unlock();
            setReplayKey((k) => k + 1);
          }}
          onReturnToSquad={handleReturnToSquad}
          onOpenNextUnread={handleOpenNextUnread}
          onOpenGrandFinale={handleOpenGrandFinale}
          onSelectFromList={handleSelectLetter}
          onResetReadStatus={handleResetReadStatus}
        />
      )}

      {/* Individual Letters 3D Unfolding Parchment */}
      <LetterRevealOverlay
        letter={isFinaleActive ? null : activeRegularLetter}
        visible={stage === 'reading' && !isFinaleActive}
        monogram={PROJECT_CONFIG.monogram}
        recipientName={PROJECT_CONFIG.recipientName}
        currentIndex={Math.max(0, activeIndex)}
        totalCount={LETTERS.length}
        hasUnreadRemaining={hasUnreadRemaining}
        readyForGrandFinale={allRegularOpened && !finaleUnlocked}
        onClose={handleCloseLetter}
        onPrev={handlePrevLetter}
        onNext={handleNextLetter}
      />

      {/* GRAND FINALE SQUAD NINJA TWO-SIDED FLIP CARD (Front Text <-> Back "Kayaporu" Art) */}
      <GrandFinaleOverlay
        letter={GRAND_FINALE_LETTER}
        visible={stage === 'reading' && isFinaleActive}
        monogram={PROJECT_CONFIG.monogram}
        recipientName={PROJECT_CONFIG.recipientName}
        onClose={handleCloseLetter}
      />
    </main>
  );
};

export default App;
