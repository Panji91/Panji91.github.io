'use strict';
(() => {
  const V=Panki800, game=ArtisanGame.prototype, enter=game.enter;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  function nearestPortal(world,point){
    return (world?.portals||[]).filter(finite).reduce((best,portal)=>
      !best||distance(portal,point)<distance(best,point)?portal:best,null);
  }
  function clear(world,point,margin=14){
    return finite(point)&&!RPGTerrainActors.blocked(world,point.x,point.y,margin);
  }
  function sameEntrance(world,portal,point){
    if(!clear(world,point)||nearestPortal(world,point)!==portal)return false;
    const length=distance(portal,point);
    if(length<58||length>212)return false;
    // Skip the masonry at the immediate threshold and check the walkable side.
    for(let n=24;n<length;n+=12){
      const f=n/length;
      if(!clear(world,{x:portal.x+(point.x-portal.x)*f,y:portal.y+(point.y-portal.y)*f},10))return false;
    }
    return true;
  }
  function landing(world,portal,spawn){
    if(sameEntrance(world,portal,spawn))return spawn;
    const approach=RPGMapRegistration.approach(world.map,portal,100);
    if(sameEntrance(world,portal,approach))return approach;
    const center=finite(approach)?approach:spawn;
    const angle=Math.atan2(center.y-portal.y,center.x-portal.x);
    for(const radius of [82,110,150]){
      for(const offset of [0,.31,-.31,.63,-.63,1.05,-1.05,1.57,-1.57,Math.PI]){
        const point={x:portal.x+Math.cos(angle+offset)*radius,y:portal.y+Math.sin(angle+offset)*radius};
        if(sameEntrance(world,portal,point))return point;
      }
    }
    return null;
  }
  game.enter=function(...args){
    const before=this.world,source=before?.player;
    const portal=finite(source)?nearestPortal(before,source):null;
    const wasAtPortal=portal&&distance(portal,source)<=95;
    const result=enter.apply(this,args);
    const world=this.world,spawn=world?.player;
    if(!wasAtPortal||!world||world===before||world.map===before.map||!finite(spawn))return result;
    const destination=nearestPortal(world,spawn);
    // Menu travel, respawns and scripted arrivals outside the portal area keep their spawn.
    if(!destination||distance(destination,spawn)>240)return result;
    const safe=landing(world,destination,spawn);
    if(safe&&safe!==spawn){
      spawn.x=safe.x;
      spawn.y=safe.y;
      const camera=this.renderer?.camera;
      if(camera){camera.x=safe.x;camera.y=safe.y;}
    }
    return result;
  };

  const oldPortal=V.combat842.portal;
  V.combat842.portal=function(portal,g,time){
    const sprites=oldPortal.call(this,portal,g,time);
    for(const sprite of sprites){
      // The arch feet and its veil share the interactive threshold.
      sprite.x=portal.x;
      sprite.y=portal.y;
      sprite.top=sprite.height*.883;
    }
    return sprites;
  };
})();