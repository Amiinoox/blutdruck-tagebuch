// Prüft den Aufbau der App: Offline-Liste vollständig, nichts Externes, Pfade relativ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const wurzel = new URL('../', import.meta.url);
const lies = (d) => readFileSync(new URL(d, wurzel), 'utf8');
const alle = (ordner) => readdirSync(new URL(ordner, wurzel), { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile()).map((d) => `${d.parentPath}/${d.name}`.replaceAll('\\', '/').split(`/${ordner}`).at(-1)).map((d) => ordner + d.replace(/^\//, ''));

const sw = lies('sw.js');
const liste = [...sw.match(/const DATEIEN = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('Offline-Liste enthält genau die Dateien der App', () => {
  const erwartet = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'lib/jspdf.umd.min.js',
    ...alle('js/'), ...alle('icons/')].sort();
  assert.deepEqual([...liste].sort(), erwartet);
  for (const d of liste) assert.ok(existsSync(new URL(d, wurzel)), d);
});
test('Alle Pfade sind relativ, nichts wird von außen geladen', () => {
  for (const d of ['index.html', 'css/app.css', 'manifest.webmanifest', 'sw.js', ...alle('js/')]) {
    const inhalt = lies(d).replaceAll('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(inhalt, /https?:\/\//, d);
    assert.doesNotMatch(inhalt, /(?:src|href)="\/|from '\/|url\(\//, d);
  }
});
test('Texte werden nie als HTML eingefügt', () => {
  for (const d of alle('js/')) assert.doesNotMatch(lies(d), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, d);
});
