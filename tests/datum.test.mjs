process.env.TZ = 'Europe/Berlin';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  tagVon, uhrzeitVon, plusTage, tageZwischen, wochenbeginn, erfassungstag, istTag, istUhrzeit, tageszeitVorschlag,
} from '../js/logik/datum.js';
import { berechneSerie } from '../js/logik/serie.js';
import { gesamtPunkte } from '../js/logik/punkte.js';
import { messung } from './hilfe.mjs';

test('Zeitzone für die Tests ist wirklich Berlin', () => {
  assert.equal(new Date(2026, 0, 1).getTimezoneOffset(), -60);
  assert.equal(new Date(2026, 6, 1).getTimezoneOffset(), -120);
});
test('Tageswechsel: Ortszeit zählt, nicht UTC', () => {
  assert.equal(tagVon(new Date('2026-05-04T21:59:59Z')), '2026-05-04'); // 23:59 in Berlin
  assert.equal(tagVon(new Date('2026-05-04T22:00:00Z')), '2026-05-05'); // 00:00 in Berlin
  assert.equal(uhrzeitVon(new Date('2026-01-04T23:05:00Z')), '00:05');
});
test('Messung über Mitternacht zählt zum alten Tag, aber nur bis zu einer Stunde', () => {
  const start = new Date(2026, 4, 4, 23, 55);
  assert.equal(erfassungstag(start, new Date(2026, 4, 4, 23, 59)), '2026-05-04');
  assert.equal(erfassungstag(start, new Date(2026, 4, 5, 0, 5)), '2026-05-04');
  assert.equal(erfassungstag(start, new Date(2026, 4, 5, 9, 0)), '2026-05-05');
});
test('Zeitumstellung im März (Tag mit 23 Stunden)', () => {
  assert.equal(plusTage('2026-03-28', 1), '2026-03-29');
  assert.equal(plusTage('2026-03-29', 1), '2026-03-30');
  assert.equal(tageZwischen('2026-03-28', '2026-03-30'), 2);
  assert.equal(tagVon(new Date(2026, 2, 29, 0, 30)), '2026-03-29');
  assert.equal(tagVon(new Date(2026, 2, 29, 23, 30)), '2026-03-29');
});
test('Zeitumstellung im Oktober (Tag mit 25 Stunden)', () => {
  assert.equal(plusTage('2026-10-25', 1), '2026-10-26');
  assert.equal(tageZwischen('2026-10-24', '2026-10-26'), 2);
  // 02:30 gibt es zweimal, beide gehören zum selben Tag
  assert.equal(tagVon(new Date('2026-10-25T00:30:00Z')), '2026-10-25');
  assert.equal(tagVon(new Date('2026-10-25T01:30:00Z')), '2026-10-25');
  // Mitternachtsregel misst echte Minuten: 02:50 Sommerzeit bis 02:10 Winterzeit = 20 Minuten
  assert.equal(erfassungstag(new Date('2026-10-25T00:50:00Z'), new Date('2026-10-25T01:10:00Z')), '2026-10-25');
});
test('Serie und Punkte laufen über beide Zeitumstellungen weiter', () => {
  for (const start of ['2026-03-26', '2026-10-22']) {
    const tage = Array.from({ length: 7 }, (_, i) => plusTage(start, i));
    const s = berechneSerie(tage, tage[6]);
    assert.equal(s.aktuell, 7);
    assert.deepEqual(s.jokerTage, []);
    assert.equal(gesamtPunkte(tage.map((t) => messung(t))), 70);
  }
});
test('Wochenbeginn ist Montag, auch über Monat und Jahr', () => {
  assert.equal(wochenbeginn('2026-05-04'), '2026-05-04');
  assert.equal(wochenbeginn('2026-05-10'), '2026-05-04');
  assert.equal(wochenbeginn('2027-01-03'), '2026-12-28');
});
test('Schaltjahr und ungültige Daten', () => {
  assert.equal(plusTage('2028-02-28', 1), '2028-02-29');
  assert.equal(istTag('2027-02-29'), false);
  assert.equal(istTag('2026-13-01'), false);
  assert.equal(istTag('2026-05-04'), true);
  assert.equal(istUhrzeit('24:00'), false);
  assert.equal(istUhrzeit('23:59'), true);
});
test('Vorschlag für die Tageszeit', () => {
  assert.equal(tageszeitVorschlag('06:30'), 'morgens');
  assert.equal(tageszeitVorschlag('13:59'), 'morgens');
  assert.equal(tageszeitVorschlag('14:00'), 'abends');
});
