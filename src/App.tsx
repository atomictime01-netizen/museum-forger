import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DailyChallenge,
  DifficultyLevel,
  ForgeryHistoryItem,
  GameMode,
  GameScreen,
  PaintingSpec,
  ScoreBreakdown,
} from './types';
import {
  PAINTINGS,
  createPracticeChallenge,
  getDailyChallenge,
  getTodayDateKey,
} from './data/paintings';
import {
  drawDamageBase,
  drawMasterpiece,
  loadPaintingImage,
} from './utils/paintingRenderer';
import { evaluateForgery } from './utils/scoring';
import { sound } from './utils/sound';
import {
  getDailyCompletion,
  loadClearedLevels,
  loadHistory,
  loadStreak,
  recordDailyCompletion,
  recordLevelCleared,
  saveHistoryItem,
} from './utils/storage';
import { HomeScreen } from './components/HomeScreen';
import { IntroCutscene } from './components/IntroCutscene';
import { PaintingStudio } from './components/PaintingStudio';
import { RevealCutscene } from './components/RevealCutscene';
import { ResultsScreen } from './components/ResultsScreen';

export default function App() {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailyChallenge = useMemo(() => getDailyChallenge(todayKey), [todayKey]);

  const [screen, setScreen] = useState<GameScreen>('home');
  const [mode, setMode] = useState<GameMode>('daily');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>(1);
  const [activeChallenge, setActiveChallenge] = useState<DailyChallenge>(dailyChallenge);
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());

  const [history, setHistory] = useState<ForgeryHistoryItem[]>(() => loadHistory());
  const [streak, setStreak] = useState(() => loadStreak());
  const [clearedLevels, setClearedLevels] = useState(() => loadClearedLevels());
  const [dailyCompleted, setDailyCompleted] = useState(() => getDailyCompletion(todayKey));

  // Prepared canvases & data URLs for the active session
  const [originalCanvas, setOriginalCanvas] = useState<HTMLCanvasElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>('');
  const [damagedDataUrl, setDamagedDataUrl] = useState<string>('');
  const [forgedDataUrl, setForgedDataUrl] = useState<string>('');
  const [score, setScore] = useState<ScoreBreakdown | null>(null);
  const [isLoadingArt, setIsLoadingArt] = useState<boolean>(false);

  const timeLimit = activeChallenge.difficulty.timeLimit;

  const prepareAndLaunchChallenge = useCallback(
    async (challenge: DailyChallenge, nextMode: GameMode) => {
      sound.playClick();
      setIsLoadingArt(true);
      setMode(nextMode);
      setActiveChallenge(challenge);
      setScore(null);
      setForgedDataUrl('');

      const img = await loadPaintingImage(challenge.painting);

      // Render crisp intact masterpiece canvas
      const orig = document.createElement('canvas');
      orig.width = challenge.painting.width;
      orig.height = challenge.painting.height;
      const octx = orig.getContext('2d')!;
      drawMasterpiece(octx, challenge.painting, img);

      // Render damaged preview (1, 2, or 3 spots!) for IntroCutscene
      const dmg = document.createElement('canvas');
      dmg.width = challenge.painting.width;
      dmg.height = challenge.painting.height;
      const dctx = dmg.getContext('2d')!;
      dctx.drawImage(orig, 0, 0);
      drawDamageBase(
        dctx,
        challenge.tearPolygons,
        challenge.painting.width,
        challenge.painting.height,
        challenge.damageType
      );

      setOriginalCanvas(orig);
      setOriginalDataUrl(orig.toDataURL('image/png'));
      setDamagedDataUrl(dmg.toDataURL('image/png'));
      setIsLoadingArt(false);
      setScreen('intro');
    },
    []
  );

  useEffect(() => {
    loadPaintingImage(dailyChallenge.painting);
  }, [dailyChallenge]);

  const handleToggleMute = useCallback(() => {
    const next = sound.toggleMute();
    setMuted(next);
  }, []);

  const handleStartDaily = useCallback(() => {
    prepareAndLaunchChallenge(dailyChallenge, 'daily');
  }, [dailyChallenge, prepareAndLaunchChallenge]);

  const handleStartPractice = useCallback(
    (painting: PaintingSpec, overrideLevel?: DifficultyLevel) => {
      const level = overrideLevel ?? selectedLevel;
      const challenge = createPracticeChallenge(painting, level);
      prepareAndLaunchChallenge(challenge, 'practice');
    },
    [prepareAndLaunchChallenge, selectedLevel]
  );

  const handleStartRandomPractice = useCallback(() => {
    const others = PAINTINGS.filter((p) => p.id !== activeChallenge.painting.id);
    const chosen = others[Math.floor(Math.random() * others.length)] || PAINTINGS[0];
    handleStartPractice(chosen);
  }, [activeChallenge.painting.id, handleStartPractice]);

  const handleStudioFinish = useCallback(
    (result: {
      forgedCanvas: HTMLCanvasElement;
      paintLayerCanvas: HTMLCanvasElement;
      forgedDataUrl: string;
      usedDuctTape: boolean;
      peekCount: number;
      timeRemaining: number;
    }) => {
      if (!originalCanvas) return;

      const evaluated = evaluateForgery({
        challenge: activeChallenge,
        originalCanvas,
        forgedCanvas: result.forgedCanvas,
        paintLayerCanvas: result.paintLayerCanvas,
        usedDuctTape: result.usedDuctTape,
        peekCount: result.peekCount,
        timeRemaining: result.timeRemaining,
        timeLimit,
      });

      setForgedDataUrl(result.forgedDataUrl);
      setScore(evaluated);

      if (evaluated.passed) {
        setClearedLevels(recordLevelCleared(activeChallenge.difficulty.level, evaluated.overall));
      }

      // Save compact JPEG thumbnail to Forgery Vault
      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 220;
      thumbCanvas.height = Math.round(
        (activeChallenge.painting.height / activeChallenge.painting.width) * 220
      );
      const tctx = thumbCanvas.getContext('2d')!;
      tctx.drawImage(result.forgedCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

      const entry: ForgeryHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dateKey: activeChallenge.dateKey,
        dayNumber: activeChallenge.dayNumber || undefined,
        mode,
        difficultyLevel: activeChallenge.difficulty.level,
        paintingId: activeChallenge.painting.id,
        paintingTitle: activeChallenge.painting.title,
        overall: evaluated.overall,
        tier: evaluated.tier,
        passed: evaluated.passed,
        appraisalText: evaluated.appraisalText,
        thumbnailDataUrl: thumbCanvas.toDataURL('image/jpeg', 0.72),
        timestamp: Date.now(),
      };
      setHistory(saveHistoryItem(entry));

      if (mode === 'daily') {
        const completion = {
          dateKey: activeChallenge.dateKey,
          overall: evaluated.overall,
          tier: evaluated.tier,
          appraisalText: evaluated.appraisalText,
        };
        setStreak(recordDailyCompletion(completion));
        setDailyCompleted(completion);
      }

      setScreen('reveal');
    },
    [activeChallenge, mode, originalCanvas, timeLimit]
  );

  const handlePlayAgain = useCallback(() => {
    if (mode === 'daily') {
      prepareAndLaunchChallenge(dailyChallenge, 'daily');
    } else {
      handleStartPractice(activeChallenge.painting, activeChallenge.difficulty.level);
    }
  }, [
    activeChallenge.difficulty.level,
    activeChallenge.painting,
    dailyChallenge,
    handleStartPractice,
    mode,
    prepareAndLaunchChallenge,
  ]);

  const handleNextPainting = useCallback(() => {
    const idx = PAINTINGS.findIndex((p) => p.id === activeChallenge.painting.id);
    const next = PAINTINGS[(idx + 1) % PAINTINGS.length];
    handleStartPractice(next, activeChallenge.difficulty.level);
  }, [activeChallenge.difficulty.level, activeChallenge.painting.id, handleStartPractice]);

  const handleAdvanceLevel = useCallback(() => {
    const nextLevel = Math.min(5, activeChallenge.difficulty.level + 1) as DifficultyLevel;
    setSelectedLevel(nextLevel);
    const idx = PAINTINGS.findIndex((p) => p.id === activeChallenge.painting.id);
    const nextPainting = PAINTINGS[(idx + 1) % PAINTINGS.length];
    handleStartPractice(nextPainting, nextLevel);
  }, [activeChallenge.difficulty.level, activeChallenge.painting.id, handleStartPractice]);

  if (isLoadingArt) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#f7f4ee] text-[#1f1b16]">
        <div className="w-8 h-8 rounded-full border-2 border-[#1f1b16]/20 border-t-[#1f1b16] animate-spin" />
        <p className="font-serif text-[18px] text-[#5e554a]">Preparing the gallery…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16]">
      {screen === 'home' && (
        <HomeScreen
          dailyChallenge={dailyChallenge}
          dailyCompleted={dailyCompleted}
          streak={streak}
          history={history}
          selectedLevel={selectedLevel}
          clearedLevels={clearedLevels}
          onSelectLevel={(lvl) => {
            sound.playClick();
            setSelectedLevel(lvl);
          }}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartDaily={handleStartDaily}
          onStartPractice={(p) => handleStartPractice(p)}
          onStartRandomPractice={handleStartRandomPractice}
        />
      )}

      {screen === 'intro' && (
        <IntroCutscene
          challenge={activeChallenge}
          originalDataUrl={originalDataUrl}
          damagedDataUrl={damagedDataUrl}
          timeLimit={timeLimit}
          onComplete={() => setScreen('studio')}
        />
      )}

      {screen === 'studio' && originalCanvas && (
        <PaintingStudio
          challenge={activeChallenge}
          originalCanvas={originalCanvas}
          timeLimit={timeLimit}
          onFinish={handleStudioFinish}
          onExit={() => setScreen('home')}
        />
      )}

      {screen === 'reveal' && score && (
        <RevealCutscene
          challenge={activeChallenge}
          forgedDataUrl={forgedDataUrl}
          score={score}
          onComplete={() => setScreen('results')}
        />
      )}

      {screen === 'results' && score && (
        <ResultsScreen
          challenge={activeChallenge}
          mode={mode}
          originalDataUrl={originalDataUrl}
          forgedDataUrl={forgedDataUrl}
          score={score}
          onReplayCutscene={() => setScreen('reveal')}
          onPlayAgain={handlePlayAgain}
          onNextPainting={handleNextPainting}
          onAdvanceLevel={
            activeChallenge.difficulty.level < 5 ? handleAdvanceLevel : undefined
          }
          onGoHome={() => setScreen('home')}
        />
      )}
    </div>
  );
}
