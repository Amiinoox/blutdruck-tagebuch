// Eingabefelder für oberen Wert, unteren Wert und Puls samt Prüfung.
import { h, frage, dialog } from '../ui.js';
import { MERKMALE, pruefeWert, zahl } from '../logik/werte.js';
import { tagVon, uhrzeitVon, istTag, istUhrzeit } from '../logik/datum.js';

const FELDER = [
  ['oben', 'Oberer Wert', 'SYS'],
  ['unten', 'Unterer Wert', 'DIA'],
  ['puls', 'Puls', 'PUL'],
];

export function wertEingabe(vorgabe = {}, beiEingabe = () => {}) {
  const felder = {};
  const fehler = h('p', { class: 'fehler', role: 'alert' });
  const tauschen = h('button', { type: 'button', class: 'knopf klein-knopf', hidden: true, onclick: () => {
    [felder.oben.value, felder.unten.value] = [felder.unten.value, felder.oben.value];
    leeren();
    beiEingabe(roh());
  } }, 'Werte tauschen');

  const roh = () => Object.fromEntries(FELDER.map(([n]) => [n, felder[n].value]));
  const leeren = () => {
    fehler.textContent = '';
    tauschen.hidden = true;
    for (const f of Object.values(felder)) f.removeAttribute('aria-invalid');
  };

  const zeilen = FELDER.map(([name, text, kurz], i) => {
    const id = `wert-${name}-${Math.random().toString(36).slice(2, 7)}`;
    felder[name] = h('input', {
      id, type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 3, autocomplete: 'off',
      enterkeyhint: i < 2 ? 'next' : 'done', wert: vorgabe[name] ?? '',
      oninput: (e) => {
        const f = e.target;
        f.value = f.value.replace(/\D/g, '');
        leeren();
        beiEingabe(roh());
        // Weiterspringen, sobald die Zahl vollständig ist (128 oder 82)
        const fertig = f.value.length === 3 || (f.value.length === 2 && f.value[0] >= '3');
        const naechstes = i < 2 && felder[FELDER[i + 1][0]];
        if (fertig && naechstes && !naechstes.value) naechstes.focus();
      },
    });
    return h('div', { class: 'wertfeld' },
      h('label', { for: id }, text, h('small', {}, `am Gerät oft „${kurz}“`)), felder[name]);
  });

  const el = h('div', { class: 'werteingabe' }, zeilen, fehler, tauschen);
  el.istLeer = () => Object.values(roh()).every((v) => v === '');
  el.fokus = () => felder.oben.focus();

  /** Liefert den geprüften Wert oder null, wenn noch etwas korrigiert werden muss. */
  el.pruefe = async () => {
    leeren();
    const wert = Object.fromEntries(FELDER.map(([n]) => [n, zahl(felder[n].value)]));
    const { fehler: liste, rueckfragen } = pruefeWert(wert);
    if (liste.length) {
      fehler.textContent = liste.map((f) => f.text).join(' ');
      tauschen.hidden = !liste.some((f) => f.vertauscht);
      liste.forEach((f) => felder[f.feld].setAttribute('aria-invalid', 'true'));
      felder[liste[0].feld].focus();
      return null;
    }
    if (rueckfragen.length && !(await frage('Stimmt das so?', rueckfragen, 'Ja, stimmt', 'Korrigieren'))) return null;
    return wert;
  };
  return el;
}

/** Datum, Uhrzeit, Tageszeit, Merkmale und Bemerkung. */
export function angabenEingabe(v, beiEingabe = () => {}) {
  const datum = h('input', { id: 'a-datum', type: 'date', max: tagVon(), wert: v.tag, onchange: () => beiEingabe(el.lese(), true) });
  const zeit = h('input', { id: 'a-zeit', type: 'time', wert: v.uhrzeit, onchange: () => beiEingabe(el.lese(), true) });
  const auswahl = new Set(v.merkmale);
  let tageszeit = v.tageszeit;
  const text = h('textarea', { id: 'a-bemerkung', rows: 2, maxlength: 2000, wert: v.bemerkung, oninput: () => beiEingabe(el.lese()) });
  const fehler = h('p', { class: 'fehler', role: 'alert' });

  const zeiten = ['morgens', 'abends'].map((t) => h('button', {
    type: 'button', 'aria-pressed': String(t === tageszeit), onclick: () => {
      tageszeit = t;
      zeiten.forEach((b, i) => b.setAttribute('aria-pressed', String(['morgens', 'abends'][i] === t)));
      beiEingabe(el.lese());
    },
  }, t === 'morgens' ? 'Morgens' : 'Abends'));

  const el = h('div', { class: 'angaben' },
    h('div', { class: 'segment', role: 'group', 'aria-label': 'Tageszeit' }, zeiten),
    h('div', { class: 'zweispaltig' },
      h('div', { class: 'feld' }, h('label', { for: 'a-datum' }, 'Datum'), datum),
      h('div', { class: 'feld' }, h('label', { for: 'a-zeit' }, 'Uhrzeit'), zeit)),
    h('div', { class: 'feld' }, h('span', { class: 'label', id: 'a-merkmale' }, 'Gab es etwas Besonderes?'),
      h('div', { class: 'chips', role: 'group', 'aria-labelledby': 'a-merkmale' }, MERKMALE.map((m) => h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(auswahl.has(m)), onclick: (e) => {
          if (!auswahl.delete(m)) auswahl.add(m);
          e.currentTarget.setAttribute('aria-pressed', String(auswahl.has(m)));
          beiEingabe(el.lese());
        },
      }, m)))),
    h('div', { class: 'feld' }, h('label', { for: 'a-bemerkung' }, 'Bemerkung'), text),
    fehler);
  el.lese = () => ({
    tag: datum.value, uhrzeit: zeit.value.slice(0, 5), tageszeit,
    merkmale: [...MERKMALE.filter((m) => auswahl.has(m)), ...[...auswahl].filter((m) => !MERKMALE.includes(m))],
    bemerkung: text.value,
  });
  el.pruefe = () => {
    const a = el.lese();
    fehler.textContent = '';
    const jetzt = new Date();
    if (!istTag(a.tag) || !istUhrzeit(a.uhrzeit)) fehler.textContent = 'Bitte Datum und Uhrzeit eintragen.';
    else if (`${a.tag} ${a.uhrzeit}` > `${tagVon(jetzt)} ${uhrzeitVon(jetzt)}`) fehler.textContent = 'Datum und Uhrzeit liegen in der Zukunft. Bitte prüfen.';
    if (!fehler.textContent) return { ...a, bemerkung: a.bemerkung.trim() };
    fehler.scrollIntoView({ block: 'center' });
    return null;
  };
  return el;
}

export const speicherFehler = (e) => {
  console.error(e);
  return dialog({
    titel: 'Speichern hat nicht geklappt',
    inhalt: ['Die Eingabe ist noch da. Bitte versuche es noch einmal. Falls es wieder nicht geht: freien Speicherplatz auf dem iPhone prüfen.'],
    knoepfe: [{ text: 'OK', wert: true, art: 'haupt' }],
  });
};
