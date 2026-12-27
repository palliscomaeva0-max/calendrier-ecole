/* Calendrier école : fonctionnement sans internet.
   Changer VERSION à chaque mise en ligne : le téléphone prend alors la nouvelle version à l'ouverture suivante.
   D'autres applis vivent à la même adresse : on ne touche qu'aux réserves qui commencent par « ce- ». */
const VERSION = 'ce-2026-12-27-5';
const POLICES = 'ce-polices';
const FICHIERS = ['./', 'index.html', 'base.css', 'plus.css', 'cours.js', 'tfe.js', 'app.js', 'manifest.webmanifest',
  'icones/apple-touch-icon.png', 'icones/icone-192.png', 'icones/icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(cles => Promise.all(cles.filter(k => k.startsWith('ce-') && k !== VERSION && k !== POLICES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Un fichier qui manque dans la réserve est repris en ligne, puis remis dans la réserve */
const servir = async (cle, req) => {
  const c = await caches.open(VERSION);
  const vu = await c.match(cle, { ignoreSearch: true });
  if (vu) return vu;
  const r = await fetch(req);
  if (r && r.ok) c.put(cle, r.clone());
  return r;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(POLICES).then(async c => {
      const vu = await c.match(req);
      if (vu) return vu;
      const r = await fetch(req);
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
      return r;
    }));
    return;
  }
  /* Les calendriers à suivre (.ics) viennent toujours d'internet, jamais de la réserve */
  if (url.origin !== self.location.origin || url.pathname.endsWith('.ics')) return;
  e.respondWith(req.mode === 'navigate' ? servir('index.html', req) : servir(req, req));
});
