# Navigationsbrücke

Die lokale Szene umfasst die Kommandobrücke auf dem Bootsdeck mit neun vorderen Fenstern, den seitlich offenen Brückenflügeln und den geschützten Nocken. Sie nutzt die im Katalog vorgegebene Fläche von 89 × 14 Fuß. Die Fenster geben den Blick über das Vorschiff bis zum Horizont frei. Fockmast, Takelage, Winden und Lukendeckel sind räumlich modelliert. Der Meereshorizont nutzt die Wasser- und Himmelsberechnung des Rundgangs.

## Historische Grundlagen

- [Bob Read, The Instruments and Equipment of Titanic’s Navigating Bridge](https://titanic-cad-plans.website/wp-content/uploads/2024/11/The-Instruments-and-Equipment-of-Titanics-Navigating-Bridge.pdf) zeigt in Abb. 1–8 die Aufstellung der Instrumente, das achtspeichige Rad mit Gräting, den Kompass mit Kompensationskugeln und das vordere Brückenschott. Die Aufnahmen zeigen die Olympic. Abb. 9–11 betreffen Türanzeiger, Kurskarte und Ruderlagenanzeiger.
- [Bob Read, Titanic’s Navigating and Docking Bridge Telegraph Dial Faces](https://rms-titanic.fr/otb/armement/pontemb/ot_pont_emb_timonerie.pdf) dokumentiert fünf Telegrafen, die Anordnung der Skalen und die beiden zusätzlichen Anzeigen an den äußeren Geräten.
- [Art Braunschweiger, On Titanic’s Bridge](https://www.encyclopedia-titanica.org/on-titanics-bridge.html) beschreibt die offene Bauweise, das gekuppelte Paar der Maschinentelegrafen und das dahinterliegende Ruderhaus. Die Brücke trug ein eigenes Manövrierrad. Auf See wurde regulär vom Ruderhaus aus gesteuert.
- Der [amerikanische Untersuchungsbericht von 1912, S. 16](https://www.govinfo.gov/content/pkg/SERIALSET-06179_00_00-019-0933-0000/pdf/SERIALSET-06179_00_00-019-0933-0000.pdf#page=16) beschreibt die Verständigung mit Maschinenraum und achterer Brücke.

## Rundgang

**R** bedient das Instrument in Blickrichtung. Die Vorführung ändert die tatsächliche Fahrt des Schiffs nicht.

- Am Steuer führt jede Betätigung durch eine weitere Ruderstellung. Der Zeiger über dem Fenster folgt dem Rad. Die Vorführung führt über 12° und 24° Backbord zurück nach mittschiffs und weiter nach Steuerbord.
- Die beiden äußeren Maschinentelegrafen übertragen denselben Befehl. Zu sehen sind die gekoppelten Hebel und die nacheilenden weißen Antwortzeiger. Die Rückmeldung ist zusätzlich am zweiten Glockenklang zu hören. Der Anlegetelegraf hat eine eigene Befehlsskala.
- Die beiden Peilgeräte stehen im Freien neben dem mittleren Brückenhaus. Die Visieraufsätze schwenken in Schritten von 45°. Die Peilung bezieht sich auf den angezeigten Kurs N 71° W.
- Neben jeder Nock lässt sich der Schiffsname mit Licht morsen. Die Taste senkt sich zu jedem Zeichen. Während die Dachlaterne leuchtet, verdunkelt sich das Alphabet am Taster.
- Die Schalter am Brückenschott und in beiden Nocken lösen ein kurzes Pfeifsignal aus. Der Klang ist synthetisch erzeugt.
- Am Kartentisch wandert ein Messring über drei Mittagspositionen. Karte, Logbuch und Anzeige verwenden dieselben Daten aus der [Rekonstruktion der Reise, Tabelle auf Seite 7](https://titanicology.com/Titanica/CQD_OM.pdf#page=7). Die [dokumentierten Tagesstrecken](https://www.encyclopedia-titanica.org/keeping-track.html) betrugen 484, 519 und 546 Seemeilen. Küstenlinien sind von Hand vereinfacht.

Die Anordnung der Peilgeräte, der Rettungsringe, der Flaggleinen und der geöffneten Fernglaskästen stützt sich auf [Bob Read, Abbildungen 16 bis 21](https://titanic-cad-plans.website/wp-content/uploads/2024/11/The-Instruments-and-Equipment-of-Titanics-Navigating-Bridge.pdf#page=12). Die [Wightman-Taste in Abbildung 22](https://titanic-cad-plans.website/wp-content/uploads/2024/11/The-Instruments-and-Equipment-of-Titanics-Navigating-Bridge.pdf#page=16) liefert die Vorlage für die beleuchteten Buchstabenspalten.

Drei Offiziere halten Wache, einer wechselt seine Beobachtungsposition. Das Ruderhaus ist durch die hintere Verglasung einsehbar. Begehbar sind die Navigationsbrücke und die beiden Nocken. Zur Verbindung mit dem Gang befindet sich im Modell eine mittige Tür. Die beiden Kartentische an der Rückwand fassen Arbeitsplätze aus dem benachbarten Kartenraum zusammen. Kartenbild und Logbuch sind eigens gezeichnete Requisiten.

## Prüfung

`node tests/bridge.mjs` startet eine lokale Vite-Instanz auf Port 5224 und prüft die Szene im Browser. Der Test kontrolliert die gekoppelten Instrumente, den Peilaufsatz, die Lichttaste, das Pfeifsignal, die Wache und beide Wege zu den Brückennocken. Die Bilder werden unter `qa-runs/bridge` gespeichert. `node --experimental-strip-types --test tests/bridgeWatch.test.mjs tests/floorPaths.test.mjs` prüft die Bedienung, die Kartentische und die zusammenhängenden Gehflächen.
