// Game-native vector artwork: candy colors, bold outlines, simple expressive shapes.
// Characters are drawn as interactive scene objects rather than framed illustrations.
export const INK='#243352';
export function oval(c,x,y,rx,ry,fill,stroke=INK,line=4){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}}
export function box(c,x,y,w,h,r,fill,stroke=INK,line=4){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}}
export function line(c,points,color=INK,width=5){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
export function polygon(c,points,fill,stroke=INK,width=4){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke();}}
export function text(c,s,x,y,size=30,color=INK){c.font=`700 ${size}px Fredoka, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);}
export function cloud(c,x,y,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);c.beginPath();c.moveTo(-90,20);c.bezierCurveTo(-125,-25,-70,-65,-35,-40);c.bezierCurveTo(-20,-100,65,-85,70,-35);c.bezierCurveTo(120,-55,155,17,105,32);c.closePath();c.fillStyle='#fffdf3';c.fill();c.strokeStyle='#abdcea';c.lineWidth=3;c.stroke();c.restore();}
export function tree(c,x,y,s=1,jungle=false){c.save();c.translate(x,y);c.scale(s,s);box(c,-28,-140,56,190,17,'#b87543');line(c,[[0,-75],[-62,-146]],'#704331',12);line(c,[[8,-115],[66,-180]],'#704331',12);for(const[xx,yy,r]of[[-70,-198,87],[55,-220,90],[0,-277,97],[-5,-179,87]])oval(c,xx,yy,r,r*.84,jungle?'#34bc73':'#6ed447',INK,5);c.restore();}
export function food(c,kind,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);if(kind==='apple'){line(c,[[1,-19],[5,-35]],'#66502f',7);oval(c,14,-29,14,7,'#6ac33c',INK,3);oval(c,-10,3,22,26,'#ff6655');oval(c,11,3,22,26,'#ff6655',null);c.beginPath();c.arc(1,4,31,-1.2,1.2);c.strokeStyle=INK;c.lineWidth=4;c.stroke();oval(c,-17,-5,5,9,'#ffb3a0',null);}else if(kind==='banana'){c.beginPath();c.moveTo(-28,-23);c.quadraticCurveTo(-16,32,35,-8);c.quadraticCurveTo(14,49,-22,29);c.quadraticCurveTo(-42,12,-28,-23);c.fillStyle='#ffe34b';c.fill();c.strokeStyle=INK;c.lineWidth=4;c.stroke();line(c,[[-28,-23],[-30,-31]],INK,6);}else if(kind==='twig'){line(c,[[-37,13],[35,-13]],'#81492d',13);line(c,[[-37,11],[35,-15]],'#d2934e',6);line(c,[[2,0],[1,-19]],'#81492d',9);}else if(kind==='can'){box(c,-28,-26,56,58,12,'#ffd747');box(c,22,-5,32,18,5,'#ffd747');c.beginPath();c.arc(-28,0,20,Math.PI*.5,Math.PI*1.5);c.strokeStyle=INK;c.lineWidth=7;c.stroke();oval(c,54,5,6,14,'#7bcef0');}else if(kind==='sponge'){box(c,-35,-21,70,45,13,'#ffdc45');for(const[xx,yy]of[[-19,-7],[8,10],[18,-9],[-10,10]])oval(c,xx,yy,4,3,'#e8b638',null);}else if(kind==='trash'){box(c,-23,-28,46,59,8,'#c9e4ed');line(c,[[-15,-8],[13,-8]],'#8ca5b5',5);line(c,[[-15,4],[13,4]],'#8ca5b5',5);box(c,-27,-32,54,10,4,'#8cacc0');}else if(kind==='flower'){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval(c,Math.cos(a)*14,Math.sin(a)*14,12,12,'#ff9bda',INK,2);}oval(c,0,0,10,10,'#ffe344',INK,2);}c.restore();}
function eye(c,x,y,blink=false){if(blink){line(c,[[x-9,y],[x,y-4],[x+9,y]],INK,4);return;}oval(c,x,y,13,18,'#fff',INK,3);oval(c,x+2,y+2,6,10,INK,null);oval(c,x+4,y-3,3,4,'#fff',null);}
export function animal(c,id,x,y,size=110,time=0,happy=false,flip=false){
  c.save();c.translate(x,y);c.scale((flip?-1:1)*size/110,size/110);const bob=happy?Math.sin(time/110)*6:Math.sin(time/750)*2;c.translate(0,bob);const blink=time%5100>4920;
  if(id==='fish'){oval(c,0,0,76,45,'#ffad46');polygon(c,[[64,0],[109,-45],[109,45]],'#ff7b55');eye(c,-30,-7,blink);line(c,[[-48,19],[-36,26],[-24,20]],INK,4);c.restore();return;}
  if(id==='frog'){oval(c,0,25,72,55,'#80df45');oval(c,-54,57,39,21,'#8aeb55');oval(c,54,57,39,21,'#8aeb55');oval(c,-34,-25,28,32,'#80df45');oval(c,34,-25,28,32,'#80df45');eye(c,-34,-28,blink);eye(c,34,-28,blink);oval(c,-48,12,10,6,'#ffb3b0',null);oval(c,48,12,10,6,'#ffb3b0',null);line(c,[[-29,18],[0,34],[29,18]],INK,5);c.restore();return;}
  if(id==='duck'||id==='bird'){const fill=id==='duck'?'#ffe34b':'#54c3ff';oval(c,0,30,75,53,fill);oval(c,-23,-33,53,51,fill);oval(c,22,31,30,21,id==='duck'?'#ffd035':'#338fee');polygon(c,[[-66,-22],[-109,-9],[-66,3]],'#ff9d38');eye(c,-39,-40,blink);polygon(c,[[57,26],[87,7],[73,43]],fill);if(id==='bird')polygon(c,[[-43,-80],[-17,-110],[-10,-80]],'#ffbe43');line(c,[[-30,77],[-30,92],[-47,92]],'#eb9941',7);line(c,[[25,77],[25,92],[8,92]],'#eb9941',7);c.restore();return;}
  const fill={cow:'#fffdf6',horse:'#bc7848',pig:'#ff9fc7',monkey:'#bc804d',elephant:'#9ca9ed'}[id]||'#ffbd68';
  if(id==='elephant'){oval(c,0,25,91,63,fill);for(const xx of[-57,-17,30,65])box(c,xx-13,52,29,46,12,fill);oval(c,-64,-44,48,64,'#b7c0ff');oval(c,21,-39,65,67,fill);eye(c,-1,-54,blink);eye(c,43,-54,blink);c.beginPath();c.moveTo(13,-21);c.bezierCurveTo(-15,40,41,66,65,20);c.lineWidth=26;c.strokeStyle=INK;c.stroke();c.lineWidth=18;c.strokeStyle=fill;c.stroke();line(c,[[8,-24],[37,-17]],'#fff',6);c.restore();return;}
  // Four-legged friends and monkeys have a fixed face and a soft living pose.
  oval(c,0,30,83,57,fill);for(const xx of[-53,-15,26,57])box(c,xx-10,61,24,44,9,fill);
  if(id==='cow'){oval(c,-26,22,21,17,'#364454',null);oval(c,41,48,18,15,'#364454',null);polygon(c,[[-46,-76],[-58,-109],[-22,-85]],'#fff0bc');polygon(c,[[26,-83],[62,-108],[49,-69]],'#fff0bc');}
  if(id==='horse'){oval(c,-26,-83,16,37,fill);oval(c,25,-85,16,37,fill);for(let i=0;i<5;i++)oval(c,-52-i*4,-57+i*21,14,20,'#70412d',INK,2);}
  else{oval(c,-54,-56,28,22,fill);oval(c,54,-56,28,22,fill);if(id==='pig'){polygon(c,[[-53,-76],[-58,-106],[-20,-85]],fill);polygon(c,[[30,-82],[63,-105],[52,-65]],fill);}}
  oval(c,0,-37,64,61,fill);if(id==='monkey'){oval(c,0,-29,49,46,'#ffe2a8',null);c.beginPath();c.arc(90,28,28,-1.7,2);c.strokeStyle=INK;c.lineWidth=12;c.stroke();c.strokeStyle=fill;c.lineWidth=6;c.stroke();}
  eye(c,-24,-53,blink);eye(c,24,-53,blink);oval(c,0,-7,id==='pig'?36:39,24,id==='pig'?'#f880b4':id==='cow'?'#ffc8bb':'#f5ce9b');oval(c,-13,-10,4,6,INK,null);oval(c,13,-10,4,6,INK,null);line(c,[[-16,14],[0,21],[16,14]],INK,4);oval(c,-46,-20,9,5,'#ffb3b0',null);oval(c,46,-20,9,5,'#ffb3b0',null);c.restore();
}
export function backdrop(c,world,w,h,time=0){
  const ground=h*.65;c.fillStyle=world==='jungle'?'#8beddf':'#87ddff';c.fillRect(0,0,w,h);
  oval(c,w*.86,h*.16,46,46,'#ffe453',INK,4);for(let i=0;i<8;i++){const a=i*Math.PI/4;line(c,[[w*.86+Math.cos(a)*59,h*.16+Math.sin(a)*59],[w*.86+Math.cos(a)*72,h*.16+Math.sin(a)*72]],'#f2b936',5);}
  cloud(c,((time/90)%(w+300))-150,h*.18,.65);cloud(c,w*.65,h*.24,.5);
  c.fillStyle=world==='jungle'?'#70d392':'#a6ed70';c.beginPath();c.moveTo(0,ground);c.bezierCurveTo(w*.2,ground-160,w*.35,ground-110,w*.6,ground);c.bezierCurveTo(w*.75,ground-180,w*.9,ground-110,w,ground);c.lineTo(w,h);c.lineTo(0,h);c.fill();
  c.fillStyle='#64d443';c.beginPath();c.moveTo(0,ground+55);c.quadraticCurveTo(w*.5,ground-45,w,ground+35);c.lineTo(w,h);c.lineTo(0,h);c.fill();
  if(world==='farm'){
    const x=w*.83,y=ground-70,s=w<900?.7:1; c.save();c.translate(x,y);c.scale(s,s);box(c,-110,-110,220,160,8,'#fb6658');polygon(c,[[-133,-105],[0,-205],[133,-105]],'#d64845');box(c,-45,-41,90,91,4,'#975236');line(c,[[-44,-40],[44,48]],'#ffeebc',7);line(c,[[44,-40],[-44,48]],'#ffeebc',7);box(c,-32,-139,64,43,4,'#b4ecff');c.restore();
    for(let x=0;x<w;x+=90){box(c,x,ground+3,17,68,5,'#fff4c7',INK,3);}line(c,[[0,ground+25],[w,ground+25]],'#fff4c7',15);
  }else if(world==='jungle'){
    for(const[x,y,s]of[[w*.04,ground,.9],[w*.93,ground,1.2],[w*.48,ground-80,.75]])tree(c,x,y,s,true);
  }else{
    c.beginPath();c.ellipse(w*.5,h*.78,w*.65,h*.29,0,0,Math.PI*2);c.fillStyle='#59cdf2';c.fill();c.strokeStyle='#287d9b';c.lineWidth=6;c.stroke();
    for(let i=0;i<8;i++){const x=w*(.08+i*.12),y=h*(.67+(i%3)*.08);line(c,[[x-25,y],[x+25,y]],'#b5f3ff',3);}
    for(const x of[w*.04,w*.94])for(let i=0;i<4;i++){line(c,[[x+i*12,h*.74],[x+i*12-9,h*.58]],'#299b52',8);oval(c,x+i*12-9,h*.58,7,24,'#c28a45',INK,3);}
  }
  for(let i=0;i<11;i++){const x=(i*173+53)%w,y=h*.88+(i%3)*h*.04;if(world!=='pond'||x<w*.1||x>w*.91){line(c,[[x-10,y],[x,y-16],[x+8,y]],'#31a747',3);}}
}
