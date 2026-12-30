/* La Cuadrilla · the Team area (v0.39)
   The Team page becomes a place for people: a side bar with seven sections and one page per person.
     THE TEAM   Everyone (columns by job) · Birthdays
     JOINING    Onboarding (six steps) · Documents (what we hold, what is missing, and the Ask window)
     GROWING    Performance (facts from the clock, talks, goals) · Recognition (thank-yous)
     THE HOUSE  How we work
   Where the facts come from:
     - names, start dates, birthdays, phone numbers: Deputy, read-only (the app's "people" and "profile" reads);
     - jobs and the clock: the rota and the timesheets the Insights page already reads;
     - ticks, notes, goals, thank-yous and contract hours: La Cuadrilla's own records (backend v0.25 on).
   Nothing here writes to Deputy. Scans of documents are not kept in the app.
   This file reads the app's own helpers when called (LIVE, atLeast, api, apiPost, peopleLoad, iParse, iMatch, rkOf, venueOf …). */
(function () {
'use strict';

var CSS = `
#v-team.tm2on>#tm-sum,#v-team.tm2on>#tm-list,#v-team.tm2on>.note{display:none}
.tmr{--tamb2:var(--tamb,#8A5F00);--tambbg:#FBEFD6;--tfield:var(--field);display:block;font-size:13.5px;line-height:1.35}
html[data-theme=ledger-night] .tmr,html[data-theme=dusk] .tmr{--tambbg:rgba(233,185,73,.16)}
.tmr *{box-sizing:border-box}
:where(.tmr) h1,:where(.tmr) h2,:where(.tmr) h3,:where(.tmr) p,:where(.tmr) ul{margin:0;padding:0}:where(.tmr) li{list-style:none}
:where(.tmr) button{font:inherit;color:inherit;cursor:pointer}.tmr button{cursor:pointer}
:where(.tmr) a{color:inherit}
.tm-ic{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
.tm-r-mgr{--rc:var(--r-mgr);--rt:var(--r-mgr-t)}.tm-r-adm{--rc:var(--r-adm);--rt:var(--r-adm-t)}.tm-r-bar{--rc:var(--r-bar);--rt:var(--r-bar-t)}.tm-r-bbk{--rc:var(--r-bbk);--rt:var(--r-bbk-t)}
.tm-r-wai{--rc:var(--r-wai);--rt:var(--r-wai-t)}.tm-r-hst{--rc:var(--r-hst);--rt:var(--r-hst-t)}.tm-r-run{--rc:var(--r-run);--rt:var(--r-run-t)}.tm-r-kp{--rc:var(--r-kp);--rt:var(--r-kp-t)}
.tm-r-kit{--rc:var(--r-kit);--rt:var(--r-kit-t)}.tm-r-x{--rc:var(--r-x);--rt:var(--r-x-t)}
/* side bar */
.tm-side{display:flex;gap:6px;overflow-x:auto;margin:0 -16px 12px;padding:0 16px 2px;scrollbar-width:none}
.tm-side::-webkit-scrollbar{display:none}
.tm-side h4,.tm-side .tm-ft{display:none}
.tm-si{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 13px;border-radius:17px;border:1.5px solid var(--line);background:var(--card);font-weight:650;font-size:13px;white-space:nowrap;flex:none}
.tm-si .tm-ic{width:15px;height:15px}
.tm-si em{font:700 10.5px var(--mono,monospace);font-style:normal;color:var(--dim);background:var(--tfield);border-radius:8px;padding:2px 6px}
.tm-si.on{background:var(--txt);border-color:var(--txt);color:var(--bg)}.tm-si.on em{background:var(--bg);color:var(--txt)}
@media(min-width:900px){
  .tmr{display:grid;grid-template-columns:206px minmax(0,1fr);gap:22px;align-items:start}
  .tm-side{position:sticky;top:76px;flex-direction:column;gap:0;overflow:visible;margin:0;padding:0 14px 0 0;border-right:1.5px solid var(--txt);min-height:calc(100vh - 150px)}
  .tm-side h4{display:block;font:700 10px var(--mono,monospace);letter-spacing:.14em;color:var(--dim);margin:16px 10px 6px;text-transform:uppercase}.tm-side h4:first-child{margin-top:2px}
  .tm-si{display:flex;height:36px;padding:0 10px;border-radius:9px;border:0;background:transparent;font-size:13.5px;width:100%;text-align:left}
  .tm-si .tm-ic{width:17px;height:17px}.tm-si em{margin-left:auto}
  .tm-si:hover{background:var(--tfield)}.tm-si.on:hover{background:var(--txt)}
  .tm-side .tm-ft{display:block;margin-top:auto;font-size:11px;color:var(--dim);line-height:1.45;padding:12px 10px 0;border-top:1px solid var(--sep)}
}
/* shared pieces */
.tm-ph{display:flex;align-items:center;gap:10px 12px;margin-bottom:12px;flex-wrap:wrap}
.tm-ph h1{font-size:22px;font-weight:800;letter-spacing:-.02em}
.tm-ph .tm-sub{color:var(--dim);font-size:13px;flex:1 1 200px;min-width:0}
.tm-ph .tm-sp{margin-left:auto}
.tm-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:0 14px;border-radius:9px;border:1.5px solid var(--txt);background:var(--card);color:var(--txt);font-weight:700;font-size:12.5px;white-space:nowrap;text-decoration:none}
.tm-btn .tm-ic{width:15px;height:15px}
.tm-btn.k{background:var(--txt);color:var(--bg)}.tm-btn.sm{min-height:28px;padding:0 10px;font-size:11.5px;border-radius:8px}
.tm-btn[disabled]{opacity:.45;cursor:default}
.tm-find{display:flex;align-items:center;gap:8px;height:34px;width:210px;max-width:100%;border:1.5px solid var(--line);border-radius:9px;background:var(--card);padding:0 11px;color:var(--dim)}
.tm-find input{border:0;background:transparent;outline:0;font:inherit;font-size:12.5px!important;color:var(--txt);width:100%;min-width:0}
.tm-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.tm-ch{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 11px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);font-weight:650;font-size:12px;white-space:nowrap}
.tm-ch.on{background:var(--txt);border-color:var(--txt);color:var(--bg)}
.tm-ch.gap{margin-left:10px}
.tm-card{background:var(--card);border:1px solid var(--line);border-radius:12px}
.tm-lab{font:700 10px var(--mono,monospace);letter-spacing:.13em;color:var(--dim);text-transform:uppercase}
.tm-tag{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 6px;border-radius:5px;font:700 9.5px var(--mono,monospace);letter-spacing:.08em;border:1.2px solid currentColor;white-space:nowrap}
.tm-tag.new{color:var(--good);background:var(--goodbg)}.tm-tag.amb{color:var(--tamb2);background:var(--tambbg)}.tm-tag.red{color:var(--warn);background:var(--warnbg)}.tm-tag.dim{color:var(--dim)}
.tm-tag.ex{color:var(--faint);border-style:dashed;background:transparent}
.tm-tag .tm-ic{width:10px;height:10px;stroke-width:2}
.tm-av{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;font:700 11.5px var(--mono,monospace);color:var(--bg);background:var(--rc,var(--r-x));flex:none;text-transform:uppercase}
.tm-bx{padding:14px 16px}.tm-bx h3{font-size:14px;font-weight:800;display:flex;align-items:center;gap:8px;margin-bottom:10px}.tm-bx h3 .tm-tag,.tm-bx h3 .tm-btn{margin-left:auto}
.tm-src{font-size:11px;color:var(--dim);margin-top:10px;padding-top:8px;border-top:1px solid var(--sep);line-height:1.45}
.tm-empty{font-size:12.5px;color:var(--dim);line-height:1.5}
.tm-wait{border:1.5px dashed var(--tamb2);background:var(--tambbg);color:var(--txt);border-radius:10px;padding:10px 13px;font-size:12.5px;line-height:1.45;margin-bottom:12px}
.tm-wait b{color:var(--tamb2)}
.tm-cb{width:30px;height:30px;border-radius:50%;border:1.5px solid var(--txt);display:grid;place-items:center;background:var(--card);color:var(--txt);flex:none;padding:0}
.tm-cb .tm-ic{width:14px;height:14px}
.tm-cb.no{border:1.5px dashed var(--tamb2);color:var(--tamb2);background:var(--tambbg)}
.tm-d{width:40px;border-radius:8px;background:var(--tfield);text-align:center;font:700 13px/1.05 var(--mono,monospace);padding:6px 0;flex:none}
.tm-d small{display:block;font:700 8.5px var(--mono,monospace);letter-spacing:.1em;color:var(--dim);margin-top:2px}
.tm-d.hot{background:var(--warnbg);color:var(--warn)}.tm-d.hot small{color:var(--warn)}
.tm-ul li{display:flex;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--sep);font-size:12.5px}.tm-ul li:last-child{border-bottom:0}
.tm-ul li>span:not(.tm-d):not(.tm-av){min-width:0;flex:1}.tm-ul b{display:block;font-weight:700}.tm-ul small{display:block;color:var(--dim);font-size:11px}
.tm-ul .tm-av{width:30px;height:30px;border-radius:8px;font-size:10.5px;margin:0 5px}
.tm-g2{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}
@media(min-width:1100px){.tm-g2{grid-template-columns:minmax(0,1fr) 300px}}
.tm-g2>div{min-width:0}
.tm-info{padding:13px 15px;margin-bottom:12px}.tm-info h3{font-size:13.5px;font-weight:800;margin-bottom:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tm-info p{font-size:12px;line-height:1.45;color:var(--dim);margin-bottom:6px}.tm-info p:last-child{margin-bottom:0}.tm-info p b{color:var(--txt)}
.tm-info.k{background:var(--txt);color:var(--bg);border-color:var(--txt)}.tm-info.k p{color:var(--bg);opacity:.82}.tm-info.k .tm-btn{border-color:var(--bg)}
.tm-in{width:100%;border:1.5px solid var(--line);border-radius:9px;background:var(--card);color:var(--txt);padding:8px 10px;font:inherit;font-size:13px}
.tm-in:focus{outline:0;border-color:var(--txt)}
/* everyone */
.tm-next{display:flex;gap:10px;align-items:center;padding:10px 12px;margin-bottom:10px;border-color:var(--warn);box-shadow:inset 0 3px 0 var(--warn)}
.tm-next b{display:block;font-size:13px}.tm-next span{font-size:11.5px;color:var(--dim)}
.tm-kan{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
.tm-kcol{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.tm-kcol+.tm-kcol{margin-top:12px}
.tm-kh{display:flex;align-items:center;gap:8px;height:34px;padding:0 12px;background:var(--rt);border-bottom:1px solid var(--line);font:700 11px var(--mono,monospace);letter-spacing:.12em;text-transform:uppercase;color:var(--rc)}
.tm-kh i{width:9px;height:9px;border-radius:3px;background:var(--rc)}.tm-kh b{margin-left:auto;font:700 11px var(--mono,monospace);background:var(--card);border-radius:8px;padding:1px 7px;color:var(--txt)}
.tm-pt{display:flex;align-items:center;gap:9px;padding:8px 10px;border-bottom:1px solid var(--sep);min-height:54px;cursor:pointer}.tm-pt:last-child{border-bottom:0}
.tm-pt[hidden]{display:none}
.tm-pt .n{min-width:0;flex:1}.tm-pt .n b{display:block;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-pt .n>span{display:block;font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-pt .n i{font-style:normal;font-family:var(--mono,monospace);font-weight:700;color:var(--txt)}
.tm-pt .fl{display:flex!important;gap:4px;margin-top:3px;flex-wrap:wrap}.tm-pt .fl .tm-tag{height:16px;font-size:8.5px;padding:0 5px}
.tm-flat{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:0 12px}
.tm-flat .tm-pt{border-bottom:1px solid var(--sep)}
.tm-fixl li{display:flex;gap:8px;font-size:12px;padding:3px 0}.tm-fixl b{font:700 12px var(--mono,monospace);min-width:20px}
.tm-rail .tm-card+.tm-card{margin-top:12px}.tm-rail h3 .tm-ic{width:16px;height:16px;color:var(--warn)}
.tm-leg{display:flex;gap:8px;align-items:center;font-size:11.5px;color:var(--dim);flex-wrap:wrap}
.tm-leg .tm-cb{width:22px;height:22px}.tm-leg .tm-cb .tm-ic{width:11px;height:11px}
@media(max-width:899px){.tm-kan>div:first-child{display:contents}.tm-kan .tm-kcol.none{order:5;margin-top:0}.tm-kan .tm-rail{order:6}}
@media(min-width:900px){.tm-next{display:none}.tm-kan{grid-template-columns:repeat(2,minmax(0,1fr))}.tm-rail{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.tm-rail .tm-card+.tm-card{margin-top:0}.tm-leg{margin-left:auto}}
@media(min-width:1280px){.tm-kan{grid-template-columns:repeat(4,minmax(0,1fr)) 230px}.tm-rail{grid-column:auto;display:block}.tm-rail .tm-card+.tm-card{margin-top:12px}}
/* birthdays */
.tm-up{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
.tm-upc{padding:10px 12px;display:flex;gap:10px;align-items:center}
.tm-upc.hot{border-color:var(--warn);box-shadow:inset 0 3px 0 var(--warn)}
.tm-upc b{display:block;font-size:13px}.tm-upc span{font-size:11.5px;color:var(--dim)}
.tm-year{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.tm-mo{padding:10px 12px;min-height:92px}.tm-mo.now{border:1.5px solid var(--txt)}
.tm-mo h3{font:700 10.5px var(--mono,monospace);letter-spacing:.13em;text-transform:uppercase;color:var(--dim);margin-bottom:6px;display:flex}.tm-mo h3 b{margin-left:auto;color:var(--txt)}
.tm-mo li{display:flex;gap:8px;font-size:12.5px;padding:3px 0;align-items:baseline}.tm-mo li i{font:700 11.5px var(--mono,monospace);font-style:normal;min-width:20px}
.tm-mo li.nx{color:var(--warn);font-weight:700}.tm-mo .none{font-size:11.5px;color:var(--faint)}
/* one person */
.tm-crumb{font-size:12px;color:var(--dim);margin-bottom:10px;display:flex;gap:7px;align-items:center;flex-wrap:wrap}.tm-crumb b{color:var(--txt)}
.tm-crumb button{background:none;border:0;padding:0;color:var(--dim);font-weight:650;text-decoration:underline;text-underline-offset:3px}
.tm-hero{display:flex;align-items:center;gap:12px 16px;padding:16px 18px;border:1.5px solid var(--txt);box-shadow:inset 0 4px 0 var(--rc,var(--txt));flex-wrap:wrap}
.tm-hero .tm-av{width:60px;height:60px;border-radius:15px;font-size:20px}
.tm-hero h1{font-size:24px;font-weight:800;letter-spacing:-.02em}.tm-hero p{color:var(--dim);font-size:13px;margin-top:2px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tm-hero .acts{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.tm-tabs{display:flex;gap:4px;border-bottom:1.5px solid var(--txt);margin:14px 0;overflow-x:auto;scrollbar-width:none}.tm-tabs::-webkit-scrollbar{display:none}
.tm-tb{padding:9px 14px;font-weight:700;font-size:13px;color:var(--dim);display:flex;gap:7px;align-items:center;background:none;border:0;white-space:nowrap;flex:none}
.tm-tb em{font:700 10px var(--mono,monospace);font-style:normal;background:var(--tfield);border-radius:8px;padding:2px 6px;color:var(--dim)}
.tm-tb.on{color:var(--bg);background:var(--txt);border-radius:9px 9px 0 0}.tm-tb.on em{background:var(--bg);color:var(--txt)}
.tm-g3{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}.tm-g3>div{min-width:0}.tm-g3 .tm-card+.tm-card{margin-top:12px}
@media(min-width:1100px){.tm-g3{grid-template-columns:1.05fr 1.2fr 1fr}.tm-g3.two{grid-template-columns:1fr 1fr}}
.tm-kv{display:grid;grid-template-columns:118px minmax(0,1fr);row-gap:8px;font-size:12.5px}.tm-kv>span{color:var(--dim)}.tm-kv>b{font-weight:650;min-width:0;overflow-wrap:anywhere}
.tm-kv a{color:var(--txt)}.tm-kv button{background:none;border:0;padding:0;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.tm-sh{display:grid;grid-template-columns:78px 1fr auto;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid var(--sep);font-size:12px}.tm-sh:last-of-type{border-bottom:0}
.tm-sh b{font:600 11.5px var(--mono,monospace)}.tm-sh span{font:500 11.5px var(--mono,monospace);color:var(--dim)}
.tm-bar{height:8px;border-radius:4px;background:var(--tfield);position:relative;margin:6px 0 4px;overflow:hidden}.tm-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--good)}.tm-bar.a i{background:var(--tamb2)}
.tm-mini{display:flex;justify-content:space-between;font-size:12px}.tm-mini b{font-family:var(--mono,monospace)}
.tm-todo li{display:flex;gap:8px;align-items:center;font-size:12.5px;padding:5px 0}
.tm-k{width:18px;height:18px;border-radius:5px;border:1.5px solid var(--line);flex:none;display:grid;place-items:center;background:var(--card);padding:0}
.tm-k .tm-ic{width:12px;height:12px;stroke-width:2.6}
.tm-todo .ok .tm-k,.tm-k.ok{background:var(--good);border-color:var(--good);color:var(--bg)}.tm-todo .ok{color:var(--dim)}.tm-todo .mis{font-weight:700}
.tm-nt{border-left:3px solid var(--txt);padding:2px 0 2px 10px;margin-bottom:10px;font-size:12.5px;line-height:1.45;white-space:pre-wrap}.tm-nt small{display:block;color:var(--dim);font-size:11px;margin-top:2px;white-space:normal}
.tm-nt small button{background:none;border:0;padding:0;color:var(--dim);text-decoration:underline;margin-left:6px;font-size:11px}
.tm-so{background:var(--goodbg);border-radius:9px;padding:9px 11px;font-size:12.5px;margin-bottom:8px}.tm-so small{display:block;color:var(--dim);font-size:11px;margin-top:3px}
.tm-wk{display:flex;gap:8px;align-items:flex-end;height:84px;padding-top:4px}
.tm-wk div{flex:1;text-align:center;font:500 10.5px var(--mono,monospace);color:var(--dim)}.tm-wk u{display:block;background:var(--txt);border-radius:4px 4px 1px 1px;margin-bottom:4px}.tm-wk b{display:block;color:var(--txt)}
/* onboarding */
.tm-road{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin-bottom:16px}
.tm-st{display:flex;flex-direction:column;min-width:0}
.tm-st .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px;position:relative}
.tm-st .no{width:28px;height:28px;border-radius:50%;background:var(--txt);color:var(--bg);display:grid;place-items:center;font:700 12px var(--mono,monospace);z-index:1;flex:none}
.tm-st .cd{padding:11px 12px;flex:1}
.tm-st h3{font-size:14.5px;font-weight:800}.tm-st .wh{font:700 9.5px var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase;color:var(--warn);margin:2px 0 9px}
.tm-st li{font-size:12px;padding:5px 0;border-top:1px solid var(--sep);display:flex;gap:7px;align-items:flex-start;line-height:1.3}.tm-st li:first-child{border-top:0}
.tm-who{font:700 8.5px var(--mono,monospace);letter-spacing:.06em;border-radius:4px;padding:2px 4px;flex:none;margin-top:1px;white-space:nowrap}
.tm-who.t{background:var(--r-bar-t);color:var(--r-bar)}.tm-who.u{background:var(--tfield);color:var(--txt)}.tm-who.l{background:var(--warnbg);color:var(--warn)}
@media(min-width:700px){.tm-road{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(min-width:1280px){.tm-road{grid-template-columns:repeat(6,minmax(0,1fr));gap:0}.tm-st{padding:0 6px}.tm-st .hd:after{content:"";position:absolute;left:28px;right:-12px;top:13px;border-top:2px dashed var(--line)}.tm-st:last-child .hd:after{display:none}}
.tm-jn{overflow:hidden}
.tm-jr{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:8px 10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--sep)}.tm-jr:last-child{border-bottom:0}
.tm-jr.hd{display:none}
.tm-jr .n b{display:block;font-size:13px}.tm-jr .n span{font-size:11px;color:var(--dim)}
.tm-jr .pgs{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
.tm-pg{min-height:22px;border-radius:6px;background:var(--tfield);font:700 10.5px var(--mono,monospace);display:grid;place-items:center;color:var(--dim);text-align:center;padding:2px}
.tm-pg.d{background:var(--good);color:var(--bg)}.tm-pg.p{background:var(--tambbg);color:var(--tamb2);border:1.2px solid var(--tamb2)}.tm-pg.late{border:1.2px dashed var(--warn);color:var(--warn);background:var(--card)}
@media(min-width:1100px){.tm-jr{grid-template-columns:32px 200px minmax(0,1fr) 130px}.tm-jr.hd{display:grid;background:var(--tfield);font:700 9.5px var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase;color:var(--dim);padding:7px 14px}.tm-jr .pgs{grid-column:auto}.tm-jr.hd .pgs span{text-align:center}}
.tm-law{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:14px}.tm-law .tm-info{margin:0}
/* documents */
.tm-tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}.tm-tl .tm-card{padding:10px 14px}
.tm-tl b{font:700 22px var(--mono,monospace);display:block;margin-top:2px}.tm-tl span:not(.tm-lab){font-size:11.5px;color:var(--dim)}
.tm-mxw{overflow-x:auto}
.tm-mr{display:grid;grid-template-columns:28px 150px repeat(8,minmax(64px,1fr));gap:6px;align-items:center;padding:0 12px;min-height:40px;border-bottom:1px solid var(--sep);min-width:760px}.tm-mr:last-child{border-bottom:0}
.tm-mr.hd{min-height:44px;background:var(--tfield);font:700 9px var(--mono,monospace);letter-spacing:.07em;text-transform:uppercase;color:var(--dim);text-align:center;line-height:1.25}.tm-mr.hd span:nth-child(2){text-align:left}
.tm-mr .tm-av{width:26px;height:26px;border-radius:7px;font-size:10px}
.tm-mr>b{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.tm-dc{height:26px;border-radius:6px;display:grid;place-items:center;font:700 9.5px var(--mono,monospace);border:0;background:transparent;width:100%;padding:0 2px;white-space:nowrap;overflow:hidden}
.tm-dc.ok{background:var(--goodbg);color:var(--good)}.tm-dc.ok .tm-ic{width:13px;height:13px;stroke-width:2.4}
.tm-dc.no{background:var(--card);border:1.5px dashed var(--warn);color:var(--warn)}
.tm-dc.ask{background:var(--tambbg);color:var(--tamb2);border:1.2px dashed var(--tamb2)}
.tm-dc.ex{background:var(--tambbg);color:var(--tamb2);border:1.2px solid var(--tamb2)}
.tm-dc.na{color:var(--faint);border:1px dashed var(--line)}
.tm-dc.ro{cursor:default}
.tm-dl{display:block}.tm-mxw{display:none}
.tm-dr{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:9px 12px;border-bottom:1px solid var(--sep);cursor:pointer}.tm-dr:last-child{border-bottom:0}
.tm-dr .tm-av{width:30px;height:30px;border-radius:8px;font-size:10.5px}.tm-dr b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tm-dr .m{font:700 11.5px var(--mono,monospace);color:var(--dim)}.tm-dr .m.full{color:var(--good)}
.tm-dr .ms{grid-column:2/-1;display:flex;gap:4px;flex-wrap:wrap}.tm-dr .ms .tm-dc{width:auto;height:22px;padding:0 7px}
@media(min-width:900px){.tm-dl{display:none}.tm-mxw{display:block}}
@media(max-width:899px){.tm-leg.d{display:none}}
.tm-key p{display:flex;gap:8px;align-items:center}.tm-key .tm-dc{width:64px;flex:none}
/* performance */
.tm-pr{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:6px 10px;align-items:center;padding:8px 14px;border-bottom:1px solid var(--sep);cursor:pointer}.tm-pr:last-child{border-bottom:0}
.tm-pr.hd{display:none}
.tm-pr .tm-av{width:26px;height:26px;border-radius:7px;font-size:10px}
.tm-pr>b{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tm-pr .m{font:600 12px var(--mono,monospace)}
.tm-pr .tm-pun{grid-column:1/-1}.tm-pr .c4,.tm-pr .c5,.tm-pr .c6{display:none}
.tm-pun{display:flex;gap:3px;flex-wrap:wrap}.tm-pun i{width:10px;height:16px;border-radius:3px;background:var(--good)}.tm-pun i.l{background:var(--warn)}.tm-pun i.e{background:var(--tamb2)}.tm-pun i.n{background:var(--txt)}.tm-pun i.m{background:var(--tfield);border:1px solid var(--line)}
@media(min-width:1100px){.tm-pr{grid-template-columns:28px 170px 56px minmax(0,1fr) 60px 50px 100px;padding:0 14px;min-height:40px}.tm-pr.hd{display:grid;cursor:default;min-height:32px;background:var(--tfield);font:700 9.5px var(--mono,monospace);letter-spacing:.09em;text-transform:uppercase;color:var(--dim)}.tm-pr .tm-pun{grid-column:auto}.tm-pr .c4,.tm-pr .c5,.tm-pr .c6{display:block}}
/* recognition */
.tm-wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.tm-sc{padding:13px 15px;border-left:4px solid var(--rc,var(--txt))}
.tm-sc p{font-size:13.5px;line-height:1.4;font-weight:600;overflow-wrap:anywhere}.tm-sc .f{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:11.5px;color:var(--dim)}
.tm-sc .f b{color:var(--txt)}.tm-sc .f button{margin-left:auto;background:none;border:0;padding:0;color:var(--dim);text-decoration:underline;font-size:11px}
.tm-give{padding:14px 15px;background:var(--txt);color:var(--bg);border-radius:12px;margin-bottom:12px}.tm-give h3{font-size:14px;font-weight:800;margin-bottom:9px}
.tm-give select,.tm-give textarea{width:100%;background:var(--bg);color:var(--txt);border:1px solid var(--line);border-radius:9px;padding:9px 10px;font:inherit;font-size:13px;margin-bottom:9px}
.tm-give textarea{min-height:64px;resize:vertical}.tm-give .tm-btn{border-color:var(--bg)}.tm-give small{font-size:11.5px;opacity:.75}
/* windows */
.tm-win .tm-lab{display:flex;align-items:center;gap:8px;margin:14px 0 8px}
.tm-ckg{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px}
.tm-ck{display:flex;gap:9px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 10px;font-size:12.5px;font-weight:650;text-align:left;width:100%;color:var(--txt)}
.tm-ck small{display:block;font-size:10.5px;color:var(--tamb2);font-weight:600}
.tm-ck .tm-k{width:17px;height:17px}.tm-ck.on{border-color:var(--txt)}.tm-ck.on .tm-k{background:var(--txt);border-color:var(--txt);color:var(--bg)}
.tm-ways{display:grid;gap:8px;grid-template-columns:1fr}@media(min-width:560px){.tm-ways{grid-template-columns:1fr 1fr}}
.tm-way{display:flex;gap:10px;align-items:center;background:var(--card);border:1.5px solid var(--line);border-radius:10px;padding:9px 11px;text-align:left;color:var(--txt);width:100%}
.tm-way.on{border-color:var(--txt);box-shadow:inset 0 3px 0 var(--txt)}.tm-way b{display:block;font-size:12.5px}.tm-way small{display:block;font-size:11px;color:var(--dim)}
.tm-way[disabled]{opacity:.5;cursor:default}
.tm-msg{width:100%;min-height:190px;background:var(--card);border:1.5px solid var(--txt);border-radius:10px;padding:11px 13px;font:inherit;font-size:13px;line-height:1.45;color:var(--txt);resize:vertical}
.tm-mf{display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap}.tm-mf>span{font-size:11.5px;color:var(--dim);flex:1 1 200px}
.tm-opt{display:grid;gap:6px}.tm-opt .tm-ck small{color:var(--dim)}
.tm-ed{display:grid;grid-template-columns:96px minmax(0,1fr) 30px;gap:6px;margin-bottom:6px}.tm-ed select{padding:6px;font-size:12px}
/* the employee's own cards (Home and Me) */
.tm-mine{padding:14px 16px}.tm-mine+.tm-mine{margin-top:10px}
.tm-pl li{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--sep);font-size:13px}.tm-pl li:last-child{border-bottom:0}.tm-pl li small{display:block;font-size:11px;color:var(--dim)}
.tm-pl .ok{color:var(--dim)}.tm-pl .ok .tm-k{background:var(--good);border-color:var(--good);color:var(--bg)}
`;

/* ---------- small helpers ---------- */
var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function E(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function telN(n){return String(n==null?'':n).replace(/[^0-9+*#]/g,'');}
function okUrl(u){u=String(u==null?'':u).trim();return /^https:\/\/[^\s"'<>`\\]+$/i.test(u)?u:'';}
function okMail(e){e=String(e==null?'':e).trim();return /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+$/.test(e)?e:'';}
var IC = { lock:'<rect x="4" y="9" width="12" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>', sun:'<circle cx="10" cy="10" r="3.4"/><path d="M10 2.6v1.8M10 15.6v1.8M2.6 10h1.8M15.6 10h1.8M4.8 4.8l1.3 1.3M13.9 13.9l1.3 1.3M4.8 15.2l1.3-1.3M13.9 6.1l1.3-1.3"/>', cake:'<path d="M4 16.5h12v-5A1.5 1.5 0 0014.5 10h-9A1.5 1.5 0 004 11.5z"/><path d="M4 13.6c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0M10 10V7M10 4.6v.1"/>',
  search:'<circle cx="9" cy="9" r="5.2"/><path d="M13 13l3.5 3.5"/>', doc:'<path d="M5.5 2.5h6L15 6v11.500H5.5z"/><path d="M11.5 2.5V6H15M8 10h4.5M8 13h4.5"/>',
  flag:'<path d="M5 17.5V3M5 4h9l-1.800 3L14 10H5"/>', chart:'<path d="M3.5 16.5h13M6 14V9.5M10 14V5M14 14V7.500"/>',
  star:'<path d="M10 2.8l2.200 4.5 5 .7-3.600 3.5.9 4.900L10 14.100l-4.500 2.300.9-4.900L2.800 8l5-.7z"/>', book:'<path d="M4 4.5A1.5 1.5 0 015.5 3H16v12H5.5A1.5 1.5 0 004 16.5zM4 16.5A1.5 1.5 0 005.5 18H16v-3"/>',
  plus:'<path d="M10 4.5v11M4.5 10h11"/>', mail:'<rect x="2.8" y="4.5" width="14.4" height="11" rx="2"/><path d="M3.3 6l6.700 5 6.700-5"/>', bell:'<path d="M5.5 14V9a4.500 4.500 0 019 0v5l1.300 1.500H4.200zM8.500 17.500h3"/>',
  msg:'<path d="M3.5 4.5h13v9h-7l-3.500 3v-3h-2.500z"/>', check:'<path d="M4 10.5l4 4 8-9"/>', left:'<path d="M12.5 4.5 7 10l5.500 5.500"/>',
  team:'<circle cx="7" cy="7.5" r="2.6"/><path d="M2.500 16c.5-2.600 2.200-4 4.500-4s4 1.400 4.500 4"/><circle cx="14" cy="8" r="2"/><path d="M13 12.200c2.300-.2 3.900 1.200 4.500 3.300"/>',
  x:'<path d="M5 5l10 10M15 5 5 15"/>' };
var PHONE = '<svg class="tm-ic" viewBox="0 0 24 24" style="stroke-width:1.9" aria-hidden="true"><path d="M22 16.920v3a2 2 0 0 1-2.180 2 19.790 19.790 0 0 1-8.630-3.070 19.500 19.500 0 0 1-6-6 19.790 19.790 0 0 1-3.070-8.670A2 2 0 0 1 4.110 2h3a2 2 0 0 1 2 1.720c.127.960.361 1.903.7 2.810a2 2 0 0 1-.45 2.110L8.090 9.910a16 16 0 0 0 6 6l1.270-1.270a2 2 0 0 1 2.110-.45c.907.339 1.850.573 2.810.7A2 2 0 0 1 22 16.920z"/></svg>';
function ti(n){return n==='phone'?PHONE:'<svg class="tm-ic" viewBox="0 0 20 20" aria-hidden="true">'+(IC[n]||'')+'</svg>';}
function dm(d){return (+d.slice(8))+' '+MON[+d.slice(5,7)-1];}
function dayDiff(a,b){return Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);}
function inDays(n){return n===0?'today':n===1?'tomorrow':'in '+n+' days';}
function uid(){return 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function meName(){var n='';try{n=myName();}catch(e){}return n?first(n):(LIVE?'Your manager':'Manager A');}
function isLive(){return LIVE&&atLeast('mgr');}
var TEAMV = 25;                       /* the backend version that keeps the Team area's own records */
function canStore(){return !LIVE||BEV>=TEAMV;}
var NEEDT = 'This switches on with the next backend update';
var EX = '<span class="tm-tag ex">EXAMPLE</span>';
function exTag(){return LIVE?'':EX;}

var GRP = {mgr:'Management',adm:'Management',bar:'Bar',bbk:'Bar',wai:'Floor',hst:'Floor',kit:'Kitchen',kp:'Kitchen',run:'Kitchen'};
var GKEY = {Management:'mgr',Bar:'bar',Floor:'wai',Kitchen:'kit'};
var JOBN = {mgr:'Manager',adm:'Admin',bar:'Bartender',bbk:'Barback',wai:'Waiter',hst:'Host',kit:'Kitchen',kp:'KP',run:'Runner'};
var DOCS = [['rtw','Right to work'],['con','Contract'],['p45','P45 or starter list'],['bank','Bank details'],['ni','NI number'],['tel','Phone number'],['alg','Allergens'],['fs','Food safety']];
var DOCASK = {rtw:'your passport, or a share code, so we can check your right to work',con:'your signed contract',p45:'your P45, or the starter checklist if you have no P45',bank:'your bank details',ni:'your National Insurance number',tel:'your phone number',alg:'your allergen training: the 14 and our rule',fs:'your food safety certificate'};
/* the six steps; a line is [id, who (u = we do, t = they send, l = by law), words, document keys it ticks] */
var STEPS0 = [
 {k:'offer',t:'Offer',w:'Before they say yes',it:[['o1','u','Trial shift done'],['o2','u','Job, pay and start date agreed'],['o3','u','Offer sent in writing']]},
 {k:'papers',t:'Papers',w:'Before the first shift',it:[['p1','t','Passport, or a share code'],['p2','l','We check the right to work with them present and keep a copy','rtw'],['p3','t','P45, or the HMRC starter checklist','p45'],['p4','t','Bank details and NI number','bank,ni'],['p5','t','Address, phone, emergency contact']]},
 {k:'day1',t:'Day one',w:'First shift',it:[['d1','l','Written terms given and signed','con'],['d2','u','Added to Deputy and La Cuadrilla'],['d3','u','Uniform, locker, tour of the building'],['d4','u','Fire exits and first aid'],['d5','u','Allergens: the 14 and our rule','alg']]},
 {k:'week1',t:'Week one',w:'Days 2 to 7',it:[['w1','u','Shifts beside a buddy'],['w2','u','Menu and drinks tasting'],['w3','u','Square till sign-in'],['w4','u','Mr B training, chapter 1'],['w5','u','Clocking in and out shown']]},
 {k:'month1',t:'Month one',w:'By week 4',it:[['m1','u','Check-in talk with the manager'],['m2','t','Food safety and allergen certificate','fs'],['m3','l','Pension letter (payroll sends it)'],['m4','u','Every paper on file']]},
 {k:'month3',t:'Month three',w:'Week 12',it:[['q1','u','Three-month review'],['q2','u','Confirmed in the job'],['q3','u','Goals for the next six months']]}];
var WHO = {t:'THEY SEND',u:'WE DO',l:'BY LAW'};
var STEPDUE = {month1:28,month3:84};      /* days after the start date */

/* ---------- state ---------- */
var T = {sec:'everyone',pid:null,ptab:'overview',sort:'job',ven:'',q:'',days:28,wall:'month',pay:false};
var PEOPLE2 = null, FACTS = null, FKEY = '', FBUSY = false, STORE = null, PROF = {}, ASK = null, WIRED = false;

/* ---------- the sample team: made-up people, shown only in the sample ---------- */
function sampleTeam(){
  var t=today(), back=function(n){return addDays(t,-n);}, bday=function(n,y){return (y||1994)+addDays(t,n).slice(4);};
  var L=[['Manager A','mgr','Manager','',45,1700,bday(120,1988),1],['Manager B','mgr','Manager','Cinco',45,420,bday(200,1990),1],['Supervisor A','mgr','Supervisor','',40,240,null,1],
   ['Bartender A','bar','Bartender','',40,930,bday(1,1996),1],['Bartender B','bar','Bartender','Cinco',24,29,bday(250,1999),1],['Bartender C','bar','Bartender','Cantina',24,27,null,1],['Bartender D','bar','Bartender','Cantina',16,360,bday(31,2000),0],['Barback A','bbk','Barback','',16,150,null,1],
   ['Waiter A','wai','Waiter','',32,675,null,1],['Waiter B','wai','Waiter','',32,940,bday(14,1997),0],['Waiter C','wai','Waiter','',24,88,bday(300,2001),1],['Waiter D','wai','Waiter','Cantina',24,540,null,1],['Host A','hst','Host','',24,805,bday(22,1995),1],['Waiter E','wai','Waiter','',8,300,null,0],
   ['Chef A','kit','Kitchen','',45,940,bday(330,1985),0],['Chef B','kit','Kitchen','',45,935,null,1],['Chef C','kit','Kitchen','',40,630,bday(60,1992),1],['Chef D','kit','Kitchen','',24,71,null,1],['KP A','kp','KP','',40,299,null,1],['KP B','kp','KP','',16,515,null,1],['Runner A','run','Runner','',8,117,null,1],
   ['Waiter F','','','',null,349,null,1]];
  return L.map(function(r,i){return {id:'s'+(i+1),name:r[0],dob:r[6],start:back(r[5]),mobile:r[7]?'07700 9000'+String(10+i):'',_rk:r[1],_job:r[2],_ven:r[3],_hours:r[4]};});
}
function sampleFacts(ps){
  var f={},t=today();
  ps.forEach(function(p,i){
    if(!p._rk)return;
    var n=6+(i*5)%11,marks='',late=0,early=0,last=[];
    for(var k=0;k<n;k++){var c=((i*7+k*3)%13===0)?'l':((i*5+k*4)%11===0)?'e':'g';marks+=c;if(c==='l')late++;if(c==='e')early++;}
    for(var j=0;j<5;j++){var d=addDays(t,-(1+j*2+(i%3))),c2=marks[(n-1-j+n)%n];
      last.push({d:d,s:'17:0'+(c2==='l'?'9':'0')+'',e:c2==='e'?'22:20':'23:05',h:c2==='e'?5.3:6.1,tag:c2==='l'?'LATE 19m':c2==='e'?'LEFT 40m EARLY':''});}
    f[p.name]={rk:p._rk,job:p._job,ven:p._ven||(GRP[p._rk]==='Kitchen'?'Kitchen':'Cocina'),n:n,h:Math.round(n*7.4*10)/10,late:late,early:early,noshow:0,marks:marks,last:last};
  });
  return f;
}
function emptyStore(){return {docs:{},onb:{},notes:{},goals:{},thanks:[],hours:{},dhours:{},asks:[],steps:null,folder:'',house:[]};}
function sampleStore(ps){
  var S=emptyStore(),t=today(),by='Manager A',id=function(n){var p=ps.filter(function(x){return x.name===n;})[0];return p?p.id:'';};
  ps.forEach(function(p){if(p._hours)S.hours[p.id]=p._hours;});
  var full=function(n,miss){var d={};DOCS.forEach(function(x){if(x[0]==='tel')return;if((miss||[]).indexOf(x[0])<0)d[x[0]]={s:'ok',at:addDays(t,-40),by:by};});S.docs[id(n)]=d;};
  ['Manager A','Manager B','Supervisor A','Bartender A','Waiter A','Chef A','Chef B'].forEach(function(n){full(n);});
  full('Waiter B',['fs']);full('Host A',['p45']);full('Chef C',['alg','fs']);
  S.docs[id('Waiter C')]={rtw:{s:'ok',at:addDays(t,-80),by:by,ends:addDays(t,82)},con:{s:'ok',at:addDays(t,-80),by:by},bank:{s:'ok',at:addDays(t,-80),by:by},ni:{s:'ok',at:addDays(t,-80),by:by}};
  S.docs[id('Bartender B')]={rtw:{s:'ok',at:addDays(t,-29),by:by},con:{s:'ok',at:addDays(t,-29),by:by},bank:{s:'ok',at:addDays(t,-28),by:by},ni:{s:'ok',at:addDays(t,-28),by:by},alg:{s:'ok',at:addDays(t,-29),by:by},p45:{s:'ask',at:addDays(t,-2),by:by}};
  S.docs[id('Bartender C')]={rtw:{s:'ok',at:addDays(t,-27),by:by},con:{s:'ok',at:addDays(t,-27),by:by},bank:{s:'ok',at:addDays(t,-27),by:by},ni:{s:'ok',at:addDays(t,-27),by:by},p45:{s:'ok',at:addDays(t,-27),by:by},alg:{s:'ok',at:addDays(t,-27),by:by}};
  var tick=function(n,ids){var o={on:1,done:{}};ids.split(' ').forEach(function(k){o.done[k]={at:addDays(t,-20),by:by};});S.onb[id(n)]=o;};
  tick('Bartender B','o1 o2 o3 p1 p5 d2 d3 d4 w1 w2 w3 w4 w5 m3');
  tick('Bartender C','o1 o2 o3 p1 p5 d2 d3 d4 w1 w2 w3 w5');
  S.thanks=[{id:'t1',to:id('Bartender B'),name:'Bartender B',t:'Stayed to support the bar on a full Saturday.',by:by,at:addDays(t,-3)},
    {id:'t2',to:id('Waiter A'),name:'Waiter A',t:'Four shifts this week and every table looked after.',by:by,at:addDays(t,-2)},
    {id:'t3',to:id('Chef B'),name:'Chef B',t:'Kitchen spotless at close, three nights running.',by:by,at:addDays(t,-4)},
    {id:'t4',to:id('Waiter D'),name:'Waiter D',t:'Looked after the birthday table of twelve alone.',by:by,at:addDays(t,-5)}];
  S.notes[id('Bartender B')]=[{id:'n1',t:'Month-one check-in. Wants more Cantina shifts. Agreed: two next month.',by:by,at:addDays(t,-8),kind:'talk',share:1}];
  S.goals[id('Bartender B')]=[{id:'g1',t:'Run the Cinco bar alone on a weekday',done:1},{id:'g2',t:'Close the bar without the checklist in hand',done:0},{id:'g3',t:'Mr B training: all six chapters',done:0}];
  S.house=[{id:'h1',title:'How we work',text:'Write your house rules here once. Everyone reads them on their phone.'}];
  return S;
}

/* ---------- reading ---------- */
async function loadPeople(force){
  if(!isLive()){if(!PEOPLE2)PEOPLE2=sampleTeam();return PEOPLE2;}
  var ps=await peopleLoad(force);
  PEOPLE2=ps.map(function(p){return Object.assign({},p,{id:String(p.id||p.name)});});
  return PEOPLE2;
}
function weekJobs(){     /* what this week's rota says, shown at once while the five weeks are read */
  var f={};
  Object.keys(WEEK||{}).forEach(function(d){(WEEK[d]||[]).forEach(function(s){
    if(s.open||!s.emp)return;var v=venueOf(s),k=rkOf(s.area,v);if(!k)return;
    var o=f[s.emp]||(f[s.emp]={a:{},v:{},k:{}});o.a[s.area]=(o.a[s.area]||0)+1;o.v[v]=(o.v[v]||0)+1;o.k[k]=(o.k[k]||0)+1;});});
  var out={};Object.keys(f).forEach(function(n){out[n]=jobOf(f[n]);});return out;
}
function top(o){return Object.keys(o).sort(function(a,b){return o[b]-o[a];})[0]||'';}
function jobOf(o){
  var rk=top(o.k),area=top(o.a).trim(),ven=top(o.v);
  var job=(area&&area.length<=14&&rkOf(area,ven)===rk&&!/\d/.test(area))?area.charAt(0).toUpperCase()+area.slice(1):JOBN[rk]||'';
  return {rk:rk,job:job,ven:ven};
}
function summarise(D){
  var f={},acc={};
  D.ro.forEach(function(r){if(!r.emp||/sick|absen/i.test(r.area))return;var k=rkOf(r.area,r.venue);if(!k)return;
    var o=acc[r.emp]||(acc[r.emp]={a:{},v:{},k:{}});o.a[r.area]=(o.a[r.area]||0)+1;o.v[r.venue]=(o.v[r.venue]||0)+1;o.k[k]=(o.k[k]||0)+1;});
  Object.keys(acc).forEach(function(n){f[n]=Object.assign(jobOf(acc[n]),{n:0,h:0,late:0,early:0,noshow:0,marks:'',last:[]});});
  var M=iMatch(D).rows.slice().sort(function(a,b){return a.r.s<b.r.s?-1:1;});
  M.forEach(function(o){var x=f[o.emp];if(!x)return;
    x.n++;var c=o.noshow?'n':o.moved?'m':o.late?'l':o.early?'e':'g';x.marks+=c;
    if(o.late)x.late++;if(o.early)x.early++;if(o.noshow)x.noshow++;
    if(o.t){x.h+=o.t.h||0;x.last.push({d:o.d,s:String(o.t.s).slice(11,16),e:o.t.e?String(o.t.e).slice(11,16):'',h:o.t.h,
      tag:o.late?'LATE '+Math.round(o.late)+'m':o.early?'LEFT '+Math.round(o.early)+'m EARLY':o.over?'+'+Math.round(o.over)+'m OVER':''});}});
  Object.keys(f).forEach(function(n){f[n].h=Math.round(f[n].h*10)/10;f[n].last=f[n].last.slice(-5).reverse();f[n].marks=f[n].marks.slice(-40);});
  return f;
}
async function loadFacts(days){
  days=days||T.days;var key=(isLive()?'L':'S')+days+'|'+today();
  if(FACTS&&FKEY===key)return FACTS;
  if(!isLive()){FACTS=sampleFacts(await loadPeople());FKEY=key;return FACTS;}
  var c=cacheGet('teamfacts'+days);
  if(c&&c.day===today()){FACTS=c.f;FKEY=key;return FACTS;}
  var ro=[],ts=[],to=today(),left=days+7,last=null;       /* a week more than asked, so the jobs are known for people with few shifts */
  while(left>0){var n=Math.min(31,left),from=addDays(to,-(n-1));
    var D=iParse(await api({fn:'insights',from:from,to:to}));ro=ro.concat(D.ro);ts=ts.concat(D.ts);last=D;to=addDays(from,-1);left-=n;}
  last.ro=ro;last.ts=ts;
  FACTS=summarise(last);FKEY=key;cacheSet('teamfacts'+days,{day:today(),f:FACTS});
  return FACTS;
}
async function loadStore(force){
  if(STORE&&!force)return STORE;
  if(!LIVE){STORE=sampleStore(await loadPeople());return STORE;}
  if(BEV<TEAMV){STORE=emptyStore();return STORE;}
  try{STORE=Object.assign(emptyStore(),await api({fn:'team'}));cacheSet('teamstore',STORE);}
  catch(e){STORE=Object.assign(emptyStore(),cacheGet('teamstore')||{});}
  return STORE;
}
/* one change to La Cuadrilla's own records: shown at once, then sent */
function applyOp(S,op,p){
  var at=today(),by=meName(),a;
  if(op==='doc'){a=S.docs[p.pid]||(S.docs[p.pid]={});if(!p.s)delete a[p.key];else{a[p.key]={s:p.s,at:at,by:by};if(p.ends)a[p.key].ends=p.ends;}}
  else if(op==='onb'){a=S.onb[p.pid]||(S.onb[p.pid]={on:1,done:{}});if(p.on)a.done[p.key]={at:at,by:by};else delete a.done[p.key];}
  else if(op==='onbset'){a=S.onb[p.pid]||(S.onb[p.pid]={on:1,done:{}});a.on=p.on?1:0;}
  else if(op==='note'){(S.notes[p.pid]||(S.notes[p.pid]=[])).unshift({id:p.id,t:p.t,by:by,at:at,kind:p.kind||'note',share:p.share?1:0});}
  else if(op==='notedel'){S.notes[p.pid]=(S.notes[p.pid]||[]).filter(function(n){return n.id!==p.id;});}
  else if(op==='goal'){(S.goals[p.pid]||(S.goals[p.pid]=[])).push({id:p.id,t:p.t,done:0});}
  else if(op==='goalset'){(S.goals[p.pid]||[]).forEach(function(g){if(g.id===p.id)g.done=p.done?1:0;});}
  else if(op==='goaldel'){S.goals[p.pid]=(S.goals[p.pid]||[]).filter(function(g){return g.id!==p.id;});}
  else if(op==='thank'){S.thanks.unshift({id:p.id,to:p.to,name:p.name,t:p.t,by:by,at:at});}
  else if(op==='thankdel'){S.thanks=S.thanks.filter(function(x){return x.id!==p.id;});}
  else if(op==='hours'){if(p.n==null||p.n==='')delete S.hours[p.pid];else S.hours[p.pid]=+p.n;}
  else if(op==='ask'){a=S.docs[p.pid]||(S.docs[p.pid]={});(p.keys||[]).forEach(function(k){a[k]={s:'ask',at:at,by:by};});S.asks.unshift({id:p.id,to:p.pid,keys:p.keys,at:at,by:by});}
  else if(op==='steps'){S.steps=p.steps||null;}
  else if(op==='folder'){S.folder=p.url||'';}
  else if(op==='house'){S.house=p.house||[];}
}
async function save(op,p){
  if(!canStore()){toast(NEEDT);return false;}
  var S=await loadStore();applyOp(S,op,p);paint();
  if(LIVE){try{await apiPost(Object.assign({fn:'teamsave',op:op},p));cacheSet('teamstore',S);}
    catch(e){toast("Couldn't save that: "+e.message);await loadStore(true);paint();return false;}}
  return true;
}
function steps(){return (STORE&&STORE.steps&&STORE.steps.length)?STORE.steps:STEPS0;}

/* ---------- one person, ready to draw ---------- */
function shared(p){return /\d|corrochio|^admin\b|^test\b/i.test(p.name)&&!p.dob;}
function vm(p){
  var f=(FACTS&&FACTS[p.name])||T.wj[p.name]||null;
  if(!f&&!LIVE&&p._rk)f={rk:p._rk,job:p._job,ven:p._ven};
  var days=p.start?dayDiff(p.start,today()):null,hrs=p.hours!=null?p.hours:(STORE&&STORE.dhours&&STORE.dhours[p.id]!=null?STORE.dhours[p.id]:(STORE&&STORE.hours[p.id]!=null?STORE.hours[p.id]:null));  /* Deputy's contract hours first, then our own */
  var parts=p.name.split(/\s+/).filter(Boolean);
  return {p:p,id:p.id,name:p.name,short:parts.slice(0,2).join(' '),first:fname(p.name),ini:parts.slice(0,2).map(function(w){return w[0];}).join(''),
    rk:f?f.rk:'',job:f?f.job:'',grp:f?GRP[f.rk]||'':'',ven:f?f.ven:'',f:(FACTS&&FACTS[p.name])||null,hours:hrs,days:days,
    isNew:days!=null&&days>=0&&days<42,
    tshort:days==null?'':days<0?'starts '+dm(p.start):days<42?'new':days<90?Math.round(days/7)+' wk':days<365?Math.floor(days/30.44)+' mo':Math.floor(days/365.25)+(days>=730?' yrs':' yr'),
    bd:p.dob?bdayIn(p.dob):null,bdTxt:p.dob?(+p.dob.slice(8))+' '+MON[+p.dob.slice(5,7)-1]:'',shared:shared(p)};
}
function gi(v){var i=["Management","Bar","Floor","Kitchen"].indexOf(v.grp);return i<0?9:i;}
function fname(n){var w=String(n||"").split(/\s+/).filter(Boolean);return (w.length===2&&/^[A-Z]$/.test(w[1]))?w.join(" "):(w[0]||"");}
function all(){return (PEOPLE2||[]).map(vm);}
function byId(id){var p=(PEOPLE2||[]).filter(function(x){return x.id===id;})[0];return p?vm(p):null;}
function av(v,extra){return '<span class="tm-av tm-r-'+(v.rk||'x')+'"'+(extra||'')+'>'+E(v.ini)+'</span>';}
function comingUp(vs,limit,span){
  var out=[];
  vs.forEach(function(v){
    if(v.bd!=null&&v.bd<=span)out.push({n:v.bd,v:v,t:v.first+"'s birthday",s:inDays(v.bd),k:'cake'});
    if(v.p.start&&v.days>300){var y=Math.round((v.days+span)/365.25),ann=(+v.p.start.slice(0,4)+y)+v.p.start.slice(4),d=dayDiff(today(),ann);
      if(y>=1&&d>=0&&d<=span)out.push({n:d,v:v,t:v.short,s:(y===1?'one year':y+' years')+' with us'+(d<2?' · '+inDays(d):''),k:'star'});}
  });
  out.sort(function(a,b){return a.n-b.n;});
  return out.slice(0,limit).map(function(o){var d=addDays(today(),o.n);o.dd=+d.slice(8);o.mm=MON[+d.slice(5,7)-1].toUpperCase();return o;});
}
function dbox(o){return '<span class="tm-d'+(o.n<=1?' hot':'')+'">'+E(o.dd)+'<small>'+E(o.mm)+'</small></span>';}
/* documents: what we hold for one person */
function docState(v,key){
  var r=(STORE&&STORE.docs[v.id]||{})[key]||null;
  if(key==='tel'){if(v.p.mobile)return {s:'ok',auto:1};return r&&r.s==='ask'?r:{s:'no',auto:1};}
  if(r&&r.s==='ok'&&r.ends&&dayDiff(today(),r.ends)<=60)return Object.assign({},r,{s:'ex'});
  return r||{s:''};
}
function docCount(v){var n=0;DOCS.forEach(function(d){var s=docState(v,d[0]).s;if(s==='ok'||s==='ex')n++;});return n;}
function missing(v){return DOCS.filter(function(d){var s=docState(v,d[0]).s;return s==='no'||s==='ask';}).map(function(d){return d[0];});}
/* onboarding: one person's progress */
function itemDone(v,it){
  if(it[3]){return it[3].split(',').every(function(k){var s=docState(v,k).s;return s==='ok'||s==='ex';});}
  var o=STORE&&STORE.onb[v.id];return !!(o&&o.done&&o.done[it[0]]);
}
function onbOf(v){
  var st=steps().map(function(s){var d=s.it.filter(function(it){return itemDone(v,it);}).length;return {s:s,d:d,n:s.it.length};});
  var d=0,n=0;st.forEach(function(x){d+=x.d;n+=x.n;});
  var cur=st.filter(function(x){return x.d<x.n;})[0]||null;
  return {st:st,d:d,n:n,cur:cur,idx:cur?st.indexOf(cur):st.length};
}
function joining(vs){
  return vs.filter(function(v){if(v.shared)return false;var o=STORE&&STORE.onb[v.id];
    if(o&&o.on===0)return false;if(o&&o.on===1){var x=onbOf(v);return x.d<x.n||v.days<100;}
    return v.days!=null&&v.days<=90&&v.days>=-30;}).sort(function(a,b){return (a.days||0)-(b.days||0);});
}
function weekNo(v){return v.days==null?'':v.days<0?'starts '+dm(v.p.start):'week '+(Math.floor(v.days/7)+1);}

/* ---------- drawing: the frame ---------- */
var SECS = [['The team',[['everyone','Everyone','team'],['birthdays','Birthdays','cake']]],['Joining',[['onboarding','Onboarding','flag'],['documents','Documents','doc']]],
  ['Growing',[['performance','Performance','chart'],['recognition','Recognition','star']]],['Time off',[['holiday','Holiday','sun']]],['The house',[['house','How we work','book'],['signins','Sign-ins','lock']]]];
function side(vs){
  var cnt={everyone:vs.filter(function(v){return !v.shared;}).length,birthdays:vs.filter(function(v){return v.bd!=null&&v.bd<=30;}).length,onboarding:joining(vs).length,holiday:window.OWN?OWN.needCount():0,signins:window.SIGN&&SIGN.show()?SIGN.count():0};
  var on=T.sec==='person'?'everyone':T.sec;
  return '<aside class="tm-side">'+SECS.map(function(g){return '<h4>'+g[0]+'</h4>'+g[1].filter(function(s){return s[0]!=='signins'||(window.SIGN&&SIGN.show());}).map(function(s){
    return '<button class="tm-si'+(s[0]===on?' on':'')+'" data-a="sec" data-v="'+s[0]+'">'+ti(s[2])+s[1]+(cnt[s[0]]?'<em>'+cnt[s[0]]+'</em>':'')+'</button>';}).join('');}).join('')+
    '<div class="tm-ft"><b>Who sees what.</b> Managers see all of this. Each person sees their own checklist and their own thank-yous. Recognition is for everyone.</div></aside>';
}
function waitNote(what){
  if(canStore())return '';
  return '<div class="tm-wait"><b>Not switched on yet.</b> '+what+' are La Cuadrilla\'s own records. They start to save with the next backend update, so for now this page shows what Deputy already tells us and nothing can be ticked.</div>';
}

/* ---------- Everyone ---------- */
function tile(v){
  var fl=(v.isNew?'<span class="tm-tag new">NEW</span>':'')+(v.bd!=null&&v.bd<=30?'<span class="tm-tag red">'+ti('cake')+v.bdTxt+'</span>':'')+
    (v.ven&&(v.ven==='Cantina'||v.ven==='Cinco')?'<span class="tm-tag dim">'+v.ven.toUpperCase()+'</span>':'');
  var sub=v.shared?'a shared sign-in, not a person':[E(v.job||''),v.hours!=null?'<i>'+E(v.hours)+'h</i>':'',v.tshort==='new'?'':v.tshort].filter(Boolean).join(' · ')||'no shifts lately';
  var call=v.shared?'':v.p.mobile?'<a class="tm-cb" href="tel:'+telN(v.p.mobile)+'" aria-label="Call '+E(v.first)+'" title="Call '+E(v.first)+'">'+ti('phone')+'</a>'
    :'<button class="tm-cb no" data-a="ask" data-id="'+E(v.id)+'" data-k="tel" aria-label="No number yet, ask '+E(v.first)+'" title="No number in Deputy. Tap to ask.">'+ti('plus')+'</button>';
  return '<div class="tm-pt tm-r-'+(v.rk||'x')+'" data-a="person" data-id="'+E(v.id)+'" data-q="'+E((v.name+' '+v.job+' '+v.ven).toLowerCase())+'" data-ven="'+E(v.ven)+'">'+av(v)+
    '<div class="n"><b>'+E(v.short)+'</b><span>'+sub+'</span>'+(fl?'<span class="fl">'+fl+'</span>':'')+'</div>'+call+'</div>';
}
function secEveryone(vs){
  var real=vs.filter(function(v){return !v.shared;}),nMob=real.filter(function(v){return !v.p.mobile;}).length,nBd=real.filter(function(v){return !v.p.dob;}).length,nSh=vs.length-real.length;
  var cu=comingUp(real,5,45),jn=joining(vs),hasH=vs.some(function(v){return v.hours!=null;});
  var order=function(a,b){return ((b.hours||0)-(a.hours||0))||a.name.localeCompare(b.name);};
  var body;
  if(T.sort==='job'){
    var col=function(g){var ps=vs.filter(function(v){return v.grp===g;}).sort(order);
      return '<div class="tm-kcol tm-r-'+GKEY[g]+'"><div class="tm-kh"><i></i>'+g+'<b>'+ps.length+'</b></div>'+(ps.map(tile).join('')||'<div class="tm-pt" style="cursor:default"><div class="n"><span>Nobody on the rota in this job.</span></div></div>')+'</div>';};
    var none=vs.filter(function(v){return !v.grp;}).sort(function(a,b){return (a.shared-b.shared)||a.name.localeCompare(b.name);});
    var rail='<div class="tm-rail"><div class="tm-card tm-bx"><h3>'+ti('cake')+'Coming up</h3>'+(cu.length?'<ul class="tm-ul">'+cu.map(function(o){return '<li>'+dbox(o)+'<span><b>'+E(o.t)+'</b><small>'+E(o.s)+'</small></span></li>';}).join('')+'</ul>':'<p class="tm-empty">No birthdays or work anniversaries in the next six weeks.</p>')+'</div>'+
      '<div class="tm-card tm-bx"><h3>Joining</h3>'+(jn.length?'<ul class="tm-ul">'+jn.slice(0,5).map(function(v){var o=onbOf(v);return '<li data-a="person" data-id="'+E(v.id)+'" data-tab="onboarding" style="cursor:pointer">'+av(v)+'<span><b>'+E(v.short)+'</b><small>'+weekNo(v)+(o.d===0?' · nothing ticked yet':o.cur?' · '+E(String(o.cur.s.t).toLowerCase()):' · all done')+'</small></span></li>';}).join('')+'</ul>':'<p class="tm-empty">Nobody started in the last three months.</p>')+'</div>'+
      '<div class="tm-card tm-bx"><h3>Worth fixing in Deputy</h3><ul class="tm-fixl"><li><b>'+nMob+'</b>have no phone number</li><li><b>'+nBd+'</b>have no birthday</li>'+(nSh?'<li><b>'+nSh+'</b>'+(nSh>1?'sign-ins are not people':'sign-in is not a person')+'</li>':'')+'</ul></div></div>';
    body='<div class="tm-kan"><div>'+col('Management')+(none.length?'<div class="tm-kcol tm-r-x none"><div class="tm-kh"><i></i>'+(FACTS||!LIVE?'Not working lately':'Not on this week\'s rota')+'<b>'+none.length+'</b></div>'+none.map(tile).join('')+'</div>':'')+'</div><div>'+col('Bar')+'</div><div>'+col('Floor')+'</div><div>'+col('Kitchen')+'</div>'+rail+'</div>';
  }else{
    var ps=vs.slice().sort(T.sort==='az'?function(a,b){return a.name.localeCompare(b.name);}:function(a,b){return (a.days==null?9e9:a.days)-(b.days==null?9e9:b.days);});
    body='<div class="tm-card tm-flat" style="padding:0 10px">'+ps.map(tile).join('')+'</div>';
  }
  var nx=cu[0];
  return '<div class="tm-ph"><h1>Everyone</h1><span class="tm-sub">'+real.length+(LIVE?' in Deputy':' people')+' · '+(T.sort==='job'?'by job':T.sort==='az'?'A to Z':'newest first')+(LIVE&&!FACTS?' · reading five weeks of rota…':'')+'</span>'+
    '<label class="tm-find">'+ti('search')+'<input id="tm-q" type="search" placeholder="Find a person" value="'+E(T.q)+'" autocomplete="off"></label><button class="tm-btn k" data-a="starter">'+ti('plus')+'New starter</button></div>'+
    (nx?'<div class="tm-card tm-next">'+dbox(nx)+'<div><b>'+E(nx.t)+'</b><span>'+E(nx.s)+(cu[1]?' · then '+E(cu[1].t)+' on '+E(cu[1].dd)+' '+E(String(cu[1].mm).charAt(0)+String(cu[1].mm).slice(1).toLowerCase()):'')+'</span></div></div>':'')+
    '<div class="tm-chips" style="margin-bottom:12px">'+[['job','By job'],['az','A to Z'],['new','Newest first']].map(function(s){return '<button class="tm-ch'+(T.sort===s[0]?' on':'')+'" data-a="sort" data-v="'+s[0]+'">'+s[1]+'</button>';}).join('')+
    VENUES.map(function(x,i){return '<button class="tm-ch'+(i?'':' gap')+(T.ven===x[0]?' on':'')+'" data-a="ven" data-v="'+E(x[0])+'">'+E(x[0])+'</button>';}).join('')+
    '<span class="tm-leg d"><span class="tm-cb">'+ti('phone')+'</span>tap to call<span class="tm-cb no">'+ti('plus')+'</span>no number yet'+(hasH&&!LIVE?EX+'contract hours':'')+'</span></div>'+body+
    (!hasH&&LIVE?'<p class="tm-src">Contract hours are not shown yet: '+(canStore()?'set them on each person\'s page.':'they arrive with the next backend update, read from Deputy where it holds them and set here where it does not.')+'</p>':'');
}
function filterTiles(){
  var q=T.q.trim().toLowerCase(),root=document.getElementById('tm2');if(!root)return;
  root.querySelectorAll('.tm-pt[data-q]').forEach(function(el){el.hidden=!!((q&&el.dataset.q.indexOf(q)<0)||(T.ven&&el.dataset.ven!==T.ven));});
}

/* ---------- Birthdays ---------- */
function secBirthdays(vs){
  var real=vs.filter(function(v){return !v.shared;}),cu=comingUp(real,5,120).filter(function(o){return o.k==='cake';}),anns=comingUp(real,8,120).filter(function(o){return o.k==='star';});
  var mNow=+today().slice(5,7)-1,nextId=cu[0]?cu[0].v.id:'';
  var months=[];for(var i=0;i<12;i++){var m=(mNow+i)%12;months.push(m);}
  var grid=months.map(function(m,i){var ps=real.filter(function(v){return v.p.dob&&+v.p.dob.slice(5,7)-1===m;}).sort(function(a,b){return +a.p.dob.slice(8)-+b.p.dob.slice(8);});
    return '<div class="tm-card tm-mo'+(i===0?' now':'')+'"><h3>'+MONL[m]+(ps.length?'<b>'+ps.length+'</b>':'')+'</h3>'+(ps.length?'<ul>'+ps.map(function(v){return '<li class="'+(v.id===nextId?'nx':'')+'" data-a="person" data-id="'+E(v.id)+'" style="cursor:pointer"><i>'+(+v.p.dob.slice(8))+'</i>'+E(v.short)+'</li>';}).join('')+'</ul>':'<p class="none">Nobody.</p>')+'</div>';}).join('');
  var no=real.filter(function(v){return !v.p.dob;});
  return '<div class="tm-ph"><h1>Birthdays</h1><span class="tm-sub">The year ahead, from this month on. Days and months only: nobody\'s age is shown.</span></div>'+
    (cu.length?'<div class="tm-up">'+cu.map(function(o){return '<div class="tm-card tm-upc'+(o.n<=1?' hot':'')+'">'+dbox(o)+'<div><b>'+E(o.t)+'</b><span>'+E(o.s)+'</span></div></div>';}).join('')+'</div>':'')+
    '<div class="tm-g2"><div><div class="tm-year">'+grid+'</div></div><div>'+
    '<div class="tm-card tm-bx" style="margin-bottom:12px"><h3>'+ti('star')+'Work anniversaries</h3>'+(anns.length?'<ul class="tm-ul">'+anns.map(function(o){return '<li>'+dbox(o)+'<span><b>'+E(o.t)+'</b><small>'+E(o.s)+'</small></span></li>';}).join('')+'</ul>':'<p class="tm-empty">None in the next four months.</p>')+'<p class="tm-src">Worked out from the start date Deputy holds.</p></div>'+
    '<div class="tm-card tm-bx"><h3>No birthday in Deputy<span class="tm-tag dim">'+no.length+'</span></h3>'+(no.length?'<p class="tm-empty">'+no.map(function(v){return E(v.short);}).join(', ')+'.</p><p class="tm-src">Add the date in Deputy and it shows here the next time the team is read.</p>':'<p class="tm-empty">Everyone has one.</p>')+'</div></div></div>';
}

/* ---------- Onboarding ---------- */
function secOnboarding(vs){
  var jn=joining(vs),S=steps();
  var road='<div class="tm-road">'+S.map(function(s,i){return '<div class="tm-st"><div class="hd"><span class="no">'+(i+1)+'</span></div><div class="tm-card cd"><h3>'+E(s.t)+'</h3><p class="wh">'+E(s.w)+'</p><ul>'+s.it.map(function(x){return '<li><span class="tm-who '+E(x[1])+'">'+E(WHO[x[1]]||'')+'</span>'+E(x[2])+'</li>';}).join('')+'</ul></div></div>';}).join('')+'</div>';
  var rows=jn.map(function(v){var o=onbOf(v);
    return '<div class="tm-jr tm-r-'+(v.rk||'x')+'">'+av(v)+'<div class="n"><b>'+E(v.name)+'</b><span>'+E([v.job,v.p.start?'started '+dm(v.p.start):'',weekNo(v)].filter(Boolean).join(' · '))+'</span></div>'+
      '<div class="pgs">'+o.st.map(function(x){var due=STEPDUE[x.s.k]&&v.p.start?addDays(v.p.start,STEPDUE[x.s.k]):'',over=due&&due<today()&&x.d<x.n;
        return '<span class="tm-pg '+(x.d>=x.n?'d':x.d?'p':over?'late':'')+'" title="'+E(x.s.t)+'">'+(x.d||!due||over?x.d+'/'+x.n:dm(due))+'</span>';}).join('')+'</div>'+
      '<button class="tm-btn sm" data-a="person" data-id="'+E(v.id)+'" data-tab="onboarding" style="justify-self:end">Open checklist</button></div>';}).join('');
  return '<div class="tm-ph"><h1>Onboarding</h1><span class="tm-sub">The same six steps for everyone who joins.</span><button class="tm-btn" data-a="steps">Edit the steps</button><button class="tm-btn k" data-a="starter">'+ti('plus')+'New starter</button></div>'+
    waitNote('The ticks')+road+
    '<div class="tm-ph" style="margin-bottom:8px"><h1 style="font-size:16px">Joining now</h1><span class="tm-sub">Everyone who started in the last three months, newest first.'+(LIVE?'':' '+EX)+'</span><span class="tm-leg"><span class="tm-pg d" style="padding:0 8px">done</span><span class="tm-pg p" style="padding:0 8px">in progress</span><span class="tm-pg" style="padding:0 8px">to come</span></span></div>'+
    (rows?'<div class="tm-card tm-jn"><div class="tm-jr hd"><span></span><span>Person</span><div class="pgs">'+S.map(function(s){return '<span>'+E(s.t)+'</span>';}).join('')+'</div><span></span></div>'+rows+'</div>':'<div class="tm-card tm-bx"><p class="tm-empty">Nobody started in the last three months. Press New starter to open a checklist for someone.</p></div>')+
    '<div class="tm-law"><div class="tm-card tm-info"><h3><span class="tm-who l">BY LAW</span>Right to work</h3><p>Checked before the first shift, with the person present or by share code. Copy kept, date written down.</p></div>'+
    '<div class="tm-card tm-info"><h3><span class="tm-who l">BY LAW</span>Written terms</h3><p>The main terms of the job in writing, given on or before day one. Worth a check with whoever writes your contracts.</p></div>'+
    '<div class="tm-card tm-info"><h3><span class="tm-who l">BY LAW</span>Pay and pension</h3><p>Payroll registers the person with HMRC by the first payday and sends the pension letter. The app only reminds.</p></div></div>';
}

/* ---------- Documents ---------- */
function cell(v,key){
  var st=docState(v,key),id=' data-id="'+E(v.id)+'" data-k="'+key+'"';
  if(st.s==='ok')return key==='tel'?'<span class="tm-dc ok ro" title="Deputy holds a number">'+ti('check')+'</span>':'<button class="tm-dc ok" data-a="cell"'+id+' title="On file since '+dm(st.at)+(st.by?', ticked by '+E(st.by):'')+'">'+ti('check')+'</button>';
  if(st.s==='ex')return '<button class="tm-dc ex" data-a="cell"'+id+' title="Needs a new check before this date">ENDS '+dm(st.ends).toUpperCase()+'</button>';
  if(st.s==='ask')return '<button class="tm-dc ask" data-a="ask"'+id+' title="Asked on '+dm(st.at)+'. Tap to ask again.">ASKED '+dm(st.at).toUpperCase()+'</button>';
  if(st.s==='no')return '<button class="tm-dc no" data-a="ask"'+id+' title="Missing. Tap to ask for it.">ASK</button>';
  return '<button class="tm-dc na" data-a="cell"'+id+' title="Not recorded yet">·</button>';
}
function secDocuments(vs){
  var real=vs.filter(function(v){return !v.shared;}).sort(function(a,b){return (gi(a)-gi(b))||a.name.localeCompare(b.name);});
  var done=real.filter(function(v){return docCount(v)===DOCS.length;}).length,nMob=real.filter(function(v){return !v.p.mobile;}).length;
  var ends=[];real.forEach(function(v){var r=(STORE&&STORE.docs[v.id]||{}).rtw;if(r&&r.ends)ends.push(r.ends);});ends.sort();
  var miss=real.filter(function(v){return missing(v).length;}).length;
  return '<div class="tm-ph"><h1>Documents</h1><span class="tm-sub">What we hold for each person, and what is still missing. Tap a square to record it.</span><button class="tm-btn" data-a="remind"'+(miss?'':' disabled')+'>'+ti('bell')+'Ask for what is missing</button></div>'+
    waitNote('The ticks')+
    '<div class="tm-g2"><div><div class="tm-tl"><div class="tm-card"><span class="tm-lab">Complete files</span><b>'+done+'</b><span>of '+real.length+' people</span></div>'+
    '<div class="tm-card" style="box-shadow:inset 0 3px 0 var(--warn)"><span class="tm-lab">Phone number missing</span><b style="color:var(--warn)">'+nMob+'</b><span>'+(LIVE?'read from Deputy':'in this sample')+'</span></div>'+
    '<div class="tm-card" style="box-shadow:inset 0 3px 0 var(--tamb2)"><span class="tm-lab">Right to work with an end date</span><b style="color:var(--tamb2)">'+(ends.length||'–')+'</b><span>'+(ends.length?'next one ends '+dm(ends[0]):'the page warns 60 days before one ends')+'</span></div></div>'+
    '<div class="tm-card tm-mxw"><div class="tm-mr hd"><span></span><span>Person</span>'+DOCS.map(function(d){return '<span>'+d[1]+'</span>';}).join('')+'</div>'+
    real.map(function(v){return '<div class="tm-mr tm-r-'+(v.rk||'x')+'">'+av(v)+'<b data-a="person" data-id="'+E(v.id)+'" data-tab="documents">'+E(v.short)+'</b>'+DOCS.map(function(d){return cell(v,d[0]);}).join('')+'</div>';}).join('')+'</div>'+
    '<div class="tm-card tm-dl">'+real.map(function(v){var n=docCount(v),ms=DOCS.filter(function(d){var x=docState(v,d[0]).s;return x==='no'||x==='ask'||x==='ex';});
      return '<div class="tm-dr tm-r-'+(v.rk||'x')+'" data-a="person" data-id="'+E(v.id)+'" data-tab="documents">'+av(v)+'<b>'+E(v.short)+'</b><span class="m'+(n===DOCS.length?' full':'')+'">'+n+' / '+DOCS.length+'</span>'+(ms.length?'<span class="ms">'+ms.map(function(d){var x=docState(v,d[0]);return '<span class="tm-dc '+x.s+'">'+(x.s==='ex'?'ENDS '+dm(x.ends).toUpperCase()+' · ':x.s==='ask'?'ASKED · ':'')+d[1].toUpperCase()+'</span>';}).join('')+'</span>':'')+'</div>';}).join('')+'</div>'+
    (LIVE?'':'<p class="tm-src">'+EX+' The ticks on this page are made up, to show the idea.</p>')+'</div>'+
    '<div><div class="tm-card tm-info k"><h3>Where the scans live</h3><p>La Cuadrilla keeps the tick, the date and who checked. It does not keep the scan itself: a passport copy belongs in one locked folder that only managers open.</p>'+
      (STORE&&okUrl(STORE.folder)?'<p><a class="tm-btn sm" href="'+E(okUrl(STORE.folder))+'" target="_blank" rel="noopener">Open the folder ↗</a> <button class="tm-btn sm" data-a="folder">Change</button></p>':'<p><button class="tm-btn sm" data-a="folder">Add the link to the folder</button></p>')+'</div>'+
    '<div class="tm-card tm-info"><h3>What the law asks (gov.uk)</h3><p><b>Before the first shift:</b> check the right to work with the person present, or with their share code.</p><p><b>Keep the copy</b> while they work here and for 2 years after they leave. Write down the date of the check.</p><p><b>If it has an end date,</b> check again before it runs out.</p></div>'+
    '<div class="tm-card tm-info tm-key"><h3>Reading the grid</h3><p><span class="tm-dc ok">'+ti('check')+'</span>on file</p><p><span class="tm-dc no">ASK</span>missing, tap to ask for it</p><p><span class="tm-dc ask">ASKED</span>asked, not here yet</p><p><span class="tm-dc ex">ENDS</span>needs a new check</p><p><span class="tm-dc na">·</span>not recorded yet</p></div></div></div>';
}

/* ---------- Performance ---------- */
function lastTalk(v){var n=(STORE&&STORE.notes[v.id]||[]).filter(function(x){return x.kind==='talk';})[0];return n?dm(n.at):'not yet';}
function punch(m){return '<span class="tm-pun">'+String(m||'').split('').map(function(c){return '<i class="'+(c==='g'?'':c)+'"></i>';}).join('')+'</span>';}
function reviews(vs){
  return vs.filter(function(v){return !v.shared&&v.p.start&&v.days>=0;}).map(function(v){var d=new Date(v.p.start+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+3);var due=d.toISOString().slice(0,10);
    var done=STORE&&STORE.onb[v.id]&&STORE.onb[v.id].done&&STORE.onb[v.id].done.q1;return {v:v,due:due,n:dayDiff(today(),due),done:!!done};})
    .filter(function(x){return !x.done&&x.n<=75&&x.n>=-45;}).sort(function(a,b){return a.n-b.n;});
}
function secPerformance(vs){
  var rows=vs.filter(function(v){return v.f&&v.f.n;}).sort(function(a,b){return (gi(a)-gi(b))||b.f.n-a.f.n;});
  var rv=reviews(vs);
  var table=FBUSY&&!FACTS?'<div class="tm-card tm-bx"><p class="tm-empty">Reading '+(T.days>40?'three months':'four weeks')+' of rota and timesheets…</p></div>'
    :rows.length?'<div class="tm-card" style="overflow:hidden"><div class="tm-pr hd"><span></span><span>Person</span><span>Shifts</span><span>Each clock-in, oldest first</span><span class="c4">Hours</span><span class="c5">Late</span><span class="c6">Last talk</span></div>'+
      rows.map(function(v){return '<div class="tm-pr tm-r-'+(v.rk||'x')+'" data-a="person" data-id="'+E(v.id)+'" data-tab="performance">'+av(v)+'<b>'+E(v.short)+'</b><span class="m">'+v.f.n+'</span>'+punch(v.f.marks)+
        '<span class="m c4">'+v.f.h+'</span><span class="m c5" style="color:'+(v.f.late?'var(--warn)':'var(--dim)')+'">'+(v.f.late||'–')+'</span><span class="c6" style="font-size:11.5px;color:var(--dim);white-space:nowrap">'+lastTalk(v)+'</span></div>';}).join('')+'</div>'
    :'<div class="tm-card tm-bx"><p class="tm-empty">No shifts with a timesheet in this period.</p></div>';
  return '<div class="tm-ph"><h1>Performance</h1><span class="tm-sub">Facts from the clock and the rota, beside your own talks and goals. Managers only.</span><div class="tm-chips">'+[[28,'Last 4 weeks'],[91,'3 months']].map(function(r){return '<button class="tm-ch'+(T.days===r[0]?' on':'')+'" data-a="days" data-v="'+r[0]+'">'+r[1]+'</button>';}).join('')+'</div></div>'+
    '<div class="tm-g2"><div>'+table+
    '<p class="tm-leg" style="margin:10px 0 0">'+(LIVE?'<span>Late and early are counted after '+ITOL+' minutes, the same rule as Insights.</span>':EX+'<span>Made-up people and figures, to show the idea.</span>')+
    '<span class="tm-pun" style="margin-left:auto"><i></i></span>on time<span class="tm-pun"><i class="l"></i></span>late<span class="tm-pun"><i class="e"></i></span>left early<span class="tm-pun"><i class="n"></i></span>no timesheet</p></div>'+
    '<div><div class="tm-card tm-bx" style="margin-bottom:12px"><h3>Three-month reviews coming up</h3>'+(rv.length?'<ul class="tm-ul">'+rv.slice(0,7).map(function(x){return '<li data-a="person" data-id="'+E(x.v.id)+'" data-tab="performance" style="cursor:pointer"><span class="tm-d'+(x.n<0?' hot':'')+'">'+(+x.due.slice(8))+'<small>'+MON[+x.due.slice(5,7)-1].toUpperCase()+'</small></span><span><b>'+E(x.v.short)+'</b><small>started '+dm(x.v.p.start)+' · '+(x.n<0?'was due '+(-x.n)+' days ago':'three months '+inDays(x.n))+'</small></span></li>';}).join('')+'</ul>':'<p class="tm-empty">None in the next ten weeks.</p>')+
      '<p class="tm-src">Three months after the start date Deputy holds. Ticking "Three-month review" on the person\'s checklist takes them off this list.</p></div>'+
    '<div class="tm-card tm-info"><h3>What stays private</h3><p>Notes and these figures are for managers. A person sees their own goals, and only the talk notes you choose to share.</p></div></div></div>';
}

/* ---------- Recognition ---------- */
function secRecognition(vs){
  var real=vs.filter(function(v){return !v.shared;}),ym=today().slice(0,7),th=(STORE?STORE.thanks:[]).filter(function(x){return T.wall==='all'||String(x.at).slice(0,7)===ym;});
  var cu=comingUp(real,7,60);
  var cards=th.map(function(x){var v=byId(x.to)||{rk:'',ini:(x.name||'?').slice(0,2),short:x.name,job:''};
    return '<div class="tm-card tm-sc tm-r-'+(v.rk||'x')+'"><div style="display:flex;gap:10px;align-items:center;margin-bottom:9px">'+av(v)+'<div><b style="font-size:14px">'+E(v.short||x.name)+'</b><div style="font-size:11.5px;color:var(--dim)">'+E(v.job||'')+'</div></div><span style="margin-left:auto;color:#C9A227">'+ti('star')+'</span></div><p>'+E(x.t)+'</p><div class="f">from <b>'+E(x.by)+'</b> · '+dm(x.at)+'<button data-a="thankdel" data-id="'+E(x.id)+'">Remove</button></div></div>';}).join('');
  return '<div class="tm-ph"><h1>Recognition</h1><span class="tm-sub">Thank-yous and milestones. The whole team sees them on their Home page.</span><div class="tm-chips">'+[['month','This month'],['all','All']].map(function(r){return '<button class="tm-ch'+(T.wall===r[0]?' on':'')+'" data-a="wall" data-v="'+r[0]+'">'+r[1]+'</button>';}).join('')+'</div></div>'+waitNote('Thank-yous')+
    '<div class="tm-g2"><div>'+(LIVE?'':'<p class="tm-leg" style="margin-bottom:10px">'+EX+'<span>These thank-yous are examples, to show the idea.</span></p>')+
    (cards?'<div class="tm-wall">'+cards+'</div>':'<div class="tm-card tm-bx"><p class="tm-empty">No thank-yous '+(T.wall==='all'?'yet':'this month')+'. The first one takes ten seconds: pick a person and write one line.</p></div>')+'</div>'+
    '<div><div class="tm-give"><h3>Say thank you</h3><select id="tm-tk-to"><option value="">Pick a person</option>'+real.slice().sort(function(a,b){return a.name.localeCompare(b.name);}).map(function(v){return '<option value="'+E(v.id)+'">'+E(v.name)+'</option>';}).join('')+'</select>'+
      '<textarea id="tm-tk-t" maxlength="240" placeholder="What did they do? One line is enough."></textarea><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="tm-btn" data-a="thank">Send</button><small>Goes to their phone and to the team\'s Home page.</small></div></div>'+
    '<div class="tm-card tm-bx"><h3>Coming up</h3>'+(cu.length?'<ul class="tm-ul">'+cu.map(function(o){return '<li>'+dbox(o)+'<span><b>'+E(o.t)+'</b><small>'+E(o.s)+'</small></span><span style="flex:none;color:'+(o.k==='cake'?'var(--warn)':'#C9A227')+'">'+ti(o.k)+'</span></li>';}).join('')+'</ul>':'<p class="tm-empty">Nothing in the next two months.</p>')+'<p class="tm-src">Birthdays and start dates as Deputy holds them.</p></div></div></div>';
}

/* ---------- How we work ---------- */
function secHouse(){
  var hs=(STORE&&STORE.house)||[];
  return '<div class="tm-ph"><h1>How we work</h1><span class="tm-sub">The house rules, written once. Everyone reads them on their phone.</span><button class="tm-btn k" data-a="houseadd">'+ti('plus')+'Add a page</button></div>'+waitNote('These pages')+
    (hs.length?'<div class="tm-wall">'+hs.map(function(h){return '<div class="tm-card tm-bx"><h3>'+E(h.title)+'<button class="tm-btn sm" data-a="houseedit" data-id="'+E(h.id)+'">Edit</button></h3><p style="font-size:13px;line-height:1.5;white-space:pre-wrap">'+E(h.text)+'</p></div>';}).join('')+'</div>'
      :'<div class="tm-card tm-bx"><p class="tm-empty">Nothing written yet. A good first page: the rota rules (five shifts at most, Monday off, twelve hours of rest), who to call when you are ill, and what to wear.</p></div>');
}

/* ---------- one person's page ---------- */
function sampleProfile(v){
  return {name:v.name,dob:v.p.dob,start:v.p.start,mobile:v.p.mobile,email:'example@example.com',address:'An example address, London',emergency:{name:'Example contact',phone:'07700 900099'},
    pay:[{title:v.job||'Base',hourly:12.71,annual:null,since:v.p.start}],leave:{'Holiday':28},recent:[4,3,2,1].map(function(w,i){return {mon:addDays(monday(today()),-7*w),hours:[24,31.5,28,35][i]};})};
}
async function loadProfile(v){
  if(PROF[v.id])return PROF[v.id];
  if(!isLive()){PROF[v.id]=sampleProfile(v);return PROF[v.id];}
  PROF[v.id]=await api({fn:'profile',id:v.p.id});
  return PROF[v.id];
}
function money(n){return '£'+Number(n).toLocaleString('en-GB',{maximumFractionDigits:2});}
function telA(n){return n?'<a href="tel:'+telN(n)+'">'+E(n)+'</a>':'<span style="color:var(--faint);font-weight:500">none in Deputy</span>';}
function contractHours(v,d){
  var ag=d&&d.agreements?d.agreements.filter(function(a){return a.active&&a.hoursWeek;})[0]:null;
  if(ag)return {n:ag.hoursWeek,src:'Deputy'};
  if(v.hours!=null)return {n:v.hours,src:'La Cuadrilla'};
  return null;
}
function pOverview(v,d){
  var ch=contractHours(v,d),o=onbOf(v),dc=docCount(v),wk=weekOf(v.name),th=(STORE?STORE.thanks:[]).filter(function(x){return x.to===v.id;}),notes=(STORE&&STORE.notes[v.id])||[];
  var about='<div class="tm-card tm-bx"><h3>About</h3><div class="tm-kv"><span>Started</span><b>'+(v.p.start?stDate(v.p.start)+' '+E(v.p.start.slice(0,4)):'not in Deputy')+'</b><span>Birthday</span><b>'+(v.p.dob?(+v.p.dob.slice(8))+' '+MONL[+v.p.dob.slice(5,7)-1]:'not in Deputy')+'</b>'+
    '<span>Phone</span><b>'+telA(d?d.mobile:v.p.mobile)+'</b><span>Email</span><b>'+(d?(d.email?(okMail(d.email)?'<a href="mailto:'+E(okMail(d.email))+'">'+E(d.email)+'</a>':E(d.email)):'<span style="color:var(--faint);font-weight:500">none in Deputy</span>'):'…')+'</b>'+
    '<span>Address</span><b>'+(d?E(d.address||'none in Deputy'):'…')+'</b><span>Emergency contact</span><b>'+(d?(d.emergency?E(d.emergency.name||'On file')+(d.emergency.phone?' · '+telA(d.emergency.phone):''):'none in Deputy'):'…')+'</b>'+
    '<span>Contract</span><b>'+(ch?ch.n+' h a week'+(LIVE?'':' '+EX):'<span style="color:var(--faint);font-weight:500">hours not set</span>')+(ch&&ch.src==='Deputy'?'':' <button data-a="hours" data-id="'+E(v.id)+'">'+(ch?'Change':'Set')+'</button>')+'</b>'+
    '<span>Pay</span><b>'+(d&&d.pay&&d.pay.length?(T.pay?d.pay.map(function(p){return E(p.title||'Base')+': '+(p.annual?money(p.annual)+' a year':p.hourly?money(p.hourly)+' an hour':'–');}).join('<br>')+' <button data-a="pay">Hide</button>':'managers only · <button data-a="pay">Show</button>'):d?'none in Deputy':'…')+'</b></div>'+
    '<p class="tm-src">'+(LIVE?'Read from Deputy. To change a detail, change it in Deputy.':'Made-up details, to show the page.')+(ch&&ch.src==='La Cuadrilla'?' The contract hours are kept in La Cuadrilla.':'')+'</p></div>';
  var week='<div class="tm-card tm-bx"><h3>This week</h3><div class="tm-kv"><span>On the rota</span><b>'+(wk.n?wk.n+' shift'+(wk.n>1?'s':'')+' · '+fH(wk.h)+' h':'not on the rota')+'</b><span>Next shift</span><b>'+(wk.next?stDate(wk.next.date)+' '+fmtT(wk.next.start)+' · '+E(wk.next.area||''):'–')+'</b></div></div>';
  var last=v.f&&v.f.last&&v.f.last.length?v.f.last.map(function(s){return '<div class="tm-sh"><b>'+stDate(s.d)+'</b><span>'+s.s+' – '+(s.e||'still on')+(s.h!=null?' · '+fH(+s.h)+' h':'')+'</span>'+(s.tag?'<span class="tm-tag '+(/LATE/.test(s.tag)?'red':/EARLY/.test(s.tag)?'amb':'dim')+'">'+s.tag+'</span>':'')+'</div>';}).join(''):'<p class="tm-empty">'+(FACTS||!LIVE?'No timesheets in the last five weeks.':'Reading the timesheets…')+'</p>';
  var nts=notes.slice(0,2).map(noteHtml.bind(null,v)).join('');
  return '<div class="tm-g3"><div>'+about+week+'</div><div><div class="tm-card tm-bx"><h3>Last five shifts, from Times'+exTag()+'</h3>'+last+'<p class="tm-src">The same sheets you approve on the Times page.</p></div>'+
    '<div class="tm-card tm-bx"><h3>Notes from managers'+exTag()+'</h3>'+(nts||'<p class="tm-empty" style="margin-bottom:10px">Your own words go here, for example after a check-in talk. Only managers see them.</p>')+'<button class="tm-btn sm" data-a="noteadd" data-id="'+E(v.id)+'">'+ti('plus')+'Add a note</button></div></div>'+
    '<div><div class="tm-card tm-bx"><h3>Onboarding'+exTag()+'</h3><div class="tm-mini"><span>'+(o.cur?'Step '+(o.idx+1)+' of '+o.st.length+' · '+E(o.cur.s.t):'All six steps done')+'</span><b>'+o.d+' / '+o.n+'</b></div><div class="tm-bar"><i style="width:'+Math.round(o.d/Math.max(1,o.n)*100)+'%"></i></div>'+
      (o.cur?'<ul class="tm-todo" style="margin-top:6px">'+o.cur.s.it.filter(function(it){return !itemDone(v,it);}).slice(0,3).map(function(it){return '<li class="mis"><span class="tm-k"></span>'+E(it[2])+'</li>';}).join('')+'</ul>':'')+'<button class="tm-btn sm" data-a="ptab" data-v="onboarding" style="margin-top:8px">Open the checklist</button></div>'+
    '<div class="tm-card tm-bx"><h3>Documents'+exTag()+'</h3><div class="tm-mini"><span>On file</span><b>'+dc+' / '+DOCS.length+'</b></div><div class="tm-bar a"><i style="width:'+Math.round(dc/DOCS.length*100)+'%"></i></div>'+
      '<ul class="tm-todo" style="margin-top:6px">'+DOCS.filter(function(x){var s=docState(v,x[0]).s;return s!=='ok'&&s!=='ex';}).slice(0,3).map(function(x){return '<li class="mis"><span class="tm-k"></span>'+x[1]+'</li>';}).join('')+'</ul><button class="tm-btn sm" data-a="ptab" data-v="documents" style="margin-top:8px">Open the documents</button></div>'+
    '<div class="tm-card tm-bx"><h3>Recognition'+exTag()+'</h3>'+(th.length?th.slice(0,2).map(function(x){return '<div class="tm-so">'+E(x.t)+'<small>from '+E(x.by)+' · '+dm(x.at)+'</small></div>';}).join(''):'<p class="tm-empty">No thank-yous yet.</p>')+'</div></div></div>';
}
function noteHtml(v,n){return '<div class="tm-nt">'+E(n.t)+'<small>'+E(n.by)+' · '+dm(n.at)+' · '+(n.kind==='talk'?'talk · ':'')+(n.share?'shared with '+E(v.first):'only managers see this')+'<button data-a="notedel" data-id="'+E(v.id)+'" data-n="'+E(n.id)+'">Remove</button></small></div>';}
function pShifts(v,d){
  var wk=weekOf(v.name),rec=d&&d.recent&&d.recent.length?d.recent:null,mx=rec?Math.max.apply(null,rec.map(function(w){return w.hours;}).concat([1])):1;
  var bal=d?Object.keys(d.leave||{}).filter(function(k){return Math.abs(d.leave[k])>=0.5;}):[];
  return '<div class="tm-g3 two"><div><div class="tm-card tm-bx"><h3>This week</h3><div class="tm-kv"><span>On the rota</span><b>'+(wk.n?wk.n+' shift'+(wk.n>1?'s':'')+' · '+fH(wk.h)+' h':'not on the rota')+'</b><span>Next shift</span><b>'+(wk.next?stDate(wk.next.date)+' '+fmtT(wk.next.start)+' · '+E(wk.next.area||''):'–')+'</b>'+
      (v.f?'<span>Last '+(T.days>40?'three months':'five weeks')+'</span><b>'+v.f.n+' shifts · '+v.f.h+' h on the clock</b>':'')+'</div></div>'+
    '<div class="tm-card tm-bx"><h3>Last weeks on the clock</h3>'+(rec?'<div class="tm-wk">'+rec.map(function(w){return '<div><u style="height:'+Math.max(4,Math.round(w.hours/mx*48))+'px"></u><b>'+fH(w.hours)+'h</b>'+(+w.mon.slice(8))+'/'+(+w.mon.slice(5,7))+'</div>';}).join('')+'</div>':'<p class="tm-empty">'+(d?'No timesheets in the last weeks.':'Reading…')+'</p>')+'<p class="tm-src">Weeks start on Monday. Hours from the timesheets.</p></div></div>'+
    '<div><div class="tm-card tm-bx"><h3>Leave balance</h3>'+(bal.length?'<div class="tm-kv">'+bal.map(function(k){var n=d.leave[k];return '<span>'+E(k.replace('UK Holiday Policy','Holiday').replace(/\s*\(([^)]+)\)/,' · $1'))+'</span><b>'+fH(n)+' h'+(n>0?' · about '+Math.round(n/8*2)/2+' days':'')+'</b>';}).join('')+'</div>':'<p class="tm-empty">'+(d?'Deputy holds no balance for this person.':'Reading…')+'</p>')+'</div>'+
    (d&&d.unavail&&d.unavail.length?'<div class="tm-card tm-bx"><h3>Cannot work</h3><div class="tm-kv">'+d.unavail.slice(0,10).map(function(u){return '<span>'+(u.recurring?'Every week':stDate(u.date)+(u.end&&u.end>u.date?' – '+stDate(u.end):''))+'</span><b>'+E(u.comment||'unavailable')+'</b>';}).join('')+'</div><p class="tm-src">As the person entered it in Deputy.</p></div>':'')+
    (d&&d.agreements&&d.agreements.length?'<div class="tm-card tm-bx"><h3>Contract in Deputy<span class="tm-tag dim">MANAGERS ONLY</span></h3><div class="tm-kv">'+d.agreements.filter(function(a){return a.active;}).concat(d.agreements.filter(function(a){return !a.active;})).slice(0,3).map(function(a){return '<span>'+E(String(a.contract||'Agreement'))+(a.active?'':' (ended)')+'</span><b>'+E([a.hoursWeek?a.hoursWeek+' h a week':'',T.pay?(a.annual?money(a.annual)+' a year':a.baseRate?money(a.baseRate)+' an hour':''):'',a.since?'since '+a.since:''].filter(Boolean).join(' · ')||'–')+'</b>';}).join('')+'</div></div>':'')+'</div></div>';
}
function pDocuments(v){
  var ms=missing(v);
  return waitNote('The ticks')+'<div class="tm-g3 two"><div><div class="tm-card tm-bx"><h3>Documents'+exTag()+'<button class="tm-btn sm" data-a="ask" data-id="'+E(v.id)+'"'+(ms.length?'':' disabled')+'>'+ti('mail')+'Ask '+E(v.first)+' for what is missing</button></h3><ul class="tm-ul">'+DOCS.map(function(x){var st=docState(v,x[0]);
    return '<li><span style="flex:none;width:92px">'+cell(v,x[0])+'</span><span><b>'+x[1]+'</b><small>'+(st.s==='ok'?(st.auto?'Deputy holds a number':'on file since '+dm(st.at)+(st.by?' · ticked by '+E(st.by):''))+(st.ends?' · ends '+dm(st.ends)+' '+E(st.ends.slice(0,4)):''):st.s==='ex'?'ends '+dm(st.ends)+' '+E(st.ends.slice(0,4))+' · check again before then':st.s==='ask'?'asked on '+dm(st.at):st.s==='no'?'missing':'not recorded yet')+'</small></span></li>';}).join('')+'</ul></div></div>'+
    '<div><div class="tm-card tm-info k"><h3>Where the scans live</h3><p>The app keeps the tick, the date and who checked. The scan itself stays in the locked folder.</p>'+(STORE&&okUrl(STORE.folder)?'<p><a class="tm-btn sm" href="'+E(okUrl(STORE.folder))+'" target="_blank" rel="noopener">Open the folder ↗</a></p>':'')+'</div></div></div>';
}
function pOnboarding(v){
  var o=onbOf(v),rec=(STORE&&STORE.onb[v.id])||null,off=rec&&rec.on===0;
  return waitNote('The ticks')+'<div class="tm-ph" style="margin-bottom:10px"><span class="tm-sub"><b style="color:var(--txt)">'+o.d+' of '+o.n+' done.</b> '+(o.cur?'Now: '+E(o.cur.s.t)+'.':'Every step is finished.')+' A line that names a document ticks itself when the document is on file.</span>'+
    '<button class="tm-btn sm" data-a="onbset" data-id="'+E(v.id)+'" data-v="'+(off?1:0)+'">'+(off?'Put back on the Joining list':'Take off the Joining list')+'</button></div>'+
    '<div class="tm-wall">'+o.st.map(function(x,i){return '<div class="tm-card tm-bx"><h3><span class="tm-st"><span class="no" style="width:24px;height:24px;font-size:11px">'+(i+1)+'</span></span>'+E(x.s.t)+'<span class="tm-tag '+(x.d>=x.n?'new':'dim')+'">'+x.d+' / '+x.n+'</span></h3><ul class="tm-todo">'+x.s.it.map(function(it){var ok=itemDone(v,it),r=rec&&rec.done&&rec.done[it[0]];
      return '<li class="'+(ok?'ok':'')+'"><button class="tm-k'+(ok?' ok':'')+'" data-a="onb" data-id="'+E(v.id)+'" data-k="'+E(it[0])+'" data-on="'+(ok?0:1)+'" aria-label="'+(ok?'Untick':'Tick')+'">'+(ok?ti('check'):'')+'</button><span style="flex:1">'+E(it[2])+(r?'<small style="display:block;font-size:10.5px;color:var(--dim)">'+dm(r.at)+' · '+E(r.by)+'</small>':'')+'</span><span class="tm-who '+E(it[1])+'">'+E(WHO[it[1]]||'')+'</span></li>';}).join('')+'</ul></div>';}).join('')+'</div>';
}
function pPerformance(v,d){
  var goals=(STORE&&STORE.goals[v.id])||[],notes=(STORE&&STORE.notes[v.id])||[],f=v.f;
  return '<div class="tm-g3 two"><div><div class="tm-card tm-bx"><h3>The clock, last '+(T.days>40?'three months':'four weeks')+exTag()+'</h3>'+(f&&f.n?'<div class="tm-kv" style="margin-bottom:10px"><span>Shifts</span><b>'+f.n+'</b><span>Hours</span><b>'+f.h+'</b><span>Late</span><b style="color:'+(f.late?'var(--warn)':'inherit')+'">'+f.late+'</b><span>Left early</span><b>'+f.early+'</b><span>No timesheet</span><b>'+f.noshow+'</b></div>'+punch(f.marks)+'<p class="tm-src">Each square is one shift, oldest first. Late and early are counted after '+ITOL+' minutes.</p>':'<p class="tm-empty">'+(FACTS||!LIVE?'No shifts in this period.':'Reading the timesheets…')+'</p>')+'</div>'+
    '<div class="tm-card tm-bx"><h3>Goals'+exTag()+'</h3>'+(goals.length?'<ul class="tm-todo">'+goals.map(function(g){return '<li class="'+(g.done?'ok':'')+'"><button class="tm-k'+(g.done?' ok':'')+'" data-a="goalset" data-id="'+E(v.id)+'" data-g="'+E(g.id)+'" data-on="'+(g.done?0:1)+'">'+(g.done?ti('check'):'')+'</button><span style="flex:1">'+E(g.t)+'</span><button class="tm-btn sm" data-a="goaldel" data-id="'+E(v.id)+'" data-g="'+E(g.id)+'" aria-label="Remove">'+ti('x')+'</button></li>';}).join('')+'</ul>':'<p class="tm-empty">No goals yet. '+E(v.first)+' sees their own goals on their phone.</p>')+
      '<div style="display:flex;gap:8px;margin-top:10px"><input class="tm-in" id="tm-goal" maxlength="160" placeholder="A new goal, in one line"><button class="tm-btn" data-a="goaladd" data-id="'+E(v.id)+'">Add</button></div></div></div>'+
    '<div><div class="tm-card tm-bx"><h3>Talks and notes'+exTag()+'<button class="tm-btn sm" data-a="noteadd" data-id="'+E(v.id)+'">'+ti('plus')+'Add</button></h3>'+(notes.length?notes.map(noteHtml.bind(null,v)).join(''):'<p class="tm-empty">Nothing written yet. After a check-in talk, write two lines here so the next manager knows.</p>')+'</div>'+
    (d&&d.journal&&d.journal.length?'<div class="tm-card tm-bx"><h3>Journal in Deputy<span class="tm-tag dim">READ ONLY</span></h3>'+d.journal.slice(0,8).map(function(j){return '<div class="tm-nt" style="border-color:var(--line)">'+E(j.text)+'<small>'+E(j.date||'')+(j.cat?' · '+E(String(j.cat)):'')+'</small></div>';}).join('')+'</div>':'')+
    (d&&d.training&&d.training.length?'<div class="tm-card tm-bx"><h3>Training in Deputy</h3><div class="tm-kv">'+d.training.map(function(t){return '<span>'+E(t.module)+'</span><b>'+(t.expires?(t.expires<today()?'<span style="color:var(--warn)">expired '+E(t.expires)+'</span>':'to '+E(t.expires)):E(t.date||'–'))+'</b>';}).join('')+'</div></div>':'')+'</div></div>';
}
function pRecognition(v){
  var th=(STORE?STORE.thanks:[]).filter(function(x){return x.to===v.id;});
  return waitNote('Thank-yous')+'<div class="tm-g3 two"><div>'+(th.length?th.map(function(x){return '<div class="tm-card tm-sc tm-r-'+(v.rk||'x')+'" style="margin-bottom:10px"><p>'+E(x.t)+'</p><div class="f">from <b>'+E(x.by)+'</b> · '+dm(x.at)+'<button data-a="thankdel" data-id="'+E(x.id)+'">Remove</button></div></div>';}).join(''):'<div class="tm-card tm-bx"><p class="tm-empty">No thank-yous for '+E(v.first)+' yet.</p></div>')+'</div>'+
    '<div><div class="tm-give"><h3>Say thank you to '+E(v.first)+'</h3><input type="hidden" id="tm-tk-to" value="'+E(v.id)+'"><textarea id="tm-tk-t" maxlength="240" placeholder="What did they do? One line is enough."></textarea><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="tm-btn" data-a="thank">Send</button><small>Goes to their phone and to the team\'s Home page.</small></div></div></div></div>';
}
function secPerson(vs){
  var v=byId(T.pid);if(!v){T.sec='everyone';return secEveryone(vs);}
  var d=PROF[v.id]||null,o=onbOf(v),th=(STORE?STORE.thanks:[]).filter(function(x){return x.to===v.id;}).length;
  var tabs=[['overview','Overview',''],['shifts','Shifts and hours',''],['documents','Documents',docCount(v)+'/'+DOCS.length],['onboarding','Onboarding',o.d+'/'+o.n],['performance','Performance',''],['recognition','Recognition',th||'']];
  var mob=d?d.mobile:v.p.mobile,tel=telN(mob);
  var body=T.ptab==='shifts'?pShifts(v,d):T.ptab==='documents'?pDocuments(v):T.ptab==='onboarding'?pOnboarding(v):T.ptab==='performance'?pPerformance(v,d):T.ptab==='recognition'?pRecognition(v):pOverview(v,d);
  return '<p class="tm-crumb"><button data-a="sec" data-v="everyone">'+ti('left')+'</button><button data-a="sec" data-v="everyone">Everyone</button>'+(v.grp?'<span>›</span><span>'+v.grp+'</span>':'')+'<span>›</span><b>'+E(v.name)+'</b></p>'+
    '<div class="tm-card tm-hero tm-r-'+(v.rk||'x')+'">'+av(v)+'<div><h1>'+E(v.name)+'</h1><p>'+[v.job,v.ven&&v.grp!=='Kitchen'?v.ven:'',v.p.start?'started '+stDate(v.p.start)+' '+v.p.start.slice(0,4):''].filter(Boolean).map(E).join(' · ')+(v.isNew?' <span class="tm-tag new">NEW · '+weekNo(v).toUpperCase()+'</span>':'')+'</p></div>'+
    '<div class="acts">'+(tel?'<a class="tm-btn" href="tel:'+E(tel)+'">'+ti('phone')+'Call</a><a class="tm-btn" href="sms:'+E(tel)+'">'+ti('msg')+'Message</a>':'<button class="tm-btn" data-a="ask" data-id="'+E(v.id)+'" data-k="tel">'+ti('plus')+'Ask for a phone number</button>')+'</div></div>'+
    '<div class="tm-tabs">'+tabs.map(function(t){return '<button class="tm-tb'+(T.ptab===t[0]?' on':'')+'" data-a="ptab" data-v="'+t[0]+'">'+t[1]+(t[2]!==''?'<em>'+t[2]+'</em>':'')+'</button>';}).join('')+'</div>'+body;
}

/* ---------- windows ---------- */
function win(title,html){openSheet(title,'<div class="tmr tm-win" style="display:block">'+html+'</div>');}
function closeWin(){document.getElementById('xmodal').classList.remove('on');ASK=null;}
function askText(v,keys){
  var n=keys.length;
  return 'Hi '+v.first+',\n\nTo finish your file we still need '+(n===1?'one thing':n+' things')+' from you:\n\n'+keys.map(function(k){return '• '+DOCASK[k];}).join('\n')+
    '\n\nPlease bring '+(n===1?'it':'them')+' on your next shift, or reply to this message.\n\nThank you,\n'+meName();
}
function askPaint(){
  var v=byId(ASK.pid);if(!v)return;
  var email=ASK.email,push=canStore();
  win('Ask '+v.first+' for what is missing','<p class="tm-empty">'+E(v.name)+(v.job?' · '+E(v.job):'')+'</p>'+
    '<p class="tm-lab">1 · Tick what you need</p><div class="tm-ckg">'+DOCS.map(function(d){var on=ASK.keys.indexOf(d[0])>=0,st=docState(v,d[0]).s;
      return '<button class="tm-ck'+(on?' on':'')+'" data-a="asktick" data-k="'+d[0]+'"><span class="tm-k">'+(on?ti('check'):'')+'</span><span>'+d[1]+(d[0]==='tel'&&!v.p.mobile?'<small>missing in Deputy</small>':st==='ask'?'<small>already asked</small>':'')+'</span></button>';}).join('')+'</div>'+
    '<p class="tm-lab">2 · How it reaches '+E(v.first)+'</p><div class="tm-ways">'+
      '<button class="tm-way'+(ASK.push&&push?' on':'')+'" data-a="askway" data-v="push"'+(push?'':' disabled')+'>'+ti('bell')+'<span><b>Notification in La Cuadrilla</b><small>'+(push?'on their phone, if they switched notifications on':'switches on with the next backend update')+'</small></span></button>'+
      '<button class="tm-way'+(ASK.mail&&email?' on':'')+'" data-a="askway" data-v="mail"'+(email?'':' disabled')+'>'+ti('mail')+'<span><b>Email</b><small>'+(email===undefined?'looking for the address in Deputy…':email?'opens your own mail, ready to send to the address Deputy holds':'Deputy holds no email for '+E(v.first))+'</small></span></button></div>'+
    '<p class="tm-lab">3 · The message, written for you. Change any word.</p><textarea class="tm-msg" id="tm-askmsg">'+E(ASK.msg)+'</textarea>'+
    '<div class="tm-mf"><span>The squares turn to "asked" with today\'s date, and you tick them when each one arrives.</span><button class="tm-btn" data-a="winclose">Cancel</button><button class="tm-btn k" data-a="asksend"'+(ASK.keys.length&&((ASK.push&&push)||(ASK.mail&&email))?'':' disabled')+'>'+ti('mail')+'Send to '+E(v.first)+'</button></div>');
}
async function askOpen(pid,key){
  var v=byId(pid);if(!v)return;
  var keys=key?[key]:missing(v);if(key)missing(v).forEach(function(k){if(keys.indexOf(k)<0&&docState(v,k).s==='no')keys.push(k);});
  if(!keys.length)keys=DOCS.filter(function(d){var s=docState(v,d[0]).s;return s!=='ok'&&s!=='ex';}).map(function(d){return d[0];}).slice(0,3);
  ASK={pid:pid,keys:keys,push:true,mail:true,email:PROF[pid]?(PROF[pid].email||''):undefined,edited:false};ASK.msg=askText(v,keys);
  askPaint();
  if(ASK.email===undefined){try{var d=await loadProfile(v);if(ASK&&ASK.pid===pid){ASK.email=d.email||'';keepMsg();askPaint();}}catch(e){if(ASK&&ASK.pid===pid){ASK.email='';askPaint();}}}
}
function keepMsg(){var m=document.getElementById('tm-askmsg');if(m&&ASK){if(m.value!==ASK.msg)ASK.edited=true;ASK.msg=m.value;}}
async function askSend(){
  keepMsg();var v=byId(ASK.pid),a=ASK;if(!v)return;
  var push=a.push&&canStore(),mail=a.mail&&a.email;
  if(canStore())await save('ask',{pid:a.pid,id:uid(),keys:a.keys,msg:a.msg,push:push?1:0,name:v.name});
  closeWin();
  if(mail){location.href='mailto:'+encodeURIComponent(a.email)+'?subject='+encodeURIComponent('For your file at '+(SITE.name||'work'))+'&body='+encodeURIComponent(a.msg);}
  toast(push&&mail?'Notification sent. Your mail is open with the message.':push?'Sent to '+v.first+"'s phone":mail?'Your mail is open with the message':'Nothing sent');
}
function cellOpen(pid,key){
  var v=byId(pid);if(!v)return;var st=(STORE&&STORE.docs[v.id]||{})[key]||{},name=DOCS.filter(function(d){return d[0]===key;})[0][1];
  var opt=function(s,t,sub){return '<button class="tm-ck'+(((st.s||'')===s)?' on':'')+'" data-a="cellset" data-id="'+E(pid)+'" data-k="'+key+'" data-v="'+s+'"><span class="tm-k">'+(((st.s||'')===s)?ti('check'):'')+'</span><span>'+t+'<small>'+sub+'</small></span></button>';};
  win(name+' · '+v.short,'<div class="tm-opt">'+opt('ok','On file','you have seen it, today\'s date and your name are kept')+opt('no','Missing','shows ASK on the grid')+opt('','Not recorded','back to an empty square')+'</div>'+
    (key==='rtw'?'<p class="tm-lab">If the right to work has an end date</p><input class="tm-in" type="date" id="tm-ends" value="'+E(st.ends||'')+'"><p class="tm-empty" style="margin-top:6px">Leave empty when there is no end date. The page warns 60 days before it ends.</p>':'')+
    '<div class="tm-mf"><span>'+(st.at?'Last change '+dm(st.at)+(st.by?' by '+E(st.by):'')+'.':'')+'</span><button class="tm-btn" data-a="ask" data-id="'+E(pid)+'" data-k="'+key+'">'+ti('mail')+'Ask '+E(v.first)+' for it</button></div>');
}
function starterOpen(){
  var vs=all().filter(function(v){return !v.shared;}).sort(function(a,b){return (a.days==null?9e9:a.days)-(b.days==null?9e9:b.days);}),jn=joining(vs).map(function(v){return v.id;});
  win('New starter','<p class="tm-empty">A new person is added in Deputy first: La Cuadrilla only reads Deputy and never writes to it. Once they are in Deputy they show here, and you open their checklist.</p>'+
    '<p class="tm-lab">The newest people in Deputy</p><ul class="tm-ul">'+vs.slice(0,8).map(function(v){var on=jn.indexOf(v.id)>=0;
      return '<li>'+av(v)+'<span><b>'+E(v.name)+'</b><small>'+(v.p.start?'started '+dm(v.p.start)+' '+E(v.p.start.slice(0,4)):'no start date in Deputy')+'</small></span><button class="tm-btn sm" data-a="'+(on?'person':'onbstart')+'" data-id="'+E(v.id)+'" data-tab="onboarding">'+(on?'Open checklist':'Start checklist')+'</button></li>';}).join('')+'</ul>'+
    '<p class="tm-src">Not in the list yet? Add the person in Deputy, then tap the Team tab again to read the team afresh.</p>');
}
function stepsOpen(){
  var S=JSON.parse(JSON.stringify(steps()));
  win('Edit the steps','<p class="tm-empty">The six steps stay. Change the lines inside each one. A line that ticks a document keeps doing so.</p>'+S.map(function(s,i){
    return '<p class="tm-lab">'+(i+1)+' · '+E(s.t)+'</p><div data-step="'+i+'">'+s.it.map(function(it){return edRow(it);}).join('')+'</div><button class="tm-btn sm" data-a="stepadd" data-v="'+i+'">'+ti('plus')+'Add a line</button>';}).join('')+
    '<div class="tm-mf"><span>Changing the lines does not remove ticks already made.</span><button class="tm-btn" data-a="stepsreset">Back to the standard steps</button><button class="tm-btn k" data-a="stepssave">Save</button></div>');
}
function edRow(it){return '<div class="tm-ed" data-id="'+E(it[0])+'" data-doc="'+E(it[3]||'')+'"><select class="tm-in">'+['u','t','l'].map(function(w){return '<option value="'+w+'"'+(it[1]===w?' selected':'')+'>'+WHO[w]+'</option>';}).join('')+'</select><input class="tm-in" maxlength="120" value="'+E(it[2])+'"><button class="tm-btn sm" data-a="steprm" aria-label="Remove this line">'+ti('x')+'</button></div>';}
function textWin(title,lead,val,act,extra){
  win(title,(lead?'<p class="tm-empty" style="margin-bottom:8px">'+lead+'</p>':'')+(extra||'')+'<textarea class="tm-msg" id="tm-text" style="min-height:120px" maxlength="1500">'+E(val||'')+'</textarea><div class="tm-mf"><span></span><button class="tm-btn" data-a="winclose">Cancel</button><button class="tm-btn k" data-a="'+act+'">Save</button></div>');
  setTimeout(function(){var t=document.getElementById('tm-text');if(t)t.focus();},60);
}

/* ---------- paint and the taps ---------- */
var CSSON=false;
function css(){if(CSSON)return;CSSON=true;var st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);}
function root(){
  var sec=document.getElementById('v-team');if(!sec)return null;
  var el=document.getElementById('tm2');
  if(!el){el=document.createElement('div');el.id='tm2';sec.insertBefore(el,sec.firstChild);sec.classList.add('tm2on');}
  css();
  if(!WIRED){WIRED=true;
    el.addEventListener('click',tap);document.getElementById('xm-body').addEventListener('click',tap);
    el.addEventListener('input',function(e){if(e.target.id==='tm-q'){T.q=e.target.value;filterTiles();}});
    document.getElementById('xm-body').addEventListener('input',function(e){if(e.target.id==='tm-askmsg'&&ASK)ASK.edited=true;});
  }
  return el;
}
function paint(){
  var el=root();if(!el||!PEOPLE2)return;
  T.wj=weekJobs();
  var vs=all(),html;
  if(T.sec==='person')html=secPerson(vs);
  else if(T.sec==='birthdays')html=secBirthdays(vs);
  else if(T.sec==='onboarding')html=secOnboarding(vs);
  else if(T.sec==='documents')html=secDocuments(vs);
  else if(T.sec==='performance')html=secPerformance(vs);
  else if(T.sec==='recognition')html=secRecognition(vs);
  else if(T.sec==='house')html=secHouse();
  else if(T.sec==='holiday')html=window.OWN?OWN.holPage():'';   /* v0.40: holiday kept in La Cuadrilla (own.js) */
  else if(T.sec==='signins'&&window.SIGN&&SIGN.show())html=SIGN.page();   /* v0.44: who may sign in (sign.js) */
  else html=secEveryone(vs);
  var keep=document.activeElement&&document.activeElement.id==='tm-q';
  el.innerHTML='<div class="tmr">'+side(vs)+'<div class="tm-main">'+html+'</div></div>';
  if(T.sec==='everyone'){filterTiles();if(keep){var q=document.getElementById('tm-q');q.focus();q.setSelectionRange(q.value.length,q.value.length);}}
}
async function render(){
  var el=root();if(!el)return;
  T.wj=weekJobs();
  if(!PEOPLE2){el.innerHTML='<div class="tmr"><p class="tm-empty">'+(LIVE?'Reading the team from Deputy. The first time takes a moment, then it opens at once…':'')+'</p></div>';}
  try{await loadPeople();await loadStore();}
  catch(e){el.innerHTML='<div class="tmr"><p class="tm-empty">Could not read the team: '+E(e.message)+'</p></div>';return;}
  paint();
  if(isLive())loadPeople(true).then(paint).catch(function(){});
  factsThenPaint();
}
function factsThenPaint(){
  if(FBUSY)return;FBUSY=true;
  loadFacts(T.days).then(function(){FBUSY=false;paint();}).catch(function(){FBUSY=false;});
}
function go(sec,pid,tab){
  T.sec=sec;if(pid){T.pid=pid;T.ptab=tab||'overview';T.pay=false;}
  paint();scrollTo(0,0);
  if(sec==='person'){var v=byId(pid);if(v&&!PROF[v.id])loadProfile(v).then(function(){if(T.sec==='person'&&T.pid===pid)paint();}).catch(function(e){toast('Could not read the file: '+e.message);});}
}
function tap(e){
  var b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  var a=b.dataset.a,id=b.dataset.id,v;
  if(e.target.closest('a[href]')&&a==='person')return;                 /* the call button inside a tile */
  if(a!=='person'||!e.target.closest('.tm-cb'))e.stopPropagation();
  if(a==='sec'){go(b.dataset.v);}
  else if(a==='person'){if(e.target.closest('.tm-cb.no'))return;closeWinIfOpen();go('person',id,b.dataset.tab);}
  else if(a==='ptab'){T.ptab=b.dataset.v;paint();}
  else if(a==='sort'){T.sort=b.dataset.v;paint();}
  else if(a==='ven'){T.ven=T.ven===b.dataset.v?'':b.dataset.v;paint();}
  else if(a==='days'){T.days=+b.dataset.v;FACTS=null;FKEY='';paint();factsThenPaint();}
  else if(a==='wall'){T.wall=b.dataset.v;paint();}
  else if(a==='pay'){T.pay=!T.pay;paint();}
  else if(a==='starter'){starterOpen();}
  else if(a==='onbstart'){closeWin();save('onbset',{pid:id,on:1}).then(function(ok){if(ok)go('person',id,'onboarding');});}
  else if(a==='onbset'){save('onbset',{pid:id,on:+b.dataset.v});}
  else if(a==='onb'){var it=null;steps().forEach(function(s){s.it.forEach(function(x){if(x[0]===b.dataset.k)it=x;});});
    if(it&&it[3]){var on=+b.dataset.on;it[3].split(',').reduce(function(p,k){return p.then(function(){return k==='tel'?true:save('doc',{pid:id,key:k,s:on?'ok':''});});},Promise.resolve());}
    else save('onb',{pid:id,key:b.dataset.k,on:+b.dataset.on});}
  else if(a==='cell'){if(!canStore()){toast(NEEDT);return;}cellOpen(id,b.dataset.k);}
  else if(a==='cellset'){var en=document.getElementById('tm-ends');closeWin();save('doc',{pid:id,key:b.dataset.k,s:b.dataset.v,ends:b.dataset.v==='ok'&&en&&en.value?en.value:''});}
  else if(a==='ask'){askOpen(id,b.dataset.k);}
  else if(a==='asktick'){keepMsg();var i=ASK.keys.indexOf(b.dataset.k);if(i>=0)ASK.keys.splice(i,1);else ASK.keys.push(b.dataset.k);
    ASK.keys.sort(function(x,y){var o=DOCS.map(function(d){return d[0];});return o.indexOf(x)-o.indexOf(y);});if(!ASK.edited)ASK.msg=askText(byId(ASK.pid),ASK.keys);askPaint();}
  else if(a==='askway'){keepMsg();ASK[b.dataset.v]=!ASK[b.dataset.v];askPaint();}
  else if(a==='asksend'){askSend();}
  else if(a==='remind'){var ms=all().filter(function(x){return !x.shared&&missing(x).length;});
    win('Ask for what is missing','<p class="tm-empty">Each person gets their own message, so you can read it before it goes.</p><ul class="tm-ul">'+ms.map(function(x){return '<li>'+av(x)+'<span><b>'+E(x.name)+'</b><small>'+missing(x).map(function(k){return DOCS.filter(function(d){return d[0]===k;})[0][1];}).join(', ')+'</small></span><button class="tm-btn sm" data-a="ask" data-id="'+E(x.id)+'">Ask</button></li>';}).join('')+'</ul>');}
  else if(a==='winclose'){closeWin();}
  else if(a==='folder'){if(!canStore()){toast(NEEDT);return;}win('The folder with the scans','<p class="tm-empty" style="margin-bottom:8px">Paste the link to the locked folder. The app only opens the link: it cannot see inside the folder.</p><input class="tm-in" id="tm-text" type="url" placeholder="https://" value="'+E(STORE.folder||'')+'"><div class="tm-mf"><span></span><button class="tm-btn" data-a="winclose">Cancel</button><button class="tm-btn k" data-a="foldersave">Save</button></div>');}
  else if(a==='foldersave'){var u=document.getElementById('tm-text').value.trim();if(u&&!/^https:\/\//i.test(u)){toast('The link must start with https://');return;}closeWin();save('folder',{url:u});}
  else if(a==='hours'){if(!canStore()){toast(NEEDT);return;}v=byId(id);win('Contract hours · '+v.short,'<p class="tm-empty" style="margin-bottom:8px">Hours a week in the contract. Leave empty for none. Kept in La Cuadrilla.</p><input class="tm-in" id="tm-text" type="number" min="0" max="60" step="0.5" value="'+(v.hours!=null?v.hours:'')+'"><div class="tm-mf"><span></span><button class="tm-btn" data-a="winclose">Cancel</button><button class="tm-btn k" data-a="hourssave" data-id="'+E(id)+'">Save</button></div>');}
  else if(a==='hourssave'){var n=document.getElementById('tm-text').value;if(n!==''&&(isNaN(+n)||+n<0||+n>80)){toast('Hours between 0 and 80');return;}closeWin();save('hours',{pid:id,n:n===''?'':+n});}
  else if(a==='noteadd'){if(!canStore()){toast(NEEDT);return;}v=byId(id);T.noteFor=id;textWin('A note on '+v.short,'Two lines are enough. Only managers see it, unless you share it.','', 'notesave','<div class="tm-ckg" style="margin-bottom:8px"><button class="tm-ck" data-a="flag" data-v="talk"><span class="tm-k"></span><span>This was a talk<small style="color:var(--dim)">shows as the last talk</small></span></button><button class="tm-ck" data-a="flag" data-v="share"><span class="tm-k"></span><span>Share with '+E(v.first)+'<small style="color:var(--dim)">they read it on their phone</small></span></button></div>');}
  else if(a==='flag'){b.classList.toggle('on');b.querySelector('.tm-k').innerHTML=b.classList.contains('on')?ti('check'):'';}
  else if(a==='notesave'){var tx=document.getElementById('tm-text').value.trim();if(!tx){toast('Write a line first');return;}var fl={};document.querySelectorAll('#xm-body [data-a=flag].on').forEach(function(x){fl[x.dataset.v]=1;});closeWin();save('note',{pid:T.noteFor,id:uid(),t:tx,kind:fl.talk?'talk':'note',share:fl.share?1:0});}
  else if(a==='notedel'){save('notedel',{pid:id,id:b.dataset.n});}
  else if(a==='goaladd'){var g=document.getElementById('tm-goal').value.trim();if(!g){toast('Write the goal first');return;}save('goal',{pid:id,id:uid(),t:g});}
  else if(a==='goalset'){save('goalset',{pid:id,id:b.dataset.g,done:+b.dataset.on});}
  else if(a==='goaldel'){save('goaldel',{pid:id,id:b.dataset.g});}
  else if(a==='thank'){var to=document.getElementById('tm-tk-to').value,t=document.getElementById('tm-tk-t').value.trim();v=byId(to);
    if(!v){toast('Pick a person first');return;}if(!t){toast('Write one line first');return;}
    save('thank',{id:uid(),to:to,name:v.name,t:t}).then(function(ok){if(ok)toast('Sent to '+v.first);});}
  else if(a==='thankdel'){save('thankdel',{id:id});}
  else if(a==='steps'){if(!canStore()){toast(NEEDT);return;}stepsOpen();}
  else if(a==='stepadd'){var box=document.querySelector('#xm-body [data-step="'+b.dataset.v+'"]');box.insertAdjacentHTML('beforeend',edRow([uid(),'u','','']));box.lastChild.querySelector('input').focus();}
  else if(a==='steprm'){b.closest('.tm-ed').remove();}
  else if(a==='stepsreset'){closeWin();save('steps',{steps:null});}
  else if(a==='stepssave'){var S=JSON.parse(JSON.stringify(steps()));document.querySelectorAll('#xm-body [data-step]').forEach(function(bx){var rows=[];bx.querySelectorAll('.tm-ed').forEach(function(r){var w=r.querySelector('select').value,tx2=r.querySelector('input').value.trim();if(tx2){var row=[r.dataset.id,w,tx2];if(r.dataset.doc)row.push(r.dataset.doc);rows.push(row);}});S[+bx.dataset.step].it=rows;});closeWin();save('steps',{steps:S});}
  else if(a==='houseadd'||a==='houseedit'){if(!canStore()){toast(NEEDT);return;}var h=(STORE.house||[]).filter(function(x){return x.id===id;})[0]||{id:'',title:'',text:''};T.houseId=h.id;
    textWin(h.id?'Edit the page':'A new page','',h.text,'housesave','<input class="tm-in" id="tm-title" maxlength="60" placeholder="The title, for example: Rota rules" value="'+E(h.title)+'" style="margin-bottom:8px">'+(h.id?'<p style="margin-bottom:8px"><button class="tm-btn sm" data-a="housedel">Remove this page</button></p>':''));}
  else if(a==='housesave'){var ti2=document.getElementById('tm-title').value.trim(),tx3=document.getElementById('tm-text').value.trim();if(!ti2){toast('Give the page a title');return;}
    var hs=(STORE.house||[]).slice(),ix=hs.map(function(x){return x.id;}).indexOf(T.houseId);if(ix>=0)hs[ix]={id:T.houseId,title:ti2,text:tx3};else hs.push({id:uid(),title:ti2,text:tx3});closeWin();save('house',{house:hs});}
  else if(a==='housedel'){closeWin();save('house',{house:(STORE.house||[]).filter(function(x){return x.id!==T.houseId;})});}
}
function closeWinIfOpen(){var m=document.getElementById('xmodal');if(m&&m.classList.contains('on'))closeWin();}

/* ---------- the employee's own cards: their checklist on Me, thank-yous and birthdays on Home ---------- */
var MINE = null;
async function loadMine(){
  if(MINE)return MINE;
  if(!LIVE){var ps=sampleTeam(),S=sampleStore(ps),v;PEOPLE2=PEOPLE2||ps;STORE=STORE||S;T.wj={};v=vm(ps[4]);
    var o=onbOf(v);MINE={sample:1,first:'there',onb:o.d<o.n?{d:o.d,n:o.n,todo:[].concat.apply([],o.st.map(function(x){return x.s.it.filter(function(it){return !itemDone(v,it)&&it[1]==='t';});})).map(function(it){return it[2];}),next:o.cur?o.cur.s.t:''}:null,
      thanks:S.thanks.slice(0,3).map(function(x,i){return {t:x.t,by:x.by,at:x.at,name:x.name,mine:i===0};}),bdays:comingUp(ps.map(vm),2,30).filter(function(c){return c.k==='cake';}).map(function(c){return {t:c.t,s:c.s,dd:c.dd,mm:c.mm,n:c.n};})};
    return MINE;}
  if(BEV<TEAMV)return null;
  try{MINE=await api({fn:'myteam'});}catch(e){MINE=null;}
  return MINE;
}
async function mine(view){
  var host=document.getElementById(view==='me'?'me-team':'eh-team');if(!host)return;
  css();
  var m=await loadMine();if(!m){host.hidden=true;return;}
  var h='';
  if(view==='me'){
    if(m.onb)h='<div class="tmr" style="display:block"><span class="tm-lab" style="display:flex;align-items:center">Your first weeks · '+m.onb.d+' of '+m.onb.n+' done'+(m.sample?'<span class="tm-tag ex" style="margin-left:auto">EXAMPLE</span>':'')+'</span><div class="tm-bar" style="height:10px;margin:10px 0"><i style="width:'+Math.round(m.onb.d/Math.max(1,m.onb.n)*100)+'%"></i></div>'+
      (m.onb.todo&&m.onb.todo.length?'<span class="tm-lab">We still need from you</span><ul class="tm-pl">'+m.onb.todo.map(function(t){return '<li><span class="tm-k"></span><span><b>'+E(t)+'</b><small>Bring it on your next shift, or send it to your manager.</small></span></li>';}).join('')+'</ul>':'<p class="tm-empty">Nothing is waiting on you. '+(m.onb.next?'Next: '+E(m.onb.next)+'.':'')+'</p>')+'</div>';
    (m.goals||[]).length&&(h+='<div class="tmr" style="display:block;margin-top:12px"><span class="tm-lab">Your goals</span><ul class="tm-pl">'+m.goals.map(function(g){return '<li class="'+(g.done?'ok':'')+'"><span class="tm-k">'+(g.done?ti('check'):'')+'</span><span>'+E(g.t)+'</span></li>';}).join('')+'</ul></div>');
  }else{
    var my=(m.thanks||[]).filter(function(x){return x.mine;})[0],rest=(m.thanks||[]).filter(function(x){return !x.mine;}).slice(0,3);
    if(my)h+='<div class="tmr" style="display:block"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span style="color:#C9A227">'+ti('star')+'</span><span class="tm-lab" style="color:var(--txt)">A thank-you for you</span>'+(m.sample?'<span class="tm-tag ex" style="margin-left:auto">EXAMPLE</span>':'')+'</div><p style="font-size:14px;font-weight:600;line-height:1.4">'+E(my.t)+'</p><p class="tm-empty" style="margin-top:6px">from '+E(my.by)+' · '+dm(my.at)+'</p></div>';
    if(rest.length)h+='<div class="tmr" style="display:block;margin-top:'+(my?'14px':'0')+'"><span class="tm-lab">From the team this week</span><ul class="tm-pl">'+rest.map(function(x){return '<li><span style="color:#C9A227;flex:none">'+ti('star')+'</span><span><b>'+E(fname(x.name))+'</b><small>'+E(x.t)+'</small></span></li>';}).join('')+'</ul></div>';
    if((m.bdays||[]).length)h+='<div class="tmr" style="display:block;margin-top:'+(h?'14px':'0')+'"><ul class="tm-ul">'+m.bdays.map(function(o){return '<li>'+dbox(o)+'<span><b>'+E(o.t)+'</b><small>'+E(o.s)+'</small></span></li>';}).join('')+'</ul></div>';
  }
  host.hidden=!h;host.innerHTML=h;if(h)host.classList.add('tm-mine');
}

window.TM = {paint:paint, render:render, go:go, mine:mine, reset:function(){PEOPLE2=null;FACTS=null;FKEY='';STORE=null;PROF={};MINE=null;}};
})();
