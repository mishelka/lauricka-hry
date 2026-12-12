export const categories = [
  { value: "all", label: "Všetko" },
  { value: "math", label: "Matematika" },
  { value: "slovak", label: "Slovenčina" },
] as const;
export type Category = typeof categories[number]["value"];

export const games = [
  { id: "plus", route: "/ratanie", title: "Plus a mínus", subject: "math", description: "Sčítanie a odčítanie", art: "addition", total: 10 },
  { id: "multiply", route: "/adaptivne-opakovanie", title: "Krát a deleno", subject: "math", description: "Adaptívny nekonečný mód", art: "multiply", total: 100 },
  { id: "flowers", route: "/kvietkova-pyramida", title: "Kvietky", subject: "math", description: "Pestuj záhradu s násobilkou", art: "flowers", total: 30 },
  { id: "yi", route: "/yi", title: "Mäkké či tvrdé?", subject: "slovak", description: "Rozlíš mäkké a tvrdé spoluhlásky", art: "letters", total: 1 },
  { id: "obojake", route: "/obojake", title: "Mäkké, tvrdé, obojaké", subject: "slovak", description: "Rozoznaj obojaké spoluhlásky", art: "letters", total: 1 },
  { id: "words", route: "/vybrane-b", title: "Vybrané slová", subject: "slovak", description: "Precvič si vybrané slová po B, M, P, R, S, V a Z", art: "words", total: 63 },
  { id: "slova", route: "/slova", title: "Doplň i/y", subject: "slovak", description: "Vyber správne písmeno", art: "letters", total: 8 },
  { id: "cudzie", route: "/cudzie", title: "Cudzie slová", subject: "slovak", description: "Precvič si pravopis", art: "letters", total: 1 },
  { id: "doplnovacky", route: "/doplnovacky", title: "i/y po spoluhláskach", subject: "slovak", description: "Doplň písmená do slov a viet", art: "letters", total: 22 },
  { id: "block", route: "/block-out", title: "Block Out", subject: "slovak", description: "Herná odmena za tréning", art: "puzzle", total: null },
] as const;
export type Game = typeof games[number];
export type GameArt = Game["art"];
