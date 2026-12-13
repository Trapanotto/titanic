# Das Lazarett auf D-Deck

Der [britische Untersuchungsbericht von 1912, Abschnitt D Deck](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) verortet den medizinischen Bereich an Steuerbord in der Nähe der Turbinenluke. Der [Beitrag The Bonds of Service, Seite 13](https://www.aquietsea.org/pdfs/THE%20BONDS%20OF%20SERVICE.pdf#page=13) zeigt die Raumaufteilung und beschreibt getrennte Krankensäle, Isolierbereich und Behandlungszimmer. Die vier begehbaren Räume des Modells sind im D-Deck-Korridor auf Steuerbord zusammengefasst.

- Die **Krankenstation** hat zwei nummerierte Metallbetten mit Rollen und Messingknäufen, eigene Nachtschränke mit Krügen, Wandtafeln und einen gemeinsamen Waschtisch.
- Im **Isolierzimmer** trennt ein dreiteiliger Faltparavent das Einzelbett vom Wäschebereich. Die Segmente sind leicht gegeneinander abgewinkelt und haben einzeln modellierte Stofffalten und Ringe.
- Das **Behandlungszimmer** enthält eine mehrteilige gepolsterte Liege mit verstellbarem Untergestell, einen Instrumentenwagen, einen Verbandbehälter, einen Waschtisch, eine Sehtafel und einen Vorratsschrank.
- Die **Apotheke** besitzt beidseitige Flaschenregale, eine kleine Balkenwaage mit hängenden Schalen und Gewichtssatz, einen Mörser und einen besetzbaren Schreibplatz. Für die Ausstattung dienten die [Offizin des Deutschen Apotheken-Museums](https://www.deutsches-apotheken-museum.de/en/museum/workplaces/officina) und eine [Aufnahme eines Apothekenlabors im frühen 20. Jahrhundert](https://medicine.museum/library/11-Pharmacy-Laboratory-German-early-20-century) als Vergleich.

Die Rekonstruktion verwendet das bestehende Raumraster. Grundrisse, einzelne Möbelformen, Beschriftungen und die Aufteilung der Vorräte auf eine eigene Apotheke sind gestalterische Ergänzungen. Andere medizinische Bereiche für Besatzung und dritte Klasse gehören nicht zu diesem Abschnitt.

Die Browserprüfung in `tests/infirmary.mjs` besucht alle vier Zimmer über die D-Deck-Szene, kontrolliert die Kameraposition und erfasst je zwei Ansichten. `tests/infirmary.test.mjs` prüft die Raumzuordnung, die Geometrie, die Sitzgelegenheit und den Laufweg zwischen Tür und hinterem Waschplatz in beiden Richtungen.
