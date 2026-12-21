// captures de référence : node vis.js <dossier>
const {chromium,devices}=require('playwright'); const path=require('path'); const out=path.resolve(__dirname,process.argv[2]||'vis/base'); const APPURL='file://'+path.resolve(__dirname,'../app.html');
const fs=require('fs'); fs.mkdirSync(out,{recursive:true});
const SONG=`[Verse 1]\nC         Dm\nDo you ever feel\nAm      F\nLike a plastic bag\n\n[Chorus]\n   C      Dm\nCause baby you're a firework\nAm      F\nCome on show\n\n[Verse 2]\nC\nYou don't have to\n`;
async function run(dev,tag){const b=await chromium.launch(); const ctx=await b.newContext({...devices[dev],locale:'fr-FR',colorScheme:'dark'}); const p=await ctx.newPage();
  await p.addInitScript(()=>{const t0=1797800000000; let k=0; const RD=Date; class FD extends RD{constructor(...a){if(a.length)super(...a); else super(t0);}} FD.now=()=>t0+(k+=1); FD.UTC=RD.UTC; FD.parse=RD.parse; window.Date=FD;});
  await p.goto(APPURL); await p.waitForTimeout(1200);
  const shot=async n=>{await p.waitForTimeout(250); await p.screenshot({path:`${out}/${tag}-${n}.png`});};
  await p.evaluate(SONG=>{const mk=(q,tx)=>{const s=newSongObj(q); s.text=tx; s.tempo=104; S.songs.push(s); return s;}; window._a=mk('Katy Perry - Firework',SONG); mk('Édith Piaf - Milord','C\nAllez venez'); mk('Brel - Amsterdam','Am\nDans le port'); 
    _a.bgrid={per:4,meter:4,secs:[{n:'Intro',bars:[['C'],['Dm'],['Am','F'],['F']]},{n:'Verse',bars:[['C'],['Dm'],['Am'],['F'],['C'],['E','F','G'],['Am'],['F']]}],form:[0,1]}; _a.bgMode='lock'; S.libView='compact'; save();},SONG);
  await p.evaluate(()=>{showTab('lib'); renderAll();}); await shot('lib');
  await p.click('#songs .lci .lcn'); await shot('libpeek');
  await p.evaluate(()=>{openViewer([entryOf(_a)],0);}); await shot('scene');
  await p.click('#vmenuBtn'); await shot('menu'); await p.click('#vtoutBtn'); await shot('menutout'); await p.click('#vmenuBtn').catch(()=>{}); await p.evaluate(()=>{$('#vmenu').hidden=true;});
  await p.evaluate(()=>$('#vlite').click()); await shot('lite'); await p.evaluate(()=>$('#vlite').click());
  await p.evaluate(()=>{closeViewer(); openBG(entryOf(_a),1,5); BG.sel={si:1,bi:5,k:1}; bgDraw();}); await shot('grid');
  await p.evaluate(()=>{$('#bgPad').scrollTop=9999;}); await shot('grid2');
  await p.evaluate(()=>{$('#bgPad').scrollTop=0; $('#bgSave').click();}); await p.waitForTimeout(300);
  await p.evaluate(()=>{editSong(_a);}); await p.waitForTimeout(500); await shot('edit');
  await b.close();}
(async()=>{await run('Galaxy Tab S4 landscape','tab'); await run('iPhone 13','ph'); console.log('ok');})();
