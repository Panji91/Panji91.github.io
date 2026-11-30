'use strict';
(() => {
  const V=Panki800;
  const previous=V.buildWorld;
  const stone='#82796a', slate='#5f6254', bronze='#8e654a', timber='#4c382e', foliage='#41543b';
  const bounds=poly=>{
    const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    return {left,right,top,bottom,x:(right+left)/2,y:(top+bottom)/2,w:right-left,d:bottom-top};
  };
  const point=(w,x,y)=>RPGMapRegistration.point(w.map,[x/1536,y/1024]);
  const contains=(p,poly)=>RPGPaintedCollision.contains(p,poly);

  function roof(m,x,y,z,w,d,h,random) {
    for(const side of [-1,1]) {
      // Wide overlapping courses give the copper tiles visible relief and weathering.
      for(let row=0;row<6;row++){
        const a=row/6,b=(row+1)/6;
        const ya=y+side*d*a/2,yb=y+side*d*b/2,za=z+h*(1-a),zb=z+h*(1-b);
        const n=Math.ceil(w/28);
        for(let k=0;k<n;k++){
          const left=x-w/2+k*w/n,right=left+w/n-1;
          const points=[[left,ya,za],[right,ya,za],[right,yb,zb],[left,yb,zb]];
          if(side<0) points.reverse();
          m.quad(...points,V.tint(bronze,.83+random()*.23),2);
        }
      }
    }
    for(const side of [-1,1]){
      const xx=x+side*w/2;
      const a=[xx,y-d/2,z],b=[xx,y+d/2,z],c=[xx,y,z+h];
      m.tri(...(side===1?[a,b,c]:[b,a,c]),stone,1);
      m.rod(a,c,2.8,2.8,timber,4,4);
      m.rod(b,c,2.8,2.8,timber,4,4);
    }
    m.rod([x-w/2,y,z+h+2],[x+w/2,y,z+h+2],3.2,3.2,'#a77d5b',2,5);
  }

  function house(m,poly,index,random,lights) {
    const {x,y,w,d}=bounds(poly);
    const width=w*.67, depth=d*.62, height=index===1?128:96;
    m.prism(poly,0,10,'#514a3e',1);
    m.box(x,y,10,width,depth,height,stone,1);
    roof(m,x,y,height+10,width+25,depth+38,index===1?81:65,random);
    const front=y+depth/2;
    m.box(x,front+2,9,index===1?35:29,6,59,'#291f1a',4);
    m.box(x,front+4,10,20,6,53,'#66503b',4);
    for(let step=0;step<3;step++)m.box(x,front+9+step*8,1,width*.22,12,11-step*3,stone,1);
    for(const sign of [-1,1]){
      const wx=x+sign*width*.26;
      m.box(wx,front+4,45,24,5,index===1?39:25,'#2c211a',4);
      m.box(wx,front+7,50,16,4,index===1?27:15,'#a46535',3);
      m.box(wx,front+10,48,2,2,index===1?32:19,timber,4);
      m.box(wx,front+9,59,19,2,2,timber,4);
      m.box(x+sign*(width/2-5),front+2,10,9,7,height,timber,4);
    }
    const chimneyX=x+width*.27, chimneyY=y-depth*.16;
    m.box(chimneyX,chimneyY,height,27,25,75,stone,1);
    m.box(chimneyX,chimneyY,height+75,34,30,8,'#615a4c',1);
    lights.push({x:x+35,y:front+17,z:55});
  }

  function rocks(m,poly,random,count) {
    const b=bounds(poly);
    for(let i=0;i<count;i++){
      const p={x:b.left+random()*b.w,y:b.top+random()*b.d};
      if(!contains(p,poly))continue;
      const r=15+random()*34;
      m.ellipsoid(p.x,p.y,r*.34,r,r*.72,r*.56,V.tint(slate,.73+random()*.65),1,6,3);
    }
  }

  function pine(m,x,y,random) {
    const h=112+random()*109;
    m.frustum(x,y,0,10,4,h*.78,timber,4,6);
    const shade=.69+random()*.57;
    for(let i=0;i<4;i++) {
      const z=h*(.25+i*.17),r=h*(.256-i*.040);
      m.frustum(x+(i-1)*1.6,y,z,r,r*.10,h*.38,V.tint(foliage,shade+i*.075),4,7,.8,i*.36);
    }
  }

  function coastOfPond(m,w,random,painted) {
    const points=[[1089,803],[1135,759],[1195,710],[1269,700],[1360,728],[1408,788],
      [1375,848],[1308,896],[1257,917],[1185,894],[1118,852]].map(p=>point(w,...p));
    m.prism(points,0,5,'#263e39',4);
    const center=point(w,1273,806);
    for(let i=0;i<38;i++){
      const p={x:center.x+(random()-.5)*w.w*.18,y:center.y+(random()-.5)*w.h*.17};
      if(!contains(p,points))continue;
      const n=9+random()*22;
      m.quad([p.x-n,p.y,6],[p.x+n,p.y,6],[p.x+n*.65,p.y+1.8,6],
        [p.x-n*.62,p.y+1.8,6],V.tint('#648078',.50+random()*.48),4);
    }
    if(!painted)for (const p of points) {
      m.ellipsoid(p.x,p.y,12,31,20,20,V.tint(slate,.73+random()*.36),1,6,3);
    }
  }

  function gate(m,x,y,town,lights) {
    const color=town?stone:slate;
    const span=town?50:48;
    for(const side of [-1,1]){
      const px=x+side*span;
      for(let row=0;row<6;row++)m.box(px,y-8,row*12,30-row*.7,31-row*.65,11,V.tint(color,.82+(row%3)*.07),1);
      m.box(px,y-8,72,34,35,8,color,1);
      m.box(px,y+13,58,11,8,10,'#b47a40',3);
    }
    lights.push({x,y:y+18,z:61});
    if(!town){
      for(let i=0;i<10;i++){
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
        const at=(r,q,d)=>[x+Math.cos(q)*r,y+d,71+Math.sin(q)*r*.65];
        const u=at(span-10,a,5),v=at(span-10,b,5),s=at(span+10,a,5),t=at(span+10,b,5);
        m.quad(u,v,t,s,V.tint(color,.83+(i%3)*.08),1);
        m.quad(at(span-10,a,-23),at(span-10,b,-23),v,u,V.tint(color,.76),1);
        m.quad(s,t,at(span+10,b,-23),at(span+10,a,-23),color,1);
      }
    }
  }

  function trail(m,path,town,random) {
    // Blend a wide shoulder into the surrounding ground and narrow the center of the trail.
    const cuts=[];
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],before=path[i-1]||a,after=path[i+2]||b;
      const n=Math.ceil(dist(a,b)/62);
      for(let k=0;k<n;k++){
        const t=k/n,t2=t*t,t3=t2*t;
        const sample=key=>(2*a[key]+(-before[key]+b[key])*t+
          (2*before[key]-5*a[key]+4*b[key]-after[key])*t2+
          (-before[key]+3*a[key]-3*b[key]+after[key])*t3)*.5;
        cuts.push({x:sample('x'),y:sample('y')});
      }
    }
    cuts.push(path.at(-1));
    const colors=town?['#736758','#7c6e5b','#84735e']:['#565a3c','#625d40','#6c6045'];
    const widths=town?[145,111,72]:[167,130,82];
    for(let band=0;band<widths.length;band++){
      const points=cuts.map((p,i)=>{
        const a=cuts[i-1]||p,b=cuts[i+1]||p,len=dist(a,b)||1;
        const r=widths[band]*(.88+random()*.24);
        const dx=(b.y-a.y)/len*r,dy=(a.x-b.x)/len*r,z=2.8+band*.12;
        return [[p.x+dx,p.y+dy,z],[p.x-dx,p.y-dy,z]];
      });
      for(let i=1;i<points.length;i++){
        const [a,b]=points[i-1],[c,d]=points[i];
        m.quad(a,c,d,b,V.tint(colors[band],.97+random()*.06),town?5:6);
      }
    }
  }

  function lanes(m,scene,town,random) {
    for(const lane of scene.lanes) trail(m,lane,town,random);
    if(town){
      const plaza=scene.lanes[0].at(-1);
      for(let i=0;i<8;i++)m.local(plaza.x,plaza.y,5,i*V.TAU/8,1,()=>m.box(61,0,0,60,4,1,'#938061',1));
    }
  }

  V.buildWorld=g=>{
    const w=g.world,scene=w.paintedScene;
    if(!scene) return previous(g);
    const painted=V.scenery842?.ready(),town=scene.kind==='town',mesh=new V.Mesh(),lights=[];
    const p={...V.theme(g),town,dungeon:false,ground:town?'#736758':'#53573a',stone,sky:'#171d18'};
    const random=V.rng(832+g.s.zone*271);
    mesh.box(w.w/2,w.h/2,-9,w.w+1000,w.h+1000,7,p.ground,town?5:6);
    lanes(mesh,scene,town,random);
    if(town&&!painted){
      for(let i=0;i<3;i++)house(mesh,w.paintedSolids[i],i,random,lights);
      for(const poly of w.paintedSolids.slice(5))rocks(mesh,poly,random,42);
      for(let i=13;i<w.paintedFloor.length-1;i++){
        const a=w.paintedFloor[i],b=w.paintedFloor[i+1],length=dist(a,b),angle=Math.atan2(b.y-a.y,b.x-a.x);
        for(let k=10;k<length;k+=31){
          const x=a.x+(b.x-a.x)*k/length,y=a.y+(b.y-a.y)*k/length;
          mesh.box(x,y,0,31,24,28,stone,1,angle);
          mesh.box(x,y,28,31,27,5,V.tint(stone,.77+random()*.28),1,angle);
        }
      }
    }else if(!town){
      if(!painted)for(const [i,poly] of w.paintedSolids.entries()){
        rocks(mesh,poly,random, i===8?0:Math.min(65,Math.floor(bounds(poly).w/12)));
        if(![0,3,5,7].includes(i))continue;
        const b=bounds(poly);
        for(let k=0;k<Math.min(65,Math.floor(b.w/20));k++){
          const q={x:b.left+random()*b.w,y:b.top+random()*b.d};
          if(contains(q,poly)&&poly.every((p,j)=>RPGMapRegistration.segment(q,p,poly[(j+1)%poly.length])>35))
            pine(mesh,q.x,q.y,random);
        }
      }
      coastOfPond(mesh,w,random,painted);
      for(let i=0;i<275;i++){
        const x=random()*w.w,y=random()*w.h;
        const q={x,y};
        if(!contains(q,w.paintedFloor)||RPGTerrainActors.blocked(w,x,y,20))continue;
        for(let k=0;k<3;k++)mesh.tri([x+k*2,y,3],[x+k*2+2,y+1,3],
          [x+k*3-2,y,6+random()*6],V.tint(foliage,.84+random()*.48),4);
      }
    }
    for(const g of scene.gates){
      if(!town||g.name==='exit'){
        if(V.combat842?.ready())lights.push({x:g.x,y:g.y,z:37});
        else gate(mesh,g.x,g.y,town,lights);
      }
    }
    for(const d of w.deco)if(d.type==='torch')lights.push({x:d.x,y:d.y,z:54});
    return {mesh,lights,p};
  };
})();
