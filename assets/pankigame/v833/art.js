'use strict';
(() => {
  const V=Panki800,root='/assets/pankigame/v833/';
  const heroes=['warrior','mage','archer','rogue'];
  const roles=['shop','healer','blacksmith','gambler','runemaster','keeper','quest','riftkeeper'];
  const itemCells=['sword','greatsword','axe','hammer','dagger','claw','bow','crossbow','staff','wand',
    'shield','armor','helmet','gloves','boots','ring'];
  const extraCells=['necklace','charm','potion','gold'];
  const effects=new Image();
  if(!globalThis.Game2Boot)effects.src=root+'effects.webp';

  function styleCell(element,file,index,cols,rows) {
    element.style.backgroundImage='url("'+root+file+'.webp")';
    element.style.backgroundSize=cols*100+'% '+rows*100+'%';
    element.style.backgroundPosition=(index%cols)*100/(cols-1)+'% '+Math.floor(index/cols)*100/(rows-1)+'%';
    element.style.backgroundRepeat='no-repeat';
  }
  function tile(g,file,index,cols,rows,style='') {
    const element=g.el('span','v833-tile '+style);
    element.setAttribute('aria-hidden','true');
    styleCell(element,file,index,cols,rows);
    return element;
  }
  function itemTile(g,it,style='') {
    const key=it.slot==='weapon'?it.subtype:it.slot?.startsWith('ring')?'ring':it.slot;
    const i=itemCells.indexOf(key);
    if(i>=0)return tile(g,'items',i,4,4,style);
    const extra=extraCells.indexOf(key);
    if(extra>=0)return tile(g,'smallitems',extra,2,2,style);
    return null;
  }
  const proto=ArtisanGame.prototype, original={
    annotate:ArtisanGame.prototype.annotateItem, detail:ArtisanGame.prototype.showItem,
    portrait:ArtisanGame.prototype.characterPortrait, hud:ArtisanGame.prototype.updateHud,
    dialogue:ArtisanGame.prototype.renderDialogue
  };
  if(original.annotate){
    proto.annotateItem=function(element,item,source){
      original.annotate.call(this,element,item,source);
      if(element.querySelector('.v833-item'))return;
      const art=itemTile(this,item,'v833-item');
      if(!art)return;
      const handle=element.querySelector('.drag-handle');
      if(handle){handle.classList.add('v833-art-handle');handle.prepend(art);}
      else if(element.classList.contains('bag-slot')){
        element.querySelector('span')?.classList.add('v833-old-icon');
        element.prepend(art);
      }else element.prepend(art);
    };
  }
  proto.showItem=function(container,it){
    original.detail.call(this,container,it);
    const art=itemTile(this,it,'v833-item v833-item-large');
    if(art)container.prepend(art);
  };
  proto.characterPortrait=function(card,id){
    const index=heroes.indexOf(id);
    if(index<0)return original.portrait.call(this,card,id);
    card.prepend(tile(this,'portraits',index,4,3,'class-portrait-art v833-class'));
  };
  proto.updateHud=function(){
    const result=original.hud.apply(this,arguments),index=heroes.indexOf(this.s.classId),portrait=document.getElementById('portrait');
    if(portrait&&index>=0) styleCell(portrait,'portraits',index,4,3);
    return result;
  };
  function npcPortrait(g,role,parent=document.getElementById('dialogBody')) {
    const index=roles.indexOf(role);
    if(index>=0&&parent&&!parent.querySelector('.v833-speaker')) {
      parent.prepend(tile(g,'portraits',index+4,4,3,'v833-speaker'));
    }
  }
  if(original.dialogue)proto.renderDialogue=function(){
    original.dialogue.call(this);
    const session=this.dialogueSession,speaker=session?.pages[session.index]?.speaker;
    const parent=document.querySelector('.dialogue-scene');
    if(!parent||!speaker)return;
    if(speaker==='판기'){
      const index=heroes.indexOf(this.s.classId);
      if(index>=0)parent.prepend(tile(this,'portraits',index,4,3,'v833-speaker'));
    }else{
      const role=Object.entries({로웬:'shop',브람:'blacksmith',오린:'quest',이아:'healer',라스:'gambler',
        엘라:'keeper',세린:'runemaster',카엘:'riftkeeper'}).find(([name])=>speaker.includes(name))?.[1];
      if(role)npcPortrait(this,role,parent);
    }
  };
  for(const [method,npc] of Object.entries({openShop:'shop',openForge:'blacksmith',openGamble:'gambler',
    openRunes:'runemaster',openPetKeeper:'keeper',openRifts:'riftkeeper'})){
    const previous=proto[method];
    if(!previous)continue;
    proto[method]=function(...args){
      const result=previous.apply(this,args);
      if(this.town&&this.panel)npcPortrait(this,npc);
      return result;
    };
  }

  const groups=[
    [1,/fire|flame|meteor|phoenix|explos|burn/i],
    [2,/ice|frost|blizzard|glacier/i],
    [3,/lightning|thunder|storm|chainlight/i],
    [4,/poison|toxic|venom/i],
    [5,/blood|vampir|life.?steal/i],
    [6,/heal|guard|ward|bless/i],
    [7,/shadow|night|gravity|void/i]
  ];
  const area=new Set(['nova','vfxBurst','livingBurst','vfxHit','heal','meteor','livingBreath','enemyStrike','arrival']);
  function effectCell(f){
    if(f.kind==='slash'||f.kind==='vfxSlash')return 0;
    if(!area.has(f.kind))return -1;
    if(f.kind==='heal')return 6;
    const spell=f.spell||f.signature||f.skill||f.kind;
    return groups.find(([,pattern])=>pattern.test(spell))?.[0]??8;
  }
  V.drawPaintedEffects833=(scene,world,g)=>{
    if(!effects.complete||!effects.naturalWidth||!scene.ctx)return;
    const c=scene.ctx,w=effects.naturalWidth/3,h=effects.naturalHeight/3;
    let budget=V.mode==='low'?5:12;
    for(let i=(world.fx?.length||0)-1;i>=0&&budget>0;i--){
      const f=world.fx[i],cell=effectCell(f);
      if(cell<0||!scene.near(f,120)||f.life<=0)continue;
      budget--;
      const q=V.clamp(1-f.life/(f.maxLife||1),0,1);
      const reduced=!!g.reducedMotion;
      const r=V.clamp(f.radius||54,28,133)*scene.r.zoom;
      const size=r*(reduced?1.13:1.13+q*.68),[x,y]=scene.pos(f.x,f.y,6);
      const theta=Number.isFinite(f.angle)?f.angle:0;
      c.save();
      c.globalAlpha=(reduced?.56:.92)*Math.pow(1-q,.9)*Math.min(1,.43+q*6);
      c.translate(x,y);
      if(cell===0)c.rotate(theta-.14);
      c.drawImage(effects,(cell%3)*w,Math.floor(cell/3)*h,w,h,-size*.5,-size*(cell===0?.50:.73),size,size);
      c.restore();
    }
  };
  V.version='8.33';
  document.title='잿빛의 서약 v8.33';
  const badge=document.querySelector('.title-save');
  if(badge)badge.textContent='전 지역 3D 그래픽 업데이트 · v8.33';
})();
