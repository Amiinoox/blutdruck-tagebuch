// Einen Eintrag nachtragen, bearbeiten oder löschen.
import { h, knopf, symbol, frage, meldung } from '../ui.js';
import { stand, speichereMessung, loescheMessung, neueId, zustand } from '../zustand.js';
import { tagVon, uhrzeitVon, tageszeitVorschlag, datumMitWochentag, erfassungstag } from '../logik/datum.js';
import { istSehrHoch, mittelwert } from '../logik/werte.js';
import { wertEingabe, angabenEingabe, speicherFehler } from './eingabe.js';
import { notfallHinweis } from './notfall.js';
import { zeigeErgebnis } from './ergebnis.js';
import { oeffneFlaeche, schliesseFlaeche, wertText } from './messung.js';

export function oeffneEintrag(alt = null) {
  const jetzt = new Date();
  let geaendert = false;
  const angaben = angabenEingabe(alt ?? {
    tag: tagVon(jetzt), uhrzeit: uhrzeitVon(jetzt), tageszeit: tageszeitVorschlag(uhrzeitVon(jetzt)), merkmale: [], bemerkung: '',
  }, () => { geaendert = true; });
  const erste = wertEingabe(alt?.werte[0]);
  const zweite = wertEingabe(alt?.werte[1]);
  const inhalt = h('div', { class: 'ablauf-inhalt', oninput: () => { geaendert = true; } });

  const schliessen = async () => {
    if (geaendert && !(await frage('Änderungen verwerfen?', [], 'Verwerfen', 'Weiter bearbeiten', 'gefahr'))) return;
    schliesseFlaeche();
  };

  const speichern = knopf('Speichern', async () => {
    const a = angaben.pruefe();
    if (!a) return;
    const w1 = await erste.pruefe();
    if (!w1) return;
    let w2 = null;
    if (!zweite.istLeer()) { w2 = await zweite.pruefe(); if (!w2) return; }
    const werte = w2 ? [w1, w2] : [w1];
    const zeit = new Date();
    const m = {
      id: alt?.id ?? neueId(), ...a, werte, mittelwert: mittelwert(werte),
      erstelltAm: alt?.erstelltAm ?? zeit.toISOString(), geaendertAm: zeit.toISOString(),
      erstelltTag: alt?.erstelltTag ?? erfassungstag(jetzt, zeit),
    };
    const vorher = stand();
    speichern.disabled = true;
    try {
      await speichereMessung(m);
    } catch (e) { await speicherFehler(e); speichern.disabled = false; return; }
    if (!alt) { zeigeErgebnis(m, vorher); return; }
    schliesseFlaeche();
    meldung('Änderung gespeichert');
    if (JSON.stringify(werte) !== JSON.stringify(alt.werte) && istSehrHoch(werte, zustand.einstellungen.schwanger)) {
      await notfallHinweis([{ text: 'Schließen', wert: true }]);
    }
  }, 'haupt');

  const loeschen = alt && knopf('Eintrag löschen', async () => {
    const ok = await frage('Eintrag löschen?', [
      `${datumMitWochentag(alt.tag)}, ${alt.uhrzeit} Uhr: ${wertText(alt.mittelwert)}`,
      'Punkte und Serie werden neu berechnet. Das lässt sich nicht rückgängig machen.',
    ], 'Löschen', 'Behalten', 'gefahr');
    if (!ok) return;
    try { await loescheMessung(alt.id); } catch (e) { await speicherFehler(e); return; }
    schliesseFlaeche();
    meldung('Eintrag gelöscht');
  }, 'gefahr');

  inhalt.append(
    h('h1', { tabindex: -1 }, alt ? 'Eintrag bearbeiten' : 'Messung nachtragen'),
    ...(alt ? [] : [h('p', { class: 'klein' }, 'Nachträge für heute zählen für Punkte und Serie. Frühere Tage erscheinen im Verlauf und im Bericht.')]),
    angaben,
    h('h2', {}, 'Messung 1'), erste,
    h('h2', {}, 'Messung 2 ', h('small', {}, '(freiwillig)')), zweite,
    h('div', { class: 'knoepfe' }, speichern, loeschen || ''));
  oeffneFlaeche(
    h('header', { class: 'ablauf-kopf' }, h('button', { type: 'button', class: 'rund', 'aria-label': 'Schließen', onclick: schliessen }, symbol('zu'))),
    inhalt);
}
