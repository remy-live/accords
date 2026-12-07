// Génère le gros morceau de démo (plusieurs pistes, tous les effets, sections) au format texte de l'éditeur
const fs=require('fs'); global.window=global; eval(fs.readFileSync(__dirname+'/../tabed-core.js','utf8')); const T=global.TabCore;
const GTR=[64,59,55,50,45,40], BASS=[43,38,33,28];
// n : {corde(1=aiguë): case | {f,...}} ; v : 1 2 4 8 16 ; o : options du temps
const N=(S,notes)=>{const a=new Array(S).fill(null); for(const k in notes){const v=notes[k]; a[k-1]=typeof v==='object'?v:{f:v};} return a;};
const mk=S=>(v,notes,o={})=>{const d={v}; if(o.dot)d.dot=1; if(o.tu)d.tu=o.tu; const b={k:'beat',n:N(S,notes||{}),sp:1,d}; ['ch','br','mk','pm','lr','sec','tq'].forEach(k=>{if(o[k]!=null)b[k]=o[k];}); return b;};
const g=mk(6), bs=mk(4), bar=(t='|',m)=>m?{k:'bar',t,mk:m}:{k:'bar',t};
const chord=(sh)=>{const o={}; sh.forEach((f,i)=>{if(f!=null)o[i+1]=f;}); return o;};
const CH={Am:[0,1,2,2,0,null],F:[1,1,2,3,3,1],C:[0,1,0,2,3,null],G:[3,0,0,0,2,3],Em:[0,0,0,2,2,0],Dm:[1,3,2,0,null,null],E:[0,0,1,2,2,0],
  A5:[null,null,null,7,7,5],F5:[null,null,null,3,3,1],C5:[null,null,5,5,3,null],G5:[null,null,null,5,5,3],D5:[null,null,null,7,5,null],E5:[null,null,null,2,2,0]};
const R=(v,o)=>g(v,{},o); // silence guitare

/* ===================== GUITARE RYTHMIQUE ===================== */
const rh=[];
// Intro (4 mesures, reprise ×2) : arpèges laisser sonner
const arp=(name,bassStr,o0={})=>{const sh=CH[name]; const top=[3,2,1,2]; const out=[g(8,{[bassStr]:sh[bassStr-1]},Object.assign({ch:name,lr:1},o0))];
  [3,2,1,2,3,2,1].forEach((s,i)=>out.push(g(8,{[s]:sh[s-1]},{lr:1}))); return out;};
rh.push(bar('|:'),...arp('Am',5,{sec:'Intro',mk:'§'}).map((b,i)=>i===0?Object.assign(b,{mk:undefined}):b)); delete rh[1].mk;
rh.push(bar(),...arp('F',4),bar(),...arp('C',5),bar(),...arp('G',6),bar(':|','x2'));
// Couplet (8 mesures) : power chords étouffés, coups bas/haut, notes mortes
const pmBar=(name,first)=>{const sh=chord(CH[name]); const x={}; for(const k in sh)x[k]={f:'x'};
  return [g(8,sh,Object.assign({ch:name,pm:1,tq:'⊓'},first||{})),g(8,sh,{pm:1,tq:'⊓'}),g(8,x,{tq:'V'}),g(8,sh,{pm:1,tq:'⊓'}),g(8,sh,{pm:1,tq:'⊓'}),g(8,x,{tq:'V'}),g(8,sh,{tq:'⊓'}),g(8,sh,{tq:'V'})];};
rh.push(...pmBar('A5',{sec:'Couplet',mk:'§'}),bar(),...pmBar('F5'),bar(),...pmBar('C5'),bar(),...pmBar('G5'),bar());
rh.push(...pmBar('A5'),bar(),...pmBar('F5'),bar(),...pmBar('C5'),bar(),
  g(8,chord(CH.G5),{ch:'G5',pm:1}),g(8,chord(CH.G5),{pm:1}),g(8,chord(CH.G5),{pm:1}),g(8,chord(CH.G5),{pm:1}),g(4,chord(CH.E5),{ch:'E5'}),R(4),bar('||'));
// Refrain (4 mesures) : accords ouverts grattés, rasgueado, triolets
const strum=(name,o={})=>{const sh=chord(CH[name]); return [g(4,sh,Object.assign({ch:name,br:'↓'},o)),g(8,sh,{br:'↓'}),g(8,sh,{br:'↑'}),g(8,sh,{br:'↑',tq:'V'}),g(8,sh,{br:'↓'}),g(4,sh,{br:'↓'})];};
rh.push(...strum('F',{sec:'Refrain',mk:'⊕'}),bar(),...strum('G'),bar(),
  g(4,chord(CH.Am),{ch:'Am',tq:'R'}),g(8,chord(CH.Am),{tu:3,br:'↓'}),g(8,chord(CH.Am),{tu:3,br:'↑'}),g(8,chord(CH.Am),{tu:3,br:'↓'}),g(2,chord(CH.Am),{br:'↓',lr:1}),bar(),
  g(2,chord(CH.Am),{br:'↓'}),g(2,chord(CH.G),{ch:'G',br:'↓'}),bar('||'));
// Pont (reprise, 1re/2e fois) : laisser sonner, accords tenus et liés
const tied=sh=>{const o=chord(sh); for(const k in o)o[k]={f:o[k],ti:1}; return o;};
rh.push(bar('|:'),g(2,chord(CH.Dm),{ch:'Dm',sec:'Pont',lr:1}),g(2,tied(CH.Dm),{lr:1}),bar(),
  g(2,chord(CH.Am),{ch:'Am',lr:1}),g(4,{5:0,3:2,2:1},{lr:1}),g(4,{4:2,1:0},{lr:1}),bar(),
  g(1,chord(CH.E),{ch:'E',mk:'1.',lr:1}),bar(':|'),
  g(2,chord(CH.E),{ch:'E',mk:'2.'}),g(4,{6:0,4:{f:2,v:1}}),g(4,{6:{f:0,ti:1},4:{f:2,ti:1}}),bar('||'));
// Solo (4 mesures) : accompagnement simple
const comp=(name,o={})=>{const sh=chord(CH[name]); return [g(4,sh,Object.assign({ch:name},o)),R(8),g(8,sh),g(4,sh,{pm:1}),g(4,sh)];};
rh.push(...comp('Am',{sec:'Solo'}),bar(),...comp('F'),bar(),...comp('C'),bar(),g(2,chord(CH.G),{ch:'G'}),g(2,chord(CH.E),{ch:'E',br:'↓'}),bar('||','D.S.al⊕'));
// Outro (2 mesures)
rh.push(g(2,chord(CH.Am),{ch:'Am',sec:'Outro',mk:'⊕',lr:1,br:'↑'}),g(2,tied(CH.Am),{lr:1}),bar(),
  g(4,{1:{f:12,ha:1},2:{f:12,ha:1},3:{f:12,ha:1}},{lr:1}),g(4,{4:{f:7,ha:1},5:{f:7,ha:1}},{lr:1}),g(2,{6:0},{mk:'Fine'}),bar('||'));

/* ===================== GUITARE SOLO ===================== */
const ld=[];
// Intro : harmoniques puis tapping
ld.push(bar('|:'),g(2,{1:{f:12,ha:1},2:{f:12,ha:1}},{sec:'Intro',lr:1}),g(4,{3:{f:7,ha:1}},{lr:1}),g(4,{4:{f:5,ha:1}},{lr:1}),bar(),
  R(1),bar(),
  g(16,{1:{f:12,tp:1,lg:1}}),g(16,{1:{f:8,lg:1}}),g(16,{1:{f:5,lg:1}}),g(16,{1:8}),g(16,{1:{f:12,tp:1,lg:1}}),g(16,{1:{f:8,lg:1}}),g(16,{1:{f:5,lg:1}}),g(16,{1:8}),
  g(16,{1:{f:15,tp:1,lg:1}}),g(16,{1:{f:10,lg:1}}),g(16,{1:{f:7,lg:1}}),g(16,{1:10}),g(16,{1:{f:15,tp:1,lg:1}}),g(16,{1:{f:10,lg:1}}),g(16,{1:{f:7,lg:1}}),g(16,{1:10}),bar(),
  g(4,{2:{f:3,b:2}}),g(4,{2:{f:3,v:1}}),g(2,{3:{f:0}},{lr:1}),bar(':|'));
// Couplet : silence puis petites phrases avec notes fantômes et glissés
ld.push(R(1,{sec:'Couplet'}),bar(),R(1),bar(),
  R(4),g(8,{3:{f:5,sl:1}}),g(8,{3:7}),g(4,{2:{f:5,g:1}}),g(4,{2:5}),bar(),
  g(4,{2:{f:8,v:1}}),g(8,{2:{f:8,sl:1}}),g(8,{2:10}),g(2,{2:{f:10,v:1}}),bar(),
  R(1),bar(),R(1),bar(),
  R(4),g(8,{3:{f:9,lg:1}}),g(8,{3:10}),g(8,{3:{f:9,lg:1}}),g(8,{3:7}),g(4,{4:{f:7,g:1}}),bar(),
  g(4,{4:9},{}),g(4,{4:{f:7,sl:1}}),g(2,{4:9}),bar('||'));
// Refrain : tirés, vibrato, liés, triolets
ld.push(g(4,{2:{f:6,b:2}},{sec:'Refrain'}),g(4,{2:{f:8,v:1}}),g(8,{1:{f:5,lg:1}}),g(8,{1:8}),g(4,{1:{f:5,v:1}}),bar(),
  g(8,{2:{f:8,b:1}},{tu:3}),g(8,{2:{f:6,lg:1}},{tu:3}),g(8,{2:5},{tu:3}),g(8,{3:{f:7,lg:1}},{tu:3}),g(8,{3:5},{tu:3}),g(8,{4:7},{tu:3}),g(2,{3:{f:7,b:2,v:1}}),bar(),
  g(4,{1:{f:8,b:3}}),g(4,{1:{f:8,ti:1,b:3}}),g(8,{1:{f:10,lg:1}}),g(8,{1:8}),g(8,{2:{f:10,lg:1}}),g(8,{2:8}),bar(),
  g(4,{2:{f:10,v:1}},{dot:1}),g(8,{3:{f:9,sl:1}}),g(2,{3:{f:7,v:1}}),bar('||'));
// Pont : quintolet, sextolet, septolet
const run=(tu,frets,s)=>frets.map((f,i)=>g(16,{[s[i]||s[0]]:f},{tu}));
ld.push(bar('|:'),...run(5,[5,7,8,7,5],[1]).map((b,i)=>i===0?Object.assign(b,{sec:'Pont'}):b),...run(6,[6,8,10,8,6,5],[2]),g(2,{1:{f:5,v:1}}),bar(),
  ...run(7,[5,7,8,10,8,7,5],[1]),g(4,{2:{f:6,b:1}}),g(2,{2:5}),bar(),
  g(1,{3:{f:9,v:1}},{mk:'1.'}),bar(':|'),
  g(2,{3:{f:9,b:2}},{mk:'2.'}),g(2,{3:{f:7,v:1}}),bar('||'));
// Solo : tirés, glissés, liés rapides, notes étouffées
ld.push(g(8,{1:{f:17,b:2}},{sec:'Solo'}),g(8,{1:17}),g(16,{1:{f:17,lg:1}}),g(16,{1:15}),g(16,{1:{f:13,lg:1}}),g(16,{1:12}),g(4,{2:{f:15,b:3,v:1}}),g(8,{2:{f:13,sl:1}}),g(8,{2:15}),bar(),
  g(16,{3:14}),g(16,{3:{f:12,lg:1}}),g(16,{3:14}),g(16,{2:13}),g(16,{2:15}),g(16,{2:{f:13,lg:1}}),g(16,{2:12}),g(16,{3:14}),g(2,{3:{f:14,v:1}}),bar(),
  g(8,{3:{f:12,sl:1}}),g(8,{3:14}),g(8,{3:{f:14,b:2}}),g(8,{2:'x'}),g(8,{2:'x'}),g(8,{2:{f:12,g:1}}),g(4,{2:{f:13,v:1}}),bar(),
  g(4,{1:{f:12,b:2}},{dot:1}),g(8,{1:{f:12,ti:1}}),g(2,{1:{f:12,ha:1}},{lr:1}),bar('||'));
ld.push(g(2,{1:{f:12,ha:1}},{sec:'Outro',lr:1}),g(2,{2:{f:12,ha:1}},{lr:1}),bar(),g(1,{1:{f:5,v:1}},{lr:1}),bar('||'));

{ // paroles sous la mélodie du refrain
  const sy='Rue des Trois É-tangs on y re-vient tou-jours au bout du che-min qui nous at-tend'.split(' ').flatMap(w=>{const p=w.split('-'); return p.map((x,k)=>x+(k<p.length-1?'-':''));});
  let i=ld.findIndex(x=>x.sec==='Refrain'), q=0; for(;i<ld.length&&q<sy.length;i++){const x=ld[i]; if(x.k==='beat'&&x.n.some(n=>n&&!n.ti))x.ly=sy[q++];}}
/* ===================== BASSE ===================== */
const ba=[]; const root={Am:[3,0],F:[4,1],C:[3,3],G:[4,3],Dm:[2,0],E:[4,0],A5:[3,0],F5:[4,1],C5:[3,3],G5:[4,3],E5:[4,0]}; // [corde, case]
const rt=(c,v,o)=>bs(v,{[root[c][0]]:root[c][1]},o);
ba.push(bar('|:'),rt('Am',1,{sec:'Intro'}),bar(),rt('F',2),bs(2,{4:{f:1,ti:1}}),bar(),rt('C',2),bs(4,{3:3}),bs(4,{2:2}),bar(),rt('G',2),bs(4,{4:3}),bs(4,{4:{f:2,sl:1}}),bar(':|'));
const eights=(c,first)=>Array.from({length:8},(_,i)=>rt(c,8,i===0?first:(i===3||i===7?{}:{})));
ba.push(...eights('A5',{sec:'Couplet'}),bar(),...eights('F5'),bar(),...eights('C5'),bar(),...eights('G5'),bar());
ba.push(rt('A5',8),bs(8,{3:{f:0,g:1}}),rt('A5',8),bs(8,{3:'x'}),rt('A5',8),bs(8,{2:2}),bs(8,{2:{f:2,lg:1}}),bs(8,{2:4}),bar(),
  ...eights('F5'),bar(),...eights('C5'),bar(),rt('G5',4,{}),rt('G5',4),bs(4,{4:{f:0}}),bs(4,{4:{f:0,v:1}}),bar('||'));
ba.push(rt('F',4,{dot:1,sec:'Refrain'}),rt('F',8),bs(4,{3:3}),bs(4,{4:1}),bar(),
  rt('G',4,{dot:1}),rt('G',8),bs(4,{3:5}),bs(4,{4:3}),bar(),
  rt('Am',16),rt('Am',16),bs(8,{3:0}),bs(16,{2:2}),bs(16,{2:2}),bs(8,{1:2}),bs(2,{3:{f:0,v:1}}),bar(),
  rt('Am',2),rt('G',4),bs(4,{4:{f:3,sl:1}}),bar('||'));
ba.push(bar('|:'),rt('Dm',8,{sec:'Pont',tq:'S'}),bs(8,{1:7},{tq:'P'}),rt('Dm',8,{tq:'S'}),bs(8,{1:7},{tq:'P'}),rt('Dm',8,{tq:'S'}),bs(8,{3:{f:'x'}}),rt('Dm',8,{tq:'S'}),bs(8,{1:7},{tq:'P'}),bar(),
  rt('Am',8,{tq:'S'}),bs(8,{2:7},{tq:'P'}),rt('Am',8,{tq:'S'}),bs(8,{2:7},{tq:'P'}),rt('Am',4),bs(4,{3:{f:2,lg:1}}),bar(),
  rt('E',1,{mk:'1.'}),bar(':|'),rt('E',2,{mk:'2.'}),bs(2,{4:{f:0,ha:0}}),bar('||'));
ba.push(rt('Am',4,{sec:'Solo'}),rt('Am',8),rt('Am',8),bs(4,{3:2}),bs(4,{3:3}),bar(),rt('F',4),rt('F',8),rt('F',8),bs(4,{3:3}),bs(4,{3:{f:2,sl:1}}),bar(),
  rt('C',4),rt('C',8),rt('C',8),bs(4,{2:2}),bs(4,{3:3}),bar(),rt('G',2),rt('E',4),bs(4,{4:{f:0,g:1}}),bar('||'));
ba.push(rt('Am',1,{sec:'Outro',lr:1}),bar(),bs(1,{2:{f:7,ha:1}},{lr:1}),bar('||'));

/* ===================== BATTERIE ===================== */
const L={C:0,R:1,HH:2,SD:3,T1:4,FT:5,BD:6};
const dr=(v,hits,o={})=>{const a=new Array(7).fill(null); hits.split(' ').filter(Boolean).forEach(h=>{const ac=/!$/.test(h), k=h.replace('!',''); a[L[k]]=ac?{f:'x',ac:1}:{f:'x'};}); const d={v}; if(o.dot)d.dot=1; if(o.tu)d.tu=o.tu; const b={k:'beat',n:a,sp:1,d}; ['sec','mk'].forEach(k=>{if(o[k])b[k]=o[k];}); return b;};
const rock=(o)=>[dr(8,'HH BD',o),dr(8,'HH'),dr(8,'HH SD'),dr(8,'HH BD'),dr(8,'HH BD'),dr(8,'HH'),dr(8,'HH SD'),dr(8,'HH')];
const ride=(o)=>[dr(4,'R BD',o),dr(4,'R'),dr(4,'R BD'),dr(4,'R')];
const fill=()=>[dr(8,'HH BD'),dr(8,'HH'),dr(8,'HH SD'),dr(8,'HH BD'),dr(16,'SD'),dr(16,'SD'),dr(16,'T1'),dr(16,'T1'),dr(16,'FT'),dr(16,'FT'),dr(16,'SD!'),dr(16,'SD')];
const fill2=()=>[dr(8,'T1',{tu:3}),dr(8,'T1',{tu:3}),dr(8,'FT',{tu:3}),dr(8,'SD',{tu:3}),dr(8,'T1',{tu:3}),dr(8,'FT',{tu:3}),dr(4,'SD! BD'),dr(4,'C! BD')];
const dm=[];
dm.push(bar('|:'),...ride({sec:'Intro'}),bar(),...ride(),bar(),...ride(),bar(),dr(4,'R BD'),dr(4,'R'),dr(8,'SD',{tu:3}),dr(8,'SD',{tu:3}),dr(8,'SD',{tu:3}),dr(8,'T1'),dr(8,'FT'),bar(':|'));
dm.push(dr(8,'C! BD',{sec:'Couplet'}),...rock().slice(1),bar()); for(let i=0;i<6;i++)dm.push(...rock(),bar()); dm.push(...fill(),bar('||'));
const refr=(o)=>[dr(8,'R BD',o),dr(8,'R'),dr(8,'R SD'),dr(8,'R'),dr(8,'R BD'),dr(8,'R BD'),dr(8,'R SD'),dr(8,'R')];
dm.push(dr(8,'C! BD',{sec:'Refrain'}),...refr().slice(1),bar(),...refr(),bar(),...refr(),bar(),...fill2(),bar('||'));
const half=(o)=>[dr(8,'HH BD',o),dr(8,'HH'),dr(8,'HH'),dr(8,'HH'),dr(8,'HH SD!'),dr(8,'HH'),dr(8,'HH'),dr(8,'HH BD')];
dm.push(bar('|:'),...half({sec:'Pont'}),bar(),...half(),bar(),dr(2,'C BD',{mk:'1.'}),dr(8,'SD'),dr(8,'SD'),dr(8,'T1'),dr(8,'FT'),bar(':|'),dr(4,'C! BD',{mk:'2.'}),dr(16,'SD'),dr(16,'SD'),dr(16,'SD'),dr(16,'SD'),dr(8,'T1',{tu:3}),dr(8,'T1',{tu:3}),dr(8,'FT',{tu:3}),dr(4,'C! BD'),bar('||'));
const open=(o)=>[dr(8,'HH BD',o),dr(8,'HH!'),dr(8,'HH SD'),dr(8,'HH!'),dr(8,'HH BD'),dr(8,'HH! BD'),dr(8,'HH SD'),dr(8,'HH!')];
dm.push(dr(8,'C! BD',{sec:'Solo'}),...open().slice(1),bar(),...open(),bar(),...open(),bar(),...fill(),bar('||'));
dm.push(dr(1,'C! BD',{sec:'Outro'}),bar(),dr(4,'R'),dr(4,'R'),dr(4,'R'),dr(4,'C! BD'),bar('||'));

/* ===================== assemblage ===================== */
const song={rh:{on:true,sig:[4,4],tempo:96},tracks:[
  {name:'Rythmique',named:true,tun:GTR.slice(),capo:0,items:rh},
  {name:'Solo',named:true,tun:GTR.slice(),capo:0,items:ld},
  {name:'Basse',named:true,tun:BASS.slice(),capo:0,items:ba},
  {name:'Batterie',named:true,drum:1,tun:T.DRUM_TUN.slice(),capo:0,items:dm}]};
song.tracks.forEach(t=>{t.items.forEach(x=>{if(x.k==='beat'){Object.keys(x).forEach(k=>x[k]===undefined&&delete x[k]);}}); t.rh=song.rh;});
// contrôle : chaque mesure fait bien 4 temps
song.tracks.forEach(t=>{const ms=T.measures(t); const bad=ms.filter(m=>m.beats&&m.ticks!==T.measTicks([4,4])); console.error(t.name,'mesures',ms.filter(m=>m.beats).length,'fausses',bad.map(m=>m.a+':'+m.ticks/T.TPQ));});
const out={rh:song.rh,tracks:song.tracks.map(t=>Object.assign({name:t.name,named:t.named,tun:t.tun,capo:t.capo,items:t.items},t.drum?{drum:1}:{}))};
const lines=T.songToAscii(out);
fs.writeFileSync(__dirname+'/demo-song.txt',lines.join('\n')+'\n');
fs.writeFileSync(__dirname+'/demo-song.json',JSON.stringify(out));
// aller-retour texte
const back=T.songFromAscii(lines); console.error('pistes relues',back.tracks.length, back.tracks.map(t=>T.measures(Object.assign(t,{rh:back.rh})).filter(m=>m.beats).length));
fs.writeFileSync(__dirname+'/../tabed-demo.js','/* morceau de démonstration de l\'éditeur de tablature (généré par demo/gen-demo.js) */\n(window.TabEditorDemo={title:"Rue des Trois Étangs (démo)",text:'+JSON.stringify(lines.join('\n'))+'});\n');
