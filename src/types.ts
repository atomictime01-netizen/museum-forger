export type DamageType = 'rip' | 'bleach' | 'coffee' | 'intern_botch';

export type IntroProp = 'mop' | 'coffee' | 'feather_duster' | 'selfie_stick';

export type VerdictTier = 'S' | 'AB' | 'C' | 'F' | 'DUCT_TAPE';

export type ToolType = 'brush' | 'blend' | 'eyedropper' | 'eraser';

export type GameScreen = 'home' | 'intro' | 'studio' | 'reveal' | 'results';

export type GameMode = 'daily' | 'practice';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface DifficultyConfig {
  level: DifficultyLevel;
  name: string;
  subtitle: string;
  badge: string;
  timeLimit: number;
  spotCount: 1 | 2 | 3;
  /** Scale multiplier applied around each tear polygon's centroid */
  spotScale: number;
  vipCastLabel: string;
  vipShortTitle: string;
  strictnessLabel: string;
  stars: number; // 1..5
  /** Multiplier affecting color/shape/blend error sensitivity (lower = forgiving, higher = strict) */
  strictnessMultiplier: number;
  thresholds: {
    s: number;
    ab: number;
    c: number;
  };
  tradeoffNote: string;
  isBoss?: boolean;
}

export interface NormalizedPoint {
  x: number; // 0..1
  y: number; // 0..1
}

export interface PaintingSpec {
  id: string;
  title: string;
  artist: string;
  year: string;
  museum: string;
  realValueMillions: number;
  imageUrl: string;
  width: number;
  height: number;
  /** Primary off-center/edge damaged zone */
  tearPolygon: NormalizedPoint[];
  /** Secondary damaged zone unlocked on Levels 3–5 */
  secondaryTearPolygon: NormalizedPoint[];
  /** Tertiary precision damaged zone unlocked on Level 5 Final Boss */
  tertiaryTearPolygon: NormalizedPoint[];
  damageSpotLabel: string;
  incidents: {
    damageType: DamageType;
    prop: IntroProp;
    headline: string;
    shortIncident: string;
  }[];
  palette: string[];
  criticQuotes: Record<VerdictTier, string[]>;
}

export interface DailyChallenge {
  dayNumber: number;
  dateKey: string; // YYYY-MM-DD
  painting: PaintingSpec;
  difficulty: DifficultyConfig;
  damageType: DamageType;
  prop: IntroProp;
  incidentHeadline: string;
  shortIncident: string;
  /** Primary tear polygon (kept for convenience) */
  tearPolygon: NormalizedPoint[];
  /** All active damaged zones (1 on Lvl 1-2, 2 on Lvl 3-4, 3 on Lvl 5 Boss) */
  tearPolygons: NormalizedPoint[][];
}

export interface ScoreBreakdown {
  overall: number; // 0..100
  colorScore: number; // 0..100
  shapeScore: number; // 0..100
  blendScore: number; // 0..100
  coverage: number; // 0..1
  passed: boolean;
  difficultyLevel: DifficultyLevel;
  tier: VerdictTier;
  appraisalText: string;
  appraisalSubtext: string;
  verdictTitle: string;
  newspaperHeadline: string;
  newspaperSubhead: string;
  criticQuote: string;
  presidentQuote: string;
  curatorQuote: string;
  touristQuote: string;
  usedDuctTape: boolean;
  peekCount: number;
  timeRemaining: number;
  timeLimit: number;
}

export interface ForgeryHistoryItem {
  id: string;
  dateKey: string;
  dayNumber?: number;
  mode: GameMode;
  difficultyLevel: DifficultyLevel;
  paintingId: string;
  paintingTitle: string;
  overall: number;
  tier: VerdictTier;
  passed: boolean;
  appraisalText: string;
  thumbnailDataUrl: string;
  timestamp: number;
}
