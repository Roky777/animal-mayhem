import assert from 'node:assert/strict';
import {
  QUESTIONS_PER_ROUND, getFarmRoundKind, buildFarmQuestions,
} from '../src/logic/farmRounds.js';

assert.equal(getFarmRoundKind(1, 0), 'who-says-that');
assert.equal(getFarmRoundKind(1, 1), 'animal-homes');
assert.equal(getFarmRoundKind(2, 0), 'farm-food');
assert.equal(getFarmRoundKind(2, 1), 'baby-parent');
assert.equal(getFarmRoundKind(3, 0), 'give-us');
assert.equal(getFarmRoundKind(3, 1), 'animal-needs');

for (const kind of ['who-says-that', 'animal-homes', 'farm-food', 'baby-parent', 'give-us', 'animal-needs']) {
  const qs = buildFarmQuestions(kind);
  assert.equal(qs.length, QUESTIONS_PER_ROUND, `${kind} has 5 questions`);
  for (const q of qs) {
    assert.ok(q.soundAnimal, `${kind} question has soundAnimal`);
    assert.ok(q.answer !== undefined, `${kind} question has answer`);
    if (q.choices) {
      assert.equal(q.choices.length, 3, `${kind} has 3 choices`);
      assert.ok(q.choices.includes(q.answer), `${kind} choices include answer`);
    }
  }
}
for (const n of [3, 5, 8]) {
  assert.equal(buildFarmQuestions('who-says-that', Math.random, {}, n).length, n);
  assert.equal(buildFarmQuestions('farm-food', Math.random, {}, n).length, n);
}
console.log('farmRounds tests passed');
