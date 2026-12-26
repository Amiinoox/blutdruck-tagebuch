import { h, karte, knopf, frage, feld, dialog, meldung } from '../ui.js';
import { zustand, stand, speichereBelohnung, loescheBelohnung, speichereEinloesung, loescheEinloesung, neueId, neuZeichnen } from '../zustand.js';
import { datumKurz } from '../logik/datum.js';
import { pflanzenBild } from '../pflanze.js';
import { speicherFehler } from './eingabe.js';

const BEISPIELE = [['Massage', 150], ['Lieblingsessen', 250], ['Ausflug', 500]];
const versuche = async (tun) => { try { await tun(); neuZeichnen(); return true; } catch (e) { await speicherFehler(e); return false; } };

async function bearbeite(b = null) {
  const name = feld('Belohnung', { type: 'text', maxlength: 80, wert: b?.name ?? '', placeholder: 'z. B. Kinoabend' });
  const preis = feld('Preis in Punkten', { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 5, wert: b?.preis ?? '' }, 'Zum Einschätzen: Ein Tag mit beiden Messungen bringt 25 Punkte.');
  const fehler = h('p', { class: 'fehler', role: 'alert' });
  let hinweis = '';
  for (;;) {
    fehler.textContent = hinweis;
    const wahl = await dialog({
      titel: b ? 'Belohnung bearbeiten' : 'Neue Belohnung', inhalt: [name, preis, fehler],
      knoepfe: [{ text: 'Speichern', wert: 'ja', art: 'haupt' }, b && { text: 'Löschen', wert: 'weg', art: 'gefahr' }, { text: 'Abbrechen', wert: null }].filter(Boolean),
    });
    if (!wahl) return;
    if (wahl === 'weg') { await versuche(() => loescheBelohnung(b.id)); return; }
    const n = name.eingabe.value.trim();
    const p = Number(preis.eingabe.value);
    if (n && Number.isInteger(p) && p > 0) { await versuche(() => speichereBelohnung({ id: b?.id ?? neueId(), name: n, preis: p })); return; }
    hinweis = 'Bitte einen Namen und einen Preis ab 1 Punkt eintragen.';
  }
}

async function loeseEin(b, guthaben, heute) {
  if (!(await frage(`${b.name} einlösen?`, [`Das kostet ${b.preis} Punkte. Danach hast du noch ${guthaben - b.preis}. Deine Pflanze bleibt, wie sie ist.`], 'Einlösen'))) return;
  if (await versuche(() => speichereEinloesung({ id: neueId(), name: b.name, preis: b.preis, tag: heute }))) meldung(`${b.name}: viel Freude damit!`);
}

export function belohnung() {
  const st = stand();
  const { pflanze: p, serie } = st;
  const { belohnungen } = zustand;
  const einloesungen = [...zustand.einloesungen].sort((a, b) => b.tag.localeCompare(a.tag));
  return [
    h('h1', {}, 'Belohnungen'),
    karte(h('div', { class: 'grosse-pflanze' }, pflanzenBild(p.stufe)),
      h('h2', { class: 'mitte' }, p.name),
      h('progress', { max: 1, value: p.anteil, 'aria-label': 'Fortschritt bis zur nächsten Stufe' }),
      h('p', { class: 'klein mitte' }, p.naechste == null
        ? `Stufe 6 von 6. Insgesamt ${st.gesamt} Punkte gesammelt.`
        : `Stufe ${p.stufe} von 6. Noch ${p.fehlen} Punkte bis zur nächsten Stufe.`)),
    h('div', { class: 'kacheln' },
      h('div', { class: 'kachel' }, h('span', {}, 'Guthaben'), h('strong', {}, st.guthaben), h('span', { class: 'klein' }, 'Punkte')),
      h('div', { class: 'kachel' }, h('span', {}, 'Serie'), h('strong', {}, serie.aktuell), h('span', { class: 'klein' }, serie.aktuell === 1 ? 'Messtag' : 'Messtage'))),
    h('p', { class: 'klein' }, serie.jokerFrei
      ? 'Ein verpasster Tag pro Woche ist kein Problem: Der Joker hält deine Serie automatisch.'
      : 'Der Joker hat deine Serie diese Woche gehalten. Ab Montag gibt es einen neuen.'),
    h('h2', {}, 'Belohnungsladen'),
    belohnungen.length === 0 && karte(h('p', {}, 'Lege fest, worauf du dich freuen möchtest. Zum Beispiel:'),
      h('div', { class: 'chips' }, BEISPIELE.map(([name, preis]) => h('button', {
        type: 'button', class: 'chip', onclick: () => versuche(() => speichereBelohnung({ id: neueId(), name, preis })),
      }, `${name}, ${preis}`)))),
    belohnungen.length > 0 && h('section', { class: 'karte liste' }, belohnungen.map((b) => h('div', { class: 'zeile laden' },
      h('button', { type: 'button', class: 'laden-name', 'aria-label': `${b.name} bearbeiten`, onclick: () => bearbeite(b) }, h('strong', {}, b.name), h('small', {}, `${b.preis} Punkte`)),
      st.guthaben >= b.preis
        ? knopf('Einlösen', () => loeseEin(b, st.guthaben, st.heute), 'haupt klein-knopf', { 'aria-label': `${b.name} einlösen` })
        : h('span', { class: 'klein' }, `noch ${b.preis - st.guthaben}`)))),
    knopf('Eigene Belohnung anlegen', () => bearbeite()),
    h('h2', {}, 'Abzeichen'),
    h('div', { class: 'abzeichen' }, st.abzeichen.map((a) => h('div', { class: a.seit ? 'hat' : '' },
      h('span', { class: 'medaille', 'aria-hidden': 'true' }, a.zeichen), h('span', {}, a.name),
      h('small', {}, a.seit ? datumKurz(a.seit) : 'noch offen')))),
    einloesungen.length > 0 && [h('h2', {}, 'Eingelöst'), h('section', { class: 'karte liste' }, einloesungen.map((x) => h('div', { class: 'zeile' },
      h('span', {}, x.name, h('small', {}, `${datumKurz(x.tag)}, ${x.preis} Punkte`)),
      knopf('Zurück', async () => {
        if (await frage('Einlösung zurücknehmen?', [`Du bekommst ${x.preis} Punkte für ${x.name} zurück.`], 'Zurücknehmen')) await versuche(() => loescheEinloesung(x.id));
      }, 'schlicht', { 'aria-label': `Einlösung ${x.name} zurücknehmen` }))))],
  ];
}
