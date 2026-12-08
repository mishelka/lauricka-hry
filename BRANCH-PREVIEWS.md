# Zostavenia vetiev a produkcia

Každý push do pracovnej vetvy spustí workflow **Build branch preview** v GitHub Actions. Súbory zostavenia príslušného commitu nájdeš v sekcii **Artifacts** daného behu pod názvom `branch-preview-<SHA>`. Archív je k dispozícii sedem dní.

Archív obsahuje samostatné statické zostavenie aplikácie s koreňovou adresou `/`. V pracovnej vetve ho vytvoríš aj lokálne príkazom `npm run build:preview` z priečinka `react`.

## Práca z viacerých počítačov

Pri prvom pushi ulož vetvu na GitHub príkazom `git push -u origin <vetva>`. Pred zmenou počítača rozpracované zmeny commitni a pushni. Na druhom počítači sprav `git fetch origin` a otvor vetvu príkazom `git switch <vetva>`. Ak ju tam už máš, aktualizuj ju cez `git pull --ff-only`.

## Produkčné nasadenie

Po kontrole zostavenia a po schválení majiteľkou repozitára prepni na `main`, aktualizuj ho z `origin` a zlúč vybranú vetvu lokálne cez `git merge <vetva>`. Push do `main` spustí **Deploy GitHub Pages**, ktorý aktualizuje produkciu na pôvodnej adrese hry.
