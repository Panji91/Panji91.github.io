'use strict';
(() => {
  const root = new URL('.', document.currentScript.src);
  const classes = ['warrior', 'mage', 'archer', 'rogue'];
  const views = ['side', 'southeast', 'front', 'southeast', 'side', 'northeast', 'rear', 'northeast'];
  const images = new Map();
  const bodies = new Map();
  const composites = new Map();
  const twoHanded = new Set(['greatsword', 'staff', 'bow']);
  const windups = {sword:.35, axe:.5, hammer:.65, greatsword:.5, dagger:.25, claw:.3, staff:.45, wand:.3, bow:.35, crossbow:.4};
  const recoveries = {sword:.43, axe:.4, hammer:.3, greatsword:.55, dagger:.3, claw:.35, staff:.45, wand:.35, bow:.25, crossbow:.3};

  function modeFor(gear, type) {
    if (gear.mainHand?.slot === 'weapon' && gear.offHand?.slot === 'weapon') return 'dual';
    return twoHanded.has(type) ? 'two' : 'single';
  }

  function imageFor(mode, view) {
    const key = 'attack-body-' + mode + '-' + view;
    if (!images.has(key)) {
      const image = new Image();
      image.src = new URL(key + '.png', root).href;
      images.set(key, image);
    }
    return {image:images.get(key), key};
  }

  function warm(game) {
    if (globalThis.PankiWardrobe) return;
    const gear = game.s?.gear;
    if (!gear) return;
    const type = gear.mainHand?.subtype || gear.offHand?.subtype;
    const mode = modeFor(gear, type);
    for (const view of ['side', 'front', 'rear', 'southeast', 'northeast']) imageFor(mode, view);
  }

  function makeCanvas(width = 160, height = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function phaseFor(action, type) {
    if (!action) return 0;
    const release = action.releaseRatio ?? .45;
    const progress = Math.max(0, Math.min(1, action.age / action.duration));
    if (progress < release) return progress / release < (windups[type] ?? .4) ? 0 : 1;
    return (progress - release) / Math.max(.01, 1 - release) < (recoveries[type] ?? .43) ? 2 : 3;
  }

  function angleFor(type, phase, view, main, off, active) {
    if (twoHanded.has(type) && type !== 'bow') return Math.atan2(main.y - off.y, main.x - off.x);
    if (type === 'bow') return view === 'rear' ? -.12 : view === 'front' ? .12 : 0;
    const heading = {side:0, southeast:.65, front:Math.PI / 2, northeast:-.65, rear:-Math.PI / 2}[view];
    if (!active) return main.x < 80 ? Math.PI + .65 : -.65;
    const anticipation = main.x < 80 ? -2.15 : -1.05;
    return [anticipation, anticipation - .65, heading, heading + .75][phase];
  }

  function equipmentKey(gear) {
    return ['mainHand', 'offHand', 'helmet', 'armor', 'gloves', 'boots'].map(slot => {
      const item = gear[slot];
      return item ? [item.id, item.slot, item.subtype, item.name, item.look, item.rarity, item.setId] : null;
    });
  }

  function frame(game, actor, {ready = false} = {}) {
    if (globalThis.PankiWardrobe) return actor.weaponAction || ready ? PankiWardrobe.frame(game,actor,{ready}) : null;
    const action = actor.weaponAction;
    if (action && (!['basic', 'cast', 'skill'].includes(action.kind) || !(action.duration > 0))) return null;
    if (!action && !ready) return null;
    const gear = game.s.gear || {};
    const mainItem = gear.mainHand;
    const offItem = gear.offHand;
    const activeHand = action?.hand || (mainItem?.slot === 'weapon' ? 'mainHand' : 'offHand');
    const type = action?.subtype || gear[activeHand]?.subtype || 'unarmed';
    const mode = modeFor(gear, type);
    const aimX = action?.aim?.x ?? actor.faceX ?? 1;
    const aimY = action?.aim?.y ?? actor.faceY ?? 0;
    const direction = (Math.round(Math.atan2(aimY, aimX) / (Math.PI / 4)) + 8) % 8;
    const view = views[direction];
    const flip = direction >= 3 && direction <= 5;
    const rear = direction >= 5;
    const {image, key} = imageFor(mode, view);
    const guides = PankiAttackGuides[key];
    if (!image.complete || image.naturalWidth !== 640 || image.naturalHeight !== 512 || !guides) return null;
    const row = Math.max(0, classes.indexOf(game.s.classId));
    const phase = phaseFor(action, type);
    const posePhase = mode === 'dual' && activeHand === 'offHand' ? [0,2,3,1][phase] : phase;
    const index = row * 4 + posePhase;
    const sourceKey = key + '/' + index;
    if (!bodies.has(sourceKey)) {
      const canvas = makeCanvas();
      canvas.getContext('2d').drawImage(image, posePhase * 160, row * 128, 160, 128, 0, 0, 160, 128);
      bodies.set(sourceKey, canvas);
    }
    const signature = JSON.stringify([sourceKey, activeHand, phase, ready,
      Boolean(globalThis.PankiPixelCombat?.loaded()), equipmentKey(gear)]);
    if (!composites.has(signature)) {
      const guide = guides[index];
      const body = makeCanvas();
      const bodyContext = body.getContext('2d');
      bodyContext.drawImage(bodies.get(sourceKey), 0, 0);
      PankiPixelGear.dress(bodyContext, gear, {
        x:guide.main.x, y:guide.main.y, off:guide.off, headX:guide.head.x, headY:guide.head.y,
        column:row, attacking:false
      }, body, rear, view === 'front' ? 'front' : rear ? 'rear' : 'side');
      const canvas = makeCanvas(208, 176);
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = false;
      context.translate(24,48);
      const mainGrip = type === 'bow' && mode === 'two' ? guide.off : guide.main;
      const mainAngle = angleFor(mainItem?.subtype, phase, view, guide.main, guide.off, activeHand === 'mainHand');
      const offAngle = angleFor(offItem?.subtype, phase, view, guide.off, guide.main, activeHand === 'offHand');
      const mainScale = view === 'front' || view === 'rear' ? .88 : 1;
      const drawItems = () => {
        if (offItem) PankiPixelGear.held(context, offItem, guide.off.x, guide.off.y, offAngle, offItem.slot === 'shield' ? 1 : mainScale);
        if (mainItem) PankiPixelGear.held(context, mainItem, mainGrip.x, mainGrip.y, mainAngle, mainScale);
      };
      if (rear) drawItems();
      context.drawImage(body, 0, 0);
      if (!rear) drawItems();
      if (type === 'bow' && phase === 1) {
        context.strokeStyle = '#d9c9ae';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(guide.off.x, guide.off.y - 14);
        context.lineTo(guide.main.x, guide.main.y);
        context.lineTo(guide.off.x, guide.off.y + 14);
        context.stroke();
      }
      // The original painted hands cover their handles without erasing any body pixels.
      for (const grip of [guide.main, guide.off]) {
        context.drawImage(body, grip.x - 2, grip.y - 2, 5, 5, grip.x - 2, grip.y - 2, 5, 5);
      }
      if (composites.size >= 192) composites.delete(composites.keys().next().value);
      composites.set(signature, canvas);
    }
    const guide = guides[index];
    const grip = type === 'bow' ? guide.off : activeHand === 'offHand' ? guide.off : guide.main;
    const other = activeHand === 'offHand' ? guide.main : guide.off;
    const angle = angleFor(type, phase, view, grip, other, true);
    const reach = {bow:4, crossbow:28, staff:45, wand:22}[type] || 0;
    const muzzle = {x:24 + grip.x + Math.cos(angle) * reach, y:48 + grip.y + Math.sin(angle) * reach};
    return {canvas:composites.get(signature), width:208, height:176, foot:168, left:104,
      flip, reverse:false, direction, phase, posePhase, mode, profile:key, grips:guide, muzzle};
  }

  const previousHud = ArtisanGame.prototype.updateHud;
  ArtisanGame.prototype.updateHud = function(...args) {
    warm(this);
    return previousHud.apply(this, args);
  };
  if (window.game) warm(window.game);
  const previousShoot = ArtisanGame.prototype.shoot;
  ArtisanGame.prototype.shoot = function(...args) {
    const world = this.world;
    const count = world.projectiles.length;
    const result = previousShoot.apply(this, args);
    if (this.world !== world || world.projectiles.length === count) return result;
    const projectile = world.projectiles.at(-1);
    const action = this.release830 || world.player.weaponAction;
    if (projectile.enemy || !action || !['bow', 'crossbow', 'staff', 'wand'].includes(action.subtype)) return result;
    const sprite = frame(this, {...world.player, weaponAction:action});
    if (!sprite) return result;
    const handX = (sprite.muzzle.x - sprite.left) * 2.15 * (sprite.flip ? -1 : 1);
    const handHeight = (sprite.foot - sprite.muzzle.y) * 2.15 / .82;
    projectile.launch830 = {x:world.player.x + handX - projectile.x, y:world.player.y - projectile.y,
      z:Math.max(4,handHeight), life:projectile.life};
    return result;
  };
  globalThis.PankiPixelAttacks = {frame};
})();
