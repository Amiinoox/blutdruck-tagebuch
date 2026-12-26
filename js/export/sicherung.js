// Sicherung als JSON: erzeugen, streng prüfen, zusammenführen.
import { istTag, istUhrzeit, tageZwischen } from '../logik/datum.js';
import { mittelwert } from '../logik/werte.js';

export const FORMAT = 'blutdruck-tagebuch';
export const VERSION = 1;

export const STANDARD = Object.freeze({
  zielOben: 135, zielUnten: 85, schwanger: false, klinikTelefon: '', name: '',
  erinnerungMorgens: '07:00', erinnerungAbends: '19:00',
  hoechsteStufe: 1, letzteSicherung: null, sicherungSpaeter: null,
});

export function erzeugeSicherung(daten, jetzt = new Date()) {
  return JSON.stringify({
    format: FORMAT, version: VERSION, erstelltAm: jetzt.toISOString(),
    messungen: daten.messungen, belohnungen: daten.belohnungen,
    einloesungen: daten.einloesungen, einstellungen: daten.einstellungen,
  }, null, 2);
}

const ganz = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const text = (t, max) => typeof t === 'string' && t.length <= max;
const zeitpunkt = (t) => text(t, 40) && !Number.isNaN(Date.parse(t));
const oderNull = (p) => (v) => v == null || p(v);

function pruefeMessung(m) {
  if (!m || !text(m.id, 80) || !m.id || !istTag(m.tag) || !istUhrzeit(m.uhrzeit)) return null;
  if (!['morgens', 'abends'].includes(m.tageszeit)) return null;
  if (!Array.isArray(m.werte) || m.werte.length < 1 || m.werte.length > 2) return null;
  const werte = [];
  for (const w of m.werte) {
    if (!w || !ganz(w.oben, 1, 999) || !ganz(w.unten, 1, 999) || w.oben <= w.unten) return null;
    if (w.puls != null && !ganz(w.puls, 1, 999)) return null;
    werte.push({ oben: w.oben, unten: w.unten, puls: w.puls ?? null });
  }
  if (!zeitpunkt(m.erstelltAm) || !istTag(m.erstelltTag)) return null;
  return {
    id: m.id, tag: m.tag, uhrzeit: m.uhrzeit, tageszeit: m.tageszeit, werte,
    mittelwert: mittelwert(werte), // immer neu rechnen, nie der Datei vertrauen
    bemerkung: text(m.bemerkung, 2000) ? m.bemerkung : '',
    merkmale: Array.isArray(m.merkmale) ? m.merkmale.filter((x) => text(x, 60)) : [],
    erstelltAm: m.erstelltAm, erstelltTag: m.erstelltTag,
    geaendertAm: zeitpunkt(m.geaendertAm) ? m.geaendertAm : m.erstelltAm,
  };
}

function pruefeBelohnung(b) {
  if (!b || !text(b.id, 80) || !b.id || !text(b.name, 80) || !b.name.trim() || !ganz(b.preis, 1, 99999)) return null;
  return { id: b.id, name: b.name, preis: b.preis };
}

function pruefeEinloesung(e) {
  const b = pruefeBelohnung(e);
  return b && istTag(e.tag) ? { ...b, tag: e.tag } : null;
}

const EINSTELLUNGEN = {
  zielOben: (v) => ganz(v, 80, 220), zielUnten: (v) => ganz(v, 40, 140),
  schwanger: (v) => typeof v === 'boolean', klinikTelefon: (v) => text(v, 40), name: (v) => text(v, 80),
  erinnerungMorgens: istUhrzeit, erinnerungAbends: istUhrzeit,
  hoechsteStufe: (v) => ganz(v, 1, 6),
  letzteSicherung: oderNull(istTag), sicherungSpaeter: oderNull(istTag),
};

export function pruefeEinstellungen(roh) {
  const e = { ...STANDARD };
  for (const [name, gueltig] of Object.entries(EINSTELLUNGEN)) {
    if (roh && Object.hasOwn(roh, name) && gueltig(roh[name])) e[name] = roh[name];
  }
  return e;
}

/** Wirft einen Fehler mit verständlichem Text, wenn die Datei nicht passt. */
export function leseSicherung(inhalt) {
  let roh;
  try { roh = JSON.parse(String(inhalt).replace(/^\uFEFF/, '')); } catch {
    throw new Error('Die Datei ist keine gültige Sicherung (kein lesbares JSON).');
  }
  if (roh?.format !== FORMAT) throw new Error('Die Datei stammt nicht aus dem Blutdruck-Tagebuch.');
  if (!ganz(roh.version, 1, VERSION)) throw new Error('Die Sicherung stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.');

  const liste = (name, pruefe) => {
    if (!Array.isArray(roh[name])) throw new Error(`In der Sicherung fehlt der Bereich „${name}“.`);
    const map = new Map();
    roh[name].forEach((eintrag, i) => {
      const ok = pruefe(eintrag);
      if (!ok) throw new Error(`Die Sicherung ist beschädigt (${name}, Eintrag ${i + 1}). Es wurde nichts verändert.`);
      map.set(ok.id, ok);
    });
    return [...map.values()];
  };
  return {
    messungen: liste('messungen', pruefeMessung),
    belohnungen: liste('belohnungen', pruefeBelohnung),
    einloesungen: liste('einloesungen', pruefeEinloesung),
    einstellungen: pruefeEinstellungen(roh.einstellungen),
  };
}

/** Zusammenführen: gleiche id = gleicher Eintrag, die jüngere Änderung gewinnt. */
export function zusammenfuehren(geraet, datei) {
  const vereine = (a, b, juenger) => {
    const map = new Map(a.map((x) => [x.id, x]));
    for (const x of b) if (!map.has(x.id) || juenger(x, map.get(x.id))) map.set(x.id, x);
    return [...map.values()];
  };
  return {
    messungen: vereine(geraet.messungen, datei.messungen, (n, a) => Date.parse(n.geaendertAm) > Date.parse(a.geaendertAm)),
    belohnungen: vereine(geraet.belohnungen, datei.belohnungen, () => false),
    einloesungen: vereine(geraet.einloesungen, datei.einloesungen, () => false),
    einstellungen: {
      ...geraet.einstellungen,
      hoechsteStufe: Math.max(geraet.einstellungen.hoechsteStufe, datei.einstellungen.hoechsteStufe),
    },
  };
}

/** Monatliche Erinnerung: 30 Tage nach der letzten Sicherung bzw. ersten Messung. */
export function sicherungFaellig(messungen, einstellungen, heute) {
  if (!messungen.length) return false;
  if (einstellungen.sicherungSpaeter && heute < einstellungen.sicherungSpaeter) return false;
  const erste = messungen.reduce((min, m) => (m.erstelltTag < min ? m.erstelltTag : min), messungen[0].erstelltTag);
  return tageZwischen(einstellungen.letzteSicherung ?? erste, heute) >= 30;
}
