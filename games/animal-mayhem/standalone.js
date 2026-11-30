import {speakChild} from '../../shared/childVoice.js';
import { PLAY_WORLDS, createPlayState, playAction, nextPlay } from './src/logic/sandboxLogic.js';
import { backdrop, animal, food, tree, oval, box, line, polygon, text, INK } from './src/parkArt.js';
import { sfx, setSfxVolume } from './src/audio/sfx.js';

const node=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
const near=(p,q,r=80)=>Math.hypot(p.x-q.x,p.y-q.y)<r;
let current;

export class AnimalPlayground{
  constructor(){this.state=createPlayState();this.time=0;this.last=0;this.particles=[];this.selected=null;this.drag=null;this.paused=false;this.muted=false;this.phase='play';this.raf=0;this.rootState={};}
  async init(){
    const result=await window.lib.getUserGameState();this.rootState=result?.state||{};this.state=createPlayState(this.rootState.cartoonPlayV1);
    this.root=node('div','cartoon-game');document.getElementById('game-root').replaceChildren(this.root);
    this.canvas=node('canvas','cartoon-canvas');this.canvas.setAttribute('aria-hidden','true');this.ctx=this.canvas.getContext('2d');
    this.surface=node('div','world-controls');this.surface.setAttribute('aria-label','Interactive animal world');
    this.hud=node('header','cartoon-hud');this.cue=node('h1','play-cue');
    this.pauseButton=this.button('Ⅱ',()=>this.pause(),'game-icon');this.pauseButton.setAttribute('aria-label','Pause game');
    this.helpButton=this.button('?',()=>this.help(),'game-icon');this.helpButton.setAttribute('aria-label','Show me how to play');
    this.progress=node('div','paw-progress');this.hud.append(this.pauseButton,this.progress,this.helpButton);
    this.live=node('div','sr-only');this.live.setAttribute('aria-live','polite');this.live.setAttribute('aria-atomic','true');
    this.root.append(this.canvas,this.surface,this.hud,this.cue,this.live);
    this.reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);
    this.visibility=()=>{if(document.hidden)this.pause();};document.addEventListener('visibilitychange',this.visibility);
    this.surface.addEventListener('pointerdown',e=>this.pointerDown(e));this.surface.addEventListener('pointermove',e=>this.pointerMove(e));
    this.surface.addEventListener('pointerup',e=>this.pointerUp(e));this.surface.addEventListener('pointercancel',()=>{this.drag=null;this.selected=null;this.rubbing=false;});
    this.startStage();this.resize();this.tick=stamp=>{const dt=this.last?Math.min(.05,(stamp-this.last)/1000):0;this.last=stamp;if(!this.paused){this.time+=dt*1000;this.update(dt);}this.draw();this.raf=requestAnimationFrame(this.tick);};this.raf=requestAnimationFrame(this.tick);
    this.setMuted(Boolean(window.__GAME_MUTED));
  }
  button(label,fn,cls){const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
  announce(message){this.live.textContent=message;if(message===this.task?.cue&&this.audioStarted&&!this.muted)speakChild(message);}
  save(){window.lib.saveUserGameState({...this.rootState,cartoonPlayV1:this.state}).catch(()=>{});}
  setMuted(value){this.muted=Boolean(value);setSfxVolume(this.muted?0:.4);if(this.muted){this.voiceAudio?.pause();this.music?.pause();window.speechSynthesis?.cancel();}else if(this.audioStarted)this.music?.play().catch(()=>{});}
  unlock(){this.lastInteraction=this.time;sfx.unlock();if(this.audioStarted)return;this.audioStarted=true;this.startMusic();}
  startMusic(){this.music?.pause();const id={farm:'farm_music',jungle:'music_jungle',pond:'music_underwater'}[this.task.world],asset=window.lib.getAsset(id);if(asset?.url){this.music=new Audio(asset.url);this.music.loop=true;this.music.volume=.07;if(!this.muted&&!this.paused)this.music.play().catch(()=>{});}}
  voice(id){if(this.muted)return;const key={cow:'sound_cow_moo',horse:'sound_horse_neigh',pig:'sound_pig_oink',monkey:'sound_monkey_chitter',elephant:'sound_elephant_trumpet',duck:'sound_duck_quack',frog:'sound_frog_croak',bird:'sound_bird_chirp'}[id];const asset=window.lib.getAsset(key);if(asset?.url){this.voiceAudio?.pause();this.voiceAudio=new Audio(asset.url);this.voiceAudio.volume=.35;this.voiceAudio.play().catch(()=>{});}}
  startStage(){
    this.task=PLAY_WORLDS[this.state.stage];this.phase=this.state.done.length===3?'reward':'play';this.drag=null;this.selected=null;this.lastInteraction=this.time;this.particles=[];this.mover=null;this.rewardLayer?.remove();this.cue.hidden=false;this.surface.inert=false;this.cue.textContent=this.task.cue;this.root.dataset.world=this.task.world;this.updateProgress();this.resize();if(this.phase==='reward')this.showReward();if(this.audioStarted)this.startMusic();this.announce(this.task.cue);this.save();
  }
  resize(){const r=this.root.getBoundingClientRect();this.portrait=r.height>r.width;this.W=this.portrait?720:1280;this.H=this.W*r.height/Math.max(1,r.width);this.scale=r.width/this.W;this.S=this.portrait?1:Math.min(1,this.H/650);const dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);this.dpr=dpr;this.layout();this.renderHits();}
  layout(){
    const W=this.W,H=this.H,p=this.portrait,s=this.S,kind=this.task.kind;
    this.petPositions=[{x:W*.38,y:H*.73},{x:W*.62,y:H*.76},{x:W*.84,y:H*.70}];
    if(p)this.petPositions=[{x:W*.19,y:H*.76},{x:W*.5,y:H*.81},{x:W*.81,y:H*.76}];
    this.treePos={x:W*(p?.27:.15),y:H*(p?.50:.64)};
    this.foodPositions=[{x:this.treePos.x-52*s,y:this.treePos.y-224*s},{x:this.treePos.x+53*s,y:this.treePos.y-182*s},{x:this.treePos.x+3*s,y:this.treePos.y-108*s}];
    this.pig={x:W*(p?.5:.6),y:H*(p?.61:.62)};
    this.dirt=[{x:this.pig.x-67*s,y:this.pig.y+35*s},{x:this.pig.x+44*s,y:this.pig.y+65*s},{x:this.pig.x+16*s,y:this.pig.y-65*s}];
    this.nest={x:W*(p?.63:.78),y:H*.52};this.loose=[{x:W*.20,y:H*.81},{x:W*.42,y:H*.85},{x:W*.67,y:H*.83}];
    this.drums=[{x:W*.22,y:H*.76},{x:W*.50,y:H*.79},{x:W*.78,y:H*.76}];
    this.plants=[{x:W*.29,y:H*.77},{x:W*.57,y:H*.80},{x:W*.82,y:H*.74}];this.can={x:W*.18,y:H*(p?.48:.56)};
    this.pads=p?[{x:W*.27,y:H*.53},{x:W*.74,y:H*.68},{x:W*.38,y:H*.83}]:[{x:W*.29,y:H*.62},{x:W*.53,y:H*.79},{x:W*.79,y:H*.64}];
    this.duck ||= {x:W*.16,y:H*.76};this.frog ||= {x:W*.15,y:H*.78};
    if(this.previousPortrait!==p){this.duck={x:W*.16,y:H*.76};this.frog={x:W*.15,y:H*.78};this.previousPortrait=p;}
    this.bin={x:W*.87,y:H*.80};this.items=[];
    const add=(type,id,pos,label,r=72*s)=>this.items.push({type,id,...pos,label,r});
    if(kind==='feed'||kind==='bananas'){
      this.foodPositions.forEach((pos,i)=>add('food',i,pos,this.foodForSource?'Pick up '+this.foodForSource(i):kind==='feed'?'Pick an apple':'Pick a banana',63*s));
      this.petPositions.forEach((pos,i)=>add('pet',i,pos,'Feed '+(kind==='feed'?['cow','rabbit','pig'][i]:['monkey','elephant','monkey'][i]),115*s));
    }else if(kind==='wash')this.dirt.forEach((pos,i)=>{if(!this.state.done.includes(i))add('mud',i,pos,'Wash this muddy spot',76*s);});
    else if(kind==='nest'){this.loose.forEach((pos,i)=>{if(!this.state.done.includes(i))add('twig',i,pos,'Pick up a twig');});add('nest',0,this.nest,'Add a twig to the nest',115*s);}
    else if(kind==='jam')this.drums.forEach((pos,i)=>add('drum',i,pos,['Play the yellow drum','Play the pink drum','Play the blue drum'][i],100*s));
    else if(kind==='water'){add('can',0,this.can,'Pick up the watering can');this.plants.forEach((pos,i)=>add('plant',i,pos,'Water this little plant',100*s));}
    else if(kind==='duck'){add('duck',0,this.duck,'Move the duck',95*s);this.pads.forEach((pos,i)=>add('flower',i,pos,'Paddle to this flower',90*s));}
    else if(kind==='frog')this.pads.forEach((pos,i)=>add('pad',i,pos,'Hop to this lily pad',95*s));
    else{this.loose.forEach((pos,i)=>{if(!this.state.done.includes(i))add('trash',i,pos,'Pick up this piece of litter');});add('bin',0,this.bin,'Put litter in the bin',110*s);}
  }
  renderHits(){
    if(!this.surface)return;this.surface.replaceChildren();this.layout();
    for(const item of this.items){const b=this.button('',e=>{if(e.detail===0){this.unlock();this.activate(item);}},'scene-hotspot');b.setAttribute('aria-label',item.label);b.style.left=(item.x-item.r)/this.W*100+'%';b.style.top=(item.y-item.r)/this.H*100+'%';b.style.width=item.r*2/this.W*100+'%';b.style.height=item.r*2/this.H*100+'%';if(this.phase!=='play')b.disabled=true;this.surface.append(b);}
  }
  point(event){const r=this.surface.getBoundingClientRect();return {x:(event.clientX-r.left)/r.width*this.W,y:(event.clientY-r.top)/r.height*this.H};}
  itemAt(p){return [...this.items].reverse().find(item=>near(p,item,item.r));}
  pointerDown(event){
    if(this.paused||this.phase!=='play')return;event.preventDefault();this.unlock();const p=this.point(event),item=this.itemAt(p);this.down=p;this.pointer=p;try{this.surface.setPointerCapture(event.pointerId);}catch{}
    if(this.task.kind==='wash'){this.rubbing=true;this.scrub(p);return;}
    if(!item){this.selected=null;return;}
    if(['drum','pad','flower'].includes(item.type)){this.activate(item);return;}
    if(this.selected&&!['food','twig','can','trash','duck'].includes(item.type)){this.drop(this.selected,p);this.selected=null;return;}
    if(['food','twig','can','trash','duck'].includes(item.type)){this.drag={...item,origin:{x:item.x,y:item.y},moved:false};this.selected=item;sfx.pick();}
  }
  pointerMove(event){if(this.paused||this.phase!=='play')return;const p=this.point(event);this.pointer=p;if(this.rubbing){this.scrub(p);return;}if(!this.drag)return;if(Math.hypot(p.x-this.down.x,p.y-this.down.y)>8)this.drag.moved=true;this.drag.x=p.x;this.drag.y=p.y;if(this.drag.type==='duck'){this.duck={...p};this.collectFlowers(p);}}
  pointerUp(event){this.rubbing=false;if(!this.drag)return;const drag=this.drag;this.drag=null;if(drag.moved){this.drop(drag,this.point(event));this.selected=null;}this.renderHits();}
  activate(item){
    if(this.paused||this.phase!=='play')return;this.lastInteraction=this.time;
    if(['food','twig','can','trash','duck'].includes(item.type)){this.selected=item;sfx.pick();return;}
    if(item.type==='mud'){this.scrub(item);return;}
    if(item.type==='drum'){this.burst(item.x,item.y-65*this.S,'♪');sfx.chime(item.id*2);this.jamUntil=this.time+650;this.finishAction(item.id,item);return;}
    if(item.type==='pad'||item.type==='flower'){const who=item.type==='pad'?'frog':'duck';this.mover={who,id:item.id,from:{...this[who]},to:{x:item.x,y:item.y-18*this.S},at:this.time};return;}
    if(this.selected){this.drop(this.selected,item);this.selected=null;}
  }
  drop(drag,p){
    const kind=this.task.kind,s=this.S;
    if(kind==='feed'||kind==='bananas'){
      const i=this.petPositions.findIndex(pos=>near(p,pos,135*s));if(i>=0&&!this.state.done.includes(i)){this.voice(kind==='feed'?['cow','rabbit','pig'][i]:i===1?'elephant':'monkey');this.finishAction(i,this.petPositions[i]);}
    }else if(kind==='nest'&&drag.type==='twig'&&near(p,this.nest,145*s))this.finishAction(drag.id,this.nest);
    else if(kind==='water'&&drag.type==='can'){const i=this.plants.findIndex(pos=>near(p,pos,120*s));if(i>=0){this.finishAction(i,this.plants[i]);this.waterUntil=this.time+700;sfx.plop();}}
    else if(kind==='tidy'&&drag.type==='trash'&&near(p,this.bin,140*s))this.finishAction(drag.id,this.bin);
    else if(kind==='duck')this.collectFlowers(p);
  }
  scrub(p){for(let i=0;i<3;i++)if(!this.state.done.includes(i)&&near(p,this.dirt[i],78*this.S)){this.finishAction(i,this.dirt[i]);this.burst(p.x,p.y,'○');sfx.plop();}}
  collectFlowers(p){this.pads.forEach((pos,i)=>{if(near(p,pos,105*this.S))this.finishAction(i,pos);});}
  finishAction(id,pos){const result=playAction(this.state,id);if(!result.changed)return;this.state=result.state;this.burst(pos.x,pos.y-40*this.S,'♥');sfx.chime(this.state.done.length-1);this.updateProgress();this.layout();this.renderHits();this.save();this.lastInteraction=this.time;if(result.complete){this.phase='celebrate';this.celebrateAt=this.time+1000;this.announce(this.task.reward);}else this.announce(`${this.state.done.length} happy moments. ${this.task.cue}`);}
  updateProgress(){this.progress.replaceChildren();this.progress.setAttribute('aria-label',`${this.state.done.length} of 3 playful goals`);for(let i=0;i<3;i++)this.progress.append(node('span',i<this.state.done.length?'filled':'',i<this.state.done.length?'★':'☆'));}
  burst(x,y,symbol){for(let i=0;i<7;i++)this.particles.push({x:x+(Math.random()-.5)*70*this.S,y,at:this.time,symbol,v:(i-3)*18});}
  update(dt){
    if(this.mover){const m=this.mover,t=Math.min(1,(this.time-m.at)/650),ease=t*t*(3-2*t);this[m.who]={x:m.from.x+(m.to.x-m.from.x)*ease,y:m.from.y+(m.to.y-m.from.y)*ease-(m.who==='frog'?Math.sin(t*Math.PI)*120*this.S:0)};if(t===1){this.mover=null;this.finishAction(m.id,m.to);this.voice(m.who);}}
    if(this.phase==='celebrate'&&this.time>=this.celebrateAt){this.phase='reward';this.showReward();}
    this.particles=this.particles.filter(p=>this.time-p.at<1000);
  }
  help(){this.lastInteraction=this.time-6000;this.hintUntil=this.time+6500;this.announce(this.task.cue);}
  hintPath(){
    const remaining=[0,1,2].find(id=>!this.state.done.includes(id))??0,k=this.task.kind;
    if(k==='feed'||k==='bananas')return [this.foodPositions[0],this.petPositions[remaining]];
    if(k==='wash')return [this.dirt[remaining],{x:this.dirt[remaining].x+35*this.S,y:this.dirt[remaining].y}];
    if(k==='nest')return [this.loose[remaining],this.nest];if(k==='water')return [this.can,this.plants[remaining]];if(k==='tidy')return [this.loose[remaining],this.bin];
    const p=k==='jam'?this.drums[remaining]:this.pads[remaining];return [p,{x:p.x,y:p.y-12*this.S}];
  }
  draw(){
    const c=this.ctx,W=this.W,H=this.H,s=this.S;if(!W||!H)return;c.setTransform(this.dpr*this.scale,0,0,this.dpr*this.scale,0,0);c.clearRect(0,0,W,H);const t=this.reduceMotion?0:this.time;
    backdrop(c,this.task.world,W,H,t);const k=this.task.kind;
    if(k==='feed'||k==='bananas'){
      tree(c,this.treePos.x,this.treePos.y,this.portrait?1.3:s,k==='bananas');this.foodPositions.forEach((pos,i)=>{if(this.drag?.type!=='food'||this.drag.id!==i)food(c,this.foodForSource?.(i)||(k==='feed'?'apple':'banana'),pos.x,pos.y,1.15*s);});
      this.petPositions.forEach((pos,i)=>{const id=k==='feed'?['cow','rabbit','pig'][i]:['monkey','elephant','monkey'][i];animal(c,id,pos.x,pos.y,110*s,t,this.state.done.includes(i));if(!this.state.done.includes(i)){box(c,pos.x-39*s,pos.y-178*s,78*s,72*s,19*s,'#fffef0',INK,4);food(c,this.foodForPet?.(i)||(k==='feed'?'apple':'banana'),pos.x,pos.y-142*s,.76*s);}});
    }else if(k==='wash'){
      oval(c,this.pig.x,this.pig.y+130*s,210*s,37*s,'#b57f63');animal(c,'pig',this.pig.x,this.pig.y,205*s,t,this.state.done.length===3);
      this.dirt.forEach((pos,i)=>{if(!this.state.done.includes(i)){oval(c,pos.x,pos.y,44*s,28*s,'#a8784a','#805a3e',3);oval(c,pos.x+25*s,pos.y-16*s,18*s,16*s,'#a8784a',null);}});
      food(c,'sponge',W*.18,H*.79,1.7*s);for(let i=0;i<this.state.done.length*3;i++)oval(c,this.pig.x+Math.sin(i*4.1+t/1200)*145*s,this.pig.y-40*s-Math.cos(i*2.8)*90*s,9*s,9*s,'#f5ffff','#80cee8',2);
    }else if(k==='nest'){
      tree(c,this.nest.x+30*s,this.nest.y+175*s,this.portrait?1.1:1.15*s);oval(c,this.nest.x,this.nest.y,93*s,41*s,'#bd8845');for(let i=0;i<7;i++)line(c,[[this.nest.x-75*s+i*19*s,this.nest.y+15*s],[this.nest.x-60*s+i*18*s,this.nest.y-23*s]],'#8c5f35',5);
      this.loose.forEach((pos,i)=>{if(!this.state.done.includes(i)&&!(this.drag?.type==='twig'&&this.drag.id===i))food(c,'twig',pos.x,pos.y,1.6*s);});animal(c,'bird',this.state.done.length===3?this.nest.x:W*.23,this.state.done.length===3?this.nest.y-45*s:H*.42,78*s,t,true);for(const i of this.state.done)food(c,'twig',this.nest.x+(i-1)*26*s,this.nest.y+10*s,.95*s);
    }else if(k==='jam'){
      animal(c,'monkey',W*.5,H*.43,110*s,t,this.time<(this.jamUntil||0));this.drums.forEach((pos,i)=>{const colors=['#ffe54d','#ff82c8','#68beff'];box(c,pos.x-76*s,pos.y-55*s,152*s,145*s,22*s,colors[i]);oval(c,pos.x,pos.y-49*s,85*s,30*s,'#fff8d6');for(let j=0;j<4;j++)line(c,[[pos.x-60*s+j*40*s,pos.y-25*s],[pos.x-40*s+j*40*s,pos.y+75*s]],'#61554b',4);if(this.state.done.includes(i))text(c,'♪',pos.x,pos.y+25*s,58*s);});
    }else if(k==='water'){
      animal(c,'elephant',W*.73,H*.43,110*s,t,this.state.done.length===3);if(this.drag?.type!=='can')food(c,'can',this.can.x,this.can.y,1.5*s);this.plants.forEach((pos,i)=>{oval(c,pos.x,pos.y+39*s,70*s,23*s,'#ab7641');line(c,[[pos.x,pos.y+22*s],[pos.x,pos.y-(this.state.done.includes(i)?96:20)*s]],'#36a84d',9);oval(c,pos.x-25*s,pos.y-15*s,30*s,12*s,'#89df4b');oval(c,pos.x+25*s,pos.y-32*s,30*s,12*s,'#89df4b');if(this.state.done.includes(i))food(c,'flower',pos.x,pos.y-98*s,1.7*s);});
    }else if(k==='duck'||k==='frog'){
      this.pads.forEach((pos,i)=>{oval(c,pos.x,pos.y+25*s,91*s,31*s,'#70d947','#277c51',5);polygon(c,[[pos.x,pos.y+25*s],[pos.x+75*s,pos.y+7*s],[pos.x+75*s,pos.y+35*s]],'#59cdf2',null);if(!this.state.done.includes(i)){if(k==='duck')food(c,'flower',pos.x,pos.y-15*s,1.25*s);else{const bx=pos.x+Math.sin(t/300+i)*15*s,by=pos.y-70*s+Math.cos(t/300+i)*9*s;oval(c,bx-9*s,by-4*s,11*s,7*s,'#eeffff');oval(c,bx+9*s,by-4*s,11*s,7*s,'#eeffff');oval(c,bx,by,9*s,12*s,'#ffe843');}}});const pos=k==='duck'?this.duck:this.frog;animal(c,k,pos.x,pos.y,85*s,t,true,k==='duck');
    }else{
      this.loose.forEach((pos,i)=>{if(!this.state.done.includes(i)&&!(this.drag?.type==='trash'&&this.drag.id===i))food(c,'trash',pos.x,pos.y,1.3*s);});box(c,this.bin.x-60*s,this.bin.y-100*s,120*s,139*s,18*s,'#ffcf48');box(c,this.bin.x-69*s,this.bin.y-111*s,138*s,26*s,8*s,'#efab35');text(c,'↻',this.bin.x,this.bin.y-30*s,80*s,'#2e8059');for(let i=0;i<this.state.done.length;i++)animal(c,'fish',W*(.25+i*.19),H*.66,44*s,t,true);
    }
    if(this.drag&&this.drag.type!=='duck')food(c,({food:this.foodForSource?.(this.drag.id)||(k==='feed'?'apple':'banana'),twig:'twig',can:'can',trash:'trash'})[this.drag.type],this.drag.x,this.drag.y,1.6*s);
    if(this.selected&&!this.drag){const p=this.selected;oval(c,p.x,p.y,p.r||60*s,p.r||60*s,'#fff9bd44','#ffde35',5);}
    for(const p of this.particles){const age=(this.time-p.at)/1000;c.globalAlpha=1-age;text(c,p.symbol,p.x+p.v*age,p.y-age*100*s,40*s,p.symbol==='♥'?'#ff678f':'#fff09a');c.globalAlpha=1;}
    if(this.phase==='play'&&(this.time-this.lastInteraction>3500||this.time<this.hintUntil)&&!this.drag&&!this.rubbing)this.drawHand(c,s);
  }
  drawHand(c,s){const[from,to]=this.hintPath(),t=(this.time%2300)/2300,q=Math.max(0,Math.min(1,(t-.15)/.65)),ease=q*q*(3-2*q),x=from.x+(to.x-from.x)*ease,y=from.y+(to.y-from.y)*ease;c.save();c.globalAlpha=t>.9?(1-t)*10:.8;c.setLineDash([8*s,12*s]);line(c,[[from.x,from.y],[to.x,to.y]],'#ffef91',5*s);c.setLineDash([]);c.translate(x+25*s,y+27*s);c.rotate(-.3);box(c,-12*s,-38*s,22*s,55*s,10*s,'#ffe5ba',INK,3);box(c,-13*s,-1*s,53*s,45*s,17*s,'#ffe5ba',INK,3);c.restore();}
  showReward(){this.rewardLayer?.remove();const layer=node('div','play-reward');layer.append(node('div','big-game-stars','★ ★ ★'),node('h2','',this.task.reward));const next=this.button('More play  ▶',()=>{this.state=nextPlay(this.state);this.duck=null;this.frog=null;this.startStage();},'cartoon-next');layer.append(next);this.rewardLayer=layer;this.root.append(layer);this.cue.hidden=true;this.surface.inert=true;next.focus({preventScroll:true});this.save();}
  pause(){if(this.paused)return;this.paused=true;this.music?.pause();this.voiceAudio?.pause();this.drag=null;this.selected=null;const dialog=node('dialog','game-pause');dialog.append(node('h2','','Time for a little pause'),this.button('Play  ▶',()=>{dialog.close();dialog.remove();this.paused=false;this.last=0;if(!this.muted&&this.audioStarted)this.music?.play().catch(()=>{});},'cartoon-next'));this.root.append(dialog);dialog.addEventListener('cancel',event=>event.preventDefault());dialog.showModal();this.save();}
  destroy(){cancelAnimationFrame(this.raf);this.music?.pause();this.voiceAudio?.pause();window.removeEventListener('resize',this.resizeHandler);document.removeEventListener('visibilitychange',this.visibility);this.root?.remove();}
}
window.run=async()=>{current?.destroy();current=new AnimalPlayground();window.setGameMuted=value=>current.setMuted(value);window.__ANIMAL_PLAY=current;await current.init();};
