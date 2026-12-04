'use strict';
(() => {
  const root = '/assets/pankigame/v832/';
  // Pixel coordinates on the original 1536 x 1024 paintings, at ground level.
  const town = {
    image: 'town',
    gates: {entry:[350,830], exit:[1320,238], secret:[600,784]},
    lanes: {entry:[[350,830],[595,666],[736,487]], exit:[[1320,238],[1156,352],[965,417],[736,487]],
      secret:[[600,784],[650,630],[736,487]]},
    floor: [[102,142],[180,66],[413,77],[614,149],[682,55],[1078,50],[1181,103],[1295,146],
      [1420,75],[1490,85],[1430,195],[1453,306],[1525,389],[1514,533],[1500,747],[1414,866],
      [1235,895],[917,903],[530,900],[205,867],[100,818],[83,722],[83,425],[88,243]],
    solids: [
      [[145,207],[171,165],[233,127],[230,100],[341,81],[395,92],[471,141],[500,223],[482,286],[396,321],[335,367],[192,371],[136,333]],
      [[655,211],[671,132],[719,90],[771,90],[805,44],[999,18],[1060,56],[1085,144],[1120,188],[1114,253],[1020,273],[940,285],[904,309],[765,315],[678,282]],
      [[115,602],[146,551],[135,512],[171,468],[176,419],[217,404],[278,423],[336,449],[429,496],[479,552],[534,596],[527,650],[506,692],[453,716],[371,748],[256,725],[148,689],[111,655]],
      [[1205,156],[1240,150],[1248,135],[1272,132],[1286,163],[1282,233],[1250,255],[1211,241]],
      [[1365,176],[1386,164],[1406,183],[1423,216],[1423,273],[1406,287],[1368,269],[1358,231]],
      [[1032,503],[1080,468],[1125,469],[1140,508],[1215,505],[1230,540],[1197,552],[1100,551],[1054,536]],
      [[1021,740],[1048,717],[1120,709],[1184,748],[1200,784],[1169,804],[1100,805],[1044,784]],
      [[1320,441],[1381,397],[1421,395],[1451,368],[1527,358],[1536,481],[1488,489],[1445,468],[1403,496],[1364,488]],
      [[1382,612],[1365,579],[1415,558],[1470,555],[1510,581],[1536,621],[1516,731],[1479,737],[1440,690],[1460,643],[1439,596],[1400,626]]
    ],
    services: {shop:[338,398], healer:[870,350], blacksmith:[514,745], quest:[722,530]}
  };
  const forest = {
    image: 'forest',
    gates: {entry:[151,731], exit:[1387,230], secret:[467,209]},
    lanes: {entry:[[151,731],[150,772],[270,755],[417,658],[526,536],[650,479],[700,460]],
      exit:[[1387,230],[1310,325],[1220,353],[1030,377],[860,418],[700,460]],
      secret:[[467,209],[520,303],[558,366],[626,432],[700,460]]},
    floor:[[37,139],[136,97],[180,24],[355,41],[542,66],[835,74],[1240,56],
      [1490,74],[1497,420],[1500,680],[1487,940],[1200,985],[896,984],[609,997],[273,966],
      [105,921],[47,801],[44,600],[49,473],[25,336]],
    solids: [
      [[0,158],[57,186],[86,225],[148,213],[187,240],[225,315],[272,372],[291,440],[239,472],[167,502],[113,495],[77,471],[0,486]],
      [[218,180],[281,134],[337,115],[388,99],[395,70],[431,104],[481,106],[520,83],[559,104],[553,139],[510,148],[489,139],[447,147],[426,161],[415,221],[393,250],[340,262],[282,245],[252,222]],
      [[506,142],[531,130],[568,143],[602,186],[649,203],[677,261],[641,294],[598,288],[566,263],[524,256],[495,222]],
      [[350,0],[1181,0],[1224,124],[1266,166],[1253,195],[1207,223],[1182,279],[1112,292],[1050,296],[1006,342],[946,315],[872,329],[819,305],[775,306],[692,295],[640,271],[595,241],[572,161],[548,104],[511,97],[479,118],[431,112],[387,101]],
      [[1230,181],[1277,129],[1298,100],[1350,105],[1397,111],[1432,100],[1473,115],[1495,101],[1536,145],[1536,356],[1507,360],[1468,321],[1445,286],[1426,260],[1420,165],[1389,147],[1355,163],[1340,235],[1326,252],[1292,259],[1250,222]],
      [[886,542],[913,506],[939,489],[969,450],[989,399],[1020,405],[1052,372],[1097,391],[1102,429],[1127,393],[1183,410],[1247,462],[1268,511],[1245,563],[1190,605],[1136,613],[1073,618],[1006,599],[955,582],[915,577]],
      [[41,634],[84,612],[119,610],[149,629],[174,626],[203,595],[224,600],[231,650],[278,660],[284,707],[232,727],[195,741],[175,706],[175,679],[157,660],[140,670],[121,703],[121,762],[93,792],[46,788],[0,764],[0,643]],
      [[0,792],[58,816],[92,839],[146,825],[199,861],[262,870],[306,844],[370,858],[439,905],[457,961],[525,977],[540,1024],[0,1024]],
      [[795,869],[845,817],[915,795],[973,732],[1040,725],[1114,678],[1177,680],[1215,659],[1283,665],[1345,618],[1403,556],[1444,492],[1481,490],[1536,524],[1536,1024],[1279,1024],[1228,936],[1159,962],[1078,944],[1002,951],[953,925],[900,909],[851,926]]
    ]
  };
  const artFor = map => map?.act===0 ? map.kind==='town' ? town : map.biome==='forest' ? forest : null : null;
  const uv = ([x,y]) => [x/1536,y/1024];
  const point = (map,p) => RPGMapRegistration.point(map,uv(p));
  const images = new Map();
  const mapImage = art => {
    if (images.has(art)) return images.get(art);
    const image = new Image();
    images.set(art,image);
    image.onload = () => {
      const g = window.game;
      if (g && artFor(g.world.map)===art) g.renderer.ground=null;
    };
    image.src = root + art.image + '.webp';
    return image;
  };
  if (!globalThis.Game2Boot) [town, forest].forEach(mapImage);

  const originalGates = RPGMapRegistration.gates;
  const originalRoute = RPGMapRegistration.route;
  const originalGateApproach = RPGMapRegistration.approach;
  const originalPair = RPGEncounterRoutes.pair;
  const originalPhysical = RPGEncounterRoutes.physical;
  const originalApproach = RPGEncounterRoutes.approach;
  const originalInstall = RPGPaintedCollision.install;
  const originalBlocked = RPGTerrainActors.blocked;
  const originalGround = RPGRenderer.prototype.buildGround;

  RPGMapRegistration.gates = function(map) {
    if (artFor(map)===town) return Object.fromEntries(Object.entries(town.gates).map(([k,p])=>[k,point(map,p)]));
    return originalGates.call(this,map);
  };
  RPGMapRegistration.route = function(map) {
    if (artFor(map)===town) return [...town.lanes.entry,...[...town.lanes.exit].reverse().slice(1)].map(p=>point(map,p));
    return originalRoute.call(this,map);
  };
  RPGMapRegistration.approach = function(map,gate,distance=175) {
    const art=artFor(map);
    if(!art) return originalGateApproach.call(this,map,gate,distance);
    const lane=Object.values(art.lanes).find(points=>dist(gate,point(map,points[0]))<40);
    if(!lane) return originalGateApproach.call(this,map,gate,distance);
    const route=lane.map(p=>point(map,p));
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],length=dist(a,b);
      if(distance<=length) return {x:a.x+(b.x-a.x)*distance/length,y:a.y+(b.y-a.y)*distance/length};
      distance-=length;
    }
    return route.at(-1);
  };
  RPGEncounterRoutes.physical = function(map) {
    return artFor(map)===forest ? Object.values(forest.gates).map(uv) : originalPhysical.call(this,map);
  };
  RPGEncounterRoutes.pair = function(map) {
    if(artFor(map)===forest && map.id===10) return [1,0];
    return originalPair.call(this,map);
  };
  RPGEncounterRoutes.approach = function(map,index) {
    return artFor(map)===forest ? Object.values(forest.lanes)[index].map(p=>point(map,p)) : originalApproach.call(this,map,index);
  };

  RPGPaintedCollision.install = function(w) {
    const art = artFor(w.map);
    if (!art) return originalInstall.call(this,w);
    w.paintedScene = {
      kind:art.image,
      lanes:Object.values(art.lanes).map(lane=>lane.map(p=>point(w.map,p))),
      gates:Object.entries(art.gates).map(([name,p])=>({name,...point(w.map,p)}))
    };
    w.paintedFloor = art.floor.map(p=>point(w.map,p));
    w.paintedSolids = art.solids.map(poly=>poly.map(p=>point(w.map,p)));
    w.paintedGrid = new Map();
    for (const poly of w.paintedSolids) {
      const xs = poly.map(p=>p.x),ys = poly.map(p=>p.y);
      for (let y=Math.floor((Math.min(...ys)-30)/256);y<=Math.floor((Math.max(...ys)+30)/256);y++) {
        for (let x=Math.floor((Math.min(...xs)-30)/256);x<=Math.floor((Math.max(...xs)+30)/256);x++) {
          const key=x+','+y;
          if (!w.paintedGrid.has(key)) w.paintedGrid.set(key,[]);
          w.paintedGrid.get(key).push(poly);
        }
      }
    }
    // The authored picture already contains all large scenery. Keep interactive props.
    w.deco = w.deco.filter(d=>d.type==='torch'||d.type==='chest');
    w.terrainSolidCount=-1;
    w.navigation=null;
  };
  RPGTerrainActors.blocked = function(w,x,y,r=13) {
    if (artFor(w.map)) return RPGPaintedCollision.blocked(w,x,y,r) || gothicTerrainBlocked.call(this,w,x,y,r);
    return originalBlocked.call(this,w,x,y,r);
  };
  RPGRenderer.prototype.buildGround = function(g) {
    const w=g.world,art=artFor(w.map);
    if (!art) return originalGround.call(this,g);
    this.activeGame=g;
    if(this.registeredGround){this.registeredGround.width=1;this.registeredGround.height=1;}
    const image=mapImage(art),canvas=document.createElement('canvas'),pose=RPGMapRegistration.pose(w.map);
    canvas.width=image.naturalWidth||1536;
    canvas.height=image.naturalHeight||1024;
    const c=canvas.getContext('2d');
    c.fillStyle='#283026';c.fillRect(0,0,canvas.width,canvas.height);
    if (image.naturalWidth) {
      c.translate(pose.mirrorX?canvas.width:0,0);
      c.scale(pose.mirrorX?-1:1,1);
      c.drawImage(image,0,0);
    }
    this.registeredGround=this.ground=canvas;
  };

  const originalEnter = ArtisanGame.prototype.enter;
  ArtisanGame.prototype.enter = function(act,zone,...args) {
    const entered=originalEnter.call(this,act,zone,...args);
    if (!entered||artFor(this.world.map)!==town) return entered;
    const w=this.world;
    for (const npc of w.npcs) {
      const spot=town.services[npc.type];
      const q=RPGPaintedCollision.nearest(w,spot?point(w.map,spot):npc,20);
      if (q) Object.assign(npc,q);
    }
    return entered;
  };

  if (window.game && artFor(game.world.map)) {
    const reopen=game.panel==='classes'&&!game.hasSave;
    game.enter(game.s.act,game.s.zone,false);
    if (reopen) game.openClasses();
  }
})();
