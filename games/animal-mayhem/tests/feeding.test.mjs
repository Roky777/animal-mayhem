import assert from 'node:assert/strict';
import {
  createAnimal, feed, findDropTarget, createTree, shakeTree, growTree, clampDt, FULL_AT,
} from '../src/logic/feeding.js';

// feeding reactions and full cycle
const horse = createAnimal('horse', 0, 0);
assert.equal(feed(horse, 'apple'), 'love');
assert.equal(feed(horse, 'apple'), 'love');
assert.equal(feed(horse, 'apple'), 'full');
assert.equal(horse.eaten, 0);
assert.equal(FULL_AT, 3);
const cow = createAnimal('cow', 0, 0);
assert.equal(feed(cow, 'apple'), 'like');
assert.equal(feed(cow, 'rock'), 'nope');
assert.equal(cow.eaten, 1);

// drop target
const a = [createAnimal('cow', 100, 100), createAnimal('pig', 400, 100)];
assert.equal(findDropTarget(120, 110, a).id, 'cow');
assert.equal(findDropTarget(390, 90, a).id, 'pig');
assert.equal(findDropTarget(250, 600, a), null);

// tree
const t = createTree(2);
assert.equal(shakeTree(t, 0), 1);
assert.equal(shakeTree(t, 0), 1);
assert.equal(shakeTree(t, 0), 0);
assert.equal(shakeTree(createTree(3), 6, 6), 0);
assert.equal(growTree(t, 2.4, 2.5), 0);
assert.equal(growTree(t, 3, 2.5), 2); // 5.4s → 2 apples (capped at max 2)
assert.equal(t.apples, 2);

assert.equal(clampDt(0.5), 0.11);
assert.equal(clampDt(-1), 0);
console.log('feeding tests passed');
