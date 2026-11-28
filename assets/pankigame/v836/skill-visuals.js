'use strict';
(() => {
  const V=Panki800;
  const colors={
    guard:'#e4cb8e',rage:'#ed9965',haste:'#b9d990',focus:'#d9e4b5',
    manaWell:'#8dc7e2',vampire:'#d87b99'
  };
  const sigils={
    guard:[[0,-8],[6,-5],[5,2],[0,7],[-5,2],[-6,-5],[0,-8]],
    rage:[[-5,5],[0,-6],[2,-2],[6,-6],[2,6]],
    haste:[[-5,3],[0,-5],[5,3],[0,0],[-5,3]],
    focus:[[-5,0],[0,-6],[5,0],[0,6],[-5,0]],
    manaWell:[[0,-7],[3,-1],[6,2],[0,6],[-6,2],[-3,-1],[0,-7]],
    vampire:[[-5,-5],[0,6],[5,-5],[0,0],[-5,-5]]
  };
  const effectKinds={
    fire:/fire|flame|meteor|phoenix|molten/i,ice:/ice|frost|blizzard/i,storm:/storm|chain|lightning|tempest|judgment/i,
    blood:/blood|vampire|rend/i,poison:/venom|poison|toxic/i,shadow:/shadow|night|gravity/i,
    arrows:/rain|arrow|volley|barrage/i,arcane:/arcane|orbit|prism|mana/i
  };

  function layoutAuras(g,t,draw){
    if(!(g.s.hp>0))return;
    const effects=Object.keys(colors).filter(key=>g.buffs[key]>0);
    const p=g.world.player;
    for(let j=0;j<effects.length;j++){
      const key=effects[j], points=sigils[key],radius=23+j*8;
      const spin=g.reducedMotion?0:t*(j%2===0?.9:-.66);
      const color=V.tint(colors[key],.52+Math.min(g.buffs[key]*1.8,1)*.48);
      for(let i=0;i<6;i++){
        const phase=spin+i*V.TAU/6+j*.4,cos=Math.cos(phase),sin=Math.sin(phase);
        const local=points.map(([u,v])=>[p.x+(radius-v)*cos-u*sin,p.y+(radius-v)*sin+u*cos,1.8+j*.11]);
        for(let k=1;k<local.length;k++)draw(local[k-1],local[k],color,1.1+(i%3===0?.32:0));
      }
    }
  }

  V.drawBuffs836=(mesh,g,t)=>layoutAuras(g,t,(a,b,color,width)=>{
    mesh.rod(a,b,width,width*.76,color,3,3);
  });

  function zoneKind(z){
    const name=z.signature||z.spell||z.kind;
    return Object.keys(effectKinds).find(style=>effectKinds[style].test(name))||'steel';
  }

  function zoneMarks(z,t,draw){
    const kind=zoneKind(z);
    const radius=Math.min(270,z.radius||40);
    const count=kind==='fire'?11:9;
    const fade=Math.max(.18,Math.min(1,z.life*3));
    for(let i=0;i<count;i++){
      const local=(i*2.39996),spread=Math.sqrt((i+.44)/count)*.88;
      const x=kind==='fire'?z.x+radius*((i/(count-1))*1.7-.85):z.x+Math.cos(local)*radius*spread;
      const y=kind==='fire'?z.y+Math.sin(i*3.1)*radius*.19:z.y+Math.sin(local)*radius*spread;
      const q=(.19*i+t*(kind==='arrows'?1.8:.87))%1;
      const edge=4+(i%4)*2,dx=Math.cos(local)*edge,dy=Math.sin(local)*edge;
      const h=(kind==='arrows'?55*(1-q):kind==='ice'?18+8*q:6+24*Math.sin(q*Math.PI))*fade;
      const color=V.tint(z.color||'#ae8355',.54+fade*.35+.16*Math.sin(i+t*3));
      if(kind==='ice'){
        draw([x-dx*.7,y-dy*.7,2],[x+dx*.5,y+dy*.5,h],color,2);
        draw([x,y,2],[x-dy,y+dx,h*.67],color,1);
      }else if(kind==='arrows'||kind==='storm'){
        draw([x-dx,y-dy,10+h],[x,y,h],color,1.45);
        draw([x,y,h],[x+4,y+3,Math.max(2,h-13)],color,.9);
      }else if(kind==='fire'||kind==='poison'||kind==='shadow'){
        draw([x-dx,y-dy,2],[x,y,h*.48],color,1.8);
        draw([x,y,h*.48],[x+dx*.68,y+dy*.68,h],color,1.1);
      }else{
        draw([x-dx,y-dy,2],[x,y,h*.33],color,1.6);
        draw([x,y,h*.33],[x+dy,y-dx,2],color,1.1);
      }
    }
  }

  V.drawZone836=(mesh,z,t)=>{
    if(z.life<=0)return;
    if(z.enemy||z.kind==='danger'){
      mesh.ring(z.x,z.y,2,z.radius||40,3,z.color||'#cf936e',3,0,V.TAU,40);
      return;
    }
    zoneMarks(z,t,(a,b,color,width)=>mesh.rod(a,b,width,width*.22,color,3,4));
  };

  const baseFx=V.fx;
  const meshWithoutRings=new WeakMap();
  const fullArc=(start,end)=>Math.abs(end-start)>=V.TAU-.03;
  V.fx=(mesh,f,t)=>{
    if(RPGSkillArt.buffs[f.signature]&&(!f.follow||f.kind==='nova'))return;
    if(f.enemy||f.kind==='enemyStrike')return baseFx(mesh,f,t);
    let styled=meshWithoutRings.get(mesh);
    if(!styled){
      styled=Object.create(mesh);
      styled.ring=function(x,y,z,r,width,color,material,start=0,end=V.TAU,...rest){
        if(!fullArc(start,end))return mesh.ring(x,y,z,r,width,color,material,start,end,...rest);
      };
      meshWithoutRings.set(mesh,styled);
    }
    baseFx(styled,f,t);
  };

  const painted=V.drawPaintedEffects833;
  // Keep painted slashes and element textures that have no ring baked in.
  const safePaint=/fire|flame|meteor|phoenix|explos|burn|ice|frost|blizzard|glacier|lightning|thunder|storm|chainlight|poison|toxic|venom|shadow|night|gravity|void/i;
  V.drawPaintedEffects833=(scene,world,g)=>{
    const fx=(world.fx||[]).filter(f=>{
      if(f.kind==='slash'||f.kind==='vfxSlash'||f.enemy)return true;
      const key=f.signature||f.spell||f.skill;
      return !RPGSkillArt.buffs[key]&&safePaint.test(key||'');
    });
    painted?.(scene,{...world,fx},g);
  };

  const renderer=RPGRenderer.prototype;
  const baseZone=renderer.drawZone;
  const baseGround=renderer.drawExpansionGround;
  const baseHero=renderer.hero;
  const rawEffect=renderer.effect;

  function pointLine(c,a,b,color,width){
    const red=Math.round(color[0]*255),green=Math.round(color[1]*255),blue=Math.round(color[2]*255);
    c.strokeStyle='rgb('+red+','+green+','+blue+')';
    c.lineWidth=width;
    c.beginPath();
    c.moveTo(a[0],a[1]-a[2]*.82);
    c.lineTo(b[0],b[1]-b[2]*.82);
    c.stroke();
  }

  renderer.drawZone=function(c,z,t){
    if(z.life<=0)return;
    if(z.enemy||z.kind==='danger')return baseZone.call(this,c,z,t);
    c.save();
    zoneMarks(z,t,(a,b,color,width)=>pointLine(c,a,b,color,width));
    c.restore();
  };

  renderer.drawExpansionGround=function(c,g,t){
    baseGround.call(this,c,g,t);
    c.save();
    layoutAuras(g,t,(a,b,color,width)=>pointLine(c,a,b,color,width));
    c.restore();
  };

  renderer.hero=function(c,p,g,t){
    if(p!==g.world.player||!g.skillAuras?.length)return baseHero.call(this,c,p,g,t);
    const active=g.skillAuras;
    g.skillAuras=[];
    try{return baseHero.call(this,c,p,g,t);}
    finally{g.skillAuras=active;}
  };

  const canvasWithoutRings=new WeakMap();
  renderer.effect=function(c,f,t,g){
    if(f.signature&&RPGSkillArt.buffs[f.signature]&&f.kind==='nova')return;
    if(!f.signature||f.kind==='text')return rawEffect.call(this,c,f,t,g);
    if(f.kind!=='signatureCast')return rawEffect.call(this,c,f,t,g);
    let styled=canvasWithoutRings.get(c);
    if(!styled){
      styled=new Proxy(c,{
        get(target,key){
          if(key==='arc')return (x,y,r,start,end,...rest)=>{
            if(r<10||!fullArc(start,end))target.arc(x,y,r,start,end,...rest);
          };
          if(key==='ellipse')return (x,y,rx,ry,angle,start,end,...rest)=>{
            if(Math.max(rx,ry)<10||!fullArc(start,end))target.ellipse(x,y,rx,ry,angle,start,end,...rest);
          };
          const value=target[key];
          return typeof value==='function'?value.bind(target):value;
        },
        set(target,key,value){target[key]=value;return true;}
      });
      canvasWithoutRings.set(c,styled);
    }
    return rawEffect.call(this,styled,f,t,g);
  };
})();
