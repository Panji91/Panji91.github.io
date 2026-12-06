const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const cwd = path.resolve(__dirname,'../..');
const {Liquid}=require(process.env.LIQUID_MODULE || 'liquidjs');
const layout=fs.readFileSync(path.join(cwd,'_layouts/pankigame-game2.html'),'utf8').replace('{% include pankigame-v604.html %}',fs.readFileSync(path.join(cwd,'_includes/pankigame-v604.html'),'utf8'));
const html=new Liquid({strictFilters:true}).parseAndRenderSync(layout);
const mime = {'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):[]});
 try {
  const mobile = process.env.GAME2_MOBILE === '1';
  const page = await browser.newPage({viewport: mobile ? {width:844,height:390} : {width:1250,height:780},hasTouch:mobile,isMobile:mobile});
  const close = id => mobile ? page.locator(id).tap() : page.locator(id).click();
  page.setDefaultTimeout(4500);
  const errors=[], requests=[], missing=[];
  page.on('pageerror',err=>errors.push(err.message+' '+err.stack?.split('\n').slice(1,3).join(' ')));
  await page.addInitScript(()=>{
    const animation = window.requestAnimationFrame;
    window.gameStarts=[];
    window.requestAnimationFrame = function(callback) {
      if(String(callback).includes('this.frame(')) window.gameStarts.push(!!window.PankiPixelSprites);
      return animation.call(this,callback);
    };
  });
  await page.route('**/*', async route=>{
    const url = new URL(route.request().url());
    if(url.hostname!=='game2.test') return route.abort();
    if(url.pathname==='/game2/') return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    const name=path.join(cwd,url.pathname);requests.push(url.pathname);
    if(!fs.existsSync(name)||!fs.statSync(name).isFile()) {missing.push(url.pathname);return route.fulfill({status:404,body:''});}
    return route.fulfill({path:name,contentType:mime[path.extname(name)]});
  });
  await page.goto('https://game2.test/game2/',{waitUntil:'load',timeout:15000});
  await page.locator('#titleScreen').waitFor({state:'visible',timeout:2000}).catch(()=>{throw Error('Title not ready: '+errors.join('\n'));});
  assert.deepEqual(errors,[]);
  assert.equal(requests.filter(path=>path.includes('/legacy-art/')).length,0,requests.filter(path=>path.includes('/legacy-art/')).join(', '));
  assert.ok(await page.evaluate(()=>gameStarts.length>0 && gameStarts.every(Boolean)));
  await page.locator('#titleTransferButton').click();
  await close('#closeDialog');
  await page.locator('#titleScreen').waitFor({state:'visible'});
  await page.locator('#gameStart').click();
  await close('#closeDialog');
  await page.locator('#titleScreen').waitFor({state:'visible'});
  await page.locator('#gameStart').click();
  await page.getByRole('button',{name:/새 캐릭터 만들기/}).click();
  await close('#closeDialog');
  assert.equal(await page.locator('#dialogTitle').textContent(),'내 캐릭터');
  await page.getByRole('button',{name:/새 캐릭터 만들기/}).click();
  await page.getByLabel('새 캐릭터 닉네임').fill('검증전사');
  await page.getByRole('button',{name:'이 캐릭터 생성'}).click({timeout:3000});
  await page.locator('#overlay').waitFor({state:'hidden'});
  const before = await page.evaluate(()=>({panel:game.panel,paused:game.paused,legacy:document.querySelectorAll('#panki3d,#panki3dLabels').length}));
  assert.deepEqual(before,{panel:null,paused:false,legacy:0});
  await page.locator('#menuButton').click();
  await close('#closeDialog');
  await page.locator('#overlay').waitFor({state:'hidden'});
  await page.locator('#bagButton').click();
  await page.locator('#overlay').waitFor({state:'visible'});
  await page.evaluate(()=>{const e=Object.entries(game.s.gear).find(([,item])=>item);game.openItemInspector(e[1],e[0]);});
  await close('#inspectClose');
  await page.locator('#itemInspector').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>game.panel),'inventory');
  await page.locator('#dialog').evaluate(dialog=>{dialog.scrollTop=dialog.scrollHeight;});
  await close('#closeDialog');
  await page.locator('#overlay').waitFor({state:'hidden'});
  await page.evaluate(()=>{game.enter(game.s.act,1);game.basic();});
  await page.waitForTimeout(500);
  assert.deepEqual(errors,[]);
  const wardrobeCoverage=await page.evaluate(async()=>{
    const sources={};
    await Promise.all(Object.keys(PankiWardrobeGuides).map(key=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{sources[key]=image;resolve();};image.onerror=()=>reject(Error('missing '+key));image.src='/assets/pankigame/game2/wardrobe/'+key+'.png';})));
    const fixture=key=>{
      const job=PankiWardrobeGuides[key].job;
      const armor=key.startsWith('legend-')?{id:key,slot:'armor',rarity:3}:key.includes('-')&&['warrior','mage','archer','rogue'].some(j=>key.startsWith(j+'-'))?{id:key,slot:'armor',name:key.endsWith('mail')?'사슬 갑옷':key,look:{material:key.split('-').at(-1)}}:{id:key,slot:'armor',setId:key};
      return {s:{classId:job,gear:{armor}}};
    };
    const actors=Object.fromEntries(Object.keys(sources).map(k=>[k,{faceX:0,faceY:1}]));
    for(const key of Object.keys(sources))PankiWardrobe.frame(fixture(key),actors[key]);
    await new Promise(r=>setTimeout(r,250));
    const oldCompose=PankiPixelGear.compose,oldDress=PankiPixelGear.dress;
    PankiPixelGear.compose=()=>{throw Error('old armor overlay used');};PankiPixelGear.dress=()=>{throw Error('old armor dress used');};
    let frames=0,pixels=0;
    const source=document.createElement('canvas');source.width=160;source.height=128;const ctx=source.getContext('2d',{willReadFrequently:true});
    const setWeapon=(g,type,dual=false)=>{g.s.gear.mainHand={id:type,slot:'weapon',subtype:type,look:{material:'iron'}};g.s.gear.offHand=dual?{id:'off',slot:'weapon',subtype:'dagger'}:null;};
    try{
      for(const key of Object.keys(sources)){
        const g=fixture(key),a=actors[key];
        const poses=[{pose:0},...[1,2,3,4].map(pose=>({pose,moving:true,length:(pose-1)*[16,15,17,18][['warrior','mage','archer','rogue'].indexOf(g.s.classId)]})),
          ...[5,6,7].map((pose,i)=>({pose,type:'sword',age:[.35,.49,.9][i]})),...[8,9,10].map((pose,i)=>({pose,type:'greatsword',age:[.35,.49,.9][i]})),{pose:11,type:'dagger',dual:true,age:.49}];
        for(let direction=0;direction<8;direction++)for(const config of poses){
          setWeapon(g,config.type||'sword',config.dual);
          a.weaponAction=config.type?{kind:'basic',subtype:config.type,hand:config.dual?'offHand':'mainHand',aim:{x:Math.cos(direction*Math.PI/4),y:Math.sin(direction*Math.PI/4)},age:config.age,duration:1,releaseRatio:.48}:null;
          const f=PankiWardrobe.frame(g,a,{direction,moving:config.moving,length:config.length});
          if(!f||f.profile!==key||f.posePhase!==config.pose||f.left!==104||f.foot!==168)throw Error('wardrobe pose mismatch '+key+' '+JSON.stringify(config)+' '+JSON.stringify(f&&{profile:f.profile,pose:f.posePhase}));
          ctx.clearRect(0,0,160,128);ctx.drawImage(sources[key],config.pose*160,f.row*128,160,128,0,0,160,128);
          const raw=ctx.getImageData(0,0,160,128).data,after=f.canvas.getContext('2d').getImageData(0,0,208,176).data;
          for(let y=0;y<128;y++)for(let x=0;x<160;x++)if(raw[(y*160+x)*4+3]===255){pixels++;if(after[((y+48)*208+x+24)*4+3]!==255)throw Error('body erased '+key);}
          frames++;
        }
        a.weaponAction=null;
        const initial=PankiWardrobe.frame(g,a,{direction:2}).canvas.toDataURL();
        g.s.gear.gloves={id:'gloves',slot:'gloves',rarity:3,look:{material:'arcane'}};
        if(initial!==PankiWardrobe.frame(g,a,{direction:2}).canvas.toDataURL())throw Error('gloves alter body '+key);
        g.s.gear.helmet={id:'helmet',slot:'helmet',name:'판금 투구',look:{material:'iron'}};
        if(initial===PankiWardrobe.frame(g,a,{direction:2}).canvas.toDataURL())throw Error('helmet ignored '+key);
        for(let row=0;row<5;row++){
          const neck=PankiWardrobeGuides[key].guides[row*12].neck;
          if(Math.abs(neck.y-79)>2)throw Error('neutral neck height changed '+key+' '+row+' '+neck.y);
        }
      }
      const c=document.createElement('canvas');c.width=600;c.height=400;const view={zoom:1,point:()=>[300,350]};
      for(const moving of [false,true]){
        game.world.player.weaponAction=null;game.world.player.moving=moving;game.world.player.x+=moving?20:0;
        PankiPixelSprites.hero(c.getContext('2d'),game,game.world.player,view);
      }
    }finally{PankiPixelGear.compose=oldCompose;PankiPixelGear.dress=oldDress;}
    return {outfits:Object.keys(sources).length,renderedFrames:frames,opaqueBodyPixels:pixels};
  });
  console.log('Full-body wardrobe checks',wardrobeCoverage);
  await page.evaluate(()=>{
    const armor={id:'wardrobe-test-armor',slot:'armor',name:'새 사슬 갑옷',look:{material:'iron'},rarity:2,level:1,stats:{defense:5}};
    const helmet={...armor,id:'wardrobe-test-helmet',slot:'helmet',name:'새 판금 투구'};
    game.s.bag.push(armor,helmet);game.openInventory();
  });
  assert.equal(await page.locator('.bag-slot[aria-label="새 사슬 갑옷"] .wardrobe-item-art').count(),1);
  assert.equal(await page.locator('.bag-slot[aria-label="새 판금 투구"] .wardrobe-item-art').count(),1);
  await page.getByRole('button',{name:'새 사슬 갑옷',exact:true}).click();
  assert.equal(await page.locator('#inspectBody .wardrobe-item-art').count(),1);
  await close('#inspectClose');
  await close('#closeDialog');

  await page.evaluate(()=>{
    game.close();game.enter(0,1);game.world.enemies=[];game.paused=false;
    game.cancelWeaponAction();game.attackCd=0;game.keys={};game.joy={x:0,y:0};
    game.moveEntity=()=>{};
    const render=PankiWardrobe.frame;
    PankiWardrobe.frame=function(g,actor,...args){
      const result=render(g,actor,...args);
      if(g===game&&actor===game.world.player&&result)window.lastRenderedAttack={direction:result.direction,profile:result.profile,flip:result.flip,phase:result.phase,row:result.row};
      return result;
    };
    const begin=game.beginWeaponAction;
    game.beginWeaponAction=function(...args){const result=begin.apply(this,args);this.world.player.weaponAction.duration=60;this.attackCd=100;return result;};
  });
  const expectedViews=['side','southeast','front','southeast','side','northeast','rear','northeast'];
  const assertSector=async sector=>{
    await page.waitForTimeout(40);
    const current=await page.evaluate(()=>({render:lastRenderedAttack,age:game.world.player.weaponAction?.age,aim:game.world.player.weaponAction?.aim,held:game.attackHeld}));
    assert.equal(current.render.direction,sector,JSON.stringify(current));
    assert.equal(current.render.row,[1,2,0,2,1,4,3,4][sector],JSON.stringify(current));
    assert.equal(current.render.flip,sector>=3&&sector<=5);
    assert.ok(current.age>0 && current.age<10,'attack was restarted or finished');
    return current;
  };
  if(!mobile){
    const point=async sector=>{
      const a=sector*Math.PI/4;
      return page.evaluate(({x,y})=>{
        const r=game.renderer,p=game.world.player,b=r.canvas.getBoundingClientRect();
        return {x:b.left+(r.width/2+(p.x-r.camera.x)*r.zoom)*b.width/r.width+x*100,
          y:b.top+(r.height*.51+(p.y-r.camera.y)*r.zoom)*b.height/r.height+y*100};
      },{x:Math.cos(a),y:Math.sin(a)});
    };
    const start=await point(0);await page.mouse.move(start.x,start.y);
    await page.keyboard.down('Space');
    await page.waitForTimeout(100);
    for(let sector=0;sector<8;sector++){
      const position=await point(sector);await page.mouse.move(position.x,position.y);
      await assertSector(sector);
    }
    await page.keyboard.up('Space');
    console.log('PC: held Space + real mouse movement switches the rendered attack through all eight sectors');
  }else{
    const stick=await page.locator('#joystick').boundingBox(),attack=await page.locator('#attackButton').boundingBox();
    const center={x:stick.x+stick.width/2,y:stick.y+stick.height/2};
    const finger={...center,id:1,radiusX:5,radiusY:5,force:1};
    const button={x:attack.x+attack.width/2,y:attack.y+attack.height/2,id:2,radiusX:5,radiusY:5,force:1};
    const client=await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
    finger.x=center.x+28;
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[finger]});
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,button]});
    for(let sector=0;sector<8;sector++){
      finger.x=center.x+28*Math.cos(sector*Math.PI/4);finger.y=center.y+28*Math.sin(sector*Math.PI/4);
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[finger,button]});
      const current=await assertSector(sector);assert.ok(current.held);
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[button]});
    await assertSector(7);
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.ok(await page.evaluate(()=>!game.attackHeld&&Math.hypot(game.joy.x,game.joy.y)<.01));
    console.log('Mobile: two actual touch pointers steer the ongoing rendered attack through all eight sectors and retain the last direction');
  }
  const hitChecks=await page.evaluate(()=>{
    const resolved=game.resolveBasicAttack;let count=0;
    game.resolveBasicAttack=function(action){count++;return resolved.call(this,action);};
    game.attackHeld=false;game.keys={};
    const actor=game.world.player;
    actor.weaponAction={kind:'basic',subtype:'bow',hand:'mainHand',duration:1,releaseRatio:.48,age:0,fired:false,damage:10,range:300,aim:{x:1,y:0}};
    const before=game.world.projectiles.length;
    game.updateWeaponAction(.479);
    if(count!==0)throw Error('early hit');
    const desired=game.aim();game.updateWeaponAction(.002);
    const shot=game.world.projectiles.at(-1);
    if(count!==1||game.world.projectiles.length!==before+1||Math.abs(shot.vx/650-desired.x)>.001||Math.abs(shot.vy/650-desired.y)>.001)throw Error('projectile ignores live aim');
    const velocity={x:shot.vx,y:shot.vy};
    game.joystickMove({clientX:0,clientY:0});game.updateWeaponAction(.1);
    if(count!==1||shot.vx!==velocity.x||shot.vy!==velocity.y)throw Error('shot was repeated or redirected after release');
    game.cancelWeaponAction();game.resolveBasicAttack=resolved;
    return {releases:count,projectileDirection:true};
  });
  console.log('Real combat release check',hitChecks);

  assert.deepEqual(errors,[]);
  assert.deepEqual(missing.filter(x=>x!='/favicon.ico'),[]);
  console.log(mobile ? 'Mobile Chromium' : 'Desktop Chromium','title, save transfer, character picker / create X, inventory / item detail X, continued play and field attack; pixel renderer only');
  console.log('Network: initialized with zero legacy-art sprite requests; optional assets load only when used');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
