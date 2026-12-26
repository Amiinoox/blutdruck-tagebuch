// Datei über das iOS-Teilen-Menü weitergeben. Ohne Teilen-Menü (z. B. am PC)
// wird sie heruntergeladen.
import { dialog } from '../ui.js';

function herunterladen(datei) {
  const url = URL.createObjectURL(datei);
  const a = Object.assign(document.createElement('a'), { href: url, download: datei.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Ergebnis: 'geteilt', 'geladen' oder 'abgebrochen'. */
export async function teile(inhalt, name, typ) {
  const datei = new File([inhalt], name, { type: typ });
  if (!navigator.canShare?.({ files: [datei] })) { herunterladen(datei); return 'geladen'; }
  for (;;) {
    try {
      await navigator.share({ files: [datei] });
      return 'geteilt';
    } catch (e) {
      if (e.name === 'AbortError') return 'abgebrochen';
      if (e.name !== 'NotAllowedError') { herunterladen(datei); return 'geladen'; }
      // iOS verlangt eine frische Berührung, wenn das Erzeugen länger dauerte
      const wahl = await dialog({
        titel: 'Datei ist fertig', inhalt: [name],
        knoepfe: [{ text: 'Teilen', wert: 'ja', art: 'haupt' }, { text: 'Abbrechen', wert: null }],
      });
      if (!wahl) return 'abgebrochen';
    }
  }
}
