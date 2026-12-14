// One tier is one garden. Append new tiers; existing level and plant slots stay stable.
export const PYRAMID_GARDEN_SIZE = 10;
export const PYRAMID_TIERS = [
  { title: "Lúčna záhradka", maxTable: 5, limits: [6, 12, 24, 50], guaranteedTables: [] },
  { title: "Pestrá záhradka", maxTable: 7, limits: [6, 12, 24, 42, 70], guaranteedTables: [] },
  { title: "Záhradka vzácností", maxTable: 10, limits: [6, 12, 24, 42, 63, 100], guaranteedTables: [[8, 2], [9, 3], [10, 4]] },
];
