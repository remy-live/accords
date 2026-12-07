# assemble tab.html (page autonome de démonstration)
core=open('/home/claude/tab-editor/tabed-core.js').read(); ui=open('/home/claude/tab-editor/tabed-ui.js').read(); dm=open('/home/claude/tab-editor/tabed-demo.js').read()
demo=r'''
const SAMPLE=["4/4 ♩=90", "   Am                C                 G↓                Em              x2", "e|---------0-------|---------0-------|-3-------3-------|-----------------:|", "B|-------1---1-----|-------1---1-----|-0---------0-----|-------0---------:|", "G|-----2-------2---|-----0-------0---|-0-----------0---|-----0-------0---:|", "D|---2-----------2-|---2-----------2-|-0---------------|---2-----5h7-----:|", "A|-0---------------|-3---------------|-2---------------|-----------------:|", "E|-----------------|-----------------|-3---------------|-0---------------:|", "   E E E E E E E E   E E E E E E E E   H       E E Q     E E E E E E Q"];
let saved=null; try{saved=JSON.parse(localStorage.getItem('tabEditor.demo2')||'null');}catch(e){}
function openDemo(){TabEditor.open({doc:saved&&saved.doc,lines:SAMPLE,title:(saved&&saved.title)||'Riff d’intro',chords:['Am','C','G','F','Em','Dm'],grid:{per:4,meter:4,secs:[{n:'Couplet',bars:[['Am'],['C'],['G'],['Em']]},{n:'Refrain',bars:[['F'],['G'],['Am'],['Am','G']]}],form:[0,1,0]},keepOpen:true,
  onSave:r=>{saved={doc:r.doc,title:r.title}; try{localStorage.setItem('tabEditor.demo2',JSON.stringify(saved));}catch(e){}
    const b=document.createElement('div'); b.className='te-back'; b.innerHTML='<div class="te-dlg"><h3>Texte enregistré <button class="ic" data-x>✕</button></h3><p style="margin:0;color:#9b9ba6;font-size:13px">Dans l’appli, ce texte remplacera la tablature dans le morceau.</p><textarea readonly style="min-height:220px;font:14px/1.45 ui-monospace,Menlo,monospace;white-space:pre"></textarea><div style="display:flex;gap:8px;justify-content:flex-end"><button data-reset>Recommencer l’exemple</button><button class="te-ok" data-x>OK</button></div></div>';
    b.querySelector('textarea').value=r.lines.join('\n'); document.getElementById('tabed').appendChild(b);
    b.addEventListener('click',e=>{if(e.target.closest('[data-x]'))b.remove(); if(e.target.closest('[data-reset]')){saved=null; try{localStorage.removeItem('tabEditor.demo2');}catch(x){} b.remove(); openDemo();}});},
  onClose:()=>{const t=document.createElement('div'); t.className='te-toast'; t.textContent='Dans l’appli, ‹ referme l’éditeur sans enregistrer'; document.getElementById('tabed').appendChild(t); setTimeout(()=>t.remove(),2200);}});}
openDemo();
'''
html=f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#141417"><title>Éditeur de tablature — Accords</title>
<style>html,body{{margin:0;background:#0e0e10;height:100%}}</style></head>
<body>
<script>
{core}
</script>
<script>
{ui}
</script>
<script>
{dm}
</script>
<script>
{demo}
</script>
</body></html>
'''
open('/home/claude/tab-editor/tab.html','w').write(html); print(len(html))
