'use strict';
(() => {
  const V=Panki800;
  const $=id=>document.getElementById(id);
  const modes={auto:'자동',high:'고급',balanced:'균형',low:'저사양',classic:'기존 2D'};
  const previous=ArtisanGame.prototype.openVisualSettings;
  ArtisanGame.prototype.openVisualSettings=function(){
    previous.apply(this,arguments);
    const body=$('dialogBody');
    if(!body)return;
    const card=this.el('section','v830-quality');
    card.append(this.el('h2','','그래픽 품질'));
    const choices=this.el('div','v830-quality-choices');
    const choose=mode=>{
      V.setMode(mode);
      if(this.renderer.scene800){this.renderer.scene800.frames=0;this.renderer.scene800.scale=1;}
      this.cancelWeaponAction?.();
      this.buildSkillButtons();this.updateHud();
      this.openVisualSettings();
      $('v830-quality-'+mode)?.focus();
    };
    for(const [mode,name]of Object.entries(modes)){
      const b=this.button(name,()=>choose(mode));
      b.id='v830-quality-'+mode;b.setAttribute('aria-pressed',String(mode===V.mode));
      choices.append(b);
    }
    const current=V.failed?'기존 2D로 전환됨':V.stats?.renderer||'3D 준비 중';
    card.append(choices,this.el('p','','자동 모드는 프레임 속도에 맞춰 해상도를 조절합니다. 현재 렌더러 · '+current));
    body.append(card);
  };
  const g=window.game;
  document.documentElement.classList.add('panki-v830');
  document.title='잿빛의 서약 v8.30';
  const badge=document.querySelector('.title-save');
  if(badge)badge.textContent='4직업 독립 저장 · 자동 저장 · v8.30';
  const start=$('gameStart');
  if(start&&g){
    const original=start.onclick;
    start.onclick=function(event){
      const portrait=window.innerHeight>window.innerWidth;
      const touch=window.matchMedia?.('(pointer: coarse)').matches;
      if(portrait&&touch&&!document.fullscreenElement&&!document.webkitFullscreenElement){
        const app=$('app'),request=app?.requestFullscreen||app?.webkitRequestFullscreen;
        if(request){
          try{Promise.resolve(request.call(app)).then(()=>window.screen?.orientation?.lock?.('landscape')).catch(()=>{});}
          catch{}
        }
      }
      return original?.call(this,event);
    };
  }
})();
