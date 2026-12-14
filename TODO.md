# CupiLupi Glass: čo chýba pred nasadením

Stav k 14. 12. 2026. Tento zoznam patrí do pracovnej vetvy. Zatiaľ nemeníme živú hru.

## Hotové v pracovnej verzii
- Glass vzhľad a navigácia: Domov, Hry, Pokroky a základný Profil; spoločné karty, filtre a horné/spodné menu.
- Pokroky: Násobilka, Smajlíky, Gramatika (Vybrané slová a Opakovanie), Rastlinky (záhradky, detaily a atlas).
- Plus a mínus do 10 a Písmenká sa dajú hrať v prototype. Násobenie a delenie so štyrmi možnosťami má zatiaľ len kartu; nie je to existujúce Krát a deleno.

## P0 – podmienky nasadenia
- [ ] **Účty a prístup.** Napojenie skutočného profilu a existujúceho PIN prihlásenia, registrácie, odhlásenia a prenosu medzi zariadeniami. Overiť automatické prihlásenie a správne oddelenie účtov. Profil Glass zatiaľ mení iba lokálne údaje.
- [ ] **Bezpečný prechod uložených hier.** Na testovacích účtoch overiť načítanie, zálohu a obnovu na dvoch zariadeniach. Zachovať existujúce rozhrané hry, hviezdy, kvietky, smajlíky, progres násobilky a Block Out. Stará karta/prepnutie zvuku nesmie prepísať novší pokrok. Odlíšiť nastavenia zariadenia od herného progresu.
- [ ] **Rodičovský mód.** Skutočný PIN a oprávnenia, výber úrovne a uloženie úprav. Počas rodičovského režimu nesmie ísť hrať ani vstúpiť do hry priamym odkazom. Glass zatiaľ iba prepína ukážkový stav.
- [ ] **Reálne údaje na Domove a v Pokrokoch.** Napojenie Tento týždeň na existujúcu históriu hrania (alebo ho dočasne skryť), žiadne demo čísla ani demo zápisy do skutočných profilov. Overiť nový/prázdny aj rozhraný profil a prechod po dokončení hry. Lokálne demo pre Vybrané slová dnes používa skutočný kľúč herného úložiska; pred produkciou držať ukážku úplne oddelene.
- [ ] **Predškoláci v produkcii.** Ak majú byť súčasťou štartu, rozhodnúť, ako sa priraďujú profilu a kam patrí ich progres. Dátum narodenia dnes slúži lokálne na odhad nástupu, nerozhoduje o hrách ani o skutočnej školskej dochádzke. Overiť slovenský hlas najmä na iPhone/iPade; nefungujúci hlas nesmie nechať hru nepoužiteľnú bez vysvetlenia.
- [ ] **Spustenie bez straty starej hry.** Samostatná testovacia zostava, smerovanie vrátane starých priamych odkazov, funkčný návrat z hry a odmeny. Prejsť reálny iPhone/Safari, tablet a desktop (vrátane šírky 390 px), dotyk, klávesnicu, znížené animácie, zmenu orientácie a vypnutý zvuk. Dohodnúť, čo sa prepne, a overiť možnosť návratu pred zmenou `main`.

## Ktoré obrazovky nie sú kompletne redizajnované
- [ ] **Účet a rodičovské obrazovky:** PIN prihlásenie/registrácia/odhlásenie, záloha a obnova, rodičovský PIN, voľba alebo správa hráča, editácia a potvrdenie pokroku. Profil má Glass základ, nie tieto plnohodnotné toky.
- [ ] **Vnútro hier a ich stavy:** Glass má spoločný obal, ale používa existujúce obrazovky hier. Treba prejsť Plus a mínus, Krát a deleno, Násobenie/Delenie do 5, Kvietkovú pyramídu, slovenské hry vrátane výberu úrovní Vybraných slov, Doplňovačiek a Opakovania, a Block Out. Zahŕňa štart, voľbu úrovne, samotné hranie, spätnú väzbu, výsledok, odmenu a návrat. Funkčné pôvodné obrazovky môžu dočasne zostať, ak prejdú testom a schválením.
- [ ] **Násobenie a delenie s výberom:** samostatná hra pre nižší level, pravidlá odomykania a prípadný samostatný progres. Figmový návrh má štyri možnosti, plávajúce ovládanie a glass panel. Nezamieňať s adaptívnym Krát a deleno.
- [ ] **Galéria odmien:** prejsť cestu k Block Out a k zvieratkám z Vybraných slov mimo testovacej galérie. Rastlinky a Smajlíky už majú sekcie v Pokrokoch.

## Môže počkať, ak nie je súčasťou prvého vydania
- [ ] Nový systém levelu hráča a ďalšie učivo; písané písmenká až pre prvákov.
- [ ] Ďalšie záhradky a chýbajúce fotografie semien v atlase.
- [ ] Block Out od levelu 26 a zmena počítania dvojfarebných blokov. Zachovať uložené dosky, overiť okamžité Undo/obnovu a znovu prejsť dotknuté levely.

**Odporúčané poradie:** účty a bezpečnosť progresu → rodičovský režim → pravdivé údaje → test kompatibility → až potom prepnutie produkcie. Zvyšok dizajnu hier sa môže dokončovať postupne.
