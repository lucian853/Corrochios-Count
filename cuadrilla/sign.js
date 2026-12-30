/* ===== La Cuadrilla v0.44: signing in with an email and a password =====
   Google's Firebase Authentication checks the password. This app never keeps it: the phone keeps only the long pass Google gives back.
   The two values in FBK are public by design (every website that uses Firebase shows them); they open nothing by themselves.
   While FBK is empty the page signs in with the old personal link, exactly as before. */
(function(){
"use strict";
var FBK={key:"",project:""};
var IDT="https://identitytoolkit.googleapis.com/v1/accounts:",STS="https://securetoken.googleapis.com/v1/token";
var AGAIN="sign in again",NET="Can't reach Google right now. Check your signal and try again.";
var S={v:"in",mail:"",msg:"",bad:false,busy:false,code:"",done:false};
var on=function(){return !!(FBK.key&&FBK.project);};
var E=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});};
var $=function(i){return document.getElementById(i);};
var mailOk=function(m){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);};
var big=function(){return matchMedia("(min-width:900px) and (pointer:fine)").matches;};

/* ---------- the pass ---------- */
async function ask(url,body,form){
  var r,j;
  try{r=await fetch(url+(url.indexOf("?")<0?"?":"&")+"key="+encodeURIComponent(FBK.key),{method:"POST",headers:{"Content-Type":form?"application/x-www-form-urlencoded":"application/json"},body:form?new URLSearchParams(body).toString():JSON.stringify(body)});}
  catch(e){throw new Error(NET);}
  try{j=await r.json();}catch(e){j=null;}
  if(r.ok&&j)return j;
  var m=String(j&&j.error&&j.error.message||"");
  if(r.status>=500||!m)throw new Error(NET);
  var x=new Error(m);x.g=m.split(/[ :]/)[0];throw x;
}
function claims(t){try{var p=String(t).split(".")[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(decodeURIComponent(escape(atob(p))))||{};}catch(e){return {};}}
function keep(id,rt,sec){CFG.idt=id;CFG.rt=rt;CFG.idx=Date.now()+(Number(sec)||3600)*1000;
  if(!/^[a-z0-9]{8}$/.test(CFG.dv||"")){var a=new Uint8Array(8);crypto.getRandomValues(a);CFG.dv=Array.from(a,function(x){return "abcdefghijklmnopqrstuvwxyz234567"[x&31];}).join("");}
  LS.set(CFG);}
var BUSY=null;
function pass(fresh){
  if(!fresh&&CFG.idt&&CFG.idx>Date.now()+60000)return Promise.resolve(CFG.idt);
  if(!BUSY)BUSY=ask(STS,{grant_type:"refresh_token",refresh_token:CFG.rt},true).then(function(j){keep(j.id_token,j.refresh_token||CFG.rt,j.expires_in);return CFG.idt;})
    .catch(function(e){throw e.g&&!/TOO_MANY|QUOTA/.test(e.g)?new Error(AGAIN):e.g?new Error(NET):e;}).finally(function(){BUSY=null;});
  return BUSY;
}
/* what every call to the rota carries: the email sign-in's pass, or the old code */
async function auth(fresh){return CFG.rt?{idt:await pass(fresh),dv:CFG.dv}:{code:CFG.code};}
function drop(){["idt","rt","idx","em"].forEach(function(k){delete CFG[k];});}

/* ---------- the screens ---------- */
function word(g){
  if(/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL|MISSING_PASSWORD)$/.test(g))return "That email and password don't go together. Try again, or ask for a new password.";
  if(g==="USER_DISABLED")return "Your access has ended. If that's a mistake, ask a manager.";
  if(/^TOO_MANY/.test(g))return "Too many tries. Wait a few minutes, or ask for a new password.";
  if(/OOB_CODE/.test(g))return "";
  return "Google didn't accept that. Try again in a moment.";
}
var pwBox=function(id,label,ac){return '<label for="'+id+'">'+label+'</label><div class="sg-pw"><input type="password" id="'+id+'" autocomplete="'+ac+'" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="128"><button type="button" data-sg="show" data-for="'+id+'" aria-label="Show the password">Show</button></div>';};
var mailBox=function(){return '<label for="sg-mail">Your email</label><input type="email" id="sg-mail" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="email" maxlength="120" placeholder="name@email.com" value="'+E(S.mail)+'">';};
var link=function(a,t){return '<button type="button" class="sg-lk" data-sg="'+a+'">'+t+'</button>';};
function draw(focus){
  var host=$("g-mail");if(!host||!on())return;
  var g=$("gate");g.classList.add("sg");g.classList.toggle("sg-busy",S.busy);g.classList.toggle("sg-in",S.v==="in");
  var old=$("g-old");if(old){old.hidden=S.v!=="in";if(!old.dataset.sg){old.dataset.sg="1";old.open=false;}}
  var T={"in":["Sign in",""],forgot:["Forgot your password?","Type your email and we send you a link to choose a new one."],
    pw:["Choose your password","After this, sign in once on each phone or computer you use. It stays signed in."],
    dead:["This link has stopped working","A link works for one hour, and only once. Type your email and we send you a new one."],
    saved:["Your password is saved","Open La Cuadrilla from your home screen. If it asks, sign in with this email and your new password."],
    wait:["Choose your password","Checking your link…"]}[S.v];
  $("g-title").textContent=T[0];$("g-lead").textContent=T[1];$("g-lead").hidden=!T[1];
  var m=S.msg?'<div class="'+(S.bad?"sg-er":"sg-ok")+'" role="'+(S.bad?"alert":"status")+'">'+E(S.msg)+'</div>':"",h="";
  if(S.v==="in")h=m+'<form id="sg-f" novalidate>'+mailBox()+pwBox("sg-p","Your password","current-password")+'<button class="btn gold sg-go">Sign in</button></form>'+link("forgot","Forgot your password?")+
    '<p class="sg-ft"><b>First time here?</b> Open the email we sent you and choose a password. No email? Ask a manager to invite you.</p>';
  else if(S.v==="forgot"||S.v==="dead")h='<form id="sg-f" novalidate>'+mailBox()+'<button class="btn gold sg-go">Send me the link</button></form>'+m+link("in","Back to sign in");
  else if(S.v==="pw")h=m+'<form id="sg-f" novalidate><div class="sg-who"><i>'+E((S.mail[0]||"?").toUpperCase())+'</i><b>'+E(S.mail)+'</b></div><input type="email" name="username" autocomplete="username" value="'+E(S.mail)+'" hidden>'+pwBox("sg-n","New password","new-password")+
    '<ul class="sg-ru"><li id="sg-r1"><i></i>10 characters or more</li><li id="sg-r2"><i></i>Not your name or email</li></ul><p class="sg-tip">Three words you will remember work well.</p><button class="btn gold sg-go">Save my password</button></form>';
  else if(S.v==="saved")h='<div class="sg-who"><i>'+E((S.mail[0]||"?").toUpperCase())+'</i><b>'+E(S.mail)+'</b></div><button class="btn gold sg-go" data-sg="on">Carry on here</button><p class="sg-ft">Not on your home screen yet? Carry on here, then use your browser\'s Share or menu button and pick <b>Add to Home Screen</b>.</p>';
  host.innerHTML=h;rules();
  if(focus!==false&&!S.busy&&(big()||S.msg&&S.bad)){var f=S.v==="pw"?$("sg-n"):S.v==="in"&&S.mail?$("sg-p"):$("sg-mail");if(f)setTimeout(function(){try{f.focus({preventScroll:true});}catch(e){}},50);}
}
function to(v,msg,bad){S.v=v;S.msg=msg||"";S.bad=!!bad;S.busy=false;draw();}
function own(p){ // the person's own name or email inside the password
  var l=p.toLowerCase().replace(/[^a-z0-9]/g,""),u=S.mail.toLowerCase(),bits=u.split("@")[0].split(/[^a-z0-9]+/).filter(function(x){return x.length>3;});
  bits.push(u.replace(/[^a-z0-9]/g,""));
  var rest=l;bits.forEach(function(b){rest=rest.split(b).join("");});
  return rest.length<6&&l.length!==rest.length||/^(.)\1+$/.test(l);}
function rules(){var n=$("sg-n");if(!n)return;var p=n.value,a=p.length>=10,b=p.length>0&&!own(p);
  $("sg-r1").className=a?"y":"";$("sg-r2").className=b&&p.length>3?"y":"";return a&&b;}
/* the app's own gate(): its message shows inside these screens */
function gate(msg,kind){if(!on())return;if(S.v!=="in"&&kind!=="bad")return;
  S.busy=kind==="wait";S.v="in";S.msg=kind==="wait"?"":msg||"";S.bad=true;if(CFG.em&&!S.mail)S.mail=CFG.em;draw();
  if(kind==="wait"){$("g-lead").hidden=false;$("g-lead").textContent=msg;}}

async function enter(mail,pass1){ // email + password -> this device is signed in
  var j=await ask(IDT+"signInWithPassword",{email:mail,password:pass1,returnSecureToken:true}),be=claims(j.idToken).be||"";
  if(!(await backendOk(be)))throw new Error("This sign-in isn't joined to the rota yet. Ask a manager to send your invitation again.");
  CFG.url=be;CFG.code="";CFG.em=mail;keep(j.idToken,j.refreshToken,j.expiresIn);
}
async function submit(){
  if(S.busy)return;var mi=$("sg-mail");if(mi)S.mail=mi.value.trim();
  var p=($("sg-p")||{}).value||"",n=($("sg-n")||{}).value||"";
  if(S.v!=="pw"&&!mailOk(S.mail)){S.msg="Type your whole email address.";S.bad=true;draw();return;}
  if(S.v==="in"&&!p){S.msg="Type your password.";S.bad=true;draw();return;}
  if(S.v==="pw"&&!rules()){S.msg=n.length<10?"That is too short. Use 10 characters or more.":"Choose something that isn't your name or email.";S.bad=true;var hold=n;draw();$("sg-n").value=hold;rules();return;}
  $("gate").classList.add("sg-busy");S.busy=true;S.msg="";
  try{
    if(S.v==="in"){
      var was=LIVE;await enter(S.mail,p);
      if(was){location.reload();return;}
      S.busy=false;S.msg="";apiFresh();window.gate("Connecting…","wait");connect(true);
    }else if(S.v==="pw"){
      await ask(IDT+"resetPassword",{oobCode:S.code,newPassword:n});S.code="";
      try{await enter(S.mail,n);S.done=true;}catch(e){to("in","Your password is saved. Sign in with it.",false);return;}
      if(big())go();else to("saved");
    }else{
      try{await ask(IDT+"sendOobCode",{requestType:"PASSWORD_RESET",email:S.mail});}
      catch(e){if(!e.g)throw e;if(/EXCEED|TOO_MANY|QUOTA/.test(e.g))throw new Error("Too many emails asked for today. Ask a manager to send you one.");}   /* an email we don't know gets the same answer */
      to("forgot","If that email is on our team list, the link is on its way. Look in spam too.",false);
    }
  }catch(e){
    if(e.g&&/OOB_CODE/.test(e.g)){to("dead");return;}
    S.busy=false;S.msg=e.g?(/PASSWORD_DOES_NOT|WEAK_PASSWORD/.test(e.g)?"That password is too easy. Try three words.":word(e.g)):e.message;S.bad=true;draw();
  }
}
function go(){location.replace(location.pathname);}
/* a link from the invitation or the "forgot" email opened the page */
async function choose(code){
  if(!on())return false;
  S.code=code;S.mail="";S.msg="";S.busy=true;S.v="wait";document.body.classList.add("gated");draw(false);
  try{var j=await ask(IDT+"resetPassword",{oobCode:code});if(!j.email||(j.requestType&&j.requestType!=="PASSWORD_RESET"))throw Object.assign(new Error("x"),{g:"INVALID_OOB_CODE"});S.mail=j.email;to("pw");}
  catch(e){if(e.g)to("dead");else to("forgot",e.message,true);}
  return true;
}
document.addEventListener("submit",function(e){if(e.target.id==="sg-f"){e.preventDefault();submit();}});
document.addEventListener("input",function(e){if(e.target.id==="sg-n"&&rules()){var x=document.querySelector("#g-mail .sg-er");if(x){x.remove();S.msg="";}}});

/* ---------- this device: who is signed in, change the password; and the bar for people still on their old link ---------- */
function paint(info){
  var em=CFG.rt?CFG.em||"":"";document.body.classList.toggle("sg-on",!!CFG.rt);
  ["s-device","emp-dev"].forEach(function(id){var h=$(id);if(!h)return;var c=h.querySelector(".sg-me");
    if(!CFG.rt){if(c)c.remove();return;}
    if(!c){c=document.createElement("div");c.className="sg-me";h.insertBefore(c,h.firstChild);}
    c.innerHTML='<span>Your email<b>'+E(em)+'</b></span><button type="button" class="btn" data-sg="change">Change my password</button>';});
  if(info)BAR=!!info.mv&&!CFG.rt;
  var b=$("sg-bar");if(b)b.hidden=!BAR;
}
var BAR=false;
function move(){S.v="in";S.msg="";S.bad=false;document.body.classList.add("gated");draw();var h=$("g-mail");if(!$("sg-back")){var b=document.createElement("button");b.id="sg-back";b.type="button";b.className="sg-lk";b.dataset.sg="back";b.textContent="Not now";h.appendChild(b);}}

/* ---------- Team > Sign-ins (managers) ---------- */
var V=null,VERR="",ON=false,F="all",WORK="";
var RN={staff:"Staff",super:"Supervisor",mgr:"Manager"},RT={staff:"the rota and their own shifts",super:"also the requests and the times",mgr:"everything, sales and pay too"};
var COL={mgr:"#17130E",super:"#1B5AA0",staff:"#1F6B45"};
var TAG={"in":["ok","SIGNED IN"],inv:["amb","INVITED"],old:["","STILL ON THE OLD LINK"],"new":["","NOT INVITED"],none:["amb","NO EMAIL"],end:["red","ACCESS ENDED"]};
var LON=function(o){return function(t){try{return new Date(t).toLocaleString("en-GB",Object.assign({timeZone:"Europe/London"},o));}catch(e){return "";}};};
var day=LON({weekday:"short",day:"numeric",month:"short"}),hm=LON({hour:"2-digit",minute:"2-digit"});
var when=function(t){if(!t)return "";var d=day(t);return (d===day(Date.now())?"today":d===day(Date.now()-864e5)?"yesterday":d)+" "+hm(t);};
function sample(){
  var p=function(i,n,r,st,x){return Object.assign({id:"p"+i,name:n,role:r,email:st==="none"?"":n.toLowerCase().replace(" ",".")+"@example.com",st:st,dep:1,me:0,by:"Manager A",dev:0},x||{});},t=function(h){return new Date(Date.now()-h*36e5).toISOString();};
  return {on:1,oldOff:0,day:"",setup:{nosignup:1,"private":1,address:1,letter:1,length:1},byMail:1,rows:[p(1,"Manager A","mgr","in",{me:1,seen:t(1),dev:2}),p(2,"Manager B","mgr","in",{seen:t(4),dev:1}),p(3,"Supervisor A","super","in",{seen:t(15),dev:1}),p(4,"Bartender A","staff","in",{seen:t(3),dev:1}),
    p(5,"Bartender B","staff","inv",{inv:t(40)}),p(6,"Waiter A","staff","in",{seen:t(2),dev:1}),p(7,"Waiter B","staff","old",{old:1}),p(8,"Waiter C","staff","none"),p(9,"Host A","staff","inv",{inv:t(20)}),p(10,"Chef A","staff","new"),p(11,"Waiter F","staff","end",{end:t(66)})]};
}
var show=function(){return typeof SAMPLE!=="undefined"&&SAMPLE?true:ON&&atLeast("mgr");};
var rows=function(){return V&&V.rows||[];};
var is=function(s){return rows().filter(function(r){return s.indexOf(r.st)>=0;});};
var count=function(){return rows().filter(function(r){return r.gone&&r.st!=="end";}).length;};
async function load(){
  if(SAMPLE){V=V||sample();return;}
  try{V=await api({fn:"signins"});VERR="";}catch(e){VERR=e.message;}
}
var LOADING=false;
function fill(){if(LOADING)return;LOADING=true;load().then(function(){LOADING=false;if(window.TM)TM.paint();});}
var btn=function(a,id,t,k){return '<button type="button" class="tm-btn sm '+(k||"")+'" data-sg="'+a+'" data-id="'+E(id)+'"'+(WORK===id?" disabled":"")+'>'+t+'</button>';};
function row(r){
  var t=TAG[r.st]||TAG["new"],sub=r.st==="in"?when(r.seen)+" · "+(r.dev===1?"1 device":r.dev+" devices"):r.st==="inv"?"sent "+when(r.inv):r.st==="old"?"not invited yet":r.st==="none"?"add it here":r.st==="end"?(r.by?"by "+E(r.by)+", ":"")+when(r.end):"no sign-in yet";
  var b=r.st==="end"?btn("invite",r.id,"Let back in"):r.st==="none"?btn("invite",r.id,"Add email","k"):r.st==="in"?"":btn("invite",r.id,r.st==="inv"?"Send again":"Invite",r.st==="inv"?"":"k");
  if(r.st!=="end"&&!r.me&&(r.st!=="none"||r.old))b+=btn("end",r.id,"End access","r");
  var can=(r.st==="in"||r.st==="inv")&&!r.me;
  return '<div class="sg-r'+(r.st==="end"?" off":"")+'"><div class="sg-p"><i style="background:'+COL[r.role]+'">'+E(r.name.split(" ").map(function(x){return x[0]||"";}).join("").slice(0,2).toUpperCase())+'</i><b>'+E(r.name)+(r.me?" <small>you</small>":"")+(r.gone?'<small class="w">no longer in Deputy</small>':!r.dep?"<small>not in Deputy</small>":"")+'</b></div>'+
    '<div class="sg-e'+(r.email?"":" no")+'">'+(r.email?E(r.email):"No email yet")+'</div>'+
    '<div class="sg-ro">'+(can?'<select data-sgrole="'+E(r.id)+'" aria-label="What '+E(r.name)+' can see">'+["staff","super","mgr"].map(function(x){return '<option value="'+x+'"'+(x===r.role?" selected":"")+'>'+RN[x]+'</option>';}).join("")+'</select>':RN[r.role]||"")+'</div>'+
    '<div class="sg-s"><span class="in-tag '+t[0]+'">'+t[1]+'</span><small>'+sub+'</small></div><div class="sg-b">'+b+'</div></div>';
}
function page(){
  var head='<div class="tm-ph"><h1>Sign-ins</h1><span class="tm-sub">Who can open La Cuadrilla, and what they can see. Managers only.</span></div>';
  if(!V){fill();return head+'<p class="tm-empty">'+(VERR?'Could not read the list: '+E(VERR)+'</p><button type="button" class="tm-btn" data-sg="reload">Try again</button>':'Reading the list…</p>');}
  if(!V.on)return head+'<p class="tm-empty">Email sign-in is not switched on yet.</p>';
  var all=rows(),live=all.filter(function(r){return r.st!=="end";}),mv=is(["in"]).length,inv=is(["inv"]).length,no=is(["none"]).length,nw=is(["old","new"]).length,en=is(["end"]).length,gone=count();
  var card=function(l,n,c,x,k){return '<div class="sg-c '+(k||"")+'"><span class="in-lab">'+l+'</span><b>'+n+'</b><small>'+c+'</small>'+(x||"")+'</div>';};
  var olds=V.oldOff?'The old links have stopped. <button type="button" class="sg-lk" data-sg="oldon">Let them work again</button>':V.day?'The old links stop on '+day(V.day+"T12:00:00Z")+'. <button type="button" class="sg-lk" data-sg="old">Change</button>':'The old links still work. <button type="button" class="sg-lk" data-sg="old">Stop them</button>';
  var s=V.setup,miss=s?[["nosignup","strangers cannot make an account"],["private","a stranger cannot find out who is on the list"],["address","the email opens our own page"],["letter","our own words in the email"],["length","10 characters checked by Google too"]].filter(function(x){return !s[x[0]];}):null;
  var set=!s?'<div class="in-note sg-set"><span><b>One step left.</b> Send our settings to Google: nobody can sign up by themselves, and the emails use our words.</span><button type="button" class="tm-btn k" data-sg="setup">Finish the setup</button></div>':
    miss.length?'<div class="in-note sg-set"><span>Google did not take '+(miss.length===1?"one setting":miss.length+" settings")+': '+miss.map(function(x){return x[1];}).join("; ")+'.</span><button type="button" class="tm-btn" data-sg="setup">Try again</button></div>':"";
  var L={all:all,wait:is(["inv"]),todo:is(["old","new","none"]),end:is(["end"])}[F]||all,ord={mgr:0,super:1,staff:2};
  L=L.slice().sort(function(a,b){return (!!b.gone-!!a.gone)||((a.st==="end")-(b.st==="end"))||(ord[a.role]-ord[b.role])||a.name.localeCompare(b.name);});
  var chip=function(v,t,n){return '<button type="button" class="tm-ch'+(F===v?" on":"")+'" data-sg="f" data-id="'+v+'">'+t+" "+n+'</button>';};
  return '<div class="sg-w">'+head+set+(gone?'<div class="in-note red">'+(gone===1?"One person is":gone+" people are")+' no longer in Deputy but can still open the app. They are at the top of the list.</div>':"")+
    '<div class="sg-n">'+card("Moved to email and password",mv+" of "+live.length,olds,'<span class="sg-pb"><i style="width:'+Math.round(mv/Math.max(1,live.length)*100)+'%"></i></span>',"a")+card("Invited, waiting",inv,"the email works for one hour, then send it again")+card("Not invited yet",nw+no,no?no+(no===1?" has":" have")+" no email":"everyone has an email")+card("Access ended",en,"signed out on every device")+'</div>'+
    '<div class="tm-chips" style="margin-bottom:12px">'+chip("all","Everyone",all.length)+chip("wait","Waiting",inv)+chip("todo","Not invited",nw+no)+chip("end","Ended",en)+'</div>'+
    '<div class="sg-t"><div class="sg-r h"><span>Person</span><span>Email</span><span>Can see</span><span>Sign-in</span><span></span></div>'+(L.map(row).join("")||'<p class="tm-empty" style="padding:14px 16px">Nobody here.</p>')+'</div></div>';
}
var find=function(id){return rows().filter(function(r){return r.id===id;})[0];};
var shut=function(){$("xmodal").classList.remove("on");};
var fn=function(r){return r.name.split(" ")[0];};
var foot=function(a,id,t,k,no){return '<p class="sg-er" id="sg-xer" hidden></p><div class="sg-fo"><button type="button" class="btn" data-sg="shut">'+(no||"Cancel")+'</button><button type="button" class="btn '+k+'" data-sg="'+a+'" data-id="'+E(id)+'">'+t+'</button></div>';};
function inviteOpen(r){
  openSheet(r.st==="end"?"Let "+fn(r)+" back in":r.st==="inv"?"Send the invitation again":"Invite "+fn(r),'<div class="sg-x"><p>They get an email and choose their own password. You never see it.</p><label for="sg-xm">Their email</label><input type="email" id="sg-xm" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="120" value="'+E(r.email)+'">'+
    '<label for="sg-xr">What they can see</label><select id="sg-xr"'+(r.me?" disabled":"")+'>'+["staff","super","mgr"].map(function(x){return '<option value="'+x+'"'+(x===r.role?" selected":"")+'>'+RN[x]+": "+RT[x]+'</option>';}).join("")+'</select>'+foot("doinvite",r.id,"Send the invitation","gold")+'</div>');
}
function endOpen(r){
  openSheet("End "+fn(r)+"'s access?",'<div class="sg-x"><p>'+E(r.name)+' can no longer open La Cuadrilla on any device. Their old link stops too.</p><ul><li><b>Stops</b>The rota, their shifts, requests and messages in the app.</li><li><b>Stays</b>Their past shifts and hours, for your records.</li><li><b>Deputy</b>Nothing changes there. Do that separately.</li></ul>'+foot("doend",r.id,"End access","sg-red","Keep access")+'</div>');
}
function oldOpen(){
  var left=rows().filter(function(r){return r.old&&r.st!=="in"&&r.st!=="end";});
  if(!V.byMail){openSheet("Stop the old links",'<div class="sg-x"><p>First sign in with your own email on this device. Then you can stop the old links without locking yourself out.</p><div class="sg-fo"><button type="button" class="btn" data-sg="shut">Close</button></div></div>');return;}
  openSheet("Stop the old links",'<div class="sg-x"><p>'+(left.length?"<b>"+left.length+(left.length===1?" person has":" people have")+" not moved yet:</b> "+left.map(function(r){return E(r.name);}).join(", ")+". They will need their email and password.":"Everyone has moved. The old links and codes can stop.")+'</p><label for="sg-xd">Stop on this day (leave empty to stop now)</label><input type="date" id="sg-xd" value="'+E(V.day)+'">'+foot("doold","","Stop the old links","sg-red","Keep them")+'</div>');
}
async function act(b,ok){ // one change, then the fresh list
  var x=$("sg-xer"),bs=document.querySelectorAll(".sg-fo button,.sg-set button");if(x)x.hidden=true;bs.forEach(function(q){q.disabled=true;});WORK=b.id||"";
  try{
    if(SAMPLE)fake(b);else{var d=await apiPost(Object.assign({fn:"signsave"},b));if(b.op==="setup"){V.setup=d.setup;}else V=d;}
    WORK="";shut();if(window.TM)TM.paint();toast(ok);
  }catch(e){WORK="";bs.forEach(function(q){q.disabled=false;});if(x&&$("xmodal").classList.contains("on")){x.textContent=/^[a-z]/.test(e.message)?e.message[0].toUpperCase()+e.message.slice(1)+".":e.message;x.hidden=false;}else toast(e.message);if(window.TM)TM.paint();}
}
function fake(b){var r=find(b.id),t=new Date().toISOString();
  if(b.op==="invite"){r.st="inv";r.inv=t;r.email=b.email;r.role=b.role;r.end="";}else if(b.op==="end"){r.st="end";r.end=t;r.by="Manager A";}else if(b.op==="role")r.role=b.role;else if(b.op==="oldoff"){V.day=b.day;V.oldOff=b.day?0:1;}else if(b.op==="oldon"){V.day="";V.oldOff=0;}}
document.addEventListener("change",function(e){var t=e.target.closest("[data-sgrole]");if(!t)return;var r=find(t.dataset.sgrole);if(!r)return;
  if(t.value==="mgr"){var id=r.id;t.value=r.role;openSheet("Make "+fn(r)+" a manager?",'<div class="sg-x"><p>'+E(r.name)+' will see everything: sales, pay and this page too.</p>'+foot("domgr",id,"Make manager","gold")+'</div>');return;}
  act({op:"role",id:r.id,role:t.value},fn(r)+" now sees what "+(t.value==="super"?"a supervisor":"the team")+" sees");});
document.addEventListener("click",function(e){
  var b=e.target.closest("[data-sg]");if(!b||b.disabled)return;var a=b.dataset.sg,r=b.dataset.id?find(b.dataset.id):null;
  if(a==="show"){var i=$(b.dataset.for),s=i.type==="password";i.type=s?"text":"password";b.textContent=s?"Hide":"Show";b.setAttribute("aria-label",s?"Hide the password":"Show the password");i.focus();}
  else if(a==="forgot"||a==="in"){var m=$("sg-mail");if(m)S.mail=m.value.trim();to(a);}
  else if(a==="on")go();
  else if(a==="move")move();
  else if(a==="back"){ungate();}
  else if(a==="change"){if(!confirmTwice(b,"Send me the email"))return;b.disabled=true;
    ask(IDT+"sendOobCode",{requestType:"PASSWORD_RESET",email:CFG.em}).then(function(){toast("The link is on its way to your email");}).catch(function(x){toast(x.g?"Google didn't send it. Try again later.":x.message);}).finally(function(){b.disabled=false;});}
  else if(a==="reload"){VERR="";fill();TM.paint();}
  else if(a==="f"){F=b.dataset.id;TM.paint();}
  else if(a==="shut")shut();
  else if(a==="invite"&&r)inviteOpen(r);
  else if(a==="end"&&r)endOpen(r);
  else if(a==="old")oldOpen();
  else if(a==="oldon")act({op:"oldon"},"The old links work again");
  else if(a==="setup")act({op:"setup"},"Sent to Google");
  else if(a==="doinvite"&&r){var em=$("sg-xm").value.trim();if(!mailOk(em)){$("sg-xer").textContent="Type the whole email address.";$("sg-xer").hidden=false;return;}act({op:"invite",id:r.id,email:em,role:$("sg-xr").value,be:CFG.url},"Invitation sent to "+fn(r));}
  else if(a==="doend"&&r)act({op:"end",id:r.id},fn(r)+"'s access has ended");
  else if(a==="domgr"&&r)act({op:"role",id:r.id,role:"mgr"},fn(r)+" is now a manager here");
  else if(a==="doold")act({op:"oldoff",day:$("sg-xd").value},$("sg-xd").value?"The day is set":"The old links have stopped");
});
window.SIGN={on:on,auth:auth,drop:drop,gate:gate,choose:choose,paint:paint,ping:function(i){ON=!!(i&&i.sign);V=null;paint(i||{});},page:page,show:show,count:count,AGAIN:AGAIN,_:{key:FBK,own:own,S:S}};
})();
