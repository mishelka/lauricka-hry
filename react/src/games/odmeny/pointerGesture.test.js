import test from 'node:test';
import assert from 'node:assert/strict';
import { captureBoardPointer, releaseBoardPointer, isDragReleaseClick } from './pointerGesture.js';

test('mouse and touch keep capture on the stable play area until release', () => {
  const captured = new Set();
  const element = {
    setPointerCapture: id => captured.add(id),
    hasPointerCapture: id => captured.has(id),
    releasePointerCapture: id => captured.delete(id)
  };
  captureBoardPointer(element, 7);
  assert(captured.has(7));
  releaseBoardPointer(element, 4);
  assert(captured.has(7));
  releaseBoardPointer(element, 7);
  assert.equal(captured.size, 0);
});

test('missing browser capture does not break fallback listeners', () => {
  assert.doesNotThrow(() => captureBoardPointer(null, 1));
  assert.doesNotThrow(() => captureBoardPointer({setPointerCapture() { throw new Error('Already released'); }}, 1));
});

const release = { pointerId: 7, clientX: 26, clientY: 680, at: 100 };

test('only the click synthesized for that drag is blocked', () => {
  assert.equal(isDragReleaseClick({ detail: 1, pointerId: 7 }, release, 130), true);
  assert.equal(isDragReleaseClick({ detail: 1, pointerId: 8 }, release, 130), false);
  assert.equal(isDragReleaseClick({ detail: 0, pointerId: 7 }, release, 130), false);
  assert.equal(isDragReleaseClick({ detail: 1, pointerId: 7 }, release, 470), false);
  assert.equal(isDragReleaseClick({ detail: 1, pointerId: 7 }, null, 130), false);
});

test('older MouseEvent clicks use the position of release for matching', () => {
  assert.equal(isDragReleaseClick({detail:1,clientX:27,clientY:683}, release, 140), true);
  assert.equal(isDragReleaseClick({detail:1,clientX:300,clientY:200}, release, 140), false);
});
