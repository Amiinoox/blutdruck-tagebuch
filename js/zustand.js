// Gemeinsamer Zustand der App. Die Datenbank ist die Quelle; geändert wird
// der Zustand erst, wenn das Speichern wirklich geklappt hat.
import * as db from './db.js';
import { tagVon } from './logik/datum.js';
import { vergleiche } from './logik/werte.js';
import { gesamtPunkte, guthaben, pflanze, tagesPunkte, zaehlendeTage } from './logik/punkte.js';
import { berechneSerie } from './logik/serie.js';
import { berechneAbzeichen } from './logik/abzeichen.js';
import { pruefeEinstellungen } from './export/sicherung.js';

export const zustand = {
  messungen: [], belohnungen: [], einloesungen: [], einstellungen: pruefeEinstellungen(null), entwurf: null,
};

let zeichnen = () => {};
export const beiAenderung = (f) => { zeichnen = f; };
export const neuZeichnen = () => zeichnen();

export async function lade() {
  const d = await db.ladeAlles();
  zustand.messungen = d.messungen.sort(vergleiche);
  zustand.belohnungen = d.belohnungen.sort((a, b) => a.preis - b.preis);
  zustand.einloesungen = d.einloesungen;
  zustand.einstellungen = pruefeEinstellungen(d.einstellungen);
  zustand.entwurf = d.entwurf ?? null;
}

export const neueId = () => crypto.randomUUID();
export const ziel = () => ({ oben: zustand.einstellungen.zielOben, unten: zustand.einstellungen.zielUnten });

/** Alles, was mit Belohnungen zu tun hat, frisch aus den Messungen berechnet. */
export function stand() {
  const heute = tagVon();
  const { messungen, einloesungen, einstellungen } = zustand;
  const gesamt = gesamtPunkte(messungen);
  return {
    heute, gesamt,
    heutePunkte: tagesPunkte(messungen, heute),
    guthaben: guthaben(messungen, einloesungen),
    pflanze: pflanze(gesamt, einstellungen.hoechsteStufe),
    serie: berechneSerie(zaehlendeTage(messungen).keys(), heute),
    abzeichen: berechneAbzeichen(messungen, heute),
  };
}

async function uebernehmen(aenderung) {
  await db.schreibe(aenderung);
  await lade();
  const { gesamt } = stand();
  const stufe = pflanze(gesamt, zustand.einstellungen.hoechsteStufe).stufe;
  if (stufe > zustand.einstellungen.hoechsteStufe) {
    const einstellungen = { ...zustand.einstellungen, hoechsteStufe: stufe };
    await db.schreibe({ werte: { einstellungen } });
    zustand.einstellungen = einstellungen;
  }
}

export async function speichereMessung(m, { entwurfFertig = false } = {}) {
  await uebernehmen({ setzen: [['messungen', m]], werte: entwurfFertig ? { entwurf: null } : {} });
  db.dauerhaftSpeichern();
}
export const loescheMessung = (id) => uebernehmen({ entfernen: [['messungen', id]] });
export const speichereBelohnung = (b) => uebernehmen({ setzen: [['belohnungen', b]] });
export const loescheBelohnung = (id) => uebernehmen({ entfernen: [['belohnungen', id]] });
export const speichereEinloesung = (e) => uebernehmen({ setzen: [['einloesungen', e]] });
export const loescheEinloesung = (id) => uebernehmen({ entfernen: [['einloesungen', id]] });

export function speichereEinstellungen(teil) {
  zustand.einstellungen = { ...zustand.einstellungen, ...teil };
  return db.schreibe({ werte: { einstellungen: zustand.einstellungen } });
}
export function speichereEntwurf(entwurf) {
  zustand.entwurf = entwurf;
  return db.schreibe({ werte: { entwurf } });
}
export async function ersetzeAlles(daten) {
  await db.ersetzeAlles(daten);
  await uebernehmen({});
}
