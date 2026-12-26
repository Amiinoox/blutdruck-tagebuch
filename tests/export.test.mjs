import test from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeCsv } from '../js/export/csv.js';
import { erzeugeIcs } from '../js/export/ics.js';
import { erzeugeSicherung, leseSicherung, zusammenfuehren, sicherungFaellig, STANDARD } from '../js/export/sicherung.js';
import { gesamtPunkte } from '../js/logik/punkte.js';
import { messung, beide } from './hilfe.mjs';

const daten = () => ({
  messungen: [
    ...beide('2026-05-04'),
    messung('2026-05-05', 'abends', {
      werte: [{ oben: 131, unten: 84, puls: 66 }, { oben: 128, unten: 82, puls: null }],
      merkmale: ['Stress', 'schlecht geschlafen'], bemerkung: 'Größe; "Zitat"\nzweite Zeile äöüß',
    }),
  ],
  belohnungen: [{ id: 'b1', name: 'Massage', preis: 150 }],
  einloesungen: [{ id: 'e1', name: 'Massage', preis: 150, tag: '2026-05-05' }],
  einstellungen: { ...STANDARD, zielOben: 130, schwanger: true, hoechsteStufe: 3 },
});

test('Sicherung: Export und Import ergeben dieselben Daten', () => {
  const d = daten();
  assert.deepEqual(leseSicherung(erzeugeSicherung(d)), d);
  assert.deepEqual(leseSicherung('\uFEFF' + erzeugeSicherung(d)), d);
});
test('Import: fremde, kaputte oder neuere Dateien werden abgelehnt', () => {
  assert.throws(() => leseSicherung('hallo'), /kein lesbares JSON/);
  assert.throws(() => leseSicherung('null'), /stammt nicht/);
  assert.throws(() => leseSicherung('{"format":"anderes"}'), /stammt nicht/);
  const roh = JSON.parse(erzeugeSicherung(daten()));
  assert.throws(() => leseSicherung(JSON.stringify({ ...roh, version: 99 })), /neueren App-Version/);
  assert.throws(() => leseSicherung(JSON.stringify({ ...roh, messungen: undefined })), /fehlt der Bereich/);
  roh.messungen[1].werte[0].oben = 'viel';
  assert.throws(() => leseSicherung(JSON.stringify(roh)), /messungen, Eintrag 2/);
});
test('Import: Mittelwert wird neu berechnet, unbekannte Felder fallen weg', () => {
  const roh = JSON.parse(erzeugeSicherung(daten()));
  roh.messungen[0].mittelwert = { oben: 1, unten: 1, puls: 1 };
  roh.messungen[0].fremd = 'x';
  roh.einstellungen.zielOben = 'kaputt';
  const d = leseSicherung(JSON.stringify(roh));
  assert.equal(d.messungen[0].mittelwert.oben, 120);
  assert.equal('fremd' in d.messungen[0], false);
  assert.equal(d.einstellungen.zielOben, 135);
});
test('Zusammenführen: keine Doppelten, jüngere Änderung gewinnt', () => {
  const geraet = daten();
  const datei = leseSicherung(erzeugeSicherung(daten2(geraet)));
  const neu = zusammenfuehren(geraet, datei);
  assert.equal(neu.messungen.length, 4);
  assert.equal(neu.messungen.find((m) => m.id === geraet.messungen[0].id).bemerkung, 'neuer');
  assert.equal(neu.messungen.find((m) => m.id === geraet.messungen[1].id).bemerkung, '');
  assert.equal(neu.einloesungen.length, 1);
  assert.equal(neu.einstellungen.hoechsteStufe, 5);
  assert.equal(neu.einstellungen.zielOben, 130); // Einstellungen des Geräts bleiben
  assert.equal(gesamtPunkte(neu.messungen), 25 + 10 + 10);
});
function daten2(d) {
  return {
    ...d,
    messungen: [
      { ...d.messungen[0], bemerkung: 'neuer', geaendertAm: '2026-06-01T00:00:00.000Z' },
      { ...d.messungen[1], bemerkung: 'älter', geaendertAm: '2026-01-01T00:00:00.000Z' },
      messung('2026-05-06'),
    ],
    einstellungen: { ...d.einstellungen, zielOben: 140, hoechsteStufe: 5 },
  };
}
test('Erinnerung an die Sicherung nach 30 Tagen, verschiebbar', () => {
  const l = [messung('2026-05-01')];
  assert.equal(sicherungFaellig([], STANDARD, '2026-05-31'), false);
  assert.equal(sicherungFaellig(l, STANDARD, '2026-05-30'), false);
  assert.equal(sicherungFaellig(l, STANDARD, '2026-05-31'), true);
  assert.equal(sicherungFaellig(l, { ...STANDARD, letzteSicherung: '2026-05-20' }, '2026-05-31'), false);
  assert.equal(sicherungFaellig(l, { ...STANDARD, sicherungSpaeter: '2026-06-03' }, '2026-06-02'), false);
  assert.equal(sicherungFaellig(l, { ...STANDARD, sicherungSpaeter: '2026-06-03' }, '2026-06-03'), true);
});
test('CSV: deutsches Format, sortiert, Sonderzeichen maskiert', () => {
  const csv = erzeugeCsv(daten().messungen.reverse());
  assert.ok(csv.startsWith('\uFEFFDatum;Uhrzeit;Tageszeit;'));
  const zeilen = csv.slice(1).split('\r\n');
  assert.equal(zeilen[1], '04.05.2026;07:10;morgens;120;80;70;;;;120;80;70;;');
  assert.ok(zeilen[3].startsWith('05.05.2026;19:20;abends;131;84;66;128;82;;130;83;66;Stress, schlecht geschlafen;"Größe; ""Zitat""'));
});
test('CSV: Bemerkungen werden nicht als Formel ausgeführt', () => {
  const csv = erzeugeCsv([messung('2026-05-04', 'morgens', { bemerkung: '=1+1' })]);
  assert.ok(csv.includes(";'=1+1\r\n"));
});
test('Kalender: zwei tägliche Termine mit Alarm in Ortszeit', () => {
  const ics = erzeugeIcs({ morgens: '07:00', abends: '19:30' }, '2026-05-04', new Date('2026-05-04T10:00:00Z'));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 2);
  assert.equal(ics.match(/RRULE:FREQ=DAILY/g).length, 2);
  assert.ok(ics.includes('DTSTART:20260504T070000\r\n')); // ohne Z und ohne TZID
  assert.ok(ics.includes('DTSTART:20260504T193000\r\n'));
  assert.ok(ics.includes('DTSTAMP:20260504T100000Z'));
  for (const z of ics.split('\r\n')) assert.ok(new TextEncoder().encode(z).length <= 75, z);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});
