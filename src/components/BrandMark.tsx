import React from 'react';

interface BrandMarkProps {
  accentHex?: string;
  size?: number;
}

export function BrandMark({ accentHex = '#1D4ED8', size = 28 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill={accentHex} />
      <rect x="7" y="7" width="7.5" height="7.5" rx="2" fill="#FFFFFF" />
      <rect x="17.5" y="7" width="7.5" height="7.5" rx="2" fill="#FFFFFF" fillOpacity="0.65" />
      <rect x="7" y="17.5" width="7.5" height="7.5" rx="2" fill="#FFFFFF" fillOpacity="0.65" />
      <path
        d="M18.2 21.2L20.4 23.4L24.8 18.8"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
