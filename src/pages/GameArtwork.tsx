import { Icon } from "../components/glass/atoms";
import type { GameArt } from "../features/prototype/catalog";
import style from "./GameArtwork.module.scss";

const robot = new URL("../components/glass/gallery/ContinueGameSample/assets/continue-robots.webp", import.meta.url).href;
const rabbit = new URL("../components/glass/gallery/AnimalInventory/assets/growth-rabbit.webp", import.meta.url).href;
const flowers = new URL("../../react/src/games/matematika/pyramid-plants/flower-collection.png", import.meta.url).href;

export function GameArtwork({ type }: { type: GameArt }) {
  if (type === "multiply" || type === "addition") {
    return <span aria-hidden="true" className={style.robot} style={{ backgroundImage: `url("${robot}")`, backgroundPosition: type === "multiply" ? "0% 50%" : "100% 50%" }} />;
  }
  if (type === "words") {
    return <span aria-hidden="true" className={style.rabbit} style={{ backgroundImage: `url("${rabbit}")` }} />;
  }
  if (type === "flowers") return <span aria-hidden="true" className={style.flowers}>
    {["0% 0%", "20% 33.333%", "40% 0%"].map(position =>
      <span key={position} style={{ backgroundImage: `url("${flowers}")`, backgroundPosition: position }} />)}
  </span>;
  return <span className={style.symbol} aria-hidden="true">
    {type === "letters" ? <><b>Y</b><i>i</i><b>Ý</b></> : <Icon name="game" size="xl" />}
  </span>;
}
