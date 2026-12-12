import { Badge, Card, Typography } from "../../atoms";
import s from "./AnimalInventory.module.scss";

const ends = new URL("./assets/animals-ends.webp", import.meta.url).href;
const middle = new URL("./assets/animals-middle.webp", import.meta.url).href;

const animals = [
  { name: "Mravček", position: 0, atlas: "ends" },
  { name: "Myška", position: 1, atlas: "middle" },
  { name: "Syseľ", position: 4, atlas: "middle" },
  { name: "Chameleón", position: 6, atlas: "middle" },
  { name: "Vydra", position: 5, atlas: "middle" },
  { name: "Páv", position: 2, atlas: "middle" },
  { name: "Rys", position: 3, atlas: "middle" },
  { name: "Byvol", position: 0, atlas: "middle" },
  { name: "Levík", position: 1, atlas: "ends" },
] as const;

export function AnimalInventory() {
  return <Card className={s.root} aria-labelledby="animal-inventory-title">
    <div className={s.header}>
      <Badge tone="violet">Vybrané slová</Badge>
      <h2 className={s.title} id="animal-inventory-title">Zvieratká</h2>
      <Typography>Čím viac úrovní Vybraných slov hráč zvládne, tým vzácnejšie zvieratko získa. Toto je ukážkové poradie od prvej po poslednú odmenu.</Typography>
    </div>
    <ol className={s.list}>
      {animals.map(({ name, atlas, position }, index) => {
        const isEnd = atlas === "ends";
        return <li className={s.tile} key={name}>
          <div className={s.sprite} aria-hidden="true" style={{
            backgroundImage: `url("${isEnd ? ends : middle}")`,
            backgroundSize: isEnd ? "200% 100%" : "300% 300%",
            backgroundPosition: isEnd ? `${100 * position}% 0%` : `${50 * (position % 3)}% ${50 * Math.floor(position / 3)}%`,
          }} />
          <span className={s.name}>{name}</span>
          {isEnd && <span className={s.caption}>{index === 0 ? "Prvá odmena" : "Posledná odmena"}</span>}
        </li>;
      })}
    </ol>
  </Card>;
}
