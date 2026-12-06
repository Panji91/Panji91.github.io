'use strict';
(() => {
  const slots = new Set(['armor','helmet','boots']);
  const make = (game,item,size) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'wardrobe-item-art';canvas.width=canvas.height=size;
    canvas.setAttribute('aria-label',item.name+' 외형');
    PankiWardrobe.thumbnail(canvas,item,game.s.classId);
    return canvas;
  };
  const proto=ArtisanGame.prototype;
  const previousTargets=proto.inventoryDragTargets;
  proto.inventoryDragTargets=function(root=document.getElementById('dialogBody')){
    const result=previousTargets.call(this,root);
    [...root.querySelectorAll('.bag-slot')].forEach((element,i)=>{
      const item=this.s.bag[i];if(!item||!slots.has(item.slot))return;
      const icon=element.querySelector('span');if(!icon)return;
      icon.replaceChildren(make(this,item,52));icon.style.backgroundImage='none';icon.style.filter='none';
      element.classList.add('wardrobe-slot');
    });
    [...root.querySelectorAll('.gear-slot')].forEach((element,i)=>{
      const item=this.s.gear[RPGEquipment.slots[i]];if(!item||!slots.has(item.slot))return;
      element.querySelector('.wardrobe-item-art')?.remove();element.append(make(this,item,36));
      element.classList.add('wardrobe-slot');
      const label=element.querySelector('b');if(label)label.textContent=item.name;
    });
    return result;
  };
  const previousInspector=proto.openItemInspector;
  proto.openItemInspector=function(item,...args){
    const result=previousInspector.call(this,item,...args);
    if(this.panel==='inventory'&&item&&slots.has(item.slot)){
      const art=make(this,item,144);art.classList.add('inspector-weapon-art');document.getElementById('inspectBody').prepend(art);
    }
    return result;
  };
  const previousInventory=proto.openInventory;
  proto.openInventory=function(...args){
    const result=previousInventory.apply(this,args);
    if(this.panel==='inventory'){
      const note=this.el('p','notice wardrobe-note','방어구 종류별 전신 외형 · 투구 교체 · 장갑은 능력치만 반영 · 신발 모습은 방어구에 포함');
      const key=PankiWardrobe.bodyKey(this.s.gear,this.s.classId);
      if(['storm-hunt','ember-choir','horizon'].includes(key))note.textContent+=' · 3부위 세트 외형 적용 중';
      document.getElementById('dialogBody').append(note);
    }
    return result;
  };
  window.addEventListener('panki-wardrobe-ready',()=>{
    const game=window.game;if(game?.panel!=='inventory')return;
    const preview=document.querySelector('.equipment-preview');if(!preview)return;
    const c=preview.getContext('2d');c.clearRect(0,0,preview.width,preview.height);
    game.renderer.hero(c,{...game.world.player,x:preview.width/2,y:preview.height-12},game);
  });
})();
