'use strict';
(() => {
  const V=Panki800;
  V.heroScale834=1.25;
  const attire={
    warrior:{cloth:'#5e3029', lining:'#412923', hem:27, width:15, drape:10, split:1},
    mage:{cloth:'#3d425a', lining:'#292b36', hem:7, width:17, drape:11, split:0},
    archer:{cloth:'#3d4b34', lining:'#2e3022', hem:31, width:15, drape:13, split:-2},
    rogue:{cloth:'#393239', lining:'#2c242d', hem:23, width:15, drape:16, split:3}
  };
  V.heroCloth834=job=>attire[job]?.cloth;

  V.heroMantle834=(m,job,pose,body,trim,scale,time,low)=>{
    const a=attire[job];
    if(!a) return;
    const stride=Math.abs(pose.legs), swing=pose.brace||0;
    const count=low?4:6, edge=[];
    for(let i=0;i<=count;i++){
      const u=i/count*2-1, fold=i%2===0?-1:1;
      const width=a.width*scale, billow=Math.min(3.5,stride*.22)*Math.sin(time*7-u*2);
      edge.push({
        top:body([u*width*.88,-5+Math.abs(u)*2,54-Math.abs(u)*3]),
        middle:body([u*width,-8-fold*1.8-billow*.4,39]),
        bottom:[u*(width+2)+a.split-swing*pose.active*3,-a.drape-billow-fold*2.2,
          a.hem+Math.abs(u)*4+fold*1.3]
      });
    }
    for(let i=0;i<count;i++){
      const l=edge[i],r=edge[i+1];
      const tint=V.tint(a.cloth,i%2?.88:1.14);
      m.quad(l.top,r.top,r.middle,l.middle,tint,4);
      m.quad(l.middle,r.middle,r.bottom,l.bottom,V.tint(tint,.86),4);
      if(!low)m.rod(l.bottom,r.bottom,.65,.65,V.tint(trim,.57),9,4);
    }
    if(job==='warrior'||job==='mage'){
      const x=job==='warrior'?6:7, h=job==='warrior'?17:14;
      m.quad(body([-x,8,35]),body([x,8,35]),[x*.8,9,h],[-x*.8,9,h+1],a.lining,4);
      if(!low)m.rod([-x*.8,9,h+1],[x*.8,9,h],.55,.55,V.tint(trim,.65),9,4);
    }
  };

  V.heroShoulder834=(m,job,a,b,side,metal,trim,material,low)=>{
    const wide=job==='warrior', plated=material===2;
    const layers=low?1:wide?3:2;
    for(let i=0;i<layers;i++){
      const t=.11+i*.15;
      const pivot=a.map((v,j)=>v+(b[j]-v)*t);
      pivot[0]+=side*(wide?1.8:.85);
      pivot[2]+=1;
      const x=wide?6.8:5.3, width=x-i*.65;
      const paint=V.tint(metal,1.07-i*.15);
      m.ellipsoid(...pivot,width,4.9-i*.34,3.2-i*.30,paint,material,low?6:8,3);
      if(plated&&!low){
        const flare=[pivot[0]+side*width*.8,pivot[1]+2.5,pivot[2]+1.0];
        m.rod([pivot[0],pivot[1]+4.7,pivot[2]+.55],flare,.68,.45,V.tint(trim,.78),2,4);
      }
    }
  };

  // Smooth normals are restricted to the hero. The rest of the field keeps its existing meshes.
  V.heroMesh834=class extends V.Mesh {
    ellipsoid(x,y,z,rx,ry,rz,color,material=0,n=8,rows=5){
      const transform=this.transform,origin=transform?.([0,0,0]);
      const rgb=V.color(color);
      const at=(i,j)=>{
        const a=i*V.TAU/n,b=-Math.PI/2+j*Math.PI/rows,cb=Math.cos(b);
        const unit=[Math.cos(a)*cb,Math.sin(a)*cb,Math.sin(b)];
        let point=[x+rx*unit[0],y+ry*unit[1],z+rz*unit[2]];
        let normal=[unit[0]/rx,unit[1]/ry,unit[2]/rz];
        if(transform){
          point=transform(point);
          normal=transform(normal).map((v,k)=>v-origin[k]);
        }
        const magnitude=Math.hypot(...normal)||1;
        return [point,normal.map(v=>v/magnitude)];
      };
      const vertices=Array.from({length:rows+1},(_,j)=>Array.from({length:n},(_,i)=>at(i,j)));
      const vertex=([p,normal])=>this.vertex(p,normal,rgb,material);
      for(let j=0;j<rows;j++){
        for(let i=0;i<n;i++){
          const next=(i+1)%n,a=vertices[j][i],b=vertices[j][next],c=vertices[j+1][next],d=vertices[j+1][i];
          if(j>0){vertex(a);vertex(b);vertex(c);}
          if(j<rows-1){vertex(a);vertex(c);vertex(d);}
        }
      }
    }
  };

  V.heroShadow834=(m,p,scale)=>{
    const shadow=[20,15,10,6],strength=[.10,.12,.16,.23];
    for(let i=0;i<shadow.length;i++){
      const r=shadow[i]*scale, z=3.7+i*.01;
      const cx=p.x+2+i*.5,cy=p.y+2+i*.7;
      for(let k=0;k<16;k++){
        const a=k*V.TAU/16,b=(k+1)*V.TAU/16;
        const pos=t=>[cx+Math.cos(t)*r,cy+Math.sin(t)*r*.53,z];
        m.tri([cx,cy,z],pos(a),pos(b),'#121214',10+strength[i]);
      }
    }
  };
})();
