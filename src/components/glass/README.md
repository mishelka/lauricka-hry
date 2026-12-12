# Glass · Lauričkine hry

Z koreňa repozitára: `npm ci`, potom `npm run dev:glass`.
Cvičná stránka je `/glass-atoms.html`, bez účtov, serverových dát a ukladania.
Produkčný `index.html` a starý projekt v `react/` ostávajú bez zmeny.

- `npm run check:glass` kontroluje typy.
- `npm run build:glass` zostaví samostatnú galériu do `dist-glass/`.
- Každý atóm má vlastný `.tsx` a lokálny responzívny `.module.scss`.
- `colors.scss` drží farby a päť paliet, `fonts.scss` typografiu,
  `sizes.scss` 8 px mriežku a `glass.scss` sklenený efekt.
- `FloatingBox` a `FloatingButton` neriadia svoju pozíciu.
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
