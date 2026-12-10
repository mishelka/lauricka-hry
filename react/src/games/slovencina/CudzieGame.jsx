import { POZOR } from '../../data/tasks';
import WordFillGame from '../../atomic/WordFillGame';

const CUDZIE_GROUPS = Array.from({ length: Math.ceil(POZOR.length / 10) }, (_, index) => POZOR.slice(index * 10, (index + 1) * 10));
export const CUDZIE_LEVEL_COUNT = CUDZIE_GROUPS.length;

export default function CudzieGame() {
  return <WordFillGame title="Cudzie" gameId="cudzie" levelGroups={CUDZIE_GROUPS} />;
}
