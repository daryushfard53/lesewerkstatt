const SAMPLE=`# Der Viertakt-Ottomotor

## Vier Takte, zwei Umdrehungen

Ein Viertaktmotor braucht für ein Arbeitsspiel **zwei Umdrehungen der Kurbelwelle**, also 720 Grad. Die Nockenwelle dreht sich dabei nur einmal. Deshalb läuft sie mit halber Kurbelwellendrehzahl.

| Takt | Kolben | Einlass | Auslass |
|---|---|---|---|
| Ansaugen | abwärts | offen | zu |
| Verdichten | aufwärts | zu | zu |
| Arbeiten | abwärts | zu | zu |
| Ausstoßen | aufwärts | zu | offen |

> Nur im Arbeitstakt gibt der Motor Leistung ab. Die drei anderen Takte überbrückt der Schwung der Schwungmasse und bei mehreren Zylindern der Arbeitstakt der Nachbarn.

In Wirklichkeit öffnen und schließen die Ventile nicht genau in den Totpunkten. Rund um den oberen Totpunkt zwischen Ausstoßen und Ansaugen sind meist beide kurz offen. Das nennt man **Ventilüberschneidung**.

## Hubraum und Verdichtung

Der **Hubraum** eines Zylinders ist der Raum zwischen unterem und oberem Totpunkt. Er ergibt sich aus Bohrung und Hub:

Hubraum = π ÷ 4 × Bohrung² × Hub

**Beispiel:** Bei 80 mm Bohrung und 90 mm Hub sind das rund 452 cm³ je Zylinder. Ein Vierzylinder hat damit etwa 1,8 Liter Hubraum.

Das **Verdichtungsverhältnis** vergleicht den Raum über dem Kolben im unteren und im oberen Totpunkt:

ε = (Hubraum + Verdichtungsraum) ÷ Verdichtungsraum

Eine höhere Verdichtung verbessert den Wirkungsgrad. Beim Ottomotor setzt das **Klopfen** die Grenze: Teile des Gemischs entzünden sich dann von selbst, bevor die Flammenfront sie erreicht.

## Das Gemisch und Lambda

Für die vollständige Verbrennung von 1 kg Benzin braucht der Motor theoretisch rund **14,7 kg Luft**. Lambda gibt an, wie viel Luft im Verhältnis dazu wirklich vorhanden ist.

- **Lambda = 1:** genau die theoretisch nötige Luftmenge
- **Lambda kleiner als 1:** fettes Gemisch, Luftmangel
- **Lambda größer als 1:** mageres Gemisch, Luftüberschuss

Der Dreiwegekatalysator arbeitet nur in einem engen Bereich um Lambda 1 wirksam. Die Lambdasonde misst deshalb den Restsauerstoff im Abgas, und das Steuergerät passt die Einspritzmenge an.

## Fragen zum Lernen

Frage: Wie viele Kurbelwellenumdrehungen braucht ein Arbeitsspiel beim Viertaktmotor?
Antwort: Zwei Umdrehungen, also 720 Grad.

Frage: In welchem Verhältnis dreht die Nockenwelle zur Kurbelwelle?
Antwort: 1 zu 2. Sie läuft mit halber Kurbelwellendrehzahl.

Frage: Welche Ventile sind im Arbeitstakt offen?
Antwort: Keine. Einlass und Auslass sind geschlossen.

Frage: Was bedeutet Lambda kleiner als 1?
Antwort: Das Gemisch ist fett. Es herrscht Luftmangel.

Frage: Was versteht man unter Klopfen?
Antwort: Teile des Gemischs entzünden sich von selbst, bevor die Flammenfront sie erreicht.
`;
const PROMPT=`Schreibe mir einen verständlichen Lerntext zum Thema: [THEMA].
Halte dich genau an dieses Format (Markdown):
- Eine Zeile "# Titel" ganz oben.
- Jedes Kapitel beginnt mit "## Kapitelname".
- Kurze Absätze, wichtige Begriffe **fett**, Vergleiche als Tabelle.
- Merksätze als Zeile, die mit "> " beginnt.
- Am Ende das Kapitel "## Fragen zum Lernen" mit 10 Fragen, jeweils in zwei Zeilen:
Frage: ...
Antwort: ...
Sage ehrlich dazu, wenn du dir bei einem Wert nicht sicher bist.`;
