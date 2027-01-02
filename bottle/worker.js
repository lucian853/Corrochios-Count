/* The bottle reader works here, beside the page, so the camera never freezes. */
importScripts("ort.wasm.min.js","core.js");
const base=new URL("./",self.location.href).href;
ort.env.wasm.wasmPaths=base;ort.env.wasm.numThreads=1;ort.env.logLevel="error";
const PARTS=[["find.onnx",4826518],["read.onnx",8042023],["look.onnx",22393453],["ort-wasm-simd-threaded.wasm",14848852]];
let R=null;
async function bytes(name,tick){
  const r=await fetch(base+name);if(!r.ok)throw new Error(name+" "+r.status);
  if(!r.body||!r.body.getReader){const b=new Uint8Array(await r.arrayBuffer());tick(b.length);return b}
  const g=r.body.getReader(),ch=[];let n=0;for(;;){const {done,value}=await g.read();if(done)break;ch.push(value);n+=value.length;tick(value.length)}
  const o=new Uint8Array(n);let p=0;for(const c of ch){o.set(c,p);p+=c.length}return o;
}
async function load(){
  const all=PARTS.reduce((s,p)=>s+p[1],0);let got=0,last=-1;
  const tick=n=>{got+=n;const k=Math.min(99,Math.floor(got/all*100));if(k!==last){last=k;postMessage({t:"part",k})}};
  const [find,read,look,wasm,chars]=await Promise.all(PARTS.map(p=>bytes(p[0],tick)).concat(fetch(base+"chars.json").then(r=>r.json())));
  ort.env.wasm.wasmBinary=wasm;
  const o={executionProviders:["wasm"],logSeverityLevel:3},mk=b=>ort.InferenceSession.create(b,o);
  const S={};S.det=await mk(find);S.rec=await mk(read);S.look=await mk(look);
  R=BottleCore.reader(ort,S,chars);
}
let ready=null;
onmessage=async e=>{const m=e.data;
  try{
    if(!ready)ready=load();await ready;
    if(m.t==="load"){postMessage({t:"ready"});return}
    const im={w:m.w,h:m.h,d:new Uint8ClampedArray(m.buf)};
    postMessage({t:"words",id:m.id,reads:await R.read(im,736,18)});
    postMessage({t:"look",id:m.id,v:m.look?await R.look(im,0,0,im.w,im.h):null});
  }catch(x){if(!R)ready=null;postMessage({t:"fail",id:m.id,why:String(x&&x.message||x),load:!R})}
};
