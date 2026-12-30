import React from 'react';
import {
  POKER_RANK_LABEL,
  POKER_SUIT_SYMBOL,
  PokerCard as PokerCardData,
} from '../../../shared/pokerTypes';

interface PokerCardProps {
  card: PokerCardData | null; // null => render face down card back
  faceDown?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  highlighted?: boolean;
  dealDelayMs?: number;
  className?: string;
}

const SIZE_CLASSES = {
  xs: { box: 'h-11 w-8 rounded-[5px]', rank: 'text-[10px]', cornerSuit: 'text-[9px]', center: 'text-sm' },
  sm: { box: 'h-14 w-10 rounded-md', rank: 'text-xs', cornerSuit: 'text-[10px]', center: 'text-lg' },
  md: { box: 'h-[78px] w-[56px] rounded-lg', rank: 'text-sm', cornerSuit: 'text-xs', center: 'text-2xl' },
  lg: { box: 'h-[98px] w-[70px] rounded-xl', rank: 'text-base', cornerSuit: 'text-sm', center: 'text-3xl' },
  xl: { box: 'h-[116px] w-[82px] rounded-xl', rank: 'text-lg', cornerSuit: 'text-sm', center: 'text-4xl' },
};

export const PokerCard: React.FC<PokerCardProps> = ({
  card,
  faceDown = false,
  size = 'md',
  highlighted = false,
  dealDelayMs,
  className = '',
}) => {
  const s = SIZE_CLASSES[size];
  const isRed = card ? card.suit === 'h' || card.suit === 'd' : false;
  const suitSym = card ? POKER_SUIT_SYMBOL[card.suit] : '♠';
  const rankText = card ? POKER_RANK_LABEL[card.rank] : '';
  const showBack = faceDown || !card;

  return (
    <div
      className={`poker-card-scene shrink-0 ${s.box} ${dealDelayMs !== undefined ? 'animate-poker-deal' : ''} ${className}`}
      style={dealDelayMs !== undefined ? { animationDelay: `${dealDelayMs}ms` } : undefined}
    >
      <div className={`poker-card-inner rounded-[inherit] ${showBack ? 'is-face-down' : ''}`}>
        {/* Front Face */}
        <div
          className={`poker-card-face flex flex-col justify-between border bg-gradient-to-br from-white via-[#fcfbf7] to-[#ece6d7] p-1 shadow-[0_6px_14px_rgba(0,0,0,0.45)] ${
            highlighted
              ? 'border-amber-400 ring-2 ring-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
              : 'border-slate-300/90'
          } ${isRed ? 'text-[#c81e1e]' : 'text-[#111827]'}`}
        >
          <div className="flex flex-col items-start leading-none">
            <span className={`font-display font-black tracking-tight ${s.rank}`}>{rankText}</span>
            <span className={`leading-none ${s.cornerSuit}`}>{suitSym}</span>
          </div>
          <div
            className={`pointer-events-none absolute inset-0 flex items-center justify-center font-bold opacity-95 ${s.center}`}
          >
            {card?.rank === 14 && card.suit === 's' ? (
              <span className="drop-shadow-sm">🂡</span>
            ) : (
              <span>{suitSym}</span>
            )}
          </div>
          <div className="flex rotate-180 flex-col items-start leading-none">
            <span className={`font-display font-black tracking-tight ${s.rank}`}>{rankText}</span>
            <span className={`leading-none ${s.cornerSuit}`}>{suitSym}</span>
          </div>
        </div>

        {/* Ornate VIP Casino Back Face */}
        <div
          className="poker-card-face poker-card-back flex items-center justify-center border-2 border-[#f8f5ec] shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
          style={{
            background:
              'repeating-linear-gradient(45deg, #7f1d1d 0px, #7f1d1d 5px, #581111 5px, #581111 10px)',
          }}
        >
          <div className="flex h-[82%] w-[78%] items-center justify-center rounded-[4px] border border-[#e5c16c]/80 bg-[#4a0e0e]/70">
            <span className="text-[10px] font-bold text-[#f3d280] drop-shadow">♦</span>
          </div>
        </div>
      </div>
    </div>
  );
};
