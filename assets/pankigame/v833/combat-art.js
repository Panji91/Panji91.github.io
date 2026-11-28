'use strict';
(() => {
  const V=Panki800;
  const profiles={
    forest:{color:'#c9a66a',weapon:'greatsword',wind:[14,-8,69],contact:[4,36,37],follow:[-13,25,26],stages:[.51,-.45,-.58],span:1.64},
    desert:{color:'#e0b36a',weapon:'axe',wind:[24,-8,58],contact:[-10,30,51],follow:[-24,10,39],stages:[.56,-.64,-.72],span:2.15},
    snow:{color:'#a8d7df',weapon:'staff',wind:[13,2,68],contact:[11,24,61],follow:[10,19,43],stages:[.20,-.16,-.11],span:1.20},
    coast:{color:'#83c0b5',weapon:'greatsword',wind:[16,-15,37],contact:[3,38,47],follow:[6,26,37],stages:[.26,-.15,-.08],span:.95},
    inferno:{color:'#dc8468',weapon:'hammer',wind:[14,-5,71],contact:[12,28,28],follow:[11,20,28],stages:[.19,-.23,-.17],span:2.45}
  };
  const accentColors=['#77a690','#9dbb78','#77b9b7','#b1a8db','#a9c980'];
  const family=item=>{
    const value=String(item?.setId||item?.setKey||item?.setName||item?.set||'set');
    let index=0;
    for(const char of value)index=(index*31+char.charCodeAt(0))>>>0;
    return accentColors[index%accentColors.length];
  };
  V.equipmentSkin833=item=>{
    if(!item||item.rarity<3)return null;
    if(item.rarity===4)return {kind:'set',metal:'#546857',edge:family(item),light:'#a7c8a3'};
    if(item.rarity===3)return {kind:'legendary',metal:'#897258',edge:'#d0a467',light:'#ecc588'};
    return null;
  };
  const smooth=n=>{const t=V.clamp(n,0,1);return t*t*(3-2*t);};
  const blend=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  function phase(action){
    const duration=Number.isFinite(action.duration)&&action.duration>0?action.duration:.5;
    const release=V.clamp(Number.isFinite(action.releaseRatio)?action.releaseRatio:.45,.08,.90);
    const raw=V.clamp((Number.isFinite(action.age)?action.age:0)/duration,0,1);
    return {release,progress:action.fired?Math.max(raw,release):Math.min(raw,release)};
  }
  V.bossStyle833=biome=>profiles[biome]||profiles.forest;
  V.bossPose833=(biome,action)=>{
    const style=V.bossStyle833(biome), rest=style.weapon==='staff'?[19,4,31]:style.weapon==='greatsword'?[8,9,38]:[19,4,31];
    const {release,progress}=phase(action);
    const anticipation=release*(biome==='inferno'?.64:.52), followTime=release+(1-release)*.31;
    const steps=[0,anticipation,release,followTime,1];
    const i=progress<anticipation?0:progress<release?1:progress<followTime?2:3;
    const t=smooth((progress-steps[i])/(steps[i+1]-steps[i]));
    const sample=a=>blend(a[i],a[i+1],t);
    const main=sample([rest,style.wind,style.contact,style.follow,rest]);
    const bound=['greatsword','staff'].includes(style.weapon);
    const off=bound?main.map((v,k)=>v+(style.weapon==='staff'?[-7,-7,-16]:[-6,-7,-7])[k])
      :sample([[-19,4,31],[-16,0,53],[-15,21,38],[-18,12,34],[-19,4,31]]);
    const heft=biome==='inferno'?9:biome==='snow'?3:6;
    const [turn,lean,tilt,brace]=sample([[0,0,0,0],[style.stages[0],-3,-.17,.61],
      [style.stages[1],heft,.24,1],[style.stages[2],heft*.62,.10,.65],[0,0,0,0]]);
    const meleeAxis=sample([[.25,.45,.65],[.72,-.35,.67],[-.26,.93,biome==='inferno'?-.66:.14],[-.8,.40,-.19],[.25,.45,.65]]);
    return {hands:{1:main,'-1':off},turn,lean,tilt,brace,meleeAxis,type:style.weapon,active:1};
  };
  V.bossCue833=(m,e,options)=>{
    const action=options.action;
    if(!action||action.fired)return;
    const biome=options.biome,style=V.bossStyle833(biome);
    const {release,progress}=phase(action);
    const q=smooth(progress/release);
    if(q<.09)return;
    const r=(24+q*18)*options.scale;
    const center=options.face+Math.PI/2;
    if(biome==='snow'){
      for(let i=0;i<5;i++){
        const a=center+i*V.TAU/5;
        m.ring(e.x,e.y,3,r,2,style.color,3,a-.24,a+.24,4,.75);
        const x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r*.75;
        m.frustum(x,y,3,1.5+q,0,10+12*q,style.color,3,4);
      }
      return;
    }
    const color=V.tint(style.color,.62+q*.38);
    m.ring(e.x,e.y,3,r,2.5,color,3,center-style.span/2,center+style.span/2,15,.83);
    if(biome==='inferno'||biome==='desert'){
      m.ring(e.x,e.y,3,r+12,1.8,color,3,center-style.span/2,center+style.span/2,15,.83);
    }
  };
})();
