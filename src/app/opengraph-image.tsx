import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Sada — Turn client voice notes into organized work';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0A433E',
          backgroundImage: 'radial-gradient(circle at 50% 35%, #13665F 0%, #0A433E 75%)',
          color: '#FFFFFF',
          padding: '60px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Subtle Decorative Border */}
        <div
          style={{
            position: 'absolute',
            inset: '24px',
            border: '1px solid rgba(235, 199, 127, 0.25)',
            borderRadius: '24px',
            display: 'flex',
          }}
        />

        {/* Brand Logo with Khatam Star */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '96px',
            height: '96px',
            borderRadius: '26px',
            backgroundColor: '#EBC77F',
            color: '#0A433E',
            marginBottom: '28px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.3)',
          }}
        >
          {/* Logo Mark SVG */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 32 32"
            fill="none"
            stroke="#0A433E"
            strokeWidth="1.8"
          >
            <rect x="9" y="9" width="14" height="14" />
            <rect x="9" y="9" width="14" height="14" transform="rotate(45 16 16)" />
            <path
              d="M13.5 14.5v3M16 13v6M18.5 14.5v3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: '56px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            textAlign: 'center',
            marginBottom: '16px',
            color: '#FBF5EA',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <span>صَدى</span>
          <span style={{ color: '#EBC77F' }}>·</span>
          <span>Sada</span>
        </div>

        {/* Subtitle / Tagline */}
        <div
          style={{
            fontSize: '24px',
            color: '#D9EAE4',
            textAlign: 'center',
            maxWidth: '750px',
            lineHeight: 1.4,
            marginBottom: '32px',
          }}
        >
          Turn client voice notes into organized work · Bilingual Arabic &amp; English AI Workspace
        </div>

        {/* Tech Badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(235, 199, 127, 0.15)',
              border: '1px solid rgba(235, 199, 127, 0.35)',
              color: '#EBC77F',
              fontSize: '15px',
              fontWeight: 600,
              display: 'flex',
            }}
          >
            IFM K2 Horizon 375B
          </div>
          <div
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 600,
              display: 'flex',
            }}
          >
            Jais-ASR Speech
          </div>
          <div
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              color: '#FFFFFF',
              fontSize: '15px',
              fontWeight: 600,
              display: 'flex',
            }}
          >
            512K Context
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
