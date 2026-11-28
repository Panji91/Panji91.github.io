'use strict';
(()=>{const V=Panki800;const svg=(body,w=128,h=128)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e5d6b6"/><stop offset=".37" stop-color="#887a66"/><stop offset=".72" stop-color="#45464a"/><stop offset="1" stop-color="#c1b18e"/></linearGradient><radialGradient id="b"><stop stop-color="#43413f"/><stop offset="1" stop-color="#0d1216"/></radialGradient></defs>${body}</svg>`;V.uri=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);const jobOrder=['warrior','mage','archer','rogue'];
V.portrait=id=>{let j=V.jobs[id]||V.jobs.warrior;return svg(`<rect width="128" height="128" fill="url(#b)"/><path d="M5 123 Q11 83 38 72 L49 65 L79 65 L90 72 Q116 83 123 123Z" fill="${j.cloth}" stroke="${j.trim}" stroke-width="2"/><path d="M27 108 L39 76 L53 78 L64 92 L76 78 L89 76 L101 108 L87 123 L41 123Z" fill="url(#m)" stroke="#322e2d" stroke-width="3"/><path d="M46 61 L43 35 L55 19 L76 19 L86 37 L82 62 L71 76 L57 76Z" fill="#a67e66" stroke="#382f2a" stroke-width="2"/><path d="M47 50 L59 48 M69 48 L81 50 M63 55 L60 63 L67 63 M58 69 L71 69" stroke="#49342e" stroke-width="2" fill="none"/>${id==='warrior'?'<path d="M37 48 L40 24 L53 12 L75 12 L90 25 L92 48 L83 57 L77 47 L50 47 L44 57Z" fill="url(#m)" stroke="#302c26" stroke-width="3"/><path d="M43 40 L84 40 L82 49 L46 49Z" fill="#171d20"/><path d="M63 12 L67 12 L67 38 L62 38Z" fill="#d0aa60"/>':`<path d="M33 61 L34 34 L49 12 L64 5 L81 13 L95 37 L94 67 L82 80 L85 44 L64 26 L43 45 L47 80Z" fill="${j.cloth}" stroke="${j.trim}" stroke-width="2"/>`}<path d="M12 118 L32 98 L48 115 M116 118 L96 98 L80 115" fill="none" stroke="${j.trim}" stroke-width="3"/><path d="M64 93 L72 105 L64 115 L56 105Z" fill="${j.trim}"/><rect x="3" y="3" width="122" height="122" rx="2" stroke="#b09a70" stroke-opacity=".7" fill="none"/></svg>`.replace('</svg>',''))};
V.skillIcon=(kind,job)=>{let j=V.jobs[job]||V.jobs.warrior,color=j.trim,k=String(kind||'');if(/fire|flame|meteor|phoenix|explos/.test(k))color='#ff9c42';if(/ice|frost|blizzard|prism/.test(k))color='#85d6f4';if(/blood|rage|death/.test(k))color='#de6b57';let art;if(/spin|cleave|slash|blade|royal|verdict|crusher|quake/.test(k))art=`<path d="M22 96 A48 48 0 1 1 104 36 L91 28 A35 35 0 1 0 37 85 Z" fill="${color}" opacity=".75"/><path d="M22 104 L37 84 L69 51 L98 24 L102 28 L70 61 L42 91Z" fill="url(#m)" stroke="#e9d6a4" stroke-width="2"/>`;else if(/fire|meteor|flame|phoenix|explos/.test(k))art=`<path d="M65 12 C58 44 94 47 92 80 C90 103 76 110 61 110 C38 110 20 90 29 68 C39 52 41 42 40 33 C54 45 53 60 53 60 C67 43 60 29 65 12Z" fill="${color}"/><path d="M63 58 C86 82 76 104 62 105 C42 98 45 81 63 58Z" fill="#fff0ab"/>`;else if(/ice|frost|blizzard|prism|chain|lightning/.test(k))art=`<path d="M64 13 L82 44 L111 65 L83 87 L64 115 L44 87 L17 65 L45 43Z" fill="${color}" opacity=".8"/><path d="M64 14 L64 113 M18 65 L110 65 M43 43 L84 87 M83 43 L44 87" stroke="#f6f4e8" stroke-width="3"/>`;else if(/guard|shield|immortal/.test(k))art=`<path d="M64 18 L101 34 L95 76 Q86 100 64 113 Q39 100 32 76 L27 34Z" fill="url(#m)" stroke="${color}" stroke-width="5"/><path d="M64 31 V94 M42 61 H86" stroke="${color}" stroke-width="7"/>`;else if(job==='archer'||/charge|arrow|triple|rain/.test(k))art=`<path d="M27 22 Q80 28 94 73 Q80 98 28 105 M27 22 L28 105 M30 79 L105 24 M81 28 L105 24 L100 48" stroke="${color}" stroke-width="6" stroke-linejoin="round" fill="none"/>`;else art=`<path d="M64 13 L82 44 L112 64 L82 84 L64 115 L44 84 L14 64 L44 44Z" fill="${color}" opacity=".7"/><circle cx="64" cy="64" r="31" stroke="#f4e5c2" stroke-width="3" fill="none"/><path d="M43 82 L64 35 L83 82Z" stroke="#f4e5c2" fill="none" stroke-width="3"/>`;return svg(`<rect width="128" height="128" rx="10" fill="url(#b)"/><circle cx="64" cy="64" r="53" fill="none" stroke="${color}" opacity=".3" stroke-width="2"/>${art}<rect x="4" y="4" width="120" height="120" rx="8" fill="none" stroke="#aa956c" stroke-width="2"/>`)};
V.petIcon=pet=>svg(`<rect width="128" height="128" fill="url(#b)"/><path d="M22 64 L16 33 L39 47 L63 39 L88 47 L112 33 L105 65 L89 92 L64 111 L39 92Z" fill="#92846c" stroke="#dcc79b" stroke-width="3"/><path d="M33 69 L52 65 L47 75 L35 78 M95 69 L76 65 L81 75 L93 78" fill="#efaf5f"/><path d="M53 89 L76 89 L64 99Z" fill="#382f2a"/><path d="M22 64 L41 89 L64 111 L89 90 L105 65" stroke="#c1b395" fill="none" stroke-width="3"/>`);
V.titleArt=()=>{let rng=V.rng(1987),stars='',ridges='',towers='',ash='';for(let i=0;i<130;i++){let x=rng()*1600,y=rng()*680;stars+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.5+rng()*1.6).toFixed(1)}" fill="#eac17e" opacity="${(.08+rng()*.35).toFixed(2)}"/>`}for(let i=0;i<8;i++){let x=640+i*130,y=450-rng()*160,w=70+rng()*50,h=200+rng()*170;towers+=`<path d="M${x} 850V${y+h*.18} L${x-10} ${y+h*.18} L${x+w/2} ${y} L${x+w+10} ${y+h*.18} H${x+w} V850Z" fill="${i%2?'#202c2e':'#263236'}" stroke="#56605a" stroke-width="2"/><path d="M${x+w*.42} ${y+90} q${w*.08} -22 ${w*.16} 0 v${h*.3} h-${w*.16}Z" fill="#12191c"/>`}for(let i=0;i<100;i++){let x=rng()*1600,y=620+rng()*280;ash+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(rng()*32).toFixed(1)} -${(rng()*12).toFixed(1)}" stroke="#b6a890" opacity=".17"/>`}return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#101b27"/><stop offset=".7" stop-color="#685143"/><stop offset="1" stop-color="#211e20"/></linearGradient><radialGradient id="moon"><stop stop-color="#eec797"/><stop offset=".33" stop-color="#ba8661"/><stop offset="1" stop-color="#725d5200"/></radialGradient><linearGradient id="ground" x2="0" y2="1"><stop stop-color="#4b4b45"/><stop offset="1" stop-color="#141b1e"/></linearGradient><linearGradient id="mist"><stop stop-color="#111820"/><stop offset=".6" stop-color="#15202a00"/></linearGradient></defs><rect width="1600" height="900" fill="url(#sky)"/><circle cx="1060" cy="250" r="330" fill="url(#moon)"/><circle cx="1060" cy="250" r="115" fill="#d9b085" opacity=".7"/>${stars}<path d="M0 640L200 380 320 510 450 320 580 490 690 370 810 560 1010 350 1120 520 1300 340 1600 570V900H0Z" fill="#263135"/><path d="M0 675L160 550 270 640 390 465 560 650 740 505 950 680 1170 465 1340 625 1510 450 1600 600V900H0Z" fill="#303d3d"/>${towers}<path d="M640 900V445L740 400 830 445V900H640 M1150 900V445L1240 400 1330 445V900Z" fill="#252d2f" stroke="#777568" stroke-width="4"/><path d="M830 900V550Q980 300 1150 550V900Z" fill="#11191e" stroke="#656357" stroke-width="13"/><path d="M900 900V600Q980 450 1080 600V900Z" fill="#9a6740" opacity=".6"/><path d="M0 795L770 673 1180 670 1600 795V900H0Z" fill="url(#ground)"/>${ash}<path d="M0 900V628L170 670 200 900Z M1600 900V610L1470 650 1420 900Z" fill="#182123"/><g transform="translate(1110 685) scale(1.8)"><path d="M-39 98L-24 18 -8 0 8 0 28 18 43 98 18 89 0 107 -20 89Z" fill="#453432" stroke="#a18c65" stroke-width="2"/><path d="M-19 18L-13 -15 0 -27 14 -15 20 18 8 28 -8 28Z" fill="#777b74" stroke="#c5b89e" stroke-width="2"/><path d="M-15 0H15V7H-15Z" fill="#13191b"/><path d="M-25 21L0 38 25 21 16 69 0 79 -16 69Z" fill="#77766b" stroke="#a79468" stroke-width="2"/><path d="M-37 39L-55 86 32 28 38 32 -42 99Z" fill="#c6c4ab" stroke="#5b5547" stroke-width="2"/></g><rect width="1600" height="900" fill="url(#mist)"/></svg>`};
const portraitCache=new Map(),skillCache=new Map();
function portrait(id){
  if(!portraitCache.has(id))portraitCache.set(id,V.uri(V.portrait(id)));
  return portraitCache.get(id);
}
const originalHud=ArtisanGame.prototype.updateHud;
ArtisanGame.prototype.updateHud=function(){
  const result=originalHud.apply(this,arguments);
  const el=document.getElementById('portrait');
  if(el&&V.mode!=='classic'&&!V.failed){
    el.style.backgroundImage='url("'+portrait(this.s.classId)+'")';
    el.style.backgroundSize='cover';el.style.color='transparent';
    if(el.firstChild)el.replaceChildren();
  }
  return result;
};
const originalPortrait=ArtisanGame.prototype.characterPortrait;
ArtisanGame.prototype.characterPortrait=function(card,id){
  if(V.mode==='classic'||V.failed)return originalPortrait.call(this,card,id);
  const img=new Image();img.className='class-portrait-art';
  img.width=112;img.height=126;img.alt='';img.src=portrait(id);card.prepend(img);
};
const originalSkills=ArtisanGame.prototype.buildSkillButtons;
ArtisanGame.prototype.buildSkillButtons=function(){
  const result=originalSkills.apply(this,arguments);
  if(V.mode==='classic'||V.failed)return result;
  const slots=RPGSkillDeck.active(this);
  for(const [i,el] of [...document.querySelectorAll('#skillBar .skill-icon')].entries()){
    const skill=this.cls.skills[slots[i]];
    if(!skill)continue;
    const key=this.s.classId+'-'+skill.kind;
    if(!skillCache.has(key))skillCache.set(key,V.uri(V.skillIcon(skill.kind,this.s.classId)));
    el.style.backgroundImage='url("'+skillCache.get(key)+'")';
    el.style.backgroundSize='contain';el.style.backgroundRepeat='no-repeat';
    el.style.backgroundPosition='center';el.style.color='transparent';
  }
  return result;
};
let title=document.getElementById('titleArtwork');
if(title)title.src=V.uri(V.titleArt());
if(window.game){game.buildSkillButtons();game.updateHud()}
})();
