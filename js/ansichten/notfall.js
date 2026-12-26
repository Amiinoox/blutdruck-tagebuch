import { h, dialog } from '../ui.js';
import { zustand } from '../zustand.js';
import { warnschwelle } from '../logik/werte.js';

const SOFORT = 'Bei Brustschmerz, Atemnot, Lähmung, Sprach- oder Sehstörung oder sehr starken Kopfschmerzen sofort 112.';
const TEXT = 'Bleibt der Wert so hoch, heute noch ärztlich melden (außerhalb der Sprechzeiten 116117).';
const TEXT_SCHWANGER = 'Bleibt der Wert so hoch, sofort in der Geburtsklinik oder im Kreißsaal melden, nicht bis zum nächsten Tag warten. '
  + 'Das gilt auch bei niedrigeren Werten, wenn starke Kopfschmerzen, Augenflimmern oder Schmerzen im Oberbauch dazukommen.';

const waehlbar = (nummer) => nummer.replace(/[^\d+]/g, '');

/** Hinweistext und Anrufknöpfe, überall in der App gleich. */
export function notfallInhalt() {
  const { schwanger, klinikTelefon } = zustand.einstellungen;
  const klinik = schwanger && waehlbar(klinikTelefon);
  return h('div', { class: 'notfall-inhalt' },
    h('p', { class: 'gross' }, '5 Minuten ausruhen und erneut messen.'),
    h('p', {}, schwanger ? TEXT_SCHWANGER : TEXT),
    h('p', {}, h('strong', {}, SOFORT)),
    h('div', { class: 'anrufe' },
      klinik && h('a', { class: 'knopf haupt', href: `tel:${klinik}` }, 'Geburtsklinik anrufen'),
      h('a', { class: 'knopf', href: 'tel:116117' }, '116117 anrufen', h('small', {}, 'Ärztlicher Bereitschaftsdienst')),
      h('a', { class: 'knopf notruf', href: 'tel:112' }, '112 anrufen', h('small', {}, 'Notruf'))));
}

export function notfallMenue() {
  const s = warnschwelle(zustand.einstellungen.schwanger);
  return dialog({
    titel: 'Notfall-Infos', klasse: 'notfall',
    inhalt: [h('p', { class: 'klein' }, `Bei einem oberen Wert ab ${s.oben} oder einem unteren Wert ab ${s.unten}:`), notfallInhalt()],
    knoepfe: [{ text: 'Schließen', wert: null }],
  });
}

/** Hinweis direkt nach einem sehr hohen Wert. */
export const notfallHinweis = (knoepfe) => dialog({
  titel: 'Der Wert ist sehr hoch', klasse: 'notfall', inhalt: [notfallInhalt()], knoepfe,
});
