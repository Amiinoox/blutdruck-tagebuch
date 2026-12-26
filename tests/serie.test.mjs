import test from 'node:test';
import assert from 'node:assert/strict';
import { berechneSerie } from '../js/logik/serie.js';
import { berechneAbzeichen } from '../js/logik/abzeichen.js';
import { plusTage } from '../js/logik/datum.js';
import { messung, beide } from './hilfe.mjs';

// 2026-05-04 ist ein Montag
const reihe = (start, n) => Array.from({ length: n }, (_, i) => plusTage(start, i));

test('Leer und einfache Serie', () => {
  assert.equal(berechneSerie([], '2026-05-04').aktuell, 0);
  assert.equal(berechneSerie(reihe('2026-05-04', 5), '2026-05-08').aktuell, 5);
});
test('Heute noch nicht gemessen unterbricht nicht und kostet keinen Joker', () => {
  const s = berechneSerie(reihe('2026-05-04', 3), '2026-05-07');
  assert.equal(s.aktuell, 3);
  assert.equal(s.jokerFrei, true);
});
test('Ein verpasster Tag: Joker rettet automatisch, zählt aber nicht mit', () => {
  const s = berechneSerie(['2026-05-04', '2026-05-05', '2026-05-07'], '2026-05-07');
  assert.equal(s.aktuell, 3);
  assert.deepEqual(s.jokerTage, ['2026-05-06']);
  assert.equal(s.jokerFrei, false);
});
test('Joker greift schon, bevor wieder gemessen wurde', () => {
  const s = berechneSerie(['2026-05-04', '2026-05-05'], '2026-05-07');
  assert.equal(s.aktuell, 2);
  assert.deepEqual(s.jokerTage, ['2026-05-06']);
});
test('Zweiter verpasster Tag derselben Woche: Serie beginnt neu', () => {
  const s = berechneSerie(['2026-05-04', '2026-05-06', '2026-05-08'], '2026-05-08');
  assert.equal(s.aktuell, 1);
  assert.equal(s.laengste, 2);
});
test('Zwei Tage hintereinander in einer Woche: kein Joker wird verschwendet', () => {
  const s = berechneSerie(['2026-05-04', '2026-05-07', '2026-05-09'], '2026-05-09');
  assert.deepEqual(s.jokerTage, ['2026-05-08']);
  assert.equal(s.aktuell, 2);
});
test('Neue Woche, neuer Joker: Sonntag und Montag verpasst', () => {
  const s = berechneSerie(['2026-05-08', '2026-05-09', '2026-05-12'], '2026-05-12');
  assert.deepEqual(s.jokerTage, ['2026-05-10', '2026-05-11']);
  assert.equal(s.aktuell, 3);
});
test('Drei Tage verpasst: Serie endet', () => {
  assert.equal(berechneSerie(['2026-05-08', '2026-05-12'], '2026-05-12').aktuell, 1);
  assert.equal(berechneSerie(['2026-05-08'], '2026-05-12').aktuell, 0);
});
test('Woche über den Jahreswechsel hat nur einen Joker', () => {
  // Montag 28.12.2026 bis Sonntag 3.1.2027
  const s = berechneSerie(['2026-12-28', '2026-12-30', '2027-01-01', '2027-01-03'], '2027-01-03');
  assert.deepEqual(s.jokerTage, ['2026-12-29']); // 02.01. liegt in derselben Woche
  assert.equal(s.laengste, 2);
});
test('Tage in der Zukunft werden ignoriert', () => {
  assert.equal(berechneSerie(['2026-05-04', '2026-05-09'], '2026-05-04').aktuell, 1);
});

const hat = (l, heute, id) => berechneAbzeichen(l, heute).find((a) => a.id === id).seit;
test('Abzeichen: erste Messung und 3/7 Tage', () => {
  const l = reihe('2026-05-04', 7).map((t) => messung(t));
  assert.equal(hat([], '2026-05-10', 'erste'), null);
  assert.equal(hat(l, '2026-05-10', 'erste'), '2026-05-04');
  assert.equal(hat(l, '2026-05-10', 'tage3'), '2026-05-06');
  assert.equal(hat(l, '2026-05-10', 'tage7'), '2026-05-10');
  assert.equal(hat(l, '2026-05-10', 'tage14'), null);
});
test('Abzeichen bleiben, wenn die Serie später reißt', () => {
  const l = reihe('2026-05-04', 3).map((t) => messung(t));
  assert.equal(hat(l, '2026-08-01', 'tage3'), '2026-05-06');
});
test('Vollständige Woche: Montag bis Sonntag, jeweils beide Zeiten', () => {
  const voll = reihe('2026-05-04', 7).flatMap(beide);
  assert.equal(hat(voll, '2026-05-10', 'woche'), '2026-05-10');
  assert.equal(hat(voll.slice(0, -1), '2026-05-10', 'woche'), null);
  const versetzt = reihe('2026-05-05', 7).flatMap(beide); // sieben Tage, aber Di bis Mo
  assert.equal(hat(versetzt, '2026-05-11', 'woche'), null);
});
test('Nachträge zählen nicht für Abzeichen', () => {
  assert.equal(hat([messung('2026-05-04', 'morgens', { erstelltTag: '2026-05-06' })], '2026-05-06', 'erste'), null);
});
