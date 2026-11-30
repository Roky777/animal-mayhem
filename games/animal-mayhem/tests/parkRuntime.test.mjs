import test from 'node:test';import assert from 'node:assert/strict';
import {mission,normalizePark} from '../src/logic/parkLogic.js';import {createPlayState,PLAY_WORLDS} from '../src/logic/sandboxLogic.js';
globalThis.window={};const {AnimalPark}=await import('../park.js');
function game(id){const g=new AnimalPark();g.park=normalizePark();g.activeMission=mission(id);g.round=0;g.completedGoals=0;g.flubs=0;g.combo=0;g.bestCombo=0;g.state=createPlayState({stage:g.activeMission.stage});g.task=PLAY_WORLDS[g.state.stage];Object.assign(g,{W:1280,H:720,S:1,portrait:false});g.save=()=>{};g.renderHits=()=>g.layout();g.updateProgress=()=>{};g.announce=()=>{};g.burst=()=>{};g.voice=()=>{};g.cue={};g.layout();g.configureRound();return g;}
test('delivery uses visible snack requests, a wrong snack never finishes the mission',()=>{const g=game(0),target=g.petPositions[0],correct=g.requests[0];g.drop({type:'food',id:(correct+1)%3},target);assert.equal(g.state.done.length,0);g.drop({type:'food',id:correct},target);assert.deepEqual(g.state.done,[0]);assert.equal(g.flubs,1);});
test('one completed board starts another wave rather than ending the adventure',()=>{const g=game(0);for(let i=0;i<3;i++)g.finishAction(i,g.petPositions[i]);assert.equal(g.phase,'between');assert.equal(g.round,0);assert.ok(g.roundPending>0);});
test('washing requires actual scrubbing and repeat stationary pointer events do not clear a patch',()=>{const g=game(1),p=g.dirt[0];for(let i=0;i<30;i++)g.scrub(p);assert.equal(g.state.done.length,0);for(let i=0;i<10;i++)g.scrub({...p,x:p.x+(i%2?12:-12)});assert.deepEqual(g.state.done,[0]);});
test('musical challenge requires the whole demonstrated sequence and supports retry',()=>{const g=game(28);assert.equal(g.task.kind,'jam');g.time=g.previewUntil+10;const wrong=(g.jamPattern[0]+1)%3;g.activate({type:'drum',id:wrong,...g.drums[wrong]});assert.equal(g.jamInput,0);assert.equal(g.state.done.length,0);g.time=g.previewUntil+10;for(const id of g.jamPattern)g.activate({type:'drum',id,...g.drums[id]});assert.equal(g.state.done.length,3);assert.equal(g.phase,'between');});
test('pond route cannot be skipped by tapping arbitrary destinations',()=>{const g=game(48),first=g.pondOrder[0],wrong=(first+1)%3;g.activate({type:'flower',id:wrong,...g.pads[wrong]});assert.ok(!g.mover);g.activate({type:'flower',id:first,...g.pads[first]});assert.ok(g.mover);g.time=700;g.update(.05);assert.deepEqual(g.state.done,[first]);assert.equal(g.pondStep,1);});
test('all 72 runtime missions finish every wave without ending early or softlocking',()=>{
 for(let id=0;id<72;id++){
  const g=game(id);let rewards=0;g.showReward=()=>{rewards++;};g.startStage=()=>{g.task=PLAY_WORLDS[g.state.stage];g.phase='play';g.mover=null;};
  for(let round=0;round<g.activeMission.rounds;round++){
   assert.equal(g.round,round);g.time=Math.max(g.time,g.previewUntil||0)+20;
   if(g.task.kind==='jam'){for(const drum of g.jamPattern)g.activate({type:'drum',id:drum,...g.drums[drum]});}
   else for(const target of ['frog','duck'].includes(g.task.kind)?g.pondOrder:[0,1,2]){
    if(['feed','bananas'].includes(g.task.kind))g.drop({type:'food',id:g.requests[target]},g.petPositions[target]);
    else if(g.task.kind==='nest')g.drop({type:'twig',id:target},g.nest);
    else if(g.task.kind==='tidy')g.drop({type:'trash',id:target},g.bin);
    else if(g.task.kind==='water')for(let j=0;j<2+g.activeMission.tier;j++)g.drop({type:'can',id:0},g.plants[target]);
    else if(g.task.kind==='wash')for(let j=0;j<5+g.activeMission.tier*3;j++)g.scrub({...g.dirt[target],x:g.dirt[target].x+(j%2?12:-12)});
    else {g.activate({type:g.task.kind==='frog'?'pad':'flower',id:target,...g.pads[target]});g.time+=700;g.update(.05);}
   }
   assert.equal(g.state.done.length,3,`mission ${id}, wave ${round}`);
   assert.equal(rewards,0);g.time+=1300;g.update(.05);
  }
  assert.equal(rewards,1,`mission ${id} rewards only at the end`);
 }
});
