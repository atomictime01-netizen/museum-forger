import { DamageType, NormalizedPoint, PaintingSpec } from '../types';

const loadedImageCache = new Map<string, HTMLImageElement | null>();

export function loadPaintingImage(painting: PaintingSpec): Promise<HTMLImageElement | null> {
  if (loadedImageCache.has(painting.id)) {
    return Promise.resolve(loadedImageCache.get(painting.id) ?? null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImageCache.set(painting.id, img);
      resolve(img);
    };
    img.onerror = () => {
      loadedImageCache.set(painting.id, null);
      resolve(null);
    };
    img.src = painting.imageUrl;
  });
}

export function drawMasterpiece(
  ctx: CanvasRenderingContext2D,
  painting: PaintingSpec,
  img: HTMLImageElement | null
): void {
  const { width: w, height: h } = painting;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    return;
  }

  switch (painting.id) {
    case 'mona-lisa':
      drawFallbackMonaLisa(ctx, w, h);
      break;
    case 'the-scream':
      drawFallbackTheScream(ctx, w, h);
      break;
    case 'pearl-earring':
      drawFallbackPearlEarring(ctx, w, h);
      break;
    case 'starry-night':
      drawFallbackStarryNight(ctx, w, h);
      break;
    case 'american-gothic':
      drawFallbackAmericanGothic(ctx, w, h);
      break;
    case 'great-wave':
      drawFallbackGreatWave(ctx, w, h);
      break;
    case 'creation-of-adam':
      drawFallbackCreationOfAdam(ctx, w, h);
      break;
    case 'son-of-man':
      drawFallbackSonOfMan(ctx, w, h);
      break;
    default:
      drawFallbackMonaLisa(ctx, w, h);
  }

  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = '#2b1f14';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Appends a single tear subpath onto ctx WITHOUT calling beginPath() */
function appendTearSubpath(
  ctx: CanvasRenderingContext2D,
  polygon: NormalizedPoint[],
  w: number,
  h: number,
  damageType: DamageType
): void {
  if (polygon.length < 3) return;
  const pts = polygon.map((p) => ({ x: p.x * w, y: p.y * h }));

  if (damageType === 'coffee') {
    const cx = pts.reduce((acc, p) => acc + p.x, 0) / pts.length;
    const cy = pts.reduce((acc, p) => acc + p.y, 0) / pts.length;
    const avgR =
      pts.reduce((acc, p) => acc + Math.hypot(p.x - cx, p.y - cy), 0) / pts.length;
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 5) * 0.055 + Math.cos(a * 9) * 0.03;
      const x = cx + Math.cos(a) * avgR * wobble;
      const y = cy + Math.sin(a) * avgR * wobble;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    return;
  }

  if (damageType === 'bleach') {
    const last = pts[pts.length - 1];
    ctx.moveTo((last.x + pts[0].x) / 2, (last.y + pts[0].y) / 2);
    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
    }
    ctx.closePath();
    return;
  }

  const detailed: { x: number; y: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    detailed.push(a);
    const segs = 3;
    for (let s = 1; s < segs; s++) {
      const t = s / segs;
      const mx = a.x + (b.x - a.x) * t;
      const my = a.y + (b.y - a.y) * t;
      const nx = -(b.y - a.y);
      const ny = b.x - a.x;
      const len = Math.hypot(nx, ny) || 1;
      const jag = ((i * 7 + s * 13) % 2 === 0 ? 1 : -1) * (damageType === 'rip' ? 6.5 : 4);
      detailed.push({ x: mx + (nx / len) * jag, y: my + (ny / len) * jag });
    }
  }
  ctx.moveTo(detailed[0].x, detailed[0].y);
  for (let i = 1; i < detailed.length; i++) {
    ctx.lineTo(detailed[i].x, detailed[i].y);
  }
  ctx.closePath();
}

/** Builds a single tear path */
export function buildTearPath(
  ctx: CanvasRenderingContext2D,
  polygon: NormalizedPoint[],
  w: number,
  h: number,
  damageType: DamageType
): void {
  ctx.beginPath();
  appendTearSubpath(ctx, polygon, w, h, damageType);
}

/** Builds a combined clip/fill path containing ALL active damaged zones (1, 2, or 3 spots!) */
export function buildMultiTearPath(
  ctx: CanvasRenderingContext2D,
  polygons: NormalizedPoint[][],
  w: number,
  h: number,
  damageType: DamageType
): void {
  ctx.beginPath();
  for (const poly of polygons) {
    appendTearSubpath(ctx, poly, w, h, damageType);
  }
}

/** Paints exposed ruined damage inside one or multiple damaged regions */
export function drawDamageBase(
  ctx: CanvasRenderingContext2D,
  polygonsOrSingle: NormalizedPoint[] | NormalizedPoint[][],
  w: number,
  h: number,
  damageType: DamageType
): void {
  const polygons: NormalizedPoint[][] =
    Array.isArray(polygonsOrSingle[0])
      ? (polygonsOrSingle as NormalizedPoint[][])
      : [polygonsOrSingle as NormalizedPoint[]];

  for (const polygon of polygons) {
    ctx.save();
    buildTearPath(ctx, polygon, w, h, damageType);
    ctx.clip();

    const cx = (polygon.reduce((a, p) => a + p.x, 0) / polygon.length) * w;
    const cy = (polygon.reduce((a, p) => a + p.y, 0) / polygon.length) * h;

    if (damageType === 'rip') {
      ctx.fillStyle = '#EFE9DA';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(130, 112, 86, 0.16)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 5) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 5) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (damageType === 'bleach') {
      const grd = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.28);
      grd.addColorStop(0, '#FDFBF6');
      grd.addColorStop(0.75, '#F4EFE2');
      grd.addColorStop(1, '#E5DCC9');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    } else if (damageType === 'coffee') {
      ctx.fillStyle = '#C99B6B';
      ctx.fillRect(0, 0, w, h);
      const grd = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.22);
      grd.addColorStop(0, 'rgba(116, 68, 30, 0.45)');
      grd.addColorStop(0.78, 'rgba(92, 48, 18, 0.72)');
      grd.addColorStop(1, 'rgba(68, 32, 10, 0.92)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#F7E7B4';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1E1A18';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx - 22, cy - 14, 7, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 10, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();

    // Inner rim shadow/detail for each damaged spot
    ctx.save();
    buildTearPath(ctx, polygon, w, h, damageType);
    if (damageType === 'rip') {
      ctx.strokeStyle = 'rgba(248, 243, 232, 0.9)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(32, 20, 10, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (damageType === 'coffee') {
      ctx.strokeStyle = 'rgba(72, 34, 12, 0.85)';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    } else if (damageType === 'bleach') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(142, 27, 42, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Slaps emergency silver duct tape + panic sticky note over EVERY damaged zone */
export function drawEmergencyDuctTape(
  ctx: CanvasRenderingContext2D,
  polygonsOrSingle: NormalizedPoint[] | NormalizedPoint[][],
  w: number,
  h: number
): void {
  const polygons: NormalizedPoint[][] =
    Array.isArray(polygonsOrSingle[0])
      ? (polygonsOrSingle as NormalizedPoint[][])
      : [polygonsOrSingle as NormalizedPoint[]];

  polygons.forEach((polygon, idx) => {
    const cx = (polygon.reduce((a, p) => a + p.x, 0) / polygon.length) * w;
    const cy = (polygon.reduce((a, p) => a + p.y, 0) / polygon.length) * h;

    const drawStrip = (angle: number, length: number, thickness: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const grd = ctx.createLinearGradient(0, -thickness / 2, 0, thickness / 2);
      grd.addColorStop(0, '#AEB5BC');
      grd.addColorStop(0.35, '#D4DAE0');
      grd.addColorStop(0.55, '#B7BFC7');
      grd.addColorStop(1, '#8A929A');
      ctx.fillStyle = grd;
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillRect(-length / 2, -thickness / 2, length, thickness);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let x = -length / 2; x < length / 2; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, -thickness / 2);
        ctx.lineTo(x, thickness / 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const stripLen = Math.min(w, h) * (polygons.length > 1 ? 0.4 : 0.5);
    drawStrip(-0.45, stripLen, 42);
    drawStrip(0.48, stripLen, 42);

    if (idx === 0) {
      ctx.save();
      ctx.translate(cx, cy + 8);
      ctx.rotate(0.08);
      ctx.fillStyle = '#FDE047';
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.fillRect(-56, -42, 112, 84);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#1E1814';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RESTORATION', 0, -12);
      ctx.fillText('IN PROGRESS', 0, 5);
      ctx.font = 'italic 10px Georgia, serif';
      ctx.fillText('(DO NOT LOOK)', 0, 24);
      ctx.restore();
    }
  });
}

// ---------- Bespoke Painterly Fallback Generators ----------

function drawFallbackMonaLisa(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#6B827B');
  sky.addColorStop(0.5, '#8A9877');
  sky.addColorStop(1, '#585A3F');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#4B5744';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.36);
  ctx.quadraticCurveTo(w * 0.2, h * 0.24, w * 0.4, h * 0.36);
  ctx.quadraticCurveTo(w * 0.72, h * 0.22, w, h * 0.34);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  ctx.fillStyle = '#231A13';
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h);
  ctx.quadraticCurveTo(w * 0.16, h * 0.54, w * 0.34, h * 0.48);
  ctx.lineTo(w * 0.66, h * 0.48);
  ctx.quadraticCurveTo(w * 0.85, h * 0.56, w * 0.9, h);
  ctx.closePath();
  ctx.fill();

  const skin = ctx.createRadialGradient(w * 0.48, h * 0.28, 12, w * 0.48, h * 0.34, w * 0.24);
  skin.addColorStop(0, '#E4BC8C');
  skin.addColorStop(0.7, '#BE8F5E');
  skin.addColorStop(1, '#815734');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(w * 0.49, h * 0.51, w * 0.17, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.42, h * 0.38, w * 0.14, h * 0.14);

  ctx.fillStyle = '#25170E';
  ctx.beginPath();
  ctx.ellipse(w * 0.49, h * 0.31, w * 0.2, h * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(w * 0.48, h * 0.28, w * 0.125, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2B1B11';
  ctx.beginPath();
  ctx.ellipse(w * 0.43, h * 0.265, 9, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.525, h * 0.265, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5F3621';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.435, h * 0.345);
  ctx.quadraticCurveTo(w * 0.48, h * 0.362, w * 0.525, h * 0.343);
  ctx.stroke();
}

function drawFallbackTheScream(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.46);
  sky.addColorStop(0, '#B9391B');
  sky.addColorStop(0.35, '#DF6926');
  sky.addColorStop(0.7, '#F0B642');
  sky.addColorStop(1, '#4C6F8C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#23364D';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.38);
  ctx.bezierCurveTo(w * 0.35, h * 0.3, w * 0.65, h * 0.5, w, h * 0.36);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  ctx.fillStyle = '#8C5C34';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.lineTo(w * 0.68, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1B1E2B';
  ctx.beginPath();
  ctx.moveTo(w * 0.3, h);
  ctx.quadraticCurveTo(w * 0.34, h * 0.72, w * 0.48, h * 0.68);
  ctx.quadraticCurveTo(w * 0.64, h * 0.72, w * 0.68, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#DFC08A';
  ctx.beginPath();
  ctx.ellipse(w * 0.48, h * 0.55, w * 0.085, h * 0.105, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1A171A';
  ctx.beginPath();
  ctx.ellipse(w * 0.445, h * 0.52, 8, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.515, h * 0.52, 8, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.48, h * 0.6, 11, 20, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFallbackPearlEarring(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#141311';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#9D7A3B';
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h);
  ctx.quadraticCurveTo(w * 0.26, h * 0.62, w * 0.52, h * 0.62);
  ctx.quadraticCurveTo(w * 0.78, h * 0.66, w * 0.84, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D5AC42';
  ctx.beginPath();
  ctx.moveTo(w * 0.58, h * 0.34);
  ctx.quadraticCurveTo(w * 0.82, h * 0.48, w * 0.72, h * 0.68);
  ctx.lineTo(w * 0.54, h * 0.58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#265792';
  ctx.beginPath();
  ctx.ellipse(w * 0.53, h * 0.27, w * 0.21, h * 0.15, 0.25, 0, Math.PI * 2);
  ctx.fill();

  const faceGrd = ctx.createRadialGradient(w * 0.42, h * 0.4, 10, w * 0.46, h * 0.43, w * 0.2);
  faceGrd.addColorStop(0, '#F0CEB0');
  faceGrd.addColorStop(0.7, '#C4916E');
  faceGrd.addColorStop(1, '#684431');
  ctx.fillStyle = faceGrd;
  ctx.beginPath();
  ctx.ellipse(w * 0.45, h * 0.43, w * 0.135, h * 0.14, -0.08, 0, Math.PI * 2);
  ctx.fill();

  const pearl = ctx.createRadialGradient(w * 0.555, h * 0.51, 2, w * 0.56, h * 0.515, 13);
  pearl.addColorStop(0, '#FFFFFF');
  pearl.addColorStop(0.55, '#DCE0E3');
  pearl.addColorStop(1, '#585F66');
  ctx.fillStyle = pearl;
  ctx.beginPath();
  ctx.arc(w * 0.56, h * 0.515, 13, 0, Math.PI * 2);
  ctx.fill();
}

function drawFallbackStarryNight(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.78);
  sky.addColorStop(0, '#162A54');
  sky.addColorStop(0.55, '#2A518C');
  sky.addColorStop(1, '#6D99C2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(245, 200, 72, 0.32)';
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.23, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F7C948';
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.23, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#254A82';
  ctx.beginPath();
  ctx.arc(w * 0.79, h * 0.21, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#182A45';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.35, h * 0.6, w * 0.65, h * 0.72);
  ctx.quadraticCurveTo(w * 0.85, h * 0.64, w, h * 0.7);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  ctx.fillStyle = '#16211F';
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h);
  ctx.bezierCurveTo(w * 0.05, h * 0.62, w * 0.14, h * 0.34, w * 0.18, h * 0.14);
  ctx.bezierCurveTo(w * 0.24, h * 0.32, w * 0.28, h * 0.65, w * 0.24, h);
  ctx.closePath();
  ctx.fill();
}

function drawFallbackAmericanGothic(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#B8C9D4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#EAE4D6';
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.36);
  ctx.lineTo(w * 0.5, h * 0.06);
  ctx.lineTo(w * 0.84, h * 0.36);
  ctx.lineTo(w * 0.84, h);
  ctx.lineTo(w * 0.16, h);
  ctx.fill();

  ctx.fillStyle = '#23201E';
  ctx.fillRect(w * 0.05, h * 0.62, w * 0.44, h * 0.38);
  ctx.fillRect(w * 0.48, h * 0.58, w * 0.46, h * 0.42);

  ctx.fillStyle = '#DFB18E';
  ctx.beginPath();
  ctx.ellipse(w * 0.31, h * 0.47, w * 0.1, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#D29B78';
  ctx.beginPath();
  ctx.ellipse(w * 0.67, h * 0.43, w * 0.105, h * 0.125, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFallbackGreatWave(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#E8D6B9');
  sky.addColorStop(1, '#F5EBDA');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1E4673';
  ctx.beginPath();
  ctx.moveTo(w * 0.54, h * 0.72);
  ctx.lineTo(w * 0.68, h * 0.5);
  ctx.lineTo(w * 0.82, h * 0.72);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#193E6A';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.46);
  ctx.bezierCurveTo(w * 0.14, h * 0.12, w * 0.52, h * 0.08, w * 0.6, h * 0.34);
  ctx.bezierCurveTo(w * 0.44, h * 0.32, w * 0.34, h * 0.56, w * 0.52, h * 0.76);
  ctx.lineTo(w, h * 0.72);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawFallbackCreationOfAdam(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#DFD3BE');
  bg.addColorStop(1, '#CFC1A8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#6D7A5E';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.25, h * 0.55, w * 0.42, h);
  ctx.fill();

  ctx.fillStyle = '#8F5B58';
  ctx.beginPath();
  ctx.ellipse(w * 0.82, h * 0.44, w * 0.22, h * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#C99B74';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.15, h * 0.58);
  ctx.lineTo(w * 0.45, h * 0.45);
  ctx.moveTo(w * 0.82, h * 0.38);
  ctx.lineTo(w * 0.55, h * 0.43);
  ctx.stroke();
}

function drawFallbackSonOfMan(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#B8C4CC';
  ctx.fillRect(0, 0, w, h * 0.55);
  ctx.fillStyle = '#667E8F';
  ctx.fillRect(0, h * 0.55, w, h * 0.14);
  ctx.fillStyle = '#8E8B82';
  ctx.fillRect(0, h * 0.69, w, h * 0.31);

  ctx.fillStyle = '#1D1D1E';
  ctx.beginPath();
  ctx.moveTo(w * 0.22, h);
  ctx.lineTo(w * 0.28, h * 0.48);
  ctx.lineTo(w * 0.72, h * 0.48);
  ctx.lineTo(w * 0.78, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F0EEE8';
  ctx.beginPath();
  ctx.moveTo(w * 0.44, h * 0.48);
  ctx.lineTo(w * 0.5, h * 0.62);
  ctx.lineTo(w * 0.56, h * 0.48);
  ctx.fill();
  ctx.fillStyle = '#B72926';
  ctx.fillRect(w * 0.485, h * 0.5, w * 0.03, h * 0.22);

  ctx.fillStyle = '#DFB799';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.34, w * 0.11, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#181818';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.24, w * 0.16, h * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.24, w * 0.115, Math.PI, Math.PI * 2);
  ctx.fill();

  const apple = ctx.createRadialGradient(w * 0.47, h * 0.32, 6, w * 0.5, h * 0.35, 58);
  apple.addColorStop(0, '#B0DB67');
  apple.addColorStop(0.65, '#6EA43E');
  apple.addColorStop(1, '#3A6320');
  ctx.fillStyle = apple;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.355, 50, 0, Math.PI * 2);
  ctx.fill();
}
