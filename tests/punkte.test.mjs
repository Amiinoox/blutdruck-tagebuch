import test from 'node:test';
import assert from 'node:assert/strict';
import { gesamtPunkte, tagesPunkte, guthaben, pflanze } from '../js/logik/punkte.js';
import { messung, beide } from './hilfe.mjs';

const T = '2026-05-04';

test('10 Punkte je Messzeit, 25 für beide', () => {
  assert.equal(tagesPunkte([], T), 0);
  assert.equal(tagesPunkte([messung(T, 'morgens')], T), 10);
  assert.equal(tagesPunkte([messung(T, 'abends')], T), 10);
  assert.equal(tagesPunkte(beide(T), T), 25);
});
test('Zusätzliche Messungen bringen nichts', () => {
  assert.equal(gesamtPunkte([...beide(T), ...beide(T), messung(T)]), 25);
});
test('Hohe Werte ändern die Punkte nicht', () => {
  const hoch = messung(T, 'morgens', { werte: [{ oben: 210, unten: 125, puls: 110 }] });
  assert.equal(gesamtPunkte([hoch]), 10);
});
test('Nachtrag am selben Tag zählt, später nicht', () => {
  assert.equal(gesamtPunkte([messung(T, 'morgens', { erstelltTag: T })]), 10);
  assert.equal(gesamtPunkte([messung(T, 'morgens', { erstelltTag: '2026-05-05' })]), 0);
});
test('Löschen: Punkte werden neu berechnet, Doppelte fangen auf', () => {
  const [a, b] = beide(T);
  const doppelt = messung(T, 'morgens');
  assert.equal(gesamtPunkte([a, b, doppelt]), 25);
  assert.equal(gesamtPunkte([b, doppelt]), 25);
  assert.equal(gesamtPunkte([b]), 10);
});
test('Bearbeiten: andere Tageszeit oder anderer Tag', () => {
  const [a, b] = beide(T);
  assert.equal(gesamtPunkte([a, { ...b, tageszeit: 'morgens' }]), 10);
  assert.equal(gesamtPunkte([a, { ...b, tag: '2026-05-03' }]), 10); // auf Vortag verschoben: Nachtrag
});
test('Einlösen verringert das Guthaben, nicht die Gesamtpunkte', () => {
  const l = Array.from({ length: 8 }, (_, i) => beide(`2026-05-0${i + 1}`)).flat();
  assert.equal(gesamtPunkte(l), 200);
  assert.equal(guthaben(l, [{ preis: 150 }]), 50);
  assert.equal(pflanze(gesamtPunkte(l)).stufe, 3);
});
test('Guthaben wird nie negativ', () => {
  assert.equal(guthaben([messung(T)], [{ preis: 150 }]), 0);
});
test('Pflanze: sechs Stufen, schrumpft nie', () => {
  assert.deepEqual([0, 49, 50, 200, 500, 1000, 1999, 2000, 9999].map((p) => pflanze(p).stufe), [1, 1, 2, 3, 4, 5, 5, 6, 6]);
  const p = pflanze(180, 3);
  assert.equal(p.stufe, 3);
  assert.equal(p.anteil, 0);
  assert.equal(p.fehlen, 320);
  assert.equal(pflanze(2000).naechste, null);
});
