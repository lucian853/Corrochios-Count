/* La Cuadrilla · the day's station plan (v0.31, sent per area since v0.32)
   A hand sketch of the kitchen seen from above. A manager (or a named planner) places people on
   stations and sends it; each cook then sees their own station, today and on the days ahead.
   The plan is La Cuadrilla's own data: Deputy is never written.
   The drawing uses rough.js (MIT licence), loaded only when a sketch is shown.
   This file reads the app's own helpers (api, apiPost, WEEK, LIVE, today, isMe, venueOf …) when called. */
(function () {
'use strict';
var INK = '#17130F', RED = '#C8102E', BLUE = '#3B5FBF', PENCIL = '#8B8476', NS = 'http://www.w3.org/2000/svg';
var AREA = 'kitchen';

/* Stations: where people stand (o: h = in a row, v = in a column), and the area you can tap or drop on. */
var ST = {
  passout: { label: 'Other side of the pass', o: 'h', y: 94, a: 106, b: 286, nameAt: 'b', zone: [44, 50, 304, 106] },
  pass: { label: 'Pass', o: 'h', y: 266, a: 124, b: 272, nameAt: 'b', zone: [44, 158, 304, 148] },
  kp: { label: 'KP', o: 'h', y: 150, a: 408, b: 520, nameAt: 'b', zone: [360, 32, 212, 196] },
  cold: { label: 'Cold', o: 'v', x: 138, a: 420, b: 612, nameAt: 'r', zone: [30, 310, 204, 376] },
  grill1: { label: 'Grill 1', o: 'v', x: 438, c: 338, nameAt: 'l', zone: [330, 258, 242, 150] },
  grill2: { label: 'Grill 2', o: 'v', x: 438, c: 470, nameAt: 'l', zone: [330, 410, 242, 118] },
  chargrill: { label: 'Chargrill', o: 'v', x: 438, c: 573, nameAt: 'l', zone: [330, 530, 242, 84] },
  fryer: { label: 'Fryer', o: 'v', x: 438, c: 655, nameAt: 'l', zone: [330, 616, 242, 82] }
};
var ORDER = ['passout', 'pass', 'kp', 'cold', 'grill1', 'grill2', 'chargrill', 'fryer'];

var P = {
  plans: {},        // date -> { sent }  what everyone may see (comes with the week)
  canPlan: false,   // may this person set the plan (the backend decides)
  has: false,       // the backend knows about plans (an older one does not: then nothing shows)
  full: {},         // date -> the editor's view from the backend { areas, sent, upd, by, prev }
  days: {},         // date -> shifts, for a day outside the loaded week
  demo: {},         // the sample (not connected): plans kept in memory only
  host: null, edit: false, ctx: null,
  date: null, work: null, sel: null, hist: [], loading: false, err: '',
  dirty: false, unsaved: false, saveT: 0, chain: null, token: 0
};
var uid = 0, roughP = null;

/* ---------- how it looks: the panel follows the app's theme, the drawing is always ink on paper ---------- */
var CSS = [
'.pl-days{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}.pl-days::-webkit-scrollbar{display:none}',
'.pl-day{flex:1 0 auto;min-width:50px;min-height:48px;border:1.5px solid var(--line);background:var(--card);color:var(--txt);border-radius:8px;font:700 12px var(--mono,ui-monospace,monospace);padding:4px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;white-space:nowrap}',
'.pl-day[aria-pressed=true]{background:var(--txt);color:var(--bg);border-color:var(--txt)}',
'.pl-day i{width:7px;height:7px;border-radius:50%;border:1.5px solid currentColor;opacity:.3}.pl-day i.d{opacity:1}.pl-day i.s{opacity:1;background:currentColor}',
'.pl-bar{display:flex;align-items:baseline;gap:10px;margin:0 2px 10px;flex-wrap:wrap}.pl-ttl{font-size:15px;font-weight:800}',
'.pl-st{margin-left:auto;font:700 12px var(--mono,ui-monospace,monospace);color:var(--good)}.pl-st.bad{color:var(--warn)}.pl-st.off{color:var(--faint)}',
'.pl-paper{border:1.5px solid #17130F;border-radius:10px;background-color:#FFFDF8;padding:5px;background-image:linear-gradient(#F1ECDF 1px,transparent 1px),linear-gradient(90deg,#F1ECDF 1px,transparent 1px);background-size:22px 22px;max-width:480px;margin:0 auto;width:100%}',
'.pl-paper[hidden]{display:none}.pl-paper svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none}',
'.pl-pp{cursor:grab;touch-action:none;transition:transform .42s cubic-bezier(.2,.85,.25,1)}.pl-pp.drag{transition:none;cursor:grabbing}',
'.pl-pp:focus{outline:none}.pl-pp:focus-visible{outline:2px solid #17130F;outline-offset:6px}',
'.pl-ro .pl-pp{cursor:pointer;touch-action:auto}.pl-ro .pl-zn,.pl-ro .pl-nt{pointer-events:none}',
'.pl-zn{fill:transparent;stroke:transparent;stroke-width:2;stroke-dasharray:8 6;cursor:pointer;transition:fill .15s,stroke .15s}',
'.pl-picking .pl-zn{fill:rgba(200,16,46,.055);stroke:rgba(200,16,46,.32)}.pl-picking .pl-zn.mine{fill:transparent;stroke:rgba(23,19,15,.25)}',
'.pl-picking .pl-zn.over,.pl-zn.on{fill:rgba(200,16,46,.13);stroke:#C8102E}',
'.pl-nt{cursor:pointer}.pl-picking .pl-nt{pointer-events:none}.pl-ntbox{fill:transparent;stroke:transparent;stroke-width:1.5;stroke-dasharray:6 5}.pl-nt.on .pl-ntbox{stroke:#C8102E;fill:rgba(200,16,46,.06)}',
'@media(prefers-reduced-motion:reduce){.pl-pp{transition:none}}',
'.pl-panel{margin-top:12px;min-width:0}',
'@media(min-width:900px){.pl-grid{display:grid;grid-template-columns:minmax(0,460px) minmax(0,1fr);gap:22px;align-items:start}.pl-grid .pl-paper{margin:0}.pl-panel{margin-top:0}}',
'.pl-ph{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.pl-ph b{font-size:22px;font-weight:800;letter-spacing:-.01em}.pl-ph span{font-size:13.5px;color:var(--dim);font-weight:600}',
'.pl-hint{font-size:13.5px;color:var(--dim);font-weight:500;line-height:1.45;margin:6px 2px 0;text-align:left}.pl-hint.sm{font-size:12.5px;margin-top:8px}',
'.pl-lab{display:block;font:700 11.5px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin:14px 0 7px}.pl-lab.warn{color:var(--warn)}',
'.pl-chips{display:flex;flex-wrap:wrap;gap:7px}',
'.pl-chip{border:1.5px solid var(--txt);background:var(--card);color:var(--txt);border-radius:8px;min-height:44px;padding:4px 12px;font-family:inherit;font-size:13.3333px;font-weight:400;display:inline-flex;flex-direction:column;justify-content:center;align-items:flex-start;line-height:1.15;cursor:pointer}',
'.pl-chip small{font:600 10.5px var(--mono,ui-monospace,monospace);color:var(--faint);text-transform:uppercase;letter-spacing:.04em;margin-top:2px}',
'.pl-chip.on{background:var(--txt);color:var(--bg)}.pl-chip.wait{border-color:var(--warn);color:var(--warn);border-style:dashed}.pl-chip.wait small{color:var(--warn)}',
'.pl-btns{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}',
'.pl-btn{flex:1 1 auto;border:1.5px solid var(--txt);background:var(--card);color:var(--txt);border-radius:999px;min-height:46px;padding:0 14px;font-family:inherit;font-size:13.3333px;font-weight:400;cursor:pointer}',
'.pl-btn.k{background:var(--txt);color:var(--bg)}.pl-btn.sm{flex:none;min-width:76px}.pl-btn:disabled{opacity:.5;cursor:default}',
'.pl-btn.big{min-height:52px;font-size:15px;background:linear-gradient(90deg,#C8102E 20%,#E8532F 100%);border-color:transparent;color:#fff}',
'.pl-btn.big:disabled{background:var(--card);color:var(--good);border-color:var(--line);opacity:1}',
'.pl-add{display:flex;gap:8px}',
'.pl-in{width:100%;border:1.5px solid var(--txt);border-radius:8px;background:var(--card);color:var(--txt);padding:11px 12px;font-family:inherit;font-size:16px;font-weight:400;min-height:44px}',
'.pl-ta{margin-top:10px;resize:none;font-family:Caveat,cursive;font-size:24px;font-weight:700;color:#C8102E;line-height:1.15;background:#FFFDF8}',
'.pl-cnt{display:flex;align-items:center;gap:14px}.pl-cnt b{font:700 20px var(--mono,ui-monospace,monospace);min-width:20px;text-align:center}',
'.pl-rb{width:44px;height:44px;border-radius:50%;border:1.5px solid var(--txt);background:var(--card);color:var(--txt);font-size:20px;font-weight:700;cursor:pointer}',
'.pl-chip:focus-visible,.pl-btn:focus-visible,.pl-day:focus-visible,.pl-rb:focus-visible,.pl-in:focus-visible,.pl-tag:focus-visible{outline:2px solid var(--txt);outline-offset:2px}',
'.pl-hero{background:linear-gradient(160deg,#2A241E,#17130F 60%);color:#fff;border-radius:12px;padding:16px 18px 15px;margin-bottom:12px;text-align:left}',
'.pl-e{font:700 10.5px var(--mono,ui-monospace,monospace);letter-spacing:.12em;color:#C9C2B3}',
'.pl-big{font-size:26px;font-weight:800;letter-spacing:-.02em;margin-top:5px;line-height:1.12}.pl-big b{color:#F0643F;font-weight:800}',
'.pl-w{font-size:13.5px;color:#E4DED1;font-weight:600;margin-top:8px;line-height:1.4}',
'.pl-stamp{margin-top:10px;border:1.5px solid #F0643F;border-radius:6px;padding:7px 10px;font-size:13.5px;font-weight:700}',
'.pl-by{font:600 11px var(--mono,ui-monospace,monospace);color:#C9C2B3;margin-top:10px;letter-spacing:.04em}',
'.pl-who{font-size:13.5px;color:var(--dim);font-weight:600;margin:10px 2px 0;min-height:20px;text-align:left}',
'.pl-list{border:1.5px solid var(--line);border-radius:10px;margin-top:8px}.pl-li{display:flex;gap:12px;padding:11px 12px;border-bottom:1px solid var(--sep);font-size:14px}.pl-li:last-child{border-bottom:0}.pl-li b{flex:none;width:42%;font-weight:800}.pl-li em{font-style:normal;font-weight:800;color:var(--warn)}',
'.pl-tag{display:inline-flex;align-items:center;min-height:30px;margin:4px 0 0;border:1.5px solid var(--txt);border-radius:4px;background:transparent;color:var(--txt);font:700 11px var(--mono,ui-monospace,monospace);letter-spacing:.05em;text-transform:uppercase;padding:2px 8px;cursor:pointer;position:relative}',
'.pl-tag::after{content:"";position:absolute;inset:-9px -6px}',
'.pl-sheet{padding-bottom:6px}'
].join('\n');
(function () { var st = document.createElement('style'); st.id = 'pl-css'; st.textContent = CSS; document.head.appendChild(st); })();

/* ---------- small helpers ---------- */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000; return h + 1; }
function el(parent, tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.appendChild(e); return e; }
function byId(plan, id) { for (var i = 0; i < plan.people.length; i++) if (plan.people[i].id === id) return plan.people[i]; return null; }
function noteById(plan, id) { for (var i = 0; i < plan.notes.length; i++) if (plan.notes[i].id === id) return plan.notes[i]; return null; }
function stName(ids) { if (!ids || !ids.length) return ''; var a = ids.map(function (s) { return ST[s] ? ST[s].label : s; }); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]; }
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function dayShort(d) { var x = new Date(d + 'T12:00:00Z'); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getUTCDay()] + ' ' + x.getUTCDate(); }
function dayLong(d) { var x = new Date(d + 'T12:00:00Z'); return x.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }); }
function live() { return typeof LIVE !== 'undefined' && LIVE; }
function mayEdit() { return live() ? P.canPlan : atLeast('mgr'); }
function areaOf(v) { return v && v.areas && v.areas[AREA] ? v.areas[AREA] : null; }
function sentOf(date) { var s = P.plans[date] && P.plans[date].sent; return s && s.areas && s.areas[AREA] ? s : null; }
function sentBy(s) { return (s && ((s.w && s.w[AREA]) || s.by)) || 'a manager'; } // since v0.32 each area keeps its own sender and time
function sentAt(s) { var at = s && ((s.t && s.t[AREA]) || s.at); if (!at) return ''; var d = String(at).slice(0, 10), t = String(at).slice(11, 16); return d === today() ? t : dayShort(d) + ' · ' + t; }

/* short names for the drawing: the first name, or the one a manager typed before */
function nicks() { try { return JSON.parse(localStorage.getItem('cuadrilla-plnick') || '{}'); } catch (e) { return {}; } }
function nickSave(id, n) { try { var m = nicks(); m[id] = n; localStorage.setItem('cuadrilla-plnick', JSON.stringify(m)); } catch (e) {} }
function nickFor(id, all) {
  var m = nicks(); if (m[id]) return m[id];
  var f = cap(first(String(id).trim())).slice(0, 12);
  if (all.filter(function (x) { return cap(first(String(x).trim())).slice(0, 12) === f; }).length > 1) {
    var parts = String(id).trim().split(/\s+/); if (parts.length > 1) f = f.slice(0, 10) + ' ' + parts[parts.length - 1].charAt(0).toUpperCase();
  }
  return f;
}
function shiftsOf(date) { return (typeof WEEK !== 'undefined' && WEEK[date]) || P.days[date] || null; }
function rosterFor(date) {
  var ids = [];
  (shiftsOf(date) || []).forEach(function (s) { if (!s.open && s.emp && venueOf(s) === 'Kitchen' && ids.indexOf(s.emp) < 0) ids.push(s.emp); });
  return ids.map(function (id) { return { id: id, n: nickFor(id, ids) }; });
}
function onRota(id) { return rosterFor(P.date).some(function (r) { return r.id === id; }); }
/* the same plan, whatever the order: used to tell "sent" from "changed" */
function keyOf(a) {
  if (!a) return '';
  var pp = a.people.filter(function (p) { return p.st.length; }).map(function (p) { return [p.id, p.n, p.st.join('+'), p.ag ? (p.c || 1) : 0]; }).sort(function (x, y) { return x[0] < y[0] ? -1 : 1; });
  var nn = a.notes.filter(function (n) { return String(n.t).trim(); }).map(function (n) { return [n.t, n.to.slice().sort().join('+')]; }).sort();
  return JSON.stringify([pp, nn]);
}
function forSave(a) {
  return {
    people: a.people.filter(function (p) { return p.st.length; }).map(function (p) { var o = { id: p.id, n: p.n, st: p.st.slice() }; if (p.ag) { o.ag = 1; o.c = p.c || 1; } return o; }),
    notes: a.notes.filter(function (n) { return String(n.t).trim(); }).map(function (n) { return { id: n.id, t: n.t, to: n.to.slice() }; })
  };
}
function placed(a) { return a ? a.people.filter(function (p) { return p.st.length; }).length : 0; }

/* ---------- rough.js, only when a drawing is needed ---------- */
function need() {
  if (window.rough) return Promise.resolve();
  if (!roughP) roughP = new Promise(function (ok, no) {
    var s = document.createElement('script'); s.src = 'rough.js'; s.onload = function () { window.rough ? ok() : no(new Error('no rough')); };
    s.onerror = function () { roughP = null; no(new Error('offline')); }; document.head.appendChild(s);
  });
  return roughP;
}

/* ---------- where everyone stands ---------- */
function layout(plan) {
  var members = {}, slot = {}, pos = {};
  ORDER.forEach(function (s) { members[s] = []; });
  plan.people.forEach(function (p) { p.st.forEach(function (s) { if (members[s]) members[s].push({ p: p, w: p.ag ? (p.c || 1) : 1 }); }); });
  ORDER.forEach(function (s) {
    var d = ST[s], m = members[s], total = m.reduce(function (a, e) { return a + e.w; }, 0), k = 0;
    m.forEach(function (e, i) {
      var mid = k + (e.w - 1) / 2; k += e.w;
      var t = total === 1 ? 0.5 : mid / (total - 1), x, y;
      if (d.o === 'h') { x = d.a + (d.b - d.a) * t; y = d.y; }
      else if (d.c != null) { x = d.x; y = d.c + (mid - (total - 1) / 2) * 54; }
      else { x = d.x; y = d.a + (d.b - d.a) * t; }
      slot[e.p.id + '|' + s] = { x: x, y: y, i: i, total: total };
    });
  });
  plan.people.forEach(function (p) {
    var st = p.st.filter(function (s) { return ST[s]; }); if (!st.length) return;
    var x = 0, y = 0; st.forEach(function (s) { x += slot[p.id + '|' + s].x; y += slot[p.id + '|' + s].y; });
    var d = ST[st[0]], f = slot[p.id + '|' + st[0]];
    pos[p.id] = { x: x / st.length, y: y / st.length, o: d.o, nameAt: d.nameAt, st: st[0], i: f.i, crowd: f.total };
  });
  return pos;
}

/* ---------- the room and the equipment: drawn once ---------- */
function drawRoom(c) {
  var g = c.gStatic, rc = c.rc, seed = 7;
  function R(o) { var b = { roughness: 1.25, bowing: 1.2, stroke: INK, strokeWidth: 1.7, seed: ++seed }; for (var k in o) b[k] = o[k]; return b; }
  function add(n) { g.appendChild(n); }
  function caps(x, y, t, size, rot) { var a = { x: x, y: y, 'font-family': 'Patrick Hand, cursive', 'font-size': size, fill: INK, 'text-anchor': 'middle', 'letter-spacing': '2' }; if (rot) a.transform = 'rotate(' + rot + ' ' + x + ' ' + y + ')'; el(g, 'text', a, t); }
  add(rc.rectangle(14, 14, 572, 732, R({ strokeWidth: 2.2, roughness: 1.6 })));
  add(rc.rectangle(22, 22, 556, 716, R({ strokeWidth: 0.9, stroke: PENCIL, roughness: 1.8 })));
  /* KP */
  add(rc.rectangle(372, 40, 190, 68, R({ fill: '#fff', fillStyle: 'solid' })));
  add(rc.rectangle(384, 50, 74, 48, R({ strokeWidth: 1.1 })));
  add(rc.rectangle(466, 50, 50, 48, R({ strokeWidth: 1.1, fill: PENCIL, fillStyle: 'hachure', hachureGap: 7, fillWeight: 0.5 })));
  add(rc.circle(421, 74, 9, R({ strokeWidth: 1 }))); add(rc.line(421, 52, 421, 66, R({ strokeWidth: 1.4 })));
  caps(541, 82, 'KP', 22);
  /* pass */
  add(rc.rectangle(58, 160, 280, 54, R({ fill: '#fff', fillStyle: 'solid' })));
  [92, 300].forEach(function (x) { add(rc.circle(x, 187, 30, R({ strokeWidth: 1.1 }))); add(rc.circle(x, 187, 17, R({ strokeWidth: 0.7, stroke: PENCIL }))); });
  caps(198, 195, 'PASS', 24);
  /* cold */
  add(rc.rectangle(40, 320, 56, 350, R({ fill: '#fff', fillStyle: 'solid' })));
  for (var y = 332, i = 0; y < 650; y += 42, i++) add(rc.rectangle(49, y, 38, 30, R({ strokeWidth: 1, fill: i % 2 ? PENCIL : '#9DB7E8', fillStyle: 'hachure', hachureGap: 6, fillWeight: 0.5, hachureAngle: 40 })));
  caps(68, 702, 'COLD', 22);
  /* the line */
  add(rc.rectangle(498, 260, 66, 150, R({ fill: INK, fillStyle: 'hachure', hachureAngle: 0, hachureGap: 9, fillWeight: 0.7 })));
  add(rc.rectangle(498, 410, 66, 120, R({ fill: INK, fillStyle: 'hachure', hachureAngle: 0, hachureGap: 9, fillWeight: 0.7 })));
  add(rc.rectangle(498, 530, 66, 86, R({ fill: INK, fillStyle: 'cross-hatch', hachureGap: 10, fillWeight: 0.6 })));
  add(rc.rectangle(498, 616, 66, 78, R({ fill: '#fff', fillStyle: 'solid' })));
  add(rc.rectangle(506, 626, 22, 58, R({ strokeWidth: 1, fill: '#E7B24A', fillStyle: 'hachure', hachureGap: 5, fillWeight: 0.6 })));
  add(rc.rectangle(534, 626, 22, 58, R({ strokeWidth: 1, fill: '#E7B24A', fillStyle: 'hachure', hachureGap: 5, fillWeight: 0.6 })));
  [['GRILL 1', 335], ['GRILL 2', 470], ['CHARGRILL', 573], ['FRYER', 656]].forEach(function (s) { caps(476, s[1], s[0], 15, 90); });
  /* areas you can tap or drop on */
  ORDER.forEach(function (s) {
    var z = ST[s].zone;
    el(c.gZones, 'rect', { x: z[0], y: z[1], width: z[2], height: z[3], rx: 10, class: 'pl-zn', 'data-st': s });
  });
}

/* ---------- people ---------- */
function drawPerson(c, g, p, ps, o) {
  while (g.firstChild) g.removeChild(g.firstChild);
  var rc = c.rc, seed = hash(p.id), col = p.ag ? INK : (o.you ? RED : BLUE);
  function R(x) { var b = { roughness: 1.25, bowing: 1.2, stroke: INK, strokeWidth: 1.7, seed: ++seed }; for (var k in x) b[k] = x[k]; return b; }
  function hand(x, y, t, size, fill, anchor, w) { return el(g, 'text', { x: x, y: y, 'font-family': 'Caveat, cursive', 'font-weight': w || 700, 'font-size': size, fill: fill, 'text-anchor': anchor }, t); }
  var sh = ps.o === 'h' ? [50, 28] : [28, 50], cnt = p.ag ? (p.c || 1) : 1;
  el(g, 'circle', { cx: 0, cy: 0, r: 36 + (cnt - 1) * 26, fill: 'transparent' });
  for (var i = 0; i < cnt; i++) {
    var dx = ps.o === 'h' ? (i - (cnt - 1) / 2) * 56 : 0, dy = ps.o === 'h' ? 0 : (i - (cnt - 1) / 2) * 54;
    g.appendChild(rc.ellipse(dx, dy, sh[0], sh[1], R(p.ag ? { strokeWidth: 1.2, strokeLineDash: [5, 4], fill: '#fff', fillStyle: 'solid' } : { stroke: col, strokeWidth: 1.5, fill: col, fillStyle: 'hachure', hachureGap: 4.2, fillWeight: 0.9 })));
    g.appendChild(rc.circle(dx, dy, 27, R(p.ag ? { strokeWidth: 1.2, strokeLineDash: [5, 4], fill: '#fff', fillStyle: 'solid' } : { stroke: col, strokeWidth: 1.6, fill: o.you ? RED : '#fff', fillStyle: 'solid' })));
    if (!p.ag) el(g, 'text', { x: dx, y: dy + 6, 'font-family': 'Patrick Hand, cursive', 'font-size': 17, fill: o.you ? '#fff' : col, 'text-anchor': 'middle' }, p.n.charAt(0).toUpperCase());
  }
  var nm = p.n + (cnt > 1 ? ' ×' + cnt : ''), ink = o.you || o.sel ? RED : INK, long = nm.length > 9;
  var stag = ps.o === 'h' && (ps.crowd >= 4 || (ps.st === 'kp' && ps.crowd >= 3) || (long && ps.crowd >= 3)), size = long ? 23 : (stag ? 25 : 30);
  if (ps.nameAt === 'b') {
    var odd = stag && ps.i % 2 === 1, ny = odd ? (ps.st === 'passout' ? -24 : 68) : 44;
    hand(0, ny, nm, size, ink, 'middle');
    if (p.ag) hand(0, ny + 21, 'extra', 20, PENCIL, 'middle', 500);
  } else if (ps.nameAt === 'l') {
    hand(-(o.you ? 44 : 30), 9, nm, long ? 24 : 31, ink, 'end');
    if (p.ag) hand(-30, 30, 'extra', 20, PENCIL, 'end', 500);
  } else {
    hand(30, 9, nm, long ? 24 : 31, ink, 'start');
    if (p.ag) hand(30, 30, 'extra', 20, PENCIL, 'start', 500);
  }
  if (o.you) { g.appendChild(rc.circle(0, 0, 60, R({ stroke: RED, strokeWidth: 1.8, roughness: 2.2 }))); if (ps.o === 'h' && ps.st !== 'passout') hand(-40, 8, 'you', 30, RED, 'end'); else hand(-6, -42, 'you', 30, RED, 'middle'); }
  if (o.sel) g.appendChild(rc.circle(0, 0, 56 + (cnt - 1) * 50, R({ stroke: RED, strokeWidth: 1.8, roughness: 2.4, strokeLineDash: [9, 6] })));
}

/* ---------- the bookings in red, with arrows ---------- */
function drawNotes(c, plan, pos, o) {
  var g = c.gNotes, rc = c.rc; while (g.firstChild) g.removeChild(g.firstChild);
  var used = [];
  plan.notes.forEach(function (nt) {
    var lines = String(nt.t).split('\n').filter(function (t) { return t.trim(); }).slice(0, 3); if (!lines.length) return;
    var seed = hash(nt.id) + 300;
    function R(x) { var b = { roughness: 0.7, stroke: RED, strokeWidth: 1.6, seed: ++seed }; for (var k in x) b[k] = x[k]; return b; }
    var pts = [];
    nt.to.forEach(function (s) {
      if (!ST[s]) return;
      var here = plan.people.filter(function (p) { return p.st.indexOf(s) >= 0 && pos[p.id]; });
      if (here.length) here.forEach(function (p) { if (!pts.some(function (q) { return q.id === p.id; })) pts.push({ id: p.id, x: pos[p.id].x, y: pos[p.id].y, len: p.n.length, o: pos[p.id].o }); });
      else { var d = ST[s]; pts.push({ id: s, x: d.o === 'h' ? (d.a + d.b) / 2 : d.x, y: d.o === 'h' ? d.y : (d.c != null ? d.c : (d.a + d.b) / 2), len: 0, o: d.o, empty: true }); }
    });
    var ax = 300, ay = 400, anchor = 'middle', side = 'none';
    if (pts.length) {
      var mx = pts.reduce(function (a, p) { return a + p.x; }, 0) / pts.length, my = pts.reduce(function (a, p) { return a + p.y; }, 0) / pts.length;
      var top = pts.every(function (p) { return p.o === 'h'; });
      if (top) { side = 'top'; ax = Math.max(150, Math.min(450, mx)); ay = 372; }
      else if (mx > 300) { side = 'right'; anchor = 'end'; ay = my - 6 - (lines.length - 2) * 14; ax = pts.some(function (p) { return Math.abs(p.y - my) < 34; }) ? 306 : 392; }
      else { side = 'left'; anchor = 'start'; ay = my - 6 - (lines.length - 2) * 14; ax = pts.some(function (p) { return Math.abs(p.y - my) < 34; }) ? 262 : 184; }
    }
    var h = lines.length * 28;
    for (var t = 0; t < 6; t++) { if (!used.some(function (u) { return u.side === side && Math.abs(u.y - ay) < (u.h + h) / 2 + 6; })) break; ay += 34; }
    used.push({ side: side, y: ay, h: h });
    var w = Math.max.apply(null, lines.map(function (l) { return l.length; })) * 12.5;
    var ng = el(g, 'g', { class: 'pl-nt' + (o.selNote === nt.id ? ' on' : ''), 'data-note': nt.id });
    var bx = anchor === 'end' ? ax - w : (anchor === 'start' ? ax : ax - w / 2);
    el(ng, 'rect', { x: bx - 8, y: ay - 26, width: w + 16, height: h + 8, rx: 8, class: 'pl-ntbox' });
    lines.forEach(function (l, i) { el(ng, 'text', { x: ax, y: ay + i * 28, 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 29, fill: RED, 'text-anchor': anchor }, l); });
    var topY = ay - 24, botY = ay + (lines.length - 1) * 28 + 8, midY = (topY + botY) / 2;
    pts.forEach(function (p) {
      var a;
      if (side === 'right') {
        if (p.y < midY - 30) a = [ax + 6, topY + 10, p.x - 14, p.y + 27];
        else if (p.y > midY + 30) a = [ax + 6, botY - 6, p.x - 14, p.y - 25];
        else a = [ax + 8, midY, p.x - (p.empty ? 30 : 36 + p.len * 13), p.y + 2];
      } else if (side === 'left') {
        if (p.y < midY - 30) a = [ax - 8, topY + 8, p.x + 12, p.y + 32];
        else if (p.y > midY + 30) a = [ax - 8, botY - 4, p.x + 12, p.y - 32];
        else a = [ax - 8, midY, p.x + (p.empty ? 30 : 38 + p.len * 13), p.y + 2];
      } else a = [ax + (p.x < ax ? -24 : 24), topY - 2, p.x, p.y + (p.empty ? 30 : 56)];
      var mx2 = (a[0] + a[2]) / 2 + (a[3] < a[1] ? -4 : 4) * (a[2] > a[0] ? 1 : -1), my2 = (a[1] + a[3]) / 2;
      ng.appendChild(rc.curve([[a[0], a[1]], [mx2, my2], [a[2], a[3]]], R()));
      var q = Math.atan2(a[3] - my2, a[2] - mx2);
      [q + 2.55, q - 2.55].forEach(function (b) { ng.appendChild(rc.line(a[2], a[3], a[2] + 11 * Math.cos(b), a[3] + 11 * Math.sin(b), R({ roughness: 0.5 }))); });
    });
  });
}

/* ---------- one sketch ---------- */
function makeSketch(svg) {
  var c = { svg: svg, rc: rough.svg(svg), groups: {}, pos: {} };
  c.gStatic = el(svg, 'g', {}); c.gZones = el(svg, 'g', {}); c.gNotes = el(svg, 'g', {}); c.gPeople = el(svg, 'g', {});
  drawRoom(c); return c;
}
function renderSketch(c, plan, o) {
  var pos = layout(plan); c.pos = pos; c.plan = plan;
  plan.people.forEach(function (p) {
    var ps = pos[p.id], g = c.groups[p.id];
    if (!ps) { if (g) { g.remove(); delete c.groups[p.id]; } return; }
    if (!g) { g = c.groups[p.id] = el(c.gPeople, 'g', { class: 'pl-pp', tabindex: 0, role: 'button' }); g.setAttribute('data-p', p.id); }
    g.setAttribute('aria-label', p.n + ', ' + stName(p.st));
    g.style.transform = 'translate(' + ps.x + 'px,' + ps.y + 'px)';
    drawPerson(c, g, p, ps, { you: o.me === p.id, sel: o.sel === p.id });
    if (o.sel === p.id) c.gPeople.appendChild(g);
  });
  Object.keys(c.groups).forEach(function (id) { if (!byId(plan, id)) { c.groups[id].remove(); delete c.groups[id]; } });
  drawNotes(c, plan, pos, { selNote: o.selNote });
  c.svg.classList.toggle('pl-picking', !!o.sel);
  Array.prototype.forEach.call(c.gZones.children, function (z) { var s = z.getAttribute('data-st'); z.classList.toggle('mine', !!(o.sel && byId(plan, o.sel) && byId(plan, o.sel).st.indexOf(s) >= 0)); z.classList.toggle('on', o.selSt === s); });
}
/* the same plan as plain words: shown when the drawing cannot load, and read by screen readers */
function listHtml(a, me) {
  return '<div class="pl-list">' + ORDER.map(function (s) {
    var here = a.people.filter(function (p) { return p.st.indexOf(s) >= 0; }); if (!here.length) return '';
    return '<div class="pl-li"><b>' + esc(ST[s].label) + '</b><span>' + here.map(function (p) { return (me === p.id ? '<em>' : '') + esc(p.n + (p.ag && p.c > 1 ? ' ×' + p.c : '')) + (me === p.id ? ' (you)</em>' : ''); }).join(', ') + '</span></div>';
  }).join('') + '</div>';
}
/* a drawing nobody edits: the cook's card, a day opened from the schedule, a supervisor's view */
function roSketch(box, a, me) {
  box.innerHTML = '<div class="pl-paper"><svg viewBox="0 0 600 760" role="img" aria-label="The kitchen seen from above, with each person at their station"></svg></div><p class="pl-who" role="status">Tap anyone on the drawing to see where they are.</p>';
  var svg = box.querySelector('svg'), who = box.querySelector('.pl-who');
  need().then(function () {
    if (!svg.isConnected) return;
    var c = makeSketch(svg); svg.classList.add('pl-ro');
    renderSketch(c, a, { me: me || null });
    svg.addEventListener('click', function (e) {
      var g = e.target.closest('.pl-pp'); if (!g) return; var p = byId(a, g.getAttribute('data-p')); if (!p) return;
      who.textContent = p.id === me ? 'That is you, on ' + stName(p.st) + '.' : p.n + ' is on ' + stName(p.st) + (p.ag ? ' (not on the rota).' : '.');
    });
    svg.addEventListener('keydown', function (e) { var g = e.target.closest && e.target.closest('.pl-pp'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (svg.isConnected) renderSketch(c, a, { me: me || null }); });
  }).catch(function () { if (box.isConnected) box.innerHTML = listHtml(a, me); });
}

/* ---------- what a cook sees ---------- */
function meIn(a) { if (!a) return null; for (var i = 0; i < a.people.length; i++) { var p = a.people[i]; if (!p.ag && p.st.length && isMe(p.id)) return p; } return null; }
function cardHtml(a, me, date, sent, draft) {
  var when = (date === today() ? 'Today' : dayLong(date)).toUpperCase() + ' · KITCHEN', h = '<div class="pl-hero"><div class="pl-e">' + esc(when) + '</div>';
  if (me) {
    var same = a.people.filter(function (p) { return p !== me && p.st.some(function (s) { return me.st.indexOf(s) >= 0; }); });
    var notes = a.notes.filter(function (n) { return String(n.t).trim() && n.to.some(function (s) { return me.st.indexOf(s) >= 0; }); });
    h += '<div class="pl-big">You are on <b>' + esc(stName(me.st)) + '</b></div>';
    if (same.length) h += '<div class="pl-w">With you: ' + esc(same.map(function (p) { return p.n + (p.ag && p.c > 1 ? ' ×' + p.c : ''); }).join(', ')) + '.</div>';
    h += notes.map(function (n) { return '<div class="pl-stamp">' + esc(String(n.t).replace(/\n+/g, ', ')) + '</div>'; }).join('');
  } else h += '<div class="pl-big">The kitchen plan</div>';
  h += '<div class="pl-by">' + (draft ? 'Not sent yet. This is how it will look.' : 'Set by ' + esc(first(sentBy(sent))) + ' · ' + esc(sentAt(sent))) + '</div></div><div class="pl-sk"></div>';
  return h;
}
function nextMine() {
  var t = today(), best = null;
  Object.keys(P.plans).sort().forEach(function (d) { if (best || d < t) return; var s = sentOf(d), m = s && meIn(s.areas[AREA]); if (m) best = { date: d, sent: s, me: m }; });
  return best;
}
function paintHome() {
  var h2 = document.getElementById('eh-plan-h'), box = document.getElementById('eh-plan'); if (!h2 || !box) return;
  var x = isEmp() ? nextMine() : null;
  h2.hidden = box.hidden = !x;
  if (!x) { box.innerHTML = ''; box._k = ''; return; }
  var k = x.date + '|' + keyOf(x.sent.areas[AREA]) + '|' + x.sent.at;
  if (box._k === k && box.firstChild) return; // nothing new: leave the drawing alone
  box._k = k;
  h2.textContent = x.date === today() ? 'Your station today' : 'Your station on ' + dayShort(x.date);
  box.innerHTML = cardHtml(x.sent.areas[AREA], x.me, x.date, x.sent);
  roSketch(box.querySelector('.pl-sk'), x.sent.areas[AREA], x.me.id);
}
function openDay(date) {
  var s = sentOf(date); if (!s) { toast('No kitchen plan sent for ' + dayShort(date) + ' yet'); return; }
  var a = s.areas[AREA], me = meIn(a);
  openSheet('Kitchen plan · ' + dayShort(date), '<div class="pl-sheet">' + cardHtml(a, me, date, s) + '</div>');
  roSketch(document.querySelector('#xm-body .pl-sk'), a, me && me.id);
}
function previewAs(id) {
  var a = clone(forSave(P.work)), me = byId(a, id); if (!me) return;
  var s = P.full[P.date] && P.full[P.date].sent, same = s && keyOf(areaOf(s)) === keyOf(P.work);
  openSheet('What ' + me.n + ' sees', '<div class="pl-sheet">' + cardHtml(a, me, P.date, s || {}, !same) + '</div>');
  roSketch(document.querySelector('#xm-body .pl-sk'), a, me.id);
}

/* ---------- the editor: reading and saving ---------- */
function demoView(date) { return P.demo[date] || { date: date, canEdit: true, sent: null, areas: null, prev: null }; }
function ensureDay(date) {
  if (shiftsOf(date)) return Promise.resolve();
  if (!live()) { P.days[date] = []; return Promise.resolve(); }
  return api({ fn: 'day', date: date }).then(function (l) { P.days[date] = l || []; });
}
function build() {
  var v = P.full[P.date] || {}, base = areaOf(v) || areaOf(v.sent), w = base ? clone(base) : { people: [], notes: [] };
  rosterFor(P.date).forEach(function (r) { if (!byId(w, r.id)) w.people.push({ id: r.id, n: r.n, st: [] }); });
  P.work = w; P.sel = null; P.hist = []; P.dirty = false;
}
function load(date) {
  var tk = ++P.token;
  flush();
  P.date = date; P.work = null; P.sel = null; P.hist = []; P.err = ''; P.loading = true; draw();
  var view = live() ? api({ fn: 'plan', date: date }) : Promise.resolve(clone(demoView(date)));
  Promise.all([ensureDay(date), view]).then(function (r) {
    if (tk !== P.token) return;
    P.full[date] = r[1]; if (r[1].sent) P.plans[date] = { sent: r[1].sent };
    P.loading = false; build(); draw();
  }).catch(function (e) { if (tk !== P.token) return; P.loading = false; P.err = "Couldn't read the plan: " + (e && e.message || 'no connection'); draw(); });
}
function send1(body) {
  if (live()) return apiPost(body);
  var v = clone(demoView(body.date)); v.areas = v.areas || {}; v.areas[body.area] = clone(body.plan); v.upd = new Date().toISOString(); v.by = myName() || 'You';
  if (body.send) v.sent = { areas: clone(v.areas), at: today() + 'T' + new Date().toTimeString().slice(0, 5), by: v.by };
  P.demo[body.date] = v; return Promise.resolve(Object.assign({ pushed: 0 }, clone(v)));
}
function save(send) {
  clearTimeout(P.saveT); P.saveT = 0;
  if (!P.work || !P.edit) return Promise.resolve();
  var date = P.date, body = { fn: 'plansave', date: date, area: AREA, plan: forSave(P.work), send: !!send };
  P.dirty = false;
  P.chain = (P.chain || Promise.resolve()).then(function () { return send1(body); }).then(function (v) {
    var f = P.full[date] || (P.full[date] = {}); f.areas = v.areas; f.sent = v.sent; f.upd = v.upd; f.by = v.by; f.prev = null;
    if (v.sent) P.plans[date] = { sent: v.sent };
    P.unsaved = false; if (P.date === date) drawStatus();
    return v;
  }, function (e) { P.unsaved = true; if (P.date === date) drawStatus(); throw e; });
  var out = P.chain; P.chain = P.chain.catch(function () {}); return out;
}
function flush() { if (P.saveT || P.dirty) save(false).catch(function () {}); }
function touch() { P.dirty = true; clearTimeout(P.saveT); P.saveT = setTimeout(function () { save(false).catch(function (e) { toast('Plan not saved: ' + e.message); }); }, 1500); draw(); }
function hist() { P.hist.push(JSON.stringify(P.work)); if (P.hist.length > 40) P.hist.shift(); }

/* ---------- the editor: changing the plan ---------- */
function moveTo(id, st) { var p = byId(P.work, id); if (!p) return; if (p.st.length === 1 && p.st[0] === st) { P.sel = null; return draw(); } hist(); p.st = [st]; var i = P.work.people.indexOf(p); P.work.people.splice(i, 1); P.work.people.push(p); P.sel = null; toast(p.n + ' moved to ' + ST[st].label); touch(); }
function swap(a, b) { var p = byId(P.work, a), q = byId(P.work, b); if (!p || !q) return; hist(); var t = p.st; p.st = q.st; q.st = t; var i = P.work.people.indexOf(p), j = P.work.people.indexOf(q); P.work.people[i] = q; P.work.people[j] = p; P.sel = null; toast(p.n + ' and ' + q.n + ' swapped'); touch(); }
function toggleSt(id, st) { var p = byId(P.work, id); if (!p) return; if (p.st.indexOf(st) < 0 && p.st.length >= 3) return toast('Three stations at most per person'); hist(); var i = p.st.indexOf(st); if (i >= 0) p.st.splice(i, 1); else p.st.push(st); p.st.sort(function (x, y) { return ORDER.indexOf(x) - ORDER.indexOf(y); }); touch(); }
function takeOff(id) { var p = byId(P.work, id); if (!p) return; hist(); if (p.ag || !onRota(id)) { P.work.people.splice(P.work.people.indexOf(p), 1); toast(p.n + ' removed'); } else { p.st = []; toast(p.n + ' is off the plan, waiting below'); } P.sel = null; touch(); }
function undo() { if (!P.hist.length) return; P.work = JSON.parse(P.hist.pop()); P.sel = null; toast('Undone'); touch(); }
function usePrev() {
  var pv = P.full[P.date] && P.full[P.date].prev, a = pv && pv.areas && pv.areas[AREA]; if (!a) return;
  hist(); var n = 0;
  a.people.forEach(function (q) {
    if (q.ag) { if (!byId(P.work, q.id)) P.work.people.push(clone(q)); return; }
    var p = byId(P.work, q.id); if (p) { p.st = q.st.filter(function (s) { return ST[s]; }); p.n = q.n; n++; }
  });
  toast(n ? n + ' people placed as on ' + dayShort(pv.date) : 'Nobody from that plan is on this day'); touch();
}
function doSend() {
  var btn = P.host.querySelector('[data-act="send"]'), fx = btn && window.MO ? MO.work(btn, 'Sending…') : null; if (btn && !fx) { btn.disabled = true; btn.textContent = 'Sending…'; }
  save(true).then(function (v) {
    var n = placed(areaOf(v.sent));
    toast('Sent · ' + n + (n === 1 ? ' sees' : ' see') + ' their station' + (v.pushed ? ', ' + v.pushed + ' notified' : ''));
    draw(); paintHome(); if (window.MO) MO.ok(P.host.querySelector('[data-act="send"]'));
  }).catch(function (e) { toast('Plan not sent: ' + e.message); draw(); });
}

/* ---------- the editor: drawing it ---------- */
function status() {
  if (P.loading) return ['READING…', 'off'];
  if (P.err) return ['NOT READ', 'bad'];
  var f = P.full[P.date] || {}, s = f.sent && areaOf(f.sent) ? f.sent : null;
  if (!P.edit) return s ? ['SENT ' + sentAt(s), ''] : ['NOT SENT YET', 'off'];
  if (P.unsaved) return ['NOT SAVED', 'bad'];
  if (!s) return placed(P.work) ? ['DRAFT · NOT SENT', 'bad'] : ['NOT SET', 'off'];
  return keyOf(areaOf(s)) === keyOf(P.work) ? ['SENT ' + sentAt(s), ''] : ['CHANGED · NOT SENT', 'bad'];
}
function drawStatus() { var e = P.host && P.host.querySelector('.pl-st'); if (!e) return; var s = status(); e.textContent = s[0]; e.className = 'pl-st ' + s[1]; }
function chip(label, attrs, cls, sub) { return '<button type="button" class="pl-chip ' + (cls || '') + '" ' + attrs + '>' + esc(label) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; }
function panelHtml() {
  var h = '', sel = P.sel, w = P.work, f = P.full[P.date] || {}, s = f.sent && areaOf(f.sent) ? f.sent : null;
  if (P.loading) return '<p class="pl-hint">Reading the plan…</p>';
  if (P.err) return '<p class="pl-hint">' + esc(P.err) + '</p><div class="pl-btns"><button type="button" class="pl-btn" data-act="retry">Try again</button></div>';
  if (!P.edit) return '<p class="pl-hint">' + (s ? 'Set by ' + esc(first(sentBy(s))) + '. Tap a person on the drawing to see their station.' : 'No kitchen plan has been sent for ' + esc(dayShort(P.date)) + ' yet.') + '</p>';
  if (sel && sel.t === 'p' && byId(w, sel.id)) {
    var p = byId(w, sel.id);
    h += '<div class="pl-ph"><b>' + esc(p.n) + '</b><span>' + (p.st.length ? esc(stName(p.st)) : 'not placed yet') + (p.ag ? ' · not on the rota' : '') + '</span></div>';
    h += '<p class="pl-hint">Tap a station on the drawing to move ' + esc(p.n) + ' there, or tap another person to swap. You can also drag.</p>';
    h += '<div class="pl-lab">Stations (tap to add a second one)</div><div class="pl-chips">' + ORDER.map(function (x) { return chip(ST[x].label, 'data-act="tog" data-st="' + x + '" aria-pressed="' + (p.st.indexOf(x) >= 0) + '"', p.st.indexOf(x) >= 0 ? 'on' : ''); }).join('') + '</div>';
    if (p.ag) h += '<div class="pl-lab">How many</div><div class="pl-cnt"><button type="button" class="pl-rb" data-act="cnt" data-d="-1" aria-label="One less">−</button><b>' + (p.c || 1) + '</b><button type="button" class="pl-rb" data-act="cnt" data-d="1" aria-label="One more">+</button></div>';
    h += '<label class="pl-lab" for="pl-fname">Name on the drawing</label><input id="pl-fname" class="pl-in" type="text" autocomplete="off" maxlength="14" value="' + esc(p.n) + '">';
    h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="off">Take off the plan</button>' + (p.st.length && !p.ag ? '<button type="button" class="pl-btn" data-act="see">See ' + esc(p.n) + "'s phone</button>" : '') + '<button type="button" class="pl-btn k" data-act="done">Done</button></div>';
  } else if (sel && sel.t === 's') {
    var st = sel.id, here = w.people.filter(function (p) { return p.st.indexOf(st) >= 0; }), others = w.people.filter(function (p) { return p.st.indexOf(st) < 0; });
    h += '<div class="pl-ph"><b>' + esc(ST[st].label) + '</b><span>' + (here.length ? 'who is on it' : 'nobody on it yet') + '</span></div>';
    if (here.length) h += '<div class="pl-lab">On it</div><div class="pl-chips">' + here.map(function (p) { return chip(p.n + (p.ag && p.c > 1 ? ' ×' + p.c : ''), 'data-act="pick" data-p="' + esc(p.id) + '"', 'on'); }).join('') + '</div>';
    if (others.length) h += '<div class="pl-lab">Move here</div><div class="pl-chips">' + others.map(function (p) { return chip(p.n, 'data-act="here" data-p="' + esc(p.id) + '"', '', p.st.length ? stName(p.st) : 'not placed'); }).join('') + '</div>';
    h += '<label class="pl-lab" for="pl-fextra">Someone not on the rota</label><div class="pl-add"><input id="pl-fextra" class="pl-in" type="text" autocomplete="off" placeholder="Name, for example an agency KP" maxlength="14"><button type="button" class="pl-btn k sm" data-act="extra">Add</button></div>';
    h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="noteHere">Add a booking note</button><button type="button" class="pl-btn k" data-act="done">Done</button></div>';
  } else if (sel && sel.t === 'n' && noteById(w, sel.id)) {
    var nt = noteById(w, sel.id);
    h += '<div class="pl-ph"><b>Booking note</b><span>written in red on the drawing</span></div>';
    h += '<textarea id="pl-fnote" class="pl-in pl-ta" rows="2" maxlength="60" aria-label="Booking note" placeholder="For example: 50 ppl, Cantina 7pm">' + esc(nt.t) + '</textarea>';
    h += '<div class="pl-lab">Points to</div><div class="pl-chips">' + ORDER.map(function (x) { return chip(ST[x].label, 'data-act="nto" data-st="' + x + '" aria-pressed="' + (nt.to.indexOf(x) >= 0) + '"', nt.to.indexOf(x) >= 0 ? 'on' : ''); }).join('') + '</div>';
    h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="ndel">Delete note</button><button type="button" class="pl-btn k" data-act="done">Done</button></div>';
  } else {
    var tray = w.people.filter(function (p) { return !p.st.length; }), gone = w.people.filter(function (p) { return p.st.length && !p.ag && !onRota(p.id); }), pl = placed(w), pv = f.prev && f.prev.areas && f.prev.areas[AREA];
    if (!w.people.length) return '<p class="pl-hint">Nobody from the kitchen is on the rota for ' + esc(dayLong(P.date)) + ', so there is no plan to set.</p>';
    if (pv && !pl) h += '<div class="pl-btns" style="margin-top:0"><button type="button" class="pl-btn" data-act="prev">Start from the plan of ' + esc(dayShort(f.prev.date)) + '</button></div>';
    if (tray.length) h += '<div class="pl-lab warn">Not placed yet: tap a name, then a station</div><div class="pl-chips">' + tray.map(function (p) { return chip(p.n, 'data-act="pick" data-p="' + esc(p.id) + '"', 'wait'); }).join('') + '</div>';
    else h += '<p class="pl-hint">Tap a person to move or swap them. Tap a station to see who is on it or add someone. Tap a red note to change it.</p>';
    if (gone.length) h += '<div class="pl-lab warn">On the plan but no longer on the rota this day</div><div class="pl-chips">' + gone.map(function (p) { return chip(p.n, 'data-act="pick" data-p="' + esc(p.id) + '"', 'wait', stName(p.st)); }).join('') + '</div>';
    h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="note">Add a booking note</button><button type="button" class="pl-btn" data-act="undo"' + (P.hist.length ? '' : ' disabled') + '>Undo</button></div>';
    var same = s && keyOf(areaOf(s)) === keyOf(w);
    h += '<div class="pl-btns"><button type="button" class="pl-btn k big" data-act="send"' + (same || !pl ? ' disabled' : '') + '>' + (same ? 'Sent to the kitchen · ' + esc(sentAt(s)) : (!pl ? 'Place people first' : (s ? 'Send the change to the kitchen' : 'Send to the kitchen'))) + '</button></div>';
    if (!same && pl) h += '<p class="pl-hint sm">' + (tray.length ? esc(tray.map(function (p) { return p.n; }).join(', ')) + (tray.length === 1 ? ' has' : ' have') + ' no station yet. ' : '') + 'Nobody in the kitchen sees this until you send it.</p>';
  }
  return h;
}
function daysHtml() {
  var t = today(), h = '';
  for (var i = 0; i < 7; i++) {
    var d = addDays(t, i), s = sentOf(d), dr = P.full[d] && areaOf(P.full[d]);
    h += '<button type="button" class="pl-day" data-pld="' + d + '" aria-pressed="' + (d === P.date) + '" aria-label="' + esc(dayLong(d)) + (s ? ', plan sent' : '') + '"><span>' + (i ? esc(dayShort(d)) : 'Today') + '</span><i class="' + (s ? 's' : (dr && placed(dr) ? 'd' : '')) + '"></i></button>';
  }
  return h;
}
function draw() {
  var host = P.host; if (!host) return;
  host.querySelector('.pl-days').innerHTML = daysHtml();
  host.querySelector('.pl-ttl').textContent = P.date === today() ? "Today's kitchen" : 'Kitchen · ' + dayLong(P.date);
  drawStatus();
  var panel = host.querySelector('.pl-panel'), keep = document.activeElement && panel.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) ? document.activeElement.id : '';
  if (!keep) panel.innerHTML = panelHtml();
  var paper = host.querySelector('.pl-paper'), a = P.work, empty = !P.loading && !P.err && a && !a.people.length && !a.notes.length;
  paper.hidden = !!(P.err || empty) || (!P.edit && !P.loading && !(a && placed(a)));
  if (!a || paper.hidden) return;
  need().then(function () {
    if (P.host !== host || P.work !== a) return;
    if (!P.ctx || P.ctx.svg !== host.querySelector('svg')) { P.ctx = makeSketch(host.querySelector('svg')); wire(P.ctx); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (P.host === host && P.work) draw(); }); }
    var sel = P.sel;
    renderSketch(P.ctx, a, { sel: sel && sel.t === 'p' ? sel.id : null, selNote: sel && sel.t === 'n' ? sel.id : null, selSt: sel && sel.t === 's' ? sel.id : null });
    P.ctx.svg.classList.toggle('pl-ro', !P.edit);
    var fb = host.querySelector('.pl-fb'); if (fb) fb.remove();
  }).catch(function () {
    if (P.host !== host) return; paper.hidden = true;
    var fb = host.querySelector('.pl-fb'); if (!fb) { fb = document.createElement('div'); fb.className = 'pl-fb'; paper.parentNode.insertBefore(fb, paper); }
    fb.innerHTML = '<p class="pl-hint">The drawing could not load, so here is the plan as a list.</p>' + listHtml(a);
  });
}
function onPanel(e) {
  var b = e.target.closest('[data-act]'); if (!b) return; var a = b.getAttribute('data-act'), sel = P.sel, w = P.work, p, id;
  if (a === 'retry') return load(P.date);
  if (!w) return;
  var act = document.activeElement; // a phone keeps the typing field focused when a button is tapped: let it go, so the panel can be drawn again
  if (act && act !== b && /^(INPUT|TEXTAREA)$/.test(act.tagName) && a !== 'extra') act.blur();
  if (a === 'done') { P.sel = null; draw(); }
  else if (a === 'tog') { p = byId(w, sel.id); if (p.st.length === 1 && p.st[0] === b.getAttribute('data-st')) return toast('One station at least, or take them off'); toggleSt(sel.id, b.getAttribute('data-st')); }
  else if (a === 'cnt') { p = byId(w, sel.id); var n = Math.max(1, Math.min(6, (p.c || 1) + (+b.getAttribute('data-d')))); if (n !== p.c) { hist(); p.c = n; touch(); } }
  else if (a === 'off') takeOff(sel.id);
  else if (a === 'see') previewAs(sel.id);
  else if (a === 'pick') { P.sel = { t: 'p', id: b.getAttribute('data-p') }; draw(); }
  else if (a === 'here') { var st = sel.id; moveTo(b.getAttribute('data-p'), st); P.sel = { t: 's', id: st }; draw(); }
  else if (a === 'extra') { var f = document.getElementById('pl-fextra'), v = f.value.trim(); if (!v) { f.focus(); return; } hist(); w.people.push({ id: 'x' + (++uid) + Date.now() % 100000, n: v, ag: 1, c: 1, st: [sel.id] }); f.value = ''; f.blur(); toast(v + ' added to ' + ST[sel.id].label); touch(); }
  else if (a === 'note' || a === 'noteHere') { if (w.notes.length >= 8) return toast('Eight notes is the most on one plan'); hist(); id = 'n' + (++uid) + Date.now() % 100000; w.notes.push({ id: id, t: '', to: a === 'noteHere' ? [sel.id] : [] }); P.sel = { t: 'n', id: id }; draw(); var ta = document.getElementById('pl-fnote'); if (ta) ta.focus(); }
  else if (a === 'nto') { var nt = noteById(w, sel.id), s = b.getAttribute('data-st'), i = nt.to.indexOf(s); hist(); if (i >= 0) nt.to.splice(i, 1); else nt.to.push(s); touch(); }
  else if (a === 'ndel') { hist(); w.notes.splice(w.notes.indexOf(noteById(w, sel.id)), 1); P.sel = null; toast('Note deleted'); touch(); }
  else if (a === 'undo') undo();
  else if (a === 'prev') usePrev();
  else if (a === 'send') doSend();
}
function onPanelInput(e) {
  var t = e.target, sel = P.sel; if (!sel || !P.work) return;
  if (t.id === 'pl-fnote' && sel.t === 'n') { var nt = noteById(P.work, sel.id); if (!nt) return; nt.t = t.value.replace(/\r/g, ''); touch(); }
  else if (t.id === 'pl-fname' && sel.t === 'p') { var p = byId(P.work, sel.id), v = t.value.trim(); if (!p || !v) return; p.n = v; if (!p.ag) nickSave(p.id, v); touch(); }
}

/* ---------- tapping and dragging on the drawing ---------- */
function svgPt(svg, ev) { var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
function zoneAt(x, y) { for (var i = 0; i < ORDER.length; i++) { var z = ST[ORDER[i]].zone; if (x >= z[0] && x <= z[0] + z[2] && y >= z[1] && y <= z[1] + z[3]) return ORDER[i]; } return null; }
function personAt(c, x, y, not) { var best = null, bd = 44; for (var id in c.pos) { if (id === not) continue; var d = Math.hypot(c.pos[id].x - x, c.pos[id].y - y); if (d < bd) { bd = d; best = id; } } return best; }
function tapPerson(id) {
  if (!P.edit) { var q = byId(P.work, id), who = P.host.querySelector('.pl-panel'); if (q) who.innerHTML = '<p class="pl-hint" role="status">' + esc(q.n + ' is on ' + stName(q.st) + (q.ag ? ' (not on the rota).' : '.')) + '</p>'; return; }
  if (P.sel && P.sel.t === 'p' && P.sel.id !== id && byId(P.work, P.sel.id) && byId(P.work, P.sel.id).st.length) return swap(P.sel.id, id);
  P.sel = P.sel && P.sel.t === 'p' && P.sel.id === id ? null : { t: 'p', id: id }; draw();
}
function wire(c) {
  var svg = c.svg, drag = null;
  svg.addEventListener('pointerdown', function (e) {
    var g = e.target.closest('.pl-pp'); if (!g) return;
    drag = { id: g.getAttribute('data-p'), g: g, x: e.clientX, y: e.clientY, moved: false, pid: e.pointerId };
    if (P.edit) { try { g.setPointerCapture(e.pointerId); } catch (x) {} }
  });
  svg.addEventListener('pointermove', function (e) {
    if (!drag || !P.edit || e.pointerId !== drag.pid) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
    if (!drag.moved) { drag.moved = true; drag.g.classList.add('drag'); svg.classList.add('pl-picking'); c.gPeople.appendChild(drag.g); }
    var p = svgPt(svg, e); drag.g.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    var z = zoneAt(p.x, p.y); Array.prototype.forEach.call(c.gZones.children, function (r) { r.classList.toggle('over', r.getAttribute('data-st') === z); });
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.pid) return; var d = drag; drag = null; d.g.classList.remove('drag');
    Array.prototype.forEach.call(c.gZones.children, function (r) { r.classList.remove('over'); });
    if (!d.moved) return tapPerson(d.id);
    var p = svgPt(svg, e), other = personAt(c, p.x, p.y, d.id), z = zoneAt(p.x, p.y);
    if (other && byId(P.work, d.id).st.length) swap(d.id, other); else if (z) moveTo(d.id, z); else draw();
  }
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', function (e) { if (drag && e.pointerId === drag.pid) { drag.g.classList.remove('drag'); drag = null; draw(); } });
  svg.addEventListener('keydown', function (e) { var g = e.target.closest && e.target.closest('.pl-pp'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapPerson(g.getAttribute('data-p')); } });
  svg.addEventListener('click', function (e) {
    if (!P.edit || !P.work || e.target.closest('.pl-pp')) return;
    var n = e.target.closest('.pl-nt'); if (n) { P.sel = { t: 'n', id: n.getAttribute('data-note') }; return draw(); }
    var z = e.target.closest('.pl-zn');
    if (z) { var st = z.getAttribute('data-st'); if (P.sel && P.sel.t === 'p') return moveTo(P.sel.id, st); P.sel = P.sel && P.sel.t === 's' && P.sel.id === st ? null : { t: 's', id: st }; return draw(); }
    if (P.sel) { P.sel = null; draw(); }
  });
}

/* ---------- putting the editor on a page ---------- */
function mount(host, edit) {
  if (P.host === host && P.edit === edit && host.firstChild) {
    // the page was painted again (a fresh read of the rota): keep what the person is doing
    if (!P.loading && P.work && !P.sel && !P.dirty && !P.saveT && !P.hist.length) build();
    return draw();
  }
  P.host = host; P.edit = edit; P.ctx = null;
  host.innerHTML = '<div class="pl-days" role="group" aria-label="Which day"></div><div class="pl-bar"><b class="pl-ttl"></b><span class="pl-st" role="status"></span></div>' +
    '<div class="pl-grid"><div class="pl-paper"><svg viewBox="0 0 600 760" role="group" aria-label="The kitchen seen from above, with each person at their station"></svg></div><div class="pl-panel"></div></div>';
  if (!host._plWired) {
    host._plWired = true;
    host.addEventListener('click', function (e) { var d = e.target.closest('[data-pld]'); if (d) { if (d.getAttribute('data-pld') !== P.date) load(d.getAttribute('data-pld')); return; } if (e.target.closest('.pl-panel')) onPanel(e); });
    host.addEventListener('input', onPanelInput);
  }
  load(P.date && P.date >= today() ? P.date : today());
}
function unmount(host) { if (P.host === host) { flush(); P.host = null; P.ctx = null; } host.innerHTML = ''; }
function paint() {
  var h2 = document.getElementById('plan-h'), f = document.getElementById('f-plan'), card = document.getElementById('pl-card');
  var eh2 = document.getElementById('eh-planset-h'), ecard = document.getElementById('eh-planset');
  if (!h2 || !card || !ecard) return;
  var emp = isEmp(), edit = mayEdit(), off = live() && !P.has;
  h2.hidden = f.hidden = emp || off;                 // managers and supervisors: on Today
  eh2.hidden = ecard.hidden = !(emp && edit) || off; // a named planner (the head chef): on their Home
  if (off) { if (card.firstChild) unmount(card); if (ecard.firstChild) unmount(ecard); }
  else if (emp) { if (card.firstChild) unmount(card); if (edit) mount(ecard, true); else if (ecard.firstChild) unmount(ecard); }
  else { if (ecard.firstChild) unmount(ecard); mount(card, edit); }
  paintHome();
}

/* ---------- the app talks to the plan through these ---------- */
window.PLAN = {
  /* what came with the week: the sent plans, and whether this person may set one */
  setWeek: function (p) { if (!p) return; if (p.plans) { P.has = true; for (var d in p.plans) P.plans[d] = p.plans[d]; } if (p.canPlan !== undefined) P.canPlan = !!p.canPlan; },
  paint: function () { try { paint(); } catch (e) { if (window.console) console.warn('plan', e); } },
  /* the station next to a shift on someone's own schedule */
  tag: function (date) { try { var s = sentOf(date), m = s && meIn(s.areas[AREA]); return m ? '<button type="button" class="pl-tag" data-plday="' + esc(date) + '" aria-label="Your station: ' + esc(stName(m.st)) + '. Open the kitchen plan">' + esc(stName(m.st)) + '</button>' : ''; } catch (e) { return ''; } },
  openDay: openDay,
  _: P, ST: ST
};
document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.pl-tag'); if (!t) return; e.stopPropagation(); e.preventDefault(); openDay(t.getAttribute('data-plday')); }, true);
window.addEventListener('pagehide', function () { flush(); });
})();
