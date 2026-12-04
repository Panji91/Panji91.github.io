'use strict';
(() => {
  const groundAsset = new Image();
  const sceneryAtlas = new Image();
  sceneryAtlas.src = new URL('scenery.png', document.currentScript.src).href;
  const sceneryCells = new Map();
  const cellWidth = 88, cellHeight = 80, cellFoot = 75;

  function atlasProp(theme, kind, variant) {
    if (!sceneryAtlas.naturalWidth) return null;
    const act = theme.act;
    const palette = {
      house: act === 2 ? 11 : 8 + variant % 3,
      pine: act === 2 ? 2 : act === 4 ? 3 : variant % 2,
      stone: [4, 5, 4, 6, 7][act] ?? 4,
      relic: theme.dungeon ? (variant % 2 ? 12 : 15) : 12,
      barrel: 14,
      spike: theme.biome === 'starfall' ? 13 : act === 4 ? 3 : act === 1 ? 5 : 6
    };
    const index = palette[kind];
    if (index === undefined) return null;
    if (sceneryCells.has(index)) return sceneryCells.get(index);
    const region = makeCanvas(cellWidth, cellHeight);
    const context = region.getContext('2d', {willReadFrequently: true});
    context.drawImage(sceneryAtlas, index % 4 * cellWidth, Math.floor(index / 4) * cellHeight,
      cellWidth, cellHeight, 0, 0, cellWidth, cellHeight);
    const rgba = context.getImageData(0,0,cellWidth,cellHeight).data;
    let left=cellWidth, right=-1, top=cellHeight, bottom=-1;
    for(let y=0;y<cellHeight;y++) for(let x=0;x<cellWidth;x++){
      if(rgba[(y*cellWidth+x)*4+3]<140) continue;
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    if (left>right || top>bottom) return null;
    const cropped = makeCanvas(right-left+1,bottom-top+1);
    cropped.getContext('2d').drawImage(region,-left,-top);
    const value = {canvas:cropped, anchor:Math.min(1,(cellFoot-top)/cropped.height)};
    sceneryCells.set(index,value);
    return value;
  }
  groundAsset.src = new URL('pixel-ground.png', document.currentScript.src).href;

  const PALETTES = {
    woodland: {soil:'#38363a', shade:'#242830', tint:'#565248', moss:['#353a2e','#474936','#595742'], stone:['#27252a','#39383b','#4e4b46','#666256'], roofs:['#30252a','#514047','#66524e','#816b5e'], walls:['#2c2526','#4b423c','#695b4b']},
    desert: {soil:'#493a32', shade:'#3c2927', tint:'#9b6e48', moss:['#553f31','#685039','#775b3c'], stone:['#31272b','#4b3734','#694c3c','#86644b'], roofs:['#3f2d30','#5e3e36','#83533d','#9b7354'], walls:['#382a2a','#5d4136','#816247']},
    snow: {soil:'#454e59', shade:'#292e3d', tint:'#9baeba', moss:['#4b5964','#62717c','#84919b'], stone:['#252d3d','#3d4959','#566879','#9dadb1'], roofs:['#293443','#435465','#64798a','#9fadb5'], walls:['#303847','#475160','#687176']},
    coast: {soil:'#344048', shade:'#242e37', tint:'#5b7168', moss:['#303b39','#435451','#5d6655'], stone:['#202932','#344047','#4e5c58','#69766c'], roofs:['#253039','#3c5157','#536869','#708178'], walls:['#282f32','#414b4a','#665f51']},
    inferno: {soil:'#392c34', shade:'#271e29', tint:'#70473e', moss:['#352832','#51363c','#654742'], stone:['#271e29','#433039','#604048','#785958'], roofs:['#31242d','#543035','#724449','#886259'], walls:['#30232b','#45303a','#62434a']},
    crypt: {soil:'#393642', shade:'#232231', tint:'#6d6674', moss:['#332d3e','#454052','#5a505c'], stone:['#252430','#383844','#52505c','#686271'], roofs:['#292530','#443944','#544650','#736373'], walls:['#282533','#423a4a','#5d5362']},
    astral: {soil:'#333043', shade:'#222033', tint:'#645380', moss:['#302844','#45365b','#62517b'], stone:['#211d30','#352e46','#4c3d63','#796690'], roofs:['#282034','#44354e','#625175','#826b96'], walls:['#292637','#4c3e58','#675777']}
  };
  const regions = ['woodland', 'desert', 'snow', 'coast', 'inferno'];
  const dungeonBiomes = new Set(['crypt','cave','temple','throne','sanctuary','bastion']);
  const layouts = new WeakMap();
  const floors = new WeakMap();
  const floorTextures = new Map();
  const propTextures = new Map();
  const raster = .25;

  function makeCanvas(w,h) {
    const canvas = document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    return canvas;
  }

  function random(seed) {
    let state = seed | 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) | 0;
      return (state >>> 0) / 4294967296;
    };
  }

  function polygon(ctx, points, fill) {
    ctx.fillStyle=fill;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fill();
  }

  function rect(ctx,x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }

  function line(ctx,points,color,width=1) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }

  function tile(key, mode, ready) {
    const id = key + ':' + mode + ':' + ready;
    const stored = floorTextures.get(id);
    if(stored) return stored;
    const p = PALETTES[key];
    const canvas = makeCanvas(246, 150);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    rect(c,0,0,246,150,p.soil);
    const rng = random(7547 + mode.length*941);
    if(ready) for(let y=0;y<150;y+=75) for(let x=0;x<246;x+=123){
      c.drawImage(groundAsset,x,y,123,75);
    }
    if(!ready || key!=='woodland'){
      c.globalAlpha=ready ? ({
        desert:.33,snow:.38,coast:.24,inferno:.20,crypt:.18,astral:.26
      }[key] ?? .18) : .6;
      rect(c,0,0,246,150,p.tint);
      c.globalAlpha=1;
    }

    if(mode==='masonry'){
      for(let y=-1;y<150;y+=10){
        for(let x=-20+(Math.floor(y/10)%2)*10;x<246;x+=20){
          const ly=y+Math.round(rng()*2);
          const lx=x+Math.round(rng()*2);
          const w=15+Math.round(rng()*3);
          const h=6+Math.round(rng()*2);
          c.globalAlpha=.42+rng()*.23;
          polygon(c,[[lx+2,ly],[lx+w-3,ly],[lx+w,ly+2],[lx+w,ly+h-1],[lx+w-3,ly+h],
            [lx+1,ly+h],[lx,ly+2]],p.stone[1+(rng()>.66?1:0)]);
          rect(c,lx+2,ly+1,w-6,1,p.stone[2]);
          rect(c,lx+2,ly+h-1,w-5,1,p.stone[0]);
        }
      }
      c.globalAlpha=1;
    }

    if(mode==='water'){
      c.globalAlpha=.89;
      rect(c,0,0,246,150,p.shade);
      c.globalAlpha=.21;
      for(let i=0;i<160;i++){
        const x=Math.floor(rng()*246), y=Math.floor(rng()*150);
        rect(c,x,y,5+Math.ceil(rng()*18),1,p.stone[(i%3)+1]);
      }
      c.globalAlpha=1;
    }

    if(mode==='snow'){
      c.globalAlpha=.75;
      for(let i=0;i<70;i++){
        const x=Math.floor(rng()*246),y=Math.floor(rng()*150);
        const r=4+Math.floor(rng()*14);
        polygon(c,[[x-r,y],[x-4,y-4],[x+3,y-5],[x+r,y-1],[x+r-2,y+3],[x-5,y+5]],p.moss[i%3]);
      }
      c.globalAlpha=1;
    }

    if(mode==='lava'){
      for(let i=0;i<43;i++){
        const x=Math.floor(rng()*246),y=Math.floor(rng()*150);
        const points=[[x-6,y-5],[x-3,y-1],[x+3,y],[x+4,y+4],[x+11,y+6]];
        line(c,points,'#412d36',3);
        line(c,points,i%3===0?'#90614b':'#684242');
      }
    }

    if(mode==='astral'){
      for(let i=0;i<120;i++){
        const x=Math.floor(rng()*246),y=Math.floor(rng()*150);
        rect(c,x,y,1,1,p.moss[i%3]);
        if(i%9===0) rect(c,x-2,y,5,1,p.stone[2]);
      }
    }

    floorTextures.set(id,canvas);
    return canvas;
  }

  function worldTheme(g) {
    const map=g.world.map || {};
    const biome=map.biome || '';
    const act=map.act ?? g.s.act ?? 0;
    const town=map.kind==='town' || g.s.zone===0;
    const dungeon=(dungeonBiomes.has(biome) || ['boss','hidden'].includes(map.kind)) && !town;
    const key=biome==='starfall' ? 'astral' : dungeon && act===0 ? 'crypt' : regions[act] || 'woodland';
    const mode=town || ['crypt','temple','throne','sanctuary','ruins','fort','bastion'].includes(biome) ? 'masonry'
      : biome==='starfall' ? 'astral'
        : act===2 || biome==='ice' ? 'snow'
          : biome==='lava' ? 'lava' : 'natural';
    return {key, biome, mode, town, dungeon, act};
  }

  function trace(c,points) {
    c.beginPath();
    c.moveTo(Math.round(points[0].x*raster),Math.round(points[0].y*raster));
    for(const p of points.slice(1)) c.lineTo(Math.round(p.x*raster),Math.round(p.y*raster));
    c.closePath();
  }

  function terrainImage(g) {
    const w=g.world;
    const ready=groundAsset.complete && groundAsset.naturalWidth>0;
    const stored=floors.get(w);
    if(stored && stored.ready===ready) return stored.canvas;
    const theme=worldTheme(g);
    const p=PALETTES[theme.key];
    const canvas=makeCanvas(Math.max(1,Math.round(w.w*raster)),Math.max(1,Math.round(w.h*raster)));
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    const outside=c.createPattern(tile(theme.key, 'natural', ready),'repeat');
    const inside=c.createPattern(tile(theme.key, theme.mode, ready),'repeat');
    const area=w.paintedFloor || [{x:42,y:105},{x:w.w-42,y:105},{x:w.w-42,y:w.h-42},{x:42,y:w.h-42}];
    c.fillStyle=outside;
    c.fillRect(0,0,canvas.width,canvas.height);
    rect(c,0,0,canvas.width,canvas.height,'rgba(12, 12, 19, .56)');
    if(area.length>2){
      trace(c,area);
      c.fillStyle=inside;
      c.fill();
      c.strokeStyle='rgba(28, 25, 34, .44)';
      c.lineWidth=10;
      c.stroke();
    }
    c.save();
    if(area.length>2){trace(c,area);c.clip();}
    const authored=w.paintedScene?.lanes || [];
    const lanes=authored.length ? authored : typeof RPGMapRegistration !== 'undefined' && w.map ? [RPGMapRegistration.route(w.map)] : [];
    for(const lane of lanes){
      if(lane.length<2) continue;
      const points=lane.map(({x,y})=>[Math.round(x*raster),Math.round(y*raster)]);
      c.lineCap='round';
      c.lineJoin='round';
      c.globalAlpha=theme.town ? .16 : .11;
      line(c,points,p.stone[2],theme.town?38:48);
      c.globalAlpha=theme.town ? .11 : .075;
      line(c,points,p.stone[3],theme.town?21:30);
    }
    c.globalAlpha=1;
    const wet=['harbor','coast','oasis','marsh'].includes(theme.biome);
    const rng=random(3437 + (w.map?.id ?? g.s.zone ?? 0)*5729 + theme.act*1571);
    for(const [index, poly] of (w.paintedSolids || []).entries()){
      if(poly.length<3) continue;
      const extent=bounds(poly);
      trace(c,poly);
      c.fillStyle=theme.town?'rgba(14, 17, 25, .045)':'rgba(14, 17, 25, .13)';
      if(wet && !theme.town && extent.width>300 && extent.height>260 && index%3===1){
        c.fillStyle=c.createPattern(tile(theme.key,'water',ready),'repeat');
        c.strokeStyle=p.stone[2];
        c.lineWidth=2;
        c.stroke();
      }
      c.fill();
    }
    // Clumps of low vegetation break up repeated motifs without a regular grid.
    for(let i=0;i<Math.floor(canvas.width*canvas.height/880);i++){
      const x=Math.floor(rng()*canvas.width), y=Math.floor(rng()*canvas.height);
      const count=2+Math.floor(rng()*5);
      c.globalAlpha=.22+rng()*.22;
      for(let j=0;j<count;j++){
        const dx=Math.floor(rng()*10)-5,dy=Math.floor(rng()*7)-3;
        const color=theme.mode==='masonry' && j%3===0?p.stone[2]:p.moss[j%3];
        rect(c,x+dx,y+dy,1+Math.floor(rng()*4),1+Math.floor(rng()*2),color);
      }
    }
    c.restore();
    floors.set(w,{ready,canvas});
    return canvas;
  }

  function drawGround(ctx,g,view) {
    const w=g.world;
    rect(ctx,0,0,view.width,view.height,'#15151c');
    if(!w?.w || !w.h) return;
    const art=terrainImage(g);
    const [x,y]=view.point(0,0);
    const [endX,endY]=view.point(w.w,w.h);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(art,Math.round(x),Math.round(y),Math.max(1,Math.round(endX)-Math.round(x)),Math.max(1,Math.round(endY)-Math.round(y)));
  }

  function bounds(poly) {
    const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    return {l,r,t,b,width:r-l,height:b-t};
  }

  function inside(poly,x,y) {
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a.y>y)!==(b.y>y) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x) hit=!hit;
    }
    return hit;
  }

  function pebble(c,p,rng) {
    polygon(c,[[4,53],[8,45],[19,38],[36,37],[56,42],[62,53],[59,57],[9,58]],'#201e27');
    polygon(c,[[8,50],[13,41],[21,34],[34,33],[50,37],[59,46],[58,53],[44,56],[15,55]],p.stone[1]);
    polygon(c,[[8,50],[13,41],[21,34],[34,33],[48,37],[51,44],[40,48],[28,46],[17,50]],p.stone[2]);
    polygon(c,[[16,40],[21,35],[33,34],[43,37],[46,40],[40,42],[34,40],[24,41],[20,44]],p.stone[3]);
    polygon(c,[[55,44],[59,46],[58,53],[44,56],[27,54],[37,51],[47,51]],p.stone[0]);
    for(let i=0;i<24;i++){
      const x=15+Math.floor(rng()*35),y=39+Math.floor(rng()*11);
      rect(c,x,y,1+Math.floor(rng()*3),1,i%3===0?p.moss[1]:p.stone[i%3]);
    }
    line(c,[[24,40],[30,41],[32,45],[38,47]],p.stone[1]);
  }

  function pine(c,p,rng,variant,key) {
    polygon(c,[[20,86],[24,81],[47,80],[59,87],[54,91],[15,91]],'#23242a');
    polygon(c,[[27,87],[29,59],[39,59],[41,87],[47,88],[45,91],[22,90]],p.walls[0]);
    rect(c,30,67,3,19,p.walls[1]);
    const center=34+(variant%3-1)*2;
    for(let layer=2;layer>=0;layer--){
      const y=6+layer*19, half=22+layer*3;
      const left=center-half,right=center+half;
      polygon(c,[[center,y-4],[center+5,y+5],[center+14,y+14],[right-9,y+24],[right,y+34],
        [right-7,y+39],[center+14,y+37],[center+8,y+42],[center-1,y+39],[center-11,y+42],
        [center-16,y+37],[left+7,y+40],[left-3,y+35],[left+6,y+25],[center-13,y+14],[center-4,y+4]],'#24252a');
      polygon(c,[[center,y],[center+5,y+8],[center+9,y+12],[right-6,y+29],[right-4,y+34],
        [center+12,y+34],[center+5,y+37],[center-5,y+35],[center-15,y+37],[left+5,y+36],
        [left+8,y+29],[center-11,y+17]],p.moss[0]);
      polygon(c,[[center-1,y+1],[center+3,y+8],[center-1,y+17],[center+5,y+20],[center-4,y+23],
        [center,y+26],[center-9,y+30],[left+8,y+31],[center-12,y+20],[center-7,y+11]],p.moss[1]);
      for(let i=0;i<19;i++){
        const dx=Math.floor(rng()*13),dy=11+Math.floor(rng()*18);
        const x=center-Math.floor(dy*.42)+dx;
        rect(c,x,y+dy,1+Math.floor(rng()*3),1,i%4===0?p.moss[2]:p.moss[1]);
      }
      if(key==='snow'){
        polygon(c,[[center-1,y+5],[center+2,y+10],[center-2,y+15],[center-2,y+18],[center-8,y+19],
          [center-10,y+24],[center-17,y+27],[center-12,y+20],[center-7,y+16]],p.stone[3]);
      }
    }
  }

  function crystal(c,p,rng,variant) {
    polygon(c,[[6,56],[17,48],[42,45],[61,53],[56,59],[14,59]],p.stone[0]);
    for(let i=0;i<4;i++){
      const x=13+i*12;
      const h=15+Math.round(rng()*27)+(i===2?7:0);
      polygon(c,[[x-5,53],[x-4,53-h*.65],[x+3,53-h],[x+10,53-h*.69],[x+9,54],[x+2,57]],p.stone[1]);
      polygon(c,[[x-1,52],[x-1,54-h*.60],[x+3,54-h],[x+7,55-h*.66],[x+3,51]],p.stone[2]);
      line(c,[[x+3,54-h],[x+1,55-h*.62],[x+1,50]],p.stone[3]);
    }
  }

  function relic(c,p,rng,variant,key) {
    const h=32+variant*5;
    polygon(c,[[11,59],[16,49],[49,47],[61,54],[53,62],[17,63]],p.stone[0]);
    polygon(c,[[16,53],[20,48],[45,47],[52,52],[50,58],[18,57]],p.stone[2]);
    polygon(c,[[22,50],[22,52-h],[28,45-h],[40,45-h],[44,52-h],[44,52],[39,55],[27,54]],p.stone[0]);
    polygon(c,[[24,50],[24,51-h],[29,47-h],[36,47-h],[36,51],[28,52]],p.stone[2]);
    polygon(c,[[36,47-h],[41,52-h],[42,51],[36,53]],p.stone[1]);
    for(let y=57-h;y<49;y+=6){
      rect(c,25,y,16,1,p.stone[0]);
      rect(c,25,y+1,10,1,p.stone[3]);
      if(rng()<.55) rect(c,25+Math.floor(rng()*7),y+2,4,1,p.moss[0]);
    }
    if(key==='inferno') line(c,[[33,40],[31,42],[33,45],[32,47]],'#9b654e');
    else if(key==='astral') rect(c,29,57-h,2,2,'#ab8ecb');
  }

  function house(c,p,rng,variant,key) {
    const outlines='#211e25';
    const x=variant%2===1?6:0;
    polygon(c,[[2,84],[21,76],[75,77],[106,87],[99,96],[75,99],[11,96]],'#26242c');
    polygon(c,[[10,57],[28,47],[86,48],[101,56],[100,84],[86,92],[12,92],[8,86]],outlines);
    polygon(c,[[12,57],[78,53],[79,88],[14,88]],p.walls[2]);
    polygon(c,[[79,53],[96,53],[97,82],[79,90]],p.walls[1]);
    rect(c,15,81,63,7,p.walls[1]);
    for(let y=63;y<88;y+=4){
      for(let sx=16+(Math.floor(y/4)%2)*3;sx<75;sx+=7){
        rect(c,sx,y,3+Math.floor(rng()*3),1,rng()<.37?p.walls[0]:p.walls[1]);
      }
    }
    for(const bx of [14,36,57,75]){
      rect(c,bx,56,2,31,p.walls[0]);
      rect(c,bx,57,1,29,p.walls[1]);
    }
    for(const wx of [24,65]){
      polygon(c,[[wx-4,66],[wx-2,63],[wx+5,63],[wx+7,66],[wx+7,78],[wx-4,78]],outlines);
      rect(c,wx-2,66,7,9,'#985b38');
      rect(c,wx-1,67,5,6,'#e6a161');
      rect(c,wx+1,66,1,9,'#78513d');
      rect(c,wx-2,71,7,1,'#5c4035');
      rect(c,wx-5,77,14,2,p.walls[2]);
    }
    polygon(c,[[38,87],[38,74],[42,69],[52,69],[56,74],[56,89],[38,89]],outlines);
    polygon(c,[[41,87],[41,75],[44,72],[51,72],[53,76],[53,87]],p.walls[1]);
    rect(c,44,74,1,12,p.walls[0]);
    rect(c,48,75,1,11,p.walls[0]);
    rect(c,50,81,2,1,'#c19559');
    rect(c,36,88,22,2,p.stone[2]);
    rect(c,34,91,26,3,p.stone[2]);
    rect(c,36,91,21,1,p.stone[3]);

    polygon(c,[[79,27],[79,9],[86,7],[94,8],[94,39],[83,40]],outlines);
    polygon(c,[[81,11],[91,10],[92,36],[82,36]],p.walls[1]);
    rect(c,80,8,15,4,p.walls[2]);
    for(const y of [15,20,26]){
      rect(c,82,y,9,1,p.walls[0]);
      rect(c,83,y+1,4,1,p.walls[2]);
    }
    const ridge=20+variant*2;
    polygon(c,[[5,55],[23+x,ridge+3],[68,ridge-5],[104,45],[104,56],[81,64],[7,61]],outlines);
    polygon(c,[[8,54],[26+x,ridge+4],[67,ridge-3],[84,51],[79,59],[8,59]],p.roofs[1]);
    polygon(c,[[67,ridge-3],[101,46],[102,54],[83,60],[84,51]],p.roofs[0]);
    c.save();
    c.beginPath();
    c.moveTo(8,54);c.lineTo(26+x,ridge+4);c.lineTo(67,ridge-3);
    c.lineTo(84,51);c.lineTo(79,59);c.lineTo(8,59);c.closePath();
    c.clip();
    for(let sy=14;sy<59;sy+=4){
      for(let sx=6+(Math.floor(sy/4)%2)*4;sx<88;sx+=8){
        rect(c,sx,sy,6+Math.floor(rng()*3),1,p.roofs[0]);
        rect(c,sx+1,sy+1,3+Math.floor(rng()*3),1,p.roofs[rng()>.72?3:2]);
      }
    }
    c.restore();
    line(c,[[26+x,ridge+3],[67,ridge-4],[98,45]],p.roofs[2],1.5);
    if(key==='snow'){
      polygon(c,[[26+x,ridge+4],[67,ridge-3],[77,ridge+8],[62,ridge+10],[56,ridge+15],
        [43,ridge+13],[37,ridge+19],[22,ridge+15]],p.stone[3]);
      line(c,[[29+x,ridge+7],[53,ridge+4],[61,ridge+3]],p.roofs[3]);
    }
    rect(c,9,59,70,2,p.roofs[0]);
    if(variant===1){
      polygon(c,[[28,40],[28,30],[39,23],[49,29],[50,42],[27,43]],outlines);
      polygon(c,[[31,40],[31,32],[39,27],[46,32],[46,40]],p.walls[1]);
      rect(c,36,32,7,8,'#a9724b');
      rect(c,37,33,3,4,'#d99b60');
      rect(c,39,32,1,7,'#654634');
      line(c,[[27,31],[39,23],[51,31]],p.roofs[2],2);
    } else if(variant===2){
      polygon(c,[[11,69],[20,63],[31,65],[35,72],[31,76],[12,75]],p.roofs[0]);
      polygon(c,[[13,68],[20,64],[30,66],[33,71],[13,72]],p.roofs[2]);
      rect(c,13,74,1,9,p.walls[0]);
      rect(c,31,74,1,9,p.walls[0]);
    } else if(variant===3){
      rect(c,58,83,16,1,p.walls[0]);
      rect(c,61,81,12,6,p.roofs[0]);
      rect(c,62,82,10,1,p.roofs[2]);
    }
  }

  function barrel(c,p,variant) {
    polygon(c,[[9,48],[12,43],[43,43],[54,49],[53,56],[14,57],[8,54]],'#27232c');
    const offset=variant%2===0?0:8;
    for(const [x,y,w,h] of [[21-offset,19,19,34],[38,25,14,26],[9,33,12,20]]){
      polygon(c,[[x,y+4],[x+3,y],[x+w-3,y],[x+w,y+4],[x+w-1,y+h-2],
        [x+w-5,y+h],[x+4,y+h],[x+1,y+h-3]],p.walls[0]);
      polygon(c,[[x+2,y+4],[x+5,y+1],[x+w-5,y+1],[x+w-2,y+4],[x+w-5,y+7],
        [x+5,y+7]],p.walls[2]);
      rect(c,x+4,y+8,w-8,h-11,p.walls[1]);
      rect(c,x+5,y+8,2,h-11,p.walls[2]);
      for(const sx of [x+8,x+13]) if(sx<x+w-3) rect(c,sx,y+8,1,h-11,p.walls[0]);
      rect(c,x+2,y+10,w-4,2,p.stone[0]);
      rect(c,x+2,y+h-9,w-4,2,p.stone[0]);
      rect(c,x+4,y+10,w-8,1,p.stone[2]);
    }
  }

  function spike(c,p,rng,variant,key) {
    if(key==='snow' || key==='astral'){
      crystal(c,p,rng,variant);
      return;
    }
    if(key==='inferno' || key==='desert' || key==='crypt'){
      relic(c,p,rng,variant,key);
      return;
    }
    pebble(c,p,rng);
  }

  function propImage(theme, kind, variant) {
    const cacheId=theme.key+':'+kind+':'+variant;
    if(propTextures.has(cacheId)) return propTextures.get(cacheId);
    const canvas=makeCanvas(kind==='house'?109:68,kind==='house'?102:kind==='pine'?96:66);
    const c=canvas.getContext('2d');
    const p=PALETTES[theme.key];
    const rng=random(11471+variant*829+kind.length*43);
    if(kind==='house') house(c,p,rng,variant,theme.key);
    else if(kind==='pine') pine(c,p,rng,variant,theme.key);
    else if(kind==='relic') relic(c,p,rng,variant,theme.key);
    else if(kind==='barrel') barrel(c,p,variant);
    else if(kind==='spike') spike(c,p,rng,variant,theme.key);
    else pebble(c,p,rng);
    propTextures.set(cacheId,canvas);
    return canvas;
  }

  function propList(g) {
    const w=g.world;
    const old=layouts.get(w);
    if(old) return old;
    const theme=worldTheme(g);
    const seed=35774 + theme.act*1319 + (w.map?.id ?? g.s.zone ?? 0)*7211;
    const rng=random(seed);
    const list=[];
    const add=(x,y,kind,width,height,variant=Math.floor(rng()*4))=>{
      list.push({x,y,kind,width,height,variant,theme,canvas:propImage(theme,kind,variant),flip:rng()<.4});
    };
    const style=theme.dungeon ? 'relic'
      : theme.act===0 ? 'pine'
        : theme.act===2 ? 'pine' : 'spike';
    for(const [index, poly] of (w.paintedSolids || []).entries()){
      if(poly.length<3) continue;
      const b=bounds(poly);
      if(theme.town && index<3 && b.width>115 && b.height>105){
        const size=Math.min(440,Math.max(175,b.width*.81));
        const center=(b.l+b.r)/2;
        const foundation=b.t+b.height*.78;
        add(center,foundation,'house',size,size*.9,(index+theme.act)%4);
        for(const side of [-1,1]){
          const x=center+side*size*(.43+rng()*.09);
          const y=foundation-rng()*28;
          if(inside(poly,x,y)) add(x,y,'barrel',69,67);
        }
        continue;
      }
      const indexSalt=index%3;
      const area=b.width*b.height;
      const limit=Math.max(1,Math.min(theme.town?12:46,Math.round(area/(theme.town?12700:9800))));
      const candidates=[];
      for(let i=0;i<limit*9 && candidates.length<limit;i++){
        const x=b.l+b.width*(.05+rng()*.9),y=b.t+b.height*(.07+rng()*.86);
        if(!inside(poly,x,y) || candidates.some(q=>Math.hypot(q.x-x,q.y-y)<76)) continue;
        if((w.portals||[]).some(gate=>Math.hypot(gate.x-x,gate.y-y)<88)) continue;
        candidates.push({x,y});
        const kind=(theme.town?indexSalt===0 && rng()<.46:rng()<.63)?style:'stone';
        const size=kind==='pine'?108+rng()*94:kind==='relic'?83+rng()*70:76+rng()*59;
        add(x,y,kind,size,kind==='pine'?size*1.44:kind==='stone'?size*.94:size*1.22);
      }
    }

    for(const d of w.deco || []){
      const scale=Math.min(1.4,Math.max(.4,d.scale || 1));
      if(d.type==='cliffRidge'){
        for(const dx of [-64,0,66]) add(d.x+dx*scale,d.y,'stone',122*scale,95*scale);
      }
      if(d.type==='rock') add(d.x,d.y,'stone',80*scale,65*scale);
      if(['tree','pine','cactus','grave'].includes(d.type)){
        const kind=d.type==='grave'?'relic':style;
        const large=typeof RPGTerrainActors!=='undefined'&&RPGTerrainActors.blocked(w,d.x,d.y,15);
        const size=(large?115:55)*scale;
        add(d.x,d.y,kind,size,size*(kind==='pine'?1.44:1.18));
      }
    }
    layouts.set(w,list);
    return list;
  }

  function scenery(g,view) {
    if(!g.world?.w) return [];
    const items=[];
    for(const prop of propList(g)){
      const [x,y]=view.point(prop.x,prop.y);
      const width=Math.round(prop.width*view.zoom);
      const height=Math.round(prop.height*view.zoom);
      if(width<2 || height<3 || x+width/2<0 || x-width/2>view.width || y+height*.08<0 || y-height>view.height) continue;
      const art=atlasProp(prop.theme,prop.kind,prop.variant);
      const canvas=art?.canvas || prop.canvas;
      const anchor=art?.anchor ?? (prop.kind==='house'?.93:prop.kind==='pine'?.92:.86);
      items.push({x:prop.x,y:prop.y,draw(ctx){
        const px=Math.round(x), py=Math.round(y-height*anchor);
        ctx.imageSmoothingEnabled=false;
        if(prop.flip && prop.kind!=='house'){
          ctx.save();
          ctx.translate(px,0);
          ctx.scale(-1,1);
          ctx.drawImage(canvas,-Math.floor(width/2),py,width,height);
          ctx.restore();
        } else ctx.drawImage(canvas,px-Math.floor(width/2),py,width,height);
      }});
    }
    return items;
  }

  globalThis.PankiPixelWorld={drawGround,scenery};
})();
