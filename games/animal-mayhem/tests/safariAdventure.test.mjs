import assert from 'node:assert/strict';
import { SAFARI_STOPS, choiceCountForGrade, buildSafariStops } from '../src/logic/safariAdventure.js';

assert.equal(choiceCountForGrade(1), 3);
assert.equal(choiceCountForGrade(2), 4);
assert.equal(choiceCountForGrade(3), 5);

for (const grade of [1, 2, 3]) {
  const stops = buildSafariStops(grade);
  assert.equal(stops.length, SAFARI_STOPS);
  const places = new Set(stops.map((s) => s.place));
  assert.ok(places.has('farm') && places.has('jungle') && places.has('pond'), `grade ${grade} mixes all 3 places`);
  for (const s of stops) {
    assert.equal(s.choices.length, choiceCountForGrade(grade));
    assert.ok(s.choices.includes(s.animal));
    assert.equal(s.habitats.length, 6);
    assert.equal(s.foodChoices.length, 3);
    assert.ok(s.foodChoices.includes(s.foodArt));
  }
}
for (const stopsN of [3, 5, 7]) {
  assert.equal(buildSafariStops(1, Math.random, {}, stopsN).length, stopsN);
}
console.log('safariAdventure tests passed');
