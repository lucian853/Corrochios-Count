/* Mr B bottle reader. Runs on the phone: no picture ever leaves it.
   1 finds the lines of writing, 2 reads them, 3 turns the look of the bottle into numbers that can be compared. */
(function(root){
"use strict";
// rgba picture {w,h,d}. Shrinks by averaging, enlarges by blending. out: Float32Array planes, c0 c1 c2 in the order given.
function planes(im,x0,y0,cw,ch,W,H,order,mean,std,bg){
  const o=new Float32Array(3*W*H),d=im.d,N=W*H,sx=cw/W,sy=ch/H;
  const nx=Math.max(1,Math.min(6,Math.round(sx*1.01))),ny=Math.max(1,Math.min(6,Math.round(sy*1.01)));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let r=0,g=0,b=0;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const fx=x0+(x+(i+.5)/nx)*sx-.5,fy=y0+(y+(j+.5)/ny)*sy-.5;
      if(bg!=null&&(fx<-.5||fy<-.5||fx>im.w-.5||fy>im.h-.5)){r+=bg;g+=bg;b+=bg;continue}
      const X=Math.max(0,Math.min(im.w-1.001,fx)),Y=Math.max(0,Math.min(im.h-1.001,fy)),xi=X|0,yi=Y|0,u=X-xi,v=Y-yi;
      const p=(yi*im.w+xi)*4,q=p+im.w*4,a=(1-u)*(1-v),c=u*(1-v),e=(1-u)*v,f=u*v;
      r+=d[p]*a+d[p+4]*c+d[q]*e+d[q+4]*f;g+=d[p+1]*a+d[p+5]*c+d[q+1]*e+d[q+5]*f;b+=d[p+2]*a+d[p+6]*c+d[q+2]*e+d[q+6]*f;
    }
    const k=nx*ny*255,v=[r/k,g/k,b/k],n=y*W+x;
    for(let c=0;c<3;c++)o[c*N+n]=(v[order[c]]-mean[c])/std[c];
  }
  return o;
}
function boxes(p,W,H,sx,sy){ // p: how likely each point is writing
  const lab=new Uint8Array(W*H),out=[],st=new Int32Array(W*H);
  for(let s=0;s<W*H;s++){
    if(lab[s]||p[s]<=.3)continue;
    let n=0,top=0,sum=0;st[top++]=s;lab[s]=1;const px=[];
    while(top){const q=st[--top];n++;sum+=p[q];const x=q%W,y=(q/W)|0;let edge=false;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const a=x+i,b=y+j;if(a<0||b<0||a>=W||b>=H){edge=true;continue}const t=b*W+a;if(p[t]<=.3){edge=true;continue}if(!lab[t]){lab[t]=1;st[top++]=t}}
      if(edge)px.push(x,y)}
    if(n<12||sum/n<.5)continue;
    let best=null; // the tightest box at any tilt
    for(let t=-45;t<45;t+=3){const c=Math.cos(t*Math.PI/180),q=Math.sin(t*Math.PI/180);let a=1e9,b=-1e9,e=1e9,f=-1e9;
      for(let i=0;i<px.length;i+=2){const u=px[i]*c+px[i+1]*q,v=-px[i]*q+px[i+1]*c;if(u<a)a=u;if(u>b)b=u;if(v<e)e=v;if(v>f)f=v}
      const ar=(b-a+1)*(f-e+1)*(1+Math.abs(t)*.0008);if(!best||ar<best.ar)best={ar,t,a:b-a+1,b:f-e+1,u:(a+b)/2,v:(e+f)/2,c,q}}
    if(Math.min(best.a,best.b)<3)continue;
    const g=best.a*best.b*1.6/(best.a+best.b);
    out.push({x:(best.u*best.c-best.v*best.q+.5)*sx,y:(best.u*best.q+best.v*best.c+.5)*sy,a:(best.a+g)*sx,b:(best.b+g)*sy,t:best.t});
  }
  return out;
}
function line(im,bx){ // one line of writing, turned upright, 48 high
  let {x,y,a,b,t}=bx;if(b>a*1.6){const z=a;a=b;b=z;t+=90}
  const H=48,W=Math.max(48,Math.min(640,Math.round(48*a/b))),N=W*H,o=new Float32Array(3*N),c=Math.cos(t*Math.PI/180),s=Math.sin(t*Math.PI/180),d=im.d;
  const k=Math.max(1,Math.min(4,Math.round(b/H)));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let r=0,g=0,l=0;
    for(let q=0;q<k;q++)for(let w=0;w<k;w++){const u=((i+(w+.5)/k)/W-.5)*a,v=((j+(q+.5)/k)/H-.5)*b;
      const X=Math.max(0,Math.min(im.w-1.001,x+u*c-v*s-.5)),Y=Math.max(0,Math.min(im.h-1.001,y+u*s+v*c-.5)),xi=X|0,yi=Y|0,e=X-xi,f=Y-yi,p=(yi*im.w+xi)*4,z=p+im.w*4;
      const A=(1-e)*(1-f),B=e*(1-f),C=(1-e)*f,D=e*f;r+=d[p]*A+d[p+4]*B+d[z]*C+d[z+4]*D;g+=d[p+1]*A+d[p+5]*B+d[z+1]*C+d[z+5]*D;l+=d[p+2]*A+d[p+6]*B+d[z+2]*C+d[z+6]*D}
    const m=k*k*127.5,n=j*W+i;o[n]=l/m-1;o[N+n]=g/m-1;o[2*N+n]=r/m-1}
  return {o,W,H};
}
function reader(ort,S,chars){ // S: {det,rec,look} sessions
  const run=async(s,t,dims)=>{const r=await s.run({[s.inputNames[0]]:new ort.Tensor("float32",t,dims)});return r[s.outputNames[0]]};
  async function read(im,side,maxn){
    const k=Math.min(1,(side||736)/Math.max(im.w,im.h)),W=Math.max(32,Math.round(im.w*k/32)*32),H=Math.max(32,Math.round(im.h*k/32)*32);
    const t=await run(S.det,planes(im,0,0,im.w,im.h,W,H,[2,1,0],[.485,.456,.406],[.229,.224,.225]),[1,3,H,W]);
    const bs=boxes(t.data,W,H,im.w/W,im.h/H).sort((p,q)=>(q.b<q.a?q.a*q.b:q.a*q.b*.5)-(p.b<p.a?p.a*p.b:p.a*p.b*.5)).slice(0,maxn||20),out=[];
    for(const b of bs){const l=line(im,b),r=await run(S.rec,l.o,[1,3,l.H,l.W]),T=r.dims[1],C=r.dims[2],d=r.data;let s="",pv=0,c=0,n=0;
      for(let i=0;i<T;i++){let m=0,mi=0;for(let j=0;j<C;j++){const v=d[i*C+j];if(v>m){m=v;mi=j}}if(mi&&mi!==pv){s+=chars[mi]||"";c+=m;n++}pv=mi}
      if(n&&c/n>.5&&s.trim().length>1)out.push([s,Math.round(c/n*100)/100,Math.round(Math.min(b.a,b.b))])}
    return out;
  }
  async function look(im,x,y,w,h){ // 768 small whole numbers that describe how the bottle looks; the part is set on white, never stretched
    const s=Math.max(w,h),t=await run(S.look,planes(im,x-(s-w)/2,y-(s-h)/2,s,s,224,224,[0,1,2],[.485,.456,.406],[.229,.224,.225],255),[1,3,224,224]);
    const D=t.dims[2],T=t.dims[1],v=new Float32Array(D*2);for(let i=0;i<D;i++){v[i]=t.data[i];let m=0;for(let j=1;j<T;j++)m+=t.data[j*D+i];v[D+i]=m/(T-1)}
    let n=0;for(const e of v)n+=e*e;n=Math.sqrt(n);return Int8Array.from(v,e=>Math.max(-127,Math.min(127,Math.round(e/n*500))));
  }
  return {read,look};
}
function near(a,b){let s=0,p=0,q=0;for(let i=0;i<a.length;i++){s+=a[i]*b[i];p+=a[i]*a[i];q+=b[i]*b[i]}return s/Math.sqrt(p*q||1)}
root.BottleCore={reader,near};
})(typeof self!=="undefined"?self:globalThis);
