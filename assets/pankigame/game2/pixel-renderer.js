'use strict';
(() => {
  const worldArt = globalThis.PankiPixelWorld;
  const sprites = globalThis.PankiPixelSprites;
  const effects = globalThis.PankiPixelEffects;
  const renderer = RPGRenderer.prototype;
  const gameplayView = new WeakMap();

  function resolution(r) {
    const scale = r.width < 580 || r.height < 450 ? 2 : r.width > 1700 ? 3.5 : 2.6;
    const width = Math.ceil(r.width / scale), height = Math.ceil(r.height / scale);
    let view = gameplayView.get(r);
    if (!view) {
      const canvas = document.createElement('canvas');
      view = {canvas, context: canvas.getContext('2d', {alpha: false})};
      gameplayView.set(r, view);
    }
    if (view.canvas.width !== width || view.canvas.height !== height) {
      view.canvas.width = width;
      view.canvas.height = height;
    }
    return view;
  }

  const visible = (view, x, y, margin = 62) => {
    const [px, py] = view.point(x, y);
    return px > -margin && px < view.width + margin &&
      py > -margin && py < view.height + margin;
  };
  const inside = (number, size, span) => size >= span ? span / 2 : Math.max(size / 2, Math.min(span - size / 2, number));
  const coords = e => Number.isFinite(e?.x) && Number.isFinite(e?.y);
  const portalVisible = (portal, player) => !portal.hidden || Math.hypot(portal.x - player.x, portal.y - player.y) <= 210;

  function markers(c, g, view) {
    const target = g.world.target;
    if (target && !g.reducedMotion) {
      const [x, y] = view.point(target.x, target.y);
      c.fillStyle = '#c7a775af';
      for (const [dx, dy] of [[-5,0],[4,0],[0,-3],[0,3]]) c.fillRect(x + dx, y + dy, 2, 1);
    }
    const selected = g.world.enemies.find(e => e.id === g.world.selectedEnemy && e.hp > 0);
    if (!selected) return;
    const [x, y] = view.point(selected.x, selected.y);
    c.fillStyle = '#c5a16a';
    for (const dx of [-10, 8]) for (const dy of [-4, 4]) c.fillRect(x + dx, y + dy, 3, 1);
  }

  function environment(c, g, view) {
    if (g.reducedMotion || !RPGExpansion.state(g.s).settings.lighting) return;
    if (g.s.act !== 2 && g.s.act !== 4) return;
    const ash = g.s.act === 4;
    c.fillStyle = ash ? '#b7785573' : '#d3e5ed8b';
    const count = Math.min(70, Math.round(view.width * view.height / 2900));
    for (let i = 0; i < count; i++) {
      const x = ((i * 107 + g.time * (ash ? -2 : 4) + i % 3 * 12) % view.width + view.width) % view.width;
      const y = ((i * 71 + g.time * (ash ? -2 : 6)) % view.height + view.height) % view.height;
      c.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1, 1);
    }
  }

  function crispLabels(c, g, r, view) {
    const w = g.world, p = w.player;
    const place = (x,y,z) => [r.width/2+(x-r.camera.x)*r.zoom, r.height*.51+(y-r.camera.y-z*.82)*r.zoom];
    const label = (x, y, z, text, color, size = 12) => {
      if (!text || !visible(view, x, y, 30)) return;
      const [sx, sy] = place(x, y, z);
      c.font = '600 ' + size + 'px system-ui, sans-serif';
      c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3;
      c.strokeStyle = '#121315e8'; c.fillStyle = color;
      c.strokeText(text, sx, sy); c.fillText(text, sx, sy);
    };
    for (const n of w.npcs) label(n.x,n.y,110,n.name || n.label,'#e4cda6');
    for (const portal of w.portals) if (portalVisible(portal,p)) {
      label(portal.x,portal.y,115,portal.label || portal.name,'#b8ded8');
    }
    for (const enemy of w.enemies) {
      if (enemy.hp <= 0 || !visible(view, enemy.x, enemy.y, 38)) continue;
      const important = enemy.boss || enemy.elite || enemy.guardian || w.selectedEnemy === enemy.id;
      if (!important && enemy.hp >= enemy.maxHp) continue;
      const height = enemy.boss ? 171 : enemy.archetype === 'swarm' ? 80 : 114;
      const [x,y] = place(enemy.x,enemy.y,height);
      const width = enemy.boss ? 64 : important ? 44 : 33;
      if (enemy.maxHp > 0 && (important || enemy.hp < enemy.maxHp)) {
        c.fillStyle = '#171518'; c.fillRect(x-width/2-1,y-1,width+2,6);
        c.fillStyle = '#4e2323'; c.fillRect(x-width/2,y,width,4);
        c.fillStyle = enemy.boss ? '#cc874e' : '#ad5447';
        c.fillRect(x-width/2,y,width*Math.max(0,Math.min(1,enemy.hp/enemy.maxHp)),4);
      }
      if (important) label(enemy.x,enemy.y,height+9,enemy.name,'#d6af85',enemy.boss ? 13 : 11);
    }
    for (const drop of [...(w.drops || []),...(w.runeDrops || [])]) {
      const name = drop.item?.name || (drop.rune ? RPGExpansion.runes[drop.rune]?.name : '보급 물약');
      const color = drop.item ? RPG_DATA.rarityColors[drop.item.rarity] : '#d4bd8f';
      label(drop.x,drop.y,-19,name,color,11);
    }
    for (const fx of w.fx) if (fx.kind === 'text') {
      const progress = 1 - fx.life / fx.maxLife;
      c.globalAlpha = Math.min(1, fx.life * 5);
      label(fx.x,fx.y,fx.big ? 65+progress*45 : 47+progress*38,fx.text,fx.color || '#e6c494',fx.big ? 18 : 13);
      c.globalAlpha = 1;
    }
  }

  renderer.draw = function(g, dt) {
    if (g.panel === 'title' || !g.world?.player || !this.width || !this.height) {
      this.scene800?.hide();
      return;
    }
    const world = g.world, player = world.player, camera = this.camera;
    const viewState = resolution(this), canvas = viewState.canvas, c = viewState.context;
    const width = canvas.width, height = canvas.height;
    const baseZoom = this.width < 650 ? .79 : this.height < 510 ? .82 : g.town ? .88 : .99;
    this.zoom = baseZoom * (RPGExpansion.state(g.s).settings.zoom || 1);
    const focus = g.cinematic?.focus || player, smooth = Math.min(1, dt * 8);
    camera.x = inside(camera.x + (focus.x - camera.x) * smooth, this.width / this.zoom, world.w);
    camera.y = inside(camera.y + (focus.y - camera.y) * smooth, this.height / this.zoom, world.h);
    if (g.shake > 0 && !g.reducedMotion) {
      camera.x += Math.sin(g.time * 91) * g.shake * 1.7;
      camera.y += Math.cos(g.time * 79) * g.shake;
    }
    const zoom = this.zoom * width / this.width;
    const yZoom = this.zoom * height / this.height;
    const view = {
      width, height, zoom, camera,
      point: (x, y, z = 0) => [
        Math.round(width / 2 + (x - camera.x) * zoom),
        Math.round(height * .51 + (y - camera.y - z * .82) * yZoom)
      ]
    };
    c.setTransform(1,0,0,1,0,0);
    c.imageSmoothingEnabled = false;
    c.globalAlpha = 1;
    worldArt.drawGround(c, g, view);
    markers(c, g, view);
    effects.drawBehind(c, g, view);

    const layer = worldArt.scenery(g, view);
    const add = (e, draw) => {
      if (coords(e) && visible(view, e.x, e.y)) layer.push({x:e.x,y:e.y,draw});
    };
    for (const d of world.deco) {
      if (d.type === 'torch' || d.type === 'chest') add(d, ctx => sprites.prop(ctx, d.type, d, view, g));
    }
    for (const portal of world.portals) {
      if (portalVisible(portal, player)) add(portal, ctx => sprites.prop(ctx, 'portal', portal, view, g));
    }
    for (const item of [...(world.drops || []), ...(world.runeDrops || [])]) add(item, ctx => sprites.drop(ctx, item, view, g));
    for (const npc of world.npcs) add(npc, ctx => sprites.npc(ctx, npc, view));
    for (const enemy of world.enemies) if (enemy.hp > 0) add(enemy, ctx => sprites.enemy(ctx, g, enemy, view));
    for (const ally of world.allies || []) add(ally, ctx => sprites.hero(ctx, g, ally, view, {summoned:true}));
    if (world.pet) add(world.pet, ctx => sprites.pet(ctx, g, world.pet, view));
    const event = g.expansionEvent;
    if (event?.status === 'active') add(event, ctx => {
      if (event.kind === 'rescue') sprites.npc(ctx, {...event, type:'scribe'}, view);
      else sprites.prop(ctx, event.kind === 'chest' ? 'chest' : 'portal', event, view, g);
    });
    add(player, ctx => sprites.hero(ctx, g, player, view));
    for (const entity of layer.sort((a,b) => a.y-b.y)) entity.draw(c);
    effects.drawInFront(c, g, view);
    environment(c, g, view);

    if (this.scene800) this.scene800.hide();
    this.canvas.style.opacity = '1';
    const out = this.ctx;
    out.save();
    out.setTransform(1,0,0,1,0,0);
    out.globalAlpha = 1;
    out.imageSmoothingEnabled = false;
    out.drawImage(canvas, 0, 0, this.canvas.width, this.canvas.height);
    out.setTransform(this.dpr,0,0,this.dpr,0,0);
    crispLabels(out,g,this,view);
    out.restore();
    this.drawMinimap(g);
    if (g.cinematic && g.cinematic !== this.pixelCinematic) {
      sprites.bossPortrait(document.getElementById('bossPoster'),g);
      this.pixelCinematic = g.cinematic;
    }
  };

  const settings = ArtisanGame.prototype.openVisualSettings;
  ArtisanGame.prototype.openVisualSettings = function(...args) {
    const result = settings.apply(this, args);
    document.querySelectorAll('#dialogBody .v830-quality').forEach(section => section.remove());
    return result;
  };
  document.querySelector('.title-save').textContent = '도트 그래픽 · 전방향 이동과 보스 전투';
  document.getElementById('titleArtwork').src = new URL('title.webp',document.currentScript.src).href;
  document.title = '잿빛의 서약 · 도트 그래픽';
})();
