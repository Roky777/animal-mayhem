import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAY_WORLDS, createPlayState, playAction, nextPlay } from '../src/logic/sandboxLogic.js';

test('all nine playgrounds complete through scene actions and replay through all worlds',()=>{
  let state=createPlayState();
  assert.deepEqual([...new Set(PLAY_WORLDS.map(p=>p.world))],['farm','jungle','pond']);
  for(let stage=0;stage<PLAY_WORLDS.length;stage++){
    assert.equal(state.stage,stage);
    for(let id=0;id<3;id++)state=playAction(state,id).state;
    assert.equal(state.done.length,3);state=nextPlay(state);
  }
  assert.equal(state.stage,0);assert.equal(state.loops,1);assert.equal(state.unlocked.length,9);
});
test('repeated play actions do not double count or penalize a child',()=>{
  const state=playAction(createPlayState(),0).state;
  assert.equal(playAction(state,0).changed,false);
  assert.equal(playAction(state,99).changed,false);
  assert.deepEqual(nextPlay(state),state);
  assert.equal('mistakes' in state,false);
});
test('playground progress restores safe, bounded values',()=>{
  const state=createPlayState({stage:999,done:[0,0,1,9],unlocked:[0,1,1,8,999],loops:-5});
  assert.equal(state.stage,0);assert.deepEqual(state.done,[0,1]);assert.deepEqual(state.unlocked,[0,1,8]);assert.equal(state.loops,0);
});
