'use strict';
(() => {
  const V=Panki800;
  const legacyRoot='/assets/pankigame/v834/';
  const artRoot='/assets/pankigame/v835/';
  const actionRoot='/assets/pankigame/v836/';
  const canonicalViews={east:'side',west:'side',nw:'ne',sw:'se'};
  const actionAtlases=Object.fromEntries(['side','north','south','ne','se'].flatMap(view=>[
    ['react-'+view,view],['heavy-'+view,view]
  ]));
  const poseAtlases={
    carrySide:'side',carryNorth:'north',carrySouth:'south',carryNe:'ne',carrySe:'se',
    attackNe:'ne',attackSe:'se',offNe:'ne',offSe:'se',...actionAtlases
  };
  const atlasFiles={
    carrySide:'carry-east',carryNorth:'carry-north',carrySouth:'carry-south',
    carryNe:'carry-ne',carrySe:'carry-se',attackNe:'attack-ne',attackSe:'attack-se',
    offNe:'off-attack-ne',offSe:'off-attack-se'
  };
  const atlasPaths={
    side:legacyRoot+'hero-painted',north:legacyRoot+'hero-north',south:legacyRoot+'hero-south',
    ne:artRoot+'hero-ne',se:artRoot+'hero-se',
    attackNorth:artRoot+'attack-north',attackSouth:artRoot+'attack-south',
    ...Object.fromEntries(Object.keys(actionAtlases).map(key=>[key,actionRoot+key])),
    ...Object.fromEntries(Object.entries(atlasFiles).map(([atlas,file])=>[atlas,artRoot+file]))
  };
  const images=new Map();
  function poseImage(view){
    if(!Object.hasOwn(atlasPaths,view))return null;
    if(!images.has(view)){
      const image=new Image();
      image.src=atlasPaths[view]+'.webp';
      images.set(view,image);
    }
    return images.get(view);
  }
  if(!globalThis.Game2Boot)Object.keys(atlasPaths).forEach(poseImage);
  const jobs=['warrior','mage','archer','rogue'];
  const sourceFrame=RPGRenderer.prototype.gothicBareFrame;
  const frames=new Map();
  let composing=false;
  let samplingRelease=false;

  // Coordinates are relative to the grounded 128 x 144 source cells.
  const registration=[
    [[28.7,-59.5,-9.2,-54.9,17.3,-104.5,-11.5,-0.3,25.4,-6.2],[33.2,-61.7,-22.1,-58.3,18.4,-103.5,-19.0,-5.4,28.2,-0.3],[29.3,-69.3,9.1,-64.2,16.5,-102.6,-28.2,-4.7,27.0,-0.3]],
    [[32.1,-58.7,-2.1,-55.7,18.4,-102.3,-7.7,-0.3,27.5,-6.2],[37.2,-64.2,-17.9,-59.5,20.9,-101.0,-18.6,-5.7,29.2,-0.3],[27.3,-68.7,6.0,-59.3,14.3,-102.0,-31.0,-5.0,25.7,-0.3]],
    [[25.5,-59.5,-8.6,-54.9,14.4,-101.7,-11.9,-0.4,23.8,-6.2],[30.9,-64.3,-20.5,-57.0,14.3,-102.4,-23.1,-7.3,26.6,-0.3],[27.5,-67.2,7.1,-59.5,13.2,-102.6,-32.3,-6.7,28.2,-0.3]],
    [[28.7,-56.9,-7.3,-53.9,18.3,-100.4,-10.6,-0.4,24.2,-5.5],[33.2,-60.8,-19.7,-57.8,20.1,-101.9,-21.3,-5.3,26.6,-0.3],[25.6,-66.9,5.7,-60.0,12.4,-101.1,-31.7,-5.0,24.0,-0.3]]
  ];
  const northRegistration=[
    [[25.5,-51.6,-27.4,-53.2,0.4,-103.4,-15.1,-0.3,11.9,-0.3],[27.7,-50.9,-29.1,-63.5,0.3,-103.1,-8.3,-0.3,5.3,-19.8],[23.8,-72.0,-31.1,-52.9,-0.2,-103.5,-0.5,-1.0,4.4,-0.3]],
    [[25.9,-52.6,-25.8,-52.3,-0.4,-100.7,-15.1,-0.4,13.8,-0.4],[31.9,-49.9,-26.4,-65.1,0.5,-101.1,-6.7,-0.4,7.9,-15.6],[25.3,-69.7,-29.4,-52.2,-0.3,-100.8,-0.6,-1.3,4.2,-0.4]],
    [[23.9,-50.3,-25.4,-51.9,0.2,-101.5,-12.9,-0.3,13.1,-0.3],[26.7,-52.3,-30.5,-59.5,0.1,-102.8,-7.5,-0.3,4.0,-20.4],[23.4,-72.2,-27.5,-52.0,-0.4,-100.6,-0.8,-3.3,4.1,-0.3]],
    [[26.5,-50.4,-25.1,-50.7,-0.1,-104.3,-12.8,-0.4,14.2,-0.4],[30.2,-50.4,-28.6,-61.4,0.3,-103.3,-7.5,-0.4,4.2,-18.5],[26.5,-71.0,-28.3,-51.5,0.2,-104.6,-0.4,-3.9,4.9,-0.4]]
  ];
  const southRegistration=[
    [[-22.1,-53.4,23.3,-53.4,-0.2,-104.4,-18.5,-0.3,17.7,-0.7],[-24.8,-55.7,22.0,-58.3,0.1,-104.1,-5.9,-0.3,4.1,-14.3],[-14.1,-65.0,24.3,-59.0,-0.2,-104.1,-0.9,-0.7,4.4,-0.3]],
    [[-20.8,-53.2,22.1,-52.9,-0.0,-104.1,-18.2,-0.3,17.0,-0.7],[-22.7,-57.2,17.8,-58.2,0.2,-103.2,-3.1,-0.3,1.5,-0.7],[-11.1,-62.9,25.6,-58.7,0.1,-103.5,-0.6,-1.0,5.0,-0.3]],
    [[-18.9,-52.7,20.0,-53.4,-0.4,-104.8,-18.2,-0.3,16.7,-0.3],[-21.3,-56.9,18.8,-59.1,0.1,-104.2,-2.5,-0.3,1.1,-0.3],[-5.5,-61.4,22.1,-61.4,0.5,-105.1,-0.9,-0.3,4.1,-0.3]],
    [[-20.3,-52.3,22.1,-51.9,0.4,-101.9,-18.0,-0.3,17.9,-0.7],[-18.1,-59.8,25.0,-54.2,-0.1,-101.9,-1.4,-0.7,2.5,-0.3],[-10.8,-65.0,23.4,-57.2,-0.4,-102.3,-1.7,-0.7,2.9,-0.3]]
  ];
  const guides={side:registration,north:northRegistration,south:southRegistration,
    ne:[
      [[18.1,-47.9,-25.3,-64.8,2.3,-104.6,-1.0,-0.6,4.2,1.0],[27.3,-54.1,-21.5,-66.8,9.4,-104.2,-16.7,1.0,15.3,-17.9],[24.4,-69.7,-19.0,-71.9,8.3,-104.4,-13.2,1.0,7.7,-19.6]],
      [[22.1,-48.4,-26.2,-57.3,1.9,-102.8,-18.2,-1.3,5.8,1.0],[32.9,-54.5,-21.6,-66.6,7.1,-102.9,-12.0,1.0,2.0,-15.9],[31.8,-79.3,-29.7,-50.6,5.4,-104.1,-9.0,1.0,2.2,-12.4]],
      [[19.9,-46.4,-25.5,-50.9,1.2,-104.7,-17.4,-1.9,6.7,1.0],[34.9,-50.9,-18.2,-66.3,8.0,-106.3,-13.7,1.0,10.0,-18.9],[28.8,-75.3,-27.7,-54.0,5.3,-104.5,-9.6,1.0,6.6,-19.1]],
      [[21.3,-48.3,-26.6,-53.7,2.0,-104.2,-19.6,-1.3,4.5,1.0],[34.4,-51.7,-18.6,-66.8,7.7,-104.0,-14.7,1.0,7.7,-16.1],[31.1,-73.0,-22.5,-55.3,6.0,-104.8,-10.8,0.3,10.5,-16.8]]
    ],se:[
      [[-19.1,-52.4,21.2,-53.4,1.5,-103.5,-18.8,1.0,15.6,0.3],[-25.9,-55.1,16.6,-58.3,-0.5,-103.4,-1.8,1.0,3.1,1.0],[-12.6,-64.4,16.3,-58.0,-3.6,-103.7,-22.6,-11.6,7.3,1.0]],
      [[-17.1,-51.6,22.6,-52.0,1.4,-102.6,-18.4,1.0,17.2,0.3],[-23.7,-54.9,20.6,-59.4,0.7,-103.4,-0.6,-8.0,7.8,1.0],[-2.0,-63.6,20.1,-57.8,-0.8,-103.1,-17.5,-9.6,8.2,1.0]],
      [[-16.3,-52.2,19.8,-52.8,0.1,-104.3,-17.3,1.0,17.5,0.0],[-21.9,-52.9,20.1,-56.7,-1.2,-105.1,-12.4,-9.9,6.4,1.0],[-0.5,-61.0,16.7,-59.7,-2.7,-104.4,0.1,-7.3,7.2,1.0]],
      [[-16.2,-50.7,20.3,-52.3,1.3,-103.0,-18.1,1.0,16.8,0.0],[-18.0,-58.8,15.1,-54.9,-2.5,-102.4,-0.3,-1.3,4.2,0.3],[-7.3,-63.9,15.9,-57.2,-2.8,-102.8,-0.5,-2.6,5.9,0.3]]
    ],attackNorth:[
      [[32.6,-67.5,-27.1,-59.3,0.9,-103.8,-13.2,1.0,14.1,-1.3],[35.1,-110.2,-25.5,-67.0,6.9,-101.9,-2.7,1.0,1.5,1.0],[29.0,-57.2,-35.4,-68.7,-1.0,-103.8,-2.0,1.0,2.6,1.0]],
      [[20.0,-104.7,-32.8,-55.7,-1.3,-103.1,-13.7,1.0,13.2,1.0],[28.4,-106.4,-28.2,-60.5,4.1,-102.6,-3.1,0.9,1.5,0.9],[25.7,-104.4,-39.5,-56.8,-3.9,-103.7,-1.9,0.6,2.9,1.0]],
      [[-15.2,-73.9,30.1,-100.2,-1.4,-106.1,-13.3,1.0,12.9,1.0],[-15.8,-86.3,35.3,-105.9,4.7,-106.8,-1.8,1.0,2.4,1.0],[-36.9,-65.6,26.1,-105.6,-7.7,-106.5,-2.2,1.0,2.4,1.0]],
      [[21.3,-54.7,-33.1,-58.3,0.3,-105.2,-12.8,1.0,13.8,1.0],[27.7,-102.7,-35.8,-60.2,7.6,-105.6,-2.1,1.0,2.1,1.0],[21.8,-75.2,-39.5,-55.2,-3.0,-105.3,-1.8,1.0,3.1,1.0]]
    ],attackSouth:[
      [[-9.0,-108.2,25.5,-59.4,6.2,-100.1,-22.6,0.3,23.6,1.0],[14.2,-55.2,26.7,-65.9,4.1,-103.6,-22.8,1.0,24.3,-2.7],[8.9,-48.6,26.0,-62.7,0.6,-102.9,-20.6,1.0,24.0,-2.7]],
      [[-17.5,-106.0,32.4,-54.3,0.7,-100.6,-22.6,-1.3,21.8,1.0],[-17.7,-94.2,31.7,-54.2,1.5,-101.3,-23.2,-1.0,21.9,1.0],[-17.5,-83.9,33.1,-53.2,-0.2,-101.9,-22.7,-0.3,21.7,1.0]],
      [[-10.4,-95.4,21.4,-83.2,2.1,-102.8,-20.5,-1.9,19.5,1.0],[-20.0,-92.3,16.1,-82.7,-1.4,-101.5,-6.2,1.0,-0.2,-0.6],[-24.4,-66.2,20.6,-79.3,0.0,-101.5,-7.3,-3.5,7.1,1.0]],
      [[-14.8,-52.2,26.5,-57.5,2.5,-101.0,-22.4,-1.0,22.1,1.0],[-8.4,-72.9,29.2,-58.4,-0.7,-100.2,-14.2,-10.9,7.0,0.0],[-9.1,-65.3,29.8,-56.2,2.2,-100.0,-13.4,-10.1,9.0,0.3]]
    ]};
  Object.assign(guides,Panki835PoseGuides,Panki836ActionGuides);
  const carryByClass={warrior:'greatsword',mage:'staff',archer:'bow'};
  const carryDirections={side:'carrySide',north:'carryNorth',south:'carrySouth',ne:'carryNe',se:'carrySe'};
  const attacksByView={north:'attackNorth',south:'attackSouth',ne:'attackNe',se:'attackSe'};
  const offhandByView={ne:'offNe',se:'offSe'};
  const carryJobs=['warrior','mage','archer'];
  const offhandJobs=['warrior','mage','rogue'];
  const compass=['east','se','south','sw','west','nw','north','ne'];
  const bodySizes={
    warrior:{shoulder:17,waist:11,hem:14,crown:11,skull:11},
    mage:{shoulder:15,waist:11,hem:15,crown:11,skull:13},
    archer:{shoulder:12,waist:8,hem:11,crown:10,skull:11},
    rogue:{shoulder:14,waist:9,hem:12,crown:11,skull:12}
  };
  const fittedCostumes=new WeakMap();
  const gearNames=['rear-armor','rear-helm'];
  let gearImages;
  function rearGearImages(){
    gearImages??=gearNames.map(name=>{
      const image=new Image();
      image.src=artRoot+name+'.webp';
      return image;
    });
    return gearImages;
  }
  if(!globalThis.Game2Boot)rearGearImages();

  function direction(vector){
    const radians=Math.atan2(vector.y||0,vector.x||0);
    return compass[(Math.round(radians/(Math.PI/4))+8)%8];
  }

  function paintedFrame(job,col,profile,view){
    const carry=view.startsWith('carry');
    const offhand=view.startsWith('off');
    const heavy=view.startsWith('heavy-');
    const react=view.startsWith('react-');
    const attack=view.startsWith('attack')||offhand||heavy;
    const row=(heavy?['warrior']:carry?carryJobs:offhand?offhandJobs:jobs).indexOf(job);
    if(row<0)return null;
    const image=poseImage(view);
    if(!image?.naturalWidth)return null;
    const key=(heavy||react?'fieldPaint836-':'fieldPaint835-')+job+'-'+view+'-'+col+'-'+profile;
    if(frames.has(key))return frames.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=144;
    canvas.getContext('2d').drawImage(image,col*128,row*144,128,144,0,0,128,144);
    const [mx,my,ox,oy,hx,hy,lx,ly,rx,ry]=guides[view][row][col];
    const facing=poseAtlases[view]||view;
    const rear=facing==='north'||facing==='ne'||facing==='attackNorth';
    const diagonal=facing==='ne'||facing==='se';
    const size=bodySizes[job];
    const shift=facing==='side'?6:diagonal?3:0;
    const crownX=hx-(diagonal&&!rear?2:0);
    const hips=attack?Math.max(-9,Math.min(9,hx*.35)):hx-shift;
    const shoulders=attack?hx*.72:hx-shift;
    const height=facing==='side'?17:16;
    const trunk={top:[shoulders,hy+height],belt:[hips,hy+44],hem:[hips,hy+65],
      widths:[size.shoulder-(diagonal?2:0),size.waist,size.hem],face:[hx,hy],angle:attack?Math.atan2(shoulders-hips,31):0};
    const armorMesh=RPGBodyFit.mesh(trunk);
    const anchors={main:{x:mx,y:my},off:{x:ox,y:oy},face:{x:hx,y:hy},head:{x:crownX,y:hy-4},
      bodyFit:trunk,armorMesh,torso:armorMesh.chest,headAngle:trunk.angle,
      feet:[{visible:true,x:lx,y:ly,angle:0},{visible:true,x:rx,y:ry,angle:0}]};
    // Compute elbows by body side, which differs between front and back artwork.
    const mainLeft=!rear&&facing!=='side';
    anchors.mainElbow=RPGBodyFit.arm(anchors,'main',job);
    anchors.offElbow=RPGBodyFit.arm(anchors,'off',job);
    if(!mainLeft){
      const elbow=(point,sign)=>{
        const start={x:shoulders+sign*(trunk.widths[0]+1),y:hy+height+7};
        const length=job==='warrior'?24:22;
        return RPGWeaponRig.ik(start,point,point.y<start.y?sign:-sign,length,length).elbow;
      };
      anchors.mainElbow=elbow(anchors.main,1);
      anchors.offElbow=elbow(anchors.off,-1);
    }
    const frame={canvas,anchors,key,frame:col,view:facing,rear,attack,diagonal,carry,offhand,heavy,react,grip:{profile,kind:attack?'attacks':'locomotion',col}};
    frames.set(key,frame);
    return frame;
  }

  function attackFrame(g,action,aim,view,profile){
    const atlas=attacksByView[view];
    if(!atlas)return null;
    const duration=action?.duration||.4;
    const elapsed=(action?.age||0)-duration*(action?.releaseRatio??.45);
    const phase=!action?.fired?0:elapsed<duration*.27?1:2;
    const usesOffHand=action?.hand==='offHand'&&!RPGWeaponRig.twoHand(action.subtype);
    const offAtlas=usesOffHand&&offhandJobs.includes(g.s.classId)?offhandByView[view]:null;
    if(offAtlas){
      return paintedFrame(g.s.classId,phase,profile,offAtlas)
        ||paintedFrame(g.s.classId,phase,profile,view==='ne'?'attackNorth':'attackSouth');
    }
    return paintedFrame(g.s.classId,phase,profile,atlas)
      ||((view==='ne'||view==='se')&&paintedFrame(g.s.classId,phase,profile,aim.y<0?'attackNorth':'attackSouth'));
  }

  const reactions=new WeakMap();
  const movingSkills=new Set(['charge','dash','execute','blink','leap','assassinate','ambush','retreat','smoke']);
  const backsteps=new Set(['retreat','smoke']);
  const playerProto=ArtisanGame.prototype;
  const baseAim=playerProto.aim;
  playerProto.aim=function(){
    const aim=baseAim.call(this);
    if(this.skillCastAim||aim.enemy||this.joyPointer===undefined)return aim;
    const length=Math.hypot(this.joy.x,this.joy.y);
    return length>.12?{...aim,x:this.joy.x/length,y:this.joy.y/length}:aim;
  };
  const baseDamagePlayer=playerProto.damagePlayer;
  playerProto.damagePlayer=function(...args){
    const p=this.world?.player;
    const hp=this.s.hp;
    const aim=p?.weaponAction?.aim||{x:p?.faceX,y:p?.faceY};
    const result=baseDamagePlayer.apply(this,args);
    if(p===this.world?.player&&this.s.hp<hp&&p.hit>0){
      const previous=reactions.get(p);
      reactions.set(p,{...previous,hitAim:{x:aim.x,y:aim.y}});
    }
    return result;
  };

  const baseSlide=playerProto.slide;
  playerProto.slide=function(e,dx,dy){
    const action=this.release830||this.world.player.weaponAction;
    const aim=action?.aim;
    const track=e===this.world.player&&aim&&movingSkills.has(action.spell);
    const x=e.x,y=e.y;
    const result=baseSlide.call(this,e,dx,dy);
    if(track&&Math.hypot(e.x-x,e.y-y)>2){
      const direction=backsteps.has(action.spell)?aim:{x:e.x-x,y:e.y-y};
      reactions.set(e,{...reactions.get(e),escape:{aim:direction,until:this.time+.20}});
    }
    return result;
  };

  function actionAim(g,p,action){
    return action?.aim||(g.skillAim?.profile?g.skillAimVector(g.skillAim):{x:p.faceX,y:p.faceY});
  }

  function currentPose(g,p){
    const action=g.release830||p.weaponAction;
    const aim=actionAim(g,p,action);
    const reaction=reactions.get(p);
    if(!samplingRelease&&p.hit>0)return {action,aim:reaction?.hitAim||aim,reaction:p.hit>.10?0:1};
    if(reaction?.escape?.until>g.time)return {action,aim:reaction.escape.aim,reaction:2};
    return {action,aim,reaction:null};
  }

  function heavyFrame(g,action,view,profile){
    if(g.s.classId!=='warrior'||action?.kind!=='basic'||action.subtype!=='greatsword')return null;
    const release=action.duration*action.releaseRatio;
    const phase=!action.fired?(action.age<release*.50?0:1):(action.age-release<action.duration*.22?2:3);
    return paintedFrame(g.s.classId,phase,profile,'heavy-'+view);
  }

  RPGRenderer.prototype.gothicBareFrame=function(g,p){
    if(!composing||p!==g.world.player)return sourceFrame.call(this,g,p);
    const {action,aim,reaction}=currentPose(g,p);
    const sector=direction(aim);
    const view=canonicalViews[sector]||sector;
    const profile=RPGGripMotion.profile(g);
    if(reaction!==null){
      const frame=paintedFrame(g.s.classId,reaction,profile,'react-'+view);
      if(frame)return frame;
    }
    if(action||g.skillAim){
      return heavyFrame(g,action,view,profile)||attackFrame(g,action,aim,view,profile)||sourceFrame.call(this,g,p);
    }
    const col=p.moving?1+Math.floor((p.walkDistance||0)/26)%2:0;
    const equipped=RPGEquipment.weapon(g.s.gear)?.subtype;
    if(equipped&&carryByClass[g.s.classId]===equipped){
      const carryFrame=paintedFrame(g.s.classId,col,profile,carryDirections[view]);
      if(carryFrame)return carryFrame;
    }
    if(view==='side'&&(profile==='twohand'||profile==='dual'&&col===2))return sourceFrame.call(this,g,p);
    const fallback=view==='ne'?'north':view==='se'?'south':null;
    return paintedFrame(g.s.classId,col,profile,view)
      ||(fallback&&paintedFrame(g.s.classId,col,profile,fallback))
      ||sourceFrame.call(this,g,p);
  };

  const measuredHeads=new WeakMap();
  function headFit(bare,a,job){
    const stored=measuredHeads.get(bare.canvas);
    if(stored)return stored;
    const size=bodySizes[job];
    const centerX=Math.round(64+a.head.x),centerY=Math.round(132+a.head.y);
    const alpha=bare.canvas.getContext('2d').getImageData(0,0,128,144).data;
    const filled=(x,y)=>x>=0&&x<128&&y>=0&&y<144&&alpha[(y*128+x)*4+3]>180;
    let crown=centerY-5;
    while(crown>centerY-18&&filled(centerX,crown-1))crown--;
    let width=0;
    for(let offset=-3;offset<=4;offset++){
      const y=centerY+offset;
      if(!filled(centerX,y))continue;
      let left=centerX,right=centerX;
      while(left>centerX-size.skull-4&&filled(left-1,y))left--;
      while(right<centerX+size.skull+4&&filled(right+1,y))right++;
      width=Math.max(width,right-left+1);
    }
    const rise=V.clamp(centerY-crown+1,7,size.crown+4);
    const fit={crownY:crown-132,width:V.clamp(width+2,size.skull*1.56,size.skull*2+4),rise,height:rise+17};
    measuredHeads.set(bare.canvas,fit);
    return fit;
  }

  const headTransform=RPGBodyFit.headTransform;
  let frontHeadFit=null;
  RPGBodyFit.headTransform=function(...args){
    const placement=headTransform.apply(this,args);
    if(!frontHeadFit)return placement;
    const widthScale=V.clamp(frontHeadFit.width/placement.width,.76,1.08);
    const [job,,,face]=args;
    const width=placement.width*widthScale,left=placement.left*widthScale;
    if(job!=='warrior')return {...placement,width,left};
    // Seat the rim on the painted scalp rather than reusing the portrait's brow offset.
    const top=V.clamp(frontHeadFit.crownY-face.y-1,placement.top,placement.top+13);
    const height=Math.min(placement.height,frontHeadFit.rise+16);
    return {...placement,width,left,top,height};
  };

  function costumeFor(renderer,g,bare,a){
    const gear=g.s.gear, job=g.s.classId;
    const rear=!!bare.rear;
    const [armorImage,helmImage]=rearGearImages();
    const {armor,helmet,necklace,...worn}=gear;
    const baked=rear?{...worn,armor:null,helmet:null,necklace:null}:gear;
    if(!rear){
      frontHeadFit=helmet?headFit(bare,a,job):null;
      try{return renderer.gothicCostume(g,{...bare,key:'fit835-'+bare.key},a);}
      finally{frontHeadFit=null;}
    }
    const base=renderer.gothicCostume({s:{classId:job,gear:baked}},bare,a);
    if(!helmet&&!armor)return base;
    let cached=fittedCostumes.get(base);
    if(!cached){cached=new Map();fittedCostumes.set(base,cached);}
    const armorIndex=armor&&armorImage.naturalWidth?RPGCostume.cell(job,armor):-1;
    const helmetIndex=helmet&&helmImage.naturalWidth?RPGCostume.cell(job,helmet):-1;
    const key=armorIndex+'/'+helmetIndex;
    if(cached.has(key))return cached.get(key);
    if(armorIndex<0&&helmetIndex<0)return base;
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=144;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(base,0,0);
    ctx.translate(64,132);
    if(armorIndex>=0){
      const {top,belt,widths}=a.bodyFit;
      const shoulders=widths[0]+4,waist=widths[1]+3;
      const quad=[{x:top[0]-shoulders,y:top[1]-3},{x:top[0]+shoulders,y:top[1]-3},
        {x:belt[0]+waist,y:belt[1]+10},{x:belt[0]-waist,y:belt[1]+10}];
      ctx.globalCompositeOperation='source-atop';
      renderer.warpClothing(ctx,armorImage,renderer.artCell(armorImage,4,4,armorIndex),quad);
      for(const point of [a.main,a.off]){
        ctx.save();
        ctx.beginPath();
        ctx.arc(point.x,point.y,5,0,V.TAU);
        ctx.clip();
        ctx.drawImage(base,-64,-132);
        ctx.restore();
      }
      ctx.globalCompositeOperation='source-over';
    }
    if(helmetIndex>=0){
      const b=renderer.artCell(helmImage,4,4,helmetIndex);
      const h=a.head;
      const fit=headFit(bare,a,job);
      ctx.save();
      ctx.translate(h.x,h.y);
      ctx.rotate(a.headAngle||0);
      ctx.drawImage(helmImage,b.x,b.y,b.w,b.h,-fit.width*.5,-fit.rise,fit.width,fit.height);
      ctx.restore();
    }
    // Fit sizes vary by material and frame, while the cache follows the base equipment composite.
    if(cached.size>=16)cached.delete(cached.keys().next().value);
    cached.set(key,canvas);
    return canvas;
  }

  const width=264,height=226,originX=132,originY=204,scale=.86;
  const composed=document.createElement('canvas');
  composed.width=width;composed.height=height;
  const c=composed.getContext('2d');

  function equipmentPose(g,p,bare,a,pose,action,aim){
    const {mainHand,offHand}=g.s.gear;
    const scoped=!bare.react&&!!(action||g.skillAim);
    const swap=bare.attack&&!bare.diagonal&&action?.hand==='offHand'&&!pose.twoHand;
    const mirror=(!bare.view||bare.view==='side'||bare.diagonal)&&aim.x<0;
    const flip=bare.attack&&!bare.diagonal&&bare.view!=='side'?!!swap:mirror;
    const magnitude=Math.hypot(aim.x||0,aim.y||0)||1;
    const faceX=(aim.x||0)*(flip?-1:1)/magnitude,faceY=(aim.y||0)/magnitude;
    const axis=Math.atan2(faceX,-faceY);
    const rangedAxis=Math.atan2(faceY,faceX);
    const kind=pose.type;
    const isRanged=kind==='bow'||kind==='crossbow';
    const main=swap?a.off:a.main,off=swap?a.main:a.off;
    const archerGrip=(bare.attack||bare.carry)&&g.s.classId==='archer'&&isRanged;
    const heldMain=archerGrip?off:main,heldOff=archerGrip?main:off;
    const phase=bare.heavy?bare.grip.col:(bare.grip?.col||0)%3;
    const sway=p.moving&&!scoped?(p.walkDistance||0)*.08:0;
    const carry=(bare.rear?.34:.14)+Math.sin(sway)*.16;
    const depthCarry=Math.max(-.50,Math.min(.50,faceY*.54));
    const next={...pose,mainArm:{...pose.mainArm,hand:heldMain},offArm:{...pose.offArm,hand:heldOff}};
    if(pose.twoHand){
      if(isRanged){
        const carriedAngle=bare.carry?depthCarry*.38+Math.sin(sway)*.09:depthCarry+(Math.cos(axis)<0?.16:-.12)+Math.sin(sway)*.08;
        next.mainAngle=scoped?rangedAxis:carriedAngle;
        next.draw=scoped&&(g.skillAim||action&&!action.fired)?1:0;
      }else{
        const dx=heldMain.x-heldOff.x,dy=heldMain.y-heldOff.y;
        const staffAxis=Math.atan2(dx,-dy);
        const gripDistance=Math.hypot(dx,dy);
        const fallback=scoped?axis+[-.9,0,.53][phase]:carry+depthCarry;
        const swordCarry=bare.carry&&kind==='greatsword';
        const staffCarry=bare.carry&&kind==='staff';
        const matchGrip=gripDistance>=3&&gripDistance<(scoped||swordCarry?30:16);
        if(bare.heavy){
          const swingAngle=axis+[-1.12,-.96,.12,.92][phase];
          next.mainAngle=gripDistance>=3&&gripDistance<24?staffAxis:swingAngle;
        }else{
          next.mainAngle=staffCarry?Math.max(-.31,Math.min(.31,matchGrip?staffAxis:depthCarry*.42+Math.sin(sway)*.10))
            :matchGrip?staffAxis:fallback;
        }
      }
    }else{
      next.mainAngle=carry+depthCarry;
      next.offAngle=offHand?.slot==='shield'?depthCarry*.8:-carry+depthCarry;
      if(scoped){
        const quick=['dagger','claw','wand'].includes(kind);
        const arc=quick?[-.60,.03,.57]:[-1.17,.08,.83];
        const activeHand=action?.hand==='offHand'?'offAngle':'mainAngle';
        next[activeHand]=axis+arc[phase]*(swap||bare.offhand?-1:1);
      }
    }
    const mainItem=mainHand||(pose.twoHand?offHand:null);
    return {pose:next,flip,phase,scoped,heavy:bare.heavy,items:pose.twoHand?[[mainItem,'mainHand']]:[[offHand,'offHand'],[mainHand,'mainHand']]};
  }

  function weaponLengthFit(plan,item,depth){
    if(item.slot==='shield'||['bow','crossbow'].includes(item.subtype))return 1;
    const long=item.subtype==='staff'||item.subtype==='greatsword';
    const base=long?(item.subtype==='staff'?.83:.89):1;
    return base*(plan.scoped&&plan.phase===(plan.heavy?2:1)?1-depth*(long?.31:.22):1);
  }

  function drawHeld(renderer,plan,entry,t,depth){
    const [item,hand]=entry;
    if(!item)return;
    const {pose}=plan,main=hand==='mainHand';
    const point=main?pose.mainArm.hand:pose.offArm.hand;
    const angle=main?pose.mainAngle:pose.offAngle;
    const sideFit=item.slot==='shield'?1-depth*.39:1;
    const lengthFit=weaponLengthFit(plan,item,depth);
    const support=RPGWeaponRig.rotate({x:pose.offArm.hand.x-point.x,y:pose.offArm.hand.y-point.y},-angle);
    if(item.subtype==='staff'||item.subtype==='greatsword'){
      support.x=0;
      support.y=V.clamp(support.y,0,17)/lengthFit;
    }
    c.save();
    c.translate(point.x,point.y);
    c.rotate(angle);
    c.scale(sideFit,lengthFit);
    renderer.rigWeapon(c,item,{...pose,[main?'mainArm':'offArm']:{hand:{x:0,y:0}},
      ...(main?{offArm:{hand:support}}:{}),[main?'mainAngle':'offAngle']:0},hand,t);
    c.restore();
  }

  function withPaintedFrame(callback,release=false){
    const before=V.presentation831;
    composing=true;
    samplingRelease=release;
    V.presentation831='painted';
    try{return callback();}
    finally{composing=false;samplingRelease=false;V.presentation831=before;}
  }

  function strideLift(p,bare){
    if(!p.moving||!bare.attack||bare.heavy)return 0;
    return -1.8*Math.abs(Math.sin((p.walkDistance||0)*Math.PI/26));
  }

  function paintHero(g,p,t){
    const renderer=g.renderer;
    return withPaintedFrame(()=>{
      const bare=renderer.gothicBareFrame(g,p);
      if(!bare?.grip)return null;
      const a=renderer.gothicAnchors(g,bare);
      const body=costumeFor(renderer,g,bare,a);
      const {action,aim}=currentPose(g,p);
      const magnitude=Math.hypot(aim.x||0,aim.y||0)||1;
      const depth=Math.abs(aim.y||0)/magnitude;
      const plan=equipmentPose(g,p,bare,a,g.weaponPose(p),action,aim);
      const isBehind=([item,hand])=>bare.rear&&(hand==='offHand'||plan.pose.twoHand||item?.slot==='shield');
      c.clearRect(0,0,width,height);
      c.save();
      try{
        c.translate(originX,originY+strideLift(p,bare));
        c.scale(plan.flip?-1:1,1);
        for(const entry of plan.items)if(isBehind(entry))drawHeld(renderer,plan,entry,t,depth);
        c.drawImage(body,-64,-132);
        for(const entry of plan.items)if(!isBehind(entry))drawHeld(renderer,plan,entry,t,depth);
        for(const point of [a.main,a.off]){
          const x=V.clamp(64+point.x-3,0,122),y=V.clamp(132+point.y-3,0,138);
          c.drawImage(body,x,y,6,6,point.x-3,point.y-3,6,6);
        }
      }finally{c.restore();}
      return {canvas:composed,x:p.x,y:p.y,width:width*scale,height:height*scale,
        left:originX*scale,top:originY*scale,frame:bare.key,flipX:plan.flip,mutable:true};
    });
  }

  const shoot=ArtisanGame.prototype.shoot;
  ArtisanGame.prototype.shoot=function(...args){
    const projectiles=this.world.projectiles,count=projectiles.length;
    const result=shoot.apply(this,args);
    if(globalThis.Game2Boot||V.presentation831!=='3d'||V.mode==='classic'||V.failed||projectiles.length===count)return result;
    const action=this.release830||this.world.player.weaponAction;
    const subtype=action?.subtype;
    if(!action?.aim||!['bow','crossbow','staff','wand'].includes(subtype))return result;
    const world=this.world,p=world.player,b=projectiles.at(-1);
    if(b.enemy)return result;
    withPaintedFrame(()=>{
      const bare=this.renderer.gothicBareFrame(this,p);
      if(!bare?.grip)return;
      const a=this.renderer.gothicAnchors(this,bare);
      const plan=equipmentPose(this,p,bare,a,this.weaponPose(p),action,action.aim);
      const off=action.hand==='offHand'&&!plan.pose.twoHand;
      const {hand}=off?plan.pose.offArm:plan.pose.mainArm;
      const angle=off?plan.pose.offAngle:plan.pose.mainAngle;
      const muzzle=subtype==='bow'||subtype==='crossbow'?{x:subtype==='bow'?43:47,y:0}
        :{x:0,y:subtype==='staff'?-73:-42};
      const depth=Math.abs(action.aim.y)/(Math.hypot(action.aim.x,action.aim.y)||1);
      muzzle.y*=weaponLengthFit(plan,{subtype},depth);
      const tip=RPGWeaponRig.rotate(muzzle,angle);
      const localY=(hand.y+tip.y+strideLift(p,bare))*scale;
      const height=Math.max(4,-localY/.82);
      b.launch830={x:p.x+(hand.x+tip.x)*scale*(plan.flip?-1:1)-b.x,
        y:p.y+localY+height*.82-b.y,z:height,life:b.life};
    },true);
    return result;
  };

  const vertex=`
    attribute vec2 aCorner;
    uniform vec2 uFoot,uScreen,uSize,uOffset;
    uniform float uZoom,uDepth,uFlip;
    varying vec2 vUV;
    void main(){
      vec2 q=uFoot+aCorner*uSize-uOffset;
      gl_Position=vec4(q.x*uZoom/uScreen.x*2.,-q.y*uZoom/uScreen.y*2.+.02,
        -(uFoot.y*.82+2.)/uDepth,1.);
      vUV=vec2(mix(aCorner.x,1.-aCorner.x,uFlip),aCorner.y);
    }`;
  const fragment=`
    precision mediump float;
    uniform sampler2D uSprite;
    varying vec2 vUV;
    void main(){
      vec4 paint=texture2D(uSprite,vUV);
      if(paint.a<.16)discard;
      gl_FragColor=paint;
    }`;

  function initialize(gl){
    const program=gl.createProgram();
    const shaders=[];
    try{
      for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(kind);
        shaders.push(shader);
        gl.shaderSource(shader,code);
        gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
      const uniforms=Object.fromEntries(['uFoot','uScreen','uSize','uOffset','uZoom','uDepth','uSprite','uFlip']
        .map(key=>[key,gl.getUniformLocation(program,key)]));
      return {program,buffer,textures:new WeakMap(),uniforms,corner:gl.getAttribLocation(program,'aCorner')};
    }catch(err){
      gl.deleteProgram(program);
      throw err;
    }finally{for(const shader of shaders)gl.deleteShader(shader);}
  }

  V.preparePaintedPlayer834=(scene,g,p,t)=>{
    if(scene.heroPainter834===false)return null;
    if(scene.gl&&!scene.heroPainter834){
      try{scene.heroPainter834=initialize(scene.gl);}
      catch(err){scene.heroPainter834=false;console.warn('Painted player initialization failed',err);return null;}
    }
    return paintHero(g,p,t);
  };

  function textureFor(gl,state,sprite){
    const canvas=sprite.canvas;
    let texture=state.textures.get(canvas);
    if(!texture){
      texture=gl.createTexture();
      state.textures.set(canvas,texture);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,sprite.smooth?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      if(sprite.smooth)gl.generateMipmap(gl.TEXTURE_2D);
    }else{
      gl.bindTexture(gl.TEXTURE_2D,texture);
      if(sprite.mutable)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    }
  }
  const pixelCache=new WeakMap();
  function rasterData(sprite){
    const canvas=sprite.canvas;
    if(!sprite.mutable&&pixelCache.has(canvas))return pixelCache.get(canvas);
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    if(!sprite.mutable)pixelCache.set(canvas,pixels);
    return pixels;
  }
  function sampleBuilding(src,iw,ih,fx,fy,out,dst){
    const x0=Math.max(0,Math.min(iw-1,Math.floor(fx)));
    const y0=Math.max(0,Math.min(ih-1,Math.floor(fy)));
    const x1=Math.min(x0+1,iw-1),y1=Math.min(y0+1,ih-1);
    const u=Math.max(0,Math.min(1,fx-x0)),v=Math.max(0,Math.min(1,fy-y0));
    const a=(y0*iw+x0)*4,b=(y0*iw+x1)*4,c=(y1*iw+x0)*4,d=(y1*iw+x1)*4;
    const wa=(1-u)*(1-v)*src[a+3]/255,wb=u*(1-v)*src[b+3]/255;
    const wc=(1-u)*v*src[c+3]/255,wd=u*v*src[d+3]/255;
    const opacity=wa+wb+wc+wd;
    if(opacity<.055)return false;
    for(let ch=0;ch<3;ch++){
      out[dst+ch]=src[a+ch]*wa+src[b+ch]*wb+src[c+ch]*wc+src[d+ch]*wd+out[dst+ch]*(1-opacity);
    }
    return opacity>=.5;
  }

  V.rasterPaintedSprites834=(sprites,out,depth,w,h,ox,oy,zoom)=>{
    for(const sprite of sprites){
      const x0=ox+(sprite.x-sprite.left)*zoom,y0=oy+(sprite.y-sprite.top)*zoom;
      const sw=sprite.width*zoom,sh=sprite.height*zoom;
      const lx=Math.max(0,Math.ceil(x0-.5)),rx=Math.min(w,Math.ceil(x0+sw-.5));
      const ty=Math.max(0,Math.ceil(y0-.5)),by=Math.min(h,Math.ceil(y0+sh-.5));
      if(lx>=rx||ty>=by)continue;
      const iw=sprite.canvas.width,ih=sprite.canvas.height,src=rasterData(sprite);
      const z=sprite.y*.82+2;
      for(let y=ty;y<by;y++){
        const sy=Math.floor((y+.5-y0)*ih/sh)*iw;
        for(let x=lx;x<rx;x++){
          const pos=y*w+x;
          if(z<depth[pos]-.01)continue;
          if(sprite.smooth){
            const u=(x+.5-x0)*iw/sw-.5,v=(y+.5-y0)*ih/sh-.5;
            if(sampleBuilding(src,iw,ih,sprite.flip?iw-1-u:u,v,out,pos*4))depth[pos]=z;
            continue;
          }
          const u=Math.floor((x+.5-x0)*iw/sw),i=4*(sy+(sprite.flip?iw-1-u:u)),a=src[i+3]/255;
          if(a<.16)continue;
          const dst=pos*4;
          for(let ch=0;ch<3;ch++)out[dst+ch]=src[i+ch]*a+out[dst+ch]*(1-a);
          depth[pos]=z;
        }
      }
    }
  };
  V.drawPaintedSprites834=(scene,g,sprites)=>{
    const gl=scene.gl, G=scene.heroPainter834, u=G.uniforms, r=scene.r;
    gl.useProgram(G.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,G.buffer);
    gl.enableVertexAttribArray(G.corner);
    gl.vertexAttribPointer(G.corner,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uSprite,0);
    gl.uniform2f(u.uScreen,r.width,r.height);
    gl.uniform1f(u.uZoom,r.zoom);
    gl.uniform1f(u.uDepth,Math.max(5000,g.world.w+g.world.h));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for(const sprite of sprites){
      textureFor(gl,G,sprite);
      gl.uniform2f(u.uFoot,sprite.x-r.camera.x,sprite.y-r.camera.y);
      gl.uniform2f(u.uSize,sprite.width,sprite.height);
      gl.uniform2f(u.uOffset,sprite.left,sprite.top);
      gl.uniform1f(u.uFlip,sprite.flip?1:0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(G.corner);
  };
})();
