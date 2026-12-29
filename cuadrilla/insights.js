/* La Cuadrilla — v0.42: Insights, built from the drawings agreed in December 2026.
   A side bar holds the period and six sections:
     MONEY   Costs & sales · Sales by hour
     PEOPLE  Attendance · Hours & rules · People & leave
     DATA    Everything in Deputy
   On a phone the side bar becomes one row: a section button and a period button.

   Everything is worked out in the browser from one read (fn=insights): rota shifts and timesheets costed by the
   backend, Square takings per day and per hour, twelve months of leave. Read-only: nothing here writes anywhere.
   The Team area uses iParse and iMatch from this file. No name of a real person belongs in it. */
let INS=null,INSKEY=null,IPAGE="overview",IRANGE="last4",ITOL=5,IWHO=null,IHEAT="sales",ICSV=null;
let ISTEP={k:"",n:0},ISEL=null,IDOW=null,IHR=null,IRULE=null,IALL={},IFOLD={},IOPEN="",ISEQ=0,IAT="";
const ICACHE={},IFLY={};
try{const o=JSON.parse(localStorage.getItem("cuadrilla-ins")||"{}");if([5,10,15,30].includes(o.tol))ITOL=o.tol;if(o.fold&&typeof o.fold==="object")IFOLD=o.fold;}catch(e){}
function iKeep(){try{localStorage.setItem("cuadrilla-ins",JSON.stringify({tol:ITOL,fold:IFOLD}));}catch(e){}}

/* ---------- small helpers ---------- */
const iMin=x=>x?Date.parse(String(x).slice(0,16)+":00Z")/6e4:null;
const iPct=(a,b)=>b?Math.round((a-b)/b*1000)/10:null;
const iVar=v=>v==null?'<span class="f">—</span>':`<span class="${v>0?"up":v<0?"dn":""}">${v>0?"+":""}${v.toFixed(1)}%</span>`;
const iH=n=>(Math.round((n||0)*10)/10).toLocaleString("en-GB")+" h";
const iH0=n=>Math.round(n||0).toLocaleString("en-GB")+" h";
const iK=n=>n>=1000?"£"+(n/1000).toFixed(1)+"k":gbp(n);
const iN=(n,w,ws)=>n.toLocaleString("en-GB")+" "+(n===1?w:ws||w+"s");
const iDw=d=>(new Date(d+"T12:00:00Z").getUTCDay()+6)%7;
const iDom=d=>+d.slice(8);
const iMon=d=>new Date(d+"T12:00:00Z").toLocaleString("en-GB",{month:"short",timeZone:"UTC"});
const iHh=h=>String(h).padStart(2,"0");
const DOWL=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const iAnd=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" and "+l[l.length-1];
function iWeekName(m){const s=addDays(m,6);return iDom(m)+(iMon(m)===iMon(s)?"":" "+iMon(m))+"–"+iDom(s)+" "+iMon(s);}
const II={pound:'<path d="M13.500 6.200A3 3 0 008 7.500V12c0 1.800-.800 3-2 4h8.500M5.500 10.500h6"/>',bars:'<path d="M4 16V9M8 16V4M12 16v-5M16 16V7"/>',clock:'<circle cx="10" cy="10" r="6.700"/><path d="M10 6.300V10h3"/>',
  rule:'<path d="M4 5h12M4 10h12M4 15h7"/><path d="M13.500 15l1.500 1.500 2.500-3"/>',ppl:'<circle cx="7.500" cy="7" r="2.600"/><path d="M2.800 16c.400-2.700 2.200-4.200 4.700-4.200s4.300 1.500 4.700 4.200M13 4.700a2.500 2.500 0 010 4.600M14.500 11.900c1.600.500 2.500 1.900 2.800 4.100"/>',
  table:'<rect x="3" y="4" width="14" height="12" rx="1.500"/><path d="M3 8h14M3 12h14M8 4v12"/>',again:'<path d="M16 10a6 6 0 11-1.800-4.300M16 3.500v3h-3"/>',dl:'<path d="M10 3.500v9M6.500 9.500L10 13l3.500-3.500M4 16.500h12"/>',
  left:'<path d="M12 5l-5 5 5 5"/>',right:'<path d="M8 5l5 5-5 5"/>',down:'<path d="M5 8l5 5 5-5"/>',cal:'<rect x="3" y="4.500" width="14" height="12" rx="2"/><path d="M3 8.500h14M7 3v3M13 3v3"/>'};
const iI=n=>`<svg class="in-ic" viewBox="0 0 20 20" aria-hidden="true">${II[n]}</svg>`;
const iTag=(t,k)=>`<span class="in-tag ${k||""}">${t}</span>`;
const iLab=t=>`<span class="in-lab">${t}</span>`;
const iIni=n=>String(n).trim().split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase();
/* the colour of a person = the job they do most in the period */
function iJobs(D){if(D.jobs)return D.jobs;const c={};[...D.ro,...D.ts].forEach(r=>{if(!r.emp)return;const k=rkOf(r.area,r.venue);if(!k)return;const x=c[r.emp]=c[r.emp]||{};x[k]=(x[k]||0)+1;});
  D.jobs={};Object.keys(c).forEach(p=>{D.jobs[p]=Object.keys(c[p]).sort((a,b)=>c[p][b]-c[p][a])[0];});return D.jobs;}
const iAv=(D,p)=>`<span class="in-av in-r-${iJobs(D)[p]||"x"}" aria-hidden="true">${pESC(iIni(p))}</span>`;
const iFold=(id,title,sub,body)=>`<details class="in-card in-fold" data-f="${id}"${IFOLD[id]?" open":""}><summary><b>${title}</b><span>${sub}</span>${iI("down")}</summary><div class="in-fb">${body}</div></details>`;
const iMore=(id,n,what)=>n>0?`<button class="in-lnk" data-all="${id}">Show ${iN(n,"more person","more people")}</button>`:IALL[id]?`<button class="in-lnk" data-all="${id}">Show fewer</button>`:what||"";

/* ---------- the period ---------- */
const IPRE=[["thisweek","This week"],["lastweek","Last week"],["last4","Last 4 weeks"],["thismonth","This month"],["lastmonth","Last month"]];
function iRange(k){
  const n=ISTEP.k===k?ISTEP.n:0,t=today(),m=addDays(monday(t),7*n),y=+t.slice(0,4),mo=+t.slice(5,7)+n;
  const ymd=(Y,M,D)=>new Date(Date.UTC(Y,M-1,D)).toISOString().slice(0,10);
  if(k==="thisweek")return [m,n?addDays(m,6):t];
  if(k==="lastweek")return [addDays(m,-7),addDays(m,-1)];
  if(k==="thismonth")return [ymd(y,mo,1),n?ymd(y,mo+1,0):t];
  if(k==="lastmonth")return [ymd(y,mo-1,1),ymd(y,mo,0)];
  if(k==="custom"){const f=document.getElementById("i-from").value,to=document.getElementById("i-to").value;if(f&&to)return [f,to];}
  return [addDays(t,-27+28*n),addDays(t,28*n)];
}
const iLen=r=>Math.round((Date.parse(r[1])-Date.parse(r[0]))/864e5)+1;
function iName(){
  const n=ISTEP.k===IRANGE?ISTEP.n:0,r=iRange(IRANGE);
  if(IRANGE==="custom")return r[0]===r[1]?"One day":iN(iLen(r),"day");
  if(!n)return (IPRE.find(p=>p[0]===IRANGE)||IPRE[2])[1];
  if(/week$/.test(IRANGE))return "Week of "+iDom(r[0])+" "+iMon(r[0]);
  if(/month$/.test(IRANGE))return new Date(r[0]+"T12:00:00Z").toLocaleString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
  return "4 weeks";
}
function iStep(by){
  let n=ISTEP.k===IRANGE?ISTEP.n:0;
  if(IRANGE==="custom"){const r=iRange("custom"),L=iLen(r)*by;if(by>0&&addDays(r[0],L)>today())return;document.getElementById("i-from").value=addDays(r[0],L);document.getElementById("i-to").value=addDays(r[1],L);}
  else if(by>0&&n>=0){if(IRANGE==="lastweek")IRANGE="thisweek";else if(IRANGE==="lastmonth")IRANGE="thismonth";else return;ISTEP={k:"",n:0};}
  else ISTEP={k:IRANGE,n:n+by};
  renderInsights();
}
const iCanNext=()=>{const n=ISTEP.k===IRANGE?ISTEP.n:0;if(IRANGE==="custom"){const r=iRange("custom");return addDays(r[0],iLen(r))<=today();}return n<0||IRANGE==="lastweek"||IRANGE==="lastmonth";};

/* ---------- reading ---------- */
function iParse(raw){
  const ro=(raw.ro||[]).map(r=>({d:r[0],emp:r[1],area:r[2]||"",venue:venueOf({venue:r[3],area:r[2]}),s:r[4],e:r[5],h:+r[6]||0,c:+r[7]||0,pub:r[8]!==0,id:r[9]}));
  const ts=(raw.ts||[]).map(r=>({d:r[0],emp:r[1],area:r[2]||"",venue:venueOf({venue:r[3],area:r[2]}),s:r[4],e:r[5],h:r[6]==null?null:+r[6],c:+r[7]||0,rs:r[8],re:r[9],ap:!!r[10],br:r[11]}));
  const sales=raw.sales&&!raw.sales.error?raw.sales:{};
  const leave=(raw.leave||[]).map(l=>({emp:l[0],s:l[1],e:l[2],st:l[3],rule:l[4]||"",days:l[5]}));
  const sick=(raw.sick||[]).map(x=>({emp:x[0],d:x[1]}));
  const iD=x=>/^\d{4}-\d\d-\d\d$/.test(x)?x:"";
  const D={from:iD(raw.from),to:iD(raw.to),target:+raw.target||21.6,targets:raw.targets||null,kitchen:raw.kitchen!==false,vat:raw.vat==="ex"?"ex":"inc",ro,ts,sales,salesErr:raw.sales&&raw.sales.error,leave,sick};
  // v0.29: what counts as labour, and which sales the % is taken on, follow Settings
  D.cnt=r=>D.kitchen||r.venue!=="Kitchen";
  D.base=d=>{const x=(D.sales[d]||{}).t||0;return D.vat==="ex"?x/1.2:x;};
  D.tgt=d=>+((D.targets||{})[d.slice(0,7)])||D.target;
  return D;
}
function iDemo(from,to){
  // a believable sample built from the demo week, so the page can be explored without a backend
  const ro=[],ts=[],sales={};let i=0;const wk=Object.keys(WEEK).sort();
  for(let d=from;d<=to;d=addDays(d,1),i++){
    const src=WEEK[wk[i%7]]||[];const dow=iDw(d);
    src.forEach((s,j)=>{const st=d+s.start.slice(10,16),en=(s.end.slice(0,10)>s.start.slice(0,10)?addDays(d,1):d)+s.end.slice(10,16);
      const h=Math.max(0,(iMin(en)-iMin(st))/60-.5);ro.push([d,s.open?null:s.emp,s.area,s.venue||"",st,en,h,s.open?0:h*12.5,1,i*100+j]);
      if(!s.open&&d<today()&&(j*7+i)%17){const late=((j+i)%5===0)?22:-3,early=((j+2*i)%7===0)?-35:6;
        const a=iMin(st)+late,b=iMin(en)+early;const iso=m=>new Date(m*6e4).toISOString().slice(0,16)+":00";
        const hh=(b-a)/60-.5;ts.push([d,s.emp,s.area,s.venue||"",iso(a),iso(b),Math.round(hh*100)/100,Math.round(hh*12.5*100)/100,st,en,d<addDays(today(),-3)?1:0,(j+i)%3?0:30]);}});
    if(d<=today()){const base=[1200,1500,2600,4800,9800,12500,3200][dow];const h=Array(24).fill(0);
      [12,13,14,15,16,17,18,19,20,21,22,23,0,1,2].forEach((hr,k)=>h[hr]=Math.round(base*[2,5,4,2,2,4,9,14,16,14,10,8,5,3,2][k]/100));
      sales[d]={t:h.reduce((a,b)=>a+b,0),h};}
  }
  const T=n=>addDays(today(),n);
  const leave=[["Hugo S",T(-200),T(-199),"approved","Sick leave",2],["Gala N",T(3),T(12),"approved","Annual leave",8],["Saul J",T(-1),T(2),"approved","Unpaid leave",4],["Ines C",T(8),T(10),"approved","Annual leave",3],
    ["Carla V",T(30),T(31),"pending","Annual leave",2],["Gala N",T(-90),T(-77),"approved","Annual leave",12],["Saul J",T(-50),T(-44),"approved","Unpaid leave",7],["Hugo S",T(-60),T(-60),"approved","Sick leave",1],["Hugo S",T(-20),T(-18),"approved","Sick leave",3]];
  return {from,to,target:21.6,ro,ts,sales,leave,sick:[["Saul J",T(-40)]]};
}
const iKey=()=>(LIVE?"L":"D")+iRange(IRANGE).join("|");
const iClock=()=>new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/London"});
async function iLoad(force){
  const [f,t]=iRange(IRANGE),key=iKey();
  if(!INS)Object.keys(ICACHE).forEach(k=>delete ICACHE[k]);        // the pay rates or settings changed
  const c=ICACHE[key];
  if(c&&!force&&!(t>=today()&&Date.now()-c.ms>12e5)){INS=c.D;INSKEY=key;IAT=c.at;return INS;}
  if(!IFLY[key])IFLY[key]=(async()=>iParse(LIVE&&atLeast("mgr")?await api({fn:"insights",from:f,to:t}):iDemo(f,t)))().finally(()=>{delete IFLY[key];});
  const D=await IFLY[key];
  const ks=Object.keys(ICACHE);if(ks.length>7)delete ICACHE[ks[0]];
  ICACHE[key]={D,at:iClock(),ms:Date.now()};
  if(iKey()===key){INS=D;INSKEY=key;IAT=ICACHE[key].at;}
  return D;
}
function iMinNow(){const n=new Date();return Date.parse(n.toLocaleString("sv-SE",{timeZone:"Europe/London"}).replace(" ","T").slice(0,16)+":00Z")/6e4;}
function iDays(D){const out=[];for(let d=D.from;d<=D.to;d=addDays(d,1))out.push(d);return out;}
function iMatch(D){
  // pair every rostered shift with its timesheet (the backend already matched sheet→rota)
  const key=(e,s)=>e+"|"+String(s||"").slice(0,16);
  const bySh={};D.ts.forEach(t=>{if(t.rs)bySh[key(t.emp,t.rs)]=t;});
  const rows=[];
  D.ro.forEach(r=>{
    if(!r.emp||!r.pub)return;
    if(/sick|absen/i.test(r.area))return;            // absences are counted on the People page
    if(iMin(r.s)>iMinNow())return;                   // not started yet
    if(r.h>16)return;                                // the 23:00→17:30 typos don't count against anyone
    const t=bySh[key(r.emp,r.s)]||null;
    const o={r,t,d:r.d,emp:r.emp,venue:r.venue,area:r.area,noshow:!t,late:0,early:0,over:0,moved:false};
    if(t&&Math.abs(iMin(t.s)-iMin(r.s))>180){o.moved=true;rows.push(o);return;} // worked a different shift that day — not "late"
    if(t){const ls=iMin(t.s)-iMin(r.s);if(ls>ITOL)o.late=ls;
      if(t.e){const ee=iMin(r.e)-iMin(t.e);if(ee>ITOL)o.early=ee;const ov=iMin(t.e)-iMin(r.e);if(ov>ITOL)o.over=ov;}}
    rows.push(o);
  });
  const unros=D.ts.filter(t=>!t.rs);
  return {rows,unros};
}
function iDownload(){
  if(!ICSV)return;
  const q=v=>{const num=typeof v==="number";v=v==null?"":String(v);if(!num&&/^[=+\-@\t\r]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};   // text that starts like a formula is written as text; numbers stay numbers
  const blob=new Blob([ICSV.rows.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=ICSV.name+".csv";document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}

/* ---------- the frame: side bar, and the one row a phone gets ---------- */
const ISEC=[["Money",[["overview","Costs & sales","pound","Did the pay fit the sales?"],["byhour","Sales by hour","bars","When the money comes in"]]],
  ["People",[["attend","Attendance","clock","Late, early, no-shows"],["hours","Hours & rules","rule","Rest, long days, weekly hours"],["people","People & leave","ppl","Holidays, requests, availability"]]],
  ["Data",[["deputy","Everything in Deputy","table","The full tables"]]]];
const iSecOf=k=>ISEC.flatMap(g=>g[1]).find(s=>s[0]===k)||ISEC[0][1][0];
function iFrame(){
  const S=iSecOf(IPAGE),r=iRange(IRANGE),nm=pESC(iName()),dates=stDate(r[0])+(r[0]===r[1]?"":" – "+stDate(r[1]));
  document.getElementById("i-from").value=r[0];document.getElementById("i-to").value=r[1];
  const per=document.getElementById("i-per"),nx=iCanNext()?"":" disabled";
  per.querySelector(".in-p1").innerHTML=`<b>${nm}</b><button data-st="-1" aria-label="The period before">${iI("left")}</button><button data-st="1" aria-label="The period after"${nx}>${iI("right")}</button>`;
  const off=IPAGE==="people"||IPAGE==="deputy";per.classList.toggle("off",off);per.querySelector(".in-p2").innerHTML=off?"This page has its own dates":iI("cal")+dates;
  per.querySelector(".in-pre").innerHTML=IPRE.map(p=>`<button data-r="${p[0]}" aria-pressed="${p[0]===IRANGE&&!(ISTEP.k===IRANGE&&ISTEP.n)}">${p[1]}</button>`).join("")+`<button class="pk" data-pick="1" aria-expanded="${per.classList.contains("pick")}" aria-pressed="${IRANGE==="custom"}">Pick dates</button>`;
  document.getElementById("i-nav").innerHTML=ISEC.map(g=>`<h4>${g[0]}</h4>`+g[1].map(s=>`<button class="in-si" data-p="${s[0]}"${s[0]===IPAGE?' aria-current="page"':""}>${iI(s[2])}<span><b>${pESC(s[1])}</b><small>${s[3]}</small></span></button>`).join("")).join("");
  const still=IPAGE==="people"?"Next 6 weeks":"";
  document.getElementById("i-ctl").innerHTML=`<button class="in-sec" data-o="sec" aria-expanded="${IOPEN==="sec"}">${iI(S[2])}<b>${pESC(S[1])}</b>${iI("down")}</button>`+
    (IPAGE==="deputy"?"":still?`<span class="in-pp"><b>${still}</b></span>`:`<span class="in-pp"><button data-st="-1" aria-label="The period before">${iI("left")}</button><button data-o="per" aria-expanded="${IOPEN==="per"}"><b>${nm.replace("Last 4 weeks","4 weeks")}</b></button><button data-st="1" aria-label="The period after"${nx}>${iI("right")}</button></span>`);
  document.getElementById("i-pd").textContent=IPAGE==="deputy"||still?"":dates+" · "+iN(iLen(r),"day");
  const sd=document.getElementById("i-side");sd.classList.toggle("osec",IOPEN==="sec");sd.classList.toggle("oper",IOPEN==="per");
  iFoot();
}
function iFoot(t){document.getElementById("i-status").textContent=t||(LIVE?(IAT?"Read at "+IAT+". ":"")+"Sales from Square, hours and pay from Deputy. Nothing is written to either.":"Sample figures, made up to show the page.");}
const iHead=(t,sub,extra)=>`<div class="in-ph"><h1>${t}</h1><span class="in-sub">${sub}</span>${extra||""}${ICSV?`<button class="in-btn" id="i-csv" aria-label="Download this table">${iI("dl")}<span>Download</span></button>`:""}</div>`;
function iSkel(){const S=iSecOf(IPAGE);return `<div class="in-ph"><h1>${pESC(S[1])}</h1><span class="in-sub">${LIVE?"Reading "+iN(iLen(iRange(IRANGE)),"day")+" from Deputy and Square. The first time takes 10 to 20 seconds.":""}</span></div><div class="in-nums">${'<div class="in-card in-nb"><span class="sk" style="width:9ch"></span><div class="in-big"><b><span class="sk" style="width:5ch;height:.8em"></span></b></div><span class="sk" style="width:80%"></span></div>'.repeat(4)}</div><div class="in-card" style="height:320px"></div>`;}
async function renderInsights(force){
  const el=document.getElementById("i-body");if(!el)return;
  iFrame();
  const seq=++ISEQ;
  if(IPAGE==="deputy"){return iMirror(force);}
  if(force||!ICACHE[iKey()])el.innerHTML=iSkel();
  let D;
  try{D=await iLoad(force);}catch(e){if(seq!==ISEQ)return;el.innerHTML=`<div class="in-card in-nb"><p class="in-say">Couldn't read it: ${pESC(e.message)}${String(e.message).includes("unknown fn")?" — the backend needs its v0.16 update.":""}</p><button class="in-btn" id="i-retry" style="margin-top:10px">Try again</button></div>`;return;}
  if(seq!==ISEQ||IPAGE==="deputy")return;
  iDraw(D);
}
function iDraw(D){
  const el=document.getElementById("i-body");ICSV=null;
  const P={overview:iCosts,attend:iAttend,hours:iHours,byhour:iByHour,people:iPeople}[IPAGE]||iCosts;
  const act=document.activeElement&&el.contains(document.activeElement)?document.activeElement.dataset.k:null;
  el.innerHTML=P(D);iFoot();
  if(act){const b=[...el.querySelectorAll("[data-k]")].find(x=>x.dataset.k===act);if(b)b.focus({preventScroll:true});}
  if(IPAGE==="people")iPeopleMore(D);
}
const iAgain=()=>{if(INS&&INSKEY===iKey())iDraw(INS);else renderInsights();};

/* ---------- 1 · Costs & sales ---------- */
/* one day: what came in, what the team cost, and whether its hours are in yet. Today and days still waiting for
   their timesheets stay out of every comparison: sales without hours would look like a cheap day. */
function iPerDay(D){
  const t=today(),P={};iDays(D).forEach(d=>P[d]={d,s:(D.sales[d]||{}).t||0,b:D.base(d),pay:0,all:0,h:0,rh:0,rc:0,oh:0,on:0});
  D.ts.forEach(x=>{const p=P[x.d];if(!p)return;p.h+=x.h||0;p.all+=x.c||0;if(D.cnt(x))p.pay+=x.c||0;});
  D.ro.forEach(r=>{const p=P[r.d];if(!p||r.h>16)return;if(!r.emp){p.oh+=r.h;p.on++;return;}p.rh+=r.h;p.rc+=r.c;});
  Object.values(P).forEach(p=>{p.wait=p.d>t?"later":p.d===t?"today":!p.h&&p.rh>0&&p.d>=addDays(t,-2)?"wait":"";
    p.allow=p.b*D.tgt(p.d)/100;p.pct=!p.wait&&p.b>0&&p.pay>0?p.pay/p.b*100:null;p.diff=p.pct==null?null:p.pay-p.allow;p.pt=p.pct==null?null:p.pct-D.tgt(p.d);});
  return P;
}
const iSum=(l,k)=>l.reduce((u,x)=>u+(x[k]||0),0);
const iOver=(n,w)=>Math.abs(n)<1?"on target":gbp(Math.abs(n))+(n>0?" over":" under")+(w?" target":"");
function iTot(l){const x=l.filter(p=>!p.wait&&(p.b>0||p.pay>0)),b=iSum(x,"b"),pay=iSum(x,"pay"),al=iSum(x,"allow");return {n:x.length,b,pay,allow:al,s:iSum(l,"s"),pct:b&&pay?pay/b*100:null,tgt:b?al/b*100:null,diff:pay-al};}
function iCosts(D){
  const P=iPerDay(D),L=Object.values(P),F=L.filter(p=>!p.wait),T=iTot(F),r=[D.from,D.to],left=L.filter(p=>p.wait==="today"||p.wait==="wait");
  const who=D.kitchen?"everyone, front and kitchen":"front of house, kitchen left out",tgt=T.tgt||D.target,big=T.tgt!=null;
  /* card 1 */
  const pt=big?T.pct-T.tgt:0,tone=!big?"":pt>2?"red":pt>.05?"amb":"ok",mx=Math.max(30,Math.ceil(Math.max(T.pct||0,tgt)*1.15/10)*10);
  let h1=`<div class="in-card in-nb in-hero ${tone}">${iLab("Pay against sales")}<div class="in-big"><b>${big?T.pct.toFixed(1)+"%":"–"}</b>${big?iTag(Math.abs(pt)<.05?"ON TARGET":Math.abs(pt).toFixed(1)+(pt>0?" OVER TARGET":" UNDER TARGET"),tone):""}</div>
    <div class="in-meter"><i style="width:${Math.min(100,(T.pct||0)/mx*100)}%"></i><u style="left:${tgt/mx*100}%"></u></div><div class="in-scale"><span>0%</span><span class="tg" style="left:${tgt/mx*100}%">target ${tgt.toFixed(1)}%</span><span class="end">${mx}%</span></div>
    <p>${big?`The team cost <b>${gbp(T.pay)}</b>. On these sales the target allows <b>${gbp(T.allow)}</b>, so the period ran <b>${iOver(T.diff)}</b>.`:D.salesErr?"Square didn't answer, so there are no sales to compare the pay with.":"No day in this period has both its sales and its hours yet."}${D.vat==="ex"?" Sales are taken without VAT.":""}</p></div>`;
  /* card 2 */
  const S=L.filter(p=>p.wait!=="later"),smx=Math.max(1,...S.map(p=>p.s)),tr=S.filter(p=>p.s>0&&p.wait!=="today"),wh=F.filter(p=>p.s>0&&p.h>0);
  let h2=`<div class="in-card in-nb">${iLab("Sales")}<div class="in-big"><b>${gbp(iSum(S,"s"))}</b></div><div class="in-spark" aria-hidden="true">${S.map(p=>`<i${iDw(p.d)===4||iDw(p.d)===5?' class="k"':""} style="height:${Math.max(p.s?4:0,p.s/smx*100)}%" title="${stDate(p.d)} · ${gbp(p.s)}"></i>`).join("")}</div><div class="in-cap">day by day${S.length>6?", Fridays and Saturdays stand out":""}</div>
    <div class="in-two"><div><b>${tr.length?gbp(iSum(tr,"s")/tr.length):"–"}</b><span>average day</span></div><div><b>${wh.length?gbp(iSum(wh,"s")/iSum(wh,"h")):"–"}</b><span>sales per hour worked</span></div></div></div>`;
  /* card 3 */
  const rh=iSum(F,"rh"),ah=iSum(F,"h"),rc=iSum(F,"rc"),ac=iSum(F,"all"),on=iSum(F,"on"),oh=iSum(F,"oh");
  const bul=(l,a,b,f)=>{const m=Math.max(a,b)||1,v=iPct(b,a);return `<div class="in-bul"><div class="in-bh"><b>${l}</b>${v==null?"":iTag((v>0?"+":v<0?"−":"")+Math.abs(v).toFixed(1)+"%",v>0?"amb":"ok")}</div><div class="in-bt"><i class="ro" style="width:${a/m*100}%"></i><i class="ac" style="width:${b/m*100}%"></i></div><div class="in-bf"><span><em class="k1"></em>worked <b>${f(b)}</b></span><span><em class="k2"></em>rota <b>${f(a)}</b></span></div></div>`;};
  let h3=`<div class="in-card in-nb">${iLab("The rota against the clock")}${bul("Hours",rh,ah,iH0)}${bul("Pay",rc,ac,gbp)}${on?`<div class="in-cap">plus ${iH(oh)} in ${iN(on,"open shift")} that nobody took</div>`:""}</div>`;
  /* card 4 */
  const M=iMatch(D),ov=M.rows.reduce((u,o)=>u+o.over,0)/60,ur=M.unros,lk=[],W=F.filter(p=>p.pct!=null&&p.s>=200).sort((a,b)=>b.pct-a.pct)[0];
  if(ov>=1)lk.push([iH0(ov),`stayed past the rota, about ${gbp(ov*12.71)} of pay nobody planned`,"attend"]);
  if(ur.length)lk.push([ur.length,`${ur.length===1?"timesheet":"timesheets"} with no shift on the rota (${iH(ur.reduce((u,t)=>u+(t.h||0),0))})`,"attend"]);
  if(W)lk.push([Math.round(W.pct)+"%",`heaviest day: ${stDate(W.d)}, on ${gbp(W.s)} of sales`,"d:"+W.d]);
  let h4=`<div class="in-card in-nb in-look">${iLab("Worth a look")}${lk.map(x=>`<button data-go2="${x[2]}"><b>${x[0]}</b><span>${x[1]}</span></button>`).join("")||'<p class="in-say">Nothing stands out in this period.</p>'}</div>`;
  /* the calendar */
  if(!P[ISEL]||P[ISEL].wait==="later")ISEL=(F.filter(p=>p.s>0||p.h>0).pop()||S[S.length-1]||{}).d||null;
  const tint=p=>p.wait?"tw":p.pct==null?"tc":p.pt<=-5?"u2":p.pt<-1?"u1":p.pt<=1?"n0":p.pt<=10?"o1":"o2",mk=p=>p.pt>1?'<em class="ao">▲</em>':p.pt<-1?'<em class="au">▼</em>':"";
  const cell=p=>{if(!p)return '<span class="in-dy out"></span>';const later=p.wait==="later",none=!p.wait&&!p.s&&!p.h&&!p.rh&&!D.salesErr,w=p.wait==="today"?"today":later?"":"not in yet";
    const say=stDate(p.d)+(later?"":", sales "+gbp(p.s)+(p.pct!=null?", pay "+gbp(p.pay)+", "+p.pct.toFixed(1)+"%":none?", closed":w?p.wait==="today"?", today, hours not in yet":", hours not in yet":p.s?", no hours":", no sales"));
    return `<button class="in-dy ${none?"tn":tint(p)}" data-day="${p.d}" data-k="d${p.d}" aria-pressed="${p.d===ISEL}" aria-label="${say}"${later?" disabled":""}><span class="dn">${iDom(p.d)}</span>${later?"":none?"<small>closed</small>":p.wait?`<b class="sl">${p.s?iK(p.s):""}</b><small>${w.replace(" yet","<i> yet</i>")}</small>`:`<span class="pct">${p.pct==null?`<s>${p.s?"no hours":"no sales"}</s><q>–</q>`:mk(p)+Math.round(p.pct)+"%"}</span><b class="sl">${iK(p.s)}</b><i class="sb" style="width:${p.s?Math.max(3,p.s/smx*100):0}%"></i>`}</button>`;};
  const wks=[];for(let m=monday(D.from);m<=D.to;m=addDays(m,7))wks.push(m);
  const wt=(s,x,w)=>`<span class="in-wt"><b>${gbp(s)}</b><small>${x.pct!=null?x.pct.toFixed(1)+"% · "+iOver(x.diff):w||"no hours"}</small></span>`;
  const wk=wks.map(m=>{const l=[0,1,2,3,4,5,6].map(i=>P[addDays(m,i)]),has=l.filter(p=>p&&p.wait!=="later"),x=iTot(has.filter(p=>!p.wait));return {m,l,x,s:iSum(has,"s"),w:has.some(p=>p.wait)?"so far, hours not in":""};});
  const avg=wks.length>1?`<div class="in-cg avg"><span class="in-wl">Average</span>${[0,1,2,3,4,5,6].map(i=>{const x=F.filter(p=>iDw(p.d)===i&&p.s>0),t=iTot(x);return `<span class="in-dy avc"><b class="sl">${x.length?iK(iSum(x,"s")/x.length):"–"}</b><span class="pct">${t.pct!=null?Math.round(t.pct)+"%":""}</span></span>`;}).join("")}${wt(iSum(S,"s"),T)}</div>`:"";
  const sp=P[ISEL],pick=sp?[stDate(sp.d),`sales <b>${gbp(sp.s)}</b>`,sp.pct!=null?`pay <b>${gbp(sp.pay)}</b>`:"",sp.pct!=null?`<b>${sp.pct.toFixed(1)}%</b>`:"",sp.diff!=null?iOver(sp.diff,1):sp.wait?"hours not in yet":sp.s?"no hours":sp.h?`no sales, ${fH(Math.round(sp.h*10)/10)} h worked`:"closed"].filter(Boolean).join(" · "):"";
  const open=sp?`<button class="in-btn k" data-ts="${sp.d}">Open the timesheets</button>`:"";
  const cal=`<div class="in-card in-cal" id="i-chart"><div class="in-ch"><h2>Day by day</h2><span class="in-sub">pay against sales</span><span class="in-pick">${pick}${open}</span></div>
    <div class="in-cg hd"><span></span>${DOW.map(x=>`<span><s>${x}</s><q>${x[0]}</q></span>`).join("")}<span class="in-wt">The week</span></div>
    ${wk.map(w=>`<div class="in-cg"><span class="in-wl">${iWeekName(w.m)}</span>${w.l.map(cell).join("")}${wt(w.s,w.x,w.w)}</div>`).join("")}${avg}
    <div class="in-lg"><span>Colour = pay against the ${tgt.toFixed(1)}% target:</span><span><i class="u2"></i>5 points or more under</span><span><i class="u1"></i>▼ under</span><span><i class="n0"></i>on target</span><span><i class="o1"></i>▲ over</span><span><i class="o2"></i>▲ 10 or more over</span><span class="sbk"><i></i>bar = sales that day</span></div></div>`;
  const pday=sp?`<div class="in-card in-pday"><div class="in-bh"><b>${stDate(sp.d)}</b>${sp.diff!=null?iTag(iOver(sp.diff).toUpperCase(),sp.diff>=1?"red":"ok"):""}</div><div class="in-p3"><div><span>Sales</span><b>${gbp(sp.s)}</b></div><div><span>Pay</span><b>${sp.pct!=null?gbp(sp.pay):"–"}</b></div><div><span>Pay against sales</span><b>${sp.pct!=null?sp.pct.toFixed(1)+"%":"–"}</b></div></div>${open}</div>`:"";
  const pwk=`<div class="in-card in-pwk">${iLab("Week by week")}${wk.map(w=>`<div><span>${iWeekName(w.m)}</span><b>${gbp(w.s)}</b><span class="m">${w.x.pct!=null?w.x.pct.toFixed(1)+"%":""}</span><em class="${w.x.pct==null?"":w.x.diff>=1?"o":"u"}">${w.x.pct==null?"not in yet":(w.x.diff>=1?"▲ ":"▼ ")+gbp(Math.abs(w.x.diff))}</em></div>`).join("")}</div>`;
  /* by place, and what the calendar says */
  const V={};F.forEach(p=>{V[p.d]=1;});const vv={};const va=(v,k,x)=>{(vv[v]=vv[v]||{rh:0,rc:0,ah:0,ac:0})[k]+=x;};
  D.ro.forEach(x=>{if(!x.emp||x.h>16||!V[x.d])return;va(x.venue,"rh",x.h);va(x.venue,"rc",x.c);});D.ts.forEach(x=>{if(!V[x.d])return;va(x.venue,"ah",x.h||0);va(x.venue,"ac",x.c||0);});
  const vk=BV.filter(v=>vv[v]).sort((a,b)=>vv[b].ac-vv[a].ac),vm=Math.max(1,...vk.map(v=>Math.max(vv[v].rc,vv[v].ac)));
  let story="";
  if(wks.length>2){const g=[0,1,2,3,4,5,6].map(i=>({i,...iTot(F.filter(p=>iDw(p.d)===i))})).filter(x=>x.pay>0),un=g.filter(x=>x.diff<0),ovr=g.filter(x=>x.diff>0),tu=-iSum(un,"diff"),to=iSum(ovr,"diff");
    const main=(l,t)=>l.filter(x=>Math.abs(x.diff)>t*.08).map(x=>DOWL[x.i]+"s"),av=l=>iSum(l,"s")/Math.max(1,iSum(l,"n"));
    if(tu>=50&&to>=50)story=`<b>What the calendar says.</b> ${iAnd(main(un,tu))} came in ${gbp(tu)} under target. ${iAnd(main(ovr,to))} ran ${gbp(to)} over.${T.diff>=1&&av(ovr)<av(un)?` The quieter days are where the ${gbp(T.diff)} went.`:""}`;
    else if(to>=50)story=`<b>What the calendar says.</b> Every day of the week ran at or over target, most of all ${DOWL[ovr.sort((a,b)=>b.diff-a.diff)[0].i]}s.`;
    else if(tu>=50)story=`<b>What the calendar says.</b> Every day of the week came in at or under target.`;}
  const place=`<div class="in-card in-place">${iLab("By place")}${vk.map(v=>`<div class="in-vn"><div class="in-bh"><b>${v}</b><span>${gbp(vv[v].ac)}</span></div><div class="in-bt"><i class="ro" style="width:${vv[v].rc/vm*100}%"></i><i class="ac" style="width:${vv[v].ac/vm*100}%"></i></div><div class="in-bf"><span>${iH0(vv[v].ah).replace(" h","")} h worked of ${iH0(vv[v].rh).replace(" h","")} on the rota</span></div></div>`).join("")}<div class="in-bf key"><span><em class="k1"></em>paid</span><span><em class="k2"></em>rota</span></div>${story?`<div class="in-story">${story}</div>`:""}</div>`;
  const out=left.length?`<div class="in-note">${iAnd(left.map(p=>p.wait==="today"?"today":stDate(p.d))).replace(/^t/,"T")} ${left.length===1?"is":"are"} left out of the comparisons until the hours are in.</div>`:"";
  const tb=iTable(D);
  return iHead("Costs &amp; sales",`<span class="in-dt">${stDate(r[0])+(r[0]===r[1]?"":" to "+stDate(r[1]))+" · "+iN(iLen(r),"day")} · </span>`+who)+(D.salesErr?`<div class="in-note red">Square didn't answer (${pESC(D.salesErr)}), so sales are missing for now.</div>`:"")+out+
    `<div class="in-nums">${h1}${h2}${h3}${h4}</div><div class="in-row"><div>${cal}</div><div>${pday}${pwk}${place}</div></div>`+
    iFold("table","Hours and pay, line by line","by place, area and person · the rota against the timesheets",tb);
}
function iTable(D){
  const G={};
  const add=(v,a,p,k,x)=>{G[v]=G[v]||{a:{},sh:0,ah:0,sc:0,ac:0};const V=G[v];V[k]+=x;V.a[a]=V.a[a]||{p:{},sh:0,ah:0,sc:0,ac:0};const A=V.a[a];A[k]+=x;A.p[p]=A.p[p]||{sh:0,ah:0,sc:0,ac:0};A.p[p][k]+=x;};
  D.ro.forEach(r=>{if(r.h>16)return;const p=r.emp||"Open shifts";add(r.venue,r.area||"—",p,"sh",r.h);add(r.venue,r.area||"—",p,"sc",r.c);});
  D.ts.forEach(t=>{add(t.venue,t.area||"—",t.emp,"ah",t.h||0);add(t.venue,t.area||"—",t.emp,"ac",t.c||0);});
  const csv=[["Place","Area","Person","Rota h","Worked h","Hours var %","Rota £","Paid £","Pay var %"]];
  const row=(cls,name,o,v,a,p)=>{csv.push([v,a||"",p||"",+o.sh.toFixed(2),+o.ah.toFixed(2),iPct(o.ah,o.sh),+o.sc.toFixed(2),+o.ac.toFixed(2),iPct(o.ac,o.sc)]);
    return `<tr class="${cls}"><td>${pESC(name)}</td><td>${iH(o.sh)}</td><td>${iH(o.ah)}</td><td>${iVar(iPct(o.ah,o.sh))}</td><td>${gbp(o.sc)}</td><td>${gbp(o.ac)}</td><td>${iVar(iPct(o.ac,o.sc))}</td></tr>`;};
  let tb="";
  BV.filter(v=>G[v]).forEach(v=>{tb+=row("g",v,G[v],v);
    Object.keys(G[v].a).sort().forEach(a=>{const A=G[v].a[a];tb+=row("g2",a,A,v,a);
      Object.keys(A.p).sort((x,y)=>(A.p[y].ac+A.p[y].sc)-(A.p[x].ac+A.p[x].sc)).forEach(p=>tb+=row("p",p,A.p[p],v,a,p));});});
  ICSV={name:"cuadrilla-hours-costs-"+D.from+"-to-"+D.to,rows:csv};
  return `<div class="iscroll"><table class="itab"><thead><tr><th>Where / who</th><th>Rota h</th><th>Worked h</th><th>Var</th><th>Rota £</th><th>Paid £</th><th>Var</th></tr></thead><tbody>${tb}</tbody></table></div>
    <p class="in-say">Pay uses the real rates and counts salaried managers by the hour (annual ÷ 52 ÷ 45). Deputy shows £0 for unapproved sheets and salaried people. Sales are Square card takings without tips, trading day 6am to 6am. Pay only: no employer's NI or pension.</p>`;
}

/* ---------- 2 · Sales by hour ---------- */
const IHRS=[10,11,12,13,14,15,16,17,18,19,20,21,22,23,0,1,2];
const ISTEPS={sales:[1,100,500,1000,2000,2750],staff:[.05,3,8,13,18,23],perhead:[1,15,35,60,90,120]};
function iHourly(D){
  if(D.hourly)return D.hourly;
  const all=iDays(D).filter(d=>D.sales[d]&&D.sales[d].t>0),past=all.filter(d=>d<today()),days=past.length?past:all;
  const S={},T={},N={};for(let w=0;w<7;w++){S[w]={};T[w]={};N[w]=0;}
  days.forEach(d=>{const w=iDw(d);N[w]++;(D.sales[d].h||[]).forEach((v,hr)=>S[w][hr]=(S[w][hr]||0)+v);});
  const dset=new Set(days);
  D.ts.forEach(t=>{if(!dset.has(t.d)||!t.s)return;const w=iDw(t.d),a=iMin(t.s),b=t.e?iMin(t.e):iMinNow(),base=iMin(t.d+"T00:00");
    for(let m=Math.floor(a/60)*60;m<b;m+=60){const ov=Math.min(b,m+60)-Math.max(a,m);if(ov<=0)continue;const hr=((Math.floor((m-base)/60))%24+24)%24;T[w][hr]=(T[w][hr]||0)+ov/60;}});
  const s=(w,h)=>N[w]?(S[w][h]||0)/N[w]:0,t=(w,h)=>N[w]?(T[w][h]||0)/N[w]:0;
  // takings land an hour or two after people sit down: the people on in two hours against what is paid an hour later
  const lagS=(w,h)=>(s(w,(h+1)%24)+s(w,(h+2)%24))/2,lagT=(w,h)=>(t(w,h)+t(w,(h+1)%24))/2;
  return D.hourly={days,N,s,t,lagS,lagT,sum:h=>[0,1,2,3,4,5,6].reduce((u,w)=>u+(S[w][h]||0),0)};
}
function iByHour(D){
  const H=iHourly(D);
  if(!H.days.length)return iHead("Sales by hour","")+`<div class="in-card in-nb"><p class="in-say">${D.salesErr?"Square didn't answer: "+pESC(D.salesErr):"No Square sales in this period yet."}</p></div>`;
  const tot=[...Array(24).keys()].reduce((u,h)=>u+H.sum(h),0)||1,sum=l=>l.reduce((u,h)=>u+H.sum(h),0),pc=v=>Math.round(v/tot*100)+"%";
  const eve=sum([19,20,21,22]),early=sum([6,7,8,9,10,11,12,13,14,15,16,17]),late=sum([0,1,2,3,4,5]);
  let B={v:-1};for(let w=0;w<7;w++)IHRS.forEach(h=>{const v=H.s(w,h);if(v>B.v)B={w,h,v};});
  if(IDOW==null||!H.N[IDOW]){IDOW=B.w;IHR=null;}
  const card=(l,b,c)=>`<div class="in-card in-nb">${iLab(l)}<div class="in-big"><b>${b}</b></div><div class="in-cap">${c}</div></div>`;
  const nums=`<div class="in-nums n4">${card("The evening",pc(eve),"of all takings land between 19:00 and 23:00")}${card("Busiest hour",DOW[B.w]+" "+iHh(B.h)+":00",`${gbp(B.v)} on an average ${DOWL[B.w]}, with ${Math.round(H.t(B.w,B.h))} people on the clock`)}${card("Before 18:00",pc(early),`of takings, ${gbp(early)} in the period`)}${card("After midnight",pc(late),`of takings, ${gbp(late)} in the period`)}</div>`;
  const val=(w,h)=>!H.N[w]?null:IHEAT==="sales"?H.s(w,h):IHEAT==="staff"?H.t(w,h):H.lagT(w,h)>=.5?H.lagS(w,h)/H.lagT(w,h):null;
  const st=ISTEPS[IHEAT],step=v=>v==null?0:st.filter(x=>v>=x).length,fmt=(v,k)=>v==null||k<3?"":IHEAT==="staff"?Math.round(v):v>=1000?(v/1000).toFixed(1)+"k":Math.round(v);
  const day=w=>IHEAT==="staff"?iH0(IHRS.reduce((u,h)=>u+H.t(w,h),0)):gbp([...Array(24).keys()].reduce((u,h)=>u+H.s(w,h),0));
  const csv=[["Day","Hour","Average takings £","Average people on"]];
  const grid=`<div class="in-hs"><div class="in-hg hd"><span></span>${IHRS.map(h=>`<span>${iHh(h)}</span>`).join("")}<span class="dt">The day</span></div>${DOW.map((n,w)=>`<div class="in-hg${w===IDOW?" on":""}"><button class="hl" data-dow="${w}" data-k="w${w}" aria-pressed="${w===IDOW}"${H.N[w]?"":" disabled"}>${n}</button>${IHRS.map(h=>{const v=val(w,h),k=step(v);csv.push([n,iHh(h)+":00",+H.s(w,h).toFixed(2),+H.t(w,h).toFixed(1)]);return `<button class="h${k}${w===IDOW&&h===IHR?" on":""}" data-dow="${w}" data-hr="${h}" data-k="w${w}h${h}" tabindex="-1"${H.N[w]?"":" disabled"} aria-label="${n} ${iHh(h)}:00, ${gbp(H.s(w,h))}, ${Math.round(H.t(w,h)*10)/10} people on">${fmt(v,k)}</button>`;}).join("")}<span class="dt"><b>${H.N[w]?day(w):"–"}</b></span></div>`).join("")}</div>`;
  ICSV={name:"cuadrilla-sales-by-hour-"+D.from+"-to-"+D.to,rows:csv};
  const u=x=>IHEAT==="staff"?String(x):x>=1000?"£"+(x/1000)+"k":"£"+x;
  const lg=`<div class="in-lg hlg"><span>${IHEAT==="sales"?"Average takings in that hour":IHEAT==="staff"?"Average people on the clock":"Takings for each person on, an hour later"}:</span>${st.map((x,i)=>`<span><i class="h${i+1}"></i>${i===0?"under "+u(st[1]):u(x)+(i===5?" and up":"")}</span>`).join("")}<span class="r">after midnight belongs to the night before</span></div>`;
  /* the chosen day: takings above, people under it, each on its own scale */
  const w=IDOW,mS=Math.max(...IHRS.map(h=>H.s(w,h))),mT=Math.max(...IHRS.map(h=>H.t(w,h))),nice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v||1)));return [1,1.5,2,2.5,3,3.5,4,5,6,8,10].map(x=>x*p).find(x=>x>=v)||v;},tS=nice(mS||1),tT=nice(mT||1);
  const strip=(l,f,mx,top,k,fv)=>{const pk=IHRS.reduce((a,h)=>f(w,h)>f(w,a)?h:a,IHRS[0]);return `<div class="in-st"><span class="in-lab">${l}</span><span class="tk">${top}</span><div class="ax">${IHRS.map(h=>`<span${h===IHR?' class="on"':""}><i class="${k}" style="height:${f(w,h)/mx*100}%">${(IHR==null?h===pk:h===IHR)&&f(w,h)>0?`<b>${fv(f(w,h))}</b>`:""}</i></span>`).join("")}</div></div>`;};
  const one=`<div class="in-sel"><div class="in-ch"><h2>${DOWL[w]}</h2><span class="in-sub">${IHR==null?"takings and people on the clock, hour by hour. Tap another day or hour to change it.":`${iHh(IHR)}:00 · ${gbp(H.s(w,IHR))} taken · ${Math.round(H.t(w,IHR)*10)/10} people on the clock`}</span></div>
    ${strip("Takings",H.s,tS,iK(tS),"a",gbp)}${strip("People on",H.t,tT,Math.round(tT*10)/10,"b",v=>Math.round(v*10)/10)}<div class="in-st x"><span></span><div class="ax">${IHRS.map(h=>`<span>${iHh(h)}</span>`).join("")}</div></div></div>`;
  /* where the hours could move */
  const slots=[];for(let x=0;x<7;x++)if(H.N[x])IHRS.forEach(h=>{const s=H.lagS(x,h),t=H.lagT(x,h);if(t>=3)slots.push({w:x,h,s,t,r:s/t});});
  slots.sort((a,b)=>a.r-b.r);const once=(l,n)=>{const o=[];l.forEach(x=>{if(o.length<n&&!o.some(y=>y.w===x.w))o.push(x);});return o.sort((a,b)=>a.w-b.w);};
  const q=once(slots.filter(x=>x.h>=12&&x.h<=22),3),z=once(slots.slice().reverse().filter(x=>!q.includes(x)),3);
  const mv=(x,k)=>`<li>${iTag(k?"STRETCHED":"QUIET",k?"red":"amb")}<div><b>${DOW[x.w]} ${iHh(x.h)}:00 to ${iHh((x.h+2)%24)}:00</b><span>${Math.round(x.t*10)/10} people on · ${gbp(x.s*2)} taken in the two hours from ${iHh((x.h+1)%24)}:00</span></div></li>`;
  const move=`<div class="in-card in-place">${iLab("Where the hours could move")}${slots.length>=6?`<ul class="in-mv">${q.map(x=>mv(x,0)).join("")}${z.map(x=>mv(x,1)).join("")}</ul>`:'<p class="in-say">Not enough days in this period to say.</p>'}<div class="in-story">Takings are payments, which land an hour or two after people sit down, and "people on" counts the kitchen too. So it is a place to look, not a verdict.</div></div>`;
  const ns=[...new Set(DOW.map((_,i)=>H.N[i]).filter(Boolean))];
  const sub=ns.length===1?(ns[0]===1?"one of each day in the period":`the average of the ${ns[0]} Mondays, ${ns[0]} Tuesdays and so on in the period`):"averages over the "+iN(H.days.length,"day")+" with sales";
  const seg=`<span class="in-seg" role="group" aria-label="What the grid shows">${[["sales","Takings"],["staff","People on"],["perhead","Takings per person"]].map(x=>`<button data-h="${x[0]}" data-k="h${x[0]}" aria-pressed="${IHEAT===x[0]}">${x[1]}</button>`).join("")}</span>`;
  return iHead("Sales by hour",sub+(H.days.length<iDays(D).filter(d=>D.sales[d]).length?" · today left out":""))+nums+`<div class="in-row"><div class="in-card in-cal"><div class="in-ch"><h2>The week, hour by hour</h2>${seg}</div>${grid}${lg}${one}</div><div>${move}</div></div>`;
}

/* ---------- 3 · Attendance ---------- */
function iAttend(D){
  const M=iMatch(D),R=M.rows,n=R.length||1,ns=R.filter(o=>o.noshow),la=R.filter(o=>o.late),ea=R.filter(o=>o.early),ov=R.filter(o=>o.over),pc=l=>(l.length/n*100).toFixed(1)+"% of shifts";
  const wk={};R.forEach(o=>{const m=monday(o.d),x=wk[m]=wk[m]||{n:0,ns:0,la:0,ea:0};x.n++;if(o.noshow)x.ns++;if(o.late)x.la++;if(o.early)x.ea++;});
  const top=Math.max(0,...Object.values(wk).map(x=>x.n)),wks=Object.keys(wk).sort().filter(m=>wk[m].n>=Math.max(5,top*.25));   // a week with a handful of shifts would draw a false jump
  const line=k=>{if(wks.length<3)return "";const v=wks.map(m=>wk[m][k]/wk[m].n*100),mx=Math.max(12,...v)*1.1,W=92,H=26,p=v.map((x,i)=>[6+i*(W-12)/(v.length-1),H-4-x/mx*(H-8)]);
    return `<svg class="in-ln" viewBox="0 0 ${W} ${H}" role="img" aria-label="Week by week: ${v.map(x=>Math.round(x)+"%").join(", ")}"><title>Week by week: ${v.map(x=>Math.round(x)+"%").join(", ")}</title><polyline points="${p.map(q=>q.map(x=>x.toFixed(1)).join()).join(" ")}"/><circle cx="${p[p.length-1][0]}" cy="${p[p.length-1][1].toFixed(1)}" r="4"/></svg>`;};
  const card=(l,b,c,g)=>`<div class="in-card in-nb in-at">${iLab(l)}<div class="in-big"><b>${b}</b>${g||""}</div><div class="in-cap">${c}</div></div>`;
  const past=ov.reduce((u,o)=>u+o.over,0)/60;
  const nums=`<div class="in-nums n5">${card("Late",la.length,pc(la)+(la.length?`, ${Math.round(la.reduce((u,o)=>u+o.late,0)/la.length)} min late on average`:""),line("la"))}${card("Left early",ea.length,(ea.length/n*100).toFixed(1)+"% of shifts left before the rota end",line("ea"))}${card("No-shows",ns.length,pc(ns)+", nobody clocked in",line("ns"))}${card("Stayed late",ov.length,past>=.5?`${iH0(past)} past the rota, about ${gbp(past*12.71)}`:"nothing past the rota")}${card("No rota behind it",M.unros.length,M.unros.length?"timesheets with no shift, "+iH(M.unros.reduce((u,t)=>u+(t.h||0),0)):"every timesheet has a shift")}</div>`;
  /* person by person */
  const pp={};R.forEach(o=>{const p=pp[o.emp]=pp[o.emp]||{n:0,ns:0,la:0,lm:0,ea:0,ov:0,sl:0,se:0,l:[]};p.n++;p.l.push(o);if(o.noshow)p.ns++;if(o.late){p.la++;p.lm+=o.late;}if(o.early)p.ea++;p.ov+=o.over;if(o.late)p.sl++;else if(o.early)p.se++;});
  const csv=[["Person","Shifts","No-shows","% no-shows","Late","% late","Avg mins late","Left early","% left early","Stayed late h"]];
  const ppl=Object.keys(pp).sort((a,b)=>(pp[b].ns*3+pp[b].la+pp[b].ea)-(pp[a].ns*3+pp[a].la+pp[a].ea)||pp[b].n-pp[a].n);
  ppl.forEach(p=>{const x=pp[p],q=a=>(a/x.n*100).toFixed(0)+"%";csv.push([p,x.n,x.ns,q(x.ns),x.la,q(x.la),x.la?Math.round(x.lm/x.la):"",x.ea,q(x.ea),+(x.ov/60).toFixed(2)]);});
  ICSV={name:"cuadrilla-attendance-"+D.from+"-to-"+D.to,rows:csv};
  const fm=x=>x?fmtT(x):"—",chip=o=>o.noshow?iTag("NO-SHOW","k"):[o.late?iTag("LATE "+o.late+" MIN","red"):"",o.early?iTag("LEFT "+o.early+" MIN EARLY","amb"):"",o.moved?iTag("OTHER TIMES","dim"):"",!o.late&&!o.early&&o.over?iTag("+"+o.over+" MIN","dim"):""].join("")||iTag("AS THE ROTA","ok");
  const li=(o,nm)=>`<li><span class="w">${nm?`<b>${pESC(o.emp)}</b> `:""}${stDate(o.d)}</span><span class="m">rota ${fm(o.r.s)}–${fm(o.r.e)}${o.t?` · clock ${fm(o.t.s)}–${o.t.e?fm(o.t.e):"on"}`:""}</span><span class="a">${pESC(o.area)}</span><span class="t">${chip(o)}</span></li>`;
  const lim=IALL.att?ppl.length:11,sh=ppl.slice(0,lim);if(IWHO&&pp[IWHO]&&!sh.includes(IWHO))sh.push(IWHO);
  const row=p=>{const x=pp[p],op=p===IWHO;return `<button class="in-ar${op?" on":""}" data-who="${pESC(p)}" data-k="p${pESC(p)}" aria-expanded="${op}">${iAv(D,p)}<b>${pESC(p)}</b><span class="in-sq" aria-hidden="true">${Array.from({length:x.n},(_,i)=>`<i class="${i<x.sl?"l":i<x.sl+x.se?"e":i<x.sl+x.se+x.ns?"n":""}"></i>`).join("")}</span><span class="m a1">${x.la?`${x.la} late, ${Math.round(x.lm/x.la)} min`:"<u>never late</u>"}</span><span class="m a2">${x.ea?x.ea+" early":"<u>–</u>"}</span><span class="m a3">${x.ns?iN(x.ns,"no-show"):"<u>–</u>"}</span><span class="m a4">${x.ov>=3?"+"+iH(x.ov/60):"<u>–</u>"}</span></button>${op?`<ul class="in-xl">${x.l.slice().sort((a,b)=>a.r.s<b.r.s?1:-1).map(o=>li(o)).join("")}</ul>`:""}`;};
  const kg=[["l","late"],["e","left early"],["n","no-show"],["","as the rota"]].map(x=>`<span class="in-kg"><i class="${x[0]}"></i>${x[1]}</span>`).join("");
  const pbp=`<div class="in-card in-cal"><div class="in-ch"><h2>Person by person</h2><span class="in-sub">one square for each shift</span><span class="in-pick on">${kg}</span></div>
    <div class="in-ar hd"><span></span><span>Person</span><span>Their shifts</span><span>Late</span><span>Left early</span><span>No-show</span><span>Stayed late</span></div>${sh.map(row).join("")||'<p class="in-say">No shifts to check in this period yet.</p>'}
    <div class="in-more">${iMore("att",ppl.length-lim)}<span>Tap a name to see each of their shifts.</span></div></div>`;
  /* by place */
  const vb={};R.forEach(o=>{const v=vb[o.venue]=vb[o.venue]||{n:0,la:0,ea:0};v.n++;if(o.late)v.la++;if(o.early)v.ea++;});
  const vk=BV.filter(v=>vb[v]).sort((a,b)=>vb[b].n-vb[a].n),vm=Math.max(20,...vk.map(v=>Math.max(vb[v].la,vb[v].ea)/vb[v].n*100));
  const bar=(a,t,k)=>`<div class="in-vb"><i class="${k}" style="width:${a/t*100/vm*100}%"></i><span>${Math.round(a/t*100)}%</span></div>`;
  const big=vk.filter(v=>vb[v].n>=20),by=k=>big.slice().sort((a,b)=>vb[b][k]/vb[b].n-vb[a][k]/vb[a].n)[0];let st="";
  if(big.length>1){const a=by("la"),b=by("ea");if(vb[a].la)st+=` ${a} is late most often: ${vb[a].la} of ${vb[a].n} shifts, ${Math.round(vb[a].la/vb[a].n*100)}%.`;if(vb[b].ea)st+=` ${b} leaves early most: ${vb[b].ea} of ${vb[b].n} shifts, ${Math.round(vb[b].ea/vb[b].n*100)}%.`;}
  if(wks.length>2){const v=wks.map(m=>Math.round(wk[m].ea/wk[m].n*100));if(v.every((x,i)=>!i||x>v[i-1]))st+=` Left early went up each week, from ${v[0]}% to ${v[v.length-1]}%.`;else if(v.every((x,i)=>!i||x<v[i-1]))st+=` Left early came down each week, from ${v[0]}% to ${v[v.length-1]}%.`;}
  const place=`<div class="in-card in-place">${iLab("By place")}<div class="in-vh"><span></span><span>Late</span><span>Left early</span></div>${vk.map(v=>`<div class="in-vr"><div><b>${v}</b><small>${iN(vb[v].n,"shift")}</small></div>${bar(vb[v].la,vb[v].n,"l")}${bar(vb[v].ea,vb[v].n,"e")}</div>`).join("")}<div class="in-story"><b>What it says.</b>${st} Some of the early finishes will be people sent home on a quiet night, which the clock cannot tell apart.</div></div>`;
  const iss=R.filter(o=>o.noshow||o.late||o.early||o.over||o.moved).sort((a,b)=>(b.r.s||"")<(a.r.s||"")?-1:1),mvd=R.filter(o=>o.moved).length;
  const sel=`<label class="in-lim">Counts as late or early after <select id="i-tol">${[5,10,15,30].map(t=>`<option value="${t}"${t===ITOL?" selected":""}>${t} min</option>`).join("")}</select></label>`;
  return iHead("Attendance",iN(R.length,"shift")+" on the rota checked against the clock · open shifts left out",sel)+nums+`<div class="in-row">${pbp}<div>${place}</div></div>`+
    iFold("issues","Every shift with something to note",iN(iss.length,"shift")+", the latest first",`<ul class="in-xl flat">${iss.slice(0,150).map(o=>li(o,1)).join("")}</ul>${iss.length>150?`<p class="in-say">The latest 150. Tap a name above to see all of theirs, or download the table.</p>`:""}<p class="in-say">Unlike Deputy's own report, open shifts are not counted as no-shows, shifts in the Sick area are left out, and so are shifts longer than 16 hours, which are typing slips.${mvd?" "+iN(mvd,"shift was","shifts were")+" worked at very different times and "+(mvd===1?"is":"are")+" not counted as late.":""}</p>`);
}

/* ---------- 4 · Hours & rules ---------- */
const IRL=[["r11","Under 11 h rest","the law: 11 h between two working days","red","Under 11 h rest"],["h48","Over 48 h in a week","the law counts the average over 17 weeks, so one week is a warning","red","Over 48 h week"],["d6","Six or seven days","house rule: 5 days at most","amb","6 or 7 days"],["r12","Under 12 h rest","house rule: 12 h","amb","Under 12 h rest"]];
function iFlags(D){
  if(D.flags)return D.flags;
  const flags=[],per={};let long=0;const one=n=>fH(Math.round(n*10)/10);
  D.ts.forEach(t=>{if(t.s&&t.e&&(t.h||0)<=16&&iMin(t.e)-iMin(t.s)<=18*60)(per[t.emp]=per[t.emp]||[]).push(t);});
  Object.keys(per).forEach(p=>{const L0=per[p].sort((a,b)=>a.s<b.s?-1:1);
    // sheets less than 5h apart are one working day (split shifts, clock-out-and-back) — rest is measured between working days
    const L=[];L0.forEach(t=>{const last=L[L.length-1];if(last&&iMin(t.s)-iMin(last.e)<300){if(t.e>last.e)last.e=t.e;}else L.push({d:t.d,s:t.s,e:t.e});});
    for(let i=1;i<L.length;i++){const rest=(iMin(L[i].s)-iMin(L[i-1].e))/60;
      if(rest>=0&&rest<12)flags.push({k:rest<11?"r11":"r12",p,d:L[i].d,t:`${one(rest)} h between ${stDate(L[i-1].e.slice(0,10))} ${L[i-1].e.slice(11,16)} and ${stDate(L[i].s.slice(0,10))} ${L[i].s.slice(11,16)}`});}
    L0.forEach(t=>{if((t.h||0)>6){long++;if(!t.br)flags.push({k:"nb",p,d:t.d,t:`${one(t.h)} h on ${stDate(t.d)} with no break recorded`});}});
    const wk={};L0.forEach(t=>{const m=monday(t.d);wk[m]=wk[m]||{h:0,d:new Set()};wk[m].h+=t.h||0;wk[m].d.add(t.d);});
    Object.keys(wk).forEach(m=>{if(wk[m].h>48)flags.push({k:"h48",p,d:m,t:`${one(wk[m].h)} h in the week of ${stDate(m)}`});
      if(wk[m].d.size>5)flags.push({k:"d6",p,d:m,t:`${wk[m].d.size} days worked in the week of ${stDate(m)}`});});});
  return D.flags={flags,long,people:Object.keys(per)};
}
function iHours(D){
  const X=iFlags(D),F=X.flags,cn=k=>F.filter(f=>f.k===k).length,nb=cn("nb");
  const nums=`<div class="in-nums n5">${IRL.map(r=>{const c=cn(r[0]);return `<div class="in-card in-nb in-at ${c?r[3]:""}">${iLab(r[1])}<div class="in-big"><b>${c}</b>${iTag(r[3]==="red"?"THE LAW":"HOUSE RULE",c?r[3]:"dim")}</div><div class="in-cap">${r[2]}</div></div>`;}).join("")}
    <div class="in-card in-nb in-at soft">${iLab("No break recorded")}<div class="in-big"><b>${nb}</b>${iTag("CHECK THE CLOCK","dim")}</div><div class="in-cap">of ${iN(X.long,"shift")} over 6 h. ${X.long-nb===0?"None has":"Only "+(X.long-nb)+(X.long-nb===1?" has":" have")} a break on the timesheet.</div></div></div>`.replace("Only "+(X.long-nb),X.long&&nb/X.long<.5?String(X.long-nb):"Only "+(X.long-nb));
  const by={};X.people.forEach(p=>by[p]={r11:[],h48:[],d6:[],r12:[],nb:[]});F.forEach(f=>by[f.p][f.k].push(f));
  const wt=p=>by[p].r11.length*5+by[p].h48.length*4+by[p].d6.length*2+by[p].r12.length*1.5+by[p].nb.length*.01,ppl=X.people.slice().sort((a,b)=>wt(b)-wt(a)||(a<b?-1:1));
  const lim=IALL.rules?ppl.length:12,sh=ppl.slice(0,lim);
  const cell=(p,r)=>{const l=by[p][r[0]],n=l.length,on=IRULE&&IRULE.p===p&&IRULE.k===r[0];return n?`<button class="in-pips${on?" on":""}" data-rule="${r[0]}" data-rp="${pESC(p)}" data-k="${r[0]}${pESC(p)}" aria-expanded="${!!on}" aria-label="${pESC(p)}, ${r[1]}: ${n}">${`<i class="${r[3]==="red"?"l":"e"}"></i>`.repeat(Math.min(n,7))}<em>${n}</em></button>`:'<span class="in-pips"><u>–</u></span>';};
  const row=p=>{const on=IRULE&&IRULE.p===p,l=on?by[p][IRULE.k].slice().sort((a,b)=>a.d<b.d?-1:1):[];return `<div class="in-rr${on?" on":""}">${iAv(D,p)}<b>${pESC(p)}</b>${IRL.map(r=>`<span class="c" data-l="${r[4]}">${cell(p,r)}</span>`).join("")}<span class="c" data-l="No break recorded">${by[p].nb.length?`<button class="in-pips m${on&&IRULE.k==="nb"?" on":""}" data-rule="nb" data-rp="${pESC(p)}" data-k="nb${pESC(p)}">${by[p].nb.length}</button>`:'<span class="in-pips"><u>–</u></span>'}</span></div>${on?`<ul class="in-xl">${l.map(f=>`<li><span>${pESC(f.t)}</span></li>`).join("")}</ul>`:""}`;};
  const who=`<div class="in-card in-cal"><div class="in-ch"><h2>Who it touches</h2><span class="in-sub">one mark for each time, most serious first</span><span class="in-pick on"><span class="in-kg"><i class="l"></i>the law</span><span class="in-kg"><i class="e"></i>house rule</span></span></div>
    <div class="in-rr hd"><span></span><span>Person</span>${IRL.map(r=>`<span>${r[4]}</span>`).join("")}<span>No break recorded</span></div>${sh.map(row).join("")||'<p class="in-say">No timesheets in this period yet.</p>'}<div class="in-more">${iMore("rules",ppl.length-lim)}<span>Tap a mark to see the shifts behind it.</span></div></div>`;
  /* hours worked, week by week */
  const wh={};D.ts.forEach(t=>{const m=monday(t.d);wh[m]=(wh[m]||0)+(t.h||0);});const ms=Object.keys(wh).sort(),mx=Math.max(1,...Object.values(wh));
  const wks=`<div class="in-card in-place">${iLab("Hours worked, week by week")}${ms.map(m=>{const n=m<D.from?"from "+DOW[iDw(D.from)]:addDays(m,6)>D.to?"to "+DOW[iDw(D.to)]:"";return `<div class="in-vn"><div class="in-bh"><b>${iWeekName(m)}</b><span>${iH0(wh[m])}</span></div><div class="in-bt one"><i class="ac" style="width:${wh[m]/mx*100}%"></i></div>${n?`<div class="in-bf"><span>${n}</span></div>`:""}</div>`;}).join("")||'<p class="in-say">Nothing worked yet.</p>'}
    ${X.long>20&&nb/X.long>.5?`<div class="in-story"><b>About the breaks.</b> ${nb} of ${X.long} long shifts have no break on the timesheet. That many reads more like breaks not put on the clock than breaks not taken, but only the clock can prove it.</div>`:""}</div>`;
  return iHeadAfter("Hours &amp; rules","every timesheet in the period checked against working-time law and your house rules",()=>nums+`<div class="in-row">${who}<div>${wks}</div></div>`+iFold("matrix","Hours for each person","from the timesheets, next to the rota",iMatrix(D)));
}
/* the body first, so that the table it makes can be downloaded from the heading */
function iHeadAfter(t,sub,body){const b=body();return iHead(t,sub)+b;}
function iMatrix(D){
  const days=iDays(D),byWeek=days.length>14,cols=byWeek?[...new Set(days.map(d=>monday(d)))]:days,P={};
  const pp=e=>P[e]=P[e]||{a:{},s:{},ah:0,sh:0,c:0};
  D.ts.forEach(t=>{const k=byWeek?monday(t.d):t.d,p=pp(t.emp);p.a[k]=(p.a[k]||0)+(t.h||0);p.ah+=t.h||0;p.c+=t.c||0;});
  D.ro.forEach(r=>{if(!r.emp||r.h>16)return;const k=byWeek?monday(r.d):r.d,p=pp(r.emp);p.s[k]=(p.s[k]||0)+r.h;p.sh+=r.h;});
  const people=Object.keys(P).sort((a,b)=>P[b].ah-P[a].ah),lab=k=>byWeek?iWeekName(k):DOW[iDw(k)]+" "+iDom(k),o=n=>fH(Math.round(n*10)/10);
  const csv=[["Person",...cols.map(lab),"Rota h","Worked h","Pay £"]];
  const tr=people.map(p=>{const x=P[p];csv.push([p,...cols.map(k=>+(x.a[k]||0).toFixed(2)),+x.sh.toFixed(2),+x.ah.toFixed(2),+x.c.toFixed(2)]);
    return `<tr><td>${pESC(p)}</td>${cols.map(k=>{const a=x.a[k]||0,s=x.s[k]||0;return `<td${byWeek&&a>48?' class="up"':""} title="rota ${fH(s)} h">${a?o(a):s?'<span class="f">·</span>':""}</td>`;}).join("")}<td class="f">${o(x.sh)}</td><td><b>${o(x.ah)}</b></td><td>${gbp(x.c)}</td></tr>`;}).join("");
  const sum=f=>fH(Math.round(people.reduce((u,p)=>u+f(P[p]),0)));
  ICSV={name:"cuadrilla-hours-"+D.from+"-to-"+D.to,rows:csv};
  return `<div class="iscroll"><table class="itab"><thead><tr><th>Person</th>${cols.map(k=>`<th>${lab(k)}</th>`).join("")}<th>Rota</th><th>Worked</th><th>Pay</th></tr></thead><tbody>${tr}<tr class="g"><td>Total</td>${cols.map(k=>`<td>${sum(x=>x.a[k]||0)}</td>`).join("")}<td>${sum(x=>x.sh)}</td><td>${sum(x=>x.ah)}</td><td>${gbp(people.reduce((u,p)=>u+P[p].c,0))}</td></tr></tbody></table></div><p class="in-say">A dot is a shift on the rota with no hours on the clock. Red is over 48 hours in one week.</p>`;
}

/* ---------- 5 · People & leave ---------- */
const iKind=l=>/unpaid/i.test(l.rule)?"unpaid":/annual|holiday|\bpaid/i.test(l.rule)?"holiday":"leave";
/* Deputy works some days out from hours, and can say 18 days for a leave of 10: never more than the calendar */
const iDaysOff=l=>{const n=Math.round((Date.parse(l.e)-Date.parse(l.s))/864e5)+1;return l.days!=null&&l.days>0?Math.min(l.days,n):n;};
/* people who have left stay in Deputy's lists: they are kept out of what is coming up */
const iStill=n=>!LIVE||!PEOPLE||!PEOPLE.length||PEOPLE.some(p=>p.name===n);
let IAV=null;   // days people cannot work: {dep:{n,who:{}}|null, own:{}}
function iPeople(D){
  const t=today(),T0=monday(t),ND=innerWidth<700?21:42,DS=Array.from({length:ND},(_,i)=>addDays(T0,i)),end=DS[ND-1],LV=D.leave,nm=l=>pESC(l.emp),n1=p=>pESC(first(p));
  const ok=LV.filter(l=>l.st==="approved"),ask=LV.filter(l=>l.st==="pending"&&iStill(l.emp)),six=addDays(T0,41);
  const on=(d,l)=>l.s<=d&&l.e>=d,now=ok.filter(l=>on(t,l)&&iStill(l.emp)),up=ok.filter(l=>l.e>=t&&l.s<=six&&iStill(l.emp)),upP=[...new Set(up.map(l=>l.emp))];
  const away=d=>[...new Set(ok.filter(l=>on(d,l)&&iStill(l.emp)).map(l=>l.emp))],D42=Array.from({length:42},(_,i)=>addDays(T0,i)).filter(d=>d>=t),mxA=Math.max(0,...D42.map(d=>away(d).length)),full=D42.find(d=>away(d).length===mxA);
  const card=(l,b,c,g,k)=>`<div class="in-card in-nb in-at ${k||""}">${iLab(l)}<div class="in-big"><b>${b}</b>${g||""}</div><div class="in-cap">${c}</div></div>`;
  const nums=`<div class="in-nums n4">${card("Away today",new Set(now.map(l=>l.emp)).size,now.length?now.slice(0,3).map(l=>`${n1(l.emp)}${l.e>t?" until "+stDate(l.e):" today"}`).join(", ")+(now.length>3?` and ${now.length-3} more`:""):"nobody")}
    ${card("Away in the next six weeks",iN(upP.length,"person","people"),mxA?`the fullest day is ${stDate(full)}, with ${mxA} away`:"no leave booked")}
    ${card("Requests waiting",`<span id="i-rqn">${ask.length}</span>`,`<span id="i-rqs">${ask.length?ask.length+" in Deputy":"none in Deputy"}</span>`,"",ask.length?"amb":"")}
    ${card("Days people cannot work",'<span id="i-avn"><span class="sk" style="width:3ch"></span></span>','<span id="i-avs">reading the next two weeks…</span>')}</div>`;
  /* who is away, and when */
  const col=`style="grid-template-columns:var(--tn) repeat(${ND},minmax(0,1fr))"`,ix=d=>DS.indexOf(d),shown=LV.filter(l=>(l.st==="approved"||l.st==="pending")&&l.e>=T0&&l.s<=end&&iStill(l.emp)).sort((a,b)=>a.s<b.s?-1:1),pl=[...new Set(shown.map(l=>l.emp))];
  const cnt=DS.map(d=>away(d).length),cm=Math.max(1,...cnt);
  const bar=l=>{const a=l.s<T0?0:ix(l.s),b=l.e>end?ND-1:ix(l.e),k=iKind(l),w=b-a+1,tot=Math.round((Date.parse(l.e)-Date.parse(l.s))/864e5)+1;return `<span class="lb in-r-${iJobs(D)[l.emp]||"x"} k-${l.st==="pending"?"ask":k}" style="grid-column:${a+2}/${b+3}" title="${nm(l)} · ${l.st==="pending"?"asked, not answered":k} · ${stDate(l.s)}${l.e>l.s?" to "+stDate(l.e):""}">${w>=(ND>30?8:10)?`${l.st==="pending"?"asked":k} · ${iN(tot,"day")}`:w>=(ND>30?4:6)?(l.st==="pending"?"asked":k):""}</span>`;};
  const tl=`<div class="in-tl"><div class="in-sh" ${col} aria-hidden="true"><span></span>${DS.map(d=>`<i class="${iDw(d)===0?"mo":""}${d===t?" td":""}${iDw(d)>4?" we":""}"></i>`).join("")}</div>
    <div class="r hd" ${col}><span></span>${DS.map((d,i)=>`<span>${iDw(d)===0?`<b>${iDom(d)}${i===0||iDom(d)<8?" "+iMon(d):""}</b>`:""}<u>${DOW[iDw(d)][0]}</u></span>`).join("")}</div>
    <div class="r cnt" ${col}><span class="tn">People away</span>${cnt.map(n=>`<span>${n?`<i style="height:${n/cm*22}px"></i><em>${n}</em>`:""}</span>`).join("")}</div>
    ${pl.map(p=>`<div class="r" ${col}><span class="tn"><i class="rd in-r-${iJobs(D)[p]||"x"}"></i><span>${pESC(p)}</span></span>${shown.filter(l=>l.emp===p).map(bar).join("")}</div>`).join("")||'<p class="in-say">No leave booked in these weeks.</p>'}</div>`;
  const st=mxA>1?`<div class="in-story inl"><b>What it says.</b> ${stDate(full)} has ${mxA} away: ${iAnd(away(full).map(n1))}.${upP.length>1?"":""}</div>`:"";
  const kg=`<span class="in-kg"><i class="h"></i>holiday</span><span class="in-kg"><i class="u"></i>unpaid or other leave</span>${shown.some(l=>l.st==="pending")?'<span class="in-kg"><i class="q"></i>asked, not answered</span>':""}`;
  const tcard=`<div class="in-card in-cal"><div class="in-ch"><h2>Who is away, and when</h2><span class="in-sub">${stDate(T0)} to ${stDate(end)}</span><span class="in-pick on">${kg}</span></div>${tl}${st}</div>`;
  /* the last twelve months */
  const Y={},y0=addDays(t,-365);ok.filter(l=>l.s<=t).forEach(l=>{const x=Y[l.emp]=Y[l.emp]||{h:0,u:0,o:0};x[iKind(l)==="holiday"?"h":iKind(l)==="unpaid"?"u":"o"]+=iDaysOff(l);});
  const yp=Object.keys(Y).sort((a,b)=>(Y[b].h+Y[b].u+Y[b].o)-(Y[a].h+Y[a].u+Y[a].o)),ym=yp.length?Y[yp[0]].h+Y[yp[0]].u+Y[yp[0]].o:1,yl=IALL.leave?yp.length:6,f1=n=>Math.round(n*10)/10;
  const ycard=`<div class="in-card in-cal"><div class="in-ch"><h2>Days off in the last twelve months</h2><span class="in-sub">${IALL.leave?"everyone with leave on record":"the ones with the most"}</span><span class="in-pick on"><span class="in-kg"><i class="n"></i>paid holiday</span><span class="in-kg"><i class="g"></i>unpaid</span><span class="in-kg"><i class="o"></i>${ok.some(l=>l.rule&&iKind(l)==="leave")?"other leave":"no type given in Deputy"}</span></span></div>
    ${yp.slice(0,yl).map(p=>{const x=Y[p],T=x.h+x.u+x.o,s=(v,c)=>v?`<i class="${c}" style="width:${v/ym*100}%">${v/ym>.07?f1(v):""}</i>`:"";return `<div class="in-l12"><b>${pESC(p)}</b><div>${s(x.h,"a")}${s(x.u,"b")}${s(x.o,"c")}</div><span class="m">${iN(f1(T),"day")}</span></div>`;}).join("")||'<p class="in-say">No leave on record.</p>'}
    <div class="in-more">${iMore("leave",yp.length-yl)}<span>Approved leave in Deputy, people who have left included. How many days each person still has is not read from Deputy yet.</span></div></div>`;
  /* requests and availability */
  const rq=ask.sort((a,b)=>a.s<b.s?-1:1).map(l=>`<div class="in-rq">${iAv(D,l.emp)}<div><b>${nm(l)} · ${iKind(l)}</b><span>${stDate(l.s)}${l.e>l.s?" to "+stDate(l.e):""} · ${iN(f1(iDaysOff(l)),"day")}</span>${iTag("WAITING IN DEPUTY","amb")}${l.e<t?'<span class="n">The dates have passed and it was never answered.</span>':""}</div></div>`).join("");
  const rcard=`<div class="in-card in-place">${iLab("Requests")}${rq?rq+'<div class="in-cap">Answered in Deputy: nothing is written there from here.</div>':'<p class="in-say">Nothing waiting in Deputy.</p>'}<div class="in-rq0"><b>In La Cuadrilla</b><span id="i-own">Reading…</span></div></div>`;
  const acard=`<div class="in-card in-place" style="margin-top:12px">${iLab("Availability, two weeks")}<div id="i-avg"><p class="in-say">Reading who cannot work…</p></div></div>`;
  /* the tables behind it */
  const BR=iBradford(D),BN=["Low","Initial","Medium","Serious"],bm={};BR.forEach(b=>bm[b.p]=b);
  const LP={};LV.forEach(l=>{const x=LP[l.emp]=LP[l.emp]||{t:0,u:0,p:0,types:{}},n=iDaysOff(l);if(l.st==="approved"&&l.s<=t){x.t+=n;x.types[l.rule||"Leave"]=(x.types[l.rule||"Leave"]||0)+n;}else if(l.st==="approved")x.u+=n;else if(l.st==="pending")x.p+=n;});
  const lp=Object.keys(LP).sort((a,b)=>(LP[b].t+LP[b].u+LP[b].p)-(LP[a].t+LP[a].u+LP[a].p));
  const csv=[["Person","Taken (12 months)","Booked ahead","Waiting","By type","Bradford S","Bradford D","Bradford score","Band"]];
  [...new Set([...lp,...BR.map(b=>b.p)])].forEach(p=>{const x=LP[p]||{t:0,u:0,p:0,types:{}},b=bm[p];csv.push([p,x.t,x.u,x.p,Object.entries(x.types).map(e=>e[0]+" "+f1(e[1])).join("; "),b?b.S:0,b?b.D:0,b?b.B:0,b?BN[b.band]:"Low"]);});
  ICSV={name:"cuadrilla-leave-bradford",rows:csv};
  const lt=`<div class="iscroll"><table class="itab"><thead><tr><th>Person</th><th>Taken</th><th>Booked ahead</th><th>Waiting</th><th>Taken by type</th></tr></thead><tbody>${lp.map(p=>{const x=LP[p];return `<tr><td>${pESC(p)}</td><td>${f1(x.t)||"—"}</td><td>${f1(x.u)||"—"}</td><td${x.p?' class="up"':""}>${f1(x.p)||"—"}</td><td style="text-align:left;white-space:normal" class="f">${Object.entries(x.types).map(e=>pESC(e[0])+" "+f1(e[1])).join(" · ")||"—"}</td></tr>`;}).join("")||'<tr><td colspan="5" class="f">No leave on record.</td></tr>'}</tbody></table></div>`;
  const bt=`<div class="iscroll"><table class="itab"><thead><tr><th>Person</th><th>Times (S)</th><th>Days (D)</th><th>Score</th><th>Concern</th><th>Last absence</th></tr></thead><tbody>${BR.map(b=>`<tr><td>${pESC(b.p)}</td><td>${b.S}</td><td>${b.D}</td><td><b>${b.B}</b></td><td><span class="band b${b.band}">${BN[b.band]}</span></td><td class="f">${stDate(b.last)}</td></tr>`).join("")||'<tr><td colspan="6" class="f">No sickness recorded in the last 12 months.</td></tr>'}</tbody></table></div>
    <p class="in-say">The Bradford factor is times² × days: Low up to 50, Initial 51 to 200, Medium 201 to 400, Serious over 400. It counts approved leave whose type is sickness or absence, plus shifts in a Sick area of the rota. Use it to start a conversation, not to decide anything on its own; protected absences (pregnancy, disability) should not count.</p>`;
  return iHead("People &amp; leave","holidays, requests and availability · the next six weeks, and the last twelve months",'<button class="in-btn" data-bday="1">Birthdays are in Team</button>')+nums+`<div class="in-row"><div>${tcard}${ycard}</div><div>${rcard}${acard}</div></div>`+iFold("leave","Leave for each person","taken, booked ahead and waiting, by type",lt)+iFold("sick","Sickness record","the last twelve months, for managers only",bt);
}
function iBradford(D){
  const SICK=/sick|absen|unauth|emergenc|no.?show/i,byP={},addDay=(p,d)=>{(byP[p]=byP[p]||new Set()).add(d);};
  D.leave.filter(l=>l.st==="approved"&&SICK.test(l.rule)&&l.s<=today()).forEach(l=>{for(let d=l.s;d<=l.e&&d<=today();d=addDays(d,1))addDay(l.emp,d);});
  D.sick.forEach(x=>addDay(x.emp,x.d));
  return Object.keys(byP).map(p=>{const ds=[...byP[p]].sort();let S=0,prev=null;ds.forEach(d=>{if(!prev||addDays(prev,1)!==d)S++;prev=d;});
    const Dd=ds.length,B=S*S*Dd;return {p,S,D:Dd,B,band:B>400?3:B>200?2:B>50?1:0,last:ds[ds.length-1]};}).sort((a,b)=>b.B-a.B);
}
/* what the main read does not hold: our own requests, and the days people cannot work (Deputy's and ours) */
async function iPeopleMore(D){
  if(LIVE&&!PEOPLE){try{await peopleLoad();}catch(e){}if(PEOPLE&&IPAGE==="people"&&INS===D){iDraw(D);return;}}
  const g=i=>document.getElementById(i),ask=D.leave.filter(l=>l.st==="pending"&&iStill(l.emp)).length,here=()=>IPAGE==="people"&&g("i-own");
  try{const n=await loadNeeds();if(here()){const a=(n.requests||[]).length,b=(n.swaps||[]).length,c=(n.claims||[]).length,s=a+b+c;
    g("i-own").innerHTML=s?iAnd([a?iN(a,"time-off request"):"",b?iN(b,"swap"):"",c?iN(c,"shift offer"):""].filter(Boolean))+' waiting. <button class="in-lnk" data-needs="1">Answer them on Today</button>':"No time-off requests, swaps or shift offers waiting.";
    g("i-rqn").textContent=ask+s;g("i-rqs").textContent=(ask?ask+" in Deputy":"none in Deputy")+", "+(s?s+" in La Cuadrilla":"none in La Cuadrilla");}}
  catch(e){if(here())g("i-own").textContent="Couldn't read them just now.";}
  if(!IAV||Date.now()-IAV.at>12e5){
    const [own,dep]=await Promise.all([LIVE?api({fn:"avail"}).catch(()=>null):{"Elena M":[addDays(today(),2),addDays(today(),9)]},LIVE?api({fn:"mirror",set:"EmployeeAvailability"}).catch(()=>null):{rows:[]}]);
    const W=dep?[]:null;                              // [name, day, hours when it is only part of the day]
    if(dep)(dep.rows||[]).forEach(r=>{const d=String(r.Date||r.StartTimeLocalized||"").slice(0,10),n=r.EmployeeName||(r.EmployeeObject||{}).DisplayName,s=String(r.StartTimeLocalized||""),e=String(r.EndTimeLocalized||""),h=s&&e?(iMin(e)-iMin(s))/60:24;
      if(n&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>=today())W.push([n,d,h>0&&h<20?s.slice(11,16)+" to "+e.slice(11,16):""]);});
    IAV={at:dep||own?Date.now():0,dep:W,own:own||{}};
  }
  if(!here())return;
  const end=addDays(today(),41),of=l=>l.filter(x=>x[1]>=today()&&x[1]<=end&&iStill(x[0])),dp=IAV.dep?of(IAV.dep):null,ow=of(Object.entries(IAV.own).flatMap(e=>Array.isArray(e[1])?e[1].map(d=>[e[0],d,""]):[])),W={};
  [...(dp||[]),...ow].forEach(x=>{const w=W[x[0]]=W[x[0]]||{};if(w[x[1]]==null||!x[2])w[x[1]]=x[2];});
  const DS=Array.from({length:14},(_,i)=>addDays(today(),i)),pl=Object.keys(W).filter(p=>DS.some(d=>W[p][d]!=null)).sort(),np=l=>new Set(l.map(x=>x[0])).size,tot=Object.values(W).reduce((u,w)=>u+Object.keys(w).length,0);
  g("i-avn").textContent=dp||tot?tot:"–";
  g("i-avs").textContent="in the next six weeks"+(np([...(dp||[]),...ow])?", from "+iN(np([...(dp||[]),...ow]),"person","people"):"")+". "+(dp?`${new Set(dp.map(x=>x[0]+"|"+x[1])).size} in Deputy, `:"Deputy's list could not be read, ")+(ow.length?ow.length+" in La Cuadrilla":"none in La Cuadrilla");
  const HF=pl.flatMap(p=>DS.filter(d=>W[p][d]).map(d=>`${pESC(first(p))} ${DOW[iDw(d)]} ${iDom(d)}, ${pESC(W[p][d])}`));
  g("i-avg").innerHTML=pl.length?`<div class="in-ag hd"><span></span>${DS.map(d=>`<span>${DOW[iDw(d)][0]}<br>${iDom(d)}</span>`).join("")}</div>${pl.map(p=>`<div class="in-ag"><b title="${pESC(p)}">${pESC(first(p))}</b>${DS.map(d=>{const v=W[p][d];return `<i class="${v==null?"":v?"x half":"x"}" title="${pESC(p)} · ${stDate(d)} · ${v==null?"no word":"cannot work"+(v?" "+pESC(v):"")}"></i>`;}).join("")}</div>`).join("")}<div class="in-cap">Striped: cannot work.${HF.length?" Half striped: only part of the day ("+HF.slice(0,4).join(", ")+(HF.length>4?" and "+(HF.length-4)+" more":"")+").":""}</div>`:'<p class="in-say">Nobody has marked a day they cannot work in the next two weeks.</p>';
}

/* ---------- 6 · Everything in Deputy: the mirror ---------- */
let MIR_IDX=null,MIR_SET=null,MIR_DATA={},MIR_Q="",MIR_ALL=false;
const MIR_DEMO={at:new Date().toISOString(),sets:[["Employee","People","Everyone in Deputy, active and past, with contact and addresses",31],["EmployeeAgreement","Contracts & pay","Pay rule, base rate, salary and contract per person",34],["Leave","Leave","Every holiday and leave request, any status",88],["Journal","Journal notes","Managers' notes on people (praise, warnings, incidents)",12],["TrainingRecord","Training records","Who holds which training, and when it expires",9],["Memo","News feed","Posts in Deputy's news feed",41],["Task","Tasks","Tasks set and ticked in Deputy",17],["RosterSwap","Shift swaps","Swaps requested and approved in Deputy",6],["OperationalUnit","Areas","Areas within each location",14],["PayRules","Pay rules","Hourly rates and salary rules",7]].map(x=>({set:x[0],label:x[1],what:x[2],n:x[3]}))};
const MIR_HIDE=/^(_|Creator$|Modified$|Created$|Id$|.*Object$)/;
function mirFmt(v){if(v==null||v==="")return '<span style="color:var(--faint)">—</span>';if(typeof v==="boolean")return v?"yes":"no";if(typeof v==="object")return '<span style="color:var(--faint)">'+pESC(JSON.stringify(v).slice(0,60))+'</span>';const t=String(v);const m=/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(t);if(m)return m[1]+" "+m[2];return pESC(t.length>80?t.slice(0,80)+"…":t);}
async function iMirror(force){
  const el=document.getElementById("i-body"),H="Everything in Deputy",say=t=>{ICSV=null;el.innerHTML=iHead(H,"")+`<div class="in-card in-nb"><p class="in-say">${t}</p></div>`;},gone=()=>IPAGE!=="deputy";
  if(!MIR_IDX||force){
    say("Reading what Deputy holds… the first look takes a minute or two, then it is kept.");
    try{MIR_IDX=LIVE&&atLeast("mgr")?await api({fn:"mirrorindex",force:force?1:""}):MIR_DEMO;}
    catch(e){if(!gone())say("Couldn't read it: "+pESC(e.message)+(String(e.message).includes("unknown fn")?" — the backend needs its v0.17 update.":""));return;}
    if(force)MIR_DATA={};if(gone())return;
  }
  iFoot(LIVE?"Read "+stDate(MIR_IDX.at.slice(0,10))+" "+MIR_IDX.at.slice(11,16)+". A copy to look at: nothing is written back.":"");
  if(!MIR_SET){
    const tot=MIR_IDX.sets.reduce((u,x)=>u+(x.n||0),0);ICSV=null;
    el.innerHTML=iHead(H,`${iN(MIR_IDX.sets.length,"table")} · ${pESC(tot.toLocaleString("en-GB"))} records · tap one to open it`)+`<div class="in-mir">${MIR_IDX.sets.map(x=>`<button data-mset="${pESC(x.set)}">${iLab(pESC(x.label))}<span class="in-big"><b>${x.err?"can't read":x.n==null?"—":pESC(x.n.toLocaleString("en-GB"))}</b></span><span class="in-cap">${pESC(x.what)}</span></button>`).join("")}</div><p class="in-say">The rota and the timesheets are not listed here because the app shows them live on Today, Builder, Times and in these pages.</p>`;
    return;
  }
  const def=MIR_IDX.sets.find(x=>x.set===MIR_SET)||{label:MIR_SET,what:""},want=MIR_SET;
  let D=MIR_DATA[MIR_SET];
  if(!D){
    say("Reading "+pESC(def.label)+"…");
    try{D=LIVE&&atLeast("mgr")?await api({fn:"mirror",set:want}):{set:want,n:def.n||0,rows:[],fetched:new Date().toISOString(),demo:true};}
    catch(e){if(!gone()&&MIR_SET===want){say("Couldn't read it: "+pESC(e.message)+'</p><p><button class="in-btn" data-mset="">All tables</button>');}return;}
    MIR_DATA[want]=D;if(gone()||MIR_SET!==want)return;
  }
  const rows=D.rows||[],keysAll=[];rows.slice(0,200).forEach(r=>Object.keys(r).forEach(k=>{if(!keysAll.includes(k))keysAll.push(k);}));
  const keys=MIR_ALL?keysAll:keysAll.filter(k=>!MIR_HIDE.test(k)).slice(0,9),q=MIR_Q.trim().toLowerCase(),show=q?rows.filter(r=>JSON.stringify(r).toLowerCase().includes(q)):rows;
  ICSV=show.length?{name:"deputy-"+want.toLowerCase(),rows:[keysAll].concat(show.map(r=>keysAll.map(k=>typeof r[k]==="object"&&r[k]!=null?JSON.stringify(r[k]):r[k])))}:null;
  let h=`<div class="in-crumb"><button class="in-lnk" data-mset="">${H}</button> › <b>${pESC(def.label)}</b></div>`+iHead(pESC(def.label),`${show.length.toLocaleString("en-GB")}${q?" of "+rows.length.toLocaleString("en-GB"):""} records${D.capped?" (first "+rows.length+")":""} · ${pESC(def.what)}`);
  h+=`<div class="in-find"><input type="search" id="mir-q" placeholder="Search in ${pESC(def.label)}" value="${pESC(MIR_Q)}" aria-label="Search in this table"><button class="in-btn" id="mir-all" aria-pressed="${MIR_ALL}">${MIR_ALL?"Main columns":"All "+keysAll.length+" columns"}</button></div>`;
  h+=D.demo?'<div class="in-card in-nb"><p class="in-say">Sample: the rows appear once connected to the backend.</p></div>':!show.length?`<div class="in-card in-nb"><p class="in-say">${q?"Nothing matches.":"Deputy holds nothing in this table."}</p></div>`
    :`<div class="in-card in-nb"><div class="iscroll"><table class="itab"><thead><tr>${keys.map(k=>`<th>${pESC(k.replace(/([a-z])([A-Z])/g,"$1 $2"))}</th>`).join("")}</tr></thead><tbody>${show.slice(0,400).map(r=>`<tr>${keys.map(k=>`<td>${mirFmt(r[k])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${show.length>400?`<p class="in-say">The first 400. Search to narrow it, or download all ${show.length}.</p>`:""}</div>`;
  el.innerHTML=h;
  const qi=document.getElementById("mir-q");if(qi)qi.oninput=()=>{MIR_Q=qi.value;clearTimeout(qi._t);qi._t=setTimeout(()=>{const pos=qi.selectionStart;iMirror().then(()=>{const n=document.getElementById("mir-q");if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}});},250);};
  const ab=document.getElementById("mir-all");if(ab)ab.onclick=()=>{MIR_ALL=!MIR_ALL;iMirror();};
}

/* ---------- wiring ---------- */
document.getElementById("i-top").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.o){IOPEN=IOPEN===b.dataset.o?"":b.dataset.o;iFrame();return;}
  if(b.dataset.st){iStep(+b.dataset.st);return;}
  if(b.dataset.p){const was=IPAGE;IPAGE=b.dataset.p;IWHO=null;IRULE=null;IOPEN="";if(was!==IPAGE&&b.dataset.p==="deputy")MIR_SET=null;renderInsights();if(scrollY>200)scrollTo({top:0});return;}
  if(b.dataset.r){IRANGE=b.dataset.r;ISTEP={k:"",n:0};IOPEN="";document.getElementById("i-per").classList.remove("pick");renderInsights();return;}
  if(b.dataset.pick){const p=document.getElementById("i-per");p.classList.toggle("pick");b.setAttribute("aria-expanded",String(p.classList.contains("pick")));if(p.classList.contains("pick"))document.getElementById("i-from").focus({preventScroll:true});return;}
  if(b.id==="i-show"){
    const f=document.getElementById("i-from").value,t=document.getElementById("i-to").value;
    if(!f||!t)return;if(t<f){toast("The end is before the start");return;}
    if((Date.parse(t)-Date.parse(f))/864e5>62){toast("Two months at most");return;}
    IRANGE="custom";ISTEP={k:"",n:0};IOPEN="";document.getElementById("i-per").classList.remove("pick");renderInsights();return;}
  if(b.id==="i-refresh"){IOPEN="";IAV=null;renderInsights(true);}
});
function iTimes(d){const td=document.getElementById("t-date");if(td)td.value=d;TPAGE="day";TFILTER="";show("times");try{location.hash="times"}catch(e){}}
document.getElementById("i-body").addEventListener("click",e=>{
  const b=e.target.closest("button,summary");if(!b)return;const s=b.dataset;
  if(s.mset!=null){MIR_SET=s.mset||null;MIR_Q="";MIR_ALL=false;iMirror();return;}
  if(b.id==="i-csv"){iDownload();return;}
  if(b.id==="i-retry"){renderInsights(true);return;}
  if(s.day){ISEL=s.day;iAgain();return;}
  if(s.ts){iTimes(s.ts);return;}
  if(s.go2){if(s.go2.slice(0,2)==="d:"){ISEL=s.go2.slice(2);iAgain();document.getElementById("i-chart").scrollIntoView({behavior:"smooth",block:"nearest"});}else{IPAGE=s.go2;renderInsights();scrollTo({top:0});}return;}
  if(s.h){IHEAT=s.h;iAgain();return;}
  if(s.dow!=null){const w=+s.dow,h=s.hr==null?null:+s.hr;IHR=w===IDOW&&h===IHR?null:h;IDOW=w;const sc=document.querySelector(".in-hs"),x=sc?sc.scrollLeft:0;iAgain();const n=document.querySelector(".in-hs");if(n)n.scrollLeft=x;return;}
  if(s.who){IWHO=IWHO===s.who?null:s.who;iAgain();return;}
  if(s.rule){IRULE=IRULE&&IRULE.p===s.rp&&IRULE.k===s.rule?null:{p:s.rp,k:s.rule};iAgain();return;}
  if(s.all){IALL[s.all]=!IALL[s.all];iAgain();return;}
  if(s.needs){show("tonight");try{location.hash="tonight"}catch(x){}return;}
  if(s.bday){show("team");try{location.hash="team"}catch(x){}let n=0;const go=()=>{const t=document.querySelector('#v-team [data-a="sec"][data-v="birthdays"]');if(t)t.click();else if(n++<20)setTimeout(go,150);};go();}
});
document.getElementById("i-body").addEventListener("toggle",e=>{const f=e.target.dataset&&e.target.dataset.f;if(f){IFOLD[f]=e.target.open?1:0;iKeep();}},true);
document.getElementById("i-body").addEventListener("change",e=>{if(e.target.id==="i-tol"){ITOL=+e.target.value;iKeep();iAgain();}});
document.addEventListener("click",e=>{if(IOPEN&&!["i-side","i-ctl"].some(i=>e.composedPath().includes(document.getElementById(i)))){IOPEN="";iFrame();}});
{let w=innerWidth<700;addEventListener("resize",()=>{const n=innerWidth<700;if(n!==w){w=n;if(IPAGE==="people"&&INS&&document.getElementById("v-insights").classList.contains("on"))iAgain();}});}
if(document.getElementById("v-insights").classList.contains("on"))renderInsights();
