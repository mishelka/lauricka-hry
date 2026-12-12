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
