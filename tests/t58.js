const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
const dev=process.argv[2]||'Galaxy Tab S4 landscape', tag=process.argv[3]||'tab';
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices[dev],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=newSongObj('Milord'); s.bgrid={per:4,meter:4,secs:[{n:'Chorus',bars:[['G'],['C'],['G'],['Em'],['A7'],['D7','G'],['G'],[''],['C'],['G'],['Em'],['A7']]},{n:'Verse 1',bars:[['Gm'],['Gm'],['Gm'],['F6']]}],form:[0,1,0]}; s.bgMode='lock'; S.songs.push(s); openBG(entryOf(s),0,5);});
await p.waitForTimeout(800);
const bars=()=>p.evaluate(()=>JSON.stringify(BG.g.secs[0].bars.slice(0,4)));
async function wheelOn(bi){const c=await p.$(`#bgMain .bgc[data-si="0"][data-bi="${bi}"]`); const bb=await c.boundingBox(); await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2); await p.mouse.down(); await p.waitForTimeout(900);}
async function goAct(n){const pt=await p.evaluate(n=>{const st=180/7,a=CW.acts.find(x=>x.n===n),L=a.side==='L',ang=(L?180+st*(1.5+a.j):-st*(1.5+a.j)),r=(CW_G.r1+CW_G.r2)/2*CW.k; let dx=r*Math.cos(ang*Math.PI/180), dy=-r*Math.sin(ang*Math.PI/180); if(CW.o==='D')dy=-dy; return {x:CW.cx+dx,y:CW.cy+dy,o:CW.o};},n); await p.mouse.move(pt.x,pt.y,{steps:10}); await p.waitForTimeout(200); return pt;}
await wheelOn(1); console.log('acts', await p.evaluate(()=>CW.acts&&CW.acts.map(a=>a.s).join(',')), 'chips', await p.evaluate(()=>CW.chips.length));
const pt=await goAct('\u0002bar-insb'); console.log('hov', await p.evaluate(()=>JSON.stringify(CW.hov)), pt.o);
await p.screenshot({path:`${SHOTS}/roue-${tag}.png`}); await p.mouse.up(); await p.waitForTimeout(200); console.log('avant:', await bars());
await wheelOn(0); console.log(JSON.stringify(await goAct('\u0002bar-ins')), await p.evaluate(()=>JSON.stringify(CW.hov)+' cy'+CW.cy+' k'+CW.k)); await p.screenshot({path:SHOTS+'/roue-'+tag+'2.png'}); await p.mouse.up(); await p.waitForTimeout(200); console.log('après:', await bars());
await wheelOn(0); await goAct('\u0002bar-dup'); await p.mouse.up(); await p.waitForTimeout(200); console.log('dup:', await bars());
await wheelOn(0); await goAct('\u0002bar-del'); await p.mouse.up(); await p.waitForTimeout(200); console.log('del:', await bars());
console.log('erreurs:',errs); await b.close();})();
