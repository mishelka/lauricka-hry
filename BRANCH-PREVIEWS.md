# Zostavenia vetiev a produkcia

Každý push do pracovnej vetvy spustí workflow **Build branch preview** v GitHub Actions. Súbory zostavenia príslušného commitu nájdeš v sekcii **Artifacts** daného behu pod názvom `branch-preview-<SHA>`. Archív je k dispozícii sedem dní.

Archív obsahuje samostatné statické zostavenie aplikácie s koreňovou adresou `/`. V pracovnej vetve ho vytvoríš aj lokálne príkazom `npm run build:preview` z priečinka `react`.

Zmeny posielaj do `main` cez pull request. Jeho zlúčenie po kontrole spustí workflow **Deploy GitHub Pages**, ktorý aktualizuje produkciu na pôvodnej adrese hry. Pri kontrole porovnaj identifikátor commitu v pracovnej vetve s identifikátorom jej zostavenia.