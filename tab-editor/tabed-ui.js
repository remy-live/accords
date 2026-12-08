/* ===== Éditeur de tablature — interface =====
   TabEditor.open({ lines|text|doc, title, chords:[…], capo, shape:fn(name)->frets, onSave(res), onClose() })
   res = { lines:[ligne d'accords?, cordes…], title, capo, tun } */
(function(G){
'use strict';
const T=G.TabCore;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const NS='http://www.w3.org/2000/svg';

/* ---------- styles ---------- */
const CSS=`
#tabed{--bg:#0e0e10;--s1:#141417;--s2:#1a1a1e;--s3:#222227;--ln:#2e2e35;--tx:#ececf0;--mu:#9b9ba6;--fa:#6b6b75;--ac:#fb923c;--acr:251,146,60;--te:#2dd4bf;--sk:#7dd3fc;--vi:#c4b5fd;--li:#bef264;--rd:#fca5a5;--pk:#f9a8d4;--yl:#fde68a;--st:#55555f;
  position:fixed;inset:0;z-index:2147480000;background:var(--bg);color:var(--tx);font:14px/1.35 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent}
#tabed[hidden],#tabed [hidden]{display:none!important}
#tabed *{box-sizing:border-box}
:where(#tabed) button{font:inherit;color:inherit;background:var(--s3);border:1px solid var(--ln);border-radius:10px;cursor:pointer;min-height:36px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;user-select:none;-webkit-user-select:none}
:where(#tabed) button:hover{border-color:#44444d}
:where(#tabed) button:active{transform:translateY(1px)}
:where(#tabed) button[aria-pressed=true]{background:var(--ac);color:#111;border-color:var(--ac)}
:where(#tabed) button:disabled{opacity:.35;pointer-events:none}
:where(#tabed) input,:where(#tabed) textarea,:where(#tabed) select{font:inherit;color:var(--tx);background:var(--s2);border:1px solid var(--ln);border-radius:10px;padding:0 10px;min-height:36px}
:where(#tabed) .ic{width:36px;padding:0}
/* en-tête */
.te-hd{display:flex;align-items:center;gap:8px;padding:8px 12px;padding-top:max(8px,env(safe-area-inset-top));background:var(--s1);border-bottom:1px solid #26262b;flex:none}
.te-ttl{display:flex;flex-direction:column;min-width:0;flex:1 1 auto}
.te-ttl small{font:800 10.5px system-ui;letter-spacing:.12em;color:var(--te)}
.te-ttl input{background:transparent;border-color:transparent;font-weight:700;font-size:16px;padding:0 6px;margin-left:-6px;min-height:30px;width:100%;max-width:420px}
.te-ttl input:focus{background:var(--s2);border-color:var(--ln)}
.te-tun{flex-direction:column;align-items:flex-start!important;gap:0!important;line-height:1.1;padding:2px 12px!important}
.te-tun b{font-size:12.5px}.te-tun i{font:600 11px ui-monospace,Menlo,monospace;color:var(--te);font-style:normal}
.te-seg{display:inline-flex;align-items:center;border:1px solid var(--ln);border-radius:10px;overflow:hidden;flex:none}
.te-seg button{border:0!important;border-radius:0!important;background:transparent!important;min-height:34px}
.te-seg button[aria-pressed=true]{background:var(--ac)!important;color:#111}
.te-zoom b{min-width:46px;text-align:center;font-size:12px;color:var(--mu);font-weight:600}
.te-ok{background:var(--ac)!important;color:#111!important;border-color:var(--ac)!important;font-weight:800}
/* corps */
.te-body{flex:1;min-height:0;display:flex}
.te-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;position:relative}
.te-staff{flex:1;overflow:auto;padding:14px 12px 40px;touch-action:pan-x pan-y;outline:none;position:relative}
.te-staff svg{display:block;overflow:visible;user-select:none;-webkit-user-select:none}
.te-ascii{flex:1;display:flex;flex-direction:column;gap:8px;padding:12px}
.te-ascii textarea{flex:1;min-height:200px;font:15px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:12px;white-space:pre;resize:none}
.te-ascii .te-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--mu);font-size:13px}
.te-status{flex:none;display:flex;gap:14px;align-items:center;padding:6px 14px;border-top:1px solid #1f1f24;color:var(--mu);font-size:12.5px;min-height:32px;overflow:hidden;white-space:nowrap}
.te-status b{color:var(--tx);font-weight:600}
.te-status .k{border:1px solid var(--ln);border-radius:5px;padding:0 5px;font:600 11px ui-monospace,monospace;color:var(--tx)}
/* barre de sélection */
.te-selbar{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:4px;padding:5px;border-radius:14px;background:#28282e;border:1px solid #3a3a42;box-shadow:0 12px 30px rgba(0,0,0,.5);max-width:calc(100% - 16px);overflow-x:auto;scrollbar-width:none}
.te-selbar[hidden]{display:none}
.te-selbar span{font:700 11.5px system-ui;color:var(--ac);padding:0 6px;white-space:nowrap}
.te-selbar button{min-height:34px;padding:0 10px;font-size:13px}
/* panneau */
.te-dock{flex:none;width:332px;border-left:1px solid #26262b;background:var(--s1);overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:14px}
.te-sec{display:flex;flex-direction:column;gap:7px}
.te-lab{font:800 10.5px system-ui;letter-spacing:.11em;text-transform:uppercase;color:var(--mu);display:flex;align-items:center;gap:8px}
.te-lab:after{content:'';flex:1;height:1px;background:#26262b}
.te-keys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.te-keys .te-k0{grid-column:1/4}
.te-keys button{min-height:48px;font:700 20px system-ui;font-variant-numeric:tabular-nums}
.te-keys .te-k2{font-size:15px;color:var(--mu)}
.te-arrows{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.te-arrows button{min-height:44px;font-size:18px}
.te-fx{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.te-fx button{min-height:50px;flex-direction:column;gap:1px;padding:0 2px;color:var(--fxc);background:color-mix(in srgb,var(--fxc) 9%,var(--s3));border-color:color-mix(in srgb,var(--fxc) 28%,var(--ln))}
.te-fx button small{font:700 9px system-ui;letter-spacing:-.2px;color:var(--fxc);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.te-fx button[aria-pressed=true]{background:var(--fxc);color:#111;border-color:var(--fxc)}
.te-fx button[aria-pressed=true] small{color:#111}
.te-fx .te-ti{display:flex;align-items:center;justify-content:center;height:22px;max-width:100%;overflow:hidden;white-space:nowrap}
.te-bpop .te-fx button{min-height:54px;padding:3px 2px}
.te-bpop .te-fx button small{white-space:normal;line-height:1.05;text-align:center;font-size:9.5px;overflow:visible}
.te-bpop{width:min(360px,calc(100vw - 16px));max-height:calc(100vh - 24px);overflow:auto}
.te-fx1{grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
.te-fx1 button{min-height:48px;padding:0}
.te-fx1 .nm{display:none}.te-fx1 .ky{font:800 10px ui-monospace,monospace!important;opacity:.85}
.te-kl{display:grid;grid-template-columns:150px 1fr;gap:5px 10px;align-items:center;font-size:13px;margin:4px 0 10px}
.te-kl i{font-style:normal;color:var(--mu);font-size:11px;margin:0 2px}
.te-kl .k{border:1px solid var(--ln);border-radius:5px;padding:0 5px;font:600 11.5px ui-monospace,monospace;color:var(--tx);white-space:nowrap}
.te-keysg{display:grid;grid-template-columns:1fr 1fr;gap:0 22px}
.te-dlg-wide{width:min(760px,calc(100vw - 24px))!important}
.te-status button.te-help{min-height:22px;padding:0 8px;font-size:12px;margin-left:4px}
.te-dur{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
.te-dur button{min-height:42px;padding:0}
.te-rhb b{color:var(--tx)}
.te-qn{vertical-align:-2px}
#tabed input[type=range]{accent-color:var(--ac)}
.te-ins{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.te-ins button{min-height:40px;justify-content:flex-start;font-size:13.5px}
.te-ins button b{width:20px;text-align:center;color:var(--ac)}
.te-mode{display:flex;border:1px solid var(--ln);border-radius:10px;overflow:hidden}
.te-mode button{flex:1;border:0!important;border-radius:0!important;background:transparent!important;font-size:12.5px;min-height:34px;padding:0 4px}
.te-mode button[aria-pressed=true]{background:var(--ac)!important;color:#111}
.te-fret svg{display:block;width:100%;cursor:pointer;touch-action:manipulation}
.te-fretbar{display:flex;gap:6px;align-items:center}
.te-fretbar button{min-height:30px;font-size:12px;padding:0 10px}
.te-fretbar span{flex:1;color:var(--mu);font-size:12px}
/* popovers / dialogues */
.te-pop{position:fixed;z-index:2147480010;background:#1d1d22;border:1px solid #3a3a42;border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.55);padding:10px;display:flex;flex-direction:column;gap:8px;max-width:min(360px,calc(100vw - 16px))}
.te-pop .te-lab{font-size:10px}
.te-pop .te-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.te-pop .te-grid button{min-height:40px;font-size:13px;padding:0 6px}
.te-pop .te-mk button{font-family:Georgia,'Times New Roman',serif;font-style:italic;color:var(--vi)}
.te-back{position:fixed;inset:0;z-index:2147480005;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:12px}
.te-dlg{background:var(--s1);border:1px solid #33333a;border-radius:18px;width:min(560px,100%);max-height:calc(100dvh - 24px);overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 24px 60px rgba(0,0,0,.6)}
.te-dlg h3{margin:0;font-size:18px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.te-chips{display:flex;flex-wrap:wrap;gap:6px}
.te-trk{flex:none;display:flex;gap:6px;align-items:center;padding:6px 12px;border-bottom:1px solid #1f1f24;overflow-x:auto;scrollbar-width:none}
.te-trk::-webkit-scrollbar{display:none}
.te-trk .te-seg button{min-height:30px;font-size:12.5px;padding:0 10px}
.te-chip{flex:none;height:32px;min-height:32px!important;border-radius:16px!important;padding:0 12px!important;display:inline-flex!important;gap:6px;align-items:center!important;justify-content:center;font-size:13px;line-height:1!important}
.te-chip b,.te-chip i,.te-chip span{display:block;line-height:1}
.te-trk .te-seg button{height:32px;line-height:1}
.te-chip b{font-weight:800}.te-chip i{font:600 10.5px ui-monospace,monospace;font-style:normal;opacity:.6}
.te-chip[aria-pressed=true]{border-color:var(--ac)!important;background:color-mix(in srgb,var(--ac) 16%,var(--s2))!important;color:var(--tx)}
.te-add{color:var(--mu)!important;border-style:dashed!important}
.te-zoom2{display:none!important}
#tabed.te-dockmin .te-dock{display:none}
@media (max-width:900px),(orientation:portrait) and (max-width:1100px){
  #tabed.te-dockmin .te-dock{display:block;max-height:none;padding:6px 8px}
  #tabed.te-dockmin .te-dock .te-sec:not(.te-pad){display:none}
  #tabed.te-dockmin .te-keys{grid-template-columns:repeat(13,minmax(0,1fr))!important;gap:3px}
  #tabed.te-dockmin .te-keys button{min-height:38px!important;font-size:16px!important;grid-column:auto!important}
}
.te-tour{position:fixed;z-index:2147480020;max-width:290px;background:#2a2116;border:1px solid var(--ac);border-radius:14px;padding:12px 14px;box-shadow:0 16px 40px rgba(0,0,0,.6);font-size:13.5px;line-height:1.4}
.te-tour b{color:var(--ac)}.te-tour .te-tnav{display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px}
.te-tour .te-tnav span{color:var(--mu);font-size:12px}.te-tour button{min-height:30px;padding:0 12px}
.te-mgrid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;max-height:220px;overflow:auto;max-width:330px}
.te-mcell{min-height:30px!important;padding:0!important;font:600 12px ui-monospace,monospace!important;position:relative}
.te-mcell i{position:absolute;top:3px;right:3px;width:6px;height:6px;border-radius:50%;background:#fb923c}
.te-mcell s{position:absolute;left:30%;right:30%;bottom:5px;height:2px;background:#6b6b75}
.te-pmx{display:none!important}
#tabed.te-pmode .te-dock,#tabed.te-pmode .te-trk,#tabed.te-pmode .te-status,#tabed.te-pmode .te-hd>*:not(.te-ttl):not(.te-seg):not(.te-pmx){display:none!important}
#tabed.te-pmode .te-hd .te-zoom,#tabed.te-pmode .te-hd .te-hide-s:not(.te-zoom){display:none!important}
#tabed.te-pmode .te-pmx{display:inline-flex!important;margin-left:auto}
#tabed.te-pmode .te-ttl input{pointer-events:none}
.te-labx{display:flex;align-items:center;justify-content:space-between}
.te-snd{min-height:22px!important;padding:0 6px!important;font-size:12px!important;border:0!important;background:transparent!important;opacity:.85}
.te-fix{cursor:pointer}.te-fix:hover{text-decoration:underline}
.te-autob{display:inline-flex!important;align-items:center;gap:7px;min-height:24px!important;padding:0 9px 0 5px!important;font-size:12px!important;border-radius:12px!important}
.te-autob i{width:26px;height:15px;border-radius:8px;background:#3a3a42;position:relative;flex:none}
.te-autob i::after{content:'';position:absolute;left:2px;top:2px;width:11px;height:11px;border-radius:50%;background:#9b9ba6;transition:left .15s}
.te-autob[aria-pressed=true] i{background:var(--ac)}.te-autob[aria-pressed=true] i::after{left:13px;background:#fff}
.te-bgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.te-bgrid button{display:flex!important;flex-direction:column;align-items:flex-start!important;text-align:left;padding:8px 10px!important;gap:2px;min-height:54px}
.te-bgrid small{font-size:11.5px;font-weight:500;opacity:.7;line-height:1.25;white-space:normal}
.te-bgrid button{white-space:normal;min-width:0}
@media (max-width:560px){.te-bgrid{grid-template-columns:1fr}}
#tabed .te-printhead{display:none}
#tabed.te-printing .te-staff{flex:none;width:var(--te-pw,1000px);overflow:visible}
#tabed .te-preview{position:absolute;inset:0;z-index:40;background:#1a1a1f;display:flex;flex-direction:column}
#tabed .te-preview[hidden]{display:none!important}
.te-pvbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;border-bottom:1px solid #2a2a30;background:#141417}
.te-pvbar>b{font-size:15px}.te-pvn{color:var(--mu);font-size:12.5px}.te-pvv{font:600 12.5px system-ui;min-width:90px;text-align:center}
.te-pages{flex:1;overflow:auto;padding:24px 12px 60px;display:flex;flex-direction:column;align-items:center;gap:22px}
.te-a4{width:min(760px,94%);aspect-ratio:210/297;background:#fff;color:#111;box-shadow:0 10px 30px rgba(0,0,0,.5);box-sizing:border-box;flex:none}
.te-a4in{height:100%;display:flex;flex-direction:column;position:relative}
.te-a4h{display:flex;flex-direction:column;gap:2px;margin-bottom:2.2%;border-bottom:1.5px solid #222;padding-bottom:1.2%}
.te-a4h b{font:800 clamp(14px,2.6vw,24px) system-ui;color:#111}.te-a4h span{font:500 clamp(9px,1.25vw,12px) system-ui;color:#555}
.te-a4s{flex:1;overflow:hidden}.te-a4s svg{display:block;filter:invert(1) hue-rotate(180deg)}
.te-a4f{font:500 clamp(8px,1.05vw,10px) system-ui;color:#888;text-align:right;margin-top:auto}
.te-toc{display:flex;flex-direction:column;gap:.5em;font:clamp(9px,1.45vw,14px)/1.3 system-ui;color:#111;margin-top:1em}.te-toc div{display:flex;align-items:baseline;gap:.5em}.te-toc span{color:#888;width:1.8em;text-align:right}.te-toc small{color:#666}.te-toc i{flex:1;border-bottom:1px dotted #aaa;margin:0 .3em}.te-toc em{font-style:normal;font-weight:700}
.te-pvopt{flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px}.te-pvopt button{min-height:32px;font-size:12.5px;padding:0 10px}
.te-cov{color:#111;font:clamp(8px,1.3vw,12.5px)/1.4 system-ui;display:flex;flex-direction:column;gap:.3em;overflow:hidden}
.te-cov h2{font:800 1.25em system-ui;margin:1em 0 .25em;color:#c2410c;letter-spacing:.02em;text-transform:uppercase}
.te-cov ul{margin:0;padding-left:1.2em}.te-plan{display:flex;flex-wrap:wrap;gap:.3em .5em;align-items:baseline}.te-plan span{font-weight:700;background:#ccfbf1;color:#115e59;border-radius:.4em;padding:.1em .5em}.te-plan small{font-weight:500;color:#555}.te-plan i{color:#999;font-style:normal}
.te-cg{display:flex;gap:.6em;align-items:stretch;margin:.25em 0}.te-cgn{width:6.5em;flex:none;font-weight:800;color:#115e59;padding-top:.35em}
.te-cgb{flex:1;display:grid;grid-template-columns:repeat(4,1fr);border-left:2px solid #222}.te-cgb span{border-right:1.5px solid #222;border-bottom:1px solid #ddd;padding:.35em .5em;font-weight:700;font-size:1.1em;position:relative;min-height:1.6em}
.te-cgb span.rs{border-left:4px double #222}.te-cgb span.re{border-right:4px double #222}.te-cgb i{color:#999;font-style:normal;font-weight:400}.te-cgb em{position:absolute;right:.3em;top:-.1em;font:italic 700 .75em Georgia,serif;color:#6d28d9}
.te-dg{display:flex;flex-wrap:wrap;gap:.4em}.te-dg figure{margin:0;text-align:center;width:6.2em}.te-dg figcaption{font-weight:800;font-size:1.1em}.te-dg svg{width:100%;height:auto;filter:invert(1) hue-rotate(180deg)}
@media print{
  @page{size:A4;margin:0}
  #tabed.te-pvprint .te-hd,#tabed.te-pvprint .te-body,#tabed.te-pvprint .te-pvbar{display:none!important}
  #tabed.te-pvprint .te-preview{position:static!important;background:#fff!important;display:block!important}
  #tabed.te-pvprint .te-pages{display:block!important;padding:0!important;overflow:visible!important}
  #tabed.te-pvprint .te-a4{width:210mm!important;height:297mm!important;aspect-ratio:auto!important;box-shadow:none!important;break-after:page;page-break-after:always}
  #tabed.te-pvprint .te-a4:last-child{break-after:auto;page-break-after:auto}
  #tabed.te-pvprint .te-a4h b{font-size:20pt}#tabed.te-pvprint .te-a4h span{font-size:10pt}#tabed.te-pvprint .te-a4f{font-size:8pt}
  body>*:not(#tabed){display:none!important}
  html,body{background:#fff!important;height:auto!important;overflow:visible!important}
  #tabed{position:static!important;inset:auto!important;height:auto!important;background:#fff!important;color:#111!important;display:block!important}
  #tabed .te-hd,#tabed .te-dock,#tabed .te-trk,#tabed .te-status,#tabed .te-selbar,#tabed .te-pop,#tabed .te-toast,#tabed .te-micbar,#tabed .te-ascii{display:none!important}
  #tabed .te-body,#tabed .te-main{display:block!important;height:auto!important}
  #tabed .te-staff{overflow:visible!important;height:auto!important;padding:0!important;width:100%!important}
  #tabed .te-staff svg{width:100%!important;height:auto!important;filter:invert(1) hue-rotate(180deg)}
  #tabed .te-printhead{display:block!important;font:700 20px system-ui;margin:0 0 10px;color:#111}
}
.te-micbar{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:4;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;border-radius:14px;background:#2a1517;border:1px solid #7f1d1d;box-shadow:0 12px 30px rgba(0,0,0,.5);font-size:13px;white-space:nowrap}
.te-micb{border-color:#7f1d1d!important;color:#fecaca!important}
#tabed.te-pmode .te-micb{display:none!important}
.te-beats{display:inline-flex;gap:5px}.te-beats i{font:800 17px ui-monospace,monospace;font-style:normal;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#3f1d1f;color:#fca5a5;transition:transform .08s}
.te-beats i.past{background:#5a2328}.te-beats i.on{background:#ef4444;color:#fff;transform:scale(1.18)}
.te-micbar.te-count .te-beats i.on{background:#fbbf24;color:#111}.te-mst{min-width:92px;font-weight:700}
.te-mmode button{min-height:28px!important;padding:0 8px!important;font-size:12px!important}
.te-micbar.te-flash{background:#4a1d20;border-color:#ef4444}
.te-micbar b{font:800 18px ui-monospace,monospace;min-width:44px;text-align:center;color:#fca5a5}
.te-rec{width:10px;height:10px;border-radius:50%;background:#ef4444;animation:te-blink 1s infinite}
@keyframes te-blink{50%{opacity:.25}}
.te-lvl{width:70px;height:6px;border-radius:3px;background:#3f1d1f;overflow:hidden}.te-lvl i{display:block;height:100%;width:0;background:#f87171}
.te-mic{grid-column:span 2}
.te-zoom2 b{font:600 11.5px ui-monospace,monospace;min-width:38px;text-align:center}.te-zoom2 button{padding:0 9px!important}
.te-chips button{min-height:32px;border-radius:16px;font-weight:700;font-size:13px}
.te-chips button i{font:600 11px ui-monospace,monospace;font-style:normal;opacity:.65}
.te-str{display:grid;grid-template-columns:22px 36px auto 36px 1fr;gap:6px;align-items:center}
.te-nsel{display:inline-flex;gap:4px}.te-nsel select{font:800 15px ui-monospace,monospace;color:var(--te);background:var(--s2);border:1px solid var(--ln);border-radius:8px;padding:4px 4px;min-height:34px}
.te-xs{min-height:24px!important;width:24px!important;padding:0!important;font-size:11px!important;opacity:.6;margin-left:4px}
.te-pgrp{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px}.te-pgrp>span{width:100%;font-size:11.5px;color:var(--mu);font-weight:700}
.te-pgrp button i{font:600 10px ui-monospace,monospace;font-style:normal;opacity:.55}
.te-str b{font:800 17px ui-monospace,monospace;text-align:center;color:var(--te)}
.te-str span{color:var(--mu);font-size:12px}
.te-dlg .te-mode button{min-width:0;padding:0 4px;font-size:12.5px;white-space:normal;line-height:1.1}
.te-step{display:flex;align-items:center;gap:8px}.te-step b{min-width:34px;text-align:center;font-size:20px}
.te-diag{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.te-diag svg{flex:none}
.te-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147480020;background:#2a2a30;border:1px solid #3a3a42;color:var(--tx);padding:9px 16px;border-radius:12px;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.5);pointer-events:none}
/* tablette et petit écran : en-tête sans débordement */
@media (max-width:1300px){
  .te-hd{gap:6px;padding:6px 10px}
  .te-hd button{padding:0 11px}
  .te-ttl small{display:none}
  .te-ttl{min-width:120px}
  .te-hd .te-zoom,.te-hd [data-redo]{display:none}
  .te-micb .te-hide-s{display:none}
  .te-zoom2{display:inline-flex!important}
  .te-dock{width:290px;padding:10px;gap:12px}
}
@media (pointer:coarse){
  .te-kbh{display:none}
  .te-trk{flex-wrap:wrap;overflow-x:visible}
  .te-trk>span[style*="flex:1"]{display:none}
}
/* téléphone / tablette portrait : panneau en bas */
@media (max-width:900px),(orientation:portrait) and (max-width:1100px){
  .te-body{flex-direction:column}
  .te-dock{width:auto;border-left:0;border-top:1px solid #26262b;max-height:42dvh;padding:8px 10px;gap:8px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-content:start}
  .te-dock .te-lab{display:none}
  .te-dock .te-sec.te-wide{grid-column:1/-1}
  .te-keys button{min-height:40px;font-size:18px}
  .te-arrows button{min-height:40px}
  .te-fx{grid-template-columns:repeat(8,minmax(0,1fr))}
  .te-fx button{min-height:42px}.te-fx button small{font-size:8.5px}
  .te-fx1 .nm{display:inline}.te-fx1 .ky{display:none}
  .te-keysg{grid-template-columns:1fr}
  .te-mode button{flex:1 1 0;min-width:0;font-size:11.5px;padding:0 1px;overflow:hidden;letter-spacing:-.2px}
  .te-dur button{min-height:38px}
  .te-ins{grid-template-columns:repeat(3,minmax(0,1fr))}.te-ins button{min-height:36px;font-size:12px;padding:0 6px}
  .te-hd .te-hide-s{display:none}
  .te-status{display:none}
  .te-zoom2{display:inline-flex!important}
  .te-selbar{bottom:10px}
}
@media (max-width:900px){
  .te-hd{flex-wrap:wrap;gap:6px;padding:6px 8px}
  .te-hd>*{order:3}.te-hd>[data-close]{order:0}.te-ttl{order:1;flex:1 1 calc(100% - 150px)}.te-hd>.te-ok{order:2}
}
@media (max-width:560px){
  .te-hd button{min-height:32px;padding:0 10px;font-size:13px}.te-tun{padding:1px 10px!important}
  .te-ttl input{font-size:15px;min-height:28px}
  .te-fx button small{display:none}
}
`;

/* ---------- état ---------- */
let SONG=null, LASTN=null, D=null, O={}, C={i:0,s:0}, SEL=null, CLIP=null, H=[], F=[], typing=null, advT=null, root=null, LAY=null, play=null, dirty=false;
const PREF_KEY='tabEditor.prefs';
let P={step:'stay',zoom:1,input:'pad',ascii:false,hi:false,dur:{v:8}};
try{Object.assign(P,JSON.parse(localStorage.getItem(PREF_KEY)||'{}'));}catch(e){}
const savePrefs=()=>{try{localStorage.setItem(PREF_KEY,JSON.stringify(P));}catch(e){}};
const S=()=>D.tun.length;
const items=()=>D.items;

/* ---------- utilitaires du modèle ---------- */
function tail(){const it=items(); if(!it.length||!T.isBeat(it[it.length-1])||!T.isEmpty(it[it.length-1]))it.push(T.emptyBeat(S())); norm();}
const RH=()=>T.rhOn(D);
const isTail=i=>i===items().length-1&&T.isEmpty(items()[i]);
function norm(){ // mode mesuré : durées par défaut, barres recalculées ; le curseur reste sur le même temps
  if(!RH())return; const it=items(), obj=it[C.i], sobj=SEL?[it[SEL.a],it[SEL.b]]:null;
  const lt=it[it.length-1]; if(T.isBeat(lt)&&T.isEmpty(lt))lt.d=Object.assign({},P.dur);
  T.normBars(D,P.dur);
  const j=it.indexOf(obj); if(j>=0)C.i=j;
  if(sobj){const a=it.indexOf(sobj[0]), b=it.indexOf(sobj[1]); if(a>=0&&b>=0){SEL.a=a; SEL.b=b;}}}
function fixCursor(){const it=items(); if(!T.isBeat(it[C.i])){let j=T.nextBeatIdx(it,C.i); if(j<0)j=T.prevBeatIdx(it,C.i); if(j<0){tail(); j=it.length-1;} C.i=j;} C.s=clamp(C.s,0,S()-1);}
function snap(label){SONG.tracks.forEach(tr=>tr.items.forEach(x=>{if(x.pad)delete x.pad;})); H.push(JSON.stringify({S:SONG,C,L:label||'Modification',T:Date.now()})); if(H.length>300)H.shift(); F=[]; dirty=true; autoSave();}
function undo(silent){if(!H.length)return silent||toast('Rien à annuler'); const o=JSON.parse(H.pop()); F.push(JSON.stringify({S:SONG,C,L:o.L,T:o.T})); SONG=o.S; link(); C=o.C; SEL=null; typing=null; if(!silent){render(); autoSave();}}
function redo(){if(!F.length)return; const o=JSON.parse(F.pop()); H.push(JSON.stringify({S:SONG,C,L:o.L,T:o.T})); SONG=o.S; link(); C=o.C; SEL=null; typing=null; render(); autoSave();}
function histPop(btn){const R0=btn.getBoundingClientRect(); const L=H.slice(-25).map((s,k,arr)=>{const o=JSON.parse(s); return {n:arr.length-k,L:o.L,T:o.T};}).reverse();
  const ago=t0=>{if(!t0)return ''; const s=Math.round((Date.now()-t0)/1000); return s<60?s+' s':s<3600?Math.round(s/60)+' min':Math.round(s/3600)+' h';};
  const p=popAt(`<div class="te-lab">Annuler jusqu’à…</div><div class="te-grid" style="grid-template-columns:1fr;max-height:320px;overflow:auto">${L.map(x=>`<button data-hn="${x.n}" style="justify-content:space-between;display:flex"><span>↶ ${esc(x.L)}</span><small style="color:var(--mu)">${ago(x.T)}</small></button>`).join('')||'<span style="color:var(--mu);font-size:13px">Rien à annuler</span>'}</div>`,R0.left+R0.width/2,R0.bottom+4);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-hn]'); if(!b)return; e.stopPropagation(); closePop(); const n=+b.dataset.hn; for(let q=0;q<n;q++)undo(true); render(); autoSave(); toast(n+' modification'+(n>1?'s annulées':' annulée'));});}
/* ---------- sauvegarde automatique ---------- */
const AUTO_KEY=()=>'tabEditor.auto:'+(O.id||O.title||'sans-titre');
let autoT=null;
function autoSave(){clearTimeout(autoT); autoT=setTimeout(()=>{try{if(!SONG)return; localStorage.setItem(AUTO_KEY(),JSON.stringify({t:Date.now(),title:root?$('[data-title]',root).value:'',doc:cleanSong()}));}catch(e){}},600);}
function autoClear(){clearTimeout(autoT); try{localStorage.removeItem(AUTO_KEY());}catch(e){}}
function autoOffer(){let a=null; try{a=JSON.parse(localStorage.getItem(AUTO_KEY())||'null');}catch(e){} if(!a||!a.doc)return;
  if(JSON.stringify(a.doc)===JSON.stringify(cleanSong())){autoClear(); return;}
  const when=new Date(a.t), txt=when.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+' à '+when.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  const d=dlg(`<h3>Version non enregistrée <button class="ic" data-x>✕</button></h3><p style="margin:0">Cette tablature a été modifiée le ${txt} sans être enregistrée (fermeture de la page, appli quittée…).</p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button data-ign>Ignorer</button><button class="te-ok" data-rec>Reprendre cette version</button></div>`);
  d.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation();
    if(b.hasAttribute('data-rec')){closeDlg(); snap('Reprise de la version non enregistrée'); SONG=songOf(a.doc); link(); SONG.tracks.forEach(tr=>{if(tr!==D)ensureTail(tr);}); C={i:0,s:0}; tail(); if(a.title)$('[data-title]',root).value=a.title; render(); toast('Version reprise : pense à l’enregistrer (Terminé)',3000);}
    else if(b.hasAttribute('data-ign')||b.hasAttribute('data-x')){closeDlg(); autoClear();}});}
/* ---------- pistes ---------- */
function link(){SONG.tracks.forEach(t=>{t.rh=SONG.rh;}); SONG.ti=clamp(SONG.ti||0,0,SONG.tracks.length-1); D=SONG.tracks[SONG.ti];}
function songOf(doc){if(doc&&doc.tracks)return Object.assign({ti:0},doc); return {rh:doc.rh||null,ti:0,tracks:[{name:'',tun:doc.tun,capo:doc.capo||0,items:doc.items}]};}
function cleanSong(){const s=JSON.parse(JSON.stringify(SONG)); s.tracks.forEach(t=>{delete t.rh;}); delete s.ti; return s;}
const trName=k=>SONG.tracks[k].name||('Piste '+(k+1));
const allView=()=>P.view==='all'&&SONG&&SONG.tracks.length>1;
function ensureTail(tr){const it=tr.items, l=it[it.length-1]; if(!l||!T.isBeat(l)||!T.isEmpty(l))it.push(T.emptyBeat(tr.tun.length)); if(T.rhOn(tr)){const lt=it[it.length-1]; if(!lt.d)lt.d=Object.assign({},P.dur); T.normBars(tr,P.dur);}}
const CURS=new WeakMap();
function setTrack(k){if(k===SONG.ti||k<0||k>=SONG.tracks.length)return; CURS.set(D,Object.assign({},C)); SONG.ti=k; link(); const c=CURS.get(D); C=c?Object.assign({},c):{i:Math.max(0,T.nextBeatIdx(D.items,-1)),s:0}; SEL=null; typing=null; closePop(); tail(); fixCursor();}
const INSTR=[['Batterie','drum'],['Guitare','std'],['Basse','bass4'],['Basse 5 cordes','bass5'],['Guitare 7 cordes','std7'],['Ukulélé','uke'],['Banjo','banjo'],['Mandoline','mando'],['Violon','violon'],['Violoncelle','cello']];
function addTrack(kind,label){const pre=T.PRESETS.find(p=>p.id===kind)||T.PRESETS[0]; snap('Nouvelle piste');
  if(SONG.tracks.length===1&&!SONG.tracks[0].name)SONG.tracks[0].name='Guitare';
  const base=label||(INSTR.find(x=>x[1]===kind)||['Piste'])[0]; let nm=base, q=2; while(SONG.tracks.some(t=>t.name===nm))nm=base+' '+(q++);
  const tr={name:nm,named:1,tun:kind==='drum'?T.DRUM_TUN.slice():pre.m.slice(),capo:0,items:[]}; if(kind==='drum')tr.drum=1;
  SONG.tracks.push(tr); SONG.tracks.forEach(t=>{if(t.name)t.named=1;}); link(); setTrack(SONG.tracks.length-1); if(SONG.tracks.length===2)P.view='all'; savePrefs(); render(); toast('Piste « '+nm+' » ajoutée');}
function updTracks(){const bar=$('.te-trk',root); if(!bar)return; const n=SONG.tracks.length;
  bar.innerHTML=(n>1?`<div class="te-seg" role="group"><button data-view="all" aria-pressed="${P.view==='all'}" title="Toutes les pistes">Tout</button><button data-view="one" aria-pressed="${P.view!=='all'}" title="Seulement la piste choisie">Piste</button></div>`:'')
    +SONG.tracks.map((tr,k)=>`<button class="te-chip" data-trk="${k}" aria-pressed="${k===SONG.ti}" title="${k===SONG.ti?'Réglages de la piste':'Éditer cette piste'}"><b>${esc(trName(k))}</b><i>${tr.drum?'🥁':esc((T.presetOf(tr.tun)||{n:tr.tun.length+' cordes'}).n)}</i>${tr.mute?'<span>🔇</span>':''}</button>`).join('')
    +`<button class="te-chip te-add" data-addtrk title="Ajouter une piste">＋ Piste</button>`
    +`<button class="te-chip" data-secs title="Plan du morceau : sections et mesures"><b>▦</b><i>Plan</i></button><button class="te-chip" data-view-opt title="Options d’affichage"><b>👁</b><i>Affichage</i></button><button class="te-chip" data-playmode title="Mode jouer : la tab seule, en grand"><b>⛶</b><i>Jouer</i></button>`
    +`<span style="flex:1"></span><button class="te-chip" data-dockmin title="Agrandir la zone de tab (panneau de saisie réduit)"><b>${P.dockMin?'▴':'▾'}</b><i>Panneau</i></button><div class="te-seg" role="group" title="Affichage"><button data-flow="wrap" aria-pressed="${P.flow!=='scroll'}" title="Revenir à la ligne">↩ Lignes</button><button data-flow="scroll" aria-pressed="${P.flow==='scroll'}" title="Une seule ligne qui défile (parchemin)">⟷ Parchemin</button></div>`
    +`<div class="te-seg te-zoom2"><button data-z="-1" title="Dézoomer">−</button><b>${Math.round(P.zoom*100)}%</b><button data-z="1" title="Zoomer">＋</button></div>`;}
function addTrackPop(btn){const R0=btn.getBoundingClientRect();
  const p=popAt(`<div class="te-lab">Nouvelle piste</div><div class="te-grid" style="grid-template-columns:1fr 1fr">${INSTR.map(([l,id])=>`<button data-ni="${id}">${l}</button>`).join('')}<button data-ni="custom" style="grid-column:span 2">✎ Autre : cordes et accordage au choix…</button><button data-ni="genbass" style="grid-column:span 2">🎵 Ligne de basse depuis les accords…</button></div>`,R0.left+R0.width/2,R0.bottom+4);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-ni]'); if(!b)return; e.stopPropagation(); closePop(); const k=b.dataset.ni; if(k==='genbass')return bassDlg(); addTrack(k==='custom'?'std':k,k==='custom'?'Instrument':null); if(k==='custom')tuneDlg();});}
function trackDlg(){const k=SONG.ti, tr=D;
  const d=dlg(`<h3>Piste <button class="ic" data-x>✕</button></h3>
    <label class="te-lab" style="display:block">Nom</label><input data-nm value="${esc(tr.name||'')}" placeholder="${esc(trName(k))}" style="width:100%">
    <div class="te-lab">Instrument et accordage</div>${['Guitare','Basse','Autres'].map(gr=>`<div class="te-pgrp"><span>${gr}</span>${T.PRESETS.filter(p=>p.g===gr).map(p=>`<button data-pre="${p.id}" aria-pressed="${p.m.join()===tr.tun.join()}">${esc(p.n)} <i>${p.m.length}</i></button>`).join('')}</div>`).join('')}<button data-custom>✎ Autre : nombre de cordes et accordage corde par corde…</button>
    <div class="te-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))"><button data-mute aria-pressed="${!!tr.mute}">🔇 Muette</button><button data-up ${k?'':'disabled'}>↑ Monter</button><button data-dn ${k<SONG.tracks.length-1?'':'disabled'}>↓ Descendre</button><button data-del ${SONG.tracks.length>1?'':'disabled'} style="color:#fca5a5">Supprimer</button></div>
    <div style="display:flex;justify-content:flex-end"><button class="te-ok" data-tok>OK</button></div>`);
  const nm=d.querySelector('[data-nm]');
  d.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation();
    if(b.hasAttribute('data-x'))return closeDlg();
    if(b.hasAttribute('data-custom')){const v=nm.value.trim(); if(v!==(tr.name||'')){snap(); tr.name=v; tr.named=1;} closeDlg(); tuneDlg(); return;}
    if(b.dataset.pre){const pr=T.PRESETS.find(p=>p.id===b.dataset.pre); setTuning(pr.m); $$('[data-pre]',d).forEach(x=>x.setAttribute('aria-pressed',x===b)); return;}
    if(b.hasAttribute('data-mute')){snap(); tr.mute=tr.mute?undefined:1; b.setAttribute('aria-pressed',!!tr.mute); render(); return;}
    if(b.hasAttribute('data-up')||b.hasAttribute('data-dn')){const j=k+(b.hasAttribute('data-up')?-1:1); snap(); const A=SONG.tracks; [A[k],A[j]]=[A[j],A[k]]; SONG.ti=j; link(); closeDlg(); render(); return;}
    if(b.hasAttribute('data-del')){snap(); SONG.tracks.splice(k,1); SONG.ti=Math.max(0,k-1); link(); C={i:Math.max(0,T.nextBeatIdx(D.items,-1)),s:0}; closeDlg(); tail(); render(); toast('Piste supprimée'); return;}
    if(b.hasAttribute('data-tok')){const v=nm.value.trim(); if(v!==(tr.name||'')){snap(); tr.name=v; tr.named=1;} closeDlg(); render();}});}
/* mise en page « toutes les pistes » : systèmes communs, mesures alignées */
function layoutAll(){
  const act=D, TR=SONG.tracks, el=$('.te-staff',root), W=Math.max(260,el.clientWidth-24);
  const GS=TR.map((tr,k)=>{D=tr; NOSEC=k>0; const g=geom(); NOSEC=false; D=act; return g;}), g=GS[SONG.ti];
  const SC=P.flow==='scroll'&&!PRINT, x0=g.u*(PRINT?5.3:4.6), avail=SC?1e9:W-x0-g.u*.6, sigW=g.rh?g.u*1.7:0;
  const MS=TR.map(tr=>{const it=tr.items, ms=[]; let a=0; it.forEach((x,k)=>{if(x.k==='bar'){ms.push([a,k]); a=k+1;}}); if(a<it.length)ms.push([a,it.length-1]); return ms;});
  let NM=Math.max(...MS.map(m=>m.length));
  const onlyTail=(tr,r)=>!r||(r[0]===r[1]&&r[1]===tr.items.length-1&&T.isEmpty(tr.items[r[1]]));
  const dropLast=PRINT&&NM>1&&TR.every((tr,k)=>onlyTail(tr,MS[k][NM-1])); if(dropLast)NM--;
  const secAt=m=>TR.some((tr,k)=>{const r=MS[k][m]; if(!r)return false; for(let i=r[0];i<=r[1];i++){const x=tr.items[i]; if(x.k==='beat')return !!x.sec;} return false;});
  const natP=(k,m)=>{const r=MS[k][m]; let b=0, w=0; if(!r)return [0,0]; D=TR[k]; for(let i=r[0];i<=r[1];i++){const x=TR[k].items[i], ww=itemW(x,GS[k]); if(x.k==='bar')w+=ww; else b+=ww;} D=act; return [b,w];};
  const nat=(k,m)=>{const q=natP(k,m); return q[0]+q[1];};
  const WM=[], COL=[]; const RHm=!!g.rh;
  for(let m=0;m<NM;m++){
    if(!RHm){WM.push(Math.max(g.u*3,...TR.map((_,k)=>nat(k,m)))); continue;}
    // mode mesuré : colonnes communes = tous les débuts de temps de toutes les pistes, pour que les notes simultanées soient alignées
    const bt=[]; let barW=0;
    TR.forEach((tr,k)=>{const r=MS[k][m]; if(!r)return; let tk=0; D=tr; for(let i=r[0];i<=r[1];i++){const x=tr.items[i]; if(x.k==='bar'){barW=Math.max(barW,itemW(x,GS[k])); continue;} const tail=i===tr.items.length-1&&T.isEmpty(x), d=tail?0:T.ticksOf(x.d); bt.push({k,i,tk,d,w:itemW(x,GS[k]),tail}); tk+=d;} D=act;});
    const on=[...new Set(bt.filter(b=>!b.tail).map(b=>b.tk))].sort((a,b)=>a-b); const endT=Math.max(0,...bt.filter(b=>!b.tail).map(b=>b.tk+b.d));
    const cw=on.map((o,j)=>{const nx=j+1<on.length?on[j+1]:endT, gap=nx-o; let w=g.u*1.2; bt.forEach(b=>{if(b.tail||b.d<=0)return; if(b.tk<=o&&b.tk+b.d>o)w=Math.max(w,b.w*gap/b.d);}); return w;});
    const tailW=Math.max(0,...bt.filter(b=>b.tail&&(b.tk>=endT||!on.length)).map(b=>b.w)); // le temps vide du curseur ne prend de la place qu'après la dernière note
    COL[m]={on,cw,endT,barW,tailW}; WM.push(Math.max(g.u*3,g.u*.3+cw.reduce((a,b)=>a+b,0)+tailW+barW));}
  const systems=[]; let cur=[], cw=0;
  const hasB=m=>TR.some((tr,k)=>{const r=MS[k][m]; if(!r)return false; for(let i=r[0];i<=r[1];i++)if(tr.items[i].k==='beat')return true; return false;});
  for(let m=0;m<NM;m++){const av=avail-(systems.length?0:sigW), nb=cur.filter(hasB).length; if(nb&&(cw+WM[m]>av||(PRINT&&PL.per&&nb>=PL.per))||nb&&PRINT&&PL.secLine&&secAt(m)){systems.push(cur); cur=[]; cw=0;} cur.push(m); cw+=WM[m];}
  if(cur.length)systems.push(cur);
  const barEnd=[]; for(let m=0;m<NM;m++)barEnd[m]=TR.some((tr,k)=>MS[k][m]&&tr.items[MS[k][m][1]].k==='bar');
  const out=TR.map(()=>({sys:[],pos:[]})), sysAll=[], sysSec=[]; let y=4, scPrev=1;
  systems.forEach((ms,si)=>{sysAll.push(y-g.gap*.6); sysSec.push(secAt(ms[0]));
    const xs0=x0+g.u*.35+(si===0?sigW:0), tot=ms.reduce((a,m)=>a+WM[m],0); let sc=Math.min(1,(avail-(si===0?sigW:0))/tot);
    if(PRINT){const fit=(avail-(si===0?sigW:0))/tot, short=si===systems.length-1&&(PL.per?ms.filter(hasB).length<PL.per:tot<avail*.7); sc=short?Math.min(scPrev,fit):fit; if(!short)scPrev=sc;}
    TR.forEach((tr,k)=>{const gk=GS[k], ks=[]; ms.forEach(m=>{const r=MS[k][m]; if(r)for(let i=r[0];i<=r[1];i++)ks.push(i);}); D=tr; const A=sysTop(gk,tr.items,ks,k>0); D=act;
      const tp=y+A.top+(si===0&&k===0&&gk.rh?g.u*.4:0), s=Object.assign(A,{y,top:tp,at:tp-gk.stH,idx:[],x0,ghost:[]}); s.bot=s.top+(tr.tun.length-1)*gk.rg; let x=xs0;
      ms.forEach(m=>{const r=MS[k][m], wm=WM[m]*sc, xm=x;
        if(!(r&&tr.items[r[1]].k==='bar')&&barEnd[m])s.ghost.push(xm+wm-g.u*.47);
        if(r&&COL[m]){const c=COL[m], scl=sc, colX=[]; let cx=xm+g.u*.3*scl; c.on.forEach((o,j)=>{colX.push(cx); cx+=c.cw[j]*scl;}); const endX=cx;
          const xAt=tk=>{const j=c.on.indexOf(tk); if(j>=0)return colX[j]; let q=-1; c.on.forEach((o,jj)=>{if(o<tk)q=jj;}); if(q<0)return xm+g.u*.3*scl; const a=c.on[q], b=q+1<c.on.length?c.on[q+1]:c.endT, xa=colX[q], xb=q+1<c.on.length?colX[q+1]:endX; return tk>=c.endT?endX:xa+(xb-xa)*(tk-a)/Math.max(1,b-a);};
          let tk=0; D=tr; for(let i=r[0];i<=r[1];i++){const x2=tr.items[i]; let px, w;
            if(x2.k==='bar'){w=itemW(x2,gk)*Math.min(1,scl); px=xm+wm-w;}
            else if(i===tr.items.length-1&&T.isEmpty(x2)){px=xAt(tk); w=itemW(x2,gk);}
            else{const d=T.ticksOf(x2.d); px=xAt(tk); w=Math.max(g.u*.8,xAt(tk+d)-px); tk+=d;}
            out[k].pos[i]={x:px,w,si}; s.idx.push(i);} D=act; x=xm+wm; return;}
        if(r){const [nb,nbar]=natP(k,m), f=nb?Math.max(.2,(wm-nbar)/nb):1; D=tr; for(let i=r[0];i<=r[1];i++){const x2=tr.items[i], w=itemW(x2,gk)*(x2.k==='bar'?1:f); out[k].pos[i]={x,w,si}; s.idx.push(i); x+=w;} D=act;} x=xm+wm;});
      const lk=s.idx[s.idx.length-1]; s.endBar=lk!=null&&tr.items[lk].k==='bar'&&ms[ms.length-1]===NM-1?true:lk!=null&&tr.items[lk].k==='bar'; s.x1=s.endBar?out[k].pos[lk].x+out[k].pos[lk].w/2+(tr.items[lk].t===':|'||tr.items[lk].t==='||'?g.u*.34:0):x+g.u*.2;
      if(!s.endBar&&s.ghost.length&&Math.abs(s.ghost[s.ghost.length-1]-(x-g.u*.47))<1){s.x1=s.ghost[s.ghost.length-1]; s.ghostEnd=true;}
      out[k].sys.push(s); y=s.bot+gk.bot+g.u*.9*gk.dn.gap;});
    y+=g.gap*1.2;});
  if(dropLast)TR.forEach((tr,k)=>{const r=MS[k][NM]; if(!r)return; const ls=out[k].sys[out[k].sys.length-1]; for(let i=r[0];i<=r[1];i++)out[k].pos[i]={x:ls?ls.x1:0,w:0,si:Math.max(0,out[k].sys.length-1)};});
  const WW=SC?Math.max(W,...out.flatMap(o=>o.sys.map(s=>s.x1+g.u*2))):W;
  return {tr:out.map((o,k)=>({g:GS[k],sys:o.sys,pos:o.pos})),H:y,W:WW,sysAll,sysSec,g};}
const curBeat=()=>items()[C.i];
const curNote=()=>{const b=curBeat(); return b&&b.n[C.s];};

/* ---------- saisie ---------- */
function drumHit(s,force){ // frappe → accent → vide, puis temps suivant selon le pas
  clearTimeout(advT); advT=null; if(SEL)SEL=null; const b=curBeat(); if(s==null)s=C.s; C.s=s; snap('Frappe'); const cur=b.n[s];
  b.n[s]=force?{f:'x'}:!cur?{f:'x'}:!cur.ac?{f:'x',ac:1}:null; if(b.n[s])drumSound(D.tun[s],ac()&&AC.currentTime+.01,null,b.n[s].ac?1.3:1);
  typing=null; if(P.step==='next'&&!cur)advance(); tail(); render();}
function digit(d){
  if(D.drum)return drumHit();
  clearTimeout(advT); advT=null;
  if(SEL){SEL=null;}
  const b=curBeat(), cur=b.n[C.s];
  // 1 ou 2 puis un chiffre = 10 à 29 (pas en mode accord : on tape une corde par chiffre, « +10 » pour les cases hautes)
  const same=P.step!=='chord'&&typing&&typing.i===C.i&&typing.s===C.s&&typing.n===1&&cur&&typeof cur.f==='number'&&cur.f<=2;
  snap('Note');
  let f, two=false;
  if(same&&cur.f*10+d<=T.MAXF){f=cur.f*10+d; two=true;} else f=d;
  const keep=cur&&cur.f!=='x'?cur:{};
  b.n[C.s]=Object.assign({},keep,{f});
  typing={i:C.i,s:C.s,n:two?2:1}; LASTN={i:C.i,s:C.s};
  audition(C.s,f);
  if(P.step==='next'){
    if(!two&&f<=2){advT=setTimeout(()=>{advT=null; advance(); render();},750);}  // on laisse le temps de taper 12
    else advance();
  } else if(P.step==='chord')advance();
  tail(); render();
}
function plus10(){ // ajoute 10 à la dernière note tapée (ou à la note sous le curseur)
  clearTimeout(advT); advT=null; const it=items(); let tg=curNote()?{i:C.i,s:C.s}:LASTN;
  const b=tg&&it[tg.i], n=b&&T.isBeat(b)&&b.n[tg.s]; if(!n||typeof n.f!=='number')return toast('Tape d’abord une note');
  if(n.f+10>T.MAXF)return toast('Case maximale : '+T.MAXF); snap('+10'); n.f+=10; audition(tg.s,n.f); typing=null; render();}
function advance(){typing=null; const it=items();
  if(P.step==='chord'){if(C.s<S()-1){C.s++; return;} C.s=0;}
  let j=T.nextBeatIdx(it,C.i); if(j<0){it.push(T.emptyBeat(S())); j=it.length-1;} C.i=j;}
function clearCell(){
  if(SEL)return delSel();
  const it=items(), b=curBeat();
  if(b.n[C.s]){snap('Effacer la note'); b.n[C.s]=null; typing=null; render(); return;}
  const p=T.prevBeatIdx(it,C.i); if(p<0)return;
  // case vide : on recule ; un temps vide qu'on quitte disparaît (et la barre juste avant un temps vide final)
  if(T.isEmpty(b)){snap(); if(C.i<it.length-1)it.splice(C.i,1); else if(it[C.i-1]&&it[C.i-1].k==='bar')it.splice(C.i-1,1);}
  C.i=p; typing=null; tail(); fixCursor(); render();}
function move(dc,dr,ext){
  clearTimeout(advT); advT=null; typing=null;
  const it=items(); const from={...C};
  if(dc>0&&!ext&&RH()&&isTail(C.i)){padMeasure(); return;}
  if(dc<0&&!ext&&RH()&&isTail(C.i)&&unpad()){render(); return;}
  if(dc){let j=dc>0?T.nextBeatIdx(it,C.i):T.prevBeatIdx(it,C.i); if(j<0&&dc>0){if(!T.isEmpty(curBeat())){it.push(T.emptyBeat(S())); j=it.length-1;} else j=C.i;} if(j>=0)C.i=j;}
  if(dr)C.s=clamp(C.s+dr,0,S()-1);
  if(ext)extSel(from,dc?true:false); // Maj+←→ : temps entiers (toutes les cordes) ; Maj+↑↓ : cadre sur les cordes
  else SEL=null;
  render();}
/* → au bout de la piste : la mesure en cours est complétée par des silences (provisoires) et on passe à la suivante ; ← les retire */
function padMeasure(){const it=items(), M=T.measTicks(SONG.rh.sig); let a=barStart(C.i), acc=0; for(let i=a;i<C.i;i++)if(T.isBeat(it[i]))acc+=T.ticksOf(it[i].d);
  const manual=SONG.rh.auto===false, rem=acc===0?M:M-acc;
  if(rem<=0){if(manual){it.splice(C.i,0,{k:'bar',t:'|',pad:1}); C.i++; render();} return;}
  const ds=T.ticksToDurs(rem); if(!ds||!ds.length)return;
  const pads=ds.map(d=>({k:'beat',n:new Array(S()).fill(null),sp:1,d,pad:1}));
  if(SONG.rh.auto===false)pads.push({k:'bar',t:'|',pad:1});
  it.splice(C.i,0,...pads); C.i+=pads.length; SEL=null; typing=null; render();}
function unpad(){const it=items(); let j=C.i-1; const plain=x=>x.k==='bar'&&x.t==='|'&&!x.mk&&!x.man;
  while(j>=0&&plain(it[j])&&!it[j].pad)j--; // barre posée automatiquement
  const end=j; while(j>=0&&it[j].pad)j--; const n=end-j; if(n<=0)return false;
  const tl=it[it.length-1]; it.splice(j+1,n); C.i=it.indexOf(tl); SEL=null; typing=null; tail(); C.i=items().length-1; fixCursor(); return true;}
function toggleAutoBars(){if(!RH())return; snap('Découpe auto'); const on=SONG.rh.auto===false; SONG.rh.auto=on?undefined:false; if(on)delete SONG.rh.auto; link(); if(on)SONG.tracks.forEach(tr=>T.normBars(tr,P.dur));
  render(); toast(on?'Découpe automatique : les barres se replacent selon la mesure':'Découpe manuelle : les barres restent en place, une mesure peut être plus courte ou plus longue',3200);}
function insBeat(){snap('Insérer un temps'); items().splice(C.i,0,T.emptyBeat(S())); typing=null; render();}
function delBeat(){const it=items(); if(SEL)return delSel(); snap('Supprimer le temps'); if(C.i<it.length-1||!T.isEmpty(it[C.i])){it.splice(C.i,1);} tail(); fixCursor(); render();}
function insBar(t){snap('Barre de mesure'); const it=items(); let at=C.i+1; if(T.isEmpty(curBeat())&&C.i===it.length-1)at=C.i; it.splice(at,0,Object.assign({k:'bar',t:t||'|'},RH()&&(t||'|')==='|'?{man:1}:{})); tail(); if(RH()&&(t||'|')==='|')toast('Barre forcée : la mesure s’arrête ici'); const j=T.nextBeatIdx(it,at); C.i=j>=0?j:it.length-1; typing=null; render();}
function durTargets(){const it=items(); if(SEL){const out=[]; for(let i=SEL.a;i<=SEL.b;i++)if(T.isBeat(it[i])&&!isTail(i))out.push(it[i]); return out;} return [curBeat()];}
function setDur(ch){ // ch : {v} | {dot:1} | {tu:3|5|6|7|0} | {tri:1} (bascule triolet) | {tuc:1} (fait défiler 3,5,6,7, aucun)
  if(!RH())return toast('Passe en mode mesuré (bouton du rythme en haut)');
  snap('Durée'); const tg=durTargets(); const base=Object.assign({},(curBeat()&&curBeat().d)||P.dur); const cur=T.tuOf(base);
  if(ch.tri)ch={tu:cur===3?0:3}; if(ch.tuc){const seq=[0,3,5,6,7]; ch={tu:seq[(seq.indexOf(cur)+1)%seq.length]};}
  if(ch.v)base.v=ch.v; if(ch.dot){base.dot=base.dot?0:1;} if(ch.tu!=null){delete base.tri; if(ch.tu)base.tu=ch.tu; else delete base.tu;}
  if(base.v===32&&base.dot)base.dot=0; if(!base.dot)delete base.dot;
  tg.forEach(b=>{const d=Object.assign({},b.d||P.dur); if(ch.v)d.v=ch.v; if(ch.dot!=null)d.dot=base.dot; if(ch.tu!=null){delete d.tri; if(ch.tu)d.tu=ch.tu; else delete d.tu;} if(!d.dot)delete d.dot; b.d=d;});
  P.dur=Object.assign({},base); savePrefs(); render(); if(ch.tu!=null)toast(ch.tu?T.TU_N[ch.tu]+' : '+ch.tu+' notes dans le temps de '+T.TU_IN[ch.tu]:'Plus de n-olet');}
function tuPop(btn){const R0=btn.getBoundingClientRect(), cur=T.tuOf((curBeat()&&curBeat().d)||P.dur);
  const p=popAt(`<div class="te-lab">N-olet</div><div class="te-grid" style="grid-template-columns:1fr">${[[0,'Aucun'],[3,'3 · Triolet (3 pour 2)'],[5,'5 · Quintolet (5 pour 4)'],[6,'6 · Sextolet (6 pour 4)'],[7,'7 · Septolet (7 pour 4)']].map(([n,l])=>`<button data-tu="${n}" aria-pressed="${cur===n}">${l}</button>`).join('')}</div><p style="margin:0;color:var(--mu);font-size:12px;max-width:230px">Choisis la valeur (croche, double…) puis le n-olet ; la touche T les fait défiler.</p>`,R0.left+R0.width/2,R0.bottom+4);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-tu]'); if(!b)return; e.stopPropagation(); closePop(); setDur({tu:+b.dataset.tu});});}
function durStep(dir){const v=((curBeat()&&curBeat().d)||P.dur).v, i=T.DUR_V.indexOf(v), j=clamp(i+dir,0,T.DUR_V.length-1); setDur({v:T.DUR_V[j]});}
function toggleFx(k){
  if(D.drum){if(k==='x')drumHit(); return;}
  const targets=SEL?selNotes():[[curBeat(),C.s]].filter(([b,s])=>b.n[s]);
  if(!targets.length)return toast('Place-toi sur une note');
  snap('Effet');
  const on=!targets.every(([b,s])=>fxOn(b.n[s],k));
  targets.forEach(([b,s])=>{const n=b.n[s];
    if(k==='x'){if(on){b.n[s]={f:'x'};}else b.n[s]={f:n._f!=null?n._f:0}; return;}
    if(n.f==='x'&&k!=='x')return;
    if(k==='lg'){n.lg=on?1:undefined; if(on)delete n.sl;}
    else if(k==='sl'){n.sl=on?1:undefined; if(on)delete n.lg;}
    else if(k==='b'){if(on)n.b=n.b||2; else delete n.b;}
    else if(k==='v'){n.v=on?1:undefined;}
    else if(k==='ha'){n.ha=on?1:undefined; if(on)delete n.g;}
    else if(k==='g'){n.g=on?1:undefined; if(on)delete n.ha;}
    Object.keys(n).forEach(x=>n[x]===undefined&&delete n[x]);});
  render();}
const fxOn=(n,k)=>!!n&&(k==='x'?n.f==='x':!!n[k]);
function transpose(d){if(D.drum)return;
  const targets=SEL?selNotes():[[curBeat(),C.s]].filter(([b,s])=>b.n[s]);
  if(!targets.length)return; snap('Transposer');
  targets.forEach(([b,s])=>{const n=b.n[s]; if(typeof n.f==='number')n.f=clamp(n.f+d,0,T.MAXF);}); render();}

/* ---------- sélection ---------- */
function selNotes(){const out=[]; if(!SEL)return out; const it=items(); for(let i=SEL.a;i<=SEL.b;i++){const b=it[i]; if(!T.isBeat(b))continue; for(let s=SEL.r1;s<=SEL.r2;s++)if(b.n[s])out.push([b,s]);} return out;}
const selFull=()=>SEL&&SEL.r1===0&&SEL.r2===S()-1;
function copySel(cut){if(!SEL)return; const it=items(), full=selFull();
  CLIP={full,r1:SEL.r1,r2:SEL.r2,items:JSON.parse(JSON.stringify(it.slice(SEL.a,SEL.b+1).filter(x=>full||T.isBeat(x)))).map(x=>{if(T.isBeat(x)&&!full)x.n=x.n.map((n,s)=>s>=SEL.r1&&s<=SEL.r2?n:null); return x;})};
  if(cut)delSel(); else toast('Copié : '+CLIP.items.filter(T.isBeat).length+' temps');
  render();}
function delSel(){if(!SEL)return; snap('Supprimer la sélection'); const it=items();
  if(selFull()){it.splice(SEL.a,SEL.b-SEL.a+1); C.i=Math.min(SEL.a,it.length-1);}
  else for(let i=SEL.a;i<=SEL.b;i++){const b=it[i]; if(T.isBeat(b))for(let s=SEL.r1;s<=SEL.r2;s++)b.n[s]=null;}
  SEL=null; tail(); fixCursor(); render();}
function paste(){if(!CLIP)return toast('Rien à coller'); snap('Coller'); const it=items(); const cp=JSON.parse(JSON.stringify(CLIP.items));
  if(CLIP.full){it.splice(C.i,0,...cp); const n=cp.length; SEL={anchor:{i:C.i,s:0},a:C.i,b:C.i+n-1,r1:0,r2:S()-1}; C.i=C.i+n; }
  else{const off=C.s-CLIP.r1; let i=C.i; cp.forEach(src=>{while(i<it.length&&!T.isBeat(it[i]))i++; if(i>=it.length){it.push(T.emptyBeat(S()));}
      const b=it[i]; src.n.forEach((n,s)=>{const t=s+off; if(n&&t>=0&&t<S())b.n[t]=n;}); i++;}); C.i=Math.min(i,it.length-1);}
  tail(); fixCursor(); render();}

/* ---------- accordage ---------- */
function setTuning(tun){snap('Accordage'); const old=S(), n=tun.length;
  if(n!==old)D.items.forEach(it=>{if(T.isBeat(it)){if(n>old)it.n=it.n.concat(new Array(n-old).fill(null)); else it.n=it.n.slice(0,n);}});
  D.tun=tun.slice(); C.s=clamp(C.s,0,n-1); render();}

/* ---------- audio ---------- */
let AC=null; const BUF=new Map();
function ac(){if(!AC){try{AC=new (G.AudioContext||G.webkitAudioContext)();}catch(e){return null;}} if(AC.state==='suspended')AC.resume(); return AC;}
function pluck(m){const a=ac(); if(!a)return null; const key=Math.round(m); if(BUF.has(key))return BUF.get(key);
  const sr=a.sampleRate, f=440*Math.pow(2,(key-69)/12), N=Math.max(2,Math.round(sr/f)), len=Math.round(sr*1.8), buf=a.createBuffer(1,len,sr), d=buf.getChannelData(0);
  const ring=new Float32Array(N); let prev=0; for(let i=0;i<N;i++){const r=Math.random()*2-1; prev=prev*.5+r*.5; ring[i]=prev;}
  const damp=clamp(.9965-(key-40)*.00035,.985,.9985); let idx=0;
  for(let i=0;i<len;i++){const x=ring[idx], y=ring[(idx+1)%N]; d[i]=x; ring[idx]=(x+y)*.5*damp; idx=(idx+1)%N;}
  for(let i=0;i<64;i++)d[i]*=i/64; for(let i=len-2000;i<len;i++)d[i]*=(len-i)/2000;
  BUF.set(key,buf); return buf;}
const midiOf=(s,n)=>{const f=n&&typeof n.f==='number'?n.f:0; let m=D.tun[s]+f+(D.capo||0); if(n&&n.ha){m=D.tun[s]+(D.capo||0)+({12:12,7:19,19:19,5:24,24:24,4:28,9:28,16:28}[f]||12);} return m;};
function sound(m,t,gain,bend,pm,dest){const a=ac(); if(!a)return; const b=pluck(m); if(!b)return; const s=a.createBufferSource(); s.buffer=b; const g=a.createGain(); g.gain.value=gain==null?.32:gain; s.connect(g); g.connect(dest||a.destination);
  if(pm){g.gain.setValueAtTime(gain||.3,t); g.gain.exponentialRampToValueAtTime(.002,t+.2);}
  if(bend){s.playbackRate.setValueAtTime(1,t+.08); s.playbackRate.linearRampToValueAtTime(Math.pow(2,bend/12),t+.26);}
  s.start(t); if(pm)s.stop(t+.24); return s;}
function muteClick(t,dest){const a=ac(); if(!a)return; const len=Math.round(a.sampleRate*.04), b=a.createBuffer(1,len,a.sampleRate), d=b.getChannelData(0); for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)*.5; const s=a.createBufferSource(); s.buffer=b; s.connect(dest||a.destination); s.start(t);}
function audition(s,f){if(P.mute)return; const a=ac(); if(!a)return; sound(D.tun[s]+f+(D.capo||0),a.currentTime+.01,.3);}
const DRUM_KIND=m=>({36:'k',35:'k',38:'s',40:'s',37:'s',42:'h',44:'h',46:'h',49:'c',57:'c',55:'c',52:'c',51:'r',53:'r',59:'r',48:'t',50:'t',47:'t',45:'f',43:'f',41:'f'})[m]||'s';
function drumSound(m,t,dest,vel){const a=ac(); if(!a||P.mute&&!play)return; drum(a,DRUM_KIND(m),t||a.currentTime+.01,dest||a.destination,vel||1); if(m===46)drum(a,'h',(t||a.currentTime)+.06,dest||a.destination,.7);}
function beatSound(b,t,dest){
  if(D.drum){b.n.forEach((n,s)=>{if(n)drumSound(D.tun[s],t,dest,n.ac?1.35:n.g?.45:1);}); return;}
  const ns=[]; b.n.forEach((n,s)=>{if(n)ns.push([s,n]);}); // de l'aiguë à la grave
  const br=b.br; const ord=br==='↑'?ns:br?ns.slice().reverse():ns; const gap=br==='⋰'?.11:br?.025:0;
  const gain=b.tq==='S'||b.tq==='P'?1.5:1;
  if(b.tq==='S'||b.tq==='P')muteClick(t,dest);
  const pass=(t0,o,gm)=>o.forEach(([s,n],k)=>{const tt=t0+k*gap; if(n.ti)return; if(n.f==='x')return muteClick(tt,dest); sound(midiOf(s,n),tt,(n.g?.12:.3)*(b.pm?.85:1)*gain*gm,n.b||0,b.pm,dest);});
  if(b.tq==='R'){const o=ns.slice().reverse(); [0,1,2,3].forEach(q=>{const g2=q===3?1:.55; o.forEach(([s,n],k)=>{if(n.ti||n.f==='x')return; sound(midiOf(s,n),t+q*.045+k*.008,.3*g2,0,false,dest);});});}
  else pass(t,ord,1);}
/* ---------- jouer pour écrire (micro, une note à la fois) ---------- */
let MIC=null;
function yin(buf,sr){const N=buf.length, half=N>>1; let rms=0; for(let i=0;i<N;i++)rms+=buf[i]*buf[i]; rms=Math.sqrt(rms/N); if(rms<.008)return {f:0,rms};
  const d=new Float32Array(half), maxT=Math.min(half-2,Math.floor(sr/36)), minT=Math.floor(sr/1300);
  for(let tau=1;tau<=maxT+1;tau++){let s=0; for(let i=0;i<half;i++){const x=buf[i]-buf[i+tau]; s+=x*x;} d[tau]=s;}
  d[0]=1; let run=0; for(let tau=1;tau<=maxT+1;tau++){run+=d[tau]; d[tau]=run?d[tau]*tau/run:1;}
  let tau=-1; for(let q=minT;q<=maxT;q++){if(d[q]<.15){while(q+1<=maxT&&d[q+1]<d[q])q++; tau=q; break;}}
  if(tau<2)return {f:0,rms};
  const a=d[tau-1], b=d[tau], c=d[tau+1], den=a-2*b+c, bt=den?tau+(a-c)/(2*den):tau;
  return {f:sr/bt,rms,conf:1-b};}
function pickPos(m,last){ // corde/case la plus proche de la position de la main
  let best=null; D.tun.forEach((o,s)=>{const f=m-o-(D.capo||0); if(f<0||f>T.MAXF)return; const ref=last?(last.f||1):1; const sc=Math.abs(f-ref)+(f===0?-1.2:0)+(last&&s===last.s?-.3:0)+(f>12?1:0); if(!best||sc<best.sc)best={s,f,sc};}); return best;}
function micToggle(){if(MIC)return micStop(); micStart();}
async function micStart(){if(D.drum)return toast('Le micro écrit pour les guitares et basses : choisis une autre piste');
  const a=ac(); if(!a)return toast('Audio indisponible');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast('Micro indisponible sur cet appareil');
  let stream; try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});}catch(e){return toast('Micro refusé');}
  if(play)stopPlay(); closePop(); SEL=null;
  if(!RH()){applyRh(true,(SONG.rh&&SONG.rh.sig)||[4,4],(SONG.rh&&SONG.rh.tempo)||90); toast('Mode mesuré activé : le temps est compté pendant que tu joues',2600);}
  const src=a.createMediaStreamSource(stream), an=a.createAnalyser(); an.fftSize=4096; src.connect(an); const an2=a.createAnalyser(); an2.fftSize=8192; an2.smoothingTimeConstant=0; src.connect(an2);
  const out=a.createGain(); out.connect(a.destination);
  snap('Jouer pour écrire');
  const it=items(); let ins=C.i; if(isTail(ins))ins=it.length-1;
  const before=it.slice(0,ins), after=it.slice(ins).filter((x,k)=>!(ins+k===it.length-1&&T.isEmpty(x)));
  let acc0=0; for(let k=before.length-1;k>=0&&before[k].k!=='bar';k--)if(T.isBeat(before[k]))acc0+=T.ticksOf(before[k].d);
  const spd=SONG.rh.tempo, bu=beatUnit(SONG.rh.sig), bsec=bu.u/T.TPQ*60/spd;
  MIC={stream,an,an2,fbuf:new Float32Array(an2.frequencyBinCount),buf:new Float32Array(an.fftSize),out,rh:true,last:null,cand:null,candN:0,held:null,prevRms:0,quiet:0,raf:0,notes:[],
    before,after,acc0,bsec,n:bu.n,ci:0,clickT:a.currentTime+.15,clickT0:a.currentTime+.15,t0:a.currentTime+.15+bu.n*bsec,m0:before.filter(x=>x.k==='bar').length,clicks:[],lastTk:-1};
  showMicBar(); micLoop(); render();}
function micStop(){if(!MIC)return; cancelAnimationFrame(MIC.raf); try{MIC.stream.getTracks().forEach(x=>x.stop());}catch(e){} try{MIC.out.disconnect();}catch(e){}
  const m=MIC; MIC=null; micBuild(m,null,true); const bar=$('.te-micbar',root); if(bar)bar.remove();
  toast(m.notes.length?m.notes.length+(m.notes.length>1?' notes ou accords écrits':' note écrite'):'Aucune note entendue'); render();}
function micLoop(){if(!MIC)return; const a=AC, m=MIC; m.raf=requestAnimationFrame(micLoop);
  while(m.clickT<a.currentTime+.25){if(!P.micVis)click(a,m.clickT,m.ci%m.n===0,m.out); m.clicks.push(m.clickT); if(m.clicks.length>8)m.clicks.shift(); m.clickT+=m.bsec; m.ci++;}
  {const bar=$('.te-micbar',root); if(bar){const near=m.clicks.some(c=>a.currentTime>=c&&a.currentTime-c<.09); bar.classList.toggle('te-flash',near);
    const k=Math.floor((a.currentTime-m.clickT0)/m.bsec+.02); if(k>=0&&k!==m.shownK){m.shownK=k; const cnt=k<m.n, bt=k%m.n; const bs=bar.querySelectorAll('.te-beats i'); bs.forEach((x,q)=>{x.classList.toggle('on',q===bt); x.classList.toggle('past',q<bt);});
      bar.classList.toggle('te-count',cnt); const st=bar.querySelector('.te-mst'); if(st)st.textContent=cnt?'Décompte '+(m.n-k)+'…':'Mesure '+(Math.floor((k-m.n)/m.n)+1+m.m0);}}}
  m.an.getFloatTimeDomainData(m.buf); const r=yin(m.buf,a.sampleRate); const now=a.currentTime;
  const LO=Math.min(...D.tun)+(D.capo||0), HI=Math.max(...D.tun)+(D.capo||0)+T.MAXF;
  let midi=r.f?Math.round(69+12*Math.log2(r.f/440)):null; if(midi!=null&&midi<LO&&midi+12>=LO)midi+=12; if(midi!=null&&(midi<LO||midi>HI))midi=null; // l'autocorrélation se trompe parfois d'une octave vers le bas
  const lab=$('.te-micbar b',root); if(lab&&!m.pend)lab.textContent=m.held&&m.held.chord?m.held.chord:midi?T.noteName(midi)+Math.floor(midi/12-1):'…';
  const lv=$('.te-micbar .te-lvl i',root); if(lv)lv.style.width=Math.min(100,r.rms*400)+'%';
  if(now<m.t0)return; // décompte
  {const tk=Math.floor((now-m.t0)*T.TPQ*SONG.rh.tempo/60/(T.TPQ/4)); if(tk!==m.lastTk){m.lastTk=tk; micBuild(m,now,false);}}
  const hist=m.hist||(m.hist=[]); const lowR=hist.length?Math.min(...hist):0; const attack=r.rms>.02&&r.rms>Math.max(.004,lowR)*1.55; hist.push(r.rms); if(hist.length>5)hist.shift(); m.prevRms=m.prevRms*.7+r.rms*.3;
  // attaque : montée du volume, ou apparition de nouvelles fréquences (flux spectral) quand les notes d'avant sonnent encore
  const cur=specLin(m), rg=m.specRing||(m.specRing=[]), prv=rg[rg.length-1]; let flux=0, tot=0;
  if(prv){const bin=a.sampleRate/2/cur.length, k0=Math.round(70/bin), k1=Math.round(2000/bin); for(let k=k0;k<k1;k++){const dd=cur[k]-prv[k]; if(dd>0)flux+=dd; tot+=cur[k];}}
  const fl=tot?flux/tot:0, fh=m.fluxH||(m.fluxH=[]); const fmed=fh.length?fh.slice().sort((x,y)=>x-y)[fh.length>>1]:0; fh.push(fl); if(fh.length>12)fh.shift();
  const fluxOn=r.rms>.015&&fl>.1&&fl>fmed*2.2;
  if((attack||fluxOn)&&!m.pend&&now-(m.lastOn==null?-1:m.lastOn)>.09){m.pend={t:now,at:now+.15,flux:!attack,preY:(m.yRing||[]).find(v=>v!=null)??null}; m.specBefore=rg[0]||null;}
  if(!m.pend){rg.push(cur); if(rg.length>4)rg.shift(); const yr=m.yRing||(m.yRing=[]); yr.push(midi!=null&&r.conf>=.5?midi:null); if(yr.length>4)yr.shift();}
  if(r.rms<.012){m.quiet++; if(m.quiet>4&&m.held){m.held.off=now; m.held=null;} m.cand=null; m.pend=null; return;} m.quiet=0;
  if(m.pend&&now>=m.pend.at){ // une attaque : note seule (signal périodique) ou accord (spectre)
    const pend0=m.pend, t0=m.pend.t, byFlux=m.pend.flux; m.pend=null; const an=onsetAnalyse(m); const mode=P.micMode||'notes';
    if(an){const isChord=mode==='chords'?!!an.chord:mode==='auto'?(an.strong>=4&&an.cosS<.7&&an.chS>.82&&!!an.chord):false;
      if(byFlux&&m.held&&((isChord&&m.held.chord===an.chord)||(!isChord&&m.held.midi===an.mono)))return; // même note qui continue de sonner : pas une nouvelle attaque
      if(isChord){micCommit(m,t0,{chord:an.chord}); return;}
      // l'autocorrélation (YIN) donne la bonne octave… sauf quand elle entend une note d'avant qui sonne encore : dans ce cas, le spectre « nouveau »
      let yy=midi!=null&&r.conf>=.85?midi:null;
      if(yy!=null&&pend0.preY!=null&&yy%12===pend0.preY%12)yy=null;
      if(yy!=null&&m.notes.some(n=>t0-n.t<2.5&&n.midi===yy))yy=null;
      const mono=yy!=null?yy:an.mono;
      if(byFlux&&m.held&&!isChord&&m.held.midi===mono)return;
      if(mono>0){micCommit(m,t0,{midi:mono}); return;}}
    if(byFlux)return;
    if(midi!=null&&r.conf>.6){micCommit(m,t0,{midi}); return;}}
  if(midi==null||r.conf<.8)return;
  if(m.cand&&m.cand.midi===midi)m.candN++; else{m.cand={midi,t:now}; m.candN=1;}
  if(m.pend)return;
  if(!m.held&&m.candN>=3)micCommit(m,m.cand.t,{midi}); // attaque douce
  else if(m.held&&!m.held.chord&&m.held.midi!==midi&&m.candN>=8&&r.conf>.9&&now-m.lastOn>.2&&!m.notes.some(n=>now-n.t<3&&n.midi===midi))micCommit(m,m.cand.t,{midi}); // note liée (hammer, glissé)
  else if(m.held&&m.held.chord&&r.conf>.9&&m.candN>=6&&now-m.lastOn>.2)micCommit(m,m.cand.t,{midi});} // note seule après un accord // note liée (hammer, glissé)
function micCommit(m,t,ev){
  const nearClick=!P.micVis&&m.clicks.some(c=>Math.abs(t-c)<.07);
  if(nearClick&&m.held&&((ev.midi!=null&&m.held.midi===ev.midi)||(ev.chord&&m.held.chord===ev.chord)))return; // le clic du métronome, pas une nouvelle attaque
  if(m.held)m.held.off=t; const n=Object.assign({t,off:null},ev); m.notes.push(n); m.held=n; m.lastOn=t; micBuild(m,AC.currentTime,false);}
const CH_Q={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'sus4':[0,5,7],'sus2':[0,2,7],'dim':[0,3,6]};
function specLin(m){const sp=m.fbuf; m.an2.getFloatFrequencyData(sp); const out=new Float32Array(sp.length); for(let k=0;k<sp.length;k++)out[k]=Math.pow(10,sp[k]/20); return out;}
function onsetAnalyse(m){ // ce qui vient d'être joué = spectre actuel moins 60 % de ce qui sonnait juste avant
  const a=AC, now=specLin(m), bef=m.specBefore||new Float32Array(now.length), N=now.length, bin=a.sampleRate/2/N, d=new Float32Array(N); let mx=0;
  for(let k=0;k<N;k++){d[k]=Math.max(0,now[k]-bef[k]*.6); if(d[k]>mx)mx=d[k];} if(mx<1e-6)return null;
  const lo=Math.min(...D.tun)+(D.capo||0), hi=Math.max(...D.tun)+(D.capo||0)+T.MAXF;
  const peak=f=>{const c=Math.round(f/bin), w=Math.max(1,Math.round(c*.012)); let b=0; for(let k=c-w;k<=c+w;k++)if(k>0&&k<N&&d[k]>b)b=d[k]; return b;};
  const sal=mm=>{const f0=440*Math.pow(2,(mm-69)/12); const hs=[1,2,3,4,5,6].map(h=>peak(f0*h)); if(hs[0]<mx*.08||hs[0]<Math.max(...hs.slice(0,4))*.2)return 0; let s=0; hs.forEach((v,i)=>{s+=Math.sqrt(v)/Math.sqrt(i+1);}); return s;};
  const Sv=[]; let bs=0; for(let mm=lo;mm<=hi;mm++){Sv[mm]=sal(mm); if(Sv[mm]>bs)bs=Sv[mm];} if(!bs)return null;
  let mono=-1; for(let mm=lo;mm<=hi;mm++){if(Sv[mm]>=bs*.75){mono=mm; break;}}
  const prev=m.notes.length&&m.notes[m.notes.length-1].midi; if(prev)while(mono-12>=lo&&Sv[mono-12]>=bs*.3&&Math.abs(mono-12-prev)<Math.abs(mono-prev))mono-=12;
  const c=new Float64Array(12); for(let k=2;k<N-1;k++){const f=k*bin; if(f<70||f>1300)continue; if(!(d[k]>d[k-1]&&d[k]>=d[k+1])||d[k]<mx*.03)continue; const mm=69+12*Math.log2(f/440), rr=Math.round(mm); if(Math.abs(mm-rr)>.3)continue; c[((rr%12)+12)%12]+=d[k]/mx*(f<330?1:f<660?.7:.45);}
  const pc=((mono%12)+12)%12, single=new Float64Array(12); single[pc]=1; single[(pc+7)%12]=.35; single[(pc+4)%12]=.15;
  const nrm=Math.hypot(...c)||1, ns=Math.hypot(...single); let cosS=0; for(let i=0;i<12;i++)cosS+=c[i]*single[i]; cosS/=nrm*ns;
  let ch=null; for(let r0=0;r0<12;r0++)for(const q in CH_Q){let s=0; CH_Q[q].forEach(x=>{s+=c[(r0+x)%12];}); s=s/nrm/Math.sqrt(CH_Q[q].length)*(CH_Q[q].length>3?.94:1); if(!ch||s>ch.s)ch={s,name:T.NOTEL[r0]+q};}
  const mxc=Math.max(...c), strong=[...c].filter(v=>v>mxc*.25).length;
  return {mono,cosS,chord:ch&&ch.s>.78?ch.name:null,chS:ch?ch.s:0,strong};}
function placeChord(name){const sh=T.shapeSearch(D.tun.map(x=>x+(D.capo||0)),name); return sh?sh.map((f,s)=>f==null?null:{s,f}).filter(Boolean):[];}
function micBuild(m,now,final){ // reconstruit la partie enregistrée : notes à leur place dans le temps, silences, barres de mesure
  const tps=T.TPQ*SONG.rh.tempo/60, q=T.TPQ/(P.micGrid==='16'?4:2), lat=.02, M=T.measTicks(SONG.rh.sig), S2=S();
  const Q=x=>Math.max(0,Math.round(x*tps/q)*q);
  const nowTk=now!=null?Math.max(0,Math.floor((now-m.t0)*tps/q)*q):null;
  const evs=m.notes.map(n=>({n,on:Q(n.t-lat-m.t0),of:n.off!=null?Q(n.off-lat-m.t0):null}));
  for(let k=1;k<evs.length;k++)if(evs[k].on<evs[k-1].on+q)evs[k].on=evs[k-1].on+q;
  const spans=[]; // [début, fin, événement ou null]
  let tcur=0;
  evs.forEach((e,k)=>{if(e.on>tcur)spans.push([tcur,e.on,null]); const nx=evs[k+1]; let end=nx?nx.on:(e.of!=null?Math.max(e.on+q,e.of):(nowTk!=null?Math.max(e.on+q,nowTk):e.on+T.TPQ));
    if(nx&&e.of!=null&&nx.on-e.of>=T.TPQ)end=Math.max(e.on+q,Math.round((e.of-e.on)/(2*q))*2*q||q);
    if(!nx&&final&&e.of==null)end=Math.max(e.on+q,Math.round((end-e.on)/(2*q))*2*q);
    spans.push([e.on,end,e]); tcur=end;});
  if(nowTk!=null&&nowTk>tcur&&!final&&!(m.held))spans.push([tcur,nowTk,null]);
  // découpe aux barres de mesure (en partant de la position dans la mesure où l'on a commencé)
  const seg=[]; let pos=m.acc0;
  const beatOf=(e,cont)=>{const b=T.emptyBeat(S2); if(!e)return b; const n=e.n;
    if(!n.pos){if(n.chord){n.pos=placeChord(n.chord);} else {const p=pickPos(n.midi,m.last); n.pos=p?[p]:[]; if(p)m.last=p;}}
    n.pos.forEach(p=>{b.n[p.s]=cont?{f:p.f,ti:1}:{f:p.f};}); if(n.chord&&!cont)b.ch=n.chord; return b;};
  const BU=beatUnit(SONG.rh.sig).u;
  spans.forEach(([a0,b0,e])=>{let len=b0-a0, first=true;
    while(len>0){const room=e?M-(pos%M):Math.min(M-(pos%M),BU-(pos%BU)||BU), take=Math.min(len,room), ds=T.ticksToDurs(take)||[];
      ds.forEach(d=>{const b=beatOf(e,!first); b.d=d; seg.push(b); first=false;});
      pos+=take; len-=take; if(pos%M===0)seg.push({k:'bar',t:'|',man:1});}});
  const tl=T.emptyBeat(S2); tl.d=Object.assign({},P.dur);
  const it=D.items; it.length=0; it.push(...m.before,...seg);
  if(final){it.forEach(x=>{if(x.k==='bar'&&x.man&&seg.includes(x))delete x.man;}); if(it.length&&it[it.length-1].k==='bar'&&m.after.length&&m.after[0].k==='bar')it.pop(); it.push(...m.after); tail(); C.i=m.before.length+seg.length; fixCursor();}
  else{const rem=M-(pos%M); let ci=-1; // le reste de la mesure en cours est montré (silences provisoires) : on voit le temps avancer dedans
    if(rem){let p2=pos; while(p2===pos||p2%M){const take=Math.min(M-(p2%M),BU-(p2%BU)||BU); (T.ticksToDurs(take)||[]).forEach(d=>{const b=T.emptyBeat(S2); b.d=d; b._fut=1; if(ci<0)ci=it.length; it.push(b);}); p2+=take;} it.push({k:'bar',t:'|',man:1});}
    it.push(tl); C.i=ci>=0?ci:it.length-1; const last=m.notes[m.notes.length-1]; if(last&&last.pos&&last.pos[0])C.s=last.pos[0].s;}
  render();}
function showMicBar(){const b=document.createElement('div'); b.className='te-micbar'; b.innerHTML=`<span class="te-rec"></span><span class="te-mst">Décompte</span><span class="te-beats">${Array.from({length:MIC.n},(_,k)=>`<i>${k+1}</i>`).join('')}</span><b>…</b><span class="te-lvl"><i></i></span><span class="te-seg te-mmode" title="Plus petite durée écrite">${[['8','♪ croche'],['16','♬ double']].map(([k,l])=>`<button data-mg="${k}" aria-pressed="${(P.micGrid||'8')===k}">${l}</button>`).join('')}</span><span class="te-seg te-mmode">${[['notes','Notes'],['chords','Accords'],['auto','Auto']].map(([k,l])=>`<button data-mm="${k}" aria-pressed="${(P.micMode||'notes')===k}">${l}</button>`).join('')}</span><button data-micvis title="Métronome sonore ou seulement visuel (évite que le micro entende le clic)">${P.micVis?'👁 clic visuel':'🔔 clic sonore'}</button><button data-micstop>■ Arrêter</button>`;
  $('.te-main',root).appendChild(b); b.querySelector('[data-micstop]').addEventListener('click',e=>{e.stopPropagation(); micStop();});
  b.querySelectorAll('[data-mg]').forEach(x=>x.addEventListener('click',e=>{e.stopPropagation(); P.micGrid=x.dataset.mg; savePrefs(); b.querySelectorAll('[data-mg]').forEach(y=>y.setAttribute('aria-pressed',y===x));}));
  b.querySelectorAll('[data-mm]').forEach(x=>x.addEventListener('click',e=>{e.stopPropagation(); P.micMode=x.dataset.mm; savePrefs(); b.querySelectorAll('[data-mm]').forEach(y=>y.setAttribute('aria-pressed',y===x));}));
  b.querySelector('[data-micvis]').addEventListener('click',e=>{e.stopPropagation(); P.micVis=!P.micVis; savePrefs(); e.target.textContent=P.micVis?'👁 clic visuel':'🔔 clic sonore';});
}

/* ---------- fichiers : import Guitar Pro / MusicXML / texte, export MIDI / texte, impression ---------- */
let PRINT=false;
const AT_URL='https://cdn.jsdelivr.net/npm/@coderline/alphatab@1.3.1/dist/alphaTab.min.js';
function loadAlphaTab(){if(G.alphaTab&&G.alphaTab.importer)return Promise.resolve(G.alphaTab); if(O.alphaTab)return O.alphaTab(); return new Promise((ok,ko)=>{const s=document.createElement('script'); s.src=AT_URL; s.onload=()=>G.alphaTab?ok(G.alphaTab):ko(new Error('alphaTab')); s.onerror=()=>ko(new Error('réseau')); document.head.appendChild(s);});}
function filePop(btn){const R0=btn.getBoundingClientRect();
  const p=popAt(`<div class="te-lab">Importer</div><div class="te-grid" style="grid-template-columns:1fr"><button data-fa="imp" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 12px;white-space:normal;text-align:left;height:auto;min-width:0">📂 Ouvrir un fichier…<small style="display:block;color:var(--mu);font-weight:500;font-size:11.5px;white-space:normal;overflow-wrap:anywhere">Guitar Pro (.gp .gpx .gp5 .gp4 .gp3), MusicXML, texte</small></button></div>
    <div class="te-lab">Exporter</div><div class="te-grid" style="grid-template-columns:1fr 1fr"><button data-fa="mid">🎹 MIDI (.mid)</button><button data-fa="txt">📝 Texte (.txt)</button><button data-fa="pdf" style="grid-column:span 2">📄 Aperçu A4, imprimer / PDF</button><button data-fa="png" style="grid-column:span 2">🖼 Image PNG ${SEL?'de la sélection':'de la tablature'}</button></div>${G.TabEditorDemo?`<div class="te-lab">Exemple</div><div class="te-grid" style="grid-template-columns:1fr"><button data-fa="demo" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 12px;white-space:normal;text-align:left;height:auto">🎸 Ouvrir le morceau de démo<small style="display:block;color:var(--mu);font-weight:500;font-size:11.5px;white-space:normal">4 pistes (rythmique, solo, basse, batterie), tous les effets, sections et reprises</small></button></div>`:''}`,R0.left+R0.width/2,R0.bottom+4);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-fa]'); if(!b)return; e.stopPropagation(); closePop(); ({imp:pickFile,mid:exportMidi,txt:exportTxt,pdf:previewOpen,png:exportPng,demo:openDemoSong})[b.dataset.fa]();});}
function openDemoSong(){const dm=G.TabEditorDemo; if(!dm)return; const s=T.songFromAscii(dm.text); if(!s)return; const tt=$('[data-title]',root); const keep=tt.value; tt.value=''; setSong(s,dm.title); if(!tt.value)tt.value=keep; P.view='all'; savePrefs(); render(); toast('Morceau de démo ouvert · Ctrl+Z pour revenir',3000);}
function fileName(ext){return (($('[data-title]',root).value.trim()||'tablature').replace(/[\\/:*?"<>|]+/g,'-'))+'.'+ext;}
function download(data,name,type){const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type})); const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{a.remove(); URL.revokeObjectURL(url);},1500);}
function exportMidi(){download(T.toMidi(cleanSong()),fileName('mid'),'audio/midi'); toast('MIDI exporté');}
function exportTxt(){download(T.songToAscii(SONG).join('\n')+'\n',fileName('txt'),'text/plain;charset=utf-8'); toast('Texte exporté');}
function pickFile(){const inp=document.createElement('input'); inp.type='file'; inp.accept='.gp,.gpx,.gp3,.gp4,.gp5,.musicxml,.xml,.mxl,.txt,.tab,text/plain';
  inp.onchange=()=>{const f=inp.files&&inp.files[0]; if(f)importFile(f);}; inp.click();}
async function importFile(f){
  const name=f.name||'', ext=(name.split('.').pop()||'').toLowerCase();
  try{
    if(ext==='txt'||ext==='tab'){const txt=await f.text(); const s=T.songFromAscii(txt); if(!s)return toast('Aucune tablature reconnue dans ce texte'); setSong(s,name); return;}
    toast('Lecture du fichier…');
    const at=await loadAlphaTab(); const buf=new Uint8Array(await f.arrayBuffer());
    const sc=at.importer.ScoreLoader.loadScoreFromBytes(buf,new at.Settings());
    const s=songFromScore(sc); if(!s.tracks.length)return toast('Pas de piste de guitare, de basse ou de batterie dans ce fichier');
    setSong(s,sc.title||name.replace(/\.[^.]+$/,''));
  }catch(e){toast(/réseau/.test(e.message)?'Import impossible hors connexion (le lecteur Guitar Pro se télécharge à la première utilisation)':'Fichier non reconnu',3200);}}
function setSong(s,title){snap('Import'); SONG=Object.assign({ti:0},s); link(); SONG.tracks.forEach(tr=>{if(tr!==D)ensureTail(tr);}); C={i:0,s:0}; tail(); C={i:Math.max(0,T.nextBeatIdx(D.items,-1)),s:0}; SEL=null;
  if(title&&!$('[data-title]',root).value.trim())$('[data-title]',root).value=title;
  if(SONG.tracks.length>1)P.view='all'; render(); toast(SONG.tracks.length+' piste'+(SONG.tracks.length>1?'s importées':' importée'),2400);}
function songFromScore(sc){
  const mb=sc.masterBars, sig=mb.length?[mb[0].timeSignatureNumerator,mb[0].timeSignatureDenominator]:[4,4];
  const song={rh:{on:true,sig,tempo:Math.round(sc.tempo||90)},tracks:[]};
  const GMD={35:36,36:36,37:38,38:38,39:38,40:38,42:42,44:42,46:42,49:49,52:49,55:49,57:49,51:51,53:51,59:51,41:43,43:43,45:43,47:48,48:48,50:48};
  const pMidi=(tr,n)=>{const a=tr.percussionArticulations&&tr.percussionArticulations[n.percussionArticulation]; return a&&a.outputMidiNumber!=null?a.outputMidiNumber:n.percussionArticulation!=null&&n.percussionArticulation>=0?n.percussionArticulation:(n.realValue||0);};
  sc.tracks.forEach(tr=>{const st=tr.staves[0]; if(st&&st.isPercussion){ // batterie : une ligne par instrument
      const tun=T.DRUM_TUN.slice(), items=[]; let any=false;
      st.bars.forEach((bar,bi)=>{const m=mb[bi]; if(bi===0&&m&&m.isRepeatStart)items.push({k:'bar',t:'|:'});
        const v=bar.voices[0]; (v?v.beats:[]).forEach(b=>{const d={v:Math.min(32,Math.max(1,b.duration>0?b.duration:1))}; if(b.dots>0&&d.v<32)d.dot=1; if([3,5,6,7].includes(b.tupletNumerator))d.tu=b.tupletNumerator;
          const x={k:'beat',n:new Array(tun.length).fill(null),sp:1,d};
          if(!b.isRest)b.notes.forEach(n=>{const mm=pMidi(tr,n), lane=tun.indexOf(GMD[mm]); if(lane<0)return; const o={f:'x'}; if(mm===46||(n.accentuated||0)>0)o.ac=1; if(n.isGhost)o.g=1; x.n[lane]=o; any=true;});
          if(m&&m.section&&v.beats[0]===b){const sn=String(m.section.text||m.section.marker||'').trim(); if(sn)x.sec=sn;}
          items.push(x);});
        const nx=mb[bi+1], close=m&&m.repeatCount>0, open=nx&&nx.isRepeatStart;
        const bx={k:'bar',t:close&&open?':|:':close?':|':open?'|:':'|'}; if(bx.t==='|')bx.man=1; if(close&&m.repeatCount>2)bx.mk='x'+Math.min(9,m.repeatCount); items.push(bx);});
      if(any)song.tracks.push({name:tr.name||'Batterie',named:1,drum:1,tun,capo:0,items});
      return;}
    if(!st)return; const tun=(st.stringTuning&&st.stringTuning.tunings||st.tuning||[]).slice(); if(tun.length<3)return;
    const S=tun.length, items=[];
    st.bars.forEach((bar,bi)=>{const m=mb[bi]; if(bi===0&&m&&m.isRepeatStart)items.push({k:'bar',t:'|:'});
      const v=bar.voices[0]; (v?v.beats:[]).forEach(b=>{
        const d={v:Math.min(32,Math.max(1,b.duration>0?b.duration:1))}; if(b.dots>0&&d.v<32)d.dot=1; if([3,5,6,7].includes(b.tupletNumerator))d.tu=b.tupletNumerator;
        const x={k:'beat',n:new Array(S).fill(null),sp:1,d};
        if(!b.isRest)b.notes.forEach(n=>{const s=S-n.string; if(s<0||s>=S)return; let o;
          if(n.isDead)o={f:'x'}; else{o={f:Math.max(0,Math.min(T.MAXF,n.fret|0))}; if(n.isTieDestination)o.ti=1; if(n.isGhost)o.g=1; if(n.harmonicType>0)o.ha=1; if(n.vibrato>0)o.v=1;
            if(n.isHammerPullOrigin)o.lg=1; else if(n.slideOutType>0)o.sl=1;
            if(n.hasBend&&n.bendPoints&&n.bendPoints.length){const mx=Math.max(...n.bendPoints.map(q=>q.value)); const st2=Math.round(mx/2); if(st2>0)o.b=Math.min(3,st2);}}
          x.n[s]=o; if(n.isPalmMute)x.pm=1; if(n.isLetRing)x.lr=1;});
        let ch=null; try{ch=b.chord&&b.chord.name;}catch(e){} if(ch)x.ch=ch;
        try{const ly=b.lyrics&&b.lyrics.find(Boolean); if(ly&&String(ly).trim())x.ly=String(ly).trim();}catch(e){}
        const br={1:'↑',2:'↓',3:'⋰',4:'⋰'}[b.brushType]; if(br&&x.n.filter(Boolean).length>1)x.br=br;
        if(m&&m.section&&v.beats[0]===b){const sn=String(m.section.text||m.section.marker||'').trim(); if(sn)x.sec=sn;}
        items.push(x);});
      const nx=mb[bi+1], close=m&&m.repeatCount>0, open=nx&&nx.isRepeatStart;
      const bx={k:'bar',t:close&&open?':|:':close?':|':open?'|:':'|'}; if(bx.t==='|')bx.man=1; if(close&&m.repeatCount>2)bx.mk='x'+Math.min(9,m.repeatCount);
      items.push(bx);});
    song.tracks.push({name:tr.name||'',named:1,tun,capo:st.capo||0,items});});
  return song;}
/* ---------- aperçu A4 : pages, réglages, impression ---------- */
const PV_DEF={dens:'compact',scale:80,margin:12,diag:false,nums:true,head:true,all:true,per:0,secLine:false,secPage:false,cover:false,staff:false,lyr:true};
let PVO=null;
function pvSnapshot(o,pw){ // la tab rendue pour le papier, à largeur fixe, puis l'éditeur revient comme avant
  const keep={flow:P.flow,zoom:P.zoom,diag:P.diag,nums:P.nums,view:P.view,staff:P.staff,lyr:P.lyr}; P.flow='wrap'; P.zoom=o.scale/100; P.diag=o.diag; P.nums=o.nums; if(o.staff!=null)P.staff=o.staff; if(o.lyr!=null)P.lyr=o.lyr; if(SONG.tracks.length>1)P.view=o.all?'all':'one'; PRINT=true; PL={per:o.per||0,secLine:!!(o.secLine||o.secPage),dens:o.dens||'compact'};
  root.classList.add('te-printing'); root.style.setProperty('--te-pw',pw+'px'); render();
  const svg=$('.te-staff svg',root).cloneNode(true), L=LAY; const ys=(L.all?L.all.sysAll.slice():L.sys.map(s=>s.y)).map(v=>Math.max(0,v)), sec=L.all?L.all.sysSec:L.sys.map(s=>s.sec);
  const br=ys.map((y,i)=>({y,sec:!!sec[i]})); br.push({y:L.H,sec:false});
  if(L.all)L.all.tr.forEach(TL=>TL.sys.forEach(s=>{if(!ys.some(v=>Math.abs(v-s.y)<TL.g.u*2))br.push({y:s.y-TL.g.u*.3,sec:false,sub:true});})); br.sort((a,b)=>a.y-b.y);
  PRINT=false; PL={}; root.classList.remove('te-printing'); Object.assign(P,keep); render();
  return {svg,L,W:+svg.getAttribute('width'),H:+svg.getAttribute('height'),br:br.filter((b,i)=>!i||b.y>br[i-1].y)};}
function exportPng(){ // image de la tablature (ou de la sélection), fond blanc, pour un message
  const sel=SEL&&Object.assign({},SEL), keepSel=SEL; SEL=null; const sn=pvSnapshot({scale:100,diag:P.diag,nums:P.nums,all:P.view==='all'},1000); SEL=keepSel; render();
  const {svg,L}=sn; let x0=0, y0=0, w=sn.W, h=sn.H;
  if(sel){const pos=L.pos||(L.all&&L.all.tr[SONG.ti].pos), sys=L.sys, pa=pos[sel.a], pb=pos[sel.b]; if(pa&&pb){const s0=sys[pa.si], s1=sys[pb.si], ys=L.all?L.all.sysAll:sys.map(s=>s.y), nx=ys[pb.si+1];
      y0=Math.max(0,(L.all?ys[pa.si]:s0.y)); h=(nx!=null?nx:sn.H)-y0; if(pa.si===pb.si){x0=Math.max(0,pa.x-L.g.u*.4); w=Math.min(sn.W,pb.x+pb.w+L.g.u*.4)-x0; const lab=s0.x0; if(x0>lab){/* garde les noms des cordes */}}}}
  svg.setAttribute('viewBox',`${x0} ${y0} ${w} ${h}`); svg.setAttribute('width',w); svg.setAttribute('height',h);
  const k=2, pad=16, cv=document.createElement('canvas'); cv.width=Math.round((w+pad*2)*k); cv.height=Math.round((h+pad*2)*k); const cx=cv.getContext('2d');
  const img=new Image(); img.onload=()=>{cx.fillStyle='#000'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(img,pad*k,pad*k,w*k,h*k);
      const d=cx.getImageData(0,0,cv.width,cv.height), a=d.data; // inversion + rotation de teinte de 180° : fond blanc, couleurs conservées
      for(let i=0;i<a.length;i+=4){const r=255-a[i], g=255-a[i+1], b=255-a[i+2], m=(Math.max(r,g,b)+Math.min(r,g,b)); a[i]=m-r; a[i+1]=m-g; a[i+2]=m-b;}
      cx.putImageData(d,0,0); cv.toBlob(bl=>{if(!bl)return toast('Image impossible'); download(bl,fileName('png'),'image/png'); toast('Image enregistrée');},'image/png');};
  img.onerror=()=>toast('Image impossible');
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));}
let BOOK=null; // livret : plusieurs morceaux à la suite, avec un sommaire
function previewOpen(book){closePop(); PVO=Object.assign({},PV_DEF,P.pv&&P.pv.dens?P.pv:{}); let pv=$('.te-preview',root); if(!pv){pv=document.createElement('div'); pv.className='te-preview'; root.appendChild(pv);
  pv.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation(); const d=b.dataset;
    if(d.pvx!=null)return previewClose(); if(d.pvp!=null)return previewPrint();
    if(d.pvs)PVO.scale=clamp(PVO.scale+(+d.pvs),60,160); if(d.pvm)PVO.margin=clamp(PVO.margin+(+d.pvm),5,25); if(d.pvq){const q=(PVO.per||0)+(+d.pvq); PVO.per=q<=1?(+d.pvq>0?2:0):Math.min(8,q);}
    if(d.pvt){PVO[d.pvt]=!PVO[d.pvt];} if(d.pvd)PVO.dens=d.pvd; P.pv=PVO; savePrefs(); previewBuild();});}
  BOOK=Array.isArray(book)&&book.length?book:null; pv.hidden=false; previewBuild();}
function previewClose(){const pv=$('.te-preview',root); if(pv)pv.hidden=true; if(BOOK){const b=BOOK; BOOK=null; if(b.onClose)b.onClose();}}
function coverHtml(){ // page de garde : plan, grille d'accords, diagrammes
  const ct=chordTrack(), secs=sectionList(); let grid='', diags='';
  if(ct){const ms=T.measures(Object.assign({},ct,{rh:SONG.rh})); const rows=[]; let prev=null, curSec=null;
    ms.forEach((m,mi)=>{if(!m.beats)return; const cs=[]; for(let i=m.a;i<m.b;i++){const x=ct.items[i]; if(x&&x.k==='beat'&&x.ch)cs.push(x.ch);}
      const sc=secs.find(q=>q.m===mi); if(sc||!curSec){curSec={n:sc?sc.n:'',bars:[]}; rows.push(curSec);}
      const bx=ct.items[m.b], mk=bx&&bx.mk?T.markTxt(bx.mk):''; curSec.bars.push({c:cs.length?cs:[prev?'%':'—'],rs:!!(ct.items[m.a-1]&&/\|:/.test(ct.items[m.a-1].t||'')),re:!!(bx&&/:\|/.test(bx.t||'')),mk}); if(cs.length)prev=cs[cs.length-1];});
    grid=rows.map(r=>`<div class="te-cg"><div class="te-cgn">${esc(r.n||'')}</div><div class="te-cgb">${r.bars.map(b=>`<span class="${b.rs?'rs ':''}${b.re?'re':''}">${b.c.map(esc).join(' <i>/</i> ')}${b.mk?`<em>${esc(b.mk)}</em>`:''}</span>`).join('')}</div></div>`).join('');
    const names=[...new Set(ct.items.filter(x=>x.k==='beat'&&x.ch).map(x=>x.ch))];
    if(!ct.drum)diags=names.map(n=>{const sh=withTrack(ct,()=>shapeOf(n)); return sh?`<figure><figcaption>${esc(n)}</figcaption>${diagSvg(sh)}</figure>`:'';}).join('');}
  const plan=secs.map(q=>`<span>${esc(q.n)} <small>m. ${q.m+(SONG.tracks.some(tr=>tr.items[0]&&tr.items[0].k==='bar')?0:1)}</small></span>`).join('<i>→</i>');
  const tr=SONG.tracks.map((x,k)=>`<li><b>${esc(trName(k))}</b> — ${x.drum?'batterie':esc((T.presetOf(x.tun)||{n:x.tun.length+' cordes'}).n+' ('+T.labelsFor(x).slice().reverse().join(' ')+')')}${x.capo?' · capo '+x.capo:''}</li>`).join('');
  return `<div class="te-cov"><h2>Pistes</h2><ul>${tr}</ul>${plan?`<h2>Plan</h2><div class="te-plan">${plan}</div>`:''}${grid?`<h2>Grille d’accords</h2>${grid}`:''}${diags?`<h2>Accords</h2><div class="te-dg">${diags}</div>`:''}</div>`;}
function songPages(o,title){ // pages d'un morceau : [{head, cover, svg:{el,a,b,W}}]
  const PW=1000, m=o.margin, cwMm=210-2*m; const {svg,W,br}=pvSnapshot(o,PW+24), ppm=W/cwMm;
  const labs=T.labelsFor(D).slice().reverse().join(' ');
  const sub=[SONG.tracks.length>1?SONG.tracks.map((tr,k)=>trName(k)).join(' · '):D.drum?'Batterie':'Accordage '+labs, D.capo?'Capo '+D.capo:'', RH()?SONG.rh.sig.join('/')+' · ♩ = '+SONG.rh.tempo:''].filter(Boolean).join('   ·   ');
  const head=`<div class="te-a4h"><b>${esc(title)}</b><span>${esc(sub)}</span></div>`;
  const headMm=o.head&&!o.cover?20:0, footMm=8, cuts=[], end0=br[br.length-1].y; let y0=0;
  while(y0<end0-1){const avail=(297-2*m-footMm-(cuts.length?0:headMm))*ppm; let end=null;
    for(const b of br){if(b.sub||b.y<=y0+1)continue; if(b.y-y0>avail)break; end=b.y; if(o.secPage&&b.sec&&b.y>y0+1)break;}
    if(end==null)for(const b of br){if(b.y<=y0+1)continue; if(b.y-y0>avail)break; end=b.y;} // système plus haut qu'une page : on coupe entre deux pistes
    if(end==null)end=(br.find(b=>b.y>y0+1)||br[br.length-1]).y; cuts.push([y0,end]); y0=end;}
  if(!cuts.length)cuts.push([0,end0]);
  const out=[]; if(o.cover)out.push({html:head+coverHtml(),title});
  cuts.forEach(([a,b],k)=>out.push({html:k===0&&o.head&&!o.cover?head:'',svg:{el:svg,a,b,W},title}));
  return out;}
function previewBuild(){const pv=$('.te-preview',root), o=PVO, m=o.margin, pct=x=>(x/210*100).toFixed(3)+'%';
  let pages=[];
  if(BOOK){const keep={S:SONG,t:$('[data-title]',root).value}, toc=[];
    BOOK.forEach((it,i)=>{SONG=songOf(JSON.parse(JSON.stringify(it.doc))); link(); SONG.tracks.forEach(tr=>ensureTail(tr)); C={i:0,s:0}; SEL=null; const ps=songPages(o,it.title||('Morceau '+(i+1))); toc.push({t:it.title||'',sub:it.sub||'',p:pages.length+2}); pages.push(...ps);});
    SONG=keep.S; link(); C={i:Math.max(0,T.nextBeatIdx(D.items,-1)),s:0}; $('[data-title]',root).value=keep.t; render();
    pages.unshift({html:`<div class="te-a4h"><b>${esc(BOOK.title||'Livret de tablatures')}</b><span>${BOOK.length} morceau${BOOK.length>1?'x':''}</span></div><div class="te-toc">${toc.map((q,i)=>`<div><span>${i+1}.</span><b>${esc(q.t)}</b>${q.sub?`<small>${esc(q.sub)}</small>`:''}<i></i><em>${q.p}</em></div>`).join('')}</div>`,title:BOOK.title||'Livret'});}
  else pages=songPages(o,$('[data-title]',root).value.trim()||'Tablature');
  const NP=pages.length;
  const pageHtml=pages.map((pg,k)=>`<div class="te-a4" style="padding:${pct(m)}"><div class="te-a4in">${pg.html}${pg.svg?`<div class="te-a4s" data-pg="${k}"></div>`:''}<div class="te-a4f">${esc(pg.title)} — ${k+1} / ${NP}</div></div></div>`).join('');
  const tg=(k,l,ti)=>`<button data-pvt="${k}" aria-pressed="${!!o[k]}" title="${ti||''}">${l}</button>`, hasLy=BOOK||SONG.tracks.some(tr=>tr.items.some(x=>x.ly));
  pv.innerHTML=`<div class="te-pvbar"><b>${BOOK?'Livret A4':'Aperçu A4'}</b><span class="te-pvn">${NP} page${NP>1?'s':''}</span>
      <span class="te-seg"><button class="ic" data-pvs="-10" title="Plus petit">−</button><b class="te-pvv">Taille ${o.scale} %</b><button class="ic" data-pvs="10" title="Plus grand">＋</button></span>
      <span class="te-seg"><button class="ic" data-pvq="-1" title="Moins de mesures par ligne">−</button><b class="te-pvv">${o.per?'≤ '+o.per+' mesures / ligne':'Mesures : auto'}</b><button class="ic" data-pvq="1" title="Plus de mesures par ligne">＋</button></span>
      <span class="te-seg" role="group" title="Espacement des cordes et des lignes">${Object.keys(DENS).map(k=>`<button data-pvd="${k}" aria-pressed="${(o.dens||'compact')===k}">${DENS[k].l}</button>`).join('')}</span>
      <span class="te-seg"><button class="ic" data-pvm="-2" title="Marges plus fines">−</button><b class="te-pvv">Marges ${o.margin} mm</b><button class="ic" data-pvm="2" title="Marges plus larges">＋</button></span>
      <span style="flex:1"></span><button class="te-ok" data-pvp>🖨 Imprimer / PDF</button><button data-pvx title="Fermer (Échap)">✕</button>
      <div class="te-pvopt">${tg('cover','📋 Page de garde','Plan, grille d’accords et diagrammes en première page')}${tg('head','En-tête')}${tg('secLine','Section à la ligne','Chaque section commence une nouvelle ligne')}${tg('secPage','Section → nouvelle page','Chaque section commence une nouvelle page')}${tg('staff','𝄞 Portée','Notes sur une portée au-dessus de la tab')}${hasLy?tg('lyr','Paroles'):''}${tg('nums','N° de mesure')}${tg('diag','Diagrammes')}${BOOK||SONG.tracks.length>1?tg('all','Toutes les pistes'):''}</div></div>
    <div class="te-pages">${pageHtml}</div>`;
  pages.forEach((pg,k)=>{if(!pg.svg)return; const {el,a,b,W}=pg.svg, s=el.cloneNode(true); s.setAttribute('viewBox',`0 ${a} ${W} ${b-a}`); s.removeAttribute('width'); s.removeAttribute('height'); s.setAttribute('preserveAspectRatio','xMidYMin meet');
    s.style.width='100%'; s.style.height='auto'; s.style.aspectRatio=W+' / '+(b-a); pv.querySelector(`[data-pg="${k}"]`).appendChild(s);});}
function booklet(list,opt){ // TabEditor.booklet([{title, doc|lines, sub}], {title, onClose})
  const L=(list||[]).map(x=>({title:x.title,sub:x.sub,doc:x.doc||(x.lines||x.text?T.songFromAscii(x.lines||x.text):null)})).filter(x=>x.doc&&x.doc.tracks&&x.doc.tracks.length);
  if(!L.length)return false; const wasHidden=!root||root.hidden;
  if(wasHidden)open({doc:L[0].doc,title:L[0].title,tour:false}); L.title=opt&&opt.title; L.onClose=()=>{if(wasHidden){root.hidden=true;} if(opt&&opt.onClose)opt.onClose();};
  previewOpen(L); return true;}
function previewPrint(){root.classList.add('te-pvprint'); const done=()=>{G.removeEventListener('afterprint',done); root.classList.remove('te-pvprint');}; G.addEventListener('afterprint',done); setTimeout(()=>{try{G.print();}catch(e){done();}},60);}
function printTab(){
  $('.te-printhead',root).textContent=$('[data-title]',root).value.trim(); const keep={flow:P.flow,zoom:P.zoom}; P.flow='wrap'; P.zoom=1; PRINT=true; root.classList.add('te-printing'); closePop(); render();
  const done=()=>{G.removeEventListener('afterprint',done); PRINT=false; root.classList.remove('te-printing'); P.flow=keep.flow; P.zoom=keep.zoom; render();};
  G.addEventListener('afterprint',done); setTimeout(()=>{try{G.print();}catch(e){done();}},60);}

/* ---------- ligne de basse générée ---------- */
const BPAT=[['root1','Fondamentale tenue','Une note par accord, tenue'],['root4','Noires','La fondamentale à chaque temps'],['root8','Croches','La fondamentale en croches, façon rock'],['r5','Fondamentale – quinte','Blanches qui alternent fondamentale et quinte'],['oct','Octaves','Fondamentale et octave en croches, façon disco'],['walk','Marche','Notes de l’accord et une note d’approche vers l’accord suivant']];
function chordTrack(){let best=null, n=0; SONG.tracks.forEach(tr=>{const c=tr.items.filter(x=>x.k==='beat'&&x.ch).length; if(c>n){n=c; best=tr;}}); return best;}
function bassDlg(){const hasGrid=!!(O.grid&&O.grid.secs&&O.grid.secs.length), ct=chordTrack();
  if(!hasGrid&&!ct)return toast('Écris d’abord des noms d’accords au-dessus de la tab (touche A)',3000);
  let src=hasGrid?'grid':'tab', pat=P.bpat||'root4', str=4;
  const d=dlg(`<h3>Ligne de basse <button class="ic" data-x>✕</button></h3>
    <div class="te-lab">À partir de</div><div class="te-mode">${hasGrid?'<button data-src="grid">La grille de basse du morceau</button>':''}${ct?'<button data-src="tab">Les accords de la tab</button>':''}</div>
    <div class="te-lab">Motif</div><div class="te-bgrid">${BPAT.map(([id,l,ti])=>`<button data-bp="${id}" title="${esc(ti)}"><b>${esc(l)}</b><small>${esc(ti)}</small></button>`).join('')}</div>
    <div class="te-lab">Basse</div><div class="te-mode"><button data-str="4">4 cordes</button><button data-str="5">5 cordes</button></div>
    <p style="margin:0;color:var(--mu);font-size:12.5px">Crée une piste « Basse (générée) », ou la remplace si elle existe déjà. Les sections et les accords sont recopiés. Tout reste modifiable ensuite.</p>
    <div style="display:flex;justify-content:flex-end"><button class="te-ok" data-bok>Créer la ligne de basse</button></div>`);
  const upd=()=>{$$('[data-src]',d).forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===src)); $$('[data-bp]',d).forEach(b=>b.setAttribute('aria-pressed',b.dataset.bp===pat)); $$('[data-str]',d).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.str===str));}; upd();
  d.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation();
    if(b.dataset.src)src=b.dataset.src; else if(b.dataset.bp)pat=b.dataset.bp; else if(b.dataset.str)str=+b.dataset.str; else if(b.hasAttribute('data-x'))return closeDlg();
    else if(b.hasAttribute('data-bok')){closeDlg(); P.bpat=pat; savePrefs(); makeBass(src,pat,str); return;} upd();});}
function makeBass(src,pat,str){
  const g=O.grid; snap('Ligne de basse');
  if(!SONG.rh||!SONG.rh.on){const sig=src==='grid'&&g.meter?[+g.meter||4,4]:[4,4]; SONG.tracks.forEach(tr=>tr.items.forEach(x=>{if(T.isBeat(x)&&!x.d)x.d=T.durFromCols(T.beatW(x)+Math.max(1,x.sp||1));})); SONG.rh={on:true,sig,tempo:(SONG.rh&&SONG.rh.tempo)||O.tempo||90}; link(); SONG.tracks.forEach(tr=>{tr.rh=SONG.rh; T.normBars(tr,P.dur);});}
  const sig=SONG.rh.sig, segs=src==='grid'?T.gridSegs(g,sig):T.chordSegs(chordTrack().items,SONG.rh);
  if(!segs.length){H.pop(); return toast('Aucun accord reconnu');}
  const tun=(T.PRESETS.find(p=>p.id===(str===5?'bass5':'bass4'))).m.slice();
  const items=T.genBass(segs,pat,tun,sig);
  let tr=SONG.tracks.find(x=>x.gen);
  if(!tr){tr={name:'Basse (générée)',named:1,gen:1,tun,capo:0,items:[]}; SONG.tracks.push(tr); SONG.tracks.forEach(t2=>{if(t2.name)t2.named=1;}); if(!SONG.tracks[0].name)SONG.tracks[0].name='Guitare';}
  tr.tun=tun; tr.items=items; link(); ensureTail(tr); setTrack(SONG.tracks.indexOf(tr)); P.view='all'; savePrefs(); render();
  toast('Ligne de basse créée : '+BPAT.find(x=>x[0]===pat)[1].toLowerCase()+(src==='grid'?', depuis la grille':''),2600);}

/* ---------- lecture et mode travail ---------- */
const WK_DEF={loop:false,metro:false,count:false,speed:100,prog:false,drums:false,bass:false};
const WK=()=>Object.assign({},WK_DEF,P.work||{});
let NOISE=null;
function noiseBuf(a){if(!NOISE){const len=a.sampleRate; NOISE=a.createBuffer(1,len,a.sampleRate); const d=NOISE.getChannelData(0); for(let i=0;i<len;i++)d[i]=Math.random()*2-1;} return NOISE;}
function env(a,node,t,peak,dec,dest){const g=a.createGain(); g.gain.setValueAtTime(peak,t); g.gain.exponentialRampToValueAtTime(.001,t+dec); node.connect(g); g.connect(dest); return g;}
function click(a,t,acc,dest){const o=a.createOscillator(); o.type='square'; o.frequency.value=acc?1900:1300; env(a,o,t,acc?.16:.09,.035,dest); o.start(t); o.stop(t+.05);}
function drum(a,kind,t,dest,vel){vel=vel||1;
  if(kind==='t'||kind==='f'){const o=a.createOscillator(); o.type='sine'; const f0=kind==='t'?220:130; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f0*.55,t+.25); env(a,o,t,.6*vel,.38,dest); o.start(t); o.stop(t+.42); return;}
  if(kind==='c'||kind==='r'){const n=a.createBufferSource(); n.buffer=noiseBuf(a); const f=a.createBiquadFilter(); f.type='highpass'; f.frequency.value=kind==='c'?4500:8000; n.connect(f); env(a,f,t,(kind==='c'?.3:.14)*vel,kind==='c'?1.1:.35,dest); n.start(t,Math.random()*.4); n.stop(t+1.2);
    if(kind==='r'){const o=a.createOscillator(); o.type='triangle'; o.frequency.value=3100; env(a,o,t,.05*vel,.3,dest); o.start(t); o.stop(t+.32);} return;}
  if(kind==='k'){const o=a.createOscillator(); o.frequency.setValueAtTime(130,t); o.frequency.exponentialRampToValueAtTime(42,t+.12); env(a,o,t,.9*vel,.32,dest); o.start(t); o.stop(t+.35); return;}
  const n=a.createBufferSource(); n.buffer=noiseBuf(a); const f=a.createBiquadFilter(); f.type='highpass'; f.frequency.value=kind==='h'?7000:1200; n.connect(f);
  env(a,f,t,(kind==='h'?.13:.42)*vel,kind==='h'?.045:.16,dest); n.start(t,Math.random()*.5); n.stop(t+.2);
  if(kind==='s'){const o=a.createOscillator(); o.frequency.value=190; env(a,o,t,.25*vel,.09,dest); o.start(t); o.stop(t+.12);}}
function bassNote(a,m,t,dur,dest){const o=a.createOscillator(); o.type='triangle'; o.frequency.value=440*Math.pow(2,(m-69)/12); const f=a.createBiquadFilter(); f.type='lowpass'; f.frequency.value=700; o.connect(f);
  const g=a.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.42,t+.01); g.gain.setTargetAtTime(.28,t+.03,.08); g.gain.setTargetAtTime(0,t+Math.max(.06,dur-.04),.03); f.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+.2);}
/* position en ticks de chaque temps d'une piste (mode mesuré) */
function tickMap(tr){const out=[]; let t=0; tr.items.forEach((x,i)=>{if(x.k!=='beat')return; out[i]=t; if(!(i===tr.items.length-1&&T.isEmpty(x)))t+=T.ticksOf(x.d);}); return {at:out,end:t};}
function beatUnit(sig){const comp=sig[1]===8&&sig[0]%3===0&&sig[0]>3; return {u:T.TPQ*4/sig[1]*(comp?3:1),n:comp?sig[0]/3:sig[0],comp};}
function playToggle(fromStart){
  if(play){stopPlay(); return;}
  const a=ac(); if(!a)return toast('Audio indisponible');
  const out=a.createGain(); out.connect(a.destination);
  const W=WK(); play={out,W,speed:W.speed,pass:0,raf:0,seq:[],cur:null,start:a.currentTime+.1,ends:0};
  const RHm=RH();
  if(RHm){const tm=tickMap(D), it=items();
    let i0=SEL?SEL.a:C.i; while(i0<it.length&&!T.isBeat(it[i0]))i0++; if(fromStart||i0>=it.length-1&&T.isEmpty(it[it.length-1])&&i0===it.length-1)i0=T.nextBeatIdx(it,-1);
    let i1=SEL?SEL.b:it.length-1; while(i1>0&&!T.isBeat(it[i1]))i1--;
    const ends=SONG.tracks.map(tr=>tickMap(tr).end), endAll=SEL?tm.at[i1]+(isTail(i1)?0:T.ticksOf(it[i1].d)):Math.max(...ends);
    play.range=[tm.at[i0]||0,Math.max((tm.at[i0]||0)+1,endAll)];}
  else{const it=items(); let i0=SEL?SEL.a:C.i; if(fromStart||(T.isEmpty(it[i0])&&i0===it.length-1))i0=0; play.range=[i0,SEL?SEL.b:it.length-1];}
  let t=play.start;
  if(W.count&&RHm){const sig=SONG.rh.sig, bu=beatUnit(sig), sec=bu.u/T.TPQ*60/(SONG.rh.tempo*play.speed/100); for(let q=0;q<bu.n;q++)click(a,t+q*sec,q===0,out); t+=bu.n*sec;}
  schedulePass(t);
  const tick=()=>{if(!play)return; const now=a.currentTime; let cur=null; for(const [i,tt] of play.seq){if(tt<=now)cur=i; else break;} if(cur!==play.cur){play.cur=cur; drawPlay();}
    if(now>play.ends-.35){if(play.W.loop){if(play.W.prog&&play.pass>0&&play.speed<100){play.speed=Math.min(100,play.speed+5); updHead();} schedulePass(play.ends);} else if(now>=play.ends+.25){stopPlay(); return;}}
    play.raf=requestAnimationFrame(tick);};
  tick(); updHead();}
function schedulePass(t0){
  const a=ac(), out=play.out, W=play.W; play.pass++;
  if(RH()){const rh=SONG.rh, spd=rh.tempo*play.speed/100, sec=tk=>tk/T.TPQ*60/spd, [r0,r1]=play.range;
    const seq=[];
    SONG.tracks.forEach(tr=>{if(tr.mute&&tr!==D)return; const tm=tickMap(tr); tr.items.forEach((b,i)=>{if(b.k!=='beat')return; const tk=tm.at[i]; if(tk<r0||tk>=r1||(i===tr.items.length-1&&T.isEmpty(b)))return;
      const tt=t0+sec(tk-r0); if(tr===D)seq.push([i,tt]); if(!T.isEmpty(b)&&!tr.mute)withTrack(tr,()=>beatSound(b,tt,out));});});
    const sig=rh.sig, bu=beatUnit(sig), M=T.measTicks(sig);
    if(W.metro||W.drums){for(let tk=Math.ceil(r0/bu.u)*bu.u;tk<r1;tk+=bu.u){const tt=t0+sec(tk-r0), inM=Math.round((tk%M)/bu.u), first=inM===0;
      if(W.metro)click(a,tt,first,out);
      if(W.drums&&!SONG.tracks.some(tr=>tr.drum&&!tr.mute)){const n=bu.n, kick=first||(n===4&&inM===2)||(n>=6&&inM===Math.floor(n/2)), snare=!kick&&(n===3?true:inM%2===1);
        if(kick)drum(a,'k',tt,out); if(snare)drum(a,'s',tt,out,n===3?.6:1);
        const sub=bu.comp?3:2; for(let q=0;q<sub;q++)drum(a,'h',tt+q*sec(bu.u/sub),out,q?.6:1);}}}
    if(W.bass){const ch=[]; SONG.tracks.forEach(tr=>{const tm=tickMap(tr); tr.items.forEach((b,i)=>{if(b.k==='beat'&&b.ch){const P2=T.parseChord(b.ch); if(P2)ch.push([tm.at[i],P2.bass]);}});});
      ch.sort((x,y)=>x[0]-y[0]);
      if(ch.length){const step=bu.n>=4&&!bu.comp?bu.u*2:bu.u*(bu.comp?1:1); for(let tk=Math.floor(r0/step)*step;tk<r1;tk+=step){if(tk<r0)continue; let pc=null; for(const [ct,b] of ch){if(ct<=tk)pc=b; else break;} if(pc==null)continue;
        const m=28+((pc-4+12)%12); bassNote(a,m,t0+sec(tk-r0),sec(step)*.92,out);}}}
    seq.sort((x,y)=>x[1]-y[1]); play.seq=play.seq.filter(([,tt])=>tt>a.currentTime-1).concat(seq); play.ends=t0+sec(r1-r0);}
  else{const it=items(), [i0,i1]=play.range, col=.105*100/play.speed; let t=t0;
    for(let i=i0;i<=i1&&i<it.length;i++){const b=it[i]; if(!T.isBeat(b))continue; if(i===it.length-1&&T.isEmpty(b))break; play.seq.push([i,t]); if(!T.isEmpty(b))beatSound(b,t,out); t+=(T.beatW(b)+Math.max(1,b.sp||1))*col*1.6;}
    play.ends=t;}}
function withTrack(tr,fn){const s=D; D=tr; try{return fn();}finally{D=s;}}
function stopPlay(){if(!play)return; cancelAnimationFrame(play.raf); const o=play.out; play=null; try{o.gain.setTargetAtTime(0,AC.currentTime,.02); setTimeout(()=>{try{o.disconnect();}catch(e){}},200);}catch(e){} render();}
function workPop(btn){const R0=btn.getBoundingClientRect(); const W=WK();
  const tg=(k,l,ti)=>`<button data-wk="${k}" aria-pressed="${!!W[k]}" title="${ti||''}">${l}</button>`;
  const p=popAt(`<div class="te-lab">Mode travail</div>
    <div class="te-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">${tg('loop','⟳ Boucle','La sélection, ou tout depuis le curseur')}${tg('count','1-2-3-4 Décompte','Une mesure de clics avant de jouer')}${tg('metro','♩ Métronome')}${tg('drums','🥁 Batterie')}${tg('bass','Basse sur les accords','Fondamentale des accords écrits au-dessus')}${tg('prog','↗ Tempo progressif','+5 % à chaque tour de boucle, jusqu’à 100 %')}</div>
    <div class="te-lab">Vitesse</div><div class="te-step"><button class="ic" data-ws="-5">−</button><b data-wv style="min-width:56px;text-align:center">${W.speed} %</b><button class="ic" data-ws="5">＋</button><input data-wr type="range" min="30" max="120" step="5" value="${W.speed}" style="flex:1;min-width:110px"></div>
    <p style="margin:0;color:var(--mu);font-size:12px;max-width:300px">${RH()?'Le tempo écrit reste '+SONG.rh.tempo+'. Avec le tempo progressif, la vitesse remonte de 5 % à chaque tour.':'Métronome, batterie et basse demandent le mode mesuré (bouton du rythme).'}</p>`,R0.left+R0.width/2,R0.bottom+4);
  const save=()=>{P.work=W; savePrefs(); updHead();};
  p.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation();
    if(b.dataset.wk){const k=b.dataset.wk; W[k]=!W[k]; if(k==='prog'&&W.prog){W.loop=true; if(W.speed>=100)W.speed=70; p.querySelector('[data-wk=loop]').setAttribute('aria-pressed',true); p.querySelector('[data-wv]').textContent=W.speed+' %'; p.querySelector('[data-wr]').value=W.speed;} b.setAttribute('aria-pressed',!!W[k]); save(); if(play)play.W=Object.assign({},W);}
    else if(b.dataset.ws){W.speed=clamp(W.speed+(+b.dataset.ws),30,120); p.querySelector('[data-wv]').textContent=W.speed+' %'; p.querySelector('[data-wr]').value=W.speed; save();}});
  p.querySelector('[data-wr]').addEventListener('input',e=>{W.speed=+e.target.value; p.querySelector('[data-wv]').textContent=W.speed+' %'; save();});}
/* ---------- mise en page de la portée ---------- */
const DENS={compact:{rg:1.22,h:.86,gap:.55,rb:3.05,l:'Compact'},normal:{rg:1.42,h:1,gap:1,rb:3.3,l:'Normal'},large:{rg:1.68,h:1.15,gap:1.45,rb:3.5,l:'Aéré'}};
const densOf=()=>DENS[(PRINT&&PL.dens)||P.dens]||DENS.normal;
let NOSEC=false; // vue « Tout » : le nom des sections n'est écrit qu'au-dessus de la première piste
function geom(){const narrow=root.clientWidth<700, u=(narrow?15:19)*P.zoom, dn=densOf(), rh=RH(), fxr=(D.items.some(x=>x.pm)?1:0)+(D.items.some(x=>x.lr)?1:0)+(D.items.some(x=>x.tq)?1:0);  const secH=D.items.some(x=>x.sec)&&!NOSEC?1:0; const diagH=P.diag&&D.items.some(x=>x.ch)?3:0, ly=P.lyr!==false&&D.items.some(x=>x.ly)?1.5:0, st=!!P.staff&&!D.drum, sp=u*.5, stA=sp*6.5, stH=st?stA+4*sp+sp*5:0; return {u,fxr,ly,st,sp,stA,stH,dn,cw:u*.62,rg:u*dn.rg,lw:u*1.9,top:u*(2.7+fxr*.62+secH*1.1+diagH)+stH,bot:(rh?u*dn.rb:u*1.2)+ly*u,gap:u*1.1*dn.gap,np:u*.55,rh};}
function itemW(it,g){
  if(it.k==='bar')return {'|':g.u*.95,'||':g.u*1.15,'|:':g.u*1.5,':|':g.u*1.5,':|:':g.u*2.1}[it.t]||g.u;
  if(g.rh&&MIC)return Math.max(g.u*.9,T.ticksOf(it.d||P.dur)/T.TPQ*g.u*3.4);
  const hf=g.dn?g.dn.h:1;
  if(g.rh)return T.beatW(it)*g.cw+g.u*(.72+1.05*Math.sqrt(T.ticksOf(it.d||P.dur)/T.TPQ))*hf;
  return T.beatW(it)*g.cw+(g.np*2+(Math.max(1,it.sp||1)-1)*g.u*.42)*hf;}
function sysTop(g,it,ks,nosec){let tq=0,pm=0,lr=0,sec=0,ch=0,dg=0;
  for(const k of ks){const x=it[k]; if(!x)continue; if(x.k==='bar'){if(x.mk)ch=1; continue;} if(x.tq)tq=1; if(x.pm)pm=1; if(x.lr)lr=1; if(x.sec&&!nosec)sec=1;
    if(x.ch||x.br||x.mk){ch=1; if(x.ch&&P.diag)dg=1;} else if(!PRINT&&!ch&&guessOf(x))ch=1;}
  return {tq,pm,lr,fx:tq+pm+lr,sec,top:g.u*(1.35+(ch?1.15:0)+(tq+pm+lr)*.72+(tq+pm+lr?.75:0)+(sec?1.2:0)+(dg?2.9:0))+g.stH};}
let PL={}; // mise en page papier : per (mesures par ligne), secLine (section à la ligne)
function layout(){
  const g=geom(), el=$('.te-staff',root), SC=P.flow==='scroll'&&!PRINT, W0=Math.max(260,el.clientWidth-24), x0=g.lw+g.u*.3, avail=SC?1e9:W0-x0-g.u*.6, sigW=g.rh?g.u*1.7:0;
  const it=items(), sys=[]; let cur={idx:[],w:0,nm:0};
  const tailOnly=PRINT&&it.length>1&&isTail(it.length-1)&&it[it.length-2].k==='bar'; // la mesure vide de saisie ne s'imprime pas
  const N=tailOnly?it.length-1:it.length, paper=PRINT&&(PL.per||PL.secLine);
  for(let i=0;i<N;){
    let j=i, mw=0; while(j<N){mw+=itemW(it[j],g); if(it[j].k==='bar'){j++; break;} j++;}
    const av=avail-(sys.length?0:sigW), first=it.slice(i,j).find(T.isBeat);
    if(paper){if(cur.nm&&((PL.per&&cur.nm>=PL.per)||(PL.secLine&&first&&first.sec)||cur.w+mw>av)){sys.push(cur); cur={idx:[],w:0,nm:0};}
      for(let k=i;k<j;k++){cur.idx.push(k); cur.w+=itemW(it[k],g);} if(first)cur.nm++; i=j; continue;}
    if(cur.idx.length&&cur.w+mw>av){sys.push(cur); cur={idx:[],w:0,nm:0};}
    for(let k=i;k<j;k++){const w=itemW(it[k],g); if(cur.idx.length&&cur.w+w>avail-(sys.length?0:sigW)){sys.push(cur); cur={idx:[],w:0,nm:0};} cur.idx.push(k); cur.w+=w;}
    cur.nm++; i=j;}
  if(cur.idx.length)sys.push(cur);
  const pos=[]; let y=4, fPrev=1;
  sys.forEach((s,si)=>{s.y=y; const A=sysTop(g,it,s.idx,false); Object.assign(s,A); s.top=y+A.top+(si===0&&g.rh?g.u*.4:0); s.at=s.top-g.stH; s.bot=s.top+(S()-1)*g.rg; s.x0=x0; const xs=x0+g.u*.35+(si===0?sigW:0)+(it[s.idx[0]].br?g.u*.5:0);
    let f=1; if(PRINT&&!SC){const room=x0+avail-xs-g.u*.2; let fixed=0, flex=0; s.idx.forEach(k=>{const w=itemW(it[k],g); if(it[k].k==='bar')fixed+=w; else flex+=w;});
      const fit=flex?(room-fixed)/flex:1, last=si===sys.length-1, short=last&&(PL.per?s.nm<PL.per:fixed+flex<room*.7); f=short?Math.min(fPrev,fit):fit; f=Math.max(.5,f); if(!short)fPrev=f;}
    let x=xs; s.idx.forEach(k=>{const w=itemW(it[k],g)*(it[k].k==='bar'?1:f); pos[k]={x,w,si}; x+=w;}); const lk=s.idx[s.idx.length-1]; s.endBar=it[lk].k==='bar'; s.x1=s.endBar?pos[lk].x+pos[lk].w/2+(it[lk].t===':|'||it[lk].t==='||'?g.u*.34:0):x+g.u*.2;
    s.sec=!!(it.slice(s.idx[0],s.idx[0]+3).find(T.isBeat)||{}).sec; y=s.bot+g.bot+g.gap;});
  if(tailOnly){const s=sys[sys.length-1]; pos[it.length-1]={x:s.x1,w:0,si:sys.length-1};}
  const W=SC?Math.max(W0,...sys.map(s=>s.x1+g.u*2)):W0;
  LAY={g,sys,pos,H:y,W};
  return LAY;}

/* ---------- diagramme d'accord ---------- */
function drawDiag(ly,name,x0,yb,g){const sh=shapeOf(name); if(!sh)return; const S2=sh.length, u=g.u, cw=u*.42, rh=u*.5, fr=sh.filter(f=>f>0), mn=fr.length?Math.min(...fr):1, base=Math.max(...fr,0)<=4?1:mn, w=(S2-1)*cw, top=yb-4*rh, col='#a1a1aa';
  for(let s=0;s<S2;s++){const xx=x0+(S2-1-s)*cw; ly.appendChild(svgEl('line',{x1:xx,y1:top,x2:xx,y2:yb,stroke:col,'stroke-width':1}));}
  for(let r=0;r<=4;r++)ly.appendChild(svgEl('line',{x1:x0,y1:top+r*rh,x2:x0+w,y2:top+r*rh,stroke:col,'stroke-width':r===0&&base===1?2.6:1}));
  if(base>1)ly.appendChild(svgEl('text',{x:x0-u*.18,y:top+rh*.75,'text-anchor':'end','font-size':u*.48,fill:col,'font-weight':700},base+'fr'));
  sh.forEach((f,s)=>{const xx=x0+(S2-1-s)*cw; if(f==null)ly.appendChild(svgEl('text',{x:xx,y:top-u*.12,'text-anchor':'middle','font-size':u*.46,fill:'#fca5a5','font-weight':700},'×'));
    else if(f===0)ly.appendChild(svgEl('circle',{cx:xx,cy:top-u*.26,r:u*.13,fill:'none',stroke:col,'stroke-width':1}));
    else ly.appendChild(svgEl('circle',{cx:xx,cy:top+(f-base+.5)*rh,r:u*.17,fill:'#fb923c'}));});}

/* ---------- mesures identiques (%) et bandes PM / LR ---------- */
function simHidden(it){const H=new Set(); if(P.sim===false)return H;
  const ms=[]; let a=0; it.forEach((x,k)=>{if(x.k==='bar'){ms.push([a,k-1]); a=k+1;}}); ms.push([a,it.length-1]);
  const key=([x,y])=>JSON.stringify(it.slice(x,y+1).filter((q,k)=>T.isBeat(q)&&!isTail(x+k)).map(q=>[q.n,q.d||null,q.pm||0,q.lr||0]));
  for(let m=1;m<ms.length;m++){const [x,y]=ms[m]; const k1=key(ms[m]); if(k1==='[]'||!/"f"/.test(k1))continue; if(k1!==key(ms[m-1]))continue; if(C.i>=x&&C.i<=y)continue; if(SEL&&SEL.b>=x&&SEL.a<=y)continue;
    let mx=false; for(let k=x;k<=y;k++){if(it[k].ch||it[k].mk||isTail(k)){mx=true; break;}} if(mx)continue;
    for(let k=x;k<=y;k++)H.add(k); H.add('m'+x+':'+y);}
  return H;}
function drawFxBands(ly,{g,sys,pos,it,noteX,HID}){if(!g.fxr)return; const u=g.u;
  it.forEach((x,i)=>{if(x.k!=='beat'||!x.tq||isTail(i)||HID.has(i))return; const s=sys[pos[i].si], y=s.at-u*1.05; ly.appendChild(svgEl('text',{x:noteX(i)+g.cw/2,y,'text-anchor':'middle','font-size':u*(x.tq==='R'?.5:.62),'font-weight':800,fill:x.tq==='S'||x.tq==='P'?'#f9a8d4':'#d4d4d8','font-family':'system-ui'},x.tq==='R'?'rasg.':x.tq));});
  const kinds=[['lr','let ring','#86efac'],['pm','P.M.','#fda4af']].filter(([k])=>it.some(x=>x[k]));
  kinds.forEach(([k,lab,col])=>{let run=null; const flush=()=>{if(!run)return; const s=sys[run.si], ri=k==='pm'&&s.lr?1:0, y=s.at-u*(1.5+(ri+(s.tq?1:0))*.72);
      ly.appendChild(svgEl('text',{x:run.x1,y:y+u*.2,'font-size':u*.56,'font-weight':800,fill:col,'font-style':'italic'},lab));
      const xs=run.x1+u*(k==='pm'?1.5:2.3); if(run.x2>xs+u*.2){ly.appendChild(svgEl('line',{x1:xs,y1:y,x2:run.x2,y2:y,stroke:col,'stroke-width':1.3,'stroke-dasharray':'4 3'})); ly.appendChild(svgEl('line',{x1:run.x2,y1:y-u*.22,x2:run.x2,y2:y+u*.22,stroke:col,'stroke-width':1.3}));}
      run=null;};
    it.forEach((x,i)=>{if(x.k==='bar')return; const p=pos[i]; if(x[k]&&!isTail(i)&&!HID.has(i)){if(run&&run.si!==p.si)flush(); if(!run)run={si:p.si,x1:noteX(i)}; run.x2=p.x+p.w-u*.2;} else flush();});
    flush();});}

/* ---------- rythme ---------- */
function fracTxt(x){const n=Math.floor(x+1e-6), f=x-n, F=[[0,''],[1/8,'⅛'],[1/6,'⅙'],[1/4,'¼'],[1/3,'⅓'],[3/8,'⅜'],[1/2,'½'],[5/8,'⅝'],[2/3,'⅔'],[3/4,'¾'],[5/6,'⅚'],[7/8,'⅞'],[1,'1']];
  let b=F[0]; F.forEach(q=>{if(Math.abs(q[0]-f)<Math.abs(b[0]-f))b=q;}); if(b[1]==='1')return String(n+1); return (n?String(n):'')+(b[1]||(n?'':'0'));}
function drawRhythm(svg,{g,sys,pos,it,ry,noteX,lyBg,lyLn,lyN,lyTop,HID,opt,ST}){ opt=opt||{tempo:true,num:true};
  const A=(ly,el)=>{if(!(ST&&ST.dry))ly.appendChild(el); return el;};
  const u=g.u, sig=D.rh.sig, M=T.measTicks(sig), unit=T.TPQ*4/sig[1];
  const s0=sys[0];
  // signature (sur la portée) et tempo
  const sx=s0.x0+u*1.05, mid=(s0.top+s0.bot)/2, half=(s0.bot-s0.top)/2;
  if(!ST)[[sig[0],mid-half*.42],[sig[1],mid+half*.42]].forEach(([v,y])=>A(lyN,svgEl('text',{x:sx,y:y+u*.62,'text-anchor':'middle','font-size':u*1.85,'font-weight':800,fill:'#e4e4e7','font-family':'Georgia,serif'},String(v))));
  if(opt.tempo&&!ST){const tx=u*.35, ty=s0.y+u*.95; A(lyTop,svgEl('ellipse',{cx:tx,cy:ty-u*.12,rx:u*.27,ry:u*.19,transform:`rotate(-20 ${tx} ${ty-u*.12})`,fill:'#9b9ba6'}));
   A(lyTop,svgEl('line',{x1:tx+u*.25,y1:ty-u*.15,x2:tx+u*.25,y2:ty-u*.95,stroke:'#9b9ba6','stroke-width':1.4}));
   A(lyTop,svgEl('text',{x:tx+u*.55,y:ty,'font-size':u*.72,'font-weight':700,fill:'#9b9ba6','font-family':'system-ui'},'= '+(D.rh.tempo||90)));}
  // numéros de mesure en début de ligne
  let mi=1; const mstart=[]; it.forEach((x,k)=>{mstart[k]=mi; if(x.k==='bar')mi++;});
  sys.forEach((s,si)=>{if(true||si===0||!opt.num||!s.idx.length)return; const k=s.idx[0]; if(k>0&&it[k-1].k!=='bar')return; A(lyTop,svgEl('text',{x:s.x0-u*.2,y:s.top-u*.85,'text-anchor':'end','font-size':u*.58,'font-weight':700,fill:'#6b6b75'},String(mstart[k])));});
  // position de chaque temps dans sa mesure
  const off=[]; let acc=0; it.forEach((x,k)=>{if(x.k==='bar'){acc=0; return;} off[k]=acc; if(!isTail(k))acc+=T.ticksOf(x.d);});
  const G=(sig[1]===8&&sig[0]%3===0?72:sig[1]===8?24:sig[1]===2?96:48)*T.TPQ/48;
  const lv=d=>d.v>=32?3:d.v>=16?2:d.v>=8?1:0;
  const stemX=k=>noteX(k)+g.cw*.5;
  const st=(k)=>{const s=sys[pos[k].si]; if(ST){const h=ST.head[k]; return {y0:h?h.lo:ST.mid(s), y1:ST.beamY[k]!=null?ST.beamY[k]:(h?h.hi-g.sp*3.3:ST.mid(s)), s};} return {y0:s.bot+u*.62, y1:s.bot+u*2.15, s};};
  const DIR=ST?-1:1;
  const col='#c9c9d1';
  // groupes ligaturés
  let grp=[];
  const flush=()=>{if(!grp.length)return;
    if(ST&&ST.dry){ST.groups.push(grp.slice()); grp=[]; return;}
    if(grp.length===1){const k=grp[0], d=it[k].d, {y1}=st(k), x=stemX(k); for(let L=0;L<lv(d);L++){const yy=y1-L*u*.36*DIR; A(lyLn,svgEl('path',{d:`M${x},${yy} q${u*.42},${-u*.18*DIR} ${u*.38},${-u*.72*DIR}`,fill:'none',stroke:col,'stroke-width':1.6}));}}
    else{const {y1}=st(grp[0]);
      A(lyLn,svgEl('rect',{x:stemX(grp[0])-.8,y:ST?y1:y1-u*.2,width:stemX(grp[grp.length-1])-stemX(grp[0])+1.6,height:u*.2,fill:col}));
      for(let L=2;L<=3;L++){const yy=y1-(L-1)*u*.36*DIR+(ST?u*.2:0);
        grp.forEach((k,q)=>{if(lv(it[k].d)<L)return; const nx=grp[q+1], pv=grp[q-1];
          if(nx!=null&&lv(it[nx].d)>=L)A(lyLn,svgEl('rect',{x:stemX(k)-.8,y:yy-u*.2,width:stemX(nx)-stemX(k)+1.6,height:u*.2,fill:col}));
          else if(!(pv!=null&&lv(it[pv].d)>=L)){const dir=nx!=null?1:-1; A(lyLn,svgEl('rect',{x:dir>0?stemX(k):stemX(k)-u*.45,y:yy-u*.2,width:u*.45,height:u*.2,fill:col}));}});}}
    grp=[];};
  let key=null, tri=[], triN=0, triAcc=0, triTarget=0;
  const flushTri=()=>{if(tri.length){const x1=stemX(tri[0]), x2=stemX(tri[tri.length-1]), y1=ST?Math.min(...tri.map(k=>st(k).y1)):st(tri[0]).y1, yb=ST?y1-u*.95:y1+u*.55, num=String(triN);
      const beamed=tri.length>1&&tri.every(k=>(it[k].d||P.dur).v>=8&&it[k].n.some(Boolean));
      const xm=(x1+x2)/2, ty=ST?yb+u*.15:yb+u*.42;
      if(!beamed){const a=x1-u*.6, b=x2+u*.6, gap=u*.32; [[a,xm-gap],[xm+gap,b]].forEach(([p,q])=>{if(q>p)A(lyLn,svgEl('line',{x1:p,y1:yb+u*.2,x2:q,y2:yb+u*.2,stroke:'#9b9ba6','stroke-width':1.2}));});
        [a,b].forEach(xx=>A(lyLn,svgEl('line',{x1:xx,y1:yb,x2:xx,y2:yb+u*.2,stroke:'#9b9ba6','stroke-width':1.2})));}
      A(lyLn,svgEl('text',{x:xm,y:ty,'text-anchor':'middle','font-size':u*.62,'font-weight':800,'font-style':'italic',fill:'#c4b5fd'},num));}
    tri=[]; triN=0; triAcc=0;};
  it.forEach((x,k)=>{
    if(x.k==='bar'||isTail(k)||(HID&&HID.has(k))){flush(); flushTri(); key=null; return;}
    const d=x.d||P.dur, s=sys[pos[k].si];
    const tn=T.tuOf(d);
    let triStart=null;
    if(tn){if(tri.length&&(pos[tri[0]].si!==pos[k].si||tn!==triN))flushTri(); if(!tri.length){triN=tn; triAcc=0; triTarget=T.ticksOf({v:d.v});}
      tri.push(k); triStart=tri[0]; triAcc+=T.ticksOf({v:d.v,dot:d.dot})/triTarget; if(triAcc>=tn-1e-6)flushTri();}
    else flushTri();
    if(x._fut&&!ST){flush(); key=null; const xc=stemX(k), ym=(s.top+s.bot)/2; A(lyN,svgEl('circle',{cx:xc,cy:s.bot+u*1.3,r:u*.12,fill:'#55555f'})); return;} // temps à venir (écoute du micro)
    if(T.isEmpty(x)||!x.n.some(Boolean)){ // silence
      flush(); key=null; let xc=stemX(k); const ym=ST?ST.mid(s):(s.top+s.bot)/2;
      {const a=barStart(k), e=barEnd(k), only=it.slice(a,e+1).filter((q,ii)=>T.isBeat(q)&&!isTail(a+ii)); // silence seul dans sa mesure : centré
       if(only.length===1&&only[0]===x){const nb=it[e+1]&&it[e+1].k==='bar'?e+1:-1, xe=nb>=0&&pos[nb].si===pos[k].si?pos[nb].x:pos[k].x+pos[k].w; xc=(pos[a].x+xe)/2;}}
      if(d.v===1)A(lyN,svgEl('rect',{x:xc-u*.35,y:ym-u*.8,width:u*.7,height:u*.3,fill:'#c9c9d1'}));
      else if(d.v===2)A(lyN,svgEl('rect',{x:xc-u*.35,y:ym-u*.3,width:u*.7,height:u*.3,fill:'#c9c9d1'}));
      else if(d.v===4)A(lyN,svgEl('path',{d:`M${xc-u*.12},${ym-u*.9} l${u*.3},${u*.42} l${-u*.3},${u*.34} l${u*.3},${u*.42} q${-u*.5},${-u*.2} ${-u*.15},${u*.5}`,fill:'none',stroke:'#c9c9d1','stroke-width':2.2,'stroke-linejoin':'round'}));
      else{const n=lv(d); for(let q=0;q<n;q++){const yy=ym-u*.35+q*u*.42; A(lyN,svgEl('circle',{cx:xc-u*.18,cy:yy,r:u*.13,fill:'#c9c9d1'})); A(lyN,svgEl('path',{d:`M${xc-u*.2},${yy+u*.1} q${u*.3},${u*.05} ${u*.38},${-u*.18} L${xc-u*.02},${ym+u*.75}`,fill:'none',stroke:'#c9c9d1','stroke-width':1.6}));}}
      if(d.dot)A(lyN,svgEl('circle',{cx:xc+u*.38,cy:ym-u*.1,r:u*.1,fill:'#c9c9d1'}));
      return;}
    // hampe
    const {y0,y1}=st(k), xs=stemX(k);
    if(d.v>=2)A(lyLn,svgEl('line',{x1:xs,y1:y0,x2:xs,y2:d.v===2&&!ST?y0+(y1-y0)*.55:y1,stroke:col,'stroke-width':1.5}));
    if(d.dot&&!ST)A(lyLn,svgEl('circle',{cx:xs+u*.32,cy:(d.v===2?y0+(y1-y0)*.55:y1)-u*.05,r:u*.11,fill:col}));
    if(d.v>=8){const kk=pos[k].si+':'+(triStart!=null?'tu'+triStart:Math.floor(off[k]/G)); if(key!==kk){flush(); key=kk;} grp.push(k);} else {flush(); key=null;}
  });
  flush(); flushTri();
  // mesures incomplètes ou trop pleines
  if(!ST)T.measures(D).forEach(m=>{if(!m.beats)return; const diff=m.ticks-M; if(!diff||(m.last&&diff<0))return;
    const kEnd=m.b<it.length?m.b:it.length-1, p=pos[kEnd], s=sys[p.si], x=m.b<it.length?p.x+p.w/2:p.x, c=diff<0?'#fdba74':'#fca5a5';
    for(let si=pos[m.a<it.length?m.a:kEnd].si;si<=p.si;si++){const ss=sys[si], xa=si===pos[m.a<it.length?m.a:kEnd].si?pos[m.a<it.length?m.a:kEnd].x:ss.x0, xb=si===p.si?x:ss.x1;
      A(lyBg,svgEl('rect',{x:xa,y:ss.top-u*.5,width:Math.max(0,xb-xa),height:ss.bot-ss.top+u,rx:6,fill:diff<0?'rgba(253,186,116,.07)':'rgba(252,165,165,.09)'}));}
    const txt=(diff<0?'manque ':'trop : ')+fracTxt(Math.abs(diff)/unit)+' temps'+(PRINT?'':(diff<0?' · compléter':' · ajuster'));
    const te=svgEl('text',{x:x-u*.25,y:s.bot+u*2.95,'text-anchor':'end','font-size':u*.6,'font-weight':800,fill:c,class:'te-fix','data-fix':SONG.tracks.indexOf(D)+':'+m.a+':'+m.b+':'+diff},txt); A(lyTop,te);});
}

/* ---------- portée : les notes écrites au-dessus de la tab ---------- */
const G_CLEF='M.25 .55C-.6 .5-.62-.62.15-.76C1.12-.88 1.28.62.2 1.02C-1.15 1.36-1.35-.55-.25-1.55C.55-2.3.95-3.5.42-4.25C-.12-4.75-.62-3.7-.32-2.7L.48 2.05C.58 2.65-.15 2.95-.52 2.45';
const F_CLEF='M-.05 0C-.25-1.15 1.45-1.3 1.55 0C1.65 1.45.35 2.55-.75 3.05';
function clefOf(tun){const lo=Math.min(...tun); return lo<36?{k:'F',base:18,oct:12}:lo>=55?{k:'G',base:30,oct:0}:{k:'G',base:30,oct:12};} // base : position diatonique de la ligne du bas
const SPELL_S=[[0,0],[0,1],[1,0],[1,1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[5,1],[6,0]], SPELL_F=[[0,0],[1,-1],[1,0],[2,-1],[2,0],[3,0],[4,-1],[4,0],[5,-1],[5,0],[6,-1],[6,0]];
function useFlats(){let f=0, s=0; SONG.tracks.forEach(tr=>tr.items.forEach(x=>{if(x.ch){if(/^[A-G]b/.test(x.ch))f++; else if(/^[A-G]#/.test(x.ch))s++;}})); return f>s;}
function drawNotation(svg,ctx){const {g,sys,pos,it,noteX,lyLn,lyN,lyTop,HID}=ctx, sp=g.sp, u=g.u, cl=clefOf(D.tun), SPELL=useFlats()?SPELL_F:SPELL_S, col='#e4e4e7', lnc='#8a8a94';
  const stT=s=>s.at+g.stA, stB=s=>stT(s)+4*sp, mid=s=>stT(s)+2*sp;
  const yStep=(s,step)=>stB(s)-(step-cl.base)*sp/2;
  const stemX=k=>noteX(k)+g.cw*.5, hw=sp*.62;
  // lignes, clé, chiffrage
  sys.forEach((s,si)=>{for(let l=0;l<5;l++){const y=stT(s)+l*sp; lyLn.appendChild(svgEl('line',{x1:s.x0,y1:y,x2:s.x1,y2:y,stroke:lnc,'stroke-width':1}));}
    lyLn.appendChild(svgEl('line',{x1:s.x0,y1:stT(s),x2:s.x0,y2:stB(s),stroke:lnc,'stroke-width':1.4}));
    if(!s.endBar&&!s.ghostEnd)lyLn.appendChild(svgEl('line',{x1:s.x1,y1:stT(s),x2:s.x1,y2:stB(s),stroke:lnc,'stroke-width':1}));
    const cx=s.x0-u*1.05;
    if(cl.k==='G'){const gy=stB(s)-sp; lyN.appendChild(svgEl('path',{d:G_CLEF,transform:`translate(${cx},${gy}) scale(${sp})`,fill:'none',stroke:col,'stroke-width':.2/1,'vector-effect':'none','stroke-linecap':'round',style:`stroke-width:${(1.9/sp).toFixed(3)}`}));
      lyN.appendChild(svgEl('circle',{cx:cx-.38*sp,cy:gy+2.3*sp,r:sp*.3,fill:col}));
      if(cl.oct)lyN.appendChild(svgEl('text',{x:cx+.05*sp,y:gy+3.75*sp,'text-anchor':'middle','font-size':sp*1.2,'font-weight':700,fill:col,'font-family':'Georgia,serif'},'8'));}
    else{const fy=stT(s)+sp; lyN.appendChild(svgEl('path',{d:F_CLEF,transform:`translate(${cx-.4*sp},${fy}) scale(${sp})`,fill:'none',stroke:col,style:`stroke-width:${(2.2/sp).toFixed(3)}`,'stroke-linecap':'round'}));
      lyN.appendChild(svgEl('circle',{cx:cx-.42*sp,cy:fy,r:sp*.3,fill:col})); [-.5,.5].forEach(d=>lyN.appendChild(svgEl('circle',{cx:cx+1.75*sp,cy:fy+d*sp,r:sp*.17,fill:col})));
      if(cl.oct)lyN.appendChild(svgEl('text',{x:cx+.4*sp,y:stB(s)+2.1*sp,'text-anchor':'middle','font-size':sp*1.2,'font-weight':700,fill:col,'font-family':'Georgia,serif'},'8'));}
    if(si===0&&g.rh){const sig=D.rh.sig, sx=s.x0+u*1.05; [[sig[0],stT(s)+sp*1],[sig[1],stT(s)+sp*3]].forEach(([v,y])=>lyN.appendChild(svgEl('text',{x:sx,y:y+sp*.72,'text-anchor':'middle','font-size':sp*2.3,'font-weight':800,fill:col,'font-family':'Georgia,serif'},String(v))));}});
  // barres
  it.forEach((x,k)=>{if(x.k!=='bar'||HID.has(k))return; const p=pos[k], s=sys[p.si]; if(!p||!s)return; const cxb=p.x+p.w/2, y1=stT(s), y2=stB(s);
    const thin=xx=>lyLn.appendChild(svgEl('line',{x1:xx,y1,x2:xx,y2,stroke:'#c9c9d1','stroke-width':1.3})), thick=xx=>lyLn.appendChild(svgEl('rect',{x:xx-2,y:y1,width:4,height:y2-y1,fill:'#e4e4e7'}));
    const dots=xx=>[1.5,2.5].forEach(q=>lyLn.appendChild(svgEl('circle',{cx:xx,cy:y1+q*sp,r:sp*.2,fill:'#e4e4e7'})));
    if(x.t==='|')thin(cxb); else if(x.t==='||'){thin(cxb-u*.14); thin(cxb+u*.14);}
    else if(x.t==='|:'){thick(cxb-u*.3); thin(cxb); dots(cxb+u*.3);} else if(x.t===':|'){dots(cxb-u*.3); thin(cxb); thick(cxb+u*.3);}
    else if(x.t===':|:'){dots(cxb-u*.6); thin(cxb-u*.22); thin(cxb+u*.22); dots(cxb+u*.6);}});
  // têtes de notes
  const head=[], heads=[]; let acc={}, lastHead={};
  it.forEach((x,k)=>{if(x.k==='bar'){acc={}; return;} if(isTail(k)||HID.has(k)||!pos[k])return; const s=sys[pos[k].si], d=x.d||P.dur;
    const ns=[]; x.n.forEach((n,r)=>{if(!n||n.f==='x'||typeof n.f!=='number')return; const m=midiOf(r,n)+cl.oct, pc=((m%12)+12)%12, [li,al]=SPELL[pc], oc=Math.floor((m-al)/12)-1, step=oc*7+li; ns.push({r,n,m,step,al});});
    if(!ns.length)return; ns.sort((a,b)=>a.step-b.step);
    let hi=1e9, lo=-1e9; ns.forEach((q,i)=>{q.y=yStep(s,q.step); q.dx=i&&ns[i-1].step===q.step-1&&!ns[i-1].dx?hw*1.9:0; hi=Math.min(hi,q.y); lo=Math.max(lo,q.y);});
    head[k]={hi,lo}; heads.push({k,s,ns,d});});
  // ligatures : une première passe à blanc donne les groupes, puis la hauteur commune des ligatures
  const ST={dry:true,groups:[],head,mid,beamY:{}};
  drawRhythm(svg,Object.assign({},ctx,{ST}));
  const top=k=>head[k]?Math.min(head[k].hi-sp*3.3,mid(sys[pos[k].si])):null;
  it.forEach((x,k)=>{if(head[k])ST.beamY[k]=top(k);});
  ST.groups.forEach(gr=>{const ys=gr.map(top).filter(v=>v!=null); if(!ys.length)return; const y=Math.min(...ys); gr.forEach(k=>{ST.beamY[k]=y;});});
  ST.dry=false; drawRhythm(svg,Object.assign({},ctx,{ST}));
  heads.forEach(({k,s,ns,d})=>{const sx=stemX(k), hx=sx-hw*.95;
    ns.forEach(q=>{const x0=hx+q.dx, y=q.y;
      // lignes supplémentaires
      const bs=cl.base; for(let st2=bs-2;st2>=q.step;st2-=2)lyLn.appendChild(svgEl('line',{x1:x0-hw*1.5,y1:yStep(s,st2),x2:x0+hw*1.5,y2:yStep(s,st2),stroke:lnc,'stroke-width':1}));
      for(let st2=bs+10;st2<=q.step;st2+=2)lyLn.appendChild(svgEl('line',{x1:x0-hw*1.5,y1:yStep(s,st2),x2:x0+hw*1.5,y2:yStep(s,st2),stroke:lnc,'stroke-width':1}));
      // altération (une fois par mesure)
      const key=q.step, cur=acc[key]||0; if(q.al!==cur&&!q.n.ti){acc[key]=q.al; lyN.appendChild(svgEl('text',{x:x0-hw*1.75,y:y+sp*.42,'text-anchor':'middle','font-size':sp*1.55,fill:col,'font-family':'"Segoe UI Symbol","Noto Sans Symbols","DejaVu Sans",serif'},q.al>0?'♯':q.al<0?'♭':'♮'));}
      else if(q.n.ti)acc[key]=q.al;
      const open=d.v<=2;
      if(q.n.ha)lyN.appendChild(svgEl('path',{d:`M${x0-hw},${y}L${x0},${y-sp*.55}L${x0+hw},${y}L${x0},${y+sp*.55}Z`,fill:PRINT?'#000':'#0e0e10',stroke:col,'stroke-width':1.3}));
      else lyN.appendChild(svgEl('ellipse',{cx:x0,cy:y,rx:hw,ry:sp*.44,transform:`rotate(-20 ${x0} ${y})`,fill:open?(PRINT?'#000':'#0e0e10'):(q.n.g?'#8f8f99':col),stroke:q.n.g?'#8f8f99':col,'stroke-width':open?1.6:1}));
      if(q.n.g){lyN.appendChild(svgEl('text',{x:x0-hw*1.6,y:y+sp*.38,'text-anchor':'middle','font-size':sp*1.3,fill:'#8f8f99'},'(')); lyN.appendChild(svgEl('text',{x:x0+hw*1.6,y:y+sp*.38,'text-anchor':'middle','font-size':sp*1.3,fill:'#8f8f99'},')'));}
      if(d.dot){const onLine=(q.step-cl.base)%2===0; lyN.appendChild(svgEl('circle',{cx:x0+hw*1.7+(ns.some(o=>o.dx)?hw*1.9:0),cy:y-(onLine?sp*.5:0),r:sp*.16,fill:col}));}
      // liaison de prolongation depuis la note précédente de même hauteur
      if(q.n.ti){const pv=lastHead[q.m]; if(pv&&pv.si===pos[k].si)lyFx(svg,`M${pv.x+hw*.6},${pv.y+sp*.55} Q${(pv.x+x0)/2},${y+sp*1.4} ${x0-hw*.6},${y+sp*.55}`,lyN);}
      lastHead[q.m]={x:x0,y,si:pos[k].si};});
    if(d.v===1)return;});}
function lyFx(svg,d,ly){ly.appendChild(svgEl('path',{d,fill:'none',stroke:'#d4d4d8','stroke-width':1.3,'stroke-linecap':'round'}));}

/* ---------- dessin ---------- */
function svgEl(tag,attrs,txt){const e=document.createElementNS(NS,tag); for(const k in attrs)e.setAttribute(k,attrs[k]); if(txt!=null)e.textContent=txt; return e;}
function render(){
  if(!root||!D)return;
  tail(); fixCursor();
  if(RH()){const b=curBeat(); if(b&&b.d&&!isTail(C.i))P.dur=Object.assign({},b.d); else if(b&&isTail(C.i))b.d=Object.assign({},P.dur);}
  autoFill();
  $('.te-staff',root).hidden=!!P.ascii; $('.te-ascii',root).hidden=!P.ascii;
  if(P.ascii){updHead(); updDock(); return;}
  const ALL=allView();
  if(RH())SONG.tracks.forEach(tr=>{if(tr!==D)ensureTail(tr);});
  const L=ALL?layoutAll():layout();
  const svg=svgEl('svg',{width:L.W,height:L.H,viewBox:`0 0 ${L.W} ${L.H}`,class:'te-svg'});
  const defs=svgEl('defs',{}); defs.innerHTML='<marker id="te-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#bef264"/></marker><marker id="te-ab" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#fdba74"/></marker>'; svg.appendChild(defs);
  const lyBg=svgEl('g',{}), lyLn=svgEl('g',{}), lyFx=svgEl('g',{}), lyN=svgEl('g',{}), lyTop=svgEl('g',{}), lyCur=svgEl('g',{});
  svg.append(lyBg,lyLn,lyFx,lyN,lyTop,lyCur);
  const LY={lyBg,lyLn,lyFx,lyN,lyTop,lyCur};
  if(ALL){const act=D; L.tr.forEach((TL,k)=>{const tr=SONG.tracks[k]; D=tr;
      const grp={}; if(tr!==act){Object.keys(LY).forEach(n=>{grp[n]=svgEl('g',{opacity:PRINT?1:.62}); LY[n].appendChild(grp[n]);});}
      try{drawStaff(svg,TL,tr===act?LY:grp,tr===act,{tempo:k===0,num:k===0,nosec:k>0});}
      finally{D=act;}
      {const u=g0(TL).u, nm=trName(k), lab=(nm.length>(PRINT?11:8)?nm.slice(0,PRINT?10:7)+'…':nm)+(tr.mute?' 🔇':'');
       TL.sys.forEach(s=>lyTop.appendChild(svgEl('text',{x:4,y:(s.top+s.bot)/2+u*.22,'font-size':u*.62,'font-weight':800,fill:tr===act?'#fb923c':'#9b9ba6','font-family':'system-ui'},lab)));}
      L.sysAll.forEach((y,j)=>{if(j)lyLn.appendChild(svgEl('line',{x1:0,y1:y,x2:L.W,y2:y,stroke:'#26262b','stroke-width':1}));});});
    LAY=Object.assign({},L.tr[SONG.ti],{H:L.H,W:L.W,all:L});}
  else{drawStaff(svg,L,LY,true,{tempo:true,num:true}); LAY=L;}
  const host=$('.te-staff',root), old=host.querySelector('svg'); if(old)host.replaceChild(svg,old); else host.appendChild(svg);
  scrollToCursor(); updHead(); updDock(); updSelBar(); updStatus(); updTracks(); drawPlay();
  if(P.input==='fret')drawFret();
}
const g0=TL=>TL.g;
function drawStaff(svg,L,{lyBg,lyLn,lyFx,lyN,lyTop,lyCur},active,opt){
  const {g,sys,pos}=L, it=items(), labs=T.labelsFor(D);
  const ry=(s,r)=>s.top+r*g.rg;
  const noteX=k=>pos[k].x+g.np;
  const beatBand=k=>({x:pos[k].x+g.np*.35,w:T.beatW(it[k])*g.cw+g.np*1.3});
  sys.forEach(s=>{
    // cordes et étiquettes
    for(let r=0;r<S();r++){const y=ry(s,r); lyLn.appendChild(svgEl('line',{x1:s.x0,y1:y,x2:s.x1,y2:y,stroke:'#5a5a64','stroke-width':1.1}));
      lyLn.appendChild(svgEl('text',{x:s.x0-g.u*.55,y:y+g.u*.33,'text-anchor':'end','font-size':g.u*.78,'font-weight':700,fill:'#2dd4bf','font-family':'system-ui'},labs[r]));}
    lyLn.appendChild(svgEl('line',{x1:s.x0,y1:s.top,x2:s.x0,y2:s.bot,stroke:'#8a8a94','stroke-width':1.6}));
    if(!s.endBar&&!s.ghostEnd)lyLn.appendChild(svgEl('line',{x1:s.x1,y1:s.top,x2:s.x1,y2:s.bot,stroke:'#5a5a64','stroke-width':1.1}));
    (s.ghost||[]).forEach(xx=>lyLn.appendChild(svgEl('line',{x1:xx,y1:s.top,x2:xx,y2:s.bot,stroke:'#c9c9d1','stroke-width':1.5,opacity:.55})));
  });
  const numOn=opt.num&&P.nums!==false; const mNum=[]; {let mm=1; it.forEach((x,k)=>{if(x.k==='bar'){if(k===0){mNum[k]=0; return;} mNum[k]=mm; mm++;}});}
  if(numOn&&sys[0]&&it.length>1&&it[0].k!=='bar'&&!(T.isBeat(it[0])&&isTail(0)))lyTop.appendChild(svgEl('text',{x:sys[0].x0+g.u*.18,y:sys[0].at-g.u*.58,'font-size':g.u*.5,'font-weight':700,fill:'#6b6b75','font-family':'system-ui'},'1'));
  const HID=simHidden(it);
  HID.forEach(key=>{if(typeof key!=='string')return; const [x,y]=key.slice(1).split(':').map(Number); const ks=[]; for(let k=x;k<=y;k++)ks.push(k); const s=sys[pos[x].si], xa=pos[x].x, xb=pos[y].x+pos[y].w, ym=(s.top+s.bot)/2;
    lyN.appendChild(svgEl('text',{x:(xa+xb)/2,y:ym+g.u*.7,'text-anchor':'middle','font-size':g.u*2,'font-weight':800,fill:'#c9c9d1','font-family':'Georgia,serif'},'%'));});
  if(g.rh){drawRhythm(svg,{g,sys,pos,it,ry,noteX,lyBg,lyLn,lyN,lyTop,HID,opt});}
  if(g.st)drawNotation(svg,{g,sys,pos,it,ry,noteX,lyBg,lyLn,lyN,lyTop,HID,opt});
  // sélection
  if(active&&SEL){sys.forEach(s=>{const ks=s.idx.filter(k=>k>=SEL.a&&k<=SEL.b); if(!ks.length)return; const x1=pos[ks[0]].x+2, x2=pos[ks[ks.length-1]].x+pos[ks[ks.length-1]].w-2;
    lyBg.appendChild(svgEl('rect',{x:x1,y:ry(s,SEL.r1)-g.rg*.45,width:x2-x1,height:(SEL.r2-SEL.r1)*g.rg+g.rg*.9,rx:8,fill:'rgba(251,146,60,.13)',stroke:'#fb923c','stroke-width':1.6,'stroke-dasharray':'6 4'}));});}
  // bande du temps courant
  if(active&&!PRINT){const s=sys[pos[C.i].si], b=beatBand(C.i); if(!SEL)lyBg.appendChild(svgEl('rect',{x:b.x,y:s.top-g.rg*.55,width:b.w,height:(S()-1)*g.rg+g.rg*1.1,rx:7,fill:'rgba(251,146,60,.08)'}));}
  // éléments
  drawFxBands(lyTop,{g,sys,pos,it,noteX,HID});
  it.forEach((x,k)=>{const p=pos[k], s=sys[p.si];
    if(HID.has(k))return;
    if(x.k==='bar'){drawBar(lyLn,x,p,s,g); if(numOn&&k<it.length-1&&!(k===it.length-2&&isTail(it.length-1)&&!RH()))lyTop.appendChild(svgEl('text',{x:p.x+p.w/2+g.u*.18,y:s.at-g.u*.58,'font-size':g.u*.5,'font-weight':700,fill:'#6b6b75','font-family':'system-ui'},String(mNum[k]+1))); if(x.mk)lyTop.appendChild(svgEl('text',{x:p.x+p.w/2,y:s.at-g.u*1.05-(s.fx?s.fx*.72+.7:0)*g.u,'text-anchor':'middle','font-size':g.u*.82,'font-style':'italic','font-weight':700,fill:'#c4b5fd','font-family':'Georgia,serif'},x.mk.split(' ').map(T.markTxt).join(' ')));return;}
    const xl=noteX(k);
    if(D.drum){x.n.forEach((n,r)=>{if(!n)return; const y=ry(s,r), m=D.tun[r], cym=T.DRUM_CYM.has(m), xc=xl+g.cw/2, rr=g.u*.34*(n.ac?1.2:1), col=n.g?'#8f8f99':cym?'#bae6fd':'#f4f4f6';
        lyN.appendChild(svgEl('rect',{x:xc-rr-2,y:y-rr-2,width:rr*2+4,height:rr*2+4,rx:3,fill:PRINT?'#000':'#0e0e10'}));
        if(cym){lyN.appendChild(svgEl('path',{d:`M${xc-rr},${y-rr}L${xc+rr},${y+rr}M${xc+rr},${y-rr}L${xc-rr},${y+rr}`,stroke:col,'stroke-width':n.ac?2.6:1.8,'stroke-linecap':'round'})); if(m===46)lyN.appendChild(svgEl('circle',{cx:xc,cy:y-rr-g.u*.28,r:g.u*.14,fill:'none',stroke:col,'stroke-width':1.2}));}
        else lyN.appendChild(svgEl('circle',{cx:xc,cy:y,r:rr,fill:n.ac?col:'none',stroke:col,'stroke-width':1.9}));
        if(n.ac)lyTop.appendChild(svgEl('text',{x:xc,y:y-rr-g.u*.12,'text-anchor':'middle','font-size':g.u*.62,'font-weight':900,fill:'#fb923c'},'>'));});}
    else x.n.forEach((n,r)=>{if(!n)return; const y=ry(s,r); let t=n.f==='x'?'×':String(n.f); const tw=Math.max(1,t.length)*g.cw;
      if(n.ti&&x.lr){const first=s.idx.find(q=>T.isBeat(it[q]))===k; if(PRINT&&!first)return; if(first)t='('+t+')';
        lyN.appendChild(svgEl('text',{x:first?xl-g.u*.3:xl,y:y+g.u*.36,'font-size':g.u*(first?.9:1.02),'font-weight':700,fill:'#8f8f99',opacity:PRINT?1:.45,'font-family':'system-ui,-apple-system,Segoe UI,sans-serif'},t)); return;}
      if(n.ha){const hw2=tw/2+g.u*.62, xm2=xl+tw/2; lyN.appendChild(svgEl('path',{d:`M${xm2-hw2},${y} L${xm2},${y-g.u*.72} L${xm2+hw2},${y} L${xm2},${y+g.u*.72} Z`,fill:PRINT?'#000':'#0e0e10',stroke:'#fde68a','stroke-width':1.4}));}
      else lyN.appendChild(svgEl('rect',{x:xl-g.u*.14,y:y-g.u*.52,width:tw+g.u*.28,height:g.u*1.04,rx:3,fill:PRINT?'#000':'#0e0e10'}));
      const col=n.f==='x'?'#fca5a5':n.ti?'#9b9ba6':n.g?'#8f8f99':n.ha?'#fde68a':'#f4f4f6';
      if(n.tp)lyTop.appendChild(svgEl('text',{x:xl+tw/2,y:y-g.u*.62,'text-anchor':'middle','font-size':g.u*.5,'font-weight':900,fill:'#fbbf24'},'T'));
      if(n.ti){let j=T.prevBeatIdx(it,k); while(j>=0&&!it[j].n[r])j=T.prevBeatIdx(it,j); const same=j>=0&&pos[j].si===p.si, xa=same?noteX(j)+String(it[j].n[r].f).length*g.cw/2:s.x0+g.u*.2, xb=xl+tw/2, yb=y+g.u*.55;
        lyFx.appendChild(svgEl('path',{d:`M${xa},${yb} Q${(xa+xb)/2},${yb+g.u*.55} ${xb},${yb}`,fill:'none',stroke:'#d4d4d8','stroke-width':1.5,'stroke-linecap':'round'}));}
      lyN.appendChild(svgEl('text',{x:xl,y:y+g.u*.36,'font-size':g.u*1.02,'font-weight':700,fill:col,'font-family':'system-ui,-apple-system,Segoe UI,sans-serif','style':'font-variant-numeric:tabular-nums'},t));
      if(n.g){lyN.appendChild(svgEl('text',{x:xl-g.u*.42,y:y+g.u*.33,'font-size':g.u*.9,fill:'#8f8f99'},'('));lyN.appendChild(svgEl('text',{x:xl+tw+g.u*.08,y:y+g.u*.33,'font-size':g.u*.9,fill:'#8f8f99'},')'));}
      const xr=xl+tw+g.u*.12;
      if(n.b){const h=g.u*1.15; lyFx.appendChild(svgEl('path',{d:`M${xr},${y} Q${xr+g.u*.55},${y} ${xr+g.u*.62},${y-h}`,fill:'none',stroke:'#bef264','stroke-width':1.6,'marker-end':'url(#te-ah)'}));
        lyFx.appendChild(svgEl('text',{x:xr+g.u*.8,y:y-h+g.u*.1,'font-size':g.u*.62,'font-weight':800,fill:'#bef264'},{1:'½',2:'full',3:'1½'}[n.b]||'full'));}
      if(n.v){const x0=xr+(n.b?g.u*1.6:g.u*.15), yy=y-g.u*.85; let d=`M${x0},${yy}`; for(let q=0;q<3;q++)d+=` q${g.u*.16},${-g.u*.2} ${g.u*.32},0 q${g.u*.16},${g.u*.2} ${g.u*.32},0`; lyFx.appendChild(svgEl('path',{d,fill:'none',stroke:'#c4b5fd','stroke-width':1.5}));}
      if(n.lg||n.sl){const j=T.nextBeatIdx(it,k), nn=j>=0?it[j].n[r]:null;
        const sameSys=j>=0&&pos[j].si===p.si, xe=sameSys?noteX(j)-g.u*.12:s.x1-g.u*.1;
        const lc=T.linkChar(n,nn);
        if(n.lg){const col=lc==='p'?'#f9a8d4':'#fb923c', xa=xl+tw/2, xb=sameSys?noteX(j)+Math.max(1,String(nn&&nn.f!=null?nn.f:'').length)*g.cw/2:s.x1, xm=(xa+xb)/2, y0=y-g.u*.6, top=y-g.u*1.12;
          lyFx.appendChild(svgEl('path',{d:`M${xa},${y0} Q${xm},${top} ${xb},${y0}`,fill:'none',stroke:col,'stroke-width':1.5,'stroke-linecap':'round'}));
          if(xb-xa>g.u*1.6){lyFx.appendChild(svgEl('rect',{x:xm-g.u*.3,y:y-g.u*.36,width:g.u*.6,height:g.u*.72,rx:2,fill:PRINT?'#000':'#0e0e10'})); lyFx.appendChild(svgEl('text',{x:xm,y:y+g.u*.2,'text-anchor':'middle','font-size':g.u*.6,'font-weight':800,fill:col,'font-style':'italic'},lc));}}
        else{const up=lc!=='\\'; lyFx.appendChild(svgEl('line',{x1:xr+g.u*.05,y1:y+(up?g.u*.32:-g.u*.32),x2:xe-g.u*.05,y2:y+(up?-g.u*.32:g.u*.32),stroke:'#7dd3fc','stroke-width':1.8,'stroke-linecap':'round'}));}}
    });
    // accord, brush, repère au-dessus
    let yt=s.at-g.u*1.05-(s.fx?s.fx*.72+.7:0)*g.u;
    if(x.sec&&!opt.nosec){const w=g.u*(.9+x.sec.length*.5), ys=yt-(x.ch||x.br||guessOf(x)?g.u*1.05:0)-g.u*.25-(P.diag&&x.ch?g.u*2.9:0); lyTop.appendChild(svgEl('rect',{x:xl-g.u*.2,y:ys-g.u*.78,width:w,height:g.u*1.02,rx:4,fill:'#2dd4bf',opacity:.18,stroke:'#2dd4bf','stroke-width':1}));
      lyTop.appendChild(svgEl('text',{x:xl-g.u*.2+w/2,y:ys,'text-anchor':'middle','font-size':g.u*.68,'font-weight':800,fill:'#5eead4','font-family':'system-ui'},x.sec));}
    if(x.ch&&P.diag)drawDiag(lyTop,x.ch,xl,yt-g.u*1.25,g);
    if(x.ch||x.br){lyTop.appendChild(svgEl('text',{x:xl,y:yt,'font-size':g.u*.95,'font-weight':800,fill:'#fb923c','font-family':'system-ui'},(x.ch||'')+(x.br?' '+x.br:''))); yt-=g.u*1.05;}
    else if(!PRINT){const gs=guessOf(x); if(gs){lyTop.appendChild(svgEl('text',{x:xl,y:yt,'font-size':g.u*.85,'font-weight':700,'font-style':'italic',fill:'#fb923c',opacity:.42,'font-family':'system-ui'},gs+' ?')); yt-=g.u*1.05;}}
    if(x.mk)lyTop.appendChild(svgEl('text',{x:xl,y:yt,'font-size':g.u*.82,'font-style':'italic','font-weight':700,fill:'#c4b5fd','font-family':'Georgia,serif'},x.mk.split(' ').map(T.markTxt).join(' ')));
    if(x.br){const played=x.n.map((n,r)=>n?r:-1).filter(r=>r>=0); if(played.length>1){const r1=Math.min(...played), r2=Math.max(...played), xb=pos[k].x+g.np*.2, ya=ry(s,r1)-g.u*.2, yb=ry(s,r2)+g.u*.2;
      let d=`M${xb},${x.br==='↑'?yb:ya}`; const steps=Math.max(2,Math.round((yb-ya)/(g.u*.6))), dy=(yb-ya)/steps*(x.br==='↑'?-1:1); for(let q=0;q<steps;q++)d+=` q${q%2?g.u*.22:-g.u*.22},${dy/2} 0,${dy}`;
      lyFx.appendChild(svgEl('path',{d,fill:'none',stroke:'#fdba74','stroke-width':1.4,'marker-end':'url(#te-ab)'}));}}
  });
  // paroles : une syllabe sous chaque note, trait d'union centré entre deux syllabes d'un mot
  if(g.ly){const yl=s=>s.bot+(g.rh?g.u*(g.dn.rb+.55):g.u*1.75); let prev=null;
    it.forEach((x,k)=>{if(x.k!=='beat'||!x.ly||HID.has(k))return; const p=pos[k], s=sys[p.si], xc=noteX(k)+g.cw/2, hy=/-$/.test(x.ly), txt=hy?x.ly.slice(0,-1):x.ly;
      lyTop.appendChild(svgEl('text',{x:xc,y:yl(s),'text-anchor':'middle','font-size':g.u*.8,'font-weight':500,fill:'#e4e4e7','font-family':'Georgia,"Times New Roman",serif'},txt));
      if(prev&&prev.hy&&prev.si===p.si)lyTop.appendChild(svgEl('text',{x:(prev.x+xc)/2,y:yl(s),'text-anchor':'middle','font-size':g.u*.8,fill:'#9b9ba6'},'-'));
      prev={x:xc,hy,si:p.si};});}
  // curseur : tout le temps en largeur, quelle que soit la note
  if(active&&!SEL&&!PRINT){const s=sys[pos[C.i].si], b=beatBand(C.i), y=ry(s,C.s);
    lyCur.appendChild(svgEl('rect',{x:b.x,y:y-g.rg*.42,width:b.w,height:g.rg*.84,rx:7,fill:'rgba(251,146,60,.16)',stroke:'#fb923c','stroke-width':2}));
    if(advT)lyCur.appendChild(svgEl('rect',{x:b.x,y:y+g.rg*.34,width:b.w,height:2.5,rx:1,fill:'#fb923c',class:'te-pulse'}));}
}
function drawBar(ly,x,p,s,g){
  const cx=p.x+p.w/2, y1=s.top, y2=s.bot, thin=(xx)=>ly.appendChild(svgEl('line',{x1:xx,y1,x2:xx,y2,stroke:'#c9c9d1','stroke-width':1.5})), thick=(xx)=>ly.appendChild(svgEl('rect',{x:xx-2.2,y:y1,width:4.4,height:y2-y1,fill:'#e4e4e7'}));
  const dots=(xx)=>{const m=(S()-1)/2; [m-1,m+1].forEach(q=>ly.appendChild(svgEl('circle',{cx:xx,cy:s.top+q*g.rg,r:g.u*.17,fill:'#e4e4e7'})));};
  const u=g.u;
  if(x.t==='|')thin(cx);
  else if(x.t==='||'){thin(cx-u*.14); thin(cx+u*.14);}
  else if(x.t==='|:'){thick(cx-u*.32); thin(cx-u*.02); dots(cx+u*.3);}
  else if(x.t===':|'){dots(cx-u*.3); thin(cx+u*.02); thick(cx+u*.32);}
  else if(x.t===':|:'){dots(cx-u*.6); thin(cx-u*.22); thick(cx); thin(cx+u*.22); dots(cx+u*.6);}
}
function drawPlay(){const svg=$('.te-staff svg',root); if(!svg||!LAY)return; let el=svg.querySelector('.te-play'); if(!play||play.cur==null){if(el)el.remove(); return;}
  const {g,sys,pos}=LAY, k=play.cur, s=sys[pos[k].si]; if(!el){el=svgEl('rect',{class:'te-play',rx:6,fill:'rgba(45,212,191,.22)',stroke:'#2dd4bf','stroke-width':1.2}); svg.appendChild(el);}
  {const host=$('.te-staff',root), px=pos[k].x; if(s.top<host.scrollTop+20||s.bot>host.scrollTop+host.clientHeight-40)host.scrollTo({top:Math.max(0,s.y-10),behavior:'smooth'}); if(px<host.scrollLeft||px>host.scrollLeft+host.clientWidth*.7)host.scrollTo({left:Math.max(0,px-host.clientWidth*.25),behavior:'smooth'});}
  el.setAttribute('x',pos[k].x+g.np*.35); el.setAttribute('width',T.beatW(items()[k])*g.cw+g.np*1.3); el.setAttribute('y',s.top-g.rg*.55); el.setAttribute('height',(S()-1)*g.rg+g.rg*1.1);}
function scrollToCursor(){if(!LAY||SEL)return; const {g,sys,pos}=LAY, p=pos[C.i]; if(!p)return; const s=sys[p.si], host=$('.te-staff',root), y=s.top+C.s*g.rg;
  if(y-g.u*3<host.scrollTop)host.scrollTop=Math.max(0,s.y-6); else if(y+g.u*3>host.scrollTop+host.clientHeight)host.scrollTop=y+g.u*3-host.clientHeight;
  if(p.x<host.scrollLeft+g.u*3)host.scrollLeft=Math.max(0,p.x-g.u*5); else if(p.x+p.w>host.scrollLeft+host.clientWidth-g.u*2)host.scrollLeft=p.x+p.w-host.clientWidth+g.u*6;}

/* ---------- repérage d'un point de la portée ---------- */
function hit(cx,cy,pick){
  if(!LAY)return null; const svg=$('.te-staff svg',root); if(!svg)return null; const R=svg.getBoundingClientRect(), x=cx-R.left, y=cy-R.top;
  if(pick&&LAY.all){let best=null, bd=1e9; LAY.all.tr.forEach((TL,k)=>TL.sys.forEach(s=>{const d=y<s.top-TL.g.top*.8?s.top-TL.g.top*.8-y:y>s.bot+TL.g.bot?y-s.bot-TL.g.bot:0; if(d<bd){bd=d; best=k;}}));
    if(best!=null&&best!==SONG.ti){setTrack(best); render();}}
  const {g,sys,pos}=LAY;
  let s=sys.find(q=>y>=q.y&&y<q.bot+g.bot+g.gap/2); if(!s)s=y<sys[0].y?sys[0]:sys[sys.length-1];
  if(LAY.all){let bd=1e9; sys.forEach(q=>{const d=Math.abs(y-(q.top+q.bot)/2); if(d<bd){bd=d; s=q;}});}
  const si=sys.indexOf(s); let k=s.idx.length?s.idx[0]:items().length-1; for(const q of s.idx){if(x>=pos[q].x)k=q;}
  const zone=y<(s.at!=null?s.at:s.top)-g.rg*.2||(!g.st&&y<s.top-g.rg*.55)?'top':'staff';
  return {i:k,s:clamp(Math.round((y-s.top)/g.rg),0,S()-1),zone,si};}

/* ---------- interactions sur la portée ---------- */
function bindStaff(){
  const el=$('.te-staff',root); let st=null;
  el.addEventListener('pointerdown',e=>{if(e.button>0)return; const fx=e.target&&e.target.closest&&e.target.closest('[data-fix]'); if(fx){e.preventDefault(); const [k,a,b,df]=fx.getAttribute('data-fix').split(':').map(Number); if(k>=0&&k!==SONG.ti)setTrack(k); fixMeasure(a,b,df); return;} const h=hit(e.clientX,e.clientY,true); if(!h)return; closePop(); el.focus({preventScroll:true});
    st={h,x:e.clientX,y:e.clientY,drag:false,id:e.pointerId};
    const it=items()[h.i];
    if(T.isBeat(it)&&h.zone==='staff')st.lp=setTimeout(()=>{if(st&&!st.drag){st.lp=null; st.done=true; C={i:h.i,s:h.s}; SEL=null; typing=null; render(); if(curNote())notePop(); else beatPop(); try{navigator.vibrate&&navigator.vibrate(10);}catch(x){}}},480);});
  el.addEventListener('pointermove',e=>{if(!st||st.done)return; if(!st.drag&&Math.hypot(e.clientX-st.x,e.clientY-st.y)>8){st.drag=true; clearTimeout(st.lp); try{el.setPointerCapture(e.pointerId);}catch(x){}}
    if(st.drag){const h=hit(e.clientX,e.clientY); if(!h)return; const a=st.h; const n={anchor:{i:a.i,s:a.s},a:Math.min(a.i,h.i),b:Math.max(a.i,h.i),r1:Math.min(a.s,h.s),r2:Math.max(a.s,h.s)};
      if(!SEL||SEL.a!==n.a||SEL.b!==n.b||SEL.r1!==n.r1||SEL.r2!==n.r2){SEL=n; C={i:T.isBeat(items()[h.i])?h.i:C.i,s:h.s}; typing=null; render();}}});
  const up=e=>{if(!st)return; clearTimeout(st.lp); const s0=st; st=null; if(s0.done||s0.drag)return;
    const h=s0.h, it=items()[h.i];
    if(it.k==='bar'){barPop(h.i,e); return;}
    if(h.zone==='top'){C={i:h.i,s:C.s}; SEL=null; render(); beatPop(); return;}
    const again=C.i===h.i&&C.s===h.s&&!SEL;
    C={i:h.i,s:h.s}; SEL=null; typing=null; clearTimeout(advT); advT=null; render();
    if(again&&curNote()&&e.pointerType!=='mouse'){} };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',()=>{if(st){clearTimeout(st.lp); st=null;}});
  el.addEventListener('contextmenu',e=>{const h=hit(e.clientX,e.clientY); if(!h)return; e.preventDefault(); const it=items()[h.i]; if(it.k==='bar')return barPop(h.i,e); C={i:h.i,s:h.s}; SEL=null; render(); if(curNote())notePop(); else beatPop();});
  const PT=new Map(); let pinch=null, praf=0;
  el.addEventListener('pointerdown',e=>{PT.set(e.pointerId,[e.clientX,e.clientY]); if(PT.size===2){const [a,b]=[...PT.values()]; pinch={d0:Math.hypot(a[0]-b[0],a[1]-b[1]),z0:P.zoom}; if(st){clearTimeout(st.lp); st=null;} e.stopImmediatePropagation();}},true);
  el.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId))return; PT.set(e.pointerId,[e.clientX,e.clientY]); if(pinch&&PT.size>=2){e.stopImmediatePropagation(); const [a,b]=[...PT.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); const z=pinch.z0*d/Math.max(20,pinch.d0); if(!praf)praf=requestAnimationFrame(()=>{praf=0; setZoom(z);});}},true);
  const pend=e=>{PT.delete(e.pointerId); if(PT.size<2)pinch=null;};
  el.addEventListener('pointerup',pend,true); el.addEventListener('pointercancel',pend,true);
  el.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return; e.preventDefault(); setZoom(P.zoom*Math.exp(-clamp(e.deltaY,-60,60)*.004));},{passive:false});
}
function setZoom(z){P.zoom=Math.round(clamp(z,.6,2.2)*100)/100; savePrefs(); render();}

/* ---------- clavier ---------- */
const IS_MAC=/Mac|iP(hone|ad|od)/.test((typeof navigator!=='undefined'&&(navigator.platform||navigator.userAgent))||'');
function onKey(e){
  if(!root||root.hidden)return; const tg=e.target; if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.tagName==='SELECT'))return;
  if($('.te-back')){if(e.key==='Escape'){closeDlg(); e.preventDefault();} return;}
  const k=e.key||'', kl=k.toLowerCase(), code=e.code||'', ctl=e.ctrlKey||e.metaKey, sh=e.shiftKey;
  const isDig=/^Digit/.test(code);
  // + et − (pavé numérique, touche « + = », touche « - » ou « ) » des claviers AZERTY)
  const plus=code==='NumpadAdd'||(!/^Numpad/.test(code)&&(k==='+'||k==='='));
  const minus=code==='NumpadSubtract'||(!/^Numpad/.test(code)&&!isDig&&(k==='-'||(k===')'&&code==='Minus')||k==='_'&&!isDig));
  const stop=()=>e.preventDefault();
  if($('.te-preview:not([hidden])',root)){if(k==='Escape'){stop(); previewClose();} else if(ctl&&kl==='p'){stop(); previewPrint();} return;}
  if(k==='['||k===']'){stop(); if(!P.ascii)repeatMark(k==='['); return;} // aussi avec AltGr
  if(ctl){
    if(kl==='z'){stop(); sh?redo():undo(); return;}
    if(kl==='p'){stop(); previewOpen(); return;}
    if(kl==='y'){stop(); redo(); return;}
    if(kl==='c'){stop(); copySel(false); return;}
    if(kl==='x'){stop(); copySel(true); return;}
    if(kl==='v'){stop(); paste(); return;}
    if(kl==='a'){stop(); SEL={anchor:{i:0,s:0},a:0,b:items().length-1,r1:0,r2:S()-1}; render(); return;}
    if(P.ascii||e.altKey)return;
    if(kl==='d'){stop(); setBrush(sh?'⋰':'↓'); return;}
    if(kl==='u'){stop(); setBrush(sh?'⋰':'↑'); return;}
    if(k===' '){stop(); playFromStart(); return;}
    if(k==='Insert'){stop(); insBeat(); return;}
    if(k==='Delete'){stop(); delMeasure(); return;}
    if(k==='ArrowRight'||k==='ArrowLeft'){stop(); moveBar(k==='ArrowRight'?1:-1,sh); return;}
    if(k==='Home'){stop(); jumpTo(0,sh); return;}
    if(k==='End'){stop(); jumpTo(items().length-1,sh); return;}
    if(IS_MAC&&(plus||minus)){stop(); if(plus)(e.metaKey?insBar('|'):insBeat()); else (e.metaKey?delBeat():delMeasure()); return;}
    return;}
  if(P.ascii)return;
  if(k==='?'||k==='F1'){stop(); keysDlg(); return;}
  if(e.altKey&&sh&&(k==='ArrowUp'||k==='ArrowDown')){stop(); transpose(k==='ArrowUp'?1:-1); return;}
  if(e.altKey&&!sh&&(k==='ArrowRight'||k==='ArrowLeft')){stop(); move(k==='ArrowRight'?1:-1,0,false); const a=ac(), b=curBeat(); if(a&&b&&!T.isEmpty(b))beatSound(b,a.currentTime+.01); return;}
  let done=true;
  const dg=/^(Digit|Numpad)([0-9])$/.exec(code);
  if(k==='|')insBar('|');
  else if(k==='%')repeatMeasure();
  else if(/^[0-9]$/.test(k))digit(+k);
  else if(dg&&!e.altKey&&(dg[1]==='Numpad'||!sh))digit(+dg[2]);  // AZERTY : & é " ' ( … sans Maj
  else if(k==='ArrowRight')move(1,0,sh);
  else if(k==='ArrowLeft')move(-1,0,sh);
  else if(k==='ArrowUp')move(0,-1,sh);
  else if(k==='ArrowDown')move(0,1,sh);
  else if(k===' ')playToggle();
  else if(k==='Enter')advanceRest();
  else if(k==='Backspace')clearCell();
  else if(k==='Delete')delBeat();
  else if(k==='Insert')insBar('|');
  else if(k==='Home')jumpTo(barStart(C.i),sh);
  else if(k==='End')jumpTo(barEnd(C.i),sh);
  else if(k==='Escape'){if($('.te-preview:not([hidden])',root))return previewClose(); if(P.pm)return playMode(false); SEL=null; closePop(); render();}
  else if(k==='*')plus10();
  else if(plus)shorter();
  else if(minus)longer();
  else if(k==='.'||code==='NumpadDecimal')RH()?setDur({dot:1}):toast('Pointée : passe en mode mesuré (bouton du rythme en haut)');
  else if(kl==='r')restKey();
  else if(kl==='h')toggleFx('lg');
  else if(kl==='s'||k==='/'||k==='\\')toggleFx('sl');
  else if(kl==='b')toggleFx('b');
  else if(kl==='v'||kl==='w'||k==='~')toggleFx('v');
  else if(kl==='x')toggleFx('x');
  else if(kl==='y')toggleFx('ha');
  else if(kl==='o')toggleFx('g');
  else if(kl==='a')chordDlg();
  else if(kl==='t')setDur({tuc:1});
  else if(kl==='l')tieKey();
  else if(kl==='p')beatFlag('pm');
  else if(kl==='i')beatFlag('lr');
  else if(k==='%')repeatMeasure();
  else if(k==='<')shorter();
  else if(k==='>')longer();
  else done=false;
  if(done)stop();
}
/* ---------- raccourcis façon Guitar Pro ---------- */
function extSel(from,full){const a=SEL&&SEL.anchor?SEL.anchor:from;
  SEL={anchor:a,full,a:Math.min(a.i,C.i),b:Math.max(a.i,C.i),r1:full?0:Math.min(a.s,C.s),r2:full?S()-1:Math.max(a.s,C.s)};}
function tieKey(){ // L : note liée à la précédente sur la même corde
  const targets=SEL?selNotes():[[curBeat(),C.s]];
  const it=items(); snap('Note liée'); let n0=0;
  targets.forEach(([b,s])=>{const n=b.n[s]; if(n&&n.ti){delete n.ti; n0++; return;}
    const i=it.indexOf(b); let j=T.prevBeatIdx(it,i); while(j>=0&&!it[j].n[s])j=T.prevBeatIdx(it,j);
    const pn=j>=0?it[j].n[s]:null; if(!pn||pn.f==='x')return; b.n[s]={f:pn.f,ti:1}; n0++;});
  if(!n0){H.pop(); return toast('Pas de note à prolonger sur cette corde');}
  render();}
function beatFlag(k){const it=items(), tg=(SEL?it.slice(SEL.a,SEL.b+1):[curBeat()]).filter(x=>T.isBeat(x)&&!isTail(it.indexOf(x)));
  if(!tg.length)return; snap('Palm mute / let ring'); const on=!tg.every(b=>b[k]); tg.forEach(b=>{if(on)b[k]=1; else delete b[k];}); render(); toast((k==='pm'?'Palm mute':'Let ring')+(on?'':' retiré'));}
function measRange(i){return [barStart(i),barEnd(i)];}
function repeatMeasure(){ // % : recopie la mesure précédente (ou double la mesure courante si elle est déjà remplie)
  const it=items(); let [a,b]=measRange(C.i); const beatsIn=(x,y)=>it.slice(x,y+1).filter((q,k)=>T.isBeat(q)&&!isTail(x+k));
  const filled=beatsIn(a,b).some(q=>q.n.some(Boolean));
  let src; if(filled)src=[a,b]; else{if(a<2)return toast('Pas de mesure précédente'); src=measRange(a-2);}
  const copy=JSON.parse(JSON.stringify(it.slice(src[0],src[1]+1).filter((q,k)=>T.isBeat(q)&&!isTail(src[0]+k)))); if(!copy.length)return;
  snap('Recopier la mesure'); copy.forEach(q=>{delete q.mk; delete q.ch;});
  if(filled){const end=b+1<it.length&&it[b+1].k==='bar'?b+1:b; const ins=[...(it[end].k==='bar'?[]:[{k:'bar',t:'|'}]),...copy]; if(isTail(end)){it.splice(end,0,{k:'bar',t:'|'},...copy);} else {it.splice(end+1,0,...copy,...(it[end+1]&&it[end+1].k==='bar'?[]:[{k:'bar',t:'|'}]));} C.i=it.indexOf(copy[0]);}
  else{const rm=it.slice(a,b+1).filter((q,k)=>T.isBeat(q)&&!isTail(a+k)).length; it.splice(a,rm,...copy); C.i=a;}
  tail(); fixCursor(); render(); toast('Mesure recopiée');}
const SEC_P=['Intro','Couplet','Pré-refrain','Refrain','Pont','Solo','Break','Outro','Fin'];
function secDlg(){const b=curBeat(); if(!b)return;
  const d=dlg(`<h3>Section <button class="ic" data-x>✕</button></h3><div class="te-chips">${SEC_P.map(s=>`<button data-sp="${esc(s)}" aria-pressed="${b.sec===s}">${esc(s)}</button>`).join('')}</div>
    <input data-sn value="${esc(b.sec||'')}" placeholder="Ou un nom libre : Couplet 2, Riff…" style="width:100%">
    <div style="display:flex;gap:8px;justify-content:flex-end">${b.sec?'<button data-sdel style="color:#fca5a5">Retirer</button>':''}<button class="te-ok" data-sok>OK</button></div>`);
  const inp=d.querySelector('[data-sn]'); setTimeout(()=>inp.focus(),30);
  const ok=v=>{closeDlg(); snap(); if(v)b.sec=v; else delete b.sec; render();};
  d.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return; e.stopPropagation();
    if(t.dataset.sp)ok(t.dataset.sp); else if(t.hasAttribute('data-sok'))ok(inp.value.trim()); else if(t.hasAttribute('data-sdel'))ok(''); else if(t.hasAttribute('data-x'))closeDlg();});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault(); ok(inp.value.trim());}});}
const lyBeat=(it,i)=>T.isBeat(it[i])&&!isTail(i)&&it[i].n.some(n=>n&&!n.ti); // une syllabe par note attaquée
function lyricsText(){const it=items(); const toks=[]; let started=false, pend=0;
  it.forEach((x,i)=>{if(!lyBeat(it,i))return; if(x.ly){if(started)for(let q=0;q<pend;q++)toks.push('_'); pend=0; started=true; toks.push(x.ly);} else if(started)pend++;});
  let s=''; toks.forEach(tk=>{s+=s&&!/-$/.test(s)?' '+tk:tk;}); return s;}
function lyricsDlg(){const it=items(), hasCur=it.slice(0,C.i).some((x,i)=>lyBeat(it,i));
  const d=dlg(`<h3>Paroles · ${esc(trName(SONG.ti))} <button class="ic" data-x>✕</button></h3>
    <p style="margin:0;color:var(--mu);font-size:12.5px">Une syllabe va sous chaque note jouée. Coupe les mots avec un tiret (<b>chan-son</b>), tape <b>_</b> pour passer une note.</p>
    <textarea data-lt rows="7" style="width:100%;font:15px/1.5 Georgia,serif" placeholder="Il é-tait un pe-tit na-vi-re…">${esc(lyricsText())}</textarea>
    <div class="te-seg" role="group"><button data-lf="0" aria-pressed="${!hasCur}">Depuis le début</button><button data-lf="1" aria-pressed="${hasCur}">Depuis le curseur</button></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button data-lclr style="color:#fca5a5">Effacer les paroles</button><span style="flex:1"></span><button class="te-ok" data-lok>Placer</button></div>`);
  let from=hasCur?1:0; const ta=d.querySelector('[data-lt]'); setTimeout(()=>ta.focus(),30);
  d.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation();
    if(b.dataset.lf!=null){from=+b.dataset.lf; d.querySelectorAll('[data-lf]').forEach(x=>x.setAttribute('aria-pressed',x===b));}
    else if(b.hasAttribute('data-x'))closeDlg();
    else if(b.hasAttribute('data-lclr')){snap('Paroles'); items().forEach(x=>{delete x.ly;}); closeDlg(); render(); toast('Paroles effacées');}
    else if(b.hasAttribute('data-lok')){const syl=[]; ta.value.trim().split(/\s+/).filter(Boolean).forEach(w=>{if(w==='_')return syl.push(null); const parts=w.split('-'); parts.forEach((q,k)=>{if(q==='_'){syl.push(null); return;} if(q||k<parts.length-1)syl.push(q+(k<parts.length-1?'-':''));});});
      snap('Paroles'); const it2=items(), i0=from?C.i:0; it2.forEach((x,i)=>{if(i>=i0&&x.ly)delete x.ly;}); let q=0, last=-1;
      for(let i=i0;i<it2.length&&q<syl.length;i++){if(!lyBeat(it2,i))continue; const sy=syl[q++]; if(sy)it2[i].ly=sy; last=i;}
      if(P.lyr===false){P.lyr=true; savePrefs();} closeDlg(); render(); toast(q<syl.length?'Plus de syllabes que de notes : '+(syl.length-q)+' en trop':'Paroles placées',2600);}});}
function sectionList(){ // sections de toutes les pistes, par numéro de mesure
  const out=[]; SONG.tracks.forEach(tr=>{let m=0; tr.items.forEach(x=>{if(x.k==='bar')m++; else if(x.sec&&!out.some(o=>o.m===m&&o.n===x.sec))out.push({m,n:x.sec});});});
  return out.sort((a,b)=>a.m-b.m);}
function jumpMeasure(m){const it=items(); let k=0, i=0; while(i<it.length&&k<m){if(it[i].k==='bar')k++; i++;} jumpTo(Math.min(i,it.length-1),false);}
function secPop(btn){const R0=btn.getBoundingClientRect(), L=sectionList(), ms=T.measures(D), M=RH()?T.measTicks(SONG.rh.sig):0;
  const secAt={}; L.forEach(s=>{secAt[s.m]=s.n;}); const curM=ms.findIndex(m=>C.i>=m.a&&C.i<=m.b);
  const COLS=['#2dd4bf','#fb923c','#c4b5fd','#7dd3fc','#bef264','#f9a8d4']; const secCol={}; let ci=0; L.forEach(s=>{if(!(s.n in secCol))secCol[s.n]=COLS[ci++%COLS.length];});
  let cs=null; const cells=ms.filter(m=>m.beats||!m.last).map((m,k)=>{if(secAt[k])cs=secAt[k]; const bad=RH()&&m.beats&&!m.last&&m.ticks!==M, empty=!it2(m).some(q=>q.n.some(Boolean));
    return `<button class="te-mcell" data-jm="${k}" aria-pressed="${k===curM}" style="${cs?`border-bottom:3px solid ${secCol[cs]}`:''}" title="Mesure ${k+1}${cs?' · '+esc(cs):''}${bad?' · '+(m.ticks<M?'incomplète':'trop pleine'):''}">${k+1}${bad?'<i></i>':''}${empty?'<s></s>':''}</button>`;}).join('');
  const p0=popAt(`<div class="te-lab">Sections</div><div class="te-grid" style="grid-template-columns:1fr 1fr">${L.map(s=>`<button data-jm="${s.m}"><b style="color:${secCol[s.n]}">${esc(s.n)}</b> <small style="color:var(--mu)">m. ${s.m+1}</small></button>`).join('')||'<span style="color:var(--mu);font-size:12.5px;grid-column:span 2">Pas encore de section : appui long au-dessus d’un temps, « Nommer une section ».</span>'}</div>
    <div class="te-lab">Mesures</div><div class="te-mgrid">${cells}</div><p style="margin:0;color:var(--mu);font-size:11.5px">Point orange : mesure incomplète ou trop pleine · trait : mesure vide</p>`,R0.left+R0.width/2,R0.bottom+4);
  p0.addEventListener('click',e=>{const b=e.target.closest('[data-jm]'); if(!b)return; e.stopPropagation(); closePop(); jumpMeasure(+b.dataset.jm);});
  return;
  function it2(m){return items().slice(m.a,m.b).filter((q,ii)=>T.isBeat(q)&&!isTail(m.a+ii));}
  const p=popAt(`<div class="te-lab">Sections</div><div class="te-grid" style="grid-template-columns:1fr">${L.map(s=>`<button data-jm="${s.m}"><b>${esc(s.n)}</b> <small style="color:var(--mu)">mesure ${s.m+1}</small></button>`).join('')||'<span style="color:var(--mu);font-size:13px">Aucune section : appui long au-dessus d’un temps, puis « Nommer une section ».</span>'}</div>`,R0.left+R0.width/2,R0.bottom+4);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-jm]'); if(!b)return; e.stopPropagation(); closePop(); jumpMeasure(+b.dataset.jm);});}
function fixMeasure(a,b,diff){ // « manque » : silences en fin de mesure ; « trop » : la fin de la mesure est raccourcie
  const it=items(); snap('Réparer la mesure'); const rest=d=>({k:'beat',n:new Array(S()).fill(null),sp:1,d});
  if(diff<0){const ds=T.ticksToDurs(-diff)||[]; const at=b<it.length?b:(isTail(it.length-1)?it.length-1:it.length); it.splice(at,0,...ds.map(rest)); toast('Mesure complétée');}
  else{let E=diff; for(let i=Math.min(b,it.length)-1;i>=a&&E>0;i--){const x=it[i]; if(!T.isBeat(x)||isTail(i))continue; const tk=T.ticksOf(x.d);
      if(tk>E){const ds=T.ticksToDurs(tk-E); if(!ds){break;} x.d=ds[0]; delete x.d.tu; const more=ds.slice(1).map(d=>x.n.some(Boolean)?{k:'beat',n:x.n.map(n=>n&&n.f!=='x'?{f:n.f,ti:1}:null),sp:1,d}:rest(d)); it.splice(i+1,0,...more); E=0;}
      else{it.splice(i,1); E-=tk; if(C.i>i)C.i--;}}
    toast('Mesure ajustée');}
  tail(); fixCursor(); render();}
let LASTM=null;
function autoFill(){ // en sortant d'une mesure incomplète, on la complète par des silences
  if(!P.afill||!RH()){LASTM=null; return;} const it=items(), M=T.measTicks(SONG.rh.sig), ms=T.measures(D);
  const curM=ms.findIndex(m=>C.i>=m.a&&C.i<=m.b); const key=D;
  if(LASTM&&LASTM.tr===key&&LASTM.m!==curM&&LASTM.m<ms.length){const m=ms[LASTM.m]; if(m&&!m.last&&m.beats&&m.ticks<M){const ds=T.ticksToDurs(M-m.ticks); if(ds){it.splice(m.b,0,...ds.map(d=>({k:'beat',n:new Array(S()).fill(null),sp:1,d}))); if(C.i>=m.b)C.i+=ds.length; T.normBars(D,P.dur);}}}
  const ms2=T.measures(D); LASTM={tr:key,m:ms2.findIndex(m=>C.i>=m.a&&C.i<=m.b)};}
function viewPop(btn){const R0=btn.getBoundingClientRect();
  const tg=(k,l,on,ti)=>`<button data-vo="${k}" aria-pressed="${on}" title="${ti||''}">${l}</button>`;
  const p=popAt(`<div class="te-lab">Espacement</div><div class="te-seg" role="group" style="display:flex">${Object.keys(DENS).map(k=>`<button data-dens="${k}" style="flex:1" aria-pressed="${(P.dens||'normal')===k}">${DENS[k].l}</button>`).join('')}</div><div class="te-lab">Affichage</div><div class="te-grid" style="grid-template-columns:1fr">${tg('diag','▦ Diagrammes d’accords',!!P.diag,'Au-dessus des noms d’accords')}${tg('nums','# Numéros de mesure',P.nums!==false)}${tg('sim','% Mesures identiques en « % »',P.sim!==false)}${tg('lyr','♪ Paroles sous la tab',P.lyr!==false)}${tg('staff','𝄞 Portée (notes)',!!P.staff,'Les notes sur une portée au-dessus de la tab')}</div><div class="te-grid" style="grid-template-columns:1fr"><button data-lyrdlg>✎ Écrire les paroles…</button></div>`,R0.left+R0.width/2,R0.bottom+4);
  p.addEventListener('click',e=>{if(e.target.closest('[data-lyrdlg]')){closePop(); return lyricsDlg();} const dz=e.target.closest('[data-dens]'); if(dz){e.stopPropagation(); P.dens=dz.dataset.dens; p.querySelectorAll('[data-dens]').forEach(x=>x.setAttribute('aria-pressed',x===dz)); savePrefs(); render(); return;} const b=e.target.closest('[data-vo]'); if(!b)return; e.stopPropagation(); const k=b.dataset.vo;
    if(k==='diag'||k==='staff')P[k]=!P[k]; else P[k]=P[k]===false?true:false; b.setAttribute('aria-pressed',k==='diag'||k==='staff'?!!P[k]:P[k]!==false); savePrefs(); render();});}
function playMode(on){P.pm=!!on; root.classList.toggle('te-pmode',!!on); closePop(); render(); if(on)toast('Mode jouer : Espace pour écouter, Échap pour revenir',2600);}
const TOUR=[
  ['.te-staff','Écrire','Clique une case et tape le numéro de case. <b>Appui long</b> sur une note (ou au-dessus d’un temps) : effets, accord, section, technique.'],
  ['[data-addtrk]','Plusieurs pistes','Ajoute une basse, une 2e guitare… <b>Tout</b> les montre alignées, mesure par mesure. Le bouton <b>Plan</b> saute à une section.'],
  ['[data-play]','Écouter et travailler','Espace pour écouter. À côté, le <b>mode travail</b> : boucle, métronome, vitesse, batterie et basse. Touche <b>?</b> : tous les raccourcis (ceux de Guitar Pro).']];
function tour(i){i=i||0; $$('.te-tour',root).forEach(x=>x.remove()); if(i>=TOUR.length){try{localStorage.setItem('tabEditor.tour','1');}catch(e){} return;}
  const [sel,h,txt]=TOUR[i], el=$(sel,root); if(!el||!el.getClientRects().length)return tour(i+1); const R0=el.getBoundingClientRect();
  const b=document.createElement('div'); b.className='te-tour'; b.innerHTML=`<div style="font-weight:800;margin-bottom:4px">${h}</div>${txt}<div class="te-tnav"><span>${i+1} / ${TOUR.length}</span><span style="display:flex;gap:6px"><button data-tskip>Passer</button><button class="te-ok" data-tnext>${i<TOUR.length-1?'Suivant':'C’est parti'}</button></span></div>`;
  root.appendChild(b); const W=b.offsetWidth, Hh=b.offsetHeight; let x=Math.min(innerWidth-W-10,Math.max(10,R0.left+R0.width/2-W/2)), y=sel==='.te-staff'?R0.top+60:R0.bottom+10; if(y+Hh>innerHeight-10)y=Math.max(10,R0.top-Hh-10); b.style.left=x+'px'; b.style.top=y+'px';
  b.addEventListener('click',e=>{const t2=e.target.closest('button'); if(!t2)return; e.stopPropagation(); if(t2.hasAttribute('data-tskip'))tour(99); else tour(i+1);});}
function barStart(i){const it=items(); let j=i; while(j>0&&it[j-1].k!=='bar')j--; return j;}
function barEnd(i){const it=items(); let j=i; while(j<it.length-1&&it[j+1].k!=='bar')j++; return j;}
function jumpTo(i,ext){const it=items(), from={...C}; if(!T.isBeat(it[i])){const j=T.nextBeatIdx(it,i); i=j>=0?j:T.prevBeatIdx(it,i);} if(i<0)return;
  clearTimeout(advT); advT=null; typing=null; C.i=i;
  if(ext)extSel(from,true); else SEL=null;
  render();}
function moveBar(dir,ext){const it=items(); let i;
  if(ext){ // Maj+Ctrl : sélection jusqu'au bout de la mesure, puis mesure par mesure
    if(dir>0){const e=barEnd(C.i), last=isTail(e)&&e>0&&T.isBeat(it[e-1])?e-1:e; i=C.i<last?last:(last+2<it.length?barEnd(last+2):it.length-1); if(isTail(i)&&i>0&&T.isBeat(it[i-1]))i--;}
    else{const s=barStart(C.i); i=C.i>s?s:(s>=2?barStart(s-2):0);}
    return jumpTo(i,true);}
  if(dir>0){i=barEnd(C.i)+2; if(i>=it.length)i=it.length-1;}
  else{const s=barStart(C.i); i=s>=2?barStart(s-2):0;}
  jumpTo(i,false);}
function spStep(d){const it=items(), tg=(SEL?it.slice(SEL.a,SEL.b+1):[curBeat()]).filter(x=>T.isBeat(x)); if(!tg.length)return; snap('Espacement'); tg.forEach(b=>b.sp=clamp((b.sp||1)+d,1,8)); render();}
function shorter(){RH()?durStep(1):spStep(-1);}
function longer(){RH()?durStep(-1):spStep(1);}
function setBrush(v){const it=items(), tg=(SEL?it.slice(SEL.a,SEL.b+1):[curBeat()]).filter(x=>T.isBeat(x)&&!T.isEmpty(x));
  if(!tg.length)return toast('Place-toi sur un accord'); snap('Brush'); const on=tg.every(b=>b.br===v); tg.forEach(b=>{if(on)delete b.br; else b.br=v;}); render();
  toast(on?'Brush retiré':({'↓':'Brush ↓','↑':'Brush ↑','⋰':'Arpège'})[v]);}
function restKey(){ // R : le temps devient un silence, puis temps suivant
  clearTimeout(advT); advT=null; typing=null; if(SEL){SEL=null;}
  const b=curBeat(); if(b&&!T.isEmpty(b)&&!isTail(C.i)){snap('Silence'); b.n=b.n.map(()=>null); delete b.br;}
  advanceRest();}
function delMeasure(){const it=items(); let a=barStart(C.i), b=barEnd(C.i);
  if(b+1<it.length&&it[b+1].k==='bar')b++; else if(a>0&&it[a-1].k==='bar')a--;
  if(isTail(b))b--; if(b<a)return; snap('Supprimer la mesure'); it.splice(a,b-a+1); C.i=Math.min(a,it.length-1); SEL=null; tail(); fixCursor(); render(); toast('Mesure supprimée');}
function repeatMark(open){const it=items(); snap('Reprise');
  if(open){const s=barStart(C.i);
    if(s>0&&it[s-1].k==='bar'){const x=it[s-1]; x.t=({'|':'|:','||':'|:','|:':'|',':|':':|:',':|:':':|'})[x.t]||'|:'; delete x.man;}
    else{it.splice(s,0,{k:'bar',t:'|:'}); C.i++;}}
  else{const e=barEnd(C.i);
    if(e+1<it.length&&it[e+1].k==='bar'){const x=it[e+1]; x.t=({'|':':|','||':':|',':|':'|','|:':':|:',':|:':'|:'})[x.t]||':|'; delete x.man;}
    else{const at=isTail(e)?e:e+1; it.splice(at,0,{k:'bar',t:':|'});}}
  tail(); fixCursor(); render();}
function playFromStart(){if(play)stopPlay(); playToggle(true);}
function keysDlg(){
  // « & » sépare les touches d'une combinaison, « / » les variantes
  const K=s=>s.split('&').map(x=>`<span class="k">${x}</span>`).join('<i>+</i>');
  const sec=(h,rows)=>`<div class="te-lab">${h}</div><div class="te-kl">${rows.map(([k,l])=>`<div>${k.split('/').map(K).join('<i> / </i>')}</div><div>${l}</div>`).join('')}</div>`;
  const C1=IS_MAC?'⌘':'Ctrl';
  const d=dlg(`<h3><span>Raccourcis clavier <small style="font-weight:500;color:var(--mu);font-size:12.5px">· les mêmes que Guitar Pro</small></span><button class="ic" data-x>✕</button></h3>
  <div class="te-keysg">
  <div>${sec('Saisie',[['0 – 9','Case (deux chiffres rapides : 10 à 29)'],['*','Ajouter 10'],['⌫','Effacer la note'],['R','Silence, puis temps suivant'],['Entrée','Temps suivant']])}
  ${sec('Déplacement',[['←/→','Temps'],['↑/↓','Corde'],[C1+'&←/'+C1+'&→','Mesure précédente / suivante'],['Début/Fin','Début / fin de la mesure'],[C1+'&Début/'+C1+'&Fin','Début / fin du morceau'],['Alt&←/Alt&→','Avancer en écoutant'],['Maj&flèches','Sélection']])}
  ${sec('Rythme',[['+','Durée plus courte'],['−','Durée plus longue'],['.','Pointée'],['T','Triolet']])}</div>
  <div>${sec('Effets',[['H','Hammer-on / pull-off'],['S','Glissé'],['B','Bend'],['V','Vibrato'],['X','Note étouffée'],['Y','Harmonique'],['O','Note fantôme'],['L','Note liée à la précédente'],['P','Palm mute'],['I','Let ring']])}
  ${sec('Accords',[['A','Poser un accord'],[C1+'&D','Brush ↓'],[C1+'&U','Brush ↑'],[C1+'&Maj&D','Arpège']])}
  ${sec('Structure',IS_MAC?[['⌘&+','Barre de mesure'],['Ctrl&+','Insérer un temps'],['⌘&−','Supprimer le temps'],['Ctrl&−','Supprimer la mesure'],['[/]','Début / fin de reprise'],['%','Recopier la mesure']]:[['Inser','Barre de mesure'],['Ctrl&Inser','Insérer un temps'],['Suppr','Supprimer le temps'],['Ctrl&Suppr','Supprimer la mesure'],['[/]','Début / fin de reprise'],['%','Recopier la mesure']])}
  ${sec('Lecture et édition',[['Espace','Écouter / pause'],[C1+'&Espace','Écouter depuis le début'],[C1+'&Z/'+C1+'&Y','Annuler / rétablir'],[C1+'&C/X/V','Copier / couper / coller'],['Alt&Maj&↑/↓','Transposer d’un demi-ton'],['?','Cette aide']])}</div>
  </div>
  <p style="margin:0;color:var(--mu);font-size:12px">En mode libre, + et − resserrent ou élargissent l’espace après le temps. Une mesure identique à la précédente s’affiche « % » tant que le curseur n’y est pas.</p>`,'te-dlg-wide');
  d.addEventListener('click',e=>{if(e.target.closest('[data-x]')){e.stopPropagation(); closeDlg();}});}
function advanceRest(){clearTimeout(advT); advT=null; const it=items();
  if(SEL){SEL=null;}
  // Espace : temps suivant (en créant un silence si on est au bout)
  let j=T.nextBeatIdx(it,C.i); if(j<0){snap(); it.push(T.emptyBeat(S())); j=it.length-1;} C.i=j; if(P.step==='chord')C.s=0; typing=null; render();}

/* ---------- popovers ---------- */
function closePop(){$$('.te-pop').forEach(p=>p.remove());}
function popAt(html,ax,ay){closePop(); const p=document.createElement('div'); p.className='te-pop'; p.innerHTML=html; root.appendChild(p);
  const r=p.getBoundingClientRect(); let x=clamp(ax-r.width/2,8,innerWidth-r.width-8), y=ay+12; if(y+r.height>innerHeight-8)y=Math.max(8,ay-r.height-12);
  p.style.left=x+'px'; p.style.top=y+'px'; setTimeout(()=>document.addEventListener('pointerdown',function f(e){if(!p.contains(e.target)){p.remove(); document.removeEventListener('pointerdown',f,true);}},true),0); return p;}
function cellXY(){const {g,sys,pos}=LAY, p=pos[C.i], s=sys[p.si], R=$('.te-staff svg',root).getBoundingClientRect(); return [R.left+p.x+g.np+g.cw, R.top+s.top+C.s*g.rg];}
const FXK={lg:'H',sl:'S',b:'B',v:'V',x:'X',ha:'Y',g:'O',ti:'L'};
const FX=[['ti','Liée','_','#e4e4e7'],['lg','Liaison','h / p','#fb923c'],['sl','Glissé','/ \\','#7dd3fc'],['b','Bend','b','#bef264'],['v','Vibrato','~','#c4b5fd'],['x','Étouffé','x','#fca5a5'],['ha','Harmonique','< >','#fde68a'],['g','Fantôme','( )','#a1a1aa']];
const FXI={ti:'<path d="M4,9 Q14,19 24,9" stroke="currentColor" stroke-width="2.4" fill="none"/>',lg:'<path d="M4,16 Q14,1 24,16" stroke="currentColor" stroke-width="2.4" fill="none"/>',sl:'<line x1="5" y1="18" x2="23" y2="5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  b:'<path d="M3,18 Q16,18 17,6" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M12,8 L17,1 L22,8" fill="currentColor"/>',v:'<path d="M2,11 q3,-6 6,0 q3,6 6,0 q3,-6 6,0 q3,6 6,0" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  x:'<path d="M8,4 L20,17 M20,4 L8,17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',ha:'<path d="M14,2 L24,11 L14,20 L4,11 Z" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  g:'<text x="14" y="16" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="15" fill="currentColor">( )</text>'};
const QN='<svg class="te-qn" width="9" height="14" viewBox="0 0 9 14" aria-hidden="true"><ellipse cx="3.6" cy="11" rx="3.3" ry="2.4" transform="rotate(-20 3.6 11)" fill="currentColor"/><line x1="6.5" y1="10.5" x2="6.5" y2="0.5" stroke="currentColor" stroke-width="1.3"/></svg>';
function durIcon(v,n){
  const c='currentColor'; let s='<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">';
  if(v==='dot')return s+`<ellipse cx="10" cy="17" rx="5" ry="3.6" transform="rotate(-20 10 17)" fill="${c}"/><line x1="14.4" y1="16" x2="14.4" y2="3" stroke="${c}" stroke-width="1.8"/><circle cx="20" cy="17" r="2.3" fill="${c}"/></svg>`;
  if(v==='tri')return s+`<text x="13" y="19" text-anchor="middle" font-size="16" font-weight="800" font-style="italic" font-family="Georgia,serif" fill="${c}">${n||3}</text></svg>`;
  const filled=v>=4, stem=v>=2, fl=v>=32?3:v>=16?2:v>=8?1:0;
  s+=`<ellipse cx="10" cy="19" rx="5.2" ry="3.7" transform="rotate(-20 10 19)" fill="${filled?c:'none'}" stroke="${c}" stroke-width="1.6"/>`;
  if(stem)s+=`<line x1="14.6" y1="18" x2="14.6" y2="3" stroke="${c}" stroke-width="1.7"/>`;
  for(let q=0;q<fl;q++)s+=`<path d="M14.6,${3+q*4.2} q6,2.5 5,8" fill="none" stroke="${c}" stroke-width="1.7"/>`;
  return s+'</svg>';}
const fxIcon=k=>`<svg width="28" height="21" viewBox="0 0 28 21" aria-hidden="true">${FXI[k]}</svg>`;
function notePop(){const n=curNote(); if(!n)return; const [x,y]=cellXY();
  const p=popAt(`<div class="te-lab">Note ${esc(n.f==='x'?'×':n.f)} · corde ${esc(T.labelsFor(D)[C.s])}</div>
    <div class="te-fx">${FX.map(([k,l,,c])=>`<button data-fx="${k}" style="--fxc:${c}" aria-pressed="${fxOn(n,k)}">${fxIcon(k)}<small>${l}</small></button>`).join('')}<button data-act="del" style="--fxc:#fca5a5">⌫<small>Effacer</small></button></div>
    ${n.b?`<div class="te-lab">Bend</div><div class="te-grid">${[[1,'½ ton'],[2,'1 ton'],[3,'1 ton ½']].map(([v,l])=>`<button data-bend="${v}" aria-pressed="${n.b===v}">${l}</button>`).join('')}</div>`:''}
    <div class="te-grid"><button data-act="tp" aria-pressed="${!!n.tp}" title="Note tapée (main droite sur le manche)">T Tapping</button><button data-act="dn">− ½ ton</button><button data-act="up">＋ ½ ton</button><button data-act="beat">Temps…</button></div>`,x,y);
  p.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return;
    if(b.dataset.fx){toggleFx(b.dataset.fx); notePop();}
    else if(b.dataset.act==='tp'){snap(); if(n.tp)delete n.tp; else{n.tp=1; delete n.ti;} render(); notePop();}
    else if(b.dataset.bend){snap(); curNote().b=+b.dataset.bend; render(); notePop();}
    else if(b.dataset.act==='del'){snap(); curBeat().n[C.s]=null; closePop(); render();}
    else if(b.dataset.act==='up'){transpose(1); notePop();} else if(b.dataset.act==='dn'){transpose(-1); notePop();}
    else if(b.dataset.act==='beat'){beatPop();}});}
const BI={ // petites icônes du menu du temps
  chord:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 3v14M9 3v14M13 3v14M17 3v14M5 3h12M5 7h12M5 11h12M5 15h12"/><circle cx="9" cy="9" r="1.9" fill="currentColor" stroke="none"/><circle cx="13" cy="13" r="1.9" fill="currentColor" stroke="none"/></svg>',
  ins:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14 4v12M4 10h7M7.5 6.5v7"/></svg>',
  bar:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 5h16M2 8.5h16M2 12h16M2 15.5h16" opacity=".45"/><path d="M10 3.5v13.5" stroke-width="2.4"/></svg>',
  del:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 4h10v12H7l-5-6z"/><path d="M10 8l4 4M14 8l-4 4"/></svg>',
  sec:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 4h9l5 6-5 6H3z"/></svg>',
  lr:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="5" cy="10" r="2.2" fill="currentColor"/><path d="M9 6.5a5 5 0 0 1 0 7M12.5 4a8.5 8.5 0 0 1 0 12"/></svg>',
  pm:'<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 15h14" stroke-dasharray="2.5 2"/><path d="M4 11V5h3.2a2 2 0 0 1 0 4H4M11 11V5l2.5 3.5L16 5v6"/></svg>'};
function beatPop(){const b=curBeat(); const [x,y]=cellXY();
  const tile=(attrs,icon,lab,col,on,ti)=>`<button ${attrs} style="--fxc:${col}" ${on!=null?`aria-pressed="${!!on}"`:''} title="${esc(ti||lab)}"><span class="te-ti">${icon}</span><small>${lab}</small></button>`;
  const gl=(g,sz)=>`<b style="font:800 ${sz||17}px Georgia,'Times New Roman',serif;line-height:1">${g}</b>`;
  const gs=guessOf(b);
  const p=popAt(`<div class="te-lab">Ce temps</div>
    <div class="te-fx">${tile('data-a="chord"',b.ch?gl(esc(b.ch),b.ch.length>4?11:14):BI.chord,b.ch?'Accord':'Accord…','#fb923c',null,'Choisir ou changer l’accord (A)')}${!b.ch&&gs?tile('data-a="guess"',gl(esc(gs)+'?',gs.length>4?11:14),'Nommer','#fb923c',null,'Nom deviné d’après les notes'):''}${tile('data-a="sec"',BI.sec,b.sec?esc(b.sec):'Section','#2dd4bf',!!b.sec,'Intro, Couplet, Refrain…')}${tile('data-a="lyr"',gl('♪',17),b.ly?esc(b.ly):'Paroles','#e4e4e7',!!b.ly,'Paroles sous les notes')}${tile('data-a="rep"',gl('%'),'Recopier','#c9c9d1',null,'Recopier la mesure précédente (%)')}${tile('data-a="ins"',BI.ins,'Insérer','#7dd3fc',null,'Insérer un temps avant')}${tile('data-a="bar"',BI.bar,'Barre','#c9c9d1',null,'Barre de mesure après ce temps')}${tile('data-a="del"',BI.del,'Supprimer','#fca5a5',null,'Supprimer ce temps')}</div>
    ${b.ch?`<div class="te-lab">Jeu de l’accord ${esc(b.ch)}</div><div class="te-fx">${[['','▮','Plaqué'],['↓','↓','Brush bas'],['↑','↑','Brush haut'],['⋰','⋰','Arpège']].map(([v,g,l])=>tile(`data-br="${v}"`,gl(g,18),l,'#fdba74',(b.br||'')===v,l+({'↓':' (Ctrl+D)','↑':' (Ctrl+U)','⋰':' (Ctrl+Maj+D)'}[v]||''))).join('')}</div>`:''}
    <div class="te-lab">Jeu</div>
    <div class="te-fx">${tile('data-a="pm"',BI.pm,'Étouffé P.M.','#fda4af',b.pm,'Palm mute (P)')}${tile('data-a="lr"',BI.lr,'Laisser sonner','#86efac',b.lr,'Let ring (I)')}${[['⊓','⊓','Médiator ↓','Coup de médiator vers le bas'],['V','V','Médiator ↑','Coup de médiator vers le haut'],['S','S','Slap','Slap (pouce)'],['P','P','Pop','Pop (corde tirée)'],['R','rasg','Rasgueado','Rasgueado']].map(([v,g,l,ti])=>tile(`data-tq="${v}"`,gl(g,v==='R'?13:18),l,'#f9a8d4',b.tq===v,ti)).join('')}</div>
    <div class="te-lab">Repère de lecture</div><div class="te-fx te-mkt">${T.MARKS.map(([m,l])=>{const g=T.markTxt(m); return tile(`data-mk="${esc(m)}"`,gl(esc(g),g.length>5?11:g.length>2?13:17),esc(l),'#c4b5fd',(b.mk||'').split(' ').includes(m),l);}).join('')}${b.mk?tile('data-mk=""',gl('∅'),'Aucun','#9b9ba6',null,'Retirer les repères'):''}</div>
    ${RH()?'':'<div class="te-lab">Espace après</div><div class="te-grid" style="grid-template-columns:1fr 1fr"><button data-sp="-1">− serré</button><button data-sp="1">＋ large</button></div>'}`,x,y);
  p.classList.add('te-bpop');
  p.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return; const bb=curBeat();
    if(t.dataset.a==='pm'||t.dataset.a==='lr'){beatFlag(t.dataset.a); beatPop(); return;}
    if(t.dataset.a==='guess'){snap(); bb.ch=guessOf(bb); closePop(); render(); return;}
    if(t.dataset.a==='rep'){closePop(); repeatMeasure(); return;}
    if(t.dataset.a==='sec'){closePop(); secDlg(); return;}
    if(t.dataset.a==='lyr'){closePop(); lyricsDlg(); return;}
    if(t.dataset.tq){snap(); bb.tq=bb.tq===t.dataset.tq?undefined:t.dataset.tq; if(!bb.tq)delete bb.tq; render(); beatPop(); return;}
    if(t.dataset.a==='chord'){closePop(); chordDlg();} else if(t.dataset.a==='ins'){closePop(); insBeat();} else if(t.dataset.a==='bar'){closePop(); insBar('|');} else if(t.dataset.a==='del'){closePop(); delBeat();}
    else if(t.dataset.br!=null){snap(); if(t.dataset.br)bb.br=t.dataset.br; else delete bb.br; render(); beatPop();}
    else if(t.dataset.mk!=null){snap(); const m=t.dataset.mk; let L=(bb.mk||'').split(' ').filter(Boolean); if(!m)L=[]; else if(L.includes(m))L=L.filter(x=>x!==m); else L.push(m); if(L.length)bb.mk=L.join(' '); else delete bb.mk; render(); beatPop();}
    else if(t.dataset.sp){snap(); bb.sp=clamp((bb.sp||1)+(+t.dataset.sp),1,8); render(); beatPop();}});}
function barPop(i,e){const it=items(), x=it[i]; const R=$('.te-staff svg',root).getBoundingClientRect(), {g,sys,pos}=LAY, p0=pos[i], s=sys[p0.si];
  const p=popAt(`<div class="te-lab">Barre</div><div class="te-grid">${[['|','Simple'],['||','Double'],['|:','Début reprise'],[':|','Fin reprise'],[':|:','Fin + début']].map(([t,l])=>`<button data-t="${esc(t)}" title="${l}" aria-pressed="${x.t===t}">${esc(t==='||'?'‖':t)}</button>`).join('')}<button data-t="del" style="color:var(--rd)">Supprimer</button></div>
    <div class="te-lab">Repère</div><div class="te-grid te-mk">${T.MARKS.map(([m,l])=>`<button data-mk="${esc(m)}" title="${esc(l)}" aria-pressed="${(x.mk||'').split(' ').includes(m)}">${esc(T.markTxt(m))}</button>`).join('')}<button data-mk="" style="font-style:normal;color:var(--mu)">Aucun</button></div>`,R.left+p0.x+p0.w/2,R.top+s.bot);
  p.addEventListener('click',ev=>{const b=ev.target.closest('button'); if(!b)return; const xx=items()[i];
    if(b.dataset.t==='del'){snap(); items().splice(i,1); closePop(); tail(); fixCursor(); render(); return;}
    if(b.dataset.t){snap(); xx.t=b.dataset.t; if(xx.t===':|'&&!xx.mk)xx.mk='x2'; render(); barPop(i); return;}
    if(b.dataset.mk!=null){snap(); const m=b.dataset.mk; let L=(xx.mk||'').split(' ').filter(Boolean); if(!m)L=[]; else if(L.includes(m))L=L.filter(z=>z!==m); else L.push(m); if(L.length)xx.mk=L.join(' '); else delete xx.mk; render(); barPop(i);}});}

/* ---------- dialogues ---------- */
function closeDlg(){$$('.te-back').forEach(b=>b.remove());}
function dlg(html,cls){closeDlg(); closePop(); const b=document.createElement('div'); b.className='te-back'; b.innerHTML=`<div class="te-dlg ${cls||''}">${html}</div>`; root.appendChild(b);
  b.addEventListener('pointerdown',e=>{if(e.target===b)closeDlg();}); return b.firstElementChild;}
const guessOf=b=>b&&!D.drum&&T.isBeat(b)&&b.n.filter(n=>n&&typeof n.f==='number'&&!n.ti).length>=3?T.guessChord(D.tun,D.capo,b):null;
function shapeOf(name){if(O.shape){try{const s=O.shape(name,D.tun); if(s&&s.length===S())return s;}catch(e){}} return T.shapeSearch(D.tun,name);}
function diagSvg(sh){if(!sh)return '<svg width="96" height="110"></svg>'; const n=sh.length, fr=sh.filter(f=>f>0), mn=fr.length?Math.min(...fr):1, mx=fr.length?Math.max(...fr):1, base=mx<=4?1:mn;
  const W=96,H=110,x0=14,y0=22,dx=(W-28)/(n-1),dy=17; let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  for(let i=0;i<n;i++)s+=`<line x1="${x0+i*dx}" y1="${y0}" x2="${x0+i*dx}" y2="${y0+4*dy}" stroke="#77777f"/>`;
  for(let j=0;j<=4;j++)s+=`<line x1="${x0}" y1="${y0+j*dy}" x2="${x0+(n-1)*dx}" y2="${y0+j*dy}" stroke="${j===0&&base===1?'#e4e4e7':'#77777f'}" stroke-width="${j===0&&base===1?3:1}"/>`;
  if(base>1)s+=`<text x="${x0-4}" y="${y0+dy*.7}" text-anchor="end" font-size="10" fill="#9b9ba6">${base}</text>`;
  sh.slice().reverse().forEach((f,i)=>{const x=x0+i*dx; if(f==null)s+=`<text x="${x}" y="${y0-6}" text-anchor="middle" font-size="11" fill="#fca5a5">×</text>`; else if(f===0)s+=`<circle cx="${x}" cy="${y0-9}" r="3.6" fill="none" stroke="#ececf0" stroke-width="1.3"/>`; else s+=`<circle cx="${x}" cy="${y0+(f-base+.5)*dy}" r="6" fill="#fb923c"/>`;});
  return s+'</svg>';}
function chordDlg(){
  const b=curBeat(); const list=[...new Set([...(O.chords||[]),'C','G','D','A','E','Am','Em','Dm','F','B7','E7','G7'])].slice(0,18);
  let name=b.ch||guessOf(b)||(O.chords&&O.chords[0])||'C', br=b.br||'';
  const d=dlg(`<h3>Accord sur ce temps <button class="ic" data-x>✕</button></h3>
    <div class="te-chips" data-list>${list.map(c=>`<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="te-diag"><div data-dg></div><div style="flex:1;display:flex;flex-direction:column;gap:8px;min-width:180px"><input data-in placeholder="Nom : Am, G7, F#m7, D/F#…" value="${esc(name)}" autocomplete="off" spellcheck="false"><span data-info style="color:var(--mu);font-size:12.5px"></span>
      <div class="te-mode" data-br>${[['','Plaqué'],['↓','Brush ↓'],['↑','Brush ↑'],['⋰','Arpège']].map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('')}</div></div></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button data-hear>🔊 Écouter</button>${b.ch?'<button data-rm>Retirer le nom</button>':''}<button class="te-ok" data-ok>Poser l’accord</button></div>`);
  const upd=()=>{const sh=shapeOf(name); d.querySelector('[data-dg]').innerHTML=diagSvg(sh); d.querySelector('[data-info]').textContent=sh?sh.slice().reverse().map(f=>f==null?'x':f).join(' ')+' (de la grave à l’aiguë)':'Accord inconnu';
    d.querySelector('[data-ok]').disabled=!sh; $$('[data-c]',d).forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===name)); $$('[data-br] button',d).forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===br));};
  upd();
  const inp=d.querySelector('[data-in]'); inp.addEventListener('input',()=>{name=inp.value.trim(); upd();});
  d.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return;
    if(t.dataset.c){name=t.dataset.c; inp.value=name; upd();}
    else if(t.dataset.v!=null){br=t.dataset.v; upd();}
    else if(t.hasAttribute('data-x'))closeDlg();
    else if(t.hasAttribute('data-hear')){const sh=shapeOf(name); if(sh){const a=ac(); const tmp={n:sh.map(f=>f==null?null:{f}),br:br||'↓'}; beatSound(tmp,a.currentTime+.03);}}
    else if(t.hasAttribute('data-rm')){snap(); delete curBeat().ch; delete curBeat().br; closeDlg(); render();}
    else if(t.hasAttribute('data-ok')){const sh=shapeOf(name); if(!sh)return; snap(); const bb=curBeat(); bb.n=sh.map((f,s)=>f==null?null:{f}); bb.ch=name; if(br)bb.br=br; else delete bb.br; closeDlg(); tail(); render(); const a=ac(); if(a)beatSound(bb,a.currentTime+.03);}});
  setTimeout(()=>inp.focus(),30);}
function tuneDlg(){if(D.drum)return toast('Batterie : crash, ride, charley, caisse claire, toms, grosse caisse');
  let tun=D.tun.slice(), capo=D.capo||0;
  const d=dlg(`<h3>Accordage <button class="ic" data-x>✕</button></h3><div class="te-lab">Préréglages</div><div class="te-chips" data-pre></div>
    <div style="display:flex;gap:20px;flex-wrap:wrap"><div style="flex:1;min-width:250px;display:flex;flex-direction:column;gap:6px"><div class="te-lab">Corde par corde</div><div data-str style="display:flex;flex-direction:column;gap:6px"></div></div>
    <div style="width:190px;display:flex;flex-direction:column;gap:8px"><div class="te-lab">Capo</div><div class="te-step"><button class="ic" data-capo="-1">−</button><b data-capo-v></b><button class="ic" data-capo="1">＋</button></div>
    <div class="te-lab">Cordes</div><div class="te-step"><button class="ic" data-ns="-1" title="Enlever la plus grave">−</button><b data-ns-v></b><button class="ic" data-ns="1" title="Ajouter une corde grave">＋</button></div><button data-nt="1" title="Ajouter une corde au-dessus de la plus aiguë">＋ corde aiguë</button>
    <div class="te-lab">Écouter</div><button data-open>🔊 Cordes à vide</button></div></div>
    <div style="display:flex;justify-content:flex-end"><button class="te-ok" data-ok>OK</button></div>`);
  const upd=()=>{const labs=T.labelsOf(tun), p=T.presetOf(tun);
    d.querySelector('[data-pre]').innerHTML=['Guitare','Basse','Autres'].map(gr=>`<div class="te-pgrp"><span>${gr}</span>${T.PRESETS.filter(x=>x.g===gr).map(x=>`<button data-p="${x.id}" aria-pressed="${p&&p.id===x.id}" title="${esc(T.labelsOf(x.m).slice().reverse().join(' '))}">${esc(x.n)} <i>${x.m.length}</i></button>`).join('')}</div>`).join('');
    const NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
    d.querySelector('[data-str]').innerHTML=tun.map((m,i)=>`<div class="te-str"><span>${i+1}</span><button class="ic" data-sd="${i}" aria-label="Plus grave">−</button><span class="te-nsel"><select data-sn="${i}" aria-label="Note">${NN.map((n,k)=>`<option value="${k}" ${m%12===k?'selected':''}>${n}</option>`).join('')}</select><select data-so="${i}" aria-label="Octave">${[0,1,2,3,4,5,6].map(o=>`<option ${Math.floor(m/12)-1===o?'selected':''}>${o}</option>`).join('')}</select></span><button class="ic" data-su="${i}" aria-label="Plus aigu">＋</button><span>${i===0?'aiguë':i===tun.length-1?'grave':''}${tun.length>1?` <button class="ic te-xs" data-sx="${i}" title="Enlever cette corde">✕</button>`:''}</span></div>`).join('');
    d.querySelector('[data-capo-v]').textContent=capo; d.querySelector('[data-ns-v]').textContent=tun.length;};
  upd();
  d.addEventListener('change',e=>{const s=e.target; if(!s.matches('select'))return; const i=+(s.dataset.sn||s.dataset.so); const row=s.closest('.te-str'); const nt=+row.querySelector('[data-sn]').value, oc=+row.querySelector('[data-so]').value; tun[i]=(oc+1)*12+nt; upd(); const a=ac(); if(a)sound(tun[i]+capo,a.currentTime+.02,.3);});
  d.addEventListener('click',e=>{const t=e.target.closest('button'); if(!t)return; const a=ac();
    if(t.dataset.p){tun=T.PRESETS.find(x=>x.id===t.dataset.p).m.slice(); upd();}
    else if(t.dataset.sd||t.dataset.su){const i=+(t.dataset.sd||t.dataset.su); tun[i]+=t.dataset.su?1:-1; upd(); if(a)sound(tun[i]+capo,a.currentTime+.02,.3);}
    else if(t.dataset.capo){capo=clamp(capo+(+t.dataset.capo),0,12); upd();}
    else if(t.dataset.ns){const n=clamp(tun.length+(+t.dataset.ns),1,12); if(n>tun.length)tun.push(Math.max(12,tun[tun.length-1]-5)); else tun=tun.slice(0,n); upd();}
    else if(t.dataset.nt){if(tun.length<12){tun.unshift(Math.min(100,tun[0]+5)); upd();}}
    else if(t.dataset.sx){if(tun.length>1){tun.splice(+t.dataset.sx,1); upd();}}
    else if(t.hasAttribute('data-open')){if(a)tun.slice().reverse().forEach((m,k)=>sound(m+capo,a.currentTime+.05+k*.33,.3));}
    else if(t.hasAttribute('data-x'))closeDlg();
    else if(t.hasAttribute('data-ok')){closeDlg(); const ch=tun.join()!==D.tun.join()||capo!==(D.capo||0); if(ch){setTuning(tun); D.capo=capo; render();}}});}

function rhDlg(){
  let on=RH(), sig=(D.rh&&D.rh.sig||[4,4]).slice(), tempo=(D.rh&&D.rh.tempo)||90;
  const SIGS=[[2,4],[3,4],[4,4],[5,4],[6,8],[7,8],[9,8],[12,8],[2,2]];
  const d=dlg(`<h3>Rythme <button class="ic" data-x>✕</button></h3>
    <div class="te-mode" data-mode><button data-m="free">Libre — je pose les barres</button><button data-m="rh">Mesuré — l’éditeur compte</button></div>
    <div data-rhopts style="display:flex;flex-direction:column;gap:10px">
      <div class="te-lab">Mesure</div><div class="te-chips" data-sigs></div>
      <div class="te-step" style="gap:6px"><span style="color:var(--mu);font-size:13px">Autre :</span><input data-n type="number" min="1" max="32" style="width:64px"> / <select data-dn>${[1,2,4,8,16].map(x=>`<option>${x}</option>`).join('')}</select></div>
      <div class="te-lab">Tempo</div><div class="te-step"><button class="ic" data-t="-5">−</button><b style="min-width:74px;display:inline-flex;align-items:center;gap:5px">${QN}<span data-tv>= 90</span></b><button class="ic" data-t="5">＋</button><input data-tin type="range" min="40" max="240" step="1" style="flex:1;min-width:120px"></div>
      <label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;cursor:pointer"><input type="checkbox" data-ab ${!SONG.rh||SONG.rh.auto!==false?'checked':''} style="margin-top:2px;accent-color:var(--ac)"><span><b>Découpe automatique des mesures</b><br><span style="color:var(--mu);font-size:12px">Décochée, les barres restent où elles sont : tu peux raccourcir ou allonger une mesure sans décaler les suivantes.</span></span></label>
      <label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;cursor:pointer"><input type="checkbox" data-rb style="margin-top:2px;accent-color:var(--ac)"><span><b>Redécouper toutes les mesures</b><br><span style="color:var(--mu);font-size:12px">Enlève les barres actuelles (même celles d’un fichier importé), recolle les notes liées, puis recoupe selon la nouvelle mesure. Les reprises sont gardées.</span></span></label>
      <p style="margin:0;color:var(--mu);font-size:12.5px">En mode mesuré, chaque temps a une durée et les barres de mesure se placent toutes seules. Une mesure incomplète ou trop pleine est teintée et signalée sous la portée.</p>
    </div>
    <div style="display:flex;justify-content:flex-end"><button class="te-ok" data-rok>OK</button></div>`);
  const upd=()=>{$$('[data-m]',d).forEach(b=>b.setAttribute('aria-pressed',(b.dataset.m==='rh')===on)); d.querySelector('[data-rhopts]').style.display=on?'flex':'none';
    d.querySelector('[data-sigs]').innerHTML=SIGS.map(q=>`<button data-sg="${q.join('/')}" aria-pressed="${q[0]===sig[0]&&q[1]===sig[1]}">${q.join('/')}</button>`).join('');
    d.querySelector('[data-n]').value=sig[0]; d.querySelector('[data-dn]').value=sig[1]; d.querySelector('[data-tv]').textContent='= '+tempo; d.querySelector('[data-tin]').value=tempo;};
  upd();
  d.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; e.stopPropagation();
    if(b.dataset.m){on=b.dataset.m==='rh'; upd();} else if(b.dataset.sg){sig=b.dataset.sg.split('/').map(Number); upd();}
    else if(b.dataset.t){tempo=clamp(tempo+(+b.dataset.t),40,240); upd();} else if(b.hasAttribute('data-x'))closeDlg();
    else if(b.hasAttribute('data-rok')){const rb=d.querySelector('[data-rb]').checked, ab=d.querySelector('[data-ab]').checked; closeDlg(); applyRh(on,sig,tempo,rb,ab);}});
  d.querySelector('[data-tin]').addEventListener('input',e=>{tempo=+e.target.value; d.querySelector('[data-tv]').textContent='= '+tempo;});
  d.querySelector('[data-n]').addEventListener('change',e=>{sig[0]=clamp(+e.target.value||4,1,32); upd();});
  d.querySelector('[data-dn]').addEventListener('change',e=>{sig[1]=+e.target.value; upd();});
  const sig0=sig.join('/'); const rbBox=d.querySelector('[data-rb]'); d.addEventListener('click',()=>{if(sig.join('/')!==sig0&&!rbBox.dataset.touched)rbBox.checked=true;}); rbBox.addEventListener('change',()=>{rbBox.dataset.touched=1;});}
function applyRh(on,sig,tempo,rebar,autoBars){
  const was=RH(); snap('Rythme');
  if(on){
    if(!was){ // libre -> mesuré : durées déduites de l'espacement, barres recalculées
      SONG.tracks.forEach(tr=>tr.items.forEach(x=>{if(T.isBeat(x)&&!x.d)x.d=T.durFromCols(T.beatW(x)+Math.max(1,x.sp||1)); if(x.k==='bar')delete x.man;}));
      toast('Mode mesuré : durées déduites de l’espacement, barres recalculées',2600);}
    SONG.rh={on:true,sig:sig.slice(),tempo}; if(autoBars===false)SONG.rh.auto=false; link();
    if(rebar){SONG.tracks.forEach(tr=>T.rebar(tr,P.dur)); toast('Mesures redécoupées en '+sig.join('/'),2400);}
  } else if(SONG.rh){SONG.rh.on=false; SONG.tracks.forEach(tr=>tr.items.forEach(x=>{if(x.k==='bar')delete x.man;}));}
  render();}

/* ---------- vue ASCII ---------- */
function readAscii(v){ // texte -> morceau (garde les réglages des pistes existantes)
  const ns=T.songFromAscii(v); if(!ns)return false;
  if(T.songToAscii(ns).join('\n')===T.songToAscii(SONG).join('\n'))return true;
  snap('Texte ASCII'); const old=SONG.tracks;
  SONG.rh=ns.rh||(SONG.rh?Object.assign({},SONG.rh,{on:false}):null);
  SONG.tracks=ns.tracks.map((tr,k)=>{const o=old[k]||{}; return Object.assign({},tr,{name:tr.name||o.name||'',mute:o.mute,capo:o.capo||0}, (tr.named||o.named)?{named:1}:{});});
  link(); SONG.tracks.forEach(tr=>{if(tr!==D)ensureTail(tr);}); return true;}
function asciiOn(on){
  if(on){$('.te-ascii textarea',root).value=T.songToAscii(SONG).join('\n'); P.ascii=true;}
  else{if(!readAscii($('.te-ascii textarea',root).value)){toast('Texte non reconnu : il faut des lignes du type « e|--0--| »'); return;} P.ascii=false;}
  savePrefs(); tail(); render();}

/* ---------- panneau ---------- */
function drawFret(){
  const box=$('.te-fret',root); if(!box||box.hidden)return;
  if(D.drum){const b=curBeat(), labs=T.labelsFor(D), W=Math.max(220,box.clientWidth||280), cols=4, pw=(W-6)/cols, ph=narrowDock()?40:46, rows=Math.ceil(S()/cols), H=rows*(ph+6);
    let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`; D.tun.forEach((m,i)=>{const x=(i%cols)*pw+3, y=Math.floor(i/cols)*(ph+6), n=b&&b.n[i], cym=T.DRUM_CYM.has(m), col=cym?'#7dd3fc':'#fb923c', nm=(T.DRUM_KIT.find(k=>k[0]===m)||[0,'',labs[i]])[2];
      s+=`<rect x="${x}" y="${y}" width="${pw-6}" height="${ph}" rx="10" fill="${n?col:'#1f1f25'}" stroke="${i===C.s?'#fb923c':col}" stroke-opacity="${i===C.s?1:.4}" stroke-width="${i===C.s?2:1}"/><text x="${x+(pw-6)/2}" y="${y+ph/2-2}" text-anchor="middle" font-size="12" font-weight="800" fill="${n?'#111':col}">${esc(labs[i])}${n&&n.ac?' >':''}</text><text x="${x+(pw-6)/2}" y="${y+ph/2+12}" text-anchor="middle" font-size="9.5" fill="${n?'#111':'#9b9ba6'}">${esc(nm)}</text><rect data-fs="${i}" data-ff="0" x="${x}" y="${y}" width="${pw-6}" height="${ph}" fill="transparent"/>`;});
    box.querySelector('[data-fsvg]').innerHTML=s+'</svg>'; box.querySelector('[data-hi]').textContent='Touche : frappe → accent → vide'; return;} const n=S(), lo=P.hi?12:0, sl=13, W=Math.max(220,box.clientWidth||280), lw=18, sw=(W-lw-2)/sl, sh=narrowDock()?16:19, top=6, H=top+n*sh+14, labs=T.labelsFor(D), b=curBeat();
  let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect x="${lw}" y="${top-3}" width="${W-lw-2}" height="${n*sh}" rx="5" fill="#2a1f17"/>`;
  for(let k=1;k<=sl;k++){const x=lw+k*sw; s+=`<line x1="${x}" y1="${top-3}" x2="${x}" y2="${top+n*sh-3}" stroke="${k===1&&!lo?'#e7e5e4':'#8d7b6a'}" stroke-width="${k===1&&!lo?3.5:1.2}"/>`;}
  [3,5,7,9,15,17,19,21].forEach(f=>{const k=f-lo; if(k>0&&k<sl)s+=`<circle cx="${lw+(k+.5)*sw}" cy="${top+n*sh/2-3}" r="3" fill="#5b4a3c"/>`;});
  [12,24].forEach(f=>{const k=f-lo; if(k>=0&&k<sl){s+=`<circle cx="${lw+(k+.5)*sw}" cy="${top+n*sh*.3-3}" r="3" fill="#5b4a3c"/><circle cx="${lw+(k+.5)*sw}" cy="${top+n*sh*.7-3}" r="3" fill="#5b4a3c"/>`;}});
  for(let i=0;i<n;i++){const y=top+i*sh+sh/2-3, act=i===C.s; s+=`<line x1="${lw}" y1="${y}" x2="${W-2}" y2="${y}" stroke="${act?'#fb923c':'#d6d3d1'}" stroke-width="${(act?1.5:.8)+i*.25}"/><text x="${lw-4}" y="${y+4}" text-anchor="end" font-size="10.5" font-weight="800" fill="${act?'#fb923c':'#2dd4bf'}">${esc(labs[i])}</text>`;
    const nn=b&&b.n[i]; if(nn&&typeof nn.f==='number'&&nn.f-lo>=0&&nn.f-lo<sl){const x=lw+(nn.f-lo+.5)*sw; s+=`<circle cx="${x}" cy="${y}" r="7.5" fill="#fb923c"/><text x="${x}" y="${y+3.5}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#111">${nn.f}</text>`;}
    for(let k=0;k<sl;k++)s+=`<rect data-fs="${i}" data-ff="${k+lo}" x="${lw+k*sw}" y="${top+i*sh-3}" width="${sw}" height="${sh}" fill="transparent"/>`;}
  for(let k=0;k<sl;k+=3)s+=`<text x="${lw+(k+.5)*sw}" y="${H-1}" text-anchor="middle" font-size="9" fill="#9b9ba6">${k+lo}</text>`;
  box.querySelector('[data-fsvg]').innerHTML=s+'</svg>';
  box.querySelector('[data-hi]').textContent=P.hi?'Cases 0 → 12':'Cases 12 → 24';}
const narrowDock=()=>root&&matchMedia('(max-width:900px),(orientation:portrait) and (max-width:1100px)').matches;
function setFret(s,f){if(D.drum)return drumHit(s);clearTimeout(advT); advT=null; snap(); const b=curBeat(), cur=b.n[s]; b.n[s]=Object.assign({},cur&&cur.f!=='x'?cur:{},{f}); C.s=s; typing=null; audition(s,f);
  if(P.step==='next')advance(); else if(P.step==='chord'){/* on reste sur le temps : on peut poser plusieurs cordes */}
  tail(); render();}
function updDock(){
  const n=curNote();
  $$('.te-fx [data-fx]',root).forEach(b=>b.setAttribute('aria-pressed',SEL?'false':String(fxOn(n,b.dataset.fx))));
  $$('[data-step]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.step===P.step));
  $$('[data-input]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.input===P.input));
  $('.te-pad',root).hidden=P.input!=='pad'; $('.te-fret',root).hidden=P.input!=='fret';
  $('[data-paste]',root).disabled=!CLIP;
  $('.te-dursec',root).hidden=!RH();
  {const sb=$('[data-snd]',root); if(sb){sb.textContent=P.mute?'🔇':'🔊'; sb.setAttribute('aria-pressed',!P.mute);}}
  if(RH()){const d=(curBeat()&&curBeat().d)||P.dur; $$('[data-dur]',root).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.dur===d.v)); $('[data-ddot]',root).setAttribute('aria-pressed',!!d.dot); {const n=T.tuOf(d), bt=$('[data-dtri]',root); bt.setAttribute('aria-pressed',!!n); bt.innerHTML=durIcon('tri',n||3);}}
}
function updHead(){
  const p=T.presetOf(D.tun), labs=T.labelsFor(D);
  $('[data-tune] b',root).textContent=D.drum?'Batterie':(p?p.n:'Personnalisé')+(D.capo?' · capo '+D.capo:'');
  $('[data-tune] i',root).textContent=(D.drum?labs:labs.slice().reverse()).join(' ');
  $('[data-rh] b',root).textContent=RH()?D.rh.sig.join('/'):'Libre'; $('[data-rh] i',root).innerHTML=RH()?QN+'='+(D.rh.tempo||90):'mesures à la main';
  $('[data-ascii]',root).setAttribute('aria-pressed',!!P.ascii);
  {const W=WK(), sp=play?play.speed:W.speed; $('[data-play]',root).textContent=(play?'■ Stop':'▶ Écouter')+(sp!==100?' · '+sp+' %':''); const wb=$('[data-work]',root); if(wb)wb.setAttribute('aria-pressed',!!(W.loop||W.metro||W.drums||W.bass||W.count||W.speed!==100));}
  $('[data-undo]',root).disabled=!H.length; $('[data-redo]',root).disabled=!F.length;
  $('.te-zoom b',root).textContent=Math.round(P.zoom*100)+' %';}
function updSelBar(){const bar=$('.te-selbar',root); if(!SEL){bar.hidden=true; return;} const nb=items().slice(SEL.a,SEL.b+1).filter(T.isBeat).length, nr=SEL.r2-SEL.r1+1;
  bar.querySelector('span').textContent=`${nb} temps × ${nr} corde${nr>1?'s':''}`; bar.hidden=false;}
function updStatus(){const st=$('.te-status',root); if(!st)return; const b=curBeat(), n=curNote(), labs=T.labelsFor(D);
  const nb=items().filter(T.isBeat).length, bi=items().slice(0,C.i+1).filter(T.isBeat).length;
  let mtxt=''; if(RH()){let m=1; for(let q=0;q<C.i;q++)if(items()[q].k==='bar')m++; const d=(b&&b.d)||P.dur; mtxt=`<span>Mesure <b>${m}</b></span><span><b>${T.DUR_N[d.v]}${d.dot?' pointée':''}${T.tuOf(d)?' ('+T.TU_N[T.tuOf(d)].toLowerCase()+')':''}</b></span>`;}
  st.innerHTML=(RH()?`<button class="te-autob" data-autobar aria-pressed="${SONG.rh.auto!==false}" title="Découpe automatique des mesures : les barres se replacent selon la signature. Désactivée, les barres restent en place."><i></i>Découpe auto</button><button class="te-autob" data-afill aria-pressed="${!!P.afill}" title="En sortant d’une mesure incomplète, elle est complétée par des silences"><i></i>Compléter auto</button>`:'')+mtxt+`<span>Temps <b>${bi}</b>/${nb}</span><span>Corde <b>${esc(labs[C.s])}</b></span>${n?`<span>Note <b>${esc(n.f==='x'?'×':n.f)}</b>${n.f!=='x'?' · '+T.noteName(midiOf(C.s,n)):''}</span>`:''}${b&&b.ch?`<span>Accord <b>${esc(b.ch)}</b></span>`:''}<span class="te-kbh" style="margin-left:auto"><span class="k">R</span> silence · <span class="k">+</span><span class="k">−</span> ${RH()?'durée':'espace'} · <span class="k">${IS_MAC?'⌘':'Ctrl'}+←→</span> mesure · <span class="k">Espace</span> écouter <button class="te-help" data-keys title="Tous les raccourcis (?)">⌨ Raccourcis</button></span>`;}

/* ---------- construction ---------- */
function build(){
  if(!$('#tabed-css')){const st=document.createElement('style'); st.id='tabed-css'; st.textContent=CSS; document.head.appendChild(st);}
  root=document.createElement('div'); root.id='tabed'; root.hidden=true;
  root.innerHTML=`
  <header class="te-hd">
    <button class="ic" data-close title="Fermer" aria-label="Fermer">‹</button>
    <div class="te-ttl"><small>TABLATURE</small><input data-title placeholder="Nom : intro, riff, solo…" spellcheck="false"></div>
    <button class="te-tun te-rhb" data-rh title="Mesure, tempo, mode libre"><b></b><i></i></button>
    <button class="te-tun" data-tune title="Accordage et capo"><b></b><i></i></button>
    <button data-file title="Importer (Guitar Pro, MusicXML, texte), exporter (MIDI, texte), imprimer / PDF">Fichier</button>
    <button data-ascii title="Voir et modifier le texte ASCII">ASCII</button>
    <span class="te-seg"><button class="ic" data-undo title="Annuler (Ctrl+Z)">↶</button><button class="ic te-hide-s" data-redo title="Rétablir (Ctrl+Y)">↷</button><button class="ic" data-hist title="Historique : annuler plusieurs étapes">🕘</button></span>
    <button class="te-micb" data-mic title="Jouer pour écrire : le micro écoute ta guitare et écrit la tab en temps réel">🎤 <span class="te-hide-s">Jouer pour écrire</span></button>
    <span class="te-seg"><button data-play>▶ Écouter</button><button data-work class="ic" title="Mode travail : boucle, métronome, vitesse, accompagnement"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M6 2h6l3 14H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 12 13 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></span>
    <span class="te-seg te-zoom te-hide-s"><button class="ic" data-z="-1" title="Dézoomer (Ctrl + molette)">−</button><b></b><button class="ic" data-z="1" title="Zoomer (Ctrl + molette)">＋</button></span>
    <button class="te-ok" data-ok>✓ Terminé</button>
    <button class="te-pmx" data-pmexit title="Quitter le mode jouer (Échap)">✕ Quitter le mode jouer</button>
  </header>
  <div class="te-body">
    <div class="te-main">
      <div class="te-printhead"></div>
      <div class="te-trk"></div>
      <div class="te-selbar" hidden><span></span><button data-s="copy">⧉ Copier</button><button data-s="cut">✂ Couper</button><button data-s="dn">− ½</button><button data-s="up">＋ ½</button><button data-s="play">▶</button><button data-s="del" style="color:var(--rd)">⌫</button><button class="ic" data-s="x" aria-label="Fermer">✕</button></div>
      <div class="te-staff" tabindex="0"></div>
      <div class="te-ascii" hidden><div class="te-row">Texte ASCII de la tablature — modifiable. Il est relu quand tu reviens à la portée.<span style="flex:1"></span><button data-copyascii>⧉ Copier le texte</button></div><textarea spellcheck="false" autocomplete="off"></textarea></div>
      <div class="te-status"></div>
    </div>
    <aside class="te-dock">
      <section class="te-sec te-wide"><div class="te-mode"><button data-input="pad">🔢 Pavé</button><button data-input="fret">🎸 Manche</button></div></section>
      <section class="te-sec te-pad"><div class="te-lab te-labx">Case<button class="te-snd" data-snd title="Entendre la note quand on la tape"></button></div>
        <div class="te-keys"><button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="te-k2" data-k="bk" title="Effacer la note (⌫)">⌫</button><button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="te-k2" data-k="p10" title="Ajouter 10 à la note (touche *)">+10</button><button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="te-k2" data-k="sp" title="Silence, puis temps suivant (R)"><svg width="16" height="22" viewBox="0 0 16 22" aria-hidden="true"><path d="M5 1 L11 8 L5.5 13 L11.5 19.5 Q5 17 7.5 22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg></button><button data-k="0" class="te-k0">0</button></div></section>
      <section class="te-sec te-fret te-wide" hidden><div class="te-lab">Touche une case</div><div data-fsvg></div><div class="te-fretbar"><span>La corde touchée devient la corde active</span><button data-hi></button></div></section>
      <section class="te-sec"><div class="te-lab">Se déplacer</div><div class="te-arrows"><button data-m="l" title="Temps précédent">←</button><button data-m="u" title="Corde au-dessus">↑</button><button data-m="d" title="Corde en dessous">↓</button><button data-m="r" title="Temps suivant">→</button></div>
        <div class="te-mode" title="Après avoir tapé une note"><button data-step="stay" title="Le curseur reste sur la note">● Reste</button><button data-step="next" title="Passe au temps suivant">→ Avance</button><button data-step="chord" title="Passe à la corde suivante (accord)">↓ Accord</button></div></section>
      <section class="te-sec te-wide te-dursec"><div class="te-lab">Durée</div><div class="te-dur">${T.DUR_V.map(v=>`<button data-dur="${v}" title="${T.DUR_N[v]}">${durIcon(v)}</button>`).join('')}<button data-ddot title="Pointée (.)">${durIcon('dot')}</button><button data-dtri title="N-olet : triolet, quintolet, sextolet, septolet (T)">${durIcon('tri')}</button></div></section>
      <section class="te-sec te-wide"><div class="te-lab">Note</div><div class="te-fx te-fx1">${FX.map(([k,l,,c])=>`<button data-fx="${k}" style="--fxc:${c}" title="${l} (${FXK[k]})">${fxIcon(k)}<small class="nm">${l}</small><small class="ky">${FXK[k]}</small></button>`).join('')}</div></section>
      <section class="te-sec te-wide"><div class="te-lab">Insérer</div><div class="te-ins">
        <button data-i="chord"><b>♪</b>Accord…</button><button data-i="bar"><b>|</b>Mesure</button><button data-i="ins"><b>＋</b>Temps</button><button data-i="del"><b>−</b>Temps</button><button data-i="mark"><b>§</b>Repère…</button><button data-paste><b>⎘</b>Coller</button></div></section>
    </aside>
  </div>`;
  document.body.appendChild(root);
  bindStaff();
  root.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b||!root.contains(b))return; const ds=b.dataset;
    if(ds.k){if(ds.k==='bk')clearCell(); else if(ds.k==='sp')restKey(); else if(ds.k==='p10')plus10(); else digit(+ds.k);}
    else if(ds.m){({l:()=>move(-1,0),r:()=>move(1,0),u:()=>move(0,-1),d:()=>move(0,1)})[ds.m]();}
    else if(ds.step){P.step=ds.step; savePrefs(); updDock();}
    else if(ds.input){P.input=ds.input; savePrefs(); updDock(); if(P.input==='fret')drawFret();}
    else if(ds.fx)ds.fx==='ti'?tieKey():toggleFx(ds.fx);
    else if(ds.dur)setDur({v:+ds.dur});
    else if(b.hasAttribute('data-ddot'))setDur({dot:1});
    else if(b.hasAttribute('data-dtri'))tuPop(b);
    else if(b.hasAttribute('data-rh'))rhDlg();
    else if(b.hasAttribute('data-keys'))keysDlg();
    else if(b.hasAttribute('data-mic'))micToggle();
    else if(b.hasAttribute('data-hist'))histPop(b);
    else if(b.hasAttribute('data-dockmin')){P.dockMin=!P.dockMin; savePrefs(); root.classList.toggle('te-dockmin',!!P.dockMin); render();}
    else if(b.hasAttribute('data-snd')){P.mute=!P.mute; savePrefs(); updDock(); toast(P.mute?'Saisie muette':'On entend chaque note tapée');}
    else if(b.hasAttribute('data-afill')){P.afill=!P.afill; savePrefs(); render(); toast(P.afill?'Les mesures incomplètes sont complétées par des silences quand tu en sors':'Complétion automatique coupée',3000);}
    else if(b.hasAttribute('data-autobar'))toggleAutoBars();
    else if(ds.trk!=null){const k=+ds.trk; if(k===SONG.ti)trackDlg(); else{setTrack(k); render();}}
    else if(b.hasAttribute('data-addtrk'))addTrackPop(b);
    else if(b.hasAttribute('data-secs'))secPop(b);
    else if(b.hasAttribute('data-view-opt'))viewPop(b);
    else if(b.hasAttribute('data-playmode'))playMode(true);
    else if(b.hasAttribute('data-pmexit'))playMode(false);
    else if(ds.view){P.view=ds.view; savePrefs(); render();}
    else if(ds.flow){P.flow=ds.flow; savePrefs(); render();}
    else if(ds.i){({chord:chordDlg,bar:()=>insBar('|'),ins:insBeat,del:delBeat,mark:beatPop,mic:micToggle})[ds.i]();}
    else if(b.hasAttribute('data-paste'))paste();
    else if(ds.s){({copy:()=>copySel(false),cut:()=>copySel(true),dn:()=>transpose(-1),up:()=>transpose(1),play:playToggle,del:delSel,x:()=>{SEL=null; render();}})[ds.s]();}
    else if(b.hasAttribute('data-hi')){P.hi=!P.hi; savePrefs(); drawFret();}
    else if(b.hasAttribute('data-tune'))tuneDlg();
    else if(b.hasAttribute('data-ascii'))asciiOn(!P.ascii);
    else if(b.hasAttribute('data-file'))filePop(b);
    else if(b.hasAttribute('data-copyascii')){const ta=$('.te-ascii textarea',root); try{navigator.clipboard.writeText(ta.value).then(()=>toast('Texte copié'));}catch(x){ta.select(); document.execCommand('copy'); toast('Texte copié');}}
    else if(b.hasAttribute('data-undo'))undo(); else if(b.hasAttribute('data-redo'))redo();
    else if(b.hasAttribute('data-play'))playToggle();
    else if(b.hasAttribute('data-work'))workPop(b);
    else if(ds.z)setZoom(P.zoom*(+ds.z>0?1.12:1/1.12));
    else if(b.hasAttribute('data-ok'))finish(true);
    else if(b.hasAttribute('data-close'))finish(false);
    // le focus revient à la portée pour le clavier
    if(!b.closest('.te-ascii')&&!P.ascii)$('.te-staff',root).focus({preventScroll:true});
  });
  $('.te-fret',root).addEventListener('click',e=>{const r=e.target.closest('[data-ff]'); if(r)setFret(+r.dataset.fs,+r.dataset.ff);});
  document.addEventListener('keydown',onKey);
  let rz=0; G.addEventListener('resize',()=>{cancelAnimationFrame(rz); rz=requestAnimationFrame(()=>{if(root&&!root.hidden)render();});});
}
function toast(m,ms){const t=document.createElement('div'); t.className='te-toast'; t.textContent=m; (root||document.body).appendChild(t); setTimeout(()=>t.remove(),ms||1800);}

/* ---------- ouverture / fermeture ---------- */
function open(opts){
  O=opts||{}; if(!root)build();
  let song=null;
  if(O.doc)song=songOf(JSON.parse(JSON.stringify(O.doc)));
  else if(O.lines||O.text)song=T.songFromAscii(O.lines||O.text);
  if(!song)song={rh:O.free?null:{on:true,sig:(O.sig||[4,4]).slice(),tempo:+O.tempo||90},tracks:[{name:'',tun:(O.tun||T.PRESETS[0].m).slice(),capo:0,items:[]}]}; // nouvelle tab : mesurée (durées, découpe, écoute en rythme)
  if(O.capo!=null)song.tracks[0].capo=O.capo;
  SONG=song; SONG.ti=0; link(); SONG.tracks.forEach(tr=>{if(tr!==D)ensureTail(tr);});
  C={i:0,s:0}; tail(); C={i:Math.max(0,T.nextBeatIdx(D.items,-1)),s:0}; SEL=null; H=[]; F=[]; typing=null; dirty=false; CLIP=CLIP||null;
  $('[data-title]',root).value=O.title||'';
  root.hidden=false; P.ascii=false; P.pm=false; root.classList.remove('te-pmode'); root.classList.toggle('te-dockmin',!!P.dockMin); render(); $('.te-staff',root).focus({preventScroll:true});
  setTimeout(()=>{if(root.hidden)return; autoOffer(); let seen=false; try{seen=!!localStorage.getItem('tabEditor.tour');}catch(e){} if(!seen&&O.tour!==false&&!(navigator.webdriver)&&!$('.te-back',root))tour(0);},350);
}
function finish(save){
  if(P.ascii){readAscii($('.te-ascii textarea',root).value); P.ascii=false;}
  stopPlay(); closePop(); closeDlg();
  const t0=SONG.tracks[0];
  if(save)autoClear();
  if(save&&O.onSave)O.onSave({lines:T.songToAscii(SONG),title:$('[data-title]',root).value.trim(),capo:t0.capo||0,tun:t0.tun.slice(),doc:cleanSong()});
  if(!save&&O.onClose)O.onClose({dirty});
  if(O.keepOpen)return;
  root.hidden=true;
}
G.TabEditor={open,booklet,close:()=>finish(false),get doc(){return D;},get song(){return SONG;},get cursor(){return C;},_t:{digit,move,clearCell,insBar,insBeat,delBeat,toggleFx,copySel,paste,transpose,undo,redo,advanceRest,setSel:s=>{SEL=s; render();},render,asciiOn,setStep:s=>{P.step=s;},setTuning,applyRh,setDur,durStep,rhDlg,keysDlg,repeatMark,delMeasure,moveBar,restKey,getSel:()=>SEL,previewOpen,previewClose,beatPop,notePop,histPop,autoSave,tour,playMode,viewPop,get lay(){return LAY;},toggleAutoBars,secDlg,makeBass,bassDlg,jumpMeasure,sectionList,tuPop,importFile,songFromScore,setSong,exportMidi,printTab,micToggle,get mic(){return MIC;},addTrack,setTrack:k=>{setTrack(k); render();},setView:v=>{P.view=v; render();},playToggle,get play(){return play;},setWork:w=>{P.work=Object.assign({},P.work||{},w);},get P(){return P;}}};
})(window);
