'use strict';
(() => {
  const V=Panki800, props=new Image(), terrain=new Image();
  props.src='/assets/pankigame/v842/world-props.webp';
  terrain.src='/assets/pankigame/v842/terrain.webp';
  const cells=new Map(), layouts=new WeakMap();
  const TILE=256;
  const ready=()=>props.complete&&props.naturalWidth===TILE*4;
  const treeSets=[[0,1,0],[2,14],[3,3,2],[1,0,2],[2,2,14]];
  const stoneSets=[[4,4,15],[5,5,12],[7,7,4],[4,5,15],[6,6,15]];
  const houses=[[8,9,10],[9,8,9],[11,11,9],[10,8,10],[9,10,9]];
  const isBuilding=index=>index>=8&&index<=11;

  function buildingAlpha(c) {
    const image=c.getImageData(0,0,TILE,TILE),pixels=image.data;
    const alpha=new Uint8Array(TILE*TILE);
    for(let i=0;i<alpha.length;i++)alpha[i]=pixels[i*4+3];
    for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){
      const i=y*TILE+x,offset=i*4;
      const a=alpha[i];
      if(!a||x<3||y<3||x>=TILE-3||y>=TILE-3){
        pixels[offset]=pixels[offset+1]=pixels[offset+2]=pixels[offset+3]=0;
        continue;
      }
      // Remove the faint rectangular matte while retaining the painted silhouette.
      if(a<28){
        pixels[offset]=pixels[offset+1]=pixels[offset+2]=pixels[offset+3]=0;
      }else if(a<65){
        pixels[offset+3]=Math.round((a-27)*a/38);
      }
    }
    c.putImageData(image,0,0);
  }

  function get(index) {
    if(!cells.has(index)){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=TILE;
      const c=canvas.getContext('2d');
      c.drawImage(props,index%4*TILE,Math.floor(index/4)*TILE,TILE,TILE,0,0,TILE,TILE);
      if(isBuilding(index))buildingAlpha(c);
      cells.set(index,canvas);
    }
    return cells.get(index);
  }
  function bounds(poly){
    const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y);
    return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  }
  function build(g){
    const w=g.world,act=g.s.act||0,town=g.s.zone===0||w.map?.kind==='town';
    const dungeon=['cave','crypt','temple','throne','sanctuary','bastion'].includes(w.map?.biome)||
      ['boss','hidden'].includes(w.map?.kind)||g.s.zone===98;
    const rng=V.rng(24619+act*719+g.s.zone*179);
    const items=[];
    const add=(id,x,y,width,height,flip=false)=>items.push({id,x,y,width,height,flip});
    const pick=arr=>arr[Math.floor(rng()*arr.length)];
    const trees=treeSets[act]||treeSets[0], stones=stoneSets[act]||stoneSets[0];
    for(const [i,poly] of (w.paintedSolids||[]).entries()){
      if(poly.length<3)continue;
      const [l,t,r,b]=bounds(poly),width=r-l,depth=b-t;
      if(town&&width>125&&depth>83&&(i<3||!w.paintedScene)){
        const style=(houses[act]||houses[0])[i%3],size=Math.min(430,Math.max(140,width*.89));
        add(style,(l+r)/2,t+depth*.77,size,size*.91,i%2===1);
        continue;
      }
      const threshold=town?25:30;
      const count=Math.max(1,Math.min(town?12:52,Math.round(width*depth/(dungeon?10800:8500))));
      const minimum=town?37:55;
      const selected=[];
      for(let j=0;j<count*9&&selected.length<count;j++){
        const q={x:l+rng()*width,y:t+rng()*depth};
        if(!RPGPaintedCollision.contains(q,poly))continue;
        const edge=poly.reduce((d,p,k)=>Math.min(d,RPGMapRegistration.segment(q,p,poly[(k+1)%poly.length])),Infinity);
        if(edge<Math.min(threshold,width*.24,depth*.24)||selected.some(p=>Math.hypot(p.x-q.x,p.y-q.y)<minimum))continue;
        selected.push(q);
        const natural=!town&&!dungeon&&edge>38&&rng()<(act===1?.17:act===4?.27:.58);
        const id=town?(i%3===0?12:pick(stones)):dungeon?(rng()<.61?pick([12,15]):pick(stones)):natural?pick(trees):pick(stones);
        const isTree=[0,1,2,3].includes(id);
        const base=isTree?126+rng()*65:70+rng()*47;
        add(id,q.x,q.y,base,isTree?base*1.42:base*.92,rng()<.5);
      }
    }
    const replacement={tree:trees[0],pine:trees[0],rock:stones[0],cliffRidge:stones[1],cactus:14,grave:15,chest:13};
    const playerRadius=25;
    for(const d of w.deco||[]){
      if(replacement[d.type]===undefined)continue;
      if(d.type==='chest'){add(13,d.x,d.y,39,35);continue;}
      const scale=Math.min(1.45,Math.max(.48,d.scale||1));
      const tree=d.type==='tree'||d.type==='pine';
      const blocking=RPGTerrainActors.blocked(w,d.x,d.y,playerRadius);
      // Unblocked decorative props remain small enough to read as walkable clutter.
      const size=(blocking?(tree?125:92):36)*scale;
      add(blocking?replacement[d.type]:d.type==='grave'?15:14,d.x,d.y,size,tree&&blocking?size*1.42:size);
    }
    if(town&&w.paintedScene){
      const floor=w.paintedFloor||[];
      for(let i=13;i<floor.length-1;i++){
        const a=floor[i],b=floor[i+1],length=Math.hypot(b.x-a.x,b.y-a.y);
        for(let k=36;k<length;k+=69){
          const f=k/length;
          add(12,a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,88,64,i%2===0);
        }
      }
    }
    return items;
  }
  function sprites(g,visible){
    if(!ready())return [];
    const w=g.world;
    let items=layouts.get(w);
    if(!items){items=build(g);layouts.set(w,items);}
    return items.filter(visible).map(p=>({...p,canvas:get(p.id),left:p.width*.5,top:p.height*.883,smooth:isBuilding(p.id)}));
  }
  V.scenery842={ready,sprites};
  const oldTexture=V.Software.prototype.texture;
  V.Software.prototype.texture=function(theme,mat){
    if(!terrain.complete||!terrain.naturalWidth||theme.terrain===undefined)return oldTexture.call(this,theme,mat);
    const index=theme.terrain,key='terrain842-'+index;
    if(!this.patterns.has(key)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=324;
      const w=terrain.naturalWidth/3,h=terrain.naturalHeight/2;
      tile.getContext('2d').drawImage(terrain,index%3*w,Math.floor(index/3)*h,w,h,0,0,324,324);
      this.patterns.set(key,this.ctx.createPattern(tile,'repeat'));
    }
    return this.patterns.get(key);
  };
})();
