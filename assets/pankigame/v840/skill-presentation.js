'use strict';
(() => {
  const V = Panki800;
  const TAU = Math.PI * 2;
  // Form, material, count, reach, spread, vertical lift. Distances are in world units.
  const choreography = {
    spin:         ['blade','steel',3,1.00,1.65,24],
    charge:       ['rush','ember',3,1.10,.23,29],
    guard:        ['aura','holy',4,.87,.17,0],
    quake:        ['fault','stone',6,1.06,.50,22],
    shockwave:    ['fault','stone',4,1.14,.16,16],
    shieldwave:   ['fan','holy',5,1.04,.19,26],
    bloodspin:    ['orbit','blood',3,1.00,1.56,27],
    leap:         ['burst','ember',7,1.10,.80,60],
    rage:         ['aura','ember',6,1.06,.27,7],
    bladeRain:    ['shower','steel',8,.90,.38,105],
    immortal:     ['aura','ivory',5,1.08,.24,3],
    royal:        ['blade','holy',4,1.11,1.38,48],
    cleave:       ['blade','steel',2,1.13,.94,35],
    hook:         ['beam','steel',2,.89,.13,19],
    banner:       ['ward','holy',4,.86,.22,67],
    fissure:      ['fault','ember',9,1.14,.13,20],
    crusher:      ['fault','stone',4,.89,.64,48],
    verdict:      ['blade','ivory',2,1.19,.80,52],

    fireball:     ['burst','fire',9,.98,.52,53],
    frost:        ['crystal','ice',8,.98,.56,72],
    blink:        ['rush','arcane',4,.88,.22,32],
    meteor:       ['meteor','fire',8,1.14,.55,118],
    chain:        ['beam','storm',5,1.00,.25,27],
    iceLance:     ['crystal','ice',4,1.04,.20,38],
    orbital:      ['orbit','arcane',4,.87,1.06,31],
    blizzard:     ['shower','ice',9,1.08,.45,112],
    manaWell:     ['aura','arcane',5,.98,.26,5],
    fireWall:     ['ward','fire',8,1.02,.11,60],
    arcaneTower:  ['ward','arcane',3,.79,.29,86],
    judgment:     ['meteor','storm',5,.90,.40,129],
    flameBreath:  ['fan','fire',7,1.07,.18,37],
    icePetals:    ['crystal','ice',6,.90,.33,36],
    gravity:      ['orbit','shadow',5,.92,1.03,38],
    comet:        ['meteor','ice',7,1.07,.29,117],
    prism:        ['beam','arcane',3,.98,.25,39],
    phoenix:      ['wing','fire',6,1.12,.31,67],

    triple:       ['fan','amber',3,.98,.16,23],
    trap:         ['fault','moss',4,.82,.70,17],
    haste:        ['aura','moss',4,.91,.32,1],
    rain:         ['shower','amber',10,1.00,.58,100],
    explosive:    ['burst','ember',7,.94,.55,35],
    frostArrow:   ['crystal','ice',3,.81,.23,30],
    venomRain:    ['shower','venom',8,1.08,.36,93],
    retreat:      ['rush','moss',4,.78,.30,17],
    focus:        ['aura','amber',4,.89,.19,1],
    ballista:     ['ward','amber',2,.75,.17,35],
    piercing:     ['beam','ivory',2,1.27,.09,21],
    tempest:      ['orbit','storm',4,1.07,1.31,48],
    ricochet:     ['beam','amber',4,.93,.21,17],
    rootNet:      ['fault','moss',8,1.02,.20,20],
    boomerang:    ['blade','amber',2,.89,1.29,19],
    volley:       ['fan','amber',6,1.06,.13,27],
    hawk:         ['wing','ivory',4,.81,.33,48],
    galeLine:     ['rush','storm',5,1.10,.14,19],

    dash:         ['rush','shadow',3,.84,.21,23],
    poison:       ['haze','venom',5,.89,.53,8],
    fan:          ['fan','violet',7,.98,.21,21],
    execute:      ['blade','blood',2,1.15,.87,40],
    shuriken:     ['fan','violet',5,.84,.25,28],
    shadowClone:  ['ward','shadow',3,.78,.32,57],
    venomBlade:   ['blade','venom',2,.85,.91,25],
    smoke:        ['haze','shadow',4,.83,.67,18],
    vampire:      ['aura','blood',5,.96,.27,2],
    shadowVortex: ['orbit','violet',3,.98,1.40,34],
    assassinate:  ['rush','blood',2,1.14,.12,34],
    eternalNight: ['haze','violet',6,1.14,.73,15],
    ambush:       ['rush','moss',3,.82,.37,18],
    toxicMist:    ['haze','venom',7,1.06,.32,10],
    returnBlades: ['blade','violet',3,.92,1.31,17],
    shadowChain:  ['beam','violet',5,1.10,.19,30],
    deathMark:    ['meteor','blood',5,.80,.23,70],
    nightDance:   ['orbit','shadow',4,.99,1.41,31]
  };
  const palette = {
    steel:['#fde8cb','#b3b3c1','#33343c'], ember:['#ffdeb1','#fb7546','#6e2116'],
    holy:['#fff1c4','#e9bc6a','#6d4722'], stone:['#f1ccaa','#ad8565','#4b352b'],
    blood:['#ffbfaf','#e84351','#5c1527'], ivory:['#fffbe7','#e5d7b4','#55566c'],
    fire:['#fff1b5','#ff7424','#741b15'], ice:['#f0fcfc','#8adce8','#264978'],
    arcane:['#eee1ff','#ad8be8','#482267'], storm:['#f2fdff','#96b8ff','#263d91'],
    shadow:['#e9d4f3','#a578b2','#32223c'], amber:['#fff0c2','#e5a642','#61411c'],
    moss:['#e8ebc1','#a8c673','#384321'], venom:['#e6efac','#91b24f','#3b5124'],
    violet:['#f3ddff','#c484e2','#491b60']
  };
  const textures=new Map();
  const hex=(s,i)=>parseInt(s.slice(i,i+2),16);
  const rgba=(s,a)=>'rgba('+hex(s,1)+','+hex(s,3)+','+hex(s,5)+','+a+')';
  const unit = value => Math.max(0,Math.min(1,value));
  const lerp=(a,b,f)=>a+(b-a)*f;
  const noise=n=>{const f=Math.sin(n*45.417+317.33)*26487.511;return f-Math.floor(f);};

  // The bright core is drawn over a wider tinted body and a faint, soft fringe.
  function texture(material) {
    if(textures.has(material))return textures.get(material);
    const image=document.createElement('canvas');
    image.width=image.height=64;
    const c=image.getContext('2d'),[tip,mid]=palette[material];
    const gradient=c.createRadialGradient(32,32,0,32,32,31);
    gradient.addColorStop(0,tip);
    gradient.addColorStop(.13,rgba(tip,.83));
    gradient.addColorStop(.32,rgba(mid,.64));
    gradient.addColorStop(.60,rgba(mid,.19));
    gradient.addColorStop(1,rgba(mid,0));
    c.fillStyle=gradient;
    c.fillRect(0,0,64,64);
    textures.set(material,image);
    return image;
  }

  function tools(c,project,zoom,colors,material,limit) {
    const [tip,mid,shade]=colors;
    const projected=(path)=>path.map(project);
    function edge(path,width,opacity) {
      if(path.length<2||opacity<=.008||limit.left<=0)return;
      limit.left--;
      const points=projected(path);
      const first=points[0],last=points.at(-1);
      if(Math.hypot(last[0]-first[0],last[1]-first[1])<.35)return;
      for(const [size,alpha,core] of [[2.8,.24,false],[1,.85,false],[.26,.87,true]]){
        const gradient=c.createLinearGradient(first[0],first[1],last[0],last[1]);
        gradient.addColorStop(0,rgba(shade,0));
        gradient.addColorStop(.52,rgba(mid,alpha*.50));
        gradient.addColorStop(.86,rgba(core?tip:mid,alpha));
        gradient.addColorStop(1,rgba(tip,alpha*.62));
        c.fillStyle=gradient;
        c.globalAlpha=unit(opacity);
        c.beginPath();
        for(const side of [1,-1]){
          for(let j=0;j<points.length;j++){
            const i=side===1?j:points.length-1-j;
            const p=points[i],before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];
            const dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
            const rate=i/(points.length-1);
            const taper=Math.pow(Math.sin(Math.PI*rate),.63)*(.35+rate*.65);
            const offset=width*zoom*size*taper*side;
            const x=p[0]-dy/len*offset,y=p[1]+dx/len*offset;
            if(side===1&&i===0)c.moveTo(x,y);else c.lineTo(x,y);
          }
        }
        c.closePath();
        c.fill();
      }
    }
    function mote(p,size,opacity,aspect=1) {
      if(opacity<=.008||limit.left<=0)return;
      limit.left--;
      const [x,y]=project(p);
      const d=Math.max(4,size*zoom),h=d*aspect;
      c.globalAlpha=unit(opacity);
      c.drawImage(texture(material),x-d*.5,y-h*.5,d,h);
    }
    return {edge,mote};
  }

  function drawForm(form, pen, origin, radius, a, count, spread, lift, q, t, alpha, reduced, target) {
    const {edge,mote}=pen;
    const [x,y]=origin;
    const point=(angle,range,height)=>[x+Math.cos(angle)*range,y+Math.sin(angle)*range,height];
    const curve=(get,segments=7)=>Array.from({length:segments+1},(_,i)=>get(i/segments));
    const travel=.22+.78*Math.sin(Math.PI*q*.5);
    const pop=Math.sin(Math.PI*q);
    const sector=i=>(i-(count-1)/2)*spread;
    const ornate=form==='aura';
    if(form==='blade'||form==='orbit'||ornate){
      const turn=ornate?a+t*.56:form==='orbit'?a+t*3.7:a-.71+q*1.5;
      for(let i=0;i<count;i++){
        const angle=turn+(form==='blade'?i*.41:i*TAU/count);
        const r=radius*(ornate?.90:.79+i%2*.095);
        const span=spread*(ornate?1.58:1);
        const path=curve(f=>point(angle+f*span,r*(.86+f*.16),ornate?3:lift*(.40+.65*Math.sin(f*Math.PI*.72))));
        edge(path,ornate?2.7:form==='orbit'?4:6,alpha);
        const tip=path.at(-1);
        mote(tip,ornate?13:26,alpha*.65,ornate?.55:1);
        if(!ornate){
          const wake=curve(f=>point(angle+f*span*.91,r*(.80+f*.17),
            lift*(.22+.64*Math.sin(f*Math.PI*.71))),6);
          edge(wake,2.4,alpha*.52);
        }
        if(ornate){
          const tag=angle+span*.86;
          edge([point(tag-.15,r*.77,3),point(tag,r*.66,3),point(tag+.15,r*.77,3)],1.9,alpha*.75);
        }
      }
      return;
    }
    if(form==='beam'){
      const end=target||point(a,radius*travel,lift*.71);
      const dx=end[0]-x,dy=end[1]-y,d=Math.hypot(dx,dy)||1;
      for(let i=0;i<count;i++){
        const path=curve(f=>{
          const zig=(noise(i*47+Math.floor(f*7)*11+(reduced?0:Math.floor(t*10)))-.5)*radius*spread*Math.sin(Math.PI*f);
          return [x+dx*f-dy/d*zig,y+dy*f+dx/d*zig,lift*(.84-.22*f)];
        },7);
        edge(path,i===0?4.7:1.9,alpha*(i===0?.96:.57));
      }
      mote(end,radius*.32,alpha*.79);
      return;
    }
    if(form==='shower'||form==='meteor'){
      const incoming=form==='meteor'&&q<.48;
      if(incoming){
        const depth=1-q/.48;
        const body=point(a+Math.PI,radius*depth*.92,9+lift*depth);
        const trail=[body,[body[0]-radius*.34,body[1]-radius*.13,body[2]+lift*.31],
          [body[0]-radius*.52,body[1]-radius*.25,body[2]+lift*.58]].reverse();
        edge(trail,radius*.055,alpha);
        mote(body,radius*.44,alpha);
        return;
      }
      for(let i=0;i<count;i++){
        const angle=i*2.399;
        const d=Math.sqrt((i+.35)/count)*radius*.82;
        const f=(q+t*.56+noise(i*13+37))%1;
        const h=form==='shower'?4+lift*(1-f):lift*.41*pop;
        const head=point(angle,d,h);
        const tail=point(angle+spread,d*.93,h+lift*.29);
        edge([tail,tail.map((v,k)=>lerp(v,head[k],.65)),head],2.4,alpha);
        mote(head,f>.77?22:12,alpha*(f>.77?.82:.46),f>.77?.66:1);
      }
      return;
    }
    for(let i=0;i<count;i++){
      const j=sector(i), rough=.55+noise(i*23+17)*.46;
      const heading=a+(form==='burst'||form==='haze'?i*2.399:j);
      const d=radius*travel*rough;
      if(form==='haze'){
        const sway=heading+t*.28;
        const start=point(sway,radius*(.46+.04*i),3);
        const end=point(sway+.30,radius*(.71+.04*i),lift);
        edge([start,point(sway+.12,radius*.59,4),end],2.6,alpha*.49);
        mote(end,radius*.22,alpha*.47,.57);
      }else if(form==='crystal'||form==='fault'){
        const tip=point(heading,d,lift*(.26+pop*.69)*rough);
        const foot=point(heading+.10,d*.80,2);
        edge([foot,point(heading+.05,d*.90,tip[2]*.59),tip],form==='crystal'?4.6:3,alpha);
        edge([foot,point(heading-.16,d*.77,4),point(heading-.28,d*.94,7)],1.8,alpha*.66);
        mote(tip,14+lift*.14,alpha*.70);
      }else if(form==='ward'){
        const offset=(i-(count-1)/2)*radius*.25;
        const base=point(a,offset,3);
        const h=lift*(.60+.32*Math.sin(t*2+i));
        const tip=[base[0],base[1],h];
        edge([base,[base[0]+6,base[1],h*.71],tip],3.4,alpha*.81);
        mote(tip,22,alpha*.60);
      }else{
        const direction=form==='wing'?a+(i%2?-1:1)*(i*.19+.34):heading;
        const h=form==='burst'?7+lift*pop*rough:lift*(.62+pop*.41);
        const head=point(direction,d,h);
        const path=curve(f=>point(direction+(1-f)*(form==='wing'?.57:form==='fan'?.11:.04),d*(.22+.78*f),h*(.48+.52*f)));
        edge(path,form==='rush'?5:3.1,alpha);
        mote(head,form==='burst'?28:20,alpha*.66);
        if(form==='burst'||form==='fan'||form==='wing'){
          const drift=point(direction+(i%2?-.12:.12),d*(1.17+rough*.12),h*.83);
          edge([head,point(direction,d*1.06,h*.94),drift],1.05,alpha*.53);
        }
      }
    }
  }

  V.skillPresentation840={choreography, draw(c,project,zoom,e,time,limit,reduced=false){
    const motion=choreography[e?.spell];
    if(!motion||limit.left<=0)return;
    const [form,material,total,reach,spread,lift]=motion;
    const cast=e.kind==='vfxCast';
    const contact=e.contact||e.kind==='vfxHit';
    if(form==='aura'&&!['aura','vfxCast'].includes(e.kind))return;
    if(form!=='aura'&&e.kind==='aura')return;
    const t=reduced?0:time;
    const q=e.persistent?((t*.78+.34)%1):unit(e.q);
    const alpha=e.persistent?.74*unit(e.life*4):Math.pow(1-q,1.36);
    if(alpha<.019)return;
    const r=Math.max(18,Math.min(224,e.r*reach*(cast?.72:1)));
    const count=limit.low?Math.max(2,Math.ceil(total*.67)):total;
    c.save();
    c.globalCompositeOperation='screen';
    const pen=tools(c,project,zoom,palette[material],material,limit);
    if(e.kind==='projectile'){
      const dx=Math.cos(e.a),dy=Math.sin(e.a),d=r*2.52,z=e.z;
      const head=[e.x+dx*4,e.y+dy*4,z];
      pen.edge([[e.x-dx*d,e.y-dy*d,z-4],[e.x-dx*d*.48,e.y-dy*d*.48,z-1],head],2.4,.77);
      pen.mote(head,Math.min(25,r*.72),.72);
    }else if(contact){
      pen.mote([e.x,e.y,20],Math.min(43,r),alpha*.71);
    }else if(cast&&!['fan','rush','blade'].includes(form)){
      for(let i=0;i<3;i++){
        const a=e.a+(i-1)*.46;
        const f=r*(.16+q*.23);
        pen.mote([e.x+Math.cos(a)*f,e.y+Math.sin(a)*f,21+i*5],19,alpha*.51);
      }
    }else{
      const target=Number.isFinite(e.tx)&&Number.isFinite(e.ty)?[e.tx,e.ty,19]:null;
      drawForm(form,pen,[e.x,e.y],r,e.a,count,spread,lift,q,t,alpha,reduced,target);
    }
    c.restore();
  }};
})();
