const CACHE_NAME = 'cidy-static-v3';
const PRECACHE_ASSETS = [
  '/offline.html',
  '/icon.svg',
  '/apple-icon.png',
  '/favicon.ico',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png',
  '/manifest.webmanifest',
];

function isSafeNotificationTarget(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) return null;
    try {
      const parsed = new URL(trimmed, self.location.origin);
      if (parsed.origin !== self.location.origin) return null;
      return parsed.href;
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Hanya cache aset statis publik (/offline.html, /icons/*, /manifest.webmanifest).
// Jangan pernah menyimpan HTML halaman terautentikasi, /api/*, /auth/*, atau request Supabase.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname === '/login' ||
    url.pathname.startsWith('/_next/webpack-hmr')
  ) {
    return;
  }

  const isPublicStaticAsset =
    url.pathname === '/offline.html' ||
    url.pathname === '/icon.svg' ||
    url.pathname === '/apple-icon.png' ||
    url.pathname === '/favicon.ico' ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest';

  if (isPublicStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Navigasi halaman: selalu jaringan (tidak pernah cache HTML terautentikasi),
  // fallback ke /offline.html statis jika jaringan gagal.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/offline.html'))
    );
  }
});

// Terima Web Push Notification dari Server Cidy
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    return;
  }

  const title = payload.title || 'Pengingat Cidy';
  const safeUrl = isSafeNotificationTarget(payload.url) || `${self.location.origin}/`;
  const safeMeetingUrl = isSafeNotificationTarget(payload.meetingUrl);

  const options = {
    body: payload.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    vibrate: [150, 80, 150],
    tag: payload.tag || 'cidy-reminder',
    renotify: true,
    data: {
      url: safeUrl,
      meetingUrl: safeMeetingUrl,
    },
    actions: safeMeetingUrl
      ? [
          { action: 'join_zoom', title: 'Gabung Zoom' },
          { action: 'open_app', title: 'Buka Cidy' },
        ]
      : [{ action: 'open_app', title: 'Lihat Tugas' }],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Aksi saat notifikasi atau tombolnya diklik
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { url, meetingUrl } = event.notification.data || {};
  const rawTarget =
    event.action === 'join_zoom' && meetingUrl ? meetingUrl : url || '/';
  const targetUrl =
    isSafeNotificationTarget(rawTarget) || `${self.location.origin}/`;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        const targetOrigin = new URL(targetUrl).origin;
        if (targetOrigin === self.location.origin) {
          for (const client of clientList) {
            if (client.url === targetUrl && 'focus' in client) {
              return client.focus();
            }
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
