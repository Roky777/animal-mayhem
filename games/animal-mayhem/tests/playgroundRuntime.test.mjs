import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayState,PLAY_WORLDS} from '../src/logic/sandboxLogic.js';
globalThis.window={};
const {AnimalPlayground}=await import('../standalone.js');

function playground(stage){
  const game=new AnimalPlayground();game.state=createPlayState({stage});game.task=PLAY_WORLDS[stage];
  Object.assign(game,{W:1280,H:720,S:1,portrait:false});
  game.updateProgress=()=>{};game.renderHits=()=>game.layout();game.save=()=>{};game.burst=()=>{};game.voice=()=>{};game.announce=()=>{};
  game.showReward=()=>{game.rewardShown=true;};game.unlock=()=>{};
  game.surface={getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720}),setPointerCapture(){}};
  game.layout();return game;
}
test('dragging an apple from the tree to an animal feeds it once',()=>{
  const game=playground(0),from=game.foodPositions[0],to=game.petPositions[0];
  const event=p=>({clientX:p.x,clientY:p.y,pointerId:1,preventDefault(){}});
  game.pointerDown(event(from));game.pointerMove(event(to));game.pointerUp(event(to));
  assert.deepEqual(game.state.done,[0]);assert.equal(game.drag,null);
  game.drop({type:'food',id:0},to);assert.deepEqual(game.state.done,[0]);
});
test('a drop away from any animal stays playful without losing progress',()=>{
  const game=playground(0);game.drop({type:'food',id:0},{x:1100,y:100});
  assert.deepEqual(game.state.done,[]);assert.equal(game.phase,'play');
});
test('rubbing mud and building a nest change the actual scene state',()=>{
  const wash=playground(1);wash.dirt.forEach(pos=>wash.scrub(pos));assert.equal(wash.state.done.length,3);
  const nest=playground(2);for(let id=0;id<3;id++)nest.drop({type:'twig',id},nest.nest);
  assert.equal(nest.state.done.length,3);assert.ok(!nest.items.some(item=>item.type==='twig'));
});
test('jungle play supports feeding, making music, and watering living plants',()=>{
  const feeding=playground(3);feeding.petPositions.forEach(pos=>feeding.drop({type:'food',id:0},pos));assert.equal(feeding.state.done.length,3);
  const jam=playground(4);for(let id=0;id<3;id++)jam.activate({type:'drum',id,...jam.drums[id]});assert.equal(jam.state.done.length,3);
  const water=playground(5);water.plants.forEach(pos=>water.drop({type:'can',id:0},pos));assert.equal(water.state.done.length,3);
});
test('ducks paddle and frogs hop to world positions before earning progress',()=>{
  for(const[stage,type,who]of [[6,'flower','duck'],[7,'pad','frog']]){
    const game=playground(stage),target=game.pads[0];game.activate({type,id:0,...target});
    assert.equal(game.state.done.length,0);game.time=700;game.update(.05);
    assert.deepEqual(game.state.done,[0]);assert.equal(game[who].x,target.x);
  }
});
test('tidying the pond removes litter and a celebration waits for the action to finish',()=>{
  const game=playground(8);for(let id=0;id<3;id++)game.drop({type:'trash',id},game.bin);
  assert.equal(game.state.done.length,3);assert.ok(!game.items.some(item=>item.type==='trash'));
  assert.equal(game.phase,'celebrate');game.time=1100;game.update(.05);assert.equal(game.rewardShown,true);
});
