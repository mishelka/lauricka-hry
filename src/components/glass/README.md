# Glass · Lauričkine hry

Z koreňa repozitára: `npm ci`, potom `npm run dev:glass`.
Cvičná stránka je `/glass-atoms.html`, bez účtov, serverových dát a ukladania.
Produkčný `index.html` a starý projekt v `react/` ostávajú bez zmeny.

- `npm run check:glass` kontroluje typy.
- `npm run build:glass` zostaví samostatnú galériu do `dist-glass/`.
- Každý atóm má vlastný `.tsx` a lokálny responzívny `.module.scss`.
- `colors.scss` drží farby a päť paliet, `fonts.scss` typografiu,
  `sizes.scss` 8 px mriežku a `glass.scss` sklenený efekt.
- `FloatingBox` a `FloatingButton` neriadia svoju pozíciu. Nízky `FloatingBox` používa výšku dvojnásobku spoločného polomeru `$radius-l`; vyšší panel používa stále ten istý polomer.
  `Menu` s `MenuItem` sú odkazy; selektor používa skupinu rádií.

Molekuly sú v `molecules/`. `GameCard` skladá základné komponenty
pre katalóg; ilustráciu dodá volajúci cez `artwork`. V galérii sa iba simuluje otvorenie hry.

## Závislosti

Galéria je samostatný cvičný vstup, nie súčasť hry. Zdieľané UI má
závislosť iba smerom k atómom a štýlovým premenným. Stav herných funkcií,
navigácia a ukladanie budú v príslušnej funkčnej časti (`features/`). Komponenty Glass na nich nezávisia. Kartu importuj z verejného
vstupu `molecules/GameCard`, nie z jej interných súborov.

Pri implementácii obrazoviek:
- `src/games/<game>/`: jadro a rozhranie konkrétnej hry vrátane jej testov.
- `src/features/<feature>/`: prierezové funkcie (prihlásenie, rodičovský režim).
- `src/pages/`: vstupné komponenty trás, ktoré skladajú hry, funkcie a UI.

Menu s `width="fill"` delí dostupnú šírku rovnomerne. Pri `width="content"`
menu obopína rovnaké položky odvodené od najširšieho obsahu.
`MainMenu` je molekula s tromi zónami; rovnaké krajné stĺpce držia
stred v osi. Vo veľmi úzkom priestore navigácia prejde do druhého riadka.

## Kde upraviť najčastejšie veci

| Chcem upraviť | Kde |
| --- | --- |
| Klasické tlačidlo s ikonou | `atoms/Button/`; `icon` je voliteľná a `iconPosition="start"\|"end"` určuje stranu. |
| Animáciu aktívnej položky | `atoms/SlidingSelection/` je spoločná pre selektor aj menu s `animateActive`. Skutočnú navigáciu určuje volajúci. |
| Rozdelenie pokroku v násobilke | `atoms/MasteryProgress/` berie počty príkladov, farby stavov sú v `colors.scss`. |
| Položku, názov, ikonu alebo poradie v navigácii | `molecules/GameMainMenu/GameNavigation.tsx` je zoznam pre spodné menu. Skutočné adresy dodáva obrazovka cez `hrefs`. |
| Nadpis, hry a profil v hornej lište | `molecules/GameMainMenu/`. Akcie tlačidiel dodáva obrazovka cez `onGames` a `onProfile`. |
| Mobilnú lištu Domova a Hier | `GameMainMenu` na mobile zobrazuje logo a zvuk; Profil je v `BottomMenu`. `molecules/MobileFilterDock/` nechá jednu skupinu rádií plynulo vystúpiť z obsahu a pripne ju medzi tlačidlá. Ukážky sú v `gallery/MainMenuSample/`. |
| Kedy sa pri posune zmení horná lišta | `molecules/MainMenu/MainMenu.module.scss`. `GameMainMenu/useCompactHeader.ts` sleduje, či horný okraj obsahu prešiel nad skrolovaciu plochu. |
| Pripnutie a bezpečný okraj spodného menu | `molecules/BottomMenu/`. Pripnutie je voliteľné (`sticky`), tri rovnaké šírky zabezpečuje atóm `Menu`. |
| Kartičku Pokračuj v hre | `molecules/ContinueGameCard/` skladá ilustráciu, text, pokrok a akciu. Ukážkové hry a obrázky na testovanie sú v `gallery/ContinueGameSample/`; skutočný stav dodá domovská obrazovka. |
| Výšku, oblúk rohu alebo prázdny pokrok na kartičke | `molecules/GameCard/GameCard.module.scss`. Slot pokroku ostáva aj bez ukazovateľa; rohový oblúk vychádza z polomeru akcie a jej odsadenia. |
| Stavy rastu v ukážke Vybraných slov | `gallery/AnimalInventory/animalGrowth.ts` drží názvy a súbory fáz; `AnimalGrowthStages.tsx` ich zobrazí. Prvých osem pozícií atlasu je v poradí po riadkoch, deviata fáza používa pôvodné dospelé zviera. |

Keď meníš vzhľad komponentu, začni v jeho `.module.scss`. Farby, typografiu
a rozmery, ktoré majú byť rovnaké na viacerých miestach, meň v spoločných
Sass premenných. Trasy, ukladanie hry a pravidlá odomykania nepatria do
galérie ani do navigačných komponentov.

Po úprave spusti `npm run check:glass` a `npm run build:glass`.
V galérii skús šírku približne 390 px a 768 px: obe menu musia zostať
ovládateľné bez posúvania do strán, aktívna položka sa musí označiť a
zvieratko musí mať deväť odlišiteľných fáz. Testovací náhľad nič
nezapisuje do účtov ani do pokroku.

## Samostatný herný prototyp

- `npm run dev` a otvor `/glass-game.html`. Galéria ostáva na `/glass-atoms.html`.
- `src/pages/` skladá štyri obrazovky (Domov, Hry, Pokroky a Profil). `src/features/prototype/` obsahuje katalóg a stav testovacieho profilu.
- `src/games/` obalí pôvodné herné jadrá do Glass bez prepisovania úloh, levelov a odmien. CSS pôvodných hier je obmedzené na hernú scénu.
- Prototyp na súkromnej adrese používa samostatné lokálne uloženie. Neprepájať ho so živými účtami ani nepublikovať do živej hry bez ďalšieho schválenia.
- `npm run check:glass` a `npm run build:glass` kontrolujú oba vstupy.
