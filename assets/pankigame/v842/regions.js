'use strict';
(() => {
  const V=Panki800;
  const originalTheme=V.theme, originalWorld=V.buildWorld;
  // Colors and materials come from the map's actual terrain, independently of its quest order.
  const palettes={
    forest:['#555b43','#746f5c','#735743','#405a40','#141b18',5],
    desert:['#9a7e51','#977e64','#7a5750','#526043','#2c231d',1],
    snow:['#9ca8a5','#687f85','#3e4e5c','#385553','#1e2e36',2],
    coast:['#546761','#697975','#4a6567','#3c5d53','#142830',3],
    inferno:['#503b3a','#574e53','#493943','#574644','#281a20',4]
  };
  const cave=new Set(['cave','crypt','temple','throne','sanctuary','bastion']);
  const regions=['forest','desert','snow','coast','inferno'];
  V.theme=g=>{
    const base=originalTheme(g),map=g.world.map||{},act=map.act??g.s.act;
    const biome=map.biome||regions[act]||'forest';
    const town=base.town, dungeon=cave.has(biome)||g.s.zone===98||map.kind==='boss'||map.kind==='hidden';
    const [ground,stone,roof,leaf,sky,terrain]=palettes[regions[act]]||palettes.forest;
    const wet=['marsh','oasis','harbor','coast'].includes(biome);
    return {...base,town,dungeon,ground:wet?'#515d49':ground,stone,roof,leaf,sky,
      terrain:town||dungeon?(act===2?2:0):wet?(biome==='oasis'?1:3):terrain,
      region:regions[act]||'forest'};
  };
  const at=(m,x,y,z,r,color)=>m.box(x,y,z,r,r*.72,4,color,1);
  function monument(m,x,y,height,width,p) {
    m.box(x,y,0,width*1.7,width*1.35,8,p.stone,1);
    m.frustum(x,y,8,width*.54,width*.31,height,p.stone,1,5);
    m.frustum(x,y,height+8,width*.31,0,height*.25,V.tint(p.stone,1.30),1,5);
    for(let i=0;i<3;i++)at(m,x,y,height*(.24+i*.19),width*1.1,V.tint(p.stone,.89));
  }
  const prop={
    forest:(m,x,y,p,r)=>{
      const h=58+r()*55;
      m.frustum(x,y,0,8,3,h,V.tint(p.wood,.94),4,6);
      for(let i=0;i<3;i++)m.frustum(x,y,h*(.25+i*.23),h*(.43-i*.09),0,h*.50,V.tint(p.leaf,.80+i*.15),4,7,.85,i*.31);
    },
    desert:(m,x,y,p,r)=>{
      const h=48+r()*50,s=18+r()*9;
      monument(m,x,y,h,s,p);
      for(const sign of [-1,1])m.ellipsoid(x+sign*(s+6),y,8,s*.64,s*.5,10,V.tint(p.stone,.82+r()*.17),1,6,3);
    },
    snow:(m,x,y,p,r)=>{
      const h=45+r()*64;
      m.frustum(x,y,0,12,5,h*.45,'#617982',1,5);
      m.frustum(x,y,h*.40,13,0,h*.66,'#a5bfc1',1,5);
      for(let i=0;i<3;i++)m.frustum(x-15+i*12,y+8,2,6+i*2,0,12+r()*23,'#6e98a1',1,5);
    },
    coast:(m,x,y,p,r)=>{
      const h=29+r()*25;
      for(let i=0;i<4;i++){
        const xx=x+i*14-21;
        m.frustum(xx,y+i*5,0,6,4,h+i*2,'#564b3d',4,5);
        if(i)m.rod([xx-14,y+i*5-5,h-4],[xx,y+i*5,h-2],1.6,1.6,'#86704d',4,4);
      }
      m.ellipsoid(x+20,y+15,9,19,12,15,'#5c675f',1,6,3);
    },
    inferno:(m,x,y,p,r)=>{
      const h=49+r()*51;
      m.frustum(x,y,0,20,10,h*.54,'#443b42',1,6);
      m.frustum(x,y,h*.52,10,0,h*.48,'#59464c',1,6);
      m.ring(x,y,2,27,4,'#8e4531',3,0,V.TAU,11,.66);
    }
  };
  V.buildWorld=g=>{
    const view=originalWorld(g), w=g.world, {mesh,lights}=view;
    const theme=V.theme(g);
    const p=view.p={...view.p,terrain:theme.terrain,region:theme.region};
    if (w.paintedScene||V.scenery842?.ready()) return view;
    const random=V.rng(83317+g.s.act*7291+g.s.zone*409);
    const kind=theme.region;
    // Static props sit inside existing collision polygons, so they never obstruct a path.
    for(const [i,poly] of (w.paintedSolids||[]).entries()){
      if(w.map.kind==='town'&&i<3)continue;
      const xs=poly.map(q=>q.x),ys=poly.map(q=>q.y);
      const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
      if(Math.min(x1-x0,y1-y0)<60)continue;
      const count=theme.dungeon?2:3;
      for(let j=0;j<count;j++){
        const q={x:x0+(x1-x0)*(.18+random()*.64),y:y0+(y1-y0)*(.18+random()*.64)};
        if(!RPGPaintedCollision.contains(q,poly)||poly.some((b,k)=>RPGMapRegistration.segment(q,poly[(k+poly.length-1)%poly.length],b)<24))continue;
        if(theme.dungeon)monument(mesh,q.x,q.y,43+random()*35,15+random()*8,p);
        else prop[kind](mesh,q.x,q.y,p,random);
      }
    }
    // Different ceremonial floor trims read at entrances without changing traversal.
    const trims={forest:'#9d9067',desert:'#bfa16a',snow:'#b2d3d5',coast:'#83bab0',inferno:'#be7858'};
    for(const gate of w.portals||[]){
      if(gate.hidden)continue;
      const {x,y}=gate, color=trims[kind];
      for(let i=0;i<4;i++){
        const angle=i*V.TAU/4+Math.PI/4;
        const radius=48+random()*7;
        if(!RPGTerrainActors.blocked(w,x+Math.cos(angle)*radius,y+Math.sin(angle)*radius))
          mesh.ring(x,y,3.2,46,1.7,color,1,angle-.27,angle+.27,5,.69);
      }
    }
    return {mesh,lights,p};
  };
})();

(() => {
  const V=Panki800;
  // The software renderer reuses the same painted atlas and falls back while it downloads.
  const texture=V.Software.prototype.texture;
  const atlas=new Image();
  atlas.src='/assets/pankigame/v833/surfaces.webp';
  V.Software.prototype.texture=function(theme,mat){
    const index=theme.terrain;
    if(!atlas.complete||!atlas.naturalWidth||index===undefined)return texture.call(this,theme,mat);
    const key='v833-terrain-'+index;
    if(!this.patterns.has(key)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=256;
      const sw=atlas.naturalWidth/3,sh=atlas.naturalHeight/2;
      tile.getContext('2d').drawImage(atlas,(index%3)*sw,Math.floor(index/3)*sh,sw,sh,0,0,256,256);
      this.patterns.set(key,this.ctx.createPattern(tile,'repeat'));
    }
    return this.patterns.get(key);
  };
})();
