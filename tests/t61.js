const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4 landscape'],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=newSongObj('X'); s.bgrid={per:4,meter:4,secs:[{n:'A',bars:[['G']]},{n:'B',bars:[['C']]},{n:'C',bars:[['D']]}],form:[0,1,0,2]}; S.songs.push(s); openBG(entryOf(s),0,0); BG.sel={si:0,bi:0,k:0};});
await p.evaluate(()=>{$('#bgMore').open=true;}); await p.click('#bgSecAdd'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
console.log(await p.evaluate(()=>JSON.stringify({secs:BG.g.secs.map(x=>x.n),form:BG.g.form,sel:BG.sel})));
console.log('erreurs:',errs); await b.close();})();
