// Arztbericht als PDF (A4, hell, gut druckbar). Maße in Millimetern.
import { datumKurz } from '../logik/datum.js';
import { durchschnitt, imZiel, spanne, vergleiche } from '../logik/werte.js';
import { diagrammDaten, linien, achsenTage, ZEITEN } from '../diagramm.js';

const FARBE = { morgens: [184, 110, 0], abends: [63, 91, 208], text: [29, 42, 38], leise: [90, 104, 99], linie: [214, 221, 217] };
const RAND = 15;
const BREITE = 210 - 2 * RAND;
const UNTEN = 297 - 18;

/** Die eingebauten PDF-Schriften kennen keine Emojis: diese weglassen. */
export function pdfText(text) {
  return String(text).normalize('NFC')
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/gu, (z) => (z.charCodeAt(0) < 0x100 ? z : ''))
    .replace(/[^\x20-\x7e\xa0-\xff\u20ac\u2013\u2014\u2018\u2019\u201a\u201c\u201d\u201e\u2022\u2026\n]/g, '?')
    .replace(/\s+/g, ' ').trim();
}

const wert = (w) => (w ? `${w.oben}/${w.unten}` : '–');
const wertPuls = (w) => (w ? `${w.oben}/${w.unten}${w.puls != null ? ` (${w.puls})` : ''}` : '–');

export function erzeugePdf(jsPDF, { messungen, von, bis, ziel, name = '', erstellt }) {
  const liste = messungen.filter((m) => m.tag >= von && m.tag <= bis).sort(vergleiche);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: 'Blutdruck-Bericht' });
  let y = 20;
  const schrift = (groesse, stil = 'normal', farbe = FARBE.text) => {
    doc.setFont('helvetica', stil).setFontSize(groesse).setTextColor(...farbe);
  };
  const strich = (yy, farbe = FARBE.linie) => { doc.setDrawColor(...farbe).setLineWidth(0.2).line(RAND, yy, RAND + BREITE, yy); };

  schrift(18, 'bold');
  doc.text('Blutdruck-Bericht', RAND, y);
  schrift(10, 'normal', FARBE.leise);
  y += 6.5;
  doc.text(`${datumKurz(von)} bis ${datumKurz(bis)}, erstellt am ${datumKurz(erstellt)}`, RAND, y);
  if (pdfText(name)) {
    y += 6;
    schrift(11, 'bold');
    doc.text(pdfText(name), RAND, y);
  }

  // Zusammenfassung
  y += 10;
  const kopf = ['', 'Durchschnitt', 'Puls', 'Oberer Wert von/bis', 'Unterer Wert von/bis', 'Messungen', 'Unter Zielwert'];
  const x = [0, 26, 54, 69, 104, 137, 157].map((v) => v + RAND);
  schrift(8.5, 'normal', FARBE.leise);
  kopf.forEach((k, i) => doc.text(k, x[i], y));
  strich(y + 2);
  for (const [titel, zeit] of [['Morgens', 'morgens'], ['Abends', 'abends'], ['Gesamt', null]]) {
    y += 7;
    const teil = liste.filter((m) => !zeit || m.tageszeit === zeit);
    const d = durchschnitt(teil);
    const sp = spanne(teil);
    schrift(10, 'bold');
    doc.text(titel, x[0], y);
    doc.text(wert(d), x[1], y);
    schrift(10);
    doc.text(d?.puls != null ? String(d.puls) : '–', x[2], y);
    doc.text(sp ? `${sp.obenMin} bis ${sp.obenMax}` : '–', x[3], y);
    doc.text(sp ? `${sp.untenMin} bis ${sp.untenMax}` : '–', x[4], y);
    doc.text(String(teil.length), x[5], y);
    doc.text(d ? `${teil.filter((m) => imZiel(m, ziel)).length} von ${teil.length}` : '–', x[6], y);
  }
  y += 6;
  schrift(8.5, 'normal', FARBE.leise);
  doc.text(`Eingestellter Zielwert: unter ${ziel.oben}/${ziel.unten} mmHg. Selbstmessung zu Hause, Angaben in mmHg, Puls pro Minute.`, RAND, y);

  // Diagramm
  if (liste.length) {
    y += 8;
    zeichneDiagramm(doc, liste, { von, bis, ziel, y, schrift });
    y += 68;
  }

  // Tabelle
  const spalten = [['Datum', 0], ['Uhrzeit', 27], ['Tageszeit', 41], ['Messung 1 (Puls)', 58], ['Messung 2 (Puls)', 85], ['Mittel (Puls)', 112], ['Bemerkung', 135]];
  const tabellenkopf = () => {
    schrift(8.5, 'normal', FARBE.leise);
    spalten.forEach(([t, sx]) => doc.text(t, RAND + sx, y));
    strich(y + 2);
    y += 6.5;
  };
  y += 4;
  if (!liste.length) {
    schrift(10);
    doc.text('In diesem Zeitraum gibt es keine Messungen.', RAND, y);
  } else {
    if (y > UNTEN - 20) { doc.addPage(); y = 20; }
    tabellenkopf();
  }
  let letzterTag = null;
  for (const m of liste) {
    schrift(8.5);
    const notiz = pdfText([...m.merkmale, m.bemerkung].filter(Boolean).join(', '));
    const zeilen = notiz ? doc.splitTextToSize(notiz, BREITE - 135) : [];
    // Sehr lange Bemerkungen dürfen über mehrere Seiten laufen
    let erste = true;
    do {
      if (y + (erste ? Math.min(zeilen.length, 6) - 1 : 0) * 3.8 > UNTEN) { doc.addPage(); y = 20; tabellenkopf(); letzterTag = null; schrift(8.5); }
      const platz = Math.max(1, Math.floor((UNTEN - y) / 3.8) + 1);
      const block = zeilen.splice(0, platz);
      if (erste) {
        if (m.tag !== letzterTag) doc.text(datumKurz(m.tag), RAND, y);
        letzterTag = m.tag;
        doc.text(m.uhrzeit, RAND + 27, y);
        doc.text(m.tageszeit, RAND + 41, y);
        doc.text(wertPuls(m.werte[0]), RAND + 58, y);
        doc.text(wertPuls(m.werte[1]), RAND + 85, y);
        doc.setFont('helvetica', 'bold').text(wertPuls(m.mittelwert), RAND + 112, y);
        doc.setFont('helvetica', 'normal');
      }
      if (block.length) doc.text(block, RAND + 135, y, { lineHeightFactor: 3.8 / (8.5 * 0.352778) });
      y += Math.max(1, block.length) * 3.8;
      erste = false;
    } while (zeilen.length);
    strich(y - 1.6);
    y += 2.2;
  }

  const seiten = doc.getNumberOfPages();
  for (let i = 1; i <= seiten; i += 1) {
    doc.setPage(i);
    schrift(8, 'normal', FARBE.leise);
    doc.text('Blutdruck-Tagebuch', RAND, 288);
    doc.text(`Seite ${i} von ${seiten}`, RAND + BREITE, 288, { align: 'right' });
  }
  return doc;
}

function zeichneDiagramm(doc, liste, { von, bis, ziel, y: oben, schrift }) {
  const d = diagrammDaten(liste, von, bis, ziel);
  const H = 54;
  const L = RAND + 10;
  const B = BREITE - 12;
  const x = (t) => L + 2 + (t / Math.max(1, d.tage)) * (B - 4);
  const y = (v) => oben + 6 + ((d.max - v) / (d.max - d.min)) * (H - 6);

  schrift(8.5);
  doc.setFillColor(...FARBE.morgens).circle(L + 1.2, oben - 0.9, 1, 'F');
  doc.text('Morgens', L + 4, oben);
  doc.setFillColor(...FARBE.abends).rect(L + 22, oben - 1.9, 2, 2, 'F');
  doc.text('Abends', L + 26, oben);
  doc.setDrawColor(...FARBE.leise).setLineWidth(0.3).setLineDashPattern([1.2, 1], 0).line(L + 42, oben - 0.9, L + 49, oben - 0.9);
  doc.text(`Zielwert ${ziel.oben}/${ziel.unten}`, L + 51, oben);
  doc.setLineDashPattern([], 0);

  schrift(8, 'normal', FARBE.leise);
  for (let v = d.min; v <= d.max; v += 20) {
    doc.setDrawColor(...FARBE.linie).setLineWidth(0.15).line(L, y(v), L + B, y(v));
    doc.text(String(v), L - 2, y(v) + 1, { align: 'right' });
  }
  doc.setDrawColor(...FARBE.leise).setLineWidth(0.3).setLineDashPattern([1.2, 1], 0);
  for (const v of [ziel.oben, ziel.unten]) doc.line(L, y(v), L + B, y(v));
  doc.setLineDashPattern([], 0);
  achsenTage(von, d.tage).forEach((t) => doc.text(t.text, x(t.x), oben + H + 5, { align: 'center' }));

  for (const zeit of ZEITEN) for (const w of ['oben', 'unten']) {
    doc.setDrawColor(...FARBE[zeit]).setFillColor(...FARBE[zeit]).setLineWidth(0.4);
    for (const st of linien(d.punkte, zeit, w)) {
      st.forEach(([a, b], i) => {
        if (i) doc.line(x(st[i - 1][0]), y(st[i - 1][1]), x(a), y(b));
        if (d.tage <= 45 || st.length === 1) {
          if (zeit === 'morgens') doc.circle(x(a), y(b), 0.9, 'F');
          else doc.rect(x(a) - 0.8, y(b) - 0.8, 1.6, 1.6, 'F');
        }
      });
    }
  }
}
