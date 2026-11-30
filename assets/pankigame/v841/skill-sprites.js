'use strict';
(() => {
  const V=Panki800;
  const library=V.skillPresentation840.choreography;
  const libraryArt=new Image(), animation=new Image();
  libraryArt.src='/assets/pankigame/v841/spell-art.webp';
  animation.src='/assets/pankigame/v841/spell-frames.webp';
  const TILE=256;
  const art={
    blade:0, blood:1, fire:2, ice:3,
    lightning:4, void:5, poison:6, ward:7,
    arrow:8, daggers:9, pillar:10, earth:11,
    smoke:12, comet:13, wing:14, embers:15
  };
  const frameRows={fire:0,ice:1,lightning:2,blade:3};
  const projectileCuts={arrow:[23,29,181,40],daggers:[67,21,164,41]};
  const materialArt={
    steel:'blade',blood:'blood',ember:'fire',fire:'fire',ice:'ice',storm:'lightning',
    holy:'pillar',ivory:'pillar',stone:'earth',arcane:'void',shadow:'smoke',
    amber:'arrow',moss:'poison',venom:'poison',violet:'daggers'
  };
  const auraColors={blood:330,moss:55,arcane:212,holy:0,ivory:8,ember:338,amber:0};
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const tile=(group,index)=>[(index%4)*TILE,Math.floor(index/4)*TILE,group];
  const ready=()=>libraryArt.complete&&libraryArt.naturalWidth===TILE*4;
  const framesReady=()=>animation.complete&&animation.naturalWidth===TILE*4;

  function artwork(spell,kind,fallback) {
    const profile=library[spell];
    if(!profile){
      if(kind==='contact')return {name:fallback==='arcane'?'daggers':'arrow',form:'contact',reach:1,lift:22,spread:.18,material:fallback};
      return null;
    }
    const [form,material,,reach,spread,lift]=profile;
    let name=materialArt[material];
    if(form==='aura')name='ward';
    if(form==='orbit')name=material==='blood'?'blood':material==='storm'?'lightning':'void';
    if(form==='haze')name=material==='venom'?'poison':'smoke';
    if(form==='fault')name='earth';
    if(form==='crystal')name='ice';
    if(form==='meteor')name=material==='fire'?'fire':material==='storm'?'lightning':material==='blood'?'blood':'comet';
    if(form==='shower')name=material==='amber'?'arrow':material==='steel'?'blade':name;
    if(form==='rush')name=material==='storm'?'lightning':material==='ember'?'wing':'smoke';
    if(form==='wing')name=material==='fire'?'wing':'pillar';
    if(form==='ward')name=material==='fire'?'wing':material==='arcane'?'void':'pillar';
    if(form==='fan')name=material==='amber'?'arrow':material==='violet'?'daggers':material==='fire'?'wing':name;
    if(form==='beam'&&material==='storm')name='lightning';
    return {name,form,reach,lift,spread,material};
  }

  function prepare(c,project,zoom,limit) {
    function stamp(name,center,size,angle,opacity,aspect=1,frame=null,hue=0,single=false) {
      if(limit.left<=0||opacity<.015)return;
      limit.left--;
      const [x,y]=project(center);
      const [sx,sy,source]=frame===null
        ?tile(libraryArt,art[name])
        :tile(animation,frameRows[name]*4+frame);
      const [offsetX,offsetY,cutWidth,cutHeight]=single&&projectileCuts[name]||[0,0,TILE,TILE];
      const width=size*zoom,height=width*aspect;
      c.save();
      c.translate(x,y);
      c.rotate(angle);
      if(hue)c.filter='hue-rotate('+hue+'deg)';
      c.globalAlpha*=clamp(opacity);
      c.drawImage(source,sx+offsetX,sy+offsetY,cutWidth,cutHeight,-width*.5,-height*.5,width,height);
      c.restore();
    }
    return stamp;
  }

  function paint(c,project,zoom,e,time,limit,reduced) {
    const style=artwork(e?.spell,e?.kind,e?.material);
    if(!ready()||!e||!style)return false;
    const {name,form,reach,lift,spread,material}=style;
    const life=Math.max(0,e.life);
    if(life===0||limit.left<=0)return true;
    const t=reduced?0:time;
    const q=e.persistent?0:clamp(e.q);
    const pulse=reduced?1:.92+Math.cos(t*5)*.08;
    const alpha=e.persistent?clamp(life*4)*pulse:Math.pow(1-q,.67);
    const r=clamp(e.r*reach,18,226);
    const heading=Number.isFinite(e.a)?e.a:0;
    const x=e.x,y=e.y;
    const point=(angle,dist,z)=>[x+Math.cos(angle)*dist,y+Math.sin(angle)*dist,z];
    const stamp=prepare(c,project,zoom,limit);

    if(e.kind==='aura'){
      stamp('ward',[x,y,4],r*2.04,0,alpha*.88,.92,null,auraColors[material]||0);
      return true;
    }
    if(e.kind==='projectile'){
      const missile=name==='daggers'||name==='arrow'||name==='ice'?name:materialArt[material];
      const center=point(heading,-r*.93,e.z);
      stamp(missile,center,r*3.25,heading,.84,projectileCuts[missile]?.22:.51,null,0,true);
      return true;
    }
    if(e.kind==='contact'||e.kind==='vfxHit'){
      stamp('embers',point(heading,2,19),r*(1.15+q*.38),heading,.91*alpha,.82);
      return true;
    }
    if(e.kind==='vfxCast'){
      if(form==='fan'||form==='rush'){
        stamp(name,point(heading,r*.33,20),r*(1.35+q*.42),heading,alpha*.85,.83);
      }else if(form!=='aura'){
        stamp(name,point(heading,8,22),r*(.64+q*.22),heading,alpha*.52,.83);
      }
      return true;
    }
    if(form==='orbit'){
      const turn=t*(material==='blood'?6.1:3.4);
      if(name==='void')stamp(name,[x,y,16],r*1.85,turn,alpha*.80,.87);
      const slices=name==='blood'?3:2;
      for(let i=0;i<slices;i++){
        const angle=turn+i*Math.PI*2/slices;
        stamp(name,point(angle,r*.56,15),r*1.03,angle+Math.PI*.5,alpha*.83);
      }
      return true;
    }
    if(form==='haze'){
      const count=limit.low?2:3;
      for(let i=0;i<count;i++){
        const angle=t*.37+i*Math.PI*2/count;
        stamp(name,point(angle,r*.36,4),r*1.28,angle*.33,alpha*.43,.73);
      }
      return true;
    }
    if(form==='shower'){
      const count=limit.low?4:7;
      for(let i=0;i<count;i++){
        const phase=(t*1.55+i*.36)%1;
        const angle=i*2.399;
        const dist=r*Math.sqrt((i+.24)/count)*.88;
        const h=5+(1-phase)*lift;
        stamp(name,point(angle,dist,h),r*.65,1.11+i%2*spread,alpha*.8,projectileCuts[name]?.22:.75,null,0,true);
        if(phase>.78)stamp('embers',point(angle,dist,3),r*.41,angle,alpha*.48,.52);
      }
      return true;
    }
    if(form==='beam'&&Number.isFinite(e.tx)&&Number.isFinite(e.ty)){
      const start=project([x,y,20]),end=project([e.tx,e.ty,20]);
      const angle=Math.atan2(end[1]-start[1],end[0]-start[0]);
      const distance=Math.hypot(end[0]-start[0],end[1]-start[1])/zoom;
      const frame=name==='lightning'&&framesReady()?Math.min(3,Math.floor(q*4)):null;
      stamp(name,[(x+e.tx)*.5,(y+e.ty)*.5,20],Math.max(38,distance*1.45),angle,alpha,.61,frame);
      return true;
    }
    if(form==='meteor'&&q<.50){
      const fall=1-q*2;
      const incoming=name==='fire'?'wing':name;
      stamp(incoming,[x-r*fall*.57,y-r*fall*.22,8+lift*fall],r*(1.12+fall*.2),.49,alpha,.93);
      return true;
    }
    if(form==='ward'){
      const count=limit.low?2:3;
      for(let i=0;i<count;i++){
        const offset=(i-(count-1)*.5)*r*.54;
        stamp(name,point(heading,offset,lift*.29),r*(.78+i*.09),
          name==='wing'?-Math.PI*.41:0,alpha*.72,.99);
      }
      return true;
    }
    const phase=form==='meteor'?clamp((q-.5)*2):q;
    const frame=frameRows[name]!==undefined&&framesReady()&&!e.persistent
      ?Math.min(3,Math.floor(phase*4)):null;
    const directional=['blade','fan','rush','wing','beam','fault'].includes(form);
    const facing=directional?heading:heading*.07;
    const distance=directional?r*(form==='blade'?.26+q*.14:.24):0;
    const z=form==='fault'?r*.22:form==='blade'?24:form==='crystal'?r*.31:name==='fire'?r*.23:14;
    if(name==='fire'||name==='earth'){
      stamp('embers',point(facing,distance,3),r*(1.40+phase*.66),facing,.57*alpha,.72);
    }
    stamp(name,point(facing,distance,z),r*(1.47+phase*.45),facing,alpha,form==='fault'?.83:1,frame);
    return true;
  }

  V.skillSprites841={canDraw:e=>ready()&&!!artwork(e?.spell,e?.kind,e?.material),paint};
})();
