/* Service worker: makes the site installable and usable offline.
   Pages and data always come from the network when there is one, so the
   refresh button keeps working; the stored copy is only a fallback. */
const CACHE = 'knife-codex-v1';
const SHARED_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('knife-codex-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

async function store(req, res) {
  if (!res || !(res.ok || res.type === 'opaque')) return;
  const cache = await caches.open(CACHE);
  await cache.put(req, res);
  // Keep one build of each file: drop copies with an older ?v=.
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.searchParams.has('v')) return;
  for (const old of await cache.keys()) {
    const o = new URL(old.url);
    if (o.origin === url.origin && o.pathname === url.pathname && o.search !== url.search) await cache.delete(old);
  }
}

async function fromNetwork(e) {
  // Files without a ?v= build number can change under the same name, so ask the
  // server instead of trusting the browser's own stored copy.
  const url = new URL(e.request.url);
  const recheck = url.origin === location.origin && e.request.mode !== 'navigate' && !url.searchParams.has('v');
  const res = await fetch(e.request, recheck ? { cache: 'no-cache' } : undefined);
  e.waitUntil(store(e.request, res.clone()));
  return res;
}

async function cacheFirst(e) {
  return await caches.match(e.request) || fromNetwork(e);
}

/* Network first, but don't leave people waiting on a bad connection. */
async function networkFirst(e) {
  const cached = await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
  if (!cached) return fromNetwork(e);
  const net = fromNetwork(e);
  net.catch(() => {});
  const slow = new Promise(r => setTimeout(() => r(cached), 4000));
  return Promise.race([net.catch(() => cached), slow]);
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('/version.json')) return;          // always live
    e.respondWith(url.searchParams.has('v') ? cacheFirst(e) : networkFirst(e));
  } else if (SHARED_HOSTS.includes(url.hostname)) {
    e.respondWith(cacheFirst(e));
  }
});

/* The page sends the files it loaded before this worker was in charge. */
self.addEventListener('message', e => {
  if (!e.data || !Array.isArray(e.data.cache)) return;
  e.waitUntil(Promise.all(e.data.cache.map(async u => {
    const url = new URL(u);
    if (url.pathname.endsWith('/version.json')) return;
    if (url.origin !== location.origin && !SHARED_HOSTS.includes(url.hostname)) return;
    if (await caches.match(u)) return;
    const req = new Request(u, url.origin === location.origin ? {} : { mode: 'no-cors' });
    try { await store(req, await fetch(req)); } catch (err) { /* try again next visit */ }
  })));
});

/* ---------- Daily Dojo reminder ----------
   reminder.js leaves a small note in its own cache: is the reminder on, and
   when was the Daily Dojo last done? */
const REMINDER_URL = new URL('__reminder', self.registration.scope).href;
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function remind() {
  const cache = await caches.open('kc-reminder');
  const res = await cache.match(REMINDER_URL);
  if (!res) return;
  const info = await res.json();
  const now = new Date();
  const today = dayKey(now);
  if (!info.on || info.done === today || info.shown === today) return;
  if (now.getHours() < 9 || now.getHours() >= 22) return;      // not at night
  const open = await self.clients.matchAll({ type: 'window' });
  if (open.some(c => c.visibilityState === 'visible')) return;  // the app shows its own note
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const streak = info.done === dayKey(y) ? info.streak : 0;
  await self.registration.showNotification('Today’s Daily Dojo is waiting', {
    body: streak ? `Five quick questions keep your ${streak}-day streak.` : 'Five quick questions.',
    icon: 'assets/shelf-icon-192.png',
    badge: 'assets/shelf-badge-96.png',
    tag: 'daily-dojo'
  });
  await cache.put(REMINDER_URL, new Response(JSON.stringify({ ...info, shown: today })));
}
self.addEventListener('periodicsync', e => {
  if (e.tag === 'daily-dojo') e.waitUntil(remind());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window' });
    if (open.length) {
      await open[0].focus();
      open[0].postMessage('open-daily');
    } else {
      await self.clients.openWindow(self.registration.scope + '#daily');
    }
  })());
});
