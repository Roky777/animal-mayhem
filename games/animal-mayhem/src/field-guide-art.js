import {ITEM_FRAMES} from '../../sproutville/src/painted-atlas.js';
import {decodeGameImage} from '../../../shared/launch.js?v=2';

const farm=new URL('../../sproutville/assets/',import.meta.url);
const park=new URL('../../earth-care-rangers/assets/',import.meta.url);
const clock=new URL('../../clock-calendar/portrait-assets/',import.meta.url);
export const MAP_BACKDROP=new URL('park-panorama.png',park).href;
export const uiArt=name=>new URL(name+'.png',clock).href;
export const safariArtURL=name=>new URL('../art/'+name+'.png',import.meta.url).href;

const sheets={
  animals:new URL('animals.png',farm),
  props:new URL('life-props.png',farm),
  places:new URL('world-places.png',farm),
  crops:new URL('life-crop-growth.png',farm),
  build:new URL('life-building.png',farm),
  items:new URL('items.webp',farm),
};
const art={
  cow:['animals',0],pig:['animals',1],duck:['animals',2],frog:['animals',5],
  hen:['props',4],bird:['props',5],deer:['props',6],bee:['props',7],grain:['props',0],twigs:['props',9],nest:['props',11],
  coop:['places',1],pasture:['build',0],tree:['build',5],grass:['crops',6],
  roots:['items','roots'],fruit:['items','fruit-with-seeds'],water:['items','water'],flowers:['items','flowers'],leaves:['items','leaves'],apple:['items','apple'],worms:['items','earthworms'],insects:['items','pests'],splash:['items','water'],brush:['items','hand'],speaker:['items','speaker'],
};
let boundsReady;
let frameData;
const loadImage=url=>new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=()=>reject(new Error('Could not load safari artwork: '+url));
  img.src=url;
});

export async function loadGuideArt(onProgress = () => {}, camouflage = false){
  const selected=camouflage ? {
    animals:new URL('../art/atlas-animals.webp',import.meta.url),
    props:new URL('../art/atlas-life-props.webp',import.meta.url),
    items:sheets.items
  } : sheets;
  boundsReady??=fetch(new URL('sprite-bounds.json',farm)).then(async response=>{
    if(!response.ok)throw new Error('Could not load safari sprite bounds');
    frameData=(await response.json()).frames;
  });
  const ids=Object.keys(selected);
  let loaded=0;
  const [images]=await Promise.all([Promise.all(ids.map(async id=>{
    const image=await decodeGameImage(selected[id]);
    onProgress(++loaded,ids.length+1);
    return [id,image];
  })),boundsReady]);
  onProgress(ids.length+1,ids.length+1);
  return Object.fromEntries(images);
}

export function drawGuideArt(ctx,images,id,x,y,width,height){
  const [sheet,key]=art[id];
  const image=images[sheet];
  let frame;
  if(sheet==='items')frame=ITEM_FRAMES[key];
  else if(sheet==='animals'){
    const w=image.width/3,h=image.height/3;
    frame=[key%3*w+4,Math.floor(key/3)*h+4,w-8,h-8];
  }else{
    const name={props:'lifePropsFrames',places:'worldPlacesFrames',crops:'lifeCropsFrames',build:'lifeBuildFrames'}[sheet];
    const bounds=frameData[name][key];
    frame=[bounds.x,bounds.y,bounds.w,bounds.h];
  }
  const w=frame[2],h=frame[3],scale=Math.min(width/w,height/h);
  ctx.drawImage(image,...frame,x-w*scale/2,y-h*scale/2,w*scale,h*scale);
}

export async function drawGuideCover(canvas){
  const [hero,background]=await Promise.all([loadImage(safariArtURL('safari-entrance')),loadImage(MAP_BACKDROP)]);
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const scale=Math.max(w/background.width,h/background.height);
  ctx.drawImage(background,(w-background.width*scale)/2,(h-background.height*scale)/2,background.width*scale,background.height*scale);
  const heroHeight=h*1.02,heroWidth=heroHeight*hero.width/hero.height;
  ctx.drawImage(hero,(w-heroWidth)/2,(h-heroHeight)/2,heroWidth,heroHeight);
}
