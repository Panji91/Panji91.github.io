'use strict';
(() => {
  const V = Panki800;
  const clamp = V.clamp;
  const attackProfile = {
    warrior: { release: .48, cast: .24, reach: 1.06 },
    mage: { release: .50, cast: .29, reach: .86 },
    archer: { release: .56, cast: .25, reach: .92 },
    rogue: { release: .28, cast: .17, reach: 1 }
  };
  const colors = {
    forest: ['#514838','#7b815b','#625143'], desert: ['#8d7856','#a59062','#806748'],
    snow: ['#637980','#b2beb1','#697584'], coast: ['#405b55','#7a9288','#536c6e'],
    inferno: ['#513237','#a8503b','#4f444c']
  };
  const smooth = v => {v = clamp(v, 0, 1); return v*v*(3-2*v);};
  const blend = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  const add = (a,b) => a.map((v,i)=>v+b[i]);

  function actionPose(action) {
    if (!action) return {prep:0, strike:0, recovery:0};
    const duration = Math.max(.01, action.duration || .35);
    const release = clamp(action.releaseRatio ?? .45, .05, .95);
    const q = clamp((action.age || 0)/duration,0,1);
    if (!action.fired) return {prep:smooth(q/release),strike:0,recovery:0};
    const recovery = smooth((q-release)/(1-release));
    return {prep:0,strike:1-recovery,recovery};
  }

  // Two-bone inverse kinematics avoids stretching arm segments between poses.
  function elbow(root, goal, side, upper, lower) {
    const d = goal.map((v,i)=>v-root[i]);
    const length = Math.hypot(...d) || 1;
    const distance = clamp(length,Math.abs(upper-lower)+.001,upper+lower-.001);
    const u = d.map(v=>v/length);
    const hint = [side*.8,-.2,-1];
    const dot = u.reduce((sum,x,i)=>sum+x*hint[i],0);
    const orth = hint.map((v,i)=>v-dot*u[i]);
    const n = Math.hypot(...orth)||1;
    const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    return {joint:root.map((v,i)=>v+u[i]*along+orth[i]/n*bend),end:root.map((v,i)=>v+u[i]*distance)};
  }

  const meleeWeapons = ['sword','axe','hammer','greatsword','dagger','claw'];

  function meleePose(action, active, type, job) {
    const duration = Math.max(.01, action.duration || .35);
    const release = clamp(action.releaseRatio ?? .45, .05, .95);
    const progress = clamp((action.age || 0)/duration, 0, 1);
    const heavy = type === 'greatsword';
    const quick = ['dagger','claw'].includes(type);
    const strength = attackProfile[job]?.reach ?? 1;
    const rest = [19,4,31];
    const tracks = heavy ? [
      [8,9,38],[14,-4,65],[3,30,48],[-11,18,37],[8,9,38]
    ] : quick ? [
      rest,[22,-6,38],[7,29,43],[-4,25,37],rest
    ] : [
      rest,[23,-6,57],[-2,28,47],[-17,13,33],rest
    ];
    const support = heavy ? [
      [2,2,31],[3,-7,57],[-5,20,42],[-1,12,29],[2,2,31]
    ] : [
      [-19,4,31],[-16,11,36],[-20,1,37],[-16,8,37],[-19,4,31]
    ];
    const blade = quick ? [[.25,.45,.65],[.8,-.55,.55],[.2,1,.13],[-.40,.8,-.20],[.25,.45,.65]]
      : [[.25,.45,.65],[.65,-.65,.6],[-.43,.97,.13],[-.88,.25,-.40],[.25,.45,.65]];
    const wind = release*(heavy?.58:quick?.47:.50);
    const follow = release+(1-release)*.36;
    const times = [0,wind,release,follow,1];
    const segment = progress<wind?0:progress<release?1:progress<follow?2:3;
    const mix = smooth((progress-times[segment])/(times[segment+1]-times[segment]));
    const sample = values => blend(values[segment],values[segment+1],mix);
    const lead = sample(tracks);
    lead[0] *= active;
    const restReach=heavy?9:4;
    if (lead[1]>restReach) lead[1] = restReach+(lead[1]-restReach)*strength;
    const guard = sample(support);
    guard[0] *= active;
    const [turn, lean, tilt, brace] = sample([[0,0,0,0],[heavy?.49:.30,-3,-.15,.50],
      [heavy?-.48:-.36,heavy?7:5,.18,1],[-.43,4,.10,.66],[0,0,0,0]]);
    const axis = sample(blade);
    axis[0] *= active;
    return {hands:{[active]:lead,[-active]:guard},turn:turn*active,lean,tilt,brace,meleeAxis:axis};
  }

  function pose(job, options) {
    const a = actionPose(options.action);
    const off = options.action?.hand === 'offHand';
    const active = off ? -1 : 1;
    const type = options.action?.subtype || options.gear?.mainHand?.subtype || options.gear?.offHand?.subtype;
    const hands={1:[19,4,31],'-1':[-19,4,31]};
    const legs=options.walking?Math.sin((options.walkDistance??options.t*100)*.092)*11:0;
    let turn=0,lean=0;
    if (options.boss && options.action) return {legs,...a,...V.bossPose833(options.biome,options.action)};
    if (!options.enemy && options.action?.kind==='basic' && meleeWeapons.includes(type)) {
      return {legs,active,type,...a,...meleePose(options.action,active,type,job)};
    }
    if (type==='bow'||type==='crossbow') {
      hands[-1]=blend([-14,12,37],[-13,31,48],Math.max(a.prep,a.strike));
      hands[1]=a.strike>0?blend([13,12,41],[8,1,46],a.strike):blend([13,12,41],[-1,4,47],a.prep);
      turn=-.35*Math.max(a.prep,a.strike);
    } else if (type==='staff'||type==='wand'||options.action?.kind==='cast'&&job==='mage') {
      hands[1]=a.strike>0?blend(hands[1],[11,37,49],a.strike):blend(hands[1],[13,10,67],a.prep);
      hands[-1]=blend(hands[-1],[-11,25,44],Math.max(a.prep,a.strike));
      lean=5*a.strike;
      if (type==='staff'&&options.action?.kind!=='cast') hands[-1]=add(hands[1],[-7,-7,-16]);
    } else if(type==='greatsword') {
      hands[1]=a.strike>0?blend([8,9,38],[9,34,46],a.strike):blend([8,9,38],[12,-3,65],a.prep);
      hands[-1]=add(hands[1],[-6,-7,-7]);
      lean=7*a.strike;turn=.36*a.prep-.36*a.strike;
    } else {
      const jab=job==='rogue';
      const start=[active*19,4,31];
      hands[active]=a.strike>0?blend(start,[active*(jab?8:3),jab?39:35,jab?37:43],a.strike):blend(start,[active*(jab?16:25),jab?-5:-8,jab?38:65],a.prep);
      hands[-active]=blend(hands[-active],[-active*11,17,43],Math.max(a.prep,a.strike)*.55);
      lean=(jab?10:7)*a.strike;turn=active*(a.prep*.38-a.strike*.40);
    }
    return {hands,turn,lean,legs,active,type,...a};
  }

  function weapon(m, hand, type, metal, accent, p, side, other, sides) {
    const [x,y,z]=hand;
    const held=(a,b,c)=>[x+a,y+b,z+c];
    if(type==='shield') {
      const shape=[[-13,10],[13,10],[14,-4],[8,-12],[0,-17],[-8,-12],[-14,-4]];
      const center=held(0,8,-1);
      for(let i=0;i<shape.length;i++){
        const a=shape[i],b=shape[(i+1)%shape.length],u=held(a[0],5,a[1]),v=held(b[0],5,b[1]);
        m.tri(u,v,center,metal,2);m.rod(u,v,1,1,accent,2,4);
      }
      m.ellipsoid(...center,4,2,4,accent,2,sides,3);
      return;
    }
    if(type==='bow'||type==='crossbow') {
      const limb=(i)=>{const q=i/10*2-1;return type==='bow'?held(0,Math.sqrt(Math.max(0,1-q*q))*10,q*31):held(q*20,Math.sqrt(Math.max(0,1-q*q))*10,0);};
      for(let i=0;i<10;i++)m.rod(limb(i),limb(i+1),2.1,1.4,'#9f754d',4,4);
      const nock=p.prep>.02?other:held(0,0,0);
      m.rod(limb(0),nock,.4,.4,'#d3c2a0',4,3);
      m.rod(nock,limb(10),.4,.4,'#d3c2a0',4,3);
      if(type==='crossbow')m.rod(held(0,-13,0),held(0,18,0),3.5,2,'#6e4930',4,sides);
      if(p.prep>.12)m.rod(nock,add(nock,[0,43,0]),.85,.3,'#d5cabb',2,4);
      return;
    }
    if(type==='staff'||type==='wand'){
      const long=type==='staff',end=held(0,9+p.strike*16,long?30:15);
      m.rod(long?other:held(0,-6,-8),end,long?2.4:1.8,1.5,'#885b3c',4,sides);
      m.frustum(...end,4,2,6,accent,2,sides);
      m.ellipsoid(...add(end,[0,0,7]),4.8,4.8,6.8,accent,3,sides,4);
      return;
    }
    const length={greatsword:57,sword:43,dagger:23,claw:18,axe:43,hammer:38}[type]||38;
    const direction=type==='greatsword'?hand.map((v,i)=>v-other[i]):p.meleeAxis?(p.active===side?p.meleeAxis:[side*.25,.45,.65]):[side*(.25+.8*p.prep-.68*p.strike),.45+.5*p.strike,.65-p.strike*.57];
    const n=Math.hypot(...direction)||1;
    const [vx,vy,vz]=direction.map(v=>v/n);
    const horizontal=Math.hypot(vx,vy);
    const edge=horizontal>.01?[vy/horizontal,-vx/horizontal,0]:[1,0,0];
    const at=(d,dx=0)=>held(vx*d+edge[0]*dx,vy*d+edge[1]*dx,vz*d);
    const hilt=type==='greatsword'?Math.max(8,n+3):8;
    m.rod(at(-hilt),at(6),2.2,2.3,'#583b2f',4,sides);
    if(type==='greatsword')m.rod(at(-hilt-2),at(-hilt+1),3.3,2.6,accent,2,sides);
    if(type==='axe'||type==='hammer'){
      m.rod(at(3),at(length),2.2,1.8,'#79583e',4,sides);
      const [a,b,c]=at(length-3);
      if(type==='hammer')m.box(a,b,c-4,16,12,9,metal,2);
      else{m.tri(at(length-14,-3),at(length+5,12),at(length-14,15),metal,2);m.rod(at(length+5,12),at(length-14,15),.85,.85,'#e1d9c0',2,4);}
      return;
    }
    m.rod(at(6,-7),at(6,7),1.45,1.45,accent,2,4);
    const w=type==='greatsword'?5:3;
    for(const sign of [-1,1]){
      const light=V.tint(metal,sign>0?1.23:.70);
      m.quad(at(6),at(6,sign*w),at(length-8,sign*w*.75),at(length-8),light,2);
      m.tri(at(length-8),at(length-8,sign*w*.75),at(length),light,2);
    }
  }

  function transformBody(p,[x,y,z]){
    const tilt=p.tilt||0;
    const forward=y*Math.cos(tilt)+(z-33)*Math.sin(tilt);
    return [x*Math.cos(p.turn)-forward*Math.sin(p.turn),x*Math.sin(p.turn)+forward*Math.cos(p.turn)+p.lean,
      33+(z-33)*Math.cos(tilt)-y*Math.sin(tilt)];
  }
  function arm(p,width,side){
    const shoulder=transformBody(p,[side*13*width,0,54]);
    return {shoulder,...elbow(shoulder,add(p.hands[side],[0,p.lean,0]),side,17,18)};
  }
  function muzzle(e,o){
    const p=pose(o.job,o),width=(V.jobs[o.job]||V.jobs.warrior).width;
    const ranged=['bow','crossbow'].includes(p.type);
    const side=ranged?-1:p.active;
    const hand=arm(p,width,side).end;
    const local=ranged?add(hand,[0,7,0]):add(hand,[0,9+p.strike*16,p.type==='staff'?37:22]);
    const {face,scale=1}=o,cs=Math.cos(face),sn=Math.sin(face);
    return [e.x+(local[0]*cs-local[1]*sn)*scale,e.y+(local[0]*sn+local[1]*cs)*scale,(local[2]+Math.abs(p.legs)*.13)*scale];
  }

  const roles={
    shop:{job:'rogue',cloth:'#706048',trim:'#a08757',acc:'satchel'},
    healer:{job:'mage',cloth:'#b9aa8d',trim:'#c9ba93',acc:'vial'},
    blacksmith:{job:'warrior',cloth:'#74533e',trim:'#9e7958',acc:'apron'},
    gambler:{job:'rogue',cloth:'#783f4c',trim:'#b78e5c',acc:'coin'},
    quest:{job:'mage',cloth:'#606d67',trim:'#a99b80',acc:'book'},
    keeper:{job:'archer',cloth:'#59674a',trim:'#8e9268',acc:'satchel'},
    runemaster:{job:'mage',cloth:'#50586e',trim:'#7ea4ad',acc:'rune'},
    riftkeeper:{job:'warrior',cloth:'#54445e',trim:'#a38fbd',acc:'rune'},
    relicmaster:{job:'mage',cloth:'#63574a',trim:'#bf9158',acc:'book'}
  };
  function accessory(m,point,role,sides) {
    const [x,y,z]=point;
    const color=role.trim;
    if(role.acc==='apron'){
      m.quad([x-12,y,z+30],[x+12,y,z+30],[x+15,y,z-8],[x-15,y,z-8],'#78503a',9);
      for(const side of [-1,1])m.rod([x+side*10,y,z+26],[x+side*7,y-2,z+40],1.4,1.4,'#a58262',9,4);
    }else if(role.acc==='vial'||role.acc==='rune'){
      const bottle=role.acc==='vial';
      m.frustum(x+10,y,z+11,4,3,12,color,bottle?2:3,5);
      m.ellipsoid(x+10,y,z+12,5.2,4,6,bottle?'#94be98':color,3,sides,3);
    }else{
      const material=role.acc==='book'?'#493648':'#826443';
      m.box(x-10,y,z-3,11,7,12,material,9);
      m.box(x-10,y+2,z+4,11,6,3,color,2);
      if(role.acc==='coin')m.ellipsoid(x+6,y,z+24,3.5,1.2,4,color,2,6,3);
    }
  }
  function bossCrown(m,head,biome,trim,sides) {
    const crown={
      forest:[['#a28a65',15,-8,23,2.6],['#8d7552',20,-12,34,1.7]],
      desert:[['#bc9a60',11,-2,22,3.4],['#9d7645',9,5,29,2.2]],
      snow:[['#8fbac1',11,-4,19,3.5],['#b8d8dc',15,-6,30,3.1]],
      coast:[['#56827c',17,-4,14,4.3],['#759897',24,-10,23,3.0]],
      inferno:[['#694b4b',16,-5,19,4.4],['#8f5c50',14,-13,32,3.1]]
    }[biome]||[['#a28a65',16,-2,23,3]];
    for(const side of [-1,1]){
      if(biome==='coast'){
        m.tri(add(head,[side*6,1,5]),add(head,[side*22,-8,5]),add(head,[side*24,-8,23]),'#547a75',8);
      }
      const base=add(head,[side*6,-1,5]);
      let last=base;
      for(const [color,x,y,z,radius] of crown){
        const next=add(head,[side*x,y,z]);
        m.rod(last,next,radius,.7,color,biome==='snow'?2:8,sides);
        last=next;
      }
      if(biome==='forest')m.rod(add(head,[side*14,-7,20]),add(head,[side*10,1,32]),1.5,.2,trim,8,5);
    }
  }
  function model(m,e,o){
    const {job='warrior',gear={},enemy=false,boss=false,t=0,scale=1,face=0}=o;
    const j=V.jobs[job]||V.jobs.warrior;
    const p=pose(job,o), high=!o.lowDetail, sides=high?9:5;
    const theme=colors[o.biome]||colors.forest;
    const role=o.npc?(roles[e.type]||roles.quest):null;
    const trim=role?.trim||(gear.armor?.rarity>=3?'#b59b63':enemy?theme[1]:j.trim);
    const enemyCloth={specter:'#60677a',hexer:'#665160',frost:'#6e8992',pyro:'#79483d',knight:'#5f696d',brute:'#645747'};
    const cloth=role?.cloth||o.color||(enemy?enemyCloth[o.kind]||theme[0]:o.hero?V.heroCloth834(job)||j.cloth:j.cloth);
    const metal=({iron:'#7b8587',steel:'#a4acaa',gold:'#b8a163',leather:'#916b4a',bone:'#b6aa8b',crystal:'#719ea6',obsidian:'#4c4955',arcane:'#71658a'})[gear.armor?.look?.material]||(enemy?theme[2]:j.metal);
    const skin=enemy?(o.kind==='specter'?'#87999d':'#8b8370'):'#b48770';
    const bodyMat=gear.armor?.look?.material==='leather'?9:gear.armor?2:4;
    const skinFor=slot=>V.equipmentSkin833(gear[slot]);
    const armorArt=skinFor('armor'),helmArt=skinFor('helmet'),bootArt=skinFor('boots'),gloveArt=skinFor('gloves');
    const width=j.width*(boss?1.27:o.kind==='brute'?1.33:1);
    const angled=point=>transformBody(p,point);
    m.local(e.x,e.y,Math.abs(p.legs)*.13,face,scale,()=>{
      for(const side of [-1,1]){
        const brace=p.brace||0;
        const stride=p.legs*side;
        const stance=brace*(p.active===side?10:-7);
        const spread=side*(8*width+brace*3);
        const hip=[side*7*width,brace?p.lean*.42:0,33],knee=[spread,stride*.53+stance*.63+3+brace*3,18],
          foot=[spread,stride+stance,4+Math.max(0,stride)*.3];
        m.rod(hip,knee,5.8*width,4.5*width,cloth,4,sides);
        m.rod(knee,foot,4.3*width,3.1*width,gear.boots?(bootArt?.metal||metal):V.tint(cloth,.65),gear.boots?2:4,sides);
        const shoe=gear.boots?(bootArt?.metal||metal):'#4d4236';
        if(o.hero){
          m.ellipsoid(foot[0],foot[1]+4,foot[2],4.4*width,7.4,3.2,shoe,gear.boots?2:9,sides,3);
          m.box(foot[0],foot[1]+4,foot[2]-3.1,8*width,12.3,1.1,'#28231c',9);
        }else m.box(foot[0],foot[1]+4,foot[2]-3,8*width,14,5,shoe,2);
        if(bootArt)m.box(foot[0],foot[1]+5,foot[2]+2,8*width,3,2,bootArt.edge,2);
      }
      m.ellipsoid(...angled([0,0,46]),13*width,8.3,15,gear.armor?(armorArt?.metal||metal):cloth,bodyMat,sides,high?6:4);
      if(armorArt){
        const paired=armorArt.kind==='set';
        for(const sign of [-1,1]){
          const a=angled([sign*10*width,1,52]),b=angled([sign*(paired?20:17)*width,1,55]);
          m.rod(a,b,4.5,2,armorArt.edge,2,5);
        }
        m.ellipsoid(...angled([0,8.4,50]),paired?3.1:2.5,1.6,4,armorArt.light,3,5,3);
      }
      m.rod(angled([-11*width,1,33]),angled([11*width,1,33]),2.2,2.2,'#504332',9,sides);
      if(high){
        m.rod(angled([-9*width,6,49]),angled([8*width,7,37]),1.8,1.15,V.tint(trim,.83),9,4);
        m.ellipsoid(...angled([0,8,35]),3.2,1.7,2.3,trim,2,6,3);
        for(const side of [-1,1]){
          m.rod(angled([side*6*width,8,49]),angled([side*9*width,6,45]),1.15,.85,trim,2,4);
          if(!role&&!enemy)m.box(...angled([side*10*width,5,31]),7,6,6,V.tint(cloth,.75),9);
        }
      }
      if(role)accessory(m,angled([0,10,22]),role,sides);
      if(enemy&&['knight','brute','pyro','frost'].includes(o.kind)){
        const horn=o.kind==='knight'?9:13;
        for(const sign of [-1,1]){
          m.rod(angled([sign*10,0,52]),angled([sign*(16+horn),-2,60+horn]),4.5,.5,trim,2,5);
          m.box(...angled([sign*10,4,47]),6,6,7,trim,2);
        }
      }
      if(o.hero)V.heroMantle834(m,job,p,angled,trim,width,t,o.lowDetail);
      else if(job==='mage'||job==='rogue'||boss){
        const hem=job==='mage'?8:15;
        for(let i=-2;i<2;i++){
          const x=i*6*width,y=-5+Math.sin(t*5+i)*Math.min(3,Math.abs(p.legs)/4);
          m.quad(angled([x,-5,54]),angled([x+6*width,-5,54]),[x+8*width,y-12,hem],[x,y-12,hem],V.tint(cloth,.7+(i+2)*.10),4);
        }
      }
      const neck=angled([0,0,62]),head=angled([0,0,71]);
      m.rod(angled([0,0,55]),neck,4.8,4.2,skin,0,sides);
      m.ellipsoid(...head,7.7,6.7,9.5,skin,0,sides,high?6:4);
      m.ellipsoid(...add(head,[0,5,-2]),3.8,2.8,4.1,V.tint(skin,.81),0,sides,4);
      if(high)for(const side of [-1,1])m.box(head[0]+side*2.8,head[1]+6.05,head[2]+.7,2.1,1,.75,
        enemy?'#b37653':o.hero?'#645247':'#c8b199',0);
      if(gear.helmet||boss||job==='warrior'&&role?.acc!=='apron'){
        const helm=gear.helmet?(helmArt?.metal||metal):o.kind==='knight'?'#596365':'#666360';
        m.ellipsoid(...add(head,[0,-1,4]),9.2,8,7,helm,2,sides,high?6:4);
        m.box(head[0],head[1]+4,head[2]+1,16,4,4,helmArt?.edge||trim,2);
        if(helmArt){
          const twin=helmArt.kind==='set', count=twin?2:1;
          for(let i=0;i<count;i++){
            const x=twin?6*(i===0?-1:1):0;
            m.rod(add(head,[x,-1,8]),add(head,[x*1.5,-3,twin?16:19]),3.6,.5,helmArt.edge,2,5);
          }
        }
        if(boss)bossCrown(m,head,o.biome,trim,sides);
        else if(o.kind==='knight')for(const side of [-1,1])m.rod(add(head,[side*7,-1,5]),add(head,[side*13,-2,14]),2.5,0,trim,2,sides);
      }else if(job!=='archer'){
        m.ellipsoid(...add(head,[0,-2,3]),9.5,8.4,9,cloth,4,sides,5);
        m.ellipsoid(...add(head,[0,4,-.6]),6.3,3.3,7.5,skin,0,sides,4);
      }else m.rod(add(head,[-6,-5,4]),add(head,[5,-10,1]),3.5,2,cloth,4,sides);
      const arms={};
      for(const side of [-1,1]){
        const {shoulder,joint,end}=arm(p,width,side);
        arms[side]=end;
        if(o.hero)V.heroShoulder834(m,job,shoulder,joint,side,armorArt?.metal||(gear.armor?metal:cloth),
          armorArt?.edge||trim,bodyMat,o.lowDetail);
        else m.ellipsoid(...shoulder,6*width,5.1,5.3,gear.armor?metal:cloth,bodyMat,sides,4);
        m.rod(shoulder,joint,4.5,3.5,cloth,4,sides);
        m.rod(joint,end,3.7,2.8,gear.gloves?(gloveArt?.metal||metal):V.tint(cloth,.85),gear.gloves?2:4,sides);
        m.ellipsoid(...end,3.5,3.3,3.1,gear.gloves?(gloveArt?.metal||metal):skin,gear.gloves?2:0,sides,3);
        if(gloveArt)m.ellipsoid(...add(end,[0,0,3]),3.4,2.5,1.6,gloveArt.edge,2,5,3);
        else if(o.hero&&high){
          const cuff=joint.map((value,i)=>value*.22+end[i]*.78);
          m.ellipsoid(...cuff,3.6,3.2,2.8,V.tint(gear.gloves?metal:'#6b4d38',.79),gear.gloves?2:9,6,3);
        }
      }
      const main=gear.mainHand?.subtype||(enemy?(boss?'greatsword':o.kind==='archer'?'bow':job==='mage'?'staff':'axe'):null);
      if(main){
        const lead=['bow','crossbow'].includes(main)?-1:1;
        const art=skinFor('mainHand');
        weapon(m,arms[lead],main,art?.edge||metal,art?.light||trim,p,lead,arms[-lead],sides);
        if(art)m.ellipsoid(...add(arms[lead],[0,3,2]),2.3,2.1,2.3,art.light,3,5,3);
      }
      if(gear.offHand&&!['bow','crossbow','staff','greatsword'].includes(main)){
        const art=skinFor('offHand');
        weapon(m,arms[-1],gear.offHand.slot==='shield'?'shield':gear.offHand.subtype,art?.edge||metal,art?.light||trim,p,-1,arms[1],sides);
      }
      if(gear.necklace){
        m.rod(angled([-5,6,59]),angled([0,8,54]),.6,.6,trim,2,4);
        m.rod(angled([0,8,54]),angled([5,6,59]),.6,.6,trim,2,4);
        const art=skinFor('necklace');
        m.ellipsoid(...angled([0,8,53]),art?3:1.9,1.2,art?3.7:2.1,art?.light||trim,art?3:2,5,3);
      }
      for(const [side,item] of [[1,gear.ring1],[-1,gear.ring2]])if(item){
        const art=V.equipmentSkin833(item);
        m.ellipsoid(...add(arms[side],[0,1,3]),art?2.3:1.6,1.3,art?1.4:.65,art?.light||trim,art?3:2,5,3);
      }
    });
  }

  function creature(m,e,o){
    const {scale=1,face=0,t=0,action,lowDetail}=o;
    const p=actionPose(action),tones=colors[o.biome]||colors.forest;
    const spider=(o.species===1&&o.biome!=='inferno')||o.kind==='swarm'&&o.biome==='coast';
    const tusked=!spider&&['desert','inferno'].includes(o.biome);
    const backColor=o.biome==='snow'?'#879c9e':o.biome==='inferno'?'#9d4d3b':tones[2];
    const n=lowDetail?5:8,legs=spider?4:2;
    const gait=o.walking?Math.sin(t*11+(e.id||0))*7:0;
    m.local(e.x,e.y,0,face,scale,()=>{
      const body=[0,2,spider?14:24],head=[0,18+p.strike*8,spider?13:27+p.prep*7];
      m.ellipsoid(...body,spider?15:11,22,spider?11:12,tones[0],4,n,5);
      m.ellipsoid(0,-11,body[2]+5,spider?16:9,12,9,backColor,8,n,4);
      m.rod(body,head,8,6,tones[0],4,n);
      m.ellipsoid(...head,spider?8:6,8,6,tones[2],4,n,4);
      for(const side of [-1,1]){
        for(let i=0;i<legs;i++){
          const y=12-i*24/(legs-1),step=gait*((i+(side===1?0:1))%2?1:-1);
          const x=side*(spider?20+Math.sin(i)*8:10);
          const hip=[side*7,y,body[2]-4],foot=[x,y+step+(i===0?p.strike*6:0),1];
          const k=elbow(hip,foot,side,spider?18:12,spider?20:14);
          m.rod(hip,k.joint,3.9,2.8,tones[0],4,n);
          m.rod(k.joint,k.end,2.8,1.2,tones[2],4,n);
        }
        m.ellipsoid(head[0]+side*3.5,head[1]+4,head[2]+2,1.1,1.4,1.1,tones[1],3,5,3);
        m.rod(add(head,[side*3,6,0]),add(head,[side*4,11,-3]),1.35,.1,'#bcab8f',0,4);
        if(!spider)m.rod(add(head,[side*4,-2,4]),add(head,[side*5,-5,12]),2.8,.2,backColor,8,5);
        if(tusked)m.rod(add(head,[side*5,7,-3]),add(head,[side*6,15,3]),2.1,.3,'#c0ab86',2,5);
        if(spider)for(let i=0;i<2;i++)m.ellipsoid(head[0]+side*(2+i*3),head[1]+6,head[2]+5+i,1.3,1.2,1.4,'#a97c56',3,5,3);
      }
      if(!spider)m.rod([0,-18,23],[0,-35,14+gait*.45],3.5,.8,tones[0],4,n);
      for(let i=0;i<(lowDetail?3:6);i++)
        m.rod([0,11-i*5,body[2]+8],[0,7-i*5,body[2]+15],2.4,.1,tones[2],4,4);
    });
  }

  V.actor=(m,e,o)=>o.npc?model(m,e,{...o,job:(roles[e.type]||roles.quest).job}):model(m,e,o);
  V.creature830=creature;
  V.rig830={pose,actionPose,elbow,attackProfile,
    muzzle:(entity,options)=>muzzle(entity,{...options,scale:V.heroScale834})};
  V.version='8.30';
})();
