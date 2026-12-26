import { h, karte, knopf, symbol } from '../ui.js';
import { zustand, stand, speichereEinstellungen, neuZeichnen } from '../zustand.js';
import { datumLang, datumMitWochentag, plusTage } from '../logik/datum.js';
import { sicherungFaellig } from '../export/sicherung.js';
import { starteMessung, setzeFort, verwerfeEntwurf, wertText } from './messung.js';
import { oeffneEintrag } from './eintrag.js';
import { sichereJetzt } from './mehr.js';
import { pflanzenBild } from '../pflanze.js';

const istIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const installiert = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function messkarte(tageszeit, heute) {
  const heutige = zustand.messungen.filter((m) => m.tag === heute && m.tageszeit === tageszeit);
  const erledigt = heutige.length > 0;
  const titel = tageszeit === 'morgens' ? 'Morgens' : 'Abends';
  return h('section', { class: `karte messkarte ${tageszeit} ${erledigt ? 'erledigt' : ''}`, 'aria-label': titel },
    h('div', { class: 'messkarte-kopf' }, symbol(tageszeit === 'morgens' ? 'sonne' : 'mond'), h('h2', {}, titel),
      h('span', { class: 'status' }, erledigt && symbol('haken'), erledigt ? 'erledigt' : 'offen')),
    heutige.map((m) => h('button', { type: 'button', class: 'zeile', onclick: () => oeffneEintrag(m) },
      h('span', {}, `${m.uhrzeit} Uhr`), h('span', {}, wertText(m.mittelwert)), h('span', { class: 'link' }, 'Ändern'))),
    knopf(erledigt ? 'Weitere Messung' : 'Messung starten', () => starteMessung(tageszeit), erledigt ? '' : 'haupt riesig',
      { 'aria-label': `${erledigt ? 'Weitere Messung' : 'Messung starten'}, ${titel}` }));
}

export function heute() {
  const st = stand();
  const { entwurf, einstellungen, messungen } = zustand;
  const { serie } = st;
  return [
    h('h1', {}, datumLang(st.heute)),
    istIphone() && !installiert() && h('aside', { class: 'hinweis' },
      h('strong', {}, 'Erst installieren, dann eintragen'),
      h('p', {}, 'In Safari auf Teilen tippen und „Zum Home-Bildschirm“ wählen. Die installierte App hat einen eigenen Speicher: Hier eingetragene Werte erscheinen dort nicht.')),
    entwurf && h('aside', { class: 'hinweis' },
      h('strong', {}, 'Angefangene Messung'),
      h('p', {}, entwurf.werte.length
        ? `${datumMitWochentag(entwurf.tag)}, ${entwurf.uhrzeit} Uhr: ${entwurf.werte.map(wertText).join(', ')}`
        : 'Du hast eine Messung begonnen, aber noch keinen Wert gespeichert.'),
      h('div', { class: 'reihe' }, knopf('Fortsetzen', setzeFort, 'haupt'), knopf('Verwerfen', verwerfeEntwurf))),
    messkarte('morgens', st.heute),
    messkarte('abends', st.heute),
    karte(h('div', { class: 'kurzstand' },
      h('div', { class: 'mini-pflanze' }, pflanzenBild(st.pflanze.stufe)),
      h('div', {},
        h('p', { class: 'gross' }, `${st.heutePunkte} von 25 Punkten heute`),
        h('p', { class: 'klein' }, serie.aktuell > 0
          ? `${serie.aktuell} ${serie.aktuell === 1 ? 'Messtag' : 'Messtage'} in Serie. ${serie.jokerFrei ? 'Der Joker dieser Woche ist noch da.' : 'Der Joker hat diese Woche schon geholfen.'}`
          : 'Jede Messung lässt deine Pflanze wachsen.')))),
    sicherungFaellig(messungen, einstellungen, st.heute) && h('aside', { class: 'hinweis' },
      h('strong', {}, 'Zeit für eine Sicherung'),
      h('p', {}, 'Deine Werte liegen nur auf diesem iPhone. Einmal im Monat eine Sicherungsdatei ablegen schützt vor Verlust.'),
      h('div', { class: 'reihe' },
        knopf('Jetzt sichern', sichereJetzt, 'haupt'),
        knopf('Später', async () => { await speichereEinstellungen({ sicherungSpaeter: plusTage(st.heute, 3) }); neuZeichnen(); }))),
  ];
}
