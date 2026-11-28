'use strict';
// [material, motion, scale, count]. The gameplay spell kind supplies the position and lifetime.
const RPGSkillVisualProfiles = {
  // Warrior: iron edges, impacts and battlefield sigils.
  spin:['steel','sweep',1.06,3], charge:['ember','dash',1.18,4],
  guard:['holy','buff',.84,1], quake:['stone','fracture',1.23,7],
  shockwave:['stone','bolt',1.20,4], shieldwave:['holy','fan',1.03,5],
  bloodspin:['blood','whirl',1.08,3], leap:['ember','fracture',1.08,6],
  rage:['ember','buff',1.02,1], bladeRain:['steel','rain',.91,8],
  immortal:['holy','buff',1.24,1], royal:['holy','sweep',1.19,4],
  cleave:['steel','cut',1.12,2], hook:['steel','chain',.94,4],
  banner:['holy','pillar',.83,4], fissure:['stone','line',1.12,6],
  crusher:['stone','fracture',1.08,4], verdict:['holy','cut',1.27,2],

  // Mage: distinct elemental bodies and trajectories.
  fireball:['fire','bolt',1.19,5], frost:['ice','fracture',1.10,7],
  blink:['arcane','dash',.92,4], meteor:['fire','fall',1.37,5],
  chain:['lightning','chain',1.03,6], iceLance:['ice','bolt',1.18,3],
  orbital:['arcane','whirl',.95,3], blizzard:['ice','rain',1.16,7],
  manaWell:['arcane','buff',1.10,1], fireWall:['fire','line',1.22,8],
  arcaneTower:['arcane','pillar',.92,3], judgment:['lightning','fall',1.27,5],
  flameBreath:['fire','fan',1.20,6], icePetals:['ice','fan',.87,8],
  gravity:['shadow','whirl',1.05,4], comet:['ice','fall',1.32,4],
  prism:['arcane','fan',1.08,3], phoenix:['fire','pillar',1.21,4],

  // Archer: feathered shafts, winds, and rooted hazards.
  triple:['steel','fan',.90,3], trap:['thorn','fracture',.89,4],
  haste:['thorn','buff',.88,1], rain:['steel','rain',1.05,9],
  explosive:['fire','bolt',1.01,4], frostArrow:['ice','bolt',.90,3],
  venomRain:['poison','rain',1.07,7], retreat:['thorn','dash',.90,5],
  focus:['holy','buff',.96,1], ballista:['ember','pillar',1.01,2],
  piercing:['holy','bolt',1.24,2], tempest:['lightning','whirl',1.30,4],
  ricochet:['steel','chain',.95,5], rootNet:['thorn','line',1.02,7],
  boomerang:['steel','sweep',.91,2], volley:['ember','fan',1.16,6],
  hawk:['holy','pillar',.76,3], galeLine:['lightning','line',1.20,5],

  // Rogue: shorter knife edges, shadow ribbons, and toxic clouds.
  dash:['shadow','dash',.86,3], poison:['poison','mist',1.10,5],
  fan:['steel','fan',.87,7], execute:['blood','cut',1.25,2],
  shuriken:['arcane','fan',.78,6], shadowClone:['shadow','pillar',.87,2],
  venomBlade:['poison','cut',.89,2], smoke:['shadow','mist',1.13,4],
  vampire:['blood','buff',.85,1], shadowVortex:['shadow','whirl',1.13,3],
  assassinate:['shadow','dash',1.16,2], eternalNight:['shadow','mist',1.29,6],
  ambush:['thorn','dash',.93,3], toxicMist:['poison','mist',1.27,7],
  returnBlades:['steel','sweep',.94,3], shadowChain:['arcane','chain',1.20,4],
  deathMark:['blood','fall',.86,3], nightDance:['shadow','whirl',.97,4]
};
