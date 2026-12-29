/* La Cuadrilla — v0.41: who is listed where in the Builder.
   The order of the people, the section they sit in, the tag under their name, and the order and names of the sections.
   Drag a name or a section, or click it for the small window (the only way on a phone).

   It changes how the Builder lists people. It changes no shift, and nothing in Deputy.

   Where it is kept: on this device, and with the drafts on our own backend, so every manager sees the same list.
   The backend keeps a draft per date; the week of Mon 3 Jan 2000 is never a real rota, so its days hold this list:
     3 Jan 2000: the people, in order   {emp: name, venue: section (only when moved by hand), note: tag}
     4 Jan 2000: the sections, in order {emp: key, note: the name shown}
   No name of a real person belongs in this file. */
window.CREW = (function () {
'use strict';
var MON = '2000-01-03', D_PEOPLE = '2000-01-03', D_SECS = '2000-01-04', KEY = 'cuadrilla-crew';
var DEF = ['Management', 'Bar', 'Floor and host', 'Open', 'Kitchen'], DNAME = { Open: 'Open shifts' };
var TAGS = ['Manager', 'Supervisor', 'Bar supervisor', 'Head bartender', 'Bartender', 'Barback', 'Waiter', 'Host', 'Runner'];
var S = { p: [], s: [], up: 0 }, readAt = 0, busy = false, timer = 0, open = null, drag = null, eatClick = false;
var $ = function (id) { return document.getElementById(id); };
var E = function (s) { return bEsc(s); };

function clean(o) {
  o = o || {}; var seen = {}, ks = {};
  return {
    p: (Array.isArray(o.p) ? o.p : []).map(function (x) { return { n: String((x && x.n) || '').slice(0, 60), s: DEF.indexOf(x && x.s) >= 0 && x.s !== 'Open' ? x.s : '', t: String((x && x.t) || '').replace(/\s+/g, ' ').trim().slice(0, 28) }; })
      .filter(function (x) { if (!x.n || seen['_' + x.n]) return false; seen['_' + x.n] = 1; return true; }).slice(0, 80),
    s: (Array.isArray(o.s) ? o.s : []).map(function (x) { return { k: x && x.k, n: String((x && x.n) || '').replace(/\s+/g, ' ').trim().slice(0, 22) }; })
      .filter(function (x) { if (DEF.indexOf(x.k) < 0 || ks[x.k]) return false; ks[x.k] = 1; return true; }),
    up: o.up ? 1 : 0
  };
}
try { S = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) {}
function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------- what the Builder asks ---------- */
var NONE = { s: '', t: '' };
function at(n) { for (var i = 0; i < S.p.length; i++) if (S.p[i].n === n) return i; return -1; }
function of(n) { var i = at(n); return i < 0 ? NONE : S.p[i]; }
function secs() { var l = S.s.map(function (x) { return x.k; }); DEF.forEach(function (k) { if (l.indexOf(k) < 0) l.push(k); }); return l; }
function name(k) { var x = S.s.filter(function (y) { return y.k === k; })[0]; return (x && x.n) || DNAME[k] || k; }

/* ---------- keeping it ---------- */
function shared() { return LIVE && atLeast('mgr'); }
function changed() { S.up = 1; keep(); bRender(); if (shared()) { clearTimeout(timer); timer = setTimeout(push, 900); } }
async function push() {
  if (busy) { clearTimeout(timer); timer = setTimeout(push, 900); return; }
  busy = true; var sent = JSON.stringify([S.p, S.s]);
  try {
    await apiPost({ fn: 'draftsave', mon: MON, date: D_PEOPLE, shifts: S.p.map(function (x) { return { emp: x.n, venue: x.s, note: x.t, segs: [] }; }) });
    await apiPost({ fn: 'draftsave', mon: MON, date: D_SECS, shifts: S.s.map(function (x) { return { emp: x.k, venue: '', note: x.n, segs: [] }; }) });
    if (JSON.stringify([S.p, S.s]) === sent) { S.up = 0; keep(); } else timer = setTimeout(push, 300);
  } catch (e) { toast('The list is kept on this device. It could not be shared just now.'); }
  busy = false;
}
async function load() {
  if (!shared() || busy || Date.now() - readAt < 300000) return;
  readAt = Date.now();
  if (S.up) { push(); return; }                       // written while the backend could not take it: it goes up once
  try {
    var r = await api({ fn: 'draft', mon: MON }); if (S.up || !r || !r.days) return;
    var n = clean({ p: (r.days[D_PEOPLE] || []).map(function (x) { return { n: x.emp, s: x.venue, t: x.note }; }), s: (r.days[D_SECS] || []).map(function (x) { return { k: x.emp, n: x.note }; }) });
    if (JSON.stringify([n.p, n.s]) !== JSON.stringify([S.p, S.s])) { S = n; keep(); if (!drag) bRender(); }
  } catch (e) { readAt = 0; }
}

/* ---------- changes ---------- */
function rowsOf(sec) { return [].map.call(document.querySelectorAll('#btable tr.bpr[data-p]'), function (r) { return r; }).filter(function (r) { return r.dataset.sec === sec; }).map(function (r) { return r.dataset.p; }); }
function people() { var D = bData(); return bPeople(D, Object.keys(D.days)); }
/* put a person in a section, right after the person named (or first) */
function put(n, sec, after) {
  var o = people()[n]; if (!o || DEF.indexOf(sec) < 0 || sec === 'Open') return;
  var me = Object.assign({ n: n, s: '', t: '' }, of(n)), vis = rowsOf(sec).filter(function (x) { return x !== n; });
  if (sec !== o.job) me.s = sec === o.autojob ? '' : sec;
  S.p = S.p.filter(function (x) { return x.n !== n; });
  vis.forEach(function (x) { if (at(x) < 0) S.p.push({ n: x, s: '', t: '' }); });   // the others keep the place they are shown in
  var i = after ? at(after) + 1 : vis.length ? Math.min.apply(null, vis.map(at)) : S.p.length;
  S.p.splice(i, 0, me); changed();
}
function step(n, by) {
  var o = people()[n]; if (!o) return; var l = rowsOf(o.job), i = l.indexOf(n), j = i + by; if (i < 0 || j < 0 || j >= l.length) return;
  l.splice(i, 1); l.splice(j, 0, n); put(n, o.job, j ? l[j - 1] : null);
}
function tag(n, t) {
  var o = people()[n]; t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 28); if (o && t === o.autosub) t = '';
  if (of(n).t === t) return; var i = at(n);
  if (i < 0) { if (!o) return; rowsOf(o.job).forEach(function (x) { if (at(x) < 0) S.p.push({ n: x, s: '', t: '' }); }); i = at(n); if (i < 0) { S.p.push({ n: n, s: '', t: '' }); i = S.p.length - 1; } }
  S.p[i].t = t; changed();
}
function auto(n) { S.p = S.p.filter(function (x) { return x.n !== n; }); changed(); }
function secPut(k, before) {
  var l = secs().filter(function (x) { return x !== k; }), i = before ? l.indexOf(before) : l.length; if (i < 0) i = l.length;
  l.splice(i, 0, k); setSecs(l);
}
function setSecs(l, k, nm) {
  S.s = l.map(function (x) { var y = S.s.filter(function (z) { return z.k === x; })[0]; return { k: x, n: x === k ? nm : (y && y.n) || '' }; }); changed();
}
function rename(k, t) { t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 22); if (t === (DNAME[k] || k)) t = ''; if (t === (name(k) === (DNAME[k] || k) ? '' : name(k))) return; setSecs(secs(), k, t); }

/* ---------- the small window ---------- */
function show(o) { if (BSEL) bHide(); flush(); open = o; paint(); var s = $('cp-sheet'); s.style.animation = 'none'; $('cpop').classList.add('on'); place(); void s.offsetWidth; s.style.animation = ''; s.focus({ preventScroll: true }); }
function hide() { if (!open) return; flush(); var el = anchor(), inside = $('cp-sheet').contains(document.activeElement); open = null; $('cpop').classList.remove('on'); mark(); if (el && inside) el.focus({ preventScroll: true }); }
function flush() { var i = $('cp-tag'); if (!open || !i) return; if (open.p) tag(open.p, i.value); else rename(open.k, i.value); }
function anchor() { if (!open) return null; return [].filter.call(document.querySelectorAll(open.p ? '#btable .whob' : '#btable .secb'), function (b) { return open.p ? b.dataset.p === open.p : b.dataset.k === open.k; })[0] || null; }
function mark() { [].forEach.call(document.querySelectorAll('#btable .whob.sel,#btable .secb.sel'), function (x) { x.classList.remove('sel'); }); var a = anchor(); if (a) a.classList.add('sel'); return a; }
function place() { if (!open || !$('cpop').classList.contains('on')) return; var a = mark(); if (a) bpAt($('cp-sheet'), a.offsetParent ? a : a.closest('td')); }
function paint() {
  var X = '<button class="bx" type="button" data-c="x" aria-label="Close">' + ic('close') + '</button>', b = $('cp-body');
  if (open.p) {
    var P = people(), o = P[open.p]; if (!o) { hide(); return; }
    var me = of(open.p), l = rowsOf(o.job), i = l.indexOf(open.p);
    b.innerHTML = '<div class="cph"><div><b>' + E(open.p) + '</b><small>' + fH(o.h) + ' h, ' + o.days.size + ' day' + (o.days.size === 1 ? '' : 's') + ' this week</small></div>' + X + '</div>' +
      '<label for="cp-tag">Tag under the name</label><input type="text" id="cp-tag" maxlength="28" value="' + E(o.sub) + '">' +
      '<div class="ctags">' + TAGS.filter(function (t) { return t !== o.sub; }).slice(0, 8).map(function (t) { return '<button type="button" data-t="' + E(t) + '">' + E(t) + '</button>'; }).join('') + '</div>' +
      (BGROUP === 'venue' ? '<p class="cpn">The order and the sections are set in the “By job” view.</p>' :
      '<label>Section <button type="button" class="lnk" data-c="sec">Edit this section</button></label><div class="csec">' + secs().filter(function (k) { return k !== 'Open'; }).map(function (k) { return '<button type="button" data-s="' + E(k) + '" aria-pressed="' + (k === o.job) + '">' + E(name(k)) + '</button>'; }).join('') + '</div>' +
      '<label>Place in the list</label><div class="cmv"><button type="button" class="btn" data-m="-1"' + (i > 0 ? '' : ' disabled') + '>' + ic('up') + ' Up</button><button type="button" class="btn dn" data-m="1"' + (i >= 0 && i < l.length - 1 ? '' : ' disabled') + '>' + ic('up') + ' Down</button></div>') +
      (me.s || me.t ? '<button type="button" class="lnk" data-c="auto">Back to automatic</button>' : '') +
      '<p class="cpn">Every manager sees this list. No shift changes, and nothing goes to Deputy.</p>';
  } else {
    var L = secs(), j = L.indexOf(open.k);
    b.innerHTML = '<div class="cph"><div><b>' + E(name(open.k)) + '</b><small>Section of the rota</small></div>' + X + '</div>' +
      '<label for="cp-tag">Name of the section</label><input type="text" id="cp-tag" maxlength="22" value="' + E(name(open.k)) + '">' +
      '<label>Place on the page</label><div class="cmv"><button type="button" class="btn" data-m="-1"' + (j > 0 ? '' : ' disabled') + '>' + ic('up') + ' Up</button><button type="button" class="btn dn" data-m="1"' + (j < L.length - 1 ? '' : ' disabled') + '>' + ic('up') + ' Down</button></div>' +
      '<p class="cpn">Every manager sees this list.</p>';
  }
}
$('cp-body').addEventListener('click', function (e) {
  var t = e.target.closest('button'); if (!t || !open) return;
  if (t.dataset.c === 'x') { hide(); return; }
  if (t.dataset.c === 'sec') { var ps = people()[open.p]; if (ps) show({ k: ps.job }); return; }
  if (t.dataset.c === 'auto') { auto(open.p); paint(); place(); return; }
  if (t.dataset.t) { tag(open.p, t.dataset.t); $('cp-tag').value = t.dataset.t; paint(); place(); return; }
  flush();
  if (t.dataset.s) { var n = open.p, l = rowsOf(t.dataset.s); if (t.getAttribute('aria-pressed') !== 'true') put(n, t.dataset.s, l[l.length - 1] || null); }
  else if (t.dataset.m) {
    if (open.p) step(open.p, +t.dataset.m);
    else { var L = secs(), i = L.indexOf(open.k), j = i + +t.dataset.m; if (j >= 0 && j < L.length) { L.splice(i, 1); L.splice(j, 0, open.k); setSecs(L); } }
  }
  var m = t.dataset.m; paint(); place(); if (m) { var b = $('cp-body').querySelector('[data-m="' + m + '"]'); if (b && !b.disabled) b.focus({ preventScroll: true }); }
  var a = anchor(); if (a && a.scrollIntoView) { a.scrollIntoView({ block: 'nearest' }); place(); }
});
$('cp-body').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'cp-tag') { e.preventDefault(); hide(); } });
document.addEventListener('click', function (e) {
  if (eatClick) { eatClick = false; e.preventDefault(); e.stopPropagation(); return; }   // the click that ends a drag
  if (!open || !document.body.contains(e.target) || e.target.closest('#cp-sheet,#toast,#mo-toasts')) return;
  hide();
}, true);

/* ---------- drag a name, or a section by its header (mouse or pen; on a phone the small window does it) ---------- */
$('btable').addEventListener('pointerdown', function (e) {
  eatClick = false;
  if (e.button !== 0 || e.pointerType === 'touch' || BGROUP === 'venue' || e.target.closest('.secb')) return;
  var w = e.target.closest('.whob'), h = !w && e.target.closest('tr.bsec td.who'); if (!w && !h) return;
  drag = { p: w ? w.dataset.p : null, k: h ? h.parentNode.dataset.v : null, x: e.clientX, y: e.clientY, on: false, px: e.clientX, py: e.clientY };
});
function begin() {
  drag.on = true; if (open) hide(); if (BSEL) bHide(); document.body.classList.add('crewdrag');
  var g = drag.gh = document.createElement('div'), o = drag.p && people()[drag.p]; g.className = 'crewgh';
  g.innerHTML = drag.p ? E(first(drag.p)) + '<small>' + E(o ? o.sub : '') + '</small>' : E(name(drag.k)); document.body.appendChild(g);
  drag.ln = document.createElement('div'); drag.ln.className = 'crewln'; drag.ln.innerHTML = '<b></b>'; document.body.appendChild(drag.ln);
  [].forEach.call(document.querySelectorAll('#btable tr.bpr'), function (r) { if (drag.p ? r.dataset.p === drag.p : r.dataset.sec === drag.k) r.classList.add('lift'); });
  tick();
}
function tick() {   // near the top or bottom edge of the grid it scrolls by itself
  if (!drag || !drag.on) return;
  var w = document.querySelector('#v-build .bwrap'), r = w.getBoundingClientRect(), y = drag.py, hi = Math.max(r.top + 60, 0), lo = Math.min(r.bottom, innerHeight);
  var v = y < hi + 30 && y < drag.y ? -9 : y > lo - 34 && y > drag.y ? 9 : 0;   // only towards the edge it is moving to
   if (v) { var was = w.scrollTop; w.scrollTop += v; if (w.scrollTop === was) scrollBy(0, v); aim(); }
  drag.raf = requestAnimationFrame(tick);
}
function aim() {
  var g = drag.gh, y = drag.py; g.style.left = drag.px + 14 + 'px'; g.style.top = y - 18 + 'px'; drag.to = null;
  var wr = document.querySelector('#v-build .bwrap').getBoundingClientRect(), line = null, label = '';
  if (drag.p) {
    var rows = [].filter.call(document.querySelectorAll('#btable tr.bpr[data-p],#btable tr.bsec'), function (r) { return !r.classList.contains('hidden') && r.dataset.v !== 'Open'; }), best = null;
    rows.forEach(function (r) { var b = r.getBoundingClientRect(); if (b.top <= y) best = { r: r, b: b }; }); if (!best) best = { r: rows[0], b: rows[0].getBoundingClientRect() };
    if (best.r.dataset.v) { drag.to = { s: best.r.dataset.v, a: null }; line = best.b.bottom; }
    else {
      var sec = best.r.dataset.sec, l = rowsOf(sec), i = l.indexOf(best.r.dataset.p), under = y > best.b.top + best.b.height / 2;
      drag.to = { s: sec, a: under ? l[i] : i ? l[i - 1] : null }; line = under ? best.b.bottom : best.b.top;
      if (drag.to.a === drag.p) { var q = l.indexOf(drag.p); drag.to.a = q ? l[q - 1] : null; }
    }
    label = name(drag.to.s);
  } else {
    var hs = [].slice.call(document.querySelectorAll('#btable tr.bsec')), next = null;
    hs.forEach(function (r) { var b = r.getBoundingClientRect(); if (!next && b.top + 15 > y) next = { k: r.dataset.v, y: b.top }; });
    if (next) { drag.to = { b: next.k === drag.k ? after(drag.k) : next.k }; line = next.y; label = 'Above ' + name(next.k); }
    else { var ft = document.querySelector('#btable tr.btot').getBoundingClientRect(); drag.to = { b: null }; line = ft.top; label = 'Last'; }
  }
  line = Math.max(wr.top + 40, Math.min(line, wr.bottom - 4));
  drag.ln.style.cssText = 'left:' + wr.left + 'px;width:' + wr.width + 'px;top:' + (line - 1.5) + 'px'; drag.ln.firstChild.textContent = label;
}
function after(k) { var l = secs(), i = l.indexOf(k); return l[i + 1] || null; }
function end(drop) {
  var d = drag; drag = null; if (!d || !d.on) return;
  cancelAnimationFrame(d.raf); document.body.classList.remove('crewdrag'); d.gh.remove(); d.ln.remove();
  [].forEach.call(document.querySelectorAll('#btable tr.lift'), function (r) { r.classList.remove('lift'); });
  eatClick = true; setTimeout(function () { eatClick = false; }, 60);
  if (!drop || !d.to) return;
  if (d.p) put(d.p, d.to.s, d.to.a); else secPut(d.k, d.to.b);
}
addEventListener('pointermove', function (e) {
  if (!drag) return; drag.px = e.clientX; drag.py = e.clientY;
  if (!drag.on) { if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 7) return; begin(); }
  e.preventDefault(); aim();
});
addEventListener('pointerup', function () { end(true); });
addEventListener('pointercancel', function () { end(false); });
addEventListener('keydown', function (e) { if (e.key === 'Escape' && drag && drag.on) { e.stopImmediatePropagation(); end(false); } }, true);

return { of: of, rank: at, secs: secs, name: name, load: load, person: function (n) { show({ p: n }); }, section: function (k) { show({ k: k }); }, hide: hide, place: place,
  put: put, tag: tag, state: function () { return JSON.parse(JSON.stringify(S)); }, set: function (o) { S = clean(o); changed(); } };
})();
