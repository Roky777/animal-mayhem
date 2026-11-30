import {ANIMALS,NAMES,SCENES,animalsIn,pieceHome,ready,trayItems} from './logic/ecosystemSafari.js';
import {MAP_BACKDROP,safariArtURL,uiArt} from './field-guide-art.js';

const png=id=>`<img src="${uiArt(id)}" alt="" draggable="false">`;
const safariArt=(id,cls)=>`<img class="${cls}" src="${safariArtURL(id)}" alt="" draggable="false">`;
const expandedAnimals=['sheep','goat','horse','rabbit','turtle','heron','otter','monkey','giraffe','elephant','zebra','lion'];
const separateArt={...Object.fromEntries(expandedAnimals.map(id=>[id,'safari-'+id])),minnow:'pond-fish',fish:'pond-fish',reeds:'cover-reeds',aquatic:'cover-pondweed',pondPlants:'cover-pondweed',mud:'farm-mud-wallow'};
const sprite=(id,cls='')=>{
  if(separateArt[id])return safariArt(separateArt[id],`guide-sprite ${cls}`);
  return `<canvas width="260" height="210" class="guide-sprite ${cls}" data-art="${id}" aria-hidden="true"></canvas>`;
};
const button=(action,label,cls='',aria='')=>`<button type="button" class="guide-button ${cls}" data-action="${action}" ${aria?`aria-label="${aria}"`:''}><span>${label}</span></button>`;
const position=(x,y)=>`--x:${x}%;--y:${y}%`;
const coverArt={grass:'grass',flowers:'shrub',tree:'branch',coop:'shrub',pasture:'rock',aquatic:'pondweed',reeds:'reeds',ripple:'waterline'};
const coverName={grass:'the tall grass',flowers:'the flower bush',tree:'the leafy branch',coop:'the bush by the coop',pasture:'the rock',aquatic:'the pondweed',reeds:'the reeds',ripple:'the ripples'};
const travelMotion={fish:'swim',swim:'swim',fly:'fly',buzz:'fly',hop:'hop',climb:'climb',wade:'walk',crawl:'crawl'};

function hidingPlaces(scene,state,seeking){
  return scene.covers.map((cover,i)=>{
    const active=seeking&&state.world.event.spot===i;
    const id=state.world.event?.id;
    const peek=active?`<span class="animal-peek">${sprite(id)}</span>`:'';
    const art=safariArt('cover-'+coverArt[cover.art],'guide-sprite cover-art');
    const word=active&&state.word?.id===id?`<span class="call-word" role="status">${state.word.text}</span>`:'';
    const cls=`safari-cover hiding-place cover-${cover.art}${active?' has-animal':''}${state.peek===i?' is-wiggling':''}${active&&state.hint?' is-hint':''}`;
    const style=position(cover.x,cover.y)+(active?`;--call-color:${ANIMALS[id].color}`:'');
    return seeking?`<button type="button" class="${cls}" style="${style}" data-action="cover" data-value="${i}" aria-label="Check ${coverName[cover.art]} ${i+1}">${peek}${art}${word}</button>`:
      `<div class="${cls}" style="${style}" aria-hidden="true">${art}</div>`;
  }).join('');
}

function toolbar(screen,muted){
  const back=screen==='map'?'<a class="guide-button guide-icon" aria-label="All games" href="../../index.html" target="_top">‹</a>':
    button('back','‹','guide-icon',screen==='menu'?'Back to the start':'Back to the habitat menu');
  return `<header class="guide-toolbar">${back}
    <button type="button" class="guide-icon guide-sound" data-action="mute" aria-label="${muted?'Turn sound on':'Turn sound off'}">${png(muted?'sound-muted-gloss':'sound-gloss')}</button>
  </header>`;
}

function mapView(){
  return `<div class="entrance">
    ${safariArt('safari-trailhead','entrance-backdrop')}
    <h1 class="guide-title">Animal Safari</h1>
    ${button('play','Play','guide-primary guide-start')}
  </div>`;
}

function menuView(){
  return `<h1 class="safari-sr">Choose a habitat</h1>
    <div class="habitat-menu">${Object.entries(SCENES).map(([area,scene])=>`
      <button type="button" class="habitat-preview" aria-label="${scene.label}" data-action="enter" data-value="${area}">
        ${safariArt(scene.art??'habitat-'+area,'habitat-preview-art')}
        ${(area==='pond'?['duck','fish']:animalsIn(scene).slice(0,2)).map((id,i)=>sprite(id,'preview-animal preview-animal-'+i)).join('')}
      </button>`).join('')}</div>`;
}

function boardAnimals(scene,world,state,live){
  const hidden=world.event?.kind==='hide'?world.event.id:null;
  return scene.items.filter(piece=>world.placed.includes(piece.id)).map(piece=>{
    const home=pieceHome(scene,piece),animal=ANIMALS[piece.id];
    const from=state.travel.get(piece.id);
    const age=from?performance.now()-from.started:0;
    const arriving=from&&age<from.duration;
    const offset=point=>`--dx:${point.x-home.x}cqw;--dy:${point.y-home.y}cqh`;
    const css=position(home.x,home.y);
    const arrival=arriving?`;${offset(from)};--travel-time:${from.duration}ms;--travel-delay:-${age}ms`:'';
    if(!animal){
      if(piece.id==='flowers'&&!arriving)return '';
      return `<div data-piece="${piece.id}" class="placed-piece piece-${piece.id}${arriving?' actor-arriving':''}" style="${css}${arrival}">${sprite(piece.id)}</div>`;
    }
    const leaving=piece.id===hidden&&state.departing;
    if(piece.id===hidden&&!leaving)return '';
    const dash=leaving?`;${offset(scene.covers[world.event.spot])}`:'';
    const word=state.word?.id===piece.id?state.word:null;
    const animate=word?` actor-${word.action??'react'}`:'';
    const target=live&&state.selected===animal.food?' feed-target':'';
    const gait=travelMotion[animal.motion]??'walk';
    return `<div data-piece="${piece.id}" class="actor-wrap actor-${piece.id} travel-${gait} ${leaving?'actor-departing':arriving?'actor-arriving':''}" style="${css};--call-color:${animal.color}${dash||arrival}">
      <button type="button" class="scene-actor animal-${animal.motion}${animate}${target}" data-action="animal" data-value="${piece.id}" data-zone="${piece.zone}" aria-label="${animal.name}">
        ${sprite(piece.id)}
      </button>${word?`<span class="call-word" role="status">${word.text}</span>`:''}
      ${word?.food?sprite(word.food,'animal-bite'):''}
    </div>`;
  }).join('');
}

function trayPiece(id,selected,action='pick'){
  return `<button type="button" class="tray-piece" data-action="${action}" data-value="${id}" aria-label="${NAMES[id]}" aria-pressed="${selected===id}">
    ${sprite(id)}
  </button>`;
}

function habitatView(state,muted){
  const {world,area,selected,peek,hint}=state;
  const scene=SCENES[area],live=ready(world,scene);
  const event=world.event, seeking=event?.kind==='hide'&&!state.departing;
  const remaining=trayItems(world,scene);
  const targetZone=remaining.find(piece=>piece.id===selected)?.zone;
  return `<div class="hunt-heading ecosystem-heading">
    <span>${scene.label}</span>
    <h1>${state.departing?'Where are you going?':seeking?'Can you find me?':live?(event?'Let’s tidy up!':'Explore the habitat'):'Make a home'}</h1>
    <p>${state.notice||(state.departing?'':seeking?'Look for a wiggle.':live?(event?'Tap the mess.':selected&&targetZone?'Tap the scene.':remaining.length?'Place more animals or bring them food.':''):'Drop an animal into the scene.')}</p>

  </div>
  <div class="ecosystem-board living-board ${live?'is-live':''}" aria-label="${scene.label}">
    <div class="world-plane world-panorama ${scene.section?'world-section':''} ${scene.extension?'world-extended':''}" style="--pan:${state.camera??.5}">
    ${scene.section?['sky','hills','water','soil','grass'].map(layer=>safariArt('pond-painted/'+layer,'ecosystem-backdrop pond-section-'+layer)).join(''):
      safariArt(scene.art,'ecosystem-backdrop')+(scene.extension?safariArt(scene.extension,'ecosystem-backdrop ecosystem-extension'):'')}
    ${scene.section?`<div class="pond-sun">${safariArt('pond-layers/sun','guide-sprite')}</div>
      <div class="pond-bank-tree" style="${position(88,30)}">${sprite('tree')}</div>
      <div class="pond-roots" style="${position(87,63)}">${sprite('roots')}</div>
      <div class="pond-worm" style="${position(78,74)}">${sprite('worms')}</div>
      <div class="pond-skybird" style="${position(32,26)}">${sprite('bird')}</div>
      <div class="pond-stones" style="${position(9,91)}">${safariArt('pond-layers/stones','guide-sprite')}</div>
      <div class="pond-stones" style="${position(40,91)}">${safariArt('pond-layers/stones','guide-sprite')}</div>`:''}
    ${!event?Object.entries(scene.zones).filter(([id])=>remaining.some(piece=>piece.zone===id)).map(([id,zone])=>{
      return `<button type="button" class="habitat-zone ${targetZone===id?'zone-hint':''}" aria-label="${zone.label}"
        data-action="zone" data-value="${id}" tabindex="${targetZone===id?0:-1}" style="${position(zone.x,zone.y)}"><span class="ground-marker"></span></button>`;
    }).join(''):''}
    ${boardAnimals(scene,world,state,live)}
    ${scene.section?safariArt('pond-painted/surface','ecosystem-backdrop pond-section-surface'):''}
    ${hidingPlaces(scene,state,seeking)}
    ${live&&!seeking?scene.sources.filter(({id})=>scene.items.some(item=>world.placed.includes(item.id)&&ANIMALS[item.id]?.food===id)).map(({id,x,y})=>`<button type="button" class="world-food" data-action="food" data-value="${id}"
      aria-label="Gather ${NAMES[id].toLowerCase()}" aria-pressed="${id===selected}" style="${position(x,y)}"
      ${(world.used?.[id]??0)>Date.now()?'disabled':''}>${sprite(id)}</button>`).join(''):''}
    ${state.clearing?`<div class="cleaned-spill" style="${position(state.clearing.x,state.clearing.y)}">${sprite(state.clearing.art)}</div>`:''}
    ${event?.kind==='mess'?`<button type="button" class="safari-cover scene-mess" data-action="clean" style="${position(event.x,event.y)}" aria-label="Clean the spill">
      ${sprite(event.art)}
    </button>`:''}
    </div>
  </div>
  ${scene.section?'':`<nav class="landscape-controls" aria-label="Look around">
    ${button('pan-left','‹','guide-icon','Look left')}${button('pan-right','›','guide-icon','Look right')}
  </nav>`}
  <div class="ecosystem-actions">
    ${seeking?button('listen',muted?'Show me':'Listen','small-scene-button'):
      !event&&remaining.length?`<div class="piece-tray" aria-label="Animals and plants">${remaining.map(piece=>trayPiece(piece.id,selected)).join('')}</div>`:''}
  </div>`;
}

export function guideView(state,muted){
  const contents=state.screen==='map'?mapView():state.screen==='menu'?menuView():habitatView(state,muted);
  return `<section class="field-guide guide-${state.screen}" style="--guide-backdrop:url('${MAP_BACKDROP}')">
    ${toolbar(state.screen,muted)}${contents}
  </section>
  <section class="safari-rotate" aria-label="Animal Safari landscape">
    <h1 class="guide-title">Animal Safari</h1>
    ${safariArt('safari-entrance','rotate-art')}
    <p>Turn your screen sideways.</p>
  </section>`;
}
