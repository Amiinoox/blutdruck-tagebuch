import test from 'node:test';
import assert from 'node:assert/strict';
import { mittelwert, durchschnitt, pruefeWert, istSehrHoch, zahl, imZiel, spanne } from '../js/logik/werte.js';
import { messung } from './hilfe.mjs';

const w = (oben, unten, puls = 70) => ({ oben, unten, puls });

test('Mittelwert aus zwei Werten wird gerundet', () => {
  assert.deepEqual(mittelwert([w(130, 80, 70), w(125, 83, 73)]), { oben: 128, unten: 82, puls: 72 });
});
test('Mittelwert aus einer einzelnen Messung', () => {
  assert.deepEqual(mittelwert([w(131, 84, 66)]), { oben: 131, unten: 84, puls: 66 });
});
test('Fehlender Puls verfälscht den Mittelwert nicht', () => {
  assert.equal(mittelwert([w(120, 80, null), w(120, 80, 60)]).puls, 60);
  assert.equal(mittelwert([w(120, 80, null)]).puls, null);
});
test('Durchschnitt getrennt nach morgens und abends', () => {
  const l = [
    messung('2026-01-01', 'morgens', { werte: [w(140, 90)] }),
    messung('2026-01-02', 'morgens', { werte: [w(130, 80)] }),
    messung('2026-01-01', 'abends', { werte: [w(120, 70)] }),
  ];
  assert.deepEqual(durchschnitt(l, 'morgens'), { oben: 135, unten: 85, puls: 70, anzahl: 2 });
  assert.deepEqual(durchschnitt(l, 'abends'), { oben: 120, unten: 70, puls: 70, anzahl: 1 });
  assert.equal(durchschnitt(l).oben, 130);
  assert.equal(durchschnitt([], 'abends'), null);
});
test('Durchschnitt rundet erst am Schluss', () => {
  const l = [
    messung('2026-01-01', 'morgens', { werte: [w(120, 80), w(121, 80)] }), // 120,5
    messung('2026-01-02', 'morgens', { werte: [w(120, 80), w(121, 80)] }), // 120,5
    messung('2026-01-03', 'morgens', { werte: [w(120, 80)] }), // 120 -> 120,33
  ];
  assert.equal(durchschnitt(l).oben, 120);
});
test('Eingabe: nur ganze Zahlen mit bis zu drei Stellen', () => {
  assert.equal(zahl(' 128 '), 128);
  for (const t of ['', '12,5', 'abc', '-5', '1234', null, undefined]) assert.equal(zahl(t), null);
});
test('Prüfung: oberer Wert muss größer sein', () => {
  assert.equal(pruefeWert(w(80, 120)).fehler[0].vertauscht, true);
  assert.equal(pruefeWert(w(80, 80)).fehler.length, 1);
  assert.equal(pruefeWert(w(null, 80)).fehler.length, 1);
});
test('Prüfung: unplausible Werte werden nur nachgefragt', () => {
  for (const wert of [w(300, 80), w(60, 45), w(120, 30), w(120, 80, 220), w(120, 80, null), w(120, 110)]) {
    const { fehler, rueckfragen } = pruefeWert(wert);
    assert.equal(fehler.length, 0);
    assert.ok(rueckfragen.length > 0, JSON.stringify(wert));
  }
  assert.deepEqual(pruefeWert(w(128, 82, 68)), { fehler: [], rueckfragen: [] });
});
test('Hinweis bei sehr hohen Werten: genau ab 180 oder 110, je Einzelwert', () => {
  assert.equal(istSehrHoch([w(179, 109)]), false);
  assert.equal(istSehrHoch([w(180, 80)]), true);
  assert.equal(istSehrHoch([w(150, 110)]), true);
  assert.equal(istSehrHoch([w(182, 90), w(150, 85)]), true); // Mittelwert läge darunter
});
test('Hinweis in der Schwangerschaft: ab 160 oder 110', () => {
  assert.equal(istSehrHoch([w(159, 109)], true), false);
  assert.equal(istSehrHoch([w(160, 90)], true), true);
  assert.equal(istSehrHoch([w(160, 90)], false), false);
});
test('Zielwert bedeutet: unter 135 und unter 85', () => {
  const ziel = { oben: 135, unten: 85 };
  assert.equal(imZiel(messung('2026-01-01', 'morgens', { werte: [w(134, 84)] }), ziel), true);
  assert.equal(imZiel(messung('2026-01-01', 'morgens', { werte: [w(135, 84)] }), ziel), false);
  assert.equal(imZiel(messung('2026-01-01', 'morgens', { werte: [w(134, 85)] }), ziel), false);
});
test('Spanne über alle Einzelwerte', () => {
  const l = [messung('2026-01-01', 'morgens', { werte: [w(120, 80), w(140, 70)] })];
  assert.deepEqual(spanne(l), { obenMin: 120, obenMax: 140, untenMin: 70, untenMax: 80 });
});
