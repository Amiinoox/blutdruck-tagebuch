// Verlaufsdiagramm: oberer und unterer Wert, getrennt nach morgens und abends.
import { h, s } from './ui.js';
import { datumAchse, datumMitWochentag, plusTage, tageZwischen } from './logik/datum.js';
import { durchschnitt } from './logik/werte.js';

export const ZEITEN = ['morgens', 'abends'];

/** Je Tag und Tageszeit ein Punkt. Wird auch vom PDF-Bericht verwendet. */
export function diagrammDaten(messungen, von, bis, ziel) {
  const jeTag = new Map();
  for (const m of messungen) {
    if (m.tag < von || m.tag > bis) continue;
    if (!jeTag.has(m.tag)) jeTag.set(m.tag, []);
    jeTag.get(m.tag).push(m);
  }
  const punkte = [...jeTag.keys()].sort().map((tag) => ({
    tag, x: tageZwischen(von, tag),
    morgens: durchschnitt(jeTag.get(tag), 'morgens'), abends: durchschnitt(jeTag.get(tag), 'abends'),
  }));
  const alle = punkte.flatMap((p) => ZEITEN.flatMap((z) => (p[z] ? [p[z].oben, p[z].unten] : [])));
  const min = Math.floor((Math.min(ziel.unten, ...alle) - 5) / 20) * 20;
  const max = Math.ceil((Math.max(ziel.oben, ...alle) + 5) / 20) * 20;
  return { punkte, min, max, tage: tageZwischen(von, bis) };
}

/** Linienstücke; bei mehr als drei Tagen ohne Messung wird die Linie unterbrochen. */
export function linien(punkte, zeit, wert) {
  const stuecke = [];
  let letzter = null;
  for (const p of punkte) {
    if (!p[zeit]) continue;
    if (!letzter || p.x - letzter.x > 4) stuecke.push([]);
    stuecke.at(-1).push([p.x, p[zeit][wert]]);
    letzter = p;
  }
  return stuecke;
}

export function achsenTage(von, tage) {
  const anzahl = tage <= 6 ? tage : 4;
  return [...new Set(Array.from({ length: anzahl + 1 }, (_, i) => Math.round((tage * i) / anzahl)))]
    .map((x) => ({ x, text: datumAchse(plusTage(von, x)) }));
}

export function diagramm(messungen, von, bis, ziel) {
  const d = diagrammDaten(messungen, von, bis, ziel);
  const B = Math.min(innerWidth, 640) - 64;
  const H = 250;
  const L = 32; const R = 12; const O = 12; const U = 26;
  const x = (t) => L + 6 + (t / Math.max(1, d.tage)) * (B - L - R - 6);
  const y = (v) => O + ((d.max - v) / (d.max - d.min)) * (H - O - U);

  const gitter = [];
  for (let v = d.min; v <= d.max; v += 20) {
    gitter.push(s('line', { x1: L, x2: B, y1: y(v), y2: y(v), class: 'd-gitter' }),
      s('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, v));
  }
  const tageText = achsenTage(von, d.tage).map((t, i, l) => s('text', {
    x: x(t.x), y: H - 6, 'text-anchor': i === l.length - 1 ? 'end' : 'middle', 'dx': i === l.length - 1 ? 6 : 0,
  }, t.text));
  const zielLinien = [[ziel.oben, 'Ziel oben'], [ziel.unten, 'Ziel unten']].map(([v]) =>
    s('line', { x1: L, x2: B, y1: y(v), y2: y(v), class: 'd-ziel' }));

  const reihen = ZEITEN.flatMap((zeit) => ['oben', 'unten'].flatMap((wert) => {
    const st = linien(d.punkte, zeit, wert);
    const punkteZeigen = d.tage <= 30;
    return [
      ...st.filter((l) => l.length > 1).map((l) => s('polyline', { points: l.map(([a, b]) => `${x(a)},${y(b)}`).join(' '), class: `d-linie ${zeit}` })),
      ...st.flatMap((l) => (punkteZeigen || l.length === 1 ? l : []).map(([a, b]) => (zeit === 'morgens'
        ? s('circle', { cx: x(a), cy: y(b), r: 4, class: `d-punkt ${zeit}` })
        : s('rect', { x: x(a) - 3.6, y: y(b) - 3.6, width: 7.2, height: 7.2, rx: 1, class: `d-punkt ${zeit}` })))),
    ];
  }));

  const kreuz = s('line', { y1: O, y2: H - U, class: 'd-kreuz', visibility: 'hidden' });
  const ablesung = h('p', { class: 'ablesung', role: 'status' });
  const text = (w) => (w ? `${w.oben}/${w.unten}` : 'keine Messung');
  let wahl = -1;
  const waehle = (i) => {
    wahl = Math.max(0, Math.min(d.punkte.length - 1, i));
    const p = d.punkte[wahl];
    kreuz.setAttribute('x1', x(p.x));
    kreuz.setAttribute('x2', x(p.x));
    kreuz.setAttribute('visibility', 'visible');
    ablesung.replaceChildren(h('span', {}, datumMitWochentag(p.tag)),
      ...ZEITEN.map((z) => h('span', { class: `schluessel ${z}` }, h('strong', {}, text(p[z])), ` ${z}`)));
  };
  const zeigerZu = (ev) => {
    const r = bild.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * B;
    let beste = 0;
    d.punkte.forEach((p, i) => { if (Math.abs(x(p.x) - px) < Math.abs(x(d.punkte[beste].x) - px)) beste = i; });
    waehle(beste);
  };
  const bild = s('svg', {
    viewBox: `0 0 ${B} ${H}`, class: 'diagramm', tabindex: 0, role: 'img',
    'aria-label': `Diagramm mit ${d.punkte.length} Messtagen. Alle Werte stehen auch in der Liste darunter. Mit den Pfeiltasten einzelne Tage ablesen.`,
    onpointerdown: zeigerZu, onpointermove: (ev) => { if (ev.pointerType === 'mouse' || ev.buttons) zeigerZu(ev); },
    onkeydown: (ev) => {
      const schritt = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
      if (schritt) { ev.preventDefault(); waehle(wahl < 0 ? d.punkte.length - 1 : wahl + schritt); }
    },
  }, gitter, zielLinien, reihen, kreuz, tageText);
  ablesung.append('Tippe ins Diagramm, um einen Tag abzulesen.');

  return h('div', {},
    h('div', { class: 'legende' }, h('span', { class: 'schluessel morgens' }, 'Morgens'), h('span', { class: 'schluessel abends' }, 'Abends'),
      h('span', { class: 'schluessel ziel' }, `Zielwert ${ziel.oben}/${ziel.unten}`)),
    bild, ablesung);
}
