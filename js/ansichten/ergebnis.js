// Rückmeldung nach dem Speichern. Sie spricht nur über das Messen, nie über
// die Höhe der Werte. Bei sehr hohen Werten: Hinweis statt Belohnung.
import { h, knopf, wenigerBewegung } from '../ui.js';
import { stand, zustand } from '../zustand.js';
import { istSehrHoch } from '../logik/werte.js';
import { tagesPunkte, zaehlt } from '../logik/punkte.js';
import { notfallInhalt } from './notfall.js';
import { pflanzenBild } from '../pflanze.js';
import { oeffneFlaeche, schliesseFlaeche, starteMessung } from './messung.js';

export function zeigeErgebnis(messung, vorher) {
  if (istSehrHoch(messung.werte, zustand.einstellungen.schwanger)) {
    oeffneFlaeche(h('div', { class: 'ablauf-inhalt ergebnis notfall' },
      h('h1', { tabindex: -1 }, 'Gespeichert'),
      notfallInhalt(),
      h('div', { class: 'knoepfe' },
        knopf('5 Minuten ausruhen, dann erneut messen', () => starteMessung(messung.tageszeit, { mitRuhe: true }), 'haupt'),
        knopf('Fertig', schliesseFlaeche))));
    return;
  }
  const nachher = stand();
  const plus = nachher.gesamt - vorher.gesamt;
  const neu = nachher.abzeichen.filter((a, i) => a.seit && !vorher.abzeichen[i].seit);
  const gewachsen = nachher.pflanze.stufe > vorher.pflanze.stufe;
  const ruhig = wenigerBewegung() ? '' : 'bewegt';

  let text = 'Deine Messung steht im Tagebuch.';
  if (plus > 0 && tagesPunkte(zustand.messungen, messung.tag) === 25) text = 'Morgens und abends erledigt. Schön, dass du dir die Zeit nimmst.';
  else if (plus === 0 && !zaehlt(messung)) text = 'Der Nachtrag steht im Tagebuch und im Bericht.';

  oeffneFlaeche(h('div', { class: `ablauf-inhalt ergebnis ${ruhig}` },
    h('div', { class: 'ergebnis-pflanze' }, pflanzenBild(nachher.pflanze.stufe)),
    h('h1', { tabindex: -1 }, 'Gespeichert'),
    plus > 0 && h('p', { class: 'plus' }, `+${plus} Punkte`),
    h('p', { class: 'mitte' }, text),
    gewachsen && h('p', { class: 'auszeichnung' }, `Deine Pflanze ist gewachsen: ${nachher.pflanze.name}`),
    neu.map((a) => h('p', { class: 'auszeichnung' }, `Neues Abzeichen: ${a.name}`)),
    plus > 0 && nachher.serie.aktuell > 1 && h('p', { class: 'klein mitte' }, `${nachher.serie.aktuell} Messtage in Serie`),
    h('div', { class: 'knoepfe' }, knopf('Fertig', schliesseFlaeche, 'haupt'))));
}
