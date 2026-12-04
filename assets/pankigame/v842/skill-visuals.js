'use strict';
(() => {
  const V=Panki800;
  const profiles=RPGSkillVisualProfiles;
  const signatures=f=>f.signature||f.spell||f.skill;
  // Keep projectile impacts tied to the original spell even after the cast is over.
  const areaHit=ArtisanGame.prototype.projectileArea;
  ArtisanGame.prototype.projectileArea=function(b,e){
    const result=areaHit.call(this,b,e),signature=signatures(b);
    if(!b.enemy&&signature)RPGCombatVFX.emit(this,'impact837',b.x,b.y,b.aoe,b.color,.36,{signature,angle:Math.atan2(b.vy,b.vx)});
    return result;
  };

  const auraVariants=new WeakMap();
  const updateWeaponAction=ArtisanGame.prototype.updateWeaponAction;
  ArtisanGame.prototype.updateWeaponAction=function(dt){
    const w=this.world,action=w.player.weaponAction;
    const count=w.zones.length, fxCount=w.fx.length;
    const hadReleased=action?.fired;
    const result=updateWeaponAction.call(this,dt);
    if(action?.kind==='cast'&&action.aim&&this.world===w){
      if(!hadReleased&&action.fired&&this.cooldowns?.[action.index]>0&&['guard','immortal'].includes(action.spell)){
        auraVariants.set(this,action.spell);
      }
      const angle=Math.atan2(action.aim.y,action.aim.x);
      for(let i=count;i<w.zones.length;i++)w.zones[i].angle=angle;
      for(let i=fxCount;i<w.fx.length;i++){
        const f=w.fx[i];
        if(f.kind==='vfxCast'&&signatures(f)===action.spell)f.angle=angle;
      }
    }
    return result;
  };

  if(globalThis.Game2Boot)return;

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

  // Persistent auras use the active buff colors and symbols.
  const buffs=[
    ['guard','holy',[[-6,-5],[0,-8],[6,-5],[5,2],[0,7],[-5,2],[-6,-5]]],
    ['immortal','holy',[[-7,1],[-3,-6],[0,0],[3,-6],[7,1],[4,6],[-4,6],[-7,1]]],
    ['rage','ember',[[-6,5],[-2,-7],[1,-2],[6,-7],[3,6]]],
    ['haste','thorn',[[-7,3],[0,-6],[7,3],[0,0],[-7,3]]],
    ['focus','steel',[[-6,0],[0,-7],[6,0],[0,7],[-6,0]]],
    ['manaWell','arcane',[[0,-8],[5,1],[0,6],[-5,1],[0,-8]]],
    ['vampire','blood',[[-6,-6],[0,7],[6,-6],[0,-1],[-6,-6]]]
  ];
  const shortStroke=['steel','cut',.76,1], fleck=['ember','fracture',.58,4];
  const glowRgb={
    steel:'255,214,158',ember:'255,123,49',blood:'239,40,48',stone:'223,144,83',
    fire:'255,113,35',ice:'126,228,255',lightning:'118,161,255',arcane:'181,114,255',
    poison:'151,209,42',thorn:'152,206,89',shadow:'159,91,231',holy:'255,211,110'
  };

  const TAU=V.TAU;
  const clamp=(n,a=0,b=1)=>V.clamp(n,a,b);
  const sample=i=>{const n=Math.sin(i*43.125+5.378)*19705.432;return n-Math.floor(n);};
  const point=(x,y,a,d,z)=>[x+Math.cos(a)*d,y+Math.sin(a)*d,z];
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
    const active=buffs.filter(([key])=>g.buffs[key]>0);
    if(!active.length)return;
    const [,material]=active[0];
    const [shade,color,tip]=palette[material];
    const now=g.reducedMotion?0:t;
    const radius=55;
    const z=3.2;
    const fade=.52+.48*clamp(Math.max(...active.map(([key])=>g.buffs[key]))*4);
    const pulse=(.86+.14*Math.cos(now*3))*fade;

    // The primary aura surrounds the feet. Any other active buffs color its ornaments.
    for(let i=0;i<6;i++){
      const [,accent,glyph]=active[i%active.length];
      const [edge,mid,lit]=palette[accent];
      const direction=i*TAU/6;
      const rotation=now*.62+direction;
      const center=point(p.x,p.y,direction,radius*.68,z+.15);
      const bright=(.76+.24*Math.cos(now*4-direction))*fade;
      for(let k=1;k<glyph.length;k++){
        const [a,b]=[glyph[k-1],glyph[k]].map(([dx,dy])=>[
          center[0]+dx*.93,center[1]+dy*.93,z+.25
        ]);
        ink.line(a,b,2.6,edge);
        ink.line([a[0],a[1],z+.5],[b[0],b[1],z+.5],1.22,V.tint(lit,bright));
      }
      const rim=point(p.x,p.y,direction,radius,z);
      const knot=point(p.x,p.y,direction,radius*.85,z);
      const left=point(p.x,p.y,direction-.26,radius*.76,z);
      const right=point(p.x,p.y,direction+.26,radius*.76,z);
      ink.face(rim,left,knot,right,edge);
      ink.line(left,rim,1.6,V.tint(mid,pulse));
      ink.line(rim,right,1.6,V.tint(mid,pulse));
      ink.line(knot,rim,.85,V.tint(lit,bright));

      // Short chasing highlights leave gaps in the outer trace.
      for(let j=0;j<4;j++){
        const a=rotation+j*.073;
        const b=a+.073;
        const strength=(j+1)/4;
        ink.face(point(p.x,p.y,a,radius-4,z),point(p.x,p.y,a,radius+1,z),
          point(p.x,p.y,b,radius+1,z),point(p.x,p.y,b,radius-4,z),V.tint(color,(.62+strength*.30)*fade));
        ink.line(point(p.x,p.y,a,radius,z+.4),point(p.x,p.y,b,radius,z+.4),.92,V.tint(tip,(.62+strength*.36)*fade));
      }
      if(i%2===0){
        const ray=point(p.x,p.y,direction,radius*.28,z);
        ink.line(ray,center,1.4,shade);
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
  V.drawBuffs837=(m,g,t)=>{
    if(!V.skillSprites841.canDraw({spell:'guard'}))auraMarks(g,t,meshInk(m));
  };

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

  function streaks(ink,paint,material,x,y,r,angle,q,strength,seed,n,mode){
    const [shade,mid,tip]=palette[material];
    for(let i=0;i<n;i++){
      const side=(sample(seed+i*3)-.5)*2;
      const dir=angle+side*(mode==='fan'?.62:1.12);
      const pace=.57+sample(seed+i*5+1)*.61;
      const travel=r*(.21+q*pace);
      const lift=(.22+sample(seed+i*7+2)*.78)*Math.sin(q*Math.PI)*r*.58;
      const end=point(x,y,dir,travel,4+lift);
      const back=point(x,y,dir,Math.max(0,travel-r*(.08+strength*.29)),3+lift*.65);
      const middle=back.map((a,j)=>a+(end[j]-a)*.55);
      ink.line(back,end,2.4*strength,V.tint(shade,.85));
      ink.line(middle,end,1.55*strength,V.tint(mid,.89));
      ink.line(middle,end,.62*strength,V.tint(tip,Math.min(1,.71+strength*.27)));
      if(i%3===0)paint(material,end,r*.26,dir,.36*strength);
    }
  }

  function explosion(ink,paint,material,x,y,r,a,q,strength,seed,n){
    const [shade,mid,tip]=palette[material];
    const fire=material==='fire'||material==='ember';
    const rise=Math.sin(Math.PI*q);
    const center=[x,y,8+rise*r*.29];
    paint(material,center,r*(.73+q*.43),a,.91*strength);
    if(fire){
      paint(material,center,r*(.91+q*.32),a,.95*strength,'flame');
      paint(material,center,r*.31,a,.99*Math.pow(strength,2),'core');
    }
    for(let i=0;i<n;i++){
      const dir=(i+.18)*TAU/n+seed*.08;
      const weight=.58+.42*sample(seed+i*8);
      const d=r*(.12+q*.84)*weight;
      const lift=6+rise*r*(.19+sample(seed+i*19)*.38);
      const ember=point(x,y,dir,d,lift);
      const previous=point(x,y,dir-.026,Math.max(0,d-r*.20*strength),lift*.79);
      ink.line(previous,ember,2.8*strength,mid);
      ink.line(previous,ember,1.03*strength,tip);
      if(fire){
        const flare=point(x,y,dir,d*.76,lift*.74);
        paint(material,flare,r*(.65+q*.34)*weight,dir,.92*strength,'flame');
        paint(material,ember,r*.34,dir,.54*strength,'core');
        if(q>.30&&i%2===0){
          const drift=point(x,y,dir+.11,d*.91,lift+q*r*.22);
          paint(material,drift,r*(.37+q*.33),dir,(q-.30)*strength*1.08,'soot');
        }
      }else{
        const base=point(x,y,dir,d*.57,3);
        ink.line(base,ember,4*strength,shade);
        paint(material,ember,r*.36,dir,.60*strength);
      }
    }
    streaks(ink,paint,material,x,y,r,a,q,strength,seed,n,'blast');
    streaks(ink,paint,material,x,y,r,a+Math.PI,q,strength,seed+59,n,'blast');
  }

  function fanTrail(ink,paint,e,r,strength,detail){
    const blades=e.spell==='fan'||e.spell==='shuriken';
    const count=blades?(detail?7:5):3;
    const spread=blades?.23:.19;
    const material=blades?'arcane':'holy';
    const [shade,mid,tip]=palette[material];
    for(let i=0;i<count;i++){
      const direction=e.a+(i-(count-1)/2)*spread;
      const reach=r*(.23+e.q*.93)*(1-Math.abs(i-(count-1)/2)*.035);
      const z=21+Math.sin(Math.PI*e.q)*10;
      const tail=point(e.x,e.y,direction+(blades?.09:0),Math.max(7,reach-r*.33),z*.82);
      const head=point(e.x,e.y,direction,reach,z);
      ink.line(tail,head,2.7*strength,shade);
      ink.line(tail,head,1.10*strength,mid);
      paint(material,head,blades?29:24,direction,.72*strength,'core');
      if(blades){
        const edge=point(head[0],head[1],direction+1.28,8,z+3);
        ink.line(head,edge,1.5*strength,tip);
      }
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
    if(e.contact){
      streaks(ink,paint,material,x,y,ri,a,q,remain,seed,detail?7:4,'fan');
      paint(material,[x,y,23],ri*.65,a,.85*remain,'core');
      return;
    }
    if(e.fanTrail){
      fanTrail(ink,paint,e,ri,remain,detail);
      return;
    }
    if(['cut','sweep','whirl'].includes(mode)){
      const spread=mode==='cut'?.89:mode==='sweep'?1.24:.97;
      const pivot=persistent?a+time*(material==='blood'?7.6:4.9):a-.58+q*(mode==='sweep'?3.2:1.05);
      const radius=ri*(mode==='cut'?.78+q*.16:.89);
      const heavy=!e.basic;
      const width=heavy?(mode==='whirl'?25:18):8;
      for(let i=0;i<n;i++){
        const angle=pivot+i*(mode==='cut'?.35:TAU/n);
        ribbon(ink,x,y,radius*(1-i*.037),angle,spread*(mode==='whirl'||i%2===0?1:-.84),
          width*remain,mode==='whirl'?10+6*i:23,colors,detail?14:8);
        if(heavy){
          ribbon(ink,x,y,radius*(.82-i*.029),angle-.27,spread*.84,
            width*.44*remain,mode==='whirl'?7+5*i:15,colors,detail?10:5);
          const fling=persistent?(time*2.15+i*.29)%1:q;
          streaks(ink,paint,material,x,y,ri*.94,angle+spread*.62,fling,remain,seed+i*41,detail?6:3,'fan');
        }
        const p=point(x,y,angle+spread*.78,radius*.97,mode==='whirl'?29:40);
        paint(material,p,ri*(mode==='whirl'?.45:.63),angle+Math.PI*.5,(heavy?.74:.25)*remain);
        if(heavy)paint(material,p,ri*.34,angle+Math.PI*.5,.64*remain,'core');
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
        ink.line(from,to,(mode==='dash'?12:8)*remain,colors[0]);
        ink.line(from,to,(mode==='dash'?6:4.4)*remain,colors[1]);
        if(mode==='chain'&&i<n){
          const split=point(to[0],to[1],a+(i%2===0?.94:-.94),17+i*2,to[2]+8);
          ink.line(from,split,1.65*remain,colors[1]);
          ink.line(to,split,.83*remain,flash);
        }
        ink.line([from[0],from[1],from[2]+1],[to[0],to[1],to[2]+1],.82,flash);
        if(i===n||i%2===0)paint(material,to,ri*.58,a,.61*remain);
        from=to;
      }
      return;
    }
    if(mode==='fall'&&!persistent){
      if(q<.48){
        const body=[x-(1-q)*ri*.9,y-(1-q)*ri*.32,9+(1-q)*145];
        for(let i=0;i<Math.min(n,5);i++){
          const tail=[body[0]-22-i*8,body[1]-9-i*5,body[2]+28+i*12];
          ink.line(tail,body,8*remain+2,colors[i%2]);
          paint(material,tail,ri*(.63-i*.065),.7,.63*remain);
        }
        paint(material,body,ri*.89,.7,.98*remain);
        return;
      }
      const impact=(q-.48)/.52;
      explosion(ink,paint,material,x,y,ri,a,impact,(1-impact)*.89,seed,n);
      return;
    }
    if(mode==='bolt'&&!persistent){
      explosion(ink,paint,material,x,y,ri,a,q,remain,seed,n);
      return;
    }
    if(!persistent&&mode!=='mist'){
      streaks(ink,paint,material,x,y,ri,a,q,remain,seed,n,mode);
      if(mode==='fracture')streaks(ink,paint,material,x,y,ri,a+Math.PI,q,remain,seed+29,n,mode);
    }
    if(mode==='mist'){
      if(material!=='poison'){
        paint(material,[x,y,9],ri*1.09,time*.15,.39*remain);
      }else{
        for(let i=0;i<4;i++){
          const a=time*.28+i*TAU/4;
          paint(material,point(x,y,a,ri*.58,3),ri*.67,a,.32*remain);
        }
      }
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
        const smoke=material==='poison'?point(x,y,angle,ri*(.57+ff*.32),5+ff*7):tip;
        paint(material,smoke,ri*.45,angle+lifePhase*.3,.37*remain);
        if(i%2===0)paint(material,smoke,ri*.18,angle,.58*remain,'core');
      }else if(mode==='rain'){
        ink.line([u-9,v-3,z+22],tip,1.75,colors[1]);
        ink.line(tip,[tip[0]+4,tip[1]+3,Math.max(2,z-6)],.8,flash);
        if(z<19)paint(material,[tip[0],tip[1],3],ri*.33,-.5,.70*remain,'core');
        else if(i%2===0)paint(material,tip,ri*.18,-.5,.59*remain,'core');
      }else if(mode==='buff'){
        ink.line([x,y,4],point(x,y,angle,16,27),1.7*remain,colors[1]);
      }else{
        const base=mode==='fan'?point(x,y,angle,8,21):[u-5,v,2];
        const left=point(tip[0],tip[1],angle-.85,4+i%3*2,z*.55);
        const right=point(tip[0],tip[1],angle+.85,4+i%3*2,z*.65);
        ink.face(base,left,tip,right,colors[0]);
        ink.line(base,tip,(mode==='pillar'?6:3.4)*remain,colors[1]);
        ink.line(right,tip,1.25*remain,flash);
        if(mode==='fracture'||mode==='line'||mode==='pillar'){
          ink.line([u,v,2],point(u,v,angle+.82,10,z*.62),1.1,flash);
        }
        if(i%2===0)paint(material,tip,ri*(mode==='pillar'?.51:.44),angle*.38,.72*remain);
      }
    }
  }

  function impactData(f){
    if(f.life<=0||!Number.isFinite(f.x+f.y))return null;
    const spell=signatures(f),profile=profileOf(f);
    if(f.kind==='projectileContact839'){
      const q=clamp(1-f.life/(f.maxLife||f.life||1));
      return {x:f.x,y:f.y,r:29,a:f.angle||0,q,life:f.life,profile:[f.material,'fan',1,5],material:f.material,kind:'contact',contact:true};
    }
    if(f.kind==='vfxCast'&&['triple','volley','fan','shuriken'].includes(spell)){
      const q=clamp(1-f.life/(f.maxLife||f.life||1));
      return {x:f.x,y:f.y,r:148,a:f.angle||0,q,life:f.life,profile,spell,kind:f.kind,fanTrail:true};
    }
    if(f.kind==='vfxCast'&&spell){
      const q=clamp(1-f.life/(f.maxLife||f.life||1));
      return {x:f.x,y:f.y,r:f.radius||54,a:f.angle||0,q,life:f.life,profile,spell,kind:f.kind,onlyPresentation:true};
    }
    if(f.kind==='vfxCast'||(spell&&['bloodspin','nightDance','shadowVortex','orbital'].includes(spell)&&f.kind!=='impact837'))return null;
    if(profile[1]==='buff')return null;
    if(f.kind==='signatureCast'&&['dash','chain'].includes(profile[1]))return null;
    const q=clamp(1-f.life/(f.maxLife||f.life||1));
    const radius=f.kind==='vfxHit'?24:!spell&&f.kind==='slash'?clamp((f.radius||60)*.72,28,98):(f.radius||44);
    let styled=profile;
    if(f.kind==='vfxDash')styled=[profile[0],'dash',profile[2],profile[3]];
    if(f.kind==='vfxBurst'&&spell)return null;
    return {x:f.x,y:f.y,tx:f.tx,ty:f.ty,r:radius,a:f.angle||0,q,life:f.life,profile:styled,spell,kind:f.kind,basic:!spell&&(f.kind==='slash'||f.kind==='vfxSlash'),persistent:false};
  }

  V.zoneCenter838=(zone,world)=>
    zone.follow&&!zone.enemy&&zone.kind!=='danger'?(world?.player||zone):zone;

  function zoneData(zone,g){
    if(zone.life<=0||zone.enemy||zone.kind==='danger')return null;
    const spell=signatures(zone)||(zone.kind==='firewall'?'fireWall':zone.kind==='shadowvortex'?'shadowVortex':zone.kind);
    const profile=profiles[spell]||
      (zone.kind==='orbit'?profiles.orbital:zone.kind==='firewall'?profiles.fireWall:fleck);
    const center=V.zoneCenter838(zone,g?.world);
    return {x:center.x,y:center.y,r:zone.radius||42,a:zone.angle||0,q:0,life:zone.life,profile,spell,persistent:true};
  }

  function lightPaint(c,project,zoom,budget){
    return (material,[x,y,z],size,alpha,flat=false)=>{
      if(budget.left<=0||alpha<.025)return;
      budget.left--;
      const [cx,cy]=project([x,y,z]);
      const d=Math.max(2,clamp(size,12,200)*zoom);
      const rgb=glowRgb[material];
      c.save();
      c.translate(cx,cy);
      if(flat)c.scale(1,.68);
      c.globalCompositeOperation='screen';
      const glow=c.createRadialGradient(0,0,0,0,0,d);
      glow.addColorStop(0,'rgba('+rgb+','+Math.min(.92,alpha)+')');
      glow.addColorStop(.26,'rgba('+rgb+','+alpha*.55+')');
      glow.addColorStop(.62,'rgba('+rgb+','+alpha*.20+')');
      glow.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=glow;
      c.fillRect(-d,-d,d*2,d*2);
      c.restore();
    };
  }

  function effectLighting(data,light){
    if(!data||data.onlyPresentation)return;
    const {x,y,r,a,profile,q,life,persistent}=data;
    const [material,mode,scale]=profile;
    if(data.basic||data.fanTrail||data.contact||mode==='buff')return;
    const reach=clamp(r*scale,20,195);
    const power=persistent?.22*clamp(life*4):Math.pow(1-q,1.65);
    if(mode==='fall'&&q<.48){
      light(material,[x-(1-q)*reach*.9,y-(1-q)*reach*.32,9+(1-q)*145],reach*.49,.40*power);
      return;
    }
    if(mode==='cut'||mode==='fan'||mode==='dash'){
      const p=point(x,y,a,reach*.51,19);
      light(material,p,reach*.69,power*.42);
    }else{
      light(material,[x,y,2],reach*(persistent?1.11:.66+q*.4),power*.57,true);
      if(!persistent&&q<.45)light(material,[x,y,17],reach*.33,power*.65);
    }
  }

  const brushes=new Map();
  function turbulence(x,y){
    let total=0;
    for(let octave=0;octave<4;octave++){
      const size=1<<octave;
      const u=x*size,v=y*size,i=Math.floor(u),j=Math.floor(v);
      let a=u-i,b=v-j;
      a=a*a*(3-2*a);
      b=b*b*(3-2*b);
      const top=sample(i*29+j*73+octave*41)*(1-a)+sample((i+1)*29+j*73+octave*41)*a;
      const bottom=sample(i*29+(j+1)*73+octave*41)*(1-a)+sample((i+1)*29+(j+1)*73+octave*41)*a;
      total+=(top*(1-b)+bottom*b)*(.54/size);
    }
    return total;
  }
  function brush(material,kind){
    const key=material+kind;
    if(brushes.has(key))return brushes.get(key);
    const sprite=document.createElement('canvas');
    const size=96;
    sprite.width=sprite.height=size;
    const c=sprite.getContext('2d');
    const rgb=glowRgb[material];
    if(kind==='flame'||kind==='soot'){
      const pixels=c.createImageData(size,size);
      for(let j=0;j<size;j++){
        for(let i=0;i<size;i++){
          const x=(i+.5)/size*2-1,y=(j+.5)/size*2-1;
          const motion=turbulence(x*2.4+6,y*1.7+4);
          const radius=Math.hypot(x,y);
          const coverage=clamp((1-radius)*2.05+(motion-.58)*1.67);
          const heat=clamp(coverage*(.46+motion*1.3));
          const offset=(j*size+i)*4;
          if(kind==='flame'){
            pixels.data[offset]=255;
            pixels.data[offset+1]=32+209*Math.pow(heat,1.38);
            pixels.data[offset+2]=6+175*Math.pow(heat,3.2);
            pixels.data[offset+3]=coverage*coverage*(.51+motion*.49)*255;
          }else{
            pixels.data[offset]=28+46*motion;
            pixels.data[offset+1]=23+21*motion;
            pixels.data[offset+2]=21+12*motion;
            pixels.data[offset+3]=coverage*coverage*(.29+motion*.43)*255;
          }
        }
      }
      c.putImageData(pixels,0,0);
    }else{
      const radial=c.createRadialGradient(48,48,0,48,48,47);
      radial.addColorStop(0,'rgba(255,252,232,.94)');
      radial.addColorStop(.20,'rgba('+rgb+',.66)');
      radial.addColorStop(.54,'rgba('+rgb+',.19)');
      radial.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=radial;
      c.fillRect(0,0,size,size);
    }
    brushes.set(key,sprite);
    return sprite;
  }

  function drawAtlas(c,project,zoom,budget){
    return (material,p,size,angle,alpha,kind)=>{
      if(budget.left<=0||alpha<.025||(!kind&&(!atlas.complete||!atlas.naturalWidth)))return;
      budget.left--;
      const cell=palette[material][3],w=atlas.naturalWidth/4,h=atlas.naturalHeight/3;
      const [x,y]=project(p);
      c.save();c.translate(x,y);c.rotate(angle);
      c.globalCompositeOperation=kind==='soot'?'source-over':'screen';
      c.globalAlpha*=alpha;
      const d=clamp(size,13,155)*zoom;
      if(kind){
        const width=kind==='flame'?d*.76:d;
        c.drawImage(brush(material,kind),-width*.5,-d*.66,width,d);
      }else c.drawImage(atlas,cell%4*w,Math.floor(cell/4)*h,w,h,-d*.52,-d*.61,d,d);
      c.restore();
    };
  }

  const noInk={line(){},face(){}};
  const skipPaint=()=>{};
  function phase(g,t){return g?.reducedMotion?0:t;}
  function run(ink,data,g,t,paint=skipPaint){
    if(data&&!data.onlyPresentation)effects(ink,data,phase(g,t),V.mode!=='low'&&!g?.reducedMotion&&(g?.renderer?.width??1060)>=900,paint);
  }
  V.drawImpact837=(m,f,t,g)=>{
    const data=impactData(f);
    if(!V.skillSprites841.canDraw(data))run(meshInk(m),data,g,t);
  };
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
    const data=zoneData(z,g);
    if(!V.skillSprites841.canDraw(data))run(meshInk(m),data,g,t);
  };

  function missile(b){
    const [x,y,z]=V.projectilePosition830(b);
    const a=Math.atan2(b.vy??0,b.vx??1);
    const material=profiles[signatures(b)]?.[0]||(b.kind==='fire'?'fire':b.kind==='knife'?'steel':b.kind==='arrow'?'steel':'arcane');
    const arrow=b.kind==='arrow'||b.kind==='knife';
    const knife=b.kind==='knife';
    const spell=signatures(b);
    const size=arrow?knife?26:34:clamp((b.radius||6)*2.3,15,41);
    return {x,y,z,a,material,arrow,knife,spell,size,enemyColor:b.enemy?b.color:null};
  }
  function projectileInk(ink,v){
    const {x,y,z,a,material,arrow,size}=v;
    const [shade,color,flash]=palette[material];
    const back=point(x,y,a,-size,z-.7),tip=point(x,y,a,5,z+.6);
    if(v.spell&&!v.enemyColor){
      const trail=point(x,y,a,-size*(v.knife?2.2:2.9),z-4);
      const trailing=v.arrow?(v.knife?'#745392':'#ad8950'):shade;
      ink.line(trail,back,v.arrow?1.35:3.3,trailing);
      ink.line(back,tip,v.arrow?2.3:4.1,color);
    }
    ink.line(back,tip,arrow?1.38:3.8,v.enemyColor||(arrow?color:shade));
    ink.line(point(x,y,a,-size*.52,z+1),tip,arrow?.71:1.73,flash);
    if(arrow){
      for(const offset of [-.52,.52])ink.line(point(x,y,a+offset,-size*.37,z-.7),tip,1,flash);
    }
  }
  V.drawProjectile837=(m,b)=>{
    const v=missile(b);
    if(b.enemy||!V.skillSprites841.canDraw(projectileData(v,b)))projectileInk(meshInk(m),v);
  };

  function projectilePaint(v,paint,light=skipPaint){
    if(v.arrow){
      if(v.spell&&!v.enemyColor){
        const trail=v.knife?'arcane':'holy';
        paint(trail,[v.x,v.y,v.z],v.size*.92,v.a,.64,'core');
      }
      return;
    }
    light(v.material,[v.x,v.y,v.z],v.size*1.25,.5);
    paint(v.material,[v.x,v.y,v.z],v.size*1.72,v.a,.86);
    if(v.material==='fire')paint('fire',[v.x,v.y,v.z],v.size*1.09,v.a,.83,'core');
  }

  function drawAuras(c,project,zoom,g,time,limit){
    if(!g||g.s.hp<=0)return;
    const p=g.world.player;
    const active=buffs.filter(([spell])=>g.buffs[spell]>0);
    for(const [i,[buff]] of active.slice(0,2).entries()){
      const spell=buff==='guard'&&auraVariants.get(g)==='immortal'?'immortal':buff;
      const data={spell,kind:'aura',x:p.x,y:p.y,r:58-i*14,a:0,q:0,life:g.buffs[buff],persistent:true};
      if(!V.skillSprites841.paint(c,project,zoom,data,time,limit,g.reducedMotion)){
        V.skillPresentation840.draw(c,project,zoom,data,time,limit,g.reducedMotion);
        break;
      }
    }
  }

  const projectileData=(v,b)=>({x:v.x,y:v.y,z:v.z,r:v.size,a:v.a,q:0,life:b.life,spell:v.spell,kind:'projectile',persistent:true});

  V.drawEffectPaint837=(scene,w,g)=>{
    if(!scene.ctx)return;
    const low=V.mode==='low'||scene.r.width<900||scene.r.height<=500;
    const project=([x,y,z])=>scene.pos(x,y,z);
    const paint=drawAtlas(scene.ctx,project,scene.r.zoom,{left:low?32:90});
    const light=lightPaint(scene.ctx,project,scene.r.zoom,{left:low?12:28});
    const limit={left:low?52:114,low};
    const present=V.skillPresentation840.draw;
    drawAuras(scene.ctx,project,scene.r.zoom,g,g.time,limit);
    const draw=data=>{
      if(V.skillSprites841.paint(scene.ctx,project,scene.r.zoom,data,g.time,limit,g.reducedMotion))return;
      effectLighting(data,light);
      run(noInk,data,g,g.time,paint);
      present(scene.ctx,project,scene.r.zoom,data,g.time,limit,g.reducedMotion);
    };
    for(const z of w.zones||[])if((!V.combat842?.isZone(z)||scene.heroPainter834===false)&&scene.near(V.zoneCenter838(z,w),210))draw(zoneData(z,g));
    for(const f of w.fx||[])if(f.kind!=='text'&&!V.combat842?.isOldHit(f)&&scene.near(f,170))draw(impactData(f));
    for(const b of w.projectiles||[])if(scene.near(b,48)){
      const v=missile(b);
      const data=projectileData(v,b);
      if(!b.enemy&&V.skillSprites841.paint(scene.ctx,project,scene.r.zoom,data,g.time,limit,g.reducedMotion))continue;
      projectilePaint(v,paint,light);
      if(v.spell&&!b.enemy)present(scene.ctx,project,scene.r.zoom,data,g.time,limit,g.reducedMotion);
    }
    for(const a of w.allies||[])if(a.life>0&&scene.near(a,70)){
      const mat=profiles[signatures(a)]?.[0]||'arcane';
      const data={x:a.x,y:a.y,r:40,a:0,q:0,life:a.life,spell:signatures(a),persistent:true};
      if(V.skillSprites841.paint(scene.ctx,project,scene.r.zoom,data,g.time,limit,g.reducedMotion))continue;
      paint(mat,[a.x,a.y,14],33,.04,.36);
      present(scene.ctx,project,scene.r.zoom,data,g.time,limit,g.reducedMotion);
    }
  };

  const renderer=RPGRenderer.prototype,baseEffect=renderer.effect,baseHero=renderer.hero;
  const baseGround=renderer.drawExpansionGround;

  renderer.effect=function(c,f,t,g){
    if(f.kind==='text')return baseEffect.call(this,c,f,t,g);
    if(V.combat842?.isOldHit(f))return;
    if(!RPGCombatVFX.visible(this,f.x,f.y,(f.radius||60)+130))return;
    c.save();
    const data=impactData(f);
    if(V.skillSprites841.paint(c,legacyProject,1,data,t,{left:22,low:V.mode==='low'},g?.reducedMotion)){
      c.restore();
      return;
    }
    effectLighting(data,lightPaint(c,legacyProject,1,{left:2}));
    run(canvasInk(c,legacyProject),data,g,t,drawAtlas(c,legacyProject,1,{left:14}));
    V.skillPresentation840.draw(c,legacyProject,1,data,t,{left:21,low:V.mode==='low'},g?.reducedMotion);
    c.restore();
  };
  renderer.drawZone=function(c,z,t){
    if(z.life<=0)return;
    const ink=canvasInk(c,legacyProject);
    c.save();
    if(z.enemy||z.kind==='danger'){
      corners(ink,z.x,z.y,z.radius||48,z.color||'#e69b75',2);
    }else{
      if(this.activeGame&&V.combat842?.isZone(z)){
        const sprites=V.combat842.zoneSprites(z,this.activeGame,t,true);
        for(const s of sprites)V.combat842.drawCanvas(c,s);
        c.restore();
        return;
      }
      const data=zoneData(z,this.activeGame);
      if(V.skillSprites841.paint(c,legacyProject,1,data,t,{left:22,low:V.mode==='low'},this.activeGame?.reducedMotion)){
        c.restore();
        return;
      }
      effectLighting(data,lightPaint(c,legacyProject,1,{left:2}));
      run(ink,data,this.activeGame,t,drawAtlas(c,legacyProject,1,{left:12}));
      V.skillPresentation840.draw(c,legacyProject,1,data,t,{left:21,low:V.mode==='low'},this.activeGame?.reducedMotion);
    }
    c.restore();
  };
  renderer.portal=function(c,p,t){
    const g=this.activeGame;
    if(g&&V.combat842?.ready()){
      if(!V.combat842.shouldDrawPortal(p,g))return;
      for(const s of V.combat842.portal(p,g,t))V.combat842.drawCanvas(c,s);
      this.label(c,p.label||p.name||'이동',p.x,p.y+20,'#c9e4dc',12);
      return;
    }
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
    if(!b.enemy&&V.skillSprites841.paint(c,legacyProject,1,projectileData(v,b),0,{left:2,low:true},true)){
      c.restore();
      return;
    }
    projectileInk(canvasInk(c,legacyProject),v);
    projectilePaint(v,drawAtlas(c,legacyProject,1,{left:2}));
    if(v.spell&&!b.enemy)V.skillPresentation840.draw(c,legacyProject,1,projectileData(v,b),0,{left:3,low:true},true);
    c.restore();
  };
  renderer.drawExpansionGround=function(c,g,t){
    const target=g.world.target;
    baseGround.call(this,c,g,t);
    c.save();
    const ink=canvasInk(c,legacyProject);
    if(!V.skillSprites841.canDraw({spell:'guard'}))auraMarks(g,t,ink);
    drawAuras(c,legacyProject,1,g,t,{left:20,low:V.mode==='low'});
    if(target)corners(ink,target.x,target.y,12,'#d4b984');
    c.restore();
  };
  renderer.hero=function(c,p,g,t){
    if(p!==g.world.player)return baseHero.call(this,c,p,g,t);
    const active=g.skillAuras;
    if(active?.length)g.skillAuras=[];
    const body=V.combat842?.reactionPose(g,p)||p;
    try{
      const result=baseHero.call(this,c,body,g,t);
      const flash=V.combat842?.hitFlash(g,p);
      if(flash)V.combat842.drawCanvas(c,flash);
      return result;
    }finally{
      if(active?.length)g.skillAuras=active;
    }
  };
})();
