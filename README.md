# Satzlabor

Rechtschreibung, Kommas und Satzglieder am eigenen Text, direkt im Browser.
Alles läuft auf dem eigenen Gerät: kein Server, keine Anmeldung, der Text verlässt den Rechner nicht.

- **Seite:** https://satzlabor.praktisch-digital.de
- **Moodle (SCORM):** https://satzlabor.praktisch-digital.de/moodle/
- **Fassung in diesem Repo:** 0.6.56

## Aufbau

| Ordner / Datei | Inhalt |
|---|---|
| `index.html` | die ganze Seite |
| `kmk/`, `trf/`, `rs-modell/` | Sprachmodelle (ONNX, gzip-gepackt); `mlm-int8.onnx` liegt in zwei Stücken (`.teil1.gz`, `.teil2.gz`) |
| `u993-entpacken.js` | Entpacken der Modelle im Hintergrund |
| `sw.js` | Start ohne Netz |
| `ort/` | ONNX Runtime Web |
| `spacy-modell.*`, `nachschlag-db.js`, `rechtschreibung.js` | Gegenprobe, Nachschlagen, Rechtschreibung |
| `module/saetze-verbinden/` | Übung „Sätze verbinden“ |
| `lizenzen/` | Lizenztexte der Bausteine Dritter |
| `werkzeug/` | Stücke für Dateien über 100 MB, Prüfung vor jedem Hochladen |

Lokal starten: Ordner mit einem kleinen Webserver öffnen, z. B. `python3 -m http.server`, dann http://localhost:8000.

## Lizenz

© 2026 Frank Ehspanner. CC BY-NC-SA 4.0, Bausteine Dritter mit eigener Lizenz: [LIZENZ.md](LIZENZ.md) und `lizenzen/`.
