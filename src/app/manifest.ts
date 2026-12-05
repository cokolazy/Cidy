import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cidy — Personal Academic Command Center',
    short_name: 'Cidy',
    description: 'Aplikasi e-learning dan pendamping kuliah pribadi berbasis PWA',
    start_url: '/',
    display: 'standalone',
    background_color: '#EEF1F6',
    theme_color: '#EEF1F6',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
