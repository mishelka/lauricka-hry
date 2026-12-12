import type { CSSProperties } from "react";
import { AnimalGrowthStages } from "./AnimalGrowthStages";
import { gridPosition } from "./animalGrowth";
import { Badge, Card, Typography } from "../../atoms";
import s from "./AnimalInventory.module.scss";

const ends = new URL("./assets/animals-ends.webp", import.meta.url).href;
const middle = new URL("./assets/animals-middle.webp", import.meta.url).href;

const animals = [
  { id: "ant", name: "Mravček", position: 0, atlas: "ends" },
  { id: "mouse", name: "Myška", position: 1, atlas: "middle" },
  { id: "suslik", name: "Syseľ", position: 4, atlas: "middle" },
  { id: "chameleon", name: "Chameleón", position: 6, atlas: "middle" },
  { id: "otter", name: "Vydra", position: 5, atlas: "middle" },
  { id: "peacock", name: "Páv", position: 2, atlas: "middle" },
  { id: "lynx", name: "Rys", position: 3, atlas: "middle" },
  { id: "buffalo", name: "Byvol", position: 0, atlas: "middle" },
  { id: "lion", name: "Levík", position: 1, atlas: "ends" },
] as const;

function adultStyle({ atlas, position }: typeof animals[number]): CSSProperties {
  const isEnd = atlas === "ends";
  return {
    backgroundImage: `url("${isEnd ? ends : middle}")`,
    backgroundSize: isEnd ? "200% 100%" : "300% 300%",
    backgroundPosition: isEnd ? `${100 * position}% 0%` : gridPosition(position),
  };
}
const [first, ...others] = animals;
const firstPreview = { ...first, adultStyle: adultStyle(first) };
const otherPreviews = others.map(animal => ({ ...animal, adultStyle: adultStyle(animal) }));

export function AnimalInventory() {
  return <Card className={s.root} aria-labelledby="animal-inventory-title">
    <div className={s.header}>
      <Badge tone="violet">Vybrané slová</Badge>
      <h2 className={s.title} id="animal-inventory-title">Zvieratká</h2>
      <Typography>Čím viac úrovní Vybraných slov hráč zvládne, tým vzácnejšie zvieratko získa. Toto je ukážkové poradie od prvej po poslednú odmenu.</Typography>
    </div>
    <AnimalGrowthStages animals={[firstPreview, ...otherPreviews]} />
    <section className={s.adultOverview}>
      <h3 className={s.title}>Prehľad dospelých zvieratiek</h3>
      <ol className={s.list}>
      {animals.map((animal, index) => {
        const { name, atlas } = animal;
        const isEnd = atlas === "ends";
        return <li className={s.tile} key={name}>
          <div className={s.sprite} aria-hidden="true" style={adultStyle(animal)} />
          <span className={s.name}>{name}</span>
          {isEnd && <span className={s.caption}>{index === 0 ? "Prvá odmena" : "Posledná odmena"}</span>}
        </li>;
      })}
      </ol>
    </section>
  </Card>;
}
