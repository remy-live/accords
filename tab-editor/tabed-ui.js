/* ===== Éditeur de tablature — interface =====
   TabEditor.open({ lines|text|doc, title, chords:[…], capo, shape:fn(name)->frets, onSave(res), onClose() })
   res = { lines:[ligne d'accords?, cordes…], title, capo, tun } */
(function(G){
'use strict';
const T=G.TabCore;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const NS='http://www.w3.org/2000/svg';

/* ---------- styles ---------- */
const CSS=`
#tabed{--bg:#0e0e10;--s1:#141417;--s2:#1a1a1e;--s3:#222227;--ln:#2e2e35;--tx:#ececf0;--mu:#9b9ba6;--fa:#6b6b75;--ac:#fb923c;--acr:251,146,60;--te:#2dd4bf;--sk:#7dd3fc;--vi:#c4b5fd;--li:#bef264;--rd:#fca5a5;--pk:#f9a8d4;--yl:#fde68a;--st:#55555f;
  position:fixed;inset:0;z-index:2147480000;background:var(--bg);color:var(--tx);font:14px/1.35 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent}
#tabed[hidden],#tabed [hidden]{display:none!important}
#tabed *{box-sizing:border-box}
:where(#tabed) button{font:inherit;color:inherit;background:var(--s3);border:1px solid var(--ln);border-radius:10px;cursor:pointer;min-height:36px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;user-select:none;-webkit-user-select:none}
:where(#tabed) button:hover{border-color:#44444d}
:where(#tabed) button:active{transform:translateY(1px)}
:where(#tabed) button[aria-pressed=true]{background:var(--ac);color:#111;border-color:var(--ac)}
:where(#tabed) button:disabled{opacity:.35;pointer-events:none}
:where(#tabed) input,:where(#tabed) textarea,:where(#tabed) select{font:inherit;color:var(--tx);background:var(--s2);border:1px solid var(--ln);border-radius:10px;padding:0 10px;min-height:36px}
:where(#tabed) .ic{width:36px;padding:0}
/* en-tête */
.te-hd{display:flex;align-items:center;gap:8px;padding:8px 12px;padding-top:max(8px,env(safe-area-inset-top));background:var(--s1);border-bottom:1px solid #26262b;flex:none}
.te-ttl{display:flex;flex-direction:column;min-width:0;flex:1 1 auto}
.te-ttl small{font:800 10.5px system-ui;letter-spacing:.12em;color:var(--te)}
.te-ttl input{background:transparent;border-color:transparent;font-weight:700;font-size:16px;padding:0 6px;margin-left:-6px;min-height:30px;width:100%;max-width:420px}
.te-ttl input:focus{background:var(--s2);border-color:var(--ln)}
.te-tun{flex-direction:column;align-items:flex-start!important;gap:0!important;line-height:1.1;padding:2px 12px!important}
.te-tun b{font-size:12.5px}.te-tun i{font:600 11px ui-monospace,Menlo,monospace;color:var(--te);font-style:normal}
.te-seg{display:inline-flex;align-items:center;border:1px solid var(--ln);border-radius:10px;overflow:hidden;flex:none}
.te-seg button{border:0!important;border-radius:0!important;background:transparent!important;min-height:34px}
.te-seg button[aria-pressed=true]{background:var(--ac)!important;color:#111}
.te-zoom b{min-width:46px;text-align:center;font-size:12px;color:var(--mu);font-weight:600}
.te-ok{background:var(--ac)!important;color:#111!important;border-color:var(--ac)!important;font-weight:800}
/* corps */
.te-body{flex:1;min-height:0;display:flex}
.te-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}
.te-staff{flex:1;overflow:auto;padding:14px 12px 40px;touch-action:pan-y;outline:none;position:relative}
.te-staff svg{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.te-ascii{flex:1;display:flex;flex-direction:column;gap:8px;padding:12px}
.te-ascii textarea{flex:1;min-height:200px;font:15px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:12px;white-space:pre;resize:none}
.te-ascii .te-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--mu);font-size:13px}
.te-status{flex:none;display:flex;gap:14px;align-items:center;padding:6px 14px;border-top:1px solid #1f1f24;color:var(--mu);font-size:12.5px;min-height:32px;overflow:hidden;white-space:nowrap}
.te-status b{color:var(--tx);font-weight:600}
.te-status .k{border:1px solid var(--ln);border-radius:5px;padding:0 5px;font:600 11px ui-monospace,monospace;color:var(--tx)}
/* barre de sélection */
.te-selbar{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:4px;padding:5px;border-radius:14px;background:#28282e;border:1px solid #3a3a42;box-shadow:0 12px 30px rgba(0,0,0,.5);max-width:calc(100% - 16px);overflow-x:auto;scrollbar-width:none}
.te-selbar[hidden]{display:none}
.te-selbar span{font:700 11.5px system-ui;color:var(--ac);padding:0 6px;white-space:nowrap}
.te-selbar button{min-height:34px;padding:0 10px;font-size:13px}
/* panneau */
.te-dock{flex:none;width:332px;border-left:1px solid #26262b;background:var(--s1);overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:14px}
.te-sec{display:flex;flex-direction:column;gap:7px}
.te-lab{font:800 10.5px system-ui;letter-spacing:.11em;text-transform:uppercase;color:var(--mu);display:flex;align-items:center;gap:8px}
.te-lab:after{content:'';flex:1;height:1px;background:#26262b}
.te-keys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.te-keys .te-k0{grid-column:1/4}
.te-keys button{min-height:48px;font:700 20px system-ui;font-variant-numeric:tabular-nums}
.te-keys .te-k2{font-size:15px;color:var(--mu)}
.te-arrows{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.te-arrows button{min-height:44px;font-size:18px}
.te-fx{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.te-fx button{min-height:50px;flex-direction:column;gap:1px;padding:0 2px;color:var(--fxc);background:color-mix(in srgb,var(--fxc) 9%,var(--s3));border-color:color-mix(in srgb,var(--fxc) 28%,var(--ln))}
.te-fx button small{font:700 9px system-ui;letter-spacing:-.2px;color:var(--fxc);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.te-fx button[aria-pressed=true]{background:var(--fxc);color:#111;border-color:var(--fxc)}
.te-fx button[aria-pressed=true] small{color:#111}
.te-ins{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.te-ins button{min-height:40px;justify-content:flex-start;font-size:13.5px}
.te-ins button b{width:20px;text-align:center;color:var(--ac)}
.te-mode{display:flex;border:1px solid var(--ln);border-radius:10px;overflow:hidden}
.te-mode button{flex:1;border:0!important;border-radius:0!important;background:transparent!important;font-size:12.5px;min-height:34px;padding:0 4px}
.te-mode button[aria-pressed=true]{background:var(--ac)!important;color:#111}
.te-fret svg{display:block;width:100%;cursor:pointer;touch-action:manipulation}
.te-fretbar{display:flex;gap:6px;align-items:center}
.te-fretbar button{min-height:30px;font-size:12px;padding:0 10px}
.te-fretbar span{flex:1;color:var(--mu);font-size:12px}
/* popovers / dialogues */
.te-pop{position:fixed;z-index:2147480010;background:#1d1d22;border:1px solid #3a3a42;border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.55);padding:10px;display:flex;flex-direction:column;gap:8px;max-width:min(360px,calc(100vw - 16px))}
.te-pop .te-lab{font-size:10px}
.te-pop .te-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.te-pop .te-grid button{min-height:40px;font-size:13px;padding:0 6px}
.te-pop .te-mk button{font-family:Georgia,'Times New Roman',serif;font-style:italic;color:var(--vi)}
.te-back{position:fixed;inset:0;z-index:2147480005;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:12px}
.te-dlg{background:var(--s1);border:1px solid #33333a;border-radius:18px;width:min(560px,100%);max-height:calc(100dvh - 24px);overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 24px 60px rgba(0,0,0,.6)}
.te-dlg h3{margin:0;font-size:18px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.te-chips{display:flex;flex-wrap:wrap;gap:6px}
.te-chips button{min-height:32px;border-radius:16px;font-weight:700;font-size:13px}
.te-chips button i{font:600 11px ui-monospace,monospace;font-style:normal;opacity:.65}
.te-str{display:grid;grid-template-columns:22px 40px 64px 40px 1fr;gap:6px;align-items:center}
.te-str b{font:800 17px ui-monospace,monospace;text-align:center;color:var(--te)}
.te-str span{color:var(--mu);font-size:12px}
.te-dlg .te-mode button{min-width:0;padding:0 4px;font-size:12.5px;white-space:normal;line-height:1.1}
.te-step{display:flex;align-items:center;gap:8px}.te-step b{min-width:34px;text-align:center;font-size:20px}
.te-diag{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.te-diag svg{flex:none}
.te-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147480020;background:#2a2a30;border:1px solid #3a3a42;color:var(--tx);padding:9px 16px;border-radius:12px;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.5);pointer-events:none}
/* téléphone / tablette portrait : panneau en bas */
@media (max-width:900px),(orientation:portrait) and (max-width:1100px){
  .te-body{flex-direction:column}
  .te-dock{width:auto;border-left:0;border-top:1px solid #26262b;max-height:48dvh;padding:8px 10px;gap:8px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-content:start}
  .te-dock .te-lab{display:none}
  .te-dock .te-sec.te-wide{grid-column:1/-1}
  .te-keys button{min-height:42px;font-size:18px}
  .te-arrows button{min-height:40px}
  .te-fx{grid-template-columns:repeat(7,minmax(0,1fr))}
  .te-fx button{min-height:42px}.te-fx button small{font-size:8.5px}
  .te-mode button{flex:1 1 0;min-width:0;font-size:11.5px;padding:0 1px;overflow:hidden;letter-spacing:-.2px}
  .te-ins{grid-template-columns:repeat(3,minmax(0,1fr))}.te-ins button{min-height:36px;font-size:12px;padding:0 6px}
  .te-hd .te-hide-s{display:none}
  .te-status{display:none}
  .te-selbar{bottom:10px}
}
@media (max-width:560px){
  .te-hd{flex-wrap:wrap;gap:6px;padding:6px 8px}
  .te-hd>*{order:3}.te-hd>[data-close]{order:0}.te-ttl{order:1;flex:1 1 calc(100% - 150px)}.te-hd>.te-ok{order:2}
  .te-hd button{min-height:32px;padding:0 10px;font-size:13px}.te-tun{padding:1px 10px!important}
  .te-ttl input{font-size:15px;min-height:28px}
  .te-fx button small{display:none}
}
`;

/* ---------- état ---------- */
let LASTN=null, D=null, O={}, C={i:0,s:0}, SEL=null, CLIP=null, H=[], F=[], typing=null, advT=null, root=null, LAY=null, play=null, dirty=false;
const PREF_KEY='tabEditor.prefs';
let P={step:'stay',zoom:1,input:'pad',ascii:false,hi:false};
try{Object.assign(P,JSON.parse(localStorage.getItem(PREF_KEY)||'{}'));}catch(e){}
const savePrefs=()=>{try{localStorage.setItem(PREF_KEY,JSON.stringify(P));}catch(e){}};
const S=()=>D.tun.length;
const items=()=>D.items;

/* ---------- utilitaires du modèle ---------- */
function tail(){const it=items(); if(!it.length||!T.isBeat(it[it.length-1])||!T.isEmpty(it[it.length-1]))it.push(T.emptyBeat(S()));}
function fixCursor(){const it=items(); if(!T.isBeat(it[C.i])){let j=T.nextBeatIdx(it,C.i); if(j<0)j=T.prevBeatIdx(it,C.i); if(j<0){tail(); j=it.length-1;} C.i=j;} C.s=clamp(C.s,0,S()-1);}
function snap(){H.push(JSON.stringify({D,C})); if(H.length>300)H.shift(); F=[]; dirty=true;}
function undo(){if(!H.length)return toast('Rien à annuler'); F.push(JSON.stringify({D,C})); const o=JSON.parse(H.pop()); D=o.D; C=o.C; SEL=null; typing=null; render();}
function redo(){if(!F.length)return; H.push(JSON.stringify({D,C})); const o=JSON.parse(F.pop()); D=o.D; C=o.C; SEL=null; typing=null; render();}
const curBeat=()=>items()[C.i];
const curNote=()=>{const b=curBeat(); return b&&b.n[C.s];};

/* ---------- saisie ---------- */
function digit(d){
  clearTimeout(advT); advT=null;
  if(SEL){SEL=null;}
  const b=curBeat(), cur=b.n[C.s];
  // 1 ou 2 puis un chiffre = 10 à 29 (pas en mode accord : on tape une corde par chiffre, « +10 » pour les cases hautes)
  const same=P.step!=='chord'&&typing&&typing.i===C.i&&typing.s===C.s&&typing.n===1&&cur&&typeof cur.f==='number'&&cur.f<=2;
  snap();
  let f, two=false;
  if(same&&cur.f*10+d<=T.MAXF){f=cur.f*10+d; two=true;} else f=d;
  const keep=cur&&cur.f!=='x'?cur:{};
  b.n[C.s]=Object.assign({},keep,{f});
  typing={i:C.i,s:C.s,n:two?2:1}; LASTN={i:C.i,s:C.s};
  audition(C.s,f);
  if(P.step==='next'){
    if(!two&&f<=2){advT=setTimeout(()=>{advT=null; advance(); render();},750);}  // on laisse le temps de taper 12
    else advance();
  } else if(P.step==='chord')advance();
  tail(); render();
}
function plus10(){ // ajoute 10 à la dernière note tapée (ou à la note sous le curseur)
  clearTimeout(advT); advT=null; const it=items(); let tg=curNote()?{i:C.i,s:C.s}:LASTN;
  const b=tg&&it[tg.i], n=b&&T.isBeat(b)&&b.n[tg.s]; if(!n||typeof n.f!=='number')return toast('Tape d’abord une note');
  if(n.f+10>T.MAXF)return toast('Case maximale : '+T.MAXF); snap(); n.f+=10; audition(tg.s,n.f); typing=null; render();}
function advance(){typing=null; const it=items();
  if(P.step==='chord'){if(C.s<S()-1){C.s++; return;} C.s=0;}
  let j=T.nextBeatIdx(it,C.i); if(j<0){it.push(T.emptyBeat(S())); j=it.length-1;} C.i=j;}
function clearCell(){
  if(SEL)return delSel();
  const it=items(), b=curBeat();
  if(b.n[C.s]){snap(); b.n[C.s]=null; typing=null; render(); return;}
  const p=T.prevBeatIdx(it,C.i); if(p<0)return;
  // case vide : on recule ; un temps vide qu'on quitte disparaît (et la barre juste avant un temps vide final)
  if(T.isEmpty(b)){snap(); if(C.i<it.length-1)it.splice(C.i,1); else if(it[C.i-1]&&it[C.i-1].k==='bar')it.splice(C.i-1,1);}
  C.i=p; typing=null; tail(); fixCursor(); render();}
function move(dc,dr,ext){
  clearTimeout(advT); advT=null; typing=null;
  const it=items(); const from={...C};
  if(dc){let j=dc>0?T.nextBeatIdx(it,C.i):T.prevBeatIdx(it,C.i); if(j<0&&dc>0){if(!T.isEmpty(curBeat())){it.push(T.emptyBeat(S())); j=it.length-1;} else j=C.i;} if(j>=0)C.i=j;}
  if(dr)C.s=clamp(C.s+dr,0,S()-1);
  if(ext){const a=SEL?SEL.anchor:from; SEL={anchor:a,a:Math.min(a.i,C.i),b:Math.max(a.i,C.i),r1:Math.min(a.s,C.s),r2:Math.max(a.s,C.s)};}
  else SEL=null;
  render();}
function insBeat(){snap(); items().splice(C.i,0,T.emptyBeat(S())); typing=null; render();}
function delBeat(){const it=items(); if(SEL)return delSel(); snap(); if(C.i<it.length-1||!T.isEmpty(it[C.i])){it.splice(C.i,1);} tail(); fixCursor(); render();}
function insBar(t){snap(); const it=items(); let at=C.i+1; if(T.isEmpty(curBeat())&&C.i===it.length-1)at=C.i; it.splice(at,0,{k:'bar',t:t||'|'}); tail(); const j=T.nextBeatIdx(it,at); C.i=j>=0?j:it.length-1; typing=null; render();}
function toggleFx(k){
  const targets=SEL?selNotes():[[curBeat(),C.s]].filter(([b,s])=>b.n[s]);
  if(!targets.length)return toast('Place-toi sur une note');
  snap();
  const on=!targets.every(([b,s])=>fxOn(b.n[s],k));
  targets.forEach(([b,s])=>{const n=b.n[s];
    if(k==='x'){if(on){b.n[s]={f:'x'};}else b.n[s]={f:n._f!=null?n._f:0}; return;}
    if(n.f==='x'&&k!=='x')return;
    if(k==='lg'){n.lg=on?1:undefined; if(on)delete n.sl;}
    else if(k==='sl'){n.sl=on?1:undefined; if(on)delete n.lg;}
    else if(k==='b'){if(on)n.b=n.b||2; else delete n.b;}
    else if(k==='v'){n.v=on?1:undefined;}
    else if(k==='ha'){n.ha=on?1:undefined; if(on)delete n.g;}
    else if(k==='g'){n.g=on?1:undefined; if(on)delete n.ha;}
    Object.keys(n).forEach(x=>n[x]===undefined&&delete n[x]);});
  render();}
const fxOn=(n,k)=>!!n&&(k==='x'?n.f==='x':!!n[k]);
function transpose(d){
  const targets=SEL?selNotes():[[curBeat(),C.s]].filter(([b,s])=>b.n[s]);
  if(!targets.length)return; snap();
  targets.forEach(([b,s])=>{const n=b.n[s]; if(typeof n.f==='number')n.f=clamp(n.f+d,0,T.MAXF);}); render();}

/* ---------- sélection ---------- */
function selNotes(){const out=[]; if(!SEL)return out; const it=items(); for(let i=SEL.a;i<=SEL.b;i++){const b=it[i]; if(!T.isBeat(b))continue; for(let s=SEL.r1;s<=SEL.r2;s++)if(b.n[s])out.push([b,s]);} return out;}
const selFull=()=>SEL&&SEL.r1===0&&SEL.r2===S()-1;
function copySel(cut){if(!SEL)return; const it=items(), full=selFull();
  CLIP={full,r1:SEL.r1,r2:SEL.r2,items:JSON.parse(JSON.stringify(it.slice(SEL.a,SEL.b+1).filter(x=>full||T.isBeat(x)))).map(x=>{if(T.isBeat(x)&&!full)x.n=x.n.map((n,s)=>s>=SEL.r1&&s<=SEL.r2?n:null); return x;})};
  if(cut)delSel(); else toast('Copié : '+CLIP.items.filter(T.isBeat).length+' temps');
  render();}
function delSel(){if(!SEL)return; snap(); const it=items();
  if(selFull()){it.splice(SEL.a,SEL.b-SEL.a+1); C.i=Math.min(SEL.a,it.length-1);}
  else for(let i=SEL.a;i<=SEL.b;i++){const b=it[i]; if(T.isBeat(b))for(let s=SEL.r1;s<=SEL.r2;s++)b.n[s]=null;}
  SEL=null; tail(); fixCursor(); render();}
function paste(){if(!CLIP)return toast('Rien à coller'); snap(); const it=items(); const cp=JSON.parse(JSON.stringify(CLIP.items));
  if(CLIP.full){it.splice(C.i,0,...cp); const n=cp.length; SEL={anchor:{i:C.i,s:0},a:C.i,b:C.i+n-1,r1:0,r2:S()-1}; C.i=C.i+n; }
  else{const off=C.s-CLIP.r1; let i=C.i; cp.forEach(src=>{while(i<it.length&&!T.isBeat(it[i]))i++; if(i>=it.length){it.push(T.emptyBeat(S()));}
      const b=it[i]; src.n.forEach((n,s)=>{const t=s+off; if(n&&t>=0&&t<S())b.n[t]=n;}); i++;}); C.i=Math.min(i,it.length-1);}
  tail(); fixCursor(); render();}

/* ---------- accordage ---------- */
function setTuning(tun){snap(); const old=S(), n=tun.length;
  if(n!==old)D.items.forEach(it=>{if(T.isBeat(it)){if(n>old)it.n=it.n.concat(new Array(n-old).fill(null)); else it.n=it.n.slice(0,n);}});
  D.tun=tun.slice(); C.s=clamp(C.s,0,n-1); render();}

/* ---------- audio ---------- */
let AC=null; const BUF=new Map();
function ac(){if(!AC){try{AC=new (G.AudioContext||G.webkitAudioContext)();}catch(e){return null;}} if(AC.state==='suspended')AC.resume(); return AC;}
function pluck(m){const a=ac(); if(!a)return null; const key=Math.round(m); if(BUF.has(key))return BUF.get(key);
  const sr=a.sampleRate, f=440*Math.pow(2,(key-69)/12), N=Math.max(2,Math.round(sr/f)), len=Math.round(sr*1.8), buf=a.createBuffer(1,len,sr), d=buf.getChannelData(0);
  const ring=new Float32Array(N); let prev=0; for(let i=0;i<N;i++){const r=Math.random()*2-1; prev=prev*.5+r*.5; ring[i]=prev;}
  const damp=clamp(.9965-(key-40)*.00035,.985,.9985); let idx=0;
  for(let i=0;i<len;i++){const x=ring[idx], y=ring[(idx+1)%N]; d[i]=x; ring[idx]=(x+y)*.5*damp; idx=(idx+1)%N;}
  for(let i=0;i<64;i++)d[i]*=i/64; for(let i=len-2000;i<len;i++)d[i]*=(len-i)/2000;
  BUF.set(key,buf); return buf;}
const midiOf=(s,n)=>{const f=n&&typeof n.f==='number'?n.f:0; let m=D.tun[s]+f+(D.capo||0); if(n&&n.ha){m=D.tun[s]+(D.capo||0)+({12:12,7:19,19:19,5:24,24:24,4:28,9:28,16:28}[f]||12);} return m;};
function sound(m,t,gain,bend){const a=ac(); if(!a)return; const b=pluck(m); if(!b)return; const s=a.createBufferSource(); s.buffer=b; const g=a.createGain(); g.gain.value=gain==null?.32:gain; s.connect(g); g.connect(a.destination);
  if(bend){s.playbackRate.setValueAtTime(1,t+.08); s.playbackRate.linearRampToValueAtTime(Math.pow(2,bend/12),t+.26);}
  s.start(t); return s;}
function muteClick(t){const a=ac(); if(!a)return; const len=Math.round(a.sampleRate*.04), b=a.createBuffer(1,len,a.sampleRate), d=b.getChannelData(0); for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)*.5; const s=a.createBufferSource(); s.buffer=b; s.connect(a.destination); s.start(t);}
function audition(s,f){const a=ac(); if(!a)return; sound(D.tun[s]+f+(D.capo||0),a.currentTime+.01,.3);}
function beatSound(b,t){
  const ns=[]; b.n.forEach((n,s)=>{if(n)ns.push([s,n]);}); // de l'aiguë à la grave
  const br=b.br; const ord=br==='↑'?ns:br?ns.slice().reverse():ns; const gap=br==='⋰'?.11:br?.025:0;
  ord.forEach(([s,n],k)=>{const tt=t+k*gap; if(n.f==='x')return muteClick(tt); sound(midiOf(s,n),tt,n.g?.12:.3,n.b||0);});}
function playToggle(){
  if(play){stopPlay(); return;}
  const a=ac(); if(!a)return toast('Audio indisponible');
  const it=items(); let start=SEL?SEL.a:C.i; if(T.isEmpty(it[start])&&start===it.length-1)start=0;
  const seq=[]; let t=a.currentTime+.08; const col=.105;
  for(let i=start;i<it.length;i++){const b=it[i]; if(SEL&&i>SEL.b)break; if(!T.isBeat(b))continue; if(i===it.length-1&&T.isEmpty(b))break;
    seq.push([i,t]); beatSound(b,t); t+=(T.beatW(b)+Math.max(1,b.sp||1))*col*1.6;}
  play={seq,t0:a.currentTime,end:t,raf:0};
  const tick=()=>{if(!play)return; const now=a.currentTime; let cur=null; for(const [i,tt] of play.seq){if(tt<=now)cur=i;} play.cur=cur; drawPlay(); if(now>=play.end+.3){stopPlay(); return;} play.raf=requestAnimationFrame(tick);};
  tick(); updHead();}
function stopPlay(){if(!play)return; cancelAnimationFrame(play.raf); play=null; try{AC&&AC.suspend().then(()=>AC.resume());}catch(e){} render();}

/* ---------- mise en page de la portée ---------- */
function geom(){const narrow=root.clientWidth<700, u=(narrow?15:19)*P.zoom; return {u,cw:u*.62,rg:u*1.6,lw:u*1.9,top:u*2.7,bot:u*1.2,gap:u*1.1,np:u*.55};}
function itemW(it,g){
  if(it.k==='bar')return {'|':g.u*.95,'||':g.u*1.15,'|:':g.u*1.5,':|':g.u*1.5,':|:':g.u*2.1}[it.t]||g.u;
  return T.beatW(it)*g.cw+g.np*2+(Math.max(1,it.sp||1)-1)*g.u*.42;}
function layout(){
  const g=geom(), el=$('.te-staff',root), W=Math.max(260,el.clientWidth-24), x0=g.lw+g.u*.3, avail=W-x0-g.u*.6;
  const it=items(), sys=[]; let cur={idx:[],w:0};
  for(let i=0;i<it.length;){
    let j=i, mw=0; while(j<it.length){mw+=itemW(it[j],g); if(it[j].k==='bar'){j++; break;} j++;}
    if(cur.idx.length&&cur.w+mw>avail){sys.push(cur); cur={idx:[],w:0};}
    for(let k=i;k<j;k++){const w=itemW(it[k],g); if(cur.idx.length&&cur.w+w>avail){sys.push(cur); cur={idx:[],w:0};} cur.idx.push(k); cur.w+=w;}
    i=j;}
  if(cur.idx.length)sys.push(cur);
  const pos=[]; let y=4;
  sys.forEach((s,si)=>{s.y=y; s.top=y+g.top; s.bot=s.top+(S()-1)*g.rg; s.x0=x0; let x=x0+g.u*.35; s.idx.forEach(k=>{const w=itemW(it[k],g); pos[k]={x,w,si}; x+=w;}); const lk=s.idx[s.idx.length-1]; s.endBar=it[lk].k==='bar'; s.x1=s.endBar?pos[lk].x+pos[lk].w/2+(it[lk].t===':|'||it[lk].t==='||'?g.u*.34:0):x+g.u*.2; y=s.bot+g.bot+g.gap;});
  LAY={g,sys,pos,H:y,W};
  return LAY;}

/* ---------- dessin ---------- */
function svgEl(tag,attrs,txt){const e=document.createElementNS(NS,tag); for(const k in attrs)e.setAttribute(k,attrs[k]); if(txt!=null)e.textContent=txt; return e;}
function render(){
  if(!root||!D)return;
  fixCursor();
  $('.te-staff',root).hidden=!!P.ascii; $('.te-ascii',root).hidden=!P.ascii;
  if(P.ascii){updHead(); updDock(); return;}
  const L=layout(), {g,sys,pos}=L, it=items(), labs=T.labelsOf(D.tun);
  const svg=svgEl('svg',{width:L.W,height:L.H,class:'te-svg'});
  const defs=svgEl('defs',{}); defs.innerHTML='<marker id="te-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#bef264"/></marker><marker id="te-ab" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#fdba74"/></marker>'; svg.appendChild(defs);
  const lyBg=svgEl('g',{}), lyLn=svgEl('g',{}), lyFx=svgEl('g',{}), lyN=svgEl('g',{}), lyTop=svgEl('g',{}), lyCur=svgEl('g',{});
  svg.append(lyBg,lyLn,lyFx,lyN,lyTop,lyCur);
  const ry=(s,r)=>s.top+r*g.rg;
  const noteX=k=>pos[k].x+g.np;
  const beatBand=k=>({x:pos[k].x+g.np*.35,w:T.beatW(it[k])*g.cw+g.np*1.3});
  sys.forEach(s=>{
    // cordes et étiquettes
    for(let r=0;r<S();r++){const y=ry(s,r); lyLn.appendChild(svgEl('line',{x1:s.x0,y1:y,x2:s.x1,y2:y,stroke:'#5a5a64','stroke-width':1.1}));
      lyLn.appendChild(svgEl('text',{x:s.x0-g.u*.55,y:y+g.u*.33,'text-anchor':'end','font-size':g.u*.78,'font-weight':700,fill:'#2dd4bf','font-family':'system-ui'},labs[r]));}
    lyLn.appendChild(svgEl('line',{x1:s.x0,y1:s.top,x2:s.x0,y2:s.bot,stroke:'#8a8a94','stroke-width':1.6}));
    if(!s.endBar)lyLn.appendChild(svgEl('line',{x1:s.x1,y1:s.top,x2:s.x1,y2:s.bot,stroke:'#5a5a64','stroke-width':1.1}));
  });
  // sélection
  if(SEL){sys.forEach(s=>{const ks=s.idx.filter(k=>k>=SEL.a&&k<=SEL.b); if(!ks.length)return; const x1=pos[ks[0]].x+2, x2=pos[ks[ks.length-1]].x+pos[ks[ks.length-1]].w-2;
    lyBg.appendChild(svgEl('rect',{x:x1,y:ry(s,SEL.r1)-g.rg*.45,width:x2-x1,height:(SEL.r2-SEL.r1)*g.rg+g.rg*.9,rx:8,fill:'rgba(251,146,60,.13)',stroke:'#fb923c','stroke-width':1.6,'stroke-dasharray':'6 4'}));});}
  // bande du temps courant
  {const s=sys[pos[C.i].si], b=beatBand(C.i); if(!SEL)lyBg.appendChild(svgEl('rect',{x:b.x,y:s.top-g.rg*.55,width:b.w,height:(S()-1)*g.rg+g.rg*1.1,rx:7,fill:'rgba(251,146,60,.08)'}));}
  // éléments
  it.forEach((x,k)=>{const p=pos[k], s=sys[p.si];
    if(x.k==='bar'){drawBar(lyLn,x,p,s,g); if(x.mk)lyTop.appendChild(svgEl('text',{x:p.x+p.w/2,y:s.top-g.u*1.05,'text-anchor':'middle','font-size':g.u*.82,'font-style':'italic','font-weight':700,fill:'#c4b5fd','font-family':'Georgia,serif'},x.mk.split(' ').map(T.markTxt).join(' ')));return;}
    const xl=noteX(k);
    x.n.forEach((n,r)=>{if(!n)return; const y=ry(s,r), t=n.f==='x'?'×':String(n.f), tw=Math.max(1,t.length)*g.cw;
      if(n.ha){lyN.appendChild(svgEl('path',{d:`M${xl-g.u*.18},${y} L${xl+tw/2},${y-g.u*.62} L${xl+tw+g.u*.18},${y} L${xl+tw/2},${y+g.u*.62} Z`,fill:'#0e0e10',stroke:'#fde68a','stroke-width':1.4}));}
      else lyN.appendChild(svgEl('rect',{x:xl-g.u*.14,y:y-g.u*.52,width:tw+g.u*.28,height:g.u*1.04,rx:3,fill:'#0e0e10'}));
      const col=n.f==='x'?'#fca5a5':n.g?'#8f8f99':n.ha?'#fde68a':'#f4f4f6';
      lyN.appendChild(svgEl('text',{x:xl,y:y+g.u*.36,'font-size':g.u*1.02,'font-weight':700,fill:col,'font-family':'system-ui,-apple-system,Segoe UI,sans-serif','style':'font-variant-numeric:tabular-nums'},t));
      if(n.g){lyN.appendChild(svgEl('text',{x:xl-g.u*.42,y:y+g.u*.33,'font-size':g.u*.9,fill:'#8f8f99'},'('));lyN.appendChild(svgEl('text',{x:xl+tw+g.u*.08,y:y+g.u*.33,'font-size':g.u*.9,fill:'#8f8f99'},')'));}
      const xr=xl+tw+g.u*.12;
      if(n.b){const h=g.u*1.15; lyFx.appendChild(svgEl('path',{d:`M${xr},${y} Q${xr+g.u*.55},${y} ${xr+g.u*.62},${y-h}`,fill:'none',stroke:'#bef264','stroke-width':1.6,'marker-end':'url(#te-ah)'}));
        lyFx.appendChild(svgEl('text',{x:xr+g.u*.8,y:y-h+g.u*.1,'font-size':g.u*.62,'font-weight':800,fill:'#bef264'},{1:'½',2:'full',3:'1½'}[n.b]||'full'));}
      if(n.v){const x0=xr+(n.b?g.u*1.6:g.u*.15), yy=y-g.u*.85; let d=`M${x0},${yy}`; for(let q=0;q<3;q++)d+=` q${g.u*.16},${-g.u*.2} ${g.u*.32},0 q${g.u*.16},${g.u*.2} ${g.u*.32},0`; lyFx.appendChild(svgEl('path',{d,fill:'none',stroke:'#c4b5fd','stroke-width':1.5}));}
      if(n.lg||n.sl){const j=T.nextBeatIdx(it,k), nn=j>=0?it[j].n[r]:null;
        const sameSys=j>=0&&pos[j].si===p.si, xe=sameSys?noteX(j)-g.u*.12:s.x1-g.u*.1;
        const lc=T.linkChar(n,nn);
        if(n.lg){const col=lc==='p'?'#f9a8d4':'#fb923c', xa=xl+tw/2, xb=sameSys?noteX(j)+Math.max(1,String(nn&&nn.f!=null?nn.f:'').length)*g.cw/2:s.x1, xm=(xa+xb)/2, y0=y-g.u*.6, top=y-g.u*1.12;
          lyFx.appendChild(svgEl('path',{d:`M${xa},${y0} Q${xm},${top} ${xb},${y0}`,fill:'none',stroke:col,'stroke-width':1.5,'stroke-linecap':'round'}));
          if(xb-xa>g.u*1.6){lyFx.appendChild(svgEl('rect',{x:xm-g.u*.3,y:y-g.u*.36,width:g.u*.6,height:g.u*.72,rx:2,fill:'#0e0e10'})); lyFx.appendChild(svgEl('text',{x:xm,y:y+g.u*.2,'text-anchor':'middle','font-size':g.u*.6,'font-weight':800,fill:col,'font-style':'italic'},lc));}}
        else{const up=lc!=='\\'; lyFx.appendChild(svgEl('line',{x1:xr+g.u*.05,y1:y+(up?g.u*.32:-g.u*.32),x2:xe-g.u*.05,y2:y+(up?-g.u*.32:g.u*.32),stroke:'#7dd3fc','stroke-width':1.8,'stroke-linecap':'round'}));}}
    });
    // accord, brush, repère au-dessus
    let yt=s.top-g.u*1.05;
    if(x.ch||x.br){lyTop.appendChild(svgEl('text',{x:xl,y:yt,'font-size':g.u*.95,'font-weight':800,fill:'#fb923c','font-family':'system-ui'},(x.ch||'')+(x.br?' '+x.br:''))); yt-=g.u*1.05;}
    if(x.mk)lyTop.appendChild(svgEl('text',{x:xl,y:yt,'font-size':g.u*.82,'font-style':'italic','font-weight':700,fill:'#c4b5fd','font-family':'Georgia,serif'},x.mk.split(' ').map(T.markTxt).join(' ')));
    if(x.br){const played=x.n.map((n,r)=>n?r:-1).filter(r=>r>=0); if(played.length>1){const r1=Math.min(...played), r2=Math.max(...played), xb=pos[k].x+g.np*.2, ya=ry(s,r1)-g.u*.2, yb=ry(s,r2)+g.u*.2;
      let d=`M${xb},${x.br==='↑'?yb:ya}`; const steps=Math.max(2,Math.round((yb-ya)/(g.u*.6))), dy=(yb-ya)/steps*(x.br==='↑'?-1:1); for(let q=0;q<steps;q++)d+=` q${q%2?g.u*.22:-g.u*.22},${dy/2} 0,${dy}`;
      lyFx.appendChild(svgEl('path',{d,fill:'none',stroke:'#fdba74','stroke-width':1.4,'marker-end':'url(#te-ab)'}));}}
  });
  // curseur : tout le temps en largeur, quelle que soit la note
  if(!SEL){const s=sys[pos[C.i].si], b=beatBand(C.i), y=ry(s,C.s);
    lyCur.appendChild(svgEl('rect',{x:b.x,y:y-g.rg*.42,width:b.w,height:g.rg*.84,rx:7,fill:'rgba(251,146,60,.16)',stroke:'#fb923c','stroke-width':2}));
    if(advT)lyCur.appendChild(svgEl('rect',{x:b.x,y:y+g.rg*.34,width:b.w,height:2.5,rx:1,fill:'#fb923c',class:'te-pulse'}));}
  const host=$('.te-staff',root), old=host.querySelector('svg'); if(old)host.replaceChild(svg,old); else host.appendChild(svg);
  scrollToCursor(); updHead(); updDock(); updSelBar(); updStatus(); drawPlay();
  if(P.input==='fret')drawFret();
}
function drawBar(ly,x,p,s,g){
  const cx=p.x+p.w/2, y1=s.top, y2=s.bot, thin=(xx)=>ly.appendChild(svgEl('line',{x1:xx,y1,x2:xx,y2,stroke:'#c9c9d1','stroke-width':1.5})), thick=(xx)=>ly.appendChild(svgEl('rect',{x:xx-2.2,y:y1,width:4.4,height:y2-y1,fill:'#e4e4e7'}));
  const dots=(xx)=>{const m=(S()-1)/2; [m-1,m+1].forEach(q=>ly.appendChild(svgEl('circle',{cx:xx,cy:s.top+q*g.rg,r:g.u*.17,fill:'#e4e4e7'})));};
  const u=g.u;
  if(x.t==='|')thin(cx);
  else if(x.t==='||'){thin(cx-u*.14); thin(cx+u*.14);}
  else if(x.t==='|:'){thick(cx-u*.32); thin(cx-u*.02); dots(cx+u*.3);}
  else if(x.t===':|'){dots(cx-u*.3); thin(cx+u*.02); thick(cx+u*.32);}
  else if(x.t===':|:'){dots(cx-u*.6); thin(cx-u*.22); thick(cx); thin(cx+u*.22); dots(cx+u*.6);}
}
function drawPlay(){const svg=$('.te-staff svg',root); if(!svg||!LAY)return; let el=svg.querySelector('.te-play'); if(!play||play.cur==null){if(el)el.remove(); return;}
  const {g,sys,pos}=LAY, k=play.cur, s=sys[pos[k].si]; if(!el){el=svgEl('rect',{class:'te-play',rx:6,fill:'rgba(45,212,191,.22)',stroke:'#2dd4bf','stroke-width':1.2}); svg.appendChild(el);}
  el.setAttribute('x',pos[k].x+g.np*.35); el.setAttribute('width',T.beatW(items()[k])*g.cw+g.np*1.3); el.setAttribute('y',s.top-g.rg*.55); el.setAttribute('height',(S()-1)*g.rg+g.rg*1.1);}
function scrollToCursor(){if(!LAY||SEL)return; const {g,sys,pos}=LAY, p=pos[C.i]; if(!p)return; const s=sys[p.si], host=$('.te-staff',root), y=s.top+C.s*g.rg;
  if(y-g.u*3<host.scrollTop)host.scrollTop=Math.max(0,s.y-6); else if(y+g.u*3>host.scrollTop+host.clientHeight)host.scrollTop=y+g.u*3-host.clientHeight;}

/* ---------- repérage d'un point de la portée ---------- */
function hit(cx,cy){
  if(!LAY)return null; const svg=$('.te-staff svg',root); if(!svg)return null; const R=svg.getBoundingClientRect(), x=cx-R.left, y=cy-R.top, {g,sys,pos}=LAY;
  let s=sys.find(q=>y>=q.y&&y<q.bot+g.bot+g.gap/2); if(!s)s=y<sys[0].y?sys[0]:sys[sys.length-1];
  const si=sys.indexOf(s); let k=s.idx[0]; for(const q of s.idx){if(x>=pos[q].x)k=q;}
  const zone=y<s.top-g.rg*.55?'top':'staff';
  return {i:k,s:clamp(Math.round((y-s.top)/g.rg),0,S()-1),zone,si};}

/* ---------- interactions sur la portée ---------- */
function bindStaff(){
  const el=$('.te-staff',root); let st=null;
  el.addEventListener('pointerdown',e=>{if(e.button>0)return; const h=hit(e.clientX,e.clientY); if(!h)return; closePop(); el.focus({preventScroll:true});
    st={h,x:e.clientX,y:e.clientY,drag:false,id:e.pointerId};
    const it=items()[h.i];
    if(T.isBeat(it)&&h.zone==='staff')st.lp=setTimeout(()=>{if(st&&!st.drag){st.lp=null; st.done=true; C={i:h.i,s:h.s}; SEL=null; typing=null; render(); if(curNote())notePop(); else beatPop(); try{navigator.vibrate&&navigator.vibrate(10);}catch(x){}}},480);});
  el.addEventListener('pointermove',e=>{if(!st||st.done)return; if(!st.drag&&Math.hypot(e.clientX-st.x,e.clientY-st.y)>8){st.drag=true; clearTimeout(st.lp); try{el.setPointerCapture(e.pointerId);}catch(x){}}
    if(st.drag){const h=hit(e.clientX,e.clientY); if(!h)return; const a=st.h; const n={anchor:{i:a.i,s:a.s},a:Math.min(a.i,h.i),b:Math.max(a.i,h.i),r1:Math.min(a.s,h.s),r2:Math.max(a.s,h.s)};
      if(!SEL||SEL.a!==n.a||SEL.b!==n.b||SEL.r1!==n.r1||SEL.r2!==n.r2){SEL=n; C={i:T.isBeat(items()[h.i])?h.i:C.i,s:h.s}; typing=null; render();}}});
  const up=e=>{if(!st)return; clearTimeout(st.lp); const s0=st; st=null; if(s0.done||s0.drag)return;
    const h=s0.h, it=items()[h.i];
    if(it.k==='bar'){barPop(h.i,e); return;}
    if(h.zone==='top'){C={i:h.i,s:C.s}; SEL=null; render(); beatPop(); return;}
    const again=C.i===h.i&&C.s===h.s&&!SEL;
    C={i:h.i,s:h.s}; SEL=null; typing=null; clearTimeout(advT); advT=null; render();
    if(again&&curNote()&&e.pointerType!=='mouse'){} };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',()=>{if(st){clearTimeout(st.lp); st=null;}});
  el.addEventListener('contextmenu',e=>{const h=hit(e.clientX,e.clientY); if(!h)return; e.preventDefault(); const it=items()[h.i]; if(it.k==='bar')return barPop(h.i,e); C={i:h.i,s:h.s}; SEL=null; render(); if(curNote())notePop(); else beatPop();});
  el.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return; e.preventDefault(); setZoom(P.zoom*Math.exp(-clamp(e.deltaY,-60,60)*.004));},{passive:false});
}
function setZoom(z){P.zoom=Math.round(clamp(z,.6,2.2)*100)/100; savePrefs(); render();}

/* ---------- clavier ---------- */
function onKey(e){
  if(!root||root.hidden)return; const tg=e.target; if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.tagName==='SELECT'))return;
  if($('.te-back')){if(e.key==='Escape'){closeDlg(); e.preventDefault();} return;}
  const k=e.key, ctl=e.ctrlKey||e.metaKey;
  if(ctl&&(k==='z'||k==='Z')){e.preventDefault(); e.shiftKey?redo():undo(); return;}
  if(ctl&&(k==='y'||k==='Y')){e.preventDefault(); redo(); return;}
  if(ctl&&(k==='c'||k==='C')){e.preventDefault(); copySel(false); return;}
  if(ctl&&(k==='x'||k==='X')){e.preventDefault(); copySel(true); return;}
  if(ctl&&(k==='v'||k==='V')){e.preventDefault(); paste(); return;}
  if(ctl&&(k==='a'||k==='A')){e.preventDefault(); SEL={anchor:{i:0,s:0},a:0,b:items().length-1,r1:0,r2:S()-1}; render(); return;}
  if(ctl)return;
  if(P.ascii)return;
  let done=true;
  const dg=/^(Digit|Numpad)([0-9])$/.exec(e.code||'');
  if(k==='|')insBar('|');
  else if(/^[0-9]$/.test(k))digit(+k);
  else if(dg&&!e.altKey&&(dg[1]==='Numpad'||!e.shiftKey))digit(+dg[2]);  // AZERTY : & é " ' ( … sans Maj
  else if(k==='ArrowRight')move(1,0,e.shiftKey);
  else if(k==='ArrowLeft')move(-1,0,e.shiftKey);
  else if(k==='ArrowUp')move(0,-1,e.shiftKey);
  else if(k==='ArrowDown')move(0,1,e.shiftKey);
  else if(k===' '||k==='Enter'){advanceRest();}
  else if(k==='Backspace')clearCell();
  else if(k==='Delete')delBeat();
  else if(k==='Insert'||k==='i')insBeat();
  else if(k==='Escape'){SEL=null; closePop(); render();}
  else if(k==='*')plus10();
  else if(k==='+'||k==='=')transpose(1);
  else if(k==='-')transpose(-1);
  else if(k==='l'||k==='h'||k==='p')toggleFx('lg');
  else if(k==='s'||k==='/'||k==='\\')toggleFx('sl');
  else if(k==='b')toggleFx('b');
  else if(k==='v'||k==='~')toggleFx('v');
  else if(k==='x')toggleFx('x');
  else if(k==='n')toggleFx('ha');
  else if(k==='g')toggleFx('g');
  else if(k==='a')chordDlg();
  else done=false;
  if(done)e.preventDefault();
}
function advanceRest(){clearTimeout(advT); advT=null; const it=items();
  if(SEL){SEL=null;}
  // Espace : temps suivant (en créant un silence si on est au bout)
  let j=T.nextBeatIdx(it,C.i); if(j<0){snap(); it.push(T.emptyBeat(S())); j=it.length-1;} C.i=j; if(P.step==='chord')C.s=0; typing=null; render();}

/* ---------- popovers ---------- */
function closePop(){$$('.te-pop').forEach(p=>p.remove());}
function popAt(html,ax,ay){closePop(); const p=document.createElement('div'); p.className='te-pop'; p.innerHTML=html; root.appendChild(p);
  const r=p.getBoundingClientRect(); let x=clamp(ax-r.width/2,8,innerWidth-r.width-8), y=ay+12; if(y+r.height>innerHeight-8)y=Math.max(8,ay-r.height-12);
  p.style.left=x+'px'; p.style.top=y+'px'; setTimeout(()=>document.addEventListener('pointerdown',function f(e){if(!p.contains(e.target)){p.remove(); document.removeEventListener('pointerdown',f,true);}},true),0); return p;}
function cellXY(){const {g,sys,pos}=LAY, p=pos[C.i], s=sys[p.si], R=$('.te-staff svg',root).getBoundingClientRect(); return [R.left+p.x+g.np+g.cw, R.top+s.top+C.s*g.rg];}
const FX=[['lg','Liaison','h / p','#fb923c'],['sl','Glissé','/ \\','#7dd3fc'],['b','Bend','b','#bef264'],['v','Vibrato','~','#c4b5fd'],['x','Étouffé','x','#fca5a5'],['ha','Harmonique','< >','#fde68a'],['g','Fantôme','( )','#a1a1aa']];
const FXI={lg:'<path d="M4,16 Q14,1 24,16" stroke="currentColor" stroke-width="2.4" fill="none"/>',sl:'<line x1="5" y1="18" x2="23" y2="5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  b:'<path d="M3,18 Q16,18 17,6" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M12,8 L17,1 L22,8" fill="currentColor"/>',v:'<path d="M2,11 q3,-6 6,0 q3,6 6,0 q3,-6 6,0 q3,6 6,0" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  x:'<path d="M8,4 L20,17 M20,4 L8,17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',ha:'<path d="M14,2 L24,11 L14,20 L4,11 Z" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  g:'<text x="14" y="16" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="15" fill="currentColor">( )</text>'};
const fxIcon=k=>`<svg width="28" height="21" viewBox="0 0 28 21" aria-hidden="true">${FXI[k]}</svg>`;
function notePop(){const n=curNote(); if(!n)return; const [x,y]=cellXY();
  const p=popAt(`<div class="te-lab">Note ${esc(n.f==='x'?'×':n.f)} · corde ${esc(T.labelsOf(D.tun)[C.s])}</div>
    <div class="te-fx">${FX.map(([k,l,,c])=>`<button data-fx="${k}" style="--fxc:${c}" aria-pressed="${fxOn(n,k)}">${fxIcon(k)}<small>${l}</small></button>`).join('')}<button data-act="del" style="--fxc:#fca5a5">⌫<small>Effacer</small></button></div>
    ${n.b?`<div class="te-lab">Bend</div><div class="te-grid">${[[1,'½ ton'],[2,'1 ton'],[3,'1 ton ½']].map(([v,l])=>`<button data-bend="${v}" aria-pressed="${n.b===v}">${l}</button>`).join('')}</div>`:''}
    <div class="te-grid"><button data-act="dn">− ½ ton</button><button data-act="up">＋ ½ ton</button><button data-act="beat">Temps…</button></div>`,x,y);
  p.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return;
    if(b.dataset.fx){toggleFx(b.dataset.fx); notePop();}
    else if(b.dataset.bend){snap(); curNote().b=+b.dataset.bend; render(); notePop();}
    else if(b.dataset.act==='del'){snap(); curBeat().n[C.s]=null; closePop(); render();}
    else if(b.dataset.act==='up'){transpose(1); notePop();} else if(b.dataset.act==='dn'){transpose(-1); notePop();}
    else if(b.dataset.act==='beat'){beatPop();}});}
function beatPop(){const b=curBeat(); const [x,y]=cellXY();
  const p=popAt(`<div class="te-lab">Temps</div>
    <div class="te-grid"><button data-a="chord">Accord…</button><button data-a="ins">＋ Avant</button><button data-a="bar">| Mesure</button><button data-a="del">− Temps</button></div>
    ${b.ch?`<div class="te-lab">Jeu de l’accord ${esc(b.ch)}</div><div class="te-grid">${[['','Plaqué'],['↓','Brush ↓'],['↑','Brush ↑'],['⋰','Arpège']].map(([v,l])=>`<button data-br="${v}" aria-pressed="${(b.br||'')===v}">${l}</button>`).join('')}</div>`:''}
    <div class="te-lab">Repère</div><div class="te-grid te-mk">${T.MARKS.map(([m,l])=>`<button data-mk="${esc(m)}" title="${esc(l)}" aria-pressed="${(b.mk||'').split(' ').includes(m)}">${esc(T.markTxt(m))}</button>`).join('')}<button data-mk="" style="font-style:normal;color:var(--mu)">Aucun</button></div>
    <div class="te-lab">Espace après</div><div class="te-grid"><button data-sp="-1">− serré</button><button data-sp="1">＋ large</button></div>`,x,y);
  p.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return; const bb=curBeat();
    if(t.dataset.a==='chord'){closePop(); chordDlg();} else if(t.dataset.a==='ins'){closePop(); insBeat();} else if(t.dataset.a==='bar'){closePop(); insBar('|');} else if(t.dataset.a==='del'){closePop(); delBeat();}
    else if(t.dataset.br!=null){snap(); if(t.dataset.br)bb.br=t.dataset.br; else delete bb.br; render(); beatPop();}
    else if(t.dataset.mk!=null){snap(); const m=t.dataset.mk; let L=(bb.mk||'').split(' ').filter(Boolean); if(!m)L=[]; else if(L.includes(m))L=L.filter(x=>x!==m); else L.push(m); if(L.length)bb.mk=L.join(' '); else delete bb.mk; render(); beatPop();}
    else if(t.dataset.sp){snap(); bb.sp=clamp((bb.sp||1)+(+t.dataset.sp),1,8); render(); beatPop();}});}
function barPop(i,e){const it=items(), x=it[i]; const R=$('.te-staff svg',root).getBoundingClientRect(), {g,sys,pos}=LAY, p0=pos[i], s=sys[p0.si];
  const p=popAt(`<div class="te-lab">Barre</div><div class="te-grid">${[['|','Simple'],['||','Double'],['|:','Début reprise'],[':|','Fin reprise'],[':|:','Fin + début']].map(([t,l])=>`<button data-t="${esc(t)}" title="${l}" aria-pressed="${x.t===t}">${esc(t==='||'?'‖':t)}</button>`).join('')}<button data-t="del" style="color:var(--rd)">Supprimer</button></div>
    <div class="te-lab">Repère</div><div class="te-grid te-mk">${T.MARKS.map(([m,l])=>`<button data-mk="${esc(m)}" title="${esc(l)}" aria-pressed="${(x.mk||'').split(' ').includes(m)}">${esc(T.markTxt(m))}</button>`).join('')}<button data-mk="" style="font-style:normal;color:var(--mu)">Aucun</button></div>`,R.left+p0.x+p0.w/2,R.top+s.bot);
  p.addEventListener('click',ev=>{const b=ev.target.closest('button'); if(!b)return; const xx=items()[i];
    if(b.dataset.t==='del'){snap(); items().splice(i,1); closePop(); tail(); fixCursor(); render(); return;}
    if(b.dataset.t){snap(); xx.t=b.dataset.t; if(xx.t===':|'&&!xx.mk)xx.mk='x2'; render(); barPop(i); return;}
    if(b.dataset.mk!=null){snap(); const m=b.dataset.mk; let L=(xx.mk||'').split(' ').filter(Boolean); if(!m)L=[]; else if(L.includes(m))L=L.filter(z=>z!==m); else L.push(m); if(L.length)xx.mk=L.join(' '); else delete xx.mk; render(); barPop(i);}});}

/* ---------- dialogues ---------- */
function closeDlg(){$$('.te-back').forEach(b=>b.remove());}
function dlg(html){closeDlg(); closePop(); const b=document.createElement('div'); b.className='te-back'; b.innerHTML=`<div class="te-dlg">${html}</div>`; root.appendChild(b);
  b.addEventListener('pointerdown',e=>{if(e.target===b)closeDlg();}); return b.firstElementChild;}
function shapeOf(name){if(O.shape){try{const s=O.shape(name,D.tun); if(s&&s.length===S())return s;}catch(e){}} return T.shapeSearch(D.tun,name);}
function diagSvg(sh){if(!sh)return '<svg width="96" height="110"></svg>'; const n=sh.length, fr=sh.filter(f=>f>0), mn=fr.length?Math.min(...fr):1, mx=fr.length?Math.max(...fr):1, base=mx<=4?1:mn;
  const W=96,H=110,x0=14,y0=22,dx=(W-28)/(n-1),dy=17; let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  for(let i=0;i<n;i++)s+=`<line x1="${x0+i*dx}" y1="${y0}" x2="${x0+i*dx}" y2="${y0+4*dy}" stroke="#77777f"/>`;
  for(let j=0;j<=4;j++)s+=`<line x1="${x0}" y1="${y0+j*dy}" x2="${x0+(n-1)*dx}" y2="${y0+j*dy}" stroke="${j===0&&base===1?'#e4e4e7':'#77777f'}" stroke-width="${j===0&&base===1?3:1}"/>`;
  if(base>1)s+=`<text x="${x0-4}" y="${y0+dy*.7}" text-anchor="end" font-size="10" fill="#9b9ba6">${base}</text>`;
  sh.slice().reverse().forEach((f,i)=>{const x=x0+i*dx; if(f==null)s+=`<text x="${x}" y="${y0-6}" text-anchor="middle" font-size="11" fill="#fca5a5">×</text>`; else if(f===0)s+=`<circle cx="${x}" cy="${y0-9}" r="3.6" fill="none" stroke="#ececf0" stroke-width="1.3"/>`; else s+=`<circle cx="${x}" cy="${y0+(f-base+.5)*dy}" r="6" fill="#fb923c"/>`;});
  return s+'</svg>';}
function chordDlg(){
  const b=curBeat(); const list=[...new Set([...(O.chords||[]),'C','G','D','A','E','Am','Em','Dm','F','B7','E7','G7'])].slice(0,18);
  let name=b.ch||(O.chords&&O.chords[0])||'C', br=b.br||'';
  const d=dlg(`<h3>Accord sur ce temps <button class="ic" data-x>✕</button></h3>
    <div class="te-chips" data-list>${list.map(c=>`<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="te-diag"><div data-dg></div><div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:180px"><input data-in placeholder="Nom : Am, G7, F#m7, D/F#…" value="${esc(name)}" autocomplete="off" spellcheck="false"><span data-info style="color:var(--mu);font-size:12.5px"></span>
      <div class="te-mode" data-br>${[['','Plaqué'],['↓','Brush ↓'],['↑','Brush ↑'],['⋰','Arpège']].map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('')}</div></div></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button data-hear>🔊 Écouter</button>${b.ch?'<button data-rm>Retirer le nom</button>':''}<button class="te-ok" data-ok>Poser l’accord</button></div>`);
  const upd=()=>{const sh=shapeOf(name); d.querySelector('[data-dg]').innerHTML=diagSvg(sh); d.querySelector('[data-info]').textContent=sh?sh.slice().reverse().map(f=>f==null?'x':f).join(' ')+' (de la grave à l’aiguë)':'Accord inconnu';
    d.querySelector('[data-ok]').disabled=!sh; $$('[data-c]',d).forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===name)); $$('[data-br] button',d).forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===br));};
  upd();
  const inp=d.querySelector('[data-in]'); inp.addEventListener('input',()=>{name=inp.value.trim(); upd();});
  d.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return;
    if(t.dataset.c){name=t.dataset.c; inp.value=name; upd();}
    else if(t.dataset.v!=null){br=t.dataset.v; upd();}
    else if(t.hasAttribute('data-x'))closeDlg();
    else if(t.hasAttribute('data-hear')){const sh=shapeOf(name); if(sh){const a=ac(); const tmp={n:sh.map(f=>f==null?null:{f}),br:br||'↓'}; beatSound(tmp,a.currentTime+.03);}}
    else if(t.hasAttribute('data-rm')){snap(); delete curBeat().ch; delete curBeat().br; closeDlg(); render();}
    else if(t.hasAttribute('data-ok')){const sh=shapeOf(name); if(!sh)return; snap(); const bb=curBeat(); bb.n=sh.map((f,s)=>f==null?null:{f}); bb.ch=name; if(br)bb.br=br; else delete bb.br; closeDlg(); tail(); render(); const a=ac(); if(a)beatSound(bb,a.currentTime+.03);}});
  setTimeout(()=>inp.focus(),30);}
function tuneDlg(){
  let tun=D.tun.slice(), capo=D.capo||0;
  const d=dlg(`<h3>Accordage <button class="ic" data-x>✕</button></h3><div class="te-lab">Préréglages</div><div class="te-chips" data-pre></div>
    <div style="display:flex;gap:20px;flex-wrap:wrap"><div style="flex:1;min-width:250px;display:flex;flex-direction:column;gap:6px"><div class="te-lab">Corde par corde</div><div data-str style="display:flex;flex-direction:column;gap:6px"></div></div>
    <div style="width:190px;display:flex;flex-direction:column;gap:8px"><div class="te-lab">Capo</div><div class="te-step"><button class="ic" data-capo="-1">−</button><b data-capo-v></b><button class="ic" data-capo="1">＋</button></div>
    <div class="te-lab">Cordes</div><div class="te-step"><button class="ic" data-ns="-1">−</button><b data-ns-v></b><button class="ic" data-ns="1">＋</button></div>
    <div class="te-lab">Écouter</div><button data-open>🔊 Cordes à vide</button></div></div>
    <div style="display:flex;justify-content:flex-end"><button class="te-ok" data-ok>OK</button></div>`);
  const upd=()=>{const labs=T.labelsOf(tun), p=T.presetOf(tun);
    d.querySelector('[data-pre]').innerHTML=T.PRESETS.filter(x=>x.m.length===tun.length).map(x=>`<button data-p="${x.id}" aria-pressed="${p&&p.id===x.id}">${esc(x.n)} <i>${esc(T.labelsOf(x.m).slice().reverse().join(' '))}</i></button>`).join('')||'<span style="color:var(--mu)">Aucun préréglage pour ce nombre de cordes</span>';
    d.querySelector('[data-str]').innerHTML=tun.map((m,i)=>`<div class="te-str"><span>${i+1}</span><button class="ic" data-sd="${i}" aria-label="Plus grave">−</button><b>${esc(labs[i])}</b><button class="ic" data-su="${i}" aria-label="Plus aigu">＋</button><span>${i===0?'aiguë':i===tun.length-1?'grave':''}</span></div>`).join('');
    d.querySelector('[data-capo-v]').textContent=capo; d.querySelector('[data-ns-v]').textContent=tun.length;};
  upd();
  d.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return; const a=ac();
    if(t.dataset.p){tun=T.PRESETS.find(x=>x.id===t.dataset.p).m.slice(); upd();}
    else if(t.dataset.sd||t.dataset.su){const i=+(t.dataset.sd||t.dataset.su); tun[i]+=t.dataset.su?1:-1; upd(); if(a)sound(tun[i]+capo,a.currentTime+.02,.3);}
    else if(t.dataset.capo){capo=clamp(capo+(+t.dataset.capo),0,12); upd();}
    else if(t.dataset.ns){const n=clamp(tun.length+(+t.dataset.ns),4,8); if(n>tun.length)tun.push(tun[tun.length-1]-5); else tun=tun.slice(0,n); upd();}
    else if(t.hasAttribute('data-open')){if(a)tun.slice().reverse().forEach((m,k)=>sound(m+capo,a.currentTime+.05+k*.33,.3));}
    else if(t.hasAttribute('data-x'))closeDlg();
    else if(t.hasAttribute('data-ok')){closeDlg(); const ch=tun.join()!==D.tun.join()||capo!==(D.capo||0); if(ch){setTuning(tun); D.capo=capo; render();}}});}

/* ---------- vue ASCII ---------- */
function asciiOn(on){
  if(on){$('.te-ascii textarea',root).value=T.toAscii(D).join('\n'); P.ascii=true;}
  else{const v=$('.te-ascii textarea',root).value; const nd=T.fromAscii(v); if(!nd){toast('Texte non reconnu : il faut des lignes du type « e|--0--| »'); return;} if(T.toAscii(nd).join('\n')!==T.toAscii(D).join('\n')){snap(); D.items=nd.items; if(nd.tun.length!==S()||nd.tun.join()!==D.tun.join())D.tun=nd.tun;} P.ascii=false;}
  savePrefs(); tail(); render();}

/* ---------- panneau ---------- */
function drawFret(){
  const box=$('.te-fret',root); if(!box||box.hidden)return; const n=S(), lo=P.hi?12:0, sl=13, W=Math.max(220,box.clientWidth||280), lw=18, sw=(W-lw-2)/sl, sh=narrowDock()?16:19, top=6, H=top+n*sh+14, labs=T.labelsOf(D.tun), b=curBeat();
  let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect x="${lw}" y="${top-3}" width="${W-lw-2}" height="${n*sh}" rx="5" fill="#2a1f17"/>`;
  for(let k=1;k<=sl;k++){const x=lw+k*sw; s+=`<line x1="${x}" y1="${top-3}" x2="${x}" y2="${top+n*sh-3}" stroke="${k===1&&!lo?'#e7e5e4':'#8d7b6a'}" stroke-width="${k===1&&!lo?3.5:1.2}"/>`;}
  [3,5,7,9,15,17,19,21].forEach(f=>{const k=f-lo; if(k>0&&k<sl)s+=`<circle cx="${lw+(k+.5)*sw}" cy="${top+n*sh/2-3}" r="3" fill="#5b4a3c"/>`;});
  [12,24].forEach(f=>{const k=f-lo; if(k>=0&&k<sl){s+=`<circle cx="${lw+(k+.5)*sw}" cy="${top+n*sh*.3-3}" r="3" fill="#5b4a3c"/><circle cx="${lw+(k+.5)*sw}" cy="${top+n*sh*.7-3}" r="3" fill="#5b4a3c"/>`;}});
  for(let i=0;i<n;i++){const y=top+i*sh+sh/2-3, act=i===C.s; s+=`<line x1="${lw}" y1="${y}" x2="${W-2}" y2="${y}" stroke="${act?'#fb923c':'#d6d3d1'}" stroke-width="${(act?1.5:.8)+i*.25}"/><text x="${lw-4}" y="${y+4}" text-anchor="end" font-size="10.5" font-weight="800" fill="${act?'#fb923c':'#2dd4bf'}">${esc(labs[i])}</text>`;
    const nn=b&&b.n[i]; if(nn&&typeof nn.f==='number'&&nn.f-lo>=0&&nn.f-lo<sl){const x=lw+(nn.f-lo+.5)*sw; s+=`<circle cx="${x}" cy="${y}" r="7.5" fill="#fb923c"/><text x="${x}" y="${y+3.5}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#111">${nn.f}</text>`;}
    for(let k=0;k<sl;k++)s+=`<rect data-fs="${i}" data-ff="${k+lo}" x="${lw+k*sw}" y="${top+i*sh-3}" width="${sw}" height="${sh}" fill="transparent"/>`;}
  for(let k=0;k<sl;k+=3)s+=`<text x="${lw+(k+.5)*sw}" y="${H-1}" text-anchor="middle" font-size="9" fill="#9b9ba6">${k+lo}</text>`;
  box.querySelector('[data-fsvg]').innerHTML=s+'</svg>';
  box.querySelector('[data-hi]').textContent=P.hi?'Cases 0 → 12':'Cases 12 → 24';}
const narrowDock=()=>root&&matchMedia('(max-width:900px),(orientation:portrait) and (max-width:1100px)').matches;
function setFret(s,f){clearTimeout(advT); advT=null; snap(); const b=curBeat(), cur=b.n[s]; b.n[s]=Object.assign({},cur&&cur.f!=='x'?cur:{},{f}); C.s=s; typing=null; audition(s,f);
  if(P.step==='next')advance(); else if(P.step==='chord'){/* on reste sur le temps : on peut poser plusieurs cordes */}
  tail(); render();}
function updDock(){
  const n=curNote();
  $$('.te-fx [data-fx]',root).forEach(b=>b.setAttribute('aria-pressed',SEL?'false':String(fxOn(n,b.dataset.fx))));
  $$('[data-step]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.step===P.step));
  $$('[data-input]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.input===P.input));
  $('.te-pad',root).hidden=P.input!=='pad'; $('.te-fret',root).hidden=P.input!=='fret';
  $('[data-paste]',root).disabled=!CLIP;
}
function updHead(){
  const p=T.presetOf(D.tun), labs=T.labelsOf(D.tun);
  $('.te-tun b',root).textContent=(p?p.n:'Personnalisé')+(D.capo?' · capo '+D.capo:'');
  $('.te-tun i',root).textContent=labs.slice().reverse().join(' ');
  $('[data-ascii]',root).setAttribute('aria-pressed',!!P.ascii);
  $('[data-play]',root).textContent=play?'■ Stop':'▶ Écouter';
  $('[data-undo]',root).disabled=!H.length; $('[data-redo]',root).disabled=!F.length;
  $('.te-zoom b',root).textContent=Math.round(P.zoom*100)+' %';}
function updSelBar(){const bar=$('.te-selbar',root); if(!SEL){bar.hidden=true; return;} const nb=items().slice(SEL.a,SEL.b+1).filter(T.isBeat).length, nr=SEL.r2-SEL.r1+1;
  bar.querySelector('span').textContent=`${nb} temps × ${nr} corde${nr>1?'s':''}`; bar.hidden=false;}
function updStatus(){const st=$('.te-status',root); if(!st)return; const b=curBeat(), n=curNote(), labs=T.labelsOf(D.tun);
  const nb=items().filter(T.isBeat).length, bi=items().slice(0,C.i+1).filter(T.isBeat).length;
  st.innerHTML=`<span>Temps <b>${bi}</b>/${nb}</span><span>Corde <b>${esc(labs[C.s])}</b></span>${n?`<span>Note <b>${esc(n.f==='x'?'×':n.f)}</b>${n.f!=='x'?' · '+T.noteName(midiOf(C.s,n)):''}</span>`:''}${b&&b.ch?`<span>Accord <b>${esc(b.ch)}</b></span>`:''}<span style="margin-left:auto"><span class="k">0-9</span> case · <span class="k">←→</span> temps · <span class="k">↑↓</span> corde · <span class="k">Espace</span> suivant · <span class="k">*</span> +10 · <span class="k">|</span> mesure · <span class="k">Maj</span>+flèches sélection</span>`;}

/* ---------- construction ---------- */
function build(){
  if(!$('#tabed-css')){const st=document.createElement('style'); st.id='tabed-css'; st.textContent=CSS; document.head.appendChild(st);}
  root=document.createElement('div'); root.id='tabed'; root.hidden=true;
  root.innerHTML=`
  <header class="te-hd">
    <button class="ic" data-close title="Fermer" aria-label="Fermer">‹</button>
    <div class="te-ttl"><small>TABLATURE</small><input data-title placeholder="Nom : intro, riff, solo…" spellcheck="false"></div>
    <button class="te-tun" data-tune title="Accordage et capo"><b></b><i></i></button>
    <button data-ascii title="Voir et modifier le texte ASCII">ASCII</button>
    <span class="te-seg te-hide-s"><button class="ic" data-undo title="Annuler (Ctrl+Z)">↶</button><button class="ic" data-redo title="Rétablir (Ctrl+Y)">↷</button></span>
    <button data-play>▶ Écouter</button>
    <span class="te-seg te-zoom te-hide-s"><button class="ic" data-z="-1" title="Dézoomer (Ctrl + molette)">−</button><b></b><button class="ic" data-z="1" title="Zoomer (Ctrl + molette)">＋</button></span>
    <button class="te-ok" data-ok>✓ Terminé</button>
  </header>
  <div class="te-body">
    <div class="te-main">
      <div class="te-selbar" hidden><span></span><button data-s="copy">⧉ Copier</button><button data-s="cut">✂ Couper</button><button data-s="dn">− ½</button><button data-s="up">＋ ½</button><button data-s="play">▶</button><button data-s="del" style="color:var(--rd)">⌫</button><button class="ic" data-s="x" aria-label="Fermer">✕</button></div>
      <div class="te-staff" tabindex="0"></div>
      <div class="te-ascii" hidden><div class="te-row">Texte ASCII de la tablature — modifiable. Il est relu quand tu reviens à la portée.<span style="flex:1"></span><button data-copyascii>⧉ Copier le texte</button></div><textarea spellcheck="false" autocomplete="off"></textarea></div>
      <div class="te-status"></div>
    </div>
    <aside class="te-dock">
      <section class="te-sec te-wide"><div class="te-mode"><button data-input="pad">🔢 Pavé</button><button data-input="fret">🎸 Manche</button></div></section>
      <section class="te-sec te-pad"><div class="te-lab">Case</div>
        <div class="te-keys"><button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="te-k2" data-k="bk" title="Effacer la note (⌫)">⌫</button><button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="te-k2" data-k="p10" title="Ajouter 10 à la note (touche *)">+10</button><button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="te-k2" data-k="sp" title="Temps suivant (Espace)">␣</button><button data-k="0" class="te-k0">0</button></div></section>
      <section class="te-sec te-fret te-wide" hidden><div class="te-lab">Touche une case</div><div data-fsvg></div><div class="te-fretbar"><span>La corde touchée devient la corde active</span><button data-hi></button></div></section>
      <section class="te-sec"><div class="te-lab">Se déplacer</div><div class="te-arrows"><button data-m="l" title="Temps précédent">←</button><button data-m="u" title="Corde au-dessus">↑</button><button data-m="d" title="Corde en dessous">↓</button><button data-m="r" title="Temps suivant">→</button></div>
        <div class="te-mode" title="Après avoir tapé une note"><button data-step="stay" title="Le curseur reste sur la note">● Reste</button><button data-step="next" title="Passe au temps suivant">→ Avance</button><button data-step="chord" title="Passe à la corde suivante (accord)">↓ Accord</button></div></section>
      <section class="te-sec te-wide"><div class="te-lab">Note</div><div class="te-fx">${FX.map(([k,l,,c])=>`<button data-fx="${k}" style="--fxc:${c}" title="${l}">${fxIcon(k)}<small>${l}</small></button>`).join('')}</div></section>
      <section class="te-sec te-wide"><div class="te-lab">Insérer</div><div class="te-ins">
        <button data-i="chord"><b>♪</b>Accord…</button><button data-i="bar"><b>|</b>Mesure</button><button data-i="ins"><b>＋</b>Temps</button><button data-i="del"><b>−</b>Temps</button><button data-i="mark"><b>§</b>Repère…</button><button data-paste><b>⎘</b>Coller</button></div></section>
    </aside>
  </div>`;
  document.body.appendChild(root);
  bindStaff();
  root.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b||!root.contains(b))return; const ds=b.dataset;
    if(ds.k){if(ds.k==='bk')clearCell(); else if(ds.k==='sp')advanceRest(); else if(ds.k==='p10')plus10(); else digit(+ds.k);}
    else if(ds.m){({l:()=>move(-1,0),r:()=>move(1,0),u:()=>move(0,-1),d:()=>move(0,1)})[ds.m]();}
    else if(ds.step){P.step=ds.step; savePrefs(); updDock();}
    else if(ds.input){P.input=ds.input; savePrefs(); updDock(); if(P.input==='fret')drawFret();}
    else if(ds.fx)toggleFx(ds.fx);
    else if(ds.i){({chord:chordDlg,bar:()=>insBar('|'),ins:insBeat,del:delBeat,mark:beatPop})[ds.i]();}
    else if(b.hasAttribute('data-paste'))paste();
    else if(ds.s){({copy:()=>copySel(false),cut:()=>copySel(true),dn:()=>transpose(-1),up:()=>transpose(1),play:playToggle,del:delSel,x:()=>{SEL=null; render();}})[ds.s]();}
    else if(b.hasAttribute('data-hi')){P.hi=!P.hi; savePrefs(); drawFret();}
    else if(b.hasAttribute('data-tune'))tuneDlg();
    else if(b.hasAttribute('data-ascii'))asciiOn(!P.ascii);
    else if(b.hasAttribute('data-copyascii')){const ta=$('.te-ascii textarea',root); try{navigator.clipboard.writeText(ta.value).then(()=>toast('Texte copié'));}catch(x){ta.select(); document.execCommand('copy'); toast('Texte copié');}}
    else if(b.hasAttribute('data-undo'))undo(); else if(b.hasAttribute('data-redo'))redo();
    else if(b.hasAttribute('data-play'))playToggle();
    else if(ds.z)setZoom(P.zoom*(+ds.z>0?1.12:1/1.12));
    else if(b.hasAttribute('data-ok'))finish(true);
    else if(b.hasAttribute('data-close'))finish(false);
    // le focus revient à la portée pour le clavier
    if(!b.closest('.te-ascii')&&!P.ascii)$('.te-staff',root).focus({preventScroll:true});
  });
  $('.te-fret',root).addEventListener('click',e=>{const r=e.target.closest('[data-ff]'); if(r)setFret(+r.dataset.fs,+r.dataset.ff);});
  document.addEventListener('keydown',onKey);
  let rz=0; G.addEventListener('resize',()=>{cancelAnimationFrame(rz); rz=requestAnimationFrame(()=>{if(root&&!root.hidden)render();});});
}
function toast(m,ms){const t=document.createElement('div'); t.className='te-toast'; t.textContent=m; (root||document.body).appendChild(t); setTimeout(()=>t.remove(),ms||1800);}

/* ---------- ouverture / fermeture ---------- */
function open(opts){
  O=opts||{}; if(!root)build();
  let doc=null;
  if(O.doc)doc=JSON.parse(JSON.stringify(O.doc));
  else if(O.lines||O.text){doc=T.fromAscii(O.lines||O.text);}
  if(!doc){const tun=(O.tun||T.PRESETS[0].m).slice(); doc={tun,capo:0,items:[]};}
  if(O.capo!=null)doc.capo=O.capo;
  D=doc; tail(); C={i:Math.max(0,T.nextBeatIdx(D.items,-1)),s:0}; SEL=null; H=[]; F=[]; typing=null; dirty=false; CLIP=CLIP||null;
  $('[data-title]',root).value=O.title||'';
  root.hidden=false; P.ascii=false; render(); $('.te-staff',root).focus({preventScroll:true});
}
function finish(save){
  if(P.ascii){const nd=T.fromAscii($('.te-ascii textarea',root).value); if(nd){D.items=nd.items; D.tun=nd.tun;} P.ascii=false;}
  stopPlay(); closePop(); closeDlg();
  if(save&&O.onSave)O.onSave({lines:T.toAscii(D),title:$('[data-title]',root).value.trim(),capo:D.capo||0,tun:D.tun.slice(),doc:JSON.parse(JSON.stringify(D))});
  if(!save&&O.onClose)O.onClose({dirty});
  if(O.keepOpen)return;
  root.hidden=true;
}
G.TabEditor={open,close:()=>finish(false),get doc(){return D;},get cursor(){return C;},_t:{digit,move,clearCell,insBar,insBeat,delBeat,toggleFx,copySel,paste,transpose,undo,redo,advanceRest,setSel:s=>{SEL=s; render();},render,asciiOn,setStep:s=>{P.step=s;},setTuning}};
})(window);
