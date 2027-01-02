/* Scan the bottle: for bottles with no barcode. Reads the label and compares the look, all on the phone.
   The page gives it a video and the product list; it gives back the products in order of how well they fit. */
(function(){
"use strict";
const B={w:null,ready:false,part:0,known:null,learn:[],job:null,seq:0};
const KEY="cc-looks",PER=4,MAX=240;
try{B.learn=JSON.parse(localStorage.getItem(KEY)||"[]");if(!Array.isArray(B.learn))B.learn=[]}catch(e){B.learn=[]}
const enc=v=>{let s="";const u=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);for(const x of u)s+=String.fromCharCode(x);return btoa(s)};
const dec=s=>{const b=atob(s),o=new Int8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};
async function known(){
  if(B.known)return B.known;
  const [j,b]=await Promise.all([fetch("bottle/known.json").then(r=>r.json()),fetch("bottle/known.bin").then(r=>r.arrayBuffer())]);
  return B.known={ids:j.ids,words:j.words,titles:j.titles||{},info:j.info||[],n:j.n,v:new Int8Array(b)};
}
function looks(v){ // the closest look we know of every product
  const k=B.known,o={};if(!v||!k)return o;
  k.ids.forEach((id,i)=>{const s=BottleCore.near(v,k.v.subarray(i*k.n,(i+1)*k.n));if(!(o[id]>=s))o[id]=s});
  for(const l of B.learn){const s=BottleCore.near(v,l.a||(l.a=dec(l.v)));if(!(o[l.p]>=s))o[l.p]=s}
  return o;
}
function index(items){
  const w={},k=B.known,titles=Object.assign({},k&&k.titles);if(k)for(const id in k.words)w[id]=k.words[id].slice();
  for(const l of B.learn){if(!w[l.p]&&l.t)titles[l.p]=l.t;w[l.p]=[...new Set((w[l.p]||[]).concat(l.w||[]))]} // what we knew stays in front: title words come first
  return LabelMatch.build(items,w,window.LABEL_ALIAS,{titles,info:k?k.info:[]});
}
function start(){
  if(B.w)return B.w;
  const w=new Worker("bottle/worker.js");B.w=w;B.ready=false;B.part=0;
  w.onmessage=e=>{const m=e.data;
    if(m.t==="part"){B.part=m.k;B.onpart&&B.onpart(m.k);return}
    if(m.t==="ready"){B.ready=true;B.onpart&&B.onpart(100);return}
    if(m.t==="fail"){const f=B.job;B.job=null;if(m.load)drop();if(f)f.no(new Error(m.why));return}
    if(!B.job||m.id!==B.job.id)return;
    if(m.t==="words"){B.job.reads=m.reads}
    if(m.t==="look"){const j=B.job;B.job=null;j.ok({reads:j.reads||[],v:m.v})}
  };
  w.onerror=()=>{const f=B.job;B.job=null;drop();if(f)f.no(new Error("worker"))};
  w.postMessage({t:"load"});
  return w;
}
function drop(){if(B.w)try{B.w.terminate()}catch(e){}B.w=null;B.ready=false}
// what the person sees in the box, at most 1280 long. near: only the middle of it, for small labels
function grab(v,close){
  const W=v.videoWidth,H=v.videoHeight;if(!W||!H)return null;
  const bw=v.clientWidth||W,bh=v.clientHeight||H,k=Math.max(bw/W,bh/H);
  let w=Math.min(W,bw/k),h=Math.min(H,bh/k);if(close){w*=.62;h*=.62}
  const s=Math.min(1,1280/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.max(32,Math.round(w*s));c.height=Math.max(32,Math.round(h*s));
  const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(v,(W-w)/2,(H-h)/2,w,h,0,0,c.width,c.height);
  return x.getImageData(0,0,c.width,c.height);
}
function see(im,look){
  return new Promise((ok,no)=>{start();const id=++B.seq,tm=setTimeout(()=>{if(B.job&&B.job.id===id){B.job=null;drop();no(new Error("slow"))}},B.ready?30000:180000);
    B.job={id,ok:x=>{clearTimeout(tm);ok(x)},no:x=>{clearTimeout(tm);no(x)}};
    B.w.postMessage({t:"see",id,w:im.width,h:im.height,buf:im.data.buffer,look},[im.data.buffer])});
}
/* One scan: up to four pictures, stops as soon as it is sure. on(words) is called while it reads. */
async function scan(video,items,on,alive){
  await known();const ix=index(items);let reads=[],vec=null,best=null,empty=0,twins=false;
  for(let n=0;n<4;n++){
    const im=grab(video(),n%2===1||twins);if(!im){await new Promise(r=>setTimeout(r,300));if(!alive())return null;if(++empty>15)throw new Error("camera");n--;continue}
    const r=await see(im,!vec||n===2);if(!alive())return null;
    reads=reads.concat(LabelMatch.level(r.reads));if(r.v&&(!vec||r.reads.length))vec=r.v;
    best=LabelMatch.rank(ix,reads,vec?looks(vec):null);on&&on(reads.slice().sort((a,b)=>b[2]-a[2]).map(x=>x[0]));
    if(best.sure&&n>0)break;              // two pictures that agree
    twins=!!best.twins;
    if(n>=(twins?2:1)&&best[0].score>=.6)break; // good enough for a short list; two of one brand get one more close look
  }
  const top=(best||[]).filter((m,i)=>i<4&&m.score>.12);
  const keep=LabelMatch.remember(reads,B.known&&B.known.info);
  return {top,sure:!!(best&&best.sure),words:keep.w,titles:keep.t,vec};
}
// remember this bottle for next time, on this phone. Only after the person has added it.
function learn(pid,via){
  if(!via||!via.vec)return null;
  const l={p:pid,v:enc(via.vec),w:via.words||[],t:via.titles||0,at:Date.now()};B.learn.push(l);
  const own=B.learn.filter(x=>x.p===pid);if(own.length>PER)B.learn.splice(B.learn.indexOf(own[0]),1);
  while(B.learn.length>MAX)B.learn.shift();save();return l;
}
function forget(l){const i=B.learn.indexOf(l);if(i>=0){B.learn.splice(i,1);save()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(B.learn.map(({p,v,w,t,at})=>({p,v,w,t,at}))))}catch(e){}}
window.BOTTLE={start,scan,learn,forget,state:B,drop,ok:()=>typeof Worker!=="undefined"&&typeof WebAssembly!=="undefined"};
})();
