# Hva er nytt

Dette vises i appen første gang den starter etter en oppdatering (og med kommandoen
«Hva er nytt»). Skriv nye punkter under «Neste versjon» etter hvert som endringer kommer
inn – `npm run release` gjør overskriften om til versjonsnummeret.

## Neste versjon

## 0.9.13 – 2026-12-07

- `*` som gangetegn virker: `b*h*0.5`, `2*x + 3*y` og `x**2` vises som skrevet, i stedet for at stjernene forsvant og bokstavene ble kursiv. `*kursiv*` og `**fet**` virker som før.
- Når du avslutter en liste med Enter på et tomt punkt, kommer det en tom linje etter lista, så teksten du skriver videre ikke havner inne i siste punkt.

## 0.9.12 – 2026-12-06

- **Pseudokode og innrykket tekst** (uten kodefelt): innrykk vises tydelig, og lange linjer brytes med innrykket. Enter beholder innrykket og rykker inn ett nivå etter linjer som `hvis x > maks:`, `for hvert x i liste:` eller `finnMaks(liste):`. Backspace rett etter innrykket (og Shift+Tab) går ett nivå tilbake. Det virker også under et listepunkt.
- En tom linje midt i innrykket tekst gjør ikke lenger resten om til kode med annen skrift.
- PDF og Word beholder innrykket i slik tekst.

## 0.9.11 – 2026-12-06

- **Lister ser ryddigere ut**: lange punkter brytes med teksten på linje under seg (ikke helt ut til kanten), underpunkter står tydelig inn under teksten til punktet over, og tallene i nummererte lister står rett under hverandre.
- Tab og Shift+Tab i nummererte lister nummererer på nytt: et punkt som rykkes inn begynner på 1, og punktene under teller videre riktig. Et punktlistepunkt som rykkes ut i en nummerert liste blir nummerert (og omvendt).
- Å gjøre en punktliste om til nummerert liste (eller omvendt) beholder underpunktene som underpunkter.
- Tab virker også når markøren står på en fortsettelseslinje i et listepunkt, og lister rykket inn med tabulatortegn (fra andre programmer) håndteres riktig.

## 0.9.10 – 2026-12-04

- **Relasjonsalgebra** i mattepanelet (fanen «Databaser»): seleksjon σ, projeksjon π, omdøping ρ, gruppering γ, join ⋈ (også med betingelse), ytre join ⟕ ⟖ ⟗, semijoin ⋉ ⋊, antijoin ▷, divisjon og de vanlige mengdeoperasjonene. Søk også på SQL-ord som «left outer join» eller «where».

## 0.9.9 – 2026-11-28

- **Lim inn bilder**: Ctrl+V (eller høyreklikk → Lim inn) med et bilde på utklippstavlen – en skjermklipp, en figur fra PowerPoint eller GeoGebra, et bilde kopiert fra nettet – setter det inn i notatet. Bildet lagres i mappa «figurer» ved siden av notatet. Når utklippstavlen har både tekst og bilde (f.eks. celler fra Excel), limes teksten inn; Ctrl+Shift+V limer da inn bildet i stedet.

## 0.9.8 – 2026-11-12

- Større og mindre tekst: Ctrl++ og Ctrl+- (Ctrl+0 tilbake til vanlig), også i tannhjulmenyen.

## 0.9.7 – 2026-11-02

- **Eksamensøving**: lag en pensumoversikt (knappen «Eksamen» i verktøylinja) med én tabell per tema: uke, emne, forståelse, notat og lenker. Forståelse er et tall fra 1 til 10: klikk i cellen og velg (eller trykk et tall), og notater åpnes i et eget lite vindu når du klikker 💬 (tomme celler har «+ notat»). «Oversikt» viser snittet uke for uke og emnene sortert etter svakest først eller etter uke, og kan sortere tabellene etter uke. Lenker i tabellen åpnes med et klikk (Ctrl+klikk i andre notater).

## 0.9.6 – 2026-11-01

- Feilsøking i Python: objekter viser instansvariablene sine rett i verdien, f.eks. `Node(element=3, neste=Node(element=13, neste=None))` i stedet for `<__main__.Node object at 0x…>`. Objekter inne i lister vises som `Node(…)`. Klikk på objektet for å se alle feltene.
- Feilsøking: **Tegn datastrukturene** (knapp i feilsøkingspanelet, eller F7) viser variablene og objektene ved siden av koden som bokser med piler, slik som i Python Tutor – lenkede lister, trær, hashtabeller og lister du har laget selv. Tegningen oppdateres ved hvert steg, det som er endret siden forrige steg er markert, og tilbakeblikk (Shift+F10) viser også hvordan det så ut før. Pek på en boks for å se pilene inn og ut av den. Virker for Python og JavaScript.

## 0.9.5 – 2026-10-27

- Tegnevinduet: ny figur **Ramme** (tast G) som rammer inn andre figurer – en pakke, en systemgrense eller en gruppe, med navnet i en fane øverst til venstre. Rammen ligger alltid bak de andre figurene, og når du flytter den, følger alt som står inni med. Klikk på kanten eller navnet for å velge den; inni rammen kan du plassere og velge figurer som vanlig.

## 0.9.4 – 2026-10-15

- Tabeller: formler i en celle redigeres med formelfeltet, som ellers i notatet – klikk på formelen, gå inn med piltastene eller Backspace, eller lag en ny med Ctrl+M. Mattepanelet og egne mattetaster virker der også.
- Tabeller: `|x|` (absoluttverdi) i en formel i en tabell vises nå riktig, også i PDF og Word (før ble det ‖x‖).

## 0.9.3 – 2026-10-08

- Tegninger i notater er lettere å lese: de kan bli bredere enn tekstkolonnen (helt ut til kantene av editoren), og eldre tegninger vises med den større teksten tegnevinduet bruker nå.
- Tegnevinduet: nye knapper «Større tekst» og «Mindre tekst» gjør teksten større i hele tegningen, så den er lett å lese også i PDF. Figurer som trenger mer plass, vokser, og strekene følger med.
- Tegninger: korte tekster blir så store som figuren har plass til (før fikk like figurer samme størrelse som den lengste teksten).
- Tegninger: understreken under nøkler ligger nå under bokstavene i stedet for å gå gjennom dem, og den stiplede streken under delnøkler er tydeligere.
- PDF, utskrift og Word: linjeskift inni et avsnitt beholdes nå, som i editoren, i stedet for at linjene flyter sammen.

## 0.9.2 – 2026-10-08

- Tegnevinduet: en strek med hjørner som sitter fast på en figur, går nå et lite stykke rett ut fra figuren før den svinger, så den aldri går langs kanten av figuren.

## 0.9.1 – 2026-10-08

- Tegnevinduet: figurer **stiller seg på linje** med hverandre. Når du drar, plasserer eller endrer størrelse på en figur og en kant eller midten kommer nær en annen figurs, hekter den seg på – en stiplet hjelpelinje viser hvilke figurer som står på linje.
- Tegnevinduet: en **strek som starter eller slutter på et punkt** (hjørne eller midtpunkt) på en figur, sitter fast der og **følger med når figuren flyttes** eller endrer størrelse. Velger du streken, viser fylte prikker endene som sitter fast. Flytter du streken selv, løsner den (og hekter seg fast igjen der endene havner på et punkt).
- Tegnevinduet: **større tekst** i figurene. Teksten i bokser, ellipser, romber og tekstfelt blir større når figuren har plass til den (opptil dobbelt så stor), så den er lettere å lese når tegningen vises mindre i et notat. Figurer av samme type og størrelse får lik tekststørrelse. Tekst ved linjene (som M og 1) er også litt større.
- Tegnevinduet: piler og streker kan ha **hjørner**, så de aldri går på skrå. Under «Hjørner» i panelet til høyre velger du «Rett» (som før), «Sidelengs først» (først til høyre/venstre, så opp/ned) eller «Opp/ned først». Det gjelder linja du har valgt, og nye linjer med Pil og Strek. Står to figurer ved siden av eller over hverandre, går linja rett ut, svinger midt mellom dem og går rett inn.
- Tegnevinduet: **velg flere figurer** og flytt eller slett dem sammen. Det nye verktøyet **Marker** (tast M) lar deg klikke på figurer og linjer for å legge dem til eller ta dem bort, og dra over et tomt sted for å markere alt innenfor. Dra en av de valgte figurene for å flytte alle (linjene følger med), bruk piltastene, eller trykk Delete for å slette alle. I Velg virker Shift+klikk og Shift+dra på samme måte, og Ctrl+A velger alt.

## 0.9.0 – 2026-10-07

- **Tabeller**: tabellknappen i verktøylinja setter inn en tabell. Den vises som en ekte tabell, og du skriver rett i cellene som i Word. Tab går til neste celle (og lager en ny rad etter den siste), Shift+Tab tilbake, Enter til raden under, og piltastene flytter mellom cellene og ut av tabellen. Enter på en tom nederste rad tar deg ut av tabellen. Høyreklikk (eller tabellknappen når du står i en tabell) for å legge til, flytte og slette rader og kolonner, og for å justere en kolonne til venstre, midten eller høyre. Fila er fortsatt vanlig Markdown, pent oppstilt.
- **Formler i tabeller**: skriv `=` først i en celle for å regne, som i et regneark: `=B2*C2`, `=SUMMER(C2:C4)`, `=GJENNOMSNITT(…)`, `=AVRUND(…;2)`, `=HVIS(…;…;…)` med flere. Mens du skriver en formel vises kolonnebokstaver og radnummer, og klikk på en celle setter inn adressen (Shift+klikk lager et område, som `C2:C4`). Svaret regnes ut mens du skriver i de andre cellene, og flytter du eller sletter rader og kolonner, følger adressene med. I fila lagres svaret med formelen skjult bak, så andre programmer viser svaret.
- Tegnevinduet: linjer kan være **doble** (to streker ved siden av hverandre, f.eks. total deltakelse i ER). Velg linja og trykk «Dobbel linje» i panelet til høyre – den gjelder også nye linjer og streker. Dobbel kant på frihåndsfigurer tegnes nå også.

## 0.8.2 – 2026-10-07

- Tegnevinduet: du kan **flytte deg rundt** i tegningen, så du ikke trenger å ha alt i bildet samtidig. Dra på et tomt sted (med Velg) for å flytte visningen, eller bruk piltastene når ingen figur er valgt (Shift: lengre). Drar du en figur, eller har begynt på en strek eller pil, og holder pekeren ved kanten, ruller tegningen den veien. **Vis alt** (Home) viser hele tegningen igjen. Midtknappen og musehjulet flytter også visningen.

## 0.8.1 – 2026-10-07

- **Angre og Gjør om** har fått egne knapper til venstre i verktøylinja (grå når det ikke er noe å angre). Angre virker som i Word: alt du skriver i ett strekk (også linjeskift) angres samlet, uansett hvor lenge du holder på. Et nytt angresteg begynner når du gjør noe annet – flytter markøren, sletter, limer inn, formaterer eller en liste fortsetter av seg selv. Gjør om virker også med Ctrl+Shift+Z.
- Kodefiler: ruller du forbi linja som starter en funksjon, løkke eller klasse, blir den stående øverst i editoren, så du alltid ser hvor du er. Klikk på den for å hoppe dit. Kan slås av under **Kodehjelp** («Blokkstart øverst»).
- Tegnevinduet: tekst kan **understrekes** med heltrukken eller **stiplet** strek (nøkkel og delnøkkel i ER) med de nye knappene «Understrek» og «Stiplet understrek» i panelet til høyre. Skrives også som `_tekst_` og `__tekst__`, så det virker linje for linje i klasser.

## 0.8.0 – 2026-10-05

- **Lagre som PDF og åpne i Word**: den nye knappen øverst til venstre (ved Lagre) lager en PDF-fil av dokumentet, eller en Word-fil som åpnes i Word med en gang. Formler blir ekte Word-formler som kan redigeres, og overskrifter, lister, tabeller, kode og bilder (også tegninger) kommer med. Når fila er lagret, dukker det opp en boble under knappen (som nedlastinger i Chrome) med «Åpne» og «Vis i mappen», og menyen husker det du nylig har lagret. Der finnes også «Skriv ut» (Ctrl+P).

## 0.7.1 – 2026-10-05

- Lettere å se innrykket i kodefiler: innrykkslinjene er litt tydeligere, blokka markøren står i får en farget linje, og statuslinja viser innrykksnivået («innrykk 2»).

## 0.7.0 – 2026-10-03

- **Kodehjelp** i Python- og JavaScript-filer: rød bølgestrek under feilstavede navn med forslag til hva du mente («mente du count?» – klikk for å rette), ubrukte variabler, funksjoner og importer tones ned, og kode som aldri kjøres blir grå. Python får egne meldinger for manglende kolon, feil innrykk, `=` i stedet for `==` og glemte importer.
- Fargede parentespar, innrykkslinjer, og alle stedene samme variabel brukes markeres når markøren står på den. Forslag dukker opp mens du skriver.
- Velg hvor mye hjelp du vil ha under **Kodehjelp** i innstillingsmenyen: Av, Litt, Standard eller Mye (da står feilmeldingen på linja, med forklaring). Hver ting kan også slås av og på for seg.
- **Innstillinger** (tannhjulet øverst til høyre): en meny med hva som vises (sidefelt, terminal), lyst/mørkt tema, Kodehjelp, Hurtigtaster og Hva er nytt. Tema- og tastaturknappene øverst er flyttet dit.
- Nye taster i kodefiler: `F8` neste feil, `Ctrl+Shift+M` listen over problemer, `F2` gi nytt navn overalt, `F12` gå til der navnet er definert. Antall feil står nederst til høyre.
- Appen sier fra om nye versjoner mens den er åpen (den ser etter hver halvtime), ikke bare når den starter. Trykker du «Senere», står den nye versjonen ved versjonsnummeret nederst – klikk der for å oppdatere.
- Feilsøking: «Steg tilbake» (Shift+F10 eller knappen ved siden av «Neste linje») viser linja og variablene slik de var ved stoppet før – fint når det kommer en feilmelding eller noe rart skjer. Programmet spoles ikke tilbake; F10 går fram igjen, og F5 tar deg tilbake til nå. Variabler som nettopp ble endret, er markert. Når programmet er ferdig (eller krasjet), blir feilsøkingsvisningen stående, så du fortsatt kan gå tilbake gjennom stoppene.
- Feilsøking: Trykk ☆ ved en variabel (eller sett markøren på den i koden og trykk Shift+F9) for å fremheve den. Fremhevede variabler vises stort øverst i feilsøkingsvisningen, med verdien rett ved linja programmet står på, og de får hver sin farge i koden. De huskes til neste gang du feilsøker samme fil.
- Knappene i feilsøkingen har fått tekst under ikonene («Tilbake», «Neste linje», «Fortsett», «Gå inn», «Gå ut» …), så pilene ikke blandes sammen. «Gå ut» er grå når programmet ikke er inne i en funksjon – før kjørte den da bare programmet ferdig.
- Feilsøking av JavaScript: «Gå ut av funksjonen» i hovedprogrammet (eller et steg forbi siste linje) stopper ikke lenger inne i Node sin egen kode, men kjører videre til programmet er ferdig.

## 0.6.0 – 2026-10-03

- **Sikkerhet**: kode fra en mappe du ikke har kjørt kode fra før, kjøres først når du har sagt ja. Bilder fra nettet vises først når du klikker «Vis bildet». Før en fil overskrives, legges en sikkerhetskopi til side (høyreklikk en fil i filtreet → «Vis sikkerhetskopier»).

- **Hva er nytt**: etter hver oppdatering viser appen hva som er endret. Klikk på versjonsnummeret nederst for å se det igjen.
- Mattepanelet kommer fram mens du skriver en formel, og forsvinner etterpå. Σ-knappen viser det hele tiden, som før.
- Ny dialog **Hurtigtaster** (tastaturknappen øverst, eller høyreklikk på en knapp i verktøylinja): se og endre alle hurtigtaster, også tegnevinduets verktøytaster.
- Mattepanelet: likevektspil (⇌) under Kjemi.

## 0.5.0 – 2026-10-03

- Matte: formler med WYSIWYG-redigering (`Ctrl+M` i linja, `Ctrl+Shift+M` som blokk), mattepanel og egne hurtigtaster.
- Tegnevindu: eget program for diagrammer, koblet til notatene – UML-klasser, ER-modeller, piltyper og frihånd med klikk.
- Tegnevindu: Strek-verktøy for frie rette streker; streker og piler hekter seg på hjørner.
- Tegnevindu: flytt og endre størrelse med dra og slipp.

## 0.4.0 – 2026-10-02

Terminal i editoren (`Ctrl+J`). «Kjør i terminal» (`Ctrl+F5`) for programmer som leser input. Feilsøker for Python og JavaScript: stoppunkter, steg for steg, variabler. Bilder i notatene.

## 0.3.4 – 2026-10-02

Riktig innrykk i kode: Python får 4 mellomrom, Enter holder nivået, og Tab rykker inn til neste tabulatorstopp.

## 0.3.3 – 2026-10-01

Ryddigere filtre: linjer per mappenivå, ikoner for alle filer og roligere utseende.

## 0.3.2 – 2026-10-01

Kodeblokker viser ikke lenger ``` øverst eller nederst. Markøren hopper over de skjulte linjene. Statuslinja viser riktig lagringsmappe.

## 0.3.1 – 2026-10-01

Ingen røde stavekontroll-streker under kode i kodeblokker og inline kode.

## 0.3.0 – 2026-10-01

Grupper kan kobles til en mappe: filene vises i sidefeltet med undermapper, og nye dokumenter lagres der. Høyreklikk på en gruppe for valgene.

## 0.2.0 – 2026-10-01

Første versjon med automatiske oppdateringer. Faner og grupper, kodefiler med kjøring, kjørbare kodeblokker, autolagring og mer.
