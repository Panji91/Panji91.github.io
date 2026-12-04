'use strict';

const Game2Storage = Object.freeze({
  getItem(key) { return window.localStorage.getItem('game2:' + key); },
  setItem(key, value) { window.localStorage.setItem('game2:' + key, value); }
});

globalThis.Game2Boot = (() => {
  let firstFrame;
  const root = document.documentElement;
  root.classList.add('panki-pixel', 'game2-loading');

  return Object.freeze({
    schedule(draw) {
      firstFrame = draw;
    },
    start() {
      if (!firstFrame) return;
      const draw = firstFrame;
      firstFrame = null;
      root.classList.remove('game2-loading');
      requestAnimationFrame(draw);
    }
  });
})();

const RPG_ASSET_URIS = (() => {
  const spriteDir = new URL('legacy-art/', document.currentScript.src).href;
  const actors = ['warrior','mage','archer','rogue'];
  const regions = ['forest','desert','snow','coast','inferno'];
  const names = [
    'heroes.png', 'monsters.png', 'monster-variety.webp',
    'heroes-motion-v513.png', 'monsters-motion-a-v513.png', 'monsters-motion-b-v513.png',
    'walk-cycle.png', 'weapons-metal.png', 'weapons-ranged.png', 'worn-headgear.webp',
    'costume-armor.webp', 'costume-gloves.webp', 'costume-boots.webp', 'costume-sets.webp',
    'pets-v600.png', 'rift-guardians-v600.png',
    ...regions.map(region => 'mobs-' + region + '-v601.png'),
    ...actors.flatMap(actor => ['locomotion','attacks'].map(action => 'grip-' + actor + '-' + action + '-v516.png'))
  ];
  const paths = Object.fromEntries(names.map(name => [name,spriteDir+name.replace(/\.png$/, '.webp')]));
  paths['title-v600.png'] = new URL('title.webp', document.currentScript.src).href;
  return new Proxy(paths, {
    get(assets, name) { return Object.hasOwn(assets, name) ? assets[name] : ''; }
  });
})();
