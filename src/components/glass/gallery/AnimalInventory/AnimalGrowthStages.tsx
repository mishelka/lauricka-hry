import { useState, type CSSProperties } from "react";
import { Typography } from "../../atoms";
import { animalGrowth, gridPosition, growthAtlases, type AnimalId } from "./animalGrowth";
import s from "./AnimalGrowthStages.module.scss";

type PreviewAnimal = { id: AnimalId; name: string; adultStyle: CSSProperties };

export function AnimalGrowthStages({ animals }: { animals: readonly [PreviewAnimal, ...PreviewAnimal[]] }) {
  const [selected, setSelected] = useState<AnimalId>(animals[0].id);
  const animal = animals.find(entry => entry.id === selected) ?? animals[0];
  const labels = animalGrowth[animal.id];

  return <section className={s.root} aria-labelledby="animal-growth-title">
    <div className={s.header}>
      <h3 id="animal-growth-title" className={s.title}>Deväť fáz rastu</h3>
      <label className={s.control}>Zvieratko
        <select value={selected} onChange={event => {
          const chosen = animals.find(entry => entry.id === event.target.value);
          if (chosen) setSelected(chosen.id);
        }}>
          {animals.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
    </div>
    <Typography>Každý dokončený level posunie zvieratko o jednu fázu. Po deviatom je dospelé. Pri cicavcoch je vajíčko bunka, nie vajce so škrupinou.</Typography>
    <ol className={s.stages} aria-label={`Fázy rastu: ${animal.name}`}>
      {labels.map((label, index) => <li className={s.tile} key={label}>
        <span className={s.level}>Level {index + 1}</span>
        <span aria-hidden="true" className={s.sprite} style={index === 8 ? animal.adultStyle : {
          backgroundImage: `url("${growthAtlases[animal.id]}")`, backgroundSize: "300% 300%",
          backgroundPosition: gridPosition(index),
        }} />
        <span className={s.label}>{label}</span>
      </li>)}
    </ol>
  </section>;
}
