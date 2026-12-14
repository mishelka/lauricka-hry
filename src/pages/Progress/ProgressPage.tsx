import { MathProgress } from "./MathProgress";
import type { MathTables } from "./MathTablePicker";
import type { IconName } from "../../components/glass/atoms/Icon/Icon";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import { GrammarProgress } from "./GrammarProgress";
import { SmileysProgress } from "./SmileysProgress";
import { PlantsProgress } from "./PlantsProgress";
import style from "./ProgressPage.module.scss";

export const progressAreas = [
  { value: "math", label: "Násobilka", icon: "calculator" },
  { value: "smileys", label: "Smajlíky", icon: "smile" },
  { value: "words", label: "Gramatika", icon: "book" },
  { value: "plants", label: "Rastlinky", icon: "plant" },
] as const satisfies readonly { value: string; label: string; icon: IconName }[];
export type ProgressArea = typeof progressAreas[number]["value"];

export function ProgressPage({ results, area, gardenPreviewCount, onPlay, tables, table, onTableChange }: {
  results: PreviewProgress; area: ProgressArea; gardenPreviewCount?: number; onPlay: (route: string) => void;
  tables: MathTables; table: number; onTableChange: (table: number) => void;
}) {
  return <section className={style.root} aria-labelledby="progress-area-heading">
    {area !== "smileys" && area !== "plants" && <h2 className={area === "math" ? style.srOnly : style.heading} id="progress-area-heading">{progressAreas.find(option => option.value === area)?.label}</h2>}
    {area === "words" && <GrammarProgress results={results} onPlay={onPlay} />}
    {area === "math" && <MathProgress tables={tables} table={table} onTableChange={onTableChange} onPlay={() => onPlay("/adaptivne-opakovanie")} />}
    {area === "smileys" && <SmileysProgress smileys={results.smileys} />}
    {area === "plants" && <PlantsProgress finished={results.flowerLevels} plusLevels={results.plusLevels} onPlayHerbs={() => onPlay("/ratanie")} previewCount={gardenPreviewCount} onPlay={() => onPlay("/kvietkova-pyramida")} />}
  </section>;
}
