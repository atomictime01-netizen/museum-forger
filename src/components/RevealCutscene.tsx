import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import { DailyChallenge, ScoreBreakdown, VerdictTier } from '../types';
import { sound } from '../utils/sound';

export interface RevealCutsceneProps {
  challenge: DailyChallenge;
  forgedDataUrl: string;
  score: ScoreBreakdown;
  onComplete: () => void;
}

type CutsceneAct = 'doors' | 'crowd' | 'vip_emerge' | 'suspense' | 'verdict';

const SUBTITLES: Record<
  CutsceneAct,
  (tier: VerdictTier, isBoss?: boolean, level?: number) => string
> = {
  doors: (_tier, isBoss) =>
    isBoss
      ? '9:00 AM. The Grand Jury doors slam open for the Final Boss inspection!'
      : '9:00 AM. The doors are open.',
  crowd: () => 'Hundreds of art lovers rush in with cameras rolling...',
  vip_emerge: (_tier, isBoss, level) => {
    if (isBoss) return 'The crowd parts. THE FORENSIC ART TRIBUNAL has arrived!!';
    if (level === 1) return 'The crowd parts. Sleepy tourists and a school field trip wander in.';
    if (level === 2) return 'The crowd parts. The City Mayor and press influencers arrive!';
    if (level === 3) return 'The crowd parts. Chief Curator Monsieur Snob demands a closer look!';
    return 'The crowd parts. A surprise VIP inspection has arrived.';
  },
  suspense: (_tier, isBoss) =>
    isBoss
      ? 'Dr. Vance sweeps a 365nm UV Forensic Beam across your restoration…'
      : 'Silence falls over the gallery. Do they believe it’s real?',
  verdict: (tier, isBoss) => {
    switch (tier) {
      case 'S':
        return isBoss
          ? 'IMPOSSIBLE!! You fooled the Forensic Art Tribunal!!'
          : 'Unbelievable! The forgery passed the highest inspection in the land.';
      case 'AB':
        return isBoss
          ? 'UV scanner blinked green! The Grand Jury barely bought it!'
          : 'Close enough. Nobody noticed the missing brushstrokes.';
      case 'C':
        return isBoss
          ? 'UV SCAN FAILED! The Forensic Tribunal spotted your fresh paint!'
          : 'Uh oh. The Chief Curator spotted something very wrong.';
      case 'DUCT_TAPE':
        return 'CODE RED! Someone spotted silver duct tape on a priceless treasure!';
      case 'F':
        return isBoss
          ? 'GRAND JURY CATASTROPHE! Interpol and the Louvre are in pursuit!'
          : 'CODE RED! This has escalated into an international art incident!';
    }
  },
};

const CONFETTI_PIECES = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 2.7 + (i % 5) * 3.5) % 98}%`,
  delay: `${(i % 8) * 0.12}s`,
  duration: `${2.0 + (i % 4) * 0.32}s`,
  color: ['#FACC15', '#C81E2B', '#FDE68A', '#FB923C', '#FFFFFF'][i % 5],
  size: 8 + (i % 4) * 3,
}));

const DUST_MOTES = [
  { left: '22%', top: '26%', size: 4, delay: '0s' },
  { left: '34%', top: '42%', size: 3, delay: '0.8s' },
  { left: '46%', top: '18%', size: 5, delay: '1.6s' },
  { left: '55%', top: '36%', size: 3, delay: '0.4s' },
  { left: '66%', top: '22%', size: 4, delay: '1.2s' },
  { left: '74%', top: '44%', size: 3, delay: '2.0s' },
];

interface VisitorSpec {
  coat: string;
  scarf?: string;
  beret?: string;
  hair: string;
  skin: string;
  item: 'dslr' | 'phone' | 'guide';
  row: 'back' | 'front';
  bounceDelay: string;
  flashTrigger?: number;
}

const LEFT_CROWD: VisitorSpec[] = [
  {
    coat: '#1E293B',
    scarf: '#991B1B',
    hair: '#451A03',
    skin: '#FDBA74',
    item: 'phone',
    row: 'back',
    bounceDelay: '0s',
  },
  {
    coat: '#0F766E',
    beret: '#1E1B4B',
    hair: '#1E293B',
    skin: '#FED7AA',
    item: 'dslr',
    row: 'front',
    bounceDelay: '0.14s',
    flashTrigger: 1,
  },
  {
    coat: '#4C1D95',
    scarf: '#F59E0B',
    hair: '#F59E0B',
    skin: '#D97706',
    item: 'guide',
    row: 'back',
    bounceDelay: '0.26s',
  },
  {
    coat: '#7F1D1D',
    hair: '#27272A',
    skin: '#FDBA74',
    item: 'dslr',
    row: 'front',
    bounceDelay: '0.09s',
    flashTrigger: 3,
  },
  {
    coat: '#334155',
    beret: '#9F1239',
    hair: '#9A3412',
    skin: '#FED7AA',
    item: 'phone',
    row: 'back',
    bounceDelay: '0.21s',
  },
];

const RIGHT_CROWD: VisitorSpec[] = [
  {
    coat: '#1E3A8A',
    scarf: '#EAB308',
    hair: '#18181B',
    skin: '#A16207',
    item: 'dslr',
    row: 'front',
    bounceDelay: '0.06s',
    flashTrigger: 2,
  },
  {
    coat: '#065F46',
    beret: '#0F172A',
    hair: '#E2E8F0',
    skin: '#FED7AA',
    item: 'phone',
    row: 'back',
    bounceDelay: '0.18s',
  },
  {
    coat: '#78350F',
    scarf: '#DC2626',
    hair: '#451A03',
    skin: '#FDBA74',
    item: 'guide',
    row: 'back',
    bounceDelay: '0.3s',
  },
  {
    coat: '#312E81',
    hair: '#27272A',
    skin: '#D97706',
    item: 'dslr',
    row: 'front',
    bounceDelay: '0.12s',
    flashTrigger: 4,
  },
  {
    coat: '#374151',
    beret: '#B45309',
    hair: '#78350F',
    skin: '#FED7AA',
    item: 'phone',
    row: 'back',
    bounceDelay: '0.24s',
  },
];

function SpeechBubble({
  text,
  tone = 'light',
  tail = 'center',
  className = '',
}: {
  text: string;
  tone?: 'light' | 'urgent' | 'gold' | 'whisper';
  tail?: 'center' | 'left' | 'right';
  className?: string;
}) {
  const colors =
    tone === 'urgent'
      ? 'bg-red-600 text-white border-red-200'
      : tone === 'gold'
        ? 'bg-amber-100 text-[#1E1814] border-amber-500'
        : tone === 'whisper'
          ? 'bg-stone-900/90 text-amber-100 border-amber-400/50 italic'
          : 'bg-white text-[#1E1814] border-[#1E1814]';

  const tailPos =
    tail === 'left'
      ? 'left-4'
      : tail === 'right'
        ? 'right-4'
        : 'left-1/2 -translate-x-1/2';

  return (
    <div
      className={`relative px-2.5 py-1.5 rounded-xl border-2 shadow-xl text-[10px] sm:text-xs font-bold leading-snug max-w-[148px] sm:max-w-[196px] text-center ${colors} ${className}`}
    >
      <span>{text}</span>
      <div
        className={`absolute -bottom-2 w-3 h-3 rotate-45 border-r-2 border-b-2 ${tailPos} ${colors}`}
      />
    </div>
  );
}

function CrowdVisitor({
  visitor,
  isBouncing,
  flashActive,
  hideOnXs,
}: {
  visitor: VisitorSpec;
  isBouncing: boolean;
  flashActive: boolean;
  hideOnXs: boolean;
}) {
  const scaleClass = visitor.row === 'back' ? 'scale-90 opacity-85 -mb-1' : 'scale-100 z-10';
  return (
    <div
      className={`relative ${hideOnXs ? 'hidden sm:block' : ''} ${scaleClass} ${
        isBouncing ? 'animate-crowd-bounce' : ''
      }`}
      style={{ animationDelay: visitor.bounceDelay }}
    >
      {/* Individual Camera Flash Burst */}
      {flashActive && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 pointer-events-none z-30">
          <div className="w-10 h-10 rounded-full bg-amber-100/95 blur-[2px] animate-camera-flash" />
          <svg viewBox="0 0 32 32" className="w-8 h-8 -mt-9 mx-auto animate-camera-flash">
            <polygon
              points="16,0 19,13 32,16 19,19 16,32 13,19 0,16 13,13"
              fill="#FEF9C3"
            />
          </svg>
        </div>
      )}

      <svg viewBox="0 0 64 88" className="w-10 h-14 sm:w-[52px] sm:h-[72px] md:w-14 md:h-[76px] drop-shadow-md overflow-visible">
        {/* Tailored Coat Shoulders */}
        <path d="M10 86 Q13 48 32 48 Q51 48 54 86 Z" fill={visitor.coat} stroke="#14110F" strokeWidth="2" />
        {/* Lapels */}
        <polygon points="24,49 32,65 32,49" fill="#0F172A" opacity="0.35" />
        <polygon points="40,49 32,65 32,49" fill="#0F172A" opacity="0.35" />

        {/* Scarf */}
        {visitor.scarf && (
          <g>
            <rect x="22" y="45" width="20" height="8" rx="4" fill={visitor.scarf} stroke="#14110F" strokeWidth="1.4" />
            <path d="M34 50 L39 67 L32 69 L29 52 Z" fill={visitor.scarf} stroke="#14110F" strokeWidth="1.3" />
          </g>
        )}

        {/* Head */}
        <circle cx="32" cy="30" r="13.5" fill={visitor.skin} stroke="#14110F" strokeWidth="2" />

        {/* Hair */}
        <path d="M18 28 Q20 12 32 13 Q44 12 46 28 Q38 20 32 21 Q24 20 18 28 Z" fill={visitor.hair} />

        {/* Beret */}
        {visitor.beret && (
          <g>
            <ellipse cx="31" cy="17" rx="15" ry="5" transform="rotate(-10 31 17)" fill={visitor.beret} stroke="#14110F" strokeWidth="1.5" />
            <circle cx="30" cy="11.5" r="2" fill={visitor.beret} />
          </g>
        )}

        {/* Eyes */}
        <circle cx="27" cy="30" r="1.7" fill="#1E1814" />
        <circle cx="37" cy="30" r="1.7" fill="#1E1814" />

        {/* Camera / Smartphone / Catalog */}
        {visitor.item === 'phone' && (
          <g>
            <rect x="41" y="34" width="11" height="17" rx="2.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.3" />
            <rect x="43" y="36.5" width="7" height="11" fill="#38BDF8" />
            <circle cx="46.5" cy="38" r="1.4" fill="#E0F2FE" />
          </g>
        )}
        {visitor.item === 'dslr' && (
          <g>
            <rect x="19" y="42" width="26" height="15" rx="3" fill="#18181B" stroke="#CBD5E1" strokeWidth="1.4" />
            <circle cx="32" cy="49.5" r="5" fill="#0284C7" stroke="#F8FAFC" strokeWidth="1.6" />
            <circle cx="30.5" cy="48" r="1.5" fill="#BAE6FD" />
            <rect x="37" y="38.5" width="6" height="3.5" rx="1" fill={flashActive ? '#FEF08A' : '#FACC15'} />
          </g>
        )}
        {visitor.item === 'guide' && (
          <g>
            <polygon points="8,46 22,42 24,60 10,64" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.3" />
            <line x1="12" y1="50" x2="20" y2="48" stroke="#B45309" strokeWidth="1.4" />
            <line x1="13" y1="54" x2="21" y2="52" stroke="#B45309" strokeWidth="1.4" />
          </g>
        )}
      </svg>
    </div>
  );
}

function SleepyTouristSvg({
  isVerdict,
  isBusted,
  isDisaster,
}: {
  isVerdict: boolean;
  isBusted: boolean;
  isDisaster: boolean;
}) {
  const shocked = isVerdict && (isBusted || isDisaster);
  return (
    <svg
      viewBox="0 0 96 132"
      className="w-14 h-20 sm:w-[78px] sm:h-[112px] md:w-[86px] md:h-[120px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.48)]"
    >
      {/* Khaki Shorts & Legs */}
      <rect x="30" y="92" width="12" height="32" rx="4" fill="#FDBA74" />
      <rect x="52" y="92" width="12" height="32" rx="4" fill="#FDBA74" />
      <rect x="27" y="84" width="18" height="16" rx="3" fill="#D6B882" stroke="#78582B" strokeWidth="1.5" />
      <rect x="49" y="84" width="18" height="16" rx="3" fill="#D6B882" stroke="#78582B" strokeWidth="1.5" />
      {/* Sandals */}
      <ellipse cx="36" cy="126" rx="9" ry="4" fill="#78350F" />
      <ellipse cx="58" cy="126" rx="9" ry="4" fill="#78350F" />

      {/* Bright Teal Floral Hawaiian Shirt */}
      <rect x="24" y="48" width="46" height="42" rx="9" fill="#0D9488" stroke="#115E59" strokeWidth="2.2" />
      {/* Tropical Flower & Leaf Motifs */}
      <circle cx="34" cy="60" r="4.5" fill="#FB7185" />
      <circle cx="34" cy="60" r="1.7" fill="#FEF08A" />
      <circle cx="58" cy="66" r="5" fill="#FACC15" />
      <circle cx="58" cy="66" r="1.8" fill="#DC2626" />
      <circle cx="38" cy="78" r="4" fill="#FDE047" />
      <ellipse cx="54" cy="55" rx="5" ry="2.4" transform="rotate(-25 54 55)" fill="#34D399" />
      <ellipse cx="29" cy="72" rx="4.5" ry="2" transform="rotate(20 29 72)" fill="#34D399" />

      {/* Arms */}
      <path d="M24 56 L17 78 M70 56 L77 78" stroke="#0D9488" strokeWidth="9.5" strokeLinecap="round" />
      <circle cx="17" cy="80" r="4.5" fill="#FDBA74" />
      <circle cx="77" cy="80" r="4.5" fill="#FDBA74" />

      {/* Tourist Camera / Binoculars on Neck Strap */}
      <path d="M36 48 L42 66 M58 48 L52 66" stroke="#1E293B" strokeWidth="2" />
      <rect x="37" y="64" width="20" height="12" rx="3" fill="#1E293B" stroke="#CBD5E1" strokeWidth="1.4" />
      <circle cx="47" cy="70" r="4" fill="#38BDF8" stroke="#E2E8F0" strokeWidth="1.3" />

      {/* Head */}
      <circle cx="47" cy="30" r="16.5" fill="#FDBA74" stroke="#1E1814" strokeWidth="2.2" />
      {/* Sunburned Cheeks */}
      <ellipse cx="36" cy="34" rx="4" ry="2.2" fill="#FB7185" opacity="0.4" />
      <ellipse cx="58" cy="34" rx="4" ry="2.2" fill="#FB7185" opacity="0.4" />

      {/* Oversized Straw Sunhat */}
      <ellipse cx="47" cy="18" rx="31" ry="6.5" fill="#FDE047" stroke="#A16207" strokeWidth="2" />
      <path d="M28 17 Q32 3 47 3 Q62 3 66 17 Z" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
      <rect x="29" y="13" width="36" height="4" rx="1.5" fill="#E11D48" />

      {/* Eyes & Expression */}
      {shocked ? (
        <g>
          <circle cx="40" cy="29" r="3.5" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.5" />
          <circle cx="54" cy="29" r="3.5" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.5" />
          <circle cx="40" cy="29" r="1.4" fill="#1E1814" />
          <circle cx="54" cy="29" r="1.4" fill="#1E1814" />
          <ellipse cx="47" cy="39" rx="4.5" ry="5" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.4" />
        </g>
      ) : (
        <g>
          {/* Happy squinting eyes */}
          <path d="M36 29 Q40 25 44 29" fill="none" stroke="#1E1814" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M50 29 Q54 25 58 29" fill="none" stroke="#1E1814" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M41 37 Q47 42 53 37" fill="none" stroke="#1E1814" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function SchoolChaperoneSvg({
  isVerdict,
  isBusted,
  isDisaster,
}: {
  isVerdict: boolean;
  isBusted: boolean;
  isDisaster: boolean;
}) {
  const shocked = isVerdict && (isBusted || isDisaster);
  return (
    <svg
      viewBox="0 0 96 132"
      className="w-[52px] h-20 sm:w-[76px] sm:h-[110px] md:w-[84px] md:h-[118px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.48)]"
    >
      {/* Trousers */}
      <rect x="31" y="92" width="12" height="34" rx="4" fill="#334155" />
      <rect x="51" y="92" width="12" height="34" rx="4" fill="#334155" />
      {/* Shirt + Khaki Chaperone Vest */}
      <rect x="26" y="48" width="44" height="47" rx="8" fill="#F8FAFC" stroke="#1E1814" strokeWidth="2" />
      <path d="M27 48 L41 48 L48 64 L55 48 L69 48 L70 93 L26 93 Z" fill="#C2A26B" stroke="#78582B" strokeWidth="2" />
      {/* Vest Pockets */}
      <rect x="31" y="72" width="12" height="10" rx="2" fill="#A6854F" stroke="#6B4C1E" strokeWidth="1.2" />
      <rect x="53" y="72" width="12" height="10" rx="2" fill="#A6854F" stroke="#6B4C1E" strokeWidth="1.2" />

      {/* Arms + Clipboard */}
      <path d="M26 56 L19 78" stroke="#F8FAFC" strokeWidth="8.5" strokeLinecap="round" />
      <path d="M70 56 Q80 68 73 78" fill="none" stroke="#F8FAFC" strokeWidth="8.5" strokeLinecap="round" />
      <g transform="translate(65, 58) rotate(8)">
        <rect x="0" y="0" width="22" height="28" rx="2.5" fill="#92400E" stroke="#451A03" strokeWidth="1.6" />
        <rect x="6" y="-2" width="10" height="4" rx="1" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
        <rect x="2.5" y="4" width="17" height="21" fill="#FFFBEB" />
        <line x1="5" y1="9" x2="17" y2="9" stroke="#64748B" strokeWidth="1.4" />
        <line x1="5" y1="14" x2="16" y2="14" stroke="#64748B" strokeWidth="1.4" />
        <line x1="5" y1="19" x2="14" y2="19" stroke="#64748B" strokeWidth="1.4" />
      </g>

      {/* Head */}
      <circle cx="48" cy="28" r="16.5" fill="#FED7AA" stroke="#1E1814" strokeWidth="2.2" />
      {/* Hair + Bun */}
      <circle cx="48" cy="9" r="7" fill="#78350F" stroke="#1E1814" strokeWidth="1.6" />
      <path d="M31 25 Q35 10 48 11 Q61 10 65 25 Q56 17 48 18 Q40 17 31 25 Z" fill="#78350F" />

      {/* Eyes + Glasses Perched on Tip of Nose */}
      <circle cx="42" cy="25" r="2.1" fill="#1E1814" />
      <circle cx="54" cy="25" r="2.1" fill="#1E1814" />
      <g transform="translate(0, 5)">
        <rect x="35" y="23" width="10" height="7" rx="2" fill="#E0F2FE" fillOpacity="0.45" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="51" y="23" width="10" height="7" rx="2" fill="#E0F2FE" fillOpacity="0.45" stroke="#1E293B" strokeWidth="1.8" />
        <line x1="45" y1="26" x2="51" y2="26" stroke="#1E293B" strokeWidth="1.6" />
      </g>

      {shocked ? (
        <ellipse cx="48" cy="39" rx="4.5" ry="5" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.5" />
      ) : (
        <path d="M43 38 Q48 41 53 38" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function GiftShopKidSvg({
  tier,
  isVerdict,
}: {
  tier: VerdictTier;
  isVerdict: boolean;
}) {
  const amazed = isVerdict && tier === 'S';
  return (
    <svg
      viewBox="0 0 88 122"
      className="w-11 h-16 sm:w-[66px] sm:h-[96px] md:w-[74px] md:h-[106px] overflow-visible drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
    >
      {/* Shorts & Sneakers */}
      <rect x="29" y="88" width="10" height="26" rx="3.5" fill="#FDBA74" />
      <rect x="47" y="88" width="10" height="26" rx="3.5" fill="#FDBA74" />
      <rect x="26" y="80" width="16" height="14" rx="3" fill="#1D4ED8" />
      <rect x="44" y="80" width="16" height="14" rx="3" fill="#1D4ED8" />
      <ellipse cx="34" cy="116" rx="8" ry="4" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.2" />
      <ellipse cx="52" cy="116" rx="8" ry="4" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.2" />

      {/* Striped Tee */}
      <rect x="24" y="48" width="38" height="36" rx="8" fill="#FEF3C7" stroke="#1E1814" strokeWidth="2" />
      <rect x="25" y="55" width="36" height="5" fill="#DC2626" />
      <rect x="25" y="65" width="36" height="5" fill="#DC2626" />
      <rect x="25" y="75" width="36" height="5" fill="#DC2626" />

      {/* Arms + Museum Souvenir Bag */}
      <path d="M24 55 L17 74 M62 55 L69 72" stroke="#FEF3C7" strokeWidth="8" strokeLinecap="round" />
      <g transform="translate(59, 64)">
        <path d="M4 4 Q10 -4 16 4" fill="none" stroke="#FACC15" strokeWidth="2" />
        <rect x="0" y="4" width="20" height="22" rx="2.5" fill="#1E3A8A" stroke="#FACC15" strokeWidth="1.6" />
        <polygon points="10,9 12,13 16,13 13,16 14,20 10,17 6,20 7,16 4,13 8,13" fill="#FACC15" />
      </g>

      {/* Head & Baseball Cap */}
      <circle cx="43" cy="31" r="15" fill="#FDBA74" stroke="#1E1814" strokeWidth="2" />
      <path d="M28 27 Q31 13 43 13 Q55 13 58 27 Z" fill="#2563EB" stroke="#1E1814" strokeWidth="1.8" />
      <path d="M43 24 L65 26 Q62 29 44 27 Z" fill="#1D4ED8" stroke="#1E1814" strokeWidth="1.5" />

      <circle cx="38" cy="31" r="2" fill="#1E1814" />
      <circle cx="49" cy="31" r="2" fill="#1E1814" />
      {amazed ? (
        <path d="M37 38 Q43 44 49 38 Z" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.6" />
      ) : (
        <path d="M38 39 Q43 42 48 39" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function CityMayorSvg({
  tier,
  isVerdict,
  isDisaster,
}: {
  tier: VerdictTier;
  isVerdict: boolean;
  isDisaster: boolean;
}) {
  const cheering = isVerdict && tier === 'S';
  return (
    <svg
      viewBox="0 0 98 138"
      className="w-14 h-20 sm:w-[80px] sm:h-[114px] md:w-[88px] md:h-[124px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)]"
    >
      {/* Legs */}
      <rect x="31" y="96" width="13" height="34" rx="4" fill="#111827" />
      <rect x="52" y="96" width="13" height="34" rx="4" fill="#111827" />
      {/* Tailored Charcoal Coat */}
      <rect x="24" y="50" width="48" height="50" rx="9" fill="#1F2937" stroke="#09090B" strokeWidth="2.2" />
      <polygon points="40,50 56,50 48,70" fill="#FFFFFF" />
      {/* Diagonal Crimson MAYOR Sash */}
      <polygon points="26,53 38,50 70,92 61,99" fill="#B91C1C" stroke="#FACC15" strokeWidth="1.5" />
      <text
        x="48"
        y="76"
        textAnchor="middle"
        fill="#FEF08A"
        fontSize="8.5"
        fontWeight="900"
        fontFamily="sans-serif"
        transform="rotate(42 48 76)"
      >
        MAYOR
      </text>

      {/* Arms */}
      {cheering ? (
        <path d="M24 58 Q14 40 16 26 M72 58 Q82 40 80 26" fill="none" stroke="#1F2937" strokeWidth="10" strokeLinecap="round" />
      ) : (
        <path d="M24 58 L18 82 M72 58 L78 82" stroke="#1F2937" strokeWidth="10" strokeLinecap="round" />
      )}

      {/* Head */}
      <circle cx="48" cy="31" r="17" fill="#FED7AA" stroke="#1E1814" strokeWidth="2.2" />
      {/* Tall Top Hat */}
      <rect x="25" y="15" width="46" height="5" rx="2" fill="#0F172A" stroke="#020617" strokeWidth="1.6" />
      <rect x="33" y="-6" width="30" height="22" rx="2.5" fill="#18181B" stroke="#020617" strokeWidth="1.8" />
      <rect x="33" y="10" width="30" height="4.5" fill="#DC2626" />

      {/* Eyes */}
      <circle cx="41" cy="29" r="2.2" fill="#1E1814" />
      <circle cx="55" cy="29" r="2.2" fill="#1E1814" />
      {/* Big Bushy Handlebar Mustache */}
      <path
        d="M48 35 Q40 32 34 39 Q39 42 48 38 Q57 42 62 39 Q56 32 48 35 Z"
        fill="#4B3621"
        stroke="#1E1814"
        strokeWidth="1.3"
      />
      {isDisaster && (
        <ellipse cx="48" cy="43" rx="4.5" ry="4" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.3" />
      )}
    </svg>
  );
}

function ArtInfluencerSvg({ isSuspense, isVerdict }: { isSuspense: boolean; isVerdict: boolean }) {
  return (
    <svg
      viewBox="0 0 96 132"
      className="w-12 h-[74px] sm:w-[76px] sm:h-[110px] md:w-20 md:h-[118px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.48)]"
    >
      {/* Slim Trousers */}
      <rect x="32" y="92" width="11" height="34" rx="4" fill="#0F172A" />
      <rect x="51" y="92" width="11" height="34" rx="4" fill="#0F172A" />
      {/* Trendy Magenta Cropped Jacket */}
      <rect x="28" y="48" width="40" height="46" rx="9" fill="#9D174D" stroke="#500724" strokeWidth="2" />
      <rect x="41" y="50" width="14" height="42" fill="#18181B" />

      {/* Arm Holding Up Glowing Ring-Light Selfie Phone */}
      <path d="M28 56 L22 78" stroke="#9D174D" strokeWidth="8.5" strokeLinecap="round" />
      <path d="M68 56 Q80 42 78 24" fill="none" stroke="#9D174D" strokeWidth="8.5" strokeLinecap="round" />

      {/* Glowing Ring-Light Halo + Smartphone */}
      <g transform="translate(65, 2)">
        <circle
          cx="14"
          cy="14"
          r="13"
          fill="none"
          stroke={isSuspense || isVerdict ? '#E0F2FE' : '#BAE6FD'}
          strokeWidth="3.5"
          className={isSuspense ? 'animate-pulse' : ''}
        />
        <circle cx="14" cy="14" r="16" fill="#38BDF8" opacity="0.22" />
        <rect x="9" y="6" width="10" height="16" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.2" />
        <rect x="10.5" y="8" width="7" height="11" fill="#38BDF8" />
      </g>

      {/* Head + Chic Hair + Sunglasses on Head */}
      <circle cx="48" cy="28" r="16" fill="#FDBA74" stroke="#1E1814" strokeWidth="2" />
      <path d="M31 28 Q32 10 48 10 Q64 10 65 28 Q56 19 48 19 Q40 19 31 28 Z" fill="#18181B" />
      {/* Perched Sunglasses */}
      <rect x="35" y="13" width="11" height="5.5" rx="2" fill="#020617" stroke="#F472B6" strokeWidth="1.2" />
      <rect x="50" y="13" width="11" height="5.5" rx="2" fill="#020617" stroke="#F472B6" strokeWidth="1.2" />
      <line x1="46" y1="15.5" x2="50" y2="15.5" stroke="#F472B6" strokeWidth="1.4" />

      <circle cx="42" cy="28" r="1.9" fill="#1E1814" />
      <circle cx="54" cy="28" r="1.9" fill="#1E1814" />
      <path d="M43 35 Q48 39 53 35" fill="none" stroke="#BE185D" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function LocalCriticSvg({
  isVerdict,
  isBusted,
  isDisaster,
}: {
  isVerdict: boolean;
  isBusted: boolean;
  isDisaster: boolean;
}) {
  const shocked = isVerdict && (isBusted || isDisaster);
  return (
    <svg
      viewBox="0 0 96 132"
      className="w-12 h-[74px] sm:w-[76px] sm:h-[110px] md:w-20 md:h-[118px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.48)]"
    >
      {/* Trousers */}
      <rect x="32" y="92" width="11" height="34" rx="4" fill="#1F2937" />
      <rect x="51" y="92" width="11" height="34" rx="4" fill="#1F2937" />
      {/* Tweed Blazer + Turtleneck */}
      <rect x="27" y="48" width="42" height="47" rx="8" fill="#57534E" stroke="#292524" strokeWidth="2" />
      <rect x="40" y="43" width="16" height="14" rx="3" fill="#18181B" />

      {/* Arms + Notepad & Fountain Pen */}
      <path d="M27 56 L20 77 M69 56 Q77 68 70 76" fill="none" stroke="#57534E" strokeWidth="8.5" strokeLinecap="round" />
      <g transform="translate(60, 62) rotate(-8)">
        <rect x="0" y="0" width="20" height="24" rx="2" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.6" />
        <line x1="4" y1="6" x2="16" y2="6" stroke="#92400E" strokeWidth="1.4" />
        <line x1="4" y1="11" x2="15" y2="11" stroke="#92400E" strokeWidth="1.4" />
        <line x1="4" y1="16" x2="13" y2="16" stroke="#92400E" strokeWidth="1.4" />
        {/* Fountain Pen */}
        <line x1="16" y1="-6" x2="10" y2="14" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        <polygon points="9,14 12,14 9,19" fill="#FACC15" />
      </g>

      {/* Head & Classic Critic Beret */}
      <circle cx="48" cy="28" r="16" fill="#FED7AA" stroke="#1E1814" strokeWidth="2" />
      <ellipse cx="47" cy="14" rx="19" ry="6" transform="rotate(-12 47 14)" fill="#1E1B4B" stroke="#0F172A" strokeWidth="1.8" />
      <circle cx="45" cy="7" r="2.2" fill="#1E1B4B" />

      <circle cx="42" cy="27" r="2" fill="#1E1814" />
      <circle cx="54" cy="27" r="2" fill="#1E1814" />
      {shocked ? (
        <ellipse cx="48" cy="36" rx="4" ry="4.5" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.4" />
      ) : (
        <line x1="43" y1="36" x2="53" y2="36" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function MadameLumiereSvg({
  isSuspense,
  isVerdict,
  tier,
}: {
  isSuspense: boolean;
  isVerdict: boolean;
  tier: VerdictTier;
}) {
  const inspecting = isSuspense;
  const shocked = isVerdict && (tier === 'C' || tier === 'F' || tier === 'DUCT_TAPE');

  return (
    <svg
      viewBox="0 0 98 134"
      className="w-11 h-[68px] sm:w-[68px] sm:h-[102px] md:w-[78px] md:h-[114px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.55)]"
    >
      {/* Couture Gown */}
      <path d="M24 128 L31 50 L67 50 L74 128 Z" fill="#18181B" stroke="#09090B" strokeWidth="2" />
      {/* Crimson Velvet Shawl */}
      <path d="M22 52 Q49 68 76 52 L73 74 Q49 84 25 74 Z" fill="#881337" stroke="#FACC15" strokeWidth="1.4" />
      {/* Pearl Necklace */}
      {[37, 42, 47, 52, 57, 62].map((cx, i) => (
        <circle
          key={cx}
          cx={cx}
          cy={47 + Math.sin((i / 5) * Math.PI) * 5}
          r="2.4"
          fill="#FFFBEB"
          stroke="#CBD5E1"
          strokeWidth="0.6"
        />
      ))}

      {/* Arms + Golden Lorgnette Opera Glasses */}
      <path d="M27 56 L19 78" stroke="#18181B" strokeWidth="8.5" strokeLinecap="round" />
      <path
        d={inspecting ? 'M71 56 Q82 40 69 27' : 'M71 56 Q80 68 74 78'}
        fill="none"
        stroke="#18181B"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      {/* Golden Lorgnette */}
      <g transform={inspecting ? 'translate(35, 22)' : 'translate(64, 62) rotate(24)'}>
        <line x1="25" y1="6" x2="32" y2="20" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="8" cy="5" r="5.5" fill="#E0F2FE" fillOpacity="0.55" stroke="#FACC15" strokeWidth="2.2" />
        <circle cx="21" cy="5" r="5.5" fill="#E0F2FE" fillOpacity="0.55" stroke="#FACC15" strokeWidth="2.2" />
        <line x1="13.5" y1="5" x2="15.5" y2="5" stroke="#FACC15" strokeWidth="2" />
      </g>

      {/* Head */}
      <circle cx="49" cy="29" r="16" fill="#FED7AA" stroke="#1E1814" strokeWidth="2.2" />
      {/* Sculpted Silver Updo Hair + Gold Hairpin */}
      <ellipse cx="49" cy="8" rx="11" ry="8" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.6" />
      <path d="M32 25 Q34 10 49 11 Q64 10 66 25 Q56 17 49 18 Q40 17 32 25 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.4" />
      <line x1="38" y1="6" x2="62" y2="11" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="62" cy="11" r="2.5" fill="#FACC15" />

      {/* Eyes & Mouth */}
      <circle cx="43" cy="27" r="2" fill="#1E1814" />
      <circle cx="55" cy="27" r="2" fill="#1E1814" />
      {shocked ? (
        <ellipse cx="49" cy="36" rx="4.5" ry="5" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.4" />
      ) : (
        <path d="M44 36 Q49 38 54 36" fill="none" stroke="#9F1239" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function DrVanceSvg({
  isSuspense,
  isVerdict,
  passed,
}: {
  isSuspense: boolean;
  isVerdict: boolean;
  passed: boolean;
}) {
  const beamActive = isSuspense || isVerdict;
  const beamColor = isSuspense
    ? '#A855F7'
    : passed
      ? '#10B981'
      : '#EF4444';

  return (
    <svg
      viewBox="0 0 100 134"
      className="w-11 h-[68px] sm:w-[68px] sm:h-[102px] md:w-[78px] md:h-[114px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.55)]"
    >
      {/* Trousers */}
      <rect x="33" y="94" width="12" height="34" rx="4" fill="#0F172A" />
      <rect x="53" y="94" width="12" height="34" rx="4" fill="#0F172A" />

      {/* Black Tuxedo Under Crisp White Lab Coat */}
      <rect x="27" y="48" width="44" height="50" rx="8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
      <polygon points="41,48 57,48 49,78" fill="#18181B" />
      <polygon points="44,50 54,50 49,64" fill="#FFFFFF" />
      {/* Bowtie */}
      <polygon points="44,51 49,54 44,57" fill="#0F172A" />
      <polygon points="54,51 49,54 54,57" fill="#0F172A" />
      {/* Lab Coat Lapels */}
      <path d="M38 48 L43 74 M60 48 L55 74" stroke="#CBD5E1" strokeWidth="2.2" />

      {/* Arms + Forensic UV Flashlight */}
      <path d="M27 56 L20 79" stroke="#F8FAFC" strokeWidth="8.5" strokeLinecap="round" />
      <path d="M71 56 Q84 44 82 28" fill="none" stroke="#F8FAFC" strokeWidth="8.5" strokeLinecap="round" />

      {/* Forensic UV Flashlight Aimed Upward Toward Painting */}
      <g transform="translate(75, 16) rotate(-32)">
        <rect x="0" y="6" width="10" height="20" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" />
        <rect x="-2" y="2" width="14" height="6" rx="1.5" fill="#475569" stroke="#94A3B8" strokeWidth="1.3" />
        {/* Glowing UV Lens */}
        <ellipse cx="5" cy="2" rx="6" ry="2.2" fill={beamActive ? beamColor : '#7C3AED'} />
        {/* Local Beam Cone Out of Flashlight */}
        {beamActive && (
          <polygon
            points="-1,2 11,2 34,-120 -24,-120"
            fill={beamColor}
            opacity={isSuspense ? '0.28' : passed ? '0.32' : '0.36'}
            className={isVerdict && !passed ? 'animate-pulse' : ''}
          />
        )}
      </g>

      {/* Head */}
      <circle cx="49" cy="28" r="16" fill="#FDBA74" stroke="#1E1814" strokeWidth="2.2" />
      <path d="M33 23 Q38 10 50 11 Q62 10 65 23 Q55 16 49 17 Q41 16 33 23 Z" fill="#1E293B" />

      {/* Tinted Forensic Safety Goggles */}
      <rect x="35" y="22" width="12" height="8" rx="2.5" fill="#A855F7" fillOpacity="0.55" stroke="#1E293B" strokeWidth="2" />
      <rect x="51" y="22" width="12" height="8" rx="2.5" fill="#A855F7" fillOpacity="0.55" stroke="#1E293B" strokeWidth="2" />
      <line x1="47" y1="26" x2="51" y2="26" stroke="#1E293B" strokeWidth="2" />
      <circle cx="41" cy="26" r="1.5" fill="#1E1814" />
      <circle cx="57" cy="26" r="1.5" fill="#1E1814" />

      {/* Mouth */}
      <line x1="44" y1="36" x2="54" y2="36" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SignorBelliniSvg({
  isSuspense,
  isVerdict,
  passed,
}: {
  isSuspense: boolean;
  isVerdict: boolean;
  passed: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 134"
      className="w-11 h-[68px] sm:w-[68px] sm:h-[102px] md:w-[78px] md:h-[114px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.55)]"
    >
      {/* Trousers */}
      <rect x="33" y="94" width="12" height="34" rx="4" fill="#1C1917" />
      <rect x="53" y="94" width="12" height="34" rx="4" fill="#1C1917" />

      {/* Renaissance Velvet Coat */}
      <rect x="25" y="48" width="48" height="49" rx="9" fill="#4C1D24" stroke="#FACC15" strokeWidth="1.8" />
      <polygon points="42,48 56,48 49,70" fill="#FEF3C7" />

      {/* Arms + Giant Wax-Seal Stamp */}
      <path d="M25 56 L18 79" stroke="#4C1D24" strokeWidth="9" strokeLinecap="round" />
      <path
        d={isVerdict && passed ? 'M73 54 Q84 36 80 20' : 'M73 56 Q82 68 75 78'}
        fill="none"
        stroke="#4C1D24"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Giant Wax-Seal Stamp */}
      <g transform={isVerdict && passed ? 'translate(70, -4)' : 'translate(66, 62) rotate(12)'}>
        <rect x="7" y="0" width="7" height="14" rx="3" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
        <ellipse cx="10.5" cy="17" rx="11" ry="5" fill="#DC2626" stroke="#FACC15" strokeWidth="2" />
      </g>

      {/* Head */}
      <circle cx="49" cy="28" r="16.5" fill="#FED7AA" stroke="#1E1814" strokeWidth="2.2" />
      {/* Silver Hair & Dramatic Silver Beard */}
      <path d="M32 23 Q36 9 49 10 Q62 9 66 23 Q56 16 49 17 Q40 16 32 23 Z" fill="#E2E8F0" />
      <path d="M34 33 Q49 54 64 33 Q59 44 49 48 Q39 44 34 33 Z" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />

      {/* Eyes */}
      <circle cx="42" cy="26" r="2" fill="#1E1814" />
      <circle cx="56" cy="26" r="2" fill="#1E1814" />

      {/* Dual Brass Jeweler's Magnifying Loupes on Forehead */}
      <rect x="33" y="15" width="32" height="3.5" rx="1.5" fill="#92400E" />
      <g transform={isSuspense ? 'translate(0, 9)' : 'translate(0, 0)'}>
        <circle cx="41" cy="16" r="5" fill="#BAE6FD" fillOpacity="0.65" stroke="#D97706" strokeWidth="2" />
      </g>
      <circle cx="57" cy="16" r="5" fill="#BAE6FD" fillOpacity="0.65" stroke="#D97706" strokeWidth="2" />
    </svg>
  );
}

function SecretServiceSvg({ diving = false }: { diving?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 122"
      className="w-8 h-14 sm:w-14 sm:h-[88px] md:w-[68px] md:h-[104px] overflow-visible drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
    >
      {/* Legs */}
      <rect x="25" y="84" width="11" height="32" rx="4" fill="#0F172A" />
      <rect x="44" y="84" width="11" height="32" rx="4" fill="#0F172A" />
      {/* Dark Tailored Suit */}
      <rect x="20" y="47" width="40" height="43" rx="8" fill="#111827" stroke="#030712" strokeWidth="2" />
      {/* Crisp Collar & Tie */}
      <polygon points="34,47 46,47 40,65" fill="#F8FAFC" />
      <polygon points="40,49 37,55 40,73 43,55" fill="#1E293B" />
      {/* Arms */}
      {diving ? (
        <path d="M22 52 L2 32 M58 52 L78 38" stroke="#111827" strokeWidth="9" strokeLinecap="round" />
      ) : (
        <path d="M21 55 L16 79 M59 55 L64 79" stroke="#111827" strokeWidth="9" strokeLinecap="round" />
      )}
      {/* Head */}
      <circle cx="40" cy="28" r="16" fill="#FDBA74" stroke="#1E1814" strokeWidth="2" />
      {/* Buzzcut */}
      <path d="M24 25 Q26 11 40 11 Q54 11 56 25 Q48 18 40 18 Q32 18 24 25 Z" fill="#1F2937" />
      {/* Reflective Aviator Sunglasses */}
      <path d="M26 23 L38 23 L37 30 Q32 32 26 29 Z" fill="#020617" stroke="#94A3B8" strokeWidth="0.9" />
      <path d="M42 23 L54 23 L54 29 Q48 32 43 30 Z" fill="#020617" stroke="#94A3B8" strokeWidth="0.9" />
      <line x1="38" y1="24" x2="42" y2="24" stroke="#94A3B8" strokeWidth="1.5" />
      <line x1="28" y1="25" x2="34" y2="28" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
      <line x1="44" y1="25" x2="50" y2="28" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
      {/* Coiled White Earpiece */}
      <path d="M56 30 Q62 36 56 42 Q53 45 55 50" fill="none" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
      <circle cx="56" cy="29" r="2.2" fill="#E2E8F0" />
    </svg>
  );
}

function PresidentSvg({
  tier,
  isVerdict,
  isSquintingSuspense,
}: {
  tier: VerdictTier;
  isVerdict: boolean;
  isSquintingSuspense: boolean;
}) {
  const showMedal = isVerdict && tier === 'S';
  const isSquinting = isSquintingSuspense || (isVerdict && tier === 'AB');
  const isShocked = isVerdict && (tier === 'C' || tier === 'F' || tier === 'DUCT_TAPE');

  return (
    <svg
      viewBox="0 0 96 132"
      className="w-14 h-20 sm:w-[82px] sm:h-[114px] md:w-[90px] md:h-[124px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.52)]"
    >
      {/* Legs */}
      <rect x="30" y="92" width="13" height="34" rx="4" fill="#1E293B" />
      <rect x="52" y="92" width="13" height="34" rx="4" fill="#1E293B" />
      {/* Tailored Navy Suit */}
      <rect x="24" y="48" width="48" height="49" rx="9" fill="#1E3A8A" stroke="#0F172A" strokeWidth="2.2" />
      {/* Crisp White Collar & Crimson Presidential Tie */}
      <polygon points="40,48 56,48 48,69" fill="#FFFFFF" />
      <polygon points="48,50 44,57 48,81 52,57" fill="#DC2626" />
      {/* Flag Lapel Pin */}
      <rect x="56" y="57" width="9" height="6" rx="1" fill="#EF4444" stroke="#FFFFFF" strokeWidth="0.9" />
      <rect x="56" y="57" width="4" height="3" fill="#1D4ED8" />

      {/* Arms (Raises Gold Medal of Honor on S tier!) */}
      {showMedal ? (
        <g>
          <path d="M25 56 L19 80" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
          <path d="M70 54 Q84 36 86 24" fill="none" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
          <circle cx="87" cy="22" r="5" fill="#FDBA74" />
          <line x1="87" y1="22" x2="87" y2="33" stroke="#2563EB" strokeWidth="3.5" />
          <circle cx="87" cy="39" r="7.5" fill="#FACC15" stroke="#92400E" strokeWidth="1.8" />
          <polygon points="87,34 89,38 93,38 90,41 91,45 87,42 83,45 84,41 81,38 85,38" fill="#FEF08A" />
        </g>
      ) : isVerdict && tier === 'AB' ? (
        <g>
          <path d="M25 56 Q16 64 14 58" fill="none" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
          <path d="M71 56 Q80 64 82 58" fill="none" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
        </g>
      ) : (
        <path d="M25 56 L19 82 M71 56 L77 82" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
      )}

      {/* Head */}
      <circle cx="48" cy="28" r="18" fill="#FED7AA" stroke="#1E1814" strokeWidth="2.2" />
      {/* Dignified Silver-Swept Hair */}
      <path d="M28 24 Q30 6 49 6 Q68 8 67 24 Q58 14 48 16 Q36 14 28 24 Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
      {/* Eyes */}
      {isSquinting ? (
        <g>
          <line x1="36" y1="27" x2="44" y2="28.5" stroke="#1E1814" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="52" y1="28.5" x2="60" y2="27" stroke="#1E1814" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="41" cy="27" r="2.4" fill="#1E1814" />
          <circle cx="55" cy="27" r="2.4" fill="#1E1814" />
        </g>
      )}
      {/* Mouth */}
      {isShocked ? (
        <ellipse cx="48" cy="38" rx="5.5" ry="6" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.5" />
      ) : isVerdict && tier === 'S' ? (
        <path d="M39 35 Q48 44 57 35" fill="none" stroke="#1E1814" strokeWidth="2.5" strokeLinecap="round" />
      ) : (
        <line x1="42" y1="37" x2="54" y2="37" stroke="#1E1814" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function CuratorSvg({
  tier,
  isVerdict,
  isSuspense,
}: {
  tier: VerdictTier;
  isVerdict: boolean;
  isSuspense: boolean;
}) {
  const monocleDrops = isVerdict && (tier === 'C' || tier === 'F' || tier === 'DUCT_TAPE');
  const cryingJoy = isVerdict && tier === 'S';
  const nodding = isVerdict && tier === 'AB';

  return (
    <svg
      viewBox="0 0 100 132"
      className="w-12 h-[74px] sm:w-[80px] sm:h-[112px] md:w-[88px] md:h-[122px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)]"
    >
      {/* Legs */}
      <rect x="32" y="92" width="12" height="34" rx="4" fill="#111827" />
      <rect x="54" y="92" width="12" height="34" rx="4" fill="#111827" />
      {/* Tuxedo */}
      <rect x="26" y="48" width="46" height="49" rx="9" fill="#18181B" stroke="#09090B" strokeWidth="2.2" />
      <polygon points="41,48 57,48 49,70" fill="#FFFFFF" />
      {/* Crimson Bowtie */}
      <polygon points="43,51 49,54 43,57" fill="#991B1B" />
      <polygon points="55,51 49,54 55,57" fill="#991B1B" />
      <circle cx="49" cy="54" r="2" fill="#DC2626" />

      {/* Arms + Magnifying Glass */}
      {nodding ? (
        <path d="M26 56 L14 52 M72 56 L84 52" stroke="#18181B" strokeWidth="9" strokeLinecap="round" />
      ) : (
        <g>
          <path d="M26 56 L20 80" stroke="#18181B" strokeWidth="9" strokeLinecap="round" />
          <path
            d={isSuspense ? 'M72 56 Q86 40 77 22' : 'M72 56 Q82 68 78 76'}
            fill="none"
            stroke="#18181B"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <g transform={isSuspense ? 'translate(67, 2) rotate(-18)' : 'translate(72, 66) rotate(20)'}>
            <line x1="10" y1="16" x2="10" y2="28" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="10" cy="9" r="8.5" fill="#BAE6FD" fillOpacity="0.6" stroke="#D97706" strokeWidth="2.5" />
          </g>
        </g>
      )}

      {/* Head */}
      <circle cx="49" cy="28" r="17" fill="#FED7AA" stroke="#1E1814" strokeWidth="2.2" />
      {/* Hair */}
      <path d="M32 23 Q36 9 49 10 Q62 9 66 23 Q56 16 49 17 Q41 16 32 23 Z" fill="#27272A" />
      {/* Eyes */}
      <circle cx="42" cy="27" r="2.2" fill="#1E1814" />
      <circle cx="56" cy="27" r="2.2" fill="#1E1814" />

      {/* Sparkling Tears of Joy on S tier */}
      {cryingJoy && (
        <g>
          <path d="M39 30 Q34 38 38 42" fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          <path d="M59 30 Q64 38 60 42" fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="37" cy="44" r="2.5" fill="#BAE6FD" />
          <circle cx="61" cy="44" r="2.5" fill="#BAE6FD" />
        </g>
      )}

      {/* Monocle (drops & shatters on C / F / DUCT_TAPE) */}
      <g className={monocleDrops ? 'animate-monocle-drop' : ''}>
        <circle cx="56" cy="27" r="6" fill="#E0F2FE" fillOpacity="0.45" stroke="#FACC15" strokeWidth="2" />
        <path d="M62 29 Q66 40 60 52" fill="none" stroke="#FACC15" strokeWidth="1.2" strokeDasharray="2 2" />
      </g>

      {/* Silver-Tipped Curled Mustache */}
      <path
        d="M49 34 Q42 32 36 37 Q32 38 31 35 M49 34 Q56 32 62 37 Q66 38 67 35"
        fill="none"
        stroke="#3F3F46"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="31" cy="35" r="1.4" fill="#E2E8F0" />
      <circle cx="67" cy="35" r="1.4" fill="#E2E8F0" />
    </svg>
  );
}

function TechBillionaireSvg({ isVerdict, tier }: { isVerdict: boolean; tier: VerdictTier }) {
  const paddleRaised = isVerdict && tier === 'S';
  return (
    <svg
      viewBox="0 0 96 132"
      className="w-12 h-20 sm:w-[76px] sm:h-[110px] md:w-20 md:h-[118px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.48)]"
    >
      {/* Jeans */}
      <rect x="30" y="92" width="12" height="34" rx="4" fill="#334155" />
      <rect x="52" y="92" width="12" height="34" rx="4" fill="#334155" />
      {/* Black Turtleneck */}
      <rect x="26" y="48" width="44" height="47" rx="9" fill="#0F172A" stroke="#020617" strokeWidth="2" />
      <rect x="40" y="42" width="16" height="9" rx="3" fill="#0F172A" />
      {/* Arms */}
      <path d="M26 56 L20 78" stroke="#0F172A" strokeWidth="9" strokeLinecap="round" />
      <path
        d={paddleRaised ? 'M70 54 Q82 32 78 16' : 'M70 56 Q80 42 78 30'}
        fill="none"
        stroke="#0F172A"
        strokeWidth="9"
        strokeLinecap="round"
      />

      {/* Gold $100M Auction Paddle */}
      <g transform={paddleRaised ? 'translate(68, -10)' : 'translate(68, 2)'}>
        <rect x="9" y="22" width="4" height="14" rx="1.5" fill="#78350F" />
        <ellipse cx="11" cy="14" rx="15" ry="12" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
        <text x="11" y="17" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#451A03" fontFamily="monospace">
          $100M
        </text>
      </g>

      {/* Head */}
      <circle cx="48" cy="27" r="16" fill="#FED7AA" stroke="#1E1814" strokeWidth="2" />
      <path d="M32 23 Q38 11 52 12 Q64 13 64 24 Q54 18 44 19 Q36 18 32 23 Z" fill="#52525B" />
      {/* Minimalist Glasses */}
      <circle cx="42" cy="27" r="4.5" fill="none" stroke="#334155" strokeWidth="1.8" />
      <circle cx="54" cy="27" r="4.5" fill="none" stroke="#334155" strokeWidth="1.8" />
      <line x1="46.5" y1="27" x2="49.5" y2="27" stroke="#334155" strokeWidth="1.8" />
      <circle cx="42" cy="27" r="1.6" fill="#1E1814" />
      <circle cx="54" cy="27" r="1.6" fill="#1E1814" />
      <path d="M43 35 Q48 38 53 35" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function NervousInternSvg({
  tier,
  isVerdict,
  isWhistling,
}: {
  tier: VerdictTier;
  isVerdict: boolean;
  isWhistling: boolean;
}) {
  const runsAway = isVerdict && (tier === 'C' || tier === 'F' || tier === 'DUCT_TAPE');
  const celebrates = isVerdict && tier === 'S';
  const relieved = isVerdict && (tier === 'S' || tier === 'AB');

  return (
    <div className={`relative ${runsAway ? 'animate-intern-run' : ''}`}>
      {/* Casual whistling notes during Crowd Act */}
      {isWhistling && (
        <div className="absolute -top-6 right-0 flex gap-1 text-amber-200 font-bold text-sm sm:text-base drop-shadow pointer-events-none">
          <span className="animate-bounce">♪</span>
          <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>
            ♫
          </span>
        </div>
      )}

      {/* Nervous sweat drops */}
      {!relieved && (
        <div className="absolute -top-2 inset-x-1 flex justify-between pointer-events-none">
          <svg viewBox="0 0 16 24" className="w-3.5 h-5 animate-sweat-drop">
            <path d="M8 2 Q14 12 14 16 A6 6 0 1 1 2 16 Q2 12 8 2 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
          </svg>
          <svg
            viewBox="0 0 16 24"
            className="w-3.5 h-5 animate-sweat-drop"
            style={{ animationDelay: '0.45s' }}
          >
            <path d="M8 2 Q14 12 14 16 A6 6 0 1 1 2 16 Q2 12 8 2 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
          </svg>
        </div>
      )}

      <svg
        viewBox="0 0 100 132"
        className="w-12 h-[74px] sm:w-[76px] sm:h-[110px] md:w-20 md:h-[118px] overflow-visible drop-shadow-[0_8px_12px_rgba(0,0,0,0.48)]"
      >
        {/* Dripping Paintbrush hidden behind back */}
        {!celebrates && (
          <g transform="translate(63, 60) rotate(28)">
            <rect x="0" y="6" width="5" height="28" rx="2" fill="#92400E" />
            <path d="M-1 6 Q2.5 -4 6 6 Z" fill="#EF4444" stroke="#1E1814" strokeWidth="1.2" />
            <circle cx="2.5" cy="-4" r="2.2" fill="#EF4444" />
          </g>
        )}

        {/* Legs */}
        <rect x="33" y="92" width="11" height="32" rx="4" fill="#1E293B" />
        <rect x="52" y="92" width="11" height="32" rx="4" fill="#1E293B" />
        {/* White Shirt + Red Tie */}
        <rect x="28" y="48" width="40" height="46" rx="8" fill="#FFFFFF" stroke="#1E1814" strokeWidth="2.2" />
        <polygon points="48,50 44,57 48,79 52,57" fill="#C81E2B" />

        {/* Arms */}
        {celebrates ? (
          <g>
            <path d="M29 54 Q14 34 16 18" fill="none" stroke="#FFFFFF" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M67 54 Q82 34 80 18" fill="none" stroke="#FFFFFF" strokeWidth="8.5" strokeLinecap="round" />
            <circle cx="16" cy="17" r="4.5" fill="#FDBA74" stroke="#1E1814" strokeWidth="1.4" />
            <circle cx="80" cy="17" r="4.5" fill="#FDBA74" stroke="#1E1814" strokeWidth="1.4" />
          </g>
        ) : (
          <g>
            <path d="M29 56 Q20 72 34 80" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
            <path d="M67 56 Q76 72 62 80" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
          </g>
        )}

        {/* Head */}
        <circle cx="48" cy="28" r="17" fill="#FDBA74" stroke="#1E1814" strokeWidth="2.2" />
        {/* Museum Beret */}
        <ellipse cx="48" cy="14" rx="18" ry="5" fill="#1D4ED8" stroke="#1E1814" strokeWidth="1.8" />
        <circle cx="48" cy="7" r="2.5" fill="#EAB308" />

        {/* Eyes & Mouth */}
        {runsAway ? (
          <g>
            <circle cx="41" cy="27" r="5" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.6" />
            <circle cx="55" cy="27" r="5" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.6" />
            <circle cx="42" cy="27" r="1.8" fill="#1E1814" />
            <circle cx="56" cy="27" r="1.8" fill="#1E1814" />
            <ellipse cx="48" cy="38" rx="5" ry="6" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.5" />
          </g>
        ) : relieved ? (
          <g>
            <path d="M37 27 Q41 23 45 27" fill="none" stroke="#1E1814" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M51 27 Q55 23 59 27" fill="none" stroke="#1E1814" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M42 36 Q48 41 54 36" fill="none" stroke="#1E1814" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="41" cy="27" r="3" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.5" />
            <circle cx="55" cy="27" r="3" fill="#FFFFFF" stroke="#1E1814" strokeWidth="1.5" />
            <circle cx="40" cy="27" r="1.3" fill="#1E1814" />
            <circle cx="54" cy="27" r="1.3" fill="#1E1814" />
            {isWhistling ? (
              <circle cx="50" cy="37" r="2.2" fill="#7F1D1D" stroke="#1E1814" strokeWidth="1.4" />
            ) : (
              <path d="M42 37 Q45 35 48 37 Q51 39 54 37" fill="none" stroke="#1E1814" strokeWidth="2" strokeLinecap="round" />
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

function GrandEntranceDoors({
  doorsOpen,
  faded,
  isBoss,
}: {
  doorsOpen: boolean;
  faded: boolean;
  isBoss?: boolean;
}) {
  return (
    <div
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center transition-opacity duration-700 ${
        faded ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Stone & Brass Museum Archway Surround */}
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(42, 24, 15, 0.25) 0%, rgba(16, 10, 7, 0.92) 78%)',
        }}
      >
        {/* Engraved Brass Header Plaque */}
        <div
          className={`absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 z-30 px-4 sm:px-7 py-1.5 rounded-md shadow-2xl transition-all duration-700 ${
            isBoss
              ? 'bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#78350F] border-2 border-amber-300 ring-2 ring-amber-400/50'
              : 'brass-plaque'
          } ${doorsOpen ? 'opacity-0 -translate-y-4' : 'opacity-100'}`}
        >
          <p
            className={`font-serif font-black text-[11px] sm:text-sm tracking-[0.18em] uppercase whitespace-nowrap ${
              isBoss ? 'text-amber-200 drop-shadow' : 'text-[#2B1B07]'
            }`}
          >
            {isBoss ? 'FINAL BOSS · GRAND JURY INSPECTION' : 'GRAND GALLERY · OPENS 9:00 AM'}
          </p>
        </div>

        {/* Door Frame Container */}
        <div
          className="relative w-[92%] max-w-4xl h-[86%] border-x-[10px] sm:border-x-[16px] border-t-[10px] sm:border-t-[14px] border-[#3E2716] shadow-[inset_0_0_40px_rgba(0,0,0,0.85)] flex"
          style={{ perspective: '1200px' }}
        >
          {/* Left Mahogany Door */}
          <div
            className="relative w-1/2 h-full border-r border-[#1A0D07]"
            style={{
              transformOrigin: 'left center',
              transform: doorsOpen
                ? 'perspective(1200px) rotateY(-102deg)'
                : 'perspective(1200px) rotateY(0deg)',
              transition: 'transform 0.95s cubic-bezier(0.16, 1, 0.3, 1)',
              background:
                'linear-gradient(135deg, #5A2817 0%, #3E190D 48%, #281007 100%)',
              boxShadow: 'inset -6px 0 24px rgba(0,0,0,0.7), inset 2px 2px 6px rgba(255,215,150,0.12)',
            }}
          >
            {/* Molded Upper & Lower Wood Panels */}
            <div className="absolute inset-x-4 sm:inset-x-8 top-6 sm:top-10 h-[38%] border-2 border-[#7C4D25]/60 rounded-sm bg-[#35150B]/70 shadow-[inset_0_4px_12px_rgba(0,0,0,0.75)]" />
            <div className="absolute inset-x-4 sm:inset-x-8 bottom-12 sm:bottom-16 h-[32%] border-2 border-[#7C4D25]/60 rounded-sm bg-[#35150B]/70 shadow-[inset_0_4px_12px_rgba(0,0,0,0.75)]" />
            {/* Brass Kickplate */}
            <div className="absolute inset-x-0 bottom-0 h-8 sm:h-10 bg-gradient-to-b from-[#D4A74A] to-[#8C621D] border-t-2 border-[#FDE68A]/50 opacity-85" />
            {/* Heavy Brass Handle */}
            <div className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-3 sm:w-4 h-16 sm:h-24 rounded-full bg-gradient-to-r from-[#FDE68A] via-[#C69335] to-[#755013] border border-[#3E270B] shadow-lg" />
            </div>
          </div>

          {/* Right Mahogany Door */}
          <div
            className="relative w-1/2 h-full border-l border-[#1A0D07]"
            style={{
              transformOrigin: 'right center',
              transform: doorsOpen
                ? 'perspective(1200px) rotateY(102deg)'
                : 'perspective(1200px) rotateY(0deg)',
              transition: 'transform 0.95s cubic-bezier(0.16, 1, 0.3, 1)',
              background:
                'linear-gradient(225deg, #5A2817 0%, #3E190D 48%, #281007 100%)',
              boxShadow: 'inset 6px 0 24px rgba(0,0,0,0.7), inset -2px 2px 6px rgba(255,215,150,0.12)',
            }}
          >
            {/* Molded Upper & Lower Wood Panels */}
            <div className="absolute inset-x-4 sm:inset-x-8 top-6 sm:top-10 h-[38%] border-2 border-[#7C4D25]/60 rounded-sm bg-[#35150B]/70 shadow-[inset_0_4px_12px_rgba(0,0,0,0.75)]" />
            <div className="absolute inset-x-4 sm:inset-x-8 bottom-12 sm:bottom-16 h-[32%] border-2 border-[#7C4D25]/60 rounded-sm bg-[#35150B]/70 shadow-[inset_0_4px_12px_rgba(0,0,0,0.75)]" />
            {/* Brass Kickplate */}
            <div className="absolute inset-x-0 bottom-0 h-8 sm:h-10 bg-gradient-to-b from-[#D4A74A] to-[#8C621D] border-t-2 border-[#FDE68A]/50 opacity-85" />
            {/* Heavy Brass Handle */}
            <div className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-3 sm:w-4 h-16 sm:h-24 rounded-full bg-gradient-to-r from-[#755013] via-[#C69335] to-[#FDE68A] border border-[#3E270B] shadow-lg" />
            </div>
          </div>

          {/* Warm Light Leaking Through Center Seam */}
          {!doorsOpen && (
            <div
              className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2.5 sm:w-3.5 pointer-events-none animate-pulse"
              style={{
                background:
                  'linear-gradient(180deg, rgba(254,240,138,0.15) 0%, rgba(254,240,138,0.92) 50%, rgba(254,240,138,0.2) 100%)',
                boxShadow: '0 0 28px 8px rgba(253, 224, 71, 0.55)',
              }}
            />
          )}

          {/* Blinding Golden Daylight Burst When Doors Slam Open */}
          {doorsOpen && (
            <div
              className="absolute inset-0 pointer-events-none animate-camera-flash"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255, 251, 235, 0.96) 0%, rgba(253, 230, 138, 0.65) 45%, transparent 78%)',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export const RevealCutscene: React.FC<RevealCutsceneProps> = ({
  challenge,
  forgedDataUrl,
  score,
  onComplete,
}) => {
  const [act, setAct] = useState<CutsceneAct>('doors');
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [doorShake, setDoorShake] = useState(false);
  const [flashCount, setFlashCount] = useState(0);
  const [suspenseStep, setSuspenseStep] = useState<0 | 1 | 2 | 3>(0);
  const [showProceeding, setShowProceeding] = useState(false);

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

    // Act 1 (0ms – 2000ms): 9:00 AM — The Grand Museum Doors Slam Open!
    schedule(() => {
      sound.playBell();
    }, 350);

    schedule(() => {
      sound.playDoorSlam();
      setDoorsOpen(true);
      setDoorShake(true);
    }, 850);

    schedule(() => {
      setDoorShake(false);
    }, 1400);

    // Act 2 (2000ms – 4200ms): The Crowd Rushes In Slowly With Cameras
    schedule(() => {
      setAct('crowd');
    }, 2000);

    schedule(() => {
      sound.playCameraShutter();
      setFlashCount(1);
    }, 2350);

    schedule(() => {
      sound.playCameraShutter();
      setFlashCount(2);
    }, 2900);

    schedule(() => {
      sound.playCameraShutter();
      setFlashCount(3);
    }, 3450);

    schedule(() => {
      sound.playCameraShutter();
      setFlashCount(4);
    }, 3950);

    // Act 3 (4200ms – 6200ms): The Crowd Parts — VIPs Emerge!
    schedule(() => {
      setAct('vip_emerge');
    }, 4200);

    [4400, 4750, 5100, 5450].forEach((ms) => {
      schedule(() => {
        sound.playFootstep();
      }, ms);
    });

    // Act 4 (6200ms – 8100ms): The Moment of Truth (Agonizing Build-up)
    schedule(() => {
      setAct('suspense');
      sound.playDrumroll(1.75);
      sound.playHeartbeat();
    }, 6200);

    schedule(() => {
      setSuspenseStep(1);
    }, 6350);

    schedule(() => {
      sound.playHeartbeat();
    }, 7050);

    schedule(() => {
      setSuspenseStep(2);
    }, 7100);

    schedule(() => {
      setSuspenseStep(3);
    }, 7500);

    // Dramatic gasp right before bad news
    schedule(() => {
      if (score.tier === 'C' || score.tier === 'F' || score.tier === 'DUCT_TAPE') {
        sound.playGasp();
      }
    }, 8000);

    // Act 5 (8150ms – 10900ms): The Verdict Payoff!
    schedule(() => {
      setAct('verdict');
      if (score.tier === 'S') {
        sound.playFanfare();
      } else if (score.tier === 'AB') {
        sound.playPoliteApplause();
      } else if (score.tier === 'C') {
        sound.playGlassShatter();
      } else {
        sound.playAlarm();
      }
    }, 8150);

    schedule(() => {
      setShowProceeding(true);
    }, 10400);

    schedule(() => {
      handleFinish();
    }, 10900);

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

  const isDoors = act === 'doors';
  const isCrowd = act === 'crowd';
  const isVipEmerge = act === 'vip_emerge';
  const isSuspense = act === 'suspense';
  const isVerdict = act === 'verdict';

  const crowdEntered = act !== 'doors';
  const crowdParted = isVipEmerge || isSuspense || isVerdict;
  const vipsVisible = isVipEmerge || isSuspense || isVerdict;

  const isDisaster = isVerdict && (score.tier === 'F' || score.tier === 'DUCT_TAPE');
  const isBusted = isVerdict && score.tier === 'C';
  const internFleeing = isVerdict && (score.tier === 'C' || isDisaster);
  const level = challenge.difficulty.level;
  const isBoss = Boolean(challenge.difficulty.isBoss || level === 5);

  const verdictStamp = (() => {
    switch (score.tier) {
      case 'S':
        return {
          text: 'FOOLED EVERYONE! — AUTHENTICATED!',
          style: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-[#1E1814] border-amber-100',
        };
      case 'AB':
        return {
          text: 'PASSABLE — SHIFT SURVIVED!',
          style: 'bg-emerald-700/95 text-emerald-50 border-emerald-200',
        };
      case 'C':
        return {
          text: 'BUSTED! — SECURITY ALERT!',
          style: 'bg-orange-700/95 text-orange-50 border-orange-200',
        };
      case 'DUCT_TAPE':
        return {
          text: 'DUCT TAPE EMERGENCY!',
          style: 'bg-[#B91C1C]/95 text-white border-red-200',
        };
      case 'F':
        return {
          text: 'NATIONAL INCIDENT!',
          style: 'bg-[#B91C1C]/95 text-white border-red-200',
        };
    }
  })();

  return (
    <div
      className="relative w-full h-screen overflow-hidden flex flex-col justify-between select-none bg-black"
      role="region"
      aria-label="Gallery Reveal Cutscene"
    >
      <style>{`
        @keyframes uvSweepBeam {
          0% { transform: translateX(-52%) rotate(-12deg); opacity: 0.72; }
          50% { transform: translateX(48%) rotate(12deg); opacity: 0.95; }
          100% { transform: translateX(-52%) rotate(-12deg); opacity: 0.72; }
        }
        @keyframes uvScanBar {
          0% { left: 4%; opacity: 0.85; }
          50% { left: 88%; opacity: 1; }
          100% { left: 4%; opacity: 0.85; }
        }
        @keyframes uvRedAlarm {
          0%, 100% { opacity: 0.32; }
          50% { opacity: 0.78; }
        }
      `}</style>
      {/* Top Cinematic Letterbox Bar (Skip button cleanly anchored here) */}
      <header className="relative z-50 h-8 sm:h-11 w-full bg-black border-b border-amber-500/20 px-3 sm:px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
          <span className="font-mono font-bold text-[10px] sm:text-xs text-amber-300 tracking-wider uppercase shrink-0">
            9:00 AM
          </span>
          <span className="hidden sm:inline text-amber-100/40">|</span>
          <p className="font-serif text-[11px] sm:text-xs text-amber-100/80 truncate">
            Grand Unveiling: <span className="text-amber-300 font-semibold">{challenge.painting.title}</span>
          </p>
          <span
            className={`hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase border shrink-0 ${
              isBoss
                ? 'bg-gradient-to-r from-[#881337] via-[#B91C1C] to-[#B45309] text-amber-200 border-amber-300'
                : 'bg-amber-950/80 text-amber-200 border-amber-500/40'
            }`}
          >
            {challenge.difficulty.badge}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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

      {/* Main Cinema Stage */}
      <main
        className={`relative flex-1 w-full overflow-hidden flex flex-col justify-between bg-[#1B120E] ${
          doorShake || isDisaster ? 'animate-screen-shake' : ''
        }`}
      >
        {/* Subtle Warm Camera Flash Bloom (Act 2 shutters) */}
        {flashCount > 0 && (
          <div
            key={flashCount}
            className="absolute inset-0 bg-amber-50/75 pointer-events-none z-40 animate-camera-flash"
          />
        )}

        {/* Sweeping Emergency Red Siren Pulse (F / DUCT_TAPE) */}
        {isDisaster && (
          <div
            className="absolute inset-0 pointer-events-none z-30 animate-siren-pulse"
            style={{
              background:
                'radial-gradient(circle at 50% 35%, rgba(239, 68, 68, 0.22), rgba(185, 28, 28, 0.72))',
            }}
          />
        )}

        {/* S-Tier Gold & Crimson Confetti Rain */}
        {isVerdict && score.tier === 'S' && (
          <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
            {CONFETTI_PIECES.map((c, idx) => (
              <div
                key={idx}
                className="absolute -top-6 rounded-sm shadow"
                style={{
                  left: c.left,
                  width: `${c.size}px`,
                  height: `${Math.round(c.size * 0.6)}px`,
                  backgroundColor: c.color,
                  animation: `confettiFall ${c.duration} linear ${c.delay} infinite`,
                }}
              />
            ))}
          </div>
        )}

        {/* Stage Content Wrapper (Push-in zoom during suspense) */}
        <div
          className={`relative flex-1 w-full flex flex-col justify-between ${
            isSuspense ? 'animate-cinematic-push' : ''
          }`}
        >
          {/* Crimson Gallery Wall & Wainscoting */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, #2D1116 0%, #4A1B23 36%, #39151B 68%, #22130D 68%)',
            }}
          />

          {/* Subtle Gallery Wall Picture-Rail & Molding */}
          <div className="absolute inset-x-0 top-[66%] h-2 bg-[#1A0D08] border-y border-amber-500/20 pointer-events-none" />

          {/* Polished Hardwood Museum Floor */}
          <div
            className="absolute inset-x-0 bottom-0 h-[33%] border-t-4 border-[#180E08] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, #744727 0%, #573219 52%, #3B200E 100%)',
            }}
          >
            <div
              className="w-full h-full opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(20,10,4,0.6) 0px, rgba(20,10,4,0.6) 2px, transparent 2px, transparent 88px)',
              }}
            />
          </div>

          {/* Chiaroscuro Dimming Overlay during Act 4 Suspense */}
          <div
            className={`absolute inset-0 bg-black/60 pointer-events-none z-10 transition-opacity duration-700 ${
              isSuspense ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Warm Golden Spotlight Cone */}
          <div
            className={`absolute top-0 left-1/2 -translate-x-1/2 w-[480px] sm:w-[700px] h-[76%] pointer-events-none z-10 transition-opacity duration-700 ${
              isSuspense ? 'opacity-95' : 'opacity-55'
            }`}
            style={{
              background:
                'conic-gradient(from 180deg at 50% 0%, transparent 145deg, rgba(254, 240, 138, 0.34) 168deg, rgba(255, 251, 235, 0.54) 180deg, rgba(254, 240, 138, 0.34) 192deg, transparent 215deg)',
            }}
          />

          {/* Floating Dust Motes in Sunbeam */}
          {doorsOpen && (
            <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
              {DUST_MOTES.map((m, idx) => (
                <div
                  key={idx}
                  className="absolute rounded-full bg-amber-100/70 blur-[0.5px] animate-dust-float"
                  style={{
                    left: m.left,
                    top: m.top,
                    width: `${m.size}px`,
                    height: `${m.size}px`,
                    animationDelay: m.delay,
                  }}
                />
              ))}
            </div>
          )}

          {/* Level 5 Final Boss Arrival Banner (Act 3) */}
          {isBoss && isVipEmerge && (
            <div className="absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none w-max max-w-[94vw]">
              <div className="animate-stamp-slam bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#92400E] border-2 border-amber-300 text-amber-100 px-3.5 sm:px-6 py-1 sm:py-1.5 rounded-full shadow-[0_10px_28px_rgba(185,28,28,0.65)] flex items-center gap-2">
                <span className="font-mono font-black text-[10px] sm:text-xs md:text-sm tracking-[0.14em] uppercase whitespace-nowrap drop-shadow">
                  ⚔️ FINAL BOSS: THE FORENSIC ART TRIBUNAL
                </span>
              </div>
            </div>
          )}

          {/* Level 5 Final Boss: Sweeping Purple UV Beam (Act 4) -> Emerald Pass / Crimson Fail (Act 5) */}
          {isBoss && (isSuspense || isVerdict) && (
            <div className="absolute inset-0 pointer-events-none z-[25] overflow-hidden">
              {isSuspense && (
                <div
                  className="absolute top-[4%] left-1/2 w-[150px] sm:w-[220px] h-[64%] -translate-x-1/2 blur-[6px]"
                  style={{
                    transformOrigin: '50% 100%',
                    animation: 'uvSweepBeam 1.85s ease-in-out infinite',
                    background:
                      'linear-gradient(180deg, rgba(192,132,252,0.12) 0%, rgba(168,85,247,0.5) 45%, rgba(139,92,246,0.22) 100%)',
                    clipPath: 'polygon(14% 0%, 86% 0%, 60% 100%, 40% 100%)',
                  }}
                />
              )}
              {isVerdict && (
                <div
                  className="absolute top-[4%] left-1/2 -translate-x-1/2 w-[260px] sm:w-[360px] h-[62%] blur-[8px]"
                  style={{
                    animation: !score.passed ? 'uvRedAlarm 0.42s ease-in-out infinite' : undefined,
                    background: score.passed
                      ? 'linear-gradient(180deg, rgba(16,185,129,0.18) 0%, rgba(16,185,129,0.45) 45%, rgba(5,150,105,0.12) 100%)'
                      : 'linear-gradient(180deg, rgba(239,68,68,0.22) 0%, rgba(239,68,68,0.56) 45%, rgba(185,28,28,0.16) 100%)',
                    clipPath: 'polygon(10% 0%, 90% 0%, 62% 100%, 38% 100%)',
                  }}
                />
              )}
            </div>
          )}

          {/* Upper Center Stage: Spotlighted Framed Forgery + Brass Plaque */}
          <div className={`relative z-20 flex flex-col items-center justify-center px-4 ${isBoss ? 'pt-9 sm:pt-11' : 'pt-3 sm:pt-5'}`}>
            {/* Inner Frame Wrapper so Verdict Stamp centers strictly on the artwork frame */}
            <div className="relative inline-block">
              <div
                className={`museum-frame transition-shadow duration-300 ${
                  isBoss && isSuspense
                    ? 'ring-4 ring-purple-400/75 shadow-[0_0_32px_rgba(168,85,247,0.65)]'
                    : isBoss && isVerdict
                      ? score.passed
                        ? 'ring-4 ring-emerald-400/85 shadow-[0_0_32px_rgba(16,185,129,0.7)]'
                        : 'ring-4 ring-red-500/90 shadow-[0_0_34px_rgba(239,68,68,0.8)]'
                      : ''
                }`}
              >
                <div className="museum-frame-inner bg-[#1B130B] relative overflow-hidden">
                  <img
                    src={forgedDataUrl}
                    alt={`Your restoration of ${challenge.painting.title}`}
                    className="block max-h-[24vh] sm:max-h-[30vh] w-auto object-contain"
                  />
                  {/* Sweeping UV Laser Scan Line inside frame during Act 4 Boss Inspection */}
                  {isBoss && isSuspense && (
                    <div
                      className="absolute inset-y-0 w-2.5 sm:w-3.5 bg-gradient-to-r from-transparent via-purple-400/85 to-transparent shadow-[0_0_16px_rgba(192,132,252,0.95)] pointer-events-none"
                      style={{ animation: 'uvScanBar 1.85s ease-in-out infinite' }}
                    />
                  )}
                  {/* UV Pass / Fail Canvas Tint in Act 5 Boss */}
                  {isBoss && isVerdict && (
                    <div
                      className={`absolute inset-0 pointer-events-none ${
                        score.passed
                          ? 'bg-emerald-400/20'
                          : 'bg-red-500/25 animate-pulse'
                      }`}
                    />
                  )}
                </div>
              </div>

              {/* Act 5 Verdict Stamp (centered strictly over artwork frame, never covering plaque below) */}
              {isVerdict && (
                <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 z-40 w-[86vw] max-w-md pointer-events-none">
                  <div
                    className={`animate-stamp-slam px-4 py-2 rounded-xl border-4 shadow-[0_14px_34px_rgba(0,0,0,0.72)] text-center ${verdictStamp.style}`}
                  >
                    <p className="font-mono font-black text-xs sm:text-base tracking-wider uppercase">
                      {verdictStamp.text}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Brass Painting Nameplate underneath frame */}
            <div className="brass-plaque mx-auto mt-2 px-3 py-0.5 rounded text-center max-w-[240px]">
              <p className="font-serif font-bold text-[11px] sm:text-xs text-[#2B1B07] truncate">
                {challenge.painting.title}
              </p>
            </div>
          </div>

          {/* Lower Stage: Crowd + Velvet Rope + Emerging VIPs + Nervous Intern */}
          <div className="relative z-20 w-full max-w-6xl mx-auto px-2 sm:px-6 pb-2 sm:pb-4 flex flex-col items-center">
            {/* Layered Museum Crowd (rushes in over 1.9s in Act 2, parts ±55px over 1.3s in Act 3) */}
            <div
              className="relative w-full flex items-end justify-center gap-3 sm:gap-8"
              style={{
                transform: crowdEntered ? 'translateY(0px) scale(1)' : 'translateY(96px) scale(0.72)',
                opacity: crowdEntered ? 1 : 0,
                transition: 'all 1.9s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Left Crowd Half */}
              <div
                className="relative flex items-end -space-x-2 sm:space-x-0.5"
                style={{
                  transform: crowdParted ? 'translateX(-55px)' : 'translateX(0px)',
                  transition: 'transform 1.3s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {isVipEmerge && (
                  <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-30 w-max pointer-events-none">
                    <SpeechBubble text="Wait—is that…?!!" tone="whisper" />
                  </div>
                )}
                {LEFT_CROWD.map((v, idx) => (
                  <CrowdVisitor
                    key={idx}
                    visitor={v}
                    isBouncing={isCrowd}
                    flashActive={isCrowd && v.flashTrigger === flashCount}
                    hideOnXs={idx === 0 || idx === 4}
                  />
                ))}
              </div>

              {/* Right Crowd Half */}
              <div
                className="relative flex items-end -space-x-2 sm:space-x-0.5"
                style={{
                  transform: crowdParted ? 'translateX(55px)' : 'translateX(0px)',
                  transition: 'transform 1.3s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {isVipEmerge && (
                  <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-30 w-max pointer-events-none">
                    <SpeechBubble text="Make way!" tone="whisper" />
                  </div>
                )}
                {RIGHT_CROWD.map((v, idx) => (
                  <CrowdVisitor
                    key={idx}
                    visitor={v}
                    isBouncing={isCrowd}
                    flashActive={isCrowd && v.flashTrigger === flashCount}
                    hideOnXs={idx === 1 || idx === 4}
                  />
                ))}
              </div>
            </div>

            {/* Gleaming Crimson Velvet Rope Divider */}
            <div className="w-full max-w-4xl h-3 -mt-2 mb-1 relative flex items-center justify-between px-4 pointer-events-none z-10">
              <div className="w-3 h-3 rounded-full bg-amber-400 border border-amber-800 shadow" />
              <div className="flex-1 h-1.5 bg-gradient-to-r from-red-800 via-red-600 to-red-800 rounded-full shadow" />
              <div className="w-3 h-3 rounded-full bg-amber-400 border border-amber-800 shadow" />
              <div className="flex-1 h-1.5 bg-gradient-to-r from-red-800 via-red-600 to-red-800 rounded-full shadow" />
              <div className="w-3 h-3 rounded-full bg-amber-400 border border-amber-800 shadow" />
            </div>

            {/* Front Floor Row: Emerging VIPs (Center) + Nervous Intern (Far Right Wall) */}
            <div className="relative z-30 w-full flex items-end justify-center gap-1.5 sm:gap-4 md:gap-7">
              {/* VIP Delegation (emerges smoothly from deep inside the parted crowd over 1.5s) */}
              <div
                className={`flex items-end justify-center ${
                  level === 5 ? 'gap-1 sm:gap-3 md:gap-5' : 'gap-2 sm:gap-5 md:gap-7'
                }`}
                style={{
                  transform: vipsVisible
                    ? 'scale(1) translateY(0px)'
                    : 'scale(0.65) translateY(35px)',
                  opacity: vipsVisible ? 1 : 0,
                  transition: 'all 1.5s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* LEVEL 1: Tourist Hour (Sleepy Tourist + School Chaperone + Gift-Shop Kid) */}
                {level === 1 && (
                  <>
                    <div className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}>
                      {isSuspense && suspenseStep >= 1 && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Ooh, pretty colors!" />
                        </div>
                      )}
                      {isVerdict && !isDisaster && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.presidentQuote}
                            tone={score.tier === 'S' ? 'gold' : 'light'}
                          />
                        </div>
                      )}
                      {isVerdict && isDisaster && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="WHOA!! WHAT HAPPENED?!" tone="urgent" />
                        </div>
                      )}
                      <SleepyTouristSvg isVerdict={isVerdict} isBusted={isBusted} isDisaster={isDisaster} />
                      <div className="brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Sleepy Tourist
                      </div>
                    </div>

                    <div
                      className={`relative flex flex-col items-center z-20 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.16s' }}
                    >
                      {isSuspense && suspenseStep >= 2 && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Stay behind the velvet rope, kids!" />
                        </div>
                      )}
                      {isVerdict && (isBusted || isDisaster) && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text={score.curatorQuote} tone="urgent" />
                        </div>
                      )}
                      {isVerdict && score.tier === 'S' && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="A+ cultural enrichment!" tone="gold" />
                        </div>
                      )}
                      <SchoolChaperoneSvg isVerdict={isVerdict} isBusted={isBusted} isDisaster={isDisaster} />
                      <div className="brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        School Chaperone
                      </div>
                    </div>

                    <div
                      className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.3s' }}
                    >
                      {isVerdict && (isBusted || isDisaster) && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text={score.touristQuote} tone={isDisaster ? 'urgent' : 'light'} />
                        </div>
                      )}
                      {isVerdict && score.tier === 'S' && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="COOOOL!!" tone="gold" />
                        </div>
                      )}
                      <GiftShopKidSvg tier={score.tier} isVerdict={isVerdict} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Gift-Shop Kid
                      </div>
                    </div>
                  </>
                )}

                {/* LEVEL 2: Opening Rush (The City Mayor + Art Influencer + Local Critic) */}
                {level === 2 && (
                  <>
                    <div className={`relative flex flex-col items-center z-20 ${isVipEmerge ? 'animate-slow-walk' : ''}`}>
                      {isSuspense && suspenseStep >= 2 && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Marvelous turnout for our city!" />
                        </div>
                      )}
                      {isVerdict && !isDisaster && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.presidentQuote}
                            tone={score.tier === 'S' ? 'gold' : 'light'}
                          />
                        </div>
                      )}
                      {isVerdict && isDisaster && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="CALL THE ART POLICE!!" tone="urgent" />
                        </div>
                      )}
                      <CityMayorSvg tier={score.tier} isVerdict={isVerdict} isDisaster={isDisaster} />
                      <div className="brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        The City Mayor
                      </div>
                    </div>

                    <div
                      className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.16s' }}
                    >
                      {isSuspense && suspenseStep >= 1 && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Live-streaming the reveal, besties!" />
                        </div>
                      )}
                      {isVerdict && (score.tier === 'S' || isBusted || isDisaster) && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.touristQuote}
                            tone={score.tier === 'S' ? 'gold' : isDisaster ? 'urgent' : 'light'}
                          />
                        </div>
                      )}
                      <ArtInfluencerSvg isSuspense={isSuspense} isVerdict={isVerdict} />
                      <div className="brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Art Influencer
                      </div>
                    </div>

                    <div
                      className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.3s' }}
                    >
                      {isVerdict && (score.tier === 'AB' || isBusted || isDisaster) && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.curatorQuote}
                            tone={isBusted || isDisaster ? 'urgent' : 'light'}
                          />
                        </div>
                      )}
                      <LocalCriticSvg isVerdict={isVerdict} isBusted={isBusted} isDisaster={isDisaster} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Local Critic
                      </div>
                    </div>
                  </>
                )}

                {/* LEVEL 3: Double Spill Crisis (Monsieur Snob + Tech Billionaire) */}
                {level === 3 && (
                  <>
                    <div className={`relative flex flex-col items-center z-20 ${isVipEmerge ? 'animate-slow-walk' : ''}`}>
                      {isSuspense && suspenseStep >= 1 && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Hmm… let me inspect both corners…" />
                        </div>
                      )}
                      {isVerdict && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.curatorQuote}
                            tone={isDisaster || isBusted ? 'urgent' : score.tier === 'S' ? 'gold' : 'light'}
                          />
                        </div>
                      )}
                      <CuratorSvg tier={score.tier} isVerdict={isVerdict} isSuspense={isSuspense} />
                      <div className="brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Monsieur Snob
                      </div>
                    </div>

                    <div
                      className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.2s' }}
                    >
                      {isSuspense && suspenseStep >= 2 && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Worth $100M? Let’s see…" />
                        </div>
                      )}
                      {isVerdict && score.tier === 'S' && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="SOLD!! $100 MILLION!!" tone="gold" />
                        </div>
                      )}
                      {isVerdict && (isBusted || isDisaster) && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text={score.touristQuote} tone={isDisaster ? 'urgent' : 'light'} />
                        </div>
                      )}
                      <TechBillionaireSvg isVerdict={isVerdict} tier={score.tier} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Tech Billionaire
                      </div>
                    </div>
                  </>
                )}

                {/* LEVEL 4: Presidential Gala (2 Secret Service + The President + Monsieur Snob + Tech Billionaire) */}
                {level === 4 && (
                  <>
                    {/* 1. President + 2 Secret Service Agents */}
                    <div className={`relative flex items-end -space-x-2 sm:-space-x-2 ${isVipEmerge ? 'animate-slow-walk' : ''}`}>
                      {/* Left Secret Service Agent */}
                      <div className="relative z-10">
                        <SecretServiceSvg />
                      </div>

                      {/* The President */}
                      <div className="relative flex flex-col items-center z-20">
                        {isSuspense && suspenseStep >= 2 && (
                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                            <SpeechBubble text="Wait a second…" />
                          </div>
                        )}
                        {isVerdict && !isDisaster && (
                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                            <SpeechBubble
                              text={score.presidentQuote}
                              tone={score.tier === 'S' ? 'gold' : 'light'}
                              tail="center"
                            />
                          </div>
                        )}
                        <PresidentSvg
                          tier={score.tier}
                          isVerdict={isVerdict}
                          isSquintingSuspense={isSuspense && suspenseStep >= 2}
                        />
                        <div className="relative z-30 brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                          The President
                        </div>
                      </div>

                      {/* Right Secret Service Agent (dives across on F / DUCT_TAPE, bubble cleanly above) */}
                      <div className="relative z-20">
                        {isDisaster && (
                          <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-40 w-max pointer-events-none">
                            <SpeechBubble text="GET DOWN MR. PRESIDENT!!" tone="urgent" tail="center" />
                          </div>
                        )}
                        <div className={isDisaster ? 'animate-ss-dive' : ''}>
                          <SecretServiceSvg diving={isDisaster} />
                        </div>
                      </div>
                    </div>

                    {/* 2. Monsieur Snob (Chief Curator) */}
                    <div className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`} style={{ animationDelay: '0.18s' }}>
                      {isSuspense && suspenseStep >= 1 && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Hmm… let me inspect the brushwork…" />
                        </div>
                      )}
                      {isVerdict && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.curatorQuote}
                            tone={isDisaster || isBusted ? 'urgent' : score.tier === 'S' ? 'gold' : 'light'}
                          />
                        </div>
                      )}
                      <CuratorSvg tier={score.tier} isVerdict={isVerdict} isSuspense={isSuspense} />
                      <div className="brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Monsieur Snob
                      </div>
                    </div>

                    {/* 3. Tech Billionaire */}
                    <div className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`} style={{ animationDelay: '0.32s' }}>
                      {isBusted && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text={score.touristQuote} />
                        </div>
                      )}
                      <TechBillionaireSvg isVerdict={isVerdict} tier={score.tier} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Tech Billionaire
                      </div>
                    </div>
                  </>
                )}

                {/* LEVEL 5 FINAL BOSS: Forensic Art Tribunal (Madame Lumière + Dr. Vance + Signor Bellini + President + 1 Secret Service) */}
                {level === 5 && (
                  <>
                    {/* 1. Madame Lumière (Louvre Master Judge) */}
                    <div className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}>
                      {isSuspense && suspenseStep >= 2 && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Every stroke must be 500 years old…" />
                        </div>
                      )}
                      {isVerdict && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={
                              score.tier === 'S'
                                ? 'TRÈS MAGNIFIQUE!!'
                                : score.tier === 'AB'
                                  ? 'Barely passes Louvre standards.'
                                  : isDisaster
                                    ? 'MON DIEU!!'
                                    : 'FORGERY!!'
                            }
                            tone={score.tier === 'S' ? 'gold' : isBusted || isDisaster ? 'urgent' : 'light'}
                          />
                        </div>
                      )}
                      <MadameLumiereSvg isSuspense={isSuspense} isVerdict={isVerdict} tier={score.tier} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Madame Lumière
                      </div>
                    </div>

                    {/* 2. Dr. Vance (Forensic UV Conservator) */}
                    <div
                      className={`relative flex flex-col items-center z-20 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.14s' }}
                    >
                      {isSuspense && suspenseStep >= 1 && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble text="Scanning pigment under 365nm UV…" />
                        </div>
                      )}
                      {isVerdict && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.curatorQuote}
                            tone={isDisaster || isBusted ? 'urgent' : score.tier === 'S' ? 'gold' : 'light'}
                          />
                        </div>
                      )}
                      <DrVanceSvg isSuspense={isSuspense} isVerdict={isVerdict} passed={score.passed} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Dr. Vance
                      </div>
                    </div>

                    {/* 3. Signor Bellini (Renaissance Authenticity Boss) */}
                    <div
                      className={`relative flex flex-col items-center z-10 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.26s' }}
                    >
                      {isVerdict && score.passed && (
                        <div className="absolute bottom-full mb-14 sm:mb-16 left-1/2 -translate-x-1/2 z-30 w-max">
                          <SpeechBubble
                            text={score.tier === 'S' ? 'CERTIFIED AUTHENTIC!' : 'Reluctantly stamped…'}
                            tone={score.tier === 'S' ? 'gold' : 'light'}
                          />
                        </div>
                      )}
                      <SignorBelliniSvg isSuspense={isSuspense} isVerdict={isVerdict} passed={score.passed} />
                      <div className="brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                        Signor Bellini
                      </div>
                    </div>

                    {/* 4. The President + 1 Secret Service Agent watching anxiously beside the tribunal */}
                    <div
                      className={`relative flex items-end -space-x-3 sm:-space-x-2 ${isVipEmerge ? 'animate-slow-walk' : ''}`}
                      style={{ animationDelay: '0.36s' }}
                    >
                      <div className="relative flex flex-col items-center z-10">
                        {isVerdict && !isDisaster && (
                          <div
                            className={`absolute bottom-full left-1/2 -translate-x-1/2 z-30 w-max ${
                              isBusted ? 'mb-14 sm:mb-16' : 'mb-2'
                            }`}
                          >
                            <SpeechBubble
                              text={score.presidentQuote}
                              tone={score.tier === 'S' ? 'gold' : 'light'}
                              tail="center"
                            />
                          </div>
                        )}
                        <PresidentSvg
                          tier={score.tier}
                          isVerdict={isVerdict}
                          isSquintingSuspense={isSuspense && suspenseStep >= 2}
                        />
                        <div className="relative z-30 brass-plaque px-1.5 sm:px-2 py-0.5 rounded text-[8px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1">
                          The President
                        </div>
                      </div>

                      <div className="relative z-20">
                        {isDisaster && (
                          <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-40 w-max pointer-events-none">
                            <SpeechBubble text="GET DOWN MR. PRESIDENT!!" tone="urgent" tail="center" />
                          </div>
                        )}
                        <div className={isDisaster ? 'animate-ss-dive' : ''}>
                          <SecretServiceSvg diving={isDisaster} />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Nervous Museum Intern (Far Right near the wall from Act 2 onwards) */}
              <div
                className={`relative flex flex-col items-center z-20 ml-1 sm:ml-4 transition-all duration-700 ${
                  crowdEntered ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'
                }`}
              >
                {isSuspense && suspenseStep >= 3 && (
                  <div
                    className={`absolute bottom-full left-1/2 -translate-x-1/2 z-30 w-max ${
                      level === 2 ? 'mb-14 sm:mb-16' : 'mb-2'
                    }`}
                  >
                    <SpeechBubble text={isBoss ? 'Oh no, not the UV scanner…' : 'Please buy it… please buy it…'} />
                  </div>
                )}
                {isVerdict && score.tier === 'AB' && (
                  <div
                    className={`absolute bottom-full left-1/2 -translate-x-1/2 z-30 w-max ${
                      level === 1 || level === 2 || level === 5 ? 'mb-14 sm:mb-16' : 'mb-2'
                    }`}
                  >
                    <SpeechBubble text="I'M ALIVE!!" tone="gold" />
                  </div>
                )}
                {isVerdict && (score.tier === 'C' || isDisaster) && (
                  <div
                    className={`absolute bottom-full left-1/2 -translate-x-1/2 z-30 w-max animate-intern-run pointer-events-none ${
                      level === 1 || level === 2 || (level === 5 && isDisaster)
                        ? 'mb-14 sm:mb-16'
                        : 'mb-2'
                    }`}
                  >
                    <SpeechBubble text={score.tier === 'C' ? 'I QUIT!!' : 'AAAAAHH!!'} tone="urgent" />
                  </div>
                )}
                <NervousInternSvg tier={score.tier} isVerdict={isVerdict} isWhistling={isCrowd} />
                <div
                  className={`brass-plaque px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold text-[#2B1B07] whitespace-nowrap -mt-1 transition-opacity duration-300 ${
                    internFleeing ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  Museum Intern
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Act 1 Double Mahogany-and-Brass Museum Entrance Doors */}
        <GrandEntranceDoors doorsOpen={doorsOpen} faded={!isDoors} isBoss={isBoss} />

        {/* Subtle Gazette Printing Pill (10400ms) */}
        {showProceeding && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-black/85 backdrop-blur-sm text-amber-200 text-[11px] sm:text-xs font-mono px-4 py-1 rounded-full border border-amber-400/50 shadow-xl animate-pulse">
            Printing Front Page Gazette...
          </div>
        )}
      </main>

      {/* Bottom Cinematic Letterbox Bar (Integrated Dry Movie Subtitle Narration) */}
      <footer className="relative z-50 h-8 sm:h-11 w-full bg-black border-t border-amber-500/20 px-4 flex items-center justify-center shrink-0">
        <p className="font-sans text-[11px] sm:text-sm font-medium tracking-wide text-amber-100/95 text-center truncate">
          {isDisaster ? `The President: “${score.presidentQuote}”` : SUBTITLES[act](score.tier, isBoss, level)}
        </p>
      </footer>
    </div>
  );
};
