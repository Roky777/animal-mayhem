import {ANIMALS,SCENES,clean,findAnimal,pieceHome,placeItem,ready,restoreWorld,soundClip,startMischief,useFood} from './logic/ecosystemSafari.js';
import {drawGuideArt,loadGuideArt} from './field-guide-art.js';
import {guideView} from './field-guide-view.js';

export async function startFieldGuide(lib){
  const root=document.querySelector('#game-root');
  const [images,saved]=await Promise.all([loadGuideArt(),lib.getUserGameState()]);
  const worlds=Object.fromEntries(Object.keys(SCENES).map(area=>[area,restoreWorld(area,saved.state?.livingSafariV1?.[area])]));
  const state={screen:'map',travel:new Map()};
  const muteKey='little-world:muted',audio=new Audio();
  const portrait=matchMedia('(orientation: portrait)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cameras={};
  let muted=Boolean(window.__GAME_MUTED),wordTimer,eventTimer,departureTimer,clueTimer,foodTimer,drag,ghost,panning,ignoreClick=0,saveQueue=Promise.resolve();
  const paint=canvas=>drawGuideArt(canvas.getContext('2d'),images,canvas.dataset.art,130,105,248,196);

  function render(focus){
    root.innerHTML=guideView(state,muted);
    root.querySelector('.field-guide').inert=portrait.matches;
    root.querySelectorAll('canvas[data-art]').forEach(paint);
    if(state.screen==='habitat')setCamera(state.camera);
    const node=focus&&root.querySelector(focus);
    if(node?.matches('h1'))node.tabIndex=-1;
    node?.focus({preventScroll:true});
  }

  function setCamera(value=.5){
    const plane=root.querySelector('.world-plane');
    if(!plane)return;
    state.camera=Math.min(1,Math.max(0,value));
    plane.style.setProperty('--pan',state.camera);
    for(const [action,edge] of [['pan-left',0],['pan-right',1]]){
      const control=root.querySelector(`[data-action="${action}"]`);
      if(control)control.disabled=state.camera===edge;
    }
  }

  function panTo(x){
    const plane=root.querySelector('.world-plane');
    if(!plane)return;
    const space=plane.offsetWidth-root.clientWidth;
    if(space>0)setCamera((plane.offsetWidth*x/100-root.clientWidth/2)/space);
  }

  function dropPoint(event){
    const plane=root.querySelector('.world-plane').getBoundingClientRect();
    return {x:100*(event.clientX-plane.left)/plane.width,y:100*(event.clientY-plane.top)/plane.height};
  }

  function travelFrom(id,point){
    if(!point||reduced.matches)return;
    const scene=SCENES[state.area];
    const home=pieceHome(scene,scene.items.find(piece=>piece.id===id));
    const distance=Math.hypot(home.x-point.x,home.y-point.y);
    const travel={...point,started:performance.now(),duration:Math.min(1700,590+distance*15)};
    state.travel.set(id,travel);
    setTimeout(()=>{
      if(state.travel.get(id)!==travel)return;
      state.travel.delete(id);
      root.querySelector(`.actor-arriving[data-piece="${id}"]`)?.classList.remove('actor-arriving');
    },travel.duration+40);
    return home;
  }

  function save(){
    const snapshot=Object.fromEntries(Object.entries(worlds).map(([area,world])=>[area,restoreWorld(area,world)]));
    saveQueue=saveQueue.then(()=>lib.saveUserGameState({livingSafariV1:snapshot}))
      .catch(error=>console.warn('Could not save the safari',error));
  }

  function clearDrag(){
    ghost?.remove();
    ghost=null;
    root.querySelector('.zone-drag')?.classList.remove('zone-drag');
    drag=null;
    panning=null;
  }

  function stopTimers(){
    clearTimeout(wordTimer);
    clearTimeout(eventTimer);
    clearTimeout(departureTimer);
    clearTimeout(clueTimer);
    clearTimeout(foodTimer);
  }

  function show(screen){
    stopTimers();
    clearDrag();
    audio.pause();
    state.travel.clear();
    Object.assign(state,{screen,clearing:null,selected:'',notice:'',peek:null,hint:false,word:null,departing:false,tries:0});
    root.scrollTop=0;
    render(screen==='menu'?'[data-action="enter"]':'h1');
    schedule();
    watchFood();
    repeatClue();
  }

  function playCall(id){
    if(muted||!id||document.hidden||portrait.matches)return;
    audio.pause();
    const event=state.world?.event;
    const clip=soundClip(id,event?.kind==='hide'&&event.id===id);
    if(!clip)return;
    const url=new URL('../audio/'+clip+'-call.mp3',import.meta.url).href;
    audio.volume=.7;
    if(audio.src===url)audio.currentTime=0;
    else audio.src=url;
    audio.play().catch(()=>{});
  }

  function react(id,{text=ANIMALS[id].call,sound=false,food,focus,action}={}){
    clearTimeout(wordTimer);
    state.word={id,text,food,action};
    render(focus);
    if(sound)playCall(id);
    wordTimer=setTimeout(()=>{
      state.word=null;
      root.querySelectorAll('.call-word').forEach(word=>word.remove());
      root.querySelectorAll('.actor-react,.actor-feed,.actor-mischief').forEach(actor=>{
        actor.classList.remove('actor-react','actor-feed','actor-mischief');
      });
      root.querySelector('.animal-bite')?.remove();
    },1800);
  }

  function schedule(delay=9400){
    clearTimeout(eventTimer);
    if(state.screen!=='habitat'||document.hidden||portrait.matches||
      !ready(state.world,SCENES[state.area])||state.world.event)return;
    eventTimer=setTimeout(()=>{
      if(drag||panning||state.word||state.selected)return schedule(2600);
      playMischief();
    },delay);
  }

  function playMischief(){
    if(state.world.event)return;
    clearTimeout(eventTimer);
    const event=startMischief(state.world,SCENES[state.area]);
    if(!event)return;
    Object.assign(state,{selected:'',notice:'',hint:false,peek:null,tries:0});
    save();
    if(event.kind==='mess')return react(event.id,{text:event.word,action:'mischief'});
    state.departing=!reduced.matches;
    if(!state.departing)return makeClue();
    render();
    departureTimer=setTimeout(()=>{
      state.departing=false;
      makeClue();
    },940);
  }

  function makeClue(focus){
    const event=state.world?.event;
    if(state.screen!=='habitat'||event?.kind!=='hide'||state.departing)return;
    react(event.id,{sound:true,focus});
    repeatClue();
  }

  function repeatClue(){
    clearTimeout(clueTimer);
    if(state.screen==='habitat'&&state.world.event?.kind==='hide'&&!state.departing&&!document.hidden&&!portrait.matches){
      clueTimer=setTimeout(()=>makeClue(),8200);
    }
  }

  function setMuted(value){
    const next=Boolean(value);
    if(next===muted)return;
    muted=next;
    if(muted)audio.pause();
    render();
  }

  function select(id){
    state.selected=id;
    state.notice='';
    render('[aria-pressed="true"]');
  }

  function place(id,zone,point){
    if(!placeItem(state.world,SCENES[state.area],id,zone)){
      state.selected=id;
      state.notice=id?'Try the glowing spot.':'Pick a picture first.';
      return render(id?'.zone-hint':'[data-action="pick"]');
    }
    Object.assign(state,{selected:'',notice:''});
    const home=travelFrom(id,point);
    save();
    if(ANIMALS[id])react(id,{sound:true,focus:'[data-action="pick"],[data-action="food"]'});
    else render('[data-action="pick"],[data-action="food"]');
    if(home){
      const plane=root.querySelector('.world-plane').getBoundingClientRect();
      const x=plane.left+home.x*plane.width/100;
      if(x<35||x>root.clientWidth-35)panTo(home.x);
    }
    schedule(4800);
  }

  function feed(id,food){
    if(!useFood(state.world,id,food)){
      state.selected=food;
      state.notice='Try the glowing animal.';
      return render('.feed-target');
    }
    Object.assign(state,{selected:'',notice:''});
    save();
    react(id,{text:ANIMALS[id].fed,food,action:'feed',focus:'[data-action="food"]'});
    watchFood();
  }

  function watchFood(){
    clearTimeout(foodTimer);
    if(state.screen!=='habitat')return;
    const now=Date.now();
    const next=Math.min(...Object.values(state.world.used??{}).filter(time=>time>now));
    if(!Number.isFinite(next))return;
    foodTimer=setTimeout(()=>{
      for(const button of root.querySelectorAll('[data-action="food"]:disabled')){
        if(!(state.world.used?.[button.dataset.value]>Date.now()))button.disabled=false;
      }
      watchFood();
    },next-now+20);
  }

  function tidy(){
    const spill=state.world?.event;
    if(!state.world||!clean(state.world))return;
    const {id}=spill;
    Object.assign(state,{selected:'',notice:'',clearing:spill});
    setTimeout(()=>{
      if(state.clearing!==spill)return;
      state.clearing=null;
      root.querySelector('.cleaned-spill')?.remove();
    },560);
    save();
    react(id,{text:'All clean!'});
    schedule(4100);
  }

  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(event.detail&&performance.now()<ignoreClick)return;
    if(!button){
      if(state.screen==='habitat'&&!state.world.event&&state.selected&&event.target.closest('.ecosystem-board')&&
        !root.querySelector('[data-action="food"][aria-pressed="true"]')){
        place(state.selected,undefined,dropPoint(event));
      }
      return;
    }
    if(button.disabled)return;
    const {action,value}=button.dataset;
    if(action==='mute'){
      setMuted(!muted);
      try{localStorage.setItem(muteKey,String(muted));}catch{}
      if(window.parent!==window)window.parent.postMessage({source:'little-world-game',type:'sound-state',muted},location.origin);
      if(!muted&&state.screen==='habitat'&&state.world?.event?.kind==='hide')playCall(state.world.event.id);
      return;
    }
    if(action==='back'){
      if(state.screen==='habitat')cameras[state.area]=state.camera;
      return show(state.screen==='habitat'?'menu':'map');
    }
    if(action==='play')return show('menu');
    if(action==='enter'&&SCENES[value]){
      if(!document.fullscreenElement){
        document.documentElement.requestFullscreen?.().catch(()=>{});
      }
      state.area=value;
      state.world=worlds[value];
      state.camera=cameras[value]??(SCENES[value].extension?0:.3);
      return show('habitat');
    }
    if(action==='pan-left'||action==='pan-right')return setCamera(state.camera+(action==='pan-left'?-.37:.37));
    if(state.screen!=='habitat'||state.departing)return;
    if(action==='pick'||action==='food')return select(state.selected===value?'':value);
    if(action==='zone'&&state.selected)return place(state.selected,undefined,event.detail?dropPoint(event):undefined);
    if(action==='animal'){
      if(state.selected){
        const placing=SCENES[state.area].items.some(item=>item.id===state.selected&&!state.world.placed.includes(item.id))
          &&!root.querySelector('[data-action="food"][aria-pressed="true"]');
        return placing?place(state.selected,undefined,event.detail?dropPoint(event):undefined):feed(value,state.selected);
      }
      return react(value,{sound:true,focus:`[data-action="animal"][data-value="${value}"]`});
    }
    if(action==='clean')return tidy();
    if(action==='listen'&&state.world.event?.kind==='hide'){
      state.hint=true;
      makeClue('[data-action="listen"]');
      return panTo(SCENES[state.area].covers[state.world.event.spot].x);
    }
    if(action==='cover'){
      const spot=Number(value);
      const id=findAnimal(state.world,spot);
      if(!id){
        state.peek=spot;
        state.hint=++state.tries>=2;
        return render(`[data-action="cover"][data-value="${spot}"]`);
      }
      Object.assign(state,{hint:false,peek:null,notice:'',tries:0});
      clearTimeout(clueTimer);
      travelFrom(id,SCENES[state.area].covers[spot]);
      save();
      react(id,{text:'You found me!',action:'found',sound:true,focus:`[data-action="animal"][data-value="${id}"]`});
      schedule(7800);
    }
  });

  root.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    ignoreClick=0;
    const piece=event.target.closest('[data-action="pick"],[data-action="food"],[data-action="clean"]');
    if(piece&&!drag)drag={piece,id:event.pointerId,x:event.clientX,y:event.clientY};
    else if(event.target.closest('.ecosystem-board')&&!event.target.closest('button')){
      panning={id:event.pointerId,x:event.clientX,camera:state.camera};
    }
  });
  window.addEventListener('pointermove',event=>{
    if(panning?.id===event.pointerId){
      const dx=event.clientX-panning.x;
      if(!panning.moved&&Math.abs(dx)>8){
        panning.moved=true;
        root.setPointerCapture?.(event.pointerId);
      }
      const width=root.querySelector('.world-plane')?.offsetWidth-root.clientWidth;
      if(panning.moved&&width>0)setCamera(panning.camera-dx/width);
      return;
    }
    if(drag?.id!==event.pointerId)return;
    if(!ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>8){
      if(drag.piece.dataset.action==='clean'){
        clearDrag();
        ignoreClick=performance.now()+350;
        return tidy();
      }
      ghost=drag.piece.querySelector('.guide-sprite').cloneNode();
      ghost.classList.add('safari-drag-ghost');
      if(ghost instanceof HTMLCanvasElement)paint(ghost);
      document.body.append(ghost);
      if(drag.piece.dataset.action==='pick'){
        const item=SCENES[state.area].items.find(item=>item.id===drag.piece.dataset.value);
        root.querySelector(`[data-action="zone"][data-value="${item.zone}"]`)?.classList.add('zone-drag');
      }
    }
    if(ghost){
      ghost.style.left=event.clientX+'px';ghost.style.top=event.clientY+'px';
      if(event.clientX<34)setCamera(state.camera-.025);
      if(event.clientX>root.clientWidth-34)setCamera(state.camera+.025);
    }
  });
  window.addEventListener('pointerup',event=>{
    if(panning?.id===event.pointerId){
      if(panning.moved)ignoreClick=performance.now()+350;
      panning=null;
      return;
    }
    if(drag?.id!==event.pointerId)return;
    const {piece}=drag,moved=Boolean(ghost);
    const target=moved?document.elementFromPoint(event.clientX,event.clientY):null;
    clearDrag();
    if(!moved)return;
    ignoreClick=performance.now()+350;
    const {action,value}=piece.dataset;
    if(action==='pick'&&target?.closest('.ecosystem-board'))return place(value,undefined,dropPoint(event));
    const animal=action==='food'&&target?.closest('[data-action="animal"]');
    if(animal)return feed(animal.dataset.value,value);
    select(value);
  });
  window.addEventListener('pointercancel',clearDrag);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      audio.pause();
      clearDrag();
      clearTimeout(eventTimer);
      clearTimeout(clueTimer);
    }else{schedule();repeatClue();}
  });
  portrait.addEventListener('change',()=>{
    clearDrag();
    if(portrait.matches)audio.pause();
    render('h1');
    schedule();
    watchFood();
    repeatClue();
  });
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&state.screen!=='map')show(state.screen==='habitat'?'menu':'map');
  });
  window.setGameMuted=setMuted;
  window.showGameMenu=()=>show('map');
  document.body.classList.add('field-guide-active');
  render();
}
