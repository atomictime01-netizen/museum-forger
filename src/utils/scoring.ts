import { DailyChallenge, DifficultyConfig, ScoreBreakdown, VerdictTier } from '../types';
import { buildMultiTearPath, buildTearPath } from './paintingRenderer';

interface EvaluateParams {
  challenge: DailyChallenge;
  originalCanvas: HTMLCanvasElement;
  forgedCanvas: HTMLCanvasElement;
  paintLayerCanvas: HTMLCanvasElement;
  usedDuctTape: boolean;
  peekCount: number;
  timeRemaining: number;
  timeLimit: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

/**
 * Evaluates the player's restoration strictly inside ALL active damaged zones,
 * balanced smoothly by difficulty level strictness so Level 1 is welcoming and
 * Level 5 (Final Boss) rewards thoughtful multi-brush refinement in 75 seconds.
 */
export function evaluateForgery({
  challenge,
  originalCanvas,
  forgedCanvas,
  paintLayerCanvas,
  usedDuctTape,
  peekCount,
  timeRemaining,
  timeLimit,
}: EvaluateParams): ScoreBreakdown {
  const { painting, tearPolygons, damageType, difficulty } = challenge;
  const w = painting.width;
  const h = painting.height;

  // Combined pixel mask across all damaged spots (1, 2, or 3 spots!)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mctx = maskCanvas.getContext('2d')!;
  buildMultiTearPath(mctx, tearPolygons, w, h, damageType);
  mctx.fillStyle = '#ffffff';
  mctx.fill();

  // Combined seam ring mask
  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = w;
  ringCanvas.height = h;
  const rctx = ringCanvas.getContext('2d')!;
  buildMultiTearPath(rctx, tearPolygons, w, h, damageType);
  rctx.strokeStyle = '#ffffff';
  rctx.lineWidth = 10;
  rctx.stroke();

  const origData = originalCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const forgedData = forgedCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const paintData = paintLayerCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const maskData = mctx.getImageData(0, 0, w, h).data;
  const ringData = rctx.getImageData(0, 0, w, h).data;

  let maskPixels = 0;
  let paintedPixels = 0;
  let totalColorDist = 0;
  let ringPixels = 0;
  let ringColorDist = 0;

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      if (maskData[idx + 3] > 128) {
        maskPixels++;
        if (paintData[idx + 3] > 28) {
          paintedPixels++;
        }

        const dr = origData[idx] - forgedData[idx];
        const dg = origData[idx + 1] - forgedData[idx + 1];
        const db = origData[idx + 2] - forgedData[idx + 2];
        const rMean = (origData[idx] + forgedData[idx]) * 0.5;
        const dist = Math.sqrt(
          (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
        );
        totalColorDist += dist;

        if (ringData[idx + 3] > 128) {
          ringPixels++;
          ringColorDist += dist;
        }
      }
    }
  }

  const coverage = maskPixels > 0 ? paintedPixels / maskPixels : 0;

  // Check per-spot coverage so leaving an entire second/third coffee spill untouched hurts fairly
  let minSpotCoverage = 1;
  if (tearPolygons.length > 1) {
    for (const poly of tearPolygons) {
      const spCanvas = document.createElement('canvas');
      spCanvas.width = w;
      spCanvas.height = h;
      const spCtx = spCanvas.getContext('2d')!;
      buildTearPath(spCtx, poly, w, h, damageType);
      spCtx.fillStyle = '#ffffff';
      spCtx.fill();
      const spData = spCtx.getImageData(0, 0, w, h).data;
      let spTotal = 0;
      let spPainted = 0;
      for (let y = 0; y < h; y += 4) {
        for (let x = 0; x < w; x += 4) {
          const idx = (y * w + x) * 4;
          if (spData[idx + 3] > 128) {
            spTotal++;
            if (paintData[idx + 3] > 28) spPainted++;
          }
        }
      }
      if (spTotal > 0) {
        minSpotCoverage = Math.min(minSpotCoverage, spPainted / spTotal);
      }
    }
  }

  // Strictness curve (balanced so even Lvl 5 Boss is realistically beatable by a human!)
  const strict = difficulty.strictnessMultiplier;

  // 1. Color Match (0..100)
  const avgDist = maskPixels > 0 ? totalColorDist / maskPixels : 400;
  const maxAllowedDist = 335 / Math.sqrt(strict);
  const rawColor = clamp(100 - ((avgDist - 32) / maxAllowedDist) * 100, 0, 100);
  const colorScore = Math.round(rawColor * (0.25 + 0.75 * Math.min(1, coverage * 1.25)));

  // 2. Shape & Structure Correlation (evaluated per polygon and averaged)
  let shapeSum = 0;
  let shapeWeight = 0;

  for (const poly of tearPolygons) {
    const xs = poly.map((p) => p.x * w);
    const ys = poly.map((p) => p.y * h);
    const minX = Math.max(0, Math.floor(Math.min(...xs)));
    const maxX = Math.min(w - 1, Math.ceil(Math.max(...xs)));
    const minY = Math.max(0, Math.floor(Math.min(...ys)));
    const maxY = Math.min(h - 1, Math.ceil(Math.max(...ys)));
    const bw = Math.max(1, maxX - minX);
    const bh = Math.max(1, maxY - minY);

    const grid = 16;
    const origLum: number[] = [];
    const forgedLum: number[] = [];

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const sx = Math.min(w - 1, Math.floor(minX + ((gx + 0.5) / grid) * bw));
        const sy = Math.min(h - 1, Math.floor(minY + ((gy + 0.5) / grid) * bh));
        const idx = (sy * w + sx) * 4;
        if (maskData[idx + 3] > 128) {
          origLum.push(0.299 * origData[idx] + 0.587 * origData[idx + 1] + 0.114 * origData[idx + 2]);
          forgedLum.push(
            0.299 * forgedData[idx] + 0.587 * forgedData[idx + 1] + 0.114 * forgedData[idx + 2]
          );
        }
      }
    }

    if (origLum.length > 4) {
      const meanO = origLum.reduce((a, b) => a + b, 0) / origLum.length;
      const meanF = forgedLum.reduce((a, b) => a + b, 0) / forgedLum.length;
      let num = 0;
      let denO = 0;
      let denF = 0;
      let lumDiffSum = 0;
      for (let i = 0; i < origLum.length; i++) {
        const doVal = origLum[i] - meanO;
        const dfVal = forgedLum[i] - meanF;
        num += doVal * dfVal;
        denO += doVal * doVal;
        denF += dfVal * dfVal;
        lumDiffSum += Math.abs(origLum[i] - forgedLum[i]);
      }
      const corr = denO > 1 && denF > 1 ? num / Math.sqrt(denO * denF) : 0;
      const corrScore = clamp(((corr + 0.28) / 1.15) * 100, 0, 100);
      const lumMax = 148 / Math.sqrt(strict);
      const lumAcc = clamp(100 - (lumDiffSum / origLum.length / lumMax) * 100, 0, 100);
      shapeSum += (corrScore * 0.52 + lumAcc * 0.48) * origLum.length;
      shapeWeight += origLum.length;
    }
  }

  const shapeScore =
    shapeWeight > 0
      ? Math.round((shapeSum / shapeWeight) * (0.2 + 0.8 * Math.min(1, coverage * 1.2)))
      : 0;

  // 3. Seam Blending Score (0..100)
  const avgRingDist = ringPixels > 0 ? ringColorDist / ringPixels : 400;
  const ringMax = 335 / Math.sqrt(strict);
  const rawBlend = clamp(100 - ((avgRingDist - 32) / ringMax) * 100, 0, 100);
  const blendScore = Math.round(rawBlend * Math.min(1, coverage * 1.35));

  // Overall weighted composite (on Level 5, seam blending & precision matter slightly more!)
  let overall =
    difficulty.level === 5
      ? Math.round(colorScore * 0.4 + shapeScore * 0.34 + blendScore * 0.26)
      : Math.round(colorScore * 0.44 + shapeScore * 0.34 + blendScore * 0.22);

  // If multiple spots and player totally ignored one spot, nudge score down proportionally
  if (tearPolygons.length > 1 && minSpotCoverage < 0.25 && !usedDuctTape) {
    overall = Math.round(overall * (0.65 + minSpotCoverage * 1.4));
  }

  if (coverage < 0.12 && !usedDuctTape) {
    overall = Math.min(overall, Math.round(coverage * 140));
  }

  if (usedDuctTape) {
    overall = 7;
  }

  const { s, ab, c } = difficulty.thresholds;
  const tier: VerdictTier = usedDuctTape
    ? 'DUCT_TAPE'
    : overall >= s
      ? 'S'
      : overall >= ab
        ? 'AB'
        : overall >= c
          ? 'C'
          : 'F';

  const passed = tier === 'S' || tier === 'AB';

  const seed = overall * 31 + painting.id.length * 17 + challenge.dayNumber + difficulty.level * 13;
  const criticQuote = pick(painting.criticQuotes[tier], seed);
  const meta = buildVerdictMeta(
    tier,
    overall,
    painting.title,
    painting.realValueMillions,
    difficulty,
    seed
  );

  return {
    overall,
    colorScore: usedDuctTape ? 5 : colorScore,
    shapeScore: usedDuctTape ? 0 : shapeScore,
    blendScore: usedDuctTape ? 12 : blendScore,
    coverage,
    passed,
    difficultyLevel: difficulty.level,
    tier,
    criticQuote,
    usedDuctTape,
    peekCount,
    timeRemaining,
    timeLimit,
    ...meta,
  };
}

function buildVerdictMeta(
  tier: VerdictTier,
  overall: number,
  title: string,
  realValueMillions: number,
  difficulty: DifficultyConfig,
  seed: number
) {
  const isBoss = difficulty.level === 5;
  const isLvl1 = difficulty.level === 1;
  const isLvl2 = difficulty.level === 2;

  if (tier === 'DUCT_TAPE') {
    return {
      appraisalText: '$4.99 (Hardware Store)',
      appraisalSubtext: 'Includes industrial silver duct tape across every spill',
      verdictTitle: 'SECRET ENDING: EMERGENCY DUCT TAPE',
      newspaperHeadline: isBoss
        ? `INTERN DUCT-TAPES ${title.toUpperCase()} IN FRONT OF GRAND JURY BOSSES`
        : `INTERN TAPES OVER ${title.toUpperCase()} — VIPs EVACUATED`,
      newspaperSubhead: 'Forensic UV scanners detected 100% pure hardware-store panic.',
      presidentQuote: isBoss
        ? 'Even the Master Judges are speechless… evacuate the Louvre!'
        : 'Is that… a Post-it note? GET ME OUT OF HERE!',
      curatorQuote: isBoss
        ? 'Dr. Vance’s UV light just melted from pure disbelief. Arrest this intern!'
        : 'I am fainting. Someone fetch my smelling salts and the police!',
      touristQuote: 'Wait, is this Banksy?! Let me film a TikTok!',
    };
  }

  if (tier === 'S') {
    const val = Math.round(realValueMillions * (0.9 + (overall - difficulty.thresholds.s) * 0.01));
    return {
      appraisalText: `$${val.toLocaleString()},000,000`,
      appraisalSubtext: isBoss
        ? 'PASSED UV & MICROSCOPIC FORENSIC TRIBUNAL!!'
        : 'Sotheby’s Certified Authentic (Somehow)',
      verdictTitle: isBoss
        ? 'FINAL BOSS DEFEATED — CERTIFIED GRAND MASTER FORGER!'
        : 'MASTER FORGER — NOBODY SUSPECTS A THING',
      newspaperHeadline: isBoss
        ? `IMPOSSIBLE!! INTERN FOOLS FORENSIC GRAND JURY ON ${title.toUpperCase()}`
        : pick(
            [
              `${title.toUpperCase()} GLOWS LIKE NEVER BEFORE — INTERN AWARDED MEDAL`,
              `VIPs PRAISE "${title.toUpperCase()}" AS TRIUMPH OF HUMANITY`,
            ],
            seed
          ),
      newspaperSubhead: isBoss
        ? 'UV scanners, Renaissance experts, and Madame Lumière all stamped it 100% genuine.'
        : 'Curators wept openly, completely unaware of the 8:59 AM spill.',
      presidentQuote: isBoss
        ? 'Madame Lumière bowed! Signor Bellini wept! You are a living legend!'
        : isLvl1
          ? 'Whoa, best school field trip ever! Ten out of ten!'
          : isLvl2
            ? 'As Mayor, I hereby declare today National Museum Excellence Day!'
            : 'Magnificent! Give this museum intern a Medal of Honor immediately.',
      curatorQuote: isBoss
        ? 'UV Scan: 100% AUTHENTIC. Every pigment & seam is museum-grade mastery!'
        : 'Sublime! The brushwork feels almost… freshly painted!',
      touristQuote: 'Whoa, it looks even better than on Wikipedia!',
    };
  }

  if (tier === 'AB') {
    const val = Math.max(8, Math.round(realValueMillions * 0.32));
    return {
      appraisalText: `$${val.toLocaleString()},000,000`,
      appraisalSubtext: isBoss
        ? 'Passed Grand Jury Inspection by a Hair!'
        : 'Passed Inspection (Close Enough for Government Work)',
      verdictTitle: isBoss
        ? 'BOSS CLEARED! — FORENSIC TRIBUNAL CONVINCED!'
        : 'PASSABLE — YOU SURVIVED THE SHIFT!',
      newspaperHeadline: isBoss
        ? `FORENSIC ART TRIBUNAL APPROVES "${title.toUpperCase()}" AFTER TENSE UV SCAN`
        : pick(
            [
              `VISITORS AGREE ${title.toUpperCase()} LOOKS "SLIGHTLY TIRED TODAY"`,
              `VIPs SQUINT AT ${title.toUpperCase()}, NOD POLITELY ANYWAY`,
            ],
            seed
          ),
      newspaperSubhead: isBoss
        ? 'Signor Bellini muttered about "bold varnish," then reluctantly stamped CERTIFIED.'
        : 'Museum blames "new LED gallery lighting" for subtle brushwork drift.',
      presidentQuote: isBoss
        ? 'Wait—the UV light blinked yellow, then green! You actually pulled it off!'
        : isLvl1
          ? 'Did it always look like that? Eh, I left my reading glasses on the bus!'
          : 'Huh… did it always look slightly sleep-deprived? Eh, great job!',
      curatorQuote: isBoss
        ? 'Hmm… anomalous brushstrokes, yet pigment density checks out. Approved!'
        : 'Hmm… must be the humidity in here. Carry on!',
      touristQuote: 'Looks legit enough for my Instagram story.',
    };
  }

  if (tier === 'C') {
    const dollars = (12 + (overall % 38) + 0.5).toFixed(2);
    return {
      appraisalText: `$${dollars} (eBay Auction)`,
      appraisalSubtext: isBoss
        ? 'Rejected by Forensic UV Scanner — Try blending seams & using XS brush!'
        : 'Free local pickup — buyer brings own paper bag',
      verdictTitle: isBoss
        ? 'FORENSIC SCAN FAILED — TRIBUNAL SPOTTED THE FORGERY!'
        : 'SUSPICIOUS — YOU’RE FIRED!',
      newspaperHeadline: isBoss
        ? `GRAND JURY EXPOSES "${title.toUpperCase()}" FORGERY IN 3 SECONDS FLAT`
        : pick(
            [
              `SCANDAL! "${title.toUpperCase()}" REPLACED BY QUESTIONABLE DOODLE`,
              `CHIEF CURATOR’S MONOCLE SHATTERS ON SIGHT OF ${title.toUpperCase()}`,
            ],
            seed
          ),
      newspaperSubhead: 'Museum intern spotted sprinting toward Fire Exit holding a wet paintbrush.',
      presidentQuote: isBoss
        ? 'Dr. Vance’s UV scanner is screaming red! You can’t fool the Grand Jury!'
        : 'Hold on… why does it look like my nephew’s refrigerator art?',
      curatorQuote: isBoss
        ? 'FRAUD! The brushstroke cadence is 500 years too fresh! SECURITY!'
        : 'MY MONOCLE! Wait a minute—THIS IS A FRAUD!',
      touristQuote: 'Bro, I’m Googling the original right now. SECURITY!!',
    };
  }

  // F-Tier
  const cents = (0.75 + (overall % 4) * 0.85).toFixed(2);
  return {
    appraisalText: `$${cents} (Yard Sale)`,
    appraisalSubtext: 'Frame sold separately; canvas considered a biohazard',
    verdictTitle: isBoss
      ? 'GRAND JURY CATASTROPHE — PERMANENTLY BANNED FROM ART'
      : 'TOTAL CATASTROPHE — NATIONAL INCIDENT',
    newspaperHeadline: isBoss
      ? `MASTER JUDGES FAINT AS INTERN TURNS ${title.toUpperCase()} INTO "CRIME SCENE"`
      : pick(
          [
            `INTERN RUINS $${realValueMillions}M ${title.toUpperCase()} — REPLACED WITH "UNIDENTIFIABLE GOBLIN"`,
            `NATIONAL ART EMERGENCY: SECRET SERVICE SHIELDS PRESIDENT FROM CURSED ${title.toUpperCase()}`,
          ],
          seed
        ),
    newspaperSubhead: 'Interpol, the Louvre, and several crying art historians are currently in pursuit.',
    presidentQuote: isBoss
      ? 'Madame Lumière just fainted!! Secret Service, get everyone out!'
      : 'GOOD LORD, MY EYES! SECRET SERVICE, DO SOMETHING!',
    curatorQuote: isBoss
      ? 'SIGNOR BELLINI’S LOUPE JUST EXPLODED! THIS IS AN ATROCITY!'
      : 'WHAT MONSTROSITY HAVE YOU UNLEASHED UPON ART HISTORY?!',
    touristQuote: 'LMAO I AM POSTING THIS TO EVERY GROUP CHAT ON EARTH.',
  };
}

export function buildWordleShareText(challenge: DailyChallenge, score: ScoreBreakdown): string {
  const bar = (val: number) => {
    const filled = Math.round(val / 20);
    let out = '';
    for (let i = 0; i < 5; i++) {
      if (i < filled) {
        out += val >= 70 ? '🟩' : val >= 40 ? '🟨' : '🟥';
      } else {
        out += '⬜';
      }
    }
    return out;
  };

  const tag =
    challenge.dayNumber > 0
      ? `Daily #${challenge.dayNumber} · Lvl ${challenge.difficulty.level}`
      : `Lvl ${challenge.difficulty.level}: ${challenge.difficulty.name}`;

  const verdictEmoji =
    score.tier === 'S'
      ? challenge.difficulty.isBoss
        ? '👑 DEFEATED THE GRAND JURY BOSS!'
        : '🏅 Fooled the VIPs!'
      : score.tier === 'AB'
        ? challenge.difficulty.isBoss
          ? '👑 Survived the Grand Jury Boss!'
          : '😅 Barely Survived the Shift'
        : score.tier === 'C'
          ? '🧐 Exposed by the Judges!'
          : score.tier === 'DUCT_TAPE'
            ? '🩹 Emergency Duct Tape Deployed'
            : '🚨 Secret Service Called!';

  const peekNote = score.peekCount > 0 ? ` (👀 ×${score.peekCount})` : '';

  return [
    `🖼️ MUSEUM FORGER — ${tag}`,
    `"${challenge.painting.title}" (${challenge.shortIncident})`,
    `🎨 Color: ${bar(score.colorScore)} ${score.colorScore}%`,
    `🖌️ Shape: ${bar(score.shapeScore)} ${score.shapeScore}%`,
    `🧵 Blend: ${bar(score.blendScore)} ${score.blendScore}%`,
    `💰 Appraisal: ${score.appraisalText}${peekNote}`,
    verdictEmoji,
  ].join('\n');
}
