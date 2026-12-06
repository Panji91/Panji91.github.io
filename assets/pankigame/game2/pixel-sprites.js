'use strict';
(() => {
  const prefix = new URL('.', document.currentScript.src).href;
  const jobs = ['warrior', 'mage', 'archer', 'rogue'];
  const size = {width: 88, height: 80, foot: 75};
  const assets = {};
  const heroTravel = new WeakMap();
  const combatIdle = new WeakMap();

  function readyStance(g, actor) {
    if (g.town) { combatIdle.delete(actor); return false; }
    let state = combatIdle.get(actor);
    if (!state || state.world !== g.world) {
      state = {world:g.world, lastAttack:g.time};
      combatIdle.set(actor,state);
    }
    if (actor.weaponAction) state.lastAttack = g.time;
    return g.time-state.lastAttack < 20;
  }
  for (const [key, file] of Object.entries({hero: 'heroes.png', idle: 'hero-idle.png', walk: 'hero-walk.png', front: 'walk-front.png', rear: 'walk-rear.png',
    side: 'walk-side.png', enemy: 'encounters.png', people: 'townsfolk.png',
    bosses: 'boss-poses.png', creatures: 'creature-poses.png'})) {
    const image = new Image();
    image.src = prefix + file;
    assets[key] = image;
  }
  const ready = image => image.naturalWidth === size.width * 4 && image.naturalHeight === size.height * 4;
  const makeCanvas = (w, h) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  };
  const legacyCache = new WeakMap();
  const atlasCache = new WeakMap();
  const portraitUrls = new Map();
  const palette = {
    stroke: '#161719', metal: '#5c5a59', metalLight: '#8c8680',
    leather: '#4c3e38', skin: '#a98467', light: '#d2ae78'
  };

  function cell(image, index) {
    if (!ready(image)) return null;
    let frames = atlasCache.get(image);
    if (!frames) {frames = []; atlasCache.set(image, frames);}
    if (!frames[index]) {
      const canvas = makeCanvas(size.width, size.height);
      const context = canvas.getContext('2d');
      const x = index % 4 * size.width;
      const y = Math.floor(index / 4) * size.height;
      context.drawImage(image, x, y, size.width, size.height, 0, 0, size.width, size.height);
      frames[index] = canvas;
    }
    return frames[index];
  }

  function legacySprite(sprite, rows = 60) {
    if (!sprite?.canvas) return null;
    const origin = sprite.canvas;
    let frame = legacyCache.get(origin);
    if (!frame) {
      const width = Math.max(1, Math.round(origin.width / origin.height * rows));
      frame = makeCanvas(width, rows);
      legacyCache.set(origin, frame);
    } else if (!sprite.mutable) {
      return {...sprite, canvas: frame};
    }
    const c = frame.getContext('2d', {willReadFrequently: true});
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, frame.width, frame.height);
    c.drawImage(origin, 0, 0, frame.width, frame.height);
    const pixels = c.getImageData(0, 0, frame.width, frame.height);
    const rgba = pixels.data;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] < 110) {rgba[i + 3] = 0; continue;}
      const value = (rgba[i] * 3 + rgba[i + 1] * 6 + rgba[i + 2]) / 10;
      rgba[i + 3] = 255;
      for (let n = 0; n < 3; n++) rgba[i + n] = Math.round((rgba[i + n] * .68 + value * .20 + 8) / 12) * 12;
    }
    c.putImageData(pixels, 0, 0);
    return {...sprite, canvas: frame};
  }

  function blockShadow(c, x, y, width, scale) {
    const half = Math.max(3, Math.floor(width * scale / 2));
    const depth = Math.max(1, Math.min(6, Math.round(half * .20)));
    c.fillStyle = '#0e0e1370';
    c.fillRect(x-half+2, y-depth, half*2-3, depth*2);
    c.fillStyle = '#0c0c11a0';
    c.fillRect(x-Math.round(half*.76), y-1, Math.round(half*1.52), 3);
  }

  function paint(c, canvas, x, y, width, height, left, top, {flip = false, lean = 0, fade = 1} = {}) {
    const w = Math.round(width), h = Math.round(height);
    if (!canvas || w < 1 || h < 1) return;
    c.save();
    c.globalAlpha *= fade;
    c.translate(Math.round(x), Math.round(y));
    if (flip) c.scale(-1, 1);
    if (Math.abs(lean) >= 1) {
      for (let row = 0; row < canvas.height; row++) {
        const start = Math.round(row * h / canvas.height);
        const end = Math.round((row + 1) * h / canvas.height);
        if (start === end) continue;
        const slope = Math.round(lean * (1 - row / canvas.height));
        c.drawImage(canvas, 0, row, canvas.width, 1, Math.round(-left) + slope, Math.round(-top) + start, w, end - start);
      }
    } else {
      c.drawImage(canvas, Math.round(-left), Math.round(-top), w, h);
    }
    c.restore();
  }

  function drawAtlas(c, canvas, x, y, scale, options) {
    paint(c, canvas, x, y, size.width * scale, size.height * scale, size.width * scale / 2, size.foot * scale, options);
  }

  function drawLegacy(c, sprite, view, options = {}, rows) {
    const stage = legacySprite(sprite, rows);
    if (!stage) return false;
    const [x, y] = view.point(stage.x, stage.y);
    paint(c, stage.canvas, x, y, stage.width * view.zoom, stage.height * view.zoom,
      stage.left * view.zoom, stage.top * view.zoom, {flip: stage.flip, ...options});
    return true;
  }

  function standIn(c, x, y, scale, color) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    const s = Math.max(1, Math.round(scale));
    c.scale(s, s);
    c.fillStyle = palette.stroke;
    c.fillRect(-5,-22,10,7); c.fillRect(-8,-15,16,10); c.fillRect(-6,-6,4,6); c.fillRect(2,-6,4,6);
    c.fillStyle = color || palette.metal;
    c.fillRect(-4,-20,8,5); c.fillRect(-6,-14,12,8);
    c.fillStyle = palette.light;
    c.fillRect(1,-18,3,1);
    c.restore();
  }

  const DIRECTIONS = [
    {sheet:'side',flip:false,rear:false}, {sheet:'diagonal',flip:false,rear:false},
    {sheet:'front',flip:false,rear:false}, {sheet:'diagonal',flip:true,rear:false},
    {sheet:'side',flip:true,rear:false}, {sheet:'diagonal',flip:true,rear:true},
    {sheet:'rear',flip:false,rear:true}, {sheet:'diagonal',flip:false,rear:true}
  ];
  const IDLE_ROWS = {side: 0, front: 1, rear: 2, diagonal: 3};
  const sector = (x,y) => (Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8;
  const heroSheets = {hero: 'heroes', idle: 'hero-idle', walk: 'hero-walk',
    front: 'walk-front', side: 'walk-side', rear: 'walk-rear'};

  function heroCell(sheet, index) {
    const canvas = cell(assets[sheet], index);
    return canvas ? {canvas, sheet: heroSheets[sheet], index} : null;
  }

  function travel(actor, world, aimX, aimY) {
    const previous = heroTravel.get(actor);
    const dx = previous?.world === world ? actor.x-previous.x : 0;
    const dy = previous?.world === world ? actor.y-previous.y : 0;
    const distance = Math.hypot(dx,dy);
    const moving = Boolean(actor.moving && distance > .10 && distance < 85);
    const uninterrupted = previous?.moving && moving;
    const length = moving ? (uninterrupted ? previous.length : 0)+distance : 0;
    const way = moving ? sector(dx,dy) :
      actor.weaponAction?.aim || previous?.world !== world ? sector(aimX,aimY) : previous.way;
    const state = {world,x:actor.x,y:actor.y,moving,length,way};
    heroTravel.set(actor,state);
    return state;
  }

  function standingFrame(column, path) {
    const row = IDLE_ROWS[path.sheet];
    const stand = path.sheet === 'diagonal' && path.rear
      ? null : heroCell('idle',row*4+column);
    return stand || heroCell('hero',(path.rear ? 4 : 0)+column);
  }

  function walkingFrame(column, path, phase) {
    if(path.sheet === 'diagonal') {
      const key = (path.rear ? 8 : 0)+Math.floor(phase/2)*4+column;
      const frame = heroCell('walk',key);
      // The two passing poses keep the supporting foot at the same baseline.
      return {frame,compression:phase%2 ? .975 : 1};
    }
    const frame = heroCell(path.sheet, phase*4+column);
    return {frame,compression:1};
  }

  function hero(c, g, actor, view, {skin = g.s.classId, summoned = false} = {}) {
    const column = Math.max(0, jobs.indexOf(skin));
    const action = actor.weaponAction;
    const aimX = action?.aim?.x ?? actor.faceX ?? 1;
    const aimY = action?.aim?.y ?? actor.faceY ?? 0;
    const movement = travel(actor,g.world,aimX,aimY);
    const ready = actor === g.world.player && readyStance(g,actor) && !movement.moving && !action;
    const direction = DIRECTIONS[action ? sector(aimX,aimY) : movement.way];
    const [x, y] = view.point(actor.x, actor.y);
    const pixel = view.zoom * (summoned ? 1.78 : 2.15);
    const tookHit = !g.reducedMotion && actor.hit > 0;
    const stagger = tookHit ? Math.min(3, actor.hit * 10) : 0;
    const fade = summoned ? .62 : 1;
    const flip = direction.flip;
    blockShadow(c, x, y, 33, pixel);
    if (!summoned && globalThis.PankiWardrobe) {
      const appearance = PankiWardrobe.frame(g,actor,{moving:movement.moving,length:movement.length,ready,
        direction:action?sector(aimX,aimY):movement.way});
      if (appearance) paint(c,appearance.canvas,x,y,appearance.width*pixel,appearance.height*pixel,
        appearance.left*pixel,appearance.foot*pixel,{flip:appearance.flip,lean:-stagger,fade});
      return;
    }
    const authored = !summoned && actor === g.world.player && globalThis.PankiPixelAttacks?.frame(g,actor,{ready});
    if (authored) {
      paint(c,authored.canvas,x,y,authored.width*pixel,authored.height*pixel,
        authored.left*pixel,authored.foot*pixel,{flip:authored.flip,lean:-stagger,fade});
      return;
    }


    let compression = 1;
    let frame;
    if (action?.kind === 'basic') {
      frame = standingFrame(column,direction);
      if (!g.reducedMotion && action.duration > 0) {
        const impact = action.age/action.duration >= (action.releaseRatio ?? .45);
        compression = impact ? (action.subtype === 'hammer' ? .91 : .96) : 1;
      }
    } else if (action) {
      const release = action.releaseRatio ?? .45;
      const phase = action.duration > 0 ? action.age / action.duration : 0;
      if (phase < release) frame = heroCell('hero', 8 + column);
      else if (phase < .94) frame = heroCell('hero', 12 + column);
    } else if (movement.moving) {
      const phase = Math.floor(movement.length / [16,15,17,18][column]) % 4;
      const stride = walkingFrame(column,direction,phase);
      if (stride.frame) {
        frame = stride.frame;
        compression = stride.compression;
      }
    }
    frame ||= standingFrame(column,direction);
    if (frame) {
      let {canvas} = frame;
      let margin = 0;
      if (!summoned && g.s.gear) {
        const equipped = PankiPixelGear.compose(canvas,frame.sheet,frame.index,g.s.gear,{
          rear: direction.rear, direction: direction.sheet, actionHand: action?.hand, ready, action
        });
        if (equipped) ({canvas, margin} = equipped);
      }
      if (ready) compression = .97;
      const attacking = action?.kind === 'basic';
      const forwardLean = attacking ? (action.fired ? 4 : -2) : ready ? 2 : 0;
      const lean = (g.reducedMotion ? 0 : forwardLean) - stagger;
      paint(c,canvas,x,y,canvas.width*pixel,canvas.height*pixel*compression,
        (size.width/2+margin)*pixel,(size.foot+margin)*pixel*compression,{flip,lean,fade});
    } else standIn(c, x, y, pixel, g.cls?.color);
  }

  const monsterPalettes = [
    {swarm: 5, stalker: 4, archer: 1, specter: 2, hexer: 2, brute: 7, warrior: 0},
    {swarm: 8, stalker: 6, archer: 1, hexer: 2, brute: 7, guardian: 3},
    {swarm: 4, stalker: 4, archer: 1, frost: 9, hexer: 9, brute: 7},
    {swarm: 5, stalker: 6, archer: 0, specter: 2, hexer: 2, brute: 10},
    {swarm: 6, stalker: 4, archer: 1, pyro: 11, hexer: 2, brute: 3}
  ];
  const bosses = [3, 8, 9, 10, 11];
  const monsterScales = [1.93, 1.84, 1.96, 2.16, 1.74, 1.72, 1.69, 2.21, 2.22, 2.10, 2.20, 2.30];

  function enemy(c, g, actor, view) {
    const act = Math.max(0,Math.min(4,actor.gothicAct ?? g.s.act ?? 0));
    const [x, y] = view.point(actor.x, actor.y);
    const base = actor.boss ? bosses[act] : monsterPalettes[act]?.[actor.archetype];
    const index = base ?? (Number(actor.gothicSpecies) || 0) % 8;
    const motion = globalThis.PankiGame2MonsterMotion;
    const pose = motion.pose(g,actor,index);
    const spriteScale = view.zoom * monsterScales[index] * (actor.boss ? 1.62 : actor.guardian ? 1.20 : 1);
    let frame = null;
    if (actor.boss) {
      const row = {idle:0,windup:1,release:2,recover:0,hit:3}[pose.frame] ?? 0;
      frame = act===4 ? cell(assets.creatures,row*4) : cell(assets.bosses,row*4+act);
    } else if (pose.moving) {
      const column = {4:1,5:2,7:3}[index];
      if (column !== undefined) frame = cell(assets.creatures,pose.step*4+column);
    }
    const authored = Boolean(frame);
    frame ||= cell(assets.enemy,index);
    motion.shadow(c,x,y,actor.boss ? 43 : index===5 || index===4 ? 33 : 29,
      spriteScale,pose);
    if (actor.riftArt !== undefined &&
      drawLegacy(c,Panki800.paintedMonster834?.(g,actor,g.time),view,{flip:pose.flip},91)) return;
    if (frame) motion.draw(c,frame,x,y,spriteScale,{flip:pose.flip,pose,authored});
    else standIn(c,x,y,spriteScale,actor.tint);
  }

  const people = {
    shop: 0, healer: 1, blacksmith: 2, gambler: 3, quest: 4, scribe: 5,
    keeper: 6, runemaster: 7, pets: 8, petkeeper: 8, relicmaster: 9, riftkeeper: 10, companion: 8
  };
  function npc(c, actor, view) {
    const [x, y] = view.point(actor.x, actor.y);
    const scale = view.zoom * 1.93;
    blockShadow(c, x, y, 28, scale);
    const index = people[actor.type] ?? (actor.name?.includes('기록') ? 5 : 11);
    const frame = cell(assets.people, index);
    if (frame) drawAtlas(c, frame, x, y, scale, {});
    else standIn(c, x, y, scale, palette.leather);
  }

  function prop(c, key, actor, view, g) {
    const [x, y] = view.point(actor.x, actor.y);
    const id = key === 'portal' ? (actor.hidden || actor.kind === 'endgame' ? 13 : 12) : key === 'chest' ? 14 : 15;
    const frame = cell(assets.enemy, id);
    const scale = view.zoom * (key === 'portal' ? 2.23 : key === 'chest' ? .89 : 1.33);
    if (frame) drawAtlas(c, frame, x, y, scale, {});
    if (key === 'torch' && (!g.reducedMotion || !frame)) {
      const flame = y - Math.round(48 * scale);
      const phase = Math.floor((g.time || 0) * 10 + x) % 3;
      c.fillStyle = '#b46642';
      c.fillRect(x - 2, flame, 5, 4);
      c.fillStyle = '#ffb56c';
      c.fillRect(x, flame - phase - 2, 2, 5 + phase);
      c.fillStyle = '#f8e0a0';
      c.fillRect(x + 1, flame, 1, 3);
    }
    if (key === 'portal' && !frame) {
      c.fillStyle = '#6e6b65'; c.fillRect(x - 11,y - 30,22,30);
      c.fillStyle = '#3f696d'; c.fillRect(x - 6,y - 24,12,24);
    }
  }

  function drop(c, item, view, g) {
    const [x, y] = view.point(item.x, item.y);
    const rarity = item.item?.rarity || 0;
    const color = item.rune ? '#dec997' : item.item ? RPG_DATA.rarityColors[rarity] : '#e6b374';
    if (rarity >= 2) {
      c.fillStyle = color + '9a';
      c.fillRect(x, y - 15 - rarity * 5, 1, 12 + rarity * 5);
      c.fillRect(x - 2, y - 3, 5, 1);
    }
    if (!drawLegacy(c, Panki800.paintedDrop834?.(item, g.time), view, {}, 25)) {
      c.fillStyle = color; c.fillRect(x - 2, y - 4, 5, 3);
    }
  }

  function pet(c, g, actor, view) {
    const [x,y] = view.point(actor.x, actor.y);
    const companion = RPGExpansion.pet(g.s);
    const frame = cell(assets.people, 12 + (companion.row || 0) % 4);
    if (frame) {
      const lift = actor.moving && !g.reducedMotion ? Math.round(Math.sin(g.time * 12)) : 0;
      drawAtlas(c, frame, x, y + lift, view.zoom * .86, {flip: actor.faceX < 0});
    } else {
      c.fillStyle = palette.leather; c.fillRect(x-4,y-5,9,4);
      c.fillStyle = palette.skin; c.fillRect(x+2,y-6,4,3);
    }
  }

  function portraitImage(id) {
    if (portraitUrls.has(id)) return portraitUrls.get(id);
    const frame = cell(assets.hero, jobs.indexOf(id));
    if (!frame) return null;
    const portrait = makeCanvas(38, 38);
    const context = portrait.getContext('2d');
    context.fillStyle = '#212223'; context.fillRect(0, 0, 38, 38);
    context.drawImage(frame, 29, 16, 38, 38, 0, 0, 38, 38);
    const url = portrait.toDataURL();
    portraitUrls.set(id, url);
    return url;
  }

  const game = ArtisanGame.prototype;
  game.characterPortrait = function(card, id) {
    const canvas = this.el('canvas', 'class-portrait-art portrait831');
    canvas.width = 88; canvas.height = 80;
    const context = canvas.getContext('2d');
    const draw = () => {
      const frame = cell(assets.hero, jobs.indexOf(id));
      if (frame) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(frame, 0, 0);
      } else {
        standIn(context, size.width / 2, size.foot, 2);
      }
    };
    draw();
    if (!assets.hero.complete) assets.hero.addEventListener('load', draw, {once: true});
    card.prepend(canvas);
  };
  const previousHud = game.updateHud;
  game.updateHud = function(...args) {
    const result = previousHud.apply(this, args);
    const url = portraitImage(this.s.classId);
    const portrait = document.getElementById('portrait');
    if (portrait && url) {
      portrait.style.backgroundImage = 'url("' + url + '")';
      portrait.style.imageRendering = 'pixelated';
      portrait.style.backgroundSize = '100% 100%';
      portrait.style.backgroundPosition = 'center';
      portrait.replaceChildren();
    }
    return result;
  };
  assets.hero.addEventListener('load', () => {
    window.game?.updateHud();
  });

  function bossPortrait(canvas, g) {
    const boss = g.world.enemies.find(actor => actor.id === g.cinematic?.bossId);
    if (!canvas || !boss) return;
    const act = boss.gothicAct ?? g.s.act;
    const frame = (act===4 ? cell(assets.creatures,0) : cell(assets.bosses,act))
      || cell(assets.enemy,bosses[act] ?? 3);
    if (!frame) return;
    const c = canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    c.imageSmoothingEnabled = false;
    const scale = Math.min(canvas.width / frame.width, canvas.height / frame.height) * 1.06;
    drawAtlas(c,frame,canvas.width/2,canvas.height*.91,scale,{});
  }

  globalThis.PankiPixelSprites = {hero, enemy, npc, prop, drop, pet, bossPortrait};
})();
