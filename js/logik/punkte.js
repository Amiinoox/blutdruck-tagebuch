// Punkte, Guthaben und Pflanze. Alles wird aus den Messungen berechnet und
// nie als Zählerstand gespeichert. So stimmt es nach jeder Änderung.
// Die Höhe der Blutdruckwerte kommt hier bewusst nirgends vor.

export const PUNKTE_JE_ZEIT = 10;
export const BONUS_BEIDE = 5;
export const STUFEN = [0, 50, 200, 500, 1000, 2000];
export const STUFEN_NAMEN = ['Samen', 'Keimling', 'Jungpflanze', 'Kräftige Pflanze', 'Knospen', 'Volle Blüte'];

/** Nachträge zählen nur, wenn sie noch am selben Tag erfasst wurden. */
export const zaehlt = (m) => m.erstelltTag === m.tag;

export function tagesPunkte(messungen, tag) {
  const zeiten = new Set(messungen.filter((m) => m.tag === tag && zaehlt(m)).map((m) => m.tageszeit));
  return punkteFuer(zeiten);
}

function punkteFuer(zeiten) {
  const n = (zeiten.has('morgens') ? 1 : 0) + (zeiten.has('abends') ? 1 : 0);
  return n * PUNKTE_JE_ZEIT + (n === 2 ? BONUS_BEIDE : 0);
}

/** Map: Tag -> Menge der Messzeiten, die für Belohnungen zählen. */
export function zaehlendeTage(messungen) {
  const tage = new Map();
  for (const m of messungen) {
    if (!zaehlt(m)) continue;
    if (!tage.has(m.tag)) tage.set(m.tag, new Set());
    tage.get(m.tag).add(m.tageszeit);
  }
  return tage;
}

export function gesamtPunkte(messungen) {
  let summe = 0;
  for (const zeiten of zaehlendeTage(messungen).values()) summe += punkteFuer(zeiten);
  return summe;
}

/** Guthaben zum Ausgeben, nie negativ angezeigt. */
export function guthaben(messungen, einloesungen) {
  const ausgegeben = einloesungen.reduce((s, e) => s + e.preis, 0);
  return Math.max(0, gesamtPunkte(messungen) - ausgegeben);
}

/** Stufe 1 bis 6. Eine erreichte Stufe bleibt, die Pflanze schrumpft nie. */
export function pflanze(gesamt, hoechsteStufe = 1) {
  const ausPunkten = STUFEN.filter((s) => gesamt >= s).length;
  const stufe = Math.min(STUFEN.length, Math.max(1, ausPunkten, hoechsteStufe));
  const naechste = stufe < STUFEN.length ? STUFEN[stufe] : null;
  const start = STUFEN[stufe - 1];
  const anteil = naechste == null ? 1 : Math.min(1, Math.max(0, (gesamt - start) / (naechste - start)));
  return { stufe, name: STUFEN_NAMEN[stufe - 1], naechste, fehlen: naechste == null ? 0 : naechste - gesamt, anteil };
}
