# Vom Auskunftsschalter zum Funkraum

## Bootsdeck

Der [Deckplan des Titanic Inquiry Project](https://www.titanicinquiry.org/images/deckplan/marconiroom.gif) verortet den Funkraum im Inneren des Offiziersdecks. Der [im Boston Globe abgebildete Plan](https://www.bostonglobe.com/2020/02/28/metro/photo-gallery-explore-titanics-wireless-rooms-where-desperate-messages-were-sent-ships-final-moments/) zeigt den Bedienplatz zwischen Sendekammer und Schlafraum. Die Tür des Modells führt vom Gang in den mittleren Raum. Von dort aus geht man links zur Sendeanlage und rechts zu den beiden Kojen mit Waschkommode und Spiegel.

[Harold Bride unterschied in der Untersuchung von 1912, Fragen 16346 bis 16353](https://www.titanicinquiry.org/BOTInq/BOTInq14Bride02.php), ausdrücklich zwischen der Taste im Bedienraum und dem Motor, Wechselstromgenerator und der Funkenstrecke im schallgedämmten **Silent Room**. Sechs einzelne Oberlichtfelder und das Gerätekonzept folgen dem [technischen Beitrag in The AWA Review, Band 15](https://www.antiquewireless.org/wp-content/uploads/2002-AWA-Review-Vol.-15.pdf#page=101) und [Parks Stephensons Darstellung](https://www.encyclopedia-titanica.org/the-marconi-wireless-installation-in-rms-titanic.html). Für Uhr, Kopfhörer, Leitungen, Schreibunterlagen und die Staffelung der Instrumente diente die [Bordaufnahme von 1912](https://commons.wikimedia.org/wiki/File:Titanic_Marconi_Wireless_Radio_Room.jpg) als Bildquelle.

Am Schreibtisch öffnet **R** das Telegramm. Beim Abspielen bewegt sich der Tastenhebel zu den Zeichen und der kurze Funkenimpuls erscheint in der Sendekammer. Signalzeiten und Zwischenräume folgen der vorhandenen Tonwiedergabe. Die Schritte laufen nur lokal. Das Modell sendet keine Nachrichten nach außen.

## C-Deck

Der [britische Untersuchungsbericht, Abschnitt C Deck](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) nennt Zahlmeisterbüro und Auskunft am vorderen Eingang der ersten Klasse sowie die Annahme von Telegrammen. [Titanic Officers über Hugh McElroy](https://titanicofficers.com/titanic_09_mcelroy_08.html) beschreibt zwei verbundene Räume und den Rohrpostweg zum Funkraum. Weitere Aufgaben wie die Ausgabe von Liegestuhl- und Badekarten sind in der [Biographie des Zahlmeisters](https://www.encyclopedia-titanica.org/the-life-and-times-of-hugh-walter-mcelroy-chief-purser-of-rms-titanic~chapter-0~part-12.html) beschrieben.

Am Schalter fährt mit **R** eine Kapsel in das Steigrohr. Anschließend steht ein neuer Träger bereit. Die Animation veranschaulicht die Absendung vor Ort. Das Telegramm im Funkraum bleibt unabhängig. Rechts um die Theke herum erreicht man die Brieffächer und durch die Seitentür das Büro mit Geschäftsbuch, Schreibmaschine und Tresor.

## Modellgrenzen und Prüfung

Die äußeren Maße von 25 × 10½ und 21 × 25 Fuß, die vereinfachten rechteckigen Raumgrenzen, Durchgangsbreiten und Details von Geräten, Holzarten, Beschlägen und Schildern sind Entscheidungen dieser Rekonstruktion. Die Durchgänge bleiben offen. Die Beispieltexte und Einträge sind frei für das Modell geschrieben. Die Anlage zeigt keine vollständige elektrotechnische Simulation. Keine historischen Abbildungen oder fremden 3D-Modelle sind als Textur oder Objekt übernommen.

Die Komponententests `tests/wireless.test.mjs` und `tests/purser.test.mjs` prüfen Zeichenlängen, Rückwege, Kapselbewegung, Spiegel und Sitzplätze. Die Browserproben `tests/wireless.mjs` und `tests/purser.mjs` öffnen beide Stationen, bedienen die Aktion mit R und erfassen die jeweiligen Räume. Die Umgebungsvariable `URL` kann auf einen isolierten lokalen Vite-Server zeigen.
