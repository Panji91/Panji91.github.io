'use strict';
(() => {
  const V=Panki800;
  V.loot833=(m,d,z,t,color)=>{
    const item=d.item;
    const kind=item?.slot||'potion',weapon=item?.subtype, paintedColor=color||'#b8a58c';
    const steel={iron:'#809195',steel:'#b0babe',gold:'#b29a5e',leather:'#84604a',bone:'#af9d83',
      crystal:'#76a7b0',obsidian:'#5a505f',arcane:'#7a6997'}[item?.look?.material]||'#a4a79e';
    const accent=(item?.rarity??0)>0?paintedColor:'#a48d61';
    m.local(d.x,d.y,z,t*.7+d.x,1,()=>{
      if(kind==='weapon'){
        if(['bow','crossbow'].includes(weapon)){
          for(let i=0;i<6;i++){
            const point=k=>[(k-3)*5,8-Math.pow(k-3,2)*.7,2];
            m.rod(point(i),point(i+1),2,1.5,'#a17c57',9,4);
          }
          m.rod([-15,2,2],[15,2,2],.32,.32,'#c3b194',4,3);
          if(weapon==='crossbow')m.rod([0,-13,2],[0,11,3],2.7,2.7,steel,2,5);
        }else if(weapon==='staff'||weapon==='wand'){
          const length=weapon==='staff'?30:18;
          m.rod([0,-length*.4,2],[0,length*.55,4],2.4,1.3,'#805d45',9,6);
          m.frustum(0,length*.55,4,3.5,0,8,'#8bc6bd',3,5);
          m.ring(0,length*.55,4,5.8,1.5,accent,2,0,V.TAU,10,.62);
        }else if(weapon==='claw'){
          m.box(0,-3,1,11,10,4,'#765746',9);
          for(const offset of [-4,0,4])m.rod([offset,1,3],[offset*.85,12,6],1.8,.15,steel,2,5);
        }else{
          const tip=weapon==='greatsword'?24:weapon==='dagger'?12:18;
          m.rod([0,-10,2],[0,4,3],2,2,'#684a39',9,5);
          m.rod([-5,2,3],[5,2,3],1,1,accent,2,4);
          m.tri([-3,3,3],[3,3,3],[0,tip,5],steel,2);
          m.rod([0,5,3],[0,tip,5],1.5,.2,steel,2,4);
          if(weapon==='hammer'||weapon==='axe')m.box(3,tip-4,3,12,6,5,steel,2);
        }
      }else if(kind==='potion'){
        m.ellipsoid(0,0,3,5,6,7,'#a54b45',2,7,4);
        m.frustum(0,0,8,2.6,2.8,4,'#947853',9,5);
      }else if(kind.startsWith('ring')||kind==='necklace'||kind==='charm'){
        m.ring(0,0,3,kind==='necklace'?8:5.2,1.6,'#b59a61',2,0,V.TAU,14,.83);
        m.ellipsoid(0,4,4,2.3,2.3,2.2,accent,3,5,3);
      }else{
        const width=kind==='armor'?18:kind==='shield'?14:11;
        m.ellipsoid(0,0,4,width*.5,width*.42,4.5,steel,2,7,4);
        m.ring(0,0,5,width*.48,1,accent,2,0,V.TAU,11,.84);
      }
    });
  };
})();
