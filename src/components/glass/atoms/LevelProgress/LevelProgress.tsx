import s from "./LevelProgress.module.scss";

export function LevelProgress({ levels, label }: { levels: readonly boolean[]; label: string }) {
  const completed = levels.filter(Boolean).length;
  return <div className={s.root} role="img" aria-label={`${label}: ${completed} z ${levels.length} levelov`}>
    {levels.map((done, index) => <span key={index} data-done={done || undefined} aria-hidden="true" />)}
  </div>;
}
