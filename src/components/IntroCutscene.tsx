import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import { DailyChallenge, DamageType, IntroProp } from '../types';
import { sound } from '../utils/sound';

export interface IntroCutsceneProps {
  challenge: DailyChallenge;
  originalDataUrl: string;
  damagedDataUrl: string;
  timeLimit: number;
  onComplete: () => void;
}

type IntroBeat = 'stroll' | 'drop' | 'silence' | 'closeup' | 'stamp';

const IMPACT_META: Record<DamageType, { label: string; sub: string; bg: string; dropletColor: string }> = {
  rip: { label: 'RIIIIIP!!', sub: 'CRRRACK!', bg: '#E63946', dropletColor: '#E7D8B9' },
  coffee: { label: 'SPLAT!!', sub: 'ESPRESSO!', bg: '#D97706', dropletColor: '#451A03' },
  bleach: { label: 'SPLASH!!', sub: 'BLEACH!', bg: '#0284C7', dropletColor: '#E0F2FE' },
  intern_botch: { label: 'OH NO!!', sub: 'WHOOPS!', bg: '#DC2626', dropletColor: '#FDE68A' },
};

const SUBTITLE_BY_BEAT: Record<IntroBeat, string> = {
  stroll: '8:59 AM. Just another peaceful morning at the museum...',
  drop: '*WHISTLE STOPS ABRUPTLY*',
  silence: '...',
  closeup: 'Oh no. Oh no. The museum opens in literally seconds.',
  stamp: 'Grab your brushes. Nobody can ever know.',
};

const DUST_MOTES = [
  { left: '18%', top: '22%', size: 3, delay: '0s', dur: '5.2s' },
  { left: '29%', top: '38%', size: 2.5, delay: '1.1s', dur: '6.1s' },
  { left: '42%', top: '18%', size: 3.5, delay: '0.4s', dur: '4.8s' },
  { left: '48%', top: '44%', size: 2, delay: '2.0s', dur: '5.7s' },
  { left: '54%', top: '26%', size: 3, delay: '0.8s', dur: '5.4s' },
  { left: '61%', top: '35%', size: 2.5, delay: '1.7s', dur: '6.4s' },
  { left: '68%', top: '20%', size: 3, delay: '2.4s', dur: '5.0s' },
  { left: '77%', top: '42%', size: 2, delay: '0.6s', dur: '5.9s' },
];

const IMPACT_DEBRIS = [
  { x: -64, y: -58, rot: -42, w: 13, h: 4 },
  { x: -34, y: -82, rot: 28, w: 10, h: 6 },
  { x: 18, y: -76, rot: 54, w: 14, h: 4 },
  { x: 56, y: -54, rot: -30, w: 9, h: 8 },
  { x: -72, y: -12, rot: 72, w: 12, h: 5 },
  { x: 64, y: -14, rot: -65, w: 11, h: 5 },
  { x: -46, y: 26, rot: 18, w: 8, h: 8 },
  { x: 44, y: 24, rot: -48, w: 13, h: 4 },
];

function InternPropSvg({ prop }: { prop: IntroProp }) {
  switch (prop) {
    case 'mop':
      return (
        <g>
          <line x1="88" y1="24" x2="118" y2="162" stroke="#7C4A22" strokeWidth="5" strokeLinecap="round" />
          <line x1="88" y1="24" x2="118" y2="162" stroke="#A66B38" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
          <path d="M104 156 Q118 148 132 157 L138 178 Q117 183 96 177 Z" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="2" />
          <path d="M104 161 L101 178 M113 158 L113 180 M122 159 L124 179 M130 162 L134 177" stroke="#CBD5E1" strokeWidth="2" />
        </g>
      );
    case 'coffee':
      return (
        <g transform="translate(88, 92)">
          <rect x="0" y="6" width="22" height="27" rx="3.5" fill="#FFFBEB" stroke="#5C2D16" strokeWidth="2.2" />
          <rect x="-2" y="2" width="26" height="6" rx="2" fill="#3B1A08" />
          <rect x="1" y="13" width="20" height="10" fill="#B45309" />
          <path d="M6 -3 Q9 -10 6 -16 M14 -2 Q17 -9 14 -15" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case 'feather_duster':
      return (
        <g>
          <line x1="86" y1="108" x2="120" y2="38" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="126" cy="28" rx="15" ry="20" transform="rotate(26 126 28)" fill="#E11D48" />
          <ellipse cx="120" cy="22" rx="11" ry="14" transform="rotate(18 120 22)" fill="#FB7185" />
          <ellipse cx="132" cy="34" rx="10" ry="12" transform="rotate(40 132 34)" fill="#FDA4AF" />
        </g>
      );
    case 'selfie_stick':
      return (
        <g>
          <line x1="84" y1="106" x2="128" y2="28" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          <rect x="116" y="10" width="24" height="15" rx="3" transform="rotate(-24 128 17)" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="128" cy="17" r="3.2" fill="#38BDF8" />
        </g>
      );
  }
}

function InternFullBody({
  beat,
  impacted,
  prop,
}: {
  beat: IntroBeat;
  impacted: boolean;
  prop: IntroProp;
}) {
  const isSlipping = beat === 'drop' && !impacted;
  const isDown = (beat === 'drop' && impacted) || beat === 'silence';
  const isStamp = beat === 'stamp';

  return (
    <svg
      viewBox="0 0 150 205"
      className="w-28 h-40 sm:w-36 sm:h-48 md:w-40 md:h-52 overflow-visible drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]"
    >
      <defs>
        <linearGradient id="internSkin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FCD3A8" />
          <stop offset="65%" stopColor="#F5B785" />
          <stop offset="100%" stopColor="#DC9360" />
        </linearGradient>
        <linearGradient id="waistcoatGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#332E2C" />
          <stop offset="100%" stopColor="#1B1817" />
        </linearGradient>
        <linearGradient id="trousersGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#262932" />
          <stop offset="100%" stopColor="#151821" />
        </linearGradient>
      </defs>

      {/* Prop in hand — whips forward/up into painting edge on slip, lies nearby after impact */}
      <g
        style={{
          transform: isSlipping
            ? 'translate(22px, -54px) rotate(-32deg)'
            : isDown
              ? 'translate(32px, 52px) rotate(94deg)'
              : isStamp
                ? 'translate(38px, 68px) rotate(84deg)'
                : 'translate(0px, 0px)',
          transformOrigin: '88px 108px',
          transition: isSlipping
            ? 'transform 0.24s cubic-bezier(0.3, 0.9, 0.4, 1)'
            : 'transform 0.35s ease-out',
        }}
      >
        <InternPropSvg prop={prop} />
      </g>

      {/* Legs */}
      {isSlipping ? (
        <g>
          <path d="M56 136 L18 106" stroke="url(#trousersGrad)" strokeWidth="13" strokeLinecap="round" />
          <path d="M74 136 L108 94" stroke="url(#trousersGrad)" strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="13" cy="103" rx="10" ry="5.5" transform="rotate(-38 13 103)" fill="#140E0B" />
          <ellipse cx="113" cy="90" rx="10" ry="5.5" transform="rotate(-55 113 90)" fill="#140E0B" />
        </g>
      ) : (
        <g>
          <path d="M57 134 L53 184" stroke="url(#trousersGrad)" strokeWidth="13" strokeLinecap="round" />
          <path d="M73 134 L79 184" stroke="url(#trousersGrad)" strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="52" cy="188" rx="11" ry="5.5" fill="#140E0B" />
          <ellipse cx="81" cy="188" rx="11" ry="5.5" fill="#140E0B" />
        </g>
      )}

      {/* Torso: crisp white shirt + tailored waistcoat */}
      <rect x="44" y="76" width="42" height="62" rx="10" fill="#F8F5EE" stroke="#1E1814" strokeWidth="2.2" />
      <path
        d="M45 78 L58 78 L65 108 L72 78 L85 78 L86 133 Q65 138 44 133 Z"
        fill="url(#waistcoatGrad)"
        stroke="#161311"
        strokeWidth="2"
      />

      {/* Collar & Red Tie */}
      <polygon points="56,76 65,86 60,88 52,79" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.2" />
      <polygon points="74,76 65,86 70,88 78,79" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.2" />
      <polygon points="65,83 61,92 65,121 69,92" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1" />
      <polygon points="61,81 69,81 67,87 63,87" fill="#991B1B" />

      {/* Brass INTERN badge */}
      <rect x="70" y="96" width="15" height="8" rx="1.5" fill="#E8C66D" stroke="#785013" strokeWidth="1" />
      <line x1="72" y1="100" x2="83" y2="100" stroke="#452806" strokeWidth="1.4" />

      {/* Arms */}
      {isStamp ? (
        <g>
          <path d="M46 84 Q24 68 38 46" fill="none" stroke="#F8F5EE" strokeWidth="9" strokeLinecap="round" />
          <path d="M46 84 Q24 68 38 46" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
          <path d="M84 84 Q106 68 92 46" fill="none" stroke="#F8F5EE" strokeWidth="9" strokeLinecap="round" />
          <path d="M84 84 Q106 68 92 46" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
          <circle cx="38" cy="45" r="5.5" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
          <circle cx="92" cy="45" r="5.5" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
        </g>
      ) : isSlipping ? (
        <g>
          <path d="M46 84 L18 58" stroke="#F8F5EE" strokeWidth="9.5" strokeLinecap="round" />
          <path d="M84 84 L112 58" stroke="#F8F5EE" strokeWidth="9.5" strokeLinecap="round" />
          <circle cx="17" cy="57" r="5.5" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
          <circle cx="113" cy="57" r="5.5" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
        </g>
      ) : isDown ? (
        <g>
          <path d="M46 86 Q32 104 38 118" fill="none" stroke="#F8F5EE" strokeWidth="9" strokeLinecap="round" />
          <path d="M84 86 Q98 104 92 118" fill="none" stroke="#F8F5EE" strokeWidth="9" strokeLinecap="round" />
          <circle cx="38" cy="119" r="5.5" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
          <circle cx="92" cy="119" r="5.5" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
        </g>
      ) : (
        <g>
          <path d="M46 85 Q34 103 40 116" fill="none" stroke="#F8F5EE" strokeWidth="9" strokeLinecap="round" />
          <path d="M84 85 Q96 96 89 109" fill="none" stroke="#F8F5EE" strokeWidth="9" strokeLinecap="round" />
          <circle cx="40" cy="117" r="5.2" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
          <circle cx="89" cy="109" r="5.2" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="1.8" />
        </g>
      )}

      {/* Neck */}
      <rect x="59" y="65" width="12" height="14" rx="4" fill="#E6A574" stroke="#1E1814" strokeWidth="1.8" />

      {/* Head */}
      <ellipse cx="65" cy="46" rx="21" ry="23" fill="url(#internSkin)" stroke="#1E1814" strokeWidth="2.3" />
      <circle cx="43" cy="48" r="4" fill="#F5B785" stroke="#1E1814" strokeWidth="1.6" />
      <circle cx="87" cy="48" r="4" fill="#F5B785" stroke="#1E1814" strokeWidth="1.6" />
      <ellipse cx="52" cy="53" rx="4" ry="2.5" fill="#F43F5E" opacity="0.28" />
      <ellipse cx="78" cy="53" rx="4" ry="2.5" fill="#F43F5E" opacity="0.28" />
      {/* Nose */}
      <path d="M65 44 Q68 50 64 52" fill="none" stroke="#B97145" strokeWidth="2" strokeLinecap="round" />

      {/* Museum Beret (pops slightly off head during slip!) */}
      <g
        style={{
          transform: isSlipping
            ? 'translate(-8px, -18px) rotate(-22deg)'
            : isDown
              ? 'translate(-5px, -4px) rotate(-14deg)'
              : 'translate(0px, 0px)',
          transformOrigin: '65px 24px',
          transition: 'transform 0.25s ease-out',
        }}
      >
        <path d="M40 31 Q65 11 91 30 Q86 18 65 16 Q44 18 40 31 Z" fill="#1E3A8A" stroke="#1E1814" strokeWidth="2" />
        <ellipse cx="65" cy="24" rx="25" ry="6.5" fill="#1D4ED8" stroke="#1E1814" strokeWidth="2" />
        <circle cx="65" cy="14" r="3" fill="#EAB308" stroke="#1E1814" strokeWidth="1.5" />
      </g>

      {/* Facial Expression */}
      {isSlipping || isDown || isStamp ? (
        <g>
          {/* Wide panicked eyes */}
          <ellipse cx="56" cy="44" rx="6" ry="6.8" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.8" />
          <ellipse cx="74" cy="44" rx="6" ry="6.8" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.8" />
          <circle cx={isDown ? 57 : 56} cy={isDown ? 41 : 44} r="2" fill="#1E1814" />
          <circle cx={isDown ? 75 : 74} cy={isDown ? 41 : 44} r="2" fill="#1E1814" />
          <path d="M49 34 Q56 29 61 34" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
          <path d="M69 34 Q74 29 81 34" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
          {isDown ? (
            <ellipse cx="65" cy="59" rx="5.5" ry="4" fill="#5C1D1D" stroke="#1E1814" strokeWidth="1.8" />
          ) : (
            <g>
              <ellipse cx="65" cy="59" rx="6" ry="7" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.8" />
              <ellipse cx="65" cy="63" rx="3.8" ry="2.2" fill="#FB7185" />
            </g>
          )}
        </g>
      ) : (
        <g>
          {/* Carefree whistling eyes */}
          <path d="M50 43 Q56 38 61 43" fill="none" stroke="#1E1814" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M69 43 Q74 38 80 43" fill="none" stroke="#1E1814" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M49 36 Q56 34 61 36" fill="none" stroke="#5A3921" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M69 36 Q74 34 81 36" fill="none" stroke="#5A3921" strokeWidth="1.6" strokeLinecap="round" />
          {/* Whistling O mouth */}
          <circle cx="69" cy="58" r="3" fill="#882E17" stroke="#1E1814" strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
}

function DramaticCloseupPortrait() {
  return (
    <svg
      viewBox="0 0 320 320"
      className="w-64 h-64 sm:w-80 sm:h-80 md:w-[340px] md:h-[340px] overflow-visible drop-shadow-[0_24px_40px_rgba(0,0,0,0.85)]"
    >
      <defs>
        {/* Warm key light on left cheek/temple, moody cool shadow on right */}
        <radialGradient id="closeupFaceLight" cx="32%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#FFE1BF" />
          <stop offset="48%" stopColor="#F1B07C" />
          <stop offset="82%" stopColor="#B86D42" />
          <stop offset="100%" stopColor="#6B3720" />
        </radialGradient>
        <linearGradient id="closeupNeck" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E49F6C" />
          <stop offset="55%" stopColor="#BA7046" />
          <stop offset="100%" stopColor="#5D2E1B" />
        </linearGradient>
        <linearGradient id="beretShade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <radialGradient id="sweatShine" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
      </defs>

      {/* Shoulders, waistcoat, white collar & crooked red tie */}
      <path d="M36 320 Q46 254 106 244 L214 244 Q274 254 284 320 Z" fill="#181514" stroke="#090706" strokeWidth="3" />
      <polygon points="122,246 160,305 198,246" fill="#F1ECE1" stroke="#1E1814" strokeWidth="2.5" />
      <polygon points="160,262 150,278 160,320 170,278" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
      <polygon points="151,254 169,254 165,267 155,267" fill="#991B1B" stroke="#450A0A" strokeWidth="1.2" />
      {/* Brass INTERN pin peeking on lapel */}
      <rect x="202" y="278" width="42" height="16" rx="3" fill="#D9B45A" stroke="#6B440C" strokeWidth="2" />
      <text x="223" y="290" textAnchor="middle" fill="#3B2304" fontSize="9" fontWeight="900" fontFamily="monospace">
        INTERN
      </text>

      {/* Neck with shadow */}
      <path d="M126 205 L122 256 Q160 272 198 256 L194 205 Z" fill="url(#closeupNeck)" stroke="#1E1814" strokeWidth="3" />

      {/* Ears */}
      <ellipse cx="78" cy="156" rx="14" ry="24" fill="#E8A675" stroke="#1E1814" strokeWidth="3" />
      <path d="M75 144 Q82 156 76 168" fill="none" stroke="#9C5630" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="242" cy="156" rx="14" ry="24" fill="#8C492B" stroke="#1E1814" strokeWidth="3" />
      <path d="M245 144 Q238 156 244 168" fill="none" stroke="#532613" strokeWidth="2.2" strokeLinecap="round" />

      {/* Sculpted Face */}
      <path
        d="M84 128 C84 68 236 68 236 128 C238 188 214 234 160 238 C106 234 82 188 84 128 Z"
        fill="url(#closeupFaceLight)"
        stroke="#1E1814"
        strokeWidth="3.2"
      />

      {/* Subtle facial shading: temple crease, cheek highlight, under-eye bags */}
      <ellipse cx="114" cy="176" rx="18" ry="11" fill="#F43F5E" opacity="0.16" />
      <ellipse cx="206" cy="176" rx="16" ry="10" fill="#9F1239" opacity="0.16" />
      <path d="M104 162 Q124 169 144 161" fill="none" stroke="#9A5330" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
      <path d="M176 161 Q196 169 216 162" fill="none" stroke="#74391E" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
      {/* Worried forehead wrinkles */}
      <path d="M128 96 Q160 90 192 96" fill="none" stroke="#8C4A2B" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
      <path d="M136 105 Q160 100 184 105" fill="none" stroke="#8C4A2B" strokeWidth="1.6" opacity="0.45" strokeLinecap="round" />

      {/* Askew Museum Beret */}
      <g transform="rotate(-7 160 72)">
        <path
          d="M66 96 C62 46 252 38 254 90 C226 76 100 76 66 96 Z"
          fill="url(#beretShade)"
          stroke="#0F172A"
          strokeWidth="3.2"
        />
        <path d="M88 76 Q154 58 228 74" fill="none" stroke="#60A5FA" strokeWidth="2.5" opacity="0.35" strokeLinecap="round" />
        <ellipse cx="160" cy="88" rx="88" ry="15" fill="#1E3A8A" stroke="#0F172A" strokeWidth="2.8" />
        <circle cx="162" cy="48" r="7" fill="#EAB308" stroke="#78350F" strokeWidth="2" />
        {/* Tiny gold museum pin */}
        <circle cx="114" cy="76" r="6" fill="#FACC15" stroke="#78350F" strokeWidth="1.8" />
      </g>

      {/* Arched Trembling Eyebrows */}
      <g className="animate-face-tremble">
        <path d="M100 120 Q124 100 146 116" fill="none" stroke="#2D1B12" strokeWidth="6" strokeLinecap="round" />
        <path d="M174 116 Q196 100 220 120" fill="none" stroke="#2D1B12" strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* Wide Bloodshot Panicked Eyes + Darting Pinpoint Pupils */}
      <g>
        {/* Left Eye */}
        <ellipse cx="126" cy="142" rx="22" ry="20" fill="#FFFDF9" stroke="#1E1814" strokeWidth="2.8" />
        <path d="M106 140 L114 142 M109 149 L117 146 M146 138 L139 141" stroke="#EF4444" strokeWidth="1.2" opacity="0.7" strokeLinecap="round" />
        <circle cx="126" cy="142" r="4.5" fill="#111827">
          <animate attributeName="cx" values="120;132;126;119;131;126" dur="1.15s" repeatCount="indefinite" />
        </circle>
        <circle cx="124" cy="140" r="1.4" fill="#FFFFFF">
          <animate attributeName="cx" values="118;130;124;117;129;124" dur="1.15s" repeatCount="indefinite" />
        </circle>

        {/* Right Eye */}
        <ellipse cx="194" cy="142" rx="22" ry="20" fill="#FFFDF9" stroke="#1E1814" strokeWidth="2.8" />
        <path d="M174 139 L181 142 M214 138 L206 141 M211 148 L203 146" stroke="#EF4444" strokeWidth="1.2" opacity="0.7" strokeLinecap="round" />
        <circle cx="194" cy="142" r="4.5" fill="#111827">
          <animate attributeName="cx" values="188;200;194;187;199;194" dur="1.15s" repeatCount="indefinite" />
        </circle>
        <circle cx="192" cy="140" r="1.4" fill="#FFFFFF">
          <animate attributeName="cx" values="186;198;192;185;197;192" dur="1.15s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* Nose with key-light bridge */}
      <path d="M158 140 L152 170 Q160 178 168 171" fill="none" stroke="#9A5330" strokeWidth="3" strokeLinecap="round" />
      <line x1="156" y1="142" x2="153" y2="164" stroke="#FFEAD2" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />

      {/* Quivering Worried Mouth / Clenched Teeth */}
      <g className="animate-face-tremble">
        <path
          d="M126 196 Q160 185 194 196 Q198 214 160 214 Q122 214 126 196 Z"
          fill="#FFFFFF"
          stroke="#1E1814"
          strokeWidth="2.8"
        />
        <line x1="127" y1="204" x2="193" y2="204" stroke="#1E1814" strokeWidth="1.8" />
        <line x1="141" y1="192" x2="141" y2="213" stroke="#CBD5E1" strokeWidth="1.4" />
        <line x1="154" y1="190" x2="154" y2="214" stroke="#CBD5E1" strokeWidth="1.4" />
        <line x1="167" y1="190" x2="167" y2="214" stroke="#CBD5E1" strokeWidth="1.4" />
        <line x1="180" y1="192" x2="180" y2="213" stroke="#CBD5E1" strokeWidth="1.4" />
      </g>

      {/* Glistening Sweat Bead Rolling Down Temple */}
      <g transform="translate(212, 108)">
        <g className="animate-sweat-drop" style={{ animationDuration: '1.25s' }}>
          <path
            d="M10 0 Q19 14 19 20 A9 9 0 1 1 1 20 Q1 14 10 0 Z"
            fill="url(#sweatShine)"
            stroke="#0369A1"
            strokeWidth="1.5"
          />
          <ellipse cx="7" cy="18" rx="2.2" ry="3.8" fill="#FFFFFF" opacity="0.85" />
        </g>
      </g>
    </svg>
  );
}

export const IntroCutscene: React.FC<IntroCutsceneProps> = ({
  challenge,
  originalDataUrl,
  damagedDataUrl,
  timeLimit,
  onComplete,
}) => {
  const [beat, setBeat] = useState<IntroBeat>('stroll');
  const [strollStarted, setStrollStarted] = useState(false);
  const [impacted, setImpacted] = useState(false);
  const [silenceZoomed, setSilenceZoomed] = useState(false);
  const [clockSecond, setClockSecond] = useState('00');
  const [isHalfwayTick, setIsHalfwayTick] = useState(false);

  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearAllTimers();
    onComplete();
  };

  const handleSkip = () => {
    sound.playClick();
    handleFinish();
  };

  useEffect(() => {
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    const panicSeconds = String(Math.max(0, 60 - timeLimit)).padStart(2, '0');

    // Shot 1 (0ms - 2800ms): Carefree whistling stroll + footsteps
    schedule(() => setStrollStarted(true), 40);
    schedule(() => sound.playWhistleNote(988, 0.24), 250);
    schedule(() => sound.playFootstep(), 400);
    schedule(() => sound.playWhistleNote(1175, 0.24), 850);
    schedule(() => sound.playFootstep(), 1050);
    schedule(() => {
      setClockSecond('30');
      setIsHalfwayTick(true);
      sound.playTick(false);
    }, 1400);
    schedule(() => sound.playWhistleNote(1318, 0.26), 1450);
    schedule(() => sound.playFootstep(), 1700);
    schedule(() => sound.playWhistleNote(1175, 0.28), 2050);
    schedule(() => sound.playFootstep(), 2350);

    // Shot 2 (2800ms - 3550ms): Sudden slip & rapid drop -> impact at 3120ms
    schedule(() => {
      setBeat('drop');
      sound.playSlip();
    }, 2800);

    schedule(() => {
      setImpacted(true);
      sound.playThud();
      sound.playRip();
    }, 3120);

    // Shot 3 (3550ms - 4800ms): Eerie silence inspecting the damage
    schedule(() => {
      setBeat('silence');
    }, 3550);
    schedule(() => {
      setSilenceZoomed(true);
    }, 3610);

    // Shot 4 (4800ms - 6500ms): Dramatic close-up on worried face + heartbeats
    schedule(() => {
      setBeat('closeup');
    }, 4800);
    schedule(() => sound.playHeartbeat(), 4900);
    schedule(() => sound.playHeartbeat(), 5700);

    // Shot 5 (6500ms - 7900ms): The clock strikes — crimson stamp slam
    schedule(() => {
      setBeat('stamp');
      setClockSecond(panicSeconds);
      sound.playStamp();
    }, 6500);

    schedule(() => {
      handleFinish();
    }, 7900);

    return () => {
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showDamaged = impacted || beat === 'silence' || beat === 'closeup' || beat === 'stamp';
  const impactMeta = IMPACT_META[challenge.damageType];
  const spotCount = challenge.tearPolygons.length;
  const impactSubText =
    spotCount >= 3 ? 'TRIPLE DISASTER!!' : spotCount === 2 ? 'DOUBLE SPILL!!' : impactMeta.sub;
  const isUrgentClock = beat === 'stamp';
  const secondAngle = isUrgentClock
    ? Math.max(0, 60 - timeLimit) * 6
    : isHalfwayTick
      ? 180
      : 0;

  // Camera scale + transition per shot
  let cameraScale = 'scale(1)';
  let cameraTransition = 'transform 2.8s ease-out';
  if (beat === 'stroll') {
    cameraScale = strollStarted ? 'scale(1.03)' : 'scale(1)';
    cameraTransition = 'transform 2.75s ease-out';
  } else if (beat === 'drop') {
    cameraScale = 'scale(1.04)';
    cameraTransition = 'transform 0.25s ease-out';
  } else if (beat === 'silence') {
    cameraScale = silenceZoomed ? 'scale(1.1)' : 'scale(1.04)';
    cameraTransition = 'transform 1.15s cubic-bezier(0.22, 1, 0.36, 1)';
  } else if (beat === 'stamp') {
    cameraScale = 'scale(1.05)';
    cameraTransition = 'transform 0.35s ease-out';
  }

  // Intern screen transform & transition per beat
  let internTransform = 'translateX(-340px) translateY(0px) rotate(0deg)';
  let internTransition = 'transform 2.75s linear';
  if (beat === 'stroll') {
    internTransform = strollStarted
      ? 'translateX(-118px) translateY(0px) rotate(0deg)'
      : 'translateX(-340px) translateY(0px) rotate(0deg)';
    internTransition = 'transform 2.75s linear';
  } else if (beat === 'drop' && !impacted) {
    internTransform = 'translateX(-104px) translateY(22px) rotate(-26deg)';
    internTransition = 'transform 0.3s cubic-bezier(0.55, 0.05, 0.9, 0.25)';
  } else if ((beat === 'drop' && impacted) || beat === 'silence') {
    internTransform = 'translateX(-108px) translateY(34px) rotate(-86deg)';
    internTransition = 'transform 0.14s cubic-bezier(0.55, 0.05, 0.9, 0.25)';
  } else if (beat === 'stamp') {
    internTransform = 'translateX(-195px) translateY(6px) rotate(0deg)';
    internTransition = 'transform 0.2s ease-out';
  }

  return (
    <div
      className="relative w-full h-screen min-h-[540px] overflow-hidden flex flex-col justify-between select-none bg-[#0A0807]"
      role="region"
      aria-label="Opening Museum Cutscene"
    >
      {/* Inline keyframe for fluttering torn canvas strip in Shot 3 */}
      <style>{`
        @keyframes canvasStripFlutter {
          0% { transform: translate(0px, 0px) rotate(-8deg); opacity: 0; }
          15% { opacity: 0.95; }
          50% { transform: translate(-18px, 68px) rotate(24deg); opacity: 0.95; }
          100% { transform: translate(12px, 145px) rotate(-18deg); opacity: 0; }
        }
      `}</style>

      {/* Top 2.35:1 Cinema Letterbox Bar (Always-visible Skip button lives cleanly here) */}
      <header className="relative z-50 h-8 sm:h-11 shrink-0 bg-[#080706] border-b border-white/10 px-3 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] sm:text-xs font-mono tracking-widest uppercase text-amber-100/55">
          <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="truncate">Gallery Security · Wing IV</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-[#aaa398]">
            <kbd className="px-1.5 py-0.5 rounded-[5px] bg-[#262421] border border-white/10 text-[#efe9de]">Space</kbd>
            <kbd className="px-1.5 py-0.5 rounded-[5px] bg-[#262421] border border-white/10 text-[#efe9de]">Esc</kbd>
          </span>
          <button
            type="button"
            onClick={handleSkip}
            className="h-7 px-3 rounded-lg bg-[#efe9de] hover:bg-white active:scale-[0.98] text-[#1f1b16] font-medium text-[12px] transition-[background-color,transform] duration-150 inline-flex items-center gap-1.5"
          >
            <span>Skip</span>
            <FastForward className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      {/* Center Widescreen Stage */}
      <main
        className={`relative flex-1 w-full overflow-hidden bg-[#241813] ${
          beat === 'drop' && impacted ? 'animate-screen-shake' : ''
        }`}
      >
        {/* Camera Transform Wrapper */}
        <div
          className="relative w-full h-full flex flex-col items-center justify-between"
          style={{
            transform: cameraScale,
            transition: cameraTransition,
            transformOrigin: '50% 44%',
          }}
        >
          {/* Warm Plaster Gallery Wall + Lower Wainscoting */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, #32211B 0%, #563B30 34%, #4B3229 58%, #34211A 58.2%, #291913 73%, #1F120C 73%)',
            }}
          />
          {/* Subtle Plaster Texture & Wainscot Molding */}
          <div
            className="absolute inset-x-0 top-0 bottom-[42%] opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 30%, rgba(255,235,205,0.12), transparent 50%), radial-gradient(circle at 75% 25%, rgba(255,220,180,0.08), transparent 45%)',
            }}
          />
          {/* Wainscoting chair rail & recessed panels */}
          <div className="absolute inset-x-0 top-[57.5%] h-2 bg-gradient-to-b from-[#6A4734] to-[#26160F] border-y border-[#170C07]/70 pointer-events-none" />
          <div className="absolute inset-x-0 top-[60%] bottom-[28%] px-6 sm:px-14 flex justify-between gap-6 opacity-35 pointer-events-none">
            <div className="flex-1 rounded-sm border border-[#160B06] shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)]" />
            <div className="flex-1 rounded-sm border border-[#160B06] shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)]" />
            <div className="hidden md:block flex-1 rounded-sm border border-[#160B06] shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)]" />
          </div>

          {/* Ceiling Track Lighting Rail & Fixtures */}
          <div className="absolute top-0 inset-x-0 z-10 pointer-events-none flex flex-col items-center">
            <div className="w-[72%] max-w-2xl h-1.5 bg-[#191310] border-b border-white/10 shadow-md flex justify-around items-start">
              <div className="w-4 h-5 bg-[#2A221E] border border-black/60 rounded-b-sm rotate-[14deg] origin-top shadow" />
              <div className="w-4 h-6 bg-[#2A221E] border border-black/60 rounded-b-sm shadow" />
              <div className="w-4 h-5 bg-[#2A221E] border border-black/60 rounded-b-sm -rotate-[14deg] origin-top shadow" />
            </div>
          </div>

          {/* Warm Volumetric Skylight / Track-Light Beams */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-[560px] sm:w-[760px] h-[78%] pointer-events-none opacity-70"
            style={{
              background:
                'conic-gradient(from 180deg at 50% 0%, transparent 140deg, rgba(255, 232, 178, 0.22) 166deg, rgba(255, 246, 214, 0.36) 180deg, rgba(255, 232, 178, 0.22) 194deg, transparent 220deg)',
            }}
          />

          {/* Soft Radial Spotlight Halo Behind Artwork */}
          <div
            className="absolute top-[16%] left-1/2 -translate-x-1/2 w-[360px] sm:w-[500px] h-[300px] sm:h-[380px] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(255,241,200,0.34) 0%, rgba(255,214,140,0.12) 48%, transparent 74%)',
            }}
          />

          {/* Floating Golden Dust Motes in Sunlight Rays */}
          <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
            {DUST_MOTES.map((mote, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-amber-200/75 animate-dust-float blur-[0.4px]"
                style={{
                  left: mote.left,
                  top: mote.top,
                  width: `${mote.size}px`,
                  height: `${mote.size}px`,
                  animationDelay: mote.delay,
                  animationDuration: mote.dur,
                }}
              />
            ))}
          </div>

          {/* Polished Parquet Wooden Floor (bottom 27%) */}
          <div
            className="absolute inset-x-0 bottom-0 h-[27%] border-t-4 border-[#180D07]"
            style={{
              background: 'linear-gradient(180deg, #744626 0%, #5B3419 42%, #3B200F 100%)',
            }}
          >
            {/* Parquet herringbone / plank pattern */}
            <div
              className="w-full h-full opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(22,10,4,0.6) 0px, rgba(22,10,4,0.6) 2px, transparent 2px, transparent 76px), repeating-linear-gradient(0deg, rgba(22,10,4,0.32) 0px, rgba(22,10,4,0.32) 1px, transparent 1px, transparent 22px)',
              }}
            />
            {/* Soft Floor Reflection of Framed Painting & Wall Spotlight */}
            <div className="absolute top-1 left-1/2 -translate-x-1/2 w-56 sm:w-72 h-24 overflow-hidden opacity-[0.16] blur-[2.5px] pointer-events-none">
              <img
                src={showDamaged ? damagedDataUrl : originalDataUrl}
                alt=""
                aria-hidden="true"
                className="w-40 sm:w-52 mx-auto object-contain scale-y-[-0.7] border-4 border-amber-400/70"
              />
            </div>
            {/* Glossy floor spotlight sheen */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-80 sm:w-[440px] h-14 rounded-full bg-amber-100/20 blur-lg pointer-events-none" />
          </div>

          {/* Stage Top Overlay: Memory Reference Badge + Gallery Wall Clock */}
          <div className="relative z-20 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-3 sm:pt-5 flex items-start justify-between gap-3">
            {/* Top-left Status & Artwork Placard */}
            <div className="max-w-[66%] sm:max-w-md">
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wider uppercase shadow-lg border transition-colors duration-300 ${
                  beat === 'stroll'
                    ? 'bg-amber-400/95 text-[#1E1814] border-amber-100'
                    : 'bg-[#991B1B]/95 text-amber-50 border-red-300'
                }`}
              >
                <span>
                  {beat === 'stroll' ? '8:59 AM · MEMORIZE THE ORIGINAL' : 'GALLERY EMERGENCY'}
                </span>
              </div>
              <div className="mt-1.5 bg-black/55 backdrop-blur-sm border border-amber-200/25 rounded-lg px-3 py-1.5 text-amber-50 shadow-lg">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-serif font-bold text-xs sm:text-base leading-tight text-amber-200 truncate">
                    {challenge.painting.title}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black tracking-wider uppercase border shrink-0 shadow ${
                      challenge.difficulty.isBoss
                        ? 'bg-gradient-to-r from-[#881337] via-[#B91C1C] to-[#B45309] text-amber-200 border-amber-300 ring-1 ring-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                        : 'bg-[#2A1912]/90 text-amber-200 border-amber-400/45'
                    }`}
                  >
                    {challenge.difficulty.isBoss && !challenge.difficulty.badge.includes('👑') && (
                      <span aria-hidden="true">👑</span>
                    )}
                    <span>{challenge.difficulty.badge}</span>
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-amber-100/75 truncate mt-0.5">
                  {challenge.painting.artist} ({challenge.painting.year}) · {challenge.painting.museum}
                </p>
              </div>
            </div>

            {/* Classy Gallery Wall Clock */}
            <div
              className={`flex flex-col items-center transition-transform duration-300 ${
                isUrgentClock ? 'scale-110 sm:scale-120' : 'scale-100'
              }`}
            >
              <div
                className={`relative p-1.5 rounded-full shadow-2xl border-2 transition-colors ${
                  isUrgentClock
                    ? 'bg-red-700 border-red-300 ring-4 ring-red-500/60 animate-pulse'
                    : 'bg-gradient-to-br from-amber-200 via-amber-500 to-amber-900 border-amber-200/80'
                }`}
              >
                <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-16 sm:h-16">
                  <circle cx="40" cy="40" r="35" fill="#FCF8EE" stroke="#5C3D12" strokeWidth="3" />
                  {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                    <line
                      key={deg}
                      x1="40"
                      y1="9"
                      x2="40"
                      y2="13"
                      stroke="#5C3D12"
                      strokeWidth={deg % 90 === 0 ? '2.5' : '1.3'}
                      transform={`rotate(${deg} 40 40)`}
                    />
                  ))}
                  <line x1="40" y1="40" x2="23" y2="39" stroke="#1E1814" strokeWidth="3.2" strokeLinecap="round" />
                  <line x1="40" y1="40" x2="37" y2="15" stroke="#1E1814" strokeWidth="2.4" strokeLinecap="round" />
                  <line
                    x1="40"
                    y1="40"
                    x2="40"
                    y2="12"
                    stroke="#DC2626"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    transform={`rotate(${secondAngle} 40 40)`}
                  />
                  <circle cx="40" cy="40" r="3" fill="#B45309" />
                </svg>
              </div>
              <div
                className={`mt-1 px-2 py-0.5 rounded font-mono font-extrabold text-[10px] sm:text-xs shadow border ${
                  isUrgentClock
                    ? 'bg-red-600 text-white border-red-200 animate-pulse'
                    : 'bg-[#18120E]/90 text-amber-200 border-amber-400/40'
                }`}
              >
                8:59:{clockSecond} AM
              </div>
            </div>
          </div>

          {/* Centerpiece: Gilded Framed Masterpiece */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto px-4 pb-16 sm:pb-20">
            <div className="relative">
              <div className="museum-frame">
                <div className="museum-frame-inner bg-[#19120A]">
                  <img
                    src={showDamaged ? damagedDataUrl : originalDataUrl}
                    alt={challenge.painting.title}
                    className="block max-h-[34vh] sm:max-h-[43vh] w-auto object-contain rounded-[1px]"
                  />
                </div>
              </div>

              {/* Brass Plaque */}
              <div className="brass-plaque mx-auto mt-2 px-3 py-1 rounded text-center max-w-[220px]">
                <p className="font-serif font-bold text-[10px] sm:text-xs text-[#2B1B07] truncate">
                  {challenge.painting.title}
                </p>
              </div>

              {/* Shot 2 Off-Center Impact Burst + Flying Canvas Fibers / Droplets */}
              {beat === 'drop' && impacted && (
                <div className="absolute top-[22%] -left-10 sm:-left-14 pointer-events-none z-30 flex items-center justify-center">
                  <svg viewBox="0 0 220 140" className="w-44 sm:w-56 drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]">
                    <polygon
                      points="110,4 134,34 176,12 168,52 214,62 178,90 202,126 154,116 138,138 110,114 78,138 66,112 20,124 44,86 6,62 52,50 42,14 86,34"
                      fill="#FACC15"
                      stroke="#1E1814"
                      strokeWidth="4"
                    />
                    <text
                      x="110"
                      y="74"
                      textAnchor="middle"
                      fill={impactMeta.bg}
                      fontSize="30"
                      fontWeight="900"
                      fontFamily="sans-serif"
                      stroke="#1E1814"
                      strokeWidth="1.5"
                      transform="rotate(-7 110 74)"
                    >
                      {impactMeta.label}
                    </text>
                    <text
                      x="110"
                      y="98"
                      textAnchor="middle"
                      fill="#1E1814"
                      fontSize={spotCount >= 2 ? '11' : '13'}
                      fontWeight="900"
                      fontFamily="monospace"
                      transform="rotate(-7 110 98)"
                    >
                      {impactSubText}
                    </text>
                  </svg>

                  {IMPACT_DEBRIS.map((d, idx) => (
                    <div
                      key={idx}
                      className="absolute rounded-sm border border-black/25 shadow"
                      style={{
                        width: `${d.w}px`,
                        height: `${d.h}px`,
                        backgroundColor: impactMeta.dropletColor,
                        transform: `translate(${d.x}px, ${d.y}px) rotate(${d.rot}deg)`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Shot 3: Single tiny torn canvas strip fluttering gently downward */}
              {beat === 'silence' && (
                <div
                  className="absolute top-[52%] left-[18%] z-30 pointer-events-none"
                  style={{ animation: 'canvasStripFlutter 1.25s ease-in-out forwards' }}
                >
                  <svg viewBox="0 0 24 34" className="w-4 h-6 drop-shadow">
                    <path
                      d="M4 2 L19 4 L16 14 L21 23 L8 31 L3 18 Z"
                      fill="#E8DEC6"
                      stroke="#8C7355"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
              )}

              {/* Shot 5: Bold Crimson Stamp Slam Centered Cleanly Over Frame */}
              {beat === 'stamp' && (
                <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 z-40 w-[90vw] max-w-md pointer-events-none">
                  <div className="animate-stamp-slam bg-[#B91C1C]/95 border-4 border-red-200 text-white px-4 py-3 sm:px-6 sm:py-3.5 rounded-xl shadow-[0_18px_40px_rgba(0,0,0,0.72)] text-center">
                    <p className="font-mono font-extrabold text-sm sm:text-lg tracking-wider uppercase drop-shadow">
                      DOORS OPEN IN {timeLimit} SECONDS — FIX IT!
                    </p>
                    <p className="text-[11px] sm:text-xs text-red-100 font-semibold mt-1 line-clamp-2">
                      {challenge.incidentHeadline}
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-300 text-[#1E1814] font-mono font-black text-[10px] sm:text-xs tracking-wide uppercase shadow border border-amber-100">
                      <span>
                        {spotCount === 1
                          ? `1 SPOT RUINED — VIP: ${challenge.difficulty.vipShortTitle}`
                          : `${spotCount} SPOTS RUINED — VIP: ${challenge.difficulty.vipShortTitle}`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Brass Stanchions with Velvet Ropes */}
          <svg
            viewBox="0 0 120 110"
            className="hidden sm:block absolute bottom-[12%] left-4 md:left-12 w-24 h-24 z-10 pointer-events-none drop-shadow-lg"
          >
            <ellipse cx="22" cy="98" rx="14" ry="5" fill="#78350F" />
            <rect x="19" y="34" width="6" height="64" fill="#D4A646" stroke="#6B440C" strokeWidth="1.5" />
            <circle cx="22" cy="30" r="8" fill="#F4CE6A" stroke="#6B440C" strokeWidth="1.5" />
            <ellipse cx="98" cy="98" rx="14" ry="5" fill="#78350F" />
            <rect x="95" y="34" width="6" height="64" fill="#D4A646" stroke="#6B440C" strokeWidth="1.5" />
            <circle cx="98" cy="30" r="8" fill="#F4CE6A" stroke="#6B440C" strokeWidth="1.5" />
            <path d="M25 42 Q60 72 95 42" fill="none" stroke="#881313" strokeWidth="7" strokeLinecap="round" />
            <path d="M25 42 Q60 72 95 42" fill="none" stroke="#DC2626" strokeWidth="2.3" strokeLinecap="round" />
          </svg>
          <svg
            viewBox="0 0 120 110"
            className="hidden sm:block absolute bottom-[12%] right-4 md:right-12 w-24 h-24 z-10 pointer-events-none drop-shadow-lg"
          >
            <ellipse cx="22" cy="98" rx="14" ry="5" fill="#78350F" />
            <rect x="19" y="34" width="6" height="64" fill="#D4A646" stroke="#6B440C" strokeWidth="1.5" />
            <circle cx="22" cy="30" r="8" fill="#F4CE6A" stroke="#6B440C" strokeWidth="1.5" />
            <ellipse cx="98" cy="98" rx="14" ry="5" fill="#78350F" />
            <rect x="95" y="34" width="6" height="64" fill="#D4A646" stroke="#6B440C" strokeWidth="1.5" />
            <circle cx="98" cy="30" r="8" fill="#F4CE6A" stroke="#6B440C" strokeWidth="1.5" />
            <path d="M25 42 Q60 72 95 42" fill="none" stroke="#881313" strokeWidth="7" strokeLinecap="round" />
            <path d="M25 42 Q60 72 95 42" fill="none" stroke="#DC2626" strokeWidth="2.3" strokeLinecap="round" />
          </svg>

          {/* Foreshadowing Floor Hazard: Gleaming Wet-Floor Puddle + Stray Banana Peel + Wet-Floor Cone */}
          <div className="absolute bottom-[13%] left-1/2 -translate-x-28 sm:-translate-x-32 z-10 pointer-events-none flex items-end gap-1.5">
            {/* Compact Yellow Wet-Floor Caution Cone / Sign */}
            <svg
              viewBox="0 0 38 46"
              className="w-7 h-8 sm:w-8 sm:h-10 drop-shadow-[0_3px_5px_rgba(0,0,0,0.55)] -mr-2"
              style={{
                transform: beat !== 'stroll' ? 'translate(-12px, 4px) rotate(-58deg)' : 'none',
                transition: 'transform 0.25s ease-out',
              }}
            >
              <polygon points="10,6 28,6 34,42 4,42" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" strokeLinejoin="round" />
              <polygon points="19,12 27,28 11,28" fill="#FEF08A" stroke="#1E1814" strokeWidth="1.6" strokeLinejoin="round" />
              <rect x="18" y="17" width="2" height="6" rx="1" fill="#1E1814" />
              <circle cx="19" cy="25.5" r="1.2" fill="#1E1814" />
            </svg>

            {/* Glossy Wet Puddle */}
            <svg viewBox="0 0 120 42" className="w-24 h-8 sm:w-28 sm:h-9">
              <ellipse cx="60" cy="22" rx="52" ry="13" fill="rgba(186, 230, 253, 0.42)" stroke="rgba(224, 242, 254, 0.55)" strokeWidth="1.5" />
              <ellipse cx="44" cy="18" rx="18" ry="4" fill="rgba(255, 255, 255, 0.52)" />
              <ellipse cx="78" cy="25" rx="9" ry="2.2" fill="rgba(255, 255, 255, 0.4)" />
            </svg>

            {/* Tiny Stray Banana Peel */}
            <svg
              viewBox="0 0 64 40"
              className="w-10 h-6 sm:w-12 sm:h-7 -ml-10 drop-shadow-[0_3px_4px_rgba(0,0,0,0.5)]"
              style={{
                transform: beat !== 'stroll' ? 'translate(-22px, -8px) rotate(-42deg)' : 'none',
                transition: 'transform 0.25s ease-out',
              }}
            >
              <path d="M30 8 Q20 22 6 28 Q18 34 30 22 Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
              <path d="M31 8 Q42 22 58 27 Q46 34 32 22 Z" fill="#FDE047" stroke="#854D0E" strokeWidth="2" />
              <path d="M30 8 Q34 24 38 34 Q27 35 26 22 Z" fill="#EAB308" stroke="#854D0E" strokeWidth="2" />
              <rect x="28" y="3" width="5" height="6" rx="1.5" fill="#713F12" />
            </svg>
          </div>

          {/* Animated Museum Intern */}
          <div
            className="absolute bottom-[8%] left-1/2 z-20 pointer-events-none"
            style={{
              transform: internTransform,
              transition: internTransition,
              transformOrigin: '50% 65%',
            }}
          >
            <div className={beat === 'stroll' ? 'animate-slow-walk' : ''}>
              {/* Floating Musical Notes while Whistling */}
              {beat === 'stroll' && (
                <div className="absolute -top-4 right-1 pointer-events-none">
                  <span className="inline-block text-amber-200 font-bold text-base sm:text-lg drop-shadow animate-whistle-float">
                    ♪
                  </span>
                  <span
                    className="inline-block ml-2 text-amber-300 font-bold text-lg sm:text-xl drop-shadow animate-whistle-float"
                    style={{ animationDelay: '0.65s' }}
                  >
                    ♫
                  </span>
                </div>
              )}

              {/* Sweat drops in Shot 5 */}
              {beat === 'stamp' && (
                <div className="absolute -top-2 inset-x-2 flex justify-between pointer-events-none">
                  <svg viewBox="0 0 16 24" className="w-3.5 h-5 animate-sweat-drop">
                    <path d="M8 2 Q14 12 14 16 A6 6 0 1 1 2 16 Q2 12 8 2 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
                  </svg>
                  <svg viewBox="0 0 16 24" className="w-3.5 h-5 animate-sweat-drop" style={{ animationDelay: '0.35s' }}>
                    <path d="M8 2 Q14 12 14 16 A6 6 0 1 1 2 16 Q2 12 8 2 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
                  </svg>
                </div>
              )}

              <InternFullBody beat={beat} impacted={impacted} prop={challenge.prop} />
            </div>
          </div>
        </div>

        {/* Shot 4 (4800ms - 6500ms): HARD CINEMATIC CUT — Dramatic Close-Up Overlay */}
        {beat === 'closeup' && (
          <div className="absolute inset-0 z-30 bg-[#0D0908] flex items-center justify-center overflow-hidden">
            {/* Soft out-of-focus reflection of ruined painting in dark background */}
            <img
              src={damagedDataUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md scale-125 pointer-events-none"
            />
            {/* Warm side-light + moody dark vignette */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 28% 38%, rgba(255, 206, 140, 0.24) 0%, rgba(22, 13, 10, 0.65) 52%, rgba(5, 4, 4, 0.96) 100%)',
              }}
            />
            <div className="relative z-10 animate-closeup-zoom flex items-center justify-center">
              <DramaticCloseupPortrait />
            </div>
          </div>
        )}

        {/* Cinematic Film Vignette Overlay */}
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 54%, rgba(6, 4, 3, 0.65) 100%)',
          }}
        />

        {/* Cinema Subtitle Bar above Lower Letterbox Bar */}
        <div className="absolute bottom-2.5 sm:bottom-3.5 inset-x-0 z-40 px-4 flex justify-center pointer-events-none">
          <p className="max-w-xl text-center text-xs sm:text-sm md:text-base font-medium tracking-wide text-amber-50 bg-black/75 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/10 shadow-xl">
            {SUBTITLE_BY_BEAT[beat]}
          </p>
        </div>
      </main>

      {/* Bottom 2.35:1 Cinema Letterbox Bar */}
      <footer className="relative z-50 h-8 sm:h-11 shrink-0 bg-[#080706] border-t border-white/10 px-4 sm:px-6 flex items-center justify-center">
        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-amber-100/35">
          Museum Forger · Opening Sequence
        </span>
      </footer>
    </div>
  );
};
