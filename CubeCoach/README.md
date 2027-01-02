# CubeCoach · Version 15

Quellcode von [niclasedge.github.io/cube](https://niclasedge.github.io/cube/).

## Lokal starten

1. Entpacke das ZIP und öffne den Ordner **CubeCoach** in deinem Editor.
2. Öffne ein Terminal in diesem Ordner. Falls nötig, installiere [Node.js](https://nodejs.org/). Getestet mit Node.js 24.
3. Starte die App mit `npm start` oder `node start.cjs`. Es sind keine zusätzlichen Pakete nötig.
4. Öffne [http://127.0.0.1:8080](http://127.0.0.1:8080) im Browser. Unter **Profil** kannst du mit dem Demowürfel üben.
5. Speichere Änderungen im Ordner **dist** und lade die Seite neu. Mit Strg+C beendest du den Server.

Alternativ funktioniert mit Python 3 der Befehl `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`. Öffne die App über die lokale Adresse, damit die Web Worker für die Lösungsberechnung geladen werden können.

## Wo ändere ich was?

Die Dateien in **dist** sind die direkt bearbeitbaren Quelldateien. Es gibt keinen Build-Schritt.

| Datei in dist | Aufgabe |
| --- | --- |
| index.html | Hauptansicht und Reihenfolge der Skripte |
| mobile.js | Navigation, Zugfolge, Wiedergabe und Hilfen |
| tutor.js | 3D-Projektion, Abbildungen der Steine, Erklärungen und Bewegungen |
| three.js | Würfelstand, Farbeingabe, Lernablauf, lokale Speicherung und Punkte |
| flat.js | Flache Ansicht: eine Seite von vorne, Nachbarseiten als Streifen |
| spin.js | Ganzen Würfel drehen: Ansichten, Einrasten, Umrechnung der Züge |
| knob.js | Kleiner Würfel zum Drehen: Ziehen, Tippen, Pfeiltasten und Einrasten |
| levels.js | Die neun Level der Anleitung: Fälle, Haltungen, Erklärungen und die Lösung mit den Griffen aus dem Video |
| course.js | Zusatzkurse: Fälle, Zugfolgen, Zielprüfung und Zuordnung von Wischen zu Zügen |
| practice.js | Kursübersicht und Üben am drehbaren Würfel |
| vision.js | Erkennung der Eckpunkte und Stickerfarben |
| solver.js, partial.js | Drehungen, Lernphasen und Planung bei unvollständigen Würfeldaten |
| fast.js, partial-worker.js | Schnelllösung und Hintergrundberechnung |
| proof.js | Foto-Check und Bewertung des Fortschritts |
| style.css, three.css, mobile.css, focus.css, course.css | Gestaltung in Ladereihenfolge, zuletzt die mobilen Anpassungen |
| full.html, app.js, worker.js | Weitere Ansicht mit ausführlicher Anleitung |
| manifest.webmanifest, icon-*.png | Startbildschirm und App-Symbole |

## Testen und veröffentlichen

Mit `npm test` im Projektordner laufen die sieben enthaltenen Testskripte. Ein einzelner Test lässt sich beispielsweise mit `node tests/tutor.cjs` starten.

Für Webhosting veröffentlichst du den Inhalt von **dist** mit **index.html** als Startseite. In einem Hosting-Dienst mit Einstellung für das Ausgabeverzeichnis wählst du **dist**. Die Entwicklungshilfen und Tests bleiben außerhalb des öffentlichen Ordners. Der mitgelieferte Server ist nur für lokale Entwicklung vorgesehen.

## Was wird übertragen?

Die App speichert Würfelstand, XP und Kursfortschritt lokal im Browser. Ein anderer Host beginnt daher mit eigenem Speicher. Persönliche Fotos, Spielstände, Git-Verlauf, Zugangsdaten und die Bindung an das ursprüngliche Hosting sind im Export nicht enthalten. Die Kindersicherung der Schnelllösung ist eine lokale PIN-Abfrage in **three.js**. Die App verlinkt auf die [Videoanleitung](https://youtu.be/HYyrneUsJ88). Das Video ist nicht Teil des Archivs.
