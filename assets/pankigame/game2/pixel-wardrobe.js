'use strict';
(() => {
  const root = new URL('wardrobe/', document.currentScript.src);
  const jobs = ['warrior','mage','archer','rogue'];
  const rows = [1,2,0,2,1,4,3,4];
  const sets = ['iron-oath','star-archive','storm-hunt','night-pact','ancient-ward','ember-choir','horizon','abyss-promise'];
  const images = new Map(), bodies = new Map(), composites = new Map(), lastFrames = new WeakMap();
  const twoHanded = new Set(['greatsword','staff','bow','crossbow']);
  const windups = {sword:.35,axe:.5,hammer:.65,greatsword:.5,dagger:.25,claw:.3,staff:.45,wand:.3,bow:.35,crossbow:.4};
  const recoveries = {sword:.43,axe:.4,hammer:.3,greatsword:.55,dagger:.3,claw:.35,staff:.45,wand:.35,bow:.25,crossbow:.3};
  const canvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  function imageFor(key) {
    if (!images.has(key)) {
      const image = new Image();
      image.addEventListener('load',()=>window.dispatchEvent(new Event('panki-wardrobe-ready')));
      image.src = new URL(key+'.png',root).href;images.set(key,image);
    }
    return images.get(key);
  }
  function family(item) {
    const name = item?.name || '', material = item?.look?.material;
    if (/사슬|쇄자|체인|chain/i.test(name) || material === 'mail') return 'mail';
    if (/판금|흑철|흉갑|plate/i.test(name)) return 'plate';
    if (/가죽|leather/i.test(name)) return 'leather';
    if (/로브|천옷|직물|법의|robe|cloth/i.test(name)) return 'cloth';
    if (['cloth','arcane','runic','crystal'].includes(material)) return 'cloth';
    if (['leather','wood'].includes(material)) return 'leather';
    return item ? 'plate' : 'cloth';
  }
  function bodyKey(gear,job) {
    if (sets.includes(gear.armor?.setId)) return gear.armor.setId;
    // Sets without a chest piece gain their ensemble at the existing 3-piece tier.
    const counts = new Map();
    for (const item of Object.values(gear)) if (sets.includes(item?.setId)) {
      const pieces = counts.get(item.setId) || new Set();pieces.add(item.setPiece ?? item.slot);counts.set(item.setId,pieces);
    }
    const ensemble = [...counts].filter(([id,pieces]) => pieces.size >= 3 && ['storm-hunt','ember-choir','horizon'].includes(id))
      .sort((a,b)=>b[1].size-a[1].size)[0];
    if (ensemble) return ensemble[0];
    if (gear.armor?.rarity === 3) return 'legend-'+job;
    return job+'-'+family(gear.armor);
  }
  function headKey(helmet,job) {
    if (!helmet) return {file:'heads-base',index:0};
    const set = sets.indexOf(helmet.setId);
    if (set >= 0) return {file:'heads-sets',index:set};
    if (helmet.rarity === 3) return {file:'heads-base',index:5+Math.max(0,jobs.indexOf(job))};
    return {file:'heads-base',index:1+['cloth','leather','mail','plate'].indexOf(family(helmet))};
  }
  function phaseFor(action,type) {
    if (!action || !(action.duration>0)) return 0;
    const q = Math.max(0,Math.min(1,action.age/action.duration)), release = action.releaseRatio ?? .45;
    if (q<release) return q/release<(windups[type]??.4)?0:1;
    return (q-release)/Math.max(.01,1-release)<(recoveries[type]??.43)?2:3;
  }
  function angle(type,phase,row,grip,other,active,ready) {
    if (twoHanded.has(type) && !['bow','crossbow'].includes(type)) return Math.atan2(grip.y-other.y,grip.x-other.x);
    if (['bow','crossbow'].includes(type)) return row===0?.2:row>=3?-.2:0;
    if (!active || phase===0) return ready?(grip.x<80?Math.PI+.65:-.65):Math.PI/2;
    const heading = [Math.PI/2,0,.65,-Math.PI/2,-.65][row];
    const prep = grip.x<80?-2.15:-1.05;
    return [prep,prep-.65,heading,heading+.75][phase];
  }
  function warm(game) {
    if (!game.s?.gear) return;
    imageFor(bodyKey(game.s.gear,game.s.classId));
    imageFor(headKey(game.s.gear.helmet,game.s.classId).file);
  }
  function frame(game,actor,{moving=false,length=0,ready=false,direction}={}) {
    const gear = game.s.gear || {},job = jobs.includes(game.s.classId)?game.s.classId:'warrior';
    const action = actor.weaponAction;
    const hand = action?.hand || (gear.mainHand?.slot==='weapon'?'mainHand':'offHand');
    const type = action?.subtype || gear[hand]?.subtype || 'unarmed';
    const dual = gear.mainHand?.slot==='weapon' && gear.offHand?.slot==='weapon';
    const mode = dual?'dual':twoHanded.has(type)?'two':'single';
    const phase = phaseFor(action,type);
    const aim = action?.aim || {x:actor.faceX??1,y:actor.faceY??0};
    const sector = direction ?? (Math.round(Math.atan2(aim.y,aim.x)/(Math.PI/4))+8)%8;
    const row = rows[sector],flip = sector>=3&&sector<=5;
    let pose = moving?1+Math.floor(length/[16,15,17,18][jobs.indexOf(job)])%4:0;
    if (action) pose = mode==='two'?[0,8,9,10][phase]:dual&&hand==='offHand'?[0,5,11,7][phase]:[0,5,6,7][phase];
    const key = bodyKey(gear,job), head = headKey(gear.helmet,job);
    const image = imageFor(key),headImage = imageFor(head.file),definition = PankiWardrobeGuides[key];
    if (!image.complete || image.naturalWidth!==1920 || !headImage.complete || headImage.naturalWidth!==160 || !definition) return lastFrames.get(actor) || null;
    const index = row*12+pose,guide = definition.guides[index];
    const sourceKey = key+'/'+index;
    if (!bodies.has(sourceKey)) {
      if (bodies.size>=96) bodies.delete(bodies.keys().next().value);
      const body = canvas(160,128);body.getContext('2d').drawImage(image,pose*160,row*128,160,128,0,0,160,128);bodies.set(sourceKey,body);
    }
    // Armor and boots are painted in the full body. Gloves never alter its appearance.
    const signature = JSON.stringify([sourceKey,head.file,head.index,hand,phase,ready,
      Boolean(globalThis.PankiPixelCombat?.loaded()),['mainHand','offHand'].map(slot=>{
        const item=gear[slot];return item?[item.id,item.slot,item.subtype,item.name,item.look,item.rarity,item.setId]:null;
      })]);
    const mainGrip = type==='bow'?guide.off:guide.main;
    const mainAngle = angle(gear.mainHand?.subtype,phase,row,mainGrip,guide.off,hand==='mainHand',ready);
    const offAngle = angle(gear.offHand?.subtype,phase,row,guide.off,guide.main,hand==='offHand',ready);
    if (!composites.has(signature)) {
      const result = canvas(208,176),c = result.getContext('2d');c.imageSmoothingEnabled=false;c.translate(24,48);
      const body = bodies.get(sourceKey);
      const drawMain=()=>{if(gear.mainHand)PankiPixelGear.held(c,gear.mainHand,mainGrip.x,mainGrip.y,mainAngle,1);};
      const drawOff=()=>{if(gear.offHand)PankiPixelGear.held(c,gear.offHand,guide.off.x,guide.off.y,offAngle,1);};
      const rear = row>=3;
      if(rear)drawMain();
      if(rear||row===1)drawOff();
      // The body contains no old head: this replaces the head, rather than covering a hood.
      c.drawImage(headImage,row*32,head.index*32,32,32,guide.neck.x-16,guide.neck.y-28,32,32);
      c.drawImage(body,0,0);
      if(!rear)drawMain();
      if(!rear&&row!==1)drawOff();
      for(const grip of [guide.main,guide.off])c.drawImage(body,grip.x-2,grip.y-2,5,5,grip.x-2,grip.y-2,5,5);
      if(composites.size>=128)composites.delete(composites.keys().next().value);
      composites.set(signature,result);
    }
    const activeGrip = type==='bow'?guide.off:hand==='offHand'?guide.off:guide.main;
    const activeAngle = hand==='offHand'?offAngle:mainAngle;
    const reach = {bow:4,crossbow:28,staff:45,wand:22}[type]||0;
    const result = {canvas:composites.get(signature),width:208,height:176,left:104,foot:168,flip,direction:sector,
      profile:key,posePhase:pose,phase,mode,row,grips:guide,
      muzzle:{x:24+activeGrip.x+Math.cos(activeAngle)*reach,y:48+activeGrip.y+Math.sin(activeAngle)*reach}};
    lastFrames.set(actor,result);return result;
  }
  function thumbnail(target,item,job='warrior') {
    const head = item.slot==='helmet'?headKey(item,job):null;
    const key = head?head.file:bodyKey({armor:item},job),image=imageFor(key);
    const draw=()=>{
      if(!image.complete||!image.naturalWidth)return;
      const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);c.imageSmoothingEnabled=false;
      let x,y,w,h;
      if(head){x=0;y=head.index*32;w=h=32;}
      else {
        const guide=PankiWardrobeGuides[key]?.guides[0];if(!guide)return;
        x=guide.neck.x-23;y=guide.neck.y;w=46;h=30;
        if(item.slot==='boots'){x=guide.neck.x-23;y=105;w=46;h=18;}
      }
      const scale=Math.min(target.width*.94/w,target.height*.94/h);
      c.drawImage(image,x,y,w,h,Math.round((target.width-w*scale)/2),Math.round((target.height-h*scale)/2),Math.round(w*scale),Math.round(h*scale));
    };
    if(image.complete&&image.naturalWidth)draw();else image.addEventListener('load',draw,{once:true});
  }
  const previousHud = ArtisanGame.prototype.updateHud;
  ArtisanGame.prototype.updateHud=function(...args){warm(this);return previousHud.apply(this,args);};
  if(window.game)warm(window.game);
  globalThis.PankiWardrobe={frame,warm,thumbnail,bodyKey,headKey,family};
})();
