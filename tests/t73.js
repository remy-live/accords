const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
const dev=process.argv[2]||'Galaxy Tab S4 landscape', tag=process.argv[3]||'tab';
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices[dev],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto(APPURL); await p.waitForTimeout(1500);
await p.evaluate(()=>{const T=[['Milord','Édith Piaf','[Verse]\nC  Am  D7  G7\nAllez venez, Milord\n'],['Franz ferdinand - Take me out','','[Verse]\nE         Am   D\nSo if you\'re lonely\n     G    Bm     Em\nYou know I\'m here waiting for you\n     Am       D\nI\'m just a crosshair\n'],['Édith Piaf - La vie en rose','','Ab\nQuand il me prend\n'],['Rémy - Tatouée','','Am\nSur sa peau\n'],['Brel - Amsterdam','','Am\nDans le port\n'],['Barbara - Göttingen','','Am\nBien sûr\n']];
  T.forEach(([q,a,tx])=>{const s=newSongObj(a?a+' - '+q:q); s.text=tx; S.songs.push(s);}); S.libView='compact'; save(); showTab('lib'); renderAll();});
await p.waitForTimeout(500);
await p.click('#songs .lci:nth-child(2) .lcn'); await p.waitForTimeout(400);
await p.screenshot({path:`${SHOTS}/lib-${tag}.png`});
// colonnes
await p.click('#libCols').catch(e=>console.log('libCols?',e.message.slice(0,80))); await p.waitForTimeout(200); console.log('cols', await p.evaluate(()=>S.libCols+' '+getComputedStyle($('#songs .lcomp')).gridTemplateColumns));
// appui long → sélection
const it=(await p.$$('#songs .lci'))[3]; await it.scrollIntoViewIfNeeded(); const bb=await it.boundingBox(); await p.mouse.move(bb.x+30,bb.y+bb.height/2); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(300);
console.log('sélection', await p.evaluate(()=>selMode+' '+SEL.size+' barre '+!$('#selBar').hidden+' LP '+(Date.now()-LP_SUPPRESS)+' bac '+JSON.stringify({on:BAC.on,down:BAC.down})));
await p.waitForTimeout(700); await (await p.$$('#songs .lci .lcn'))[4].click(); await p.waitForTimeout(200); console.log('après 2e toucher', await p.evaluate(()=>SEL.size));
await p.screenshot({path:`${SHOTS}/lib-${tag}-sel.png`});
await p.click('#selPlay'); await p.waitForTimeout(500); console.log('scène ouverte avec', await p.evaluate(()=>!$('#viewer').hidden&&V.list.length));
console.log('erreurs:',errs); await b.close();})();
