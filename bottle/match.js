/* Which product does this label belong to? Works on the words the label reader found. */
(function(root){
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ß/g,"ss").replace(/ø/g,"o").replace(/['’`´.]/g,"");
const words=s=>norm(s).split(/[^a-z0-9]+/).filter(Boolean);
const SYN={rep:"reposado",repo:"reposado",repos:"reposado",anejo:"anejo",ext:"extra",xa:"extra anejo",jov:"joven",blc:"blanco",plat:"plata"};
const DROP=new Set(["the","and","of","de","del","la","el","los","las","y","ml","cl","l","nrb","btl","bottle","can","x","alc","vol","abv","70cl","700ml","750ml","liqueur","liqueurs","spirit","spirits","aperitif","vermouth","beer","mineral","misc","other","agave","gin","rum","vodka","whisky","whiskey"]);
const KEEPLOW=new Set(["mexico","azul","artesanal","cerveza","water","soda","premium","original","region","destilado","tequila","mezcal","liqueur","gin","rum","vodka","whisky","whiskey","beer","vermouth"]);
// words that tell one bottle of a brand from another, never the brand itself
const VAR=new Set(["blanco","reposado","anejo","extra","joven","plata","tequila","mezcal","gold","silver","espadin","ensamble","tobala","classic","original","dry","water","soda","rosso","bianco","reserva","negra","especial","raicilla","bitter","bitters","oaxaca","durango","syrup","lime","orange","batch","prebatch","white","black","keg","draught","half","san","gran","don","santa","casa","sol","creme","juice","liquor"]);
function lev(a,b,max){const m=a.length,n=b.length;if(Math.abs(m-n)>max)return max+1;let p=Array.from({length:n+1},(_,i)=>i);
  for(let i=1;i<=m;i++){const c=[i];let lo=i;for(let j=1;j<=n;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<lo)lo=c[j]}if(lo>max)return max+1;p=c}return p[n]}
function sim(t,w){ // t = word of the product, w = word read on the label
  if(t===w)return 1;const L=Math.max(t.length,w.length),s=Math.min(t.length,w.length);
  if(s<4)return 0;
  if(t.startsWith(w)||w.startsWith(t)||t.endsWith(w)||w.endsWith(t)){const c=s/L;if(c>=.5)return .55+.4*c}
  const mx=L>=8?3:L>=6?2:1,d=lev(t,w,mx);if(d>mx)return 0;const q=1-d/L;return q>=.66?q*q:0}
// items: the product list. labels: {id:[words known to be on its label]}. alias: {id:"another name for it"}
const NUM=/^(43|8|10|12|14|17|20|25|100|1800|1914|1942)$/;
function nameWords(txt){const nm=[];for(const w0 of words(txt))for(const x of (SYN[w0]||w0).split(" ")){if(nm.includes(x)||DROP.has(x))continue;if(/^\d+(ml|cl)?$/.test(x)?NUM.test(x):x.length>1)nm.push(x)}return nm}
function build(items,labels,alias){
  const P=items.map(it=>{const n1=nameWords(it.n),n2=nameWords(it.o),al=alias&&alias[it.id]?nameWords(alias[it.id]):[];
    return {id:it.id,it,nm:[...new Set(n1.concat(n2))],al,ways:[n1,n2,al].filter(w=>w.length),lb:[...new Set((labels&&labels[it.id])||[])]}});
  const df={},dl={};P.forEach(p=>{new Set(p.nm.concat(p.al)).forEach(w=>df[w]=(df[w]||0)+1);p.lb.forEach(w=>dl[w]=(dl[w]||0)+1)});
  const N=P.length,NL=Math.max(1,P.filter(p=>p.lb.length).length);
  // the family: other products of the same brand, which must never be confused with each other
  P.forEach(p=>{p.br=[...new Set(p.nm.concat(p.al))].filter(w=>w.length>2&&!VAR.has(w)&&df[w]>1&&df[w]<=14)});
  P.forEach(p=>{p.fam=p.br.length?P.filter(q=>q!==p&&q.br.some(w=>p.br.includes(w))):[]});
  return {P,idf:w=>Math.log((N+1)/((df[w]||0)+.5))*(KEEPLOW.has(w)?.3:1),idl:w=>Math.log((NL+1)/((dl[w]||0)+.5))};
}
// reads: [[text, how sure, height], ...]   looks: {id: how alike it looks, 0 to 1}
function rank(ix,reads,looks,opt){
  opt=opt||{};const wl=opt.wl==null?.6:opt.wl,wk=opt.wk==null?1.5:opt.wk,R=[];const hmax=Math.max(1,...reads.map(r=>r[2]||1));
  const add=(w,c,h)=>{if(w.length<2)return;const k=c*(.55+.45*Math.sqrt((h||1)/hmax)),e=R.find(x=>x.w===w);if(e)e.k=Math.max(e.k,k);else R.push({w,k})};
  for(const [t,c,h] of reads){const ws=words(t);ws.forEach(w=>add(w,c,h));for(let i=0;i+1<ws.length;i++)if(ws[i].length+ws[i+1].length>=4)add(ws[i]+ws[i+1],c*.9,h)}
  const memo=new Map(),raw=new Map();
  const best=t=>{if(memo.has(t))return memo.get(t);let b=0,q=0;for(const r of R){const s=sim(t,r.w);if(s*r.k>b)b=s*r.k;if(s>q)q=s}memo.set(t,b);raw.set(t,q);return b};
  const cover=nm=>{let got=0,all=0;const j=nm.length>1&&nm.length<4?best(nm.join("")):0;for(const w of nm){const i=ix.idf(w);all+=i;got+=i*Math.max(best(w),j)}if(!all)return [0,0];
    const own=nm.filter(w=>!VAR.has(w)&&!KEEPLOW.has(w)),k=own.length&&!own.some(w=>Math.max(best(w),j)>=.4)?.4:1; // "Anejo" alone says nothing about the brand
    return [k*got/Math.sqrt(all*(all+2)),k*got]};
  const M=ix.P.map(p=>{
    let name=0,got=0;for(const w of p.ways){const [n,g]=cover(w);if(n>name){name=n;got=g}}
    let lg=0,la=0;for(const w of p.lb){const i=ix.idl(w);la+=i*i;lg+=i*i*best(w)}
    return {id:p.id,it:p.it,p,name,got,lab:la?lg/Math.sqrt(la*(la+60)):null,look:looks&&looks[p.id]!=null?looks[p.id]:null}});
  const by={};M.forEach(m=>by[m.id]=m);
  // a product we know less about borrows from its family, so the better known bottle does not win just for being known
  for(const m of M){m.lab2=m.lab;m.look2=m.look;for(const q of m.p.fam){const f=by[q.id];
    if(m.lab==null&&f.lab!=null)m.lab2=Math.max(m.lab2||0,f.lab*.95);if(looks&&m.look==null&&f.look!=null)m.look2=Math.max(m.look2||0,f.look*.97)}}
  const so=M.map(m=>m.look||0).sort((a,b)=>b-a),base=so[Math.min(7,so.length-1)];
  for(const m of M)m.score=m.name+wl*(m.lab2||0)+wk*Math.max(0,(m.look2||0)-base)+Math.min(m.got,14)*.02;
  M.sort((a,b)=>b.score-a.score);
  const t=M[0],u=M[1];let sure=!!(t&&u&&t.score>=.6&&t.score-u.score>=.2&&t.got>=1.5);
  if(sure)for(const q of t.p.fam){ // brothers of the same brand: only sure when the word that tells them apart was read
    const mine=t.p.nm.filter(w=>!q.nm.includes(w)),his=q.nm.filter(w=>!t.p.nm.includes(w)),hit=w=>{best(w);return raw.get(w)>=.72};
    const gap=(t.look||0)-(by[q.id].look||0),known=t.look!=null&&by[q.id].look!=null;
    if(his.some(hit)&&!his.every(w=>mine.some(v=>lev(v,w,2)<=2))&&!mine.some(hit)){sure=false;break}
    if(!mine.some(hit)&&!(known&&gap>.12)){sure=false;break}}
  M.sure=sure;return M;
}
const match=(ix,r,o)=>rank(ix,r,null,o);
root.LabelMatch={build,rank,match,words,norm,lev};
})(typeof window!=="undefined"?window:globalThis);
