import {
  DailyChallenge,
  DamageType,
  DifficultyLevel,
  IntroProp,
  NormalizedPoint,
  PaintingSpec,
} from '../types';
import { getDifficultyConfig, scalePolygonAroundCentroid } from './difficulties';

export const PAINTINGS: PaintingSpec[] = [
  {
    id: 'mona-lisa',
    title: 'Mona Lisa',
    artist: 'Leonardo da Vinci',
    year: 'c. 1503',
    museum: 'The Louvre, Paris',
    realValueMillions: 860,
    imageUrl: '/paintings/mona-lisa.jpg',
    width: 520,
    height: 680,
    damageSpotLabel: 'Right edge of her face, veil & horizon',
    tearPolygon: [
      { x: 0.50, y: 0.14 },
      { x: 0.72, y: 0.11 },
      { x: 0.91, y: 0.17 },
      { x: 0.94, y: 0.34 },
      { x: 0.87, y: 0.48 },
      { x: 0.68, y: 0.46 },
      { x: 0.51, y: 0.41 },
      { x: 0.46, y: 0.28 },
    ],
    secondaryTearPolygon: [
      { x: 0.08, y: 0.65 },
      { x: 0.29, y: 0.62 },
      { x: 0.41, y: 0.74 },
      { x: 0.36, y: 0.89 },
      { x: 0.14, y: 0.91 },
      { x: 0.06, y: 0.79 },
    ],
    tertiaryTearPolygon: [
      { x: 0.10, y: 0.21 },
      { x: 0.28, y: 0.18 },
      { x: 0.36, y: 0.29 },
      { x: 0.31, y: 0.41 },
      { x: 0.12, y: 0.40 },
      { x: 0.07, y: 0.30 },
    ],
    incidents: [
      {
        damageType: 'rip',
        prop: 'mop',
        headline: 'You slipped on a stray banana peel and mop-jousted the Mona Lisa.',
        shortIncident: 'The Mop Incident',
      },
      {
        damageType: 'coffee',
        prop: 'coffee',
        headline: 'You sneezed an iced caramel macchiato directly onto Da Vinci.',
        shortIncident: 'The Latte Disaster',
      },
      {
        damageType: 'intern_botch',
        prop: 'feather_duster',
        headline: 'The night intern "touched up" her smile with a Sharpie. Fix it!',
        shortIncident: 'The Sharpie Cover-Up',
      },
    ],
    palette: ['#D7AF7E', '#B38552', '#7B5434', '#4B321E', '#241811', '#6D7A5E', '#A8A377', '#F2DEC0'],
    criticQuotes: {
      S: [
        'Extraordinary! That enigmatic smile has never looked more subtly haunted.',
        'Da Vinci himself would weep. Not a single brushstroke out of place!',
      ],
      AB: [
        'Did she always look slightly suspicious of the gift shop? Probably just the lighting.',
        'Remarkably preserved! Though her eyebrow seems a touch more dramatic today.',
      ],
      C: [
        'Why does the Mona Lisa suddenly resemble a disappointed potato?',
        'Bold decision to replace 16th-century sfumato with what appears to be finger paint.',
      ],
      F: [
        'Someone has replaced Western civilization’s crown jewel with a haunted emoji.',
        'I have seen toddlers paint better portraits with mashed peas. Call Interpol immediately.',
      ],
      DUCT_TAPE: [
        'Is… is that silver hardware-store duct tape over Leonardo da Vinci?!',
        'A chilling post-modern commentary on consumerism! Wait—no, that’s literally a sticky note.',
      ],
    },
  },
  {
    id: 'the-scream',
    title: 'The Scream',
    artist: 'Edvard Munch',
    year: '1893',
    museum: 'National Museum, Oslo',
    realValueMillions: 120,
    imageUrl: '/paintings/the-scream.jpg',
    width: 520,
    height: 660,
    damageSpotLabel: 'Left bridge railing & side of his face',
    tearPolygon: [
      { x: 0.06, y: 0.42 },
      { x: 0.28, y: 0.39 },
      { x: 0.49, y: 0.45 },
      { x: 0.52, y: 0.62 },
      { x: 0.42, y: 0.74 },
      { x: 0.18, y: 0.77 },
      { x: 0.05, y: 0.66 },
    ],
    secondaryTearPolygon: [
      { x: 0.62, y: 0.09 },
      { x: 0.90, y: 0.08 },
      { x: 0.94, y: 0.27 },
      { x: 0.84, y: 0.37 },
      { x: 0.61, y: 0.33 },
      { x: 0.56, y: 0.20 },
    ],
    tertiaryTearPolygon: [
      { x: 0.64, y: 0.62 },
      { x: 0.88, y: 0.60 },
      { x: 0.93, y: 0.78 },
      { x: 0.82, y: 0.89 },
      { x: 0.63, y: 0.85 },
    ],
    incidents: [
      {
        damageType: 'bleach',
        prop: 'mop',
        headline: 'You tried to wipe dust off The Scream using industrial bleach.',
        shortIncident: 'The Bleach Incident',
      },
      {
        damageType: 'rip',
        prop: 'selfie_stick',
        headline: 'A tourist’s selfie stick violently impaled The Scream.',
        shortIncident: 'The Selfie Stick Impaling',
      },
    ],
    palette: ['#D6B37C', '#9E7D54', '#232836', '#D4572A', '#E89135', '#425E7A', '#1B1A1F', '#F1DEC0'],
    criticQuotes: {
      S: [
        'Pure existential terror! I am genuinely screaming inside right now.',
        'Munch’s raw psychological agony leaps right off the canvas!',
      ],
      AB: [
        'Looks slightly more mildly inconvenienced than existentially terrified, but passable!',
        'The brushwork feels urgent—almost as if painted in a frantic panic.',
      ],
      C: [
        'He no longer looks horrified; he looks like he just stepped on a Lego.',
        'This expression radiates less Nordic angst and more "confused thumb."',
      ],
      F: [
        'Now I am the one screaming. Security, detain this intern immediately.',
        'The original figure was afraid of the cosmos; this one is afraid of basic anatomy.',
      ],
      DUCT_TAPE: [
        'Taping over The Scream’s mouth is technically a crime against Expressionism.',
        'Well, at least he’s quiet now. Still calling the police.',
      ],
    },
  },
  {
    id: 'pearl-earring',
    title: 'Girl with a Pearl Earring',
    artist: 'Johannes Vermeer',
    year: 'c. 1665',
    museum: 'Mauritshuis, The Hague',
    realValueMillions: 240,
    imageUrl: '/paintings/pearl-earring.jpg',
    width: 520,
    height: 640,
    damageSpotLabel: 'The pearl earring, headscarf & right edge',
    tearPolygon: [
      { x: 0.48, y: 0.32 },
      { x: 0.72, y: 0.28 },
      { x: 0.93, y: 0.35 },
      { x: 0.94, y: 0.56 },
      { x: 0.84, y: 0.69 },
      { x: 0.58, y: 0.67 },
      { x: 0.46, y: 0.52 },
    ],
    secondaryTearPolygon: [
      { x: 0.14, y: 0.11 },
      { x: 0.42, y: 0.08 },
      { x: 0.50, y: 0.22 },
      { x: 0.38, y: 0.33 },
      { x: 0.14, y: 0.29 },
    ],
    tertiaryTearPolygon: [
      { x: 0.10, y: 0.68 },
      { x: 0.36, y: 0.65 },
      { x: 0.42, y: 0.82 },
      { x: 0.29, y: 0.92 },
      { x: 0.09, y: 0.87 },
    ],
    incidents: [
      {
        damageType: 'rip',
        prop: 'feather_duster',
        headline: 'You got way too aggressive dusting Vermeer’s priceless pearl.',
        shortIncident: 'The Aggressive Dusting',
      },
      {
        damageType: 'coffee',
        prop: 'coffee',
        headline: 'You tried to drink espresso while hanging Girl with a Pearl Earring.',
        shortIncident: 'The Espresso Splash',
      },
    ],
    palette: ['#E2BEA0', '#B88968', '#784E37', '#2D5F9A', '#D6B043', '#151412', '#F5EFE6', '#9C5C4E'],
    criticQuotes: {
      S: [
        'Vermeer’s legendary mastery of Dutch light shines intact! Exquisite pearl!',
        'Luminous! I could swear she’s about to whisper a secret.',
      ],
      AB: [
        'The pearl is slightly chunkier than usual—did she upgrade to a golf ball?',
        'Lovely poise, though her gaze suggests she knows what you did at 8:59 AM.',
      ],
      C: [
        'She is now "Girl with a Suspicious White Blob Near Her Jaw."',
        'Vermeer spent months mixing ultramarine; you spent 4 seconds panicking.',
      ],
      F: [
        'You forgot the pearl AND her cheek. Truly historic levels of negligence.',
        'The Dutch government is drafting an extradition treaty as we speak.',
      ],
      DUCT_TAPE: [
        'Girl with a Strip of 3M Industrial Duct Tape. Bold pivot.',
        'I don’t remember Vermeer using yellow Post-it notes in 1665.',
      ],
    },
  },
  {
    id: 'starry-night',
    title: 'The Starry Night',
    artist: 'Vincent van Gogh',
    year: '1889',
    museum: 'MoMA, New York',
    realValueMillions: 310,
    imageUrl: '/paintings/starry-night.jpg',
    width: 640,
    height: 500,
    damageSpotLabel: 'Upper-right glowing moon & sky corner',
    tearPolygon: [
      { x: 0.56, y: 0.06 },
      { x: 0.93, y: 0.05 },
      { x: 0.95, y: 0.39 },
      { x: 0.84, y: 0.50 },
      { x: 0.61, y: 0.46 },
      { x: 0.52, y: 0.26 },
    ],
    secondaryTearPolygon: [
      { x: 0.06, y: 0.52 },
      { x: 0.30, y: 0.49 },
      { x: 0.36, y: 0.72 },
      { x: 0.26, y: 0.88 },
      { x: 0.06, y: 0.84 },
    ],
    tertiaryTearPolygon: [
      { x: 0.16, y: 0.09 },
      { x: 0.40, y: 0.08 },
      { x: 0.45, y: 0.27 },
      { x: 0.32, y: 0.36 },
      { x: 0.14, y: 0.29 },
    ],
    incidents: [
      {
        damageType: 'rip',
        prop: 'mop',
        headline: 'Your ladder wobbled and punched right through Van Gogh’s moon.',
        shortIncident: 'The Ladder Mishap',
      },
      {
        damageType: 'bleach',
        prop: 'mop',
        headline: 'You mistook paint thinner for glass cleaner on The Starry Night.',
        shortIncident: 'The Paint Thinner Error',
      },
    ],
    palette: ['#1E3A6D', '#3764A3', '#6EA0D1', '#F3D250', '#E59F28', '#F6F0C8', '#17233B', '#4A6E5A'],
    criticQuotes: {
      S: [
        'Those swirling impasto brushstrokes are transcendent! Pure Van Gogh!',
        'The celestial rhythm of the night sky is utterly breathtaking.',
      ],
      AB: [
        'The crescent moon looks slightly like a flying banana, yet somehow it works!',
        'Charming swirls—maybe a bit caffeinated, but genuinely convincing.',
      ],
      C: [
        'Van Gogh painted swirling cosmic wind; you painted blue spaghetti.',
        'Why is the crescent moon shaped like a deflated boomerang?',
      ],
      F: [
        'It’s now "The Cloudy Tuesday." My disappointment is immeasurable.',
        'You managed to turn a masterpiece into a Windows 95 screensaver.',
      ],
      DUCT_TAPE: [
        'The Duct-Taped Night. Truly a dark hour for Modern Art.',
        'At least the metallic sheen slightly resembles starlight?',
      ],
    },
  },
  {
    id: 'american-gothic',
    title: 'American Gothic',
    artist: 'Grant Wood',
    year: '1930',
    museum: 'Art Institute of Chicago',
    realValueMillions: 75,
    imageUrl: '/paintings/american-gothic.jpg',
    width: 520,
    height: 640,
    damageSpotLabel: 'Right farmer’s stern face & glasses',
    tearPolygon: [
      { x: 0.52, y: 0.24 },
      { x: 0.77, y: 0.21 },
      { x: 0.94, y: 0.29 },
      { x: 0.93, y: 0.55 },
      { x: 0.78, y: 0.64 },
      { x: 0.55, y: 0.59 },
      { x: 0.48, y: 0.41 },
    ],
    secondaryTearPolygon: [
      { x: 0.08, y: 0.36 },
      { x: 0.34, y: 0.34 },
      { x: 0.41, y: 0.52 },
      { x: 0.33, y: 0.67 },
      { x: 0.11, y: 0.64 },
      { x: 0.06, y: 0.50 },
    ],
    tertiaryTearPolygon: [
      { x: 0.34, y: 0.07 },
      { x: 0.62, y: 0.06 },
      { x: 0.66, y: 0.22 },
      { x: 0.48, y: 0.27 },
      { x: 0.31, y: 0.20 },
    ],
    incidents: [
      {
        damageType: 'intern_botch',
        prop: 'feather_duster',
        headline: 'Someone drew googly eyes on the farmers before your shift started.',
        shortIncident: 'The Googly-Eye Crisis',
      },
      {
        damageType: 'coffee',
        prop: 'coffee',
        headline: 'You dropped an entire tray of cold brew across rural Iowa.',
        shortIncident: 'The Cold Brew Flood',
      },
    ],
    palette: ['#DCAC8A', '#B57F5E', '#6D4834', '#262321', '#E7E1D3', '#7E8F79', '#4D5C6B', '#C8A568'],
    criticQuotes: {
      S: [
        'Unmistakable Midwestern stoicism! Not a single furrowed brow misplaced.',
        'Grant Wood’s crisp regionalist realism is preserved to perfection!',
      ],
      AB: [
        'They look slightly happier than usual—perhaps crops were good this year?',
        'One of them is missing half their glasses, yet the stern energy remains.',
      ],
      C: [
        'He is holding a pitchfork, and frankly I think he wants to use it on you.',
        'Why do they suddenly look like two suspicious thumbprints?',
      ],
      F: [
        'American Horrific. Both farmers appear to have melted into oatmeal.',
        'Chicago is pressing charges before the coffee even cools.',
      ],
      DUCT_TAPE: [
        'Witness Protection Gothic! Very avant-garde.',
        'You taped over priceless Americana in broad daylight. Incredible.',
      ],
    },
  },
  {
    id: 'great-wave',
    title: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    year: 'c. 1831',
    museum: 'Metropolitan Museum of Art',
    realValueMillions: 55,
    imageUrl: '/paintings/great-wave.jpg',
    width: 660,
    height: 460,
    damageSpotLabel: 'Upper-left curling wave crest & edge',
    tearPolygon: [
      { x: 0.05, y: 0.09 },
      { x: 0.34, y: 0.07 },
      { x: 0.49, y: 0.22 },
      { x: 0.44, y: 0.52 },
      { x: 0.22, y: 0.59 },
      { x: 0.05, y: 0.48 },
    ],
    secondaryTearPolygon: [
      { x: 0.57, y: 0.42 },
      { x: 0.84, y: 0.39 },
      { x: 0.92, y: 0.62 },
      { x: 0.80, y: 0.79 },
      { x: 0.55, y: 0.74 },
    ],
    tertiaryTearPolygon: [
      { x: 0.60, y: 0.07 },
      { x: 0.88, y: 0.06 },
      { x: 0.92, y: 0.28 },
      { x: 0.74, y: 0.34 },
      { x: 0.56, y: 0.23 },
    ],
    incidents: [
      {
        damageType: 'rip',
        prop: 'selfie_stick',
        headline: 'You swung a broomstick and sliced right through Hokusai’s Great Wave.',
        shortIncident: 'The Tsunami Tear',
      },
      {
        damageType: 'bleach',
        prop: 'mop',
        headline: 'Soap foam splashed across the wave foam. Now it’s just a white void.',
        shortIncident: 'The Soap Suds Debacle',
      },
    ],
    palette: ['#183B66', '#2C5F93', '#7DA4C4', '#F3ECD8', '#E2CEAA', '#B59B78', '#112238', '#D8B78E'],
    criticQuotes: {
      S: [
        'Prussian blue perfection! Those frothy wave claws feel alive!',
        'Hokusai’s woodblock majesty—including tiny Mount Fuji—is spotless!',
      ],
      AB: [
        'The wave looks a tiny bit like a giant blue broccoli, but the spirit is there!',
        'Mount Fuji shrunk into a dorito, yet the crowd doesn’t seem to mind.',
      ],
      C: [
        'That is no longer a Great Wave; that is a mildly damp puddle.',
        'Did Mount Fuji just evaporate into beige fog?',
      ],
      F: [
        'The Mild Splash off Kanagawa. Truly devastating.',
        'The fishermen in those boats aren’t drowning in water—they’re drowning in crayon.',
      ],
      DUCT_TAPE: [
        'You tried to stop a tsunami with duct tape. Honestly, I respect the confidence.',
        'Waterproof tape! Still a felony.',
      ],
    },
  },
  {
    id: 'creation-of-adam',
    title: 'The Creation of Adam',
    artist: 'Michelangelo',
    year: 'c. 1512',
    museum: 'Sistine Chapel, Vatican City',
    realValueMillions: 950,
    imageUrl: '/paintings/creation-of-adam.jpg',
    width: 680,
    height: 440,
    damageSpotLabel: 'God’s reaching hand & upper-right edge',
    tearPolygon: [
      { x: 0.50, y: 0.16 },
      { x: 0.78, y: 0.12 },
      { x: 0.95, y: 0.20 },
      { x: 0.94, y: 0.54 },
      { x: 0.73, y: 0.60 },
      { x: 0.49, y: 0.52 },
      { x: 0.46, y: 0.33 },
    ],
    secondaryTearPolygon: [
      { x: 0.07, y: 0.44 },
      { x: 0.35, y: 0.40 },
      { x: 0.42, y: 0.63 },
      { x: 0.30, y: 0.84 },
      { x: 0.08, y: 0.79 },
    ],
    tertiaryTearPolygon: [
      { x: 0.12, y: 0.10 },
      { x: 0.37, y: 0.09 },
      { x: 0.41, y: 0.29 },
      { x: 0.24, y: 0.35 },
      { x: 0.09, y: 0.25 },
    ],
    incidents: [
      {
        damageType: 'rip',
        prop: 'mop',
        headline: 'Your extendable mop clipped the Sistine Chapel’s most famous fingers.',
        shortIncident: 'The Finger Incident',
      },
      {
        damageType: 'coffee',
        prop: 'coffee',
        headline: 'How did you even spill coffee ON THE CEILING?!',
        shortIncident: 'The Gravity-Defying Spill',
      },
    ],
    palette: ['#D9B290', '#B68864', '#8A5D41', '#E3D5BE', '#B8B7A6', '#7A8284', '#5A3A2B', '#F0E6D3'],
    criticQuotes: {
      S: [
        'Divine anatomy! Drawing hands under pressure is basically a miracle!',
        'The spark of life leaps between those fingertips. Michelangelo smiles from above.',
      ],
      AB: [
        'Wait—does Adam have six fingers? Eh, nobody counts fingers anyway.',
        'Slightly sausage-like fingers, yet undeniably iconic!',
      ],
      C: [
        'They appear to be fist-bumping with oven mitts.',
        'Drawing hands is hard, we get it, but those are literally two forks.',
      ],
      F: [
        'The Vatican Swiss Guard has already surrounded the building.',
        'Instead of the spark of life, you painted two beige crab claws.',
      ],
      DUCT_TAPE: [
        'You duct-taped the Sistine Chapel ceiling. Straight to museum jail.',
        'At least it won’t peel off the plaster?',
      ],
    },
  },
  {
    id: 'son-of-man',
    title: 'The Son of Man',
    artist: 'René Magritte',
    year: '1964',
    museum: 'Private Collection',
    realValueMillions: 90,
    imageUrl: '/paintings/son-of-man.jpg',
    width: 520,
    height: 660,
    damageSpotLabel: 'Left edge of bowler hat, cheek & apple',
    tearPolygon: [
      { x: 0.08, y: 0.15 },
      { x: 0.36, y: 0.12 },
      { x: 0.54, y: 0.20 },
      { x: 0.53, y: 0.46 },
      { x: 0.31, y: 0.51 },
      { x: 0.07, y: 0.42 },
    ],
    secondaryTearPolygon: [
      { x: 0.58, y: 0.54 },
      { x: 0.88, y: 0.52 },
      { x: 0.93, y: 0.74 },
      { x: 0.81, y: 0.88 },
      { x: 0.56, y: 0.82 },
    ],
    tertiaryTearPolygon: [
      { x: 0.60, y: 0.14 },
      { x: 0.88, y: 0.12 },
      { x: 0.92, y: 0.34 },
      { x: 0.76, y: 0.41 },
      { x: 0.59, y: 0.31 },
    ],
    incidents: [
      {
        damageType: 'bleach',
        prop: 'feather_duster',
        headline: 'You accidentally erased the floating green apple right off Magritte’s face.',
        shortIncident: 'The Missing Apple',
      },
      {
        damageType: 'intern_botch',
        prop: 'selfie_stick',
        headline: 'You poked a hole right through the bowler hat and tried to hide it.',
        shortIncident: 'The Hat Catastrophe',
      },
    ],
    palette: ['#6FA442', '#95C758', '#3F6B24', '#1E1D1C', '#D8B093', '#A7B5BE', '#C9302C', '#E6E4DC'],
    criticQuotes: {
      S: [
        'Ceci n’est pas a forgery—wait, IS it?! Flawless surrealism!',
        'That crisp Granny Smith apple hovers with uncanny Belgian elegance.',
      ],
      AB: [
        'Looks slightly more like a floating lime, yet Magritte would probably approve!',
        'The bowler hat is a bit lopsided, adding charming surrealist flair.',
      ],
      C: [
        'Why is there a radioactive tennis ball hovering over his nose?',
        'This is surrealism, sure, but mostly surreal how fast you ruined it.',
      ],
      F: [
        'You painted an actual smiley face instead of the apple. Magritte is spinning.',
        'Surrealist? No. Criminal? Absolutely.',
      ],
      DUCT_TAPE: [
        'Honestly, a piece of duct tape covering a man’s face is kind of peak Magritte.',
        'The curators are confused—is this the original surrealism?! (No, you’re fired.)',
      ],
    },
  },
];

// Deterministic PRNG (Mulberry32)
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dateKeyToDayNumber(dateKey: string): number {
  const epoch = new Date('2026-01-01T00:00:00Z').getTime();
  const target = new Date(`${dateKey}T00:00:00Z`).getTime();
  return Math.max(1, Math.floor((target - epoch) / 86400000) + 1);
}

export function jitterPolygon(points: NormalizedPoint[], seed: number): NormalizedPoint[] {
  const rand = seededRandom(seed);
  return points.map((pt) => ({
    x: Math.min(0.95, Math.max(0.05, pt.x + (rand() - 0.5) * 0.028)),
    y: Math.min(0.95, Math.max(0.05, pt.y + (rand() - 0.5) * 0.028)),
  }));
}

function buildPolygonsForLevel(
  painting: PaintingSpec,
  level: DifficultyLevel,
  seed: number
): NormalizedPoint[][] {
  const cfg = getDifficultyConfig(level);
  const rawList: NormalizedPoint[][] = [painting.tearPolygon];
  if (cfg.spotCount >= 2) {
    rawList.push(painting.secondaryTearPolygon);
  }
  if (cfg.spotCount >= 3) {
    rawList.push(painting.tertiaryTearPolygon);
  }
  return rawList.map((poly, idx) =>
    jitterPolygon(scalePolygonAroundCentroid(poly, cfg.spotScale), seed + idx * 137)
  );
}

export function getDailyChallenge(dateKey = getTodayDateKey()): DailyChallenge {
  const dayNumber = dateKeyToDayNumber(dateKey);
  const seed = dayNumber * 7919 + 4201;
  const rand = seededRandom(seed);

  const paintingIndex = (dayNumber - 1) % PAINTINGS.length;
  const painting = PAINTINGS[paintingIndex];
  const incident = painting.incidents[Math.floor(rand() * painting.incidents.length)];

  // Daily Forge is standardized at Level 2 (classic 30s Opening Rush) or Level 3 on weekends for spice!
  const dayOfWeek = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
  const dailyLevel: DifficultyLevel = dayOfWeek === 0 || dayOfWeek === 6 ? 3 : 2;
  const difficulty = getDifficultyConfig(dailyLevel);
  const tearPolygons = buildPolygonsForLevel(painting, dailyLevel, seed + 99);

  return {
    dayNumber,
    dateKey,
    painting,
    difficulty,
    damageType: incident.damageType,
    prop: incident.prop,
    incidentHeadline:
      tearPolygons.length > 1
        ? `${incident.headline} (Wait—you hit ${tearPolygons.length} spots!!)`
        : incident.headline,
    shortIncident:
      tearPolygons.length > 1
        ? `${incident.shortIncident} ×${tearPolygons.length}`
        : incident.shortIncident,
    tearPolygon: tearPolygons[0],
    tearPolygons,
  };
}

export function createPracticeChallenge(
  painting: PaintingSpec,
  level: DifficultyLevel = 2,
  damageType?: DamageType
): DailyChallenge {
  const rand = Math.random;
  const difficulty = getDifficultyConfig(level);

  // On Level 3+ ("Double Spill Crisis"), bias toward coffee or rip so multi-spot spills feel extra thematic!
  const chosenIncident = damageType
    ? painting.incidents.find((inc) => inc.damageType === damageType) || painting.incidents[0]
    : level >= 3
      ? painting.incidents.find((inc) => inc.damageType === 'coffee') ||
        painting.incidents[Math.floor(rand() * painting.incidents.length)]
      : painting.incidents[Math.floor(rand() * painting.incidents.length)];

  const seed = Math.floor(rand() * 100000);
  const tearPolygons = buildPolygonsForLevel(painting, level, seed);

  const headline =
    tearPolygons.length === 3
      ? `${chosenIncident.headline} All 3 zones ruined—and the Grand Jury is outside!`
      : tearPolygons.length === 2
        ? `${chosenIncident.headline} It splattered across 2 separate areas!`
        : chosenIncident.headline;

  return {
    dayNumber: 0,
    dateKey: getTodayDateKey(),
    painting,
    difficulty,
    damageType: damageType ?? chosenIncident.damageType,
    prop: chosenIncident.prop,
    incidentHeadline: headline,
    shortIncident:
      tearPolygons.length > 1
        ? `${chosenIncident.shortIncident} (${tearPolygons.length} Spots)`
        : chosenIncident.shortIncident,
    tearPolygon: tearPolygons[0],
    tearPolygons,
  };
}

export function getDamageLabel(damageType: DamageType): string {
  switch (damageType) {
    case 'rip':
      return 'Jagged Canvas Rip';
    case 'bleach':
      return 'Industrial Bleach Splat';
    case 'coffee':
      return 'Espresso Stain Ring';
    case 'intern_botch':
      return 'Rogue Intern Graffiti';
  }
}

export function getPropEmoji(prop: IntroProp): string {
  switch (prop) {
    case 'mop':
      return '🧹';
    case 'coffee':
      return '☕';
    case 'feather_duster':
      return '🪶';
    case 'selfie_stick':
      return '🤳';
  }
}
