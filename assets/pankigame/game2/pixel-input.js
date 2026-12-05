'use strict';
(() => {
  const states = new WeakMap();
  const stateFor = game => {
    if (!states.has(game)) states.set(game, {mode:'keyboard', mouse:null, last:null});
    return states.get(game);
  };
  const vector = (x, y) => {
    const length = Math.hypot(x, y);
    return length > .12 ? {x:x / length, y:y / length, manual:true, steered:true} : null;
  };

  function aim(game) {
    const player = game.world?.player;
    if (!player) return null;
    const state = stateFor(game);
    if (state.mode === 'mouse' && state.mouse) {
      const renderer = game.renderer, rect = renderer.canvas.getBoundingClientRect();
      if (rect.width && rect.height && renderer.zoom > 0) {
        const point = {
          x:renderer.camera.x + ((state.mouse.x - rect.left) * renderer.width / rect.width - renderer.width / 2) / renderer.zoom,
          y:renderer.camera.y + ((state.mouse.y - rect.top) * renderer.height / rect.height - renderer.height * .51) / renderer.zoom
        };
        const direction = vector(point.x - player.x, point.y - player.y);
        if (direction) return {...direction, point};
      }
    }
    const joystick = vector(game.joy?.x || 0, game.joy?.y || 0);
    const keys = game.keys || {};
    const keyboard = vector((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0),
      (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0));
    const direction = joystick || keyboard;
    if (direction) {
      state.last = direction;
      return direction;
    }
    return state.mode === 'touch' && state.last || vector(player.faceX, player.faceY) || {x:1,y:0,manual:true};
  }

  function steer(game) {
    const player = game.world?.player, action = player?.weaponAction;
    if (!action || game.paused || action.aim?.manual && !action.aim.steered && action.kind !== 'basic') return;
    const direction = aim(game);
    if (!direction) return;
    action.aim = direction;
    player.faceX = direction.x;
    player.faceY = direction.y;
  }

  const proto = ArtisanGame.prototype;
  const previousAim = proto.aim;
  proto.aim = function(...args) {
    return this.skillCastAim || aim(this) || previousAim.apply(this, args);
  };
  const previousBegin = proto.beginWeaponAction;
  proto.beginWeaponAction = function(payload) {
    return previousBegin.call(this, {...payload, aim:this.aim()});
  };
  const previousUpdate = proto.updateWeaponAction;
  proto.updateWeaponAction = function(dt) {
    // Resolve the hit with the latest input, without restarting the attack clock.
    steer(this);
    return previousUpdate.call(this, dt);
  };
  const previousJoystick = proto.joystickMove;
  proto.joystickMove = function(event) {
    const result = previousJoystick.call(this, event);
    stateFor(this).mode = 'touch';
    const direction = vector(this.joy.x, this.joy.y);
    if (direction) stateFor(this).last = direction;
    steer(this);
    return result;
  };

  const canvas = document.getElementById('world');
  for (const type of ['pointermove', 'pointerdown']) canvas.addEventListener(type, event => {
    if (!['mouse', 'pen'].includes(event.pointerType) || !window.game) return;
    const state = stateFor(window.game);
    state.mode = 'mouse';
    state.mouse = {x:event.clientX,y:event.clientY};
    steer(window.game);
  }, {capture:true, passive:true});
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && window.game) stateFor(window.game).mode = 'touch';
  }, {capture:true, passive:true});
  window.addEventListener('blur', () => {
    if (window.game) stateFor(window.game).mouse = null;
  });
})();
