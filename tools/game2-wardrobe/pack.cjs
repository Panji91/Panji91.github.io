const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.CANVAS_MODULE || '@napi-rs/canvas');
const root='assets/pankigame/game2/wardrobe/';
const manifest=JSON.parse(fs.readFileSync(process.argv[2] || '../wardrobe-art-manifest.json','utf8'));
const jobs=['warrior','mage','archer','rogue'];
const heights=[41,41,41,41];
function components(data,width,height,hit){
 const seen=new Uint8Array(width*height),parts=[];
 for(let n=0;n<seen.length;n++){
  if(seen[n]||!hit(n))continue;
  const part=[n];seen[n]=1;
  for(let i=0;i<part.length;i++){
   const x=part[i]%width,y=Math.floor(part[i]/width);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=x+dx,yy=y+dy,k=yy*width+xx;
    if(xx<0||xx>=width||yy<0||yy>=height||seen[k]||!hit(k))continue;
    seen[k]=1;part.push(k);
   }
  }
  parts.push(part);
 }
 return parts.sort((a,b)=>b.length-a.length);
}
function findMarker(pixels,kind){
 const {data,width,height}=pixels;
 const parts=components(data,width,height,n=>{
  const i=n*4,r=data[i],g=data[i+1],b=data[i+2];if(data[i+3]<128)return false;
  return kind==='neck'?r>185&&g>170&&b<105&&Math.abs(r-g)<65:kind==='main'?r>110&&b>85&&g<160&&r>g*1.2&&b>g*1.1:g>105&&b>110&&r<95&&g>r*1.6&&b>r*1.6;
 });
 if(!parts.length)return null;
 const candidates=parts.filter(p=>p.length>=2&&p.length<=Math.max(100,width*height*.004));
 const pool=candidates.length?candidates:parts;
 const contrast=p=>p.reduce((sum,n)=>{const i=n*4,r=data[i],g=data[i+1],b=data[i+2];return sum+(kind==='main'?Math.min(r,b)-g:kind==='off'?Math.min(g,b)-r:Math.min(r,g)-b);},0)/p.length;
 let best=[...pool].sort((a,b)=>contrast(b)-contrast(a))[0];
 if(kind==='neck')best=pool.filter(p=>p.length>=2).sort((a,b)=>{
  const score=p=>{const x=p.reduce((s,n)=>s+n%width,0)/p.length,y=p.reduce((s,n)=>s+Math.floor(n/width),0)/p.length;return Math.abs(x-width/2)+Math.abs(y-height*.18)*.35;};return score(a)-score(b);
 })[0]||best;
 return {x:best.reduce((s,n)=>s+n%width,0)/best.length,y:best.reduce((s,n)=>s+Math.floor(n/width),0)/best.length};
}
function bounds(pixels){
 const {data,width,height}=pixels;let left=width,top=height,right=0,bottom=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>=160){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 return {left,top,right,bottom};
}
(async()=>{
 const metadata={};let count=0,hiddenHands=0;
 for(const item of manifest.filter(v=>v.source)){
  const img=await loadImage(item.source),cw=img.width/12,ch=img.height/5;
  const output=createCanvas(1920,640),out=output.getContext('2d');out.imageSmoothingEnabled=false;
  const frames=[],guides=[];
  for(let row=0;row<5;row++){
   const rowFrames=[];
   for(let col=0;col<12;col++){
    const c=createCanvas(Math.round(cw),Math.round(ch)),ctx=c.getContext('2d');
    ctx.drawImage(img,col*cw,row*ch,cw,ch,0,0,c.width,c.height);
    const p=ctx.getImageData(0,0,c.width,c.height);let neck=findMarker(p,'neck');
    let main=findMarker(p,'main'),off=findMarker(p,'off');
    if(!neck){const neutral=rowFrames[0],raw=bounds(p);if(!neutral)throw Error('missing neutral neck '+item.key+' '+row);neck={x:neutral.neck.x,y:neutral.neck.y+raw.bottom-neutral.bottom};}
    if(!main&&!off){const neutral=rowFrames[0];main=neutral?{x:neck.x+(neutral.main.x-neutral.neck.x),y:neck.y+(neutral.main.y-neutral.neck.y)}:{x:neck.x-c.width*.17,y:neck.y+c.height*.4};hiddenHands++;}
    if(!main){main={x:off.x+3,y:off.y+2};hiddenHands++;}
    if(!off){off={x:main.x-3,y:main.y+2};hiddenHands++;}
    const parts=components(p.data,p.width,p.height,n=>p.data[n*4+3]>=160);
    const max=parts[0].length;
    for(const [partIndex,part] of parts.entries()) {
     const tagged=part.some(n=>[neck,main,off].some(a=>Math.hypot(a.x-n%p.width,a.y-Math.floor(n/p.width))<6));
     const edge=part.some(n=>n%p.width<2||n%p.width>=p.width-2||Math.floor(n/p.width)<2||Math.floor(n/p.width)>=p.height-2);
     if(partIndex!==0&&!tagged&&(part.length<max*.012||edge))for(const n of part)p.data[n*4+3]=0;
    }
    for(let n=0;n<p.data.length;n+=4){
     if(p.data[n+3]<160){p.data[n+3]=0;continue;}
     p.data[n+3]=255;
     const r=p.data[n],g=p.data[n+1],b=p.data[n+2];
     if((r>210&&b>190&&g<80 || g>190&&b>190&&r<70 || r>230&&g>230&&b<70) || (r>120&&g>100&&b<125&&r>b*1.2&&g>b*1.15 || r>90&&b>70&&r>g*1.15&&b>g*1.05 || g>80&&b>85&&g>r*1.2&&b>r*1.2)&&[neck,main,off].some(a=>Math.hypot(a.x-(n/4)%p.width,a.y-Math.floor(n/4/p.width))<9)){p.data[n]=143;p.data[n+1]=112;p.data[n+2]=86;}
    }
    const b=bounds(p);let sx=0,n=0;
    for(let y=Math.max(b.top,b.bottom-5);y<=b.bottom;y++)for(let x=b.left;x<=b.right;x++)if(p.data[(y*p.width+x)*4+3]){sx+=x;n++;}
    ctx.putImageData(p,0,0);rowFrames.push({c,p,neck,main,off,...b,footX:sx/n});
   }
   const base=rowFrames[0],scale=heights[jobs.indexOf(item.job)]/(base.bottom-base.neck.y);
   for(let col=0;col<12;col++){
    const f=rowFrames[col],x=Math.round(80-f.footX*scale),y=Math.round(120-f.bottom*scale);
    if(x+f.left*scale<0 || x+f.right*scale>=160 || y+f.top*scale<0)throw Error('clipped pose '+item.key+' '+row+','+col);
    out.drawImage(f.c,col*160+x,row*128+y,Math.round(f.c.width*scale),Math.round(f.c.height*scale));
    const point=p=>({x:Math.round(x+p.x*scale),y:Math.round(y+p.y*scale)});
    guides.push({neck:point(f.neck),main:point(f.main),off:point(f.off)});count++;
   }
  }
  fs.writeFileSync(root+item.key+'.png',output.toBuffer('image/png'));
  metadata[item.key]={job:item.job,guides};console.log(item.key,'60 frames');
 }
 fs.writeFileSync(root+'body-guides.js',"'use strict';\nglobalThis.PankiWardrobeGuides="+JSON.stringify(metadata)+';\n');
 console.log({frames:count,occludedHands:hiddenHands});
})().catch(e=>{console.error(e);process.exitCode=1;});
