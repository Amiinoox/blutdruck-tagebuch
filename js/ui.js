// Kleine Helfer für die Oberfläche. Texte landen immer als textContent im
// Dokument, nie als HTML. Dadurch kann auch eine fremde Sicherungsdatei
// keinen Code einschleusen.

function setze(el, attribute, kinder) {
  for (const [name, wert] of Object.entries(attribute ?? {})) {
    if (wert == null || wert === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), wert);
    else if (name === 'wert') el.value = wert;
    else if (name === 'checked' || name === 'disabled' || name === 'hidden') el[name] = true;
    else el.setAttribute(name, wert === true ? '' : wert);
  }
  el.append(...kinder.flat(Infinity).filter((k) => k != null && k !== false));
  return el;
}

export const h = (tag, attribute, ...kinder) => setze(document.createElement(tag), attribute, kinder);
export const s = (tag, attribute, ...kinder) =>
  setze(document.createElementNS('http://www.w3.org/2000/svg', tag), attribute, kinder);

const PFADE = {
  heute: 'M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z',
  verlauf: 'M4 5v15h16M7.5 15l3.5-4.5 3 2.5 5-6.5',
  belohnung: 'M12 21v-8m0 0c0-4-2.5-6.500-7-6.500C5 10.500 7.500 13 12 13zm0-2.500c0-3.500 2.500-6 7-6 0 4-2.500 6-7 6z',
  bericht: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  mehr: 'M4 7h16M4 12h16M4 17h16',
  telefon: 'M6.500 3.500 9.500 4l1 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1 .5 3c0 1.500-1.500 3-3 3C10 20.500 3.500 14 3.500 6.500c0-1.500 1.500-3 3-3z',
  haken: 'M5 12.500l4.500 4.500L19 7.500',
  zu: 'M6 6l12 12M18 6 6 18',
  sonne: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400',
  mond: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',
};
export const symbol = (name) => s('svg', {
  viewBox: '0 0 24 24', class: 'symbol', 'aria-hidden': 'true', fill: 'none',
  stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
}, s('path', { d: PFADE[name] }));

export const knopf = (text, onclick, art = '', mehr = {}) =>
  h('button', { type: 'button', class: `knopf ${art}`, onclick, ...mehr }, text);

export const karte = (...kinder) => h('section', { class: 'karte' }, ...kinder);

/** Eingabefeld mit Beschriftung. */
export function feld(beschriftung, attribute, hinweis) {
  const id = `f-${Math.random().toString(36).slice(2, 9)}`;
  const eingabe = h('input', { id, autocomplete: 'off', ...attribute });
  return Object.assign(
    h('div', { class: 'feld' }, h('label', { for: id }, beschriftung), eingabe, hinweis && h('p', { class: 'klein' }, hinweis)),
    { eingabe },
  );
}

/**
 * Dialog mit Knöpfen. Liefert den Wert des gewählten Knopfs, sonst null.
 * knoepfe: [{ text, wert, art }]
 */
export function dialog({ titel, inhalt = [], knoepfe, klasse = '' }) {
  return new Promise((fertig) => {
    // Sofort antworten, das close-Ereignis kommt je nach Browser verzögert
    const ende = (wert) => { if (d.open) d.close(); d.remove(); fertig(wert); };
    const d = h('dialog', { class: klasse, 'aria-labelledby': 'dialog-titel' },
      h('h2', { id: 'dialog-titel', tabindex: -1 }, titel),
      ...[inhalt].flat().map((i) => (typeof i === 'string' ? h('p', {}, i) : i)),
      h('div', { class: 'knoepfe' }, knoepfe.map((k) =>
        knopf(k.text, () => ende(k.wert), k.art))));
    d.addEventListener('close', () => ende(null)); // Escape-Taste
    document.body.append(d);
    d.showModal();
    // Beim Titel beginnen, nicht beim ersten Knopf: sonst rutscht der Text aus dem Bild
    d.querySelector('h2').focus();
    d.scrollTop = 0;
  });
}

export const frage = (titel, inhalt, ja, nein = 'Abbrechen', art = 'haupt') =>
  dialog({ titel, inhalt, knoepfe: [{ text: ja, wert: true, art }, { text: nein, wert: false }] });

let hinweisUhr;
export function meldung(text, aktion) {
  document.querySelector('.meldung')?.remove();
  clearTimeout(hinweisUhr);
  const m = h('div', { class: 'meldung', role: 'status' }, h('span', {}, text),
    aktion && knopf(aktion.text, aktion.tun, 'schlicht'));
  document.body.append(m);
  if (!aktion) hinweisUhr = setTimeout(() => m.remove(), 4000);
}

export const wenigerBewegung = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
