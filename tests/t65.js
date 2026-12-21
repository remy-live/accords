const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4 landscape'],locale:'fr-FR',hasTouch:true}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=newSongObj('Rémy - Tatouée'); s.text='[Chorus]\nAm\nSous mes doigts, j\'effleure l\'essence\n      Dm\nDes coups de peine, des coups de chance\n\n[Verse 2]\nAm\nUne majuscule comme\n\n[Chorus]\nSous mes doigts, j\'effleure l\'essence\nDes coups de peine, des coups de chance\n'; S.songs.push(s); save(); window._s=s; openViewer([entryOf(s)],0);});
await p.waitForTimeout(800); await p.click('#vlite'); await p.waitForTimeout(400);
async function lp(i){const s=(await p.$$('#vstage .s[data-raw]'))[i]; const bb=await s.boundingBox(); await p.mouse.move(bb.x+10,bb.y+bb.height/2); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(200);}
console.log('sections', await p.evaluate(()=>[...document.querySelectorAll('#vstage .s[data-raw]')].map(x=>x.textContent).join('|')));
await lp(0); console.log('menu', await p.evaluate(()=>$('#wpop')&&$('#wpop').innerText.replace(/\n/g,' | ')));
await p.click('#wpop [data-k="scp"]'); await p.waitForTimeout(200);
await lp(2); console.log('menu2', await p.evaluate(()=>$('#wpop')&&$('#wpop').innerText.replace(/\n/g,' | ')));
await p.screenshot({path:SHOTS+'/seclp.png'});
await p.click('#wpop [data-k="spa"]'); await p.waitForTimeout(300);
console.log(await p.evaluate(()=>_s.text.split('\n').slice(9).join('⏎')));
console.log('erreurs:',errs); await b.close();})();
