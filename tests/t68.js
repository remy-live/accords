const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4'],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=newSongObj('Milord'); s.text='[Chorus]\n      C        Am\nil fait si froid, dehors\n   C      F\nLaissez vous faire\n'; S.songs.push(s); save(); editSong(s);});
await p.waitForTimeout(900);
const rows=await p.$$('#vtPrev .er[data-i]'); 
for(const [i,dy] of [[1,0.85],[2,0.85],[1,0.3]]){const r=(await p.$$('#vtPrev .er[data-i]'))[i]; const bb=await r.boundingBox(); await p.mouse.click(bb.x+20,bb.y+bb.height*dy); await p.waitForTimeout(250);
  console.log('ligne',i,'y',dy,'→ menu', await p.evaluate(()=>!!document.querySelector('#wpop.vtkind')), 'éditeur de ligne', await p.evaluate(()=>typeof leOn==='function'&&leOn()), 'focus', await p.evaluate(()=>document.activeElement&&document.activeElement.tagName));
  await p.evaluate(()=>wpClose()); }
console.log('erreurs:',errs); await b.close();})();
