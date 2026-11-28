'use strict';
(()=>{const V=globalThis.Panki800;if(!V||!V.Software)return;
const root='/assets/pankigame/v820/textures/';
const images=new Map(),original=V.Software.prototype.texture;
for(const id of ['PavingStones147','PavingStones069','PavingStones143']){
 const img=new Image();img.onload=()=>images.set(id,img);img.src=root+id+'_1K-JPG_Color.jpg';
}
V.Software.prototype.texture=function(theme,mat){
 if(mat!==5)return original.call(this,theme,mat);
 const id=theme.ground==='#88724d'?'PavingStones069':theme.ground==='#9ba8aa'?'PavingStones143':'PavingStones147';
 const img=images.get(id);if(!img)return original.call(this,theme,mat);
 const key='external820'+id;if(!this.patterns.has(key)){const tile=document.createElement('canvas');tile.width=tile.height=512;const c=tile.getContext('2d');c.drawImage(img,0,0,512,512);if(theme.ground==='#9ba8aa'){c.fillStyle='rgba(185,205,216,.28)';c.fillRect(0,0,512,512)}this.patterns.set(key,this.ctx.createPattern(tile,'repeat'))}return this.patterns.get(key);
};
const badge=document.querySelector('.title-save');if(badge)badge.textContent='v8.20 · MATERIAL PREVIEW';
})();