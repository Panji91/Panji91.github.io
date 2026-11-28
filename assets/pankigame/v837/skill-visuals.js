'use strict';
(() => {
  const V=Panki800;
  const profiles=RPGSkillVisualProfiles;
  const atlas=new Image();
  atlas.src='/assets/pankigame/v837/skill-materials.webp';
  const palette={
    steel:['#62574b','#d4bc91','#fff0c7',0],
    ember:['#703521','#d67c43','#ffe4ac',1],
    blood:['#440e18','#a53b42','#ffb8a0',2],
    stone:['#584231','#b38963','#f0c291',3],
    fire:['#782818','#ef7440','#fff0a9',4],
    ice:['#254553','#78b9cf','#edfeff',5],
    lightning:['#3f4b79','#96b4e9','#e8f7ff',6],
    arcane:['#443258','#a987cf','#eedcf8',7],
    poison:['#35451d','#859956','#c6d999',8],
    thorn:['#33402c','#79975a','#d4da99',9],
    shadow:['#28202c','#816987','#dbb3d8',10],
    holy:['#665233','#cdb476','#fff1c3',11]
  };

  // Fixed slots and distinct symbols keep the same buff readable as others appear or expire.
  const buffs=[
    ['guard','holy',[[-6,-5],[0,-8],[6,-5],[5,2],[0,7],[-5,2],[-6,-5]]],
    ['rage','ember',[[-6,5],[-2,-7],[1,-2],[6,-7],[3,6]]],
    ['haste','thorn',[[-7,3],[0,-6],[7,3],[0,0],[-7,3]]],
    ['focus','steel',[[-6,0],[0,-7],[6,0],[0,7],[-6,0]]],
    ['manaWell','ice',[[0,-8],[5,1],[0,6],[-5,1],[0,-8]]],
    ['vampire','blood',[[-6,-6],[0,7],[6,-6],[0,-1],[-6,-6]]]
  ];
  const shortStroke=['steel','cut',.76,1], fleck=['ember','fracture',.58,4];
  const TAU=V.TAU;
  const clamp=(n,a=0,b=1)=>V.clamp(n,a,b);
  const sample=i=>{const n=Math.sin(i*43.125+5.378)*19705.432;return n-Math.floor(n);};
  const point=(x,y,a,d,z)=>[x+Math.cos(a)*d,y+Math.sin(a)*d,z];
  const signatures=f=>f.signature||f.spell||f.skill;
  const profileOf=f=>profiles[signatures(f)]||(f.kind==='slash'||f.kind==='vfxSlash'?shortStroke:fleck);

  const meshInk=m=>({
    line(a,b,w,shade){m.rod(a,b,w,w*.15,shade,3,3);},
    face(a,b,c,d,shade){m.quad(a,b,c,d,shade,3);}
  });
  const cssColor=value=>typeof value==='string'?value:'rgb('+value.map(x=>Math.round(x*255)).join(',')+')';
  const canvasInk=(c,project)=>({
    line(a,b,w,shade){
      const [x,y]=project(a),[u,v]=project(b);
      c.strokeStyle=cssColor(shade);c.lineWidth=w;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    },
    face(a,b,d,e,shade){
      c.fillStyle=cssColor(shade);c.beginPath();
      for(const [i,p] of [a,b,d,e].entries()){
        const [x,y]=project(p);
        if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.closePath();c.fill();
    }
  });
  const legacyProject=([x,y,z])=>[x,y-z*.82];

  function auraMarks(g,t,ink){
    if(!(g.s.hp>0))return;
    const p=g.world.player;
    for(const [slot,[key,material,glyph]] of buffs.entries()){
      const life=g.buffs[key];
      if(!(life>0))continue;
      const [shade,color,tip]=palette[material];
      const a=(slot+.25)*TAU/6,breathe=g.reducedMotion?0:Math.sin(t*2.3+slot)*2;
      const x=p.x+Math.cos(a)*42,y=p.y+Math.sin(a)*39;
      const dim=.7+.3*clamp(life*4);
      const z=2.6;
      for(let k=1;k<glyph.length;k++){
        const [a,b]=[glyph[k-1],glyph[k]].map(([dx,dy])=>[x+dx,y+dy,z]);
        ink.line(a,b,2.4,shade);ink.line(a,[b[0],b[1],z+.2],1.15,V.tint(color,dim));
      }
      const turn=g.reducedMotion?a:t*(slot%2===0?1.25:-1.12)+slot;
      for(let i=0;i<2;i++){
        const angle=turn+i*Math.PI,d=14+breathe;
        ink.line(point(x,y,angle,d,z+.25),point(x,y,angle+.23,d+2,z+.25),.9,V.tint(tip,dim));
      }
    }
  }

  function corners(ink,x,y,r,color,z=1.9){
    for(let i=0;i<4;i++){
      const a=(i+.5)*TAU/4;
      const p=point(x,y,a,r,z);
      ink.line(point(x,y,a-.29,r*.72,z),p,1.4,color);
      ink.line(p,point(x,y,a+.29,r*.72,z),1.4,color);
    }
  }

  V.cornerMarks837=(m,x,y,r,color)=>corners(meshInk(m),x,y,r,color);
  V.drawBuffs837=(m,g,t)=>auraMarks(g,t,meshInk(m));

  function ribbon(ink,x,y,r,a,span,width,z,colors,detail){
    const stripe=(s,part=1)=>{
      const taper=Math.pow(Math.sin(Math.PI*s),.76)*width*part;
      const rad=r*(.88+s*.14);
      const h=z+Math.sin(s*2.55)*12;
      const dir=a+s*span;
      return [point(x,y,dir,rad-taper,h),point(x,y,dir,rad,h+.8)];
    };
    for(let j=0;j<detail;j++){
      const f=j/detail,q=(j+1)/detail;
      const [a,b]=stripe(f),[c,d]=stripe(q);
      const color=V.mix(V.color(colors[0]),V.color(colors[1]),Math.pow(q,.92));
      ink.face(a,b,d,c,color);
      const [e,g]=stripe(f,.21),[h,k]=stripe(q,.21);
      ink.face(e,[g[0],g[1],g[2]+.4],[k[0],k[1],k[2]+.4],h,V.tint(colors[2],.36+q*.61));
    }
  }

  function effects(ink,e,time,detail,paint){
    const {x,y,r,a,profile,q,life,persistent}=e;
    const [material,mode,scale,count]=profile, colors=palette[material];
    const n=detail?count:Math.ceil(count*.68);
    const remain=persistent?Math.max(.32,clamp(life*3)):(1-q);
    if(remain<=0)return;
    const ri=clamp(r*scale,13,248);
    const flash=V.tint(colors[2],.62+remain*.38);
    const seed=(Math.floor(x*3+y*7)%227+227)%227;
    if(['cut','sweep','whirl'].includes(mode)){
      const spread=mode==='cut'?.89:mode==='sweep'?1.24:.97;
      const pivot=persistent?time*(material==='blood'?7.6:4.9):a-.58+q*(mode==='sweep'?3.2:1.05);
      const radius=ri*(mode==='cut'?.78+q*.16:.89);
      for(let i=0;i<n;i++){
        const angle=pivot+i*(mode==='cut'?.35:TAU/n);
        ribbon(ink,x,y,radius*(1-i*.037),angle,spread*(i%2===0?1:-.84),
          (mode==='whirl'?14:11)*remain,mode==='whirl'?13+6*i:23,colors,detail?10:6);
        const p=point(x,y,angle+spread*.78,radius*.97,mode==='whirl'?29:40);
        paint(material,p,ri*(mode==='whirl'?.45:.63),angle+Math.PI*.5,.30*remain);
      }
      return;
    }
    if(mode==='dash'||mode==='chain'){
      const tx=Number.isFinite(e.tx)?e.tx:x+Math.cos(a)*ri;
      const ty=Number.isFinite(e.ty)?e.ty:y+Math.sin(a)*ri;
      const length=Math.hypot(tx-x,ty-y)||1;
      const tangent=[-(ty-y)/length,(tx-x)/length];
      let from=[x,y,22];
      for(let i=1;i<=n;i++){
        const f=i/n,off=i===n?0:(sample(seed+i)-.5)*22;
        const to=[x+(tx-x)*f+tangent[0]*off,y+(ty-y)*f+tangent[1]*off,19+(i%3)*11];
        ink.line(from,to,(mode==='dash'?3.2:2)*remain,colors[1]);
        ink.line([from[0],from[1],from[2]+1],[to[0],to[1],to[2]+1],.82,flash);
        if(i===n||i%2===0)paint(material,to,ri*.43,a,.30*remain);
        from=to;
      }
      return;
    }
    if(mode==='fall'&&!persistent){
      const body=[x-(1-q)*ri*.9,y-(1-q)*ri*.32,9+(1-q)*145];
      ink.line([body[0]-25,body[1]-10,body[2]+46],body,6*remain+1,colors[1]);
      paint(material,body,ri*.72,.7,.73*remain);
      if(q<.55)return;
    }
    for(let i=0;i<n;i++){
      const angle=mode==='fan'?a+(i-(n-1)/2)*.23:(seed*.1+i*2.39996);
      const walk=mode==='line'?i/Math.max(1,n-1)-.5:0;
      const ff=(time*(mode==='rain'?1.7:.8)+sample(seed+i*13))%1;
      const rr=mode==='fan'?ri*(.32+i%3*.16):ri*Math.sqrt((i+.5)/n)*.83;
      const local=[x+Math.cos(angle)*rr,y+Math.sin(angle)*rr,0];
      if(mode==='line'){
        local[0]=x+Math.cos(a)*walk*ri*1.6-Math.sin(a)*Math.sin(i*3.17)*9;
        local[1]=y+Math.sin(a)*walk*ri*1.6+Math.cos(a)*Math.sin(i*3.17)*9;
      }
      const [u,v]=local;
      const lifePhase=persistent?ff:q;
      const z=3+(mode==='rain'?63*(1-ff):mode==='mist'?17+14*ff:mode==='pillar'?24+26*Math.sin(ff*Math.PI):9+27*Math.sin(lifePhase*Math.PI));
      const tip=point(u,v,angle,mode==='fan'?ri*.18:5+i%3*4,z+4);
      if(mode==='mist'){
        ink.line([u-7,v-3,z*.48],tip,3.9*remain,colors[0]);
        paint(material,tip,ri*.52,angle+lifePhase*.3,.37*remain);
      }else if(mode==='rain'){
        ink.line([u-9,v-3,z+22],tip,1.75,colors[1]);
        ink.line(tip,[tip[0]+4,tip[1]+3,Math.max(2,z-6)],.8,flash);
        if(i%3===0)paint(material,tip,ri*.35,-.5,.36*remain);
      }else if(mode==='buff'){
        ink.line([x,y,4],point(x,y,angle,16,27),1.7*remain,colors[1]);
      }else{
        const base=mode==='fan'?point(x,y,angle,8,21):[u-5,v,2];
        ink.line(base,tip,(mode==='pillar'?3.9:2.7)*remain,colors[1]);
        if(mode==='fracture'||mode==='line'||mode==='pillar'){
          ink.line([u,v,2],point(u,v,angle+.82,10,z*.62),1.1,flash);
        }
        if(i%2===0)paint(material,tip,ri*(mode==='pillar'?.51:.44),angle*.38,.53*remain);
      }
    }
  }

  function impactData(f){
    if(f.life<=0||!Number.isFinite(f.x+f.y))return null;
    const spell=signatures(f),profile=profileOf(f);
    if(f.kind==='vfxCast'||(spell&&['bloodspin','nightDance','shadowVortex','orbital'].includes(spell)&&f.kind!=='impact837'))return null;
    if(profile[1]==='buff')return null;
    if(f.kind==='signatureCast'&&['dash','chain'].includes(profile[1]))return null;
    const q=clamp(1-f.life/(f.maxLife||f.life||1));
    const radius=f.kind==='vfxHit'?24:!spell&&f.kind==='slash'?clamp((f.radius||60)*.72,28,98):(f.radius||44);
    let styled=profile;
    if(f.kind==='vfxDash')styled=[profile[0],'dash',profile[2],profile[3]];
    if(f.kind==='vfxBurst'&&spell)return null;
    return {x:f.x,y:f.y,tx:f.tx,ty:f.ty,r:radius,a:f.angle||0,q,life:f.life,profile:styled,persistent:false};
  }

  function zoneData(zone,g){
    if(zone.life<=0||zone.enemy||zone.kind==='danger')return null;
    const profile=profiles[signatures(zone)]||profiles[zone.kind]||
      (zone.kind==='orbit'?profiles.orbital:zone.kind==='firewall'?profiles.fireWall:fleck);
    const center=zone.follow&&g?g.world.player:zone;
    return {x:center.x,y:center.y,r:zone.radius||42,a:zone.angle||0,q:0,life:zone.life,profile,persistent:true};
  }

  function drawAtlas(c,project,zoom,budget){
    if(!atlas.complete||!atlas.naturalWidth)return ()=>{};
    return (material,p,size,angle,alpha)=>{
      if(budget.left<=0||alpha<.025)return;
      budget.left--;
      const cell=palette[material][3],w=atlas.naturalWidth/4,h=atlas.naturalHeight/3;
      const [x,y]=project(p);
      c.save();c.translate(x,y);c.rotate(angle);
      c.globalAlpha*=alpha;
      const d=clamp(size,13,155)*zoom;
      c.drawImage(atlas,cell%4*w,Math.floor(cell/4)*h,w,h,-d*.52,-d*.61,d,d);
      c.restore();
    };
  }

  const noInk={line(){},face(){}};
  const skipPaint=()=>{};
  function phase(g,t){return g?.reducedMotion?0:t;}
  function run(ink,data,g,t,paint=skipPaint){
    if(data)effects(ink,data,phase(g,t),V.mode!=='low'&&!g?.reducedMotion&&(g?.renderer?.width??1060)>=900,paint);
  }
  V.drawImpact837=(m,f,t,g)=>run(meshInk(m),impactData(f),g,t);
  V.drawZone837=(m,z,t,g)=>{
    if(z.life<=0)return;
    if(z.enemy||z.kind==='danger'){
      // Boss warnings retain the damage radius with separated chevrons instead of an outline.
      const ink=meshInk(m);
      const r=z.radius||40,color=z.color||'#e69b75';
      for(let i=0;i<10;i++){
        const a=i*TAU/10;
        ink.line(point(z.x,z.y,a-.052,r-6,2.5),point(z.x,z.y,a,r,2.5),1.7,color);
        ink.line(point(z.x,z.y,a,r,2.5),point(z.x,z.y,a+.052,r-6,2.5),1.7,color);
      }
      return;
    }
    run(meshInk(m),zoneData(z,g),g,t);
  };

  function missile(b){
    const [x,y,z]=V.projectilePosition830(b);
    const a=Math.atan2(b.vy??0,b.vx??1);
    const material=profiles[signatures(b)]?.[0]||(b.kind==='fire'?'fire':b.kind==='knife'?'steel':b.kind==='arrow'?'steel':'arcane');
    const arrow=b.kind==='arrow'||b.kind==='knife';
    const size=arrow?b.kind==='knife'?22:31:clamp((b.radius||6)*2.3,15,41);
    return {x,y,z,a,material,arrow,size,enemyColor:b.enemy?b.color:null};
  }
  function projectileInk(ink,v){
    const {x,y,z,a,material,arrow,size}=v;
    const [shade,color,flash]=palette[material];
    const back=point(x,y,a,-size,z-.7),tip=point(x,y,a,5,z+.6);
    ink.line(back,tip,arrow?1.38:3.8,v.enemyColor||(arrow?color:shade));
    ink.line(point(x,y,a,-size*.52,z+1),tip,arrow?.71:1.73,flash);
    if(arrow){
      for(const offset of [-.52,.52])ink.line(point(x,y,a+offset,-size*.37,z-.7),tip,1,flash);
    }
  }
  V.drawProjectile837=(m,b)=>projectileInk(meshInk(m),missile(b));

  V.drawEffectPaint837=(scene,w,g)=>{
    if(!scene.ctx)return;
    const paint=drawAtlas(scene.ctx,([x,y,z])=>scene.pos(x,y,z),scene.r.zoom,
      {left:V.mode==='low'?20:52});
    for(const z of w.zones||[])if(scene.near(z,210))run(noInk,zoneData(z,g),g,g.time,paint);
    for(const f of w.fx||[])if(f.kind!=='text'&&scene.near(f,170))run(noInk,impactData(f),g,g.time,paint);
    for(const b of w.projectiles||[])if(scene.near(b,48)){
      const v=missile(b);
      if(!v.arrow)paint(v.material,[v.x,v.y,v.z],v.size*1.27,v.a,.65);
    }
    for(const a of w.allies||[])if(a.life>0&&scene.near(a,70)){
      const mat=profiles[signatures(a)]?.[0]||'arcane';
      paint(mat,[a.x,a.y,14],33,.04,.36);
    }
  };

  // Keep projectile impacts tied to the original spell even after the cast is over.
  const areaHit=ArtisanGame.prototype.projectileArea;
  ArtisanGame.prototype.projectileArea=function(b,e){
    const result=areaHit.call(this,b,e),signature=signatures(b);
    if(!b.enemy&&signature)RPGCombatVFX.emit(this,'impact837',b.x,b.y,b.aoe,b.color,.36,{signature,angle:Math.atan2(b.vy,b.vx)});
    return result;
  };

  const updateWeaponAction=ArtisanGame.prototype.updateWeaponAction;
  ArtisanGame.prototype.updateWeaponAction=function(dt){
    const w=this.world,action=w.player.weaponAction;
    const count=w.zones.length;
    const result=updateWeaponAction.call(this,dt);
    if(action?.kind==='cast'&&action.aim&&this.world===w){
      for(let i=count;i<w.zones.length;i++)w.zones[i].angle=Math.atan2(action.aim.y,action.aim.x);
    }
    return result;
  };

  const renderer=RPGRenderer.prototype,baseEffect=renderer.effect,baseHero=renderer.hero;
  const baseGround=renderer.drawExpansionGround;

  renderer.effect=function(c,f,t,g){
    if(f.kind==='text')return baseEffect.call(this,c,f,t,g);
    if(!RPGCombatVFX.visible(this,f.x,f.y,(f.radius||60)+130))return;
    c.save();
    run(canvasInk(c,legacyProject),impactData(f),g,t,drawAtlas(c,legacyProject,1,{left:8}));
    c.restore();
  };
  renderer.drawZone=function(c,z,t){
    if(z.life<=0)return;
    const ink=canvasInk(c,legacyProject);
    c.save();
    if(z.enemy||z.kind==='danger'){
      corners(ink,z.x,z.y,z.radius||48,z.color||'#e69b75',2);
    }else run(ink,zoneData(z,this.activeGame),this.activeGame,t,drawAtlas(c,legacyProject,1,{left:8}));
    c.restore();
  };
  renderer.portal=function(c,p,t){
    c.save();
    const color=p.kind==='next'?'#dcc087':'#8fc4b9',ink=canvasInk(c,legacyProject);
    corners(ink,p.x,p.y,25,color);
    for(let i=0;i<4;i++){
      const x=p.x+(i-1.5)*10, z=10+Math.sin(t*2+i)*7;
      ink.line([x,p.y,z],[x,p.y,z+35+i*3],1.2,color);
    }
    this.label(c,p.label,p.x,p.y+24,'#e1d7a8',12);
    c.restore();
  };
  renderer.projectile=function(c,b){
    c.save();
    const v=missile(b);
    projectileInk(canvasInk(c,legacyProject),v);
    if(!v.arrow)drawAtlas(c,legacyProject,1,{left:1})(v.material,[v.x,v.y,v.z],v.size*1.27,v.a,.66);
    c.restore();
  };
  renderer.drawExpansionGround=function(c,g,t){
    const target=g.world.target;
    baseGround.call(this,c,g,t);
    c.save();
    const ink=canvasInk(c,legacyProject);
    auraMarks(g,t,ink);
    if(target)corners(ink,target.x,target.y,12,'#d4b984');
    c.restore();
  };
  renderer.hero=function(c,p,g,t){
    const active=g.skillAuras;
    if(p!==g.world.player||!active?.length)return baseHero.call(this,c,p,g,t);
    g.skillAuras=[];
    try{return baseHero.call(this,c,p,g,t);}
    finally{g.skillAuras=active;}
  };
})();
