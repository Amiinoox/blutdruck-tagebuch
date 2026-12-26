import { h, karte, knopf } from '../ui.js';
import { zustand, ziel, neuZeichnen } from '../zustand.js';
import { datumMitWochentag, plusTage, tagVon } from '../logik/datum.js';
import { durchschnitt } from '../logik/werte.js';
import { diagramm } from '../diagramm.js';
import { oeffneEintrag } from './eintrag.js';
import { wertText } from './messung.js';

let tage = 7;
let alle = false;

export function schnittKachel(titel, klasse, d) {
  return h('div', { class: `kachel ${klasse}` },
    h('span', { class: `schluessel ${klasse}` }, titel),
    d ? [h('strong', {}, `${d.oben}/${d.unten}`),
      h('span', { class: 'klein' }, `${d.puls != null ? `Puls ${d.puls}, ` : ''}${d.anzahl} ${d.anzahl === 1 ? 'Messung' : 'Messungen'}`)]
      : h('span', { class: 'klein' }, 'Noch keine Messung'));
}

export function verlauf() {
  const bis = tagVon();
  const von = plusTage(bis, 1 - tage);
  const auswahl = zustand.messungen.filter((m) => m.tag >= von && m.tag <= bis);
  const aeltere = zustand.messungen.length - auswahl.length;
  const liste = [...(alle ? zustand.messungen : auswahl)].reverse();
  const gruppen = Map.groupBy ? Map.groupBy(liste, (m) => m.tag)
    : liste.reduce((g, m) => g.set(m.tag, [...(g.get(m.tag) ?? []), m]), new Map());

  return [
    h('div', { class: 'titelzeile' }, h('h1', {}, 'Verlauf'), knopf('Nachtragen', () => oeffneEintrag(), 'klein-knopf')),
    h('div', { class: 'segment', role: 'group', 'aria-label': 'Zeitraum' }, [7, 30, 90].map((n) => h('button', {
      type: 'button', 'aria-pressed': String(n === tage), onclick: () => { tage = n; neuZeichnen(); },
    }, `${n} Tage`))),
    auswahl.length ? karte(diagramm(auswahl, von, bis, ziel()))
      : karte(h('p', { class: 'mitte leer' }, zustand.messungen.length ? 'In diesem Zeitraum gibt es keine Messung.' : 'Nach der ersten Messung siehst du hier deinen Verlauf.')),
    h('h2', {}, 'Durchschnitt'),
    h('div', { class: 'kacheln' },
      schnittKachel('Morgens', 'morgens', durchschnitt(auswahl, 'morgens')),
      schnittKachel('Abends', 'abends', durchschnitt(auswahl, 'abends'))),
    liste.length > 0 && h('h2', {}, alle ? 'Alle Einträge' : 'Einträge'),
    [...gruppen].map(([tag, eintraege]) => h('section', { class: 'karte liste' },
      h('h3', {}, datumMitWochentag(tag)),
      eintraege.map((m) => h('button', { type: 'button', class: 'zeile eintrag', onclick: () => oeffneEintrag(m) },
        h('span', { class: `schluessel ${m.tageszeit}` }, m.uhrzeit, h('span', { class: 'nur-vorlesen' }, ` ${m.tageszeit}`)),
        h('span', { class: 'eintrag-mitte' }, h('strong', {}, `${m.mittelwert.oben}/${m.mittelwert.unten}`),
          m.mittelwert.puls != null && ` Puls ${m.mittelwert.puls}`,
          m.werte.length === 2 && h('small', {}, `Mittel aus ${m.werte.map((w) => `${w.oben}/${w.unten}`).join(' und ')}`),
          (m.merkmale.length > 0 || m.bemerkung) && h('small', {}, [...m.merkmale, m.bemerkung].filter(Boolean).join(', '))),
        h('span', { class: 'link' }, 'Ändern'))))),
    aeltere > 0 && knopf(alle ? `Nur die letzten ${tage} Tage zeigen` : `Alle Einträge zeigen (${aeltere} weitere)`, () => { alle = !alle; neuZeichnen(); }),
  ];
}
