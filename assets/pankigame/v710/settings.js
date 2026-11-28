'use strict';
(()=>{const G=globalThis.Panki710;if(!G||G.settings||typeof ArtisanGame==='undefined')return;G.settings=true;
 const label={auto:'자동',high:'고급',balanced:'균형',low:'저사양'},old=ArtisanGame.prototype.openVisualSettings;
 if(typeof old==='function')ArtisanGame.prototype.openVisualSettings=function(){old.apply(this,arguments);const box=document.getElementById('dialogBody');if(!box)return;const note=document.createElement('p');note.className='notice';note.textContent='v7.10 그래픽 · 자동 모드는 프레임 상태에 따라 추가 파티클과 명암 효과를 조절합니다. 전투·저장 데이터에는 영향을 주지 않습니다.';box.append(note);const button=this.button('그래픽 품질: '+label[G.mode],()=>{const modes=['auto','high','balanced','low'];G.setMode(modes[(modes.indexOf(G.mode)+1)%modes.length]);button.textContent='그래픽 품질: '+label[G.mode];});box.append(button);};
 const badge=document.querySelector('.title-save');if(badge)badge.textContent=badge.textContent.replace(/v\d+(?:\.\d+)*(?: PREVIEW)?/,'v7.10');
})();
