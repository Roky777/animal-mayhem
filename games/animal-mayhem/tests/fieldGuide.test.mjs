import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ANIMALS,SCENES,animalsIn,canFeed,clean,findAnimal,pieceHome,placeItem,ready,restoreWorld,startMischief,trayItems,useFood} from '../src/logic/ecosystemSafari.js';

test('each living habitat supports placement, feeding, cleaning and repeated hide-and-seek',()=>{
  for(const [area,scene] of Object.entries(SCENES)){
    const world=restoreWorld(area);
    assert.equal(startMischief(world,scene),null);
    for(const item of scene.items){
      const wrong=Object.keys(scene.zones).find(zone=>zone!==item.zone);
      assert.equal(placeItem(world,scene,item.id,wrong),false);
      assert.equal(placeItem(world,scene,item.id,item.zone),true);
      assert.equal(placeItem(world,scene,item.id,item.zone),false);
    }
    assert.equal(ready(world,scene),true);
    const animals=animalsIn(scene);
    for(const id of animals){
      assert.equal(canFeed(world,id,ANIMALS[id].food),true);
      assert.equal(canFeed(world,id,'invalid'),false);
    }
    for(const [index,id] of animals.entries()){
      assert.equal(startMischief(world,scene).kind,'mess');
      assert.equal(startMischief(world,scene),null);
      assert.equal(clean(world),true);
      assert.equal(clean(world),false);
      const hidden=startMischief(world,scene,()=>.99);
      assert.equal(hidden.id,id);
      assert.ok(scene.covers[hidden.spot]);
      assert.equal(canFeed(world,id,ANIMALS[id].food),false);
      assert.equal(findAnimal(world,(hidden.spot+1)%scene.covers.length),null);
      assert.deepEqual(restoreWorld(area,world),world);
      assert.equal(findAnimal(world,hidden.spot),id);
      assert.equal(world.finds,index+1);
    }
  }
});

test('a partial or invalid save cannot create mischief or duplicate placed items',()=>{
  assert.deepEqual(restoreWorld('farm',{placed:['cow','cow','frog'],event:{kind:'hide',id:'cow',spot:0},turn:2}),
    {placed:['cow'],turn:2,finds:0,event:null});
});

test('each placed animal has a food source in its world and used food replenishes',()=>{
  for(const [area,scene] of Object.entries(SCENES)){
    const world=restoreWorld(area,{placed:scene.items.map(item=>item.id)});
    for(const id of animalsIn(scene)){
      const food=ANIMALS[id].food;
      assert.ok(scene.sources.some(source=>source.id===food));
      assert.equal(useFood(world,id,food),true);
      assert.equal(useFood(world,id,food),false);
      assert.equal(restoreWorld(area,world).used[food],world.used[food]);
      world.used[food]=Date.now()-10;
      assert.equal(canFeed(world,id,food),true);
    }
  }
});

test('the first pieces bring the world to life and the expanded roster follows in the same tray',()=>{
  assert.equal(Object.keys(ANIMALS).length,21);
  for(const [area,scene] of Object.entries(SCENES)){
    const world=restoreWorld(area);
    const firstPieces=scene.items.slice(0,scene.baseCount);
    assert.deepEqual(trayItems(world,scene),firstPieces.slice(0,5));
    for(const item of firstPieces)assert.equal(placeItem(world,scene,item.id,item.zone),true);
    assert.equal(ready(world,scene),true);
    assert.deepEqual(trayItems(world,scene),scene.items.slice(scene.baseCount));
    for(let turn=0;turn<30;turn++){
      const event=startMischief(world,scene,()=>.8);
      assert.ok(world.placed.includes(event.id));
      if(event.kind==='mess')clean(world);
      else assert.equal(findAnimal(world,event.spot),event.id);
    }
  }
});


test('free placement sends an offered piece to its authored habitat and leaves later pieces locked',()=>{
  const scene=SCENES.pond;
  const world=restoreWorld('pond');
  assert.equal(placeItem(world,scene,'otter'),false);
  for(const piece of scene.items.slice(0,scene.baseCount))assert.equal(placeItem(world,scene,piece.id),true);
  assert.equal(placeItem(world,scene,'otter'),true);
  assert.equal(placeItem(world,scene,'otter'),false);
  const duck=pieceHome(scene,scene.items.find(item=>item.id==='duck'));
  const fish=pieceHome(scene,scene.items.find(item=>item.id==='fish'));
  const frog=pieceHome(scene,scene.items.find(item=>item.id==='frog'));
  assert.ok(duck.y<49&&fish.y>49&&frog.x>69);
  assert.ok(restoreWorld('pond',world).placed.includes('otter'));
});
