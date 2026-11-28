'use strict';
/* Software projection of the same 3D triangle meshes. Used when WebGL cannot be created. */
(()=>{const V=Panki800,clamp=V.clamp;const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function decode(m){let data=m.data||m,arr=[];for(let i=0;i<data.length;i+=30){let a=[data[i],data[i+1],data[i+2]],b=[data[i+10],data[i+11],data[i+12]],c=[data[i+20],data[i+21],data[i+22]],n=[data[i+3],data[i+4],data[i+5]],color=[data[i+6],data[i+7],data[i+8]],rawMat=data[i+9],hero=rawMat>=16,mat=rawMat%16;if(!Number.isFinite(a[0]+a[1]+a[2]+b[0]+b[1]+b[2]+c[0]+c[1]+c[2]))continue;let pts=[a,b,c],minX=Math.min(a[0],b[0],c[0]),maxX=Math.max(a[0],b[0],c[0]),minY=Math.min(...pts.map(p=>p[1]-p[2]*.82)),maxY=Math.max(...pts.map(p=>p[1]-p[2]*.82)),depth=(a[1]+b[1]+c[1])*.82/3+(a[2]+b[2]+c[2])*.57/3,center=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3];let normal=n;const area=(b[0]-a[0])*((c[1]-c[2]*.82)-(a[1]-a[2]*.82))-(c[0]-a[0])*((b[1]-b[2]*.82)-(a[1]-a[2]*.82));if(Math.abs(area)<.001)continue;if(area<0)normal=n.map(v=>-v);let base=mat>2.5&&mat<3.5?1.35:mat>6.5?.52:.66+Math.max(0,dot(normal,[-.46,-.29,.84]))*.55;arr.push({pts,normal,color,mat,hero,minX,maxX,minY,maxY,depth,center,base,area,flat:pts.every(p=>p[2]<2.5)&&normal[2]>.7});}return arr}
V.Software=class{constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Software renderer unavailable');this.static=[];this.dynamic=[];this.patterns=new Map();}
 upload(m,staticMesh){let triangles=decode(m);if(staticMesh)this.static=triangles;else this.dynamic=triangles;return m.count}
 texture(theme,mat){const key=theme.stone+theme.ground+mat;if(this.patterns.has(key))return this.patterns.get(key);const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=V.rng(801+mat*61),base=V.color(mat===5?theme.stone:theme.ground),col=(q,k=1)=>`rgb(${q.map(v=>Math.round(clamp(v*k,0,1)*255)).join(',')})`;x.fillStyle=col(base,.9);x.fillRect(0,0,256,256);if(mat===5){for(let y=-24;y<256;y+=24)for(let z=-40;z<256;z+=40){let a=z+(Math.floor(y/24)%2)*20,b=y,w=38,h=22;x.fillStyle=col(base,.72+r()*.32);x.fillRect(a+1,b+1,w,h);x.fillStyle=col(base,1.18);x.fillRect(a+1,b+1,w,1);x.fillStyle=col(base,.55);x.fillRect(a+1,b+h,w,1);if(r()<.18){x.strokeStyle=col(base,.62);x.beginPath();x.moveTo(a+8,b+1);x.lineTo(a+14,b+8);x.lineTo(a+11,b+16);x.stroke()}}}for(let i=0;i<6000;i++){let a=r()*256,b=r()*256,k=r()<.5?.4:1.5;x.globalAlpha=.08+r()*.14;x.fillStyle=col(base,k);x.fillRect(a,b,1+r()*2,1+r()*2)}x.globalAlpha=1;let pat=this.ctx.createPattern(c,'repeat');this.patterns.set(key,pat);return pat}
 draw(scene,g,dt){const c=this.ctx,r=scene.r,w=this.canvas.width,h=this.canvas.height,theme=scene.theme,scale=w/r.width,zoom=r.zoom*scale,cx=r.camera.x,cy=r.camera.y,ox=w/2-cx*zoom,oy=h*.51-cy*zoom,left=cx-w/(2*zoom)-100,right=cx+w/(2*zoom)+100,top=cy-h/(2*zoom)-100,bottom=cy+h/(2*zoom)+100;const lamps=scene.lights.filter(e=>Math.abs(e.x-cx)<w/zoom*.6+200&&Math.abs(e.y-cy)<h/zoom*.6+200).slice(0,8);c.setTransform(1,0,0,1,0,0);c.fillStyle=theme.sky;c.fillRect(0,0,w,h);
 // Procedural ground material, projected directly into the same orthographic space.
 c.save();c.setTransform(zoom,0,0,zoom,ox,oy);c.fillStyle=this.texture(theme,theme.town||theme.dungeon?5:6);c.fillRect(left,top,right-left,bottom-top);c.restore();
 const visible=q=>q.maxX>=left&&q.minX<=right&&q.maxY>=top&&q.minY<=bottom,shade=q=>{let f=q.base*(theme.dungeon?.8:1),rgb=q.color.map(a=>a*f),pos=q.center;
 if(q.hero){
   const n=q.normal;
   const brightness=clamp((dot(n,[-.67,.22,.73])+.06)/.88,0,1);
   const key=brightness*brightness*(3-2*brightness);
   const face=Math.abs(dot(n,[0,.63,.78]));
   rgb=q.color.map((v,i)=>v*([.44,.47,.53][i]+[.78,.63,.44][i]*key)+(1-face)**2*[.064,.073,.068][i]);
 }if(q.mat!==3){for(const lamp of lamps){let d=Math.hypot(lamp.x-pos[0],lamp.y-pos[1],lamp.z-pos[2]);if(d<210){let a=(1-d/210)**2*.7;rgb[0]+=a*.42;rgb[1]+=a*.23;rgb[2]+=a*.09}}}if(q.mat===3){rgb[0]+=.10;rgb[1]+=.035}return `rgb(${rgb.map(x=>Math.round(clamp(x,0,1)*255)).join(',')})`};
 const draw=q=>{let a=q.pts;c.beginPath();c.moveTo(ox+a[0][0]*zoom,oy+(a[0][1]-a[0][2]*.82)*zoom);for(let i=1;i<3;i++)c.lineTo(ox+a[i][0]*zoom,oy+(a[i][1]-a[i][2]*.82)*zoom);c.closePath();c.fillStyle=shade(q);c.fill();if(q.mat!==3){c.strokeStyle=c.fillStyle;c.lineWidth=.45;c.stroke()}};
 const triangles=[];
 for(const q of this.static){
   if(q.flat||q.area<0||!visible(q))continue;
   if(q.normal[2]>.7&&q.pts.every(point=>point[2]<4.2))draw(q);
   else triangles.push(q);
 }
 const hero=g.world.player;
 if(hero){
   c.save();
   c.translate(ox+(hero.x+3)*zoom,oy+(hero.y+.3)*zoom);
   c.scale(1,.53);
   const radius=23*zoom,shade=c.createRadialGradient(0,0,0,0,0,radius);
   shade.addColorStop(0,'rgba(15,13,16,.58)');
   shade.addColorStop(.58,'rgba(15,13,16,.33)');
   shade.addColorStop(1,'rgba(15,13,16,0)');
   c.fillStyle=shade;c.fillRect(-radius,-radius,radius*2,radius*2);
   c.restore();
 }
 for(const q of this.dynamic){if(!visible(q))continue;if(q.flat||q.mat===7){draw(q);continue}if(q.area<0&&q.mat!==3&&q.mat!==4)continue;triangles.push(q)}triangles.sort((a,b)=>a.depth-b.depth);
 for(const q of triangles)draw(q);
 // Soft light halos and screen-space edge shading (does not modify collision).
 for(const l of lamps){let x=ox+l.x*zoom,y=oy+(l.y-l.z*.82)*zoom,rr=110*zoom,g=c.createRadialGradient(x,y,0,x,y,rr);g.addColorStop(0,'rgba(255,153,57,.19)');g.addColorStop(.4,'rgba(255,146,61,.07)');g.addColorStop(1,'rgba(255,137,41,0)');c.fillStyle=g;c.fillRect(x-rr,y-rr,rr*2,rr*2)}let grad=c.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.16,w*.5,h*.48,Math.max(w,h)*.65);grad.addColorStop(0,'rgba(5,9,11,0)');grad.addColorStop(1,'rgba(5,9,11,.43)');c.fillStyle=grad;c.fillRect(0,0,w,h);this.triangles=triangles.length;
 }
};
})();
