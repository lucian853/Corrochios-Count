/* own.js: La Cuadrilla's own publish, own clock and own holiday (v0.40).
   Three switches in Settings, all off until a manager turns them on. With a switch off the app
   behaves exactly as before and that part keeps coming from Deputy.
   Nothing here writes to Deputy. In the sample every name is a made-up example. */
(function(){
'use strict';
var NEEDV=26;
var S={sw:null,pub:{},me:null,hol:null,myhol:null,kiosk:null,cfg:null,store:null,log:{}};
var E=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
var $=function(id){return document.getElementById(id);};
var isLive=function(){return !!LIVE;};
var ready=function(){return !LIVE||BEV>=NEEDV;};
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
function dm(d){return +d.slice(8)+' '+MON[+d.slice(5,7)-1];}
function dwm(d){var x=new Date(d+'T12:00:00Z');return DOW[(x.getUTCDay()+6)%7]+' '+dm(d);}
function span(f,t){return f===t?dwm(f):(f.slice(0,7)===t.slice(0,7)?+f.slice(8)+' to '+dm(t):dm(f)+' to '+dm(t));}
function hm(iso){return String(iso||'').slice(11,16).replace(/[^\d:]/g,'');}
function wkTxt(mon){return 'week of '+dm(mon);}
function num(n){return (Math.round(n*100)/100).toString();}
function plural(n,w){return n+' '+w+(n===1?'':'s');}
function people(n){return n===1?'1 person':n+' people';}
function closeSheet(){var m=$('xmodal');if(m)m.classList.remove('on');}
function nowLon(){return new Date().toLocaleString('sv-SE',{timeZone:'Europe/London'}).replace(' ','T').slice(0,16);}

/* ---------- the switches ---------- */
var SMP_SW={v:NEEDV,rota:1,clock:1,clockMode:'all',loc:'note',hol:1};
function sw(){
  if(!isLive())return SMP_SW;
  return S.sw||{rota:0,clock:0,clockMode:'off',loc:'off',hol:0};
}
function ping(o){
  S.sw=o||null;
  try{localStorage.setItem('cuadrilla-own',JSON.stringify(o||null));}catch(e){}
  if(o&&o.cfg)S.cfg=o.cfg;
}
try{S.sw=JSON.parse(localStorage.getItem('cuadrilla-own')||'null');}catch(e){S.sw=null;}

/* ---------- reading and saving: the backend when signed in, a small made-up store in the sample ---------- */
function get(what,extra){
  if(!isLive())return Promise.resolve(smpGet(what,extra||{}));
  return api(Object.assign({fn:'own',what:what},extra||{}));
}
function save(op,body){
  if(!isLive())return new Promise(function(res,rej){try{res(smpSave(op,body||{}));}catch(e){rej(e);}});
  return apiPost(Object.assign({fn:'ownsave',op:op},body||{}));
}
function fail(e){toast(String(e&&e.message||e).replace(/^Error: /,''));}

/* ===== the sample: made-up people, kept in memory for this visit ===== */
var EX=[[901,'Waiter A'],[902,'Waiter B'],[903,'Bartender C'],[904,'Chef D'],[905,'Host E'],[906,'Runner F']];
var SM={pub:{},ck:null,pin:false,hol:null,allow:null,cfg:{rota:1,clock:{mode:'all',who:[]},loc:{mode:'note',lat:0,lng:0,r:150},early:15,still:{on:1,after:20,again:30,wait:5},hol:1,year:1,days:28}};
function smpMe(){return myName()||'You';}
function nextTxt(b){if(!b||(!b.next&&!b.nextWait))return '';var u=b.m==='h'?' h':(b.next===1?' day':' days');
  return 'In the next leave year: '+(b.next?num(b.next)+u+' booked':'')+(b.next&&b.nextWait?', ':'')+(b.nextWait?plural(b.nextWait,'day')+' waiting':'')+'. ';}
/* the sample's leave year starts two months back, so its example days off sit inside one leave year whatever today is */
function smpYear(){var t=today(),y=+t.slice(0,4),m=+t.slice(5,7)-2;if(m<1){m+=12;y--;}var p=function(n){return (n<10?'0':'')+n;},from=y+'-'+p(m)+'-01';
  return {y:y,m:m,from:from,to:addDays((y+1)+'-'+p(m)+'-01',-1)};}
function smpHol(){SM.cfg.year=smpYear().m;
  if(SM.hol)return;
  var t=today(),a=function(n){return addDays(t,n);};
  SM.hol=[
    {id:'x1',e:901,who:'Waiter A',f:a(12),t:a(16),k:'h',n:4,s:'p',note:'Family visit',ts:t},
    {id:'x2',e:903,who:'Bartender C',f:a(20),t:a(20),k:'u',n:1,s:'p',note:'',ts:t},
    {id:'x3',e:904,who:'Chef D',f:a(5),t:a(11),k:'h',n:5,s:'a',note:'',by:'Manager',at:t,ts:t},
    {id:'x4',e:902,who:'Waiter B',f:a(-20),t:a(-18),k:'h',n:3,s:'a',note:'',by:'Manager',at:t,ts:t},
    {id:'x5',e:905,who:'Host E',f:a(30),t:a(36),k:'h',n:5,s:'a',note:'',by:'Manager',at:t,ts:t},
    {id:'x6',e:900,who:smpMe(),f:a(25),t:a(27),k:'h',n:3,s:'a',note:'',by:'Manager',at:t,ts:t}];
  SM.allow={900:{m:'d',d:28,open:0},901:{m:'d',d:28,open:0},902:{m:'d',d:28,open:-2,note:'two taken before'},903:{m:'h',d:0,open:0},904:{m:'d',d:28,open:0},905:{m:'d',d:16.8,open:0}};
}
function smpBal(eid){
  smpHol();var a=SM.allow[eid],o={m:a?a.m:'',set:!!a},t=today(),taken=0,booked=0,wait=0,next=0,nextWait=0,unit=a&&a.m==='h'?'h':'n',Y=smpYear();
  SM.hol.forEach(function(x){if(x.e!==eid||x.k!=='h')return;var v=+x[unit]||0;if(x.f>Y.to){if(x.s==='a')next+=v;else if(x.s==='p')nextWait+=+x.n||0;return;}if(x.f<Y.from)return;if(x.s==='a'){if(x.t<t)taken+=v;else booked+=v;}else if(x.s==='p')wait+=+x.n||0;});
  o.taken=taken;o.booked=booked;o.wait=wait;o.dep=0;o.next=next;o.nextWait=nextWait;
  if(a){o.open=a.open||0;o.note=a.note||'';
    if(a.m==='h'){o.worked=412;o.built=Math.round(412*0.1207*10)/10;o.all=Math.round((o.built+o.open)*10)/10;}
    else{o.days=a.d;o.all=a.d+o.open;}
    o.left=Math.round((o.all-taken-booked)*100)/100;}
  return o;
}
function smpGet(what,p){
  if(what==='pub'){return smpPub(p.mon);}
  if(what==='me'){var c=SM.ck;return c&&c.o==null?{on:true,onClock:true,pin:SM.pin,id:9000000001,since:c.i,brk:c.bo!=null,brkSince:c.bo||null,brkMins:c.b||0,ask:c.ask||null}:(c&&c.na?{on:true,onClock:false,pin:SM.pin,noAnswer:c.na}:{on:true,onClock:false,pin:SM.pin});}
  if(what==='kiosk'){
    var rows=[];(WEEK[SELECTED||today()]||WEEK[today()]||[]).forEach(function(s,i){if(!s.emp||rows.some(function(r){return r.n===s.emp;}))return;
      rows.push({id:1000+i,n:s.emp,s:fmtT(s.start),e:fmtT(s.end),st:(S.kst||{})[1000+i]||'out',since:(S.ksince||{})[1000+i]||''});});
    if(!rows.length)EX.forEach(function(x){rows.push({id:x[0],n:x[1],s:'17:00',e:'23:00',st:(S.kst||{})[x[0]]||'out',since:(S.ksince||{})[x[0]]||''});});
    return {now:nowLon(),people:rows};}
  if(what==='clock'){var k=SM.ck;return k?[{id:9000000001,emp:smpMe(),src:'p',di:14,'do':k.o?22:null,ns:0,au:0,na:k.na?1:0,by:'',brk:k.b||0,'in':k.i,out:k.o||null,end:null,hist:(k.h||[]).slice()}]:[];}
  if(what==='hol'){smpHol();var bal={};EX.forEach(function(x){bal[x[0]]=smpBal(x[0]);});
    return {sw:1,year:smpYear(),cfg:{year:SM.cfg.year,days:SM.cfg.days},list:SM.hol.filter(function(x){return x.e!==900;}),dep:[],bal:bal,left:0,names:EX};}
  if(what==='myhol'){smpHol();return {sw:1,year:smpYear(),bal:smpBal(900),building:0,list:SM.hol.filter(function(x){return x.e===900;}),dep:[]};}
  if(what==='cfg'){SM.cfg.year=smpYear().m;return {cfg:SM.cfg,store:{main:212,clock:38,clockDays:31,max:500}};}
  throw new Error('unknown view');
}
function smpPub(mon){
  var m=SM.pub[mon];if(!m||!m.on)return {sw:1,on:0,n:m?m.n:0};
  var o={sw:1,on:1,n:m.n,at:m.at,by:m.by};
  o.mine=m.who.indexOf(smpMe())>=0||m.who.some(function(w){return isMe(w);})?(m.mine||''):null;
  if(atLeast('mgr')){o.seen=m.seen.slice();o.wait=m.who.filter(function(w){return !m.seen.some(function(x){return x[0]===w;});});}
  return o;
}
function smpSave(op,b){
  var t=nowLon();
  if(op==='cfg'){var c=b.cfg||{};['rota','hol','early','year','days'].forEach(function(k){if(c[k]!=null)SM.cfg[k]=c[k];});
    if(c.clock)Object.assign(SM.cfg.clock,c.clock);if(c.loc)Object.assign(SM.cfg.loc,c.loc);if(c.still)Object.assign(SM.cfg.still,c.still);
    SMP_SW.rota=SM.cfg.rota?1:0;SMP_SW.hol=SM.cfg.hol?1:0;SMP_SW.clockMode=SM.cfg.clock.mode;SMP_SW.clock=SM.cfg.clock.mode==='off'?0:1;SMP_SW.loc=SM.cfg.loc.mode;return {cfg:SM.cfg};}
  if(op==='pub'){var who=[];Object.keys(b.days||{}).forEach(function(d){(b.days[d]||[]).forEach(function(s){if(s.emp&&who.indexOf(s.emp)<0)who.push(s.emp);});});
    if(!who.length)throw new Error('There is nothing on this week yet.');
    var old=SM.pub[b.mon]||{};SM.pub[b.mon]={on:1,n:(old.n||0)+1,at:t,by:first(smpMe()),who:who,seen:[],mine:'',days:JSON.parse(JSON.stringify(b.days))};
    return {mon:b.mon,n:SM.pub[b.mon].n,at:t,by:first(smpMe()),people:who.length,changed:b._changed==null?who.length:b._changed,told:b.tell==='none'?0:(b.tell==='all'||b._changed==null?who.length:b._changed),pushed:0};}
  if(op==='puboff'){if(SM.pub[b.mon])SM.pub[b.mon].on=0;return {mon:b.mon,on:0};}
  if(op==='remind'){var m=SM.pub[b.mon];return {mon:b.mon,asked:m?m.who.length-m.seen.length:0,pushed:0};}
  if(op==='seen'){var m2=SM.pub[b.mon];if(m2){m2.mine=t;m2.seen.push([smpMe(),t]);}return {mon:b.mon,seen:t};}
  if(op==='in'){if(SM.ck&&SM.ck.o==null)throw new Error('You are already clocked in.');SM.ck={i:t+':00',b:0};return smpGet('me');}
  if(op==='bs'){SM.ck.bo=t+':00';return smpGet('me');}
  if(op==='be'){SM.ck.b=(SM.ck.b||0)+Math.max(1,Math.round((Date.parse(t)-Date.parse(SM.ck.bo))/6e4));delete SM.ck.bo;return smpGet('me');}
  if(op==='out'){var c2=SM.ck;c2.o=t+':00';var h=Math.max(0,(Date.parse(c2.o)-Date.parse(c2.i))/36e5-(c2.b||0)/60);
    return {on:true,onClock:false,pin:SM.pin,done:{id:9000000001,start:c2.i,end:c2.o,hours:Math.round(h*100)/100,breakMins:c2.b||0}};}
  if(op==='still'){var k2=SM.ck;if(!k2)throw new Error('You are not clocked in.');k2.h=k2.h||[];
    if(b.ans==='back'){if(!k2.na)throw new Error('That was too long ago to put back. Tell your manager when you really left.');delete k2.o;delete k2.na;k2.h.push({at:t+':00',k:'r',m:null});return smpGet('me');}
    if(k2.o!=null)throw new Error('You are not clocked in.');
    if(b.ans==='yes'){delete k2.ask;k2.h.push({at:t+':00',k:'y',m:14});return smpGet('me');}
    delete k2.ask;k2.h.push({at:t+':00',k:'n',m:14});return smpSave('out',{});}
  if(op==='pinset'){if(!/^\d{4}$/.test(b.pin||''))throw new Error('A PIN is four numbers.');if(/^(\d)\1{3}$/.test(b.pin)||b.pin==='1234'||b.pin==='4321')throw new Error('Choose a PIN that is harder to guess.');SM.pin=true;return {pin:true};}
  if(op==='kiosk'){if(!/^\d{4}$/.test(b.pin||''))throw new Error('That PIN is not right.');S.kst=S.kst||{};var st=S.kst[b.eid]||'out';
    if(b.step==='in')st='in';else if(b.step==='out')st='out';else if(b.step==='bs')st='brk';else if(b.step==='be')st='in';
    S.ksince=S.ksince||{};if(b.step==='in')S.ksince[b.eid]=t;
    S.kst[b.eid]=st;var o={on:true,onClock:st!=='out',brk:st==='brk',since:t+':00',n:b._n||''};if(b.step==='out')o.done={hours:6.5,breakMins:30,start:t,end:t};return o;}
  if(op==='ckadd'||op==='ckvoid'||op==='pinreset')return {ok:1};
  smpHol();
  var find=function(id){var it=SM.hol.filter(function(x){return x.id===id;})[0];if(!it)throw new Error('not found');return it;};
  if(op==='holask'){var f=b.from,to=b.to||b.from;if(to<f)throw new Error('The last day is before the first day.');
    var it={id:'s'+Date.now(),e:900,who:smpMe(),f:f,t:to,k:b.kind==='u'?'u':'h',n:holDays(f,to),s:'p',note:b.note||'',ts:t};SM.hol.push(it);return it;}
  if(op==='holdecide'){var d=find(b.id);d.s=b.ok?'a':'d';d.by=first(smpMe());d.at=t;if(b.ok&&b.days!=null&&b.days!=='')d.n=+b.days;if(b.ok&&b.hours!=null&&b.hours!=='')d.h=+b.hours;return d;}
  if(op==='holcancel'){var c3=find(b.id);c3.s='c';return c3;}
  if(op==='holadd'){var nm=(EX.filter(function(x){return x[0]===+b.eid;})[0]||[])[1]||'';var it2={id:'s'+Date.now(),e:+b.eid,who:nm,f:b.from,t:b.to||b.from,k:b.kind==='u'?'u':'h',n:b.days!==''&&b.days!=null?+b.days:holDays(b.from,b.to||b.from),s:'a',note:b.note||'',by:first(smpMe()),at:t,ts:t,add:1};
    if(b.hours!==''&&b.hours!=null)it2.h=+b.hours;SM.hol.push(it2);return it2;}
  if(op==='holallow'){if(b.m===''||b.m==null)delete SM.allow[b.eid];else SM.allow[b.eid]={m:b.m,d:+b.d||0,open:+b.open||0,note:b.note||''};return {eid:b.eid,allow:SM.allow[b.eid]||null};}
  throw new Error('unknown step');
}
function holDays(f,t){var d=Math.round((Date.parse(t+'T12:00:00Z')-Date.parse(f+'T12:00:00Z'))/864e5)+1;return Math.floor(d/7)*5+Math.min(d%7,5);}

/* ---------- styles ---------- */
function css(){
  if($('ow-css'))return;
  var st=document.createElement('style');st.id='ow-css';
  st.textContent=[
  '.ow-strip{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--glass);font-size:13px;font-weight:600;line-height:1.4}',
  '.ow-strip.on{border-color:color-mix(in srgb,var(--good) 55%,var(--line))}',
  '.ow-strip .t{flex:1 1 260px;min-width:0}.ow-strip .t b{font-weight:800}.ow-strip .t small{display:block;color:var(--dim);font-size:12px;font-weight:600;margin-top:2px}',
  '.ow-strip .a{display:flex;flex-wrap:wrap;gap:6px}.ow-strip .btn{min-height:40px}',
  '.ow-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--good);margin-right:7px;vertical-align:1px}',
  '.ow-dot.off{background:var(--faint)}',
  '.ow-ex{display:inline-block;font:800 9.5px var(--disp);letter-spacing:.1em;padding:2px 6px;border-radius:5px;border:1px solid currentColor;opacity:.7;margin-left:6px;vertical-align:1px}',
  '.ow-list{margin:10px 0 0;padding:0;list-style:none;max-height:38vh;overflow:auto;border-top:1px solid var(--sep)}',
  '.ow-list li{display:flex;gap:10px;justify-content:space-between;align-items:baseline;padding:9px 2px;border-bottom:1px solid var(--sep);font-size:13.5px}',
  '.ow-list li b{font-weight:700;flex:0 0 34%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ow-list li span{flex:1;color:var(--dim);font-size:12.5px;text-align:right}',
  '.ow-nums{display:flex;gap:10px;margin:12px 0 4px}.ow-nums div{flex:1;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--field)}',
  '.ow-nums b{display:block;font:700 22px var(--disp);letter-spacing:-.02em;font-variant-numeric:tabular-nums}.ow-nums span{font-size:11.5px;font-weight:650;color:var(--dim)}',
  '.ow-opt{display:flex;flex-direction:column;gap:6px;margin:12px 0}.ow-opt label{display:flex;gap:10px;align-items:center;padding:11px 12px;border:1px solid var(--line);border-radius:12px;font-size:13.5px;font-weight:650;cursor:pointer;min-height:44px}',
  '.ow-opt input{accent-color:var(--txt);width:18px;height:18px;flex:none}',
  '.ow-big{width:100%;padding:15px;font-size:15.5px;font-weight:800;min-height:52px}',
  '.ow-seen{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin-bottom:12px;padding:14px 16px;border-radius:18px;background:var(--txt);color:var(--bg)}',
  '.ow-seen .t{flex:1 1 200px;font-size:14px;font-weight:700;line-height:1.4}.ow-seen .t small{display:block;font-size:12.5px;font-weight:600;opacity:.75;margin-top:2px}',
  '.ow-seen .btn{background:var(--bg);color:var(--txt);border-color:var(--bg);font-weight:800;min-height:44px;padding:0 18px}',
  '.ow-seen .btn.q{background:transparent;color:var(--bg);border-color:color-mix(in srgb,var(--bg) 45%,transparent)}',
  /* the clock card */
  '.ow-cbtn{display:flex;gap:8px;margin-top:16px}.ow-cbtn button{flex:1;min-height:56px;border-radius:15px;border:1.5px solid color-mix(in srgb,currentColor 45%,transparent);background:transparent;color:inherit;font:800 15.5px var(--disp);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px}',
  '.ow-cbtn button.main{background:currentColor;border-color:currentColor}.ow-cbtn button.main span,.ow-cbtn button.main .svgi{color:var(--ow-inv,#111);mix-blend-mode:normal}',
  '.ow-cbtn button:disabled{opacity:.55}.ow-cbtn .svgi{width:18px;height:18px}',
  '.ow-cline{margin:12px 0 0;font-size:12.5px;font-weight:600;opacity:.75;line-height:1.45}',
  '.ow-clink{background:none;border:0;color:inherit;font:700 12.5px var(--disp);text-decoration:underline;cursor:pointer;padding:10px 0 0;min-height:40px;opacity:.85}',
  '.ow-brk{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:99px;font:800 10.5px var(--disp);letter-spacing:.06em;background:color-mix(in srgb,currentColor 18%,transparent)}',
  '.ow-pin{display:flex;gap:10px;justify-content:center;margin:16px 0 6px}.ow-pin i{width:16px;height:16px;border-radius:50%;border:2px solid var(--txt);opacity:.35}.ow-pin i.f{background:var(--txt);opacity:1}',
  '.ow-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:300px;margin:10px auto 0}.ow-pad button{min-height:62px;border-radius:16px;border:1px solid var(--line);background:var(--field);color:var(--txt);font:700 24px var(--disp);cursor:pointer}',
  '.ow-pad button.x{font-size:13px;font-weight:800;background:transparent}',
  /* the tablet at the door */
  '#ow-kiosk{position:fixed;inset:0;z-index:400;background:var(--bg);color:var(--txt);display:flex;flex-direction:column;overflow:hidden}',
  '.owk-top{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:22px 28px 14px;border-bottom:1px solid var(--line)}',
  '.owk-top h1{margin:0;font:600 30px var(--serif,serif);letter-spacing:-.01em}.owk-top h1 small{display:block;font:650 13px var(--disp);color:var(--dim);letter-spacing:0;margin-top:4px}',
  '.owk-clock{font:600 54px var(--disp);letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1}.owk-clock small{display:block;font:650 13px var(--disp);color:var(--dim);letter-spacing:0;text-align:right;margin-top:6px}',
  '.owk-body{flex:1;overflow:auto;padding:18px 28px 28px}',
  '.owk-q{width:100%;max-width:420px;min-height:50px;margin-bottom:16px;padding:0 16px;border-radius:14px;border:1px solid var(--line);background:var(--glass);color:var(--txt);font:600 15px var(--body,inherit);-webkit-appearance:none;appearance:none}',
  '.owk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}',
  '.owk-p{display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border-radius:18px;border:1px solid var(--line);background:var(--glass);color:var(--txt);cursor:pointer;min-height:78px;font:inherit}',
  '.owk-p .av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font:800 15px var(--disp);background:var(--field);border:1px solid var(--line);flex:none}',
  '.owk-p b{display:block;font:700 16px var(--disp)}.owk-p small{display:block;font-size:12.5px;font-weight:600;color:var(--dim);margin-top:2px}',
  '.owk-p.k-in{border-color:color-mix(in srgb,var(--good) 60%,var(--line))}.owk-p.k-in .av{background:var(--good);color:#06281b;border-color:var(--good)}',
  '.owk-p.k-brk{border-color:color-mix(in srgb,var(--tamb,#E9B949) 70%,var(--line))}.owk-p.k-brk .av{background:var(--tamb,#E9B949);color:#2b1f00;border-color:var(--tamb,#E9B949)}',
  '.owk-h{font:800 11px var(--disp);letter-spacing:.1em;text-transform:uppercase;color:var(--dim);margin:20px 0 10px}',
  '.owk-foot{padding:12px 28px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;align-items:center;font-size:12.5px;font-weight:600;color:var(--dim)}',
  '.owk-win{position:absolute;inset:0;background:color-mix(in srgb,var(--bg) 88%,transparent);display:grid;place-items:center;padding:20px}',
  '.owk-card{width:min(420px,100%);background:var(--bg);border:1px solid var(--line);border-radius:26px;padding:24px;box-shadow:0 30px 80px rgba(0,0,0,.35);text-align:center}',
  '.owk-card h2{margin:0 0 4px;font:600 26px var(--serif,serif)}.owk-card p{margin:4px 0 0;font-size:14px;font-weight:600;color:var(--dim);line-height:1.45}',
  '.owk-card .err{color:var(--warn);min-height:20px;margin-top:10px;font-weight:700}',
  '.owk-acts{display:flex;flex-direction:column;gap:10px;margin-top:18px}.owk-acts .btn{min-height:58px;font-size:16.5px;font-weight:800}',
  /* holiday */
  '.ow-bal{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:4px 0 12px}.ow-bal div{padding:10px 8px;border-radius:12px;background:var(--field);border:1px solid var(--line);text-align:center}',
  '.ow-bal b{display:block;font:700 21px var(--disp);letter-spacing:-.02em;font-variant-numeric:tabular-nums}.ow-bal span{font-size:10.5px;font-weight:700;color:var(--dim);letter-spacing:.03em}',
  '.ow-bal .left{background:var(--txt);color:var(--bg);border-color:var(--txt)}.ow-bal .left span{color:inherit;opacity:.75}',
  '.ow-hrow{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:11px 2px;border-top:1px solid var(--sep);font-size:13.5px;font-weight:600}',
  '.ow-hrow .w{color:var(--dim);font-size:12.5px;font-weight:600;margin-top:2px}.ow-hrow .r{display:flex;gap:6px;align-items:center;flex:none}',
  '.ow-tag{font:800 10px var(--disp);letter-spacing:.06em;padding:3px 8px;border-radius:99px;border:1px solid var(--line);white-space:nowrap}',
  '.ow-tag.p{background:var(--tamb,#E9B949);color:#2b1f00;border-color:transparent}.ow-tag.a{background:var(--good);color:#06281b;border-color:transparent}.ow-tag.d,.ow-tag.c{opacity:.6}',
  '.ow-x{background:none;border:0;color:var(--dim);font:700 12px var(--disp);text-decoration:underline;cursor:pointer;min-height:36px;padding:0 4px}',
  '.ow-form label{display:block;font-size:12px;font-weight:700;color:var(--dim);margin:12px 0 5px}.ow-form input,.ow-form select,.ow-form textarea{width:100%;min-height:46px}',
  '.ow-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
  '.ow-kind{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ow-kind button{min-height:48px;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--txt);font:700 13.5px var(--disp);cursor:pointer}',
  '.ow-kind button[aria-pressed="true"]{background:var(--txt);color:var(--bg);border-color:var(--txt)}',
  /* the manager\'s holiday page */
  '.owh h2{font:600 26px var(--serif,serif);margin:0 0 2px}.owh .sub{color:var(--dim);font-size:13px;font-weight:600;margin:0 0 16px;line-height:1.45}',
  '.owh-tabs{margin-bottom:14px}',
  '.owh-req{border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin-bottom:10px;background:var(--glass)}',
  '.owh-req .h{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.owh-req .h b{font:700 15.5px var(--disp)}.owh-req .h span{font-size:12px;font-weight:700;color:var(--dim)}',
  '.owh-req .d{font:600 20px var(--disp);letter-spacing:-.01em;margin:6px 0 2px}.owh-req .m{font-size:12.5px;font-weight:600;color:var(--dim);line-height:1.45}',
  '.owh-req .f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}.owh-req .f label{font-size:12px;font-weight:700;color:var(--dim)}',
  '.owh-req .f input{width:76px;min-height:42px;text-align:center}.owh-req .f .btn{min-height:42px}',
  '.owh-cal{overflow:auto;border:1px solid var(--line);border-radius:16px;background:var(--glass)}',
  '.owh-cal table{border-collapse:collapse;width:100%;min-width:760px;font-size:12px}',
  '.owh-cal th,.owh-cal td{padding:0;border-bottom:1px solid var(--sep);height:34px}',
  '.owh-cal th.n,.owh-cal td.n{position:sticky;left:0;background:var(--bg);text-align:left;padding:0 12px;font-weight:700;white-space:nowrap;z-index:1;min-width:120px}',
  '.owh-cal th{font:700 10.5px var(--disp);color:var(--dim);text-align:center;min-width:22px}.owh-cal th.m{text-align:left;padding-left:6px;letter-spacing:.08em;text-transform:uppercase}',
  '.owh-cal th.we,.owh-cal td.we{background:color-mix(in srgb,var(--txt) 4%,transparent)}.owh-cal th.td{color:var(--txt);box-shadow:inset 0 -2px 0 var(--txt)}',
  '.owh-cal td i{display:block;height:18px;margin:0 -0.5px}.owh-cal td i.a{background:var(--txt)}.owh-cal td i.p{background:repeating-linear-gradient(135deg,var(--tamb,#E9B949) 0 5px,transparent 5px 9px);border:1px solid var(--tamb,#E9B949)}',
  '.owh-cal td i.u{background:color-mix(in srgb,var(--txt) 38%,transparent)}.owh-cal td i.s{border-radius:9px 0 0 9px;margin-left:2px}.owh-cal td i.e{border-radius:0 9px 9px 0;margin-right:2px}.owh-cal td i.s.e{border-radius:9px}',
  '.owh-leg{display:flex;flex-wrap:wrap;gap:6px 16px;margin:10px 2px 0;font-size:12px;font-weight:650;color:var(--dim)}.owh-leg i{display:inline-block;width:22px;height:10px;border-radius:5px;margin-right:6px;vertical-align:-1px}',
  '.owh-t{width:100%;border-collapse:collapse;font-size:13px}.owh-t th{font:700 10.5px var(--disp);letter-spacing:.07em;text-transform:uppercase;color:var(--dim);text-align:right;padding:8px 10px;border-bottom:1px solid var(--line)}',
  '.owh-t th:first-child,.owh-t td:first-child{text-align:left}.owh-t td{padding:11px 10px;border-bottom:1px solid var(--sep);text-align:right;font-variant-numeric:tabular-nums;font-weight:600}',
  '.owh-t td b{font-weight:800}.owh-t td small{display:block;color:var(--dim);font-size:11.5px;font-weight:600}.owh-t tr.ns td{color:var(--dim)}',
  '.owh-t .btn{min-height:36px;padding:0 12px;font-size:12px}',
  '.owh-wrap{overflow:auto;border:1px solid var(--line);border-radius:16px;background:var(--glass)}',
  /* settings */
  '.ows .msrow .lb small{display:block;color:var(--dim);font-size:12px;font-weight:600;margin-top:2px;max-width:56ch;line-height:1.4}',
  '.ows .seg button{min-height:38px}',
  '.ows-who{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}.ows-who button{min-height:36px;padding:0 12px;border-radius:99px;border:1px solid var(--line);background:var(--field);color:var(--txt);font:650 12.5px var(--disp);cursor:pointer}',
  '.ows-who button[aria-pressed="true"]{background:var(--txt);color:var(--bg);border-color:var(--txt)}',
  '.ows-meter{height:8px;border-radius:4px;background:var(--field);border:1px solid var(--line);overflow:hidden;margin-top:6px;min-width:160px}.ows-meter i{display:block;height:100%;background:var(--txt)}',
  '.clk.own{background:transparent;border:1px solid currentColor}button.clk.own{font-family:inherit;cursor:pointer;line-height:inherit}button.clk.own:hover{background:var(--field)}',
  '.ow-still{flex-direction:column}#xm-body .ow-cbtn{color:var(--txt);--ow-inv:var(--bg,#F4F1EA)}',
  '.ow-hist{list-style:none;margin:10px 0 4px;padding:0;border-top:1px solid var(--line)}.ow-hist li{display:flex;gap:14px;padding:10px 2px;border-bottom:1px solid var(--line);font-size:14px;align-items:baseline}.ow-hist b{font:700 13.5px var(--mono);min-width:46px}.ow-hist span{flex:1}',
  'html[data-theme] .owh>h2,html[data-theme] .owk-card h2{text-transform:none;letter-spacing:-.01em;font-weight:600;color:var(--txt);font-family:var(--serif,serif)}',
  '@media (max-width:640px){.owk-top{padding:16px 16px 12px}.owk-clock{font-size:38px}.owk-body{padding:14px 16px 20px}.owk-grid{grid-template-columns:1fr 1fr}.ow-bal{grid-template-columns:repeat(2,1fr)}.ow-two{grid-template-columns:1fr}.owk-top h1{font-size:23px}}'
  ].join('\n');
  document.head.appendChild(st);
}
var exTag=function(){return isLive()?'':'<span class="ow-ex">EXAMPLE</span>';};

/* =====================================================================
   1. PUBLISH
   ===================================================================== */
function week(mon,info){
  if(info!==undefined)S.pub[mon]=info||null;
  try{paintSeen();builder();}catch(e){}
}
function pubOf(mon){
  if(!isLive())return smpPub(mon);
  return S.pub[mon]||null;
}
function loadPub(mon){return get('pub',{mon:mon}).then(function(p){S.pub[mon]=p;return p;});}
/* each person's week as text, to say what changes for whom */
function sigOf(days){
  var sig={};
  Object.keys(days||{}).sort().forEach(function(d){(days[d]||[]).forEach(function(s){
    if(!s.emp)return;
    var t=(s.segs||[]).filter(function(g){return g.s&&g.e;}).map(function(g){return g.s+'–'+g.e;}).join(' + ');
    if(!t)return;
    (sig[s.emp]=sig[s.emp]||{})[d]=(sig[s.emp][d]?sig[s.emp][d]+' + ':'')+t;});});
  return sig;
}
function diffWeek(draft,liveDays){
  var a=sigOf(liveDays),b=sigOf(draft),names=Object.keys(Object.assign({},a,b)).sort(),out=[];
  names.forEach(function(n){
    var x=a[n]||{},y=b[n]||{},ds=Object.keys(Object.assign({},x,y)).sort(),ch=[];
    ds.forEach(function(d){var day=DOW[(new Date(d+'T12:00:00Z').getUTCDay()+6)%7];
      if(x[d]===y[d])return;
      if(!x[d])ch.push(day+' '+y[d]+' new');else if(!y[d])ch.push(day+' off');else ch.push(day+' '+x[d]+' → '+y[d]);});
    if(ch.length)out.push([n,ch]);});
  return {changes:out,people:Object.keys(b).length,shifts:Object.keys(b).reduce(function(t,n){return t+Object.keys(b[n]).length;},0)};
}
function liveDaysAsDraft(){var o={},mon=ROTAMON||monday(today());for(var i=0;i<7;i++){var d=addDays(mon,i);o[d]=bFromWeek(WEEK[d]);}return o;}
function isLiveMode(){var b=document.querySelector('#b-mode button[data-m="live"]');return !!(b&&b.getAttribute('aria-pressed')==='true');}
function builder(){
  css();
  var host=$('v-build');if(!host)return;
  var el=$('ow-bstrip');
  if(!el){el=document.createElement('div');el.id='ow-bstrip';var bw=$('b-warn');if(!bw)return;bw.parentNode.insertBefore(el,bw);}
  if(!atLeast('mgr')||!ready()||!sw().rota){el.innerHTML='';return;}
  var mon=ROTAMON||monday(today()),p=pubOf(mon),hasDraft=!!(DRAFT&&DRAFT.mon===mon&&Object.values(DRAFT.days||{}).some(function(l){return l.length;}));
  if(isLive()&&p===undefined){el.innerHTML='';return;}
  var mn=$('b-modenote');
  if(mn&&p&&p.on&&!BLOADING)mn.textContent=isLiveMode()?'what the team sees now, published from here. Click any shift to plan changes in a draft':'your plan. Deputy never changes from here';
  if(p&&p.on){
    var seen=(p.seen||[]).length,all=seen+(p.wait||[]).length;
    el.innerHTML='<div class="ow-strip on"><div class="t"><b><span class="ow-dot"></span>The team sees La Cuadrilla\'s rota for this week</b>'+exTag()+
      '<small>Version '+E(p.n)+', published '+dwm(String(p.at).slice(0,10))+' at '+hm(p.at)+' by '+E(p.by)+'. Seen by '+seen+' of '+all+'.</small></div>'+
      '<div class="a"><button class="btn" data-ow="pubwho">Who has seen it</button>'+((p.wait||[]).length?'<button class="btn" data-ow="pubremind">Remind the rest</button>':'')+
      '<button class="btn gold" data-ow="pubopen"'+(hasDraft?'':' disabled title="Open My draft to change the week"')+'>Publish changes</button></div></div>';
  }else{
    el.innerHTML='<div class="ow-strip"><div class="t"><b><span class="ow-dot off"></span>The team sees Deputy\'s rota for this week</b>'+exTag()+
      '<small>'+(hasDraft?'Publish your draft and the team gets it from La Cuadrilla instead, with a notification. Deputy is not changed.':'Start a draft (My draft, above), then publish it to the team from here.')+'</small></div>'+
      '<div class="a"><button class="btn gold" data-ow="pubopen"'+(hasDraft?'':' disabled')+'>Publish to the team</button></div></div>';
  }
}
function pubOpen(){
  var mon=ROTAMON||monday(today());
  if(!(DRAFT&&DRAFT.mon===mon)){toast('Open My draft first');return;}
  var p=pubOf(mon)||{},df=diffWeek(DRAFT.days,liveDaysAsDraft()),first1=!(p&&p.on);
  S.pubDf=df;
  var warn=($('b-wbtn')&&$('b-wbtn').textContent||'').trim();
  if(/all inside/i.test(warn))warn='';
  var rows=df.changes.slice(0,40).map(function(c){return '<li><b title="'+E(c[0])+'">'+E(c[0])+'</b><span>'+E(c[1].join(' · '))+'</span></li>';}).join('');
  openSheet(first1?'Publish this week to the team':'Publish the changes',
    '<p class="sheetp">'+(first1?'From now on the team sees this week from La Cuadrilla, not from Deputy. Nothing is changed in Deputy.':'The team sees the new version straight away. Nothing is changed in Deputy.')+'</p>'+
    '<div class="ow-nums"><div><b>'+df.people+'</b><span>people on the week</span></div><div><b>'+df.shifts+'</b><span>working days</span></div><div><b>'+df.changes.length+'</b><span>'+(first1?'differ from Deputy':'with a change')+'</span></div></div>'+
    (warn?'<p class="sheetp" style="color:var(--dim)">The Builder shows: '+E(warn)+'. Worth a look before you publish.</p>':'')+
    (rows?'<ul class="ow-list">'+rows+'</ul>':'<p class="sheetp" style="color:var(--dim)">'+(first1?'This draft is the same as the rota in Deputy.':'Nothing differs from what the team already has.')+'</p>')+
    '<div class="ow-opt" role="radiogroup" aria-label="Who gets a notification">'+
      '<label><input type="radio" name="ow-tell" value="'+(first1?'all':'changed')+'" checked>'+(first1?'Tell everyone on this week':'Tell only the people whose shifts change')+'</label>'+
      (first1?'':'<label><input type="radio" name="ow-tell" value="all">Tell everyone on this week</label>')+
      '<label><input type="radio" name="ow-tell" value="none">Publish quietly, no notification</label></div>'+
    '<button class="btn gold ow-big" data-ow="pubgo">'+(first1?'Publish to the team':'Publish version '+((+p.n||0)+1))+'</button>'+
    '<p class="note" style="text-align:left;margin:12px 2px 0">Each person is asked to tap Seen. You can take the week back at any time and the team sees Deputy\'s rota again.'+(first1?'':' <button class="ow-x" data-ow="puboff">Take this week back</button>')+'</p>');
}
function pubGo(btn){
  var mon=ROTAMON||monday(today()),tell=(document.querySelector('input[name="ow-tell"]:checked')||{}).value||'changed';
  btn.disabled=true;btn.textContent='Publishing…';
  var days={};for(var i=0;i<7;i++){var d=addDays(mon,i);days[d]=(DRAFT.days[d]||[]).map(function(s){return {emp:s.emp,venue:s.venue,note:s.note||'',segs:(s.segs||[]).map(function(g){return {a:g.a,s:g.s,e:g.e,v:g.v};})};});}
  save('pub',{mon:mon,days:days,tell:tell,_changed:S.pubDf?S.pubDf.changes.length:null}).then(function(r){
    closeSheet();
    toast('Published, version '+r.n+'. '+(r.told?people(r.told)+' told.':'Nobody was notified.'));
    if(!isLive()){smpApply(mon);S.pub[mon]=smpPub(mon);bSetMode('live');renderAll(SELECTED);return;}
    BMODEW[mon]='live';
    return loadWeek(mon,SELECTED);
  }).catch(function(e){btn.disabled=false;btn.textContent='Try again';fail(e);});
}
/* the sample: a published draft becomes the week everybody sees */
function smpApply(mon){
  var m=SM.pub[mon];if(!m||!m.on)return;
  Object.keys(m.days).forEach(function(d){
    var out=[];(m.days[d]||[]).forEach(function(s){(s.segs||[]).forEach(function(g){if(!g.s||!g.e)return;
      var end=g.e<=g.s?addDays(d,1):d;
      out.push({emp:s.emp,area:g.a||'',venue:g.v||s.venue,start:d+'T'+g.s+':00',end:end+'T'+g.e+':00',comment:s.note||'',open:!s.emp,published:true});});});
    WEEK[d]=out;});
}
function pubWho(){
  var mon=ROTAMON||monday(today()),p=pubOf(mon);if(!p||!p.on)return;
  var seen=(p.seen||[]).slice().sort(function(a,b){return a[1]<b[1]?1:-1;}),wait=p.wait||[];
  openSheet('Who has seen the rota',
    '<p class="sheetp">Version '+E(p.n)+' for the '+wkTxt(mon)+'.'+exTag()+'</p>'+
    '<div class="ow-nums"><div><b>'+seen.length+'</b><span>have tapped Seen</span></div><div><b>'+wait.length+'</b><span>not yet</span></div></div>'+
    (wait.length?'<h2 class="sec ns" style="margin-top:14px">Not yet</h2><ul class="ow-list">'+wait.map(function(w){return '<li><b>'+E(w)+'</b><span>waiting</span></li>';}).join('')+'</ul>':'')+
    (seen.length?'<h2 class="sec ns" style="margin-top:14px">Seen</h2><ul class="ow-list">'+seen.map(function(x){return '<li><b>'+E(x[0])+'</b><span>'+dwm(String(x[1]).slice(0,10))+' at '+hm(x[1])+'</span></li>';}).join('')+'</ul>':'')+
    (wait.length?'<button class="btn gold ow-big" style="margin-top:14px" data-ow="pubremind">Remind the '+(wait.length===1?'one who has not':wait.length+' who have not')+'</button>':'')+
    '<p class="note" style="text-align:left;margin:12px 2px 0"><button class="ow-x" data-ow="puboff">Take this week back</button> and the team sees Deputy\'s rota again.</p>');
}
function pubRemind(btn){
  var mon=ROTAMON||monday(today());btn.disabled=true;
  save('remind',{mon:mon}).then(function(r){toast(r.asked?'Reminder sent to '+people(r.asked)+'.':'Everybody has seen it.');closeSheet();}).catch(function(e){btn.disabled=false;fail(e);});
}
function pubOff(btn){
  if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='Sure? Tap again';setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;btn.textContent='Take this week back';}},4000);return;}
  var mon=ROTAMON||monday(today());
  save('puboff',{mon:mon}).then(function(){closeSheet();toast('Taken back. The team sees Deputy\'s rota for that week.');
    if(!isLive()){S.pub[mon]=smpPub(mon);builder();return;}
    return loadWeek(mon,SELECTED);}).catch(fail);
}
/* the team member's banner: your rota is out, tap Seen */
function seenWeeks(){
  var out=[];if(!ready()||!sw().rota)return out;
  Object.keys(isLive()?S.pub:SM.pub).sort().forEach(function(mon){var p=pubOf(mon);if(p&&p.on&&p.mine===''&&addDays(mon,6)>=today())out.push([mon,p]);});
  return out;
}
function paintSeen(){
  css();
  ['v-home','v-sched'].forEach(function(v){
    var host=$(v);if(!host)return;
    var el=host.querySelector('.ow-seenbox');
    if(!el){el=document.createElement('div');el.className='ow-seenbox';var ref=v==='v-home'?$('eh-clock'):$('sc-seg');if(!ref)return;ref.parentNode.insertBefore(el,ref);}
    var ws=isEmp()||!atLeast('mgr')?seenWeeks():[];
    el.innerHTML=ws.map(function(w){var mon=w[0],p=w[1];
      return '<div class="ow-seen"><div class="t">Your rota for the '+wkTxt(mon)+' is out'+(p.n>1?' (changed, version '+E(p.n)+')':'')+exTag()+'<small>Have a look at your shifts, then tap Seen so your manager knows you have it.</small></div>'+
        (v==='v-home'?'<button class="btn q" data-ow="seenlook" data-mon="'+E(mon)+'">My shifts</button>':'')+'<button class="btn" data-ow="seen" data-mon="'+E(mon)+'">Seen '+ic('check')+'</button></div>';}).join('');
  });
}
function seenTap(btn){
  var mon=btn.dataset.mon;btn.disabled=true;
  save('seen',{mon:mon}).then(function(r){if(isLive()&&S.pub[mon])S.pub[mon].mine=r.seen||'x';paintSeen();toast('Thank you. Your manager can see you have it.');}).catch(function(e){btn.disabled=false;fail(e);});
}

/* =====================================================================
   2. THE CLOCK
   ===================================================================== */
function clockOn(){return ready()&&!!sw().clock&&(isLive()?!!CFG.who:true);}
function loadMe(force){
  if(!clockOn())return Promise.resolve(null);
  if(S.me&&!force&&Date.now()-(S.meAt||0)<20000)return Promise.resolve(S.me);
  S.meAt=Date.now();
  return get('me').then(function(m){S.me=m;return m;}).catch(function(){return S.me;});
}
function elapsed(since){var t=Date.now()-Date.parse(since);if(!(t>=0))return '';var m=Math.floor(t/6e4);return (m>=60?Math.floor(m/60)+'<em>h</em>':'')+(m%60)+'<em>min</em>';}
/* draws the Home card when the clock is ours. Returns false to leave the old card alone. */
function clockCard(el,mine){
  if(!clockOn())return false;
  css();
  var me=S.me,sh=clockShift(mine),now=Date.now();
  var where=function(s){return E(venueOf(s)+(s.area&&s.area.toLowerCase()!==venueOf(s).toLowerCase()?' · '+s.area:''));};
  var nx=mine.find(function(s){return Date.parse(s.start)>now&&s!==sh;})||null;
  var nxTxt=nx?'Next shift '+eDay(nx.date)+', '+fmtT(nx.start)+' to '+fmtT(nx.end)+' at '+E(venueOf(nx)):'Nothing else on the rota for you yet.';
  var locNote=sw().loc==='off'?'':(sw().loc==='must'?'Your phone checks that you are at the building. Only the distance is kept.':'Your distance from the building is noted when you clock. Nothing else is kept.');
  var h;
  if(!me){h='<div class="hk">Your clock</div><div class="hv sm">One moment…</div><div class="hs">Reading the clock.</div>';
    loadMe().then(function(){if(S.me)paintClockCard();});}
  else if(me.onClock&&me.ask){
    h='<div class="hk"><span class="livedot"></span>On the clock since '+hm(me.since)+exTag()+'</div>'+
      '<div class="hv sm">Are you still working?</div>'+
      '<div class="hs">'+askLine(me.ask)+'</div>'+stillBtns();
  }
  else if(me.onClock){
    h='<div class="hk"><span class="livedot"></span>On the clock'+(me.brk?'<span class="ow-brk">ON A BREAK</span>':'')+exTag()+'</div>'+
      '<div class="hv" id="ec-timer">'+(elapsed(me.since)||'On shift')+'</div>'+
      '<div class="hs">Clocked in at '+hm(me.since)+(sh?' · '+where(sh)+'<br>Rostered until '+fmtT(sh.end):'')+(me.brkMins?'<br>Breaks so far: '+E(me.brkMins)+' min':'')+'</div>'+
      '<div class="ow-cbtn">'+(me.brk?'<button data-ow="ck" data-op="be">'+ic('clock')+'<span>End the break</span></button>':'<button data-ow="ck" data-op="bs">'+ic('moon')+'<span>Start a break</span></button>')+
      '<button class="main" data-ow="ck" data-op="out">'+ic('check')+'<span>Clock out</span></button></div>';
  }else{
    var done=me.done||null;
    if(me.noAnswer){
      h='<div class="hk">Clocked off for you'+exTag()+'</div><div class="hv sm">Off the clock at '+hm(me.noAnswer.at)+'</div>'+
        '<div class="hs">There was no answer to "Are you still working?". Still here? Tap below before '+hm(me.noAnswer.until)+' and you are back on with no gap. After that, tell your manager when you really left.</div>'+
        '<div class="ow-cbtn"><button class="main" data-ow="still" data-a="back">'+ic('clock')+'<span>I was still working</span></button></div>';
    }else if(done&&Date.now()-Date.parse(done.end)<6*3600e3){
      h='<div class="hk">Today'+exTag()+'</div><div class="hv sm">Done for today</div>'+
        '<div class="hs">Clocked out at '+hm(done.end)+' · '+num(done.hours)+' h'+(done.breakMins?' after '+E(done.breakMins)+' min of breaks':'')+'<br>'+nxTxt+'</div>'+
        '<button type="button" class="ecnb add" data-ow="cknote">'+ic('pen')+'<span>Add a few words for the manager</span></button>';
    }else if(sh){
      var started=Date.parse(sh.start)<=now,over=Date.parse(sh.end)<=now;
      h='<div class="hk">'+(sh.date===today()?'Today\'s shift':'Your shift')+exTag()+'</div>'+
        '<div class="hv">'+fmtT(sh.start)+'<em>to</em>'+fmtT(sh.end)+'</div>'+
        '<div class="hs">'+where(sh)+' · '+(over?'finished at '+fmtT(sh.end):started?'started at '+fmtT(sh.start):untilTxt(sh.start))+'</div>'+
        '<div class="ow-cbtn"><button class="main" data-ow="ck" data-op="in">'+ic('clock')+'<span>Clock in</span></button></div>';
    }else{
      h='<div class="hk">Today'+exTag()+'</div><div class="hv sm">Day off</div><div class="hs">'+nxTxt+'</div>'+
        '<div class="ow-cbtn"><button data-ow="ck" data-op="in">'+ic('clock')+'<span>Clock in anyway</span></button></div>';
    }
    if(me.auto)h+='<p class="ow-cline">Your last shift was still on the clock at 04:00, so it was closed for you. Tell your manager when you really left.</p>';
  }
  if(me){
    if(locNote&&(me.onClock||sh))h+='<p class="ow-cline">'+locNote+'</p>';
    h+='<button type="button" class="ow-clink" data-ow="pin">'+(me.pin?'Change my PIN for the tablet at the door':'Set a PIN for the tablet at the door')+'</button>';
  }
  el.innerHTML=h;meWatch();setTimeout(askCheck,0);
  /* the filled button takes the card\'s own background as its text colour */
  var cs=getComputedStyle(el);el.style.setProperty('--ow-inv',cs.backgroundColor&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'?cs.backgroundColor:'#111');
  return true;
}
function askLine(a){return (a.end?'Your shift ended at '+hm(a.end)+'. ':'')+'Answer by '+hm(a.by)+'. With no answer you are clocked off at '+hm(a.at)+'.';}
function stillBtns(){return '<div class="ow-cbtn ow-still"><button class="main" data-ow="still" data-a="yes">'+ic('check')+'<span>Yes, still working</span></button><button data-ow="still" data-a="out">'+ic('clock')+'<span>No, clock me out</span></button></div>';}
/* the question opens by itself, once for each time it is asked, whatever page the person is on */
function askCheck(){
  var me=S.me;if(!me||!me.onClock||!me.ask||S.askSeen===me.ask.at)return;
  S.askSeen=me.ask.at;
  openSheet('Are you still working?','<p class="sheetp">'+askLine(me.ask)+'</p>'+stillBtns()+
    '<p class="note" style="text-align:left;margin:12px 2px 0">Your answer and the time are kept with your shift, so your manager can see them.'+(sw().loc==='off'?'':' Your distance from the building is noted with it.')+'</p>');
}
function stillTap(btn){
  var a=btn.dataset.a,lab=btn.querySelector('span'),was=lab.textContent;
  document.querySelectorAll('[data-ow="still"]').forEach(function(x){x.disabled=true;});lab.textContent='One moment…';
  whereAmI().then(function(loc){return save('still',Object.assign({ans:a},loc));}).then(function(st){
    S.me=st;S.meAt=Date.now();closeSheet();
    toast(a==='yes'?'Thank you. You stay on the clock.':a==='back'?'Back on the clock, with no gap.':'Clocked out. '+(st.done?num(st.done.hours)+' h today.':''));
    paintClockCard();if(isLive())empClockRead(true);
  }).catch(function(e){document.querySelectorAll('[data-ow="still"]').forEach(function(x){x.disabled=false;});lab.textContent=was;fail(e);});
}
/* while somebody is on the clock the app looks again once a minute, and at once when it comes back to the screen */
function meWatch(){
  if(S.watch)return;S.watch=true;
  var look=function(force){if(document.hidden||!clockOn())return;var m=S.me;if(!force&&!(m&&(m.onClock||m.noAnswer)))return;
    var was=JSON.stringify([m&&m.onClock,m&&m.ask,m&&m.noAnswer]);
    loadMe(true).then(function(n){if(n&&JSON.stringify([n.onClock,n.ask,n.noAnswer])!==was&&typeof paintClockCard==='function')paintClockCard();askCheck();});};
  setInterval(function(){look(false);},60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)look(true);});
}
function whereAmI(){
  return new Promise(function(res){
    if(sw().loc==='off'||!navigator.geolocation||!isLive()){res({});return;}
    var done=false,fin=function(o){if(!done){done=true;res(o);}};
    navigator.geolocation.getCurrentPosition(function(p){fin({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy||0)});},function(){fin({});},{enableHighAccuracy:true,timeout:9000,maximumAge:30000});
    setTimeout(function(){fin({});},10000);
  });
}
function clockTap(btn){
  var op=btn.dataset.op;
  if(op==='out'&&!btn.dataset.armed){btn.dataset.armed='1';var sp=btn.querySelector('span'),was=sp.textContent;sp.textContent='Sure? Tap again';setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;sp.textContent=was;}},4000);return;}
  var lab=btn.querySelector('span'),was2=lab.textContent;btn.disabled=true;lab.textContent=(op==='in'||op==='out')&&sw().loc!=='off'&&isLive()?'Checking where you are…':'One moment…';
  var needLoc=op==='in'||op==='out';
  (needLoc?whereAmI():Promise.resolve({})).then(function(loc){return save(op,loc);}).then(function(st){
    S.me=st;S.meAt=Date.now();
    if(typeof MYCLOCK!=='undefined'){ECLOCKAT=0;}
    toast(op==='in'?'Clocked in at '+hm(st.since)+'. Have a good shift.':op==='out'?'Clocked out. '+num(st.done.hours)+' h today.':op==='bs'?'Break started.':'Break ended. Back on the clock.');
    paintClockCard();
    if(isLive())empClockRead(true);
  }).catch(function(e){btn.disabled=false;lab.textContent=was2;fail(e);});
}
/* the PIN pad: used on the phone to set a PIN, and on the tablet to give it */
var PIN={v:'',cb:null};
function pinHtml(){return '<div class="ow-pin" aria-label="PIN">'+[0,1,2,3].map(function(i){return '<i'+(i<PIN.v.length?' class="f"':'')+'></i>';}).join('')+'</div>'+
  '<div class="ow-pad">'+[1,2,3,4,5,6,7,8,9].map(function(n){return '<button type="button" data-ow="pk" data-k="'+n+'">'+n+'</button>';}).join('')+
  '<button type="button" class="x" data-ow="pk" data-k="x">Clear</button><button type="button" data-ow="pk" data-k="0">0</button><button type="button" class="x" data-ow="pk" data-k="b">Back</button></div>';}
function pinKey(k){
  if(k==='x')PIN.v='';else if(k==='b')PIN.v=PIN.v.slice(0,-1);else if(PIN.v.length<4)PIN.v+=k;
  var box=document.querySelector('.ow-pinbox');if(box)box.innerHTML=pinHtml();
  if(PIN.v.length===4&&PIN.cb){var v=PIN.v,cb=PIN.cb;setTimeout(function(){cb(v);},120);}
}
function pinSet(){
  PIN.v='';PIN.first=null;
  PIN.cb=function(v){
    if(!PIN.first){PIN.first=v;PIN.v='';$('ow-pinmsg').textContent='Once more, to be sure.';document.querySelector('.ow-pinbox').innerHTML=pinHtml();return;}
    if(PIN.first!==v){PIN.first=null;PIN.v='';$('ow-pinmsg').textContent='Those two did not match. Start again.';document.querySelector('.ow-pinbox').innerHTML=pinHtml();return;}
    save('pinset',{pin:v}).then(function(){if(S.me)S.me.pin=true;closeSheet();toast('PIN saved. Use it at the tablet by the door.');paintClockCard();})
      .catch(function(e){PIN.first=null;PIN.v='';$('ow-pinmsg').textContent=String(e.message||e)+' Try another.';document.querySelector('.ow-pinbox').innerHTML=pinHtml();});
  };
  openSheet('My PIN for the tablet','<p class="sheetp">Four numbers that only you know. At the tablet by the door you tap your name and type them.</p><p class="sheetp" id="ow-pinmsg" style="font-weight:700;text-align:center">Choose your PIN.</p><div class="ow-pinbox">'+pinHtml()+'</div>');
}

/* ----- the tablet at the door ----- */
var K={q:'',sel:null,msg:'',busy:false,timer:0,done:null};
function kioskOpen(){
  if(!ready()||sw().clockMode==='off'){toast('Switch the La Cuadrilla clock on in Settings first.');return;}
  css();var el=$('ow-kiosk');if(!el){el=document.createElement('div');el.id='ow-kiosk';document.body.appendChild(el);el.addEventListener('click',kioskTap);el.addEventListener('input',function(e){if(e.target.id==='owk-q'){K.q=e.target.value;kioskList();}});}
  K.sel=null;K.done=null;K.q='';
  try{location.hash='kiosk';}catch(e){}
  kioskPaint();kioskLoad();
  clearInterval(K.timer);K.timer=setInterval(function(){var c=$('owk-now');if(c)c.firstChild.nodeValue=nowLon().slice(11,16);if(!K.sel&&Date.now()-(K.at||0)>60000)kioskLoad();},15000);
}
function kioskClose(){clearInterval(K.timer);var el=$('ow-kiosk');if(el)el.remove();try{if(location.hash==='#kiosk')location.hash='';}catch(e){}}
function kioskLoad(){K.at=Date.now();return get('kiosk').then(function(d){S.kiosk=d;kioskList();}).catch(function(e){S.kioskErr=String(e.message||e);kioskList();});}
function kioskPaint(){
  var el=$('ow-kiosk');if(!el)return;var n=nowLon();
  el.innerHTML='<div class="owk-top"><h1>'+E(SITE.name||'La Cuadrilla')+'<small>Tap your name to clock in or out'+(isLive()?'':' · EXAMPLE, any four numbers work')+'</small></h1>'+
    '<div class="owk-clock" id="owk-now">'+n.slice(11,16)+'<small>'+dwm(n.slice(0,10))+'</small></div></div>'+
    '<div class="owk-body"><input type="search" class="owk-q" id="owk-q" placeholder="Find your name" aria-label="Find your name" autocomplete="off"><div id="owk-list"></div></div>'+
    '<div class="owk-foot"><span>No PIN yet? Set one in La Cuadrilla on your phone: the link under your clock card.</span><button class="btn" data-ow="kclose">Leave the clock screen</button></div><div id="owk-win"></div>';
  kioskList();
}
function kioskList(){
  var el=$('owk-list');if(!el)return;
  if(!S.kiosk){el.innerHTML='<p class="note" style="text-align:left;margin:6px">'+(S.kioskErr?E(S.kioskErr):'Reading today\'s rota…')+'</p>';return;}
  var q=K.q.trim().toLowerCase(),ps=S.kiosk.people.filter(function(p){return !q||p.n.toLowerCase().indexOf(q)>=0;});
  var card=function(p){var st=p.st==='in'?(p.since?'In since '+E(p.since):'On the clock'):p.st==='brk'?'On a break':(p.s?'Shift '+E(p.s)+' to '+E(p.e):'Not on today\'s rota');
    return '<button class="owk-p '+(p.st==='out'?'':'k-'+E(p.st))+'" data-ow="kp" data-id="'+E(p.id)+'"><span class="av">'+E(ini(p.n))+'</span><span><b>'+E(p.n)+'</b><small>'+st+'</small></span></button>';};
  var on=ps.filter(function(p){return p.st!=='out';}),due=ps.filter(function(p){return p.st==='out'&&!p.x;}),rest=ps.filter(function(p){return p.st==='out'&&p.x;});
  el.innerHTML=(on.length?'<div class="owk-h">On the clock now · '+on.length+'</div><div class="owk-grid">'+on.map(card).join('')+'</div>':'')+
    (due.length?'<div class="owk-h">On today\'s rota</div><div class="owk-grid">'+due.map(card).join('')+'</div>':'')+
    (rest.length&&(q||!due.length)?'<div class="owk-h">Everybody else</div><div class="owk-grid">'+rest.map(card).join('')+'</div>':(rest.length?'<p class="note" style="text-align:left;margin:16px 2px 0">Not on today\'s rota? Type your name above.</p>':''))+
    (!ps.length?'<p class="note" style="text-align:left;margin:6px">Nobody by that name.</p>':'');
}
function kioskWin(){
  var w=$('owk-win');if(!w)return;
  if(K.done){w.innerHTML='<div class="owk-win"><div class="owk-card"><h2>'+E(K.done.t)+'</h2><p>'+E(K.done.s)+'</p><div class="owk-acts"><button class="btn gold" data-ow="kback">Done</button></div></div></div>';return;}
  if(!K.sel){w.innerHTML='';return;}
  var p=K.sel;
  if(!p.state){
    w.innerHTML='<div class="owk-win"><div class="owk-card"><h2>'+E(first(p.n))+'</h2><p>Type your PIN.</p><div class="ow-pinbox">'+pinHtml()+'</div><p class="err">'+E(K.msg)+'</p><div class="owk-acts"><button class="btn" data-ow="kback">Not me, go back</button></div></div></div>';
  }else{
    var st=p.state,acts;
    if(!st.onClock)acts='<button class="btn gold" data-ow="kdo" data-step="in">Clock in</button>';
    else if(st.brk)acts='<button class="btn gold" data-ow="kdo" data-step="be">End my break</button><button class="btn" data-ow="kdo" data-step="out">Clock out</button>';
    else acts='<button class="btn gold" data-ow="kdo" data-step="out">Clock out</button><button class="btn" data-ow="kdo" data-step="bs">Start a break</button>';
    w.innerHTML='<div class="owk-win"><div class="owk-card"><h2>Hola '+E(first(p.n))+'</h2><p>'+(st.onClock?'On the clock since '+hm(st.since)+(st.brk?', on a break now.':'.'):(p.s?'Your shift is '+E(p.s)+' to '+E(p.e)+'.':'You are not on today\'s rota.'))+'</p><p class="err">'+E(K.msg)+'</p><div class="owk-acts">'+acts+'<button class="btn" data-ow="kback">Cancel</button></div></div></div>';
  }
}
function kioskTap(e){
  e.stopPropagation();   /* the page's own tap handler must not see these: a redrawn key would count twice */
  var b=e.target.closest('[data-ow]');if(!b||b.disabled)return;var a=b.dataset.ow;
  if(a==='kclose'){if(!b.dataset.armed){b.dataset.armed='1';b.textContent='Sure? Tap again';setTimeout(function(){if(b.isConnected){delete b.dataset.armed;b.textContent='Leave the clock screen';}},4000);return;}kioskClose();return;}
  if(a==='kp'){var p=S.kiosk.people.filter(function(x){return String(x.id)===b.dataset.id;})[0];if(!p)return;K.sel=Object.assign({},p);K.msg='';K.done=null;PIN.v='';
    PIN.cb=function(v){K.sel.pin=v;K.msg='';save('kiosk',{eid:p.id,pin:v,step:'look',_n:p.n}).then(function(st){K.sel.state=st;kioskWin();}).catch(function(er){PIN.v='';K.msg=String(er.message||er);kioskWin();});};
    kioskWin();clearTimeout(K.idle);K.idle=setTimeout(function(){K.sel=null;K.done=null;kioskWin();},45000);return;}
  if(a==='pk'){pinKey(b.dataset.k);return;}
  if(a==='kback'){K.sel=null;K.done=null;K.msg='';kioskWin();kioskLoad();return;}
  if(a==='kdo'){var step=b.dataset.step,p2=K.sel;b.disabled=true;
    save('kiosk',{eid:p2.id,pin:p2.pin,step:step,_n:p2.n}).then(function(st){
      var t=nowLon().slice(11,16);
      K.done=step==='in'?{t:'Clocked in at '+t,s:'Have a good shift, '+first(p2.n)+'.'}:step==='out'?{t:'Clocked out at '+t,s:(st.done?num(st.done.hours)+' h today'+(st.done.breakMins?', after '+st.done.breakMins+' min of breaks':'')+'. ':'')+'Thank you, '+first(p2.n)+'.'}:step==='bs'?{t:'Break started at '+t,s:'Come back to the tablet when you are back.'}:{t:'Back on the clock',s:'Break ended at '+t+'.'};
      K.sel=null;kioskWin();kioskLoad();clearTimeout(K.idle);K.idle=setTimeout(function(){K.done=null;kioskWin();},6000);
    }).catch(function(er){b.disabled=false;K.msg=String(er.message||er);kioskWin();});return;}
}
/* Times: a small tag on records that came from our own clock, and where each came from */
function chip(t){return t&&Number(t.id)>=9000000000?'<button type="button" class="clk own" data-ow="ckinfo" data-id="'+Number(t.id)+'" title="Clocked in La Cuadrilla. Tap for the record.">LA CUADRILLA CLOCK</button>':'';}
function ckDate(id){var n=('000000'+Math.floor((Number(id)-9000000000)/1000)).slice(-6);return '20'+n.slice(0,2)+'-'+n.slice(2,4)+'-'+n.slice(4,6);}
var HK={q:'Asked "Are you still working?"',y:'Answered: yes, still working',n:'Answered: clock me out',z:'No answer, clocked off',r:'Said "I was still working", back on the clock'};
function ckInfo(b){
  var id=Number(b.dataset.id),date=isLive()?ckDate(id):today(),far=function(m){return m==null?'':' · '+(m>=1000?(Math.round(m/100)/10)+' km':E(m)+' m')+' from the building';};
  openSheet('The clock record','<p class="sheetp">Reading…</p>');
  get('clock',{date:date}).then(function(list){
    var r=(list||[]).filter(function(x){return Number(x.id)===id;})[0];
    if(!r){$('xm-body').innerHTML='<p class="sheetp">This record is no longer there.</p>';return;}
    var src=r.src==='k'?'on the tablet at the door':r.src==='m'?'added by hand'+(r.by?' by '+E(r.by):''):'on their phone';
    var rows=[[r['in'],'Clocked in '+src+far(r.di)]];
    (r.hist||[]).forEach(function(x){rows.push([x.at,x.k==='z'&&r.out?'No answer in time. Clocked off from '+hm(r.out):(HK[x.k]||E(x.k))+far(x.m)]);});
    if(r.out&&!r.na)rows.push([r.out,r.au?'Closed by the 04:00 rule':'Clocked out'+far(r['do'])]);
    rows.sort(function(a,c){return a[0]<c[0]?-1:a[0]>c[0]?1:0;});
    $('xm-body').innerHTML='<p class="sheetp"><b>'+E(r.emp)+'</b>'+exTag()+' · '+dwm(date)+(r.end?' · rostered until '+hm(r.end):'')+(r.ns?' · no shift on the rota':'')+'</p>'+
      '<ul class="ow-hist">'+rows.map(function(x){return '<li><b>'+hm(x[0])+'</b><span>'+x[1]+'</span></li>';}).join('')+'</ul>'+
      (r.brk?'<p class="sheetp">Breaks: '+E(r.brk)+' min.</p>':'')+
      '<p class="note" style="text-align:left;margin:12px 2px 0">Kept in La Cuadrilla only. To correct the times, close this and use the sheet\'s own edit. '+
      (atLeast('super')?'<button class="ow-x" data-ow="ckvoid" data-id="'+id+'">Remove this record</button>':'')+'</p>';
  }).catch(function(e){$('xm-body').innerHTML='<p class="sheetp">'+E(String(e&&e.message||e))+'</p>';});
}
function ckVoid(b){
  if(!b.dataset.armed){arm(b,'Remove it? Tap again');return;}
  save('ckvoid',{id:Number(b.dataset.id)}).then(function(){closeSheet();toast('Removed. It stays in the history, hidden.');if(typeof renderTimes==='function')renderTimes();}).catch(fail);
}
function addTime(){
  if(!ready()||sw().clockMode==='off'){toast('Switch the La Cuadrilla clock on in Settings first.');return;}
  var d=($('t-date')&&$('t-date').value)||today();
  namesList().then(function(list){
    openSheet('Add a time by hand','<p class="sheetp">For somebody who forgot to clock. It is kept in La Cuadrilla with your name on it, and waits for approval like any other.</p>'+
      '<div class="ow-form"><label for="ow-at-who">Who</label><select id="ow-at-who">'+list.map(function(x){return '<option value="'+E(x[0])+'">'+E(x[1])+'</option>';}).join('')+'</select>'+
      '<label for="ow-at-d">Day</label><input type="date" id="ow-at-d" value="'+d+'" max="'+today()+'">'+
      '<div class="ow-two"><div><label for="ow-at-in">In</label><input type="time" id="ow-at-in" value="17:00"></div><div><label for="ow-at-out">Out</label><input type="time" id="ow-at-out" value="23:00"></div></div>'+
      '<label for="ow-at-br">Break, in minutes</label><input type="number" id="ow-at-br" inputmode="numeric" min="0" max="600" value="0"></div>'+
      '<button class="btn gold ow-big" style="margin-top:16px" data-ow="atgo">Add it</button>');
  }).catch(fail);
}
function addTimeGo(btn){
  btn.disabled=true;
  save('ckadd',{eid:+$('ow-at-who').value,date:$('ow-at-d').value,'in':$('ow-at-in').value,out:$('ow-at-out').value,br:+$('ow-at-br').value||0}).then(function(){
    closeSheet();toast('Added. It is waiting for approval.');Object.keys(SHEETC).forEach(function(k){delete SHEETC[k];});renderTimes();}).catch(function(e){btn.disabled=false;fail(e);});
}
/* everybody's name and id: the team list managers already load, or the made-up people */
function namesList(){
  if(!isLive())return Promise.resolve(EX.slice());
  if(S.names)return Promise.resolve(S.names);
  return peopleLoad().then(function(){S.names=(PEOPLE||[]).map(function(p){return [p.id,p.name];}).sort(function(a,b){return a[1]<b[1]?-1:1;});return S.names;});
}

/* =====================================================================
   3. HOLIDAY
   ===================================================================== */
function holOn(){return ready()&&!!sw().hol;}
var TAG={p:'WAITING',a:'APPROVED',d:'DECLINED',c:'CANCELLED'};
function unitTxt(b,v){return b&&b.m==='h'?num(v)+' h':num(v);}
/* --- the team member's own card, above "Your time off" --- */
function mineCard(){
  var anchor=document.querySelector('h2.sec[data-f="meleave"]');if(!anchor)return;
  var el=$('ow-hol');
  if(!holOn()||(isLive()&&!CFG.who)){if(el)el.remove();var rb=$('req-btn');if(rb)rb.style.display='';return;}
  css();
  if(!el){el=document.createElement('div');el.id='ow-hol';}
  if(el.nextSibling!==anchor)anchor.parentNode.insertBefore(el,anchor);
  var rb2=$('req-btn');if(rb2)rb2.style.display='none';
  if(!S.myhol){el.innerHTML='<h2 class="sec ns">Holiday</h2><div class="card"><p class="note" style="margin:6px;text-align:left">Reading your holiday…</p></div>';
    if(!S.myholBusy){S.myholBusy=true;get('myhol').then(function(d){S.myhol=d;S.myholBusy=false;mineCard();}).catch(function(e){S.myholBusy=false;el.innerHTML='<h2 class="sec ns">Holiday</h2><div class="card"><p class="note" style="margin:6px;text-align:left">Could not read your holiday just now.</p></div>';});}
    return;}
  var d=S.myhol,b=d.bal||{},yr=d.year,t=today();
  var head='<h2 class="sec ns">Holiday'+exTag()+'</h2><div class="card">';
  var bal;
  if(!b.set)bal='<p class="note" style="margin:2px 2px 12px;text-align:left">Your yearly allowance is not set here yet. You can still ask for time off, and your manager will see it.</p>';
  else if(b.m==='h')bal='<div class="ow-bal"><div><b>'+(b.all==null?'…':num(b.all))+'</b><span>HOURS BUILT UP</span></div><div><b>'+num(b.taken)+'</b><span>TAKEN</span></div><div><b>'+num(b.booked)+'</b><span>BOOKED</span></div><div class="left"><b>'+(b.left==null?'…':num(b.left))+'</b><span>HOURS LEFT</span></div></div>'+
    '<p class="note" style="margin:-4px 2px 12px;text-align:left">Your holiday builds up as you work: 12.07% of the hours on your timesheets'+(b.worked!=null?' ('+num(b.worked)+' h so far this year)':'')+'.'+(d.building?' Still adding up earlier months, open this again in a minute.':'')+'</p>';
  else bal='<div class="ow-bal"><div><b>'+num(b.all)+'</b><span>DAYS THIS YEAR</span></div><div><b>'+num(b.taken)+'</b><span>TAKEN</span></div><div><b>'+num(b.booked)+'</b><span>BOOKED</span></div><div class="left"><b>'+num(b.left)+'</b><span>DAYS LEFT</span></div></div>';
  var list=(d.list||[]).filter(function(x){return x.t>=addDays(t,-14)&&(x.s!=='c'||x.t>=t);}).sort(function(a,b2){return a.f<b2.f?-1:1;});
  var rows=list.map(function(x){
    var can=(x.s==='p'||(x.s==='a'&&x.f>t));
    return '<div class="ow-hrow"><div>'+span(x.f,x.t)+'<div class="w">'+(x.k==='u'?'Unpaid':'Holiday')+', '+(x.h!=null&&b.m==='h'?num(x.h)+' h':plural(+x.n,'day'))+(x.note?' · “'+E(x.note)+'”':'')+(x.s==='d'&&x.re?' · '+E(x.re):'')+'</div></div>'+
      '<div class="r">'+(can?'<button class="ow-x" data-ow="hcancel" data-id="'+E(x.id)+'">Cancel</button>':'')+'<span class="ow-tag '+E(x.s)+'">'+(TAG[x.s]||'')+'</span></div></div>';}).join('');
  el.innerHTML=head+bal+'<button class="btn gold ow-big" data-ow="hask">Ask for time off</button>'+rows+
    '<p class="note" style="text-align:left;margin:12px 2px 0">Leave year '+dm(yr.from)+' '+E(yr.from.slice(0,4))+' to '+dm(yr.to)+' '+E(yr.to.slice(0,4))+'. '+(b.wait?plural(b.wait,'day')+' waiting for an answer. ':'')+nextTxt(b)+'Asked for, decided and counted in La Cuadrilla.</p></div>';
}
function askOpen(){
  var t=today();S.askKind='h';
  openSheet('Ask for time off','<div class="ow-form"><label>What kind</label><div class="ow-kind"><button type="button" data-ow="hkind" data-k="h" aria-pressed="true">Holiday, paid</button><button type="button" data-ow="hkind" data-k="u" aria-pressed="false">Unpaid time off</button></div>'+
    '<div class="ow-two"><div><label for="ow-hf">First day off</label><input type="date" id="ow-hf" min="'+t+'" value="'+addDays(t,14)+'"></div><div><label for="ow-ht">Last day off</label><input type="date" id="ow-ht" min="'+t+'" value="'+addDays(t,14)+'"></div></div>'+
    '<p class="sheetp" id="ow-hcount" style="color:var(--dim)"></p>'+
    '<label for="ow-hn">A note for your manager (optional)</label><input type="text" id="ow-hn" maxlength="160" placeholder="For example: family visit"></div>'+
    '<button class="btn gold ow-big" style="margin-top:16px" data-ow="hsend">Send it to my manager</button>'+
    '<p class="note" style="text-align:left;margin:12px 2px 0">You get a notification when it is decided. Until then it shows as waiting.</p>');
  askCount();
}
function askCount(){
  var f=$('ow-hf'),t=$('ow-ht'),o=$('ow-hcount');if(!f||!o)return;
  if(t.value<f.value)t.value=f.value;
  var n=holDays(f.value,t.value),b=(S.myhol||{}).bal||{};
  o.textContent=span(f.value,t.value)+': counts as about '+plural(n,'day')+(S.askKind==='h'&&b.set&&b.m!=='h'?', and you have '+num(b.left)+' left':'')+'. Your manager confirms the number.';
}
function askSend(btn){
  btn.disabled=true;
  save('holask',{from:$('ow-hf').value,to:$('ow-ht').value,kind:S.askKind,note:$('ow-hn').value.trim()}).then(function(){
    closeSheet();toast('Sent. You will hear when it is decided.');S.myhol=null;mineCard();}).catch(function(e){btn.disabled=false;fail(e);});
}
function cancelMine(btn){
  if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='Sure? Tap again';setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;btn.textContent='Cancel';}},4000);return;}
  save('holcancel',{id:btn.dataset.id}).then(function(){toast('Cancelled.');S.myhol=null;S.hol=null;mineCard();if(inHolPage())holRefresh();}).catch(fail);
}
/* --- the manager's page: Team, then Holiday --- */
var H={tab:'req',busy:false};
function inHolPage(){return !!document.querySelector('.owh');}
function holLoad(force){
  if(S.hol&&!force)return Promise.resolve(S.hol);
  return Promise.all([get('hol'),namesList().catch(function(){return [];})]).then(function(r){S.hol=r[0];S.hol.names=r[0].names||r[1];
    if(typeof NEEDS!=='undefined'&&NEEDS)paintBadges();return S.hol;});
}
function holRefresh(){return holLoad(true).then(function(){var m=document.querySelector('.tm-main');if(m&&inHolPage())m.innerHTML=holHtml();if(typeof bRender==='function'&&$('v-build').classList.contains('on'))bRender();});}
function holPage(){
  css();
  if(!holOn())return '<div class="owh"><h2>Holiday</h2><p class="sub">Holiday in La Cuadrilla is switched off. Today requests and balances live in Deputy. Turn it on in Settings, under Without Deputy.</p><button class="btn gold" data-ow="goset">Open Settings</button></div>';
  if(!S.hol){if(!H.busy){H.busy=true;holLoad().then(function(){H.busy=false;var m=document.querySelector('.tm-main');if(m&&inHolPage())m.innerHTML=holHtml();}).catch(function(e){H.busy=false;var m=document.querySelector('.owh .sub');if(m)m.textContent='Could not read holiday: '+(e.message||e);});}
    return '<div class="owh"><h2>Holiday</h2><p class="sub">Reading requests and balances…</p></div>';}
  return holHtml();
}
function nameOf(eid){var n=(S.hol.names||[]).filter(function(x){return +x[0]===+eid;})[0];return n?n[1]:'';}
function holHtml(){
  var d=S.hol,yr=d.year,t=today(),mgr=atLeast('mgr');
  var pend=d.list.filter(function(x){return x.s==='p';}).sort(function(a,b){return a.f<b.f?-1:1;});
  var tabs='<div class="seg owh-tabs" role="group" aria-label="Holiday pages"><button data-ow="htab" data-v="req" aria-pressed="'+(H.tab==='req')+'">To decide'+(pend.length?' · '+pend.length:'')+'</button><button data-ow="htab" data-v="cal" aria-pressed="'+(H.tab==='cal')+'">Who is away</button>'+(mgr?'<button data-ow="htab" data-v="bal" aria-pressed="'+(H.tab==='bal')+'">Balances</button>':'')+'</div>';
  var body='';
  if(H.tab==='req'){
    body=pend.length?pend.map(function(x){
      var b=(d.bal||{})[x.e]||{},hours=b.m==='h';
      var clash=d.list.filter(function(o){return o.id!==x.id&&o.s==='a'&&o.f<=x.t&&o.t>=x.f;}).map(function(o){return first(o.who);})
        .concat((d.dep||[]).filter(function(o){return o.s==='approved'&&o.f<=x.t&&o.t>=x.f&&o.e!==x.e;}).map(function(o){return first(o.who);}));
      return '<div class="owh-req" data-id="'+E(x.id)+'"><div class="h"><b>'+E(x.who)+exTag()+'</b><span>asked '+dm(String(x.ts).slice(0,10))+'</span></div>'+
        '<div class="d">'+span(x.f,x.t)+'</div>'+
        '<div class="m">'+(x.k==='u'?'Unpaid time off':'Holiday, paid')+(x.note?' · “'+E(x.note)+'”':'')+'<br>'+
        (x.k==='h'?(x.f>yr.to?'Falls in the next leave year, which starts '+dm(addDays(yr.to,1))+' '+addDays(yr.to,1).slice(0,4):b.set?(hours?'Has '+num(b.left==null?0:b.left)+' h left of '+num(b.all==null?0:b.all)+' built up':'Has '+num(b.left)+' days left of '+num(b.all)):'No allowance set for '+E(first(x.who))+' yet'):'Does not count against the allowance')+
        (clash.length?'<br>Also away then: '+E(clash.filter(function(v,i,a){return a.indexOf(v)===i;}).join(', ')):'<br>Nobody else is away on those days')+'</div>'+
        '<div class="f">'+(x.k==='h'?(hours?'<label for="oh-h-'+E(x.id)+'">Hours of holiday pay</label><input id="oh-h-'+E(x.id)+'" inputmode="decimal" placeholder="0">':'<label for="oh-n-'+E(x.id)+'">Counts as days</label><input id="oh-n-'+E(x.id)+'" inputmode="decimal" value="'+E(x.n)+'">'):'')+
        '<span style="flex:1"></span><button class="btn" data-ow="hdec" data-ok="0" data-id="'+E(x.id)+'">Decline</button><button class="btn gold" data-ow="hdec" data-ok="1" data-id="'+E(x.id)+'">Approve</button></div></div>';}).join('')
      :'<div class="owh-req"><div class="m">Nothing is waiting. New requests land here and you get a notification.</div></div>';
    body+='<button class="btn" data-ow="hadd" style="margin-top:6px">Book time off for somebody</button>';
  }else if(H.tab==='cal'){
    body=calHtml(d,t);
  }else{
    var rows=(d.names||[]).map(function(n){var b=d.bal[n[0]]||{};
      if(!b.set)return '<tr class="ns"><td><b>'+E(n[1])+'</b></td><td colspan="5" style="text-align:left">No allowance set'+(b.taken||b.booked?' · '+num(b.taken+b.booked)+' days off this year':'')+'</td><td><button class="btn" data-ow="hallow" data-id="'+E(n[0])+'">Set</button></td></tr>';
      var h=b.m==='h';
      return '<tr><td><b>'+E(n[1])+'</b><small>'+(h?'builds up with hours worked':'days a year')+(b.note?' · '+E(b.note):'')+'</small></td>'+
        '<td>'+(h?(b.built==null?'…':num(b.built)+' h'):num(b.days))+'</td><td>'+(b.open?(b.open>0?'+':'')+num(b.open):'0')+'</td><td>'+unitTxt(b,b.taken)+(b.dep?'<small>'+num(b.dep)+' in Deputy</small>':'')+'</td><td>'+unitTxt(b,b.booked)+(b.next||b.nextWait?'<small>next year: '+(b.next?unitTxt(b,b.next):'')+(b.next&&b.nextWait?', ':'')+(b.nextWait?num(b.nextWait)+' waiting':'')+'</small>':'')+'</td>'+
        '<td><b>'+(b.left==null?'…':unitTxt(b,b.left))+'</b></td><td><button class="btn" data-ow="hallow" data-id="'+E(n[0])+'">Change</button></td></tr>';}).join('');
    body='<div class="owh-wrap"><table class="owh-t"><thead><tr><th>Person</th><th>Allowance</th><th>Brought in</th><th>Taken</th><th>Booked</th><th>Left</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      (d.left?'<p class="note" style="text-align:left;margin:10px 2px 0">Still adding up hours worked earlier this year ('+plural(d.left,'month')+' to go). Open this page again in a minute.</p>':'')+
      '<p class="note" style="text-align:left;margin:10px 2px 0">Days a year: you set the number (28 is the legal minimum for five days a week, less pro rata). Builds up with hours worked: 12.07% of the hours on the timesheets this leave year, the rule for irregular hours. Taken includes approved holiday still held in Deputy.</p>';
  }
  return '<div class="owh"><h2>Holiday</h2><p class="sub">Leave year '+dm(yr.from)+' '+E(yr.from.slice(0,4))+' to '+dm(yr.to)+' '+E(yr.to.slice(0,4))+'. Asked for, decided and counted in La Cuadrilla. Nothing is written to Deputy.</p>'+tabs+body+'</div>';
}
function calHtml(d,t){
  var from=monday(t),days=[],i;for(i=0;i<56;i++)days.push(addDays(from,i));
  var rows={};
  var put=function(key,who,f,to,cls){days.forEach(function(day){if(day<f||day>to)return;var r=rows[key]=rows[key]||{who:who,c:{}};r.c[day]=cls+(day===f?' s':'')+(day===to?' e':'');});};
  d.list.forEach(function(x){if(x.s==='a')put('e'+x.e,x.who,x.f,x.t,x.k==='u'?'u':'a');else if(x.s==='p')put('e'+x.e,x.who,x.f,x.t,'p');});
  (d.dep||[]).forEach(function(l){put('e'+l.e,l.who,l.f,l.t,l.s==='pending'?'p':(/unpaid/i.test(l.rule||'')?'u':'a'));});
  var keys=Object.keys(rows).sort(function(a,b){return rows[a].who<rows[b].who?-1:1;});
  if(!keys.length)return '<div class="owh-req"><div class="m">Nobody is away in the next eight weeks.</div></div>';
  var mh='',prev='';days.forEach(function(day){var m=day.slice(0,7);if(m!==prev){var n=days.filter(function(x){return x.slice(0,7)===m;}).length;mh+='<th class="m" colspan="'+n+'">'+MON[+day.slice(5,7)-1]+'</th>';prev=m;}});
  var we=function(day){var w=new Date(day+'T12:00:00Z').getUTCDay();return w===0||w===6;};
  var head='<tr><th class="n"></th>'+mh+'</tr><tr><th class="n">'+keys.length+' away'+exTag()+'</th>'+days.map(function(day){return '<th class="'+(we(day)?'we':'')+(day===t?' td':'')+'">'+ +day.slice(8)+'</th>';}).join('')+'</tr>';
  var body=keys.map(function(k){var r=rows[k];return '<tr><td class="n">'+E(r.who)+'</td>'+days.map(function(day){return '<td class="'+(we(day)?'we':'')+'">'+(r.c[day]?'<i class="'+r.c[day]+'"></i>':'')+'</td>';}).join('')+'</tr>';}).join('');
  var cnt='<tr><td class="n" style="color:var(--dim);font-weight:650">Away that day</td>'+days.map(function(day){var n=keys.filter(function(k){return rows[k].c[day]&&rows[k].c[day][0]!=='p';}).length;return '<td class="'+(we(day)?'we':'')+'" style="text-align:center;font-weight:700;color:'+(n>=3?'var(--warn)':'var(--dim)')+'">'+(n||'')+'</td>';}).join('')+'</tr>';
  return '<div class="owh-cal"><table><thead>'+head+'</thead><tbody>'+body+cnt+'</tbody></table></div>'+
    '<div class="owh-leg"><span><i style="background:var(--txt)"></i>Holiday, approved</span><span><i style="background:color-mix(in srgb,var(--txt) 38%,transparent)"></i>Unpaid, approved</span><span><i style="background:repeating-linear-gradient(135deg,var(--tamb,#E9B949) 0 5px,transparent 5px 9px);border:1px solid var(--tamb,#E9B949)"></i>Waiting for an answer</span></div>'+
    '<p class="note" style="text-align:left;margin:10px 2px 0">The next eight weeks, from this Monday. Holiday still held in Deputy shows here too. In the Builder these days are shaded on the person\'s row.</p>';
}
function decide(btn){
  var id=btn.dataset.id,okk=btn.dataset.ok==='1',n=$('oh-n-'+id),h=$('oh-h-'+id);
  if(okk&&h&&h.value.trim()===''){toast('Type the hours of holiday pay first.');h.focus();return;}
  if(!okk&&!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='Sure? Tap again';setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;btn.textContent='Decline';}},4000);return;}
  btn.disabled=true;
  save('holdecide',{id:id,ok:okk?1:0,days:n?n.value:'',hours:h?h.value:''}).then(function(it){toast(first(it.who)+(okk?'\'s time off is approved. They have been told.':' has been told it is declined.'));return holRefresh();}).catch(function(e){btn.disabled=false;fail(e);});
}
function addOpen(){
  var t=today();S.askKind='h';
  openSheet('Book time off for somebody','<div class="ow-form"><label for="ow-aw">Who</label><select id="ow-aw">'+(S.hol.names||[]).map(function(x){return '<option value="'+E(x[0])+'">'+E(x[1])+'</option>';}).join('')+'</select>'+
    '<label>What kind</label><div class="ow-kind"><button type="button" data-ow="hkind" data-k="h" aria-pressed="true">Holiday, paid</button><button type="button" data-ow="hkind" data-k="u" aria-pressed="false">Unpaid time off</button></div>'+
    '<div class="ow-two"><div><label for="ow-hf">First day off</label><input type="date" id="ow-hf" value="'+t+'"></div><div><label for="ow-ht">Last day off</label><input type="date" id="ow-ht" value="'+t+'"></div></div>'+
    '<div class="ow-two"><div><label for="ow-ad">Counts as days (blank: worked out)</label><input id="ow-ad" inputmode="decimal"></div><div><label for="ow-ah">Hours of holiday pay (if by the hour)</label><input id="ow-ah" inputmode="decimal"></div></div>'+
    '<label for="ow-hn">Note (optional)</label><input type="text" id="ow-hn" maxlength="160"></div>'+
    '<button class="btn gold ow-big" style="margin-top:16px" data-ow="haddgo">Book it, approved</button><p class="note" style="text-align:left;margin:12px 2px 0">The person gets a notification. Days already gone can be booked here too.</p>');
}
function addGo(btn){
  btn.disabled=true;
  save('holadd',{eid:+$('ow-aw').value,from:$('ow-hf').value,to:$('ow-ht').value,kind:S.askKind,days:$('ow-ad').value.trim(),hours:$('ow-ah').value.trim(),note:$('ow-hn').value.trim()}).then(function(){closeSheet();toast('Booked and approved.');return holRefresh();}).catch(function(e){btn.disabled=false;fail(e);});
}
function allowOpen(eid){
  var b=(S.hol.bal||{})[eid]||{},nm=nameOf(eid);S.allowM=b.set?b.m:'d';S.allowE=eid;
  openSheet('Holiday allowance: '+nm,'<div class="ow-form"><label>How their holiday is worked out</label><div class="ow-kind"><button type="button" data-ow="hmode" data-k="d" aria-pressed="'+(S.allowM==='d')+'">Days a year</button><button type="button" data-ow="hmode" data-k="h" aria-pressed="'+(S.allowM==='h')+'">Builds up with hours worked</button></div>'+
    '<div id="ow-al-d"'+(S.allowM==='h'?' hidden':'')+'><label for="ow-ald">Days this leave year</label><input id="ow-ald" inputmode="decimal" value="'+E(b.set&&b.m==='d'?b.days:(S.hol.cfg||{}).days||28)+'"></div>'+
    '<p class="sheetp" id="ow-al-h" style="color:var(--dim)"'+(S.allowM==='h'?'':' hidden')+'>12.07% of the hours on their timesheets this leave year, counted in hours. This is the rule for people on irregular hours.</p>'+
    '<label for="ow-alo">Brought in (+) or already used elsewhere (−), in '+(S.allowM==='h'?'hours':'days')+'</label><input id="ow-alo" inputmode="decimal" value="'+E(b.open||0)+'">'+
    '<label for="ow-aln">Note (optional)</label><input type="text" id="ow-aln" maxlength="80" value="'+E(b.note||'')+'"></div>'+
    '<button class="btn gold ow-big" style="margin-top:16px" data-ow="hallowgo">Save</button>'+(b.set?'<p class="note" style="text-align:left;margin:12px 2px 0"><button class="ow-x" data-ow="hallowclear">Remove the allowance</button></p>':''));
}
function allowGo(btn,clear){
  btn.disabled=true;
  save('holallow',clear?{eid:S.allowE,m:''}:{eid:S.allowE,m:S.allowM,d:$('ow-ald').value,open:$('ow-alo').value,note:$('ow-aln').value.trim()}).then(function(){closeSheet();toast('Saved.');return holRefresh();}).catch(function(e){btn.disabled=false;fail(e);});
}
/* "Needs you": holiday requests waiting, with the same Approve and Decline */
function needItems(it){
  if(!holOn()||!atLeast('mgr')||!S.hol)return;
  S.hol.list.filter(function(x){return x.s==='p';}).forEach(function(x){
    it.push('<div class="nd"><div class="ic">'+ic('leave')+'</div><div style="flex:1"><div class="tag">'+(x.k==='u'?'Unpaid time off':'Holiday')+' · La Cuadrilla</div><div class="t">'+E(first(x.who))+' asks for '+span(x.f,x.t)+'</div>'+(x.note?'<div class="w">“'+E(x.note)+'”</div>':'')+
      '<div class="acts"><button class="btn gold" data-ow="goholiday">Decide it ›</button></div></div></div>');});
}
function needCount(){return holOn()&&atLeast('mgr')&&S.hol?S.hol.list.filter(function(x){return x.s==='p';}).length:0;}
/* the Builder shades a person's days off: approved and waiting holiday join the "can't do" days */
function avail(map){
  if(!holOn()||!S.hol)return map;
  var add=function(who,f,t){var d=f,n=0;while(d<=t&&n<70){(map[who]=map[who]||[]);if(map[who].indexOf(d)<0)map[who].push(d);d=addDays(d,1);n++;}};
  S.hol.list.forEach(function(x){if(x.s==='a'||x.s==='p')add(x.who,x.f,x.t);});
  return map;
}

function awayTxt(who,d,long){
  if(!holOn()||!S.hol||!who)return '';
  var x=S.hol.list.filter(function(o){return (o.s==='a'||o.s==='p')&&o.f<=d&&o.t>=d&&(o.who===who||first(o.who)===first(who));})[0];
  if(!x)return '';
  var kind=x.k==='u'?'unpaid time off':'holiday';
  if(long)return x.s==='a'?'a day of approved '+kind:'a day they have asked off ('+kind+', not decided yet)';
  return x.s==='a'?'Approved '+kind:'Asked for '+kind+', not decided yet';
}

/* =====================================================================
   4. SETTINGS: Without Deputy
   ===================================================================== */
var ST={cfg:null,busy:false};
function settings(body){
  css();
  if(!ready()){body.innerHTML='<div class="card mscard"><div class="mshd">This page arrives with the next backend update</div><p class="note" style="text-align:left;margin:0 2px">Our own publish, clock and holiday need backend version 0.26.</p></div>';return;}
  if(!ST.cfg){body.innerHTML='<div class="card mscard"><div class="mshd">Reading the switches…</div></div>';
    if(!ST.busy){ST.busy=true;Promise.all([get('cfg'),namesList().catch(function(){return [];})]).then(function(r){ST.busy=false;ST.cfg=r[0].cfg;ST.store=r[0].store;ST.names=r[1];if($('v-settings').classList.contains('on')&&MSPAGE==='own')settings(body);})
      .catch(function(e){ST.busy=false;body.innerHTML='<div class="card mscard"><div class="mshd">Could not read the switches</div><p class="note" style="text-align:left;margin:0 2px">'+E(e.message||e)+'</p></div>';});}
    return;}
  var c=ST.cfg,sg=function(k,opts,val){return '<div class="seg" role="group">'+opts.map(function(o){return '<button data-ow="set" data-k="'+k+'" data-v="'+o[0]+'" aria-pressed="'+(String(val)===String(o[0]))+'">'+o[1]+'</button>';}).join('')+'</div>';};
  var row=function(lb,small,ctl){return '<div class="msrow"><span class="lb">'+lb+'<small>'+small+'</small></span>'+ctl+'</div>';};
  var who=c.clock.mode==='some'?'<div class="ows-who" aria-label="Who clocks here">'+(ST.names||[]).map(function(n){return '<button data-ow="setwho" data-id="'+E(n[0])+'" aria-pressed="'+(c.clock.who.indexOf(+n[0])>=0)+'">'+E(n[1])+'</button>';}).join('')+'</div>':'';
  var st=ST.store||{main:0,clock:0,clockDays:0,max:500};
  body.innerHTML='<div class="ows">'+
    '<div class="card mscard"><div class="mshd">The rota'+exTag()+'</div>'+
      row('Publish the rota from La Cuadrilla','Off: the team sees what Deputy holds. On: a week you publish in the Builder is the one the team sees, with a notification and a Seen tick. Weeks you have not published still come from Deputy.',sg('rota',[[0,'Off'],[1,'On']],c.rota))+'</div>'+
    '<div class="card mscard"><div class="mshd">The clock</div>'+
      row('Who clocks in and out in La Cuadrilla','Start with two or three people. Everybody else keeps using Deputy\'s app, and both show together in Times.',sg('clock.mode',[['off','Nobody'],['some','Named people'],['all','Everyone']],c.clock.mode))+who+
      row('Check where the phone is','Note it: the distance from the building is kept beside the clock-in. Must be here: a phone further away cannot clock. Only the distance in metres is kept, never the position.',sg('loc.mode',[['off','Off'],['note','Note it'],['must','Must be here']],c.loc.mode))+
      row('Where the building is',(c.loc.lat?'Set. Within '+E(c.loc.r)+' m counts as here.':'Not set yet. Stand at the venue and tap the button.'),'<span style="display:flex;gap:6px;align-items:center"><span class="msin"><input id="ows-r" inputmode="numeric" style="width:64px" value="'+E(c.loc.r)+'" aria-label="Metres that count as here"><i>m</i></span><button class="btn" data-ow="sethere">Use where I am now</button></span>')+
      row('Earliest clock-in before a shift','Somebody who tries earlier is told from when they can. 0 lets people clock in at any time.','<span class="msin"><input id="ows-early" inputmode="numeric" style="width:64px" value="'+E(c.early)+'" aria-label="Minutes before the shift"><i>min</i></span>')+
      row('Ask "Are you still working?"','Somebody still on the clock after their shift has ended gets a notification. Yes keeps them on. With no answer in 5 minutes they are clocked off from the minute of the question, the sheet is marked for you in Times, and they have an hour to say they were still working.',sg('still.on',[[0,'Off'],[1,'On']],c.still.on))+
      row('When to ask','Minutes after the rostered end for the first question, and minutes after a Yes before asking again.','<span style="display:flex;gap:6px;align-items:center"><span class="msin"><input id="ows-safter" inputmode="numeric" style="width:56px" value="'+E(c.still.after)+'" aria-label="Minutes after the shift ends"><i>min</i></span><span class="msin"><input id="ows-sagain" inputmode="numeric" style="width:56px" value="'+E(c.still.again)+'" aria-label="Minutes before asking again"><i>min</i></span></span>')+
      row('The tablet at the door','Open this on the tablet by the door. People tap their name and type their own four-number PIN.','<button class="btn" data-ow="kiosk">Open the clock screen</button>')+
      row('Shifts left on the clock','Closed at 04:00 the next morning and marked, as in Times today.','<span class="chip">04:00</span>')+'</div>'+
    '<div class="card mscard"><div class="mshd">Holiday</div>'+
      row('Holiday asked for, decided and counted in La Cuadrilla','Off: requests go the way they do today. On: the team asks from their phone, you decide in Team, Holiday, and each person sees what they have left.',sg('hol',[[0,'Off'],[1,'On']],c.hol))+
      row('The leave year starts in','Everybody\'s count starts again on the first of this month.','<select id="ows-year" style="min-height:42px">'+MONL.map(function(m,i){return '<option value="'+(i+1)+'"'+(c.year===i+1?' selected':'')+'>'+m+'</option>';}).join('')+'</select>')+
      row('Days a year for somebody new','The number offered when you set a person\'s allowance. 28 is the legal minimum for five days a week.','<span class="msin"><input id="ows-days" inputmode="decimal" style="width:64px" value="'+E(c.days)+'" aria-label="Days a year"><i>days</i></span>')+'</div>'+
    '<div class="card mscard"><div class="mshd">Where it is kept</div>'+
      row('Clock records','Kept inside La Cuadrilla, apart from everything else. '+E(st.clockDays)+' days of records so far.','<span><b>'+E(st.clock)+' of '+E(st.max)+' KB</b><div class="ows-meter"><i style="width:'+Math.min(100,Math.round(st.clock/st.max*100))+'%"></i></div></span>')+
      row('Everything else','Rota drafts, published weeks, plans, notes, holiday.','<span><b>'+E(st.main)+' of '+E(st.max)+' KB</b><div class="ows-meter"><i style="width:'+Math.min(100,Math.round(st.main/st.max*100))+'%"></i></div></span>')+
      '<p class="note" style="text-align:left;margin:10px 2px 0">Nothing on this page writes to Deputy. Turning a switch off puts that part back on Deputy at once; what was recorded here stays here.</p></div></div>';
}
function setSave(patch,msg){
  return save('cfg',{cfg:patch}).then(function(r){ST.cfg=r.cfg;if(isLive()){return connect(false).catch(function(){});}}).then(function(){toast(msg||'Saved.');var b=$('ms-body');if(b&&MSPAGE==='own')settings(b);builder();paintSeen();mineCard();if(typeof paintClockCard==='function')paintClockCard();}).catch(fail);
}
function setTap(b){
  var k=b.dataset.k,v=b.dataset.v,c=ST.cfg;
  if(k==='rota'){if(+v&&!c.rota&&!b.dataset.armed){arm(b,'Turn it on? Tap again');return;}return setSave({rota:+v},+v?'On. Publish a week from the Builder.':'Off. The team sees Deputy\'s rota.');}
  if(k==='hol'){if(+v&&!c.hol&&!b.dataset.armed){arm(b,'Turn it on? Tap again');return;}return setSave({hol:+v},+v?'On. The team can ask from their phone.':'Off.');}
  if(k==='clock.mode'){if(v==='all'&&c.clock.mode!=='all'&&!b.dataset.armed){arm(b,'Everyone? Tap again');return;}return setSave({clock:{mode:v}},v==='off'?'Off. Everybody clocks in Deputy.':v==='some'?'Pick the people below.':'On for everyone.');}
  if(k==='still.on'){if(+v&&c.clock.mode==='off'){toast('Switch the La Cuadrilla clock on first.');return;}return setSave({still:{on:+v}},+v?'On. People are asked after their shift ends.':'Off. Nobody is asked.');}
  if(k==='loc.mode'){if(v!=='off'&&!c.loc.lat&&isLive()){toast('Set where the building is first: stand at the venue and tap the button below.');return;}return setSave({loc:{mode:v}});}
}
function arm(b,txt){b.dataset.armed='1';var was=b.textContent;b.textContent=txt;setTimeout(function(){if(b.isConnected){delete b.dataset.armed;b.textContent=was;}},4000);}
function setWho(b){var id=+b.dataset.id,w=ST.cfg.clock.who.slice(),i=w.indexOf(id);if(i>=0)w.splice(i,1);else w.push(id);return setSave({clock:{who:w}},i>=0?'Taken off the La Cuadrilla clock.':'On the La Cuadrilla clock.');}
function setHere(b){
  if(!navigator.geolocation){toast('This device cannot say where it is.');return;}
  b.disabled=true;b.textContent='Finding you…';
  navigator.geolocation.getCurrentPosition(function(p){setSave({loc:{lat:p.coords.latitude,lng:p.coords.longitude,r:+($('ows-r')||{}).value||150}},'Saved. This spot is the building.');},function(){b.disabled=false;b.textContent='Use where I am now';toast('Could not get a position. Allow location for this page and try again.');},{enableHighAccuracy:true,timeout:12000});
}
document.addEventListener('change',function(e){
  var id=e.target&&e.target.id;
  if(id==='ows-year')setSave({year:+e.target.value});
  else if(id==='ows-days')setSave({days:+e.target.value});
  else if(id==='ows-early')setSave({early:+e.target.value});
  else if(id==='ows-safter')setSave({still:{after:+e.target.value}});
  else if(id==='ows-sagain')setSave({still:{again:+e.target.value}});
  else if(id==='ows-r')setSave({loc:{r:+e.target.value}});
  else if(id==='ow-hf'||id==='ow-ht')askCount();
});

/* ---------- every tap ---------- */
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-ow]');if(!b||b.disabled||b.closest('#ow-kiosk'))return;
  var a=b.dataset.ow;
  if(a==='pubopen')pubOpen();
  else if(a==='pubgo')pubGo(b);
  else if(a==='pubwho')pubWho();
  else if(a==='pubremind')pubRemind(b);
  else if(a==='puboff')pubOff(b);
  else if(a==='seen')seenTap(b);
  else if(a==='seenlook'){show('sched');try{location.hash='sched';}catch(er){}if(isLive()&&b.dataset.mon!==ROTAMON)wkGo(b.dataset.mon);}
  else if(a==='ck')clockTap(b);
  else if(a==='still')stillTap(b);
  else if(a==='ckinfo')ckInfo(b);
  else if(a==='ckvoid')ckVoid(b);
  else if(a==='cknote'){if(typeof MYCLOCK!=='undefined'&&MYCLOCK&&MYCLOCK.note&&MYCLOCK.note.sheetId)shiftNoteSheet();else if(isLive())empClockRead(true).then(function(){if(MYCLOCK&&MYCLOCK.note&&MYCLOCK.note.sheetId)shiftNoteSheet();else toast('Give it a moment, then try again.');});else toast('Example. Signed in, your note goes to your manager.');}
  else if(a==='pin')pinSet();
  else if(a==='pk')pinKey(b.dataset.k);
  else if(a==='kiosk')kioskOpen();
  else if(a==='attime')addTime();
  else if(a==='atgo')addTimeGo(b);
  else if(a==='hask')askOpen();
  else if(a==='hkind'){S.askKind=b.dataset.k;b.parentNode.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});askCount();}
  else if(a==='hsend')askSend(b);
  else if(a==='hcancel')cancelMine(b);
  else if(a==='htab'){H.tab=b.dataset.v;var m=document.querySelector('.tm-main');if(m)m.innerHTML=holHtml();}
  else if(a==='hdec')decide(b);
  else if(a==='hadd')addOpen();
  else if(a==='haddgo')addGo(b);
  else if(a==='hallow')allowOpen(+b.dataset.id);
  else if(a==='hmode'){S.allowM=b.dataset.k;b.parentNode.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});$('ow-al-d').hidden=S.allowM==='h';$('ow-al-h').hidden=S.allowM!=='h';}
  else if(a==='hallowgo')allowGo(b,false);
  else if(a==='hallowclear')allowGo(b,true);
  else if(a==='goholiday'){show('team');try{location.hash='team';}catch(er){}if(window.TM)TM.go('holiday');}
  else if(a==='goset'){MSPAGE='own';show('settings');try{location.hash='settings';}catch(er){}}
  else if(a==='set')setTap(b);
  else if(a==='setwho')setWho(b);
  else if(a==='sethere')setHere(b);
});
setInterval(function(){if(document.hidden)return;var t=$('ec-timer');if(t&&clockOn()&&S.me&&S.me.onClock)t.innerHTML=elapsed(S.me.since)||'On shift';},20000);
addEventListener('hashchange',function(){if(location.hash==='#kiosk'&&!$('ow-kiosk'))kioskOpen();});

/* called by the app after every repaint */
function paint(){
  try{css();builder();paintSeen();mineCard();
    if(holOn()&&atLeast('mgr')&&!S.hol&&!H.busy&&(isLive()?BEV>=NEEDV:true)){H.busy=true;holLoad().then(function(){H.busy=false;if(typeof BAVAIL!=='undefined'){avail(BAVAIL);if($('v-build').classList.contains('on'))bRender();}}).catch(function(){H.busy=false;});}
    var ckOn=ready()&&sw().clockMode&&sw().clockMode!=='off',at=$('t-addtime'),sk=$('s-kiosk');
    if(at)at.hidden=!(ckOn&&atLeast('super'));if(sk)sk.hidden=!ckOn;
    if(location.hash==='#kiosk'&&!$('ow-kiosk')&&(isLive()||SAMPLE))kioskOpen();
  }catch(e){}
}
function smpAsk(k){var c=SM.ck,t=nowLon();if(!c||(c.o!=null&&k!=='z'))return;c.h=c.h||[];
  if(k==='z'){var q=c.ask?c.ask.at:t+':00';delete c.ask;c.o=q;c.na={id:9000000001,at:q,until:new Date(Date.parse(q)+36e5).toISOString().slice(0,19)};c.h.push({at:t+':00',k:'z',m:null});}
  else{c.ask={at:t+':00',by:new Date(Date.parse(t+':00Z')+3e5).toISOString().slice(0,19),end:null};c.h.push({at:t+':00',k:'q',m:null});}
  S.me=smpGet('me');S.meAt=Date.now();if(typeof paintClockCard==='function')paintClockCard();askCheck();}
function reset(){S.pub={};S.me=null;S.hol=null;S.myhol=null;S.kiosk=null;S.names=null;ST.cfg=null;}
window.OWN={ping:ping,week:week,paint:paint,builder:builder,clockOn:clockOn,clockCard:clockCard,loadMe:loadMe,chip:chip,addTime:addTime,holPage:holPage,holOn:holOn,awayTxt:awayTxt,
  needItems:needItems,needCount:needCount,avail:avail,settings:settings,kiosk:kioskOpen,reset:reset,sw:sw,_s:S,_smp:SM,_st:ST,_ask:smpAsk};
})();
