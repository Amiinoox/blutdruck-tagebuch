import { h, karte, knopf, meldung } from '../ui.js';
import { zustand, ziel, neuZeichnen } from '../zustand.js';
import { datumKurz, istTag, plusTage, tagVon } from '../logik/datum.js';
import { durchschnitt } from '../logik/werte.js';
import { erzeugeCsv } from '../export/csv.js';
import { erzeugePdf } from '../export/pdf.js';
import { teile } from '../export/teilen.js';
import { schnittKachel } from './verlauf.js';

let tage = 30; // null = eigener Zeitraum
let von = null;
let bis = null;
let bibliothek;

/** jsPDF erst laden, wenn der Bericht geöffnet wird. Kommt aus dem lokalen lib-Ordner. */
function ladePdf() {
  bibliothek ??= new Promise((ok, fehler) => {
    const skript = h('script', { src: 'lib/jspdf.umd.min.js', onload: () => ok(window.jspdf.jsPDF), onerror: () => { bibliothek = undefined; fehler(new Error('jsPDF fehlt')); } });
    document.head.append(skript);
  });
  return bibliothek;
}

const melde = (r) => { if (r === 'geladen') meldung('Datei gespeichert. Du findest sie bei den Downloads.'); };
async function mitKnopf(e, tun) {
  const k = e.currentTarget;
  k.disabled = true;
  try { melde(await tun()); } catch (fehler) { console.error(fehler); meldung('Das hat nicht geklappt. Bitte noch einmal versuchen.'); } finally { k.disabled = false; }
}

function ergebnisse() {
  const gueltig = istTag(von) && istTag(bis) && von <= bis;
  const auswahl = gueltig ? zustand.messungen.filter((m) => m.tag >= von && m.tag <= bis) : [];
  const pdf = async () => {
    const doc = erzeugePdf(await ladePdf(), { messungen: auswahl, von, bis, ziel: ziel(), name: zustand.einstellungen.name, erstellt: tagVon() });
    return teile(doc.output('blob'), `blutdruck-bericht_${von}_${bis}.pdf`, 'application/pdf');
  };
  const csv = () => teile(erzeugeCsv(auswahl), `blutdruck-werte_${von}_${bis}.csv`, 'text/csv');
  return [
    gueltig
      ? h('p', { class: 'klein' }, `${datumKurz(von)} bis ${datumKurz(bis)}: ${auswahl.length} ${auswahl.length === 1 ? 'Messung' : 'Messungen'}`)
      : h('p', { class: 'fehler', role: 'alert' }, 'Das Anfangsdatum muss vor dem Enddatum liegen.'),
    auswahl.length > 0 && h('div', { class: 'kacheln' },
      schnittKachel('Morgens', 'morgens', durchschnitt(auswahl, 'morgens')),
      schnittKachel('Abends', 'abends', durchschnitt(auswahl, 'abends'))),
    karte(
      h('p', {}, 'Das PDF enthält Durchschnitte, ein Diagramm und alle Einzelwerte mit Bemerkungen. Die CSV-Datei lässt sich in Numbers oder Excel öffnen.'),
      h('div', { class: 'knoepfe' },
        knopf('PDF erstellen und teilen', (e) => mitKnopf(e, pdf), 'haupt', { disabled: !auswahl.length }),
        knopf('CSV erstellen und teilen', (e) => mitKnopf(e, csv), '', { disabled: !auswahl.length }))),
  ].filter(Boolean);
}

export function bericht() {
  ladePdf().catch(console.error);
  if (tage) { bis = tagVon(); von = plusTage(bis, 1 - tage); }
  const bereich = h('div', { class: 'ergebnisse' }, ergebnisse());
  const auswahl = [7, 30, 90].map((n) => h('button', {
    type: 'button', 'aria-pressed': String(n === tage), onclick: () => { tage = n; neuZeichnen(); },
  }, `${n} Tage`));
  // Nur das Ergebnis neu zeichnen: sonst schließt sich auf dem iPhone die Datumsauswahl
  const datumsfeld = (id, text, wert, setzen) => h('div', { class: 'feld' }, h('label', { for: id }, text),
    h('input', { id, type: 'date', wert, max: tagVon(), onchange: (e) => {
      setzen(e.target.value);
      tage = null;
      auswahl.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      bereich.replaceChildren(...ergebnisse());
    } }));
  return [
    h('h1', {}, 'Arztbericht'),
    h('div', { class: 'segment', role: 'group', 'aria-label': 'Zeitraum' }, auswahl),
    h('div', { class: 'zweispaltig' },
      datumsfeld('b-von', 'Von', von, (v) => { von = v; }), datumsfeld('b-bis', 'Bis', bis, (v) => { bis = v; })),
    bereich,
  ];
}
