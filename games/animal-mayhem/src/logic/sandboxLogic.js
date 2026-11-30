export const PLAY_WORLDS = [
  {world:'farm',kind:'feed',title:'Apple party!',cue:'Pick an apple. Feed your friends!',reward:'Happy, happy friends!',animal:'cow'},
  {world:'farm',kind:'wash',title:'Splish, splash!',cue:'Rub the mud away!',reward:'Squeaky clean!',animal:'pig'},
  {world:'farm',kind:'nest',title:'A cozy little nest',cue:'Bring the twigs to the nest.',reward:'Home sweet home!',animal:'bird'},
  {world:'jungle',kind:'bananas',title:'Banana bonanza!',cue:'Pick a banana. Share a snack!',reward:'A tasty jungle picnic!',animal:'monkey'},
  {world:'jungle',kind:'jam',title:'Jungle jam!',cue:'Tap the drums. Make a song!',reward:'What a lovely song!',animal:'monkey'},
  {world:'jungle',kind:'water',title:'Watch it bloom!',cue:'Water the little plants.',reward:'You made the jungle bloom!',animal:'elephant'},
  {world:'pond',kind:'duck',title:'Waddle, paddle!',cue:'Move your duck to the flowers.',reward:'A lovely little paddle!',animal:'duck'},
  {world:'pond',kind:'frog',title:'Hop, hop, hooray!',cue:'Tap a lily pad. Hop to the fireflies!',reward:'Hoppy little friends!',animal:'frog'},
  {world:'pond',kind:'tidy',title:'A sparkling pond',cue:'Put the litter in the bin.',reward:'The pond is sparkling!',animal:'fish'},
];

export function createPlayState(raw={}){
  const stage=Number.isInteger(raw.stage)&&raw.stage>=0?raw.stage%PLAY_WORLDS.length:0;
  const done=[...new Set((Array.isArray(raw.done)?raw.done:[]).filter(id=>[0,1,2].includes(id)))];
  const unlocked=[...new Set((Array.isArray(raw.unlocked)?raw.unlocked:[]).filter(id=>Number.isInteger(id)&&id>=0&&id<PLAY_WORLDS.length))];
  return {stage,done,unlocked,loops:Math.max(0,Math.min(999,Math.trunc(Number(raw.loops)||0)))};
}

export function playAction(state,id){
  const next=createPlayState(state);
  if(![0,1,2].includes(id)||next.done.includes(id))return {state:next,changed:false,complete:next.done.length===3};
  next.done.push(id);
  if(next.done.length===3&&!next.unlocked.includes(next.stage))next.unlocked.push(next.stage);
  return {state:next,changed:true,complete:next.done.length===3};
}

export function nextPlay(state){
  const current=createPlayState(state);
  if(current.done.length<3)return current;
  const stage=(current.stage+1)%PLAY_WORLDS.length;
  return {...current,stage,done:[],loops:current.loops+(stage===0?1:0)};
}
