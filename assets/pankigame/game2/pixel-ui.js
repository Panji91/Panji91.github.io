'use strict';

(() => {
  const root = document.documentElement;
  root.classList.add('panki-pixel');

  const size = 20;
  const steel = {shade:'#535564', middle:'#858795', edge:'#bdbcc0', light:'#e1d6c4'};
  const gold = {shade:'#714838', middle:'#ad7851', edge:'#d9a970', light:'#f0d1a0'};
  const wood = {shade:'#503635', middle:'#8a5540', edge:'#b88258', light:'#e3b982'};
  const red = {shade:'#692a36', middle:'#ac4143', edge:'#e47851', light:'#ffcf83'};
  const blue = {shade:'#343e60', middle:'#4a7293', edge:'#7aa7bd', light:'#d9ddd8'};
  const green = {shade:'#3a4f45', middle:'#5c7656', edge:'#a0a36f', light:'#e0d5a2'};
  const purple = {shade:'#473750', middle:'#735678', edge:'#aa85a4', light:'#e5c1d8'};

  function sprite(paint) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d', {willReadFrequently:true});
    const rect = (x,y,w,h,color) => {
      context.fillStyle = color;
      context.fillRect(x,y,w,h);
    };
    const poly = (points,color) => {
      context.beginPath();
      context.moveTo(...points[0]);
      for (const point of points.slice(1)) context.lineTo(...point);
      context.closePath();
      context.fillStyle = color;
      context.fill();
    };
    const line = (points,color) => {
      for (let i=1; i<points.length; i++) {
        let [x,y] = points[i-1];
        const [tx,ty] = points[i];
        const dx = Math.abs(tx-x), dy = -Math.abs(ty-y);
        const sx = x<tx?1:-1, sy = y<ty?1:-1;
        let error = dx+dy;
        for (;;) {
          rect(x,y,1,1,color);
          if (x===tx && y===ty) break;
          const d = 2*error;
          if (d>=dy) { error+=dy; x+=sx; }
          if (d<=dx) { error+=dx; y+=sy; }
        }
      }
    };
    paint({rect,poly,line});
    const data = context.getImageData(0,0,size,size);
    const pixels = data.data;
    const opaque = Uint8Array.from({length:size*size}, (_,i) => pixels[i*4+3]>=128?1:0);
    for (let y=0; y<size; y++) {
      for (let x=0; x<size; x++) {
        const index = y*size+x;
        const offset = index*4;
        if (opaque[index]) {
          pixels[offset+3] = 255;
        } else if ((x>0&&opaque[index-1]) || (x<size-1&&opaque[index+1]) ||
                   (y>0&&opaque[index-size]) || (y<size-1&&opaque[index+size])) {
          pixels.set([26,22,29,255],offset);
        } else {
          pixels[offset+3] = 0;
        }
      }
    }
    context.putImageData(data,0,0);
    return canvas;
  }

  function sword({poly,line,rect}, palette=steel, large=false) {
    const tip = large?18:17;
    poly([[6,12],[13,5],[tip,2],[tip,7],[9,15]],palette.middle);
    line([[8,12],[tip-1,3]],palette.light);
    line([[9,14],[tip-1,6]],palette.shade);
    line([[4,15],[9,10],[11,12]],gold.edge);
    line([[3,16],[6,13]],wood.middle);
    rect(2,16,2,2,gold.middle);
  }

  function bow({poly,line,rect}, crossbow=false) {
    line([[5,3],[10,3],[14,5],[16,8],[16,11],[14,14],[10,17],[5,17]],gold.middle);
    line([[6,3],[6,17]],steel.middle);
    line([[6,4],[10,4],[13,6],[15,8]],gold.edge);
    line([[6,15],[13,13],[15,11]],wood.shade);
    line([[4,10],[16,10]],wood.edge);
    poly([[14,8],[18,10],[14,12]],steel.edge);
    rect(4,9,3,2,steel.middle);
    if(crossbow) {
      line([[12,10],[4,17]],wood.middle);
      line([[11,10],[5,16]],gold.edge);
      rect(7,13,2,2,steel.shade);
    }
  }

  function staff({poly,line,rect}, palette=blue) {
    line([[4,18],[13,7]],wood.edge);
    line([[5,18],[14,7]],wood.shade);
    poly([[9,4],[12,2],[16,2],[18,5],[17,8],[14,10],[11,8]],gold.middle);
    poly([[12,4],[15,3],[17,5],[15,8],[12,7]],palette.edge);
    rect(14,4,2,2,palette.light);
    rect(12,6,2,2,palette.middle);
    line([[4,17],[6,17],[8,15]],gold.middle);
  }

  function shield({poly,line,rect}, palette=gold) {
    poly([[3,4],[10,2],[17,4],[16,12],[12,17],[10,18],[6,15],[4,12]],palette.edge);
    poly([[5,5],[10,4],[15,5],[14,11],[11,15],[10,16],[7,13],[6,10]],steel.shade);
    poly([[10,4],[15,5],[14,11],[11,15],[10,16]],steel.middle);
    line([[10,6],[10,14]],palette.edge);
    line([[7,9],[13,9]],palette.edge);
    rect(9,8,2,2,palette.light);
  }

  function gem({poly,rect,line}, palette=purple) {
    poly([[10,2],[16,6],[17,11],[13,17],[7,17],[3,11],[4,6]],palette.shade);
    poly([[10,3],[15,7],[15,11],[12,15],[8,15],[5,10],[6,7]],palette.middle);
    poly([[10,3],[15,7],[10,11],[5,10],[6,7]],palette.edge);
    line([[6,7],[11,4]],palette.light);
    rect(11,7,2,2,palette.light);
  }

  function potion({poly,line,rect}, palette=red) {
    rect(8,3,5,3,gold.middle);
    rect(7,6,7,2,steel.middle);
    poly([[8,7],[12,7],[12,9],[16,12],[16,15],[13,18],[7,18],[4,15],[4,12],[8,9]],palette.shade);
    poly([[8,10],[12,10],[15,13],[14,16],[12,17],[8,17],[6,15],[6,12]],palette.middle);
    line([[7,12],[7,14],[9,16]],palette.edge);
    rect(8,11,2,2,palette.light);
    rect(9,5,3,1,gold.edge);
  }

  const itemPainters = [
    b=>sword(b), b=>sword(b,steel,true),
    ({poly,line})=>{
      line([[4,17],[13,6]],wood.edge);
      line([[5,17],[14,6]],wood.shade);
      poly([[8,6],[10,3],[15,3],[17,6],[16,10],[12,11],[11,7]],steel.middle);
      line([[11,4],[15,4],[16,6],[15,9]],steel.light);
      line([[12,7],[13,10],[16,9]],steel.shade);
    },
    ({poly,line,rect})=>{
      line([[4,17],[12,6]],wood.edge);
      line([[5,18],[13,6]],wood.shade);
      poly([[9,6],[12,2],[17,6],[18,8],[15,12],[11,8]],steel.middle);
      poly([[12,2],[17,6],[16,8],[11,4]],steel.edge);
      line([[14,9],[16,6]],steel.light);
      rect(9,11,2,1,gold.edge);
    },
    ({poly,line,rect})=>{
      poly([[7,12],[14,4],[17,3],[16,7],[9,13]],steel.middle);
      line([[9,11],[16,4]],steel.light);
      line([[5,12],[8,15]],gold.edge);
      line([[4,17],[7,14]],wood.middle);
      rect(3,16,2,2,gold.middle);
    },
    ({poly,line,rect})=>{
      poly([[3,13],[6,11],[11,14],[10,17],[5,18],[3,16]],wood.middle);
      for(let i=0;i<3;i++) {
        line([[6+2*i,13+i],[10+2*i,9+i],[13+2*i,8+i],[15+2*i,4+i]],steel.edge);
      }
      rect(4,14,2,2,gold.middle);
    },
    b=>bow(b), b=>bow(b,true), b=>staff(b),
    ({line,rect,poly})=>{
      line([[4,16],[13,7]],purple.middle);
      line([[6,16],[15,7]],purple.edge);
      poly([[10,4],[14,2],[17,4],[17,7],[14,9],[11,7]],purple.edge);
      rect(14,4,2,2,purple.light);
      rect(4,15,3,2,gold.edge);
    },
    b=>shield(b),
    ({poly,line,rect})=>{
      poly([[4,7],[7,4],[9,6],[11,6],[13,4],[16,7],[17,10],[14,12],[14,16],[6,16],[6,12],[3,10]],steel.shade);
      poly([[4,7],[7,5],[9,7],[11,7],[13,5],[15,7],[14,10],[13,12],[12,14],[7,14],[6,12],[6,10]],steel.middle);
      line([[5,7],[7,6],[9,8],[12,8],[14,6]],steel.edge);
      line([[7,10],[10,12],[13,10]],steel.light);
      rect(8,14,4,2,gold.middle);
    },
    ({poly,line,rect})=>{
      poly([[4,7],[7,4],[12,3],[15,5],[16,8],[16,13],[13,16],[7,16],[4,12]],steel.shade);
      poly([[5,7],[8,5],[12,4],[14,6],[15,9],[8,9],[7,15],[5,12]],steel.middle);
      line([[6,7],[9,5],[12,5]],steel.edge);
      line([[7,9],[14,9]],steel.light);
      rect(12,10,4,2,'#211d24');
    },
    ({poly,line,rect})=>{
      poly([[4,6],[7,6],[7,4],[9,4],[9,8],[10,8],[10,5],[12,5],[12,8],[15,7],[16,10],[14,14],[13,16],[6,16],[6,13],[4,11]],wood.middle);
      line([[5,8],[8,8],[8,5]],wood.edge);
      line([[7,13],[13,13],[14,11]],gold.edge);
      rect(7,15,6,2,wood.shade);
    },
    ({poly,line,rect})=>{
      poly([[6,4],[11,4],[11,11],[13,13],[16,13],[17,15],[16,17],[5,17],[5,13]],wood.shade);
      poly([[7,5],[10,5],[10,12],[13,14],[16,14],[16,15],[6,15]],wood.middle);
      line([[7,6],[10,6]],gold.edge);
      line([[7,9],[10,9]],gold.middle);
      rect(7,16,9,1,steel.shade);
    },
    ({poly,line,rect})=>{
      poly([[7,5],[11,4],[15,6],[16,10],[14,14],[10,16],[6,14],[4,10]],gold.edge);
      poly([[8,7],[11,6],[13,8],[13,11],[11,13],[8,13],[6,10]],'#251d22');
      line([[5,9],[7,6],[11,5]],gold.light);
      line([[9,15],[13,13],[15,10]],gold.shade);
      rect(11,4,3,3,blue.edge);
      rect(12,4,1,1,blue.light);
    },
    ({poly,line,rect})=>{
      line([[4,5],[6,4],[8,5],[9,8],[10,10],[11,8],[12,5],[15,4],[16,5]],gold.edge);
      poly([[10,9],[14,12],[13,15],[10,18],[7,15],[6,12]],gold.middle);
      poly([[10,11],[12,13],[10,16],[8,13]],blue.edge);
      rect(10,12,1,1,blue.light);
    },
    b=>gem(b), b=>potion(b),
    ({poly,line,rect})=>{
      poly([[5,6],[8,3],[13,3],[16,6],[17,10],[15,14],[12,16],[7,16],[4,13],[3,9]],gold.shade);
      poly([[5,6],[8,4],[13,4],[16,7],[16,10],[13,13],[7,13],[4,10]],gold.middle);
      line([[5,7],[8,5],[13,5],[15,7]],gold.light);
      line([[5,11],[8,13],[13,13],[15,11]],gold.edge);
      rect(8,8,4,2,gold.edge);
      rect(9,7,2,4,gold.edge);
    }
  ];

  const items = itemPainters.map(sprite);

  function atlas(entries,columns) {
    const canvas = document.createElement('canvas');
    canvas.width = size*columns;
    canvas.height = size*Math.ceil(entries.length/columns);
    const context = canvas.getContext('2d');
    entries.forEach((entry,i)=>context.drawImage(entry,(i%columns)*size,Math.floor(i/columns)*size));
    return canvas;
  }

  const url = surface => 'url("'+surface.toDataURL()+'")';
  root.style.setProperty('--pixel-items',url(atlas(items.slice(0,16),4)));
  root.style.setProperty('--pixel-smallitems',url(atlas(items.slice(16),2)));

  const playerFlair = {warrior:red, mage:blue, archer:green, rogue:purple};
  const skillIcons = new Map();

  function skillIcon(kind,job) {
    const key = job+'-'+kind;
    if (skillIcons.has(key)) return skillIcons.get(key);
    const palette = playerFlair[job]||gold;
    const canvas = sprite(drawing => {
      const {poly,line,rect} = drawing;
      if (/spin|whirl|blood.?ring/i.test(kind)) {
        line([[3,10],[4,7],[7,5],[12,5],[16,7]],red.shade);
        line([[3,11],[4,14],[8,15],[13,14],[17,11],[17,8]],red.edge);
        line([[6,15],[10,16],[15,14]],red.middle);
        line([[8,14],[13,13],[16,11]],red.light);
        rect(9,7,2,4,steel.edge);
      } else if (/fire|flame|meteor|phoenix|explos|burn/i.test(kind)) {
        poly([[3,13],[6,10],[3,9],[10,7],[8,5],[14,5],[17,8],[17,12],[14,15],[8,15]],red.middle);
        poly([[8,12],[12,7],[15,8],[16,10],[14,13],[10,13]],red.edge);
        line([[12,9],[15,9],[14,11],[11,11]],red.light);
        rect(3,15,2,1,red.edge);
      } else if (/frost|ice|glacier|prism|hail/i.test(kind)) {
        gem(drawing,blue);
        line([[10,3],[10,15]],blue.light);
        line([[6,8],[14,8]],steel.edge);
      } else if (/spark|thunder|static|lightning|storm|chain/i.test(kind)) {
        poly([[11,2],[17,2],[12,8],[16,8],[6,18],[8,11],[4,11]],blue.middle);
        line([[13,3],[9,8],[13,9],[7,15]],blue.light);
      } else if (/guard|shield|ward|barrier|armor|defen/i.test(kind)) {
        shield(drawing,palette);
      } else if (/heal|rite|prayer|life|sacred|bless/i.test(kind)) {
        rect(8,4,4,12,palette.edge);
        rect(4,8,12,4,palette.edge);
        line([[4,8],[8,8],[8,4],[11,4]],palette.light);
        rect(3,5,2,2,gold.edge);
        rect(15,13,2,2,gold.edge);
      } else if (/rain|volley|triple|arrow|barrage/i.test(kind)) {
        for(let i=0;i<3;i++) {
          const x=3+i*4, y=3+(i%2)*3;
          line([[x,y],[x+4,y+7]],wood.edge);
          line([[x+2,y+5],[x+4,y+7],[x+5,y+5]],green.light);
        }
        line([[4,16],[14,16]],green.shade);
      } else if (/shadow|night|void|smoke|teleport|assassin|dash/i.test(kind)) {
        line([[3,13],[7,13],[11,10],[16,4]],purple.middle);
        line([[5,15],[10,14],[15,10],[17,6]],purple.edge);
        line([[8,13],[12,11],[16,6]],purple.light);
        rect(4,10,2,1,purple.edge);
      } else if (/poison|venom|toxic|acid|trap/i.test(kind)) {
        potion(drawing,green);
        rect(14,3,2,2,green.light);
        rect(16,7,2,2,green.edge);
      } else if (job==='archer') {
        bow(drawing);
      } else if (job==='mage') {
        staff(drawing,palette);
      } else {
        sword(drawing,palette);
      }
    });
    const image = url(canvas);
    skillIcons.set(key,image);
    return image;
  }

  function setIcon(element,background) {
    if(!element) return;
    Object.assign(element.style,{
      backgroundImage:background,
      backgroundSize:'contain',
      backgroundRepeat:'no-repeat',
      backgroundPosition:'center',
      color:'transparent'
    });
  }

  const proto = ArtisanGame.prototype;
  const build = proto.buildSkillButtons;
  proto.buildSkillButtons = function() {
    const result = build.apply(this,arguments);
    const slots = RPGSkillDeck.active(this);
    document.querySelectorAll('#skillBar .skill-icon').forEach((element,index)=>{
      const skill = this.cls.skills[slots[index]];
      if(skill) setIcon(element,skillIcon(skill.kind,this.s.classId));
    });
    return result;
  };

  setIcon(document.querySelector('#attackButton > span'),url(items[0]));
  setIcon(document.querySelector('#potionButton > span'),url(items[18]));
  const interact = sprite(({poly,line,rect})=>{
    poly([[4,7],[6,6],[7,8],[7,4],[9,3],[10,4],[10,7],[12,6],[13,8],[15,8],[16,10],[15,15],[12,17],[7,16],[6,13],[4,12]],gold.middle);
    line([[7,8],[7,4],[9,4],[9,9]],gold.light);
    line([[6,13],[9,15],[13,15],[15,12]],gold.shade);
    rect(11,8,1,2,gold.edge);
  });
  setIcon(document.querySelector('#interactButton > span'),url(interact));
  const bag = sprite(({poly,line,rect})=>{
    poly([[5,7],[7,6],[8,3],[12,3],[13,6],[16,8],[17,14],[15,17],[5,17],[3,14]],wood.shade);
    poly([[5,8],[8,7],[12,7],[15,9],[15,14],[13,16],[6,16],[5,14]],wood.middle);
    line([[6,8],[8,7],[12,7],[14,8]],gold.edge);
    rect(8,11,4,3,gold.middle);
    rect(9,12,2,1,gold.light);
  });
  setIcon(document.querySelector('#bagButton > span'),url(bag));
  if (window.game) window.game.buildSkillButtons();

  const portraits = new Image();
  portraits.addEventListener('load',()=>{
    const canvas = document.createElement('canvas');
    canvas.width = 152;
    canvas.height = 114;
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(portraits,0,0,canvas.width,canvas.height);
    const image = ctx.getImageData(0,0,canvas.width,canvas.height);
    for(let i=0;i<image.data.length;i+=4) {
      const luma = image.data[i]*.25+image.data[i+1]*.60+image.data[i+2]*.15;
      const step = Math.round(luma/12)*12-luma;
      for(let channel=0;channel<3;channel++) {
        image.data[i+channel] = luma+step+(image.data[i+channel]-luma)*.72;
      }
    }
    ctx.putImageData(image,0,0);
    root.style.setProperty('--pixel-portraits',url(canvas));
  });
  portraits.src = '/assets/pankigame/v833/portraits.webp';
})();
