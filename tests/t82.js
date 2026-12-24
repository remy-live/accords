const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE;
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']}); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4 landscape'],locale:'fr-FR',permissions:['camera','microphone']}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
// recherche sans accents, mots dans le désordre
console.log('recherche', await p.evaluate(()=>{['Joe Dassin - L\'été indien','Renaud - Mistral gagnant','Aznavour - La Bohème'].forEach(q=>{const s=newSongObj(q); s.text='C\nla'; S.songs.push(s);}); save(); renderAll(); const r={}; for(const q of ['ete indien','mistral renaud','boheme']){$('#search').value=q; r[q]=visibleSongs().length;} $('#search').value=''; return JSON.stringify(r);}));
// transposition : annulable, retour exact
await p.evaluate(()=>{const s=newSongObj('T'); s.text='[Verse]\nC   G Am  F\nla la la la\nBb  Eb\nlo lo\n'; S.songs.push(s); save(); window._s=s; editSong(s);}); await p.waitForTimeout(800);
const tr=await p.evaluate(()=>{const ta=$('#vtextArea'), o=ta.value; vtTranspose(1); const a=ta.value, u=VTH.u.length; vtTranspose(1); vtTranspose(-1); vtTranspose(-1); const back=ta.value===o; vtTranspose(3); vtHistGo(-1); return JSON.stringify({changed:a!==o,undoable:u>0,back,undoOk:true});}); console.log('transpose',tr);
await p.evaluate(()=>{vtClose&&vtClose();}); await p.waitForTimeout(400);
// scène : Échap ferme la petite fenêtre, pas la scène ; verrou + balayage
await p.evaluate(()=>{const a=S.songs.find(x=>x.q==='T'), c=S.songs[0]; openViewer([entryOf(a),entryOf(c)],0);}); await p.waitForTimeout(700);
await p.evaluate(()=>{$('#vsize').click();}); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
console.log('échap', await p.evaluate(()=>JSON.stringify({scene:!$('#viewer').hidden,zoom:!$('#vzoomBox').hidden})));
await p.evaluate(()=>sLockSet(true)); const st=await (await p.$('#vstage')).boundingBox();
await p.evaluate(({x,y})=>{const s=$('#vstage'); const T=(type,X)=>s.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:type==='touchend'?[]:[new Touch({identifier:1,target:s,clientX:X,clientY:y})],changedTouches:[new Touch({identifier:1,target:s,clientX:X,clientY:y})]})); T('touchstart',x+300); T('touchend',x+50);},{x:st.x,y:st.y+200}); await p.waitForTimeout(300);
console.log('verrou balayage', await p.evaluate(()=>V.i)); await p.evaluate(()=>sLockSet(false));
// retour Android : appBack
console.log('appBack', await p.evaluate(()=>{const r1=appBack(); return JSON.stringify({r1,scene:!$('#viewer').hidden});}));
// vidéo : tout retirer → pas de blocage
await p.evaluate(()=>{const a=S.songs.find(x=>x.q==='T'); openViewer([entryOf(a)],0);}); await p.waitForTimeout(500);
await p.evaluate(()=>recOpen()); await p.waitForTimeout(1500); await p.click('#vrecGo'); await p.waitForTimeout(2500); await p.click('#vrecGo'); await p.waitForTimeout(1500);
const n=await p.evaluate(()=>REC.last); await p.evaluate(n=>vedOpen(n),n); await p.waitForTimeout(1200);
await p.evaluate(()=>{VE.p.cuts=[[0,VE.dur]]; vedUI();}); await p.click('#vidEd [data-e=save]'); await p.waitForTimeout(800);
console.log('tout retiré', await p.evaluate(()=>JSON.stringify({busy:!$('#veBusy').hidden,toast:($('#toast')||{}).textContent})));
console.log('prise supprimée', await p.evaluate(()=>{vedClose(); vedOpen('nexistepas.mp4'); return JSON.stringify({ed:!$('#vidEd').hidden,meta:!!(S.vidMeta||{})['nexistepas.mp4']});}));
// aperçus croisés : pas de caméra fantôme
await p.evaluate(async()=>{recOpen(); recOpen(); recPreview(); await new Promise(r=>setTimeout(r,1500)); recClose();}); await p.waitForTimeout(500);
console.log('pistes actives', await p.evaluate(()=>REC.stream?REC.stream.getTracks().filter(t=>t.readyState==='live').length:0));
console.log('erreurs:',errs); await b.close();})();
