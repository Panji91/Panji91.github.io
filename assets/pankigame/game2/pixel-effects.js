'use strict';

(() => {
  const TAU = Math.PI * 2;
  const palette = {
    steel: ['#3b3034', '#9a9294', '#d1c4ae', '#f4e7d0'],
    ember: ['#522b24', '#9e482e', '#e27d46', '#ffd99d'],
    blood: ['#43191e', '#81272b', '#cd4841', '#ffa177'],
    stone: ['#3e3430', '#76655a', '#a99275', '#d3b38a'],
    fire: ['#682a20', '#b84a25', '#ec8d43', '#ffdc89'],
    ice: ['#203644', '#456885', '#8bbccc', '#e0f6f2'],
    lightning: ['#30304b', '#646390', '#b3aae0', '#f6eaff'],
    arcane: ['#362640', '#674771', '#ab83bd', '#e9d3ef'],
    poison: ['#293322', '#4d6136', '#8ca14c', '#ced592'],
    thorn: ['#252e23', '#455441', '#728962', '#b8c19b'],
    shadow: ['#2e2338', '#594466', '#997da6', '#ecd5ed'],
    holy: ['#42352c', '#826a4f', '#c6a673', '#f8e3b2']
  };
  const profileOf = spell => typeof RPGSkillVisualProfiles !== 'undefined' ? RPGSkillVisualProfiles[spell] : undefined;
  const signature = effect => effect.signature || effect.spell || effect.skill;
  const radiusOf = effect => effect.radius || 42;
  const unit = value => Math.min(1, Math.max(0, value));
  const phaseOf = effect => unit(1 - effect.life / (effect.maxLife || effect.life || 1));
  const noise = n => {
    const value = Math.sin(n * 17.672 + .136) * 42371.13;
    return value - Math.floor(value);
  };
  const offset = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  const fade = (g, value) => g.reducedMotion ? .55 : value;
  const isActive = effect => effect.life > 0 && Number.isFinite(effect.x + effect.y);

  function pixel(c, x, y, width = 1, height = width) {
    c.fillRect(Math.round(x), Math.round(y), width, height);
  }

  // Rasterize on integer coordinates so diagonal edges stay crisp at any display scale.
  function line(c, from, to, color, width = 1) {
    c.fillStyle = color;
    const x = Math.round(from[0]);
    const y = Math.round(from[1]);
    const dx = Math.round(to[0]) - x;
    const dy = Math.round(to[1]) - y;
    const n = Math.max(1, Math.abs(dx), Math.abs(dy));
    const pad = Math.floor(width / 2);
    if (dy === 0) return c.fillRect(Math.min(x, x + dx) - pad, y - pad, Math.abs(dx) + width, width);
    if (dx === 0) return c.fillRect(x - pad, Math.min(y, y + dy) - pad, width, Math.abs(dy) + width);
    for (let i = 0; i <= n; i++) pixel(c, x + dx * i / n - pad, y + dy * i / n - pad, width);
  }

  function arc(c, point, start, end, color, {size = 1, dash = 0, segments = 28} = {}) {
    let previous = point(start);
    for (let i = 1; i <= segments; i++) {
      const current = point(start + i / segments * (end - start));
      if (!dash || (i - 1) % dash < dash - 1) line(c, previous, current, color, size);
      previous = current;
    }
  }

  function bracket(c, view, x, y, radius, color) {
    const [sx, sy] = view.point(x, y, 0);
    const r = Math.max(4, Math.round(radius * view.zoom));
    const l = Math.min(12, Math.max(3, Math.round(r * .22)));
    c.fillStyle = color;
    for (const ax of [-1, 1]) for (const ay of [-1, 1]) {
      const u = sx + ax * r;
      const v = sy + ay * r;
      pixel(c, u - (ax > 0 ? l : 0), v, l + 1, 1);
      pixel(c, u, v - (ay > 0 ? l : 0), 1, l + 1);
    }
  }

  function targetRing(c, view, x, y, radius, color, active = false) {
    const path = angle => view.point(...offset(x, y, angle, radius), 0);
    arc(c, path, 0, TAU, color, {size: active ? 2 : 1, dash: active ? 0 : 4, segments: 40});
  }

  function danger(c, view, shape, active, color) {
    const {x, y, radius} = shape;
    const angle = (shape.angle || 0) + (shape.rotation || 0) * Math.max(0, (shape.age || 0) - (shape.delay || 0));
    if (shape.shape === 'beam') {
      const half = shape.width * .5;
      const p = sign => offset(x, y, angle + Math.PI / 2, half * sign);
      const start = p(-1);
      const other = p(1);
      const points = [start, offset(...start, angle, shape.length), offset(...other, angle, shape.length), other, start];
      for (let i = 1; i < points.length; i++) line(c, view.point(...points[i - 1], 0), view.point(...points[i], 0), color, active ? 2 : 1);
      if (active) line(c, view.point(x, y, 1), view.point(...offset(x, y, angle, shape.length), 1), '#cda48e', 2);
      return;
    }
    if (shape.shape === 'cone') {
      const start = angle - shape.arc / 2;
      const end = angle + shape.arc / 2;
      const path = a => view.point(...offset(x, y, a, radius), 0);
      const origin = view.point(x, y, 0);
      line(c, origin, path(start), color);
      line(c, origin, path(end), color);
      arc(c, path, start, end, color, {size: active ? 2 : 1});
      return;
    }
    targetRing(c, view, x, y, radius, color, active);
    if (shape.shape === 'outside') targetRing(c, view, x, y, shape.outer || 1200, color, active);
    if (shape.shape === 'ring') targetRing(c, view, x, y, shape.inner, color, active);
  }

  function spark(c, point, colors, q, radius, direction = 0, count = 8) {
    const [x, y] = point;
    const travel = .18 + q * .7;
    for (let i = 0; i < count; i++) {
      const angle = direction + i * 2.399963;
      const r = radius * travel * (.40 + .57 * noise(i + 3));
      const u = offset(x, y, angle, r);
      const d = (1 - q) * radius * (.19 + noise(i * 2) * .20);
      line(c, u, offset(...u, angle, d), colors[q > .55 ? 1 : 2], i % 4 === 0 && q < .42 ? 2 : 1);
      if (q < .4) line(c, u, offset(...u, angle, d * .34), colors[3]);
    }
    if (q < .29) {
      const size = Math.max(2, Math.round(radius * .19 * (1 - q)));
      line(c, [x - size, y], [x + size, y], colors[3]);
      line(c, [x, y - size], [x, y + size], colors[3]);
    }
  }

  function swordArc(c, view, x, y, radius, heading, span, q, colors, z = 36) {
    const start = heading - span * .56 + q * .72;
    const count = 24;
    let previous;
    const weight = Math.max(1, Math.min(5, Math.round(radius * view.zoom * .085)));
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const a = start + f * span;
      const r = radius * (.79 + .19 * f);
      const p = view.point(...offset(x, y, a, r), z + 18 * Math.sin((f - .18) * Math.PI));
      const width = Math.max(1, Math.round(Math.sin(f * Math.PI) * weight * (.6 + .4 * (1 - q))));
      if (previous) {
        line(c, previous, p, colors[f < .25 || q > .62 ? 0 : 1], width + 1);
        if (f > .23 && q < .78) line(c, previous, p, colors[2], Math.max(1, width - 1));
        if (f > .57 && q < .5) line(c, [previous[0], previous[1] - 1], [p[0], p[1] - 1], colors[3]);
      }
      previous = p;
    }
  }

  function orbit(c, g, view, x, y, radius, colors, front, speed) {
    const phase = g.reducedMotion ? .7 : g.time * speed;
    const weight = Math.max(2, Math.min(7, Math.round(radius * view.zoom * .11)));
    for (let i = 0; i < 3; i++) {
      const seed = phase + i * TAU / 3;
      const track = radius * (.82 + i * .065);
      let previous;
      for (let j = 0; j <= 34; j++) {
        const q = j / 34;
        const a = seed + q * 1.49;
        const depth = Math.sin(a);
        const isFront = depth >= 0;
        const [u, v] = offset(x, y, a, track);
        const z = 43 + i * 5 + Math.cos(a - .4) * 12;
        const current = view.point(u, y + (v - y) * .72, z);
        if (previous && front === previous.front && front === isFront) {
          const n = Math.sin(q * Math.PI) * (.38 + q * .62);
          const w = Math.max(1, Math.round(weight * n * (front ? 1 : .59)));
          line(c, previous.point, current, colors[front ? 1 : 0], w + 1);
          if (q > .17) line(c, previous.point, current, colors[front ? 2 : 1], w);
          if (front && q > .58) line(c, [previous.point[0], previous.point[1] - 1], [current[0], current[1] - 1], colors[3]);
        }
        previous = {point: current, front: isFront};
      }
      if (front) {
        const a = seed + 1.64;
        if (Math.sin(a) < 0) continue;
        const r = track * 1.07;
        const point = view.point(x + Math.cos(a) * r, y + Math.sin(a) * r * .72, 41 + i * 5);
        c.fillStyle = colors[2];
        pixel(c, ...point, 2, 1);
      }
    }
  }

  function arrow(c, head, angle, length, colors, knife = false) {
    const tail = offset(...head, angle + Math.PI, length);
    const shaft = offset(...head, angle + Math.PI, length * .65);
    line(c, tail, head, colors[0], knife ? 3 : 2);
    line(c, shaft, head, colors[knife ? 2 : 1]);
    line(c, offset(...head, angle + Math.PI, length * .23), head, colors[3]);
    for (const side of [-1, 1]) {
      const angleTo = angle + Math.PI + side * .55;
      line(c, head, offset(...head, angleTo, Math.max(2, length * .22)), colors[2]);
      if (!knife) line(c, tail, offset(...tail, angleTo + Math.PI, 3), colors[2]);
    }
  }

  function fallingShots(c, g, view, x, y, radius, colors, behind) {
    const count = g.reducedMotion ? 5 : 10;
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963;
      const r = Math.sqrt((i + .45) / count) * radius * .89;
      const [u, v] = offset(x, y, a, r);
      const age = (fade(g, g.time * 1.74) + (i * .37) % 1) % 1;
      const ground = view.point(u, v, 0);
      if (behind) {
        if (age < .88) {
          c.fillStyle = '#282727';
          pixel(c, ground[0] - 1, ground[1], 7, 1);
          pixel(c, ground[0] + 2, ground[1] - 1, 4, 1);
        } else {
          spark(c, ground, palette.stone, (age - .88) / .12, 6, .7, 4);
        }
        continue;
      }
      const height = age < .84 ? 5 + 93 * (1 - age / .84) : 4;
      const head = view.point(u - height * .29, v, height);
      arrow(c, head, 1.02, Math.max(8, radius * view.zoom * .21), colors);
    }
  }

  function fireball(c, head, angle, size, colors, time) {
    const [x, y] = head;
    const tail = offset(x, y, angle + Math.PI, size * 2.2);
    line(c, tail, head, colors[0], Math.max(2, Math.round(size * .65)));
    line(c, offset(x, y, angle + Math.PI, size * 1.55), head, colors[1], Math.max(2, Math.round(size * .72)));
    for (let i = 0; i < 5; i++) {
      const spread = (i - 2) * .16;
      const length = size * (1 + noise(i + Math.floor(time * 15)) * 2.2);
      const end = offset(x, y, angle + Math.PI + spread, length);
      line(c, end, offset(x, y, angle + Math.PI + spread, length * .65), colors[1 + (i % 2)]);
    }
    const r = Math.max(2, Math.round(size * .39));
    c.fillStyle = colors[2];
    pixel(c, x - r, y - r + 1, r * 2 + 1, r * 2 - 1);
    pixel(c, x - r + 1, y - r, r * 2 - 1, r * 2 + 1);
    c.fillStyle = colors[3];
    pixel(c, x - r + 1, y - 1, r * 2 - 2, 3);
    pixel(c, x - 1, y - r + 1, 3, Math.max(1, r * 2 - 2));
  }

  function missile(c, g, view, projectile) {
    const spell = signature(projectile);
    const angle = Math.atan2(projectile.vy || 0, projectile.vx || 0);
    const {launch830} = projectile;
    const launch = launch830 ? unit(1 - (launch830.life - projectile.life) / .10) : 0;
    const x = projectile.x + (launch830?.x || 0) * launch;
    const y = projectile.y + (launch830?.y || 0) * launch;
    const z = 28 + ((launch830?.z || 28) - 28) * launch;
    const head = view.point(x, y, z);
    const size = Math.max(4, Math.round(radiusOf(projectile) * view.zoom));
    const material = profileOf(spell)?.[0] || (projectile.kind === 'fire' ? 'fire' : projectile.enemy ? {fire:'fire', poison:'poison', ice:'ice', frost:'ice', lightning:'lightning'}[projectile.element] || 'shadow' : 'arcane');
    if (projectile.kind === 'arrow' || projectile.kind === 'knife') {
      const knife = projectile.kind === 'knife';
      const colors = palette[profileOf(spell)?.[0]] || palette[knife ? 'shadow' : 'steel'];
      arrow(c, head, angle, Math.max(8, size * (knife ? 1.4 : 2.45)), colors, knife);
    } else {
      fireball(c, head, angle, size * (material === 'fire' ? 1.26 : .88), palette[material] || palette.arcane, fade(g, g.time));
    }
  }

  function dashTrail(c, view, f, colors, q, angle, radius) {
    const start = view.point(f.x, f.y, 38);
    const end = view.point(
      f.tx ?? f.x + Math.cos(angle) * radius * 1.12,
      f.ty ?? f.y + Math.sin(angle) * radius * 1.12,
      48
    );
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    for (let i = 0; i < 4; i++) {
      const a = .10 + i * .16 + q * .14;
      const b = Math.min(.98, a + .32);
      const lift = i * 3 - 4;
      line(c, [start[0] + dx * a, start[1] + dy * a + lift], [start[0] + dx * b, start[1] + dy * b + lift - 2], colors[i === 3 && q < .4 ? 2 : i === 1 ? 1 : 0], i % 2 ? 2 : 1);
    }
    if (q < .6) swordArc(c, view, f.tx ?? f.x, f.ty ?? f.y, radius * .54, angle, 1.7, q, colors);
  }

  function beam(c, view, f, colors, q, angle, radius) {
    const end = [f.tx ?? f.x + Math.cos(angle) * radius, f.ty ?? f.y + Math.sin(angle) * radius];
    const steps = 8;
    let previous = view.point(f.x, f.y, 34);
    for (let i = 1; i <= steps; i++) {
      const h = i / steps;
      const wiggle = i === steps ? 0 : (noise(i * 7 + Math.floor(q * 7)) - .5) * 13;
      const point = view.point(f.x + (end[0] - f.x) * h - Math.sin(angle) * wiggle, f.y + (end[1] - f.y) * h + Math.cos(angle) * wiggle, 33 - h * 9);
      line(c, previous, point, colors[1], q < .5 ? 3 : 2);
      if (q < .63) line(c, previous, point, colors[3]);
      previous = point;
    }
  }

  function shards(c, view, x, y, radius, colors, count, q, angle, type, reduced) {
    const size = Math.max(5, radius * view.zoom * .16);
    for (let i = 0; i < count; i++) {
      const a = type === 'fan' || type === 'line' ? angle + (i - (count - 1) / 2) * (type === 'line' ? .045 : .25) : i * 2.399963 + angle;
      const r = radius * (.25 + .61 * noise(i + 11)) * (.43 + q * .57);
      const [u, v] = offset(x, y, a, r);
      const pop = Math.sin(Math.PI * unit(q));
      const point = view.point(u, v, pop * (type === 'pillar' ? 75 : 32) * (.5 + .5 * noise(i * 2 + 3)));
      c.fillStyle = colors[q > .75 ? 0 : 1];
      pixel(c, point[0] - 2, point[1], Math.max(2, Math.round(size * .56)), 3);
      if (type === 'mist') {
        pixel(c, point[0] - 5, point[1] - 3, Math.max(3, Math.round(size * .68)), 2);
      } else {
        const target = offset(...point, a - .54, size * (.5 + .4 * noise(i + 1)));
        line(c, point, target, colors[1], size > 12 ? 3 : 2);
        if (q < .76) line(c, point, target, colors[2]);
        if (q < .42 && !reduced) spark(c, target, colors, q, size * .55, a, 3);
      }
    }
  }

  const hits = new WeakMap();
  function noteHit(game, actor, spell, direction, projectile, player = false) {
    const w = game.world;
    let record = hits.get(game);
    if (record?.world !== w) {
      record = {world: w, list: new Map()};
      hits.set(game, record);
    }
    const material = profileOf(spell)?.[0] || (projectile?.kind === 'fire' ? 'fire' : player ? 'blood' : 'ember');
    const action = game.release830 || w.player.weaponAction;
    const weapon = !player && !spell && action?.kind === 'basic' ? action.subtype : null;
    record.list.set(actor, {x: actor.x, y: actor.y, actor, boss: Boolean(actor.boss), at: game.time || 0, direction, material, player, weapon});
  }

  if (typeof ArtisanGame !== 'undefined') {
    const proto = ArtisanGame.prototype;
    const damage = proto.damage;
    proto.damage = function pixelDamage(actor, ...args) {
      const before = actor?.hp;
      const world = this.world;
      const spell = signature(args[1] || {}) || this.release830?.spell || this.signatureKind;
      const result = damage.call(this, actor, ...args);
      if (actor?.hp < before && this.world === world) {
        const direction = Math.atan2(actor.y - world.player.y, actor.x - world.player.x);
        noteHit(this, actor, spell, direction, args[1]);
      }
      return result;
    };
    const damagePlayer = proto.damagePlayer;
    proto.damagePlayer = function pixelPlayerDamage(...args) {
      const before = this.s.hp;
      const world = this.world;
      const result = damagePlayer.apply(this, args);
      if (this.s.hp < before && this.world === world) {
        const player = world.player;
        const source = args[1];
        const direction = source ? Math.atan2(player.y - source.y, player.x - source.x) : Math.atan2(-player.faceY || 0, -player.faceX || 1);
        noteHit(this, player, null, direction, source, true);
      }
      return result;
    };
  }

  function drawHits(c, g, view, near) {
    const record = hits.get(g);
    if (record?.world !== g.world) return;
    for (const [actor, value] of record.list) {
      const age = g.time - value.at;
      if (age > .19 || age < 0) {
        record.list.delete(actor);
        continue;
      }
      const x = actor.hp > 0 || value.player ? actor.x : value.x;
      const y = actor.hp > 0 || value.player ? actor.y : value.y;
      const scale = value.boss ? 1.55 : 1;
      if (!near(x, y, 35)) continue;
      const q = age/.19;
      if (value.weapon === 'greatsword') {
        const [sx,sy] = view.point(x,y,43*scale);
        const span = Math.max(5,32*view.zoom*scale)*(1-q);
        line(c,[sx-span,sy+span*.6],[sx+span,sy-span*.6],palette.steel[2],2);
        line(c,[sx-span*.6,sy+span*.36],[sx+span*.6,sy-span*.36],palette.steel[3]);
      } else if (value.weapon === 'hammer') {
        const point = view.point(x,y,38*scale);
        spark(c,point,palette.stone,q,Math.max(6,38*scale*view.zoom),value.direction,6);
      }
      spark(c, view.point(x + Math.cos(value.direction) * 4, y, 43 * scale), palette[value.material] || palette.ember,
        g.reducedMotion ? .32 : age / .19, Math.max(4, 25 * scale * view.zoom), value.direction, g.reducedMotion ? 4 : 7);
    }
  }

  const activeAuras = [
    ['guard', 'holy'], ['rage', 'ember'], ['haste', 'thorn'], ['focus', 'steel'], ['manaWell', 'ice'], ['vampire', 'blood']
  ];
  const zoneSpell = zone => signature(zone) || ({firewall:'fireWall', shadowvortex:'shadowVortex', orbit:'orbital'})[zone.kind] || zone.kind;
  const orbitSpells = new Set(['bloodspin', 'shadowVortex', 'orbital', 'gravity', 'tempest', 'nightDance']);
  const transientDuplicates = new Set(['vfxBurst', 'impactCue', 'vfxHit', 'vfxHurt', 'projectileContact839', 'skillLight', 'text']);

  function drawZones(c, g, view, near, front) {
    const player = g.world.player;
    const time = fade(g, g.time);
    for (const zone of g.world.zones || []) {
      if (!isActive(zone)) continue;
      const source = zone.follow && !zone.enemy ? player : zone;
      const {x, y} = source;
      const radius = radiusOf(zone);
      if (!near(x, y, radius + 100)) continue;
      if (zone.enemy || zone.kind === 'danger') {
        if (!front) danger(c, view, zone, phaseOf(zone) > .76, zone.element === 'ice' || zone.element === 'frost' ? '#9aabba' : '#b46a56');
        continue;
      }
      const spell = zoneSpell(zone);
      const [material, mode, scale, count] = profileOf(spell) || ['ember', 'fracture', 1, 4];
      const colors = palette[material];
      if (spell === 'bloodspin' || mode === 'whirl') {
        orbit(c, g, view, x, y, radius * scale, colors, front, material === 'blood' ? 6.8 : 4.6);
      } else if (mode === 'rain') {
        if (!front) bracket(c, view, x, y, radius, '#786d62');
        fallingShots(c, g, view, x, y, radius * scale, spell === 'rain' ? palette.steel : colors, !front);
      } else if (front) {
        const beat = (time * .66 + noise(x + y)) % 1;
        if (mode === 'fall') {
          const stage = phaseOf(zone);
          const h = 129 * (1 - stage);
          fireball(c, view.point(x - h * .33, y, h + 4), .94, Math.max(6, radius * view.zoom * .24), colors, time);
        } else {
          shards(c, view, x, y, radius * scale, colors, g.reducedMotion ? Math.min(4, count) : count, beat, zone.angle || 0, mode, g.reducedMotion);
        }
      } else if (mode === 'mist' || zone.kind === 'trap') {
        targetRing(c, view, x, y, radius, colors[1]);
      }
    }
  }

  function drawTransient(c, g, view, near) {
    const time = fade(g, g.time);
    const zones = new Set((g.world.zones || []).filter(isActive).map(zoneSpell));
    for (const f of g.world.fx || []) {
      if (!isActive(f) || f.impactDuplicate || transientDuplicates.has(f.kind)) continue;
      const spell = signature(f);
      if (spell && (zones.has(spell) || orbitSpells.has(spell))) continue;
      const radius = Math.max(18, radiusOf(f));
      if (!near(f.x, f.y, radius + 100)) continue;
      const q = phaseOf(f);
      const a = f.angle || 0;
      const profile = profileOf(spell);
      const [material, mode, scale, count] = profile || [f.job === 'rogue' ? 'shadow' : 'steel', 'cut', .81, 2];
      const colors = palette[material] || palette.steel;
      const isCast = f.kind === 'vfxCast' || f.kind === 'signatureCast';
      if (isCast && !spell) continue;
      if (isCast && ['bolt', 'rain', 'mist', 'fall', 'buff'].includes(mode)) continue;
      const r = Math.min(230, radius * scale);
      const p = view.point(f.x, f.y, 38);
      if (f.kind === 'vfxDash' || mode === 'dash') {
        if (f.kind !== 'signatureCast') dashTrail(c, view, f, colors, q, a, r);
      } else if (f.kind === 'link' || f.kind === 'livingBeam' || mode === 'chain') {
        beam(c, view, f, colors, q, a, r);
      } else if (f.kind === 'channel') {
        const angle = -Math.PI / 2 + Math.max(.015, q) * TAU;
        const path = a => view.point(...offset(f.x, f.y, a, radius * .71), 0);
        arc(c, path, -Math.PI / 2, angle, palette.holy[2], {size: 2, segments: 32});
      } else if (!profile && ['nova', 'vfxLand', 'arrival', 'enemyCharge'].includes(f.kind)) {
        spark(c, p, f.kind === 'arrival' ? palette.holy : palette.ember, q, Math.max(5, r * view.zoom * .22), a, 4);
      } else if (mode === 'cut' || mode === 'sweep' || f.kind === 'enemyStrike') {
        if (isCast && f.kind === 'signatureCast') continue;
        swordArc(c, view, f.x, f.y, r, a + (mode === 'sweep' ? q * .9 : 0), mode === 'sweep' ? 2.7 : 1.55, q, f.kind === 'enemyStrike' ? palette.ember : colors);
      } else if (mode === 'fall') {
        const h = 119 * (1 - q);
        fireball(c, view.point(f.x - h * .37, f.y, h + 4), 1.02, Math.max(5, r * view.zoom * .15), colors, time);
      } else if (mode === 'bolt' || f.kind === 'impact837') {
        spark(c, p, colors, q, Math.max(6, Math.min(22, r * view.zoom * .30)), a, 7);
      } else if (isCast && mode === 'fan') {
        shards(c, view, f.x, f.y, r, colors, count, q, a, mode, g.reducedMotion);
      } else {
        shards(c, view, f.x, f.y, r, colors, g.reducedMotion ? Math.min(count, 4) : count, q, a, mode, g.reducedMotion);
      }
    }
  }

  function drawAim(c, g, view) {
    const state = g.skillAim;
    if (!state || g.paused || !state.profile) return;
    const aim = g.skillAimVector(state);
    const player = g.world.player;
    const {type, range, radius, arc: spread} = state.profile;
    const color = state.cancel ? '#ba6e5b' : '#bfae87';
    const angle = Math.atan2(aim.y, aim.x);
    if (type === 'self' || type === 'ground') targetRing(c, view, player.x, player.y, type === 'self' ? radius : range, color);
    if (type === 'self') return;
    if (type === 'cone') {
      danger(c, view, {x: player.x, y: player.y, radius: range, angle, arc: spread || 1, shape: 'cone'}, false, color);
      return;
    }
    const point = ['projectile', 'retreat'].includes(type) ? offset(player.x, player.y, angle + (type === 'retreat' ? Math.PI : 0), range) : [aim.point.x, aim.point.y];
    line(c, view.point(player.x, player.y, 0), view.point(...point, 0), color);
    if (type === 'projectile') {
      arrow(c, view.point(...point, 0), angle, 9, palette.steel);
    } else {
      targetRing(c, view, ...point, radius, color);
    }
  }

  function visibleIn(c, view) {
    return (x, y, margin) => {
      const [sx, sy] = view.point(x, y, 0);
      const extra = margin * view.zoom;
      return sx >= -extra && sy >= -extra && sx <= c.canvas.width + extra && sy <= c.canvas.height + extra;
    };
  }

  globalThis.PankiPixelEffects = {
    drawBehind(c, g, view) {
      const near = visibleIn(c, view);
      if (g.world.target) {
        const {x, y} = g.world.target;
        bracket(c, view, x, y, 13, '#9d876f');
      }
      for (const hazard of g.world.bossHazards || []) {
        if (!near(hazard.x, hazard.y, (hazard.outer || hazard.length || hazard.radius || 90) + 50)) continue;
        danger(c, view, hazard, hazard.age >= hazard.delay, hazard.age >= hazard.delay ? '#d0876f' : '#b06f5f');
      }
      for (const [i, [buff, material]] of activeAuras.entries()) {
        if (!(g.buffs?.[buff] > 0)) continue;
        const [x, y] = offset(g.world.player.x, g.world.player.y, i * TAU / activeAuras.length, 35);
        const [sx, sy] = view.point(x, y, 3);
        c.fillStyle = palette[material][1];
        pixel(c, sx - 2, sy, 5, 1);
        pixel(c, sx, sy - 2, 1, 5);
        c.fillStyle = palette[material][3];
        pixel(c, sx, sy);
      }
      drawAim(c, g, view);
      drawZones(c, g, view, near, false);
    },
    drawInFront(c, g, view) {
      const near = visibleIn(c, view);
      drawZones(c, g, view, near, true);
      for (const b of g.world.projectiles || []) {
        if (isActive(b) && near(b.x, b.y, 75)) missile(c, g, view, b);
      }
      drawTransient(c, g, view, near);
      drawHits(c, g, view, near);
    }
  };
})();
