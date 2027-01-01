import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mavuno',
    short_name: 'Mavuno',
    description: 'Book tractor services and get paid for farm work.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FFF8F1',
    theme_color: '#C2410C',
    icons: [
      {
        src: '/icons/mavuno-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/mavuno-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/mavuno-maskable-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/mavuno-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
