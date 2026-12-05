/* Ulist - styles shared by every shadow root and the PiP window */
globalThis.ULIST_CSS = `
.u{--bg:#fff;--bg2:#f4f4f4;--bg3:#e9e9e9;--line:#dedede;--ink:#0f0f0f;--mute:#656565;--red:#e60023;--red2:#bf001c;--hv:rgba(0,0,0,.06);--sh:0 24px 64px rgba(0,0,0,.28);
  --ease:cubic-bezier(.2,.8,.2,1);
  --pct:70%;--bgt:color-mix(in srgb,var(--bg) var(--pct),transparent);--bg2t:color-mix(in srgb,var(--bg2) var(--pct),transparent);
  font:400 13px/1.4 Roboto,"Segoe UI",system-ui,-apple-system,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;text-align:left;letter-spacing:0}
.u[data-theme=dark]{--bg:#121212;--bg2:#1b1b1b;--bg3:#262626;--line:#2e2e2e;--ink:#f1f1f1;--mute:#9b9b9b;--hv:rgba(255,255,255,.08);--sh:0 24px 64px rgba(0,0,0,.65)}
.u *,.u *::before,.u *::after{box-sizing:border-box}
.u [hidden]{display:none!important}
:where(.u) button,:where(.u) input{font:inherit;color:inherit;margin:0}
:where(.u) button{cursor:pointer;background:none;border:0;padding:0}
.u svg{display:block;flex:none}
.u :focus-visible{outline:2px solid var(--red);outline-offset:1px}
.u .panel:focus,.u .panel:focus-visible{outline:none}

/* ---- masthead button ---- */
.mb{position:relative;display:inline-flex;align-items:center;height:40px;padding:0 10px;margin-left:6px;color:var(--red);font:800 24px/1 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.045em;transition:background .25s var(--ease),transform .15s var(--ease)}
.mb::after{content:"";position:absolute;left:10px;right:10px;bottom:5px;height:2px;background:var(--red);transform:scaleX(0);transform-origin:left;transition:transform .4s var(--ease)}
.mb:hover{background:var(--hv)}
.mb:hover::after,.mb.on::after{transform:scaleX(1)}
.mb:active{transform:scale(.96)}
.mb.upd::before{content:"";position:absolute;top:6px;right:0;width:7px;height:7px;background:var(--red)}

/* ---- watch page buttons ---- */
.ab{position:relative;height:36px;padding:0 14px;margin-right:8px;display:inline-flex;align-items:center;gap:6px;border-radius:2px;
  background:var(--yt-spec-badge-chip-background,rgba(0,0,0,.05));color:var(--yt-spec-text-primary,#0f0f0f);
  font:500 14px/36px Roboto,Arial,sans-serif;white-space:nowrap;transition:background .2s var(--ease),transform .12s var(--ease)}
.ab:hover{background:var(--yt-spec-mono-tonal-hover,rgba(0,0,0,.1))}
.ab:active{transform:scale(.96)}
.ab .p{color:var(--red);font-weight:700;font-size:17px;line-height:1;display:inline-block;transition:transform .35s var(--ease)}
.ab:hover .p{transform:rotate(90deg)}
.ab::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--red);transform:scaleX(0);transform-origin:left;transition:transform .4s var(--ease)}
.ab.on::after{transform:scaleX(1)}
.ab svg{color:var(--red)}

/* ---- panel ---- */
.scrim{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.28);opacity:0;transition:opacity .4s var(--ease)}
.scrim.in{opacity:1}

.panel{position:fixed;z-index:2147483001;top:56px;left:max(12px,calc(50vw - 880px));width:min(1760px,calc(100vw - 24px));height:calc(100vh - 68px);
  background:var(--bgt);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid var(--line);box-shadow:var(--sh);display:flex;flex-direction:column;overflow:hidden}
.hd{height:56px;flex:none;display:flex;align-items:center;gap:26px;padding:0 8px 0 20px;border-bottom:1px solid var(--line)}
.logo{color:var(--red);font:800 25px/1 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.045em}
.tabs{position:relative;display:flex;height:100%}
.tab{height:100%;padding:0 16px;color:var(--mute);font-weight:500;font-size:13.5px;transition:color .2s}
.tab:hover,.tab.on{color:var(--ink)}
.ind{position:absolute;left:0;bottom:-1px;height:2px;width:0;background:var(--red);transition:transform .5s var(--ease),width .5s var(--ease)}
.ib{width:40px;height:40px;display:grid;place-items:center;color:var(--mute);transition:background .2s,color .2s,transform .12s}
.ib:hover{background:var(--hv);color:var(--ink)}
.ib:active{transform:scale(.92)}
.hd .ib{margin-left:auto}

.bd{flex:1;min-height:0;display:grid;grid-template-columns:320px minmax(0,1fr)}
.bd[data-tab=set]{grid-template-columns:minmax(0,1fr)}
.bd[data-tab=set] .left,.bd[data-tab=set] .right,.bd[data-tab=set] .home{display:none}
.bd:not([data-tab=set]) .set{display:none}
.bd .right{display:none}
.bd:not([data-tab=pl]):not([data-tab=ch]) .home{display:none}
.home{grid-column:2}
.home{overflow:auto;padding:0 8px 24px;scrollbar-width:thin;min-height:0}
.hbar{position:sticky;top:0;z-index:5;padding:16px 8px 12px;margin:0 -8px 4px;background:var(--bgt);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.hh{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.hh h2{margin:0;font:800 26px/1.05 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.035em}
.hh .m{color:var(--mute);font-variant-numeric:tabular-nums}
.chips{display:flex;gap:6px;align-items:center;overflow-x:auto;padding:0 0 10px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{flex:none;height:30px;padding:0 14px;border:1px solid var(--line);color:var(--mute);font-weight:500;white-space:nowrap;transition:background .25s var(--ease),color .25s,border-color .25s,transform .12s}
.chip:hover{color:var(--ink);border-color:var(--mute)}
.chip:active{transform:scale(.96)}
.chip{position:relative}
.chip .n{margin-left:6px;font-size:11.5px;color:var(--mute);font-variant-numeric:tabular-nums}
.chip.on{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.chip.on .n{color:inherit;opacity:.65}
.chip .dot{position:absolute;top:3px;right:3px;width:5px;height:5px;background:var(--red)}
.chlabel{flex:none;margin-right:2px;color:var(--mute);font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.chnote{flex:none;color:var(--mute)}
.lnk{flex:none;color:var(--mute);text-decoration:underline;font-size:12px}
.lnk:hover{color:var(--ink)}
.addpl{display:flex;flex:none;margin-left:4px}
.addpl input{width:150px;height:30px;padding:0 10px;background:var(--bg);border:1px solid var(--line);border-right:0;outline:0;transition:border-color .2s}
.addpl input:focus{border-color:var(--ink)}
.addpl button{width:30px;height:30px;display:grid;place-items:center;background:var(--ink);color:var(--bg);transition:background .2s,transform .12s}
.addpl button:hover{background:var(--red);color:#fff}
.addpl button:active{transform:scale(.92)}
.wall{display:flex;gap:8px;align-items:flex-start;padding-top:8px}
.wc{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:8px}
.gc{position:relative;overflow:hidden;background:var(--bg3);border-radius:2px;cursor:pointer;outline:2px solid transparent;outline-offset:-2px;transition:outline-color .15s}
.gc:hover{outline-color:var(--red)}
.gc .ph{width:100%}
.gc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:1;transition:opacity .35s,transform .6s var(--ease)}
.gc img.ld{opacity:0}
.gc:hover img{transform:scale(1.045)}
.gc .du{position:absolute;left:8px;bottom:8px;padding:1px 6px;background:rgba(0,0,0,.72);color:#fff;font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;transition:opacity .2s}
.gc .rated{position:absolute;right:8px;bottom:8px;display:flex;align-items:center;gap:2px;padding:1px 6px;background:rgba(0,0,0,.72);color:#ff4d63;font-size:11.5px;font-weight:700;transition:opacity .2s}
.gc .rated svg{fill:currentColor}
.gc .pick{position:absolute;top:6px;right:6px;display:flex;gap:1px;padding:2px;background:rgba(0,0,0,.62);opacity:0;transform:translateY(-4px);transition:opacity .2s,transform .3s var(--ease)}
.gc .pick button{width:26px;height:26px;display:grid;place-items:center;color:#fff}
.gc .pick button svg{fill:transparent;transition:fill .2s,transform .3s var(--ease)}
.gc .pick button:hover{transform:scale(1.15)}
.gc .pick button.on{color:#ff4d63}
.gc .pick button.on svg{fill:currentColor}
.gc .act{position:absolute;top:6px;left:6px;width:28px;height:28px;display:grid;place-items:center;background:rgba(0,0,0,.62);color:#fff;opacity:0;transform:translateY(-4px);transition:opacity .2s,transform .3s var(--ease),background .2s}
.gc .act:hover{background:var(--red)}
.gc:hover .act{opacity:1;transform:none}
@media (hover:none){.gc .act{opacity:1;transform:none}}
.gc .gov{position:absolute;inset:auto 0 0 0;padding:34px 10px 9px;background:linear-gradient(transparent,rgba(0,0,0,.88));color:#fff;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .35s var(--ease);pointer-events:none}
.gc .gov .vt{color:#fff;font-size:13.5px;cursor:default}
.gc .gov .vc{color:rgba(255,255,255,.78);font-size:12px;margin-top:2px}
.gc:hover .gov,.gc:hover .pick{opacity:1;transform:none}
.gc:hover .du,.gc:hover .rated{opacity:0}
@media (hover:none){.gc .gov,.gc .pick{opacity:1;transform:none}.gc .du,.gc .rated{opacity:0}}
.sent{height:1px}

.left{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--line);background:var(--bg2t)}
.add{display:flex;flex:none;padding:12px;gap:0;border-bottom:1px solid var(--line)}
.add input{flex:1;min-width:0;height:36px;padding:0 10px;background:var(--bg);border:1px solid var(--line);border-right:0;outline:0;transition:border-color .2s}
.add input:focus{border-color:var(--ink)}
.add button{width:36px;height:36px;display:grid;place-items:center;background:var(--ink);color:var(--bg);transition:background .2s,transform .12s}
.add button:hover{background:var(--red);color:#fff}
.add button:active{transform:scale(.92)}
.add .er{position:absolute}
.ll{position:relative;flex:1;overflow:auto;scrollbar-width:thin}
.mark{position:absolute;left:0;top:0;width:3px;height:0;background:var(--red);transition:transform .45s var(--ease),height .45s var(--ease),opacity .2s;opacity:0;z-index:1}
.li{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 14px 0 16px;text-align:left;transition:background .2s}
.li:hover{background:var(--hv)}
.li.on{background:var(--hv)}
.li .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.li .c{color:var(--mute);font-variant-numeric:tabular-nums;font-size:12px}
.li .tag{color:var(--red);font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.li .av{width:26px;height:26px;display:grid;place-items:center;background:var(--bg3);color:var(--ink);font-weight:700;font-size:12px;flex:none}
.note{padding:20px 16px;color:var(--mute)}
.sec{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 6px;color:var(--mute);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.sec button{color:var(--mute);font-size:11px;letter-spacing:0;text-transform:none;text-decoration:underline}
.sec button:hover{color:var(--ink)}
.err{padding:6px 12px 0;color:var(--red);font-size:12px}

.right{display:flex;flex-direction:column;min-width:0;min-height:0}
.rh{flex:none;display:flex;flex-direction:column;gap:12px;padding:18px 20px 14px;border-bottom:1px solid var(--line)}
.rt{display:flex;align-items:baseline;gap:12px;min-width:0}
.rt h2{margin:0;font:700 24px/1.15 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt input{flex:1;min-width:0;font:700 24px/1.15 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.02em;background:none;border:0;border-bottom:2px solid var(--red);outline:0;padding:0}
.rt .m{color:var(--mute);font-variant-numeric:tabular-nums;white-space:nowrap}
.rc{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.btn{height:32px;padding:0 14px;display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);font-weight:500;white-space:nowrap;transition:background .2s,border-color .2s,color .2s,transform .12s var(--ease)}
.btn:hover{background:var(--hv);border-color:var(--mute)}
.btn:active{transform:scale(.96)}
.btn.pri{background:var(--red);border-color:var(--red);color:#fff}
.btn.pri:hover{background:var(--red2);border-color:var(--red2)}
.btn.warn{border-color:var(--red);color:var(--red)}
.btn[disabled]{opacity:.5;pointer-events:none}
.sp{flex:1}
.seg{display:inline-flex;border:1px solid var(--line);position:relative}
.seg button{position:relative;z-index:1;height:30px;padding:0 12px;display:inline-flex;align-items:center;gap:5px;color:var(--mute);font-weight:500;transition:color .25s}
.seg button:hover{color:var(--ink)}
.seg button.on{color:#fff}
.seg .pill{position:absolute;z-index:0;top:-1px;bottom:-1px;left:0;width:0;background:var(--ink);transition:transform .45s var(--ease),width .45s var(--ease)}
.u[data-theme=dark] .seg button.on{color:#000}
.seg svg{transition:transform .35s var(--ease)}
.seg svg.up{transform:rotate(180deg)}

.rl{flex:1;overflow:auto;scrollbar-width:thin;position:relative}
.vr{display:grid;grid-template-columns:136px minmax(0,1fr) auto 32px;gap:14px;align-items:center;padding:8px 20px;transition:background .2s}
.vr:hover{background:var(--hv)}
.th{position:relative;display:block;width:136px;aspect-ratio:16/9;overflow:hidden;background:var(--bg3)}
.th img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s var(--ease)}
.th:hover img{transform:scale(1.04)}
.th .pl{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.45);color:#fff;opacity:0;transition:opacity .25s}
.th:hover .pl{opacity:1}
.th .du{position:absolute;right:4px;bottom:4px;padding:1px 5px;background:rgba(0,0,0,.82);color:#fff;font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums}
.vm{min-width:0}
.vt{font-weight:500;font-size:14px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}
.vt:hover{color:var(--red)}
.vc{margin-top:3px;color:var(--mute);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.stars{display:inline-flex;gap:1px}
.stars button{width:24px;height:24px;display:grid;place-items:center;color:var(--mute);transition:color .2s,transform .2s var(--ease)}
.stars button:hover{transform:scale(1.2)}
.stars button svg{fill:transparent;transition:fill .25s var(--ease),transform .35s var(--ease)}
.stars button.on{color:var(--red)}
.stars button.on svg{fill:currentColor}
.stars button:active svg{transform:scale(.7)}
.vr .ib{width:32px;height:32px;opacity:0;transition:opacity .2s,background .2s,color .2s}
.vr:hover .ib,.vr .ib:focus-visible{opacity:1}
.more{display:flex;justify-content:center;padding:14px}

.set{overflow:auto;padding:24px 28px 40px;scrollbar-width:thin}
.set section{max-width:640px;padding:0 0 26px;margin-bottom:26px;border-bottom:1px solid var(--line)}
.set section:last-child{border:0}
.set h3{margin:0 0 12px;font:700 15px/1.2 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.01em}
.set p{margin:0 0 12px;color:var(--mute);max-width:56ch}
.set label{display:block;margin:12px 0 5px;color:var(--mute);font-size:12px;font-weight:500}
.fld{display:flex}
.fld input{flex:1;min-width:0;height:36px;padding:0 10px;background:var(--bg);border:1px solid var(--line);outline:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;transition:border-color .2s}
.fld input:focus{border-color:var(--ink)}
.fld .btn{height:36px;border-left:0}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:14px}
.stat{display:inline-flex;align-items:center;gap:8px;font-weight:500}
.stat i{width:8px;height:8px;background:var(--mute);transition:background .3s}
.stat.ok i{background:#1a9c4b}
.stat.bad i{background:var(--red)}
.fb{margin-top:10px;border:1px solid var(--line);max-height:260px;display:flex;flex-direction:column}
.fb .bc{display:flex;flex-wrap:wrap;gap:2px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--line);background:var(--bg2);font-size:12px}
.fb .bc button{padding:2px 4px;color:var(--mute)}
.fb .bc button:hover,.fb .bc button:last-of-type{color:var(--ink)}
.fb .fl{overflow:auto;flex:1;scrollbar-width:thin}
.fb .fi{display:flex;width:100%;align-items:center;gap:8px;padding:9px 12px;text-align:left;transition:background .2s}
.fb .fi:hover{background:var(--hv)}
.fb .ft{display:flex;gap:8px;padding:8px;border-top:1px solid var(--line);background:var(--bg2)}
.fb .ft input{flex:1;min-width:0;height:30px;padding:0 8px;background:var(--bg);border:1px solid var(--line);outline:0}
.set label.chk{display:inline-flex}
.chk{display:inline-flex;align-items:center;gap:9px;cursor:pointer;margin:0!important;color:var(--ink)!important;font-size:13px!important}
.chk .cb{width:18px;height:18px;border:1.5px solid var(--mute);display:grid;place-items:center;color:transparent;transition:background .25s var(--ease),border-color .25s,color .25s}
.chk .cb svg{transform:scale(.4);transition:transform .3s var(--ease)}
.chk.on .cb{background:var(--red);border-color:var(--red);color:#fff}
.chk.on .cb svg{transform:scale(1)}

/* ---- popover ---- */
.pop{position:fixed;z-index:2147483002;width:300px;max-width:calc(100vw - 16px);background:var(--bg);border:1px solid var(--line);box-shadow:var(--sh)}
.pop .ph{display:flex;align-items:center;justify-content:space-between;padding:6px 6px 6px 14px;border-bottom:1px solid var(--line);font-weight:700}
.pop .pls{max-height:240px;overflow:auto;scrollbar-width:thin;padding:4px 0}
.pop .pr{display:flex;align-items:center;gap:10px;width:100%;padding:8px 14px;text-align:left;transition:background .2s}
.pop .pr:hover{background:var(--hv)}
.pop .pr .pn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pop .pr .pc{color:var(--mute);font-size:12px;font-variant-numeric:tabular-nums}
.pop .cb{width:18px;height:18px;border:1.5px solid var(--mute);display:grid;place-items:center;color:transparent;flex:none;transition:background .25s var(--ease),border-color .25s,color .25s}
.pop .cb svg{transform:scale(.4);transition:transform .3s var(--ease)}
.pop .pr.on .cb{background:var(--red);border-color:var(--red);color:#fff}
.pop .pr.on .cb svg{transform:scale(1)}
.pop .add{padding:8px 12px;border-top:1px solid var(--line);border-bottom:0}
.pop .pf{display:flex;align-items:center;justify-content:space-between;padding:6px 14px;min-height:42px;border-top:1px solid var(--line);color:var(--mute)}
.pop .pf .btn{height:28px;padding:0 10px}
.pop .pf b{color:var(--ink);font-weight:500}

/* ---- lyrics ---- */
.dock{position:fixed;z-index:2147483001;right:24px;bottom:24px;width:380px;height:min(520px,calc(100vh - 100px));background:var(--bgt);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid var(--line);box-shadow:var(--sh);display:flex;flex-direction:column;overflow:hidden}
.dk-h{flex:none;display:flex;align-items:center;gap:4px;height:44px;padding:0 4px 0 14px;border-bottom:1px solid var(--line);cursor:grab;user-select:none}
.dk-h:active{cursor:grabbing}
.dk-t{flex:1;min-width:0}
.dk-t b{display:block;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-t small{display:block;color:var(--mute);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dock .ib{width:34px;height:34px}
.dock .lv{flex:1}
.fw{height:100vh;display:flex;flex-direction:column;background:var(--bg)}
.fw .dk-h{cursor:default}
.lv{--lv:20px;position:relative;overflow:auto;padding:38% 22px;scrollbar-width:none;background:transparent}
.lv::-webkit-scrollbar{display:none}
.lv p{margin:0 0 .55em;font:700 var(--lv)/1.35 Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;color:var(--mute);opacity:.55;transition:color .35s var(--ease),opacity .35s var(--ease),transform .45s var(--ease);transform-origin:left center}
.lv p.s{cursor:pointer}
.lv p.s:hover{opacity:.9}
.lv p.on{color:var(--ink);opacity:1;transform:scale(1.04)}
.lv.plain{padding:20px 22px 40px}
.lv.plain p{opacity:1;color:var(--ink);font-weight:500;font-size:calc(var(--lv) * .8)}
`;
