import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { erzeugePdf, pdfText } from '../js/export/pdf.js';
import { plusTage } from '../js/logik/datum.js';
import { messung } from './hilfe.mjs';

const quelle = readFileSync(new URL('../lib/jspdf.umd.min.js', import.meta.url), 'utf8');
const modul = { exports: {} };
new Function('exports', 'module', 'require', quelle)(modul.exports, modul, () => ({}));
const { jsPDF } = modul.exports;

const ziel = { oben: 135, unten: 85 };
const basis = { von: '2026-01-01', bis: '2026-03-31', ziel, erstellt: '2026-03-31' };

test('PDF-Text: Umlaute bleiben, Emojis fallen weg', () => {
  assert.equal(pdfText('Größe u\u0308ber 😀👍🏽 „gut“ – 5 €'), 'Größe über „gut“ – 5 €');
  assert.equal(pdfText('a\n\nb'), 'a b');
  assert.equal(pdfText('漢'), '?');
});
test('PDF mit 90 Tagen läuft über mehrere Seiten', () => {
  const l = Array.from({ length: 90 }, (_, i) => ['morgens', 'abends'].map((z, k) => messung(plusTage('2026-01-01', i), z, {
    werte: [{ oben: 122 + ((i * 7 + k * 5) % 19), unten: 74 + ((i * 5 + k * 3) % 14), puls: 62 + (i % 15) },
      ...(i % 3 ? [{ oben: 119 + ((i * 5) % 17), unten: 73 + ((i * 3) % 12), puls: 60 + (i % 12) }] : [])],
    merkmale: i % 6 ? [] : ['Stress', 'schlecht geschlafen'],
    bemerkung: i === 4 ? 'Längere Bemerkung mit Umlauten: spät ins Bett, morgens müde, danach Spaziergang. '.repeat(3) : '',
  }))).flat();
  const doc = erzeugePdf(jsPDF, { ...basis, messungen: l, name: 'Erika Mustermann' });
  assert.ok(doc.getNumberOfPages() >= 4);
  const daten = Buffer.from(doc.output('arraybuffer'));
  assert.equal(daten.subarray(0, 5).toString(), '%PDF-');
  if (process.env.PDF_AUSGABE) writeFileSync(process.env.PDF_AUSGABE, daten);
});
test('PDF ohne Messungen und mit überlanger Bemerkung stürzt nicht ab', () => {
  assert.equal(erzeugePdf(jsPDF, { ...basis, messungen: [] }).getNumberOfPages(), 1);
  const lang = messung('2026-01-05', 'morgens', { bemerkung: 'wort '.repeat(400) });
  assert.ok(erzeugePdf(jsPDF, { ...basis, messungen: [lang] }).getNumberOfPages() >= 1);
});
