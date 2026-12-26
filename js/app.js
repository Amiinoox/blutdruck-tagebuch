import { h, symbol, meldung } from './ui.js';
import { lade, beiAenderung, neuZeichnen } from './zustand.js';
import { tagVon } from './logik/datum.js';
import { heute } from './ansichten/heute.js';
import { verlauf } from './ansichten/verlauf.js';
import { belohnung } from './ansichten/belohnung.js';
import { bericht } from './ansichten/bericht.js';
import { mehr } from './ansichten/mehr.js';
import { notfallMenue } from './ansichten/notfall.js';

const ANSICHTEN = {
  heute: ['Heute', heute], verlauf: ['Verlauf', verlauf], belohnung: ['Belohnung', belohnung],
  bericht: ['Bericht', bericht], mehr: ['Mehr', mehr],
};
const inhalt = document.getElementById('inhalt');
const leiste = document.getElementById('leiste');
let aktuell = 'heute';
let gezeichneterTag = null;

const tasten = Object.entries(ANSICHTEN).map(([id, [name]]) => h('button', {
  type: 'button', 'data-ansicht': id, onclick: () => { aktuell = id; zeichne(); scrollTo(0, 0); },
}, symbol(id), h('span', {}, name)));
leiste.append(...tasten);
document.getElementById('notfall').append(symbol('telefon'), 'Notfall');
document.getElementById('notfall').addEventListener('click', notfallMenue);

function zeichne() {
  gezeichneterTag = tagVon();
  inhalt.replaceChildren(...[ANSICHTEN[aktuell][1]()].flat(Infinity).filter(Boolean));
  for (const t of tasten) {
    if (t.dataset.ansicht === aktuell) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  }
}
beiAenderung(zeichne);

// Tageswechsel: beim Zurückkehren und jede halbe Minute prüfen
const pruefeTag = () => { if (!document.hidden && gezeichneterTag && gezeichneterTag !== tagVon()) neuZeichnen(); };
document.addEventListener('visibilitychange', pruefeTag);
setInterval(pruefeTag, 30000);

let breite = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== breite && aktuell === 'verlauf') zeichne();
  breite = innerWidth;
});

try {
  await lade();
  zeichne();
} catch (e) {
  console.error(e);
  inhalt.replaceChildren(h('h1', {}, 'Das Tagebuch lässt sich gerade nicht öffnen'),
    h('p', {}, 'Bitte die App ganz schließen und neu öffnen. Im privaten Modus von Safari kann nichts gespeichert werden.'));
}

if ('serviceWorker' in navigator) {
  const hatteSteuerung = !!navigator.serviceWorker.controller;
  let laedtNeu = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hatteSteuerung && !laedtNeu) { laedtNeu = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    const anbieten = (w) => meldung('Eine neue Version ist da.', { text: 'Aktualisieren', tun: () => w.postMessage('aktivieren') });
    if (r.waiting && r.active) anbieten(r.waiting);
    r.addEventListener('updatefound', () => {
      const w = r.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && r.active) anbieten(w); });
    });
  }).catch((e) => console.error('Offline-Betrieb nicht verfügbar', e));
}
