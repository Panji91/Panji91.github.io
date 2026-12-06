const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
function wardrobe(){
 class Game {updateHud(){}}
 const context={URL,Image:class{},ArtisanGame:Game,window:{},document:{currentScript:{src:'https://game.test/assets/pankigame/game2/pixel-wardrobe.js'}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/pankigame/game2/pixel-wardrobe.js'),'utf8'),context);
 return context.PankiWardrobe;
}
test('each of four classes selects four distinct full-body armor families',()=>{
 const w=wardrobe();
 for(const job of ['warrior','mage','archer','rogue']){
  const examples=[['cloth','천옷','cloth'],['leather','가죽옷','leather'],['mail','사슬 갑옷','iron'],['plate','판금갑옷','iron']];
  for(const [family,name,material]of examples)assert.equal(w.bodyKey({armor:{name,rarity:2,look:{material}}},job),job+'-'+family);
 }
});
test('legendary and eight set body designs are selected independently of item colors',()=>{
 const w=wardrobe();
 for(const job of ['warrior','mage','archer','rogue'])assert.equal(w.bodyKey({armor:{rarity:3}},job),'legend-'+job);
 for(const setId of ['iron-oath','star-archive','storm-hunt','night-pact','ancient-ward','ember-choir','horizon','abyss-promise'])assert.equal(w.bodyKey({armor:{setId}},'warrior'),setId);
});
test('sets without chest pieces activate an ensemble only at three distinct pieces',()=>{
 const w=wardrobe(),setId='storm-hunt';
 const gear={armor:{name:'가죽옷'},helmet:{setId,setPiece:1,slot:'helmet'},mainHand:{setId,setPiece:0,slot:'weapon'}};
 assert.equal(w.bodyKey(gear,'archer'),'archer-leather');
 gear.ring1={setId,setPiece:4,slot:'ring'};
 assert.equal(w.bodyKey(gear,'archer'),'storm-hunt');
 gear.ring2=gear.ring1;delete gear.helmet;
 assert.equal(w.bodyKey(gear,'archer'),'archer-leather');
});
test('glove materials and ordinary boots never paint over the full-body costume',()=>{
 const w=wardrobe(),gear={armor:{name:'판금갑옷'}};
 const before=w.bodyKey(gear,'warrior');
 gear.gloves={look:{material:'arcane'},rarity:3};gear.boots={look:{material:'leather'}};
 assert.equal(w.bodyKey(gear,'warrior'),before);
});
test('removing a helmet selects the bare head, while helmets keep their own set design',()=>{
 const w=wardrobe();assert.equal(w.headKey(null,'warrior').index,0);
 assert.equal(w.headKey({name:'사슬 두건'},'mage').index,3);
 assert.equal(w.headKey({setId:'abyss-promise'},'rogue').file,'heads-sets');
 assert.equal(w.headKey({setId:'abyss-promise'},'rogue').index,7);
});
