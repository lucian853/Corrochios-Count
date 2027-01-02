/* Which product does this label belong to? Works on the words the label reader found. */
(function(root){
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ß/g,"ss").replace(/ø/g,"o").replace(/['’`´.]/g,"");
const words=s=>norm(s).split(/[^a-z0-9]+/).filter(Boolean).map(w=>/^\d+(th|st|nd|rd)$/.test(w)?w.slice(0,-2):w);
const SYN={rep:"reposado",repo:"reposado",repos:"reposado",anejo:"anejo",ext:"extra",xa:"extra anejo",jov:"joven",blc:"blanco",plat:"plata"};
const DROP=new Set(["the","and","of","de","del","la","el","los","las","y","ml","cl","l","nrb","btl","bottle","can","x","alc","vol","abv","70cl","700ml","750ml","liqueur","liqueurs","spirit","spirits","aperitif","vermouth","beer","mineral","misc","other","agave","gin","rum","vodka","whisky","whiskey"]);
const KEEPLOW=new Set(["mexico","azul","artesanal","cerveza","water","soda","premium","original","region","destilado","tequila","mezcal","liqueur","gin","rum","vodka","whisky","whiskey","beer","vermouth"]);
// words that tell one bottle of a brand from another, never the brand itself
const VAR=new Set(["blanco","reposado","anejo","extra","joven","plata","tequila","mezcal","gold","silver","espadin","ensamble","tobala","classic","original","dry","water","soda","rosso","bianco","reserva","negra","especial","raicilla","bitter","bitters","oaxaca","durango","syrup","lime","orange","batch","prebatch","white","black","keg","draught","half","san","gran","don","santa","casa","sol","creme","juice","liquor"]);
function lev(a,b,max){const m=a.length,n=b.length;if(Math.abs(m-n)>max)return max+1;let p=Array.from({length:n+1},(_,i)=>i);
  for(let i=1;i<=m;i++){const c=[i];let lo=i;for(let j=1;j<=n;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<lo)lo=c[j]}if(lo>max)return max+1;p=c}return p[n]}
function sim(t,w){ // t = word of the product, w = word read on the label
  if(t===w)return 1;if(/^\d+$/.test(t))return 0;const L=Math.max(t.length,w.length),s=Math.min(t.length,w.length);
  if(s<4)return 0;
  if(t.startsWith(w)||w.startsWith(t)||t.endsWith(w)||w.endsWith(t)){const c=s/L;if(c>=.5)return .55+.4*c}
  const mx=L>=8?3:L>=6?2:1,d=lev(t,w,mx);if(d>mx)return 0;const q=1-d/L;return q>=.66?q*q:0}
// items: the product list. labels: {id:[words known to be on its label]}. alias: {id:"another name for it"}
const NUM=/^(43|8|10|12|14|17|20|25|100|1800|1914|1942|20[12]\d)$/;
function nameWords(txt){const nm=[];for(const w0 of words(txt))for(const x of (SYN[w0]||w0).split(" ")){if(nm.includes(x)||DROP.has(x))continue;if(/^\d+(ml|cl)?$/.test(x)?NUM.test(x):x.length>1)nm.push(x)}return nm}
// labels: {id:[words]} with the title words first, titles: {id: how many of them are the title}, info: words found on many brands
function build(items,labels,alias,book){
  const ti=(book&&book.titles)||{},info=new Set((book&&book.info)||[]);
  const P=items.map(it=>{const n1=nameWords(it.n),n2=nameWords(it.o),al=alias&&alias[it.id]?nameWords(alias[it.id]):[];
    const own=(labels&&labels[it.id])||[];
    // a name misspelt on the list also answers to the spelling on its own label (Venenson, Venenosa)
    const fix=n1.map(w=>w.length>4&&!own.includes(w)&&own.find(v=>v.length>4&&!info.has(v)&&!VAR.has(w)&&lev(w,v,2)<=(w.length>6?2:1))||w),fx=fix.some((w,i)=>w!==n1[i]);if(fx)fix.forEach(w=>{if(!al.includes(w))al.push(w)});
    return {id:it.id,it,nm:[...new Set(n1.concat(n2))],al,ways:[n1,n2,fx?fix:al].filter(w=>w.length),lb:[...new Set((labels&&labels[it.id])||[])],nt:ti[it.id]||0}});
  const df={},dl={};P.forEach(p=>{new Set(p.nm.concat(p.al)).forEach(w=>df[w]=(df[w]||0)+1);p.lb.forEach(w=>dl[w]=(dl[w]||0)+1)});
  const N=P.length,NL=Math.max(1,P.filter(p=>p.lb.length).length);
  // all the words that mean something here: a big word that is none of these is a misread or a slogan
  P.forEach(p=>{p.all=[...new Set(p.nm.concat(p.al,p.lb))];p.tt=new Set(p.nm.concat(p.al,p.lb.slice(0,p.nt)))});
  // the family: other products of the same brand, which must never be confused with each other
  P.forEach(p=>{p.br=[...new Set(p.nm.concat(p.al))].filter(w=>w.length>2&&!VAR.has(w)&&df[w]>1&&df[w]<=14)});
  P.forEach(p=>{p.fam=p.br.length?P.filter(q=>q!==p&&q.br.some(w=>p.br.includes(w))):[];
    p.his=[...new Set(p.fam.flatMap(q=>q.nm))].filter(w=>!p.all.includes(w)&&!p.all.some(v=>lev(v,w,1)<=1))});
  const voc=new Set();P.forEach(p=>p.nm.concat(p.al,p.lb.slice(0,p.nt)).forEach(w=>{if(w.length>2&&!info.has(w)&&!DROP.has(w)&&!VAR.has(w)&&!KEEPLOW.has(w))voc.add(w)}));
  return {P,info,infos:[...info].filter(w=>w.length>4),vset:voc,voc:[...voc],idf:w=>Math.log((N+1)/((df[w]||0)+.5))*(KEEPLOW.has(w)?.3:1),idl:w=>Math.log((NL+1)/((dl[w]||0)+.5))};
}
// reads: [[text, how sure, height], ...]   looks: {id: how alike it looks, 0 to 1}
function rank(ix,reads,looks,opt){
  opt=opt||{};const wl=opt.wl==null?.6:opt.wl,wk=opt.wk==null?1.5:opt.wk,R=[],wt=opt.wt==null?1.5:opt.wt,wf=opt.wf==null?1:opt.wf,wc=opt.wc==null?.12:opt.wc,to=opt.to==null?.5:opt.to,od=opt.od==null?.34:opt.od,th=opt.th==null?.5:opt.th;const hmax=Math.max(1,...reads.map(r=>r[2]||1));
  const INF=ix.infos,isInfo=w=>ix.info.has(w)||w.length>4&&!ix.vset.has(w)&&INF.some(v=>lev(v,w,w.length>7?2:1)<=(w.length>7?2:1));
  const add=(w,c,h,j)=>{if(w.length<2)return;const i=isInfo(w);const q=Math.min(1,(h||1)/hmax),k=c*(.55+.45*Math.sqrt(q)),e=R.find(x=>x.w===w);if(e){e.k=Math.max(e.k,k);if(c>=.8)e.h=Math.max(e.h,q);if(!j&&c>e.c){e.c=c}}else R.push({w,k,i,h:c>=.8?q:0,c:j?0:c})};
  for(const [t,c,h] of reads){const ws=words(t);ws.forEach(w=>add(w,c,h));for(let i=0;i+1<ws.length;i++)if(ws[i].length+ws[i+1].length>=4&&!isInfo(ws[i])&&!isInfo(ws[i+1]))add(ws[i]+ws[i+1],c*.9,h,1)}
  const memo=new Map(),raw=new Map();
  const best=t=>{if(memo.has(t))return memo.get(t);let b=0,q=0;for(const r of R){if(r.i&&r.w!==t&&!ix.info.has(t))continue;const s=sim(t,r.w);if(s*r.k>b)b=s*r.k;if(s>q)q=s}memo.set(t,b);raw.set(t,q);return b};
  const cover=nm=>{let got=0,all=0;const j=nm.length>1&&nm.length<4?best(nm.join("")):0;for(const w of nm){const i=ix.idf(w);all+=i;got+=i*Math.max(best(w),j)}if(!all)return [0,0];
    const own=nm.filter(w=>!VAR.has(w)&&!KEEPLOW.has(w)),k=own.length&&!own.some(w=>Math.max(best(w),j)>=.4)?.4:1; // "Anejo" alone says nothing about the brand
    return [k*got/Math.sqrt(all*(all+2)),k*got]};
  // titles on the photo: big, clearly read, no information word, and a word that some product here has in its title
  const titles=R.filter(r=>r.h>=th&&r.w.length>3&&!/\d/.test(r.w)&&!r.i&&!KEEPLOW.has(r.w)&&!VAR.has(r.w)).map(r=>{let b=0;for(const v of ix.voc){const s=sim(v,r.w);if(s>b){b=s;if(s===1)break}}return {w:r.w,q:r.k*r.h*(b>=.72?b:0)}}).filter(t=>t.q>0);
  const TT=titles.reduce((a,t)=>a+t.q,0),sureT=Math.min(1,TT/.7);
  const tm=new Map(),tsim=w=>{let v=tm.get(w);if(v===undefined){v=titles.map(t=>sim(w,t.w));if(!v.some(x=>x>0))v=null;tm.set(w,v)}return v};
  const M=ix.P.map(p=>{
    let name=0,got=0;for(const w of p.ways){const [n,g]=cover(w);if(n>name){name=n;got=g}}
    let lg=0,la=0;p.lb.forEach((w,n)=>{const i=ix.idl(w)*(n<p.nt?wt:1);la+=i*i;lg+=i*i*best(w)});
    // the title on the photo must be a title this product has
    let fit=null;if(TT){let g=0;const b=new Array(titles.length).fill(0);for(const w of p.all){const v=tsim(w);if(!v)continue;const f=p.tt.has(w)?1:.6;for(let j=0;j<b.length;j++)if(v[j]*f>b[j])b[j]=v[j]*f}titles.forEach((t,j)=>g+=t.q*b[j]);fit=g/TT}
    return {fit,id:p.id,it:p.it,p,name,got,lab:la?lg/Math.sqrt(la*(la+60)):null,look:looks&&looks[p.id]!=null?looks[p.id]:null}});
  const by={};M.forEach(m=>by[m.id]=m);
  // a product we know less about borrows from its family, so the better known bottle does not win just for being known
  for(const m of M){m.lab2=m.lab;m.look2=m.look;for(const q of m.p.fam){const f=by[q.id];
    if(m.lab==null&&f.lab!=null)m.lab2=Math.max(m.lab2||0,f.lab*.95);if(looks&&m.look==null&&f.look!=null)m.look2=Math.max(m.look2||0,f.look*.97)}}
  // a word that belongs to a brother and not to this one was read: Reposado on the photo, Blanco on the list
  const hit=w=>{best(w);return raw.get(w)>=.72};
  for(const m of M){let c=0;if(m.name>.15)for(const w of m.p.his)if(hit(w))c++;m.clash=Math.min(2,c)}
  const so=M.map(m=>m.look||0).sort((a,b)=>b-a),base=so[Math.min(7,so.length-1)];
  for(const m of M)m.score=m.name+wl*(m.lab2||0)+wk*Math.max(0,(m.look2||0)-base)+Math.min(m.got,14)*.02+(m.fit==null?0:wf*sureT*(m.fit-.5))-wc*m.clash;
  M.sort((a,b)=>b.score-a.score);
  const t=M[0],u=M[1];let sure=!!(t&&u&&t.score>=.6&&t.score-u.score>=.2&&t.got>=1.5);
  // a big, clear word that stands nowhere on this label: perhaps a bottle that is not on the list
  const all=w=>{let b=0;for(const v of t.p.all){const s=sim(v,w);if(s>b)b=s}return b};
  if(sure){const big=R.filter(r=>r.h>=to&&r.c>=.9&&r.w.length>4&&!r.i&&!KEEPLOW.has(r.w)&&!/\d/.test(r.w));
    let o=0,n=0;big.forEach(r=>{n+=r.h;if(all(r.w)<.45)o+=r.h});if(n&&o/n>od)sure=false}
  if(sure){const near=M.slice(1,6).map(x=>x.p).filter(q=>!t.p.fam.includes(q));
    for(const q of t.p.fam.concat(near)){ // brothers of the same brand and the next ones on the list: only sure when a word that tells them apart was read
    const mine=t.p.nm.concat(t.p.al).filter(w=>!q.all.includes(w)&&(/^\d+$/.test(w)||!q.all.some(v=>lev(v,w,1)<=1))),his=q.nm.filter(w=>!t.p.all.includes(w));
    const gap=(t.look||0)-(by[q.id].look||0),known=t.look!=null&&by[q.id].look!=null;
    if(his.some(hit)&&!his.every(w=>mine.some(v=>lev(v,w,2)<=2))&&!mine.some(hit)){sure=false;break}
    const yr=mine.filter(w=>/^20\d\d$/.test(w));if(yr.length&&q.nm.some(w=>/^20\d\d$/.test(w))&&!yr.some(hit)){sure=false;break}
    if(!mine.some(hit)&&!(known&&gap>.12)){sure=false;break}}}
  // two of the same brand close together: one more look at the label can find the word between them
  M.twins=!sure&&!!u&&t.score-u.score<.25&&t.p.fam.includes(u.p);
  M.sure=sure;return M;
}
// letter heights only mean something inside one picture: the biggest clear word of each picture counts as 100
function level(reads){const m=Math.max(1,...reads.filter(r=>r[1]>.7&&words(r[0]).some(w=>w.length>2)).map(r=>r[2]));return reads.map(r=>[r[0],r[1],Math.min(100,r[2]/m*100)])}
// the words worth remembering from a scan, title words first
function remember(reads,info){const o={};for(const [t,c,h] of reads)if(c>.75)for(const w of words(t))if(w.length>2&&!/^\d+$/.test(w))o[w]=Math.max(o[w]||0,h);
  const all=Object.keys(o).sort((a,b)=>o[b]-o[a]),t=all.filter(w=>o[w]>=55&&w.length>3&&!(info||[]).includes(w)).slice(0,6);return {w:t.concat(all.filter(w=>!t.includes(w))).slice(0,30),t:t.length}}
const match=(ix,r,o)=>rank(ix,r,null,o);
root.LabelMatch={build,rank,match,level,remember,words,norm,lev};
})(typeof window!=="undefined"?window:globalThis);
