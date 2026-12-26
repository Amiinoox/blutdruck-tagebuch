import { h, karte, knopf, feld, meldung, dialog } from '../ui.js';
import { zustand, speichereEinstellungen, ersetzeAlles, neuZeichnen } from '../zustand.js';
import { datumKurz, istUhrzeit, tagVon } from '../logik/datum.js';
import { warnschwelle } from '../logik/werte.js';
import { erzeugeSicherung, leseSicherung, zusammenfuehren } from '../export/sicherung.js';
import { erzeugeIcs } from '../export/ics.js';
import { teile } from '../export/teilen.js';
import { notfallMenue } from './notfall.js';
import { speicherFehler } from './eingabe.js';

export async function sichereJetzt() {
  const heute = tagVon();
  const r = await teile(erzeugeSicherung(zustand), `blutdruck-sicherung_${heute}.json`, 'application/json');
  if (r === 'abgebrochen') return;
  await speichereEinstellungen({ letzteSicherung: heute, sicherungSpaeter: null });
  neuZeichnen();
  meldung('Sicherung erstellt');
}

async function importiere(datei) {
  let neu;
  try {
    if (datei.size > 20e6) throw new Error('Die Datei ist zu groß für eine Sicherung.');
    neu = leseSicherung(await datei.text());
  } catch (e) {
    await dialog({ titel: 'Import nicht möglich', inhalt: [e.message], knoepfe: [{ text: 'OK', wert: true, art: 'haupt' }] });
    return;
  }
  const leer = !zustand.messungen.length && !zustand.belohnungen.length && !zustand.einloesungen.length;
  const n = neu.messungen.length;
  const wahl = await dialog({
    titel: 'Sicherung einspielen?',
    inhalt: [`Die Datei enthält ${n} ${n === 1 ? 'Messung' : 'Messungen'}${n ? `, vom ${datumKurz(neu.messungen.map((m) => m.tag).sort()[0])} bis ${datumKurz(neu.messungen.map((m) => m.tag).sort().at(-1))}` : ''}.`,
      ...(leer ? [] : ['„Zusammenführen“ behält deine jetzigen Einträge. „Alles ersetzen“ löscht sie vorher.'])],
    knoepfe: leer
      ? [{ text: 'Einspielen', wert: 'ersetzen', art: 'haupt' }, { text: 'Abbrechen', wert: null }]
      : [{ text: 'Zusammenführen', wert: 'dazu', art: 'haupt' }, { text: 'Alles ersetzen', wert: 'ersetzen', art: 'gefahr' }, { text: 'Abbrechen', wert: null }],
  });
  if (!wahl) return;
  // Genau dieser Stand liegt als Datei vor, die Erinnerung beginnt also neu
  neu.einstellungen.letzteSicherung = tagVon();
  try {
    await ersetzeAlles(wahl === 'dazu' ? zusammenfuehren(zustand, neu) : neu);
    neuZeichnen();
    meldung('Sicherung eingespielt');
  } catch (e) { await speicherFehler(e); }
}

export function mehr() {
  const e = zustand.einstellungen;
  const schwelle = warnschwelle(e.schwanger);
  const speichere = async (teil, zeichne = false) => {
    try { await speichereEinstellungen(teil); if (zeichne) neuZeichnen(); } catch (f) { await speicherFehler(f); }
  };
  const zahlfeld = (text, name, min, max) => feld(text, {
    type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 3, wert: e[name],
    onchange: (ev) => {
      const v = Number(ev.target.value);
      if (Number.isInteger(v) && v >= min && v <= max) speichere({ [name]: v });
      else { ev.target.value = zustand.einstellungen[name]; meldung(`Bitte einen Wert von ${min} bis ${max} eintragen.`); }
    },
  });
  const zeitfeld = (text, name) => feld(text, {
    type: 'time', wert: e[name],
    onchange: (ev) => {
      const v = ev.target.value.slice(0, 5);
      if (istUhrzeit(v)) speichere({ [name]: v }); else ev.target.value = zustand.einstellungen[name];
    },
  });
  const kalender = async () => {
    const r = await teile(
      erzeugeIcs({ morgens: zustand.einstellungen.erinnerungMorgens, abends: zustand.einstellungen.erinnerungAbends }, tagVon()),
      'blutdruck-erinnerung.ics', 'text/calendar');
    if (r === 'geladen') meldung('Kalenderdatei gespeichert.');
  };
  const datei = h('input', {
    type: 'file', accept: '.json,application/json', class: 'nur-vorlesen', tabindex: -1, 'aria-label': 'Sicherungsdatei wählen',
    onchange: (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importiere(f); },
  });

  return [
    h('h1', {}, 'Mehr'),
    knopf('Notfall-Infos anzeigen', notfallMenue, 'notfall-knopf'),

    h('h2', {}, 'Zielwerte'),
    karte(h('div', { class: 'zweispaltig' }, zahlfeld('Oberer Wert unter', 'zielOben', 80, 220), zahlfeld('Unterer Wert unter', 'zielUnten', 40, 140)),
      h('p', { class: 'klein' }, 'Es gilt der Zielwert deiner Arztpraxis, besonders in der Schwangerschaft. Voreingestellt ist unter 135/85 für Messungen zu Hause.'),
      h('label', { class: 'schalter' }, h('span', {}, h('strong', {}, 'Schwanger'),
        h('small', {}, `Hinweis bei sehr hohen Werten ab ${schwelle.oben}/${schwelle.unten}`)),
      h('input', { type: 'checkbox', role: 'switch', checked: e.schwanger, onchange: (ev) => speichere({ schwanger: ev.target.checked }, true) })),
      e.schwanger && feld('Telefon der Geburtsklinik (freiwillig)', {
        type: 'tel', maxlength: 40, wert: e.klinikTelefon, onchange: (ev) => speichere({ klinikTelefon: ev.target.value.trim() }),
      }, 'Erscheint als Anrufknopf in den Notfall-Infos.')),

    h('h2', {}, 'Erinnerung'),
    karte(h('div', { class: 'zweispaltig' }, zeitfeld('Morgens', 'erinnerungMorgens'), zeitfeld('Abends', 'erinnerungAbends')),
      h('p', { class: 'klein' }, 'Die Kalenderdatei legt zwei tägliche Termine mit Alarm an. Nach einer Änderung der Zeiten bitte die alten Termine im Kalender löschen und die Datei neu hinzufügen.'),
      knopf('Kalenderdatei erstellen', kalender)),

    h('h2', {}, 'Sicherung'),
    karte(h('p', {}, e.letzteSicherung ? `Letzte Sicherung: ${datumKurz(e.letzteSicherung)}` : 'Noch keine Sicherung erstellt.'),
      h('p', { class: 'klein' }, 'Alle Werte liegen nur auf diesem Gerät. Wird die App gelöscht, sind sie weg. Lege die Sicherung in „Dateien“ ab. Sie enthält Gesundheitsdaten und ist nicht verschlüsselt.'),
      h('div', { class: 'knoepfe' }, knopf('Sicherung erstellen', sichereJetzt, 'haupt'), knopf('Sicherung einspielen', () => datei.click())), datei),

    h('h2', {}, 'Bericht'),
    karte(feld('Name auf dem Bericht (freiwillig)', {
      type: 'text', maxlength: 80, wert: e.name, onchange: (ev) => speichere({ name: ev.target.value.trim() }),
    }, 'Steht nur im PDF und bleibt auf diesem Gerät.')),

    h('p', { class: 'klein fuss' }, 'Dieses Tagebuch ersetzt keine ärztliche Beratung. Es stellt keine Diagnosen und gibt keine Empfehlungen zu Medikamenten. Bitte ändere Medikamente nur nach ärztlicher Rücksprache.'),
  ];
}
