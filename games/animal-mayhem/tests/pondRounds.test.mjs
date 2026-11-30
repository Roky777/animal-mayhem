import assert from 'node:assert/strict';
import { POND_QUESTIONS_PER_ROUND, getPondRoundKind, buildPondQuestions } from '../src/logic/pondRounds.js';

assert.equal(getPondRoundKind(1, 0), 'bird-calls');
assert.equal(getPondRoundKind(1, 1), 'bird-homes');
assert.equal(getPondRoundKind(2, 0), 'bird-or-insect');
assert.equal(getPondRoundKind(2, 1), 'insects-and-homes');
assert.equal(getPondRoundKind(3, 0), 'life-cycles');
assert.equal(getPondRoundKind(3, 1), 'pond-chain-needs');

for (const kind of ['bird-calls', 'bird-homes', 'bird-or-insect', 'insects-and-homes', 'life-cycles', 'pond-chain-needs']) {
  const qs = buildPondQuestions(kind);
  assert.equal(qs.length, POND_QUESTIONS_PER_ROUND, `${kind} has 5 questions`);
}
for (const n of [3, 5, 8]) {
  assert.equal(buildPondQuestions('bird-calls', Math.random, {}, n).length, n);
  assert.equal(buildPondQuestions('life-cycles', Math.random, {}, n).length, n);
}
console.log('pondRounds tests passed');
