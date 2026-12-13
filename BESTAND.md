# Titanic im Browser · Bestandsaufnahme vom 13. Dezember 2026

## Ruderhaus, Offiziersquartiere und Kabinen

Der [Brückenrundgang](https://trapanotto.github.io/titanic/?weg=bruecke) führt vom Manövrierrad über das [Ruderhaus](BRUECKE.md) unmittelbar ins Navigationszimmer. Die zweite Tür öffnet sich zum Gang der Offiziere. Die Schwellen werden beim Gehen in beiden Richtungen durchquert. Ein eigener direkter Durchgang zum Kartenraum fehlt weiterhin.

Vom Bootsdeck bis Orlop sind 25 weitere [Räume](STATIONEN.md) eingerichtet. Die 1.289 Einträge umfassen auch Zugänge und mehrfach genutzte Grundrisse. 1.179 Räume werden direkt im Gangmodell eingerichtet. Zu ihnen gehören 826 [Standardkabinen](KABINENDETAILS.md) der drei Klassen. Alle 377 Kabinen der dritten Klasse haben nun einen nutzbaren Spiegel. Ort und Abmessungen der einzelnen Abteile sind im Gangmodell zum Teil rekonstruiert. Eine vollständige Übereinstimmung mit der historischen Raumaufteilung ist offen.

Bei den 19 [Figurenvarianten](FIGUREN.md) folgen Kiefer, Augen, Haaransatz und Frisur jetzt enger der jeweiligen Kopfform. Die sechs Porträtvorlagen wiederholen sich weiterhin. Besonders im Profil bleiben die Übergänge zwischen Haut, Haar und Kragen erkennbar.

Die Grafik hält häufig verwendete Kabinen und Fensteransichten vor. Beim Blick von außen durch eine geschlossene Deckstür begrenzt die zweite Kamera ihr Bild auf das Bullauge. Die darunterliegende Etage wird erst mit dem Öffnen der Tür sichtbar. Die Ladephase bereitet diese Ansicht, die Lichtberechnung und die Gemälde im Treppenhaus vor.

### Messung auf der erweiterten Strecke

Gemessen vor der Korrektur der Standortanzeige auf Türschwellen. Je ein frischer Edge-Browser mit WebGL 2 auf einer GeForce RTX 3080 bei 1920 × 1080. Der [Lauftest](tests/watchWalk.mjs) folgt mit der Vorwärtstaste dem Wegpfeil über neun Stationen vom Steuerrad zur Freitreppe auf A. Beide Läufe dauerten rund 38 Sekunden. Die Messwerte sind Abstände zwischen den Animationsbildern des Browsers nach dem Einstieg. Ladezeit und Ausgabe am Monitor werden nicht erfasst.

| Modus | Bilder | Ø Bilder/s | P95 | P99 | Bis 16,67 ms | Über 50,5 ms | Längster Abstand |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maximal | 5100 | 132,6 | 13,9 ms | 14,0 ms | 99,9 % | 0 | 41,7 ms |
| Auto | 2868 | 74,5 | 20,6 ms | 25,1 ms | 76,8 % | 0 | 43,1 ms |

Im Auto-Lauf wechselte die Grafik auf die beiden niedrigeren Leistungsstufen. In einem früheren Lauf auf derselben Strecke blieb Auto auf der höchsten Stufe und erreichte 135,3 Bilder/s. Die Ursache für die Streuung ist offen. Bei der ersten Messung dieser Strecke vor dem Eingrenzen der zweiten Kamera lagen die P99-Werte bei 20,8 ms. Einzelne Bilder überschreiten weiterhin das Zeitbudget von 16,67 ms. Für die übrigen Wege über das Schiff liegt keine flächendeckende Leistungsmessung vor.

## Vor dem Einbau des Ruderhauses

Der [Brückenrundgang](https://trapanotto.github.io/titanic/?weg=bruecke) führt über neun Stationen bis auf das A-Deck. Beim damaligen Messpaar lief je ein frischer Edge-Browser mit WebGL 2 auf der GeForce RTX 3080 bei 1920 × 1080. Der Lauf beginnt am Steuerrad nach dem Laden. Der Test hält die Vorwärtstaste, richtet die Blickrichtung anhand des sichtbaren Pfeils aus und erfasst die Abstände zwischen den Animationsbildern des Browsers. Die acht Teilstrecken dauern zusammen rund 37 Sekunden. Alle Türen werden im normalen Rundgang durchquert.

| Modus | Bilder | Ø Bilder/s | P95 | P99 | Bis 16,67 ms | Über 50,5 ms | Längster Abstand |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maximal | 5051 | 135,3 | 13,8 ms | 14,0 ms | 99,7 % | 3 | 62,5 ms |
| Auto | 5149 | 137,8 | 7,1 ms | 13,9 ms | 99,8 % | 2 | 62,5 ms |

Die Automatik blieb in diesem Durchgang auf der höchsten Stufe. Auch bei diesem Ergebnis stockten einzelne Bilder beim Verlassen der Brücke, auf dem Bootsdeck und vor dem Treppenhaus. Die Werte schwankten zwischen den Entwicklungsläufen. Durchgehend 60 Bilder/s auf dem ganzen Schiff sind damit weiterhin offen. Der Test erfasst weder den Seitenaufbau noch die exakte Ausgabe am Monitor. Er lässt sich mit den [Befehlen im README](README.md) wiederholen.

Die Grafik bereitet zusätzliche Materialien, Kabinen, Fenster und Spiegel schon in der Ladephase vor. Der Blick durch eine Tür übernimmt die Tageslichtquelle des jeweiligen Zielraums. Für die Treppengeländer kann die Grafik die Eisenarbeiten einzelner Läufe hinter mehreren Absätzen auslassen. Der neue Materialaufbau für Holz, Teak und Stoffe sowie die Anpassungen der 19 Figurenvarianten werden im gesamten Rundgang verwendet. Die [Figuren](FIGUREN.md) haben weiterhin sechs Porträtvorlagen. Dieser Lauf fand vor der Erweiterung der [Raumfolge](STATIONEN.md) um das Ruderhaus statt.

## Zweite Messung mit dem erweiterten Bootsdeck

Mit **L** wählt man die Bildqualität. Die Automatik reagiert auf die tatsächlichen Bildabstände im Browser. Sie behält auch unter Last die Personen und die Umgebung bei. Bei Bedarf spart sie Rechenzeit bei der Kantenglättung, der Umgebungsverdeckung, dem Lichtschein und der Auflösung. Auf Deck darf sie ein Schattenbild für etwa 31 Millisekunden weiterverwenden. Bei einer schwingenden Tür zeichnet sie es sofort neu. In der Einstellung **Maximal** bleibt die Automatik ausgeschaltet.

Die folgenden zwei Durchläufe liefen auf dem lokalen Entwicklungsserver mit Edge 159 und einer GeForce RTX 3080 bei 1920 × 1080. Für die festen Blickpunkte wurden je vier Sekunden ausgewertet. Beim Quergang geht die Kamera jeweils vom Bootsdeck durch dieselbe Tür. Die Spalten mit P95 zeigen den Bildabstand, den 95 Prozent der Bilder einhalten.

| Blickpunkt | Auto · Bilder/s | Auto · P95 in ms | Maximal · Bilder/s | Maximal · P95 in ms |
| --- | ---: | ---: | ---: | ---: |
| Bootsdeck | 121,5 | 13,9 | 67,8 | 20,9 |
| Quergang, erstes Mal | 114,6 | 14,0 | 101,0 | 20,8 |
| Quergang, zweites Mal | 115,7 | 14,0 | 110,1 | 20,8 |
| Rauchzimmer der Ingenieure | 90,3 | 20,8 | 137,0 | 7,1 |
| Längsgang | 144,0 | 7,0 | 143,3 | 7,0 |
| Große Freitreppe | 139,0 | 7,1 | 143,0 | 7,0 |
| A-Promenade | 86,4 | 14,0 | 109,1 | 13,9 |

**Die 60 Bilder pro Sekunde sind ein Ziel.** Bereits ein Bildabstand über 16,7 ms verfehlt es. Beim ersten Türdurchgang waren es in der Spitze 62,4 ms mit Automatik und 97,1 ms bei maximaler Qualität. Die Rechnerlast schwankte zwischen den Messungen. In einem früheren Durchlauf vor der Vereinfachung kleiner Deckbeschläge lag das Bootsdeck mit Automatik bei 45,2 Bildern/s. Die getrennten Läufe erlauben keinen direkten Rückschluss auf den Geschwindigkeitsgewinn durch eine einzelne Änderung. Der Median der Dreieckszahl am Startpunkt sank von 2,93 auf 2,23 Millionen pro Bild.

Die entfernten Kostüme im Gang und die Lichtstrahlen werden schon beim Laden vorbereitet. Beim ersten Blick durch die Tür hatten allein zwei bis dahin ungenutzte Programme für die Kleidung in einem Profiling-Lauf rund 480 ms beansprucht. Zum Nachmessen auf dem laufenden Entwicklungsserver dienen `node tests/performance.mjs --only-high` und `node tests/performance.mjs --only-high --max`. Jeder Aufruf überschreibt `qa-runs/performance.json`. Die Datei enthält auch die einzelnen Bildabstände und die Zahl der Bilder in jeder Qualitätsstufe.

Die [Figuren](FIGUREN.md) haben bewegliche Augen und Lider, eine feinere Mundbewegung und neue Haar- und Stoffdetails. Sechs Grundporträts bleiben in 19 Varianten erkennbar. Die [Raumfolge](STATIONEN.md) beschreibt die Quellen für die Offiziersquartiere, den Kabinendienst sowie die Kühl- und Frachträume. Der [Kartenraum](https://trapanotto.github.io/titanic/?raum=kartenraum) und das [Privatbad des Kapitäns](https://trapanotto.github.io/titanic/?raum=privatbaddeskapitaens) haben direkte Einstiege.

### Wasserspiegelung im Film

Bei der Totalen ab Sekunde 21 zeichnet die Kamera fast das ganze Schiff. Die zweite Kamera für die Wasseroberfläche berechnete selbst die kleinen Vorhangringe und die Körper der einzelnen Personen. Im Vergleich bei Sekunde 22 ergaben sich in einem Test mit vollständiger Spiegelung 26–27 Bilder/s und ohne Berechnung der Spiegelung 58 Bilder/s.

Im Film behalten **Auto** und **Sparsam** die dynamische Spiegelung von Schiff und Lichtern bei. Feine Beschläge und die Reisenden an Deck entfallen im Spiegelbild. In den weiten Aufnahmen zeichnet die Filmkamera die Reisenden gemeinsam als bewegte 3D-Silhouetten. Die Nahaufnahmen, der Rundgang und die Einstellung **Maximal** verwenden weiterhin die einzelnen Figurenmodelle. Die [Prüfung der Kameraebenen](tests/frameBudget.test.mjs) kontrolliert auch die Rückkehr zum Rundgang.

## Erste Umsetzung und Nachmessung

Der [Weg des Telegramms](https://trapanotto.github.io/titanic/?raum=schreibzimmer&blick=sekretaer) führt vom Schreibzimmer auf A zum Zahlmeister auf C und weiter zum Funker auf dem Bootsdeck. Beim ersten gerenderten Test versperrte der Steward den Weg zwischen Sessel und Tisch. Nach dem Versetzen seiner Laufstrecke erreichte der Test beide Stationen zu Fuß. Er folgte dem sichtbaren Pfeil, richtete am Ziel die Kamera auf den Schalter bzw. die Taste und prüfte die Quittung für „GRUESSE“. Mit **G** kann man die Etappe erneut ansehen oder direkt zum Ziel wechseln.

Auf dem Bootsdeck und der A-Promenade liest jeweils ein Reisender Zeitung und reagiert auf den Besucher. Andere Passagiere gestikulieren beim Gespräch. Das Rauchzimmer hat einzelne Buchrücken, Spielkarten, Aschenbecher und Gebrauchsspuren an den Sesseln bekommen. Die [gemeinsame Zeichnung](STATIONEN.svg) zeigt die Türfolge auf Steuerbord und den Längsschnitt aller zehn Ebenen. Die sieben Zugänge der Freitreppe liegen nun auf einer Achse. Große Räume haben weiterhin eigene lokale Grundrisse. Die [Dokumentation der Raumlage](STATIONEN.md) beschreibt die Grenzen der Zuordnung.

Die Kamera berechnet die Gegenseite jeder sichtbaren Öffnung für den benötigten Bildausschnitt. Der Rundgang beschränkt die Rumpfgeometrie auf die sichtbaren Bereiche. Auf den oberen Decks wird die verdeckte Spiegelung des Rumpfs im Wasser eingespart. Für die Türen werden Shader beider Grafikstufen vorbereitet. Das Bedienmenü **L** bietet getrennte Einstellungen für Randabdunklung, Ton und Gesprächstexte. **J** öffnet den Gesprächsverlauf. Einstellungen und letzter begehbarer Standort bleiben lokal erhalten.

| Messung unter Windows mit Edge und RTX 3080 | Vorher | Nachher |
| --- | ---: | ---: |
| Produktionsbuild, lokaler Start bis zur Menüanimation | 17,9 s | 5,2–5,5 s |
| Klick bis zum ersten erfassten Bild | 4,0 s | 1,36–1,37 s |
| Erste vier Sekunden mit Wegpfeil, 1080p | 28,4 Bilder/s | 49,4–64,0 Bilder/s |
| Bootsdeck, Zeichenaufrufe pro Bild auf Hoch, Median | rund 2.800 | rund 1.600 |
| Bootsdeck, Dreiecke pro Bild auf Hoch, Median | 7,2–7,4 Mio. | 3,68 Mio. |
| Erster Türdurchgang, längster Bildabstand je Lauf auf Hoch | 28–340 ms | 49–132 ms |
| Erster Türdurchgang, längster Bildabstand je Lauf auf Sparsam | 2.576–4.646 ms | 21–111 ms |

Die beiden neuen Startmessungen erfolgten mit frischen Browserprofilen, die zweite mit der ergänzten Beschriftung der Minikarte. Der lokale Start benötigte weiterhin rund 39,4 MB an Ressourcen. Die [Startmessung](tests/startup.mjs) läuft nach `npm run build` mit `node tests/startup.mjs`. Die übrigen Werte stammen aus zwei Läufen auf dem Entwicklungsserver in umgekehrter Reihenfolge der Grafikstufen. Die folgenden Werte sind die jeweiligen Durchschnittswerte pro Blickpunkt.

| Blickpunkt | Hoch · Bilder/s | Sparsam · Bilder/s |
| --- | ---: | ---: |
| Bootsdeck | 28–44 | 89–90 |
| A-Promenade | 67–88 | 125–133 |
| Rauchzimmer der Ingenieure | 41–46 | 45–115 |
| Längsgang am Rauchzimmer | 40–41 | 59 |
| Große Freitreppe | 96–141 | 142 |

Die Bildrate schwankt. Im langsameren Decktest auf Hoch lagen 95 Prozent der Bildabstände bei höchstens 62,5 ms, im schnelleren bei 34,8 ms. Der wiederholte Türdurchgang auf Sparsam erreichte einmal 208 ms. Durchgehend 60 Bilder/s, ein Einstieg unter einer Sekunde nach dem Klick und Türdurchgänge durchweg unter 100 ms bleiben offen. Für die Beurteilung des Spielspaßes fehlen weiterhin Tests mit neuen Besuchern.

## Ausgangsbefund vor diesen Änderungen

Die folgenden Messungen und Empfehlungen beziehen sich auf [528ae86](https://github.com/Trapanotto/titanic/commit/528ae86e2a0d563e43f7fdb071edf166d207f06d).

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
