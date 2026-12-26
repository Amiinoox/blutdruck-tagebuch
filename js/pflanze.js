// Die Pflanze in sechs Stufen, als SVG gezeichnet.
import { s } from './ui.js';
import { STUFEN_NAMEN } from './logik/punkte.js';

const blatt = (x, y, winkel, groesse = 1) => s('path', {
  d: 'M0 0C6-14 24-18 36-8 28 6 12 10 0 0z', class: 'pf-blatt',
  transform: `translate(${x} ${y}) rotate(${winkel}) scale(${groesse})`,
});
const blattLinks = (x, y, winkel, groesse = 1) => s('path', {
  d: 'M0 0C6-14 24-18 36-8 28 6 12 10 0 0z', class: 'pf-blatt pf-blatt2',
  transform: `translate(${x} ${y}) rotate(${-winkel}) scale(${-groesse} ${groesse})`,
});
const knospe = (x, y, g = 1) => s('path', { d: 'M0 6C-8 2-7-9 0-14 7-9 8 2 0 6z', class: 'pf-knospe', transform: `translate(${x} ${y}) scale(${g})` });
const bluete = (x, y, g = 1) => s('g', { transform: `translate(${x} ${y}) scale(${g})` },
  [0, 72, 144, 216, 288].map((w) => s('ellipse', { cx: 0, cy: -10, rx: 7, ry: 10, class: 'pf-bluete', transform: `rotate(${w})` })),
  s('circle', { r: 5, class: 'pf-mitte' }));

export function pflanzenBild(stufe) {
  const oben = [0, 150, 122, 96, 74, 74][stufe - 1]; // Höhe der Stängelspitze
  const rand = [135, 115, 85, 60, 35, 35][stufe - 1]; // kleine Pflanzen ohne Leerraum darüber
  const teile = [];
  if (stufe === 1) {
    teile.push(s('ellipse', { cx: 100, cy: 171, rx: 11, ry: 9, class: 'pf-samen' }), s('path', { d: 'M100 163c0-5 2-8 6-10', class: 'pf-stiel duenn' }));
  } else {
    teile.push(s('path', { d: `M100 180C98 ${(180 + oben) / 2 + 8} 103 ${(180 + oben) / 2 - 8} 100 ${oben}`, class: 'pf-stiel' }));
    if (stufe === 2) teile.push(blatt(100, 152, -18, 0.75), blattLinks(100, 152, -18, 0.75));
    if (stufe >= 3) teile.push(blatt(100, 158, -8, 0.9), blattLinks(100, 148, -8, 0.9), blatt(100, 128, -28, 0.8), blattLinks(100, 124, -36, 0.7));
    if (stufe >= 4) teile.push(blattLinks(100, 116, -14, 1), blatt(100, 106, -24, 0.95), blattLinks(100, 98, -44, 0.7));
    if (stufe >= 5) {
      teile.push(s('path', { d: 'M100 112C112 100 124 94 130 82M100 104C88 94 76 88 70 76', class: 'pf-stiel duenn' }));
      const kopf = stufe === 5 ? knospe : bluete;
      teile.push(kopf(130, 78, stufe === 5 ? 0.9 : 1), kopf(70, 72, stufe === 5 ? 0.9 : 1), kopf(100, 66, stufe === 5 ? 1.2 : 1.35));
    }
  }
  return s('svg', { viewBox: `30 ${rand} 140 ${235 - rand}`, class: 'pflanze', role: 'img', 'aria-label': `Pflanze, Stufe ${stufe} von 6: ${STUFEN_NAMEN[stufe - 1]}` },
    s('g', { class: 'pf-wuchs' }, teile),
    s('ellipse', { cx: 100, cy: 182, rx: 34, ry: 6, class: 'pf-erde' }),
    s('path', { d: 'M62 180h76l-8 46a6 6 0 0 1-6 5H76a6 6 0 0 1-6-5z', class: 'pf-topf' }),
    s('rect', { x: 58, y: 178, width: 84, height: 13, rx: 4, class: 'pf-rand' }));
}
