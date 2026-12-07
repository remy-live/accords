/* ===== Éditeur de tablature — cœur : modèle, ASCII, accordages, formes d'accords =====
   Modèle : doc = { tun:[midi des cordes, de l'aiguë à la grave], capo, items:[…] }
     item temps  : { k:'beat', n:[note|null par corde], sp:espaces après (≥1), ch?:'G', br?:'↓'|'↑'|'⋰', mk?:repère }
     item barre  : { k:'bar', t:'|'|'||'|'|:'|':|'|':|:', mk?:repère }
     note        : { f:frette|'x', lg?:1 liaison vers la note suivante (h/p selon le sens), sl?:1 glissé (/ ou \ selon le sens),
                     b?:demi-tons de bend, v?:1 vibrato, ha?:1 harmonique, g?:1 note fantôme }
   L'ASCII n'est qu'un format d'entrée/sortie : tout l'alignement est calculé, jamais stocké. */
(function(G){
'use strict';
const NOTEL=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const PCL={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const MAXF=24;
const PRESETS=[
  {id:'std',g:'Guitare',n:'Standard',m:[64,59,55,50,45,40]},
  {id:'dropd',g:'Guitare',n:'Drop D',m:[64,59,55,50,45,38]},
  {id:'half',g:'Guitare',n:'½ ton bas',m:[63,58,54,49,44,39]},
  {id:'full',g:'Guitare',n:'1 ton bas',m:[62,57,53,48,43,38]},
  {id:'dropc',g:'Guitare',n:'Drop C',m:[62,57,53,48,43,36]},
  {id:'dadgad',g:'Guitare',n:'DADGAD',m:[62,57,55,50,45,38]},
  {id:'openg',g:'Guitare',n:'Open G',m:[62,59,55,50,43,38]},
  {id:'opend',g:'Guitare',n:'Open D',m:[62,57,54,50,45,38]},
  {id:'opene',g:'Guitare',n:'Open E',m:[64,59,56,52,47,40]},
  {id:'openc',g:'Guitare',n:'Open C',m:[64,60,55,48,43,36]},
  {id:'nash',g:'Guitare',n:'Nashville',m:[64,59,67,62,57,52]},
  {id:'bari',g:'Guitare',n:'Baryton',m:[59,54,50,45,40,35]},
  {id:'std7',g:'Guitare',n:'7 cordes',m:[64,59,55,50,45,40,35]},
  {id:'std8',g:'Guitare',n:'8 cordes',m:[64,59,55,50,45,40,35,30]},
  {id:'bass4',g:'Basse',n:'Basse 4',m:[43,38,33,28]},
  {id:'bassdd',g:'Basse',n:'Basse Drop D',m:[43,38,33,26]},
  {id:'bass5',g:'Basse',n:'Basse 5',m:[43,38,33,28,23]},
  {id:'bass6',g:'Basse',n:'Basse 6',m:[48,43,38,33,28,23]},
  {id:'uke',g:'Autres',n:'Ukulélé',m:[69,64,60,67]},
  {id:'ukebari',g:'Autres',n:'Ukulélé baryton',m:[64,59,55,50]},
  {id:'banjo',g:'Autres',n:'Banjo 5 (open G)',m:[62,59,55,50,67]},
  {id:'mando',g:'Autres',n:'Mandoline',m:[76,69,62,55]},
  {id:'bouzouki',g:'Autres',n:'Bouzouki irlandais',m:[62,57,50,43]},
  {id:'tenor',g:'Autres',n:'Guitare ténor',m:[69,62,55,48]},
  {id:'violon',g:'Autres',n:'Violon',m:[76,69,62,55]},
  {id:'cello',g:'Autres',n:'Violoncelle',m:[57,50,43,36]}
];
const MARKS=[['§','Segno'],['⊕','Coda'],['D.S.al⊕','D.S. al Coda'],['D.S.alFine','D.S. al Fine'],['D.C.','Da Capo'],['D.C.al⊕','D.C. al Coda'],['D.C.alFine','D.C. al Fine'],['Fine','Fine'],['1.','1re fois'],['2.','2e fois'],['x2','2 fois'],['x3','3 fois'],['x4','4 fois']];
const MARK_RE=/^(§|⊕|D\.S\.(al⊕|alFine)?|D\.C\.(al⊕|alFine)?|Fine|[1-4]\.|x[2-9])$/;
const markTxt=m=>({'D.S.al⊕':'D.S. al ⊕','D.S.alFine':'D.S. al Fine','D.C.al⊕':'D.C. al ⊕','D.C.alFine':'D.C. al Fine'}[m]||(/^x\d$/.test(m)?'×'+m.slice(1):m));
const BARS=['|','||','|:',':|',':|:'];

const pcOf=s=>{const m=/^([A-Ga-g])([#b♯♭]?)/.exec(s||''); if(!m)return null; return (PCL[m[1].toUpperCase()]+(/[#♯]/.test(m[2])?1:/[b♭]/.test(m[2])?-1:0)+12)%12;};
const noteName=m=>NOTEL[((m%12)+12)%12];
function labelsOf(tun){let L=tun.map(noteName); if(L.some(x=>/b$/.test(x))&&L.some(x=>/#/.test(x)))L=L.map(x=>({'C#':'Db','F#':'Gb'}[x]||x)); if(L.length>1&&(L.slice(1).includes(L[0])||L.length>=6))L[0]=L[0].toLowerCase(); return L;}
/* batterie : une ligne par instrument (comme l'éditeur de batterie d'Accords), note General MIDI de chaque ligne */
const DRUM_KIT=[[49,'C','Crash'],[51,'R','Ride'],[42,'HH','Charley'],[38,'SD','Caisse claire'],[48,'T1','Tom'],[43,'FT','Tom basse'],[36,'BD','Grosse caisse']];
const DRUM_TUN=DRUM_KIT.map(x=>x[0]), DRUM_LAB={}; DRUM_KIT.forEach(([m,l])=>DRUM_LAB[m]=l); DRUM_LAB[47]='T2'; DRUM_LAB[45]='T3';
const DRUM_ALIAS={C:49,CR:49,Cr:49,CC:49,R:51,RD:51,Rd:51,HH:42,Hh:42,SD:38,SN:38,T1:48,HT:48,T2:47,MT:47,T3:45,LT:45,FT:43,BD:36,KD:36};
const DRUM_STRONG=/^(HH|Hh|SD|SN|BD|KD|T1|T2|T3|HT|MT|LT|FT|CR|Cr|CC|RD|Rd)$/;
const DRUM_CYM=new Set([49,51,42,46,52,55,57,59,53]);
const drumChar=(m,n)=>{if(!n)return ''; const c=DRUM_CYM.has(m)?'x':'o'; return n.ac?c.toUpperCase():c;};
function labelsFor(tr){return tr&&tr.drum?tr.tun.map(m=>DRUM_LAB[m]||String(m)):labelsOf(tr.tun);}
function presetOf(tun){const p=PRESETS.find(p=>p.m.length===tun.length&&p.m.every((m,i)=>m===tun[i])); return p||null;}
function tunFromLabels(labs){
  const pcs=labs.map(pcOf); if(!pcs.length||pcs.some(x=>x==null))return PRESETS[0].m.slice();
  const p=PRESETS.find(p=>p.m.length===pcs.length&&p.m.every((m,i)=>m%12===pcs[i])); if(p)return p.m.slice();
  const n=pcs.length, out=new Array(n); let lo=n>=6?35:28; let m=lo; while(m%12!==pcs[n-1])m++; out[n-1]=m;
  for(let i=n-2;i>=0;i--){let x=out[i+1]+1; while(x%12!==pcs[i])x++; out[i]=x;}
  return out;
}

/* --- notes et temps --- */
const isBeat=it=>!!it&&it.k==='beat';
const emptyBeat=S=>({k:'beat',n:new Array(S).fill(null),sp:1});
const isEmpty=it=>isBeat(it)&&it.n.every(x=>!x)&&!it.ch&&!it.mk&&!it.br;
function tok(n){
  if(!n)return '';
  if(n.f==='x')return 'x';
  if(n.ti)return '_'+n.f;
  if(n.tp)return 't'+n.f+(n.lg?'':'');
  let t=String(n.f); if(n.b)t+='b'+(n.f+n.b); if(n.v)t+='~';
  if(n.ha)t='<'+t+'>'; else if(n.g)t='('+t+')';
  return t;
}
const beatW=it=>Math.max(1,...it.n.map(n=>tok(n).length));
function nextBeatIdx(items,i){for(let j=i+1;j<items.length;j++)if(isBeat(items[j]))return j; return -1;}
function prevBeatIdx(items,i){for(let j=i-1;j>=0;j--)if(isBeat(items[j]))return j; return -1;}
function linkChar(n,nn){
  if(n.sl){if(!nn||typeof nn.f!=='number'||typeof n.f!=='number')return '/'; return nn.f<n.f?'\\':'/';}
  if(n.lg){if(!nn||typeof nn.f!=='number'||typeof n.f!=='number')return 'h'; return nn.f<n.f?'p':'h';}
  return '';
}

/* --- rythme ---
   doc.rh = { on:true, sig:[4,4], tempo:90 } (absent ou on:false = mode libre, barres posées à la main)
   beat.d = { v:1|2|4|8|16|32 (ronde…triple croche), dot?:1, tu?:3|5|6|7 (n-olet) } ; 1680 ticks par noire (divisible par 3, 5 et 7) */
const TPQ=1680, DUR_V=[1,2,4,8,16,32], DUR_L={1:'W',2:'H',4:'Q',8:'E',16:'S',32:'T'}, DUR_N={1:'Ronde',2:'Blanche',4:'Noire',8:'Croche',16:'Double croche',32:'Triple croche'};
const TU_IN={3:2,5:4,6:4,7:4}, TU_N={3:'Triolet',5:'Quintolet',6:'Sextolet',7:'Septolet'};
const tuOf=d=>d?(d.tu||(d.tri?3:0)):0;
const ticksOf=d=>{if(!d)return 0; const n=tuOf(d); return Math.round(TPQ*4/d.v*(d.dot?1.5:1)*(n?TU_IN[n]/n:1));};
const measTicks=sig=>Math.round(sig[0]*TPQ*4/sig[1]);
const rhOn=doc=>!!(doc&&doc.rh&&doc.rh.on);
const durTok=d=>DUR_L[d.v]+(d.dot?'.':'')+(tuOf(d)?String(tuOf(d)):'');
const DUR_TOK_RE=/^([WHQESTwhqest])(\.?)([3567]?)$/;
function durFromTok(s){const m=DUR_TOK_RE.exec(s); if(!m)return null; const v=+Object.keys(DUR_L).find(k=>DUR_L[k]===m[1].toUpperCase()); const d={v}; if(m[2])d.dot=1; if(m[3])d.tu=+m[3]; return d;}
function durFromCols(cols){ // espacement ASCII (1 colonne = 1 double croche) -> durée la plus proche
  const C=[[1,{v:16}],[2,{v:8}],[3,{v:8,dot:1}],[4,{v:4}],[6,{v:4,dot:1}],[8,{v:2}],[12,{v:2,dot:1}],[16,{v:1}]];
  let best=C[0]; C.forEach(c=>{if(Math.abs(c[0]-cols)<Math.abs(best[0]-cols))best=c;}); return Object.assign({},best[1]);}
const DUR_ALL=[[288,{v:1,dot:1}],[192,{v:1}],[144,{v:2,dot:1}],[96,{v:2}],[72,{v:4,dot:1}],[48,{v:4}],[36,{v:8,dot:1}],[24,{v:8}],[18,{v:16,dot:1}],[12,{v:16}],[6,{v:32}]].map(([k,d])=>[k*TPQ/48,d]);
function ticksToDurs(t){const out=[]; for(const [k,d] of DUR_ALL){while(t>=k){out.push(Object.assign({},d)); t-=k;}} return t===0?out:null;}
const colsOf=d=>Math.max(1,Math.round(ticksOf(d)/(TPQ/4)));
const isTailAt=(items,i)=>i===items.length-1&&isEmpty(items[i]);
/* barres automatiques : les barres « | » simples sans repère sont recalculées ; les autres (‖, reprises, repères) restent et ouvrent une nouvelle mesure */
function normBars(doc,defDur){
  if(!rhOn(doc))return;
  const it=doc.items, M=measTicks(doc.rh.sig);
  if(doc.rh.auto===false){it.forEach(x=>{if(x.k==='beat'&&!x.d)x.d=Object.assign({},defDur||{v:8});}); return;} // découpe manuelle : les barres ne bougent pas
  for(let i=it.length-1;i>=0;i--)if(it[i].k==='bar'&&it[i].t==='|'&&!it[i].mk&&!it[i].man)it.splice(i,1);
  let acc=0;
  for(let i=0;i<it.length;i++){const x=it[i];
    if(x.k==='bar'){acc=0; continue;}
    if(!x.d)x.d=Object.assign({},defDur||{v:8});
    if(isTailAt(it,i))break;
    const tk=ticksOf(x.d);
    if(acc<M&&acc+tk>M&&!tuOf(x.d)){ // la note déborde : coupée en notes liées de part et d'autre de la barre
      const p1=ticksToDurs(M-acc), p2=ticksToDurs(acc+tk-M);
      if(p1&&p2&&p1.length+p2.length>1){const parts=[...p1,...p2], out=[x], last=x.n.map(n=>n);
        for(let q=1;q<parts.length;q++){const nb={k:'beat',n:x.n.map(n=>!n||n.f==='x'?null:Object.assign({f:n.f,ti:1},n.v?{v:1}:{},n.g?{g:1}:{},n.ha?{ha:1}:{})),sp:1,d:parts[q]};
          if(x.pm)nb.pm=1; if(x.lr)nb.lr=1; out.push(nb);}
        // la liaison/le glissé vers la note suivante passe sur le dernier morceau
        const lastB=out[out.length-1]; x.n.forEach((n,s)=>{if(n&&(n.lg||n.sl)&&lastB.n[s]){if(n.lg)lastB.n[s].lg=1; if(n.sl)lastB.n[s].sl=1; delete n.lg; delete n.sl;}});
        x.d=parts[0]; it.splice(i+1,0,...out.slice(1));}
    }
    acc+=ticksOf(x.d);
    if(acc>=M){const nx=it[i+1]; if(nx&&nx.k!=='bar'){it.splice(i+1,0,{k:'bar',t:'|'}); i++;} acc=0;}
  }
}
/* mesures : début, fin, durée remplie (sans le temps vide final) */
function rebar(doc,defDur){ // enlève les barres simples, recolle les notes liées, puis repose les barres selon la mesure
  const it=doc.items; for(let i=it.length-1;i>=0;i--){const x=it[i]; if(x.k==='bar'&&x.t==='|'&&!x.mk)it.splice(i,1); else if(x.k==='bar')delete x.man;}
  for(let i=0;i<it.length-1;i++){const a=it[i], b=it[i+1]; if(!isBeat(a)||!isBeat(b)||isTailAt(it,i+1)||!a.d||!b.d||tuOf(a.d)||tuOf(b.d))continue;
    const na=a.n.filter(Boolean), nb=b.n.filter(Boolean); if(!na.length&&!nb.length){ /* deux silences */ } else if(!nb.length||!nb.every(n=>n.ti)||!b.n.every((n,s)=>(!n&&!a.n[s])||(n&&a.n[s]&&a.n[s].f===n.f)))continue;
    if(b.ch||b.mk||b.br)continue;
    const d=ticksToDurs(ticksOf(a.d)+ticksOf(b.d)); if(!d||d.length!==1)continue;
    a.d=d[0]; b.n.forEach((n,s)=>{if(n&&a.n[s]){if(n.lg)a.n[s].lg=1; if(n.sl)a.n[s].sl=1;}}); it.splice(i+1,1); i--;}
  normBars({items:it,rh:Object.assign({},doc.rh,{auto:true})},defDur);}
function measures(doc){
  const it=doc.items, out=[]; let cur={a:0,ticks:0,beats:0};
  for(let i=0;i<it.length;i++){const x=it[i];
    if(x.k==='bar'){cur.b=i; out.push(cur); cur={a:i+1,ticks:0,beats:0}; continue;}
    if(isTailAt(it,i))continue;
    cur.ticks+=ticksOf(x.d); cur.beats++;}
  cur.b=it.length; cur.last=true; out.push(cur); return out;
}

/* --- export ASCII --- */
function toAscii(doc,opt){
  const S=doc.tun.length, labs=labelsFor(doc), lw=Math.max(...labs.map(l=>l.length));
  const items=doc.items.slice(); while(items.length&&isEmpty(items[items.length-1]))items.pop();
  if(!items.length){const e=labs.map(l=>l.padEnd(lw)+'|'+'-'.repeat(16)+'|'); if(rhOn(doc)&&!(opt&&opt.noHead))e.unshift(doc.rh.sig.join('/')+' ♩='+(doc.rh.tempo||90)); return e;}
  const lead=isBeat(items[0])?'-':'';
  const rows=new Array(S).fill(lead); const ann=[], rhy=[], secs=[], tqs=[], lys=[], fxr={pm:[],lr:[]}; let col=lead.length; const RH=rhOn(doc);
  items.forEach((it,idx)=>{
    if(it.k==='bar'){
      if(it.mk)ann.push([col,it.mk]);
      for(let r=0;r<S;r++)rows[r]+=it.t; col+=it.t.length;
      if(idx<items.length-1&&items[idx+1].k!=='bar'){for(let r=0;r<S;r++)rows[r]+='-'; col++;}
      return;
    }
    const w=beatW(it), sp=Math.max(RH?Math.max(1,colsOf(it.d)-w,durTok(it.d||{v:8}).length+1-w):Math.max(1,it.sp|0||1),it.ly?it.ly.length+1-w:0);
    if(it.ly)lys.push([col,it.ly]);
    const lab=(it.ch||'')+(it.br||''); if(lab)ann.push([col,lab]); if(it.mk)ann.push([col,it.mk]);
    if(it.sec)secs.push([col,'['+it.sec+']']); if(it.tq)tqs.push([col,it.tq==='R'?'rasg':it.tq]);
    ['pm','lr'].forEach(k=>{if(it[k]){const R=fxr[k], L=R[R.length-1]; if(L&&L.open)L.e=col+w; else R.push({s:col,e:col+w,open:true});} else {const R=fxr[k]; if(R.length)R[R.length-1].open=false;}});
    if(RH&&it.d)rhy.push([col,durTok(it.d)]);
    const nb=nextBeatIdx(items,idx);
    for(let r=0;r<S;r++){const n=it.n[r]; let cell=doc.drum?drumChar(doc.tun[r],n):tok(n); if(!doc.drum&&n&&(n.lg||n.sl))cell+=linkChar(n,nb>=0?items[nb].n[r]:null); rows[r]+=cell.padEnd(w+sp,'-');}
    col+=w+sp;
  });
  const closed=items[items.length-1].k==='bar';
  const out=rows.map((x,r)=>labs[r].padEnd(lw)+'|'+x+(closed?'':'|'));
  const pre=lw+1, line=(arr,head)=>{let s=head||''; arr.sort((a,b)=>a[0]-b[0]).forEach(([c,t])=>{let p=pre+c; if(s.length&&p<=s.length)p=s.length+1; s=s.padEnd(p)+t;}); return s;};
  if(tqs.length)out.unshift(line(tqs,''));
  [['lr','LR'],['pm','PM']].forEach(([k,lab])=>{if(!fxr[k].length)return; let s=''; fxr[k].forEach(r=>{let p=pre+r.s; if(p<s.length)p=s.length; s=s.padEnd(p)+(lab+'-'.repeat(Math.max(0,r.e-r.s-2)));}); out.unshift(s);});
  if(ann.length)out.unshift(line(ann,''));
  if(secs.length)out.unshift(line(secs,''));
  if(RH&&!(opt&&opt.noHead))out.unshift(doc.rh.sig.join('/')+' ♩='+(doc.rh.tempo||90));
  if(RH&&rhy.length)out.push(line(rhy,''));
  if(lys.length){const l=line(lys,''); out.push('♪'+l.slice(1));}
  return out;
}

/* --- import ASCII --- */
const ROW_RE=/^(\s*)([A-Ga-g][#b]?|HH|Hh|SD|SN|BD|KD|T1|T2|T3|HT|MT|LT|FT|CR|Cr|CC|RD|Rd|R)(\s*)([|:])/;
const SIG_RE=/^(\d{1,2})\/(1|2|4|8|16)$/, TEMPO_RE=/^(?:♩|q|Q)=(\d{2,3})$/;
const CHORD_TOK_RE=/^(N\.?C\.?|[A-G][#b♯♭]?[^\s/]*(\/[A-G][#b♯♭]?)?)[↓↑⋰]?$/;
function isAnnLine(l){if(!l||!l.trim()||isTabRow(l))return false; return l.trim().split(/\s+/).every(t=>MARK_RE.test(t)||SIG_RE.test(t)||TEMPO_RE.test(t)||/^[↓↑⋰]$/.test(t)||(CHORD_TOK_RE.test(t)&&!!parseChord(t.replace(/[↓↑⋰]$/,''))));}
function isRhyLine(l){if(!l||!l.trim())return false; return l.trim().split(/\s+/).every(t=>DUR_TOK_RE.test(t));}
function isTabRow(l){return ROW_RE.test(l)&&/[-0-9]/.test(l.replace(ROW_RE,''));}
const FX_LINE_RE=/^\s*((PM|LR|P\.M\.|let ring)[-\s]*)+$/i;
const TQ_TOK=/^(⊓|V|S|P|rasg\.?)$/;
const isTqLine=l=>!!l&&!!l.trim()&&!isTabRow(l)&&l.trim().split(/\s+/).every(x=>TQ_TOK.test(x));
const isFxLine=l=>!!l&&!!l.trim()&&!isTabRow(l)&&(FX_LINE_RE.test(l)||isTqLine(l));
const SEC_LINE_RE=/^\s*(\[[^\]]+\]\s*)+$/;
const isSecLine=l=>!!l&&SEC_LINE_RE.test(l)&&!/^\s*\[Piste\s*:/i.test(l);
function fromAscii(input){
  let lines=(Array.isArray(input)?input:String(input).split('\n')).map(l=>String(l).replace(/\t/g,'    ').replace(/\s+$/,''));
  const ri=[]; lines.forEach((l,i)=>{if(isTabRow(l))ri.push(i);});
  if(!ri.length)return null;
  // blocs de lignes de tab consécutives (une tab recopiée d'internet en a souvent plusieurs)
  const blocks=[]; ri.forEach(i=>{const b=blocks[blocks.length-1]; if(b&&i===b[b.length-1]+1)b.push(i); else blocks.push([i]);});
  const first=parseBlock(lines,blocks[0]); if(!first)return null;
  const doc=first;
  for(let k=1;k<blocks.length;k++){if(blocks[k].length!==doc.tun.length)continue; const d=parseBlock(lines,blocks[k]); if(!d||!!d.drum!==!!doc.drum)continue;
    const a=doc.items, b=d.items; if(a.length&&b.length&&a[a.length-1].k!=='bar'&&b[0].k!=='bar')a.push({k:'bar',t:'|'});
    a.push(...b); if(!doc.rh&&d.rh)doc.rh=d.rh;}
  if(doc.rh)normBars(doc,{v:8});
  return doc;
}
function parseBlock(lines,blk){
  let ai=blk[0]-1; const fxLines=[]; while(ai>=0&&isFxLine(lines[ai])){fxLines.push(lines[ai]); ai--;}
  let annLine=ai>=0&&isAnnLine(lines[ai])?lines[ai]:null;
  const isHead=l=>!!l&&!!l.trim()&&l.trim().split(/\s+/).every(x=>SIG_RE.test(x)||TEMPO_RE.test(x));
  let headLine=null, secLine=null; let hi=annLine?ai-1:ai;
  if(annLine&&isHead(annLine)){headLine=annLine; annLine=null;}
  else{if(hi>=0&&isSecLine(lines[hi])){secLine=lines[hi]; hi--;} if(hi>=0&&isHead(lines[hi]))headLine=lines[hi];}
  const ri2=blk[blk.length-1]+1, rhyLine=ri2<lines.length&&isRhyLine(lines[ri2])?lines[ri2]:null;
  const li2=ri2+(rhyLine!=null?1:0), lyLine=li2<lines.length&&/^♪/.test(lines[li2]||'')?' '+lines[li2].slice(1):null;
  const labs=[]; let cont=[]; let pre=null;
  blk.forEach((li,k)=>{const l=lines[li], m=ROW_RE.exec(l); labs.push(m[2]); const st=m[0].length; if(k===0)pre=st; cont.push((m[4]===':'?':':'')+l.slice(st));});
  // fin de portée : un « | » final simple
  if(cont.every(c=>/[^|:]\|$/.test(c)||c==='|'))cont=cont.map(c=>c.slice(0,-1));
  const S=cont.length, L=Math.max(1,...cont.map(c=>c.length)); cont=cont.map(c=>c.padEnd(L,'-'));
  const drum=labs.some(l=>DRUM_STRONG.test(l)), tun=drum?labs.map(l=>DRUM_ALIAS[l]||38):tunFromLabels(labs);
  // colonnes de barre
  const barC=new Array(L).fill(false), dotC=new Array(L).fill(false);
  for(let c=0;c<L;c++){if(cont.every(x=>x[c]==='|'||x[c]===':')&&cont.some(x=>x[c]==='|'))barC[c]=true;}
  for(let c=0;c<L;c++){if(!barC[c]&&cont.every(x=>':|-'.includes(x[c]))&&cont.some(x=>x[c]===':')&&(barC[c-1]||barC[c+1]))dotC[c]=true;}
  const colCh=c=>dotC[c]?':':cont.every(x=>x[c]==='|')?'|':cont.filter(x=>x[c]===':').length>cont.length/2?':':'|';
  const BAR_TOK=[[':||:',':|:'],[':|:',':|:'],[':|',':|'],['||:','|:'],['|:','|:'],['||','||'],['|','|'],[':','|']];
  const bars=[]; for(let c=0;c<L;){if(barC[c]||dotC[c]){let e=c; while(e<L&&(barC[e]||dotC[e]))e++;
      let pat=''; for(let q=c;q<e;q++)pat+=colCh(q); let q=0;
      while(q<pat.length){const bt=BAR_TOK.find(([s])=>pat.startsWith(s,q)); bars.push({k:'bar',t:bt[1],s:c+q,e:c+q+bt[0].length}); q+=bt[0].length;}
      c=e;} else c++;}
  const isBarAt=c=>barC[c]||dotC[c];
  // jetons
  const toks=[], links=[];
  cont.forEach((row,r)=>{let c=0, last=null;
    while(c<L){
      if(isBarAt(c)){c++; last=null; continue;}
      const rest=row.slice(c); let m, n=null, len=1;
      if((m=/^_(\d{1,2})/.exec(rest))){n={f:+m[1],ti:1}; len=m[0].length;}
      else if((m=/^t(\d{1,2})/.exec(rest))){n={f:+m[1],tp:1}; len=m[0].length;}
      else if((m=/^<(\d{1,2})>/.exec(rest))){n={f:+m[1],ha:1}; len=m[0].length;}
      else if((m=/^\((\d{1,2})\)/.exec(rest))){n={f:+m[1],g:1}; len=m[0].length;}
      else if((m=/^(\d{1,2})(b(\d{1,2})?)?(r\d{1,2})?(~)?/.exec(rest))){const f=Math.min(MAXF,+m[1]); n={f}; if(m[2]){const tg=m[3]!=null?+m[3]:f+2; n.b=Math.max(1,Math.min(3,tg-f));} if(m[5])n.v=1; len=m[0].length;}
      else if(rest[0]==='x'||rest[0]==='X'||(drum&&(rest[0]==='o'||rest[0]==='O'))){n={f:'x'}; if(drum&&(rest[0]==='X'||rest[0]==='O'))n.ac=1;}
      else if('hpHPsS/\\'.includes(rest[0])&&last){links.push({t:last,ch:rest[0].toLowerCase()});}
      else if(rest[0]==='~'&&last&&last.n.f!=='x'){last.n.v=1;}
      if(n){const t={r,s:c,e:c+len,n}; toks.push(t); last=t;}
      c+=len;
    }});
  links.forEach(({t,ch})=>{if(ch==='h'||ch==='p')t.n.lg=1; else t.n.sl=1;});
  toks.sort((a,b)=>a.s-b.s||a.r-b.r);
  const beats=[]; let cur=null;
  const barBetween=(a,b)=>bars.some(x=>x.s>=a&&x.s<b);
  toks.forEach(t=>{
    if(cur&&t.s<cur.e&&!cur.n[t.r]&&!barBetween(cur.s,t.s+1)){cur.n[t.r]=t.n; cur.e=Math.max(cur.e,t.e);}
    else{cur={k:'beat',s:t.s,e:t.e,n:new Array(S).fill(null)}; cur.n[t.r]=t.n; beats.push(cur);}
  });
  let rh=null;
  if(rhyLine!=null){rh={on:true,sig:[4,4],tempo:90};
    rhyLine.replace(/\S+/g,(tk,p)=>{const cc=p-pre, d=durFromTok(tk); if(!d)return tk; let b=beats.find(x=>Math.abs(x.s-cc)<=1&&!x.d);
      if(!b&&!isBarAt(cc)){b={k:'beat',s:cc,e:cc+1,n:new Array(S).fill(null)}; beats.push(b);} if(b)b.d=d; return tk;});}
  [annLine,headLine].filter(x=>x!=null).join(' ').trim().split(/\s+/).forEach(tk=>{let m; if((m=SIG_RE.exec(tk))){rh=rh||{on:true,sig:[4,4],tempo:90}; rh.sig=[+m[1],+m[2]];} else if((m=TEMPO_RE.exec(tk))){rh=rh||{on:true,sig:[4,4],tempo:90}; rh.tempo=+m[1];}});
  const all=[...beats,...bars].sort((a,b)=>a.s-b.s||(a.k==='bar'?-1:1));
  if(rh)all.forEach((it,i)=>{if(it.k!=='beat'||it.d)return; let j=i+1, ns=L, bw=0; for(;j<all.length;j++){if(all[j].k==='beat'){ns=all[j].s; break;} bw+=all[j].e-all[j].s;} if(j>=all.length)ns=L; it.d=durFromCols(Math.max(1,ns-it.s-bw));});
  all.forEach((it,i)=>{if(it.k!=='beat')return; const nx=all[i+1]; const ns=nx?nx.s:L; it.sp=Math.max(1,ns-it.e);});
  // ligne au-dessus : accords, brush, repères
  if(annLine!=null){
    annLine.replace(/\S+/g,(tk,p)=>{
      if(SIG_RE.test(tk)||TEMPO_RE.test(tk))return tk;
      const cc=p-pre; let best=null, bd=1e9;
      const wantBar=MARK_RE.test(tk);
      all.forEach(it=>{let d=Math.abs(it.s-cc); if(it.k==='bar'&&!wantBar)d+=0.5; if(d<bd){bd=d; best=it;}});
      if(!best||bd>(wantBar?10:4))return tk;
      if(MARK_RE.test(tk)){best.mk=best.mk?best.mk+' '+tk:tk; return tk;}
      const m=/^(.*?)([↓↑⋰]?)$/.exec(tk); let tgt=best; if(tgt.k==='bar'){const j=all.indexOf(tgt); tgt=all.slice(j+1).find(isBeat)||all.slice(0,j).reverse().find(isBeat); if(!tgt)return tk;}
      if(m[1])tgt.ch=m[1]; if(m[2])tgt.br=m[2];
      return tk;});
  }
  // PM / LR : chaque temps dont la colonne tombe dans un segment
  const near=(cc)=>{let best=null, bd=1e9; all.forEach(it=>{if(it.k!=='beat')return; const d=Math.abs(it.s-cc); if(d<bd){bd=d; best=it;}}); return bd<=4?best:null;};
  if(secLine)secLine.replace(/\[([^\]]+)\]/g,(m0,nm,p)=>{const b=near(p-pre); if(b)b.sec=nm.trim(); return m0;});
  if(lyLine)lyLine.replace(/\S+/g,(tk,p)=>{const cc=p-pre; let best=null, bd=1e9; all.forEach(it=>{if(it.k!=='beat')return; const d=Math.abs(it.s-cc); if(d<bd){bd=d; best=it;}}); if(best&&bd<=2&&!best.ly)best.ly=tk; return tk;});
  fxLines.filter(isTqLine).forEach(l=>l.replace(/\S+/g,(tk,p)=>{const b=near(p-pre); if(b)b.tq=/^rasg/.test(tk)?'R':tk; return tk;}));
  fxLines.filter(l=>!isTqLine(l)).forEach(l=>{l.replace(/(PM|P\.M\.|LR|let ring)([-\s]*-)?/gi,(m0,lab,dash,p)=>{const k=/^l/i.test(lab)?'lr':'pm', s=p-pre, e=s+m0.replace(/\s+$/,'').length;
    all.forEach(it=>{if(it.k==='beat'&&it.s>=s-1&&it.s<e)it[k]=1;}); return m0;});});
  const items=all.map(it=>{if(it.k==='bar'){const o={k:'bar',t:it.t}; if(it.mk)o.mk=it.mk; return o;} const o={k:'beat',n:it.n,sp:it.sp}; if(it.d)o.d=it.d; if(it.ch)o.ch=it.ch; if(it.br)o.br=it.br; if(it.mk)o.mk=it.mk; if(it.pm)o.pm=1; if(it.lr)o.lr=1; if(it.sec)o.sec=it.sec; if(it.tq)o.tq=it.tq; if(it.ly)o.ly=it.ly; return o;});
  const doc={tun,capo:0,items}; if(rh)doc.rh=rh; if(drum)doc.drum=1;
  return doc;
}

/* --- morceau à plusieurs pistes ---
   song = { rh, tracks:[{name, tun, capo, items, mute?}] } ; en texte, chaque piste commence par « [Piste: nom] » */
const TRACK_RE=/^\s*\[Piste\s*:\s*(.*?)\s*\]\s*$/i;
function songToAscii(song){
  const tr=song.tracks; if(tr.length===1&&!tr[0].named)return toAscii(Object.assign({},tr[0],{rh:song.rh}));
  const out=[]; if(song.rh&&song.rh.on)out.push(song.rh.sig.join('/')+' ♩='+(song.rh.tempo||90));
  tr.forEach((t,k)=>{if(k)out.push(''); out.push('[Piste: '+(t.name||'Piste '+(k+1))+']'); out.push(...toAscii(Object.assign({},t,{rh:song.rh}),{noHead:true}));});
  return out;}
function songFromAscii(input){
  const lines=(Array.isArray(input)?input:String(input).split('\n'));
  const idx=[]; lines.forEach((l,i)=>{if(TRACK_RE.test(l))idx.push(i);});
  if(!idx.length){const d=fromAscii(lines); if(!d)return null; const tr={name:'',tun:d.tun,capo:d.capo||0,items:d.items}; if(d.drum){tr.drum=1; tr.name='Batterie'; tr.named=1;} return {rh:d.rh||null,tracks:[tr]};}
  const head=lines.slice(0,idx[0]).filter(l=>l.trim()); const tracks=[]; let rh=null;
  idx.forEach((st,k)=>{const seg=lines.slice(st+1,k+1<idx.length?idx[k+1]:lines.length); const d=fromAscii([...head,...seg]); if(!d)return;
    if(d.rh&&!rh)rh=d.rh; const tr={name:TRACK_RE.exec(lines[st])[1],named:1,tun:d.tun,capo:0,items:d.items}; if(d.drum)tr.drum=1; tracks.push(tr);});
  if(!tracks.length)return null;
  if(rh)tracks.forEach(t=>normBars({items:t.items,rh},{v:8}));
  return {rh,tracks};}

/* --- nom d'accord deviné à partir des notes d'un temps --- */
const GUESS_Q=['','m','7','maj7','m7','sus4','sus2','dim','aug','6','m6','7sus4','m7b5','dim7','add9','9','m9','5'];
function guessChord(tun,capo,beat){
  const ms=[]; beat.n.forEach((n,s)=>{if(n&&typeof n.f==='number')ms.push(tun[s]+n.f+(capo||0));}); if(ms.length<2)return null;
  const pcs=[...new Set(ms.map(m=>m%12))]; if(pcs.length<2)return null; const bass=Math.min(...ms)%12;
  const nm=pc=>NOTEL[pc];
  const roots=[bass,...pcs.filter(p=>p!==bass)];
  for(const r of roots)for(const q of GUESS_Q){if(q==='5'&&pcs.length!==2)continue; const set=new Set(QUAL[q].map(x=>(r+x)%12));
    if(set.size===pcs.length&&pcs.every(p=>set.has(p)))return nm(r)+q+(r!==bass?'/'+nm(bass):'');}
  return null;}

/* --- ligne de basse générée depuis les accords ---
   segs = [{t0,t1,ch,sec?}] en ticks ; motifs : root1 (une note par accord), root4 (noires), root8 (croches), r5 (fondamentale-quinte),
   oct (fondamentale-octave en croches), walk (marche : notes de l'accord + note d'approche) */
function chordSegs(items,rh){ // depuis une piste : un segment par changement d'accord
  const segs=[]; let t=0, cur=null, sec=null;
  items.forEach((x,i)=>{if(x.k!=='beat'||isTailAt(items,i))return; if(x.sec)sec=x.sec; if(x.ch&&parseChord(x.ch)){if(cur)cur.t1=t; cur={t0:t,ch:x.ch}; if(sec){cur.sec=sec; sec=null;} segs.push(cur);} t+=ticksOf(x.d);});
  if(cur)cur.t1=Math.max(t,cur.t0+measTicks(rh.sig)); return segs;}
function gridSegs(g,sig){ // depuis une grille de basse : {secs:[{n,bars:[[accords]]}], form:[…]} ; case vide, « % », « / » ou « - » = l'accord continue
  const M=measTicks(sig), segs=[]; let t=0;
  (g.form&&g.form.length?g.form:g.secs.map((_,i)=>i)).forEach(si=>{const sc=g.secs[si]; if(!sc)return; let pend=sc.n||null;
    (sc.bars||[]).forEach(bar=>{const cs=bar&&bar.length?bar:['']; const each=M/cs.length;
      cs.forEach((c,k)=>{const name=String(c||'').trim(), a=t+each*k, b=a+each, prev=segs[segs.length-1];
        if(!name||/^[%/\-–.]+$/.test(name)||!parseChord(name)){if(prev&&prev.t1===a)prev.t1=b;}
        else{const s={t0:a,t1:b,ch:name}; if(pend){s.sec=pend; pend=null;} segs.push(s);}});
      t+=M;});});
  return segs;}
function genBass(segs,pat,tun,sig){
  const M=measTicks(sig), Q=TPQ, E=TPQ/2, S=tun.length;
  const lowM=Math.min(...tun), place=(m,prev)=>{let best=null; tun.forEach((o,s)=>{const f=m-o; if(f<0||f>MAXF)return; const sc=f+(prev?Math.abs(f-prev.f)*.6:0)+(f>7?4:0); if(!best||sc<best.sc)best={s,f,sc};}); return best;};
  const rootOf=c=>{const P=parseChord(c); const pc=P.bass; let m=lowM+((pc-lowM%12)+12)%12; if(m>lowM+9&&m-12>=lowM-0)m-=0; return {m,P};};
  const items=[]; let prev=null;
  const note=(m,d,extra)=>{const b={k:'beat',n:new Array(S).fill(null),sp:1,d}; const p=place(m,prev)||place(m-12,prev)||place(m+12,prev); if(p){b.n[p.s]={f:p.f}; prev=p;} Object.assign(b,extra||{}); items.push(b);};
  const fill=(len,step,fn,extra)=>{let t=0, k=0; while(t<len){const dl=Math.min(step,len-t); const ds=ticksToDurs(dl)||[{v:16}]; const tk=ticksOf(ds[0]); fn(k,ds[0],t===0?extra:null,t,dl); t+=tk; k++;}};
  segs.forEach((sg,si)=>{const len=sg.t1-sg.t0; if(len<=0)return; const {m:r,P}=rootOf(sg.ch); const third=P.q==='m'||/^m(?!aj)/.test(P.q)||/dim/.test(P.q)?3:4, fifth=/dim|b5/.test(P.q)?6:/aug|\+/.test(P.q)?8:7;
    const nx=segs[si+1]?rootOf(segs[si+1].ch).m:null; const extra={ch:sg.ch}; if(sg.sec)extra.sec=sg.sec;
    if(pat==='root1'){fill(len,len,(k,d,ex)=>note(r,d,ex),extra);}
    else if(pat==='root4'){fill(len,Q,(k,d,ex)=>note(r,d,ex),extra);}
    else if(pat==='root8'){fill(len,E,(k,d,ex)=>note(r,d,ex),extra);}
    else if(pat==='oct'){fill(len,E,(k,d,ex)=>note(k%2?r+12:r,d,ex),extra);}
    else if(pat==='r5'){fill(len,Q*2>len?Q:Q*2,(k,d,ex)=>note(k%2?(r+fifth>lowM+16?r+fifth-12:r+fifth):r,d,ex),extra);}
    else{ // marche
      const n=Math.max(1,Math.round(len/Q)); fill(len,Q,(k,d,ex,t,dl)=>{let m;
        if(k===0)m=r; else if(k===n-1&&nx!=null){const tgt=nx+(nx-r>6?-12:r-nx>6?12:0); m=tgt+(tgt>r?-1:1);} else m=[r,r+third,r+fifth,r+(k%2?7:12)][k%4];
        note(m,d,ex);},extra);}});
  return items;}

/* --- export MIDI (fichier .mid, une piste par piste du morceau) --- */
function toMidi(song,opt){
  const rh=song.rh&&song.rh.on?song.rh:null, tempo=(rh&&rh.tempo)||90, PPQ=TPQ;
  const vlq=v=>{const b=[v&0x7f]; while((v>>=7))b.unshift((v&0x7f)|0x80); return b;};
  const trk=evs=>{evs.sort((a,b)=>a.t-b.t||a.o-b.o); const d=[]; let last=0; evs.forEach(e=>{d.push(...vlq(e.t-last),...e.b); last=e.t;}); d.push(0,0xff,0x2f,0); return [0x4d,0x54,0x72,0x6b,(d.length>>>24)&255,(d.length>>>16)&255,(d.length>>>8)&255,d.length&255,...d];};
  const us=Math.round(60e6/tempo), sig=rh?rh.sig:[4,4];
  const t0=[{t:0,o:0,b:[0xff,0x51,3,(us>>16)&255,(us>>8)&255,us&255]},{t:0,o:0,b:[0xff,0x58,4,sig[0],Math.log2(sig[1])|0,24,8]}];
  const tracks=[trk(t0)];
  let mel=0;
  song.tracks.forEach((tr,k)=>{if(tr.mute&&!(opt&&opt.all))return; const evs=[];
    if(tr.drum){const name=[...(tr.name||'Batterie')].map(c=>c.charCodeAt(0)&127); evs.push({t:0,o:0,b:[0xff,3,...vlq(name.length),...name]}); let t=0;
      tr.items.forEach((b,i)=>{if(b.k!=='beat'||isTailAt(tr.items,i))return; const len=rh?ticksOf(b.d):(beatW(b)+Math.max(1,b.sp||1))*12;
        b.n.forEach((n,s)=>{if(!n)return; const m=tr.tun[s]; evs.push({t,o:1,b:[0x99,m,n.ac?120:n.g?45:90]},{t:t+Math.max(1,Math.round(len/2)),o:0,b:[0x89,m,0]});}); t+=len;});
      tracks.push(trk(evs)); return;}
    const ch=mel>=9?mel+1:mel; mel++; if(ch>15)return;
    const name=[...(tr.name||('Piste '+(k+1)))].map(c=>c.charCodeAt(0)&127); evs.push({t:0,o:0,b:[0xff,3,...vlq(name.length),...name]});
    {const pr=presetOf(tr.tun), id=pr&&pr.id, prog=id&&/^bass/.test(id)||(!pr&&Math.min(...tr.tun)<36)?33:id==='uke'||id==='ukebari'?24:id==='banjo'?105:id==='violon'?40:id==='cello'?42:id==='mando'||id==='bouzouki'?25:25; evs.push({t:0,o:0,b:[0xc0|ch,prog]});}
    let t=0; const on=new Array(tr.tun.length).fill(null); const it=tr.items;
    it.forEach((b,i)=>{if(b.k!=='beat'||isTailAt(it,i))return; const len=rh?ticksOf(b.d):(beatW(b)+Math.max(1,b.sp||1))*12;
      b.n.forEach((n,s)=>{if(!n||n.f==='x'){if(on[s]&&n){evs.push({t,o:0,b:[0x80|ch,on[s],0]}); on[s]=null;} return;}
        const m=tr.tun[s]+n.f+(tr.capo||0); if(n.ti&&on[s]===m)return; if(on[s])evs.push({t,o:0,b:[0x80|ch,on[s],0]});
        evs.push({t,o:1,b:[0x90|ch,m,n.g?50:96]}); on[s]=m;});
      b.n.forEach((n,s)=>{if(!n&&on[s]&&!b.lr){evs.push({t,o:0,b:[0x80|ch,on[s],0]}); on[s]=null;}});
      t+=len;});
    on.forEach(m=>{if(m)evs.push({t,o:0,b:[0x80|ch,m,0]});});
    tracks.push(trk(evs));});
  const hd=[0x4d,0x54,0x68,0x64,0,0,0,6,0,1,0,tracks.length,(PPQ>>8)&255,PPQ&255];
  return new Uint8Array([...hd,...tracks.flat()]);}

/* --- formes d'accords (recherche sur le manche, pour l'accordage courant) --- */
const QUAL={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'mmaj7':[0,3,7,11],'6':[0,4,7,9],'m6':[0,3,7,9],
  'sus2':[0,2,7],'sus4':[0,5,7],'7sus4':[0,5,7,10],'dim':[0,3,6],'dim7':[0,3,6,9],'m7b5':[0,3,6,10],'aug':[0,4,8],'9':[0,4,7,10,2],'add9':[0,4,7,2],'m9':[0,3,7,10,2],'5':[0,7]};
const QALIAS={'min':'m','-':'m','M7':'maj7','Maj7':'maj7','maj':'','M':'','Δ':'maj7','Δ7':'maj7','sus':'sus4','°':'dim','o':'dim','°7':'dim7','o7':'dim7','ø':'m7b5','+':'aug','2':'sus2','4':'sus4','min7':'m7','-7':'m7'};
function parseChord(name){
  const m=/^([A-G])([#b♯♭]?)([^/]*)(?:\/([A-G][#b♯♭]?))?$/.exec(String(name||'').trim()); if(!m)return null;
  const root=pcOf(m[1]+m[2]); let q=m[3]||''; if(QALIAS[q]!=null)q=QALIAS[q]; if(!QUAL[q])return null;
  return {root,ints:QUAL[q],bass:m[4]?pcOf(m[4]):root,q};
}
function shapeSearch(tun,name){
  const P=parseChord(name); if(!P)return null;
  const S=tun.length, tones=new Set(P.ints.map(x=>(P.root+x)%12));
  const req=new Set([P.root]); P.ints.forEach(x=>{if([2,3,4,5,9,10,11].includes(x)||(x===6&&/dim|b5/.test(P.q))||(x===8))req.add((P.root+x)%12);});
  if(P.q==='5')req.add((P.root+7)%12);
  let best=null, bestSc=1e9;
  for(let base=0;base<=9;base++){
    const opts=tun.map(m=>{const o=[-1]; if(tones.has(m%12))o.push(0); const fr=base===0?[1,2,3,4]:[base,base+1,base+2,base+3]; fr.forEach(f=>{if(tones.has((m+f)%12))o.push(f);}); return o;});
    const cur=new Array(S);
    const rec=r=>{ // de la corde grave (S-1) vers l'aiguë (0)
      if(r<0){evalShape(); return;}
      for(const f of opts[r]){cur[r]=f; rec(r-1);}
    };
    const evalShape=()=>{
      const played=[]; for(let r=S-1;r>=0;r--)if(cur[r]>=0)played.push(r);
      if(played.length<Math.min(S,S>=6?4:3))return;
      const low=played[0]; if((tun[low]+cur[low])%12!==P.bass)return;
      const pcs=new Set(played.map(r=>(tun[r]+cur[r])%12)); for(const x of req)if(!pcs.has(x))return;
      const fretted=played.filter(r=>cur[r]>0).map(r=>cur[r]); const mn=fretted.length?Math.min(...fretted):0, mx=fretted.length?Math.max(...fretted):0;
      if(mx-mn>3)return;
      const atMin=fretted.filter(f=>f===mn).length; const mins=played.filter(r=>cur[r]===mn&&mn>0); let barreOk=atMin>1; if(barreOk){const hi=Math.min(...mins), lo=Math.max(...mins); for(let r=lo;r>=hi;r--)if(cur[r]===0)barreOk=false;}
      const fingers=barreOk?fretted.filter(f=>f>mn).length+1:fretted.length;
      if(fingers>4)return;
      let internal=0; for(let k=0;k<played.length-1;k++){/* cordes jouées non contiguës */}
      const first=played[0], lastP=played[played.length-1]; for(let r=first;r>=lastP;r--)if(cur[r]<0)internal++;
      const mutes=S-played.length, opens=played.filter(r=>cur[r]===0).length;
      if(base===0&&mx>4)return;
      const sc=mn*1.3+mutes*1.6+internal*6+(mx-mn)*0.6-opens*0.25+(fingers>3?0.8:0);
      if(sc<bestSc){bestSc=sc; best=cur.slice();}
    };
    rec(S-1);
  }
  return best?best.map(f=>f<0?null:f):null;
}

G.TabCore={DRUM_KIT,DRUM_TUN,DRUM_LAB,DRUM_CYM,drumChar,labelsFor,TPQ,DUR_V,DUR_L,DUR_N,ticksOf,measTicks,rhOn,durTok,durFromTok,durFromCols,normBars,measures,isAnnLine,isRhyLine,NOTEL,MAXF,PRESETS,MARKS,MARK_RE,markTxt,BARS,pcOf,noteName,labelsOf,presetOf,tunFromLabels,isBeat,emptyBeat,isEmpty,tok,beatW,nextBeatIdx,prevBeatIdx,linkChar,toAscii,fromAscii,isTabRow,parseChord,shapeSearch,ticksToDurs,rebar,tuOf,TU_IN,TU_N,songToAscii,songFromAscii,guessChord,toMidi,QUAL,isFxLine,chordSegs,gridSegs,genBass};
})(typeof window!=='undefined'?window:globalThis);
