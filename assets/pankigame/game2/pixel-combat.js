'use strict';
(() => {
  const weapons = new Image();
  weapons.src = new URL('weapons-detailed.png',document.currentScript.src).href;
  const types=['sword','greatsword','axe','hammer','dagger','claw','bow','crossbow','staff','wand','shield'];
  const lengths=[33,45,32,31,19,17,39,33,52,26,27];
  const artwork=new Map();
  const colors=['#777579','#617076','#6f7756','#655366'];
  const skins=['#ae9176','#a28d79','#ad987a','#a58b7c'];
  const profiles={
    sword:[[7,-7,-1.4],[17,-1,-.2],[20,8,.7],[9,5,.9]],
    greatsword:[[0,-9,-2.6],[4,-13,-1.8],[19,3,.3],[10,13,1.1]],
    axe:[[4,-6,-1.9],[8,-11,-2.2],[19,7,.65],[7,10,1.2]],
    hammer:[[1,-6,-1.5],[3,-14,-2],[14,9,1.2],[8,13,1.5]],
    dagger:[[2,7,2.7],[3,5,2.9],[22,2,-.1],[13,4,.5]],
    claw:[[0,1,-1.9],[4,-4,-1.5],[20,5,.35],[9,11,1.1]],
    bow:[[13,2,0],[15,0,0],[17,1,0],[12,4,.1]],
    crossbow:[[7,7,-.3],[12,4,0],[18,4,0],[9,8,.2]],
    staff:[[4,4,-1],[7,-5,-1.3],[15,0,-.5],[6,6,-.8]],
    wand:[[5,3,-.7],[9,-8,-1.1],[21,-2,-.1],[8,5,-.5]],
    unarmed:[[4,5,0],[2,1,0],[19,2,0],[8,5,0]]
  };
  function phase(action) {
    const release=action.releaseRatio ?? .45;
    const q=Math.max(0,Math.min(1,action.age/action.duration));
    if(q<release) return q/release<.5?0:1;
    return (q-release)/(1-release)<.42?2:3;
  }
  function pose(type,action,ready,headOn,side) {
    const attacking=action?.kind==='basic';
    const points=profiles[type] || profiles.unarmed;
    const stage=attacking?phase(action):-1;
    const point=stage>=0?points[stage]:[headOn?15:12,ready?3:13,ready?-.65:1.15];
    // A front-facing one-handed blade opens out away from the head.
    const radians=headOn && side<0 ? Math.PI-point[2] : point[2];
    return {dx:point[0]*side,dy:point[1],angle:radians,stage,
      twoHand:['greatsword','staff','bow','crossbow'].includes(type)};
  }
  function weapon(c,item,x,y,radians,scale,palette) {
    const type=item?.slot==='shield'?'shield':item?.subtype;
    const index=types.indexOf(type);
    if(index<0 || !weapons.naturalWidth) return false;
    const key=type+'/'+palette.color+'/'+palette.trim;
    if(!artwork.has(key)) {
      const w=weapons.naturalWidth/4,h=weapons.naturalHeight/3;
      const crop=document.createElement('canvas');crop.width=Math.ceil(w);crop.height=Math.ceil(h);
      const ctx=crop.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(weapons,index%4*w,Math.floor(index/4)*h,w,h,0,0,w,h);
      const pixels=ctx.getImageData(0,0,crop.width,crop.height);
      const seen=new Uint8Array(crop.width*crop.height);
      let largest=[];
      for(let start=0;start<seen.length;start++){
        if(seen[start]||pixels.data[start*4+3]<160)continue;
        const component=[start];seen[start]=1;
        for(let step=0;step<component.length;step++){
          const point=component[step],x=point%crop.width,y=Math.floor(point/crop.width);
          for(let ny=Math.max(0,y-1);ny<=Math.min(crop.height-1,y+1);ny++)for(let nx=Math.max(0,x-1);nx<=Math.min(crop.width-1,x+1);nx++){
            const next=ny*crop.width+nx;
            if(seen[next]||pixels.data[next*4+3]<160)continue;
            seen[next]=1;component.push(next);
          }
        }
        if(component.length>largest.length)largest=component;
      }
      const kept=new Uint8Array(seen.length);for(const point of largest)kept[point]=1;
      for(let point=0;point<kept.length;point++)if(!kept[point])pixels.data[point*4+3]=0;
      ctx.putImageData(pixels,0,0);
      let left=crop.width,top=crop.height,right=0,bottom=0;
      for(let y=0;y<crop.height;y++)for(let x=0;x<crop.width;x++){
        const i=(y*crop.width+x)*4;
        if(pixels.data[i+3]<160)continue;
        left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
      }
      const vertical=type==='bow'||type==='shield';
      const width=right-left+1,height=bottom-top+1;
      const factor=lengths[index]/(vertical?height:width);
      const sprite=document.createElement('canvas');sprite.width=Math.max(1,Math.round(width*factor));sprite.height=Math.max(1,Math.round(height*factor));
      const out=sprite.getContext('2d',{willReadFrequently:true});out.imageSmoothingEnabled=false;
      out.drawImage(crop,left,top,width,height,0,0,sprite.width,sprite.height);
      const data=out.getImageData(0,0,sprite.width,sprite.height);
      const tint=Number.parseInt(palette.color.slice(1),16),trim=Number.parseInt(palette.trim.slice(1),16);
      for(let i=0;i<data.data.length;i+=4){
        const r=data.data[i],g=data.data[i+1],b=data.data[i+2];
        const luminosity=(r+g+b)/3;
        const color=r>g*1.12 && g>b*1.15?trim:tint;
        for(let n=0;n<3;n++)data.data[i+n]=Math.min(255,Math.round(data.data[i+n]*.55+((color>>(16-n*8))&255)*luminosity/255*.65));
        data.data[i+3]=data.data[i+3]>=128?255:0;
      }
      out.putImageData(data,0,0);
      artwork.set(key,{sprite,gripX:vertical?sprite.width*.53:sprite.width*(type==='claw'?.16:.14),gripY:sprite.height*.5});
    }
    const {sprite,gripX,gripY}=artwork.get(key);
    c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));
    c.rotate(type==='shield'?0:radians);c.scale(scale,scale);
    c.drawImage(sprite,-Math.round(gripX),-Math.round(gripY));c.restore();return true;
  }
  function limb(c,shoulder,hand,column,armor,rear=false) {
    const dx=hand.x-shoulder.x,dy=hand.y-shoulder.y;
    const elbow={x:Math.round((shoulder.x+hand.x)/2-dy*.17),y:Math.round((shoulder.y+hand.y)/2+Math.abs(dx)*.19)};
    const stroke=(color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(shoulder.x,shoulder.y);c.lineTo(elbow.x,elbow.y);c.lineTo(hand.x,hand.y);c.stroke();};
    stroke('#252225',6);stroke(armor||colors[column],4);
    c.strokeStyle=rear?'#62605d':'#a39b89';c.lineWidth=1;c.beginPath();c.moveTo(shoulder.x-1,shoulder.y);c.lineTo(elbow.x-1,elbow.y);c.stroke();
  }
  function hand(c,point,column,gloves) {
    c.fillStyle='#282124';c.fillRect(Math.round(point.x)-2,Math.round(point.y)-2,5,5);
    c.fillStyle=gloves||skins[column];c.fillRect(Math.round(point.x)-1,Math.round(point.y)-1,3,3);
    c.fillStyle='#c1ab8d';c.fillRect(Math.round(point.x)-1,Math.round(point.y)-1,2,1);
  }
  globalThis.PankiPixelCombat={pose,weapon,limb,hand,loaded:()=>weapons.naturalWidth>0};
  weapons.onload=()=>{artwork.clear();window.game?.updateHud();};
})();
