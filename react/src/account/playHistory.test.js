import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { connectPlayHistory, recordCompletedPlay, recordPracticeDay } from './playHistory.js';

function fixture() {
  const values = new Map();
  const host = new EventTarget();
  host.navigator = { onLine: false };
  host.crypto = { randomUUID };
  host.setTimeout = setTimeout;
  host.clearTimeout = clearTimeout;
  host.localStorage = {
    get length() { return values.size; },
    key: i => Array.from(values.keys())[i] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  return { host, values };
}

test('retains offline completions, deduplicates practice, and separates signed-in accounts', async () => {
  const { host, values } = fixture();
  let current = 'a';
  let uploads = [];
  let resolveUpload;
  const submit = async batch => {
    uploads.push(batch);
    resolveUpload?.();
    return batch.events.map(event => event.eventId);
  };
  const connect = accountId => connectPlayHistory({ accountId, submit, stillOwns: () => current === accountId, host });
  const a = connect('a');
  recordCompletedPlay('vybraneP', { level: 3, stars: 4, previousBestStars: 2 });
  recordPracticeDay('pyramidGarden');
  recordPracticeDay('pyramidGarden');
  assert.equal(values.size, 2);
  assert.equal(uploads.length, 0);
  current = 'b';
  recordCompletedPlay('yi');
  assert.equal(values.size, 2);
  a();
  const b = connect('b');
  b();
  current = 'a';
  const restored = connect('a');
  try {
    const uploaded = new Promise(resolve => { resolveUpload = resolve; });
    host.navigator.onLine = true;
    host.dispatchEvent(new Event('online'));
    await uploaded;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(uploads.length, 1);
    assert.equal(uploads[0].accountId, 'a');
    assert.equal(uploads[0].events.length, 2);
    assert.equal(uploads[0].events[0].previousBestStars, 2);
    assert.equal(values.size, 0);
  } finally { restored(); }
});
