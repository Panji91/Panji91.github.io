'use strict';
(() => {
  const V = Panki800;
  if (typeof ArtisanGame === 'undefined') return;
  const proto = ArtisanGame.prototype;
  const original = {
    skill:proto.skill, update:proto.updateWeaponAction, begin:proto.beginWeaponAction,
    audio:proto.audio, shoot:proto.shoot, basic:proto.basic, show:proto.show
  };
  const enabled = () => V.presentation831 === 'painted' || V.mode !== 'classic' && !V.failed;
  const profile = g => V.rig830.attackProfile[g.s.classId] || V.rig830.attackProfile.warrior;
  const timedCast = g => g.world?.player?.weaponAction?.kind === 'cast';

  proto.beginWeaponAction = function(payload) {
    original.begin.call(this,payload);
    if (enabled()) this.world.player.weaponAction.releaseRatio=profile(this).release;
  };

  proto.basic = function(...args) {
    if (timedCast(this) && !this.world.player.weaponAction.fired) return;
    return original.basic.apply(this,args);
  };

  proto.skill = function(index) {
    if (!enabled()) {
      if(timedCast(this)) this.cancelWeaponAction();
      return original.skill.call(this,index);
    }
    const sk=this.cls.skills[index];
    if (!sk || this.paused || this.town || this.cinematic || this.cooldowns[index]>0) return;
    if (this.s.level<sk.level || !this.s.skills[index] || this.s.mp<sk.mp || this.skillRequiresWeapon(sk)&&!this.hasWeapon)
      return original.skill.call(this,index);
    const p=this.world.player;
    if (timedCast(this) && !p.weaponAction.fired) return;
    if (p.weaponAction?.kind==='basic'&&!p.weaponAction.fired) this.attackCd=0;
    const aim=this.aim();
    const hand=this.s.gear.mainHand?.slot==='weapon'?'mainHand':this.s.gear.offHand?.slot==='weapon'?'offHand':'mainHand';
    const item=this.s.gear[hand];
    const windup=profile(this).cast;
    p.faceX=aim.x;p.faceY=aim.y;
    p.weaponAction={kind:'cast',index,spell:sk.kind,hand,subtype:item?.subtype||'unarmed',
      aim:{...aim,point:aim.point?{...aim.point}:undefined},age:0,duration:windup+.23,
      releaseRatio:windup/(windup+.23),fired:false};
  };

  proto.updateWeaponAction = function(dt) {
    if (!timedCast(this)) return original.update.call(this,dt);
    if (this.paused) return;
    const w=this.world,p=w.player,a=p.weaponAction;
    a.age+=dt;
    if (!a.fired && a.age>=a.duration*a.releaseRatio) {
      a.fired=true;
      const previousAim=this.skillCastAim;
      const before=this.cooldowns[a.index]||0;
      this.skillCastAim=a.aim;
      this.release830=a;
      try {
        original.skill.call(this,a.index);
      } finally {
        this.release830=null;
        this.skillCastAim=previousAim;
        if(this.world===w)p.weaponAction=(this.cooldowns[a.index]||0)>before?a:null;
      }
    }
    if (p.weaponAction===a && a.age>=a.duration) p.weaponAction=null;
  };

  // Pause/menu transitions cancel queued actions before they spend mana or deal damage.
  proto.show = function(...args) {
    if(timedCast(this))this.cancelWeaponAction();
    return original.show.apply(this,args);
  };

  proto.shoot = function(dx,dy,damage,options) {
    const projectiles=this.world.projectiles,n=projectiles.length;
    const result=original.shoot.call(this,dx,dy,damage,options);
    if (!enabled() || projectiles.length===n) return result;
    const b=projectiles.at(-1);
    if (b.enemy) return result;
    const a=this.release830||this.world.player.weaponAction;
    if(a?.aim&&['bow','crossbow','staff','wand'].includes(a.subtype)){
      const p=this.world.player,[x,y,z]=V.rig830.muzzle(p,{job:this.s.classId,gear:this.s.gear,action:a,
        scale:1.12,face:Math.atan2(a.aim.y,a.aim.x)-Math.PI/2,walking:p.moving,walkDistance:p.walkDistance,t:this.time});
      b.launch830={x:x-b.x,y:y-b.y,z,life:b.life};
    }
    return result;
  };
  V.projectilePosition830 = b => {
    const start=b.launch830;
    const t=start?clamp01(1-(start.life-b.life)/.10):0;
    return [b.x+(start?.x||0)*t,b.y+(start?.y||0)*t,25+((start?.z||25)-25)*t];
  };
  const clamp01=v=>V.clamp(v,0,1);
  const synth={sword:[270,132,.11],greatsword:[188,72,.16],axe:[165,78,.15],hammer:[124,48,.18],dagger:[396,205,.08],
    claw:[315,155,.08],bow:[660,330,.095],crossbow:[475,220,.11],staff:[310,124,.19],wand:[510,235,.16]};
  const spellNote=spell=>/ice|frost|blizzard/i.test(spell)?[765,310,.16]:/fire|flame|meteor|explos/i.test(spell)?[139,57,.23]:/shadow|night|poison/i.test(spell)?[183,88,.18]:[435,188,.16];

  proto.audio = function(type) {
    if (!enabled() || !['hit','skill','impact'].includes(type)) return original.audio.call(this,type);
    if (!this.sound) return;
    try {
      const ctx=this.audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const now=ctx.currentTime;
      if(now-(this.last830Sound??-1)<.038)return;
      this.last830Sound=now;
      const action=this.release830||this.world?.player?.weaponAction;
      const subtype=action?.subtype||this.s.gear?.mainHand?.subtype;
      const [high,low,length]=type==='skill'?spellNote(this.release830?.spell||this.currentSoundSpell||''):type==='impact'?[126,64,.105]:synth[subtype]||[185,87,.12];
      this.noise830??=new WeakMap();
      let buffer=this.noise830.get(ctx);
      if(!buffer){
        buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate);
        const out=buffer.getChannelData(0);
        for(let i=0;i<out.length;i++)out[i]=Math.random()*2-1;
        this.noise830.set(ctx,buffer);
      }
      const master=ctx.createGain();
      master.gain.setValueAtTime(.001,now);
      master.gain.linearRampToValueAtTime(.08,now+.008);
      master.gain.exponentialRampToValueAtTime(.001,now+length);
      master.connect(ctx.destination);
      const pitch=ctx.createOscillator(),extra=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      pitch.type=type==='skill'?'sine':'triangle';
      pitch.frequency.setValueAtTime(high,now);
      pitch.frequency.exponentialRampToValueAtTime(low,now+length);
      filter.type='bandpass';filter.frequency.value=type==='impact'?475:high*3.1;
      filter.Q.value=.8;extra.buffer=buffer;
      pitch.connect(master);extra.connect(filter);filter.connect(master);
      pitch.onended=()=>{pitch.disconnect();extra.disconnect();filter.disconnect();master.disconnect();};
      pitch.start(now);extra.start(now);extra.stop(now+length);pitch.stop(now+length+.005);
    } catch {return original.audio.call(this,type);}
  };
})();
