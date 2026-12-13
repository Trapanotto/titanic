# Schiffspost und Proviant

Die [Dokumentation des Smithsonian National Postal Museum](https://postalmuseum.si.edu/exhibition/fire-ice-hindenburg-and-titanic-exhibition-ice-the-titanic-disaster/titanic%E2%80%99s-mail-clerks) beschreibt fünf Postbeamte, 3.364 an drei Häfen übernommene Postsäcke, die trennenden Faltgitter für Einschreiben und das Lager unter dem Sortierraum. [Tafel V aus *The Shipbuilder*, Juni 1911](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/Plate5-DeckPlans-Middle-Lower-Orlop-LowerOrlop-TankTop.jpg) zeigt die Lage der Post am vorderen Laderaum und die achteren Vorratskammern.

Die Szene führt von den Sortierfächern und offenen Sackgestellen durch die Gitter zur Briefwaage und zum Paketbuch. Über 16 Stufen erreicht man das Postlager mit zwei Regalebenen und Kettenzug. In der Simulation sind die Ebenen für die durchgängige Begehung im Grundriss versetzt. Das Postlager ist ein Ausschnitt mit einem Teil der Säcke und drei anwesenden Mitarbeitern. Treppengeometrie, Brieftexte und Arbeitsgeräte sind modellierte Ergänzungen.

Die [Beschreibung der Kühlung von 1911](https://www.encyclopedia-titanica.org/refrigerating-installation.html) nennt nach Waren getrennte Kammern und verzinkte Soleleitungen. Sechs begehbare Abteilungen zeigen Obst, Gemüse, Milch und Butter, Käse, Wein und Mineralwasser. Die Anordnung am Mittelgang, Etiketten und Bestückung sind gestalterische Entscheidungen. Die Ventile und Thermometer sind Anschauungsmodelle.

Die Gehproben in `tests/mail.test.mjs` durchlaufen die Gitter, die Treppe in beiden Richtungen und alle sechs Kammern. `tests/mail.mjs` erstellt Browseransichten und prüft die Gangausgänge.
