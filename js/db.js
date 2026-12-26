// Speicherung in IndexedDB, nur auf diesem Gerät.
const NAME = 'blutdruck-tagebuch';
const LISTEN = ['messungen', 'belohnungen', 'einloesungen'];
let verbindung;

function oeffne() {
  verbindung ??= new Promise((ok, fehler) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      for (const l of LISTEN) r.result.createObjectStore(l, { keyPath: 'id' });
      r.result.createObjectStore('werte'); // Einstellungen und Entwurf
    };
    r.onsuccess = () => {
      // iOS trennt die Verbindung manchmal im Hintergrund: dann neu öffnen
      r.result.onclose = () => { verbindung = undefined; };
      r.result.onversionchange = () => { r.result.close(); verbindung = undefined; };
      ok(r.result);
    };
    r.onerror = () => { verbindung = undefined; fehler(r.error); };
  });
  return verbindung;
}

/** Führt "tun" in einer Transaktion aus: entweder klappt alles oder nichts. */
async function transaktion(speicher, modus, tun, wiederholt = false) {
  const db = await oeffne();
  try {
    return await new Promise((ok, fehler) => {
      const t = db.transaction(speicher, modus);
      const ergebnis = tun(t);
      t.oncomplete = () => ok(ergebnis);
      t.onerror = t.onabort = () => fehler(t.error ?? new Error('Speichern abgebrochen'));
    });
  } catch (e) {
    if (e?.name === 'InvalidStateError' && !wiederholt) {
      verbindung = undefined;
      return transaktion(speicher, modus, tun, true);
    }
    throw e;
  }
}

export async function ladeAlles() {
  const r = await transaktion([...LISTEN, 'werte'], 'readonly', (t) => ({
    messungen: t.objectStore('messungen').getAll(),
    belohnungen: t.objectStore('belohnungen').getAll(),
    einloesungen: t.objectStore('einloesungen').getAll(),
    einstellungen: t.objectStore('werte').get('einstellungen'),
    entwurf: t.objectStore('werte').get('entwurf'),
  }));
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.result]));
}

/**
 * Mehrere Änderungen zusammen speichern.
 * setzen/entfernen: [[speicher, eintrag oder id]], werte: { einstellungen, entwurf }
 */
export function schreibe({ setzen = [], entfernen = [], werte = {} }) {
  return transaktion([...LISTEN, 'werte'], 'readwrite', (t) => {
    for (const [l, eintrag] of setzen) t.objectStore(l).put(eintrag);
    for (const [l, id] of entfernen) t.objectStore(l).delete(id);
    for (const [k, v] of Object.entries(werte)) {
      if (v == null) t.objectStore('werte').delete(k);
      else t.objectStore('werte').put(v, k);
    }
  });
}

export function ersetzeAlles(daten) {
  return transaktion([...LISTEN, 'werte'], 'readwrite', (t) => {
    for (const l of LISTEN) {
      t.objectStore(l).clear();
      for (const eintrag of daten[l]) t.objectStore(l).put(eintrag);
    }
    t.objectStore('werte').put(daten.einstellungen, 'einstellungen');
  });
}

export async function dauerhaftSpeichern() {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch { return false; }
}
