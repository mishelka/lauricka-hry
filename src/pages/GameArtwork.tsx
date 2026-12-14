import { Icon } from "../components/glass/atoms";
import type { GameArt } from "../features/prototype/catalog";
import style from "./GameArtwork.module.scss";

const defaultTile = { addition: "0% 0%", multiply: "50% 0%", words: "100% 50%", flowers: "100% 0%" } as const;

export function GameArtwork({ type, tile, lower }: { type: GameArt; tile?: string; lower?: boolean }) {
  const figmaTile = tile ?? (type in defaultTile ? defaultTile[type as keyof typeof defaultTile] : undefined);
  if (figmaTile) return <span aria-hidden="true" className={style.sprite} data-game-sprite data-position={lower ? "lower" : undefined} style={{ backgroundPosition: figmaTile }} />;
  return <span className={style.symbol} aria-hidden="true">
    {type === "letters" ? <><b>Y</b><i>i</i><b>Ý</b></> : <Icon name="game" size="xl" />}
  </span>;
}
