'use strict';
(()=>{const V=Panki800;if(typeof RPGRenderer==='undefined')return;
const vertex=`attribute vec3 aPos;attribute vec3 aNorm;attribute vec3 aColor;attribute float aMat;uniform vec2 uCamera;uniform vec2 uScreen;uniform float uZoom;uniform float uDepth;varying vec3 vPos;varying vec3 vNorm;varying vec3 vColor;varying float vMat;void main(){vec2 q=aPos.xy-uCamera;gl_Position=vec4(q.x*uZoom/uScreen.x*2.0,-(q.y-aPos.z*.82)*uZoom/uScreen.y*2.0+.02,-(q.y*.82+aPos.z*.57)/uDepth,1.0);vPos=aPos;vNorm=aNorm;vColor=aColor;vMat=aMat;}`;
const fragment=`#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 vPos;varying vec3 vNorm;varying vec3 vColor;varying float vMat;uniform vec3 uFog;uniform vec2 uCamera;uniform vec3 uLamp[4];uniform float uTime;uniform float uAmbient;uniform float uBiome;uniform float uDetail;uniform sampler2D uActorSurface;uniform float uActorSurfaceReady;uniform sampler2D uPaving;uniform float uPavingReady;uniform float uTerrain;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){
 if(vMat>10.01&&vMat<11.){gl_FragColor=vec4(.025,.022,.026,fract(vMat));return;}
 bool hero=vMat>15.5;
 float material=mod(vMat,16.);
 vec3 N=normalize(vNorm+vec3(.00001));if(!gl_FrontFacing)N=-N;vec3 L=normalize(vec3(-.55,-.35,1.0));vec3 c=vColor;vec2 uv=vPos.xy+vec2(vPos.z*.47,vPos.z*.72);float fine=noise(uv*.29),large=noise(uv*.036);float weather=noise(uv*.012);float tex=.64+.25*fine+.22*large+.18*weather;
if(uActorSurfaceReady>.5&&((material>1.5&&material<2.5)||(material>3.5&&material<4.5)||(material>7.5&&material<9.5))){
 vec2 cell=material<2.5?vec2(0.,0.):material<4.5?vec2(1.,0.):material<8.5?vec2(1.,1.):vec2(0.,1.);
 vec3 axis=abs(N);axis/=max(.001,axis.x+axis.y+axis.z);
 float grain=dot(axis,vec3(texture2D(uActorSurface,(cell+.018+.964*fract(vPos.yz/62.))/2.).r,
 texture2D(uActorSurface,(cell+.018+.964*fract(vPos.xz/62.))/2.).r,
 texture2D(uActorSurface,(cell+.018+.964*fract(vPos.xy/62.))/2.).r));tex*=.77+grain*.69;
}if(material>4.5&&material<5.5){vec2 p=vec2(vPos.x+mod(floor(vPos.y/22.),2.)*18.,vPos.y);vec2 q=fract(p/vec2(36.,22.));float edge=min(min(q.x,1.-q.x),min(q.y,1.-q.y));float joint=smoothstep(.018,.085,edge+(fine-.5)*.032);tex*=mix(.36,1.14,joint)*(.72+.34*hash(floor(p/vec2(36.,22.))));tex*=1.+uDetail*.13*noise(uv*.8);}else if(material>.5&&material<1.5){vec2 p=vec2(vPos.x+vPos.y*.49+mod(floor(vPos.z/16.),2.)*17.,vPos.z);vec2 q=fract(p/vec2(34.,16.));float joint=smoothstep(0.,.06,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));tex*=mix(.65,1.08,mix(joint,1.,abs(N.z)))*(.87+.21*hash(floor(p/vec2(34.,16.))));}else if(material>1.5&&material<2.5){tex*=.89+.16*noise(vec2(uv.x*.22,uv.y*.04));}else if(material>3.5&&material<4.5){tex*=.85+.25*noise(uv*.18);}else if(material>5.5&&material<6.5){tex*=.72+.28*noise(vPos.xy*.019)+.16*fine;}if(material>4.5&&material<6.5&&abs(N.z)>.45){
 if(uPavingReady>.5){
   vec2 cell=vec2(mod(uTerrain,3.),floor(uTerrain/3.));
   vec2 xy=(cell+.015+.970*fract(vPos.xy/324.))/vec2(3.,2.);
   vec3 paint=texture2D(uPaving,xy).rgb;
   c=mix(c,paint,.62);
 }
 float mask=smoothstep(.48,.74,weather*.70+large*.30);if(uBiome>1.5&&uBiome<2.5)c=mix(c,vec3(.63,.70,.74),mask*.78);else if(uBiome<.5||uBiome>2.5&&uBiome<3.5)c=mix(c,vec3(.21,.27,.16),mask*.40);else if(uBiome>.5&&uBiome<1.5)c=mix(c,vec3(.51,.36,.20),mask*.35);}float sun=max(0.,dot(N,L));float metal=step(1.5,material)*(1.-step(2.5,material));float rough=mix(15.,36.,fine);float shine=metal*pow(max(0.,dot(N,normalize(L+vec3(0.,.6,.8)))),rough)*.44;float rim=metal*pow(1.-abs(dot(N,normalize(vec3(0.,.82,1.)))),3.)*.09;vec3 lit=c*tex*(uAmbient+sun*.67)+vec3(shine+rim)*vec3(.93,.97,1.);
 if(hero){
   vec3 view=normalize(vec3(0.,.70,.86));
   vec3 key=normalize(vec3(-.67,.22,.73));
   float keyFill=smoothstep(.04,.84,dot(N,key));
   float edge=pow(max(0.,1.-abs(dot(N,view))),2.2);
   float glint=metal*pow(max(0.,dot(N,normalize(key+view))),mix(13.,27.,fine));
   float under=smoothstep(0.,32.,vPos.z);
   lit=c*tex*(vec3(.44,.47,.53)*mix(.80,1.,under)+vec3(.78,.63,.44)*keyFill);
   lit+=glint*vec3(.43,.31,.18)+edge*vec3(.060,.072,.069);
 }for(int i=0;i<4;i++){vec3 d=uLamp[i]-vPos;float dd=length(d);float a=max(0.,1.-dd/205.);lit+=c*vec3(1.,.54,.20)*a*a*(.6+.4*max(0.,dot(N,normalize(d))))*(1.0+.09*sin(uTime*9.+float(i)*2.));}if(material>2.5&&material<3.5)lit=c*1.37+vec3(.12,.05,.02);if(material>6.5&&material<7.5)lit=c*.65;float fog=smoothstep(700.,2100.,length(vPos.xy-uCamera));lit=mix(lit,uFog,fog*.65);gl_FragColor=vec4(clamp(lit,0.,1.),1.);}`;
function shader(gl,type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
class Scene{constructor(r){this.r=r;this.canvas=document.createElement('canvas');this.canvas.id='panki3d';this.labels=document.createElement('canvas');this.labels.id='panki3dLabels';for(const c of [this.canvas,this.labels]){c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;';}r.canvas.after(this.canvas,this.labels);this.gl=this.canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:false})||this.canvas.getContext('experimental-webgl');if(!this.gl){this.canvas.remove();this.canvas=document.createElement('canvas');this.canvas.id='panki3d';this.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;';r.canvas.after(this.canvas);this.software=new V.Software(this.canvas);this.ctx=this.labels.getContext('2d');this.world=null;this.avg=16;this.scale=1;this.last=0;this.frames=0;return;}let gl=this.gl,p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));this.program=p;this.attrib=['aPos','aNorm','aColor','aMat'].map(n=>gl.getAttribLocation(p,n));this.uniform=Object.fromEntries(['uCamera','uScreen','uZoom','uDepth','uFog','uLamp[0]','uTime','uAmbient','uBiome','uDetail','uPaving','uPavingReady','uTerrain','uActorSurface','uActorSurfaceReady'].map(n=>[n,gl.getUniformLocation(p,n)]));this.paving=gl.createTexture();this.pavingAct=-1;this.pavingReady=false;gl.bindTexture(gl.TEXTURE_2D,this.paving);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([100,100,100,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.actorSurface=gl.createTexture();this.actorSurfaceReady=false;
const actorSurfaceImage=new Image();
actorSurfaceImage.onload=()=>{if(gl.isContextLost())return;gl.bindTexture(gl.TEXTURE_2D,this.actorSurface);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,actorSurfaceImage);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.actorSurfaceReady=true;};
actorSurfaceImage.src='/assets/pankigame/v833/material.webp';
this.staticBuffer=gl.createBuffer();this.dynamicBuffer=gl.createBuffer();this.ctx=this.labels.getContext('2d');this.world=null;this.avg=16;this.scale=1;this.last=0;this.frames=0;this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();V.failed=true;this.hide()});this.canvas.addEventListener('webglcontextrestored',()=>{V.failed=true;this.hide()});gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.frontFace(gl.CW);}
 updatePaving(){
   if(this.terrainRequested)return;
   this.terrainRequested=true;
   const image=new Image();
   image.onload=()=>{
     const gl=this.gl;
     if(gl.isContextLost())return;
     gl.bindTexture(gl.TEXTURE_2D,this.paving);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
     this.pavingReady=true;
   };
   image.src='/assets/pankigame/v842/terrain.webp';
 }
 hide(){this.canvas.style.display=this.labels.style.display='none';this.r.canvas.style.opacity='1'}
 show(){this.canvas.style.display=this.labels.style.display='block';this.r.canvas.style.opacity='0'}
 size(){let r=this.r,mode=V.mode,sc=mode==='high'?Math.min(devicePixelRatio||1,1.6):mode==='low'?.7:mode==='auto'?this.scale:1;sc=Math.min(sc,this.software ? .75 : 1.75,Math.sqrt((this.software?520000:1800000)/Math.max(1,r.width*r.height)));let w=Math.max(1,Math.round(r.width*sc)),h=Math.max(1,Math.round(r.height*sc));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.gl?.viewport(0,0,w,h)}let d=Math.min(devicePixelRatio||1,1.7);let lw=Math.round(r.width*d),lh=Math.round(r.height*d);if(this.labels.width!==lw||this.labels.height!==lh){this.labels.width=lw;this.labels.height=lh}this.labelScale=d;}
 upload(buffer,m,usage){let gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,m.array(),usage);return m.count}
 drawBuffer(buffer,n){if(!n)return;let gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(let i=0;i<4;i++){let a=this.attrib[i];if(a<0)continue;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12)}gl.drawArrays(gl.TRIANGLES,0,n)}
 near(e,extra=180){let r=this.r;return Math.abs(e.x-r.camera.x)<r.width/r.zoom*.5+extra&&Math.abs(e.y-r.camera.y)<r.height/r.zoom*.5+extra+100}
 pos(x,y,z=0){let r=this.r;return [r.width/2+(x-r.camera.x)*r.zoom,r.height*.51+(y-r.camera.y-z*.82)*r.zoom]}
 text(e,txt,z=95,color='#e1d7bd',size=11){let c=this.ctx,[x,y]=this.pos(e.x,e.y,z);c.font=`600 ${size}px system-ui`;c.textAlign='center';c.lineJoin='round';c.strokeStyle='#090c10';c.lineWidth=3;c.strokeText(txt,x,y);c.fillStyle=color;c.fillText(txt,x,y)}
 hp(e,z){if(e.hp>=e.maxHp||!e.maxHp)return;let c=this.ctx,[x,y]=this.pos(e.x,e.y,z);c.fillStyle='#171318';c.fillRect(x-19,y,38,4);c.fillStyle=e.boss?'#ce8b42':'#a94136';c.fillRect(x-18,y+1,36*V.clamp(e.hp/e.maxHp,0,1),2)}
 draw(g,dt){let r=this.r,w=g.world,p=w.player,t=g.time,gl=this.gl;if(!w||!p)return;this.show();r.zoom=(r.width<650?.74:r.height<500?.77:.91)*(typeof RPGExpansion!=='undefined'?RPGExpansion.state(g.s).settings.zoom||1:1);let target=g.cinematic?.focus||p,k=Math.min(1,dt*7);r.camera.x+=(target.x-r.camera.x)*k;r.camera.y+=(target.y-r.camera.y)*k;const clampCam=(v,size,span)=>size>span?span/2:V.clamp(v,size/2,span-size/2);r.camera.x=clampCam(r.camera.x,r.width/r.zoom,w.w);r.camera.y=clampCam(r.camera.y,r.height/r.zoom,w.h);if(g.shake>0&&!g.reducedMotion){r.camera.x+=Math.sin(t*91)*g.shake*3;r.camera.y+=Math.cos(t*79)*g.shake*2;}let now=performance.now();if(this.last&&now-this.last<500)this.avg=this.avg*.95+(now-this.last)*.05;this.last=now;if(++this.frames%60===0&&V.mode==='auto'){if(this.avg>25)this.scale=Math.max(.55,this.scale-.08);else if(this.avg<18)this.scale=Math.min(r.width<900?1:1.35,this.scale+.05)}this.size();const propsReady=V.scenery842.ready(),combatReady=V.combat842.ready();if(this.world!==w||propsReady!==this.propsReady||combatReady!==this.combatReady){this.propsReady=propsReady;this.combatReady=combatReady;let b=V.buildWorld(g);this.world=w;this.theme=b.p;this.lights=b.lights;this.staticCount=this.software?this.software.upload(b.mesh,true):this.upload(this.staticBuffer,b.mesh,gl.STATIC_DRAW);this.meshVertices=this.staticCount}let m=new V.Mesh(),theme=this.theme;const visible=e=>this.near(e);let c=this.ctx;c.setTransform(this.labelScale,0,0,this.labelScale,0,0);c.clearRect(0,0,r.width,r.height);
 for(const d of w.deco||[])if(d.type==='torch'&&visible(d))V.torch(m,d.x,d.y,0,t,theme);
 const combat=V.combat842;
 const heroSprite=combat.recoil(V.preparePaintedPlayer834?.(this,g,p,t),g,p),sprites=heroSprite?[heroSprite]:[];
 const addPainted=sprite=>{
   if(!sprite||this.heroPainter834===false)return false;
   sprites.push(sprite);
   return true;
 };
 for(const prop of V.scenery842.sprites(g,e=>visible(e)))addPainted(prop);
 for(const n of w.npcs||[]){if(!visible(n))continue;if(!addPainted(V.paintedNpc834(n)))V.actor(m,n,{npc:true,job:n.type==='blacksmith'?'warrior':'mage',color:({shop:'#596b4d',healer:'#8a7160',gambler:'#773e47',blacksmith:'#8b5c35'})[n.type]||'#5d626a',t,scale:1,face:0});this.text(n,n.name||n.label||n.type,99,'#e2cfa1')}
 const visibleEnemies=(w.enemies||[]).filter(e=>e.hp>0&&visible(e));
 const biome=['forest','desert','snow','coast','inferno'][g.s.act]||'forest';
 const detailCount=V.mode==='low'?8:r.width<900?12:25;
 const nearby=new Set(visibleEnemies.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,detailCount));
 for(const e of visibleEnemies){
   const kind=e.archetype||'',scale=e.boss?1.9:kind==='brute'?1.35:kind==='swarm'?.80:1.02;
   const attack=e.motionAttack,angle=attack?.angle??Math.atan2(p.y-e.y,p.x-e.x);
   const action=attack?{age:attack.age,duration:attack.duration,releaseRatio:attack.release/attack.duration,fired:attack.fired}:null;
   const face=angle-Math.PI/2,lowDetail=!nearby.has(e);
   const portrait=addPainted(combat.recoil(V.paintedMonster834(g,e,t),g,e));
   const body=combat.reactionPose(g,e);
   const flash=combat.hitFlash(g,e);
   if(flash)addPainted(flash);
   if(!portrait&&lowDetail&&!e.boss){m.frustum(e.x,e.y,0,12*scale,7*scale,43*scale,e.tint||'#746250',4,5);this.hp(e,49*scale);continue;}
   const job=['archer'].includes(kind)?'archer':['specter','hexer','frost','pyro'].includes(kind)?'mage':'warrior';
   const options={enemy:true,job,kind,action,boss:e.boss,biome,species:e.gothicSpecies,t,scale,face,walking:!!e.motionMoving,lowDetail:V.mode==='low'};
   if(!portrait&&!e.boss&&(['swarm','stalker'].includes(kind)||/wolf|beast|spider/i.test(kind)))V.creature830(m,body,options);
   else if(!portrait)V.actor(m,body,{...options,gear:kind==='archer'?{mainHand:{subtype:'bow'}}:job==='mage'?{mainHand:{subtype:'staff'}}:e.boss?{mainHand:{subtype:V.bossStyle833(biome).weapon}}:{mainHand:{subtype:'axe'}}});
   if(e.boss&&!g.reducedMotion)V.bossCue833(m,e,options);
   this.hp(e,90*scale);
   if(e.boss||e.guardian||e.elite||w.selectedEnemy===e.id)this.text(e,e.name||'몬스터',104*scale,'#e8b47e',e.boss?13:10);
   if(e.elite||e.guardian)V.cornerMarks837(m,e.x,e.y,22*scale,'#b49765');
 }
 for(const a of w.allies||[])if(visible(a)){V.actor(m,a,{job:g.s.classId,gear:g.s.gear,t,scale:.9,walking:true,face:0,defaultWeapon:true})}
 if(w.pet&&visible(w.pet)&&!addPainted(V.paintedPet834(g,w.pet,t)))V.beast(m,w.pet,t,'#9e967c',.63);
 const action=p.weaponAction,dir=action?.aim||{x:p.faceX??1,y:p.faceY??0};
 const shadow=this.software?null:new V.Mesh();
 if(shadow)V.heroShadow834(shadow,p,V.heroScale834);
 if(!heroSprite){
   const hero=new V.heroMesh834();
   V.actor(hero,combat.reactionPose(g,p),{hero:true,job:g.s.classId,gear:g.s.gear,t,scale:V.heroScale834,face:Math.atan2(dir.y,dir.x)-Math.PI/2,
     walking:p.moving,walkDistance:p.walkDistance,action,biome,lowDetail:V.mode==='low'});
   for(let i=0;i<hero.data.length;i++)m.data.push(hero.data[i]+(i%10===9?16:0));
 }
 const heroFlash=combat.hitFlash(g,p);
 if(heroFlash)addPainted(heroFlash);
 for(const d of w.drops||[]){if(!visible(d))continue;let rarity=d.item?.rarity||0,col=d.item?RPG_DATA.rarityColors[rarity]:'#e7cf82',z=8+Math.sin(t*3+d.x)*2;if(!addPainted(V.paintedDrop834(d,t)))V.loot833(m,d,z,t,col);if(rarity>=2){m.frustum(d.x,d.y,8,2,1,60+rarity*16,col,3,5);V.cornerMarks837(m,d.x,d.y,11,col)}this.text(d,d.item?.name||'보급 물약',-19,col,10)}
 for(const d of w.runeDrops||[]){
   if(!visible(d))continue;
   addPainted(V.paintedDrop834(d,t));
   this.text(d,RPGExpansion.runes[d.rune]?.name||'룬',-18,'#d4c4a1',10);
 }
 for(const po of w.portals||[]){if(!visible(po)||(po.hidden&&Math.hypot(po.x-p.x,po.y-p.y)>210))continue;if(combatReady&&this.heroPainter834!==false){
   for(const sprite of combat.portal(po,g,t))addPainted(sprite);
   this.text(po,po.label||po.name||'이동',128,po.hidden?'#d7b9ec':'#c9e4dc',12);
   continue;
 }let color=po.kind==='endgame'?'#9bd9d7':po.hidden?'#c6a1f0':'#e7b765';V.cornerMarks837(m,po.x,po.y,29,color);for(let i=0;i<12;i++){let a=i*V.TAU/12+t*.5;m.frustum(po.x+Math.cos(a)*24,po.y+Math.sin(a)*24,4+(i*13+t*18)%47,1.7,0,7,color,3,4)}this.text(po,po.label||po.name||'이동',100,color,12)}
 for(const z of w.zones||[]){
   if(!visible(V.zoneCenter838(z,w)))continue;
   if(combat.isZone(z)&&this.heroPainter834!==false){
     for(const sprite of combat.zoneSprites(z,g,t,V.mode==='low'||r.width<900))addPainted(sprite);
   }else V.drawZone837(m,z,t,g);
 }
 V.drawBuffs837(m,g,t);
 for(const b of w.projectiles||[])if(visible(b)){
   V.drawProjectile837(m,b);
 }
 for(const f of w.fx||[])if(visible(f)){if(f.kind==='text')this.text(f,f.text,40+(1-f.life/f.maxLife)*50,f.color||'#ffe3ad',f.big?22:14);else if(!combat.isOldHit(f))V.drawImpact837(m,f,t,g)}
 if(w.target)V.cornerMarks837(m,w.target.x,w.target.y,12,'#d4b984');
 V.drawEffectPaint837(this,w,g);
 sprites.sort((a,b)=>a.y-b.y);
 if(this.software){let count=this.software.upload(m,false);this.software.draw(this,g,dt,sprites);this.dynamicVertices=count;r.drawMinimap(g);V.stats={fps:Math.round(1000/this.avg),staticVertices:this.staticCount,dynamicVertices:count,mode:V.mode,renderer:'Software 3D',width:this.canvas.width,height:this.canvas.height,visibleTriangles:this.software.triangles};return;}let selected=this.lights.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,4);for(const e of selected)if(this.near(e)&&!(w.deco||[]).some(d=>d.type==='torch'&&d.x===e.x&&d.y===e.y)){m.frustum(e.x,e.y,e.z,5,0,10+Math.sin(t*6+e.x)*3,'#ffad4d',3,6)}while(selected.length<4)selected.push({x:-99999,y:-99999,z:0});let col=V.color(theme.sky);gl.clearColor(...col,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);let u=this.uniform;gl.uniform2f(u.uCamera,r.camera.x,r.camera.y);gl.uniform2f(u.uScreen,r.width,r.height);gl.uniform1f(u.uZoom,r.zoom);gl.uniform1f(u.uDepth,Math.max(5000,w.w+w.h));gl.uniform3fv(u.uFog,col);gl.uniform3fv(u['uLamp[0]'],selected.flatMap(e=>[e.x,e.y,e.z]));gl.uniform1f(u.uTime,t);gl.uniform1f(u.uAmbient,theme.dungeon?.47:.62);gl.uniform1f(u.uBiome,g.s.act);gl.uniform1f(u.uDetail,V.mode==='low'?0.:1.);gl.uniform1f(u.uTerrain,theme.terrain??0);this.updatePaving();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.paving);gl.uniform1i(u.uPaving,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.actorSurfaceReady?this.actorSurface:this.paving);gl.uniform1i(u.uActorSurface,1);gl.uniform1f(u.uActorSurfaceReady,this.actorSurfaceReady&&V.mode!=='low'?1:0);gl.activeTexture(gl.TEXTURE0);
gl.uniform1f(u.uPavingReady,this.pavingReady?1:0);this.drawBuffer(this.staticBuffer,this.staticCount);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 this.drawBuffer(this.dynamicBuffer,this.upload(this.dynamicBuffer,shadow,gl.DYNAMIC_DRAW));
 gl.depthMask(true);gl.disable(gl.BLEND);
 let count=this.upload(this.dynamicBuffer,m,gl.DYNAMIC_DRAW);this.drawBuffer(this.dynamicBuffer,count);
 if(sprites.length)V.drawPaintedSprites834(this,g,sprites);
 this.dynamicVertices=count;r.drawMinimap(g);V.stats={fps:Math.round(1000/this.avg),staticVertices:this.staticCount,dynamicVertices:count,mode:V.mode,renderer:'WebGL',width:this.canvas.width,height:this.canvas.height};}
}
V.mode='auto';try{V.mode=localStorage.getItem('panki800-quality')||'auto'}catch{}if(!['auto','high','balanced','low','classic'].includes(V.mode))V.mode='auto';V.setMode=x=>{V.mode=x;try{localStorage.setItem('panki800-quality',x)}catch{}};const original=RPGRenderer.prototype.draw;RPGRenderer.prototype.draw=function(g,dt){if(!V.graphicsReady838||g.panel==='title'||V.presentation831==='painted'||V.mode==='classic'||V.failed){this.scene800?.hide();return original.call(this,g,dt)}try{this.scene800??=new Scene(this);this.scene800.draw(g,dt)}catch(e){console.warn('v8 graphics fallback',e);V.failed=true;this.scene800?.hide();return original.call(this,g,dt)}};
})();
