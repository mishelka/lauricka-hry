// The queue is separate from game saves and never travels in backups or imports.
let capture = null;

export function recordCompletedPlay(game, { level, stars, previousBestStars } = {}) {
  capture?.({ game, kind: 'completed', level, stars, previousBestStars });
}

export function recordPracticeDay(game) {
  capture?.({ game, kind: 'practice' });
}

export function connectPlayHistory({ accountId, submit, stillOwns, host = window }) {
  let storage;
  try { storage = host.localStorage; } catch { return () => {}; }
  const prefix = 'lauricka-play-history:' + accountId + ':';
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bratislava' });
  const practiceDays = new Set();
  let active = true;
  let running = false;
  let timer;

  function schedule(delay = 0) {
    if (!active || running) return;
    host.clearTimeout(timer);
    timer = host.setTimeout(flush, delay);
  }

  function record(data) {
    if (!active || !stillOwns()) return;
    const playedAt = Date.now();
    try {
      const isPractice = data.kind === 'practice';
      const eventId = isPractice
        ? `practice:${data.game}:${date.format(playedAt)}` : host.crypto.randomUUID();
      if (isPractice && practiceDays.has(eventId)) return;
      const key = prefix + eventId;
      if (!storage.getItem(key)) storage.setItem(key, JSON.stringify({ ...data, eventId, playedAt }));
      if (isPractice) practiceDays.add(eventId);
      schedule();
    } catch { /* History must not interrupt the game. */ }
  }

  async function flush() {
    if (!active || running || !stillOwns() || host.navigator.onLine === false) return;
    running = true;
    let delay;
    try {
      const batch = [];
      for (let i = 0; i < storage.length && batch.length < 24; i++) {
        const key = storage.key(i);
        if (!key?.startsWith(prefix)) continue;
        try {
          const value = JSON.parse(storage.getItem(key));
          if (value?.eventId && key === prefix + value.eventId) batch.push(value);
        } catch { /* Ignore damaged local history entries. */ }
      }
      if (!batch.length || !stillOwns()) return;
      const acknowledged = await submit({ accountId, events: batch });
      if (!active || !stillOwns()) return;
      for (const { eventId } of batch) {
        if (acknowledged.includes(eventId)) storage.removeItem(prefix + eventId);
      }
      delay = acknowledged.length ? 0 : 30_000;
    } catch {
      delay = 30_000;
    } finally {
      running = false;
      if (delay !== undefined) schedule(delay);
    }
  }

  const wake = () => schedule();
  const storageChanged = event => { if (event.key?.startsWith(prefix)) wake(); };
  capture = record;
  host.addEventListener('online', wake);
  host.addEventListener('pageshow', wake);
  host.addEventListener('storage', storageChanged);
  schedule();
  return () => {
    if (capture === record) capture = null;
    active = false;
    host.clearTimeout(timer);
    host.removeEventListener('online', wake);
    host.removeEventListener('pageshow', wake);
    host.removeEventListener('storage', storageChanged);
  };
}
