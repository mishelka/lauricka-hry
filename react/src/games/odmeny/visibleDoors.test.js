import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleDoors } from './visibleDoors.js';
const doors = ['red', 'white', 'green', 'blue', 'yellow', 'purple'].map(color => ({color}));
const shutter = { color:'purple', frozen:3, children:[{color:'white'}, {color:'blue', innerColor:'yellow'}] };
const initial = [{color:'red'}, {color:'white'}, {color:'green'}, shutter];
const of = blocks => visibleDoors(doors, blocks, initial).map(d=>d.color);

test('doors hide only once the final block of that color leaves', () => {
  assert.deepEqual(of(initial), ['red','white','green','blue','yellow','purple']);
  assert.deepEqual(of([{color:'red',exiting:true}, ...initial.slice(1)]), ['red','white','green','blue','yellow','purple']);
  assert.deepEqual(of(initial.slice(1)), ['white','green','blue','yellow','purple']);
});
test('a remaining piece behind a shutter or inside a shell keeps its exit visible', () => {
  assert.deepEqual(of([shutter]), ['white','blue','yellow','purple']);
  assert.deepEqual(of(shutter.children), ['white','blue','yellow','purple']);
  assert.deepEqual(of([{color:'yellow'}]), ['yellow','purple']);
});
test('undo, reset, and resume recalculate doors from the restored pieces', () => {
  const shrunk=of([{color:'green'}]);
  assert.deepEqual(shrunk, ['green','purple']);
  assert.deepEqual(of([{color:'red'}, {color:'green'}]), ['red','green','purple']);
  assert.deepEqual(of(initial), doors.map(d=>d.color));
  assert.equal(doors.length,6);
});
