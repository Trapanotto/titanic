# Navigationsbrücke

Die lokale Szene umfasst die Kommandobrücke auf dem Bootsdeck mit neun vorderen Fenstern, den seitlich offenen Brückenflügeln und den geschützten Nocken. Sie nutzt die im Katalog vorgegebene Fläche von 89 × 14 Fuß. Die Fenster geben den Blick über das Vorschiff bis zum Horizont frei. Fockmast, Takelage, Winden und Lukendeckel sind räumlich modelliert. Der Meereshorizont nutzt die Wasser- und Himmelsberechnung des Rundgangs.

## Historische Grundlagen

- [Bob Read, The Instruments and Equipment of Titanic’s Navigating Bridge](https://titanic-cad-plans.website/wp-content/uploads/2024/11/The-Instruments-and-Equipment-of-Titanics-Navigating-Bridge.pdf) zeigt in Abb. 1–8 die Aufstellung der Instrumente, das achtspeichige Rad mit Gräting, den Kompass mit Kompensationskugeln und das vordere Brückenschott. Die Aufnahmen zeigen die Olympic. Abb. 9–11 betreffen Türanzeiger, Kurskarte und Ruderlagenanzeiger.
- [Bob Read, Titanic’s Navigating and Docking Bridge Telegraph Dial Faces](https://rms-titanic.fr/otb/armement/pontemb/ot_pont_emb_timonerie.pdf) dokumentiert fünf Telegrafen, die Anordnung der Skalen und die beiden zusätzlichen Anzeigen an den äußeren Geräten.
- [Art Braunschweiger, On Titanic’s Bridge](https://www.encyclopedia-titanica.org/on-titanics-bridge.html) beschreibt die offene Bauweise, das gekuppelte Paar der Maschinentelegrafen und das dahinterliegende Ruderhaus. Die Brücke trug ein eigenes Manövrierrad. Auf See wurde regulär vom Ruderhaus aus gesteuert.
- Der [amerikanische Untersuchungsbericht von 1912, S. 16](https://www.govinfo.gov/content/pkg/SERIALSET-06179_00_00-019-0933-0000/pdf/SERIALSET-06179_00_00-019-0933-0000.pdf#page=16) beschreibt die Verständigung mit Maschinenraum und achterer Brücke.

## Rundgang

Mit **R** am Steuer bewegen sich Rad und Ruderlagenanzeiger. Im Bereich der Telegrafen läutet **R** die vorhandene Glocke und bewegt beide Hebel am nächstgelegenen Gerät im Blickfeld. Die weißen Antwortzeiger folgen zeitversetzt. Die beiden äußeren Telegrafen übertragen den gleichen Befehl. Diese Vorführung ändert die tatsächliche Fahrt des Schiffs nicht.

Drei Offiziere halten Wache, einer wechselt seine Beobachtungsposition. Das Ruderhaus ist durch die hintere Verglasung einsehbar. Begehbar sind die Navigationsbrücke und die beiden Nocken. Zur Verbindung mit dem Gang befindet sich im Modell eine mittige Tür. Die beiden Kartentische an der Rückwand fassen Arbeitsplätze aus dem benachbarten Kartenraum zusammen. Kartenbild und Logbuch sind eigens gezeichnete Requisiten.

## Prüfung

`node tests/bridge.mjs` startet eine lokale Vite-Instanz und prüft die Szene im Browser. Der Test löst beide Aktionen aus, kontrolliert die Bewegung des gekoppelten Instrumentenpaars, die Wache und beide Wege zu den Brückennocken. Die Bilder werden unter `qa-runs/bridge` gespeichert. `node --experimental-strip-types --test tests/floorPaths.test.mjs` prüft die zusammenhängenden Gehflächen.
