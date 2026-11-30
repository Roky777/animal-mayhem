import assert from 'node:assert/strict';
import {
  ANIMAL_IDS, createProgress, setGrade, setLastPlace, discoverAnimal,
  beginLevel, attemptCount, retryAssist, retryGoal, completeLevel, isComplete, placeStars, nextPlaceLevel,
} from '../src/logic/progress.js';

assert.equal(ANIMAL_IDS.length, 43);

const empty = createProgress({ stickers: ['not-a-level', 'farm-apple', 'farm-apple'], discovered: ['cow', 'cow', 'alien'], grade: 2 });
assert.deepEqual(empty.stickers, ['farm-apple']);
assert.deepEqual(empty.discovered, ['cow']);
assert.equal(empty.grade, 2);

const g3 = setGrade(empty, 3);
assert.equal(g3.grade, 3);
assert.equal(setLastPlace(g3, 'pond').lastPlace, 'pond');

const found = discoverAnimal(g3, 'frog');
assert.deepEqual(found.discovered, ['cow', 'frog']);
assert.deepEqual(discoverAnimal(found, 'frog').discovered, ['cow', 'frog']);

const next = completeLevel(found, 'jungle-banana');
assert.equal(isComplete(next, 'jungle-banana'), true);
assert.equal(placeStars(next, 'farm'), 1);
assert.equal(placeStars(next, 'jungle'), 1);
assert.equal(placeStars(next, 'pond'), 0);
assert.equal(nextPlaceLevel(next, 'farm'), 'farm-muddy-pig');

let tries = beginLevel(next, 'pond-frog'); // grade 3 => baseGoal 5 -> scaled 6
assert.equal(attemptCount(tries, 'pond-frog'), 1);
assert.equal(retryAssist(tries, 'pond-frog'), false);
assert.equal(retryGoal(5, tries, 'pond-frog'), 6);

tries = beginLevel(tries, 'pond-frog');
assert.equal(retryAssist(tries, 'pond-frog'), true);
assert.equal(retryGoal(5, tries, 'pond-frog'), 5);

const won = completeLevel(tries, 'pond-frog');
assert.equal(retryAssist(won, 'pond-frog'), false);
assert.equal(retryGoal(5, won, 'pond-frog'), 6);

// Grade 1 gentle scaling
const g1 = setGrade(empty, 1);
assert.equal(retryGoal(3, g1, 'jungle-banana'), 2);
console.log('progress tests passed');
