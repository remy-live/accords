const APPFILE=require('path').resolve(__dirname,'../app.html'), APPURL='file://'+APPFILE, SHOTS=require('path').resolve(__dirname,'shots'); require('fs').mkdirSync(SHOTS,{recursive:true});
const {chromium,devices}=require('playwright');
const F=APPFILE;
(async()=>{const b=await chromium.launch(); const errs=[];
const ctx=await b.newContext({...devices['Galaxy Tab S4 landscape'],locale:'fr-FR'}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+F); await p.waitForTimeout(1500);
await p.evaluate(()=>{const s=newSongObj('Milord'); s.text='[Chorus]\nG C G Em\nla la\n'; s.bgrid={per:4,meter:4,secs:[{n:'Chorus',bars:[['G'],['C'],['G'],['Em'],['A7'],['D7','G'],['G'],['']]}],form:[0]}; s.bgMode='lock'; S.songs.push(s); window._s=s; save(); openBG(entryOf(s),0,0);});
await p.waitForTimeout(700);
const cdp=await ctx.newCDPSession(p); const tp=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
console.log('mode:',await p.evaluate(()=>bgIn().mode));
for(const [lab,bi,fx] of [['accord',1,.5],['case vide',7,.5],['case double (2e)',5,.8]]){
  const bb=await (await p.$(`#bgMain .bgc[data-si="0"][data-bi="${bi}"]`)).boundingBox(); const x=bb.x+bb.width*fx, y=bb.y+bb.height*(fx>.6?.75:.5);
  await tp('touchStart',x,y); await p.waitForTimeout(1100);
  console.log(lab,'roue:',await p.evaluate(()=>!!document.querySelector('#cwheel')), await p.evaluate(()=>[...document.querySelectorAll('#cwheel .cwchip')].map(c=>c.textContent).join(' ')));
  await p.screenshot({path:`${SHOTS}/bg-lp-${bi}.png`}); await tp('touchEnd'); await p.waitForTimeout(400);}
console.log('erreurs:',errs); await b.close();})();
