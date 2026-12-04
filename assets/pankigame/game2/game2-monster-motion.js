'use strict';
(() => {
  const TAU = Math.PI * 2;
  const movement = new WeakMap();
  const attacks = new WeakMap();
  const artwork = new WeakMap();
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  const bossMotions = [
    {lean:[-6,10,3], stretch:[-.08,-.03,-.10], widen:[1,3,1], hurt:[-6,-.08], color:'#9ba371'},
    {lean:[-4,8,0], stretch:[-.13,-.07,-.03], widen:[3,6,2], hurt:[-4,-.15], color:'#d4ac67'},
    {lean:[-1,4,-2], stretch:[-.09,.13,.02], widen:[0,2,0], hurt:[-2,.10], color:'#88d5e5'},
    {lean:[-8,7,-5], stretch:[-.12,-.02,-.05], widen:[4,5,2], hurt:[-7,-.10], color:'#83c1b0'},
    {lean:[-4,12,3], stretch:[.08,-.10,-.05], widen:[5,3,1], hurt:[-8,.06], color:'#c991ac'}
  ];

  function strideState(g, actor, frameIndex) {
    const time = Number.isFinite(g.time) ? g.time : 0;
    const aimX = (g.world?.player?.x ?? actor.x) - actor.x;
    const stride = actor.boss ? 75 : frameIndex === 4 || frameIndex === 5 || frameIndex === 8 ? 46 : 60;
    let state = movement.get(actor);
    if (!state) {
      state = {time, x:actor.x, y:actor.y, distance:0, strength:0, moving:false, flip:aimX < 0};
      movement.set(actor, state);
    } else if (time > state.time) {
      const dt = Math.min(.18, time - state.time);
      const dx = actor.x - state.x, dy = actor.y - state.y;
      const travel = Math.hypot(dx,dy);
      const stepped = travel > .03 && travel < 160;
      if (stepped) {
        state.distance += travel;
        if (Math.abs(dx) > Math.max(.12, Math.abs(dy) * .18)) state.flip = dx < 0;
      }
      const blend = Math.min(1,dt * (stepped ? 19 : 14));
      state.strength += ((stepped ? 1 : 0) - state.strength) * blend;
      state.moving = stepped || (state.moving && state.strength > .24);
      state.x = actor.x;
      state.y = actor.y;
      state.time = time;
    }
    const phase = (state.distance / stride) % 1;
    return {phase, step:Math.floor(phase * 4), moving:state.moving, strength:state.strength,
      flip:state.moving ? state.flip : Math.abs(aimX) > 2 ? aimX < 0 : state.flip};
  }

  function attackState(g, actor) {
    const world = g.world;
    if (actor.boss && world) {
      const dash = world.bossDashes?.find(action => action.owner === actor.id);
      if (dash) {
        const direction = Math.atan2(dash.ty-dash.y,dash.tx-dash.x);
        return {frame:'release', amount:1, angle:direction};
      }
      if (actor.exposed > 0) return {frame:'recover',amount:Math.min(1,actor.exposed*3)};
      let windup = null, release = null;
      for (const hazard of world.bossHazards || []) {
        if (hazard.owner !== actor.id || !(hazard.delay > 0)) continue;
        if (hazard.age < hazard.delay && (!windup || hazard.delay - hazard.age < windup.delay - windup.age)) windup = hazard;
        if (hazard.age >= hazard.delay && hazard.age - hazard.delay < Math.min(.26,hazard.duration) &&
            (!release || hazard.age - hazard.delay < release.age - release.delay)) release = hazard;
      }
      // The live hazard gates the release, including late strikes in a chain.
      if (release) return {frame:'release',amount:1-clamp((release.age-release.delay)/.31), angle:release.shape === 'beam' || release.shape === 'cone' ? release.angle : undefined};
      if (windup) return {frame:'windup',amount:.30+.70*smooth(windup.age/windup.delay),
        angle:windup.shape === 'beam' || windup.shape === 'cone' ? windup.angle : undefined};
    }
    const attack = actor.motionAttack;
    if (!attack) return null;
    const age = attack.age ?? 0, release = attack.release ?? .25, end = attack.duration ?? .6;
    if (age < release && !attack.fired) return {frame:'windup',amount:.24+.76*smooth(age/Math.max(.01,release)),angle:attack.angle};
    if (age < release + (end-release)*.43) return {frame:'release',amount:1-clamp((age-release)/Math.max(.01,end-release)),angle:attack.angle};
    return {frame:'recover',amount:1-smooth((age-release)/Math.max(.01,end-release)),angle:attack.angle};
  }

  function quantized(value, step, limit) {
    return Math.round(clamp(value,-limit,limit)/step)*step || 0;
  }

  function pose(g, actor, atlasIndex) {
    const walk = strideState(g,actor,atlasIndex);
    const time = Number.isFinite(g.time) ? g.time : 0;
    let attack = attackState(g,actor);
    const released = attacks.get(actor);
    if (attack?.frame === 'release') {
      attacks.set(actor,{time,angle:attack.angle});
    } else if (!attack && released && time-released.time < .22) {
      attack = {frame:'recover',amount:1-smooth((time-released.time)/.22),angle:released.angle};
    }
    const subdued = !!g.reducedMotion;
    const act = clamp(Math.trunc(actor.gothicAct ?? g.s?.act ?? 0),0,4);
    const crawls = atlasIndex === 4 || atlasIndex === 5 || atlasIndex === 8;
    const hit = (actor.hit || 0) > 0;
    const flinch = hit ? clamp(actor.hit / .22) : 0;
    const frame = hit ? 'hit' : attack?.frame ?? 'idle';
    const movementScale = subdued ? 0 : walk.strength * (frame === 'idle' ? 1 : .22);
    const swing = Math.cos(walk.phase * TAU);
    const stepA = -Math.max(0,Math.sin(walk.phase * TAU));
    const stepB = -Math.max(0,-Math.sin(walk.phase * TAU));
    let lean = swing * movementScale * (crawls ? 1.25 : 2);
    let stretch = -Math.abs(swing) * movementScale * .025;
    let widen = 0;
    if (attack && !subdued && !hit) {
      const index = attack.frame === 'windup' ? 0 : attack.frame === 'release' ? 1 : 2;
      const profile = actor.boss ? bossMotions[act] : {
        lean:[-3,actor.kind === 'caster' ? 3 : 6,1], stretch:[-.06,-.03,-.02], widen:[1,2,0]};
      lean += profile.lean[index] * attack.amount;
      stretch += profile.stretch[index] * attack.amount;
      widen += profile.widen[index] * attack.amount;
    }
    if (hit && !subdued) {
      const [brace, bend] = actor.boss ? bossMotions[act].hurt : [-5,-.07];
      lean += brace * flinch;
      stretch += bend * flinch;
      widen += flinch * (crawls ? 3 : 1);
    }
    const face = Number.isFinite(attack?.angle) && Math.abs(Math.cos(attack.angle)) > .12 ? Math.cos(attack.angle) < 0 : walk.flip;
    return {
      frame, step:walk.step, moving:walk.moving && frame === 'idle', flip:face, act, boss:!!actor.boss, crawls,
      lean:quantized(lean,1,12), stretch:quantized(stretch,.025,.15), spread:quantized(widen,1,6),
      stepX:quantized(swing * (crawls ? 3 : 4) * movementScale,1,5),
      liftA:quantized(stepA * (crawls ? 2 : 4) * movementScale,1,4),
      liftB:quantized(stepB * (crawls ? 2 : 4) * movementScale,1,4),
      color:actor.boss ? bossMotions[act].color : null,
      force:subdued ? 0 : hit ? flinch : attack?.amount ?? 0
    };
  }

  function frameData(frame) {
    let data = artwork.get(frame);
    if (data) return data;
    const w = frame.width, h = frame.height;
    const source = frame.getContext('2d').getImageData(0,0,w,h).data;
    let baseline = h-1;
    // Ignore disconnected pinprick pixels below the visible foot row.
    for (let y=h-1;y>=0;y--) {
      let coverage = 0;
      for (let x=0;x<w;x++) if (source[(y*w+x)*4+3] >= 100) coverage++;
      if (coverage >= 3) {
        baseline = y;
        break;
      }
    }
    let top = baseline;
    for (let y=0;y<baseline;y++) {
      let coverage = 0;
      for (let x=0;x<w;x++) if (source[(y*w+x)*4+3] >= 100) coverage++;
      if (coverage >= 3) {
        top = y;
        break;
      }
    }
    const legHeight = clamp(Math.round((baseline-top) * .37),7,18);
    data = {source, w, h, baseline, legHeight, frames:new Map(), anchor:w / 2};
    artwork.set(frame,data);
    return data;
  }

  function warped(frame, stance, authored) {
    const data = frameData(frame);
    const {w,h,baseline,anchor,source,legHeight,frames} = data;
    const motionFactor = authored ? .42 : 1;
    const lean = Math.round(stance.lean * motionFactor);
    const stretch = quantized(stance.stretch * motionFactor,.025,.15);
    const spread = Math.round(stance.spread * motionFactor);
    const stepX = authored ? 0 : stance.stepX;
    const liftA = authored ? 0 : stance.liftA;
    const liftB = authored ? 0 : stance.liftB;
    if (!(lean || stretch || spread || stepX || liftA || liftB)) return {canvas:frame,baseline,anchor};
    const key = [lean,stretch,spread,stepX,liftA,liftB,+stance.crawls].join('/');
    const saved = frames.get(key);
    if (saved) return saved;
    const padX = 16, padY = 13;
    const canvas = document.createElement('canvas');
    canvas.width = w + 2*padX;
    canvas.height = h + padY;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(canvas.width,canvas.height);
    const output = image.data;
    const width = canvas.width;
    for (let y=0;y<=baseline+padY;y++) {
      const depth = baseline + padY - y;
      const feet = smooth(1 - depth / legHeight);
      const body = smooth(depth / Math.max(18, baseline*.72));
      for (let x=0;x<width;x++) {
        const dx = x - padX - anchor;
        const side = clamp(dx/(stance.crawls ? 13 : 10),-1,1);
        const gait = stance.crawls ? Math.cos(dx*.24) : side;
        const footLift = gait < 0 ? -gait * liftA : gait * liftB;
        const yy = Math.round(baseline-depth/(1+stretch) - footLift*feet);
        if (yy < 0 || yy > baseline) continue;
        const xx = Math.round(x-padX-lean*body-(gait * stepX + side * spread)*feet);
        if (xx < 0 || xx >= w) continue;
        const src=(yy*w+xx)*4, dst=(y*width+x)*4;
        if (source[src+3] < 80) continue;
        output[dst]=source[src]; output[dst+1]=source[src+1];
        output[dst+2]=source[src+2]; output[dst+3]=source[src+3];
      }
    }
    ctx.putImageData(image,0,0);
    const transformed = {canvas, baseline:baseline+padY, anchor:anchor+padX};
    // Bound unique combinations on crowded maps.
    if (frames.size >= 50) frames.delete(frames.keys().next().value);
    frames.set(key,transformed);
    return transformed;
  }

  function shadow(ctx,x,y,width,scale,stance) {
    const w = Math.max(4,Math.round(width * scale));
    const h = Math.max(2,Math.round(w*.21));
    const px = Math.round(x), py = Math.round(y);
    const start = py - Math.floor(h/2);
    const center = Math.floor(w/2), inner = Math.round(w*.34);
    ctx.fillStyle = '#11131130';
    ctx.fillRect(px-center+2,start+1,w-4,Math.max(1,h-2));
    ctx.fillStyle = '#10131152';
    ctx.fillRect(px-center+1,start+Math.floor(h/3),w-2,Math.max(1,Math.round(h/3)));
    ctx.fillStyle = '#0b0c0b62';
    ctx.fillRect(px-inner,py-1,inner*2,Math.max(1,Math.floor(h*.20)));
    if (stance && !(stance.liftA && stance.liftB)) {
      const gap = Math.max(1,Math.floor(w*(stance.crawls ? .25 : .15)));
      const contact = Math.max(1,Math.round(w*.11));
      ctx.fillStyle = '#07090769';
      if (stance.liftA===0) ctx.fillRect(px-gap-contact,py-1,contact*2,Math.max(1,Math.floor(h*.18)));
      if (stance.liftB===0) ctx.fillRect(px+gap-contact,py-1,contact*2,Math.max(1,Math.floor(h*.18)));
    }
  }

  function highlight(ctx,frame,x,y,scale,stance) {
    if (!stance.color || stance.frame !== 'hit' || stance.force < .08) return;
    const upper = y - Math.round(frame.baseline * scale * .44);
    const forward = stance.flip ? -1 : 1;
    const s = Math.max(1,Math.round(scale));
    ctx.fillStyle=stance.color;
    for (let i=0;i<3;i++) {
      const distance = (8 + i * 5 + (1-stance.force)*8) * scale;
      const xx = Math.round(x+forward*distance);
      const yy = Math.round(upper+(i-1)*(3+i*3)*scale);
      ctx.fillRect(xx,yy,s+(i===1 ? s : 0),s);
    }
  }

  function draw(ctx,frame,x,y,scale,{flip=false,pose:stance,authored=false} = {}) {
    if (!frame || !(scale>0)) return false;
    const grounded = stance ? warped(frame,stance,authored) : {...frameData(frame),canvas:frame};
    const canvas = grounded.canvas;
    // The last opaque row finishes exactly at the map contact, independent of atlas cell padding.
    const left = Math.round(-grounded.anchor * scale);
    const top = -Math.round((grounded.baseline+1) * scale);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x),Math.round(y)+1);
    if (flip) ctx.scale(-1,1);
    ctx.drawImage(canvas,left,top,Math.round(canvas.width*scale),Math.round(canvas.height*scale));
    ctx.restore();
    if (stance) highlight(ctx,grounded,x,y,scale,stance);
    return true;
  }

  globalThis.PankiGame2MonsterMotion = {pose,draw,shadow};
})();
