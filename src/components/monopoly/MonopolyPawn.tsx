import React from 'react';

interface MonopolyPawnProps {
  color: string;
  emoji: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  hopping?: boolean;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', { wrap: string; icon: string }> = {
  xs: { wrap: 'h-5 w-5 sm:h-6 sm:w-6 border-[1.5px]', icon: 'text-[11px] sm:text-xs' },
  sm: { wrap: 'h-6 w-6 sm:h-7 sm:w-7 border-2', icon: 'text-xs sm:text-sm' },
  md: { wrap: 'h-10 w-10 border-2', icon: 'text-xl' },
  lg: { wrap: 'h-14 w-14 border-[3px]', icon: 'text-3xl' },
};

export const MonopolyPawn: React.FC<MonopolyPawnProps> = ({
  color,
  emoji,
  name,
  size = 'sm',
  active = false,
  hopping = false,
}) => {
  const s = SIZE_CLASSES[size];
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-white shadow-[0_3px_6px_rgba(0,0,0,0.45),inset_0_2px_4px_rgba(255,255,255,0.5)] transition-transform ${s.wrap} ${
        active ? 'scale-110 ring-2 ring-amber-300' : ''
      } ${hopping ? 'animate-pawn-hop z-30' : ''}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, #ffffff55 0%, ${color} 55%, #00000066 100%)`,
      }}
    >
      <span className={`leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] ${s.icon}`}>
        {emoji}
      </span>
    </span>
  );
};
