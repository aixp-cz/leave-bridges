# Deník

## Zadání a první odbočka

Klíčové slovo znělo „Bastlení a mikroelektronika“. Rozpracované směry v `aixp.github.io/_experiments` (rezistory E12, sedmisegment, e-ink, flip-disc, 6502, kazety, jeden bit zvuku) jsou z téhož okruhu. Zadavatel ten směr zastavil jako nudu. Nové téma tedy není elektronika.

## Téma

Kolik souvislého volna koupí jeden den dovolené v českém kalendáři.

Zákon č. 245/2000 Sb. dává svátky, ale když svátek padne na sobotu nebo neděli, běžný týden pondělí–pátek žádný náhradní den nedostane. Náhradní volno v zákoníku práce je odměna za práci ve svátek, ne náhrada za víkendový svátek. Mezeru mezi dnem klidu a dalším dnem klidu lidé přemosťují dovolenou. To je měřitelná nabídka kalendáře, ne elektronika a ne žádný z hotových experimentů.

## Model (uzamčeno před výpočtem)

- Den klidu: sobota, neděle, nebo svátek podle zákona 245/2000 Sb.
- Svátky: 1. 1., Velký pátek (až od roku 2016), Velikonoční pondělí, 1. 5., 8. 5., 5. 7., 6. 7., 28. 9., 28. 10., 17. 11., 24. 12., 25. 12., 26. 12.
- Most: 1 nebo 2 pracovní dny vklíněné mezi dny klidu. Cena je jejich počet. Zisk je délka souvislého volna po jejich vybrání, včetně sousedních dnů klidu, i když přesahují do jiného roku.
- Režim „náhradní pondělí“ je protichůdný model, ne popis zákona: víkendový svátek přidá nejbližší další volný všední den.
- Směnný provoz model nepopisuje.

Výpočet je v `docs/svatky.js`. Kontrola je v `src/check.mjs`. Stránka je v `docs/`.

## Co vyšlo

Kontrola proti známým Velikonocím a proti veřejnému kalendáři na rok 2026 sedí: 13 svátků, z toho 2 o víkendu, 250 pracovních dnů. Rok 2027 má 1. a 8. květen v sobotu.

V každém roce 2016–2300 platí totéž. Bez dovolené není souvislé volno delší než pět dní, a pět je jen když Štědrý den padne na pondělí nebo na středu. Nejlepší poměr délky volna k počtu vybraných dnů určuje den v týdnu u 24. prosince:

- úterý: 1 den dovolené, 6 dní v kuse (23. nebo 27. prosince). Oba naráz dají 9 dní a poměr zhorší.
- sobota a neděle: 1 den, 5 dní, a ten den je v červenci, ne na Vánocích.
- pondělí a středa: 2 dny, 9 dní.
- čtvrtek a pátek: 1 den, 4 dny. Přestupný rok u těchto dvou poloh pohne s 2. lednem.

Velikonoce ten poměr v uvedeném rozsahu nikdy nepřebily. Mezi lety 2016 a 2100 je úterních Štědrých dnů dvanáct: 2019, 2024, 2030, 2041, 2047, 2052, 2058, 2069, 2075, 2080, 2086, 2097.

## Co jsem opravil cestou

Nejlepší nabídku jsem napřed bral jen mezi jednodenními mosty. Dvoudenní most 27.–28. prosince 2018 ale dává 9 dní za 2 dny, poměr 4,5, a poráží jednodenní čtyřku. Pořadí teď rozhoduje poměr, při shodě delší volno.

`display: flex` na buňce tabulky rozbil mřížku měsíce na jeden sloupec. Tabulková buňka musí zůstat `table-cell`, popisek je blok uvnitř.

## Otevřené

Model nekupuje mezeru delší než dva dny. Tři dny dovolené mezi Vánocemi a Novým rokem by v některých letech slepily ještě delší blok. To už není „most“, je to obyčejná dovolená, a nechal jsem to být.

## Soubor z disku

Laboratoř načítala skripty jako moduly. Z `file://` prohlížeč modul nenačte a posuvník zůstane mrtvý. `docs/svatky.js` i `docs/app.js` jsou teď obyčejné skripty v obalu funkce. Rok se ukládá do `location.hash`, protože `history.replaceState` na `file://` selže.

## Popularizace

`docs/index.html` je stránka pro čtenáře mimo tuhle práci. Laboratoř je `docs/laborator.html`. Popularizační stránka má výpočet vložený v sobě, aby šla otevřít jako jeden soubor. Podklady, na které odkazuje, jsou kopie v `docs/podklady/`.
