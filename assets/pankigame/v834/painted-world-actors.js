'use strict';
(() => {
  const V=Panki800;
  const npcRows=['shop','healer','blacksmith','gambler','quest','keeper','runemaster','riftkeeper','relicmaster'];
  const itemTypes=['sword','greatsword','axe','hammer','dagger','claw','bow','crossbow','staff','wand',
    'shield','armor','helmet','gloves','boots','ring','necklace','charm','potion','gold'];
  const image=url=>{const img=new Image();img.src=url;return img;};
  const people=globalThis.Game2Boot?null:image('/assets/pankigame/v834/npcs-painted.webp');
  const items=image('/assets/pankigame/v833/items.webp');
  const specials=image('/assets/pankigame/v833/smallitems.webp');
  const cached=new WeakMap();

  function crop(image,key,x,y,w,h){
    if(!image?.naturalWidth||!w||!h)return null;
    let frames=cached.get(image);
    if(!frames){frames=new Map();cached.set(image,frames);}
    if(frames.has(key))return frames.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(w);canvas.height=Math.round(h);
    canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height);
    frames.set(key,canvas);
    return canvas;
  }
  function cell(atlas,i,cols,rows){
    const w=atlas.naturalWidth/cols,h=atlas.naturalHeight/rows;
    return crop(atlas,i,i%cols*w,Math.floor(i/cols)*h,w,h);
  }
  function sprite(canvas,e,scale,flip=false,anchor){
    if(!canvas)return null;
    const width=canvas.width*scale,height=canvas.height*scale;
    return {canvas,x:e.x,y:e.y,width,height,left:width/2,top:(anchor??canvas.height)*scale,flip};
  }
  V.paintedMonster834=(g,e,t)=>{
    const renderer=g.renderer;
    const frameNumber=RPGLivingMotion.enemyFrame(e,t);
    const flip=(e.motionAttack?Math.cos(e.motionAttack.angle):g.world.player.x-e.x)<0;
    if(e.riftArt!==undefined){
      const atlas=renderer.expansionImage('guardians');
      if(atlas.naturalWidth){
        const index=e.riftArt*6+Math.min(5,frameNumber),b=renderer.expansionCell(atlas,'guardians',index);
        if(b)return sprite(crop(atlas,index,b.x,b.y,b.w,b.h),e,139/Math.max(b.rowW*.8,b.rowH),flip);
      }
    }
    const act=e.gothicAct??g.s.act,atlas=renderer.gothicImage('mobs',act);
    if(!atlas.naturalWidth)return null;
    const species=e.gothicSpecies??(e.boss?7:(e.id||0)%7);
    const frame=renderer.motionCell(atlas,6,8,species,frameNumber);
    if(!frame?.canvas)return null;
    const scale=e.boss?1.45:[.78,.74,.78,.85,.75,.81,1.10][species]??.88;
    return sprite(frame.canvas,e,scale,flip,132);
  };
  V.paintedNpc834=n=>{
    if(!people)return null;
    const role=npcRows.indexOf(n.type);
    const canvas=cell(people,role<0?4:role,3,3);
    return sprite(canvas,n,.74,false,135);
  };
  V.paintedPet834=(g,p,t)=>{
    const pet=RPGExpansion.pet(g.s),atlas=g.renderer.expansionImage('pets');
    if(!pet||!atlas.naturalWidth)return null;
    const index=pet.row*4+(p.moving?Math.floor(t*9)%4:0);
    const b=g.renderer.expansionCell(atlas,'pets',index);
    return b?sprite(crop(atlas,index,b.x,b.y,b.w,b.h),p,48/Math.max(b.rowW,b.rowH),p.faceX<0):null;
  };
  V.paintedDrop834=(d,t)=>{
    const item=d.item;
    const slot=item?.slot||'';
    const type=d.rune?'charm':!item?'potion':slot==='weapon'?item.subtype:slot.startsWith('ring')?'ring':slot;
    const index=itemTypes.indexOf(type);
    if(index<0)return null;
    const canvas=index<16?cell(items,index,4,4):cell(specials,index-16,2,2);
    if(!canvas)return null;
    const s=(item?.rarity>=3?34:26)/canvas.width;
    const visual=sprite(canvas,d,s);
    visual.top+=4+Math.sin(t*3+d.x)*2;
    return visual;
  };
})();
