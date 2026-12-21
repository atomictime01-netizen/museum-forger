import { DifficultyConfig, DifficultyLevel, NormalizedPoint } from '../types';

export const DIFFICULTY_LEVELS: DifficultyConfig[] = [
  {
    level: 1,
    name: 'Tourist Hour',
    subtitle: 'Intern’s First Shift',
    badge: 'LVL 1 · WARM-UP',
    timeLimit: 40,
    spotCount: 1,
    spotScale: 0.84,
    vipCastLabel: 'Sleepy Tourists & School Chaperone',
    vipShortTitle: 'Tourists',
    strictnessLabel: 'Relaxed',
    stars: 1,
    strictnessMultiplier: 0.78,
    thresholds: { s: 72, ab: 46, c: 26 },
    tradeoffNote: '1 smaller edge tear · generous 40s · tourists forgot their glasses',
  },
  {
    level: 2,
    name: 'Opening Rush',
    subtitle: 'Classic 30s Sprint',
    badge: 'LVL 2 · STANDARD',
    timeLimit: 30,
    spotCount: 1,
    spotScale: 1.0,
    vipCastLabel: 'City Mayor & Art Influencers',
    vipShortTitle: 'Mayor & Press',
    strictnessLabel: 'Standard',
    stars: 2,
    strictnessMultiplier: 0.94,
    thresholds: { s: 78, ab: 55, c: 33 },
    tradeoffNote: '1 iconic edge tear · frantic 30s rush · cameras flashing everywhere',
  },
  {
    level: 3,
    name: 'Double Spill Crisis',
    subtitle: 'Two Ruined Spots!',
    badge: 'LVL 3 · DOUBLE SPILL',
    timeLimit: 35,
    spotCount: 2,
    spotScale: 0.92,
    vipCastLabel: 'Monsieur Snob & Tech Billionaire',
    vipShortTitle: 'Curator & Mogul',
    strictnessLabel: 'Strict',
    stars: 3,
    strictnessMultiplier: 1.05,
    thresholds: { s: 82, ab: 61, c: 38 },
    tradeoffNote: '2 separate spills · tight 35s split · monocle inspection',
  },
  {
    level: 4,
    name: 'Presidential Gala',
    subtitle: 'State-Level Inspection',
    badge: 'LVL 4 · STATE VIP',
    timeLimit: 45,
    spotCount: 2,
    spotScale: 1.04,
    vipCastLabel: 'The President, Secret Service & Curator',
    vipShortTitle: 'The President',
    strictnessLabel: 'Very Strict',
    stars: 4,
    strictnessMultiplier: 1.14,
    thresholds: { s: 85, ab: 66, c: 42 },
    tradeoffNote: '2 larger spills · balanced 45s · Presidential & Secret Service scrutiny',
  },
  {
    level: 5,
    name: 'The Grand Jury',
    subtitle: 'FINAL BOSS · Master Art Judges',
    badge: 'LVL 5 · FINAL BOSS 👑',
    timeLimit: 75,
    spotCount: 3,
    spotScale: 0.95,
    vipCastLabel: 'Forensic Art Tribunal (UV Scanner + Louvre Masters)',
    vipShortTitle: 'Master Judges',
    strictnessLabel: 'Master',
    stars: 5,
    strictnessMultiplier: 1.24,
    thresholds: { s: 88, ab: 72, c: 48 },
    tradeoffNote: '3 spots + forensic UV judges · extra 75s so multi-brush refinement is truly winnable',
    isBoss: true,
  },
];

export function getDifficultyConfig(level: DifficultyLevel): DifficultyConfig {
  return DIFFICULTY_LEVELS.find((d) => d.level === level) ?? DIFFICULTY_LEVELS[1];
}

export function scalePolygonAroundCentroid(
  polygon: NormalizedPoint[],
  scale: number
): NormalizedPoint[] {
  if (polygon.length === 0 || scale === 1) return polygon;
  const cx = polygon.reduce((sum, p) => sum + p.x, 0) / polygon.length;
  const cy = polygon.reduce((sum, p) => sum + p.y, 0) / polygon.length;
  return polygon.map((p) => ({
    x: Math.min(0.96, Math.max(0.04, cx + (p.x - cx) * scale)),
    y: Math.min(0.96, Math.max(0.04, cy + (p.y - cy) * scale)),
  }));
}
