import { plusTage, wochenbeginn } from './datum.js';
import { zaehlendeTage } from './punkte.js';
import { berechneSerie } from './serie.js';

export const SERIEN_ABZEICHEN = [3, 7, 14, 30, 100];

/** Liste aller Abzeichen; "seit" ist der Tag, an dem es erreicht wurde, sonst null. */
export function berechneAbzeichen(messungen, heute) {
  const tage = zaehlendeTage(messungen.filter((m) => m.tag <= heute));
  const sortiert = [...tage.keys()].sort();
  const { verlauf } = berechneSerie(sortiert, heute);

  const liste = [{ id: 'erste', name: 'Erste Messung', zeichen: '1', seit: sortiert[0] ?? null }];
  for (const n of SERIEN_ABZEICHEN) {
    const seit = sortiert.find((t) => verlauf.get(t) >= n) ?? null;
    liste.push({ id: `tage${n}`, name: `${n} Tage`, zeichen: String(n), seit });
  }

  let wocheSeit = null;
  for (const montag of [...new Set(sortiert.map(wochenbeginn))].sort()) {
    const voll = Array.from({ length: 7 }, (_, i) => plusTage(montag, i))
      .every((t) => tage.get(t)?.size === 2);
    if (voll) { wocheSeit = plusTage(montag, 6); break; }
  }
  liste.push({ id: 'woche', name: 'Vollständige Woche', zeichen: '7×2', seit: wocheSeit });
  return liste;
}
