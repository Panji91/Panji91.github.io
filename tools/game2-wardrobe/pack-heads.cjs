const fs=require('node:fs');
const {createCanvas,loadImage}=require(process.env.CANVAS_MODULE || '@napi-rs/canvas');
(async()=>{
 const [source,name,rowsText]=process.argv.slice(2),rows=Number(rowsText),image=await loadImage(source);
 const output=createCanvas(160,32*rows),out=output.getContext('2d');out.imageSmoothingEnabled=false;
 for(let row=0;row<rows;row++)for(let col=0;col<5;col++){
  const cw=image.width/5,ch=image.height/rows,c=createCanvas(Math.round(cw),Math.round(ch)),ctx=c.getContext('2d');
  const sourceCol=name==='heads-base'&&col===4?3:col;
  ctx.drawImage(image,sourceCol*cw,row*ch,cw,ch,0,0,c.width,c.height);
  const p=ctx.getImageData(0,0,c.width,c.height);
  const seen=new Uint8Array(c.width*c.height);let largest=[];
  for(let seed=0;seed<seen.length;seed++){
   if(seen[seed]||p.data[seed*4+3]<160)continue;
   const part=[seed];seen[seed]=1;
   for(let n=0;n<part.length;n++){
    const x=part[n]%c.width,y=Math.floor(part[n]/c.width);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const xx=x+dx,yy=y+dy,k=yy*c.width+xx;
     if(xx<0||xx>=c.width||yy<0||yy>=c.height||seen[k]||p.data[k*4+3]<160)continue;
     seen[k]=1;part.push(k);
    }
   }
   if(part.length>largest.length)largest=part;
  }
  const kept=new Uint8Array(seen.length);for(const n of largest)kept[n]=1;
  for(let n=0;n<kept.length;n++)if(!kept[n])p.data[n*4+3]=0;
  let left=c.width,top=c.height,right=0,bottom=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   const i=(y*c.width+x)*4;if(p.data[i+3]<160){p.data[i+3]=0;continue;}p.data[i+3]=255;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<=left)throw Error('empty head '+row+','+col);
  ctx.putImageData(p,0,0);
  const height=name==='heads-base'&&row===0?11:row>=5||name==='heads-sets'?15:14;
  const scale=Math.min(height/(bottom-top+1),22/(right-left+1)),w=Math.round((right-left+1)*scale),h=Math.round((bottom-top+1)*scale);
  out.drawImage(c,left,top,right-left+1,bottom-top+1,col*32+16-Math.round(w/2),row*32+28-h,w,h);
 }
 fs.writeFileSync('assets/pankigame/game2/wardrobe/'+name+'.png',output.toBuffer('image/png'));
 console.log(name,rows*5,'heads');
})().catch(e=>{console.error(e);process.exitCode=1;});
