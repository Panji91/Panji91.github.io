'use strict';
(() => {
  const V=Panki800, atlas=new Image(), frames=new Map(), hits=new WeakMap();
  if(!globalThis.Game2Boot)atlas.src='/assets/pankigame/v842/combat-art.webp';
  const tileSize=256, TAU=Math.PI*2;
  const ready=()=>atlas.complete&&atlas.naturalWidth===tileSize*4;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const projectileDir=(p,enemy)=>Math.atan2(enemy.y-p.y,enemy.x-p.x);
  const art=(index,variant=0)=>{
    const key=index*32+variant;
    if(frames.has(key))return frames.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=tileSize;
    const c=canvas.getContext('2d');
    if(variant){c.translate(128,128);c.rotate((variant-9)*.13);c.translate(-128,-128);}
    c.drawImage(atlas,index%4*tileSize,Math.floor(index/4)*tileSize,tileSize,tileSize,0,0,tileSize,tileSize);
    frames.set(key,canvas);
    return canvas;
  };
  function sprite(canvas,x,y,width,height,anchor=.5,flip=false){
    return {canvas,x,y,width,height,left:width*.5,top:height*anchor,flip};
  }
  function effect(id,x,y,z,width,height,variant=0,flip=false){
    const s=sprite(art(id,variant),x,y,width,height,.5,flip);
    s.top+=z*.82;
    return s;
  }

  function whirl(p,r,time,reduced=false){
    const sprites=[];
    const phase=reduced?0:time*6.25;
    for(let i=0;i<6;i++){
      const a=phase+i*TAU/6, depth=Math.sin(a);
      const radius=r*(.62+.06*(i%3));
      const x=p.x+Math.cos(a)*radius, y=p.y+depth*radius*.83;
      // Elevation changes with the orbit. The sprite's world Y controls
      // whether it is drawn in front of or behind the player's body.
      const z=29+Math.cos(a-.52)*23+i%2*7;
      const width=r*(.83+depth*.18);
      const frame=(Math.floor(time*13+i*.72)%4+4)%4;
      const rotation=clamp(Math.round(Math.cos(a)*4+9),1,17);
      sprites.push(effect(frame,x,y,z,width,width*(.67+Math.abs(Math.cos(a))*.18),rotation,depth<0));
    }
    return sprites;
  }

  function arrows(zone,time,reduced=false,low=false){
    const count=low?6:10, result=[];
    const radius=zone.radius||85;
    for(let i=0;i<count;i++){
      const a=i*2.399963, dist=radius*Math.sqrt((i+.25)/count)*.88;
      const phase=((reduced?.52:time*1.85)+i*.37)%1;
      const x=zone.x+Math.cos(a)*dist,y=zone.y+Math.sin(a)*dist;
      const z=phase>.82?5:7+91*(1-phase/.82);
      const offset=(1-phase)*34;
      result.push(effect(4+Math.min(3,Math.floor(phase*4)),x-offset,y-offset*.28,z,54,52));
    }
    return result;
  }

  function portal(po,g,time){
    const dark=po.hidden||po.kind==='endgame'||g.s.act===4;
    const r=g.reducedMotion?0:time;
    const base=po.hidden?216:132;
    const shift=Math.floor((Math.sin(r*5)+1)*1.5);
    const width=base*(.55+shift*.019);
    return [
      sprite(art(14+(dark?1:0)),po.x,po.y-3,width,base*.92,.80),
      sprite(art(dark?13:12),po.x,po.y,base,base*1.10,.883)
    ];
  }
  function shouldDrawPortal(po,g){
    const p=g.world.player;
    return !po.hidden||Math.hypot(po.x-p.x,po.y-p.y)<=210;
  }

  function record(g,actor,angle,power){
    hits.set(actor,{time:g.time||0,angle,power});
  }
  function pose(g,actor){
    const e=hits.get(actor);
    const age=(g.time||0)-(e?.time??-1);
    if(!e||age<0||age>.31)return null;
    const strength=g.reducedMotion?0:Math.sin(Math.PI*clamp(age/.29))*(1-age/.34)*e.power;
    return {age,strength,angle:e.angle};
  }
  function recoil(s,g,actor){
    const hit=pose(g,actor);
    if(!s||!hit)return s;
    const {strength,angle}=hit;
    return {...s,x:s.x+Math.cos(angle)*strength*13,y:s.y+Math.sin(angle)*strength*8,
      width:s.width*(1+strength*.08),height:s.height*(1-strength*.12),top:s.top*(1-strength*.12)};
  }
  function reactionPose(g,actor){
    const hit=pose(g,actor);
    if(!hit)return actor;
    return {...actor,x:actor.x+Math.cos(hit.angle)*hit.strength*13,y:actor.y+Math.sin(hit.angle)*hit.strength*8};
  }
  function hitFlash(g,actor){
    const hit=pose(g,actor);
    if(!ready()||!hit||hit.age>.17)return null;
    const age=g.reducedMotion?.06:hit.age;
    const frame=Math.min(3,Math.floor(age/.045));
    return effect(8+frame,actor.x,actor.y+.8,actor.boss?60:actor===g.world.player?39:33,actor.boss?65:43,actor.boss?58:38,0,Math.cos(hit.angle)<0);
  }

  const game=ArtisanGame.prototype, damage=game.damage, update=game.update;
  const rawHitKinds=new Set(['vfxHit','vfxHurt','hit','hurt','damage','hitFlash','hitSpark','hurtFlash','playerHit','blood','slashHit','impactCue']);
  function suppress(g,start,x,y){
    const fx=g.world.fx;
    for(let i=fx.length-1;i>=start;i--){
      const f=fx[i];
      if(rawHitKinds.has(f.kind)&&Math.hypot(f.x-x,f.y-y)<105)fx.splice(i,1);
    }
  }
  game.damage=function(enemy,...args){
    const hp=enemy?.hp, w=this.world, start=w.fx.length;
    const result=damage.call(this,enemy,...args);
    if(enemy?.hp<hp&&w===this.world){
      record(this,enemy,projectileDir(w.player,enemy),enemy.boss?.62:1.25);
      suppress(this,start,enemy.x,enemy.y);
    }
    return result;
  };
  game.update=function(dt){
    const w=this.world, hp=this.s.hp;
    const result=update.call(this,dt);
    if(w===this.world&&this.s.hp<hp){
      const p=w.player;
      const attacker=(w.enemies||[]).reduce((closest,e)=>{
        if(e.hp<=0)return closest;
        const distance=Math.hypot(e.x-p.x,e.y-p.y);
        return !closest||distance<closest.distance?{e,distance}:closest;
      },null)?.e;
      record(this,p,attacker?projectileDir(attacker,p):Math.atan2(-(p.faceY||0),-(p.faceX||1)),1.06);
      // The base update can age and splice existing effects before emitting new ones.
      suppress(this,0,p.x,p.y);
    }
    return result;
  };

  const isZone=z=>!z.enemy&&ready()&&['bloodspin','rain'].includes(z.signature||z.spell||z.kind);
  const isOldHit=f=>rawHitKinds.has(f.kind)||f.kind==='projectileContact839';
  function zoneSprites(z,g,t,low){
    if(!isZone(z)||!(z.life>0))return [];
    return (z.signature||z.spell||z.kind)==='bloodspin'
      ?whirl(z.follow?g.world.player:z,clamp(z.radius||85,45,155),t,g.reducedMotion)
      :arrows(z,t,g.reducedMotion,low);
  }
  function drawCanvas(c,s,x=s.x,y=s.y){
    c.save();
    c.translate(x,y);
    if(s.flip)c.scale(-1,1);
    c.drawImage(s.canvas,-s.left,-s.top,s.width,s.height);
    c.restore();
  }
  V.combat842={ready,portal,shouldDrawPortal,recoil,reactionPose,hitFlash,zoneSprites,isZone,isOldHit,drawCanvas};
})();
