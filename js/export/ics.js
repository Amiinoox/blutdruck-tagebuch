// Tägliche Kalendertermine mit Alarm. Die Zeiten sind "schwebend" (ohne
// Zeitzone): 07:00 bleibt 07:00, auch nach der Zeitumstellung.

const utcStempel = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function falten(zeile) {
  // RFC 5545: höchstens 75 Byte je Zeile, Umlaute nicht zerschneiden
  const teile = [];
  let aktuell = '';
  let bytes = 0;
  for (const z of zeile) {
    const b = new TextEncoder().encode(z).length;
    if (bytes + b > 74) { teile.push(aktuell); aktuell = ''; bytes = 0; }
    aktuell += z;
    bytes += b;
  }
  teile.push(aktuell);
  return teile.join('\r\n ');
}

export function erzeugeIcs({ morgens, abends }, startTag, jetzt = new Date()) {
  const termin = (kennung, titel, uhrzeit) => {
    const start = `${startTag.replaceAll('-', '')}T${uhrzeit.replace(':', '')}00`;
    return [
      'BEGIN:VEVENT',
      `UID:${kennung}-erinnerung@blutdruck-tagebuch.local`,
      `DTSTAMP:${utcStempel(jetzt)}`,
      `DTSTART:${start}`,
      'DURATION:PT10M',
      'RRULE:FREQ=DAILY',
      `SUMMARY:${titel}`,
      'DESCRIPTION:Kurz hinsetzen\\, 5 Minuten ruhen und dann messen.',
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${titel}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    ];
  };
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Blutdruck-Tagebuch//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...termin('morgens', 'Blutdruck messen (morgens)', morgens),
    ...termin('abends', 'Blutdruck messen (abends)', abends),
    'END:VCALENDAR',
  ].map(falten).join('\r\n') + '\r\n';
}
