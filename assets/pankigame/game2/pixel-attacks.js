'use strict';
(() => {
  const root=new URL('.',document.currentScript.src);
  const sheets={};
  const cache=new Map();
  for(const name of ['warrior','ranged','paired','guarded']){
    const image=new Image();image.src=new URL(name+'-attacks.png',root).href;sheets[name]=image;
  }
  const profiles={sword:['warrior',0],axe:['warrior',1],hammer:['warrior',2],greatsword:['warrior',3],
    staff:['ranged',0],wand:['ranged',1],bow:['ranged',2],crossbow:['ranged',3],dagger:['paired',0],claw:['paired',1]};
  function frame(g,actor){
    const action=actor.weaponAction;
    if(!action || !['basic','cast','skill'].includes(action.kind) || !(action.duration>0))return null;
    const gear=g.s.gear || {};
    const type=action.subtype || gear.mainHand?.subtype;
    let profile=profiles[type];
    if(!profile)return null;
    const dual=gear.mainHand?.slot==='weapon' && gear.offHand?.slot==='weapon';
    const shield=gear.offHand?.slot==='shield';
    const pairedDefault=dual && ['sword','dagger'].includes(type) && gear.mainHand.subtype===gear.offHand.subtype;
    const guardedDefault=shield && ['sword','wand','crossbow','dagger'].includes(type);
    if(pairedDefault)profile=g.s.classId==='rogue'?['guarded',3]:['paired',2];
    else if(guardedDefault)profile={warrior:['paired',3],mage:['guarded',0],archer:['guarded',1],rogue:['guarded',2]}[g.s.classId] || profile;
    const [name,row]=profile,image=sheets[name];
    if(image.naturalWidth!==480||image.naturalHeight!==384)return null;
    const release=action.releaseRatio ?? .45;
    const progress=Math.max(0,Math.min(1,action.age/action.duration));
    const phase=progress<release ? (progress/release<.43?0:1) : ((progress-release)/Math.max(.01,1-release)<.43?2:3);
    const extra = dual && !pairedDefault ? gear[action.hand==='offHand'?'mainHand':'offHand'] : shield && !guardedDefault ? gear.offHand : null;
    const key=name+'/'+row+'/'+phase+'/'+Boolean(globalThis.PankiPixelCombat?.loaded())+'/'+(extra ? JSON.stringify([extra.id,extra.subtype,extra.look,extra.rarity]) : '');
    if(!cache.has(key)){
      const canvas=document.createElement('canvas');canvas.width=120;canvas.height=96;
      canvas.getContext('2d').drawImage(image,phase*120,row*96,120,96,0,0,120,96);
      if(extra){
        const point=[[76,53],[78,56],[57,59],[66,60]][phase];
        globalThis.PankiPixelGear?.held(canvas.getContext('2d'),extra,point[0],point[1],phase===1?-1.4:.8,.9);
      }
      if(cache.size>=192)cache.delete(cache.keys().next().value);
      cache.set(key,canvas);
    }
    return {canvas:cache.get(key),width:120,height:96,foot:90,left:60,reverse:false,profile:name+'/'+row,phase};
  }
  globalThis.PankiPixelAttacks={frame};
})();
