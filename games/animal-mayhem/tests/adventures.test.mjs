import assert from 'node:assert/strict';
import { ANIMALS, LEVELS, LEVELS_BY_WORLD, WORLDS, SAFARI_TOUR } from '../src/logic/adventures.js';

assert.equal(LEVELS.length, 9);
assert.equal(Object.keys(ANIMALS).length, 43);
assert.equal(Object.keys(WORLDS).length, 3);
assert.equal(SAFARI_TOUR.length, 3);
assert.deepEqual(Object.fromEntries(Object.entries(LEVELS_BY_WORLD).map(([id, levels]) => [id, levels.length])), { farm: 3, jungle: 3, pond: 3 });

for (const animal of Object.values(ANIMALS)) {
  assert.ok(WORLDS[animal.home], `valid home for ${animal.id}`);
  assert.ok(animal.food && animal.foodArt, `food info for ${animal.id}`);
  assert.ok(animal.art && animal.sound, `art and sound for ${animal.id}`);
}
console.log('adventure tests passed');
