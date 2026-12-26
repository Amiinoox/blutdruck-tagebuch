// Datumslogik. Ein "tag" ist immer ein Text wie "2026-12-26" in Ortszeit.
// Gerechnet wird mit Kalendertagen, nie mit "24 Stunden". So kann die
// Zeitumstellung (Tage mit 23 oder 25 Stunden) nichts verschieben.

const MS_PRO_TAG = 86400000;
const zwei = (n) => String(n).padStart(2, '0');

export function tagVon(datum = new Date()) {
  return `${datum.getFullYear()}-${zwei(datum.getMonth() + 1)}-${zwei(datum.getDate())}`;
}

export function uhrzeitVon(datum = new Date()) {
  return `${zwei(datum.getHours())}:${zwei(datum.getMinutes())}`;
}

export function istTag(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  return nummerZuTag(tagZuNummer(text)) === text;
}

export function istUhrzeit(text) {
  return typeof text === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
}

export function tagZuNummer(tag) {
  const [j, m, t] = tag.split('-').map(Number);
  return Math.round(Date.UTC(j, m - 1, t) / MS_PRO_TAG);
}

export function nummerZuTag(nummer) {
  const d = new Date(nummer * MS_PRO_TAG);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function plusTage(tag, anzahl) {
  return nummerZuTag(tagZuNummer(tag) + anzahl);
}

export function tageZwischen(von, bis) {
  return tagZuNummer(bis) - tagZuNummer(von);
}

/** Montag der Kalenderwoche, zu der der Tag gehört. */
export function wochenbeginn(tag) {
  const n = tagZuNummer(tag);
  const wochentag = (((n + 3) % 7) + 7) % 7; // 0 = Montag (1.1.1970 war ein Donnerstag)
  return nummerZuTag(n - wochentag);
}

export function tageszeitVorschlag(uhrzeit) {
  return Number(uhrzeit.slice(0, 2)) < 14 ? 'morgens' : 'abends';
}

/**
 * An welchem Tag gilt eine Messung als erfasst?
 * Wer kurz vor Mitternacht beginnt und kurz danach speichert, erfasst noch
 * am alten Tag. Liegt mehr als eine Stunde dazwischen, zählt der Speichertag.
 */
export function erfassungstag(begonnen, gespeichert) {
  const minuten = (gespeichert.getTime() - begonnen.getTime()) / 60000;
  if (minuten >= 0 && minuten <= 60) return tagVon(begonnen);
  return tagVon(gespeichert);
}

const alsUtc = (tag) => new Date(tagZuNummer(tag) * MS_PRO_TAG);
const format = (optionen) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...optionen });
const F_LANG = format({ weekday: 'long', day: 'numeric', month: 'long' });
const F_KURZ = format({ day: '2-digit', month: '2-digit', year: 'numeric' });
const F_ACHSE = format({ day: 'numeric', month: 'numeric' });
const F_WOCHENTAG = format({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

export const datumLang = (tag) => F_LANG.format(alsUtc(tag));
export const datumKurz = (tag) => F_KURZ.format(alsUtc(tag));
export const datumAchse = (tag) => F_ACHSE.format(alsUtc(tag));
export const datumMitWochentag = (tag) => F_WOCHENTAG.format(alsUtc(tag));
