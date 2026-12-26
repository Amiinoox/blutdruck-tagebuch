// Serie mit Joker. Eine Kalenderwoche geht von Montag bis Sonntag.
import { plusTage, tageZwischen, wochenbeginn } from './datum.js';

/**
 * tage:  Tage mit mindestens einer zählenden Messung
 * heute: heutiger Tag. Er ist noch offen und unterbricht die Serie nie.
 *
 * Eine Lücke wird nur überbrückt, wenn für jeden verpassten Tag ein Joker
 * der jeweiligen Woche da ist. Reicht es nicht, wird auch keiner verbraucht.
 * Joker-Tage erhalten die Serie, zählen aber selbst nicht mit.
 */
export function berechneSerie(tage, heute) {
  const sortiert = [...new Set(tage)].filter((t) => t <= heute).sort();
  const jokerTage = [];
  const benutzteWochen = new Set();
  const verlauf = new Map(); // Tag -> Serienlänge an diesem Tag
  let laenge = 0;
  let laengste = 0;

  const ueberbruecke = (von, anzahl) => {
    if (anzahl > 2) return false; // höchstens Sonntag + Montag möglich
    const luecke = Array.from({ length: anzahl }, (_, i) => plusTage(von, i));
    const wochen = luecke.map(wochenbeginn);
    if (new Set(wochen).size !== wochen.length || wochen.some((w) => benutzteWochen.has(w))) return false;
    wochen.forEach((w) => benutzteWochen.add(w));
    jokerTage.push(...luecke);
    return true;
  };

  let vorher = null;
  for (const tag of sortiert) {
    if (vorher) {
      const verpasst = tageZwischen(vorher, tag) - 1;
      if (verpasst > 0 && !ueberbruecke(plusTage(vorher, 1), verpasst)) laenge = 0;
    }
    laenge += 1;
    laengste = Math.max(laengste, laenge);
    verlauf.set(tag, laenge);
    vorher = tag;
  }

  // Lücke zwischen letzter Messung und gestern
  if (vorher && vorher < heute) {
    const verpasst = tageZwischen(vorher, heute) - 1;
    if (verpasst > 0 && !ueberbruecke(plusTage(vorher, 1), verpasst)) laenge = 0;
  }

  return {
    aktuell: laenge,
    laengste,
    jokerTage,
    jokerFrei: !benutzteWochen.has(wochenbeginn(heute)),
    verlauf,
  };
}
