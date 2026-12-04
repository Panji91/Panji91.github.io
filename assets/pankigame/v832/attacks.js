'use strict';
(() => {
  const V=Panki800;
  const jobs=['warrior','mage','archer','rogue'];
  // Each record gives the main grip, off grip, face and left/right feet in game pixels.
  const guides=[
    [
      [[34.3,-93.4,-25.0,-63.5,16.6,-99.0,-30.1,0.0,30.1,-1.9],[55.2,-86.1,-18.3,-71.7,20.1,-95.1,-31.3,0.0,31.3,-0.9],[30.7,-61.0,-20.5,-56.3,14.9,-98.6,-22.8,0.0,22.8,-4.7],[41.1,-65.9,-11.2,-94.8,17.8,-98.6,-28.0,0.0,28.0,-2.3],[-20.0,-69.8,55.6,-90.7,21.4,-99.8,-33.7,-0.5,33.7,0.0],[28.9,-64.3,-7.3,-56.3,12.4,-99.5,-25.1,0.0,25.1,-4.2]],
      [[33.4,-93.7,-21.7,-56.1,18.8,-97.0,-28.7,0.0,28.7,-1.4],[56.5,-88.0,-15.0,-62.7,20.1,-96.3,-33.9,0.0,33.9,0.0],[29.0,-60.8,-18.6,-53.2,11.5,-97.0,-27.1,0.0,27.1,-3.3],[34.8,-66.5,-12.2,-93.7,8.1,-95.1,-33.0,0.0,33.0,-2.3],[-14.0,-66.2,55.1,-89.9,14.9,-96.5,-35.2,0.0,35.2,-1.4],[28.7,-61.3,-7.4,-55.1,12.6,-96.9,-28.7,0.0,28.7,-3.3]],
      [[30.8,-91.8,-17.8,-53.8,16.5,-99.2,-31.3,0.0,31.3,-1.9],[56.5,-84.6,-14.0,-61.3,16.2,-97.5,-32.7,0.0,32.7,-3.2],[32.7,-61.9,4.6,-52.1,19.6,-99.5,-24.3,0.0,24.3,-1.9],[37.2,-62.8,-9.5,-94.2,13.2,-98.8,-28.4,0.0,28.4,-2.8],[-12.8,-66.1,55.1,-89.8,18.8,-98.6,-34.2,0.0,34.2,-1.9],[31.9,-64.3,4.5,-56.3,20.6,-99.8,-23.9,0.0,23.9,-3.3]],
      [[34.8,-91.1,-23.1,-59.3,20.8,-96.2,-31.1,0.0,31.1,-2.3],[57.2,-82.8,-11.7,-58.5,21.7,-88.4,-33.0,0.0,33.0,-1.7],[28.1,-61.5,5.4,-55.3,22.5,-94.6,-23.9,0.0,23.9,-3.3],[39.2,-64.0,-6.1,-95.8,15.4,-97.6,-29.9,0.0,29.9,-2.3],[-15.9,-62.0,57.7,-82.2,23.7,-87.4,-33.2,0.0,33.2,-1.7],[32.8,-64.1,1.0,-59.8,20.9,-96.9,-23.8,0.0,23.8,-3.3]]
    ],
    [
      [[-21.8,-107.7,-14.6,-98.8,2.9,-102.5,-30.6,0.0,30.6,-2.3],[45.5,-70.8,31.9,-65.0,11.1,-100.0,-38.7,-7.5,38.7,0.0],[-3.5,-55.1,8.8,-51.6,9.5,-98.9,-38.6,0.0,38.6,-2.5]],
      [[-18.1,-107.5,-12.9,-98.3,10.0,-99.6,-33.8,0.0,33.8,0.0],[46.8,-76.6,34.4,-68.9,11.7,-100.3,-37.8,-8.0,37.8,0.0],[-11.9,-52.7,-0.3,-49.3,0.7,-98.3,-29.6,0.0,29.6,-1.0]],
      [[-17.6,-107.8,-13.2,-97.9,7.4,-100.6,-35.8,0.0,35.8,-0.7],[47.2,-79.1,36.0,-72.2,9.5,-101.1,-41.6,-9.8,41.6,0.0],[-3.7,-58.8,6.3,-53.8,7.7,-101.2,-40.9,0.0,40.9,-4.6]],
      [[-19.7,-107.4,-15.4,-98.7,4.9,-99.4,-33.0,0.0,33.0,-2.3],[47.7,-75.5,34.8,-67.5,13.1,-95.5,-43.2,-6.3,43.2,0.0],[-2.8,-55.3,7.7,-50.4,9.4,-96.2,-39.5,0.0,39.5,-3.1]]
    ]
  ];
  const sheetNames=['single-dual','two-handed'];
  const images=[];
  function attackImage(index){
    if(!images[index]){
      const image=new Image();
      image.src='/assets/pankigame/v832/'+sheetNames[index]+'.webp';
      images[index]=image;
    }
    return images[index];
  }
  if(!globalThis.Game2Boot)sheetNames.forEach((_, index)=>attackImage(index));
  const frames=new Map();
  const oldFrame=RPGRenderer.prototype.gothicBareFrame;
  const oldPose=ArtisanGame.prototype.weaponPose;

  function attackFrame(job,sheet,column,profile) {
    const row=jobs.indexOf(job);
    if(row<0) return null;
    const key='strike832-'+job+'-'+sheet+'-'+column+'-'+profile;
    if(frames.has(key)) return frames.get(key);
    const image=attackImage(sheet);
    if(!image.complete||!image.naturalWidth) return null;
    const canvas=document.createElement('canvas');
    canvas.width=128;
    canvas.height=144;
    canvas.getContext('2d').drawImage(image,column*128,row*144,128,144,0,0,128,144);
    const [mx,my,ox,oy,hx,hy,lx,ly,rx,ry]=guides[sheet][row][column];
    const phase=column%3;
    const trunk={
      top:[hx-(phase===1?20:9),hy+20],belt:[hx*.36-4,hy+45],hem:[hx*.25-4,hy+63],
      widths:[job==='warrior'?16:14,12,15],face:[hx,hy],angle:phase===1?.18:0
    };
    const armorMesh=RPGBodyFit.mesh(trunk);
    const anchors={
      main:{x:mx,y:my},off:{x:ox,y:oy},face:{x:hx,y:hy},head:{x:hx-3,y:hy-4},
      headAngle:trunk.angle,bodyFit:trunk,armorMesh,torso:armorMesh.chest,
      feet:[{visible:true,x:lx,y:ly,angle:-.12},{visible:true,x:rx,y:ry,angle:.12}]
    };
    anchors.mainElbow=RPGBodyFit.arm(anchors,'main',job);
    anchors.offElbow=RPGBodyFit.arm(anchors,'off',job);
    const frame={canvas,key,anchors,frame:column,grip:{profile,kind:'attacks',col:column}};
    frames.set(key,frame);
    return frame;
  }

  RPGRenderer.prototype.gothicBareFrame=function(g,p) {
    const action=p===g.world.player?p.weaponAction:null;
    if(V.presentation831!=='painted'||action?.kind!=='basic'||['bow','crossbow','staff'].includes(action.subtype))
      return oldFrame.call(this,g,p);
    const profile=RPGGripMotion.profile(g);
    const afterRelease=action.age-action.duration*action.releaseRatio;
    const phase=!action.fired?0:afterRelease<action.duration*.24?1:2;
    const sheet=action.subtype==='greatsword'?1:0;
    const column=phase+(!sheet&&action.hand==='offHand'?3:0);
    return attackFrame(g.s.classId,sheet,column,profile)||oldFrame.call(this,g,p);
  };

  // The change in blade direction starts on the same frame as the hit.
  ArtisanGame.prototype.weaponPose=function(p=this.world.player) {
    const pose=oldPose.call(this,p);
    const action=p===this.world.player?p.weaponAction:null;
    if(V.presentation831!=='painted'||action?.kind!=='basic'||pose.twoHand) return pose;
    const frame=this.renderer.gothicBareFrame(this,p);
    if(!frame?.key.startsWith('strike832-')) return pose;
    const phase=frame.grip.col%3;
    const angles=action.subtype==='wand'?[.22,1.35,.38]
      :['claw','dagger'].includes(action.subtype)?[-.54,1.48,.50]:[-1.10,1.67,.25];
    if(action.hand==='offHand') pose.offAngle=angles[phase];
    else pose.mainAngle=angles[phase];
    return pose;
  };

  V.version='8.32';
  document.title='잿빛의 서약 v8.32';
  const badge=document.querySelector('.title-save');
  if(badge) badge.textContent='1막 원화 · 무기별 공격 모션 · v8.32';
})();
