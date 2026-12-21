const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE;
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']}); const errs=[];
for(const dev of ['Galaxy Tab S4 landscape','iPhone 13']){const tag=dev.split(' ')[0];
const ctx=await b.newContext({...devices[dev],locale:'fr-FR',permissions:['camera','microphone']}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')console.log('console:',m.text().slice(0,150));});
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const a=newSongObj('Tatouée'), c=newSongObj('Les Copains'); a.text='[Verse]\nC      G\nla la la\nAm     F\nlo lo lo\n'; c.text='[Chorus]\nD\nyo yo\n'; S.songs.push(a,c); save(); openViewer([{s:a},{s:c}],0);});
await p.waitForTimeout(800);
await p.evaluate(()=>$('#vrecPill').click()); await p.waitForTimeout(1500);
console.log(tag,'fenêtre', await p.evaluate(()=>JSON.stringify({vis:!$('#vrec').hidden,opt:$('#vrecOpt').open,stream:!!REC.stream,w:$('#vrec').offsetWidth})));
await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_0.png'});
if(tag==='Galaxy'){ // couloir par glisser vers le bord droit
  const h=await (await p.$('#vrec .vrh')).boundingBox(); await p.mouse.move(h.x+40,h.y+20); await p.mouse.down(); await p.mouse.move(h.x+200,h.y+20,{steps:5}); await p.mouse.move(1270,200,{steps:8}); await p.mouse.up(); await p.waitForTimeout(400);
  console.log('dock', await p.evaluate(()=>JSON.stringify({dock:S.recDock,cls:$('#viewer').className,vw:$('#viewer').offsetWidth})));
  const g=await (await p.$('#vrec .vrgrip')).boundingBox(); await p.mouse.move(g.x+9,g.y+g.height/2); await p.mouse.down(); await p.mouse.move(g.x-200,g.y+g.height/2,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
  console.log('couloir élargi', await p.evaluate(()=>JSON.stringify({w:$('#vrec').offsetWidth,vw:$('#viewer').offsetWidth,S:S.recDockW})));
  await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_dockw.png'});
  await p.evaluate(()=>recDock('')); await p.click('#vrec .vrh [data-r=pip]'); await p.waitForTimeout(300);
  const r=await (await p.$('#vrec .vrrs')).boundingBox(); await p.mouse.move(r.x+5,r.y+20); await p.mouse.down(); await p.mouse.move(r.x+90,r.y+20,{steps:5}); await p.mouse.up();
  console.log('image seule', await p.evaluate(()=>JSON.stringify({pip:$('#vrec').classList.contains('pip'),w:$('#vrec').offsetWidth,h:$('#vrec').offsetHeight})));
  await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_pip.png'});}
await p.evaluate(()=>sLockSet(true));
if(tag==='Galaxy')await p.click('#vrec .vrpgo'); else await p.click('#vrecGo'); await p.waitForTimeout(2200); if(tag==='Galaxy'){await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_piprec.png'}); await p.evaluate(()=>recPip(false));}
await p.evaluate(()=>{sLockSet(false); vNext&&vNext();}).catch(()=>{}); await p.evaluate(()=>{if(V.i===0){V.i=1; vRender();}}); await p.waitForTimeout(2200);
console.log('rec', await p.evaluate(()=>JSON.stringify({on:!!REC.mr,t:$('#vrecT').textContent,marks:REC.marks})));
await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_rec.png'});
await p.click('#vrecGo'); await p.waitForTimeout(1500);
const n=await p.evaluate(()=>REC.last); console.log('prise', n, await p.evaluate(n=>JSON.stringify(S.vidMeta[n]),n));
await p.click('#vrecLast [data-r=edit]'); await p.waitForTimeout(1500);
console.log('éditeur', await p.evaluate(()=>JSON.stringify({open:!$('#vedit').hidden,dur:VE.dur,cv:[VE.cv.width,VE.cv.height],segs:VE.segs.length})));
await p.screenshot({path:"shots/t81_dbg.png"}); await p.click('#vidEd summary:has-text("Flou")'); await p.click('#vidEd [data-e=zone]'); await p.click('#vidEd summary:has-text("Texte")'); await p.click('#vidEd [data-e=text]'); await p.click('#veSong');
await p.click('#vidEd [data-e=fmt][data-v="9:16"]'); await p.click('#vidEd [data-e=fit][data-v="fit"]'); console.log('fmt', await p.evaluate(()=>VE.cv.width+'x'+VE.cv.height));
await p.click('#vidEd summary:has-text("Couper")'); await p.click('#vidEd [data-e=song][data-i="1"]').catch(e=>console.log('song?',e.message.slice(0,60))); await p.waitForTimeout(600);
await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_ed.png'});
await p.evaluate(()=>{window._saved=null; window.saveBlob=async(n,bl)=>{window._saved={n,size:bl.size,type:bl.type};};});
await p.click('#vidEd [data-e=save]'); await p.waitForTimeout(500); await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_busy.png'});
for(let i=0;i<30&&!(await p.evaluate(()=>window._saved));i++)await p.waitForTimeout(500);
console.log('export', await p.evaluate(()=>JSON.stringify(window._saved)), await p.evaluate(()=>Object.keys(REC.mem).length));
console.log('taille sortie', await p.evaluate(async()=>{const n=VE.out&&VE.out.n, o=REC.mem[n]; const v=document.createElement('video'); v.src=o.url; await new Promise(r=>v.onloadedmetadata=r); return v.videoWidth+'x'+v.videoHeight;}));
await p.click('#vidEd [data-e=back]'); await p.waitForTimeout(300); await p.click('#vrec [data-r=list]'); await p.waitForTimeout(300);
await p.screenshot({path:__dirname+'/shots/t81_'+tag+'_list.png'});
console.log('liste', await p.evaluate(()=>$('#vlistV').querySelectorAll('.vlit').length));
await ctx.close();}
console.log('erreurs:',errs); await b.close();})();
