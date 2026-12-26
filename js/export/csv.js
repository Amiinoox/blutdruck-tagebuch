import { datumKurz } from '../logik/datum.js';
import { vergleiche } from '../logik/werte.js';

const KOPF = [
  'Datum', 'Uhrzeit', 'Tageszeit',
  'Messung 1 oben', 'Messung 1 unten', 'Messung 1 Puls',
  'Messung 2 oben', 'Messung 2 unten', 'Messung 2 Puls',
  'Mittel oben', 'Mittel unten', 'Mittel Puls', 'Merkmale', 'Bemerkung',
];

function feld(wert) {
  if (typeof wert === 'number') return String(wert);
  let text = String(wert ?? '');
  // Texte, die Excel als Formel ausführen würde, entschärfen
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** CSV für deutsches Excel/Numbers: Semikolon, UTF-8 mit BOM. */
export function erzeugeCsv(messungen) {
  const zeilen = [...messungen].sort(vergleiche).map((m) => {
    const [a, b] = m.werte;
    return [
      datumKurz(m.tag), m.uhrzeit, m.tageszeit,
      a.oben, a.unten, a.puls, b?.oben, b?.unten, b?.puls,
      m.mittelwert.oben, m.mittelwert.unten, m.mittelwert.puls,
      m.merkmale.join(', '), m.bemerkung,
    ];
  });
  return '\uFEFF' + [KOPF, ...zeilen].map((z) => z.map(feld).join(';')).join('\r\n') + '\r\n';
}
