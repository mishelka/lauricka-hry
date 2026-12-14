import { useId, useState } from "react";
import { Badge, Button, Card, Icon } from "../../components/glass/atoms";
import { PYRAMID_PLANTS } from "../../../react/src/games/matematika/pyramidPlants.js";
import { PYRAMID_GARDEN_SIZE, PYRAMID_TIERS } from "../../../react/src/games/matematika/pyramidGardenTiers.js";
import { PlantDetail } from "./PlantDetail";
import { PlantSeed, PlantSeedCredit } from "./PlantSeed";
import { herbPlants } from "./herbPlants";
import s from "./PlantsProgress.module.scss";

const tones = ["mint", "violet", "sky"] as const;
const total = PYRAMID_PLANTS.length + herbPlants.length;
type FlowerSlot = { id: string; name: string; index: number; grown: boolean; next: boolean; herb?: undefined };
type HerbSlot = typeof herbPlants[number] & { grown: boolean; next: boolean; index?: undefined };
type Slot = FlowerSlot | HerbSlot;

export function PlantsProgress({ finished, plusLevels, previewCount, onPlay, onPlayHerbs }: {
  finished: readonly number[]; plusLevels: readonly boolean[]; previewCount?: number; onPlay: () => void; onPlayHerbs: () => void;
}) {
  const title = useId();
  const [selected, select] = useState<Slot | null>(null);
  const completed = new Set(previewCount === undefined ? finished : PYRAMID_PLANTS.slice(0, previewCount).map((_, index) => index + 1));
  const next = PYRAMID_PLANTS.findIndex((_, index) => !completed.has(index + 1));
  const nextHerb = herbPlants.findIndex((_, index) => !plusLevels[index]);
  const fullPreview = previewCount === Number.POSITIVE_INFINITY;
  const herbSlots: HerbSlot[] = herbPlants.map((plant, index) => ({
    ...plant, grown: fullPreview || Boolean(plusLevels[index]), next: !fullPreview && index === nextHerb,
  }));
  const count = completed.size + herbSlots.filter(plant => plant.grown).length;
  const gardens = [{
    name: "Bylinková záhradka", tone: "herbs", subtitle: "Plus a mínus", plants: herbSlots as Slot[],
    unlocked: true, play: onPlayHerbs, lockedNote: "",
  }, ...PYRAMID_TIERS.flatMap(({ title: name, maxTable: factor }, index) => {
    const first = index * PYRAMID_GARDEN_SIZE;
    const plants: FlowerSlot[] = PYRAMID_PLANTS.slice(first, first + PYRAMID_GARDEN_SIZE).map((flower, offset) => {
      const slot = first + offset;
      return { id: flower.id, name: flower.name, index: slot, grown: completed.has(slot + 1), next: slot === next };
    });
    if (!plants.length) return [];
    return [{
      name, tone: tones[index % tones.length], subtitle: `Násobenie a delenie do ${factor}`, plants: plants as Slot[],
      unlocked: next === -1 || next >= first || plants.some(plant => plant.grown), play: onPlay,
      lockedNote: `Odomkne sa, keď nazbieraš všetky kvietky v záhradke ${index + 1}.`,
    }];
  })];

  return <div className={s.root}>
    <header className={s.heading}><h2 id="progress-area-heading">Rastlinky</h2>
      <Badge className={s.total} tone="neutral"><strong>{count}/{total}</strong><span>rastliniek</span></Badge>
      {previewCount !== undefined && <Badge tone="neutral">Ukážka</Badge>}
    </header>
    {gardens.map(({ name, tone, subtitle, plants, unlocked, play, lockedNote }, index) => {
      const grown = plants.filter(plant => plant.grown).length;
      const current = plants.find(plant => plant.next);
      const heading = title + "-" + index;

      return <Card key={name} className={s.garden} hoverable={false} aria-labelledby={heading} data-tone={tone} data-locked={!unlocked}>
        <header className={s.gardenHeading}>
          <div>
            <p className={s.kicker}>Záhradka {index + 1}</p>
            <h3 id={heading}>{name}</h3>
            <p className={s.subtitle}>{subtitle}</p>
          </div>
          <Badge className={s.badge}><Icon name={!unlocked ? "lock" : grown === plants.length ? "check" : "plant"} size="s" />
            <strong>{grown}/{plants.length}</strong><span>{!unlocked ? "Zamknutá" : grown === plants.length ? "Hotová" : "Rozkvitá"}</span>
          </Badge>
        </header>
        <div className={s.divider} aria-hidden="true" />
        <ol className={s.bed} aria-label={`Rastlinky: ${name}`}>
          {plants.map(plant => <li key={plant.id}>
            {plant.grown ? <Button variant="quiet" className={`${s.spot} ${s.grown}`}
              aria-label={plant.name} aria-haspopup="dialog" onClick={() => select(plant)}>
              {plant.herb ? plant.herb.portrait
                ? <img className={s.herbPortrait} src={plant.herb.portrait} alt="" />
                : <Icon name="plant" />
                : <span className={s.portrait} aria-hidden="true"
                  style={{ backgroundPosition: `${plant.index % 6 * 20}% ${Math.floor(plant.index / 6) * 25}%` }} />}
            </Button> : plant.next ? <Button variant="quiet" className={`${s.spot} ${s.next}`} onClick={play}
              aria-label={`Poliať semiačko: ${plant.name}`}>
              {plant.herb ? <Icon name="plant" /> : <PlantSeed flower={plant.name} />}
              <span className={s.playIcon}><Icon name="chevron" size="s" /></span>
            </Button> : <span className={`${s.spot} ${s.empty}`}>
              <span className={s.srOnly}>{plant.name}: {unlocked ? "ešte nevypestovaná" : "zamknutá"}</span>
            </span>}
          </li>)}
        </ol>
        <div className={s.note}>
          {!unlocked ? <p>{lockedNote}</p>
            : current ? <p>Na rade: <strong>{current.name}</strong>. Ťukni na semiačko a polej ho.</p>
              : <p>Ťukni na rastlinku a spoznaj ju zblízka.</p>}
          {current && !current.herb && <PlantSeedCredit flower={current.name} />}
        </div>
      </Card>;
    })}
    {(next >= 0 || !fullPreview && nextHerb >= 0) && <Button className={s.playMore} variant="secondary"
      onClick={!fullPreview && nextHerb >= 0 ? onPlayHerbs : onPlay}>
      <Icon name="plant" size="s" /> Polievať ďalej <Icon name="chevron" size="s" />
    </Button>}
    {selected && <PlantDetail flower={selected.name} plantId={selected.id} index={selected.index}
      extra={selected.herb} onClose={() => select(null)} />}
  </div>;
}
