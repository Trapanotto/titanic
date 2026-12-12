# Öffentliche Innenräume

## Haupteingang der ersten Klasse

Die [Freitreppe](FREITREPPE.md) verbindet den oberen Eingang auf dem Bootsdeck mit den Ebenen A bis F. Auf D besteht ein direkter Durchgang zum [Empfangssalon](EMPFANG.md). Von dort führen zwei Durchgänge in den [Speisesaal](SPEISESAAL.md). Auf F lassen sich [Schwimmbad](SCHWIMMBAD.md) und [türkisches Bad](BÄDER.md) direkt vom Treppenhaus erreichen. Die fünf Bereiche sind gemeinsam geladen. Auch beim seitlichen und rückwärtigen Überqueren der Schwellen bleiben die Position im Raum und die Blickrichtung erhalten.

## A-Deck und öffentliche Türen

Der [Salon](SALON.md) und das [Lese- und Schreibzimmer](SCHREIBZIMMER.md) sind um einen kurzen Gang herum angeordnet. Im zweiten Verbund hat nur das Backbordcafé eine direkte Verbindung zum [Rauchsalon](RAUCHSALON.md). Zum anderen der beiden [Verandacafés](VERANDA.md) geht es über die überdachte Promenade achtern.

38 Gangtüren führen zu Innenräumen und 26 nach draußen. Die Sicht auf die andere Seite entsteht aus einer zweiten Kamera, deren Position relativ zum gegenüberliegenden Türrahmen berechnet wird. Beim Durchschreiten bleibt der Standort relativ zur Schwelle erhalten. Auch Rückwärtsgehen und schräges Eintreten sind möglich. Ein Druck auf **R** bewegt den Besucher in kleinen Schritten zur Tür. Eine Bewegungstaste unterbricht diese Hilfe.

## Eigene Wege im Grundriss

**M → Freies Ziel wählen** öffnet 88 einzeln berechnete Grundrisse. Darunter sind die zehn Decks mit ihren Kabinen und Gängen, die Treppenabsätze, die öffentlichen Räume, die begehbaren Außenbereiche und die Wartungsstege in der Maschinenanlage. Das Mausrad vergrößert den Ausschnitt am Mauszeiger. Ziehen verschiebt den Ausschnitt. Mit den Tasten neben der Bereichsauswahl kann man ebenfalls zoomen oder den ganzen Grundriss anzeigen.

Der türkisfarbene Punkt zeigt die Position, der Kegel die Blickrichtung. Auf eine freie Stelle klicken und **Zu Fuß** wählen. Die Spielfigur bleibt an ihrem Standort. Auf dem aktuellen Grundriss zeigt die goldene Linie den vorgeschlagenen Weg. Für andere Bereiche prüft die Anwendung zunächst den Weg vom dortigen Einstieg zum Ziel. Der Kompass führt danach etappenweise von der aktuellen Position zum Ziel. Mit **Punkt merken** kann man ein entferntes Ziel in der Sitzung speichern. Über **Standort merken** lässt sich die aktuelle Position unabhängig davon festhalten.

**M** findet auch 22 benannte Positionen auf dem Bootsdeck sowie den Decks A und C. Bei der Suche nach „Lesepult“, „Sekretär“, „Maschinentelegraf“ oder „Fahrrad“ führt der Pfeil zum jeweiligen Gegenstand. Das frühere zweite Café im Gangverzeichnis ist im Modell jetzt eine Anrichte. Die Suche nach „Café an Backbord“ führt jetzt in das Café unmittelbar hinter der Drehtür. Die Ortsangaben lassen sich über [Blick zum Sekretär](http://127.0.0.1:4188/?raum=schreibzimmer&blick=sekretaer) und [vom Steuerbordcafé zum Kamin](http://127.0.0.1:4188/?raum=veranda&ziel=kohlenfeuer) ausprobieren.

Für die Bäder gibt es zusätzlich 22 benannte Fußziele. Eine Suche nach „Dusche 2“ führt vom Gang bis unter die zweite Brause. Über die Suche lassen sich alle 13 Umkleiden, beide Duschen und sieben Bereiche des türkischen Bads erreichen. Frühere allgemeine Einträge für Umkleiden, Dampf- und Heißluftbad am F-Gang sind als Wäschelager bzw. Waschräume eingeordnet. Die 22 Positionen sind keine zusätzlichen Türen am Gang.

## Vom Squashplatz zur Galerie

Der [zeitgenössische Bericht über die Passagierbereiche](https://www.encyclopedia-titanica.org/passenger-accommodation.html) verortet die Zuschauer am achteren Ende des Squashplatzes. [Titanic Pages](https://www.titanicpages.com/squashcourt) beschreibt die Ebenen des Spielfelds auf G und der Galerie auf F. Die spielbare Fassung erhält die volle Fläche des vorhandenen Spielfelds. Der obere Zugang und die 16 Stufen im hinteren Gang sind ein räumlicher Entwurf für den durchgehenden Rundgang. Die Türen auf F und G führen von beiden Decks in dieselbe Szene.

## Arbeitsgänge

In der [Maschinenanlage](KESSELRAEUME.md) lassen sich die sechs Kesselräume und der Kolbenmaschinenraum direkt durchqueren. Die niedrigen Durchgänge zwischen den Kesselsätteln sind ebenso begehbar wie die äußeren Seitengänge. Über **M** sind 53 Feuerstände, der Manöverstand, der Kurbeltrieb und der Kreuzkopf als Fußwegziele wählbar. Die 32 Wartungsstege sind über Leitern zugänglich. Mit **R** vor der Leiter auf- oder absteigen. Wer eine Feuertür anblickt, kann sie mit **R** öffnen oder schließen.

## Flächenprüfung

Der Test in `tests/floorPaths.test.mjs` zerlegt den Boden entlang der Kollisionskanten von Mobiliar, Säulen, Geländern und Wänden. Auch kleine Bereiche zwischen Hindernissen gehen so in die Prüfung ein. Von der Startposition aus müssen die freien Abschnitte auf dem modellierten Boden über Bewegungen in beiden Richtungen erreichbar sein. Ergänzende Laufwege führen durch den Schalterbereich des Zahlmeisters, um die Maschinen und über die Treppe zwischen Squashplatz und Galerie.

`tests/navigation.test.mjs` prüft den geführten Weg zwischen jedem der 1.169 Einträge und dem gemeinsamen Treppenabsatz seines Decks in beiden Richtungen. Die Prüfung beginnt für jedes Ziel neu. An Türen zu anderen Bereichen muss die richtige Aktion ausgelöst werden können. Der Start liegt innerhalb der eingerichteten Kabinen und Suiten oder am gangseitigen Ausgang separat geladener Bereiche. Ein zusätzlicher Test führt durch eine 60 cm breite Engstelle. Der Test prüft auch beide Laufrichtungen und den Rückweg für jeden Wartungssteg. `tests/ladders.mjs` kontrolliert im Browser den Aufstieg, zwei Markierungen übereinander, die Anweisungen für die Leitern und die Rückkehr auf den Boden beider Räume.

`tests/connected.test.mjs` prüft 38 Positionen in der gemeinsamen Szene. Zu zwölf Treppenabsätzen und vier Raumeinstiegen kommen die 22 Badziele. Der Test folgt für jedes geordnete Paar dem Kompass. Das sind 1.406 Wege ohne Szenenwechsel. An allen fünf offenen Schwellen vergleicht der Test die Weltposition der Augen und die Blickrichtung vor und nach dem Übergang.

`tests/gateways.test.mjs` prüft die Türrahmen mittig und mit seitlichem Versatz, die Blickrichtung bei schrägem Eintritt, die Wiedergabe durch die Tür, die freie Zielwahl an den Schwellen und alle 30 gerichteten Wege zwischen den Kesselräumen. `tests/doorways.mjs` geht im Browser mit **W** durch alle 64 öffentlichen Gangtüren und jeweils mit **S** zurück. Die Kamera wird nur für die Ausgangsposition vor der Tür gesetzt. Der Test überspringt die Bildausgabe in der Bewegungsschleife. `tests/deckA.mjs` folgt dem sichtbaren Kompass bei laufender Grafik bis zum Kohlenfeuer und später zum Sekretär. `tests/stokeholds.mjs` merkt sich den Standort in Kesselraum 1, folgt dem Pfeil in Kesselraum 6 und kehrt zum zuvor markierten Punkt zurück.

`tests/clearance.mjs` zerlegt begehbare Flächen an jeder Kollisionskante in Streifen. Benachbarte Intervalle müssen sich über eine positive Länge berühren. `tests/cabinSpace.test.mjs` prüft die 1.069 regulär eingerichteten Räume in beiden Kojenzuständen. `tests/shipwide.test.mjs` prüft alle 88 Grundrisse auf isolierte Flächen und erzeugt aus begehbaren Schwellen, Treppen und Leitern einen gerichteten Graphen. Für jedes geordnete Paar verschiedener Grundrisse muss ein Weg existieren. Das sind 7.656 Verbindungen auf Ebene der Grundrisse. Höhe und Bewegungsrichtung einzelner Laufwege prüfen weitere Bewegungs- und Browsertests.

`tests/floorChart.test.mjs` prüft die 88 Grundrisse, die Badziele und ausgewählte Kabinen. `tests/floorChart.mjs` klickt im Browser eine Umkleide an, merkt sich einen Punkt im Kühlraum und führt den Besucher von dort zu einem frei gewählten Platz auf D.

Der Test zur Flächenprüfung bezieht sich auf die im Spiel definierten Kollisionsflächen der separat geladenen Innenräume. Er kann weder die historische Anordnung belegen noch feststellen, ob jede sichtbare Fläche als betretbarer Boden erfasst wurde. Für die verknüpften Decks, Kabinen und Suiten gibt es eigene Tests.
