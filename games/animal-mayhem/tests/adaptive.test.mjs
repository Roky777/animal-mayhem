import assert from 'node:assert/strict';
import { adaptiveParams, pickAdaptiveChoices } from '../src/logic/adaptive.js';
import { createProgress, recordRoundResult } from '../src/logic/progress.js';

const p0 = createProgress();
assert.equal(p0.difficultyOffset, 0);

const easier = recordRoundResult(p0, 2);
assert.equal(easier.difficultyOffset, -1);
const ep = adaptiveParams(easier.difficultyOffset, 4);
assert.equal(ep.choiceCount, 2);
assert.equal(ep.playTwice, true);
assert.ok(ep.peekBoost > 0);
assert.ok(ep.dropRadiusBonus > 0);

const harder = recordRoundResult(easier, 0);
assert.equal(harder.difficultyOffset, 1);
const hp = adaptiveParams(harder.difficultyOffset, 3);
assert.equal(hp.choiceCount, 4);
assert.equal(hp.preferLookAlikes, true);
assert.equal(hp.moreHidden, true);

const choices = pickAdaptiveChoices('duck', ['duck', 'swan', 'cuckoo', 'cow', 'pig'], 3, true);
assert.equal(choices.length, 3);
assert.ok(choices.includes('duck'));
assert.ok(choices.includes('swan') || choices.includes('cuckoo'));

console.log('adaptive tests passed');
