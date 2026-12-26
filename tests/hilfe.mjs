import { mittelwert } from '../js/logik/werte.js';

let nr = 0;
export function messung(tag, tageszeit = 'morgens', extra = {}) {
  const werte = extra.werte ?? [{ oben: 120, unten: 80, puls: 70 }];
  const uhrzeit = tageszeit === 'morgens' ? '07:10' : '19:20';
  return {
    id: `m${++nr}`, tag, uhrzeit, tageszeit, werte, mittelwert: mittelwert(werte),
    bemerkung: '', merkmale: [],
    erstelltAm: `${tag}T06:10:00.000Z`, erstelltTag: tag, geaendertAm: `${tag}T06:10:00.000Z`,
    ...extra,
  };
}
export const beide = (tag) => [messung(tag, 'morgens'), messung(tag, 'abends')];
