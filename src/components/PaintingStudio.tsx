import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Blend,
  Brush,
  Check,
  Eraser,
  Eye,
  Pipette,
  Undo2,
} from 'lucide-react';
import { DailyChallenge, ToolType } from '../types';
import {
  buildMultiTearPath,
  drawDamageBase,
  drawEmergencyDuctTape,
} from '../utils/paintingRenderer';
import { sound } from '../utils/sound';
import { getDamageLabel } from '../data/paintings';

export interface PaintingStudioProps {
  challenge: DailyChallenge;
  originalCanvas: HTMLCanvasElement;
  timeLimit: number;
  onFinish: (result: {
    forgedCanvas: HTMLCanvasElement;
    paintLayerCanvas: HTMLCanvasElement;
    forgedDataUrl: string;
    usedDuctTape: boolean;
    peekCount: number;
    timeRemaining: number;
  }) => void;
  onExit: () => void;
}

const BRUSH_SIZES = [
  { label: 'XS', size: 3 },
  { label: 'S', size: 7 },
  { label: 'M', size: 15 },
  { label: 'L', size: 28 },
  { label: 'XL', size: 44 },
] as const;

const MAX_UNDO_STEPS = 25;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 30, g: 24, b: 20 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export const PaintingStudio: React.FC<PaintingStudioProps> = ({
  challenge,
  originalCanvas,
  timeLimit,
  onFinish,
  onExit,
}) => {
  const { painting, tearPolygons, damageType, difficulty } = challenge;
  const w = painting.width;
  const h = painting.height;

  // Refs for layered offscreen & display canvases
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseDamagedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintLayerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Drawing & history refs
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const finishedRef = useRef<boolean>(false);

  // Live timer & peek refs (avoids stale closures on auto-finish)
  const timeRemainingRef = useRef<number>(timeLimit);
  const peekCountRef = useRef<number>(0);
  const lastTickSecRef = useRef<number>(Math.ceil(timeLimit) + 1);
  const peekTimeoutRef = useRef<number | null>(null);
  const ductTapeTimeoutRef = useRef<number | null>(null);

  // UI state
  const [tool, setTool] = useState<ToolType>('brush');
  const [selectedColor, setSelectedColor] = useState<string>(
    painting.palette[0] || '#D7AF7E'
  );
  const [customColor, setCustomColor] = useState<string | null>(null);
  const [brushSize, setBrushSize] = useState<number>(15);
  const [undoCount, setUndoCount] = useState<number>(0);
  const [timeRemaining, setTimeRemaining] = useState<number>(timeLimit);
  const [peekCount, setPeekCount] = useState<number>(0);
  const [isPeeking, setIsPeeking] = useState<boolean>(false);
  const [tapeSlapped, setTapeSlapped] = useState<boolean>(false);
  const [hoverPos, setHoverPos] = useState<{ xPct: number; yPct: number } | null>(null);

  const originalDataUrl = useMemo(
    () => originalCanvas.toDataURL('image/png'),
    [originalCanvas]
  );

  // Composite baseDamagedCanvas + paintLayerCanvas onto displayCanvas
  const compositeDisplay = useCallback(() => {
    const display = displayCanvasRef.current;
    const base = baseDamagedCanvasRef.current;
    const paint = paintLayerCanvasRef.current;
    if (!display || !base || !paint) return;

    const ctx = display.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(base, 0, 0);
    ctx.drawImage(paint, 0, 0);
  }, [w, h]);

  // Initialize offscreen canvases when challenge/originalCanvas mounts or changes
  useEffect(() => {
    const base = document.createElement('canvas');
    base.width = w;
    base.height = h;
    const bctx = base.getContext('2d');
    if (bctx) {
      bctx.drawImage(originalCanvas, 0, 0, w, h);
      drawDamageBase(bctx, tearPolygons, w, h, damageType);
    }
    baseDamagedCanvasRef.current = base;

    const paint = document.createElement('canvas');
    paint.width = w;
    paint.height = h;
    paintLayerCanvasRef.current = paint;

    undoStackRef.current = [];
    setUndoCount(0);
    finishedRef.current = false;
    timeRemainingRef.current = timeLimit;
    setTimeRemaining(timeLimit);
    peekCountRef.current = 0;
    setPeekCount(0);
    lastTickSecRef.current = Math.ceil(timeLimit) + 1;

    compositeDisplay();
  }, [challenge, originalCanvas, w, h, tearPolygons, damageType, timeLimit, compositeDisplay]);

  // Finalize normal or timeout submission
  const finalizeFinish = useCallback(
    (usedDuctTape: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const base = baseDamagedCanvasRef.current;
      const paint = paintLayerCanvasRef.current;
      if (!base || !paint) return;

      const forgedCanvas = document.createElement('canvas');
      forgedCanvas.width = w;
      forgedCanvas.height = h;
      const fctx = forgedCanvas.getContext('2d');
      if (fctx) {
        fctx.drawImage(base, 0, 0);
        fctx.drawImage(paint, 0, 0);
        if (usedDuctTape) {
          drawEmergencyDuctTape(fctx, tearPolygons, w, h);
        }
      }

      onFinish({
        forgedCanvas,
        paintLayerCanvas: paint,
        forgedDataUrl: forgedCanvas.toDataURL('image/png'),
        usedDuctTape,
        peekCount: peekCountRef.current,
        timeRemaining: Math.max(0, Number(timeRemainingRef.current.toFixed(1))),
      });
    },
    [w, h, tearPolygons, onFinish]
  );

  // Smooth panic countdown timer using requestAnimationFrame
  useEffect(() => {
    let rafId = 0;
    let prevTime = performance.now();

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.25, (now - prevTime) / 1000);
      prevTime = now;

      const next = Math.max(0, timeRemainingRef.current - dt);
      timeRemainingRef.current = next;
      setTimeRemaining(next);

      const ceilSec = Math.ceil(next);
      if (ceilSec <= 15 && ceilSec >= 1 && ceilSec !== lastTickSecRef.current) {
        lastTickSecRef.current = ceilSec;
        sound.playTick(ceilSec <= 10);
      }

      if (next <= 0) {
        finalizeFinish(false);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [finalizeFinish]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (peekTimeoutRef.current !== null) window.clearTimeout(peekTimeoutRef.current);
      if (ductTapeTimeoutRef.current !== null) window.clearTimeout(ductTapeTimeoutRef.current);
    };
  }, []);

  // Push Undo snapshot
  const pushUndoSnapshot = useCallback(() => {
    const paint = paintLayerCanvasRef.current;
    if (!paint) return;
    const pctx = paint.getContext('2d');
    if (!pctx) return;

    const snap = pctx.getImageData(0, 0, w, h);
    const stack = undoStackRef.current;
    if (stack.length >= MAX_UNDO_STEPS) {
      stack.shift();
    }
    stack.push(snap);
    setUndoCount(stack.length);
  }, [w, h]);

  // Undo handler
  const handleUndo = useCallback(() => {
    if (finishedRef.current) return;
    const stack = undoStackRef.current;
    const paint = paintLayerCanvasRef.current;
    if (!stack.length || !paint) return;
    const pctx = paint.getContext('2d');
    if (!pctx) return;

    const prev = stack.pop()!;
    pctx.putImageData(prev, 0, 0);
    setUndoCount(stack.length);
    compositeDisplay();
    sound.playClick();
  }, [compositeDisplay]);

  // Keyboard shortcuts (Ctrl/Cmd+Z undo + quick tool switching)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finishedRef.current) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'b') setTool('brush');
      else if (key === 's') setTool('blend');
      else if (key === 'i') setTool('eyedropper');
      else if (key === 'e') setTool('eraser');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  // Map pointer event to exact canvas coordinates via getBoundingClientRect()
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * w;
    const y = ((e.clientY - rect.top) / rect.height) * h;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    return { x, y, xPct, yPct };
  };

  // Paint a stroke segment strictly clipped inside buildMultiTearPath
  const drawStrokeSegment = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const paint = paintLayerCanvasRef.current;
      if (!paint) return;
      const pctx = paint.getContext('2d');
      if (!pctx) return;

      pctx.save();
      buildMultiTearPath(pctx, tearPolygons, w, h, damageType);
      pctx.clip();

      if (tool === 'eraser') {
        pctx.globalCompositeOperation = 'destination-out';
        pctx.strokeStyle = 'rgba(0, 0, 0, 1)';
        pctx.fillStyle = 'rgba(0, 0, 0, 1)';
        pctx.lineWidth = brushSize;
        pctx.lineCap = 'round';
        pctx.lineJoin = 'round';

        const dist = Math.hypot(to.x - from.x, to.y - from.y);
        if (dist < 0.5) {
          pctx.beginPath();
          pctx.arc(to.x, to.y, brushSize / 2, 0, Math.PI * 2);
          pctx.fill();
        } else {
          pctx.beginPath();
          pctx.moveTo(from.x, from.y);
          pctx.lineTo(to.x, to.y);
          pctx.stroke();
        }
      } else if (tool === 'blend') {
        const { r, g, b } = hexToRgb(selectedColor);
        const radius = brushSize * 0.65;
        const dist = Math.hypot(to.x - from.x, to.y - from.y);
        const step = Math.max(2, brushSize * 0.25);
        const steps = Math.max(1, Math.ceil(dist / step));

        pctx.globalAlpha = 0.22;
        for (let i = 0; i <= steps; i++) {
          const t = steps === 0 ? 0 : i / steps;
          const cx = from.x + (to.x - from.x) * t;
          const cy = from.y + (to.y - from.y) * t;
          const grd = pctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
          grd.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
          grd.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.48)`);
          grd.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          pctx.fillStyle = grd;
          pctx.beginPath();
          pctx.arc(cx, cy, radius, 0, Math.PI * 2);
          pctx.fill();
        }
      } else {
        // 'brush': smooth painterly round stroke with subtle organic bristle softness
        const { r, g, b } = hexToRgb(selectedColor);
        const radius = brushSize / 2;
        const dist = Math.hypot(to.x - from.x, to.y - from.y);
        const step = Math.max(1.2, brushSize * 0.16);
        const steps = Math.max(1, Math.ceil(dist / step));

        for (let i = 0; i <= steps; i++) {
          const t = steps === 0 ? 0 : i / steps;
          const cx = from.x + (to.x - from.x) * t;
          const cy = from.y + (to.y - from.y) * t;
          const grd = pctx.createRadialGradient(cx, cy, radius * 0.45, cx, cy, radius);
          grd.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.96)`);
          grd.addColorStop(0.76, `rgba(${r}, ${g}, ${b}, 0.88)`);
          grd.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          pctx.fillStyle = grd;
          pctx.beginPath();
          pctx.arc(cx, cy, radius, 0, Math.PI * 2);
          pctx.fill();
        }
      }

      pctx.restore();
      compositeDisplay();
    },
    [tearPolygons, w, h, damageType, tool, brushSize, selectedColor, compositeDisplay]
  );

  // Sample exact hex pixel from anywhere on the canvas (intact painting or painted hole)
  const sampleColorAt = useCallback(
    (x: number, y: number) => {
      const display = displayCanvasRef.current;
      if (!display) return;
      const dctx = display.getContext('2d');
      if (!dctx) return;

      const px = Math.max(0, Math.min(w - 1, Math.floor(x)));
      const py = Math.max(0, Math.min(h - 1, Math.floor(y)));
      const pixel = dctx.getImageData(px, py, 1, 1).data;
      const hex = rgbToHex(pixel[0], pixel[1], pixel[2]);

      setSelectedColor(hex);
      const inPalette = painting.palette.some((c) => c.toUpperCase() === hex);
      if (!inPalette) {
        setCustomColor(hex);
      }
      setTool('brush');
      sound.playClick();
    },
    [w, h, painting.palette]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (finishedRef.current || tapeSlapped) return;
    e.preventDefault();

    const pt = getCanvasPoint(e);
    setHoverPos({ xPct: pt.xPct, yPct: pt.yPct });

    if (tool === 'eyedropper') {
      sampleColorAt(pt.x, pt.y);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    pushUndoSnapshot();
    isDrawingRef.current = true;
    lastPointRef.current = { x: pt.x, y: pt.y };
    drawStrokeSegment({ x: pt.x, y: pt.y }, { x: pt.x, y: pt.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    setHoverPos({ xPct: pt.xPct, yPct: pt.yPct });

    if (!isDrawingRef.current || finishedRef.current || tapeSlapped) return;
    const prev = lastPointRef.current ?? { x: pt.x, y: pt.y };
    drawStrokeSegment(prev, { x: pt.x, y: pt.y });
    lastPointRef.current = { x: pt.x, y: pt.y };
  };

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerLeave = () => {
    setHoverPos(null);
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
    }
  };

  // Panic Peek (-5s cost, shows vintage Museum Postcard for 1.5s)
  const handlePeek = () => {
    if (finishedRef.current || timeRemainingRef.current <= 6 || isPeeking) return;
    sound.playClick();

    const nextTime = Math.max(1, timeRemainingRef.current - 5);
    timeRemainingRef.current = nextTime;
    setTimeRemaining(nextTime);

    const nextCount = peekCountRef.current + 1;
    peekCountRef.current = nextCount;
    setPeekCount(nextCount);

    setIsPeeking(true);
    if (peekTimeoutRef.current !== null) window.clearTimeout(peekTimeoutRef.current);
    peekTimeoutRef.current = window.setTimeout(() => {
      setIsPeeking(false);
    }, 1500);
  };

  // Emergency Duct Tape panic button
  const handleEmergencyDuctTape = () => {
    if (finishedRef.current || tapeSlapped) return;
    finishedRef.current = true;
    setTapeSlapped(true);
    sound.playDuctTape();

    const base = baseDamagedCanvasRef.current;
    const paint = paintLayerCanvasRef.current;
    const display = displayCanvasRef.current;
    if (!base || !paint) return;

    const forgedCanvas = document.createElement('canvas');
    forgedCanvas.width = w;
    forgedCanvas.height = h;
    const fctx = forgedCanvas.getContext('2d');
    if (fctx) {
      fctx.drawImage(base, 0, 0);
      fctx.drawImage(paint, 0, 0);
      drawEmergencyDuctTape(fctx, tearPolygons, w, h);
    }

    // Slap onto visible canvas immediately so player sees it happen
    if (display) {
      const dctx = display.getContext('2d');
      if (dctx) {
        dctx.clearRect(0, 0, w, h);
        dctx.drawImage(forgedCanvas, 0, 0);
      }
    }

    const snapTime = Math.max(0, Number(timeRemainingRef.current.toFixed(1)));
    const snapPeeks = peekCountRef.current;
    const forgedDataUrl = forgedCanvas.toDataURL('image/png');

    ductTapeTimeoutRef.current = window.setTimeout(() => {
      onFinish({
        forgedCanvas,
        paintLayerCanvas: paint,
        forgedDataUrl,
        usedDuctTape: true,
        peekCount: snapPeeks,
        timeRemaining: snapTime,
      });
    }, 350);
  };

  const handleDoneEarly = () => {
    if (finishedRef.current || tapeSlapped) return;
    sound.playClick();
    finalizeFinish(false);
  };

  const isUrgent = timeRemaining <= 10;
  const canPeek = !isPeeking && timeRemaining > 6 && !tapeSlapped;

  const toolsList: {
    id: ToolType;
    label: string;
    keycap: string;
    hint: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'brush',
      label: 'Brush',
      keycap: 'B',
      hint: 'Paint inside damaged zones (B)',
      icon: <Brush className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />,
    },
    {
      id: 'blend',
      label: 'Blend',
      keycap: 'S',
      hint: 'Soft glaze along edges (S)',
      icon: <Blend className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />,
    },
    {
      id: 'eyedropper',
      label: 'Sample',
      keycap: 'I',
      hint: 'Pick color from canvas (I)',
      icon: <Pipette className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />,
    },
    {
      id: 'eraser',
      label: 'Eraser',
      keycap: 'E',
      hint: 'Remove applied paint (E)',
      icon: <Eraser className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />,
    },
  ];

  const cursorRadiusPct =
    tool === 'blend' ? ((brushSize * 0.65) / w) * 100 : (brushSize / 2 / w) * 100;

  const spotsCount = tearPolygons.length;
  const spotsLabel = `${spotsCount} ${spotsCount === 1 ? 'spot' : 'spots'}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f4ee] text-[#1f1b16] select-none">
      {/* Quiet Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1f1b16]/[0.08] bg-[#f7f4ee]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[56px] py-2 sm:py-0 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Exit, Painting Title, Mono Meta */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onExit();
              }}
              className="h-9 px-3 rounded-lg bg-[#fdfbf7] hover:bg-[#efe9df] border border-[#1f1b16]/[0.1] text-[#5e554a] hover:text-[#1f1b16] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] shrink-0"
              title="Return to gallery"
              aria-label="Exit to gallery"
            >
              <ArrowLeft className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
              <span>Exit</span>
            </button>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
              <h1 className="font-serif font-medium text-[18px] leading-tight text-[#1f1b16] truncate">
                {painting.title}
              </h1>
              <span className="font-mono text-[12px] tabular-nums text-[#7b7266] truncate">
                Level {difficulty.level} · {spotsLabel} · {getDamageLabel(damageType)}
              </span>
              {difficulty.isBoss && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#8c1d2c]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8c1d2c]" />
                  <span>Boss</span>
                </span>
              )}
            </div>
          </div>

          {/* Right: Tabular Timer, Peek (-5s), Finish shift */}
          <div className="flex items-center gap-2 ml-auto">
            <div
              className="h-9 px-3 rounded-lg bg-[#fdfbf7] border border-[#1f1b16]/[0.08] inline-flex items-center"
              aria-label={`${timeRemaining.toFixed(1)} seconds remaining`}
            >
              <span
                className={`font-mono text-[15px] font-medium tabular-nums transition-colors duration-150 ${
                  isUrgent ? 'text-[#8c1d2c]' : 'text-[#1f1b16]'
                }`}
              >
                {timeRemaining.toFixed(1)}s
              </span>
            </div>

            <button
              type="button"
              onClick={handlePeek}
              disabled={!canPeek}
              title={
                peekCount > 0
                  ? `Reference postcard (-5s, used ${peekCount} ${peekCount === 1 ? 'time' : 'times'})`
                  : 'View reference postcard for 1.5s (-5s)'
              }
              className="h-9 px-3 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] border border-[#1f1b16]/[0.1] text-[#1f1b16] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
            >
              <Eye className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
              <span>Peek (-5s)</span>
            </button>

            <button
              type="button"
              onClick={handleDoneEarly}
              disabled={tapeSlapped}
              className="h-9 px-4 rounded-lg bg-[#1f1b16] hover:bg-[#322c25] active:scale-[0.98] text-[#fdfbf7] text-[13px] font-medium inline-flex items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-[background-color,transform] duration-150 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f4ee]"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>Finish shift</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Stage */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col items-center justify-between gap-5">
        {/* Center Stage: Framed Canvas */}
        <div className="w-full flex-1 flex flex-col items-center justify-center">
          {isUrgent && (
            <p className="mb-2.5 font-mono text-[12px] tabular-nums text-[#8c1d2c]">
              Doors opening in {Math.ceil(timeRemaining)}s
            </p>
          )}

          <div className="relative flex flex-col items-center w-full">
            <div
              className="museum-frame mx-auto"
              style={{
                width: `min(100%, ${w + 32}px, calc(52vh * ${w / h} + 32px))`,
              }}
            >
              <div className="museum-frame-inner">
                <div
                  className="relative w-full overflow-hidden bg-[#1f1b16]"
                  style={{ aspectRatio: `${w} / ${h}` }}
                >
                  <canvas
                    ref={displayCanvasRef}
                    width={w}
                    height={h}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={stopDrawing}
                    onPointerCancel={stopDrawing}
                    onPointerLeave={handlePointerLeave}
                    className={`block w-full h-full touch-none select-none ${
                      tool === 'eyedropper' ? 'cursor-crosshair' : 'cursor-none'
                    }`}
                  />

                  {/* Brush / Eyedropper Ring Overlay */}
                  {hoverPos && !tapeSlapped && (
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      style={{
                        left: `${hoverPos.xPct}%`,
                        top: `${hoverPos.yPct}%`,
                        width:
                          tool === 'eyedropper'
                            ? '20px'
                            : `${Math.max(1.6, cursorRadiusPct * 2)}%`,
                        aspectRatio: '1 / 1',
                      }}
                    >
                      {tool === 'eyedropper' ? (
                        <div className="w-full h-full rounded-full border-2 border-white shadow-[0_0_0_1.5px_#1f1b16] flex items-center justify-center">
                          <div className="w-1 h-1 rounded-full bg-white shadow-[0_0_0_1px_#1f1b16]" />
                        </div>
                      ) : (
                        <div
                          className="w-full h-full rounded-full border-2 border-white/95 shadow-[0_0_0_1.5px_rgba(31,27,22,0.85)]"
                          style={{
                            backgroundColor:
                              tool === 'eraser'
                                ? 'rgba(255,255,255,0.2)'
                                : tool === 'blend'
                                  ? `${selectedColor}38`
                                  : `${selectedColor}44`,
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <p className="mt-2.5 font-mono text-[12px] text-[#7b7266] text-center">
              {painting.artist}, {painting.year} · Restore {painting.damageSpotLabel}
            </p>

            {/* Floating Archival Postcard (Panic Peek) */}
            {isPeeking && (
              <div className="pointer-events-none absolute top-2 right-0 sm:right-6 z-40 w-44 sm:w-52 bg-[#fdfbf7] p-2.5 rounded-xl border border-[#1f1b16]/[0.14] shadow-[0_14px_32px_-8px_rgba(31,27,22,0.22)]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[11px] text-[#7b7266]">Reference print</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#7b7266]">
                    {painting.year}
                  </span>
                </div>
                <div className="rounded-md overflow-hidden border border-[#1f1b16]/[0.12] bg-[#1f1b16]">
                  <img
                    src={originalDataUrl}
                    alt={`Reference postcard of ${painting.title}`}
                    className="w-full h-auto block"
                    style={{ filter: 'sepia(0.22) blur(0.4px) contrast(0.97)' }}
                  />
                </div>
                <p className="mt-1.5 text-[12px] text-[#5e554a] leading-tight truncate">
                  {painting.title} · {painting.museum}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Tactile Workbench Dock */}
        <section
          aria-label="Restoration workbench"
          className="w-full max-w-5xl mx-auto bg-[#fdfbf7] border border-[#1f1b16]/[0.08] rounded-xl p-4 space-y-4"
        >
          {/* Top Row: Tools + Brush Size */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Tool Buttons + Undo */}
            <div className="flex flex-wrap items-center gap-1.5">
              {toolsList.map((item) => {
                const active = tool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setTool(item.id);
                    }}
                    title={item.hint}
                    className={`h-9 px-2.5 rounded-lg border text-[13px] font-medium inline-flex items-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] ${
                      active
                        ? 'bg-[#efe9df] border-[#8c1d2c] text-[#1f1b16]'
                        : 'bg-[#fdfbf7] border-[#1f1b16]/[0.1] text-[#5e554a] hover:bg-[#efe9df]/60 hover:text-[#1f1b16]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    <kbd className="keycap">{item.keycap}</kbd>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleUndo}
                disabled={undoCount === 0 || tapeSlapped}
                title="Undo last stroke (Ctrl Z)"
                className="h-9 px-2.5 rounded-lg border border-[#1f1b16]/[0.1] bg-[#fdfbf7] hover:bg-[#efe9df]/60 text-[#5e554a] hover:text-[#1f1b16] text-[13px] font-medium inline-flex items-center gap-2 transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <Undo2 className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
                <span>Undo</span>
                {undoCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-[#7b7266]">
                    {undoCount}
                  </span>
                )}
                <kbd className="keycap">Ctrl Z</kbd>
              </button>
            </div>

            {/* Brush Size Segmented Control */}
            <div className="flex items-center gap-2.5 self-start md:self-auto">
              <div
                className="inline-flex items-center gap-1 rounded-lg p-1 bg-[#efe9df] border border-[#1f1b16]/[0.08]"
                role="group"
                aria-label="Brush size"
              >
                {BRUSH_SIZES.map((preset) => {
                  const active = brushSize === preset.size;
                  const dotPx = Math.max(3, Math.min(14, Math.round(preset.size * 0.35)));
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setBrushSize(preset.size);
                      }}
                      title={`${preset.size}px brush`}
                      className={`h-7 px-2.5 rounded-md font-mono text-[12px] tabular-nums inline-flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] ${
                        active
                          ? 'bg-[#fdfbf7] text-[#1f1b16] font-medium shadow-[0_1px_2px_rgba(31,27,22,0.08)]'
                          : 'text-[#5e554a] hover:text-[#1f1b16]'
                      }`}
                    >
                      <span
                        className="rounded-full shrink-0"
                        style={{
                          width: `${dotPx}px`,
                          height: `${dotPx}px`,
                          backgroundColor: active ? '#8c1d2c' : '#5e554a',
                        }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[12px] tabular-nums text-[#7b7266] w-9 text-right">
                {brushSize}px
              </span>
            </div>
          </div>

          {/* Bottom Row: Curated Pigments + Divider + Emergency Duct Tape */}
          <div className="pt-3 border-t border-[#1f1b16]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* 8 Curated Pigment Swatches + Optional Sampled Swatch */}
            <div className="flex flex-wrap items-center gap-2.5">
              {painting.palette.map((hex) => {
                const isSelected =
                  selectedColor.toUpperCase() === hex.toUpperCase() && tool !== 'eraser';
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedColor(hex);
                      if (tool === 'eraser' || tool === 'eyedropper') {
                        setTool('brush');
                      }
                    }}
                    aria-label={`Select pigment ${hex}`}
                    title={hex}
                    className={`w-8 h-8 rounded-full transition-[transform,box-shadow] duration-150 focus-visible:outline-none ${
                      isSelected
                        ? 'ring-2 ring-[#8c1d2c] ring-offset-2 ring-offset-[#fdfbf7] scale-105'
                        : 'ring-1 ring-[#1f1b16]/[0.18] hover:scale-105'
                    }`}
                    style={{
                      background: `radial-gradient(circle at 32% 30%, rgba(255,255,255,0.4) 0%, transparent 45%), ${hex}`,
                    }}
                  />
                );
              })}

              {customColor && (
                <>
                  <span className="h-5 w-px bg-[#1f1b16]/[0.1] mx-0.5" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedColor(customColor);
                      if (tool === 'eraser' || tool === 'eyedropper') setTool('brush');
                    }}
                    aria-label={`Select sampled pigment ${customColor}`}
                    title={`Sampled pigment ${customColor}`}
                    className={`h-8 pl-1.5 pr-2.5 rounded-full border inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c] ${
                      selectedColor.toUpperCase() === customColor.toUpperCase() &&
                      tool !== 'eraser'
                        ? 'bg-[#efe9df] border-[#8c1d2c] text-[#1f1b16]'
                        : 'bg-[#fdfbf7] border-[#1f1b16]/[0.12] text-[#5e554a] hover:bg-[#efe9df]/60'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-[#1f1b16]/[0.18]"
                      style={{ backgroundColor: customColor }}
                    />
                    <span>{customColor}</span>
                  </button>
                </>
              )}

              <span className="ml-1 font-mono text-[12px] tabular-nums text-[#7b7266]">
                {selectedColor.toUpperCase()}
              </span>
            </div>

            {/* Quiet Divider + Emergency Duct Tape */}
            <div className="flex items-center gap-3 sm:pl-4 sm:border-l sm:border-[#1f1b16]/[0.08] shrink-0">
              <button
                type="button"
                onClick={handleEmergencyDuctTape}
                disabled={tapeSlapped}
                className="h-9 px-3.5 rounded-lg bg-[#efe9df] hover:bg-[#e6dfd3] active:scale-[0.98] border border-[#1f1b16]/[0.12] text-[#5e554a] hover:text-[#1f1b16] text-[13px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8c1d2c]"
              >
                <AlertTriangle className="w-4 h-4 text-[#5e554a]" strokeWidth={1.5} />
                <span>Emergency duct tape</span>
              </button>
            </div>
          </div>

          {/* Level 5 Calm Mono Hint */}
          {difficulty.level === 5 && (
            <p className="pt-3 border-t border-[#1f1b16]/[0.08] font-mono text-[12px] text-[#7b7266]">
              Forensic UV inspection: use Sample, Blend, and XS brush for clean seams
            </p>
          )}
        </section>
      </main>
    </div>
  );
};
