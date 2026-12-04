'use strict';
(() => {
  const starterTypes = ['sword', 'staff', 'bow', 'dagger'];
  // Each row is one pose across the four classes. Coordinates mark the grip,
  // the tip of the baked weapon, and the far end of a staff or bow when needed.
  const grips = {
    heroes: [
      [[28,46,7,69], [37,44,30,28,38,64], [63,53,59,22,58,73], [43,58,54,68]],
      [[60,50,81,68], [61,43,64,25,57,67], [61,52,55,22,57,72], [56,55,72,64]],
      [[53,27,29,17], [34,32,25,18,43,44], [67,38,56,18,59,62], [38,53,28,60]],
      [[61,53,81,69], [32,45,35,30,29,72], [64,37,55,21,59,60], [52,53,80,47]]
    ],
    'hero-idle': [
      [[50,51,51,73], [55,42,56,28,55,73], [57,55,57,30,55,73], [49,55,55,67]],
      [[32,49,32,73], [33,44,32,22,34,73], [58,49,55,27,53,73], [35,52,37,67]],
      [[55,53,54,73], [55,43,54,23,55,73], [54,52,53,27,52,73], [56,54,61,65]],
      [[40,54,38,73], [56,44,57,29,56,72], [57,49,54,29,53,69], [47,55,50,67]]
    ],
    'hero-walk': [
      [[39,46,19,71], [33,44,29,27,34,58], [57,51,55,21,56,62], [39,55,49,63]],
      [[34,50,55,68], [57,43,61,25,55,60], [59,49,54,21,55,63], [47,55,54,62]],
      [[47,47,66,68], [55,40,64,22,54,48], [61,50,58,23,57,62], [54,54,67,62]],
      [[42,50,62,68], [57,43,61,26,57,55], [61,51,57,21,56,64], [55,54,69,50]]
    ],
    'walk-front': [
      [[38,50,30,72], [32,44,31,26,33,65], [54,49,52,23,50,68], [34,54,34,68]],
      [[37,50,30,73], [33,45,31,25,34,69], [55,49,52,24,49,69], [35,54,37,69]],
      [[40,49,32,70], [34,43,33,23,34,66], [57,50,55,20,52,70], [33,54,34,65]],
      [[36,50,29,72], [31,44,30,24,32,69], [55,50,52,20,50,70], [33,54,33,65]]
    ],
    'walk-side': [
      [[39,52,64,65], [40,41,35,25,41,59], [57,49,58,21,54,61], [42,55,59,60]],
      [[38,52,61,66], [60,45,62,24,58,67], [61,48,58,22,58,66], [55,55,66,63]],
      [[37,52,53,70], [34,44,33,24,35,65], [57,49,55,18,52,67], [37,54,25,63]],
      [[35,54,48,67], [42,45,41,23,43,68], [64,48,61,22,58,62], [49,54,62,61]]
    ],
    'walk-rear': [
      [[49,48,57,71], [60,42,61,24,59,62], [59,46,55,20,56,61], [56,52,65,62]],
      [[48,47,56,70], [56,43,56,23,56,64], [58,45,53,21,55,61], [52,52,59,62]],
      [[48,48,56,69], [55,41,56,21,56,57], [56,49,53,21,53,63], [53,52,61,61]],
      [[48,48,56,69], [55,40,56,21,55,60], [56,50,53,22,55,63], [52,53,60,62]]
    ]
  };
  // Head centers and crown heights in the same sheet order as the grips.
  const crowns = {
    heroes: [
      [[49,24],[50,26],[48,28],[56,29]], [[50,22],[45,24],[47,26],[49,26]],
      [[53,24],[48,26],[46,26],[62,32]], [[54,28],[49,27],[46,29],[62,32]]
    ],
    'hero-idle': [
      [[45,22],[44,18],[45,19],[46,26]], [[45,25],[46,22],[42,19],[45,26]],
      [[41,25],[42,20],[40,22],[46,26]], [[45,22],[44,18],[45,19],[46,26]]
    ],
    'hero-walk': [
      [[58,21],[47,23],[47,24],[52,26]], [[50,21],[44,24],[46,23],[49,24]],
      [[44,21],[45,22],[46,23],[54,25]], [[39,21],[44,24],[43,26],[55,25]]
    ],
    'walk-front': [
      [[54,25],[44,22],[41,22],[43,29]], [[53,25],[44,22],[41,22],[45,25]],
      [[55,24],[46,19],[46,22],[44,26]], [[53,23],[43,21],[43,24],[43,26]]
    ],
    'walk-side': [
      [[49,23],[48,22],[47,26],[52,26]], [[47,23],[50,23],[50,24],[57,26]],
      [[50,22],[45,23],[45,25],[52,26]], [[48,24],[54,27],[49,27],[55,27]]
    ],
    'walk-rear': [
      [[36,23],[47,22],[45,22],[48,25]], [[36,24],[43,25],[43,24],[43,25]],
      [[36,23],[47,23],[42,24],[46,26]], [[36,24],[44,24],[45,26],[44,26]]
    ]
  };
  const materials = {
    iron: ['#8a9699', '#7c8a98', '#a3977c', '#787b81'],
    leather: ['#815e45', '#697b5a', '#885c56', '#947648'],
    arcane: ['#737eaf', '#6d999a', '#9479ad', '#ad956b'],
    obsidian: ['#59636e', '#555b79', '#78586a', '#5d695d'],
    steel: ['#a0a2a8'], bone: ['#b4a18b'], silver: ['#aeb7c4'], gold: ['#bd9659'],
    wood: ['#906749'], cloth: ['#717486'], crystal: ['#80a3a9'], runic: ['#7e90a7']
  };
  const dyes = new Map();
  const setFinishes = {
    'iron-oath':['#788c99','#ded1a4'], 'star-archive':['#696296','#abcfe1'],
    'storm-hunt':['#647b51','#dbbe77'], 'night-pact':['#58455f','#c495be'],
    'ancient-ward':['#817d66','#a9c6a1'], 'ember-choir':['#8d5144','#f4bf73'],
    horizon:['#6b8289','#ecd09a'], 'abyss-promise':['#414f63','#9694d5']
  };
  const wornSlots = ['helmet', 'armor', 'gloves', 'boots'];
  const bases = new WeakMap();
  const composites = new WeakMap();
  const thumbnails = new Map();
  const makeCanvas = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  };
  const angle = (x, y) => Math.atan2(y, x);
  const lookIndex = value => Number.isInteger(value) && value >= 0 && value < 4 ? value : 0;
  const dyeKey = item => `${item.look?.material || 'iron'}/${lookIndex(item.look?.tone)}/${item.rarity || 0}/${item.setId || ''}`;

  function shade(color, amount) {
    const rgb = Number.parseInt(color.slice(1), 16);
    return '#' + [16,8,0].map(shift => {
      const channel = (rgb >> shift) & 255;
      return Math.max(0, Math.min(255, channel+amount)).toString(16).padStart(2,'0');
    }).join('');
  }

  function paletteFor(item) {
    const key = dyeKey(item);
    if (!dyes.has(key)) {
      const material = item.look?.material;
      const colors = Object.hasOwn(materials,material) ? materials[material] : materials.iron;
      const finish = Object.hasOwn(setFinishes,item.setId) ? setFinishes[item.setId] : null;
      const color = finish?.[0] || colors[lookIndex(item.look?.tone)] || colors[0];
      const trim = finish?.[1] || (item.rarity > 0 ? RPG_DATA.rarityColors[item.rarity] : null);
      dyes.set(key,{color, light:shade(color,42), dark:shade(color,-38), trim:trim || '#b5986a'});
    }
    return dyes.get(key);
  }

  function distance(x, y, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  }

  function guideFor(sheet, index) {
    const column = index % 4;
    const row = Math.floor(index / 4);
    const [x, y, tx, ty, bx, by] = grips[sheet][row][column];
    const [headX, headY] = crowns[sheet][row][column];
    const attacking = sheet === 'heroes' && index >= 8;
    const forward = column === 2 && attacking ? 0 : angle(tx - x, ty - y);
    return {x, y, tx, ty, bx, by, column, attacking, forward, headX, headY};
  }

  function removeDetachedPixels({data, width, height}, grip) {
    const seen = new Uint8Array(width * height);
    const queue = new Int16Array(seen.length);
    let silhouette = [];
    const components = [];
    for (let start = 0; start < seen.length; start++) {
      if (seen[start] || data[start * 4 + 3] < 128) continue;
      let count = 1;
      let holdsWeapon = false;
      queue[0] = start;
      seen[start] = 1;
      for (let step = 0; step < count; step++) {
        const point = queue[step];
        const x = point % width, y = Math.floor(point / width);
        if (Math.abs(x-grip.x) <= 2 && Math.abs(y-grip.y) <= 2) holdsWeapon = true;
        for (let ny = Math.max(0,y-1); ny <= Math.min(height-1,y+1); ny++) {
          for (let nx = Math.max(0,x-1); nx <= Math.min(width-1,x+1); nx++) {
            const next = nx + ny * width;
            if (seen[next] || data[next * 4 + 3] < 128) continue;
            seen[next] = 1;
            queue[count++] = next;
          }
        }
      }
      const points = queue.slice(0, count);
      if (points.length > silhouette.length) silhouette = points;
      components.push({points, holdsWeapon});
    }
    for (const {points, holdsWeapon} of components) {
      if (points === silhouette) continue;
      for (const point of points) {
        const atGrip = holdsWeapon && Math.abs(point % width-grip.x) <= 2 && Math.abs(Math.floor(point/width)-grip.y) <= 2;
        if (!atGrip) data[point * 4 + 3] = 0;
      }
    }
  }

  function bareFrame(frame, guide) {
    if (bases.has(frame)) return bases.get(frame);
    const canvas = makeCanvas(frame.width, frame.height);
    const context = canvas.getContext('2d', {willReadFrequently: true});
    context.drawImage(frame, 0, 0);
    const source = context.getImageData(0, 0, canvas.width, canvas.height);
    const {x, y, tx, ty, bx, by, column, attacking} = guide;
    for (let py = 0; py < canvas.height; py++) for (let px = 0; px < canvas.width; px++) {
      const offset = (py * canvas.width + px) * 4;
      if (!source.data[offset + 3] || Math.hypot(px - x, py - y) < 2.5) continue;
      const distanceToTip = distance(px, py, x, y, tx, ty);
      let remove;
      if (column === 1) {
        remove = distanceToTip < 2.6 || Math.hypot(px - tx, py - ty) < 5.8 || distance(px, py, x, y, bx, by) < 2.4;
      } else if (column === 2) {
        // The limb of the bow curves away from the body between its ends and grip.
        const crown = Math.max(1, (x - Math.max(tx, bx)) * .58);
        const outerX = x + crown;
        remove = distance(px, py, tx, ty, outerX, (ty + y) / 2) < 2.6 ||
          distance(px, py, outerX, (ty + y) / 2, x, y) < 2.6 ||
          distance(px, py, x, y, outerX, (by + y) / 2) < 2.6 ||
          distance(px, py, outerX, (by + y) / 2, bx, by) < 2.6 ||
          (px >= x - 7 && distance(px, py, tx, ty, bx, by) < 1.45);
        if (attacking && px >= x - 15 && py >= y - 2 && py <= y + 2) remove = true;
      } else {
        const length = Math.hypot(tx - x, ty - y);
        const travel = Math.min(1, Math.hypot(px - x, py - y) / (length || 1));
        const width = column === 0 ? 6.2 - travel * 1.5 : 3.2;
        remove = distanceToTip < width;
      }
      if (remove) source.data[offset + 3] = 0;
    }
    removeDetachedPixels(source, guide);
    context.putImageData(source, 0, 0);
    bases.set(frame, canvas);
    return canvas;
  }

  function polygon(c, fill, points) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    c.closePath();
    c.fill();
  }

  const outline = '#242022';
  const wood = '#765643';
  const weaponArt = {
    sword: (c, palette) => blade(c, palette, 31, 1.5),
    greatsword: (c, palette) => blade(c, palette, 39, 5, -9),
    dagger: (c, palette) => blade(c, palette, 15, 2),
    axe(c, {color, light, trim}) {
      shaft(c, -7, 23, trim);
      polygon(c, outline, [[15,-2],[18,-9],[27,-11],[32,-7],[29,1],[24,5],[18,4]]);
      polygon(c, color, [[18,-2],[20,-8],[27,-9],[30,-6],[27,0],[23,3],[20,2]]);
      polygon(c, light, [[22,-8],[27,-9],[30,-6],[27,0],[27,-5]]);
    },
    hammer(c, {color, light, trim}) {
      shaft(c, -8, 23, trim);
      polygon(c, outline, [[17,-8],[27,-8],[30,-4],[30,6],[26,8],[17,6],[15,1]]);
      polygon(c, color, [[18,-6],[26,-6],[28,-3],[28,5],[25,6],[18,4],[17,0]]);
      polygon(c, light, [[18,-6],[26,-6],[28,-3],[27,-1],[24,-3],[18,-3]]);
    },
    staff(c, {color, light, trim}) {
      shaft(c, -24, 25, trim);
      polygon(c, outline, [[21,-3],[24,-7],[31,-7],[35,-3],[35,3],[31,7],[25,6],[21,3]]);
      polygon(c, color, [[23,-2],[26,-5],[31,-5],[33,-2],[33,2],[30,5],[26,4],[23,2]]);
      c.fillStyle = light;
      c.fillRect(27,-2,4,3);
    },
    wand(c, {color, light, trim}) {
      shaft(c, -4, 14, trim);
      polygon(c, outline, [[11,0],[15,-5],[20,-3],[22,0],[19,4],[15,5]]);
      polygon(c, color, [[13,0],[16,-3],[19,-2],[20,0],[18,3],[16,3]]);
      c.fillStyle = light;
      c.fillRect(16,-2,2,2);
    },
    bow(c, {color, trim}) {
      polygon(c, trim, [[-8,-18],[-7,-17],[-6,18],[-7,18]]);
      polygon(c, outline, [[-9,-20],[-2,-17],[4,-9],[5,0],[3,11],[-1,17],[-8,21],[-9,19],[-3,13],[0,6],[1,-2],[-1,-10],[-6,-16]]);
      polygon(c, color, [[-8,-18],[-3,-15],[3,-8],[3,2],[1,11],[-3,16],[-7,19],[-3,13],[0,6],[1,-2],[-1,-10]]);
    },
    crossbow(c, {color, light, trim}) {
      shaft(c, -8, 19, trim);
      polygon(c, outline, [[7,-4],[5,-9],[0,-13],[1,-15],[8,-12],[13,-5],[14,3],[9,10],[2,14],[0,12],[6,7],[8,2]]);
      polygon(c, color, [[8,-4],[6,-9],[2,-13],[7,-11],[12,-4],[13,2],[8,9],[2,12],[7,7],[10,0]]);
      polygon(c, trim, [[1,-13],[2,-12],[3,12],[2,13]]);
      c.fillStyle = light;
      c.fillRect(14,-1,7,1);
    },
    claw(c, {color, trim}) {
      polygon(c, outline, [[-4,-5],[3,-6],[7,-4],[7,5],[1,7],[-5,4]]);
      polygon(c, trim, [[-3,-4],[3,-4],[5,-3],[5,4],[1,5],[-3,3]]);
      for (const y of [-4, 0, 4]) {
        polygon(c, outline, [[3,y-2],[12,y-3],[17,y-1],[15,y+2],[5,y+2]]);
        polygon(c, color, [[4,y-1],[12,y-2],[15,y-1],[12,y+1],[5,y+1]]);
      }
    },
    shield(c, {color, light, trim}) {
      polygon(c, outline, [[-10,-10],[0,-13],[10,-10],[9,4],[5,10],[0,14],[-6,10],[-10,3]]);
      polygon(c, trim, [[-9,-9],[0,-11],[9,-9],[8,3],[4,9],[0,12],[-5,9],[-8,3]]);
      polygon(c, color, [[-7,-8],[0,-9],[7,-8],[6,3],[3,7],[0,9],[-3,7],[-6,2]]);
      polygon(c, light, [[0,-5],[4,-1],[0,3],[-4,-1]]);
    }
  };

  function shaft(c, from, to, trim) {
    c.fillStyle = outline; c.fillRect(from, -3, to - from, 6);
    c.fillStyle = wood; c.fillRect(from + 1, -2, to - from - 2, 4);
    c.fillStyle = trim; c.fillRect(from + 1, -2, to - from - 2, 1);
  }

  function blade(c, {color, light, trim}, length, width, hilt = -5) {
    shaft(c, hilt, 5, trim);
    polygon(c, outline, [[2,-width-2],[length-6,-width-2],[length,0],[length-6,width+2],[2,width+2]]);
    polygon(c, color, [[4,-width],[length-7,-width],[length-2,0],[length-7,width],[4,width]]);
    polygon(c, light, [[4,-width],[length-7,-width],[length-2,0],[length-8,-width+1],[4,-width+1]]);
    c.fillStyle = trim; c.fillRect(1,-width-3,2,2*width+6);
  }

  const equipmentType = item => item?.slot === 'shield' ? 'shield' : item?.subtype;

  function drawEquipment(c, item, x, y, radians, scale = 1) {
    const type = equipmentType(item);
    if (!Object.hasOwn(weaponArt, type)) return;
    if (globalThis.PankiPixelCombat?.weapon(c,item,x,y,radians,scale,paletteFor(item))) return;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(type === 'shield' ? 0 : radians);
    c.scale(scale, scale);
    weaponArt[type](c, paletteFor(item));
    c.restore();
  }

  function thumbnail(canvas, item) {
    const type = equipmentType(item);
    if (!Object.hasOwn(weaponArt,type)) return;
    if (canvas.parentElement?.tagName === 'SPAN') {
      canvas.parentElement.style.backgroundImage = 'none';
      canvas.parentElement.style.filter = 'none';
    }
    const key = type+'/'+dyeKey(item)+'/'+Boolean(globalThis.PankiPixelCombat?.loaded());
    if (!thumbnails.has(key)) {
      const sprite = makeCanvas(68,68);
      const context = sprite.getContext('2d', {willReadFrequently:true});
      drawEquipment(context,item,26,42,type === 'bow' || type === 'crossbow' ? 0 : -.83);
      const pixels = context.getImageData(0,0,sprite.width,sprite.height);
      let x0 = sprite.width, y0 = sprite.height, x1 = 0, y1 = 0;
      for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) {
        const i = (y*sprite.width+x)*4+3;
        pixels.data[i] = pixels.data[i] >= 128 ? 255 : 0;
        if (!pixels.data[i]) continue;
        x0 = Math.min(x0,x); y0 = Math.min(y0,y);
        x1 = Math.max(x1,x); y1 = Math.max(y1,y);
      }
      context.putImageData(pixels,0,0);
      thumbnails.set(key,{sprite, x0, y0, width:x1-x0+1, height:y1-y0+1});
    }
    const {sprite, x0, y0, width, height} = thumbnails.get(key);
    const c = canvas.getContext('2d');
    const scale = Math.min(canvas.width*.86/width,canvas.height*.86/height);
    const w = Math.round(width*scale), h = Math.round(height*scale);
    c.clearRect(0,0,canvas.width,canvas.height);
    c.imageSmoothingEnabled = false;
    c.drawImage(sprite,x0,y0,width,height,Math.round((canvas.width-w)/2),Math.round((canvas.height-h)/2),w,h);
  }

  function garmentStyle(item) {
    const name = item.name || '';
    if (name.includes('가죽')) return 'leather';
    if (name.includes('판금') || name.includes('수호자의 투구')) return 'plate';
    if (name.includes('흑철') || name.includes('잿빛 흉갑')) return 'obsidian';
    if (['cloth','arcane','runic','crystal'].includes(item.look?.material)) return 'cloth';
    if (item.look?.material === 'leather') return 'leather';
    return item.look?.material === 'obsidian' ? 'obsidian' : 'plate';
  }

  const armorArt = {
    leather(c, {color, dark, light, trim}, variant) {
      polygon(c, outline, [[-15,2],[-9,-5],[8,-5],[15,1],[11,12],[10,21],[-11,21],[-12,10]]);
      polygon(c, color, [[-12,2],[-8,-3],[8,-3],[12,2],[9,12],[8,19],[-9,19],[-10,8]]);
      polygon(c, dark, [[-10,0],[-6,-2],[4,16],[2,19],[-2,16]]);
      polygon(c, trim, [[-10,0],[-8,-1],[4,15],[1,17]]);
      c.fillStyle = light; c.fillRect(-8,2,3,1); c.fillRect(5,2,3,1);
      c.fillStyle = dark; c.fillRect(5,7,4,1); c.fillRect(3,10,4,1); c.fillRect(-6,14,4,1);
      c.fillStyle = trim; c.fillRect(variant-2,16,4,3);
    },
    plate(c, {color, dark, light, trim}, variant) {
      polygon(c, outline, [[-18,3],[-15,-4],[-7,-6],[7,-6],[15,-4],[18,3],[12,11],[10,21],[-10,21],[-12,11]]);
      polygon(c, color, [[-15,3],[-13,-2],[-6,-3],[6,-3],[13,-2],[15,3],[9,9],[8,18],[-8,18],[-9,9]]);
      polygon(c, dark, [[-9,7],[0,12],[9,7],[7,18],[-7,18]]);
      polygon(c, light, [[-14,1],[-11,-2],[-6,-2],[-8,3],[-12,4]]);
      polygon(c, light, [[6,-2],[11,-2],[14,1],[12,4],[8,3]]);
      polygon(c, trim, [[-8,3],[0,7],[8,3],[6,6],[0,10],[-6,6]]);
      c.fillStyle = light; c.fillRect(-5,13-variant,10,1);
      c.fillStyle = color; c.fillRect(-6,13,12,1); c.fillRect(-5,16,10,1);
    },
    cloth(c, {color, dark, light, trim}, variant) {
      polygon(c, outline, [[-13,-3],[-5,-7],[5,-7],[13,-3],[10,11],[15,24],[5,27],[0,23],[-5,27],[-15,24],[-10,11]]);
      polygon(c, color, [[-11,-2],[-4,-5],[4,-5],[11,-2],[8,11],[12,23],[5,24],[0,20],[-5,24],[-12,23],[-8,11]]);
      polygon(c, dark, [[0,-4],[4,0],[2,12],[6,23],[3,23],[-2,16],[-3,5]]);
      polygon(c, trim, [[-4,-4],[-2,-3],[-3,14],[-6,22],[-8,22],[-5,14]]);
      c.fillStyle = light; c.fillRect(2,6+variant,3,3);
      c.fillStyle = dark; c.fillRect(6,14,2,6); c.fillRect(-9,17,2,5);
    },
    obsidian(c, {color, dark, light, trim}, variant) {
      polygon(c, outline, [[-18,4],[-19,-5],[-13,-2],[-9,-8],[-3,-5],[3,-5],[9,-8],[13,-2],[19,-5],[18,4],[12,11],[9,21],[-9,21],[-12,11]]);
      polygon(c, color, [[-15,3],[-16,-2],[-11,0],[-8,-5],[-3,-3],[3,-3],[8,-5],[11,0],[16,-2],[15,3],[10,9],[7,18],[-7,18],[-10,9]]);
      polygon(c, dark, [[-10,3],[0,8],[10,3],[8,11],[0,16],[-8,11]]);
      polygon(c, light, [[-13,1],[-8,-4],[-5,-2],[-8,3],[-12,4]]);
      polygon(c, trim, [[0,5],[4,8],[0,12],[-4,8]]);
      c.fillStyle = dark; c.fillRect(-6,17,12,1);
      c.fillStyle = trim; c.fillRect(-5,16+variant,10,1);
    }
  };

  function helmet(c, item, rear, profile) {
    const {color, light, dark, trim} = paletteFor(item);
    const style = garmentStyle(item);
    const variant = lookIndex(item.look?.style);
    const width = profile ? 9 : 10;
    if (style === 'leather') {
      polygon(c, outline, [[-width,9],[-width,4],[-6,0],[5,-1],[width,4],[width,10],[4,8],[-4,12]]);
      polygon(c, color, [[-width+1,8],[-width+1,5],[-5,1],[5,1],[width-1,5],[width-1,8],[4,7],[-4,10]]);
      c.fillStyle = trim; c.fillRect(-6,6+variant%2,12,1);
      c.fillStyle = light; c.fillRect(-4,2,7,1);
    } else if (style === 'cloth') {
      polygon(c, outline, [[-width,14],[-width,5],[-5,0],[0,-4],[6,0],[width,7],[width,14],[4,11],[3,8],[-3,8],[-4,11]]);
      polygon(c, color, [[-width+1,12],[-width+1,6],[-4,1],[0,-2],[5,1],[width-1,7],[width-1,12],[5,9],[4,6],[-4,6],[-5,9]]);
      polygon(c, trim, [[-6,6],[0,3],[6,6],[5,8],[0,5],[-5,8]]);
      c.fillStyle = light; c.fillRect(variant-2,0,3,1);
    } else {
      const crested = style === 'obsidian';
      const top = crested ? -4-variant : -2;
      polygon(c, outline, [[-width-1,4],[-6,top],[6,top],[width+1,4],[width+1,12],[6,17],[-6,17],[-width-1,12]]);
      polygon(c, color, [[-width,5],[-5,top+1],[5,top+1],[width,5],[width,11],[5,15],[-5,15],[-width,11]]);
      polygon(c, dark, [[-width,10],[0,12],[width,10],[width-1,12],[5,15],[-5,15],[-width+1,12]]);
      polygon(c, dark, [[-width,5],[-5,top+2],[-4,7],[-4,12],[-width,10]]);
      c.fillStyle = light; c.fillRect(-5,top+2,9,2);
      c.fillStyle = trim; c.fillRect(-6,5,12,1);
      if (!rear) {
        c.fillStyle = outline;
        c.fillRect(profile ? 1 : -6,8,profile ? 8 : 12,3);
        c.fillStyle = trim; c.fillRect(profile ? 5 : -3,8,profile ? 2 : 6,1);
      }
      if (crested) polygon(c, trim, [[-3,top+3],[0,top],[3,top+3],[0,top+6]]);
    }
  }

  function drawWorn(c, items, guide, frame, rear, direction) {
    const {x, y, headX, headY, column, attacking} = guide;
    const profile = attacking || direction === 'side' || direction === 'diagonal';
    const center = headX - (profile ? 5 : 0);
    c.save();
    c.globalCompositeOperation = 'source-atop';
    if (items.armor && items.armor.id !== 'starter-armor') {
      c.save();
      c.translate(center, headY+17);
      c.scale((profile ? .78 : .96) * (column === 0 ? 1.12 : 1), column === 1 ? 1.04 : .94);
      armorArt[garmentStyle(items.armor)](c,paletteFor(items.armor),lookIndex(items.armor.look?.style));
      c.restore();
    }
    c.globalAlpha = .55;
    if (items.gloves) {
      c.fillStyle = paletteFor(items.gloves).color;
      c.fillRect(x-4,y-3,8,7);
      c.fillRect(center+(x<center?11:-15),y-4,6,8);
    }
    if (items.boots) {
      c.fillStyle = paletteFor(items.boots).color;
      c.fillRect(center-22,frame.height-19,44,15);
    }
    c.restore();
    if (items.helmet) {
      c.save();
      c.translate(headX,headY);
      helmet(c,items.helmet,rear,profile);
      c.restore();
    }
  }

  function compose(frame, sheet, index, gear, {rear, actionHand, direction, swing, ready = false, action}) {
    const primary = gear.mainHand;
    const secondary = gear.offHand;
    const baked = !globalThis.PankiPixelCombat && primary?.id === 'starter' && primary.subtype === starterTypes[index % 4] &&
      dyeKey(primary) === 'iron/0/0/' && actionHand !== 'offHand' && !ready;
    const worn = wornSlots.some(slot => gear[slot] && gear[slot].id !== 'starter-armor');
    if (baked && !secondary && !worn) return null;
    let frames = composites.get(frame);
    if (!frames) { frames = new Map(); composites.set(frame, frames); }
    const equipment = [primary, secondary, ...wornSlots.map(slot => gear[slot])];
    const key = JSON.stringify([rear, actionHand, direction, swing, ready, Boolean(globalThis.PankiPixelCombat?.loaded()), action?.kind, action?.subtype, action?.duration>0 ? Math.floor(action.age/action.duration*12) : -1,
      ...equipment.map(item => item ? [item.id,item.slot,item.subtype,dyeKey(item),lookIndex(item.look?.style)] : null)]);
    if (frames.has(key)) return frames.get(key);
    const guide = guideFor(sheet, index);
    const {x, y, forward, attacking, column} = guide;
    const swapped = actionHand === 'offHand' && secondary?.slot === 'weapon';
    const headOn = direction === 'front' || direction === 'rear';
    const opposite = x + (x >= frame.width / 2 ? -1 : 1) * (headOn ? 18 : 12);
    const margin = 16;
    const canvas = makeCanvas(frame.width + margin * 2, frame.height + margin * 2);
    const c = canvas.getContext('2d', {willReadFrequently: true});
    c.translate(margin, margin);
    const body = baked ? frame : bareFrame(frame, guide);
    c.drawImage(body, 0, 0);
    if (worn) drawWorn(c, gear, guide, frame, rear, direction);
    const rig = globalThis.PankiPixelCombat;
    const articulate = rig && (ready || action?.kind === 'basic');
    if (articulate) {
      const item = swapped ? secondary : primary;
      const type = item?.subtype || 'unarmed';
      const side = headOn ? (x < guide.headX ? -1 : 1) : 1;
      const plan = rig.pose(type,action,ready,headOn,side);
      const shoulder = {x:guide.headX+side*7,y:guide.headY+18};
      const otherShoulder = {x:guide.headX-side*7,y:guide.headY+18};
      const main = {x:guide.headX+plan.dx,y:guide.headY+18+plan.dy};
      const off = plan.twoHand ? {x:main.x-Math.cos(plan.angle)*5,y:main.y-Math.sin(plan.angle)*5}
        : {x:guide.headX-side*12,y:guide.headY+32};
      if (type === 'bow') {
        off.x = main.x-side*(plan.stage === 1 ? 17 : plan.stage === 2 ? 4 : 10);
        off.y = main.y;
      } else if (type === 'crossbow') {
        off.x = main.x+side*9;
        off.y = main.y+3;
      }
      // Restore only the torso and redraw both arms for this frame.
      c.clearRect(guide.headX-25,guide.headY+15,50,26);
      const torsoX=guide.headX-7;
      c.drawImage(body,torsoX,guide.headY+14,14,29,torsoX,guide.headY+14,14,29);
      if (worn) drawWorn(c,gear,guide,frame,rear,direction);
      const sleeve=gear.armor?paletteFor(gear.armor).color:null;
      const glove=gear.gloves?paletteFor(gear.gloves).color:null;
      rig.limb(c,otherShoulder,off,column,sleeve,rear);
      if (!plan.twoHand) drawEquipment(c,swapped?primary:secondary,off.x,off.y,headOn?Math.PI*.7:1.1,.85);
      rig.limb(c,shoulder,main,column,sleeve,rear);
      drawEquipment(c,item,main.x,main.y,plan.angle,1);
      rig.hand(c,off,column,glove);rig.hand(c,main,column,glove);
    } else {
      if (!baked) {
        const item=swapped?secondary:primary;
        const ranged=item?.subtype==='bow'||item?.subtype==='crossbow';
        drawEquipment(c,item,x,y,ranged?0:forward,1);
        c.drawImage(body,x-2,y-2,4,4,x-2,y-2,4,4);
      }
      drawEquipment(c,swapped?primary:secondary,opposite,y+2,1.12,.85);
    }
    const raster = c.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < raster.data.length; i += 4) raster.data[i] = raster.data[i] >= 128 ? 255 : 0;
    c.putImageData(raster, 0, 0);
    const result = {canvas, margin};
    if (frames.size >= 5) frames.delete(frames.keys().next().value);
    frames.set(key, result);
    return result;
  }

  globalThis.PankiPixelGear = {compose};
  RPGRenderer.prototype.weaponThumbnail = thumbnail;
})();
