# D-Deck · Speisesaal der ersten Klasse

## Rundgang

Zwei Doppeltüren mit Glasfeldern, Messinggriffen und Ziergittern schwingen beim Näherkommen auf. Das Treppenhaus, der Empfangssalon und der Speisesaal bleiben dabei sichtbar, soweit die Sichtachsen es zulassen. Folgt man einem der beiden Längsgänge bis ans andere Ende, erreicht man den D-Deck-Gang. Drei Quergänge auf jeder Seite führen zu den Fensterbuchten.

- **Gedecke**. Auf einen freien Stuhl schauen und mit **R** Platz nehmen. Mit **R** wieder aufstehen.
- **Abendessen am 14. April 1912**. Am vorderen Buffet unter der Uhr stehen zwei gedruckte Karten. In Richtung der Karten schauen und mit **R** eine deutsche Auswahl aus zehn Gängen lesen.
- **Musik**. Am anderen Ende steht zwischen den Anrichten ein aufrechtes Klavier. Beim Hinsetzen auf die Bank beginnt bei eingeschaltetem Ton ein kurzer Walzer mit bewegten Tasten. Aufstehen beendet das Spiel.

## Abmessungen und Einrichtung

Der [britische Untersuchungsbericht von 1912](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) verortet den Speisesaal zwischen dem zweiten und dritten Schornstein und gibt 112 Fuß Länge an. Zusammen mit der vollen Breite von 92 Fuß ergibt das im Modell 34,1376 × 28,0416 Meter.

Der [Grundriss aus The Shipbuilder von 1911, Abb. 76](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/73-PlanOfFirstClassDiningSaloon.jpg) liefert die Lage der Schornsteinschächte, paarigen Durchgänge und Nischen. Die [zeitgenössische Beschreibung mit dem Vergleichsschiff Olympic](https://www.encyclopedia-titanica.org/passenger-accommodation.html) erläutert weiß gefasstes jakobäisches Holzwerk, Stuck, Bleiglasfenster vor Gruppen von vier und sechs Außenlichtern, Eichenmöbel und gemustertes Linoleum. Die Farben des Bodens und der grünen Lederpolster folgen der [Übersicht zur Einrichtung erster Klasse](https://en.wikipedia.org/wiki/First-class_facilities_of_the_Titanic#Dining_Saloon).

Die [Rekonstruktion bei Titanic Connections](https://www.titanicconnections.com/the-wreck-of-the-titanic-a-tour-of-the-first-class-dining-saloon/) nennt 115 Tische und 554 Plätze für die Titanic. Das Modell ordnet dafür Zweier-, Vierer-, Sechser- und Achtertische um eine ovale Tafel für zwölf an. Die konkrete Bestuhlung, Abstände und Ornamentzeichnungen sind für diesen Rundgang entworfen.

Die Karten am Buffet zeigen eine Auswahl aus der [überlieferten Speisenfolge am 14. April](https://www.armchair.com/recipe/titanic1.html). Die [Untersuchung der Instrumente an Bord](https://titanicpiano.blog/2012/03/23/titanics-first-class-pianos/) beschreibt im Speisesaal ein Steinway Modell R mit gedrehten Stützen. Das Arrangement teilt sich Tastenmechanik und Aufnahmen mit dem Flügel im Empfangssalon. Die Herkunft der Aufnahmen ist in [den Audioangaben](public/credits/reception.txt) dokumentiert.

## Technische Prüfung

`src/dining.ts` enthält Sitzplan, Kollisionen und gemeinsame Geometrien für die 554 Gedecke. Das Menü liegt in `src/menuCard.ts`. Die beiden Längsgänge verlaufen bei lokalem x = ±3,78 m. Die Quergänge zu den Fenstern liegen bei z = −12,32 m, 0,54 m und 12,32 m. Am vorderen Buffet verbindet z = −9,02 m die beiden Seiten.

```sh
node --experimental-strip-types --test tests/dining.test.mjs tests/floorPaths.test.mjs
```

Die Tests prüfen beide Längswege, die sechs Fensterzugänge, alle 554 aus einer freien Position anwählbaren Stühle, die Klavierbank, die 88 Tasten und die Ausrichtung beim Lesen der Karte. Der Flächentest prüft den Anschluss der freien Bodenflächen an den Einstieg.
