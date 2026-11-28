'use strict';
(() => {
  const V=Panki800,original=V.fx;
  const elements=[
    ['fire',/fire|flame|meteor|phoenix|explos/i,'#e9924d','#aa563b'],
    ['ice',/ice|frost|blizzard/i,'#c7e3e1','#5a879e'],
    ['storm',/lightning|chainlight|thunder/i,'#e0e4f3','#818eb6'],
    ['venom',/poison|toxic|venom/i,'#9cac69','#607045'],
    ['shadow',/shadow|night|gravity/i,'#b298ab','#745571']
  ];
  V.fx=(m,f,t)=>{
    const signature=f.spell||f.signature||'';
    const style=elements.find(([,pattern])=>pattern.test(signature));
    if(!style||!['nova','vfxBurst','livingBurst','vfxHit'].includes(f.kind))return original(m,f,t);
    const [kind,,bright,dark]=style,q=V.clamp(1-f.life/(f.maxLife||1),0,1);
    const r=Math.min(155,f.radius||50),n=V.mode==='low'?5:10,fade=(1-q)*(1-q);
    m.ring(f.x,f.y,1,Math.max(8,r*(.18+.7*q)),1.2,V.tint(dark,.7+fade*.3),4,0,V.TAU,18);
    for(let i=0;i<n;i++){
      const a=i*2.399,spread=r*(.15+(i%4)*.15)*(.44+q*.56);
      const x=f.x+Math.cos(a)*spread,y=f.y+Math.sin(a)*spread;
      const h=(18+(i%4)*12)*(kind==='ice'?(1-q)*(.4+q):Math.sin(Math.PI*q));
      if(kind==='ice'){
        m.rod([x,y,2],[x+Math.cos(a)*h*.28,y+Math.sin(a)*h*.28,h+4],4.2*fade+.6,.12,i%3?bright:dark,2,4);
      }else if(kind==='storm'){
        const mid=[x+Math.sin(i+t*10)*9,y-5,h*.6+10];
        m.rod([x,y,1],mid,.65,1,V.tint(bright,.6+fade*.4),3,3);
        m.rod(mid,[x+Math.cos(a)*12,y,h+23],1,.2,dark,3,3);
      }else if(kind==='fire'){
        m.rod([x,y,2],[x+Math.cos(a)*6,y+Math.sin(a)*6,h+4],2.9*fade+.3,.15,i%3?bright:dark,3,4);
      }else{
        m.frustum(x,y,2+h*.40,2.1*fade+.35,.4,h*.40+2,i%3?dark:bright,4,5);
      }
    }
  };
})();
