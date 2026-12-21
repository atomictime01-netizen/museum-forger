import React, { useEffect, useRef } from 'react';
import { ArrowRight, Check, Play, Shuffle, Volume2, VolumeX } from 'lucide-react';
import {
  DailyChallenge,
  DifficultyLevel,
  ForgeryHistoryItem,
  PaintingSpec,
} from '../types';
import { DIFFICULTY_LEVELS, getDifficultyConfig } from '../data/difficulties';
import { PAINTINGS, getDamageLabel } from '../data/paintings';
import {
  drawDamageBase,
  drawMasterpiece,
  loadPaintingImage,
} from '../utils/paintingRenderer';

export interface HomeScreenProps {
  dailyChallenge: DailyChallenge;
  dailyCompleted: {
    overall: number;
    tier: string;
    appraisalText: string;
  } | null;
  streak: { current: number; best: number };
  history: ForgeryHistoryItem[];
  selectedLevel: DifficultyLevel;
  clearedLevels: Record<DifficultyLevel, number>;
  onSelectLevel: (level: DifficultyLevel) => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartDaily: () => void;
  onStartPractice: (painting: PaintingSpec) => void;
  onStartRandomPractice: () => void;
}

/** Renders today's actual framed masterpiece with its damaged zone as the single hero focal point */
const DailyHeroCanvas: React.FC<{ challenge: DailyChallenge }> = ({ challenge }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const { painting, tearPolygons, damageType } = challenge;
    const renderFrame = (img: HTMLImageElement | null) => {
      if (!active || !canvasRef.current) return;
      const canvas = canvasRef.current;
      canvas.width = painting.width;
      canvas.height = painting.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawMasterpiece(ctx, painting, img);
      drawDamageBase(ctx, tearPolygons, painting.width, painting.height, damageType);
    };
    // Paint immediately so there is never an empty box before the JPEG finishes decoding
    renderFrame(null);
    loadPaintingImage(painting).then((img) => {
      if (img) renderFrame(img);
    });
    return () => {
      active = false;
    };
  }, [challenge]);

  return (
    <div className="museum-frame w-full max-w-[440px]">
      <div className="museum-frame-inner">
        <canvas
          ref={canvasRef}
          width={challenge.painting.width}
          height={challenge.painting.height}
          className="block w-full h-auto max-h-[380px] object-contain"
          aria-label={`${challenge.painting.title} with damaged canvas area`}
        />
      </div>
    </div>
  );
};

/** Renders real painting print thumbnail inside each gallery mat card (falls back cleanly for canvas-drawn works) */
const PaintingThumb: React.FC<{ painting: PaintingSpec }> = ({ painting }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    loadPaintingImage(painting).then((img) => {
      if (!active || !canvasRef.current) return;
      const canvas = canvasRef.current;
      canvas.width = painting.width;
      canvas.height = painting.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawMasterpiece(ctx, painting, img);
    });
    return () => {
      active = false;
    };
  }, [painting]);

  return (
    <div className="bg-[#efe9df] p-3 rounded-lg border border-[#1f1b16]/[0.06] flex items-center justify-center aspect-[4/3] overflow-hidden">
      <div className="h-full w-full flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={painting.width}
          height={painting.height}
          className="max-h-full max-w-full w-auto h-auto rounded-[2px] shadow-[0_2px_8px_rgba(31,27,22,0.16)]"
        />
      </div>
    </div>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  dailyChallenge,
  dailyCompleted,
  streak,
  history,
  selectedLevel,
  clearedLevels,
  onSelectLevel,
  muted,
  onToggleMute,
  onStartDaily,
  onStartPractice,
  onStartRandomPractice,
}) => {
  const activeDiff = getDifficultyConfig(selectedLevel);
  const totalCleared = Object.values(clearedLevels).filter((v) => v > 0).length;

  const scrollToGallery = () => {
    document.getElementById('gallery-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f4ee] text-[#1f1b16]">
      {/* Quiet Top Bar (60px) */}
      <header className="w-full border-b border-[#1f1b16]/[0.08] bg-[#f7f4ee]">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 h-[60px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="w-7 h-7 rounded-[6px] bg-[#1f1b16] text-[#fdfbf7] flex items-center justify-center font-serif text-[15px] font-medium"
              aria-hidden="true"
            >
              M
            </span>
            <span className="font-sans text-[16px] font-medium tracking-[-0.01em] text-[#1f1b16]">
              Museum Forger
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-5 text-[13px] font-mono tabular-nums text-[#7b7266]">
              <span>Catalog no. {dailyChallenge.dayNumber}</span>
              {totalCleared > 0 && <span>{totalCleared}/5 levels cleared</span>}
              {streak.current > 0 && (
                <span title={`Best streak: ${streak.best} days`}>
                  {streak.current}d streak
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className="h-9 w-9 rounded-lg border border-[#1f1b16]/[0.1] bg-[#fdfbf7] hover:bg-[#efe9df] text-[#5e554a] hover:text-[#1f1b16] flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              title={muted ? 'Unmute sound' : 'Mute sound'}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            >
              {muted ? (
                <VolumeX className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Volume2 className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 sm:px-8 py-12 sm:py-16 space-y-20 animate-page-enter">
        {/* Asymmetric Editorial Hero: Calm Copy Left, Framed Today's Painting Right */}
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <p className="font-mono text-[12px] tabular-nums text-[#7b7266]">
              Daily forge · No. {dailyChallenge.dayNumber} · {dailyChallenge.dateKey}
            </p>

            <h1 className="font-serif font-normal text-[40px] sm:text-[56px] leading-[1.04] tracking-[-0.025em] text-[#1f1b16]">
              You damaged the painting. Doors open at 9:00
            </h1>

            <p className="text-[17px] sm:text-[18px] leading-[1.55] text-[#5e554a] max-w-[34rem]">
              Paint over the ruined canvas before the morning crowd, the curators, and visiting VIP
              judges walk in to inspect the wall.
            </p>

            {/* Primary + Secondary Actions Only */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartDaily}
                className="h-11 px-5 rounded-lg bg-[#1f1b16] hover:bg-[#322c25] active:scale-[0.98] text-[#fdfbf7] text-[14px] font-medium inline-flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f4ee]"
              >
                <Play className="w-4 h-4" strokeWidth={1.5} />
                <span>{dailyCompleted ? 'Replay daily shift' : 'Start daily shift'}</span>
              </button>

              <button
                type="button"
                onClick={scrollToGallery}
                className="h-11 px-5 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.08] text-[#1f1b16] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <span>Choose difficulty</span>
                <ArrowRight className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
              </button>
            </div>

            {/* Quiet Exhibition Meta Readout */}
            <div className="pt-4 border-t border-[#1f1b16]/[0.08] space-y-1.5 text-[13px]">
              <p className="text-[#5e554a] leading-snug">{dailyChallenge.incidentHeadline}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] tabular-nums text-[#7b7266]">
                <span>Level {dailyChallenge.difficulty.level}</span>
                <span>{dailyChallenge.difficulty.timeLimit}s shift</span>
                <span>
                  {dailyChallenge.tearPolygons.length}{' '}
                  {dailyChallenge.tearPolygons.length === 1 ? 'spot' : 'spots'}
                </span>
                <span>Judges: {dailyChallenge.difficulty.vipShortTitle}</span>
                {dailyCompleted && (
                  <span className="text-[#15803d] inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Today {dailyCompleted.overall}% ({dailyCompleted.appraisalText})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Focal Moment: Live Framed Damaged Masterpiece + Archival Wall Label */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-end gap-4">
            <DailyHeroCanvas challenge={dailyChallenge} />

            {/* Signature Exhibition Wall Label */}
            <div className="w-full max-w-[440px] bg-[#fdfbf7] border border-[#1f1b16]/[0.08] rounded-lg px-4 py-3 flex items-baseline justify-between gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="min-w-0">
                <p className="font-serif text-[16px] font-medium text-[#1f1b16] truncate">
                  {dailyChallenge.painting.title}
                </p>
                <p className="text-[13px] text-[#5e554a] truncate">
                  {dailyChallenge.painting.artist}, {dailyChallenge.painting.year}
                </p>
              </div>
              <p className="font-mono text-[12px] tabular-nums text-[#7b7266] shrink-0">
                {getDamageLabel(dailyChallenge.damageType)}
              </p>
            </div>
          </div>
        </section>

        {/* 5-Level Difficulty Ladder */}
        <section id="gallery-section" className="space-y-6 pt-4 border-t border-[#1f1b16]/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif font-normal text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
                Difficulty levels
              </h2>
              <p className="text-[14px] text-[#5e554a]">
                Higher levels spill across more zones and summon stricter judges, with extra time on
                the final level for refined brushwork.
              </p>
            </div>

            <button
              type="button"
              onClick={onStartRandomPractice}
              className="h-9 px-4 rounded-lg bg-[#fdfbf7] hover:bg-[#efe9df] active:scale-[0.98] border border-[#1f1b16]/[0.1] text-[#1f1b16] text-[13px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 self-start sm:self-auto shrink-0"
            >
              <Shuffle className="w-4 h-4 text-[#7b7266]" strokeWidth={1.5} />
              <span>Random Level {activeDiff.level} painting</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DIFFICULTY_LEVELS.map((lvl) => {
              const isSelected = selectedLevel === lvl.level;
              const bestCleared = clearedLevels[lvl.level] || 0;
              const isBoss = Boolean(lvl.isBoss);

              return (
                <button
                  key={lvl.level}
                  type="button"
                  onClick={() => onSelectLevel(lvl.level)}
                  className={`text-left rounded-xl p-4 flex flex-col justify-between gap-4 border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] ${
                    isSelected
                      ? 'bg-[#efe9df] border-[#8c1d2c]'
                      : 'bg-[#fdfbf7] border-[#1f1b16]/[0.08] hover:border-[#1f1b16]/[0.2]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 font-mono text-[12px] tabular-nums">
                      <span className="inline-flex items-center gap-2 text-[#5e554a]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected
                              ? 'bg-[#8c1d2c]'
                              : isBoss
                                ? 'bg-[#8c1d2c]/60'
                                : 'bg-[#1f1b16]/20'
                          }`}
                        />
                        <span>Level {lvl.level}</span>
                      </span>

                      {bestCleared > 0 ? (
                        <span className="text-[#15803d] inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {bestCleared}%
                        </span>
                      ) : isBoss ? (
                        <span className="text-[#8c1d2c]">Final boss</span>
                      ) : null}
                    </div>

                    <div>
                      <h3 className="text-[15px] font-medium text-[#1f1b16] leading-snug">
                        {lvl.name}
                      </h3>
                      <p className="text-[13px] text-[#5e554a] mt-0.5 leading-snug">
                        {lvl.vipShortTitle}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#1f1b16]/[0.08] space-y-1 font-mono text-[12px] tabular-nums">
                    <div className="flex items-center justify-between text-[#1f1b16]">
                      <span>
                        {lvl.spotCount} {lvl.spotCount === 1 ? 'spot' : 'spots'}
                      </span>
                      <span>{lvl.timeLimit}s</span>
                    </div>
                    <div className="flex items-center justify-between text-[#7b7266]">
                      <span>Pass {lvl.thresholds.ab}%</span>
                      <span>{lvl.strictnessLabel}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quiet Selected-Level Note */}
          <p className="text-[13px] text-[#5e554a]">
            <span className="font-medium text-[#1f1b16]">
              Level {activeDiff.level}, {activeDiff.name}:
            </span>{' '}
            {activeDiff.tradeoffNote}. Judges: {activeDiff.vipCastLabel}.
          </p>
        </section>

        {/* Exhibition Collection Grid (Real Painting Prints) */}
        <section className="space-y-6 pt-4 border-t border-[#1f1b16]/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <h2 className="font-serif font-normal text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
                Gallery collection
              </h2>
              <p className="text-[14px] text-[#5e554a]">
                Select any painting to start a Level {activeDiff.level} shift ({activeDiff.spotCount}{' '}
                {activeDiff.spotCount === 1 ? 'spot' : 'spots'}, {activeDiff.timeLimit}s).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PAINTINGS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onStartPractice(p)}
                className="group text-left rounded-xl bg-[#fdfbf7] hover:bg-[#efe9df]/60 border border-[#1f1b16]/[0.08] hover:border-[#1f1b16]/[0.18] p-4 flex flex-col justify-between gap-4 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <div className="space-y-3">
                  <PaintingThumb painting={p} />

                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-[16px] font-medium text-[#1f1b16] leading-snug">
                        {p.title}
                      </h3>
                      <span className="font-mono text-[12px] tabular-nums text-[#7b7266] shrink-0">
                        ${p.realValueMillions}M
                      </span>
                    </div>
                    <p className="text-[13px] text-[#5e554a]">
                      {p.artist}, {p.year}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#1f1b16]/[0.08] flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#7b7266] truncate">{p.damageSpotLabel}</span>
                  <ArrowRight
                    className="w-4 h-4 text-[#7b7266] group-hover:text-[#1f1b16] shrink-0 transition-colors duration-150"
                    strokeWidth={1.5}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Forgery Vault (Local Archive) */}
        {history.length > 0 && (
          <section className="space-y-6 pt-4 border-t border-[#1f1b16]/[0.08]">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-serif font-normal text-[28px] leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
                Restoration archive
              </h2>
              <span className="font-mono text-[12px] text-[#7b7266]">Saved in this browser</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {history.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#fdfbf7] border border-[#1f1b16]/[0.08] p-3 flex flex-col gap-2.5"
                >
                  <div className="aspect-[4/5] rounded-md overflow-hidden bg-[#efe9df] border border-[#1f1b16]/[0.08]">
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.paintingTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-medium text-[#1f1b16] truncate">
                      {item.paintingTitle}
                    </p>
                    <div className="flex items-center justify-between font-mono text-[12px] tabular-nums text-[#7b7266]">
                      <span className={item.passed ? 'text-[#15803d]' : 'text-[#8c1d2c]'}>
                        {item.overall}%
                      </span>
                      <span>L{item.difficultyLevel ?? 2}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Quiet Archival Footer with Keycap Signature */}
      <footer className="border-t border-[#1f1b16]/[0.08] py-6">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#7b7266]">
          <span className="font-mono">Museum Forger · Public domain masterworks</span>
          <div className="flex items-center gap-2">
            <span>Skip cutscenes with</span>
            <kbd className="keycap">Space</kbd>
            <span>or</span>
            <kbd className="keycap">Esc</kbd>
          </div>
        </div>
      </footer>
    </div>
  );
};
