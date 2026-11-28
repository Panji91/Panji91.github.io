'use strict';
(() => {
  const V=Panki800;
  const root='/assets/pankigame/v834/';
  const images=Object.fromEntries(Object.entries({side:'hero-painted',north:'hero-north',south:'hero-south'}).map(([view,name])=>{
    const atlas=new Image();
    atlas.src=root+name+'.webp';
    return [view,atlas];
  }));
  const jobs=['warrior','mage','archer','rogue'];
  const sourceFrame=RPGRenderer.prototype.gothicBareFrame;
  const frames=new Map();
  let composing=false;

  // Coordinates are relative to the grounded 128 x 144 source cells.
  const registration=[
    [[28.7,-59.5,-9.2,-54.9,17.3,-104.5,-11.5,-0.3,25.4,-6.2],[33.2,-61.7,-22.1,-58.3,18.4,-103.5,-19.0,-5.4,28.2,-0.3],[29.3,-69.3,9.1,-64.2,16.5,-102.6,-28.2,-4.7,27.0,-0.3]],
    [[32.1,-58.7,-2.1,-55.7,18.4,-102.3,-7.7,-0.3,27.5,-6.2],[37.2,-64.2,-17.9,-59.5,20.9,-101.0,-18.6,-5.7,29.2,-0.3],[27.3,-68.7,6.0,-59.3,14.3,-102.0,-31.0,-5.0,25.7,-0.3]],
    [[25.5,-59.5,-8.6,-54.9,14.4,-101.7,-11.9,-0.4,23.8,-6.2],[30.9,-64.3,-20.5,-57.0,14.3,-102.4,-23.1,-7.3,26.6,-0.3],[27.5,-67.2,7.1,-59.5,13.2,-102.6,-32.3,-6.7,28.2,-0.3]],
    [[28.7,-56.9,-7.3,-53.9,18.3,-100.4,-10.6,-0.4,24.2,-5.5],[33.2,-60.8,-19.7,-57.8,20.1,-101.9,-21.3,-5.3,26.6,-0.3],[25.6,-66.9,5.7,-60.0,12.4,-101.1,-31.7,-5.0,24.0,-0.3]]
  ];
  const northRegistration=[
    [[25.5,-51.6,-27.4,-53.2,0.4,-103.4,-15.1,-0.3,11.9,-0.3],[27.7,-50.9,-29.1,-63.5,0.3,-103.1,-8.3,-0.3,5.3,-19.8],[23.8,-72.0,-31.1,-52.9,-0.2,-103.5,-0.5,-1.0,4.4,-0.3]],
    [[25.9,-52.6,-25.8,-52.3,-0.4,-100.7,-15.1,-0.4,13.8,-0.4],[31.9,-49.9,-26.4,-65.1,0.5,-101.1,-6.7,-0.4,7.9,-15.6],[25.3,-69.7,-29.4,-52.2,-0.3,-100.8,-0.6,-1.3,4.2,-0.4]],
    [[23.9,-50.3,-25.4,-51.9,0.2,-101.5,-12.9,-0.3,13.1,-0.3],[26.7,-52.3,-30.5,-59.5,0.1,-102.8,-7.5,-0.3,4.0,-20.4],[23.4,-72.2,-27.5,-52.0,-0.4,-100.6,-0.8,-3.3,4.1,-0.3]],
    [[26.5,-50.4,-25.1,-50.7,-0.1,-104.3,-12.8,-0.4,14.2,-0.4],[30.2,-50.4,-28.6,-61.4,0.3,-103.3,-7.5,-0.4,4.2,-18.5],[26.5,-71.0,-28.3,-51.5,0.2,-104.6,-0.4,-3.9,4.9,-0.4]]
  ];
  const southRegistration=[
    [[-22.1,-53.4,23.3,-53.4,-0.2,-104.4,-18.5,-0.3,17.7,-0.7],[-24.8,-55.7,22.0,-58.3,0.1,-104.1,-5.9,-0.3,4.1,-14.3],[-14.1,-65.0,24.3,-59.0,-0.2,-104.1,-0.9,-0.7,4.4,-0.3]],
    [[-20.8,-53.2,22.1,-52.9,-0.0,-104.1,-18.2,-0.3,17.0,-0.7],[-22.7,-57.2,17.8,-58.2,0.2,-103.2,-3.1,-0.3,1.5,-0.7],[-11.1,-62.9,25.6,-58.7,0.1,-103.5,-0.6,-1.0,5.0,-0.3]],
    [[-18.9,-52.7,20.0,-53.4,-0.4,-104.8,-18.2,-0.3,16.7,-0.3],[-21.3,-56.9,18.8,-59.1,0.1,-104.2,-2.5,-0.3,1.1,-0.3],[-5.5,-61.4,22.1,-61.4,0.5,-105.1,-0.9,-0.3,4.1,-0.3]],
    [[-20.3,-52.3,22.1,-51.9,0.4,-101.9,-18.0,-0.3,17.9,-0.7],[-18.1,-59.8,25.0,-54.2,-0.1,-101.9,-1.4,-0.7,2.5,-0.3],[-10.8,-65.0,23.4,-57.2,-0.4,-102.3,-1.7,-0.7,2.9,-0.3]]
  ];
  const guides={side:registration,north:northRegistration,south:southRegistration};
  function direction(p){
    if(Math.abs(p.faceY||0)<=Math.abs(p.faceX||0)*1.18)return 'side';
    return p.faceY<0?'north':'south';
  }
  function paintedFrame(job,col,profile,view) {
    const row=jobs.indexOf(job);
    if(row<0||!images[view].naturalWidth)return null;
    const key='fieldPaint834-'+job+'-'+view+'-'+col+'-'+profile;
    if(frames.has(key))return frames.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=144;
    canvas.getContext('2d').drawImage(images[view],col*128,row*144,128,144,0,0,128,144);
    const [mx,my,ox,oy,hx,hy,lx,ly,rx,ry]=guides[view][row][col];
    const slope=view==='side'?1:0;
    const trunk={top:[hx-6*slope,hy+17],belt:[hx-8*slope,hy+43],hem:[hx-10*slope,hy+65],
      widths:[job==='warrior'?15:13,10,12],face:[hx,hy],angle:0};
    const armorMesh=RPGBodyFit.mesh(trunk);
    const anchors={main:{x:mx,y:my},off:{x:ox,y:oy},face:{x:hx,y:hy},head:{x:hx-3*slope,y:hy-4},
      bodyFit:trunk,armorMesh,torso:armorMesh.chest,headAngle:0,
      feet:[{visible:true,x:lx,y:ly,angle:0},{visible:true,x:rx,y:ry,angle:0}]};
    anchors.mainElbow=RPGBodyFit.arm(anchors,'main',job);
    anchors.offElbow=RPGBodyFit.arm(anchors,'off',job);
    const frame={canvas,anchors,key,frame:col,view,grip:{profile,kind:'locomotion',col}};
    frames.set(key,frame);
    return frame;
  }

  RPGRenderer.prototype.gothicBareFrame=function(g,p) {
    if(composing&&p===g.world.player&&!p.weaponAction&&!p.hit&&!g.skillAim){
      const profile=RPGGripMotion.profile(g);
      const col=p.moving?1+Math.floor((p.walkDistance||0)/26)%2:0;
      const view=direction(p);
      const vertical=view==='side'?null:paintedFrame(g.s.classId,col,profile,view);
      if(vertical)return vertical;
      if(profile!=='twohand'&&(col!==2||profile!=='dual')){
        const side=paintedFrame(g.s.classId,col,profile,'side');
        if(side)return side;
      }
    }
    return sourceFrame.call(this,g,p);
  };

  const width=232,height=188,originX=116,originY=170,scale=.86;
  const composed=document.createElement('canvas');
  composed.width=width;composed.height=height;
  const c=composed.getContext('2d');

  function paintHero(g,p,t){
    const renderer=g.renderer;
    const before=V.presentation831;
    // Only the existing synchronous costume compositor sees the painted mode.
    composing=true;
    V.presentation831='painted';
    try{
      const bare=renderer.gothicBareFrame(g,p);
      if(!bare?.grip)return null;
      const a=renderer.gothicAnchors(g,bare);
      // The rear cape covers the frontal armor and jewelry. Hands and boots remain equipped.
      const gear=g.s.gear;
      const costume=bare.view==='north'
        ? {s:{classId:g.s.classId,gear:{gloves:gear.gloves,boots:gear.boots,ring1:gear.ring1,ring2:gear.ring2}}}
        : g;
      const body=renderer.gothicCostume(costume,bare,a);
      const pose=g.weaponPose(p);
      c.clearRect(0,0,width,height);
      c.save();
      try{
        c.translate(originX,originY);
        const flip=(!bare.view||bare.view==='side')&&(p.weaponAction?.aim.x??p.faceX)<0;
        c.scale(flip?-1:1,1);
        c.drawImage(body,-64,-132);
        if(pose.twoHand){
          renderer.rigWeapon(c,g.s.gear.mainHand||g.s.gear.offHand,pose,'mainHand',t);
        }else{
          const order=pose.activeHand==='offHand'?['mainHand','offHand']:['offHand','mainHand'];
          for(const hand of order)renderer.rigWeapon(c,g.s.gear[hand],pose,hand,t);
        }
        for(const point of [a.main,a.off]){
          const x=V.clamp(64+point.x-3,0,122),y=V.clamp(132+point.y-3,0,138);
          c.drawImage(body,x,y,6,6,point.x-3,point.y-3,6,6);
        }
      }finally{c.restore();}
      return {canvas:composed,x:p.x,y:p.y,width:width*scale,height:height*scale,
        left:originX*scale,top:originY*scale,frame:bare.key,mutable:true};
    }finally{
      composing=false;
      V.presentation831=before;
    }
  }

  const vertex=`
    attribute vec2 aCorner;
    uniform vec2 uFoot,uScreen,uSize,uOffset;
    uniform float uZoom,uDepth,uFlip;
    varying vec2 vUV;
    void main(){
      vec2 q=uFoot+aCorner*uSize-uOffset;
      gl_Position=vec4(q.x*uZoom/uScreen.x*2.,-q.y*uZoom/uScreen.y*2.+.02,
        -(uFoot.y*.82+2.)/uDepth,1.);
      vUV=vec2(mix(aCorner.x,1.-aCorner.x,uFlip),aCorner.y);
    }`;
  const fragment=`
    precision mediump float;
    uniform sampler2D uSprite;
    varying vec2 vUV;
    void main(){
      vec4 paint=texture2D(uSprite,vUV);
      if(paint.a<.16)discard;
      gl_FragColor=paint;
    }`;

  function initialize(gl){
    const program=gl.createProgram();
    const shaders=[];
    try{
      for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(kind);
        shaders.push(shader);
        gl.shaderSource(shader,code);
        gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
      const uniforms=Object.fromEntries(['uFoot','uScreen','uSize','uOffset','uZoom','uDepth','uSprite','uFlip']
        .map(key=>[key,gl.getUniformLocation(program,key)]));
      return {program,buffer,textures:new WeakMap(),uniforms,corner:gl.getAttribLocation(program,'aCorner')};
    }catch(err){
      gl.deleteProgram(program);
      throw err;
    }finally{for(const shader of shaders)gl.deleteShader(shader);}
  }

  V.preparePaintedPlayer834=(scene,g,p,t)=>{
    if(scene.heroPainter834===false)return null;
    if(scene.gl&&!scene.heroPainter834){
      try{scene.heroPainter834=initialize(scene.gl);}
      catch(err){scene.heroPainter834=false;console.warn('Painted player initialization failed',err);return null;}
    }
    return paintHero(g,p,t);
  };

  function textureFor(gl,state,sprite){
    const canvas=sprite.canvas;
    let texture=state.textures.get(canvas);
    if(!texture){
      texture=gl.createTexture();
      state.textures.set(canvas,texture);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    }else{
      gl.bindTexture(gl.TEXTURE_2D,texture);
      if(sprite.mutable)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    }
  }
  const pixelCache=new WeakMap();
  function rasterData(sprite){
    const canvas=sprite.canvas;
    if(!sprite.mutable&&pixelCache.has(canvas))return pixelCache.get(canvas);
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    if(!sprite.mutable)pixelCache.set(canvas,pixels);
    return pixels;
  }
  V.rasterPaintedSprites834=(sprites,out,depth,w,h,ox,oy,zoom)=>{
    for(const sprite of sprites){
      const x0=ox+(sprite.x-sprite.left)*zoom,y0=oy+(sprite.y-sprite.top)*zoom;
      const sw=sprite.width*zoom,sh=sprite.height*zoom;
      const lx=Math.max(0,Math.ceil(x0-.5)),rx=Math.min(w,Math.ceil(x0+sw-.5));
      const ty=Math.max(0,Math.ceil(y0-.5)),by=Math.min(h,Math.ceil(y0+sh-.5));
      if(lx>=rx||ty>=by)continue;
      const iw=sprite.canvas.width,ih=sprite.canvas.height,src=rasterData(sprite);
      const z=sprite.y*.82+2;
      for(let y=ty;y<by;y++){
        const sy=Math.floor((y+.5-y0)*ih/sh)*iw;
        for(let x=lx;x<rx;x++){
          const pos=y*w+x;
          if(z<depth[pos]-.01)continue;
          const u=Math.floor((x+.5-x0)*iw/sw),i=4*(sy+(sprite.flip?iw-1-u:u)),a=src[i+3]/255;
          if(a<.16)continue;
          const dst=pos*4;
          for(let ch=0;ch<3;ch++)out[dst+ch]=src[i+ch]*a+out[dst+ch]*(1-a);
          depth[pos]=z;
        }
      }
    }
  };
  V.drawPaintedSprites834=(scene,g,sprites)=>{
    const gl=scene.gl, G=scene.heroPainter834, u=G.uniforms, r=scene.r;
    gl.useProgram(G.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,G.buffer);
    gl.enableVertexAttribArray(G.corner);
    gl.vertexAttribPointer(G.corner,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.uSprite,0);
    gl.uniform2f(u.uScreen,r.width,r.height);
    gl.uniform1f(u.uZoom,r.zoom);
    gl.uniform1f(u.uDepth,Math.max(5000,g.world.w+g.world.h));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for(const sprite of sprites){
      textureFor(gl,G,sprite);
      gl.uniform2f(u.uFoot,sprite.x-r.camera.x,sprite.y-r.camera.y);
      gl.uniform2f(u.uSize,sprite.width,sprite.height);
      gl.uniform2f(u.uOffset,sprite.left,sprite.top);
      gl.uniform1f(u.uFlip,sprite.flip?1:0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(G.corner);
  };
})();
