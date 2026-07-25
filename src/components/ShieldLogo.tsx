import React from 'react';

export const ShieldLogo: React.FC<{ size?: number }> = ({ size = 24 }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <defs>
        <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f6e6b8" />
          <stop offset="55%" stopColor="#d9b466" />
          <stop offset="100%" stopColor="#8a6a2e" />
        </linearGradient>
      </defs>
      <path
        d="M50 6 L86 20 V48 C86 72 70 88 50 96 C30 88 14 72 14 48 V20 Z"
        stroke="url(#shieldGrad)"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M38 50 L47 59 L64 40"
        stroke="url(#shieldGrad)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
