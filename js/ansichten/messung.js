// Geführte Messung: Ruhe -> Messung 1 -> 1 Minute Pause -> Messung 2 -> Speichern.
// Jeder Schritt wird als Entwurf gesichert, falls iOS die App zwischendurch beendet.
import { h, s, knopf, symbol, dialog, frage } from '../ui.js';
import { zustand, stand, speichereEntwurf, speichereMessung, neueId, neuZeichnen } from '../zustand.js';
import { erfassungstag, tagVon, uhrzeitVon, tageszeitVorschlag, datumMitWochentag } from '../logik/datum.js';
import { istSehrHoch, mittelwert } from '../logik/werte.js';
import { wertEingabe, angabenEingabe, speicherFehler } from './eingabe.js';
import { notfallHinweis } from './notfall.js';
import { zeigeErgebnis } from './ergebnis.js';

const RUHE = 5 * 60;
const PAUSE = 60;
let e = null; // laufender Entwurf
let uhr = null;
let wachhalter = null;
let ton = null;
let speichert = false;

export const flaeche = () => document.getElementById('ablauf');
export function oeffneFlaeche(...inhalt) {
  const f = flaeche();
  f.replaceChildren(...inhalt);
  f.hidden = false;
  f.scrollTop = 0;
  document.getElementById('app').inert = true;
}
export function schliesseFlaeche() {
  stoppeUhr();
  flaeche().hidden = true;
  flaeche().replaceChildren();
  document.getElementById('app').inert = false;
  neuZeichnen();
}

export async function starteMessung(tageszeit = tageszeitVorschlag(uhrzeitVon()), { mitRuhe = false } = {}) {
  if (zustand.entwurf?.werte.length) {
    const wahl = await dialog({
      titel: 'Es gibt eine angefangene Messung',
      inhalt: [`${datumMitWochentag(zustand.entwurf.tag)}: ${zustand.entwurf.werte.map(wertText).join(', ')}`],
      knoepfe: [
        { text: 'Fortsetzen', wert: 'weiter', art: 'haupt' },
        { text: 'Verwerfen und neu beginnen', wert: 'neu', art: 'gefahr' },
        { text: 'Abbrechen', wert: null },
      ],
    });
    if (wahl === 'weiter') setzeFort();
    if (wahl !== 'neu') return;
  }
  const jetzt = new Date();
  e = {
    id: neueId(), begonnenAm: jetzt.toISOString(), tag: tagVon(jetzt), uhrzeit: uhrzeitVon(jetzt), zeitManuell: false,
    tageszeit, schritt: 'ruhe', timerEnde: mitRuhe ? Date.now() + RUHE * 1000 : null,
    werte: [], roh: {}, merkmale: [], bemerkung: '',
  };
  if (mitRuhe) tonVorbereiten();
  sichern();
  zeige();
}

export function setzeFort() {
  e = structuredClone(zustand.entwurf);
  if (!e.werte.length && Date.now() - Date.parse(e.begonnenAm) > 60 * 60000) {
    // Noch nichts gemessen und lange her: Zeitpunkt auf jetzt setzen
    const jetzt = new Date();
    Object.assign(e, { begonnenAm: jetzt.toISOString(), tag: tagVon(jetzt), uhrzeit: uhrzeitVon(jetzt), timerEnde: null });
  }
  zeige();
}

const sichern = () => speichereEntwurf(structuredClone(e)).catch(console.error);
function gehe(schritt, sekunden = null) {
  e.schritt = schritt;
  e.roh = {};
  e.timerEnde = sekunden ? Date.now() + sekunden * 1000 : null;
  sichern();
  zeige();
}

async function schliessen() {
  if (e.werte.length || Object.values(e.roh).some(Boolean)) {
    const wahl = await dialog({
      titel: 'Messung unterbrechen?', inhalt: ['Du kannst später an dieser Stelle weitermachen.'],
      knoepfe: [
        { text: 'Weiter messen', wert: null, art: 'haupt' },
        { text: 'Später fortsetzen', wert: 'spaeter' },
        { text: 'Verwerfen', wert: 'weg', art: 'gefahr' },
      ],
    });
    if (!wahl) return;
    if (wahl === 'weg') await speichereEntwurf(null);
  } else await speichereEntwurf(null);
  schliesseFlaeche();
}

function rahmen(titel, ...inhalt) {
  oeffneFlaeche(
    h('header', { class: 'ablauf-kopf' },
      h('button', { type: 'button', class: 'rund', 'aria-label': 'Messung schließen', onclick: schliessen }, symbol('zu')),
      h('span', {}, e.tageszeit === 'morgens' ? 'Morgens' : 'Abends')),
    h('div', { class: 'ablauf-inhalt' }, h('h1', { tabindex: -1 }, titel), ...inhalt));
}

function zeige() {
  stoppeUhr();
  ({
    ruhe: zeigeRuhe, wert1: () => zeigeWert(0), pause: zeigePause, wert2: () => zeigeWert(1), abschluss: zeigeAbschluss,
  })[e.schritt]();
}

function zeigeRuhe() {
  if (e.timerEnde) {
    rahmen('Ruhe dich aus', ring(RUHE, () => gehe('wert1')),
      h('p', { class: 'mitte' }, 'Bequem sitzen, Rücken anlehnen, Füße nebeneinander. Nicht sprechen.'),
      h('div', { class: 'knoepfe' }, knopf('Jetzt messen', () => gehe('wert1'))));
    return;
  }
  rahmen('Kurz zur Ruhe kommen',
    h('ul', { class: 'tipps' },
      h('li', {}, 'Bequem hinsetzen, Rücken anlehnen, Füße nebeneinander'),
      h('li', {}, 'Manschette auf Herzhöhe, Arm locker auflegen'),
      h('li', {}, 'Während der Messung nicht sprechen')),
    h('div', { class: 'knoepfe' },
      knopf('5 Minuten Ruhe starten', () => { tonVorbereiten(); gehe('ruhe', RUHE); }, 'haupt'),
      knopf('Ohne Ruhezeit messen', () => gehe('wert1'))));
}

function zeigePause() {
  const nachHoch = e.pauseSekunden === RUHE;
  rahmen(nachHoch ? 'Ruhe dich aus' : 'Eine Minute Pause',
    ring(e.pauseSekunden ?? PAUSE, () => gehe('wert2')),
    h('p', { class: 'mitte' }, 'Bleib entspannt sitzen. Danach kommt die zweite Messung.'),
    h('div', { class: 'knoepfe' },
      knopf('Jetzt messen', () => gehe('wert2')),
      knopf('Ohne zweite Messung weiter', () => gehe('abschluss'), 'schlicht')));
}

function zeigeWert(i) {
  const korrektur = e.werte[i] != null;
  const eingabe = wertEingabe(korrektur ? e.werte[i] : e.roh, (roh) => { if (!korrektur) { e.roh = roh; sichern(); } });
  const weiter = async (ziel) => {
    const wert = await eingabe.pruefe();
    if (!wert) return;
    e.werte[i] = wert;
    if (i === 0 && !korrektur && !e.zeitManuell) {
      // Uhrzeit der ersten Messung. Nach Mitternacht bleibt es beim alten Tag.
      const jetzt = new Date();
      if (tagVon(jetzt) === e.tag) e.uhrzeit = uhrzeitVon(jetzt);
    }
    await sichern();
    if (istSehrHoch([wert], zustand.einstellungen.schwanger)) {
      if (i === 0 && e.werte.length === 1) {
        const wahl = await notfallHinweis([
          { text: '5 Minuten ausruhen, dann erneut messen', wert: 'ruhe', art: 'haupt' },
          { text: 'Weiter', wert: 'weiter' },
        ]);
        if (wahl === 'ruhe') {
          tonVorbereiten();
          e.pauseSekunden = RUHE;
          gehe('pause', RUHE);
          return;
        }
      } else await notfallHinweis([{ text: 'Weiter', wert: true, art: 'haupt' }]);
    }
    if (ziel === 'pause') { tonVorbereiten(); e.pauseSekunden = PAUSE; gehe('pause', PAUSE); } else gehe('abschluss');
  };
  rahmen(`Messung ${i + 1}`, eingabe, h('div', { class: 'knoepfe' },
    i === 0 && !korrektur
      ? [knopf('Weiter zur zweiten Messung', () => weiter('pause'), 'haupt'), knopf('Nur diese eine Messung', () => weiter('abschluss'))]
      : knopf(korrektur ? 'Übernehmen' : 'Weiter', () => weiter('abschluss'), 'haupt'),
    i === 1 && !korrektur && knopf('Zweite Messung weglassen', () => gehe('abschluss'), 'schlicht')));
  eingabe.fokus();
}

export const wertText = (w) => `${w.oben}/${w.unten}${w.puls != null ? ` · Puls ${w.puls}` : ''}`;

function zeigeAbschluss() {
  const m = mittelwert(e.werte);
  const angaben = angabenEingabe(e, (a, zeit) => {
    Object.assign(e, a);
    if (zeit) e.zeitManuell = true;
    sichern();
  });
  const speichern = knopf('Speichern', async () => {
    const a = angaben.pruefe();
    if (!a || speichert) return;
    speichert = true;
    speichern.disabled = true;
    const jetzt = new Date();
    const messung = {
      id: e.id, ...a, werte: e.werte, mittelwert: m,
      erstelltAm: jetzt.toISOString(), geaendertAm: jetzt.toISOString(),
      erstelltTag: erfassungstag(new Date(e.begonnenAm), jetzt),
    };
    const vorher = stand();
    try {
      await speichereMessung(messung, { entwurfFertig: true });
      zeigeErgebnis(messung, vorher);
    } catch (fehler) { await speicherFehler(fehler); } finally { speichert = false; speichern.disabled = false; }
  }, 'haupt');
  rahmen('Fast fertig',
    h('div', { class: 'mittelwert' },
      h('span', { class: 'klein' }, e.werte.length === 2 ? 'Mittelwert' : 'Messwert'),
      h('strong', {}, `${m.oben}/${m.unten}`),
      m.puls != null && h('span', {}, `Puls ${m.puls}`)),
    h('div', { class: 'einzelwerte' }, e.werte.map((w, i) => h('button', {
      type: 'button', class: 'zeile', onclick: () => gehe(`wert${i + 1}`),
    }, h('span', {}, `Messung ${i + 1}`), h('span', {}, wertText(w)), h('span', { class: 'link' }, 'Ändern')))),
    e.werte.length === 1 && knopf('Zweite Messung ergänzen', () => gehe('wert2'), 'schlicht'),
    angaben,
    h('div', { class: 'knoepfe' }, speichern));
}

export async function verwerfeEntwurf() {
  const { werte, tag } = zustand.entwurf;
  if (werte.length && !(await frage('Angefangene Messung verwerfen?',
    [`${datumMitWochentag(tag)}: ${werte.map(wertText).join(', ')}`], 'Verwerfen', 'Behalten', 'gefahr'))) return;
  await speichereEntwurf(null);
  neuZeichnen();
}

// ---- Timer ----------------------------------------------------------------
// Gerechnet wird mit der Endzeit. War das iPhone gesperrt, stimmt die
// Restzeit beim Zurückkehren trotzdem.

function ring(gesamt, fertig) {
  const umfang = 2 * Math.PI * 90;
  const bogen = s('circle', { cx: 100, cy: 100, r: 90, class: 'ring-bogen', 'stroke-dasharray': umfang });
  const zeit = h('span', { class: 'ring-zeit', 'aria-hidden': 'true' });
  const ansage = h('span', { class: 'nur-vorlesen', role: 'status' }, 'Die Zeit läuft.');
  const tick = () => {
    const rest = Math.max(0, Math.ceil((e.timerEnde - Date.now()) / 1000));
    zeit.textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
    bogen.setAttribute('stroke-dashoffset', umfang * (1 - Math.min(1, rest / gesamt)));
    if (rest === 0) { stoppeUhr(); klingen(); fertig(); }
  };
  uhr = setInterval(tick, 250);
  wachbleiben();
  queueMicrotask(tick);
  return h('div', { class: 'ring' },
    s('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }, s('circle', { cx: 100, cy: 100, r: 90, class: 'ring-grund' }), bogen), zeit, ansage);
}

function stoppeUhr() {
  clearInterval(uhr);
  uhr = null;
  wachhalter?.release().catch(() => {});
  wachhalter = null;
}

async function wachbleiben() {
  try {
    const w = await navigator.wakeLock?.request('screen');
    if (uhr) wachhalter = w; else w?.release();
  } catch { /* nicht unterstützt oder Stromsparmodus: Timer läuft trotzdem */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && uhr) wachbleiben(); });

function tonVorbereiten() {
  // Ton ist auf dem iPhone nur nach einer Berührung erlaubt
  try { ton ??= new AudioContext(); ton.resume(); } catch { ton = null; }
}
function klingen() {
  if (!ton || ton.state !== 'running') return;
  [0, 0.35].forEach((start, i) => {
    const o = ton.createOscillator();
    const g = ton.createGain();
    o.frequency.value = i ? 660 : 528;
    const t = ton.currentTime + start;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(ton.destination);
    o.start(t);
    o.stop(t + 0.75);
  });
}
