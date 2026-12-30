import React, { useEffect, useState } from 'react';

const FACE_TRANSFORMS: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(-90deg) rotateY(0deg)',
  4: 'rotateX(90deg) rotateY(0deg)',
  5: 'rotateX(0deg) rotateY(90deg)',
  6: 'rotateX(0deg) rotateY(180deg)',
};

const PIP_LAYOUT: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

const DieFaceSvg: React.FC<{ value: number; isDoubleAccent?: boolean }> = ({
  value,
  isDoubleAccent,
}) => {
  const pips = PIP_LAYOUT[value] ?? PIP_LAYOUT[1];
  const pipColor = value === 1 ? '#dc2626' : isDoubleAccent ? '#15803d' : '#111827';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full p-1">
      {pips.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy + 2} r={value === 1 ? 12 : 9.5} fill="rgba(0,0,0,0.22)" />
          <circle cx={cx} cy={cy} r={value === 1 ? 11.5 : 9} fill={pipColor} />
          <circle cx={cx - 2.5} cy={cy - 2.5} r={value === 1 ? 3 : 2.2} fill="rgba(255,255,255,0.45)" />
        </g>
      ))}
    </svg>
  );
};

interface SingleDie3DProps {
  value: number;
  rollId: number;
  seed: number;
  isDouble?: boolean;
  size?: number;
}

const SingleDie3D: React.FC<SingleDie3DProps> = ({
  value,
  rollId,
  seed,
  isDouble,
  size = 52,
}) => {
  const [spins, setSpins] = useState({ x: 0, y: 0 });
  const [lifting, setLifting] = useState(false);
  const half = size / 2;

  useEffect(() => {
    if (!rollId) return;
    // Always add full 360-degree turns so every roll triggers a juicy 3D tumble
    setSpins((prev) => ({
      x: prev.x + (seed % 2 === 0 ? 720 : 1080),
      y: prev.y + (seed % 2 === 0 ? 1080 : 720),
    }));
    setLifting(true);
    const t = window.setTimeout(() => setLifting(false), 860);
    return () => window.clearTimeout(t);
  }, [rollId, seed]);

  const baseTarget = FACE_TRANSFORMS[value] ?? FACE_TRANSFORMS[1];
  const combinedTransform = `translateY(${lifting ? -14 : 0}px) rotateX(${spins.x}deg) rotateY(${spins.y}deg) ${baseTarget}`;

  return (
    <div className="relative flex flex-col items-center">
      <div
        className="mon-die-scene"
        style={{ width: size, height: size }}
      >
        <div
          className="mon-die-cube h-full w-full"
          style={{ transform: combinedTransform }}
        >
          {/* 1: Front */}
          <div className="mon-die-face" style={{ transform: `translateZ(${half}px)` }}>
            <DieFaceSvg value={1} isDoubleAccent={isDouble} />
          </div>
          {/* 6: Back */}
          <div
            className="mon-die-face"
            style={{ transform: `rotateY(180deg) translateZ(${half}px)` }}
          >
            <DieFaceSvg value={6} isDoubleAccent={isDouble} />
          </div>
          {/* 2: Right */}
          <div
            className="mon-die-face"
            style={{ transform: `rotateY(90deg) translateZ(${half}px)` }}
          >
            <DieFaceSvg value={2} isDoubleAccent={isDouble} />
          </div>
          {/* 5: Left */}
          <div
            className="mon-die-face"
            style={{ transform: `rotateY(-90deg) translateZ(${half}px)` }}
          >
            <DieFaceSvg value={5} isDoubleAccent={isDouble} />
          </div>
          {/* 3: Top */}
          <div
            className="mon-die-face"
            style={{ transform: `rotateX(90deg) translateZ(${half}px)` }}
          >
            <DieFaceSvg value={3} isDoubleAccent={isDouble} />
          </div>
          {/* 4: Bottom */}
          <div
            className="mon-die-face"
            style={{ transform: `rotateX(-90deg) translateZ(${half}px)` }}
          >
            <DieFaceSvg value={4} isDoubleAccent={isDouble} />
          </div>
        </div>
      </div>
      <div
        key={`sh-${rollId}-${seed}`}
        className={`mt-1.5 h-2 rounded-full bg-black/45 blur-[2px] ${
          lifting ? 'mon-die-shadow' : ''
        }`}
        style={{ width: size * 0.85 }}
      />
    </div>
  );
};

interface MonopolyDice3DProps {
  d1: number;
  d2: number;
  rollId: number;
  isDouble?: boolean;
  size?: number;
}

export const MonopolyDice3D: React.FC<MonopolyDice3DProps> = ({
  d1,
  d2,
  rollId,
  isDouble,
  size = 52,
}) => (
  <div className="flex items-center justify-center gap-4 py-1">
    <SingleDie3D value={d1} rollId={rollId} seed={1} isDouble={isDouble} size={size} />
    <SingleDie3D value={d2} rollId={rollId} seed={2} isDouble={isDouble} size={size} />
  </div>
);
