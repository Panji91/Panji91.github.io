const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

function setup() {
  const listeners = new Map();
  const surface = name => ({addEventListener(type, callback) {listeners.set(name + '/' + type, callback);}});
  const canvas = surface('canvas');
  canvas.getBoundingClientRect = () => ({left:20,top:30,width:800,height:600});
  class Game {
    constructor() {
      this.world = {player:{x:100,y:200,faceX:1,faceY:0}};
      this.renderer = {canvas,width:800,height:600,zoom:2,camera:{x:100,y:200}};
      this.keys = {}; this.joy = {x:0,y:0}; this.hits = [];
    }
    aim() {return {x:1,y:0,enemy:{id:'nearest-enemy'}};}
    beginWeaponAction(payload) {this.world.player.weaponAction = {...payload,kind:'basic',age:0,duration:1,releaseRatio:.5,fired:false};}
    updateWeaponAction(dt) {
      if (this.paused) return;
      const action = this.world.player.weaponAction;
      if (!action) return;
      action.age += dt;
      if (!action.fired && action.age >= .5) {action.fired = true;this.hits.push({...action.aim});}
      if (action.age >= 1) this.world.player.weaponAction = null;
    }
    joystickMove(event) {this.joy = {x:event.x,y:event.y};}
  }
  const game = new Game(), window = {...surface('window'),game};
  const document = {...surface('document'),getElementById:() => canvas};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/pankigame/game2/pixel-input.js'),'utf8'),
    {ArtisanGame:Game,window,document});
  const mouse = (x,y) => listeners.get('canvas/pointermove')({pointerType:'mouse',clientX:420+x*100,clientY:336+y*100});
  return {game,mouse,listeners};
}

test('mouse controls all eight attack directions, including front and rear', () => {
  const {game,mouse} = setup();
  game.beginWeaponAction({aim:{x:1,y:0}});
  const action = game.world.player.weaponAction;
  for (let sector=0;sector<8;sector++) {
    const angle = sector*Math.PI/4;
    mouse(Math.cos(angle),Math.sin(angle));
    assert.ok(Math.abs(action.aim.x-Math.cos(angle))<1e-9);
    assert.ok(Math.abs(action.aim.y-Math.sin(angle))<1e-9);
    assert.equal(game.world.player.weaponAction,action);
    assert.equal(action.age,0);
    assert.equal(action.fired,false);
  }
});

test('damage follows the input at release and occurs once', () => {
  const {game,mouse} = setup();
  mouse(1,0);game.beginWeaponAction({aim:{x:1,y:0}});
  game.updateWeaponAction(.49);
  mouse(0,-1);game.updateWeaponAction(.02);
  assert.equal(game.hits.length,1);
  assert.equal(game.hits[0].y,-1);
  mouse(-1,0);game.updateWeaponAction(.1);
  assert.equal(game.world.player.weaponAction.aim.x,-1);
  assert.equal(game.hits.length,1);
});

test('joystick overrides old mouse input and retains direction on release', () => {
  const {game,mouse,listeners} = setup();
  mouse(1,0);game.beginWeaponAction({});
  listeners.get('document/pointerdown')({pointerType:'touch'});
  for (let sector=0;sector<8;sector++) {
    const angle = sector*Math.PI/4;
    game.joystickMove({x:Math.cos(angle),y:Math.sin(angle)});
    assert.ok(Math.abs(game.world.player.weaponAction.aim.y-Math.sin(angle))<1e-9);
  }
  game.joystickMove({x:0,y:-1});game.joy = {x:0,y:0};
  game.updateWeaponAction(.1);
  assert.equal(game.world.player.weaponAction.aim.y,-1);
});

test('keyboard supplies eight directions before the first mouse input', () => {
  const {game} = setup();
  game.keys = {ArrowLeft:true,ArrowUp:true};
  const direction = game.aim();
  assert.ok(Math.abs(direction.x+Math.SQRT1_2)<1e-9);
  assert.ok(Math.abs(direction.y+Math.SQRT1_2)<1e-9);
  assert.equal(direction.enemy,undefined);
});

test('casts follow live input while an explicitly dragged skill keeps its chosen target', () => {
  const {game,mouse} = setup();
  mouse(1,0);
  game.world.player.weaponAction = {kind:'cast',aim:game.aim(),age:0,duration:1};
  mouse(0,1);
  assert.equal(game.world.player.weaponAction.aim.y,1);
  const manual = {x:-1,y:0,manual:true,point:{x:40,y:200}};
  game.world.player.weaponAction.aim = manual;
  mouse(0,-1);
  assert.equal(game.world.player.weaponAction.aim,manual);
  game.skillCastAim = manual;
  assert.equal(game.aim(),manual);
});

test('paused attacks do not rotate or advance', () => {
  const {game,mouse} = setup();
  mouse(1,0);game.beginWeaponAction({});game.paused = true;
  mouse(0,-1);game.updateWeaponAction(.3);
  assert.equal(game.world.player.weaponAction.aim.x,1);
  assert.equal(game.world.player.weaponAction.age,0);
});
