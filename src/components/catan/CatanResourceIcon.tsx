import React from 'react';
import { CatanHarborType, CatanResource } from '../../../shared/catanTypes';

interface CatanResourceIconProps {
  kind: CatanResource | 'generic' | 'desert' | 'robber';
  size?: number;
  className?: string;
}

export const CatanResourceIcon: React.FC<CatanResourceIconProps> = ({
  kind,
  size = 24,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      className={className}
      aria-hidden="true"
    >
      {kind === 'wood' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#1e5633" stroke="#d9e7dc" strokeWidth="1.8" />
          <path d="M18 6 L26 17 H21.5 L27 24 H9 L14.5 17 H10 Z" fill="#46a160" stroke="#10331d" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="16" y="24" width="4" height="6" rx="1" fill="#6b4226" stroke="#2d1a0d" strokeWidth="1" />
        </g>
      )}
      {kind === 'brick' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#8f3620" stroke="#f5dfd8" strokeWidth="1.8" />
          <rect x="7" y="19" width="10" height="6.5" rx="1" fill="#d96b47" stroke="#47180c" strokeWidth="1.2" />
          <rect x="19" y="19" width="10" height="6.5" rx="1" fill="#c95938" stroke="#47180c" strokeWidth="1.2" />
          <rect x="12.5" y="11" width="11" height="6.5" rx="1" fill="#e57d5a" stroke="#47180c" strokeWidth="1.2" />
        </g>
      )}
      {kind === 'sheep' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#4d7e29" stroke="#e7f1dc" strokeWidth="1.8" />
          <circle cx="13" cy="18" r="5" fill="#f7f4ec" stroke="#4b473e" strokeWidth="1.1" />
          <circle cx="22.5" cy="18" r="5" fill="#f2ede1" stroke="#4b473e" strokeWidth="1.1" />
          <circle cx="18" cy="14" r="5.5" fill="#fffdf8" stroke="#4b473e" strokeWidth="1.1" />
          <circle cx="18" cy="21" r="5" fill="#ece6d8" stroke="#4b473e" strokeWidth="1.1" />
          <ellipse cx="18" cy="18" rx="4.2" ry="5" fill="#4b433c" />
          <circle cx="16.4" cy="17.2" r="0.9" fill="#f7f4ec" />
          <circle cx="19.6" cy="17.2" r="0.9" fill="#f7f4ec" />
        </g>
      )}
      {kind === 'wheat' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#a27312" stroke="#f7eccb" strokeWidth="1.8" />
          <path d="M18 28 V10" stroke="#4f3506" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="13.5" cy="14" rx="3.2" ry="5.5" transform="rotate(-35 13.5 14)" fill="#f5cb4d" stroke="#5b3d07" strokeWidth="1.1" />
          <ellipse cx="22.5" cy="14" rx="3.2" ry="5.5" transform="rotate(35 22.5 14)" fill="#f0c13d" stroke="#5b3d07" strokeWidth="1.1" />
          <ellipse cx="13" cy="21" rx="3" ry="5" transform="rotate(-40 13 21)" fill="#f2c441" stroke="#5b3d07" strokeWidth="1.1" />
          <ellipse cx="23" cy="21" rx="3" ry="5" transform="rotate(40 23 21)" fill="#e8b832" stroke="#5b3d07" strokeWidth="1.1" />
          <ellipse cx="18" cy="9.5" rx="2.7" ry="4.5" fill="#fae078" stroke="#5b3d07" strokeWidth="1.1" />
        </g>
      )}
      {kind === 'ore' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#414e5c" stroke="#dfe4ea" strokeWidth="1.8" />
          <polygon points="8,25 14,12 20,16 25,9 29,25" fill="#8b97a6" stroke="#222a33" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="14,12 17,18 11,25 8,25" fill="#adb8c7" />
          <polygon points="25,9 26.8,14 22.5,15.5 23.5,11" fill="#f0f4f8" />
        </g>
      )}
      {kind === 'generic' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#1e4d6b" stroke="#f0e6d2" strokeWidth="1.8" />
          <text x="18" y="22.5" textAnchor="middle" fill="#fffaf0" fontSize="13" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            ?
          </text>
        </g>
      )}
      {kind === 'desert' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#c7a96d" stroke="#f2e6c9" strokeWidth="1.8" />
          <path d="M8 23 Q14 14 20 20 T29 21 L29 28 L8 28 Z" fill="#dfc48d" />
          <circle cx="23" cy="12" r="3" fill="#f5de8e" />
        </g>
      )}
      {kind === 'robber' && (
        <g>
          <circle cx="18" cy="18" r="16" fill="#23262d" stroke="#d8cfc0" strokeWidth="1.8" />
          <circle cx="18" cy="12.5" r="4.5" fill="#6b7280" stroke="#111317" strokeWidth="1.3" />
          <path d="M10.5 27 C10.5 19.5, 25.5 19.5, 25.5 27 Z" fill="#4b5563" stroke="#111317" strokeWidth="1.3" />
        </g>
      )}
    </svg>
  );
};

export function getHarborLabel(type: CatanHarborType): string {
  switch (type) {
    case 'generic':
      return '3:1';
    case 'wood':
      return '2:1 Drewno';
    case 'brick':
      return '2:1 Glina';
    case 'sheep':
      return '2:1 Wełna';
    case 'wheat':
      return '2:1 Zboże';
    case 'ore':
      return '2:1 Ruda';
  }
}
