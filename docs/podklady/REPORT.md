# Šest dní za jeden den dovolené

## Co jsem si vybral

Klíčové slovo znělo bastlení a mikroelektronika. Ten směr je mezi hotovými experimenty už několikrát a byl zastavený jako nuda. Vzal jsem český kalendář zaměstnance: kolik souvislého volna se dá slepit jedním nebo dvěma dny dovolené.

Zajímalo mě to, protože zákon dává svátky, ale když svátek padne na sobotu nebo neděli, běžný týden pondělí–pátek žádný den navíc nedostane. Mezera mezi dny klidu je tichá nabídka. Dá se změřit a nemá předem jasného vítěze.

## Co vzniklo

Výpočet je v `docs/svatky.js`. Celý kalendář je na `docs/laborator.html`. Shrnutí pro čtenáře, který u práce nebyl, je `docs/index.html`. Pro roky 1993–2100 nakreslí svátky, víkendy a nejlepší most. Nad tím je tabulka sedmi poloh Štědrého dne, protože od července do Vánoc mají pevné svátky stálý odstup. Den v týdnu u 24. prosince proto rozhodne i o červenci.

Výsledek, ověřený pro každý rok 2016–2300:

- Bez dovolené není souvislé volno delší než pět dní. Pět dní dají jen Vánoce, když je Štědrý den v pondělí nebo ve středu. Jinak jsou nejdelší čtyři dny.
- Jeden den dovolené slepí šest dní v kuse, právě když je Štědrý den v úterý. Stačí pondělí 23. prosince, nebo pátek 27. prosince. Do roku 2100 je takových roků dvanáct. Naposledy 2024, příště 2030.
- Když je Štědrý den v sobotu nebo v neděli, nejlepší jednodenní obchod je červencový: pět dní.
- Když je v pondělí nebo ve středu, vyplatí se dva dny dovolené a vznikne devět dní. Poměr 4,5 je horší než šest za jeden, lepší než čtyři za jeden.
- Velikonoce ten žebříček v uvedeném rozsahu nezmění. Od Velkého pátku po pondělí jsou vždy přesně čtyři dny.

Rok 2026, čtvrtek jako Štědrý den, je ta obyčejná čtyřka. Nejlepší výměna je 2. leden nebo 16. listopad. Pracovních dnů je 250, svátky ve všední den jsou jedenáct, dva padnou na víkend. To sedí s veřejným kalendářem. Rok 2016 navíc sedí na den: Velký pátek 25. března, 1. a 8. květen v neděli.

Poměr počítá délku souvislého volna včetně vybrané dovolené. Není to šest dnů volna zdarma. Jeden z těch dnů je dovolená.

## Co nefungovalo

První definice „nejlepšího mostu“ brala jen jeden den dovolené a řadila podle délky. Dvoudenní most kolem Vánoc 2018 (devět dní za dva dny) by v tom pořadí prohrál s kratší čtyřkou, přestože poměr má lepší. Pořadí teď určuje poměr.

Buňka kalendáře s `display: flex` přestala být buňkou tabulky a listopad se vyskládal do jednoho sloupce. Popisek „dov“ je teď blok uvnitř buňky, mřížka drží.

Třetí přepínač na stránce, náhradní všední den za víkendový svátek, není český zákon. Zákoník práce dává náhradní volno za práci ve svátek, ne za svátek, který připadl na víkend. Na stránce je to tak napsané.

## Čemu bych se věnoval dál

Most delší než dva dny jsem nekupoval. V letech, kdy mezi Štědrým dnem a Novým rokem zbydou tři pracovní dny, by tři dny dovolené slepily Vánoce s 1. lednem. To už je celý týden dovolené, ne most, ale dalo by se spočítat, ve kterém roce se takhle koupí nejvíc souvislých dnů na jeden den dovolené. A vedle toho směnný provoz, kterému víkendový svátek naopak přidá příplatek. Pro část lidí je „propadlý“ svátek výplata, ne ztráta.
