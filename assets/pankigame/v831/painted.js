'use strict';
(() => {
  const V=Panki800, root='/assets/pankigame/v831/';
  if(typeof RPGRenderer==='undefined'||typeof ArtisanGame==='undefined')return;
  const jobs=['warrior','mage','archer','rogue'];
  // Atlas coordinate system is the authored 1219×1290 sheet. Hands are visible grips.
  const points=[
    [[228,160,135,167,188,40],[538,148,417,172,487,43],[784,151,772,139,789,43],[967,170,1061,111,1092,67]],
    [[228,500,145,501,195,351],[535,476,411,497,497,354],[789,486,782,475,780,355],[1121,493,1049,456,1084,380]],
    [[231,810,151,821,191,678],[515,801,505,790,486,683],[796,801,786,790,782,679],[1136,811,1049,785,1097,708]],
    [[226,1144,142,1150,185,1008],[516,1131,508,1123,493,1011],[796,1141,785,1131,779,1009],[1132,1159,1038,1117,1100,1043]]
  ];
  const previous={bare:RPGRenderer.prototype.gothicBareFrame,anchors:RPGRenderer.prototype.gothicAnchors,
    hud:ArtisanGame.prototype.updateHud,portrait:ArtisanGame.prototype.characterPortrait,
    settings:ArtisanGame.prototype.openVisualSettings};
  const sprite=new Image(),frames=new Map();
  sprite.src=root+'hero-motion.webp';
  V.presentation831='painted';
  try{if(localStorage.getItem('panki831-presentation')==='3d')V.presentation831='3d';}catch{}
  const painted=()=>V.presentation831==='painted';
  if(!painted()&&V.mode==='classic')V.setMode('auto');
  const atlasCrop=(image,col,row)=>{
    const sw=image.naturalWidth/4,sh=image.naturalHeight/4;
    return {x:Math.round(col*sw),y:Math.round(row*sh),w:Math.round((col+1)*sw)-Math.round(col*sw),h:Math.round((row+1)*sh)-Math.round(row*sh)};
  };
  function prepaint(job,col,profile){
    const row=jobs.indexOf(job);if(row<0)return null;
    const key='paint831-'+job+'-'+col+'-'+profile;
    if(frames.has(key))return frames.get(key);
    const b=atlasCrop(sprite,col,row),canvas=document.createElement('canvas');
    canvas.width=b.w;canvas.height=b.h;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.drawImage(sprite,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
    const d=c.getImageData(0,0,b.w,b.h).data;
    let l=b.w,r=0,t=b.h,bottom=0;
    for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)if(d[(y*b.w+x)*4+3]>125){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bottom=Math.max(bottom,y);
    }
    if(r<=l||bottom<=t)return null;
    const cell=document.createElement('canvas');cell.width=128;cell.height=144;
    const width=r-l+1,height=bottom-t+1,scale=Math.min(115/height,123/width),center=(l+r)/2;
    const dx=64-center*scale,dy=132-bottom*scale;
    const render=cell.getContext('2d');render.imageSmoothingQuality='high';
    render.drawImage(canvas,dx,dy,b.w*scale,b.h*scale);
    const at=(x,y)=>({x:(x*sprite.naturalWidth/1219-b.x-center)*scale,y:(y*sprite.naturalHeight/1290-b.y-bottom)*scale});
    const [mx,my,ox,oy,hx,hy]=points[row][col],face=at(hx,hy),main=at(mx,my),off=at(ox,oy);
    const trunk={top:[face.x-4,face.y+17],belt:[face.x-7,face.y+42],hem:[face.x-8,face.y+66],widths:[14,10,13],face:[face.x,face.y],angle:col===3?.28:0};
    const armorMesh=RPGBodyFit.mesh(trunk),anchors={main,off,face,head:{x:face.x-3,y:face.y-4},headAngle:trunk.angle,
      feet:[{visible:true,x:-11,y:-1,angle:0},{visible:true,x:13,y:-1,angle:0}],bodyFit:trunk,armorMesh,torso:armorMesh.chest};
    anchors.mainElbow=RPGBodyFit.arm(anchors,'main',job);
    anchors.offElbow=RPGBodyFit.arm(anchors,'off',job);
    const frame={canvas:cell,key,frame:col,grip:{profile,kind:'locomotion',col},anchors};
    frames.set(key,frame);return frame;
  }
  RPGRenderer.prototype.gothicBareFrame=function(g,p){
    if(!painted()||!sprite.complete||!sprite.naturalWidth||p.weaponAction||g.skillAim)return previous.bare.call(this,g,p);
    const profile=RPGGripMotion.profile(g);
    // Two-handed grips whose resting art holds both hands together retain their registered poses.
    if(profile==='twohand')return previous.bare.call(this,g,p);
    const col=p.hit>0?3:p.moving?1+Math.floor((p.walkDistance||0)/28)%2:0;
    return prepaint(g.s.classId,col,profile)||previous.bare.call(this,g,p);
  };
  RPGRenderer.prototype.gothicAnchors=function(g,bare){return bare.anchors||previous.anchors.call(this,g,bare);};

  // Upgrade forest creature frames in-place. Collision, species IDs and timing keep the same grid.
  RPGGothicArt.mobs[0]=root+'forest-monsters.webp';
  if(window.game?.renderer?.gothicImages)delete game.renderer.gothicImages['mobs-0'];
  const portraits=new Image();portraits.src=root+'portraits.webp';
  function paintPortrait(canvas,id){
    const row=jobs.indexOf(id);if(row<0||!portraits.naturalWidth)return false;
    const sw=portraits.naturalWidth/2,sh=portraits.naturalHeight/2;
    canvas.getContext('2d').drawImage(portraits,sw*(row%2),sh*Math.floor(row/2),sw,sh,0,0,canvas.width,canvas.height);
    return true;
  }
  ArtisanGame.prototype.characterPortrait=function(card,id){
    if(!portraits.naturalWidth)return previous.portrait.call(this,card,id);
    const canvas=this.el('canvas','class-portrait-art portrait831');canvas.width=144;canvas.height=144;
    if(paintPortrait(canvas,id))card.prepend(canvas);else return previous.portrait.call(this,card,id);
  };
  const portraitCache=new Map();
  ArtisanGame.prototype.updateHud=function(){
    const result=previous.hud.apply(this,arguments),slot=document.getElementById('portrait'),id=this.s.classId;
    if(!slot||!portraits.naturalWidth||!jobs.includes(id))return result;
    let url=portraitCache.get(id);
    if(!url){const canvas=document.createElement('canvas');canvas.width=canvas.height=80;
      if(paintPortrait(canvas,id)){url=canvas.toDataURL();portraitCache.set(id,url);}}
    if(url){slot.style.backgroundImage='url("'+url+'")';slot.style.backgroundSize='cover';slot.replaceChildren();}
    return result;
  };
  ArtisanGame.prototype.openVisualSettings=function(){
    previous.settings.apply(this,arguments);
    const body=document.getElementById('dialogBody');
    if(!body)return;
    const quality=body.querySelector('.v830-quality');
    if(quality)quality.hidden=painted();
    document.getElementById('v830-quality-classic')?.remove();
    const section=this.el('section','v830-quality');
    section.append(this.el('h2','','전투 화면'));
    const choices=this.el('div','v830-quality-choices');
    for(const [mode,label] of [['painted','원화 2D'],['3d','입체 3D']]){
      const button=this.button(label,()=>{
        V.presentation831=mode;
        if(!painted()&&V.mode==='classic')V.setMode('auto');
        try{localStorage.setItem('panki831-presentation',mode);}catch{}
        this.renderer.ground=null;this.openVisualSettings();
      });button.setAttribute('aria-pressed',String(V.presentation831===mode));choices.append(button);
    }
    section.append(choices);body.prepend(section);
  };
  V.painted831={frames,asset:sprite};
  V.version='8.31';document.title='잿빛의 서약 v8.31';
  const badge=document.querySelector('.title-save');
  if(badge)badge.textContent='캐릭터 원화 업데이트 · v8.31';
})();
