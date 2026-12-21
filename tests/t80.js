const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE;
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4 landscape'],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=newSongObj('T'); s.text='[Verse]\nC      G\nla la la\nAm     F\nlo lo lo\n\n[Chorus]\nD\nyo yo\n'; S.songs.push(s); save(); window._s=s; editSong(s);});
await p.waitForTimeout(800);
const gut=async i=>{const r=(await p.$$('#vtPrev .er[data-i]'))[i]; const bb=await r.boundingBox(); await p.mouse.click(bb.x+20,bb.y+bb.height/2); await p.waitForTimeout(250);};
await gut(4); console.log('menu', await p.evaluate(()=>$('#wpop').innerText.replace(/\n/g,' / ')));
await p.click('#wpop [data-k="isec"]'); await p.waitForTimeout(200); await p.fill('.modal:not([hidden]) input, #askIn', 'Pont').catch(e=>console.log('ask?',e.message.slice(0,60))); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
console.log(JSON.stringify(await p.evaluate(()=>$('#vtextArea').value)));
await gut(2); await p.click('#wpop [data-k="ild"]'); await p.waitForTimeout(400);
console.log('ligne ouverte', await p.evaluate(()=>leOn()+' i='+LE.i)); await p.keyboard.type('nouvelle ligne'); await p.keyboard.press('Escape').catch(()=>{}); await p.evaluate(()=>{if(leOn())leCommit();}); await p.waitForTimeout(200);
console.log(JSON.stringify(await p.evaluate(()=>$('#vtextArea').value)));
// ＋ Section (menu Insérer du bas) après avoir touché une ligne
await p.evaluate(()=>[...document.querySelectorAll('#vtPrev .ly')].find(x=>x.textContent==='yo yo').click()); await p.waitForTimeout(300); await p.evaluate(()=>{if(leOn())leCommit();});
console.log('dbg', await p.evaluate(()=>JSON.stringify({lr:ED.lastRow,rects:$('#vtPrev').getClientRects().length,le:leOn(),here:vtHereRow()}))); await p.evaluate(()=>$('#vtSec').click()); await p.waitForTimeout(200); await p.fill('.modal:not([hidden]) input, #askIn','Refrain 2').catch(()=>{}); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
console.log(JSON.stringify(await p.evaluate(()=>$('#vtextArea').value)));
console.log('erreurs:',errs); await b.close();})();
