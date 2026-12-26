// Offline-Betrieb: Alle Dateien werden bei der Installation gespeichert und
// danach immer aus dem Speicher geladen.
// WICHTIG: Bei jeder Änderung an der App die VERSION erhöhen. Erst dadurch
// bekommt das iPhone die neue Fassung.
const VERSION = '4';
const VORSILBE = 'blutdruck-tagebuch-';
const SPEICHER = VORSILBE + VERSION;
const DATEIEN = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'icons/apple-touch-icon-v2.png',
  'icons/icon-192-v2.png',
  'icons/icon-512-v2.png',
  'icons/maskable-512-v2.png',
  'js/ansichten/belohnung.js',
  'js/ansichten/bericht.js',
  'js/ansichten/eingabe.js',
  'js/ansichten/eintrag.js',
  'js/ansichten/ergebnis.js',
  'js/ansichten/heute.js',
  'js/ansichten/mehr.js',
  'js/ansichten/messung.js',
  'js/ansichten/notfall.js',
  'js/ansichten/verlauf.js',
  'js/app.js',
  'js/db.js',
  'js/diagramm.js',
  'js/export/csv.js',
  'js/export/ics.js',
  'js/export/pdf.js',
  'js/export/sicherung.js',
  'js/export/teilen.js',
  'js/logik/abzeichen.js',
  'js/logik/datum.js',
  'js/logik/punkte.js',
  'js/logik/serie.js',
  'js/logik/werte.js',
  'js/pflanze.js',
  'js/ui.js',
  'js/zustand.js',
  'lib/jspdf.umd.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Nur eigene alte Speicher löschen, andere Seiten derselben Adresse nicht anfassen
    for (const name of await caches.keys()) {
      if (name.startsWith(VORSILBE) && name !== SPEICHER) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'aktivieren') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const speicher = await caches.open(SPEICHER);
    const treffer = await speicher.match(e.request, { ignoreSearch: true })
      ?? (e.request.mode === 'navigate' ? await speicher.match('index.html') : null);
    return treffer ?? fetch(e.request);
  })());
});
