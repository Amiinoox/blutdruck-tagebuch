// Mittelwerte, Eingabeprüfung und Warnschwellen.

export const MERKMALE = [
  'Stress', 'Sport', 'Kaffee', 'schlecht geschlafen',
  'Schwindel', 'Kopfschmerzen', 'Tablette vergessen',
];

const schnitt = (zahlen) => zahlen.reduce((a, b) => a + b, 0) / zahlen.length;

function mitteln(liste) {
  if (!liste.length) return null;
  const pulse = liste.map((w) => w.puls).filter((p) => p != null);
  return {
    oben: Math.round(schnitt(liste.map((w) => w.oben))),
    unten: Math.round(schnitt(liste.map((w) => w.unten))),
    puls: pulse.length ? Math.round(schnitt(pulse)) : null,
  };
}

/** Mittelwert der ein oder zwei Einzelwerte einer Messung. */
export const mittelwert = (werte) => mitteln(werte);

/**
 * Durchschnitt über mehrere Messungen, optional nur morgens oder abends.
 * Jede Messung zählt gleich viel, egal ob sie aus einem oder zwei Werten
 * besteht. Gerundet wird erst am Schluss.
 */
export function durchschnitt(messungen, tageszeit = null) {
  const auswahl = messungen.filter((m) => !tageszeit || m.tageszeit === tageszeit);
  if (!auswahl.length) return null;
  const genau = auswahl.map((m) => {
    const pulse = m.werte.map((w) => w.puls).filter((p) => p != null);
    return {
      oben: schnitt(m.werte.map((w) => w.oben)),
      unten: schnitt(m.werte.map((w) => w.unten)),
      puls: pulse.length ? schnitt(pulse) : null,
    };
  });
  return { ...mitteln(genau), anzahl: auswahl.length };
}

export function spanne(messungen) {
  if (!messungen.length) return null;
  const alle = messungen.flatMap((m) => m.werte);
  const oben = alle.map((w) => w.oben);
  const unten = alle.map((w) => w.unten);
  return {
    obenMin: Math.min(...oben), obenMax: Math.max(...oben),
    untenMin: Math.min(...unten), untenMax: Math.max(...unten),
  };
}

/** Text aus einem Eingabefeld in eine ganze Zahl wandeln, sonst null. */
export function zahl(text) {
  const t = String(text ?? '').trim();
  return /^\d{1,3}$/.test(t) ? Number(t) : null;
}

/**
 * Prüft einen Einzelwert.
 * fehler:      so kann nicht gespeichert werden (Feld leer, Werte vertauscht)
 * rueckfragen: ungewöhnlich, nach Bestätigung aber erlaubt
 */
export function pruefeWert({ oben, unten, puls }) {
  const fehler = [];
  const rueckfragen = [];
  if (oben == null) fehler.push({ feld: 'oben', text: 'Bitte den oberen Wert eintragen.' });
  if (unten == null) fehler.push({ feld: 'unten', text: 'Bitte den unteren Wert eintragen.' });
  if (oben != null && unten != null && oben <= unten) {
    fehler.push({
      feld: 'oben',
      vertauscht: oben < unten,
      text: 'Der obere Wert muss größer als der untere sein. Vielleicht vertauscht?',
    });
  }
  if (fehler.length) return { fehler, rueckfragen };

  if (oben < 70 || oben > 250) rueckfragen.push(`Oberer Wert ${oben} ist ungewöhnlich.`);
  if (unten < 40 || unten > 150) rueckfragen.push(`Unterer Wert ${unten} ist ungewöhnlich.`);
  if (oben - unten < 15) rueckfragen.push(`Oberer und unterer Wert liegen nah beieinander (${oben}/${unten}).`);
  if (oben - unten > 120) rueckfragen.push(`Oberer und unterer Wert liegen weit auseinander (${oben}/${unten}).`);
  if (puls == null) rueckfragen.push('Der Puls fehlt.');
  else if (puls < 40 || puls > 180) rueckfragen.push(`Puls ${puls} ist ungewöhnlich.`);
  return { fehler, rueckfragen };
}

export function warnschwelle(schwanger) {
  return schwanger ? { oben: 160, unten: 110 } : { oben: 180, unten: 110 };
}

/** Jeder Einzelwert zählt, nicht nur der Mittelwert. */
export function istSehrHoch(werte, schwanger = false) {
  const s = warnschwelle(schwanger);
  return werte.some((w) => w.oben >= s.oben || w.unten >= s.unten);
}

/** Im Ziel heißt: beide Mittelwerte liegen unter dem eingestellten Zielwert. */
export function imZiel(m, ziel) {
  return m.mittelwert.oben < ziel.oben && m.mittelwert.unten < ziel.unten;
}

export const vergleiche = (a, b) =>
  `${a.tag} ${a.uhrzeit} ${a.erstelltAm}`.localeCompare(`${b.tag} ${b.uhrzeit} ${b.erstelltAm}`);
