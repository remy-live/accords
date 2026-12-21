const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4 landscape'],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const mk=(q,tx)=>{const s=newSongObj(q); s.text=tx; s.tempo=100; S.songs.push(s); return s;}; const a=mk('A','[Verse]\nC  G\nla la\n[Chorus]\nAm F\nlo lo\n'), b2=mk('B','D\nyo\n'); save(); openViewer([entryOf(a),entryOf(b2)],0);});
await p.waitForTimeout(700);
await p.click('#vslock'); await p.waitForTimeout(200); console.log('verrouillé', await p.evaluate(()=>V.slock));
await (await p.$$('#vstage .ch'))[0].click(); await p.waitForTimeout(300); console.log('diagramme ouvert ?', await p.evaluate(()=>!!document.querySelector('#vdiag:not([hidden])')));
await (await p.$$('#vstage .s'))[0].click(); await p.waitForTimeout(300); console.log('section repliée ?', await p.evaluate(()=>JSON.stringify(V.list[0].s.foldSec||null)));
await p.click('#vmenuBtn'); await p.waitForTimeout(200); console.log('menu ouvert ?', await p.evaluate(()=>!$('#vmenu').hidden));
await p.keyboard.press('e'); await p.waitForTimeout(200); console.log('éditeur ouvert ?', await p.evaluate(()=>!$('#viewer').hidden));
await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); console.log('flèche → (pédale) ok, i=', await p.evaluate(()=>V.i+' page '+V.page));
await p.click('#vnext'); await p.waitForTimeout(300); console.log('› ok, i=', await p.evaluate(()=>V.i));
// déverrouiller : appui long
const bb=await (await p.$('#vslock')).boundingBox(); await p.mouse.move(bb.x+10,bb.y+10); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(200);
console.log('déverrouillé', await p.evaluate(()=>!V.slock));
// touche supplémentaire : apprendre « KeyM »→ métronome par défaut, puis « KeyL » → verrou
await p.evaluate(()=>{Learn.step=3;}); await p.keyboard.press('KeyL'); await p.waitForTimeout(100); await p.evaluate(()=>{S.pedalX.KeyL='lock';});
await p.keyboard.press('KeyL'); await p.waitForTimeout(200); console.log('pédale L → verrou', await p.evaluate(()=>V.slock+' '+JSON.stringify(S.pedalX)));
await p.keyboard.press('KeyL'); await p.waitForTimeout(200); console.log('pédale L → déverrou', await p.evaluate(()=>V.slock));
console.log('erreurs:',errs); await b.close();})();
