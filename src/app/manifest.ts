import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sada — Turn Client Voice Notes into Organized Work',
    short_name: 'Sada',
    description: 'Bilingual Arabic & English voice transcription, note workspace, and AI agent actions powered by IFM K2 Horizon & Jais-ASR.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F4EEE2',
    theme_color: '#0E5C55',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon.svg',
        sizes: '180x180',
        type: 'image/svg+xml',
      },
    ],
  };
}
