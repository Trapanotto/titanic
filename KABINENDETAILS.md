# Kabinenausstattung

## Vorlagen

Die [White-Star-Broschüre für Olympic und Titanic, Tafel der Vierbettkabine](https://tile.loc.gov/storage-services/service/gdc/gdcwdl/wd/l_/11/25/7/wdl_11257/wdl_11257.pdf#page=22) zeigt beidseitige Kojen mit dunklen Holzblenden, helle Bettwäsche, Waschplatz mit Hochbehälter, Handtuch und aufgehängtem Mantel. Die Darstellung einer [weiteren Kabine im Material der britischen National Archives, Quelle 3b](https://cdn.nationalarchives.gov.uk/documents/education/titanic.pdf#page=9) zeigt Griffbeschläge, Koffer, Hut, karierte Reisedecke und ein Gitter unter dem Becken. Beide Darstellungen dienen der Rekonstruktion der Bauart. Sie belegen keine persönlichen Gegenstände für einen bestimmten Reisenden.

## Umsetzung

- Die Standardkabinen der dritten Klasse erhalten hölzerne Kojenwände, einen hängenden Waschtisch und einen funktionsfähigen Spiegel. Bei einem Bullauge liegt der Spiegel seitlich. Die dritte Klasse behält die bisherige Vierbettaufteilung. Zweibettkabinen werden durch diesen Bausatz nicht neu zugeordnet.
- Die zweite Klasse hat profilierte Bettgestelle, einen Boden aus Linoleum und einen Waschschrank aus Mahagoni mit klappbarem Becken und eigenem Spiegel (`src/foldingBasin.ts`). In den Mannschaftsquartieren stehen verzinkte Kojen und eine Keramikgarnitur mit geformtem Krug. Die Schranktüren der zweiten Klasse tragen schmale Beschläge außerhalb des Spiegelfelds.
- In der ersten Klasse und den Offizierskabinen ergänzen gedrechselte Spindeln, ein Fußläufer mit Besatz, Schrankbeschläge und verzierte Schreibtische die Einrichtung. Die Sofadetails werden beim Umbau zur Koje zusammen mit den Armlehnen ausgeblendet. Die Offizierskabinen sind weiß getäfelt.
- Kissen und Decken haben einen räumlichen Stoffverlauf. Die Reisegepäckstücke und die Muster der Textilien variieren nach Koje und Kabine. Die Muster wurden im Projekt erzeugt. Farben und Gepäckverteilung sind gestalterische Entscheidungen.
- Die Standardszenen aus `fitout.ts` teilen sich Fassungen für die Deckenlampen und Beschläge an vorhandenen Bullaugen. Eigenständige große Salons und Sonderräume verwenden weiterhin ihre eigenen Leuchten.

Die starren Bauteile werden je Modell und Oberflächenart nur einmal zusammengefasst. Die Kabinen teilen sich Geometrie und Material. Die beweglichen Armaturen, Lichtschalter, ausklappbaren Betten und Spiegelflächen bleiben davon getrennt.

## Prüfen

`node --experimental-strip-types --test tests/cabinDetails.test.mjs tests/cabinSpace.test.mjs tests/access.test.mjs` prüft Geometrien und Zugänge. `node tests/cabinDetails.mjs` öffnet einen eigenen Vite-Server auf Port 5224 und speichert die Ansichten in `qa-runs/cabin-details`.
