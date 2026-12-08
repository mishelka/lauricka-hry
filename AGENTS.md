# Práca s vetvami

- Nové hry, funkcie a opravy rob v samostatnej vetve založenej na aktuálnom `origin/main`. Pri práci v Codexe používaj prefix `codex/`.
- Každú pracovnú vetvu pri prvom commite pushni na `origin` a nastav jej upstream (`git push -u origin <vetva>`). Pred prechodom na druhý počítač ulož rozpracované zmeny do commitu a pushni vetvu. Keď na nej pokračuješ, najprv stiahni posledné zmeny (`git pull --ff-only`).
- Pred odovzdaním spusti kontroly a pushni aktuálne commity. Po schválení alebo pokyne majiteľky repozitára zlúč potrebnú vetvu lokálne do aktuálneho `main` a pushni `main`. Pull requesty sa v tomto repozitári nepoužívajú.
- Produkcia sa publikuje na GitHub Pages z `main`. Pracovné vetvy sa zostavujú v GitHub Actions. Pri testovaní používaj oddelenú testovaciu databázu, ak je potrebná.

# Lokálny vývoj

Ak je k dispozícii používateľkin otvorený terminál, Vite spúšťaj a po páde obnovuj v tom istom termináli. Pred spustením over, či server už nebeží. Pri zmene vetvy použi oddelený checkout, ak v pôvodnom beží Vite alebo obsahuje rozpracované zmeny.
