'use strict';
/* Ashen Oath v7.10: collision-aligned, cached 2.5D masonry. No gameplay mutation. */
(()=>{
 if(globalThis.Panki710||typeof RPGRenderer==='undefined')return;
 const P=RPGRenderer.prototype,TAU2=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const G=globalThis.Panki710={version:'7.10',mode:'auto',level:2,frames:0,mean:1/60,stats:{ground:0,actors:0,fx:0},clamp,TAU:TAU2};
 try{const m=localStorage.getItem('panki.graphics.v710');if(['auto','high','balanced','low'].includes(m))G.mode=m;}catch{}
 G.level=G.mode==='high'?3:G.mode==='low'?1:2;
 G.setMode=m=>{if(!['auto','high','balanced','low'].includes(m))return;G.mode=m;G.level=m==='high'?3:m==='low'?1:2;G.frames=0;G.mean=1/60;try{localStorage.setItem('panki.graphics.v710',m);}catch{}};
 G.observe=dt=>{if(G.mode!=='auto'||!Number.isFinite(dt)||dt<=0)return;G.mean=G.mean*.97+clamp(dt,.005,.1)*.03;if(++G.frames<150)return;G.frames=0;if(G.mean>.029)G.level=Math.max(1,G.level-1);else if(G.mean<.019)G.level=Math.min(3,G.level+1);};
 const dungeon=new Set(['cave','crypt','temple','throne','fort','ruins','sanctuary','rift']);
 G.isDungeon=g=>!g.town&&(dungeon.has(g.world?.map?.biome)||g.s?.zone===98);
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a;};
 G.canvas=canvas;
 const hash=(a,b,k=0)=>{let n=Math.imul(a+71,374761393)^Math.imul(b+19,668265263)^Math.imul(k+5,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 G.hash=hash;
 function path(c,poly,dy=0){c.moveTo(poly[0].x,poly[0].y+dy);for(let i=1;i<poly.length;i++)c.lineTo(poly[i].x,poly[i].y+dy);c.closePath();}
 const rgb=(v,warm=0)=>`rgb(${clamp(v+warm,0,255)|0},${clamp(v+warm*.35,0,255)|0},${clamp(v-warm*.25+5,0,255)|0})`;
 let tile;
 function masonry(){if(tile)return tile;tile=canvas(384,256);const c=tile.getContext('2d');c.fillStyle='#1c2021';c.fillRect(0,0,384,256);
 for(let row=0;row<8;row++)for(let col=-1;col<6;col++){const x=col*64+(row%2)*32,y=row*32,k=(col+6)%6,v=65+hash(k,row)*32,rad=2+hash(k,row,8)*3;const a=x+2,b=y+2,w=60,h=28;c.beginPath();c.moveTo(a+rad,b);c.lineTo(a+w-rad,b+1);c.lineTo(a+w,b+rad);c.lineTo(a+w-1,b+h-rad);c.lineTo(a+w-rad,b+h);c.lineTo(a+rad,b+h-1);c.lineTo(a,b+h-rad);c.lineTo(a+1,b+rad);c.closePath();const fill=c.createLinearGradient(x,y,x+12,y+32);fill.addColorStop(0,rgb(v+16,7));fill.addColorStop(.3,rgb(v+4,5));fill.addColorStop(1,rgb(v-14,2));c.fillStyle=fill;c.fill();c.save();c.clip();for(let i=0;i<32;i++){let px=x+hash(k,row,i+11)*64,py=y+hash(k,row,i+52)*32;c.fillStyle=i%3?'#131a2019':'#e3d4a51c';c.fillRect(px,py,1+hash(k,row,i+89)*7,.6+hash(k,row,i+133)*2);}if(hash(k,row,9)>.55){c.strokeStyle='#181c1ee0';c.lineWidth=1.15;c.beginPath();c.moveTo(x+15,y+2);c.lineTo(x+23,y+10);c.lineTo(x+20,y+16);c.lineTo(x+35,y+26);c.stroke();c.strokeStyle='#bbad8728';c.translate(1,1);c.stroke();}c.restore();c.strokeStyle='#bac2b544';c.lineWidth=1;c.beginPath();c.moveTo(a,b+rad);c.lineTo(a+rad,b);c.lineTo(a+w-rad,b+1);c.stroke();}
 return tile;}
 function wall(c,poly,index,world){if(poly.length<3||poly.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return;const minY=Math.min(...poly.map(p=>p.y)),maxY=Math.max(...poly.map(p=>p.y)),h=clamp((maxY-minY)*.26,34,105),cx=poly.reduce((n,p)=>n+p.x,0)/poly.length,cy=poly.reduce((n,p)=>n+p.y,0)/poly.length;
 if((world.portals||[]).some(p=>Math.hypot(p.x-cx,p.y-cy)<230))return;
 c.save();c.beginPath();path(c,poly);c.clip();c.fillStyle='#222629c9';c.fillRect(0,0,world.w,world.h);
 c.globalAlpha=.62;const cap=c.createPattern(masonry(),'repeat');if(cap){c.fillStyle=cap;c.fillRect(0,0,world.w,world.h);}c.globalAlpha=1;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<12||(a.y+b.y)*.5<cy-h*.12)continue;c.save();c.transform(dx/len,dy/len,0,1,a.x,a.y-h);const face=c.createLinearGradient(0,0,0,h);face.addColorStop(0,'#66665c');face.addColorStop(.12,'#494b46');face.addColorStop(.78,'#313635');face.addColorStop(1,'#171b1d');c.fillStyle=face;c.fillRect(0,0,len,h);const rows=Math.max(2,Math.round(h/20)),rh=h/rows;for(let r=0;r<rows;r++){c.fillStyle='#15191cbb';c.fillRect(0,r*rh,len,1.8);c.fillStyle='#9b9a772b';c.fillRect(0,r*rh+2,len,1);for(let x=(r%2)*23;x<len;x+=46){c.fillStyle='#14191c9c';c.fillRect(x,r*rh,1.7,rh);c.fillStyle='#a8ab812e';c.fillRect(x+2,r*rh+2,1,rh-3);if(hash(index,r,Math.floor(x))>.7){c.strokeStyle='#1c222588';c.beginPath();c.moveTo(x+8,r*rh+3);c.lineTo(x+13,r*rh+9);c.lineTo(x+10,r*rh+rh);c.stroke();}}}
 c.fillStyle='#171d21';c.fillRect(0,0,len,7);c.fillStyle='#777b72';c.fillRect(0,-9,len,10);c.fillStyle='#a5a59477';c.fillRect(0,-10,len,2);for(let x=0;x<len;x+=48){c.fillStyle='#23292a';c.fillRect(x,-9,2,10);}c.restore();}
 c.restore();}
 const ground=P.buildGround;
 P.buildGround=function(g){const result=ground.apply(this,arguments),a=this.ground,w=g.world;if(!a||!w||!G.isDungeon(g)||!w.paintedFloor?.length)return result;const c=a.getContext('2d');c.save();c.scale(a.width/w.w,a.height/w.h);c.beginPath();path(c,w.paintedFloor);c.clip();
 for(const poly of w.paintedSolids||[]){if(poly.length<3)continue;c.beginPath();c.rect(-1,-1,w.w+2,w.h+2);path(c,poly);c.clip('evenodd');}
 c.save();c.globalAlpha=.68;c.transform(1,.36,-.62,.52,0,0);const tex=c.createPattern(masonry(),'repeat');if(tex){c.fillStyle=tex;const m=Math.max(w.w,w.h)*3;c.fillRect(-m,-m,m*2,m*2);}c.restore();
 const light=c.createRadialGradient(w.w*.47,w.h*.43,60,w.w*.5,w.h*.5,Math.max(w.w,w.h)*.68);light.addColorStop(0,'#c6aa6a0a');light.addColorStop(1,'#05091055');c.fillStyle=light;c.fillRect(0,0,w.w,w.h);c.restore();
 c.save();c.scale(a.width/w.w,a.height/w.h);const polys=w.paintedSolids||[],n=typeof RPGPaintedCollision!=='undefined'?RPGPaintedCollision.fields?.[g.s.act]?.length:polys.length;for(let i=0;i<Math.min(n??polys.length,polys.length);i++)wall(c,polys[i],i,w);c.restore();G.stats.ground++;return result;};
 const actorCache=new WeakMap();
 G.grade=function(source){if(!source?.width||!source?.height||G.level===1)return source;if(actorCache.has(source))return actorCache.get(source);let out;try{out=canvas(source.width,source.height);const c=out.getContext('2d');c.drawImage(source,0,0);const p=c.getImageData(0,0,out.width,out.height),d=p.data,stride=out.width*4;for(let i=0;i<d.length;i+=4){if(d[i+3]<5)continue;const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],contrast=(lum-108)*.15,shade=clamp((130-lum)/125,0,1),rim=i>=stride&&d[i-stride+3]<55?8:0;d[i]=clamp(d[i]+contrast+rim+3-shade*4,0,255);d[i+1]=clamp(d[i+1]+contrast+rim,0,255);d[i+2]=clamp(d[i+2]+contrast+rim+shade*7,0,255);}c.putImageData(p,0,0);actorCache.set(source,out);G.stats.actors++;return out;}catch{return source;}};
 if(typeof P.gothicCostume==='function'){const old=P.gothicCostume;P.gothicCostume=function(...a){return G.grade(old.apply(this,a));};}
 if(typeof P.motionCell==='function'){const old=P.motionCell;P.motionCell=function(image,cols,rows,row,frame){const cell=old.apply(this,arguments);if(!cell||G.level===1||cols!==6||rows!==8)return cell;return {...cell,canvas:G.grade(cell.canvas)};};}
 const draw=P.draw;P.draw=function(g,dt){G.observe(dt);return draw.apply(this,arguments);};
 if(globalThis.game?.renderer)globalThis.game.renderer.ground=null;
})();
