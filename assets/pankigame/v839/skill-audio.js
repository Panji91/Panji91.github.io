'use strict';
(() => {
  const game = ArtisanGame.prototype;
  const audio = game.audio;
  const damage = game.damage;
  const touches = game.projectileTouches;
  const projectileArea = game.projectileArea;
  const voices = new WeakMap();
  const contact = new WeakMap();
  const V = Panki800;

  // A dry attack, a lower body and a tail, independently tuned for each material.
  // Noise layers: filter, start/end in Hz, duration, level, delay, resonance.
  const sounds = {
    steel: {
      cast:[['bandpass',4500,900,.16,.17,0,.85],['highpass',6800,3600,.05,.10,0,.7]],
      hit:[['bandpass',2600,700,.095,.21,0,1.2],['lowpass',650,105,.15,.21,.006,.75],['bandpass',4100,2900,.13,.075,.018,6]]
    },
    bow: {
      cast:[['bandpass',3200,1000,.09,.11,0,1],['bandpass',810,310,.13,.13,0,5]],
      hit:[['highpass',4100,2300,.035,.16,0,.8],['bandpass',860,200,.09,.22,0,1]]
    },
    knife: {
      cast:[['bandpass',6920,1900,.115,.18,0,1],['bandpass',5500,1100,.105,.135,.043,1.25]],
      hit:[['highpass',5100,2350,.045,.20,0,.75],['bandpass',1500,310,.095,.18,.007,1.5]]
    },
    fire: {
      cast:[['bandpass',490,2850,.25,.20,0,1.3],['lowpass',1100,420,.23,.105,.035,.8]],
      hit:[['lowpass',1400,165,.36,.34,0,.75],['bandpass',2650,560,.27,.23,0,.85],['highpass',5500,2200,.2,.093,.045,1]]
    },
    ice: {
      cast:[['highpass',5900,2300,.18,.12,0,.7],['bandpass',3700,6200,.21,.10,.026,8]],
      hit:[['highpass',6100,2950,.075,.22,0,.8],['bandpass',4050,2390,.19,.15,.01,7],['lowpass',850,340,.11,.12,0,.7]]
    },
    lightning: {
      cast:[['bandpass',900,3700,.13,.16,0,1.7],['highpass',6100,4200,.10,.19,.025,.7]],
      hit:[['highpass',3900,1200,.092,.29,0,.9],['bandpass',3100,4800,.15,.25,.022,2.3],['lowpass',760,160,.23,.18,.036,.7]]
    },
    stone: {
      cast:[['lowpass',970,260,.23,.25,0,.8],['bandpass',2100,1280,.13,.13,.022,1]],
      hit:[['lowpass',930,125,.28,.37,0,.8],['bandpass',1850,500,.18,.23,.004,.9]]
    },
    poison: {
      cast:[['bandpass',1150,550,.27,.18,0,1.8],['highpass',4500,2050,.26,.12,.02,.75]],
      hit:[['bandpass',660,260,.18,.22,0,2.4],['highpass',4200,2100,.16,.16,.012,.8]]
    },
    shadow: {
      cast:[['bandpass',370,1450,.24,.17,0,1.8],['lowpass',1500,280,.32,.16,.035,.85]],
      hit:[['bandpass',1570,380,.19,.24,0,1.4],['lowpass',850,135,.29,.25,.018,.85]]
    },
    arcane: {
      cast:[['bandpass',810,2870,.22,.16,0,3],['bandpass',2500,3800,.22,.13,.025,7]],
      hit:[['bandpass',2660,710,.17,.23,0,2.6],['lowpass',870,205,.19,.21,.014,.75]]
    },
    holy: {
      cast:[['bandpass',1490,2450,.27,.12,0,9],['bandpass',2250,3600,.27,.105,.06,10]],
      hit:[['bandpass',1930,1200,.21,.20,0,6],['lowpass',1100,210,.19,.21,0,.85]]
    }
  };
  const aliases = {ember:'fire',blood:'knife',thorn:'poison'};
  const material = spell => RPGSkillVisualProfiles[spell]?.[0];
  const weapon = (kind, job) => {
    if (kind === 'bow' || kind === 'crossbow' || kind === 'arrow') return 'bow';
    if (['dagger','claw','knife'].includes(kind)) return 'knife';
    if (['axe','hammer','greatsword','mace'].includes(kind)) return 'stone';
    if (['staff','wand'].includes(kind)) return 'arcane';
    return job === 'rogue' ? 'knife' : 'steel';
  };
  function family(g, spell, projectileKind) {
    const element = material(spell);
    if (element && element !== 'steel') return aliases[element] || element;
    const action = g.release830 || g.world?.player?.weaponAction;
    return weapon(projectileKind || action?.subtype || g.s.gear?.mainHand?.subtype,g.s.classId);
  }

  function audioState(ctx) {
    let state = voices.get(ctx);
    if (state) return state;
    const noise = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.2),ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
    const bus = ctx.createDynamicsCompressor();
    bus.threshold.value=-19;
    bus.ratio.value=5;
    bus.attack.value=.003;
    bus.release.value=.14;
    bus.connect(ctx.destination);
    state={noise,bus,last:{},active:[]};
    voices.set(ctx,state);
    return state;
  }

  function layer(ctx,state,spec,time,volume) {
    const [filter,start,end,duration,level,delay,q]=spec;
    const at=time+delay, stop=at+duration;
    const source=ctx.createBufferSource(), eq=ctx.createBiquadFilter(), envelope=ctx.createGain();
    source.buffer=state.noise;
    eq.type=filter;
    eq.Q.value=q;
    eq.frequency.setValueAtTime(start,at);
    eq.frequency.exponentialRampToValueAtTime(end,stop);
    envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.exponentialRampToValueAtTime(level*volume,at+Math.min(.016,duration*.16));
    envelope.gain.exponentialRampToValueAtTime(.0001,stop);
    source.connect(eq);eq.connect(envelope);envelope.connect(state.bus);
    source.onended=()=>{source.disconnect();eq.disconnect();envelope.disconnect();};
    source.start(at,Math.random()*.6,duration);
  }

  function play(g,kind,phase,volume=1) {
    if (!g.sound) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio && !g.audioCtx) return;
    const ctx=g.audioCtx??=new Audio();
    if (ctx.state==='suspended')ctx.resume().catch(()=>{});
    if (ctx.state==='closed')return;
    const state=audioState(ctx), now=ctx.currentTime, slot=kind+'-'+phase;
    if(now-(state.last[slot]??-1)<(phase==='hit'?.056:.05))return;
    state.active=state.active.filter(end=>end>now);
    if(state.active.length>=8)return;
    state.last[slot]=now;
    state.active.push(now+.36);
    const variants=sounds[kind]||sounds.steel;
    for(const spec of variants[phase])layer(ctx,state,spec,now,volume);
  }
  function safePlay(g,kind,phase,volume) {
    try { play(g,kind,phase,volume); } catch { /* Audio availability must not interrupt a cast. */ }
  }

  game.audio=function(type) {
    if(type==='skill') {
      const spell=this.release830?.spell||this.signatureKind||this.currentSoundSpell;
      return safePlay(this,family(this,spell),'cast');
    }
    if(type==='hit'){
      if(!contact.get(this)?.handling)safePlay(this,family(this),'cast',.74);
      return;
    }
    if(type==='impact'){
      // Damage and projectile handlers supply the correct material for actual contacts.
      if(!contact.get(this)?.handling)safePlay(this,'stone','hit',.67);
      return;
    }
    return audio.call(this,type);
  };

  game.projectileTouches=function(projectile,enemy) {
    const hit=touches.call(this,projectile,enemy);
    if(hit&&!projectile.enemy) {
      contact.set(this,{projectile,enemy,time:this.time});
    }
    return hit;
  };

  game.projectileArea=function(projectile,enemy) {
    const previous=contact.get(this);
    contact.set(this,{handling:true});
    try {
      return projectileArea.call(this,projectile,enemy);
    } finally {
      contact.delete(this);
      if(previous?.handling)contact.set(this,previous);
      if(!projectile.enemy)safePlay(this,family(this,projectile.signature,projectile.kind),'hit');
    }
  };

  game.damage=function(enemy,...args) {
    const previous=contact.get(this);
    if(previous?.handling)return damage.call(this,enemy,...args);
    const projectile=previous?.time===this.time&&previous.enemy===enemy?previous.projectile:null;
    const spell=projectile?.signature||this.release830?.spell||this.signatureKind;
    const hp=enemy?.hp;
    contact.set(this,{handling:true});
    try {
      return damage.call(this,enemy,...args);
    } finally {
      contact.delete(this);
      if(enemy?.hp<hp){
        safePlay(this,family(this,spell,projectile?.kind),'hit',projectile||spell?1:.8);
        if(projectile&&spell&&!projectile.aoe){
          const pigment=material(spell);
          const trail=pigment==='steel'?(projectile.kind==='knife'?'arcane':'holy'):pigment;
          if(trail)RPGCombatVFX.emit(this,'projectileContact839',enemy.x,enemy.y,29,projectile.color,.23,
            {material:trail,angle:Math.atan2(projectile.vy,projectile.vx)});
        }
      }
    }
  };
})();
