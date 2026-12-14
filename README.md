# Omnibusbetrieb Westhoff – OMSI 2

Eine deutschsprachige, responsive Website mit Startseite, Neuigkeiten, Fuhrpark, Aufträgen und geschütztem Verwaltungsbereich. Die Inhalte kommen aus Baserow, GitHub verwaltet den Code, Vercel hostet Website und API. Kein Framework, keine externen npm-Abhängigkeiten.

## 1. Vorschau

Entpacke das ZIP. Öffne `public/index.html` im Browser für die lokale Demo. Alle dort gezeigten Fahrzeuge, Aufträge und Meldungen sind ausdrücklich Beispieldaten. Alternativ mit Node.js 22:

```sh
npm run dev
```

Öffne http://localhost:3000. Die lokale API liefert ohne Konfiguration automatisch Demo-Daten. Tests: `npm test`.

## 2. Baserow einrichten

1. Melde dich auf https://baserow.io/ an und erstelle eine Datenbank `Omnibusbetrieb Westhoff`.
2. Erstelle darin die drei Tabellen unten. Feldnamen **exakt** übernehmen (inklusive Groß-/Kleinschreibung und Umlaut). Die erste Spalte ist jeweils das primäre Feld. Lösche überflüssige automatisch angelegte Felder.
3. Die CSV-Dateien im Ordner `baserow/` enthalten optionale Beispielzeilen. Du kannst sie zum Anlegen der Tabellen importieren; kontrolliere danach die Feldtypen, besonders `Veröffentlicht` (Checkbox, nicht Text). Lösche die Beispiele oder ersetze sie durch deine eigenen Inhalte.
4. Notiere die numerische Tabellen-ID jeder Tabelle (z. B. aus der automatisch erzeugten API-Dokumentation unter https://baserow.io/api-docs). Erstelle in den Kontoeinstellungen unter Database tokens einen Datenbank-Token, der ausschließlich **Read**-Zugriff auf diese drei Tabellen hat. Kein Erstellen, Ändern oder Löschen erlauben. Lege zusätzlich einen separaten Datenbank-Token für die Verwaltung an, mit Create, Read, Update und Delete ausschließlich für diese drei Tabellen (`BASEROW_ADMIN_API_TOKEN`).
5. Setze bei Einträgen, die öffentlich auf der Website erscheinen sollen, `Veröffentlicht` auf angehakt. Nicht veröffentlichte Einträge werden serverseitig ausgeschlossen. Bei Bildern kannst du eine öffentlich erreichbare HTTPS-Bild-URL verwenden. Verwende nur Bilder, für die du die nötigen Rechte besitzt.

### Tabelle Neuigkeiten

| Feldname | Typ |
|---|---|
| Titel | Einzeiliger Text (primär) |
| Kategorie | Einzeiliger Text |
| Datum | Datum (ohne Uhrzeit) |
| Kurztext | Langer Text |
| Inhalt | Langer Text |
| Bild | URL (optional) |
| Veröffentlicht | Checkbox |

### Tabelle Fuhrpark

| Feldname | Typ |
|---|---|
| Wagennummer | Einzeiliger Text (primär) |
| Hersteller | Einzeiliger Text |
| Modell | Einzeiliger Text |
| Fahrzeugtyp | Einzeiliger Text |
| Kennzeichen | Einzeiliger Text |
| Baujahr | Zahl ohne Dezimalstellen |
| Status | Einzeiliger Text |
| Beschreibung | Langer Text |
| Bild | URL (optional) |
| Veröffentlicht | Checkbox |

Füge außerdem folgende Felder zur Tabelle Fuhrpark hinzu (auch bei bestehenden Installationen):

| Feldname | Typ |
|---|---|
| ÜbergebenAn | Einzeiliger Text |
| Übergabedatum | Datum (ohne Uhrzeit) |

Empfohlene Statuswerte: `Im Einsatz`, `Verfügbar`, `Werkstatt`, `Ausgemustert`, `Übergeben` (nur über die Übergabefunktion setzen).

### Tabelle Aufträge

| Feldname | Typ |
|---|---|
| Auftraggeber | Einzeiliger Text (primär) |
| Auftrag | Einzeiliger Text |
| Karte | Einzeiliger Text |
| Linien | Einzeiliger Text |
| Status | Einzeiliger Text |
| Beginn | Datum (ohne Uhrzeit) |
| Beschreibung | Langer Text |
| Veröffentlicht | Checkbox |

Empfohlene Statuswerte: `Aktiv`, `Geplant`, `Pausiert`, `Abgeschlossen`. Die Startseiten-Statistik zählt nur `Aktiv` als laufenden Auftrag.

## 3. GitHub einrichten

1. Erstelle auf https://github.com/new ein neues Repository, z. B. `omnibusbetrieb-westhoff`. Privat oder öffentlich ist möglich. Für GitHub-Upload per Browser: alle Dateien und Ordner aus dem entpackten Projekt hochladen, nicht das ZIP und nicht einen zusätzlichen übergeordneten Ordner. Achte auch auf `.gitignore`.
2. Alternativ per Git (im Projektordner):

```sh
git init
git add .
git commit -m "Westhoff Website"
git branch -M main
git remote add origin https://github.com/DEIN-NAME/omnibusbetrieb-westhoff.git
git push -u origin main
```

**Niemals den Baserow-Token auf GitHub hochladen.** `.env.local` ist in `.gitignore` ausgeschlossen. In `.env.example` stehen nur leere Platzhalter.

## 4. Vercel verbinden

1. Melde dich auf https://vercel.com/ mit GitHub an. Wähle Add New → Project und importiere dein Repository.
2. Framework Preset: Other. Root Directory: Projektwurzel mit `vercel.json`. Output Directory: `public`. Es ist kein Build-Befehl nötig. Node.js-Version: 22.x. Die Konfigurationsdatei gibt die wichtigsten Einstellungen vor.
3. Unter Environment Variables (beim Import oder später unter Settings) setze für Production und gewünschte Preview-Umgebungen:

| Variable | Wert |
|---|---|
| `BASEROW_API_TOKEN` | Dein eigener Read-only-Datenbank-Token (geheim) |
| `BASEROW_ADMIN_API_TOKEN` | Separater CRUD-Datenbank-Token (geheim) |
| `WESTHOFF_ADMIN_USER` | Benutzername, z. B. admin |
| `WESTHOFF_ADMIN_PASSWORD_HASH` | Ausgabe von `npm run admin:setup` (geheim) |
| `WESTHOFF_SESSION_SECRET` | Ausgabe von `npm run admin:setup` (geheim) |
| `BASEROW_NEWS_TABLE_ID` | ID der Tabelle Neuigkeiten |
| `BASEROW_FLEET_TABLE_ID` | ID der Tabelle Fuhrpark |
| `BASEROW_JOBS_TABLE_ID` | ID der Tabelle Aufträge |
| `BASEROW_URL` | `https://api.baserow.io` (optional, Standard) |
| `WESTHOFF_DEMO` | `false` (optional, Standard) |

4. Deploy. Falls die Variablen nachträglich eingetragen wurden, löse ein neues Deployment aus. Deine Vercel-URL erscheint im Dashboard. Prüfe dort Startseite, Fuhrpark, Aufträge und Neuigkeiten. Unter `/api/content` kannst du prüfen, ob `mode: live` und die erwarteten öffentlichen Einträge zurückkommen.
5. Nur für eine bewusst aktivierte Online-Demo: Setze `WESTHOFF_DEMO=true` und lasse die vier Baserow-Pflichtvariablen weg. Bei einer teilweise oder falsch konfigurierten Live-Installation zeigt die Website einen Fehler statt falscher Beispieldaten.

## 5. Login und Verwaltung einrichten

Im Projektordner mit Node.js 22:

```sh
npm run admin:setup
```

Das Skript erzeugt ein zufälliges starkes Passwort, einen gesalzenen scrypt-Passworthash und einen zufälligen Sitzungsschlüssel. Bewahre das Passwort in einem Passwortmanager auf. Kopiere die drei `WESTHOFF_...`-Variablen nach Vercel (nicht den Klartext des Passworts); für lokale Tests in `.env.local` eintragen und `WESTHOFF_LOCAL_HTTP=true` setzen. Auch die Baserow-Variablen eintragen. Das Projekt verwendet ein einzelnes Administratorkonto, keine Registrierung. Bei Passwortwechsel das Skript erneut ausführen und die Werte ersetzen; dadurch werden vorhandene Sitzungen ungültig. Login über den Button oben auf der Website. Ohne Konfiguration wird kein Standardpasswort akzeptiert.

- Fuhrpark: Fahrzeuge hinzufügen, bearbeiten, suchen, veröffentlichen, löschen oder übergeben.
- Neuigkeiten und Aufträge: hinzufügen, bearbeiten, veröffentlichen oder löschen. Nicht veröffentlichte Einträge bleiben Entwürfe.
- Fahrzeugübergabe: Empfängerbetrieb eingeben. Ein PATCH setzt Status `Übergeben`, Empfänger, Datum (Berlin) und `Veröffentlicht=false`. Das Fahrzeug bleibt in Baserow und im internen Archiv, ist öffentlich nicht mehr sichtbar und kann im Adminbereich nicht erneut bearbeitet/gelöscht/übergeben werden. Ein berechtigter Baserow-Administrator kann das Archiv bei Bedarf direkt korrigieren. Dies ist eine interne Dokumentation, keine automatische Übertragung in die Datenbank eines fremden Betriebs.
- Bildfelder erwarten öffentliche HTTPS-Bild-URLs. Datei-Upload ist nicht Bestandteil dieser Version.
- Die öffentliche API wird nicht gecacht; beim erneuten Laden sind Änderungen sichtbar.

### Upgrade von Version 1

1. Projektdateien im bestehenden GitHub-Repository ersetzen/ergänzen. Bestehende Baserow-Daten nicht neu importieren.
2. Die zwei Übergabefelder im Fuhrpark ergänzen. Status, Fahrzeugtyp und Kategorie sollten Textfelder sein; bei Einfachauswahl müssen die entsprechenden Auswahlwerte vorhanden sein. Bildfelder für die Bearbeitung über den Adminbereich als URL-Felder anlegen (bestehende Datei-URLs zuvor sichern/übertragen). Alle weiteren Feldtypen mit Abschnitt 2 abgleichen.
3. Schreib-Token und die drei Login-Variablen hinzufügen, anschließend neu deployen. Bestehende Read-only-Variablen bleiben erhalten.

### Sicherheit vor Veröffentlichung

Das Passwort wird serverseitig geprüft; die Sitzung ist signiert und läuft nach acht Stunden ab. Der Cookie ist HttpOnly, SameSite=Strict und online Secure. Schreibzugriffe erfordern eine gültige Sitzung und einen gleichursprünglichen JSON-Aufruf mit eigenem Header. API-Antworten werden nicht gecacht. Abmeldung löscht den Browser-Cookie; bereits entwendete Sitzungstoken bleiben bis Ablauf oder Schlüsselwechsel gültig. Das eingebaute Login-Limit gilt nur pro laufender Serverinstanz und ersetzt keinen verteilten Brute-Force-Schutz. Richte vor öffentlichem Betrieb in Vercel Firewall ein Rate Limit für POST-Anfragen an `/api/admin` ein (z. B. 60 Anfragen pro Minute pro IP, abhängig von den verfügbaren Tarif-Funktionen; bei Bedarf externe Zugangssicherung). Nutze ein starkes zufälliges Passwort und HTTPS. Keine Zugangsdaten in GitHub oder Browsercode veröffentlichen. Die Verwaltung ist für einen einzelnen Betrieb mit einem Administrator vorgesehen; keine verteilten Transaktionen oder Mandantentrennung. Bei parallelen Änderungen desselben Datensatzes gilt der letzte Schreibzugriff.

## Hinweise

- Die Website ist öffentlich und nur für virtuelle OMSI-2-Inhalte gedacht. Nicht für vertrauliche Vertragsdaten oder personenbezogene Daten verwenden. Bilder von externen Hosts werden vom Browser geladen; auch bei einer späteren Abwahl können bereits veröffentlichte Inhalte noch kurz gecacht sein.
- Das eigene Logo, die Farben und die Busillustration sind Designvorschläge, keine offiziellen Firmenmerkmale. Die Grafik stellt kein konkretes Fahrzeugmodell dar. Eigene Screenshots lassen sich über die Bildfelder ergänzen.
- Vor öffentlicher Veröffentlichung solltest du prüfen, welche Anbieterkennzeichnung/Datenschutzhinweise für dein Projekt erforderlich sind und die entsprechenden Texte mit deinen tatsächlichen Angaben ergänzen. Es wurden bewusst keine erfundenen Kontaktdaten eingesetzt. Prüfe auch die für deine Nutzung passenden Hosting-Konditionen.
- Live-Deployment und Zugriff auf deine Baserow-Daten können erst mit deinen Konten getestet werden. Die lokalen Tests verwenden simulierte Baserow-Antworten.

## Offizielle Hilfe

- https://baserow.io/user-docs/database-api
- https://baserow.io/user-docs/personal-api-tokens
- https://vercel.com/docs/git/vercel-for-github
- https://vercel.com/docs/environment-variables
- https://vercel.com/docs/functions/runtimes/node-js
