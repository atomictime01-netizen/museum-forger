import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Copy,
  Download,
  Film,
  Home,
  RotateCcw,
} from 'lucide-react';
import {
  DailyChallenge,
  DifficultyLevel,
  GameMode,
  ScoreBreakdown,
} from '../types';
import { buildWordleShareText } from '../utils/scoring';
import { sound } from '../utils/sound';

export interface ResultsScreenProps {
  challenge: DailyChallenge;
  mode: GameMode;
  originalDataUrl: string;
  forgedDataUrl: string;
  score: ScoreBreakdown;
  onReplayCutscene: () => void;
  onPlayAgain: () => void;
  onNextPainting: () => void;
  onAdvanceLevel?: () => void;
  onGoHome: () => void;
}

function getQuoteCardSpeakers(level: DifficultyLevel): [
  { speaker: string; role: string },
  { speaker: string; role: string },
  { speaker: string; role: string },
] {
  switch (level) {
    case 1:
      return [
        { speaker: 'Gift-Shop Critic', role: 'Souvenir Desk' },
        { speaker: 'School Chaperone', role: 'Field Trip Lead' },
        { speaker: 'Sleepy Tourist', role: 'Gallery Visitor' },
      ];
    case 2:
      return [
        { speaker: 'Art Blogger', role: 'Viral Review' },
        { speaker: 'The City Mayor', role: 'VIP Guest' },
        { speaker: 'Gallery Press', role: 'Front Row' },
      ];
    case 3:
      return [
        { speaker: 'Monsieur Snob', role: 'Monocle Desk' },
        { speaker: 'Tech Billionaire', role: 'Private Collector' },
        { speaker: 'Auction Bidder', role: 'Paddle #42' },
      ];
    case 4:
      return [
        { speaker: 'Chief Curator', role: 'Authenticity Desk' },
        { speaker: 'The President', role: 'State VIP Guest' },
        { speaker: 'Museum Tourist', role: 'Gala Crowd' },
      ];
    case 5:
    default:
      return [
        { speaker: 'Madame Lumière', role: 'Louvre Master Judge' },
        { speaker: 'Dr. Vance', role: 'UV Forensic Inspector' },
        { speaker: 'Signor Bellini', role: 'Authenticity Boss' },
      ];
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  challenge,
  mode,
  originalDataUrl,
  forgedDataUrl,
  score,
  onReplayCutscene,
  onPlayAgain,
  onNextPainting,
  onAdvanceLevel,
  onGoHome,
}) => {
  const [sliderPos, setSliderPos] = useState<number>(52);
  const [copied, setCopied] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const sliderBoxRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  const accentHex = score.passed ? '#15803d' : '#8c1d2c';
  const barFillClass = score.passed ? 'bg-[#15803d]' : 'bg-[#8c1d2c]';

  const shareText = useMemo(
    () => buildWordleShareText(challenge, score),
    [challenge, score]
  );

  const editionMeta =
    mode === 'daily' && challenge.dayNumber > 0
      ? `Edition no. ${challenge.dayNumber}`
      : 'Special edition';

  const speakers = getQuoteCardSpeakers(challenge.difficulty.level);

  const updateSliderFromClientX = useCallback((clientX: number) => {
    const box = sliderBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(2, Math.min(98, pct)));
  }, []);

  const handleSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleCopyScorecard = async () => {
    sound.playClick();
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleDownloadFrontPage = async () => {
    if (isExporting) return;
    sound.playCameraShutter();
    setIsExporting(true);

    try {
      const W = 900;
      const H = 1140;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Warm archival newsprint background
      ctx.fillStyle = '#fdfbf7';
      ctx.fillRect(0, 0, W, H);

      // Subtle archival paper grain lines
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.02)';
      ctx.lineWidth = 1;
      for (let y = 0; y < H; y += 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Outer editorial border
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(28, 28, W - 56, H - 56);

      // 2. Masthead
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, 52);
      ctx.lineTo(W - 48, 52);
      ctx.stroke();

      ctx.fillStyle = '#1f1b16';
      ctx.textAlign = 'center';
      ctx.font = '400 40px "Newsreader", Georgia, serif';
      ctx.fillText('The Daily Museum Gazette', W / 2, 98);

      // Meta bar rules
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, 114);
      ctx.lineTo(W - 48, 114);
      ctx.moveTo(48, 144);
      ctx.lineTo(W - 48, 144);
      ctx.stroke();

      ctx.font = '400 12px "JetBrains Mono", monospace';
      ctx.fillStyle = '#5e554a';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${editionMeta} · ${challenge.dateKey} · Level ${challenge.difficulty.level}, ${challenge.difficulty.name} · Judges: ${challenge.difficulty.vipShortTitle} · 50¢`,
        W / 2,
        133
      );

      // 3. Headline & Subhead
      ctx.fillStyle = '#1f1b16';
      ctx.textAlign = 'center';
      ctx.font = '400 34px "Newsreader", Georgia, serif';
      const headlineLines = wrapCanvasText(ctx, score.newspaperHeadline, W - 112).slice(0, 3);
      let cursorY = 192;
      for (const line of headlineLines) {
        ctx.fillText(line, W / 2, cursorY);
        cursorY += 40;
      }

      ctx.fillStyle = '#5e554a';
      ctx.font = '400 17px "Instrument Sans", system-ui, sans-serif';
      const subLines = wrapCanvasText(ctx, score.newspaperSubhead, W - 128).slice(0, 2);
      cursorY += 4;
      for (const line of subLines) {
        ctx.fillText(line, W / 2, cursorY);
        cursorY += 24;
      }

      // Divider rule below headline
      const contentTop = Math.max(296, cursorY + 12);
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, contentTop);
      ctx.lineTo(W - 48, contentTop);
      ctx.stroke();

      // 4. Left column: Framed forged painting
      const leftX = 52;
      const colTop = contentTop + 26;
      const frameOuterW = 396;
      const aspect = challenge.painting.height / challenge.painting.width;
      const maxInnerH = 440;
      let innerW = frameOuterW - 28;
      let innerH = Math.round(innerW * aspect);
      if (innerH > maxInnerH) {
        innerH = maxInnerH;
        innerW = Math.round(innerH / aspect);
      }
      const frameW = innerW + 28;
      const frameH = innerH + 28;
      const frameX = leftX + (frameOuterW - frameW) / 2;
      const frameY = colTop;

      // Walnut museum frame
      const woodGrd = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY + frameH);
      woodGrd.addColorStop(0, '#4b3827');
      woodGrd.addColorStop(0.5, '#2f2217');
      woodGrd.addColorStop(1, '#3c2b1d');
      ctx.fillStyle = woodGrd;
      ctx.fillRect(frameX, frameY, frameW, frameH);
      ctx.strokeStyle = 'rgba(212, 184, 130, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(frameX + 5, frameY + 5, frameW - 10, frameH - 10);

      const forgedImg = await loadImage(forgedDataUrl);
      ctx.drawImage(forgedImg, frameX + 14, frameY + 14, innerW, innerH);

      // Photo caption under frame
      ctx.fillStyle = '#7b7266';
      ctx.textAlign = 'center';
      ctx.font = '400 12px "JetBrains Mono", monospace';
      ctx.fillText(
        `Fig 1. "${challenge.painting.title}" (${challenge.painting.artist})`,
        frameX + frameW / 2,
        frameY + frameH + 24
      );

      // 5. Right column: Appraisal Box + Score Bars
      const rightX = 478;
      const rightW = W - 48 - rightX;

      ctx.fillStyle = '#f7f4ee';
      ctx.fillRect(rightX, colTop, rightW, 196);
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(rightX, colTop, rightW, 196);

      ctx.fillStyle = '#7b7266';
      ctx.textAlign = 'left';
      ctx.font = '400 12px "Instrument Sans", system-ui, sans-serif';
      ctx.fillText('Appraisal', rightX + 20, colTop + 30);

      ctx.fillStyle = '#1f1b16';
      ctx.font = '400 30px "Newsreader", Georgia, serif';
      const appraisalLines = wrapCanvasText(ctx, score.appraisalText, rightW - 118).slice(0, 2);
      appraisalLines.forEach((l, i) => {
        ctx.fillText(l, rightX + 20, colTop + 68 + i * 32);
      });

      // Overall Accuracy Ring
      const stampCx = rightX + rightW - 54;
      const stampCy = colTop + 68;
      ctx.save();
      ctx.translate(stampCx, stampCy);
      ctx.strokeStyle = '#efe9df';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        34,
        -Math.PI / 2,
        -Math.PI / 2 + (Math.PI * 2 * Math.max(0, Math.min(100, score.overall))) / 100
      );
      ctx.stroke();

      ctx.fillStyle = accentHex;
      ctx.textAlign = 'center';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.fillText(`${score.overall}%`, 0, 5);
      ctx.fillStyle = '#7b7266';
      ctx.font = '400 10px "Instrument Sans", system-ui, sans-serif';
      ctx.fillText('Match', 0, 20);
      ctx.restore();

      ctx.fillStyle = '#5e554a';
      ctx.textAlign = 'left';
      ctx.font = '400 14px "Instrument Sans", system-ui, sans-serif';
      const appSubLines = wrapCanvasText(ctx, score.appraisalSubtext, rightW - 40).slice(0, 2);
      appSubLines.forEach((l, i) => {
        ctx.fillText(l, rightX + 20, colTop + 136 + i * 20);
      });

      // 3 Forensic Analysis Bars
      const metrics = [
        { label: 'Color match', value: score.colorScore },
        { label: 'Shape & structure', value: score.shapeScore },
        { label: 'Seam blending', value: score.blendScore },
      ];
      let barY = colTop + 228;
      for (const m of metrics) {
        ctx.fillStyle = '#1f1b16';
        ctx.textAlign = 'left';
        ctx.font = '500 13px "Instrument Sans", system-ui, sans-serif';
        ctx.fillText(m.label, rightX, barY);
        ctx.fillStyle = '#5e554a';
        ctx.textAlign = 'right';
        ctx.font = '400 13px "JetBrains Mono", monospace';
        ctx.fillText(`${m.value}%`, rightX + rightW, barY);

        ctx.fillStyle = '#efe9df';
        ctx.fillRect(rightX, barY + 10, rightW, 8);
        ctx.fillStyle = accentHex;
        ctx.fillRect(rightX, barY + 10, Math.max(4, (rightW * m.value) / 100), 8);

        barY += 56;
      }

      // 6. Inspector Note Dispatch Box
      const quoteTop = Math.max(frameY + frameH + 48, barY + 14);
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, quoteTop);
      ctx.lineTo(W - 48, quoteTop);
      ctx.stroke();

      ctx.fillStyle = '#f7f4ee';
      ctx.fillRect(52, quoteTop + 18, W - 104, 148);
      ctx.strokeRect(52, quoteTop + 18, W - 104, 148);

      ctx.fillStyle = '#1f1b16';
      ctx.textAlign = 'left';
      ctx.font = '500 14px "Instrument Sans", system-ui, sans-serif';
      ctx.fillText(speakers[0].speaker, 72, quoteTop + 48);

      ctx.fillStyle = '#7b7266';
      ctx.textAlign = 'right';
      ctx.font = '400 12px "Instrument Sans", system-ui, sans-serif';
      ctx.fillText(speakers[0].role, W - 72, quoteTop + 48);

      ctx.fillStyle = '#5e554a';
      ctx.textAlign = 'left';
      ctx.font = '400 20px "Newsreader", Georgia, serif';
      const quoteLines = wrapCanvasText(ctx, `“${score.criticQuote}”`, W - 148).slice(0, 3);
      quoteLines.forEach((l, i) => {
        ctx.fillText(l, 72, quoteTop + 86 + i * 28);
      });

      // 7. Footer: museumforger.fun
      ctx.strokeStyle = 'rgba(31, 27, 22, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, H - 72);
      ctx.lineTo(W - 48, H - 72);
      ctx.stroke();

      ctx.fillStyle = '#7b7266';
      ctx.textAlign = 'left';
      ctx.font = '400 13px "JetBrains Mono", monospace';
      ctx.fillText(`${challenge.shortIncident} · ${score.verdictTitle}`, 52, H - 46);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#8c1d2c';
      ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText('museumforger.fun', W - 52, H - 46);

      // Trigger PNG download
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `museum-forger-${challenge.painting.id}-${challenge.dateKey}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  const scoreBars = [
    { label: 'Color match', value: score.colorScore },
    { label: 'Shape & structure', value: score.shapeScore },
    { label: 'Seam blending', value: score.blendScore },
  ];

  const quoteCards = [
    {
      speaker: speakers[0].speaker,
      role: speakers[0].role,
      quote: score.criticQuote,
    },
    {
      speaker: speakers[1].speaker,
      role: speakers[1].role,
      quote: score.presidentQuote,
    },
    {
      speaker: speakers[2].speaker,
      role: speakers[2].role,
      quote: score.touristQuote,
    },
  ];

  // Crisp thin 2px SVG ring math (96x96 viewBox, r=42 -> strokeWidth=2)
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.max(0, Math.min(100, score.overall)) / 100) * circumference;

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6 animate-page-enter">
        {/* The Daily Museum Gazette Print Sheet */}
        <article className="newspaper-sheet rounded-xl p-6 sm:p-8 space-y-8">
          {/* Clean Print Masthead */}
          <header className="space-y-3 text-center">
            <div className="border-t border-[#1f1b16]/[0.14] pt-4">
              <h1 className="font-serif font-normal text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-[#1f1b16]">
                The Daily Museum Gazette
              </h1>
            </div>

            <div className="border-y border-[#1f1b16]/[0.12] py-2 font-mono tabular-nums text-[12px] text-[#5e554a]">
              {editionMeta} · {challenge.dateKey} · Level {challenge.difficulty.level},{' '}
              {challenge.difficulty.name} · Judges: {challenge.difficulty.vipShortTitle} · 50¢
            </div>
          </header>

          {/* Main Editorial Headline & Calm Deck */}
          <div className="text-center space-y-3 pb-6 border-b border-[#1f1b16]/[0.1]">
            <h2 className="font-serif font-normal text-[28px] sm:text-[36px] leading-[1.12] tracking-[-0.015em] text-[#1f1b16] max-w-3xl mx-auto">
              {score.newspaperHeadline}
            </h2>

            <p className="text-[16px] leading-[1.5] text-[#5e554a] max-w-2xl mx-auto">
              {score.newspaperSubhead}
            </p>

            {score.passed && challenge.difficulty.isBoss && (
              <p className="inline-flex items-center justify-center gap-1.5 pt-1 text-[13px] font-medium text-[#15803d]">
                <Check className="w-4 h-4" strokeWidth={1.5} />
                <span>Final boss cleared — Master forger certified</span>
              </p>
            )}
          </div>

          {/* 2-Column Editorial Spread */}
          <div className="grid lg:grid-cols-[1.05fr_1fr] gap-8 items-start">
            {/* Left: Interactive Before / After Slider inside .museum-frame */}
            <div className="space-y-3">
              <div className="museum-frame mx-auto max-w-[440px]">
                <div className="museum-frame-inner">
                  <div
                    ref={sliderBoxRef}
                    onPointerDown={handleSliderPointerDown}
                    onPointerMove={handleSliderPointerMove}
                    onPointerUp={handleSliderPointerUp}
                    onPointerCancel={handleSliderPointerUp}
                    role="slider"
                    tabIndex={0}
                    aria-label="Compare your restoration with the original painting"
                    aria-valuemin={2}
                    aria-valuemax={98}
                    aria-valuenow={Math.round(sliderPos)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') setSliderPos((p) => Math.max(2, p - 4));
                      if (e.key === 'ArrowRight') setSliderPos((p) => Math.min(98, p + 4));
                    }}
                    className="relative w-full overflow-hidden select-none touch-none cursor-ew-resize bg-[#1f1b16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
                    style={{
                      aspectRatio: `${challenge.painting.width} / ${challenge.painting.height}`,
                    }}
                  >
                    {/* Right layer: Original */}
                    <img
                      src={originalDataUrl}
                      alt={`Original ${challenge.painting.title}`}
                      draggable={false}
                      className="block w-full h-full object-cover pointer-events-none"
                    />

                    {/* Left clipped layer: Your restoration */}
                    <img
                      src={forgedDataUrl}
                      alt={`Your restoration of ${challenge.painting.title}`}
                      draggable={false}
                      className="absolute inset-0 block w-full h-full object-cover pointer-events-none"
                      style={{
                        clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                      }}
                    />

                    {/* Quiet Corner Labels */}
                    <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[4px] bg-[#1f1b16]/80 text-[#fdfbf7] font-sans text-[12px] leading-tight">
                      Your restoration
                    </span>
                    <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded-[4px] bg-[#1f1b16]/80 text-[#fdfbf7] font-sans text-[12px] leading-tight">
                      Original
                    </span>

                    {/* Clean Tactile Vertical Divider & Handle */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 w-[2px] bg-[#fdfbf7] shadow-[0_0_6px_rgba(31,27,22,0.45)]"
                      style={{ left: `${sliderPos}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#fdfbf7] border border-[#1f1b16]/20 shadow-md flex items-center justify-center text-[#1f1b16]">
                        <ArrowLeftRight className="w-4 h-4" strokeWidth={1.5} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-center text-[12px] text-[#7b7266]">
                Drag slider to compare your restoration with the original ({challenge.painting.title})
              </p>
            </div>

            {/* Right: Appraisal Block & Forensic Analysis */}
            <div className="space-y-4">
              {/* Appraisal Block */}
              <div className="bg-[#f7f4ee]/70 border border-[#1f1b16]/[0.08] rounded-lg p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <span className="block text-[12px] text-[#7b7266]">Appraisal</span>
                    <div className="font-serif font-normal text-[30px] leading-[1.15] text-[#1f1b16] break-words">
                      {score.appraisalText}
                    </div>
                    <p className="text-[14px] leading-[1.45] text-[#5e554a]">
                      {score.appraisalSubtext}
                    </p>
                  </div>

                  {/* Thin 2px SVG Accuracy Ring */}
                  <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="none"
                        stroke="#efe9df"
                        strokeWidth="2"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="none"
                        stroke={accentHex}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        className={`font-mono tabular-nums text-[20px] font-medium leading-none ${
                          score.passed ? 'text-[#15803d]' : 'text-[#8c1d2c]'
                        }`}
                      >
                        {score.overall}%
                      </span>
                      <span className="text-[11px] text-[#7b7266] mt-1">Match</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#1f1b16]/[0.08] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span className="font-medium text-[#1f1b16]">{score.verdictTitle}</span>
                  <span className="font-mono tabular-nums text-[#7b7266]">
                    {score.timeRemaining.toFixed(1)}s left · {score.peekCount} peek
                    {score.peekCount === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {/* Forensic Analysis: 3 Clean Horizontal Thin Bars */}
              <div className="bg-[#f7f4ee]/70 border border-[#1f1b16]/[0.08] rounded-lg p-5 space-y-4">
                <span className="block text-[12px] text-[#7b7266]">Forensic analysis</span>

                <div className="space-y-3.5">
                  {scoreBars.map((bar) => (
                    <div key={bar.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-[#1f1b16]">{bar.label}</span>
                        <span className="font-mono tabular-nums text-[#5e554a]">
                          {bar.value}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-[2px] bg-[#efe9df] overflow-hidden">
                        <div
                          className={`h-full rounded-[2px] transition-[width] duration-500 ${barFillClass}`}
                          style={{ width: `${Math.max(2, bar.value)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Inspector Notes (3 Aligned Hairline Cards) */}
          <section className="pt-6 border-t border-[#1f1b16]/[0.1] space-y-3">
            <span className="block text-[12px] text-[#7b7266]">Inspector notes</span>
            <div className="grid sm:grid-cols-3 gap-4">
              {quoteCards.map((card) => (
                <div
                  key={card.speaker}
                  className="bg-[#f7f4ee]/50 border border-[#1f1b16]/[0.08] rounded-lg p-4 flex flex-col justify-between gap-3"
                >
                  <p className="text-[14px] leading-[1.5] text-[#5e554a]">
                    “{card.quote}”
                  </p>
                  <div className="pt-2.5 border-t border-[#1f1b16]/[0.08] flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#1f1b16]">
                      {card.speaker}
                    </span>
                    <span className="text-[12px] text-[#7b7266] text-right">{card.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </article>

        {/* Quiet Sharing & Actions Panel */}
        <section className="bg-[#fdfbf7] border border-[#1f1b16]/[0.08] rounded-xl p-5 sm:p-6 space-y-5">
          {/* Top Row: Compact Monospace Scorecard + Copy / Download Actions */}
          <div className="grid md:grid-cols-[1fr_auto] gap-4 items-stretch">
            <div className="bg-[#f7f4ee] border border-[#1f1b16]/[0.08] rounded-lg p-4 font-mono tabular-nums text-[12px] text-[#1f1b16] whitespace-pre-wrap leading-relaxed">
              {shareText}
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col justify-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyScorecard}
                className="h-10 px-4 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.08] text-[#1f1b16] text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#15803d]" strokeWidth={1.5} />
                    <span>Copied to clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
                    <span>Copy scorecard</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadFrontPage}
                disabled={isExporting}
                className="h-10 px-4 rounded-lg bg-[#1f1b16] hover:bg-[#322c25] active:scale-[0.98] text-[#fdfbf7] text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <Download className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {isExporting ? 'Printing gazette...' : 'Download front page PNG'}
                </span>
              </button>
            </div>
          </div>

          {/* Bottom Row: Navigation & Progression */}
          <div className="pt-5 border-t border-[#1f1b16]/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onReplayCutscene();
                }}
                className="h-10 px-4 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.08] text-[#1f1b16] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <Film className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
                <span>Replay unveiling</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGoHome();
                }}
                className="h-10 px-4 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.08] text-[#1f1b16] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <Home className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
                <span>Gallery</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onPlayAgain}
                className="h-10 px-4 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.08] text-[#1f1b16] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <RotateCcw className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
                <span>Try again</span>
              </button>

              <button
                type="button"
                onClick={onNextPainting}
                className="h-10 px-4 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.08] text-[#1f1b16] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <span>Next painting</span>
                <ArrowRight className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
              </button>

              {score.passed && challenge.difficulty.level < 5 && onAdvanceLevel && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onAdvanceLevel();
                  }}
                  className="h-10 px-4 rounded-lg bg-[#8c1d2c] hover:bg-[#731724] active:scale-[0.98] text-[#fdfbf7] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfbf7]"
                >
                  <span>Advance to Level {challenge.difficulty.level + 1}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
