// Kleiner Webserver nur zum Ausprobieren am PC: node werkzeuge/server.mjs
// Liefert die App absichtlich unter einem Unterordner aus, wie GitHub Pages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const basis = '/blutdruck-tagebuch/';
const port = Number(process.env.PORT) || 8123;
const typen = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};

createServer(async (anfrage, antwort) => {
  const pfad = decodeURIComponent(new URL(anfrage.url, 'http://localhost').pathname);
  if (!pfad.startsWith(basis)) { antwort.writeHead(302, { location: basis }).end(); return; }
  const datei = normalize(join(wurzel, pfad.slice(basis.length) || 'index.html'));
  try {
    if (!datei.startsWith(wurzel.endsWith(sep) ? wurzel : wurzel + sep) || !typen[extname(datei)]) throw new Error('nicht erlaubt');
    const inhalt = await readFile(datei);
    antwort.writeHead(200, { 'content-type': typen[extname(datei)], 'cache-control': 'max-age=600' }).end(inhalt);
  } catch { antwort.writeHead(404).end('Nicht gefunden'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}${basis}`));
