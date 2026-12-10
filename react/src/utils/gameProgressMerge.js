function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function maximum(local, incoming) {
  return Number.isFinite(local) && Number.isFinite(incoming) ? Math.max(local, incoming) : local ?? incoming;
}

function mergeScores(local, incoming) {
  if (!Array.isArray(local) || !Array.isArray(incoming)) return local ?? incoming;
  return Array.from({ length: Math.max(local.length, incoming.length) }, (_, index) => maximum(local[index], incoming[index]));
}

function mergeRecords(local, incoming, merge) {
  if (!object(local) || !object(incoming)) return local ?? incoming;
  const result = { ...incoming, ...local };
  for (const key of Object.keys(local)) {
    if (Object.hasOwn(incoming, key)) {
      Object.defineProperty(result, key, { value: merge(local[key], incoming[key]), enumerable: true, configurable: true, writable: true });
    }
  }
  return result;
}

function mergeFact(local, incoming) {
  if (!object(local) || !object(incoming)) return local ?? incoming;
  return {
    ...incoming, ...local,
    correct: maximum(local.correct, incoming.correct),
    wrong: maximum(local.wrong, incoming.wrong),
    streak: maximum(local.streak, incoming.streak)
  };
}

function mergeGame(local, incoming) {
  if (!object(local) || !object(incoming)) return local ?? incoming;
  return {
    ...incoming, ...local,
    bestStars: maximum(local.bestStars, incoming.bestStars),
    levelStars: mergeScores(local.levelStars, incoming.levelStars),
    levelPlays: mergeScores(local.levelPlays, incoming.levelPlays),
    savedStates: { ...incoming.savedStates, ...local.savedStates },
    adaptive: mergeRecords(local.adaptive, incoming.adaptive, mergeFact)
  };
}

function mergePlayer(local, incoming) {
  return {
    ...incoming, ...local,
    playerName: local.playerName?.trim?.() ? local.playerName : incoming.playerName ?? local.playerName,
    games: mergeRecords(local.games, incoming.games, mergeGame),
    smileys: [...new Set([...(Array.isArray(local.smileys) ? local.smileys : []), ...(Array.isArray(incoming.smileys) ? incoming.smileys : [])])],
    oneTimeUnlocks: mergeRecords(local.oneTimeUnlocks, incoming.oneTimeUnlocks, (here, there) => here || there),
    localProgressBackups: mergeRecords(local.localProgressBackups, incoming.localProgressBackups, (here, there) => here ?? there)
  };
}

function completedFlowers(garden) {
  const legacy = garden.legacyFlowers ?? garden.flowers;
  return Math.min(6, legacy) + garden.flowers - legacy;
}

function mergeGarden(local, incoming) {
  const localCompleted = completedFlowers(local);
  const incomingCompleted = completedFlowers(incoming);
  const next = incomingCompleted > localCompleted ? incoming : local;
  const legacyFlowers = Math.max(local.legacyFlowers ?? local.flowers, incoming.legacyFlowers ?? incoming.flowers);
  return {
    ...next,
    legacyFlowers,
    flowers: legacyFlowers + Math.max(localCompleted, incomingCompleted) - Math.min(6, legacyFlowers)
  };
}

function parse(raw, validate) {
  try {
    const value = JSON.parse(raw);
    if (validate(value)) return value;
  } catch {
    // Invalid saves are never used as replacement data.
  }
  return undefined;
}

const gardenRecord = value => object(value) && Number.isSafeInteger(value.flowers) && value.flowers >= 0
  && Array.isArray(value.rows) && Array.isArray(value.solved) && Array.isArray(value.missed);

export function mergeProgressField(field, local, incoming) {
  if (local === incoming) return local;
  if (field === 'player' || field === 'pyramid') {
    const validate = field === 'player' ? object : gardenRecord;
    const remote = parse(incoming, validate);
    if (!remote) throw new Error('Záloha obsahuje poškodené herné údaje.');
    if (local === null) return incoming;
    const existing = parse(local, validate);
    if (!existing) return local;
    return JSON.stringify(field === 'player' ? mergePlayer(existing, remote) : mergeGarden(existing, remote));
  }
  if (field.startsWith('slovaLevels')) {
    const remote = parse(incoming, Array.isArray);
    if (!remote) throw new Error('Záloha obsahuje poškodený zoznam úrovní.');
    if (local === null) return incoming;
    const existing = parse(local, Array.isArray);
    return existing ? JSON.stringify(mergeScores(existing, remote)) : local;
  }
  if (field.includes('Stars')) {
    const remote = parse(incoming, Number.isFinite);
    if (remote === undefined) throw new Error('Záloha obsahuje neplatný počet hviezdičiek.');
    const existing = local === null ? 0 : parse(local, Number.isFinite);
    return existing === undefined ? local : String(Math.max(existing, remote));
  }
  return local ?? incoming;
}
