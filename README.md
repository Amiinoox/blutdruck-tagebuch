# Blutdruck-Tagebuch

Eine kleine Web-App (PWA) für das iPhone: morgens und abends Blutdruck und Puls messen, festhalten und als Bericht mit in die Arztpraxis nehmen. Deutsch, offline nutzbar, ohne Konto, ohne Server, ohne Tracking.

**Alle Messwerte bleiben auf dem Gerät.** In diesem Repository liegt nur der Programmcode. Bitte niemals Sicherungen, Berichte oder Namen hier ablegen. Die Exportdateien der App sind in `.gitignore` ausgeschlossen.

Die App stellt keine Diagnosen und gibt keine Empfehlungen zu Medikamenten. Sie ersetzt keine ärztliche Beratung.

## Auf GitHub Pages veröffentlichen

1. Auf github.com ein neues, leeres Repository anlegen, zum Beispiel `blutdruck-tagebuch`. Im kostenlosen Tarif muss es öffentlich sein.
2. Den Inhalt dieses Ordners in den Branch `main` hochladen. `index.html` muss ganz oben liegen.
3. Im Repository **Settings → Pages** öffnen.
4. Unter **Build and deployment** bei **Source** „Deploy from a branch“ wählen, darunter `main` und `/ (root)`, dann **Save**.
5. Nach ein bis zwei Minuten steht oben auf der Seite die Adresse: `https://<benutzername>.github.io/blutdruck-tagebuch/`

## Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen.
2. Auf **Teilen** tippen (Quadrat mit Pfeil nach oben).
3. **Zum Home-Bildschirm** wählen und **Hinzufügen** antippen. Falls „Als Web-App öffnen“ angeboten wird: eingeschaltet lassen.
4. Die App über das neue Symbol öffnen und **erst jetzt** Werte eintragen. Die installierte App hat einen eigenen Speicher, getrennt von Safari.
5. Einmal im Flugmodus öffnen. Startet sie, ist sie offline bereit.

## Sicherung

Wird das App-Symbol gelöscht, sind auch die Werte weg. Unter **Mehr → Sicherung** lässt sich eine Datei erstellen, am besten in „Dateien“ ablegen. Die App erinnert alle 30 Tage daran. Die Datei enthält Gesundheitsdaten und ist nicht verschlüsselt.

Beim Einspielen führt „Zusammenführen“ beide Stände zusammen. Bei gleichen Einträgen gewinnt die jüngere Änderung.

## Erinnerung

Unter **Mehr → Erinnerung** die Zeiten einstellen und die Kalenderdatei erstellen. Sie enthält zwei tägliche Termine mit Alarm. Ändern sich die Zeiten, zuerst die alten Termine im Kalender löschen.

## Regeln für Punkte und Serie

- 10 Punkte je Messzeit, 5 Bonuspunkte für morgens und abends, höchstens 25 am Tag. Die Höhe der Werte spielt keine Rolle.
- Der Tag wechselt um Mitternacht. Eine kurz vorher begonnene Messung zählt noch zum alten Tag, wenn sie innerhalb einer Stunde gespeichert wird.
- Nachträge für frühere Tage stehen in Verlauf und Bericht, zählen aber nicht für Punkte, Serie und Abzeichen.
- Die Serie zählt Tage mit mindestens einer Messung. Je Kalenderwoche (Montag bis Sonntag) überbrückt ein Joker einen verpassten Tag. Der Joker-Tag selbst zählt nicht mit.
- Die Pflanze wächst bei 0, 50, 200, 500, 1000 und 2000 Punkten. Eine erreichte Stufe bleibt.
- Punkte, Serie und Abzeichen werden immer aus den Messungen berechnet und nie als Zählerstand gespeichert.

## Hinweis bei sehr hohen Werten

Er erscheint, sobald ein Einzelwert oben 180 oder unten 110 erreicht. Mit dem Schalter „Schwanger“ (**Mehr → Zielwerte**) gilt 160/110, und als Anlaufstelle wird die Geburtsklinik genannt. Texte und Grenzen stehen in `js/ansichten/notfall.js` und `js/logik/werte.js`.

## Entwicklung

Kein Build-Schritt, keine Pakete. Node.js wird nur für Tests und den lokalen Webserver gebraucht.

```
node --test                  # automatische Tests
node werkzeuge/server.mjs    # App unter http://localhost:8123/blutdruck-tagebuch/
```

**Nach jeder Änderung `VERSION` in `sw.js` erhöhen**, sonst bleibt auf dem iPhone die alte Fassung. Neue Dateien dort auch in die Liste eintragen, ein Test prüft das. Beim nächsten Öffnen bietet die App dann „Aktualisieren“ an. Die Messwerte bleiben erhalten.

| Ordner | Inhalt |
|---|---|
| `js/logik/` | Rechenlogik ohne Oberfläche: Datum, Werte, Punkte, Serie, Abzeichen |
| `js/export/` | PDF, CSV, Kalender, Sicherung, Teilen |
| `js/ansichten/` | Bildschirme der App |
| `lib/` | jsPDF 4.2.1 (MIT-Lizenz), lokal abgelegt |
| `tests/` | automatische Tests |
