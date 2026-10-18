'use client';

import React, { useId } from 'react';

export type GirihTile = 'main' | 'note' | 'rec' | 'auth' | 'brand';

export interface GirihPatternProps {
  tile?: GirihTile;
  drift?: boolean;
  className?: string;
  mask?: string;
  strokeColor?: string;
}

export function GirihPattern({
  tile = 'main',
  drift = false,
  className = '',
  mask,
  strokeColor = 'var(--hero-pattern)',
}: GirihPatternProps) {
  const uniqueId = useId().replace(/:/g, '');
  const patternId = `girih-${tile}-${uniqueId}`;

  const tileConfigs: Record<GirihTile, { size: number; rectX: number; rectY: number; rectDim: number; stroke: number; paths: string }> = {
    main: {
      size: 56,
      rectX: 16,
      rectY: 16,
      rectDim: 24,
      stroke: 1.2,
      paths: 'M0 28h11M45 28h11M28 0v11M28 45v11',
    },
    note: {
      size: 44,
      rectX: 13,
      rectY: 13,
      rectDim: 18,
      stroke: 1,
      paths: 'M0 22h9M35 22h9M22 0v9M22 35v9',
    },
    rec: {
      size: 40,
      rectX: 12,
      rectY: 12,
      rectDim: 16,
      stroke: 1,
      paths: 'M0 20h8M32 20h8M20 0v8M20 32v8',
    },
    auth: {
      size: 64,
      rectX: 18,
      rectY: 18,
      rectDim: 28,
      stroke: 1.2,
      paths: 'M0 32h12M52 32h12M32 0v12M32 52v12',
    },
    brand: {
      size: 64,
      rectX: 18,
      rectY: 18,
      rectDim: 28,
      stroke: 1.2,
      paths: 'M0 32h12M52 32h12M32 0v12M32 52v12',
    },
  };

  const cfg = tileConfigs[tile];
  const center = cfg.size / 2;

  return (
    <svg
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none select-none ${drift ? 'animate-drift' : ''} ${className}`}
      style={{
        width: drift ? `calc(100% + ${cfg.size}px)` : '100%',
        height: '100%',
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    >
      <defs>
        <pattern
          id={patternId}
          width={cfg.size}
          height={cfg.size}
          patternUnits="userSpaceOnUse"
        >
          <g fill="none" stroke={strokeColor} strokeWidth={cfg.stroke}>
            <rect x={cfg.rectX} y={cfg.rectY} width={cfg.rectDim} height={cfg.rectDim} />
            <rect
              x={cfg.rectX}
              y={cfg.rectY}
              width={cfg.rectDim}
              height={cfg.rectDim}
              transform={`rotate(45 ${center} ${center})`}
            />
            <path d={cfg.paths} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
