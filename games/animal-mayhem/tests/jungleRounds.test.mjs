import assert from 'node:assert/strict';
import { JUNGLE_QUESTIONS_PER_ROUND, getJungleRoundKind, buildJungleQuestions } from '../src/logic/jungleRounds.js';

assert.equal(getJungleRoundKind(1, 0), 'jungle-bush');
assert.equal(getJungleRoundKind(1, 1), 'wild-or-farm');
assert.equal(getJungleRoundKind(2, 0), 'habitats');
assert.equal(getJungleRoundKind(2, 1), 'food-groups');
assert.equal(getJungleRoundKind(3, 0), 'behaviour');
assert.equal(getJungleRoundKind(3, 1), 'food-chain');

for (const kind of ['jungle-bush', 'wild-or-farm', 'habitats', 'food-groups', 'behaviour', 'food-chain']) {
  const qs = buildJungleQuestions(kind);
  assert.equal(qs.length, JUNGLE_QUESTIONS_PER_ROUND, `${kind} has 5 questions`);
}
for (const n of [3, 5, 8]) {
  assert.equal(buildJungleQuestions('jungle-bush', Math.random, {}, n).length, n);
  assert.equal(buildJungleQuestions('food-chain', Math.random, {}, n).length, n);
}
console.log('jungleRounds tests passed');
