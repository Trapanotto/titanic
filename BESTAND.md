# Titanic im Browser · Bestandsaufnahme vom 13. Dezember 2026

Der Rundgang funktioniert am besten, wenn ein konkretes Ziel zum Erkunden anregt. Der [Weg ins Rauchzimmer der Ingenieure](https://trapanotto.github.io/titanic/?ziel=rauchzimmer-der-ingenieure) ist dafür ein guter Prüfweg. Man sieht die Sessel schon vom Bootsdeck aus, geht durch die Außentür, biegt am Teppich ab und erkennt im Zimmer dasselbe Fenster wieder. Die größten verbleibenden Schwächen auf dieser kurzen Strecke sind die Wartezeit, die schwankende Bildrate und die Frage, was es nach der Ankunft zu tun gibt.

## Leistung am Gaming-PC

Im lokalen Produktionsbuild brauchte der erste Aufruf mit frischem Browserprofil **17,9 Sekunden bis zum animierten Menü**. Vom Klick bis zum ersten beim Test erfassten Bild des Rundgangs vergingen weitere rund **4,0 Sekunden**. In den ersten vier Sekunden auf dem Bootsdeck erreichte der Rundgang mit aktivem Wegpfeil im Schnitt 28,4 Bilder/s. Das langsamste Bild brauchte 83 ms. Dieser Einzelversuch lief lokal. Ein Internetanschluss und der Cache eines wiederkehrenden Besuchers ändern die Ladezeit.

Der Build umfasst 51,3 MB Dateien. Bis zum Menü wurden lokal rund 39,4 MB an Ressourcen erfasst. Allein das HDR-Panorama belegt 20,7 MB auf der Platte. Der Fortschrittsbalken blieb in einem Schritt rund 7,7 Sekunden ohne sichtbare Änderung. Der Einstieg wartet unter anderem auf Materialdaten und vorbereitende Renderdurchläufe für Gänge, Türen und Räume in [voyage.ts](src/voyage.ts).

### Vergleich beider Grafikstufen

Die Tabelle zeigt die Bandbreite der durchschnittlichen Bilder pro Sekunde in zwei Messläufen. Die letzte Spalte nennt den jeweils längsten gemessenen Bildabstand auf „Hoch“. Die Blickpunkte waren vorgegeben, die Bewegungen von Menschen, Meer und Licht liefen weiter.

| Blickpunkt | Hoch · Bilder/s | Sparsam · Bilder/s | Langsamstes Bild auf Hoch |
| --- | ---: | ---: | ---: |
| Bootsdeck | 25–35 | 42–56 | 232 ms |
| A-Promenade | 43–44 | 69–84 | 42 ms |
| Rauchzimmer der Ingenieure | 42–46 | 75–111 | 153 ms |
| Längsgang am Rauchzimmer | 42–48 | 23–83 | 49 ms |
| Große Freitreppe | 112–125 | 140–144 | 28 ms |

**Türen verdienen eine eigene Messung.** Auf „Hoch“ dauerte der längste Bildabstand beim ersten Gang durch die Außentür im ersten Lauf 340 ms, im zweiten Lauf 28 ms. Auf „Sparsam“ waren es **4.646 ms und 2.576 ms**. Bei erneuter Annäherung auf „Sparsam“ sank der höchste Wert auf 56 bzw. 21 ms. Im zweiten Versuch stieg die Zahl der aktiven Shaderprogramme beim ersten Durchgang auf „Sparsam“ um 17. Das spricht dafür, die erstmalige Erstellung der Programme zu untersuchen. Der Zähler allein trennt Übersetzung, Texturübertragung und Szenenaufbau nicht.

Das Bootsdeck erzeugte auf „Hoch“ über alle Renderdurchläufe hinweg im Median rund 2.800 Zeichenaufrufe und 7,2 bis 7,4 Millionen Dreiecke pro Bild. An der Freitreppe waren es etwa 670 Aufrufe und 2,5 Millionen Dreiecke. Ein Bauteil kann darin mehrfach enthalten sein. Die [Fensteransichten](src/throughGlass.ts), die [Türdurchsicht](src/voyage.ts), Schatten und die [Kameraeffekte](src/lens.ts) sollten einzeln vermessen werden. Auf dem Außendeck werden bis zu sechs Fensteransichten gleichzeitig berechnet.

**Messmethode.** Windows, Edge 159 ohne sichtbares Fenster, WebGL 2 über ANGLE und Direct3D 11 auf einer RTX 3080. Die Browserfläche betrug 1.920 × 1.080 Pixel. „Sparsam“ renderte intern mit 1.612 × 907 Pixeln. Nach dem separaten Produktionsstart liefen die Szenenvergleiche auf dem lokalen Entwicklungsserver mit Testzugriff. Pro Blickpunkt wurden vier Sekunden Bildabstände über `requestAnimationFrame` aufgezeichnet. Die Tür wurde mit gedrückter Vorwärtstaste durchlaufen. Im zweiten Lauf wurden die Stufen vertauscht und für die Gehstrecke die Zeitbegrenzung des Spiels berücksichtigt. Der Test erfasst im Browser abgegebene Bilder. Er misst weder die reine GPU-Zeit noch die Anzeigelatenz des Monitors.

Für die Wiederholung nach `npm run dev` nacheinander `node tests/performance.mjs` und `node tests/performance.mjs --low-first` ohne weitere parallele Tests starten. Die Konsole zeigt die Ergebnisse. Die Einzelzeiten des jeweils letzten Laufs stehen in `qa-runs/performance.json`.

## Was beim Spielen auffällt

| Bereich | Befund | Nächster sinnvoller Schritt |
| --- | --- | --- |
| Raumlage und Geschichte | Die seitliche Tür neben dem Rauchzimmer und der Rückblick aufs Deck passen jetzt zusammen. Die [zehn Gangpläne](STATIONEN.md) haben noch lokale Anschlüsse an große Einzelszenen. Auf dem Orlop liegen bis zu 23,5 m zwischen Zugängen bzw. Gangende und Zugang. | Pro Deck eine gemeinsame maßstäbliche Zeichnung mit Spanten, Schotten und Treppenschächten hinterlegen. Die Flächen großer Säle und Technikräume dort einpassen, bevor weitere Türen verteilt werden. |
| Grafik | Sonne auf den Planken, Messing, Schatten und die Aussicht durchs Fenster geben dem Schiff Tiefe. Im Rundgang fallen die schwarzen, gerundeten Bildränder auf. In Nahsicht kehren dieselben vergoldeten Wandfelder, Buchrücken und Holzflächen oft wieder. | Die Randabdunklung unabhängig vom Objektiv regeln. Im Rauchzimmer zuerst Karten, Aschenbecher, Buchrücken, Sitzpolster und Abnutzung an Griffen individuell ausarbeiten. Die Wiedererkennbarkeit von außen und innen erhalten. |
| Menschen | Der neue Gang enthält Abrollen, Gewichtswechsel und gegenläufige Armbewegung. Auf dem Deck fehlen in längeren Beobachtungen zusammenhängende Tätigkeiten. Wiederkehrende Gesichter und gleichartige Gespräche sind schnell erkennbar. | Drei vollständige Abläufe inszenieren, etwa Platz nehmen und Zeitung lesen, einen Liegestuhl herrichten und einen Passagier zum richtigen Gang begleiten. Kontakte von Hand, Möbel und Boden aus der Nähe prüfen. |
| Interaktion | Der Spieler kann sitzen, schreiben, morsen, Türen öffnen und Gegenstände bedienen. Die Nähe zum Steward am äußersten Bildrand reicht für den Gesprächshinweis. Die Auswahl in [voyage.ts](src/voyage.ts) berücksichtigt Entfernung und einen breiten Blickwinkel. | Sichtlinie und Abstand zur Bildmitte stärker gewichten. Beim Vorbeigehen den Hinweis kurz stabil halten. Auf dem Weg zur Tür muss eindeutig sein, wem oder was die Taste R gilt. |
| Spielspaß | [Fünf Grundrollen](src/encounters.ts) und einzelne Ortsvarianten liefern Hinweise. Wer einen Ort entdeckt hat, bekommt selten einen nachvollziehbaren Anlass, dorthin zurückzukehren. | Einen freiwilligen kurzen Weg vom Schreibzimmer über das Zahlmeisterbüro zur Funkstation bauen. Die eigene Nachricht wird übernommen, hörbar gemorst und vom Funker quittiert. Freies Erkunden und der separate Kurzfilm bleiben eigenständig. |
| Orientierung | Bei der Testfahrt führte der Wegpfeil zuverlässig bis ins Rauchzimmer. Die angezeigten Meter gelten jeweils für die aktuelle Etappe. Bei „Zum Gang · 5 m“ ist für neue Spieler unklar, wie weit das eigentliche Ziel noch ist. | Etappenziel und Endziel trennen, den nächsten Abzweig auf der Minikarte markieren und am Gang die Schiffsseite und Richtung lesbar machen. |
| Bedienung und Zugänglichkeit | Mausfang, Esc, Tastatur, Kameraeinstellungen, reduzierte Bewegung und selbst ausblendende Dialogtexte sind vorhanden. Die Einstellungen gehen beim Neuladen verloren. Der Untertitel verschwindet nach einer automatischen Lesefrist. | Einstellungen und letzten Standort lokal merken. Schriftgröße und Lesedauer einstellbar machen. Einen Verlauf anbieten, ohne Bestätigung beim Ansprechen zu verlangen. |
| Ton | Schritte, Motoren, Wasser, Wind und Türen haben eigene Klangquellen. Im Menü gibt es einen gemeinsamen Tonschalter. Dieser Befund beruht auf [Tonsteuerung](src/sound.ts) und [Geräuschbibliothek](src/foley.ts). | Mit Kopfhörern die Übergänge zwischen offenem Deck, Quergang, Kabine und Maschinenraum vergleichen. Getrennte Pegel und hörbare Dämpfung durch geschlossene Türen prüfen. |
| Stabilität | 153 Tests bestehen. Der Browser hat 74 Übergänge in beiden Richtungen mit simulierten Eingaben durchlaufen. Dieser Test spart die Bildausgabe im Lauf aus. Eine separate Fahrt folgte dem sichtbaren Wegpfeil bis ins Rauchzimmer. | Vor jeder Veröffentlichung zusätzlich eine gerenderte Teststrecke und Bildvergleiche derselben Fenster, Schwellen und Schatten bei Tag und Nacht ausführen. Die [Veröffentlichung](.github/workflows/) baut gegenwärtig das Projekt ohne vorherigen Testlauf. |

## Empfohlene Reihenfolge

1. **Den ersten Rundgang flüssig machen.** Getrennte Zeitmessungen für Materialaufbau, Shader, Fenster und Schatten einbauen. Als Ziel auf diesem Rechner mit 1080p mindestens 60 Bilder/s auf dem Bootsdeck, 95 Prozent der Bilder unter 25 ms und beim ersten Durchgang keine Pause über 100 ms ansetzen. Für den lokalen Einstieg unter acht Sekunden bis zum animierten Menü und unter eine Sekunde bis zur Steuerung anstreben.
2. **Den historischen Grundriss als gemeinsame Grundlage ausbauen.** Für die Steuerbordseite zwischen Tankraum, Rauchzimmer, Gang und Außendeck einen durchgehenden Schnitt erstellen. Danach die gleiche Kontrolle vom Bootsdeck bis zur Tankdecke ausweiten. Die [dokumentierten Grenzen](QUELLEN.md) bleiben für die historische Genauigkeit entscheidend.
3. **Eine kurze Geschichte an Bord erproben.** Fünf neue Besucher ohne mündliche Hilfe ein Telegramm aufgeben lassen. Beobachten, ob sie den Einstieg erkennen, die Türen und Ziele finden und die Bestätigung verstehen. Danach fragen, an welche Person und welchen Ort sie sich erinnern. Erst anhand dieses Spiels weitere Geschichten auswählen.

Die Einschätzung des Spielspaßes ist ein Gestaltungsurteil. Eine Testgruppe, ein vollständiger akustischer Vergleich, mobile Geräte und andere Grafikkarten waren nicht Teil dieser Messung.
