// The park is persistent. Replays improve medals; rewards never require a streak.
export const ZONES=[{name:'Sunny Farm',world:'farm',icon:'🌻'},{name:'Jungle Grove',world:'jungle',icon:'🌴'},{name:'Ripple Pond',world:'pond',icon:'🪷'}];
export const PETS=['cow','pig','duck','rabbit','monkey','elephant','fox','frog','panda'];
export const DECOR=[{id:'flowers',name:'Flower patch',cost:30,icon:'🌷'},{id:'trees',name:'Fruit trees',cost:45,icon:'🌳'},{id:'fountain',name:'Splash fountain',cost:60,icon:'⛲'},{id:'picnic',name:'Picnic party',cost:80,icon:'🧺'},{id:'rainbow',name:'Rainbow arch',cost:100,icon:'🌈'},{id:'playground',name:'Play castle',cost:120,icon:'🏰'}];
const bounded=(n,max)=>Math.max(0,Math.min(max,Math.trunc(Number(n)||0)));
export function normalizePark(raw={}){
 raw=raw&&typeof raw==='object'?raw:{};
 const medals={};for(const[k,v]of Object.entries(raw.medals||{}))if(/^\d+$/.test(k)&&Number(k)<72){const medal=bounded(v,3);if(medal)medals[k]=medal;}
 const safariMedals={};for(const[k,v]of Object.entries(raw.safariMedals||{}))if(/^\d+$/.test(k)&&Number(k)<10000&&Number(v)>0)safariMedals[k]=bounded(v,3);
 const owned=[...new Set((Array.isArray(raw.owned)?raw.owned:[]).filter(id=>DECOR.some(d=>d.id===id)))];
 return {coins:bounded(raw.coins,999999),medals,safariMedals,owned,placed:Array.from({length:6},(_,i)=>owned.includes(raw.placed?.[i])?raw.placed[i]:null),pets:PETS.slice(0,Math.min(9,1+Math.floor((Object.keys(medals).length+Object.keys(safariMedals).length)/3))),session:raw.session&&Number.isInteger(raw.session.id)&&raw.session.id>=0&&raw.session.id<72?{id:raw.session.id,round:bounded(raw.session.round,4),done:[...new Set((Array.isArray(raw.session.done)?raw.session.done:[]).filter(i=>[0,1,2].includes(i)))],flubs:bounded(raw.session.flubs,999)}:null,visits:bounded(raw.visits,999999)};
}
export function unlockedMission(park){const p=normalizePark(park);for(let i=0;i<72;i++)if(!p.medals[i])return i;return 71;}
export function mission(id,visit=0){
 id=bounded(id,71);const zone=Math.floor(id/24),local=id%24,tier=Math.floor(local/6),stage=zone*3+local%3;
 const titles=['Picnic patrol','Bubble bath','Nest builders','Banana delivery','Rhythm rally','Blossom garden','Paddle trail','Firefly hops','Pond protectors'];
 return {id,zone,stage,tier,rounds:2+tier,title:titles[stage],variant:(id+visit)%3,pattern:3+tier,goal:3*(2+tier),reward:15+tier*5};
}
export function awardMission(park,id,stars=3){if(!Number.isInteger(id)||id<0||id>=72)return normalizePark(park);const p=normalizePark(park),m=mission(id,p.visits),first=!p.medals[id];p.medals[id]=Math.max(p.medals[id]||0,bounded(stars,3)||1);p.coins+=first?m.reward:Math.max(5,Math.floor(m.reward/2));p.session=null;p.visits++;return normalizePark(p);}
export function buyDecoration(park,id){const p=normalizePark(park),d=DECOR.find(d=>d.id===id);if(!d||p.owned.includes(id)||p.coins<d.cost)return p;p.coins-=d.cost;p.owned.push(id);return p;}
export function placeDecoration(park,id,slot){const p=normalizePark(park);if(p.owned.includes(id)&&Number.isInteger(slot)&&slot>=0&&slot<6)p.placed[slot]=id;return p;}
export function rhythmPattern(id,round,length){let seed=(id+1)*997+(round+1)*67;return Array.from({length},()=>{seed=(seed*1664525+1013904223)>>>0;return seed%3;});}

export function awardSafariTrip(park,level,stars=3){const p=normalizePark(park);if(!Number.isInteger(level)||level<0||level>9999)return p;const first=!p.safariMedals[level];p.safariMedals[level]=Math.max(p.safariMedals[level]||0,bounded(stars,3)||1);p.coins+=first?20:10;return normalizePark(p);}
