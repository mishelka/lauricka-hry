const ATLAS_COLUMNS = 4;
const ATLAS_ROWS = 4;

// An atlas contains four plants, left to right from first leaves to full bloom.
export function getAtlasGrowthFrame(atlasUrl, row, stage) {
  if (!Number.isInteger(row) || row < 0 || row >= ATLAS_ROWS
    || !Number.isInteger(stage) || stage < 1 || stage > ATLAS_COLUMNS) {
    throw new RangeError("Invalid flower atlas cell");
  }
  return {
    backgroundImage: `url("${atlasUrl}")`,
    backgroundSize: `${ATLAS_COLUMNS * 100}% ${ATLAS_ROWS * 100}%`,
    backgroundPosition: `${(stage - 1) * 100 / (ATLAS_COLUMNS - 1)}% ${row * 100 / (ATLAS_ROWS - 1)}%`
  };
}
