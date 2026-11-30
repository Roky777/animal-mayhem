import {AnimalPlayground} from './standalone.js';
import {PLAY_WORLDS,createPlayState} from './src/logic/sandboxLogic.js';
import {ZONES,PETS,DECOR,normalizePark,unlockedMission,mission,awardMission,buyDecoration,placeDecoration,rhythmPattern} from './src/logic/parkLogic.js';
import {loadParkArt,sprite,food,text,oval} from './src/parkArt.js';
import {sfx} from './src/audio/sfx.js';
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
const petIndex=id=>Math.max(0,['cow','pig','duck','elephant','monkey','frog','rabbit','fox','panda'].indexOf(id));
export class AnimalPark extends AnimalPlayground{
 async init(){this.loading=true;await loadParkArt();await super.init();this.park=normalizePark(this.rootState.animalParkV2);this.loading=false;this.showMenu(new URLSearchParams(location.search).has('park')?'park':'home');}
 announce(message){if(this.loading||this.phase==='menu')return;super.announce(message);}
 save(){if(!this.park)return super.save();if(this.activeMission&&!this.awarded&&this.phase!=='menu')this.park.session={id:this.activeMission.id,round:this.round,done:[...this.state.done],flubs:this.flubs};this.rootState={...this.rootState,cartoonPlayV1:this.state,animalParkV2:this.park};window.lib.saveUserGameState(this.rootState).catch(()=>{});}
 showMenu(tab='home'){
  this.paused=false;this.drag=null;this.selected=null;this.root.querySelectorAll('dialog').forEach(d=>{d.close();d.remove();});this.phase='menu';this.rewardLayer?.remove();this.menu?.remove();this.cue.hidden=true;this.hud.hidden=true;this.surface.inert=true;this.menuTab=tab;
  const menu=el('section','park-menu');this.menu=menu;menu.setAttribute('aria-label','Animal Mayhem menu');
  const bar=el('header','park-bar');bar.append(el('h1','','Animal Mayhem'),el('span','park-wallet','🪙 '+this.park.coins));menu.append(bar);
  const tabs=el('nav','park-tabs');for(const [id,title] of [['home','⌂'],['adventure','▶ Adventure'],['park','🌳 My park'],['friends','♥ Friends']]){const b=this.button(title,()=>this.showMenu(id),'park-tab');b.setAttribute('aria-current',String(tab===id));tabs.append(b);}if(tab!=='home')menu.append(tabs);
  if(tab==='home')this.buildHome(menu);else if(tab==='adventure')this.buildMap(menu);else if(tab==='park')this.buildPark(menu);else this.buildFriends(menu);
  this.root.append(menu);this.save();
 }
 decoration(id){const image=el('span','decor-picture'),i=DECOR.findIndex(d=>d.id===id);image.style.backgroundPosition=(i%3*50)+'% '+(Math.floor(i/3)*100)+'%';image.setAttribute('aria-hidden','true');return image;}
 picture(id,cls='pet-picture'){const p=el('canvas',cls);p.width=180;p.height=180;p.setAttribute('aria-hidden','true');sprite(p.getContext('2d'),id,90,96,81,0,false);return p;}
 buildHome(menu){
  const cards=el('div','park-home-cards');
  for(const[id,title,pet]of [['safari','Animal safari','elephant'],['adventure','Animal care','cow'],['park','My animal park','rabbit']]){const b=this.button('',()=>{if(id==='safari'){this.save();location.href='./index.html?safari=1';}else this.showMenu(id);},'park-home-card');b.append(this.picture(pet),el('strong','',title));cards.append(b);}menu.append(cards);
  menu.append(this.button('Start animal safari ▶',()=>{this.save();location.href='./index.html?safari=1';},'cartoon-next home-continue'));
 }
 buildMap(menu){
  const unlocked=unlockedMission(this.park);this.page=this.page??Math.floor(unlocked/6);const zone=Math.floor(this.page/4),meta=ZONES[zone];
  const zones=el('div','park-zones');ZONES.forEach((z,i)=>{const b=this.button(z.icon+' '+z.name,()=>{this.page=i*4;this.showMenu('adventure');},'zone-tab');b.classList.toggle('chosen',i===zone);zones.append(b);});menu.append(zones);
  const heading=el('div','map-caption');heading.append(el('h2','',meta.name+' · Trail '+(this.page%4+1)),el('span','',Object.keys(this.park.medals).length+' / 72 adventures'));menu.append(heading);
  const grid=el('div','mission-grid');for(let i=this.page*6;i<this.page*6+6;i++){
   const m=mission(i),locked=i>unlocked,b=this.button('',()=>this.beginMission(i),'mission-card');b.disabled=locked;
   const animal=PETS[(i+zone)%PETS.length];b.append(this.picture(animal),el('span','mission-number',locked?'🔒':String(i+1)),el('strong','',m.title),el('span','mission-stars',this.park.medals[i]?'★'.repeat(this.park.medals[i]):'☆ ☆ ☆'));grid.append(b);
  }menu.append(grid);
  const quick=this.button('🎈 Balloon buddies · Tap & pop!',()=>{this.save();location.href='./index.html?arcade=pop';},'balloon-play-card');menu.append(quick);
  const footer=el('div','map-footer');const prev=this.button('◀',()=>{this.page=Math.max(0,this.page-1);this.showMenu('adventure');},'park-small');prev.disabled=this.page===0;prev.setAttribute('aria-label','Previous trail');
  const continueButton=this.button(this.park.session?'Continue adventure ▶':'Let’s play! ▶',()=>this.beginMission(this.park.session?.id??unlocked,true),'cartoon-next');
  const next=this.button('▶',()=>{this.page=Math.min(11,this.page+1);this.showMenu('adventure');},'park-small');next.disabled=this.page===11;next.setAttribute('aria-label','Next trail');footer.append(prev,continueButton,next);menu.append(footer);
 }
 buildPark(menu){
  const field=el('div','my-park');field.append(el('h2','','Your little world'));const slots=el('div','park-slots');
  for(let i=0;i<6;i++){const d=DECOR.find(d=>d.id===this.park.placed[i]);const b=this.button(d?'':'＋',()=>{if(this.chosenDecor){this.park=placeDecoration(this.park,this.chosenDecor,i);sfx.chime(1);this.showMenu('park');}else{this.announce('Choose a decoration below, then choose a place in your park.');}},'park-slot');b.setAttribute('aria-label',(d?.name||'Empty garden space')+' '+(i+1));if(d)b.append(this.decoration(d.id));slots.append(b);}field.append(slots);
  const residents=el('div','park-residents');this.park.pets.forEach(id=>residents.append(this.picture(id)));field.append(residents);menu.append(field);
  const shop=el('div','decoration-shelf');for(const d of DECOR){const owned=this.park.owned.includes(d.id);const b=this.button(d.name+' · '+(owned?'Place':d.cost+' 🪙'),()=>{if(!owned)this.park=buyDecoration(this.park,d.id);if(this.park.owned.includes(d.id)){this.chosenDecor=d.id;this.showMenu('park');this.announce('Choose a garden space for your '+d.name);} },'decoration-card');b.disabled=!owned&&this.park.coins<d.cost;b.classList.toggle('chosen',this.chosenDecor===d.id);b.prepend(this.decoration(d.id));shop.append(b);}menu.append(el('p','park-tip',this.chosenDecor?'Tap a garden space to decorate.':'Play adventures → earn coins → make this park yours.'),shop);
 }
 buildFriends(menu){menu.append(el('h2','friends-title','Your animal friends'));const grid=el('div','friend-grid');PETS.forEach((id,i)=>{const card=el('div','friend-card'),owned=this.park.pets.includes(id);card.classList.toggle('locked',!owned);card.append(this.picture(id),el('strong','',owned?id[0].toUpperCase()+id.slice(1):'🔒 '+(i*3)+' adventures'));grid.append(card);});menu.append(grid);}
 beginMission(id,resume=false){
  if(id>unlockedMission(this.park))return;this.menu?.remove();this.menu=null;this.hud.hidden=false;this.activeMission=mission(id,this.park.visits);const saved=resume&&this.park.session?.id===id?this.park.session:null;this.round=resume&&this.park.session?.id===id?Math.min(this.activeMission.rounds-1,this.park.session.round):0;this.completedGoals=this.round*3;this.missionStarted=this.time;this.flubs=saved?.flubs||0;this.combo=0;this.bestCombo=0;this.awarded=false;
  this.state=createPlayState({stage:this.activeMission.stage});this.park.session={id,round:this.round};this.startStage();this.configureRound();if(saved){this.state.done=[...(saved.done||[])];this.pondStep=this.state.done.length;if(this.state.done.length===3){if(this.round+1<this.activeMission.rounds){this.phase='between';this.roundPending=this.time+600;}else{this.phase='celebrate';this.celebrateAt=this.time+600;}}this.updateProgress();this.renderHits();}this.save();
 }
 layout(){
  super.layout();if(!this.activeMission)return;const t=this.reduceMotion?0:this.time,k=this.task.kind,tier=this.activeMission.tier;
  if(['feed','bananas'].includes(k)&&tier>0)this.petPositions.forEach((p,i)=>{p.x+=Math.sin(t/(1800-tier*200)+i*2.1)*tier*18*this.S;});
  if(['frog','duck'].includes(k)&&tier>0)this.pads.forEach((p,i)=>{p.x+=Math.sin(t/(2300-tier*250)+i*2.1)*tier*22*this.S;});
  // Keep native controls aligned with moving illustrations.
  for(const item of this.items){const p=item.type==='pet'?this.petPositions[item.id]:['pad','flower'].includes(item.type)?this.pads[item.id]:null;if(p){item.x=p.x;item.y=p.y;}}
 }
 configureRound(){
  this.phase='play';this.roundPending=0;this.state.done=[];this.mudWork=[0,0,0];this.growth=[0,0,0];this.jamInput=0;this.jamPattern=rhythmPattern(this.activeMission.id,this.round,this.activeMission.pattern);this.playedBeat=-1;this.previewAt=this.time;this.previewUntil=this.task.kind==='jam'?this.time+this.jamPattern.length*650+700:0;
  this.requests=[0,1,2].map(i=>(i+this.round+this.activeMission.variant)%3);this.pondOrder=[...this.requests];this.pondStep=0;this.lastScrub=null;this.updateProgress();this.renderHits();
  this.cue.textContent=({feed:'Deliver the snacks your friends want!',bananas:'Deliver the snacks your friends want!',jam:'Listen… then play it back!',frog:'Follow the glowing fireflies!',duck:'Paddle along the flower trail!',wash:'Scrub every muddy patch!',water:'Water, grow, and bloom!'})[this.task.kind]||this.task.cue;if(this.ctx)this.draw();
 }
 updateProgress(){if(!this.activeMission)return super.updateProgress();this.progress.textContent='★ '+(this.completedGoals+this.state.done.length)+' / '+this.activeMission.goal+'   ·   🪙 '+this.park.coins;this.progress.setAttribute('aria-label',this.progress.textContent);}
 foodForSource(i){return this.foodType(i);}
 foodForPet(i){return this.foodType(this.requests?.[i]??i);}
 foodType(i){return ['apple','banana','carrot'][i%3];}
 drop(drag,p){if(this.activeMission&&['feed','bananas'].includes(this.task.kind)){const i=this.petPositions.findIndex(pos=>Math.hypot(p.x-pos.x,p.y-pos.y)<135*this.S);if(i>=0&&!this.state.done.includes(i)&&drag.id!==this.requests[i]){this.flubs++;this.combo=0;this.burst(p.x,p.y,'…');this.announce('Bring the snack in the little bubble.');return;}}super.drop(drag,p);}
 activate(item){
  if(this.activeMission&&item.type==='mud')this.lastScrub=null;
  if(this.activeMission&&item.type==='drum'){
   if(this.time<this.previewUntil)return;this.burst(item.x,item.y-70*this.S,'♪');sfx.chime(item.id*2);this.flashDrum=item.id;this.flashUntil=this.time+280;
   if(item.id===this.jamPattern[this.jamInput]){this.jamInput++;if(this.jamInput===this.jamPattern.length){for(let i=0;i<3;i++)this.finishAction(i,item);}}else{this.flubs++;this.combo=0;this.jamInput=0;this.previewAt=this.time;this.previewUntil=this.time+this.jamPattern.length*650+700;this.announce('Let’s hear that tune again.');}return;
  }
  if(this.activeMission&&['pad','flower'].includes(item.type)&&item.id!==this.pondOrder[this.pondStep]){this.announce('Follow the glowing trail.');return;}
  super.activate(item);
 }
 scrub(p){if(!this.activeMission)return super.scrub(p);if(this.lastScrub&&Math.hypot(p.x-this.lastScrub.x,p.y-this.lastScrub.y)<5)return;this.lastScrub={...p};for(let i=0;i<3;i++)if(!this.state.done.includes(i)&&Math.hypot(p.x-this.dirt[i].x,p.y-this.dirt[i].y)<78*this.S){this.mudWork[i]++;this.burst(p.x,p.y,'○');if(this.mudWork[i]>=5+this.activeMission.tier*3)this.finishAction(i,this.dirt[i]);}}
 collectFlowers(p){if(!this.activeMission)return super.collectFlowers(p);const id=this.pondOrder[this.pondStep],pos=this.pads[id];if(pos&&Math.hypot(p.x-pos.x,p.y-pos.y)<105*this.S)this.finishAction(id,pos);}
 finishAction(id,pos){
  if(!this.activeMission)return super.finishAction(id,pos);if(this.state.done.includes(id)||this.roundPending||this.phase!=='play')return;
  if(this.task.kind==='water'){this.growth[id]++;this.waterUntil=this.time+650;if(this.growth[id]<2+this.activeMission.tier){sfx.plop();this.burst(pos.x,pos.y,'💧');return;}}
  this.combo=this.time-(this.lastGoalAt||0)<4500?this.combo+1:1;this.lastGoalAt=this.time;this.bestCombo=Math.max(this.bestCombo,this.combo);super.finishAction(id,pos);if(['frog','duck'].includes(this.task.kind))this.pondStep++;
  if(this.state.done.length===3&&this.round+1<this.activeMission.rounds){this.phase='between';this.roundPending=this.time+1200;this.announce('Lovely! Here comes the next wave.');}
 }
 update(dt){
  if(this.phase==='menu')return;
  if(this.activeMission&&this.phase==='play'){
   this.layout();if(this.time>(this.nextHitRefresh||0)&&!this.drag&&!this.rubbing){this.renderHits();this.nextHitRefresh=this.time+300;}

   if(this.task.kind==='jam'&&this.time<this.previewUntil){const beat=Math.floor((this.time-this.previewAt)/650);if(beat>=0&&beat<this.jamPattern.length&&beat!==this.playedBeat){this.playedBeat=beat;this.flashDrum=this.jamPattern[beat];this.flashUntil=this.time+400;sfx.chime(this.flashDrum*2);}}
   if(this.task.kind==='jam'&&this.time>=this.previewUntil)this.cue.textContent='Your turn! Repeat the tune.';
  }
  super.update(dt);
  if(this.roundPending&&this.time>=this.roundPending){this.round++;this.completedGoals=this.round*3;this.roundPending=0;this.park.session={id:this.activeMission.id,round:this.round};this.state.done=[];this.startStage();this.configureRound();this.playedBeat=-1;this.save();}
 }
 help(){if(this.activeMission&&this.task.kind==='jam'){this.jamInput=0;this.playedBeat=-1;this.previewAt=this.time;this.previewUntil=this.time+this.jamPattern.length*650+700;return;}super.help();}
 hintPath(){if(this.activeMission&&['feed','bananas'].includes(this.task.kind)){const i=[0,1,2].find(i=>!this.state.done.includes(i))??0;return [this.foodPositions[this.requests[i]],this.petPositions[i]];}if(this.activeMission&&['frog','duck'].includes(this.task.kind)){const p=this.pads[this.pondOrder[this.pondStep]??0];return [p,{x:p.x,y:p.y-12*this.S}];}return super.hintPath();}
 draw(){super.draw();if(!this.activeMission||this.phase==='menu')return;const c=this.ctx,s=this.S,k=this.task.kind,t=this.reduceMotion?0:this.time;

  if(k==='jam'){const i=this.flashUntil>this.time?this.flashDrum:-1;if(i>=0){const p=this.drums[i];oval(c,p.x,p.y-65*s,95*s,36*s,'#fff7a8aa','#fffcc5',7*s);}text(c,this.time<this.previewUntil?'♪ Listen':'♪ '+this.jamInput+' / '+this.jamPattern.length,this.W*.5,this.H*.56,25*s,'#243555');}
  if(k==='wash')this.dirt.forEach((p,i)=>{if(!this.state.done.includes(i)&&this.mudWork?.[i])text(c,'○'.repeat(Math.min(5,this.mudWork[i])),p.x,p.y-35*s,16*s,'#fff');});
  if(['frog','duck'].includes(k)){const p=this.pads[this.pondOrder[this.pondStep]];if(p){c.save();c.setLineDash([12*s,8*s]);oval(c,p.x,p.y,105*s,48*s,'#fff4a122','#ffed70',6*s);c.restore();}}
  if(this.phase==='between')text(c,'Next wave! ✦',this.W*.5,this.H*.46,56*s,'#fffbe8');
 }
 showReward(){
  if(this.loading||!this.activeMission)return;if(!this.awarded){this.medal=this.flubs<3?3:this.flubs<7?2:1;this.beforePets=this.park.pets.length;const coinsBefore=this.park.coins;this.park=awardMission(this.park,this.activeMission.id,this.medal);this.earnedCoins=this.park.coins-coinsBefore;this.awarded=true;this.save();}
  this.rewardLayer?.remove();this.cue.hidden=true;this.surface.inert=true;const layer=el('section','play-reward park-results');layer.append(el('div','big-game-stars','★ '.repeat(this.medal)),el('h2','','Adventure complete!'),el('p','reward-detail','+'+this.earnedCoins+' coins · Best combo '+this.bestCombo));
  if(this.park.pets.length>this.beforePets)layer.append(this.picture(this.park.pets.at(-1)),el('strong','reward-detail','A new friend moved into your park!'));
  const actions=el('div','reward-actions');actions.append(this.button('My park 🌳',()=>this.showMenu('park'),'park-small'),this.button('Next adventure ▶',()=>this.beginMission(Math.min(71,this.activeMission.id+1)),'cartoon-next'),this.button('Map ☷',()=>{this.page=Math.floor(unlockedMission(this.park)/6);this.showMenu('adventure');},'park-small'));layer.append(actions);this.root.append(layer);this.rewardLayer=layer;
 }
 pause(){if(this.phase==='menu'||this.paused)return;super.pause();const dialog=this.root.querySelector('dialog');dialog.append(this.button('Adventure map',()=>{dialog.close();dialog.remove();this.paused=false;this.showMenu();},'park-small'));}
}
let park;
window.run=async()=>{park?.destroy();park=new AnimalPark();window.__ANIMAL_PLAY=park;window.showGameMenu=()=>park.showMenu();window.setGameMuted=v=>park.setMuted(v);await park.init();};
