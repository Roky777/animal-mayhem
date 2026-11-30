export const ANIMALS={
  cow:{name:'Cow',call:'Moo!',color:'#ffd982',motion:'graze',food:'grass',fed:'Crunch!'},
  hen:{name:'Hen',call:'Cluck!',color:'#ffc184',motion:'peck',food:'grain',fed:'Peck!'},
  pig:{name:'Pig',call:'Oink!',color:'#ffb9dc',motion:'wallow',food:'apple',fed:'Crunch!'},
  duck:{name:'Duck',call:'Quack!',color:'#fff099',motion:'swim',food:'pondPlants',fed:'Dabble!'},
  frog:{name:'Frog',call:'Croak!',color:'#c7fb88',motion:'hop',food:'insects',fed:'Snap!'},
  fish:{name:'Fish',call:'Swish!',color:'#a6f5ff',motion:'fish',food:'insects',fed:'Nibble!'},
  bird:{name:'Bluebird',call:'Chirp!',color:'#91e9ff',motion:'fly',food:'worms',fed:'Peck!'},
  bee:{name:'Bee',call:'Buzz!',color:'#ffde70',motion:'buzz',food:'flowers',fed:'Sip!'},
  sheep:{name:'Sheep',call:'Baa!',color:'#fff0ce',motion:'graze',food:'grass',fed:'Munch!',recording:true},
  goat:{name:'Goat',call:'Maa!',color:'#fbdab1',motion:'graze',food:'leaves',fed:'Crunch!',recording:true},
  horse:{name:'Horse',call:'Neigh!',color:'#ffcca3',motion:'graze',food:'grass',fed:'Crunch!',recording:true},
  rabbit:{name:'Rabbit',call:'Hop!',color:'#ffd5ed',motion:'hop',food:'grass',fed:'Nibble!',recording:false},
  turtle:{name:'Turtle',call:'Plop!',color:'#d5f291',motion:'crawl',food:'pondPlants',fed:'Munch!',recording:false},
  heron:{name:'Heron',call:'Kraak!',color:'#d9effa',motion:'wade',food:'minnow',fed:'Gulp!',recording:true},
  otter:{name:'Otter',call:'Squeak!',color:'#aeeaff',motion:'swim',food:'minnow',fed:'Crunch!',recording:true},
  monkey:{name:'Monkey',call:'Chatter!',color:'#ffcf9c',motion:'climb',food:'fruit',fed:'Munch!',recording:true},
  giraffe:{name:'Giraffe',call:'Hum!',color:'#ffe292',motion:'browse',food:'leaves',fed:'Munch!',recording:true},
  elephant:{name:'Elephant',call:'Pawoo!',color:'#c9e8ff',motion:'wallow',food:'water',fed:'Slurp!',recording:true},
  zebra:{name:'Zebra',call:'Snort!',color:'#fdf4df',motion:'graze',food:'grass',fed:'Munch!',recording:true},
  lion:{name:'Lion',call:'Roar!',color:'#ffcc7a',motion:'bask',food:'water',fed:'Lap!',recording:true},
  deer:{name:'Deer',call:'Bellow!',color:'#ffcf99',motion:'graze',food:'leaves',fed:'Nibble!'},
};
const place=(label,art,x,y)=>({label,art,x,y});
const cover=(art,x,y)=>({art,x,y});
const source=(id,x,y)=>({id,x,y});
const item=(id,zone,dx=0,dy=0)=>({id,zone,dx,dy});
const mess=(id,art,x,y,word)=>({kind:'mess',id,art,x,y,word});
export const SCENES={
  farm:{label:'Sunny Farm',art:'safari-farm-panorama',zones:{
    pasture:place('Pasture','pasture',22,56),coop:place('Coop','coop',71,54),wallow:place('Mud wallow','mud',83,63),
    paddock:place('Grass paddock','grass',33,69),hedge:place('Hedgerow','grass',53,67),
  },items:[item('cow','pasture',-8,-2),item('hen','coop',2,3),item('pig','wallow',-1,-4),item('grass','pasture',6,4),item('grain','coop',-18,1),
    item('horse','paddock',-3,-2),item('sheep','paddock',6,4),item('goat','hedge',5,-3),item('rabbit','hedge',-4,5)],baseCount:5,
  sources:[source('grass',22,68),source('grain',51,56),source('apple',91,58),source('leaves',56,54)],
  covers:[cover('grass',18,70),cover('coop',68,65),cover('flowers',46,55),cover('grass',92,75),cover('grass',33,85),cover('grass',57,81)],
  mischief:[mess('pig','mud',78,66,'Squish!'),mess('hen','grain',63,57,'Scatter!'),mess('cow','mud',26,65,'Stomp!')]},
  pond:{label:'Ripple Pond',art:'pond-painted/preview',section:true,zones:{
    water:place('Water surface','ripple',28,49),bank:place('Pond bank','grass',86,49),
    depth:place('Underwater','aquatic',26,73),shore:place('Shoreline','reeds',69,47),
    shallows:place('Shallow water','ripple',53,63),
  },items:[item('duck','water',-4,-6),item('frog','bank',6,-10),item('fish','depth',-5,-3),
    item('pondPlants','depth',2,10),item('grass','bank',13,-5),
    item('turtle','shore',9,-10),item('heron','shore',-2,-6),item('otter','shallows',-4,-2)],baseCount:5,
  sources:[source('pondPlants',42,76),source('insects',87,50),source('minnow',39,66)],
  covers:[cover('ripple',35,49),cover('reeds',69,48),cover('aquatic',15,85),cover('aquatic',46,83),cover('grass',82,47)],
  mischief:[mess('duck','splash',54,49,'Splash!'),mess('frog','splash',81,48,'Hop!'),mess('fish','splash',35,52,'Splash!')]},
  woodland:{label:'Woodland Edge',art:'safari-woodland-panorama',extension:'safari-savanna-panorama',zones:{
    tree:place('Tree branch','tree',13,40),meadow:place('Flowers','flowers',35,62),
    floor:place('Forest floor','pasture',22,63),canopy:place('Leafy canopy','tree',18,28),
    acacia:place('Acacia leaves','tree',66,49),waterhole:place('Waterhole','ripple',88,65),
    grassland:place('Savanna grass','grass',74,67),shade:place('Shady rocks','pasture',95,55),
  },items:[item('bird','tree',-2,-6),item('bee','meadow',1,-7),item('deer','floor',0,-4),
    item('nest','tree',2,-2),item('flowers','meadow',2,0),item('twigs','floor',-2,1),
    item('monkey','canopy',0,0),item('giraffe','acacia',0,-1),item('elephant','waterhole',-3,-5),
    item('zebra','grassland',-1,0),item('lion','shade',0,0)],baseCount:6,
  sources:[source('worms',16,68),source('flowers',38,63),source('leaves',30,61),source('leaves',60,56),
    source('fruit',15,48),source('grass',75,76),source('water',91,72)],
  covers:[cover('tree',12,42),cover('grass',22,63),cover('flowers',35,62),cover('pasture',28,66),
    cover('tree',18,29),cover('tree',66,48),cover('ripple',89,65),cover('grass',74,65),cover('pasture',95,56)],
  mischief:[mess('bird','twigs',19,61,'Drop!'),mess('deer','leaves',26,65,'Rustle!'),
    mess('elephant','splash',85,71,'Splash!'),mess('monkey','leaves',18,50,'Rustle!')]},

};
export const NAMES={...Object.fromEntries(Object.entries(ANIMALS).map(([id,a])=>[id,a.name])),
  grass:'Grass',grain:'Grain',flowers:'Flowers',pondPlants:'Water plants',nest:'Nest',twigs:'Twigs',
  insects:'Insects',worms:'Worms',apple:'Apple',leaves:'Leaves',
  fruit:'Fruit',water:'Water',minnow:'Small fish',
};
export const animalsIn=scene=>scene.items.filter(({id})=>ANIMALS[id]).map(({id})=>id);
const waterSounds=new Set(['turtle','fish']);
export function soundClip(id,hiding=false){
  if(waterSounds.has(id))return 'water';
  if(ANIMALS[id]?.recording===false)return hiding?'cover-step':null;
  return id;
}
export const ready=(world,scene)=>scene.items.slice(0,scene.baseCount).every(({id})=>world.placed.includes(id));
export const trayItems=(world,scene)=>scene.items.filter(({id},index)=>
  !world.placed.includes(id)&&(index<scene.baseCount||ready(world,scene))).slice(0,5);
const shelter={
  cow:['grass','flowers'],hen:['coop','grass'],pig:['grass','flowers'],
  duck:['ripple','reeds'],frog:['reeds','grass'],fish:['aquatic'],bird:['tree','grass'],
  bee:['flowers','tree'],deer:['tree','grass','pasture'],
  sheep:['grass'],goat:['grass'],horse:['grass'],rabbit:['grass'],
  turtle:['reeds','grass'],heron:['reeds'],otter:['reeds','ripple'],
  monkey:['tree'],giraffe:['tree'],elephant:['ripple','grass'],zebra:['grass'],lion:['pasture'],
};

const worldContainsAnimal=(placed,id)=>Boolean(ANIMALS[id]&&placed.includes(id));

export function restoreWorld(area,raw){
  const scene=SCENES[area];
  const ids=scene.items.map(({id})=>id);
  const placed=[...new Set(Array.isArray(raw?.placed)?raw.placed.filter(id=>ids.includes(id)):[])];
  const turn=Number.isSafeInteger(raw?.turn)&&raw.turn>=0?raw.turn:0;
  const finds=Number.isSafeInteger(raw?.finds)&&raw.finds>=0?raw.finds:0;
  const event=raw?.event;
  const restored={placed,turn,finds,event:null};
  const used=Object.fromEntries(scene.sources.flatMap(({id})=>{
    const time=raw?.used?.[id];
    return Number.isFinite(time)&&time>Date.now()&&time<=Date.now()+10000?[[id,time]]:[];
  }));
  if(Object.keys(used).length)restored.used=used;
  if(!ready(restored,scene)||!event)return restored;
  if(event.kind==='hide'&&worldContainsAnimal(placed,event.id)&&Number.isInteger(event.spot)&&scene.covers[event.spot]){
    restored.event={kind:'hide',id:event.id,spot:event.spot};
  }
  if(event.kind==='mess')restored.event=scene.mischief.find(entry=>entry.id===event.id&&placed.includes(entry.id))??null;
  return restored;
}

export function placeItem(world,scene,id,zone){
  const piece=trayItems(world,scene).find(item=>item.id===id);
  if(!piece||(zone!==undefined&&piece.zone!==zone))return false;
  world.placed.push(id);
  return true;
}

export function pieceHome(scene,piece){
  const zone=scene.zones[piece.zone];
  return {x:zone.x+piece.dx,y:zone.y+piece.dy};
}

export function canFeed(world,id,food){
  return world.placed.includes(id)&&ANIMALS[id]?.food===food&&!(world.event?.kind==='hide'&&world.event.id===id)
    &&!(world.used?.[food]>Date.now());
}

export function useFood(world,id,food){
  if(!canFeed(world,id,food))return false;
  world.used={...world.used,[food]:Date.now()+6500};
  return true;
}

export function startMischief(world,scene,random=Math.random){
  if(!ready(world,scene)||world.event)return null;
  const turn=world.turn++;
  if(turn%2===1){
    const animals=animalsIn(scene).filter(id=>world.placed.includes(id));
    const id=animals[Math.floor(turn/2)%animals.length];
    const piece=scene.items.find(item=>item.id===id);
    const zone=scene.zones[piece.zone];
    const choices=scene.covers.flatMap(({art,x,y},i)=>shelter[id].includes(art)
      ?[{i,distance:Math.hypot(x-zone.x,y-zone.y)}]:[]).sort((a,b)=>a.distance-b.distance).slice(0,2);
    world.event={kind:'hide',id,spot:choices[Math.floor(random()*choices.length)].i};
  }else{
    const events=scene.mischief.filter(entry=>world.placed.includes(entry.id));
    world.event={...events[Math.floor(turn/2)%events.length]};
  }
  return world.event;
}

export function clean(world){
  if(world.event?.kind!=='mess')return false;
  world.event=null;
  return true;
}

export function findAnimal(world,spot){
  if(world.event?.kind!=='hide'||world.event.spot!==spot)return null;
  const {id}=world.event;
  world.event=null;
  world.finds++;
  return id;
}
