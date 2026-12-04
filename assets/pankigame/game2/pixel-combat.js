'use strict';
(() => {
  const weapons = new Image();
  weapons.src = new URL('weapons-detailed.png',document.currentScript.src).href;
  const types=['sword','greatsword','axe','hammer','dagger','claw','bow','crossbow','staff','wand','shield'];
  const lengths=[33,45,32,31,19,17,39,33,52,26,27];
  const artwork=new Map();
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
        for(let n=0;n<3;n++)data.data[i+n]=Math.min(255,Math.round(data.data[i+n]*.65+((color>>(16-n*8))&255)*luminosity/255*.65+22));
        data.data[i+3]=data.data[i+3]>=128?255:0;
      }
      out.putImageData(data,0,0);
      artwork.set(key,{sprite,gripX:vertical?sprite.width*.53:sprite.width*(type==='claw'?.16:.14),gripY:sprite.height*.5});
    }
    const {sprite,gripX,gripY}=artwork.get(key);
    c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));
    c.rotate(type==='shield'?0:radians);c.scale(scale,type==='shield'?scale:scale*1.13);
    c.drawImage(sprite,-Math.round(gripX),-Math.round(gripY));c.restore();return true;
  }
  globalThis.PankiPixelCombat={weapon,loaded:()=>weapons.naturalWidth>0};
  weapons.onload=()=>{artwork.clear();window.game?.updateHud();};
})();
