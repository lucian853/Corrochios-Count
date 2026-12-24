/* La Cuadrilla · front of house (v0.32)
   1. The floor plan: a manager puts each person on a section (1 to 5), floating, host, the bar, Cantina or Cinco,
      and sends it; each person then sees their own section, today and on the days ahead.
   2. The briefing sheet: a supervisor or manager fills in the pre-shift sheet, the team reads it in the app,
      and anyone can download it as a PDF in the approved layout (briefpdf.js, loaded only when needed).
   Both are La Cuadrilla's own data: Deputy is never written.
   This file reads the app's own helpers (api, apiPost, WEEK, LIVE, today, isMe, venueOf, kindOf …) when called,
   and the look of the kitchen plan (the pl- styles of plan.js). */
(function () {
'use strict';
var AREA = 'floor';
var ST = {
  mgr: { label: 'Manager', col: 'var(--txt)' }, host: { label: 'Host', col: '#EA4335' },
  /* the five Cocina sections and their tables, as the manager gave them on 21 Dec 2026 (table names as in SevenRooms) */
  s1: { label: 'Section 1', hint: '39\u201342, R6\u201310, 3', tables: '39 to 42, R6 to R10 and table 3', col: '#3B5FBF' },
  s2: { label: 'Section 2', hint: '1, 2, 31\u201338', tables: 'tables 1 and 2, and 31 to 38', col: '#2E7D4F' },
  s3: { label: 'Section 3', hint: 'Outside, P1\u201310', where: 'outside', tables: 'P1 to P5 on the terrace and P6 to P10 on the sidewalk', col: '#B07A00' },
  s4: { label: 'Section 4', hint: '20, 21, 27\u201330, R1\u20135', tables: '20, 21, 27 to 30 and R1 to R5', col: '#7B4BB3' },
  s5: { label: 'Section 5', hint: '22\u201326, the 60s', tables: '22 to 26 and the 60s', col: '#0F7C86' },
  float: { label: 'Floating', col: '#7FA7EE' }, bar: { label: 'Bar', hint: 'Cocina', col: '#7FA7EE' },
  cantina: { label: 'Cantina', col: '#E8C400' }, cinco: { label: 'Cinco', col: '#5FAE55' }
};
var ORDER = ['mgr', 'host', 's1', 's2', 's3', 's4', 's5', 'float', 'bar', 'cantina', 'cinco'];
/* the staff column of the sheet, in the order of the approved layout */
var SHEET = [['s1', '1'], ['s2', '2'], ['s3', '3'], ['s4', '4'], ['s5', '5'], ['float', 'Floating'], ['bar', 'Bar'], ['cantina', 'CANTINA', 'YEL'], ['cinco', 'CINCO', 'GRN']];

/* the standing text of the approved sheet (14 Nov 2026): shown until someone changes it */
var DEF = {
  service: '1)  CUTLERY ON THE RIGHT.\n2)  Before doors: waters, candles, tables, cutlery placement.\n3)  No talking or distractions on the floor.\n4)  Hosting: help the host, take menus and guests to the table during peak.\n5)  Big tables: talk to your section mate / manager BEFORE taking the order, ask for help clearing.\n6)  No going in the kitchen: talk to managers on the radio.\n7)  Wet your cloth before using it.',
  rem1: "Behind the bar = work only during service\n60's table: glass cleaner + blue roll, no streaks\nBetter table cleaning, tables must be spotless\nRed tables stacked sensibly",
  rem2: 'ALLERGEN PROCEDURE!! Every allergy \u2192 manager + kitchen\nClock in and out of breaks\nCHECKLISTS PLEASEEE <3',
  rem3: 'Outside tables, chairs & benches wiped\nHost stand: check & discard old menus\nTable shins NOT on the table\nAprons + washer/dryer checked, laundry folded upstairs'
};
/* the form, top to bottom: [key, label, kind, help, placeholder] */
var FORM = [
  ['mgr', 'Manager', 'in', '', ''], ['host', 'Host', 'in', '', ''],
  ['covers', 'Covers', 'num', '', ''], ['res', 'Reservations', 'num', '', ''], ['last', 'Last res.', 'num', '', '21:45'],
  ['service', 'General service notes', 'ta', 'One per line. A line in capitals is printed bold.', ''],
  ['food', 'Food menu notes', 'ta', 'Specials, 86 list, allergens. A label before a colon is printed bold.', 'Specials: ...'],
  ['bar', 'Bar notes', 'ta', '', 'Pre-paid drinks, who closes the bar ...'],
  ['arrivals', 'Arrivals', 'ta', 'One wave per line, the time first: it is printed bold.', '18:00\u201318:45  49 covers \u00B7 18 tables'],
  ['big', 'Big tables', 'ta', '', '19:45  8 \u00B7 T39\u201341 (name)'],
  ['allergies', 'Allergies', 'ta', '', '18:15  name 2 \u00B7 T25 \u00B7 vegan'],
  ['back', 'Table back by', 'ta', '', '19:30  T20\u201322'],
  ['requests', 'Requests and birthdays', 'ta', '', '19:45  name 4 \u00B7 T31 \u00B7 birthday'],
  ['downstairs', 'Downstairs', 'ta', 'One line for Cantina, one for Cinco.', 'Cantina (name): 48 covers ...'],
  ['blocked', 'Blocked tables', 'ta', '', 'T38 walk-ins \u00B7 M5 \u00B7 M6'],
  ['focus', 'Focus of the night', 'ta', 'Up to four lines. Start each with a few words and a colon.', 'START STRONG: every table set by 17:45.'],
  ['dn', 'Dessert cocktail: name', 'in', 'Leave the three dessert boxes empty to print the sheet without that block.', ''],
  ['dw', 'Dessert cocktail: what it is', 'ta', '', ''], ['dh', 'Dessert cocktail: how to sell it', 'ta', '', ''],
  ['rem1', 'Reminders: during service', 'ta', 'One per line.', ''], ['rem2', 'Reminders: allergens and admin', 'ta', '', ''], ['rem3', 'Reminders: closing', 'ta', '', ''],
  ['events', 'Upcoming events', 'ta', 'One per line: when | what | where', 'Sat 5 | Amber\u2019s last shift | All']
];
var NOTES = [['arrivals', 'ARRIVALS'], ['big', 'BIG TABLES'], ['allergies', 'ALLERGIES', 'red'], ['back', 'TABLE BACK BY'], ['requests', 'REQUESTS'], ['downstairs', 'DOWNSTAIRS', 'grey'], ['blocked', 'BLOCKED', 'grey']];

var F = {
  plans: {}, briefs: {}, canFloor: false, canBrief: false, has: false,
  full: {}, days: {}, demo: {}, bfull: {}, bdemo: {},
  host: null, tab: 'plan', date: null,
  work: null, sel: null, hist: [], loading: false, err: '', sug: false, dirty: false, unsaved: false, saveT: 0, chain: null, token: 0,
  bw: null, bload: false, berr: '', bdirty: false, bunsaved: false, bsaveT: 0, bchain: null, btoken: 0, bsaving: 0
};
var pdfP = null;

var CSS = [
'.fl-tabs{display:flex;gap:6px;margin:0 0 12px}',
'.fl-tab{flex:1;min-height:46px;border:1.5px solid var(--line);border-radius:8px;background:var(--card);color:var(--txt);font-family:inherit;font-size:13.3333px;font-weight:400;cursor:pointer}',
'.fl-tab[aria-selected=true]{background:var(--txt);color:var(--bg);border-color:var(--txt)}.fl-tab:focus-visible{outline:2px solid var(--txt);outline-offset:2px}',
'.fl-board{border:1.5px solid var(--line);border-radius:10px;overflow:hidden;background:var(--card)}',
'.fl-row{display:flex;align-items:stretch;border-bottom:1px solid var(--sep);min-height:54px;cursor:pointer}.fl-row:last-child{border-bottom:0}',
'.fl-lab{flex:none;width:112px;border:0;border-left:6px solid transparent;border-right:1px solid var(--sep);background:transparent;color:var(--txt);padding:6px 8px 6px 10px;font-family:inherit;font-size:13.3333px;font-weight:400;text-align:left;display:flex;flex-direction:column;justify-content:center;cursor:pointer}',
'.fl-lab small{font:600 10.5px var(--mono,ui-monospace,monospace);color:var(--faint);letter-spacing:.02em;margin-top:2px;line-height:1.35}',
'.fl-lab:focus-visible{outline:2px solid var(--txt);outline-offset:-3px}',
'.fl-ppl{flex:1;display:flex;flex-wrap:wrap;gap:6px;padding:5px 8px;align-items:center;min-width:0}.fl-none{font-size:13px;color:var(--faint);font-weight:600}',
'.fl-pick .fl-row{background:rgba(200,16,46,.05)}.fl-pick .fl-row.mine{background:transparent}.fl-row.on{background:rgba(200,16,46,.1)}',
'.fl-ro .fl-row,.fl-ro .fl-lab{cursor:default}',
'.fl-paper{max-width:600px;margin:0 auto 10px}@media (max-width:520px){.fl-paper{margin-left:-11px;margin-right:-11px;width:calc(100% + 22px)}}.fl-paper svg{touch-action:manipulation}.fl-map{margin:0 0 12px}.fl-map[hidden]{display:none}',
'.fl-rooms{display:flex;gap:6px;max-width:600px;margin:0 auto 8px}.fl-rooms[hidden]{display:none}.fl-room{flex:1;min-height:44px;border:1.5px solid var(--sep);border-radius:12px;background:transparent;color:var(--txt);font-family:inherit;font-size:13.3333px;font-weight:400;cursor:pointer}.fl-room[aria-pressed="true"]{border-color:var(--txt);box-shadow:inset 0 0 0 1px var(--txt)}.fl-room i{font:600 11.5px var(--mono,ui-monospace,monospace);font-style:normal;color:var(--dim);margin-left:4px}.fl-room:focus-visible{outline:2px solid var(--txt);outline-offset:2px}',
'.fl-zb{display:block;width:100%;max-width:600px;margin:-6px auto 8px;min-height:44px;border:0;background:transparent;color:var(--dim);font-family:inherit;font-size:13.3333px;font-weight:400;text-align:right;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:0 4px}.fl-zb[hidden]{display:none}.fl-zb:focus-visible{outline:2px solid var(--txt);outline-offset:-2px}svg.fl-ro{cursor:zoom-in}',
'.fl-zoomv{position:fixed;left:0;top:0;right:0;bottom:0;z-index:90;background:var(--bg);display:flex;flex-direction:column}.fl-zh{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1.5px solid var(--txt)}.fl-zh b{font-size:16px;font-weight:800}.fl-zh span{display:block;font-size:12.5px;font-weight:600;color:var(--dim)}.fl-zh .pl-btn{flex:none;min-width:88px;min-height:44px}',
'.fl-zs{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 12px calc(12px + env(safe-area-inset-bottom))}.fl-zs .pl-paper{width:820px;max-width:none;margin:0 auto}.fl-zs svg{display:block;width:100%}',
'.fl-zn{fill:transparent;stroke:transparent;stroke-width:2;cursor:pointer}.fl-picking .fl-zn{fill:rgba(200,16,46,.045)}svg.fl-ro .fl-zn{pointer-events:none}',
'@media(min-width:900px){.fl-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:start}.fl-grid .pl-panel{margin-top:0}}',
'.fl-f{margin-top:14px}.fl-f label{display:block;font:700 11.5px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin:0 0 6px}',
'.fl-f small{display:block;font-size:12.5px;color:var(--dim);font-weight:500;margin:5px 2px 0;line-height:1.4}',
'.fl-f textarea{resize:none;overflow:hidden;min-height:72px;line-height:1.4;font-weight:500;font-size:16px}',
'.fl-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fl-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(max-width:520px){.fl-2{grid-template-columns:1fr}}',
'.fl-sh{border:1.5px solid #17130F;border-radius:6px;overflow:hidden;background:#fff;color:#000;font-size:13.5px;line-height:1.4;text-align:left}',
'.fl-sh h3{margin:0;padding:8px 10px;font-size:14px;font-weight:800;text-align:center;background:#4A86E8;color:#000;border-bottom:1px solid #000}',
'.fl-sh h3.o{background:#F6B26B;border-top:1px solid #000}.fl-sh h3.p{background:#EA9999;border-top:1px solid #000}',
'.fl-sr{display:flex;border-bottom:1px solid #000}.fl-sr:last-child{border-bottom:0}',
'.fl-sl{flex:none;width:34%;max-width:150px;padding:7px 8px;font-weight:800;font-size:12.5px;display:flex;align-items:center;justify-content:center;text-align:center;border-right:1px solid #000;background:#FCE5CD}',
'.fl-sl.b{background:#A4C2F4}.fl-sl.y{background:#FFFF00}.fl-sl.g{background:#93C47D}.fl-sl.r{background:#EA4335;color:#fff}.fl-sl.n{background:#1C4587;color:#fff}.fl-sl.gr{background:#F3F3F3}.fl-sl.w{background:#fff}.fl-sl.pk{background:#F4CCCC}',
'.fl-sv{flex:1;padding:7px 9px;min-width:0;overflow-wrap:anywhere}.fl-sv.c{background:#FFF2CC}.fl-sv.fo{background:#FCE5CD}.fl-sv div{min-height:1.4em}',
'.fl-kpi{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid #000}.fl-kpi div{padding:8px 4px;text-align:center;font-weight:800;font-size:12.5px;border-right:1px solid #000}.fl-kpi div:last-child{border-right:0}.fl-kpi b{display:block;font-size:20px}',
'.fl-heroK{display:flex;gap:18px;margin-top:8px}.fl-heroK div{font:700 10.5px var(--mono,ui-monospace,monospace);letter-spacing:.08em;color:#C9C2B3}.fl-heroK b{display:block;font-family:inherit;font-size:13.3333px;font-weight:400;color:#fff;letter-spacing:-.01em;margin-bottom:2px}'
].join('\n');
(function () { var st = document.createElement('style'); st.id = 'fl-css'; st.textContent = CSS; document.head.appendChild(st); })();

/* ---------- small helpers ---------- */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function dayShort(d) { var x = new Date(d + 'T12:00:00Z'); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getUTCDay()] + ' ' + x.getUTCDate(); }
function dayLong(d) { var x = new Date(d + 'T12:00:00Z'); return x.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }); }
function dayFull(d) { var x = new Date(d + 'T12:00:00Z'); return x.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }) + ', ' + x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
function live() { return typeof LIVE !== 'undefined' && LIVE; }
function mayPlan() { return live() ? F.canFloor : atLeast('mgr'); }
function mayBrief() { return live() ? F.canBrief : atLeast('super'); }
function byId(a, id) { for (var i = 0; i < a.people.length; i++) if (a.people[i].id === id) return a.people[i]; return null; }
function areaOf(v) { return v && v.areas && v.areas[AREA] ? v.areas[AREA] : null; }
function sentOf(date) { var s = F.plans[date] && F.plans[date].sent; return s && s.areas && s.areas[AREA] ? s : null; }
function whenOf(s) { return s ? (s.t && s.t[AREA]) || s.at || '' : ''; }
function byOf(s) { return s ? (s.w && s.w[AREA]) || s.by || '' : ''; }
function stamp(at) { if (!at) return ''; var d = String(at).slice(0, 10), t = String(at).slice(11, 16); return d === today() ? t : dayShort(d) + ' \u00B7 ' + t; }
var SECS = ['s1', 's2', 's3', 's4', 's5'];
function isSec(s) { return SECS.indexOf(s) >= 0; }
function join(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : (a[0] || ''); }
function stName(ids, withHint) {
  if (!ids || !ids.length) return '';
  var secs = ids.filter(isSec), a = [], done = false;
  ids.forEach(function (s) {
    if (isSec(s) && secs.length > 1 && !withHint) { // one waiter on several sections: say it in one breath
      if (done) return; done = true;
      a.push(secs.length === SECS.length ? 'the whole floor' : 'Sections ' + join(secs.map(function (x) { return x.slice(1); })));
    } else a.push(ST[s] ? ST[s].label + (withHint && ST[s].where ? ' (' + ST[s].where + ')' : '') : s);
  });
  return join(a);
}
/* how many places one person can hold: the backend says (stMax, from v0.23); an older backend keeps three */
function maxSt() { return live() ? (F.stMax || 3) : 8; }
function sortSt(p) { p.st.sort(function (x, y) { return ORDER.indexOf(x) - ORDER.indexOf(y); }); }
function placed(a) { return a ? a.people.filter(function (p) { return p.st.length; }).length : 0; }

/* short names: the first name, or the one a manager typed before (shared with the kitchen plan) */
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

/* ---------- who is on the rota, front of house ---------- */
function shiftsOf(date) { return (typeof WEEK !== 'undefined' && WEEK[date]) || F.days[date] || null; }
function fohShifts(date) { return (shiftsOf(date) || []).filter(function (s) { return !s.open && s.emp && venueOf(s) !== 'Kitchen'; }); }
function guess(s) { // where the rota already says someone is; sections are for the manager to decide
  var v = venueOf(s), k = kindOf(s), a = String(s.area || '').toLowerCase();
  if (v === 'Cantina') return 'cantina';
  if (v === 'Cinco') return 'cinco';
  if (/host|door/.test(a)) return 'host';
  if (k === 'm' || k === 'a') return 'mgr';
  if (k === 'b') return 'bar';
  return '';
}
function rosterFor(date) {
  var ids = [], st = {};
  fohShifts(date).forEach(function (s) { if (ids.indexOf(s.emp) < 0) { ids.push(s.emp); st[s.emp] = guess(s); } });
  return ids.map(function (id) { return { id: id, n: nickFor(id, ids), g: st[id] }; });
}
function hoursOf(id, date) {
  var out = [];
  fohShifts(date).forEach(function (s) { if (s.emp === id) out.push(fmtT(s.start) + '\u2013' + fmtT(s.end)); });
  return out.join(' + ');
}
function onRota(id) { return rosterFor(F.date).some(function (r) { return r.id === id; }); }
function keyOf(a) {
  if (!a) return '';
  return JSON.stringify(a.people.filter(function (p) { return p.st.length; }).map(function (p) { return [p.id, p.n, p.st.join('+'), p.x || '', p.ag ? 1 : 0]; }).sort(function (x, y) { return x[0] < y[0] ? -1 : 1; }));
}
function forSave(a) {
  return { people: a.people.filter(function (p) { return p.st.length; }).map(function (p) { var o = { id: p.id, n: p.n, st: p.st.slice() }; if (p.x && String(p.x).trim()) o.x = String(p.x).trim(); if (p.ag) { o.ag = 1; o.c = 1; } return o; }), notes: [] };
}
function meIn(a) { if (!a) return null; for (var i = 0; i < a.people.length; i++) { var p = a.people[i]; if (!p.ag && p.st.length && isMe(p.id)) return p; } return null; }


/* ========== the room: Cocina seen from above, drawn by hand ==========
   Table positions follow the SevenRooms floorplan (the manager's picture of 21 Dec 2026); it is a sketch, not a measured plan.
   Uses rough.js like the kitchen drawing, loaded only when a drawing is shown. */
var INK = '#17130F', RED = '#C8102E', BLUE = '#3B5FBF', PENCIL = '#8B8476', NS = 'http://www.w3.org/2000/svg';
var MK = 0.62, MOX = 858, MOY = 318, MW = 592, MH = 380;
function ux(x) { return Math.round((x - MOX) * MK * 10) / 10; }
function uy(y) { return Math.round((y - MOY) * MK * 10) / 10; }
/* each section: its outline, where its coloured name tag sits (never a circle: circles and squares are tables), where the names are written */
var HOSTD = [1368, 616, 1432, 652]; // the host desk, in the way in, between table 38 and table 30
var ZN = {
  s1: { p: [[870, 702], [1348, 702], [1348, 884], [870, 884]], t: [1034, 801], n: [1118, 809], w: 218 },
  s2: { p: [[870, 512], [1348, 512], [1348, 694], [870, 694]], t: [1225, 587], n: [1225, 644], mid: 1, w: 122 },
  s3: { p: [[880, 324], [1700, 324], [1700, 500], [880, 500]], t: [1160, 403], n: [1242, 411], w: 255, tc: '#8F6400' },
  s4: { p: [[1452, 512], [1566, 512], [1566, 788], [1798, 788], [1798, 884], [1452, 884]], t: [1524, 812], n: [1606, 820], w: 132 },
  s5: { p: [[1574, 506], [1798, 506], [1798, 780], [1574, 780]], t: [1660, 584], n: [1652, 668], rot: 1, w: 106 }
};
var ZORDER = ['s3', 's2', 's1', 's4', 's5'];
/* tables: [name, x, y, shape] — q square, t tall, w wide, r round, o small round (high chairs at the counters and the 60s) */
var TB = [
  ['P6', 929, 347, 'q'], ['P7', 1088, 347, 'q'], ['P8', 1244, 347, 'q'], ['P9', 1501, 347, 'q'], ['P10', 1651, 347, 'q'],
  ['P5', 919, 458, 't'], ['P4', 1084, 462, 't'], ['P3', 1302, 469, 'q'], ['P2', 1518, 469, 'q'], ['P1', 1652, 469, 'q'],
  ['1', 920, 564, 'w'], ['2', 920, 661, 'w'], ['3', 920, 764, 'w'],
  ['35', 1063, 540, 'q'], ['34', 1128, 540, 'q'], ['33', 1190, 540, 'q'], ['32', 1253, 540, 'q'], ['31', 1316, 540, 'q'],
  ['36', 1063, 633, 'q'], ['37', 1130, 633, 'q'], ['38', 1316, 633, 'q'],
  ['42', 1105, 736, 'q'], ['41', 1167, 736, 'q'], ['40', 1253, 736, 'q'], ['39', 1316, 736, 'q'],
  ['R10', 1108, 858, 'o'], ['R9', 1157, 858, 'o'], ['R8', 1206, 858, 'o'], ['R7', 1255, 858, 'o'], ['R6', 1304, 858, 'o'],
  ['20', 1482, 540, 'q'], ['21', 1531, 540, 'q'], ['30', 1482, 633, 'r'], ['29', 1536, 633, 'r'], ['28', 1482, 728, 'q'], ['27', 1531, 728, 'q'],
  ['R5', 1524, 858, 'o'], ['R4', 1573, 858, 'o'], ['R3', 1622, 858, 'o'], ['R2', 1671, 858, 'o'], ['R1', 1720, 858, 'o'],
  ['22', 1614, 531, 'q'], ['23', 1614, 580, 'q'], ['24', 1614, 629, 'q'], ['25', 1614, 680, 'q'], ['26', 1614, 744, 'q'],
  ['69', 1705, 530, 'o'], ['68', 1705, 579, 'o'], ['67', 1705, 627, 'o'], ['66', 1705, 673, 'o'], ['65', 1705, 723, 'o'],
  ['60', 1766, 530, 'o'], ['61', 1766, 579, 'o'], ['62', 1766, 627, 'o'], ['63', 1766, 673, 'o'], ['64', 1766, 723, 'o']
];
var roughP = null;
function need() {
  if (window.rough) return Promise.resolve();
  if (!roughP) roughP = new Promise(function (ok, no) {
    var s = document.createElement('script'); s.src = 'rough.js'; s.onload = function () { window.rough ? ok() : no(new Error('no rough')); };
    s.onerror = function () { roughP = null; no(new Error('offline')); }; document.head.appendChild(s);
  });
  return roughP;
}
function el(parent, tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.appendChild(e); return e; }
function pts(p) { return p.map(function (q) { return [ux(q[0]), uy(q[1])]; }); }
function makeMap(svg) {
  svg.setAttribute('viewBox', '0 0 ' + MW + ' ' + MH); svg.setAttribute('role', 'img');
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var c = { svg: svg, rc: rough.svg(svg) };
  c.gZones = el(svg, 'g', {}); c.gStatic = el(svg, 'g', {}); c.gLabels = el(svg, 'g', {}); c.gTap = el(svg, 'g', {});
  var g = c.gStatic, rc = c.rc, seed = 40;
  function R(o) { var b = { roughness: 1.1, bowing: 1, stroke: INK, strokeWidth: 1.3, seed: ++seed }; for (var k in o) b[k] = o[k]; return b; }
  function caps(x, y, t, rot) { var a = { x: ux(x), y: uy(y), 'font-family': 'Patrick Hand, cursive', 'font-size': 11, fill: PENCIL, 'text-anchor': 'middle', 'letter-spacing': '1.5' }; if (rot) a.transform = 'rotate(' + rot + ' ' + ux(x) + ' ' + uy(y) + ')'; el(g, 'text', a, t); }
  // the building: a wall with the way in between the two sides, the terrace in front of it, the bar at the back
  g.appendChild(rc.linearPath([[ux(1350), uy(504)], [ux(862), uy(504)], [ux(862), uy(926)], [ux(1806), uy(926)], [ux(1806), uy(504)], [ux(1450), uy(504)]], R({ strokeWidth: 1.8 })));
  g.appendChild(rc.rectangle(ux(872), uy(416), ux(1708) - ux(872), uy(502) - uy(416), R({ stroke: PENCIL, strokeWidth: 1, strokeLineDash: [5, 5] })));
  caps(1756, 351, 'SIDEWALK'); caps(1756, 462, 'TERRACE');
  g.appendChild(rc.line(ux(1400), uy(452), ux(1400), uy(548), R({ stroke: PENCIL, strokeWidth: 1.2 })));
  g.appendChild(rc.linearPath([[ux(1390), uy(532)], [ux(1400), uy(550)], [ux(1410), uy(532)]], R({ stroke: PENCIL, strokeWidth: 1.2 })));
  caps(1400, 579, 'WAY IN');
  // the way back to the kitchen, past the back row of the 60s: R1 to R5 stop short of it
  el(g, 'text', { x: ux(1771), y: uy(836), 'font-family': 'Patrick Hand, cursive', 'font-size': 9, fill: INK, 'text-anchor': 'middle', 'letter-spacing': '1', 'paint-order': 'stroke', stroke: '#FFFDF8', 'stroke-width': 3 }, 'KITCHEN');
  g.appendChild(rc.line(ux(1750), uy(852), ux(1797), uy(852), R({ stroke: PENCIL, strokeWidth: 1.2 })));
  g.appendChild(rc.linearPath([[ux(1786), uy(844)], [ux(1798), uy(852)], [ux(1786), uy(860)]], R({ stroke: PENCIL, strokeWidth: 1.2 })));
  g.appendChild(rc.rectangle(ux(1318), uy(886), ux(1514) - ux(1318), uy(918) - uy(886), R({ fill: '#E9E2D2', fillStyle: 'hachure', hachureGap: 5, fillWeight: .7 })));
  el(g, 'text', { x: ux(1416), y: uy(908), 'font-family': 'Patrick Hand, cursive', 'font-size': 12, fill: INK, 'text-anchor': 'middle', 'letter-spacing': '2' }, 'BAR');
  // the 60s: one long high table with a row of flowers down the middle
  g.appendChild(rc.rectangle(ux(1727), uy(512), ux(1745) - ux(1727), uy(742) - uy(512), R({ stroke: PENCIL, strokeWidth: 1, fill: '#5E9E57', fillStyle: 'zigzag', hachureGap: 4, fillWeight: .8 })));
  TB.forEach(function (t) {
    var x = ux(t[1]), y = uy(t[2]), s = t[3], o = R({ fill: '#FFFDF8', fillStyle: 'solid' });
    if (s === 'r') g.appendChild(rc.circle(x, y, 26, o));
    else if (s === 'o') g.appendChild(rc.circle(x, y, 21, o));
    else { var w = s === 'w' ? 50 : 24, h = s === 't' ? 44 : 24; g.appendChild(rc.rectangle(x - w / 2, y - h / 2, w, h, o)); }
    el(g, 'text', { x: x, y: y + 4, 'font-family': 'Patrick Hand, cursive', 'font-size': t[0].length > 2 ? 9.2 : 12, fill: INK, 'text-anchor': 'middle' }, t[0]);
  });
  ZORDER.forEach(function (z) { el(c.gTap, 'polygon', { points: pts(ZN[z].p).map(function (q) { return q.join(','); }).join(' '), 'class': 'fl-zn', 'data-st': z }); });
  el(c.gTap, 'polygon', { points: pts([[1352, 600], [1448, 600], [1448, 706], [1352, 706]]).map(function (q) { return q.join(','); }).join(' '), 'class': 'fl-zn', 'data-st': 'host' });
  return c;
}
/* who stands where, and which sections are lit: o {mine: [stations], you: person id, sel: person id} */
function renderMap(c, a, o) {
  o = o || {};
  var rc = c.rc, gz = c.gZones, gl = c.gLabels, seed = 300, mine = o.mine || [];
  while (gz.firstChild) gz.removeChild(gz.firstChild); while (gl.firstChild) gl.removeChild(gl.firstChild);
  var names = [];
  ZORDER.forEach(function (z, zi) {
    var Z = ZN[z], on = mine.indexOf(z) >= 0, col = ST[z].col, here = a.people.filter(function (p) { return p.st.indexOf(z) >= 0; });
    gz.appendChild(rc.polygon(pts(Z.p), { roughness: 1.3, bowing: .8, seed: 200 + zi, stroke: on ? RED : col, strokeWidth: on ? 2.4 : 1.1, strokeLineDash: on ? undefined : [7, 5], fill: on ? RED : col, fillStyle: 'hachure', hachureGap: on ? 8 : 13, fillWeight: on ? .7 : .32, hachureAngle: -41 + zi * 23 }));
    var tx = ux(Z.t[0]), ty = uy(Z.t[1]), tg = el(gl, 'g', Z.rot ? { transform: 'rotate(90 ' + tx + ' ' + ty + ')' } : {}), tcol = on ? RED : (Z.tc || col);
    tg.appendChild(rc.rectangle(tx - 43, ty - 10.5, 86, 21, { roughness: .7, bowing: .6, seed: ++seed, stroke: tcol, strokeWidth: 1.2, fill: tcol, fillStyle: 'solid' }));
    el(tg, 'text', { x: tx, y: ty + 4.8, 'font-family': 'Patrick Hand, cursive', 'font-size': 14, fill: '#FFFFFF', 'text-anchor': 'middle', 'letter-spacing': '1.3' }, 'SECTION ' + z.slice(1));
    var nx = ux(Z.n[0]), ny = uy(Z.n[1]), W = Z.w * MK;
    var lines = Z.mid ? here.map(function (p) { return [p]; }) : [here];
    lines.forEach(function (ln, li) {
      if (!ln.length) return;
      var t = el(gl, 'text', { x: nx, y: ny + li * 23, 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 26, 'text-anchor': Z.mid ? 'middle' : 'start', 'paint-order': 'stroke', stroke: '#FFFDF8', 'stroke-width': 3.5, 'stroke-linejoin': 'round' });
      if (Z.rot) t.setAttribute('transform', 'rotate(90 ' + nx + ' ' + ny + ')');
      ln.forEach(function (p, i) {
        var you = o.you === p.id || o.sel === p.id;
        el(t, 'tspan', { fill: you ? RED : BLUE }, (i ? ', ' : '') + p.n + (o.you === p.id ? ' (you)' : ''));
      });
      names.push([t, W]);
    });
  });
  // the host desk: a small counter in the way in, the host's name under it
  var hOn = mine.indexOf('host') >= 0, hosts = a.people.filter(function (p) { return p.st.indexOf('host') >= 0; });
  gl.appendChild(rc.rectangle(ux(HOSTD[0]), uy(HOSTD[1]), ux(HOSTD[2]) - ux(HOSTD[0]), uy(HOSTD[3]) - uy(HOSTD[1]), { roughness: .9, seed: 290, stroke: hOn ? RED : INK, strokeWidth: hOn ? 2.2 : 1.3, fill: '#F1E3C8', fillStyle: 'solid' }));
  el(gl, 'text', { x: ux(1400), y: uy(634) + 3.4, 'font-family': 'Patrick Hand, cursive', 'font-size': 9.5, fill: hOn ? RED : INK, 'text-anchor': 'middle', 'letter-spacing': '1.3' }, 'HOST');
  hosts.forEach(function (p, i) {
    var you = o.you === p.id || o.sel === p.id;
    names.push([el(gl, 'text', { x: ux(1400), y: uy(690) + i * 21, 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 26, 'text-anchor': 'middle', fill: you ? RED : BLUE, 'paint-order': 'stroke', stroke: '#FFFDF8', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, p.n), 112 * MK, 26]);
  });
  // names that are too long for their place are written smaller
  names.forEach(function (x) { try { var l = x[0].getComputedTextLength(); if (l > x[1]) x[0].setAttribute('font-size', Math.max(13, Math.floor((x[2] || 26) * x[1] / l))); } catch (e) {} });
  var said = ZORDER.map(function (z) { var here = a.people.filter(function (p) { return p.st.indexOf(z) >= 0; }); return ST[z].label + ': ' + (here.length ? here.map(function (p) { return p.n; }).join(', ') : 'nobody'); }).join('. ') + '. Host desk: ' + (hosts.length ? hosts.map(function (p) { return p.n; }).join(', ') : 'nobody');
  c.svg.setAttribute('aria-label', 'Cocina from above. ' + said + '.');
}
/* ========== the second room: Cinco, downstairs ==========
   Table names and positions follow the Square floor plan of Cinco (the manager's picture and walkthrough of 21 Dec 2026):
   K is one square table for up to eight; L1 to L3 are tables of two; the way in is between L3 and M1; M1 to M4 is the high counter
   along the wall; M5 to M7 is standing at the bar; L4, L5, L7 are low tables of two and L6 a low table of four; L8 and L9 are round
   high tables of two against the wall. The fireplace is where his photographs show it. A sketch, not a measured room. */
var CW = 592, CH = 476;
function cx(x) { return Math.round(((x - 322) * 0.68 + 8) * 10) / 10; }
function cy(y) { return Math.round(((y - 246) * 0.68 + 6) * 10) / 10; }
var CROOM = [[332, 254], [796, 254], [796, 925], [332, 925]];
var CTB = [
  ['K1', 441, 291, 'k'], ['K2', 509, 291, 'k'], ['K3', 565, 343, 'k'], ['K4', 565, 415, 'k'], ['K5', 505, 467, 'k'], ['K6', 437, 467, 'k'], ['K7', 381, 415, 'k'], ['K8', 381, 339, 'k'],
  ['L1', 741, 307, 'q'], ['L2', 741, 379, 'q'], ['L3', 741, 447, 'q'],
  ['M1', 741, 555, 'o'], ['M2', 741, 623, 'o'], ['M3', 741, 695, 'o'], ['M4', 741, 767, 'o'],
  ['L4', 497, 547, 'q'], ['L5', 497, 619, 'q'], ['L6', 497, 695, 'w'], ['L7', 497, 763, 'q'],
  ['L8', 373, 679, 'r'], ['L9', 373, 755, 'r'],
  ['M7', 569, 851, 'o'], ['M6', 641, 851, 'o'], ['M5', 709, 851, 'o']
];
function makeCinco(svg) {
  svg.setAttribute('viewBox', '0 0 ' + CW + ' ' + CH); svg.setAttribute('role', 'img');
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var c = { svg: svg, rc: rough.svg(svg) };
  c.gZones = el(svg, 'g', {}); c.gStatic = el(svg, 'g', {}); c.gLabels = el(svg, 'g', {}); c.gTap = el(svg, 'g', {});
  var g = c.gStatic, rc = c.rc, seed = 700;
  function R(o) { var b = { roughness: 1.1, bowing: 1, stroke: INK, strokeWidth: 1.3, seed: ++seed }; for (var k in o) b[k] = o[k]; return b; }
  function caps(x, y, t, rot, size) { var a = { x: x, y: y, 'font-family': 'Patrick Hand, cursive', 'font-size': size || 11, fill: PENCIL, 'text-anchor': 'middle', 'letter-spacing': '1.5' }; if (rot) a.transform = 'rotate(' + rot + ' ' + x + ' ' + y + ')'; el(g, 'text', a, t); }
  var L = cx(332), Rr = cx(796), T = cy(254), B = cy(925);
  // the walls, open where people come in between L3 and M1
  g.appendChild(rc.linearPath([[Rr, cy(482)], [Rr, T], [L, T], [L, B], [Rr, B], [Rr, cy(522)]], R({ strokeWidth: 1.8 })));
  g.appendChild(rc.line(Rr + 46, cy(502), Rr - 22, cy(502), R({ stroke: PENCIL, strokeWidth: 1.2 })));
  g.appendChild(rc.linearPath([[Rr - 6, cy(502) - 9], [Rr - 24, cy(502)], [Rr - 6, cy(502) + 9]], R({ stroke: PENCIL, strokeWidth: 1.2 })));
  el(g, 'text', { x: Rr + 54, y: cy(502) + 4, 'font-family': 'Patrick Hand, cursive', 'font-size': 11, fill: PENCIL, 'letter-spacing': '1.5' }, 'WAY IN');
  // the bench behind L1 to L3, the counter behind M1 to M4, the fireplace, the bar
  g.appendChild(rc.rectangle(cx(770), cy(268), cx(790) - cx(770), cy(476) - cy(268), R({ stroke: PENCIL, strokeWidth: 1, fill: '#E9E2D2', fillStyle: 'hachure', hachureGap: 5, fillWeight: .6 })));
  g.appendChild(rc.rectangle(cx(770), cy(528), cx(790) - cx(770), cy(796) - cy(528), R({ fill: '#E9E2D2', fillStyle: 'hachure', hachureGap: 5, fillWeight: .7 })));
  g.appendChild(rc.rectangle(L + 2, cy(520), 15, cy(622) - cy(520), R({ fill: '#B9B2A2', fillStyle: 'cross-hatch', hachureGap: 5, fillWeight: .6 })));
  caps(L + 30, cy(571), 'FIREPLACE', -90, 9.5);
  g.appendChild(rc.rectangle(cx(520), cy(884), cx(760) - cx(520), cy(912) - cy(884), R({ fill: '#E9E2D2', fillStyle: 'hachure', hachureGap: 5, fillWeight: .7 })));
  el(g, 'text', { x: cx(640), y: cy(898) + 4.5, 'font-family': 'Patrick Hand, cursive', 'font-size': 12, fill: INK, 'text-anchor': 'middle', 'letter-spacing': '2', 'paint-order': 'stroke', stroke: '#FFFDF8', 'stroke-width': 3 }, 'BAR');
  // K: one square table, its eight places around it
  var kx = cx(473), ky = cy(379), ks = 78;
  g.appendChild(rc.rectangle(kx - ks / 2, ky - ks / 2, ks, ks, R({ fill: '#FFFDF8', fillStyle: 'solid', strokeWidth: 1.5 })));
  el(g, 'text', { x: kx, y: ky + 4, 'font-family': 'Patrick Hand, cursive', 'font-size': 22, fill: INK, 'text-anchor': 'middle' }, 'K');
  caps(kx, ky + 20, 'UP TO 8', 0, 9);
  CTB.forEach(function (t) {
    var x = cx(t[1]), y = cy(t[2]), sh = t[3], o = R({ fill: '#FFFDF8', fillStyle: 'solid' });
    if (sh === 'k') g.appendChild(rc.circle(x, y, 23, R({ fill: '#FFFDF8', fillStyle: 'solid', stroke: PENCIL, strokeWidth: 1.1 })));
    else if (sh === 'r') g.appendChild(rc.circle(x, y, 31, o));
    else if (sh === 'o') g.appendChild(rc.circle(x, y, 26, o));
    else { var w = sh === 'w' ? 48 : 30; g.appendChild(rc.rectangle(x - w / 2, y - 15, w, 30, o)); }
    el(g, 'text', { x: x, y: y + 4, 'font-family': 'Patrick Hand, cursive', 'font-size': sh === 'k' ? 10 : 11.5, fill: INK, 'text-anchor': 'middle' }, t[0]);
  });
  // the name of the room, written like the head of a card
  el(g, 'text', { x: 470, y: 58, 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 44, fill: INK, 'text-anchor': 'middle' }, 'Cinco');
  g.appendChild(rc.line(404, 70, 538, 68, R({ strokeWidth: 1.4 })));
  caps(470, 90, 'DOWNSTAIRS', 0, 10);
  el(c.gTap, 'polygon', { points: CROOM.map(function (q) { return cx(q[0]) + ',' + cy(q[1]); }).join(' '), 'class': 'fl-zn', 'data-st': 'cinco' });
  return c;
}
function renderCinco(c, a, o) {
  o = o || {};
  var rc = c.rc, gz = c.gZones, gl = c.gLabels, on = (o.mine || []).indexOf('cinco') >= 0, here = a.people.filter(function (p) { return p.st.indexOf('cinco') >= 0; });
  while (gz.firstChild) gz.removeChild(gz.firstChild); while (gl.firstChild) gl.removeChild(gl.firstChild);
  var poly = CROOM.map(function (q) { return [cx(q[0]), cy(q[1])]; });
  if (on) gz.appendChild(rc.polygon(poly, { roughness: 1.3, bowing: .8, seed: 760, stroke: RED, strokeWidth: 2.6, fill: RED, fillStyle: 'hachure', hachureGap: 9, fillWeight: .6, hachureAngle: -41 }));
  el(gl, 'text', { x: 386, y: 236, 'font-family': 'Patrick Hand, cursive', 'font-size': 12.5, fill: on ? RED : PENCIL, 'letter-spacing': '1.5' }, 'ON CINCO');
  var names = [];
  if (!here.length) el(gl, 'text', { x: 386, y: 266, 'font-family': 'Patrick Hand, cursive', 'font-size': 16, fill: PENCIL }, 'nobody yet');
  here.forEach(function (p, i) {
    var you = o.you === p.id || o.sel === p.id;
    var t = el(gl, 'text', { x: 386, y: 272 + i * 31, 'font-family': 'Caveat, cursive', 'font-weight': 700, 'font-size': 31, fill: you ? RED : BLUE }, p.n + (o.you === p.id ? ' (you)' : ''));
    if (p.x) el(t, 'tspan', { 'font-family': 'Patrick Hand, cursive', 'font-weight': 400, 'font-size': 14, fill: PENCIL, dx: 7 }, p.x);
    names.push(t);
  });
  names.forEach(function (t) { try { var l = t.getComputedTextLength(); if (l > 196) t.setAttribute('font-size', Math.max(15, Math.floor(31 * 196 / l))); } catch (e) {} });
  c.svg.setAttribute('aria-label', 'Cinco from above. On Cinco: ' + (here.length ? here.map(function (p) { return p.n; }).join(', ') : 'nobody') + '.');
}
/* the rooms that have a drawing; Cantina has none yet */
var ROOMS = {
  cocina: { label: 'Cocina', make: makeMap, render: renderMap, has: function (st) { return !!ZN[st] || st === 'host'; } },
  cinco: { label: 'Cinco', make: makeCinco, render: renderCinco, has: function (st) { return st === 'cinco'; } }
};
var RORDER = ['cocina', 'cinco'];
function roomOf(st) { for (var i = 0; i < RORDER.length; i++) if (ROOMS[RORDER[i]].has(st)) return RORDER[i]; return ''; }

/* the drawing is small on a phone: "See it bigger" opens it over the whole screen, to move around with a finger */
var ZB = '<button type="button" class="fl-zb" data-flzoom>See it bigger</button>';
function zoomClose() { var v = document.querySelector('.fl-zoomv'); if (!v) return; var back = v._back; v.parentNode.removeChild(v); document.removeEventListener('keydown', zoomKey, true); if (back && back.isConnected) { try { back.focus(); } catch (e) {} } }
function zoomKey(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); zoomClose(); } }
function zoomOpen(k, back) {
  if (!k || !ROOMS[k.room]) return;
  zoomClose();
  var v = document.createElement('div'); v.className = 'fl-zoomv'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', ROOMS[k.room].label + ', the drawing made bigger'); v._back = back || null;
  v.innerHTML = '<div class="fl-zh"><div><b>' + ROOMS[k.room].label + '</b><span>Move it around with your finger</span></div><button type="button" class="pl-btn k" data-flzclose>Close</button></div><div class="fl-zs"><div class="pl-paper"><svg class="fl-ro"></svg></div></div>';
  document.body.appendChild(v); document.addEventListener('keydown', zoomKey, true);
  v.querySelector('[data-flzclose]').focus();
  need().then(function () {
    var svg = v.querySelector('svg'); if (!svg.isConnected) return;
    var c = ROOMS[k.room].make(svg), o = { mine: k.o.mine, you: k.o.you, sel: k.o.sel }; ROOMS[k.room].render(c, k.a, o);
    // start on the person's own section when there is one
    var z = (o.mine || []).filter(function (x) { return ZN[x]; })[0], sc = v.querySelector('.fl-zs');
    if (z && k.room === 'cocina') { var xs = ZN[z].p.map(function (q) { return ux(q[0]); }), mid = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2; sc.scrollLeft = Math.max(0, mid * (svg.getBoundingClientRect().width / MW) - sc.clientWidth / 2 + 12); }
  }).catch(function () { zoomClose(); });
}

/* a drawing nobody changes: on a person's Home, in a day's sheet, in the preview */
function roMap(box, a, me) {
  if (!box) return;
  var p = me && byId(a, me), mine = p ? p.st.filter(function (s) { return roomOf(s); }) : [];
  // someone with a place in a room sees that room; a manager, the host or a floater sees every room that has people in it
  var rooms = RORDER.filter(function (r) { return mine.length ? mine.some(function (s) { return ROOMS[r].has(s); }) : a.people.some(function (q) { return q.st.some(function (s) { return ROOMS[r].has(s); }); }); });
  if (!rooms.length) { box.hidden = true; return; }
  box.innerHTML = rooms.map(function (r) { return '<div class="pl-paper fl-paper"><svg class="fl-ro" data-room="' + r + '"></svg></div>' + ZB; }).join('');
  Array.prototype.forEach.call(box.querySelectorAll('.fl-paper'), function (pp) { pp._fl = { room: pp.querySelector('svg').getAttribute('data-room'), a: a, o: { mine: mine, you: me } }; });
  need().then(function () {
    var svgs = box.querySelectorAll('svg');
    Array.prototype.forEach.call(svgs, function (svg) {
      var room = ROOMS[svg.getAttribute('data-room')], c = room.make(svg); room.render(c, a, { mine: mine, you: me });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (svg.isConnected) room.render(c, a, { mine: mine, you: me }); });
    });
  }).catch(function () { box.hidden = true; });
}
document.addEventListener('click', function (e) {
  var t = e.target; if (!t.closest) return;
  if (t.closest('[data-flzclose]')) return zoomClose();
  var b = t.closest('[data-flzoom]'), pp = b ? b.previousElementSibling : (t.closest('svg.fl-ro') && !t.closest('.fl-zoomv') ? t.closest('.fl-paper') : null);
  if (pp && pp._fl) { e.preventDefault(); zoomOpen(pp._fl, b || null); }
});
window.addEventListener('hashchange', zoomClose);

/* ---------- what a person sees: their section, then everyone's ---------- */
function listHtml(a, me, date) {
  var h = '<div class="pl-list">';
  ORDER.forEach(function (st) {
    var here = a.people.filter(function (p) { return p.st.indexOf(st) >= 0; }); if (!here.length) return;
    h += '<div class="pl-li"><b>' + esc(ST[st].label) + (ST[st].where ? ' <span style="font-weight:600;color:var(--faint)">' + esc(ST[st].where) + '</span>' : '') + '</b><span>' + here.map(function (p) {
      var hrs = date ? hoursOf(p.id, date) : '', t = esc(p.n) + (hrs || p.x ? ' <span style="color:var(--dim);font-weight:500">' + esc([hrs, p.x].filter(Boolean).join(' \u00B7 ')) + '</span>' : '');
      return me && p.id === me ? '<em>' + t + '</em>' : t;
    }).join('<br>') + '</span></div>';
  });
  return h + '</div>';
}
function cardHtml(a, me, date, sent, draft) {
  var when = (date === today() ? 'Today' : dayLong(date)).toUpperCase() + ' \u00B7 FRONT OF HOUSE', h = '<div class="pl-hero"><div class="pl-e">' + esc(when) + '</div>';
  if (me) {
    var same = a.people.filter(function (p) { return p !== me && p.st.some(function (s) { return me.st.indexOf(s) >= 0; }); });
    h += '<div class="pl-big">You are on <b>' + esc(stName(me.st)) + '</b></div>';
    var bits = me.st.filter(function (s) { return ST[s] && ST[s].where; }).map(function (s) { return ST[s].where; }); if (me.x) bits.push(me.x);
    if (bits.length) h += '<div class="pl-stamp">' + esc(cap(bits.join(' \u00B7 '))) + '</div>';
    var tb = me.st.filter(function (s) { return ST[s] && ST[s].tables; });
    if (SECS.every(function (s) { return me.st.indexOf(s) >= 0; })) h += '<div class="pl-w">Your tables: every table in Cocina, inside and outside.</div>';
    else if (tb.length) h += '<div class="pl-w">Your tables: ' + esc(tb.map(function (s) { return (tb.length > 1 ? ST[s].label + ': ' : '') + ST[s].tables; }).join('. ')) + '.</div>';
    if (same.length) h += '<div class="pl-w">With you: ' + esc(same.map(function (p) { return p.n; }).join(', ')) + '.</div>';
  } else h += '<div class="pl-big">The floor plan</div>';
  h += '<div class="pl-by">' + (draft ? 'Not sent yet. This is how it will look.' : 'Set by ' + esc(first(byOf(sent) || 'a manager')) + ' \u00B7 ' + esc(stamp(whenOf(sent)))) + '</div></div>';
  return h + '<div class="fl-map"></div>' + listHtml(a, me && me.id, date);
}
function nextMine() {
  var t = today(), best = null;
  Object.keys(F.plans).sort().forEach(function (d) { if (best || d < t) return; var s = sentOf(d), m = s && meIn(s.areas[AREA]); if (m) best = { date: d, sent: s, me: m }; });
  return best;
}
function openDay(date) {
  var s = sentOf(date); if (!s) { toast('No floor plan sent for ' + dayShort(date) + ' yet'); return; }
  var a = s.areas[AREA], me = meIn(a);
  openSheet('Floor plan \u00B7 ' + dayShort(date), '<div class="pl-sheet">' + cardHtml(a, me, date, s) + '</div>');
  roMap(document.querySelector('#xm-body .fl-map'), a, me && me.id);
}
function previewAs(id) {
  var a = clone(forSave(F.work)), me = byId(a, id); if (!me) return;
  var s = F.full[F.date] && F.full[F.date].sent, same = s && areaOf(s) && keyOf(areaOf(s)) === keyOf(F.work);
  openSheet('What ' + me.n + ' sees', '<div class="pl-sheet">' + cardHtml(a, me, F.date, s || {}, !same) + '</div>');
  roMap(document.querySelector('#xm-body .fl-map'), a, me.id);
}

/* ---------- the plan: reading and saving ---------- */
function demoView(date) { return F.demo[date] || { date: date, sent: null, areas: null, prevFloor: null }; }
function ensureDay(date) {
  if (shiftsOf(date)) return Promise.resolve();
  if (!live()) { F.days[date] = []; return Promise.resolve(); }
  return api({ fn: 'day', date: date }).then(function (l) { F.days[date] = l || []; });
}
function build() {
  var v = F.full[F.date] || {}, base = areaOf(v) || areaOf(v.sent), w = base ? clone(base) : { people: [], notes: [] };
  w.people.forEach(function (p) { p.st = (p.st || []).filter(function (s) { return ST[s]; }); });
  F.sug = false;
  rosterFor(F.date).forEach(function (r) {
    if (byId(w, r.id)) return;
    var st = !base && r.g ? [r.g] : [];
    if (st.length) F.sug = true;
    w.people.push({ id: r.id, n: r.n, st: st });
  });
  F.work = w; F.sel = null; F.hist = []; F.dirty = false;
}
function load(date) {
  var tk = ++F.token;
  flush(); flushB();
  F.date = date; F.work = null; F.sel = null; F.hist = []; F.err = ''; F.loading = true; F.bw = null; F.berr = '';
  draw();
  var view = live() ? api({ fn: 'plan', date: date }) : Promise.resolve(clone(demoView(date)));
  Promise.all([ensureDay(date), view]).then(function (r) {
    if (tk !== F.token) return;
    F.full[date] = r[1]; if (r[1].sent) F.plans[date] = { sent: r[1].sent };
    F.loading = false; build(); draw();
  }).catch(function (e) { if (tk !== F.token) return; F.loading = false; F.err = "Couldn't read the plan: " + (e && e.message || 'no connection'); draw(); });
  if (F.tab === 'brief') loadB(date);
}
function send1(body) {
  if (live()) return apiPost(body);
  var v = clone(demoView(body.date)); v.areas = v.areas || {}; v.areas[body.area] = clone(body.plan); v.upd = new Date().toISOString(); v.by = myName() || 'You';
  if (body.send) { var at = today() + 'T' + new Date().toTimeString().slice(0, 5), s = v.sent || { areas: {}, t: {}, w: {} }; s.areas[body.area] = clone(body.plan); s.at = at; s.by = v.by; s.t = s.t || {}; s.w = s.w || {}; s.t[body.area] = at; s.w[body.area] = v.by; v.sent = s; }
  F.demo[body.date] = v; return Promise.resolve(Object.assign({ pushed: 0 }, clone(v)));
}
function save(send) {
  clearTimeout(F.saveT); F.saveT = 0;
  if (!F.work || !mayPlan()) return Promise.resolve();
  var date = F.date, body = { fn: 'plansave', date: date, area: AREA, plan: forSave(F.work), send: !!send };
  F.dirty = false; F.sug = false;
  F.chain = (F.chain || Promise.resolve()).then(function () { return send1(body); }).then(function (v) {
    var f = F.full[date] || (F.full[date] = {}); f.areas = v.areas; f.sent = v.sent; f.upd = v.upd; f.by = v.by; f.prevFloor = null;
    if (v.sent) { F.plans[date] = { sent: v.sent }; if (window.PLAN && PLAN._ && PLAN._.plans) PLAN._.plans[date] = { sent: v.sent }; }
    F.unsaved = false; if (F.date === date) drawStatus();
    return v;
  }, function (e) { F.unsaved = true; if (F.date === date) drawStatus(); throw e; });
  var out = F.chain; F.chain = F.chain.catch(function () {}); return out;
}
function flush() { if (F.saveT || F.dirty) save(false).catch(function () {}); }
function touch() { F.dirty = true; F.sug = false; clearTimeout(F.saveT); F.saveT = setTimeout(function () { save(false).catch(function (e) { toast('Plan not saved: ' + e.message); }); }, 1500); draw(); }
function hist() { F.hist.push(JSON.stringify(F.work)); if (F.hist.length > 40) F.hist.shift(); }

/* ---------- the plan: changing it ---------- */
/* A person and a row. Sections add up (one waiter can hold two sections, or the whole floor when the team is short);
   any other row moves the person there. Tapping a section they already hold takes it away again. */
function putOn(p, st) {
  var i = p.st.indexOf(st);
  if (i >= 0) { if (p.st.length === 1) return 'same'; hist(); p.st.splice(i, 1); toast(p.n + ' is now on ' + stName(p.st)); return 'less'; }
  if (isSec(st) && p.st.length && p.st.every(isSec)) {
    if (p.st.length >= maxSt()) { toast(maxSt() + ' places at most per person'); return 'full'; }
    hist(); p.st.push(st); sortSt(p); toast(p.n + ' is on ' + stName(p.st)); return 'more';
  }
  hist(); var was = p.st.length; p.st = [st]; toast(p.n + (was ? ' moved to ' : ' is on ') + ST[st].label); return 'moved';
}
function moveTo(id, st) {
  var p = byId(F.work, id); if (!p) return;
  var r = putOn(p, st);
  if (r === 'same') { F.sel = null; return draw(); }
  if (r === 'full') return;
  F.sel = null; touch();
}
function wholeFloor(id) {
  var p = byId(F.work, id); if (!p) return;
  var keep = p.st.filter(function (s) { return !isSec(s); });
  if (keep.length + SECS.length > maxSt()) return toast(maxSt() + ' places at most per person');
  hist(); p.st = keep.concat(SECS); sortSt(p); toast(p.n + ' is on ' + stName(p.st)); touch();
}
function swap(a, b) { var p = byId(F.work, a), q = byId(F.work, b); if (!p || !q) return; hist(); var t = p.st; p.st = q.st; q.st = t; F.sel = null; toast(p.n + ' and ' + q.n + ' swapped'); touch(); }
function toggleSt(id, st) { var p = byId(F.work, id); if (!p) return; if (p.st.indexOf(st) < 0 && p.st.length >= maxSt()) return toast(maxSt() + ' places at most per person'); hist(); var i = p.st.indexOf(st); if (i >= 0) p.st.splice(i, 1); else p.st.push(st); sortSt(p); touch(); }
function takeOff(id) { var p = byId(F.work, id); if (!p) return; hist(); if (p.ag || !onRota(id)) { F.work.people.splice(F.work.people.indexOf(p), 1); toast(p.n + ' removed'); } else { p.st = []; toast(p.n + ' is off the plan, waiting below'); } F.sel = null; touch(); }
function undo() { if (!F.hist.length) return; F.work = JSON.parse(F.hist.pop()); F.sel = null; toast('Undone'); touch(); }
function usePrev() {
  var pv = F.full[F.date] && F.full[F.date].prevFloor, a = pv && pv.areas && pv.areas[AREA]; if (!a) return;
  hist(); var n = 0;
  a.people.forEach(function (q) { if (q.ag) return; var p = byId(F.work, q.id); if (p) { p.st = q.st.filter(function (s) { return ST[s]; }); p.n = q.n; if (q.x) p.x = q.x; n++; } });
  toast(n ? n + ' people placed as on ' + dayShort(pv.date) : 'Nobody from that plan is on this day'); touch();
}
function doSend() {
  var btn = F.host.querySelector('[data-act="send"]'), fx = btn && window.MO ? MO.work(btn, 'Sending\u2026') : null; if (btn && !fx) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
  save(true).then(function (v) {
    var n = placed(areaOf(v.sent));
    toast('Sent \u00B7 ' + n + (n === 1 ? ' sees' : ' see') + ' their place' + (v.pushed ? ', ' + v.pushed + ' notified' : ''));
    draw(); paintHome(); if (window.PLAN) PLAN.paint(); if (window.MO) MO.ok(F.host.querySelector('[data-act="send"]'));
  }).catch(function (e) { toast('Plan not sent: ' + e.message); draw(); });
}

/* ---------- the plan: drawing it ---------- */
function status() {
  if (F.loading) return ['READING\u2026', 'off'];
  if (F.err) return ['NOT READ', 'bad'];
  var f = F.full[F.date] || {}, s = f.sent && areaOf(f.sent) ? f.sent : null;
  if (!mayPlan()) return s ? ['SENT ' + stamp(whenOf(s)), ''] : ['NOT SENT YET', 'off'];
  if (F.unsaved) return ['NOT SAVED', 'bad'];
  if (!s) return placed(F.work) ? [F.sug ? 'FROM THE ROTA \u00B7 NOT SENT' : 'DRAFT \u00B7 NOT SENT', 'bad'] : ['NOT SET', 'off'];
  return keyOf(areaOf(s)) === keyOf(F.work) ? ['SENT ' + stamp(whenOf(s)), ''] : ['CHANGED \u00B7 NOT SENT', 'bad'];
}
function chip(label, attrs, cls, sub) { return '<button type="button" class="pl-chip ' + (cls || '') + '" ' + attrs + '>' + esc(label) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; }
function boardHtml() {
  var w = F.work, sel = F.sel, pid = sel && sel.t === 'p' ? sel.id : null, me = pid && byId(w, pid), edit = mayPlan(), h = '';
  ORDER.forEach(function (st) {
    var here = w.people.filter(function (p) { return p.st.indexOf(st) >= 0; });
    if (!edit && !here.length) return;
    h += '<div class="fl-row' + (sel && sel.t === 's' && sel.id === st ? ' on' : '') + (me && me.st.indexOf(st) >= 0 ? ' mine' : '') + '" data-row="' + st + '">'
      + '<button type="button" class="fl-lab" style="border-left-color:' + ST[st].col + '" data-act="st" data-st="' + st + '"' + (edit ? '' : ' tabindex="-1" aria-disabled="true"') + ' aria-label="' + esc(ST[st].label + (here.length ? ': ' + here.map(function (p) { return p.n; }).join(', ') : ': nobody yet')) + '">' + esc(ST[st].label) + (ST[st].hint ? '<small>' + esc(ST[st].hint) + '</small>' : '') + '</button>'
      + '<div class="fl-ppl">' + (here.length ? here.map(function (p) {
        var sub = [hoursOf(p.id, F.date), p.x].filter(Boolean).join(' \u00B7 ') || (p.ag ? 'not on the rota' : '');
        return chip(p.n, 'data-act="pick" data-p="' + esc(p.id) + '"' + (edit ? '' : ' disabled') + ' aria-pressed="' + (pid === p.id) + '"', pid === p.id ? 'on' : '', sub);
      }).join('') : '<span class="fl-none">' + (pid ? 'Tap to put ' + esc(me ? me.n : '') + ' here' : 'Nobody yet') + '</span>') + '</div></div>';
  });
  return h || '<div class="fl-row" style="cursor:default"><div class="fl-ppl"><span class="fl-none">Nobody placed.</span></div></div>';
}
function panelHtml() {
  var h = '', sel = F.sel, w = F.work, f = F.full[F.date] || {}, s = f.sent && areaOf(f.sent) ? f.sent : null;
  if (F.loading) return '<p class="pl-hint">Reading the plan\u2026</p>';
  if (F.err) return '<p class="pl-hint">' + esc(F.err) + '</p><div class="pl-btns"><button type="button" class="pl-btn" data-act="retry">Try again</button></div>';
  if (!mayPlan()) return '<p class="pl-hint">' + (s ? 'Set by ' + esc(first(byOf(s) || 'a manager')) + '. Only a manager can change it.' : 'No floor plan has been sent for ' + esc(dayShort(F.date)) + ' yet. A manager sets it.') + '</p>';
  if (sel && sel.t === 'p' && byId(w, sel.id)) {
    var p = byId(w, sel.id);
    h += '<div class="pl-ph"><b>' + esc(p.n) + '</b> <span>' + (p.st.length ? esc(stName(p.st)) : 'not placed yet') + (p.ag ? ' \u00B7 not on the rota' : '') + '</span></div>';
    h += '<p class="pl-hint">Tap a row or a section on the drawing to put ' + esc(p.n) + ' there. ' + (p.st.length && p.st.every(isSec) ? 'Sections add up: tap another section and ' + esc(p.n) + ' covers it too. Tap one ' + esc(p.n) + ' already has to take it away.' : 'Or tap another person to swap.') + '</p>';
    h += '<div class="pl-lab">Places (tap to add or take away)</div><div class="pl-chips">' + (maxSt() >= SECS.length ? chip('Whole floor', 'data-act="all" aria-pressed="' + SECS.every(function (x) { return p.st.indexOf(x) >= 0; }) + '"', SECS.every(function (x) { return p.st.indexOf(x) >= 0; }) ? 'on' : '') : '') + ORDER.map(function (x) { return chip(ST[x].label, 'data-act="tog" data-st="' + x + '" aria-pressed="' + (p.st.indexOf(x) >= 0) + '"', p.st.indexOf(x) >= 0 ? 'on' : ''); }).join('') + '</div>';
    h += '<label class="pl-lab" for="fl-fx">Note next to the name</label><input id="fl-fx" class="pl-in" type="text" autocomplete="off" maxlength="30" placeholder="For example: closes, breaks, barback" value="' + esc(p.x || '') + '">';
    h += '<label class="pl-lab" for="fl-fname">Short name</label><input id="fl-fname" class="pl-in" type="text" autocomplete="off" maxlength="14" value="' + esc(p.n) + '">';
    h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="off">Take off the plan</button>' + (p.st.length && !p.ag ? '<button type="button" class="pl-btn" data-act="see">See ' + esc(p.n) + "'s phone</button>" : '') + '<button type="button" class="pl-btn k" data-act="done">Done</button></div>';
  } else if (sel && sel.t === 's') {
    var st = sel.id, here = w.people.filter(function (q) { return q.st.indexOf(st) >= 0; }), others = w.people.filter(function (q) { return q.st.indexOf(st) < 0; });
    h += '<div class="pl-ph"><b>' + esc(ST[st].label) + '</b> <span>' + (here.length ? esc(here.map(function (q) { return q.n; }).join(', ')) : 'nobody on it yet') + '</span></div>';
    if (others.length) h += '<div class="pl-lab">Put here</div><div class="pl-chips">' + others.map(function (q) { return chip(q.n, 'data-act="here" data-p="' + esc(q.id) + '"', '', q.st.length ? stName(q.st) : 'not placed'); }).join('') + '</div>';
    h += '<label class="pl-lab" for="fl-fextra">Someone not on the rota</label><div class="pl-add"><input id="fl-fextra" class="pl-in" type="text" autocomplete="off" placeholder="Name, for example a trial shift" maxlength="14"><button type="button" class="pl-btn k sm" data-act="extra">Add</button></div>';
    h += '<div class="pl-btns"><button type="button" class="pl-btn k" data-act="done">Done</button></div>';
  } else {
    var tray = w.people.filter(function (q) { return !q.st.length; }), gone = w.people.filter(function (q) { return q.st.length && !q.ag && !onRota(q.id); }), pl = placed(w), pv = f.prevFloor && f.prevFloor.areas && f.prevFloor.areas[AREA];
    if (!w.people.length) return '<p class="pl-hint">Nobody front of house is on the rota for ' + esc(dayLong(F.date)) + ', so there is no plan to set.</p>';
    if (pv && (!pl || F.sug)) h += '<div class="pl-btns" style="margin-top:0"><button type="button" class="pl-btn" data-act="prev">Start from the plan of ' + esc(dayShort(f.prevFloor.date)) + '</button></div>';
    if (tray.length) h += '<div class="pl-lab warn">Not placed yet: tap a name, then a row</div><div class="pl-chips">' + tray.map(function (q) { return chip(q.n, 'data-act="pick" data-p="' + esc(q.id) + '"', 'wait', hoursOf(q.id, F.date)); }).join('') + '</div>';
    else h += '<p class="pl-hint">Tap a person to move or swap them, add a note, or give them more sections.</p>';
    if (F.sug) h += '<p class="pl-hint sm">Managers, host, bar, Cantina and Cinco are filled in from the rota. Check them, then place the sections.</p>';
    if (gone.length) h += '<div class="pl-lab warn">On the plan but no longer on the rota this day</div><div class="pl-chips">' + gone.map(function (q) { return chip(q.n, 'data-act="pick" data-p="' + esc(q.id) + '"', 'wait', stName(q.st)); }).join('') + '</div>';
    h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="undo"' + (F.hist.length ? '' : ' disabled') + '>Undo</button></div>';
    var same = s && keyOf(areaOf(s)) === keyOf(w);
    h += '<div class="pl-btns"><button type="button" class="pl-btn k big" data-act="send"' + (same || !pl ? ' disabled' : '') + '>' + (same ? 'Sent to the team \u00B7 ' + esc(stamp(whenOf(s))) : (!pl ? 'Place people first' : (s ? 'Send the change to the team' : 'Send to the team'))) + '</button></div>';
    if (!same && pl) h += '<p class="pl-hint sm">' + (tray.length ? esc(tray.map(function (q) { return q.n; }).join(', ')) + (tray.length === 1 ? ' has' : ' have') + ' no place yet. ' : '') + 'Nobody sees this until you send it.</p>';
  }
  return h;
}
function daysHtml() {
  var t = today(), h = '';
  for (var i = 0; i < 7; i++) {
    var d = addDays(t, i), s = sentOf(d), b = F.briefs[d], dr = F.full[d] && areaOf(F.full[d]);
    var on = F.tab === 'brief' ? (b ? 's' : (F.bfull[d] && F.bfull[d].f ? 'd' : '')) : (s ? 's' : (dr && placed(dr) ? 'd' : ''));
    h += '<button type="button" class="pl-day" data-fld="' + d + '" aria-pressed="' + (d === F.date) + '" aria-label="' + esc(dayLong(d)) + (on === 's' ? (F.tab === 'brief' ? ', sheet shared' : ', plan sent') : '') + '"><span>' + (i ? esc(dayShort(d)) : 'Today') + '</span><i class="' + on + '"></i></button>';
  }
  return h;
}
function drawStatus() { var e = F.host && F.host.querySelector('.pl-st'); if (!e) return; var s = F.tab === 'brief' ? statusB() : status(); e.textContent = s[0]; e.className = 'pl-st ' + s[1]; }
function draw() {
  var host = F.host; if (!host) return;
  host.querySelector('.pl-days').innerHTML = daysHtml();
  var tabs = host.querySelectorAll('.fl-tab'); for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-tab') === F.tab);
  host.querySelector('.pl-ttl').textContent = (F.tab === 'brief' ? 'Briefing sheet \u00B7 ' : 'Front of house \u00B7 ') + (F.date === today() ? 'today' : dayLong(F.date));
  drawStatus();
  var body = host.querySelector('.fl-body');
  if (F.tab === 'brief') return drawB(body);
  var act = document.activeElement, keep = act && body.contains(act) && /^(INPUT|TEXTAREA)$/.test(act.tagName) ? act.id : '';
  if (!body.querySelector('.fl-board')) { body.innerHTML = '<div class="fl-grid"><div><div class="fl-rooms" role="group" aria-label="Which room to show"></div><div class="pl-paper fl-paper"><svg></svg></div>' + ZB + '<div class="fl-board"></div></div><div class="pl-panel"></div></div>'; keep = ''; F.ctx = null; }
  var board = body.querySelector('.fl-board'), panel = body.querySelector('.pl-panel'), paper = body.querySelector('.fl-paper'), a = F.work;
  var rooms = body.querySelector('.fl-rooms'), room = ROOMS[F.room] ? F.room : 'cocina';
  var zb = body.querySelector('.fl-zb');
  board.hidden = paper.hidden = rooms.hidden = zb.hidden = !a || !!F.err || !a.people.length;
  rooms.innerHTML = RORDER.map(function (r) { var n = a ? a.people.filter(function (q) { return q.st.some(function (x) { return ROOMS[r].has(x); }); }).length : 0; return '<button type="button" class="fl-room" data-act="room" data-room="' + r + '" aria-pressed="' + (r === room) + '">' + ROOMS[r].label + (n ? ' <i>' + n + '</i>' : '') + '</button>'; }).join('');
  board.className = 'fl-board' + (F.sel && F.sel.t === 'p' ? ' fl-pick' : '') + (mayPlan() ? '' : ' fl-ro');
  if (a && !board.hidden) board.innerHTML = boardHtml();
  if (!keep) panel.innerHTML = panelHtml();
  if (!a || paper.hidden) return;
  need().then(function () {
    if (F.host !== host || F.work !== a || F.tab !== 'plan') return;
    var svg = paper.querySelector('svg'), fresh = !F.ctx || F.ctx.svg !== svg || F.ctx.room !== room;
    if (fresh) { F.ctx = ROOMS[room].make(svg); F.ctx.room = room; if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (F.host === host && F.work && F.tab === 'plan') draw(); }); }
    var sel = F.sel, p = sel && sel.t === 'p' ? byId(a, sel.id) : null;
    var opt = { mine: p ? p.st : (sel && sel.t === 's' ? [sel.id] : []), sel: p ? p.id : null };
    ROOMS[room].render(F.ctx, a, opt); paper._fl = { room: room, a: a, o: opt };
    svg.setAttribute('class', (p ? 'fl-picking' : '') + (mayPlan() ? '' : ' fl-ro'));
  }).catch(function () { if (F.host === host) paper.hidden = zb.hidden = true; }); // no drawing: the rows below say the same
}
function onBody(e) {
  if (F.tab === 'brief') return onB(e);
  var b = e.target.closest('[data-act]'), row = e.target.closest('.fl-row'), zn = e.target.closest('.fl-zn'), sel = F.sel, w = F.work, p, id;
  if (zn && F.host) row = F.host.querySelector('.fl-row[data-row="' + zn.getAttribute('data-st') + '"]');
  if (!w) { if (b && b.getAttribute('data-act') === 'retry') load(F.date); return; }
  if (!b && row && mayPlan()) { b = row.querySelector('.fl-lab'); }
  if (!b) return;
  var a = b.getAttribute('data-act');
  var act = document.activeElement; // a phone keeps the typing field focused when a button is tapped: let it go, so the panel can be drawn again
  if (act && act !== b && /^(INPUT|TEXTAREA)$/.test(act.tagName) && a !== 'extra') act.blur();
  if (a === 'retry') return load(F.date);
  if (a === 'room') { F.room = b.getAttribute('data-room'); return draw(); }
  if (!mayPlan()) return;
  if (a === 'pick') { id = b.getAttribute('data-p'); if (sel && sel.t === 'p' && sel.id !== id) return swap(sel.id, id); F.sel = sel && sel.t === 'p' && sel.id === id ? null : { t: 'p', id: id }; return draw(); }
  if (a === 'st') { var st = b.getAttribute('data-st'); if (sel && sel.t === 'p') return moveTo(sel.id, st); F.sel = sel && sel.t === 's' && sel.id === st ? null : { t: 's', id: st }; return draw(); }
  if (a === 'tog' && sel) return toggleSt(sel.id, b.getAttribute('data-st'));
  if (a === 'all' && sel) { p = byId(w, sel.id); if (p && SECS.every(function (x) { return p.st.indexOf(x) >= 0; })) { hist(); p.st = p.st.filter(function (x) { return !isSec(x); }); toast(p.n + (p.st.length ? ' is now on ' + stName(p.st) : ' is off the sections')); return touch(); } return wholeFloor(sel.id); }
  if (a === 'off' && sel) return takeOff(sel.id);
  if (a === 'see' && sel) return previewAs(sel.id);
  if (a === 'done') { F.sel = null; return draw(); }
  if (a === 'here' && sel) { p = byId(w, b.getAttribute('data-p')); if (!p) return; var r = putOn(p, sel.id); return r === 'full' || r === 'same' ? undefined : touch(); }
  if (a === 'extra' && sel) {
    var inp = F.host.querySelector('#fl-fextra'), n = inp ? inp.value.trim().slice(0, 14) : ''; if (!n) { if (inp) inp.focus(); return toast('Type a name first'); }
    hist(); id = 'x' + Date.now().toString(36); w.people.push({ id: id, n: n, st: [sel.id], ag: 1, c: 1 }); if (inp) inp.blur(); toast(n + ' added to ' + ST[sel.id].label); return touch();
  }
  if (a === 'undo') return undo();
  if (a === 'prev') return usePrev();
  if (a === 'send') return doSend();
}
function onBodyInput(e) {
  if (F.tab === 'brief') return onBInput(e);
  var t = e.target, sel = F.sel; if (!sel || !F.work || sel.t !== 'p') return;
  var p = byId(F.work, sel.id); if (!p) return;
  if (t.id === 'fl-fx') { p.x = t.value.slice(0, 30); touch(); }
  if (t.id === 'fl-fname') { var n = t.value.trim().slice(0, 14); if (!n) return; p.n = n; if (!p.ag) nickSave(p.id, n); touch(); }
}

/* ========== the briefing sheet ========== */
function needPdf() {
  if (window.BRIEFPDF) return Promise.resolve();
  if (!pdfP) pdfP = new Promise(function (ok, no) {
    var s = document.createElement('script'); s.src = 'briefpdf.js'; s.onload = function () { window.BRIEFPDF ? ok() : no(new Error('not loaded')); };
    s.onerror = function () { pdfP = null; no(new Error('offline')); }; document.head.appendChild(s);
  });
  return pdfP;
}
function bDemo(date) { return F.bdemo[date] || { date: date, canEdit: true, f: null, pub: null, upd: null, prev: null }; }
function valOf(f, k) { return f && f[k] != null && String(f[k]).trim() ? String(f[k]) : (DEF[k] || ''); }
function bKey(f) { var o = {}; FORM.forEach(function (r) { var v = String((f && f[r[0]]) || '').replace(/[ \t]+\n/g, '\n').replace(/\s+$/, ''); if (v && v !== DEF[r[0]]) o[r[0]] = v; }); return o; }
function loadB(date) {
  var tk = ++F.btoken;
  F.bw = null; F.berr = ''; F.bload = true; F.bdirty = false; drawStatus();
  var view = live() ? api({ fn: 'brief', date: date }) : Promise.resolve(clone(bDemo(date)));
  view.then(function (v) {
    if (tk !== F.btoken) return;
    F.bfull[date] = v; if (v.pub) F.briefs[date] = { at: v.pub.at, upd: v.upd || '' }; else delete F.briefs[date];
    F.bload = false; F.bw = clone(v.f || {}); draw();
  }).catch(function (e) { if (tk !== F.btoken) return; F.bload = false; F.berr = "Couldn't read the sheet: " + (e && e.message || 'no connection'); draw(); });
}
function sendB(body) {
  if (live()) return apiPost(body);
  var v = clone(bDemo(body.date)); v.f = clone(body.f); v.upd = today() + 'T' + new Date().toTimeString().slice(0, 5); v.by = myName() || 'You'; v.prev = null;
  if (body.share === true) v.pub = { at: v.upd, by: v.by }; if (body.share === false) v.pub = null;
  F.bdemo[body.date] = v; return Promise.resolve(Object.assign({ pushed: 0 }, clone(v)));
}
function saveB(share) {
  clearTimeout(F.bsaveT); F.bsaveT = 0;
  if (!F.bw || !mayBrief()) return Promise.resolve();
  var date = F.date, body = { fn: 'briefsave', date: date, f: bKey(F.bw) }; if (share !== undefined) body.share = share;
  F.bdirty = false; F.bsaving++; drawStatus();
  F.bchain = (F.bchain || Promise.resolve()).then(function () { return sendB(body); }).then(function (v) {
    F.bsaving--; F.bfull[date] = v; if (v.pub) F.briefs[date] = { at: v.pub.at, upd: v.upd || '' }; else delete F.briefs[date];
    F.bunsaved = false; if (F.date === date) drawStatus();
    return v;
  }, function (e) { F.bsaving--; F.bunsaved = true; if (F.date === date) drawStatus(); throw e; });
  var out = F.bchain; F.bchain = F.bchain.catch(function () {}); return out;
}
function flushB() { if (F.bsaveT || F.bdirty) saveB().catch(function () {}); }
function touchB() { F.bdirty = true; clearTimeout(F.bsaveT); F.bsaveT = setTimeout(function () { saveB().catch(function (e) { toast('Sheet not saved: ' + e.message); }); }, 1500); drawStatus(); }
function statusB() {
  if (F.bload) return ['READING\u2026', 'off'];
  if (F.berr) return ['NOT READ', 'bad'];
  var v = F.bfull[F.date] || {};
  if (!mayBrief()) return v.pub ? ['SHARED ' + stamp(v.pub.at), ''] : ['NOT SHARED YET', 'off'];
  if (F.bunsaved) return ['NOT SAVED', 'bad'];
  if (F.bdirty || F.bsaving) return ['SAVING\u2026', 'off'];
  if (v.pub) return ['SHARED ' + stamp(v.pub.at), ''];
  if (!v.f || !Object.keys(v.f).length) return ['NOT STARTED', 'off'];
  return ['DRAFT \u00B7 SAVED ' + stamp(v.upd), 'bad'];
}
/* the plan that goes on the sheet: the one being worked on for whoever sets it, the sent one for everyone else */
function planFor(date) {
  if (mayPlan() && F.date === date && F.work) return forSave(F.work);
  var v = F.full[date]; if (mayPlan() && v && areaOf(v)) return areaOf(v);
  var s = sentOf(date); return s ? s.areas[AREA] : { people: [], notes: [] };
}
function who(a, st, date) { return a.people.filter(function (p) { return p.st.indexOf(st) >= 0; }).map(function (p) { return { n: p.n, sub: [hoursOf(p.id, date), p.x].filter(Boolean).join(' \u00B7 ') }; }); }
function sheetData(date, f) {
  var a = planFor(date), line = function (st) { return who(a, st, date).map(function (p) { return p.n + (p.sub ? ' ' + p.sub : ''); }).join(' \u00B7 '); };
  return {
    title: 'Corrochios \u00B7 Restaurant', date: dayFull(date),
    staff: SHEET.map(function (g) { return { label: g[1], bg: g[2] || 'LBLUE', people: who(a, g[0], date) }; }),
    mgr: valOf(f, 'mgr') || line('mgr'), host: valOf(f, 'host') || line('host'), covers: valOf(f, 'covers'), res: valOf(f, 'res'), last: valOf(f, 'last'),
    service: valOf(f, 'service'), food: valOf(f, 'food'), bar: valOf(f, 'bar'),
    notes: NOTES.map(function (n) { return { label: n[1], text: valOf(f, n[0]), red: n[2] === 'red', grey: n[2] === 'grey' }; }),
    focus: valOf(f, 'focus'), dessert: { n: valOf(f, 'dn'), w: valOf(f, 'dw'), h: valOf(f, 'dh') },
    rem: [valOf(f, 'rem1'), valOf(f, 'rem2'), valOf(f, 'rem3')],
    events: valOf(f, 'events').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }); return p.length >= 3 ? [p[0], p.slice(1, -1).join(' | '), p[p.length - 1]] : (p.length === 2 ? [p[0], p[1], ''] : ['', p[0], '']); })
  };
}
/* the sheet on a phone: the same blocks and colours, stacked */
function rich(text) {
  return String(text || '').split('\n').map(function (ln) {
    var rr = window.BRIEFPDF ? BRIEFPDF.runs(ln) : [{ t: ln, b: 0 }];
    return '<div>' + rr.map(function (r) { return r.b ? '<b>' + esc(r.t) + '</b>' : esc(r.t); }).join('') + '</div>';
  }).join('');
}
function sheetHtml(d) {
  function row(lab, cls, val, vcls) { return '<div class="fl-sr"><div class="fl-sl ' + cls + '">' + esc(lab) + '</div><div class="fl-sv ' + (vcls || '') + '">' + val + '</div></div>'; }
  var h = '<div class="fl-sh"><h3>' + esc(d.title) + '<br><span style="font-weight:600;font-size:13px">' + esc(d.date) + '</span></h3>';
  h += row('Manager', 'n', '<b>' + esc(d.mgr) + '</b>') + row('Host', 'r', '<b>' + esc(d.host) + '</b>');
  h += '<div class="fl-kpi"><div>COVERS<b>' + esc(d.covers || '\u2013') + '</b></div><div>RESERVATIONS<b>' + esc(d.res || '\u2013') + '</b></div><div>LAST RES.<b>' + esc(d.last || '\u2013') + '</b></div></div>';
  d.staff.forEach(function (g) { h += row(g.label, g.bg === 'YEL' ? 'y' : (g.bg === 'GRN' ? 'g' : 'b'), g.people.map(function (p) { return '<div><b>' + esc(p.n) + '</b>' + (p.sub ? ' ' + esc(p.sub) : '') + '</div>'; }).join(''), 'c'); });
  h += row('General Service Notes', 'w', rich(d.service));
  if (d.food) h += row('Food Menu Notes', 'w', rich(d.food));
  if (d.bar) h += row('Bar Notes', 'w', rich(d.bar));
  h += '<h3 class="o">TONIGHT\u2019S NOTES \u00B7 RESTAURANT</h3>';
  d.notes.forEach(function (n) { if (n.text || !n.grey) h += row(n.label, n.red ? 'r' : (n.grey ? 'gr' : ''), rich(n.text)); });
  if (d.focus) { h += '<h3 class="o">FOCUS OF THE NIGHT</h3><div class="fl-sr"><div class="fl-sv fo">' + rich(d.focus) + '</div></div>'; }
  if (d.dessert.n || d.dessert.w || d.dessert.h) { h += '<h3 class="p">DESSERT COCKTAIL' + (d.dessert.n ? ' \u00B7 ' + esc(d.dessert.n) : '') + '</h3>' + row('What it is', 'pk', esc(d.dessert.w)) + row('How to sell it', 'pk', esc(d.dessert.h)); }
  h += '<h3 class="p">REMINDERS</h3>';
  ['During service', 'Allergens & admin', 'Closing'].forEach(function (t, i) { h += row(t, 'pk', d.rem[i].split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return '<div>\u2022 ' + esc(l) + '</div>'; }).join('')); });
  if (d.events.length) { h += '<h3 class="p">UPCOMING EVENTS</h3>'; d.events.forEach(function (e) { h += row(e[0] || '', 'w', '<b>' + esc(e[1]) + '</b>' + (e[2] ? ' \u00B7 ' + esc(e[2]) : '')); }); }
  return h + '</div>';
}
function fileName(date) { return date + '-Pre-shift-Briefing.pdf'; }
function makePdf(date, f) {
  return needPdf().then(function () {
    var r = BRIEFPDF.make(sheetData(date, f));
    return new File([r.bytes], fileName(date), { type: 'application/pdf' });
  });
}
function download(date, f) {
  return makePdf(date, f).then(function (file) {
    var url = URL.createObjectURL(file), a = document.createElement('a');
    a.href = url; a.download = file.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    toast('PDF saved: ' + file.name.slice(0, 22) + '\u2026');
  }).catch(function (e) { toast("PDF not made: " + (e && e.message || 'try again')); });
}
function canShare() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(1)], 'a.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } }
function share(date, f) {
  return makePdf(date, f).then(function (file) { return navigator.share({ files: [file], title: 'Pre-shift briefing ' + dayShort(date) }); })
    .catch(function (e) { if (e && e.name === 'AbortError') return; toast("Couldn't open sharing: saving the PDF"); return download(date, f); });
}
function openSheetFor(date, f, draft) {
  needPdf().catch(function () {}).then(function () {
    var h = '<div class="pl-sheet">' + (draft ? '<p class="pl-hint" style="margin:0 0 10px">Not shared yet. This is how the team will read it.</p>' : '') + sheetHtml(sheetData(date, f))
      + '<div class="pl-btns"><button type="button" class="pl-btn k" data-flpdf="' + date + '">Download PDF</button>' + (canShare() ? '<button type="button" class="pl-btn" data-flshare="' + date + '">Send the PDF</button>' : '') + '</div></div>';
    F.sheetF = { date: date, f: f };
    openSheet('Briefing \u00B7 ' + dayShort(date), h);
  });
}
function field(r, f, auto) {
  var k = r[0], v = valOf(f, k), id = 'fl-b-' + k, ph = k === 'mgr' || k === 'host' ? (auto[k] ? 'From the plan: ' + auto[k] : 'Name and hours') : (r[4] ? 'e.g. ' + r[4] : '');
  var h = '<div class="fl-f"><label for="' + id + '">' + esc(r[1]) + '</label>';
  if (r[2] === 'ta') h += '<textarea id="' + id + '" class="pl-in" data-bk="' + k + '" rows="' + Math.max(2, Math.min(12, v.split('\n').length + 1)) + '" placeholder="' + esc(ph) + '">' + esc(v) + '</textarea>';
  else h += '<input id="' + id + '" class="pl-in" data-bk="' + k + '" type="text" autocomplete="off" ' + (k === 'covers' || k === 'res' ? 'inputmode="numeric" ' : '') + 'placeholder="' + esc(ph) + '" value="' + esc(v) + '">';
  return h + (r[3] ? '<small>' + esc(r[3]) + '</small>' : '') + '</div>';
}
function formHtml() {
  var v = F.bfull[F.date] || {}, f = F.bw, edit = mayBrief(), h = '';
  if (F.bload) return '<p class="pl-hint">Reading the sheet\u2026</p>';
  if (F.berr) return '<p class="pl-hint">' + esc(F.berr) + '</p><div class="pl-btns"><button type="button" class="pl-btn" data-act="bretry">Try again</button></div>';
  if (!edit) {
    if (!v.pub) return '<p class="pl-hint">No briefing sheet has been shared for ' + esc(dayShort(F.date)) + ' yet.</p>';
    return '<div class="pl-btns" style="margin-top:0"><button type="button" class="pl-btn k" data-act="bsee">Read the sheet</button><button type="button" class="pl-btn" data-act="bpdf">Download PDF</button></div>';
  }
  var a = planFor(F.date), auto = {};
  ['mgr', 'host'].forEach(function (st) { auto[st] = who(a, st, F.date).map(function (p) { return p.n + (p.sub ? ' ' + p.sub : ''); }).join(' \u00B7 '); });
  var empty = !Object.keys(bKey(f)).length;
  h += '<div class="pl-btns" style="margin-top:0"><button type="button" class="pl-btn" data-act="bsee">See the sheet</button><button type="button" class="pl-btn" data-act="bpdf">Download PDF</button></div>';
  if (v.prev && v.prev.f && empty) h += '<div class="pl-btns"><button type="button" class="pl-btn" data-act="bprev">Start from the sheet of ' + esc(dayShort(v.prev.date)) + '</button></div><p class="pl-hint sm">Copies the service, food and bar notes, the blocked tables and the reminders. Tonight\u2019s bookings stay empty.</p>';
  h += '<p class="pl-hint">The staff column comes from the floor plan' + (placed(a) ? ' (' + placed(a) + ' placed)' : ': nobody is placed yet, so it prints empty') + '. Everything saves by itself as you type.</p>';
  h += '<div class="fl-2">' + field(FORM[0], f, auto) + field(FORM[1], f, auto) + '</div>';
  h += '<div class="fl-3">' + field(FORM[2], f, auto) + field(FORM[3], f, auto) + field(FORM[4], f, auto) + '</div>';
  for (var i = 5; i < FORM.length; i++) h += field(FORM[i], f, auto);
  h += '<div class="pl-btns"><button type="button" class="pl-btn k big" data-act="bshare"' + (v.pub ? ' disabled' : '') + '>' + (v.pub ? 'Shared with the team \u00B7 ' + esc(stamp(v.pub.at)) : 'Share with the team') + '</button></div>';
  h += v.pub ? '<p class="pl-hint sm">The team reads it in their app. Changes you make now show at once. <button type="button" class="pl-btn sm" style="min-height:44px;margin-left:6px" data-act="bunshare">Stop sharing</button></p>'
    : '<p class="pl-hint sm">Until you share it, only supervisors and managers see this sheet. Sharing tells everyone front of house on that day\u2019s rota once.</p>';
  return h;
}
function drawB(body) {
  if (!F.bw && !F.bload && !F.berr) return loadB(F.date);
  var act = document.activeElement;
  if (act && body.contains(act) && /^(INPUT|TEXTAREA)$/.test(act.tagName) && body.querySelector('.fl-form')) return; // typing: leave the form alone
  body.innerHTML = '<div class="fl-form">' + formHtml() + '</div>';
  var ta = body.querySelectorAll('textarea'); for (var i = 0; i < ta.length; i++) grow(ta[i]);
}
function grow(t) { t.style.height = 'auto'; t.style.height = Math.max(72, t.scrollHeight + 4) + 'px'; } // a box as tall as its text
function curF() { return mayBrief() && F.bw ? F.bw : ((F.bfull[F.date] || {}).f || {}); }
function onB(e) {
  var b = e.target.closest('[data-act]'); if (!b) return; var a = b.getAttribute('data-act'), v = F.bfull[F.date] || {};
  var act = document.activeElement; if (act && act !== b && /^(INPUT|TEXTAREA)$/.test(act.tagName)) act.blur();
  if (a === 'bretry') return loadB(F.date);
  if (a === 'bsee') return openSheetFor(F.date, curF(), mayBrief() && !v.pub);
  if (a === 'bpdf') return download(F.date, curF());
  if (!mayBrief() || !F.bw) return;
  if (a === 'bprev' && v.prev && v.prev.f) { ['service', 'food', 'bar', 'blocked', 'rem1', 'rem2', 'rem3'].forEach(function (k) { if (v.prev.f[k]) F.bw[k] = v.prev.f[k]; }); toast('Copied from ' + dayShort(v.prev.date)); touchB(); return draw(); }
  if (a === 'bshare') {
    if (window.MO) MO.work(b, 'Sharing\u2026'); else { b.disabled = true; b.textContent = 'Sharing\u2026'; }
    return saveB(true).then(function (r) { toast('Shared with the team' + (r.pushed ? ' \u00B7 ' + r.pushed + ' notified' : '')); draw(); paintHome(); if (window.MO) MO.ok(F.host.querySelector('[data-act="bshare"]')); }).catch(function (er) { toast('Not shared: ' + er.message); draw(); });
  }
  if (a === 'bunshare') return saveB(false).then(function () { toast('No longer shared with the team'); draw(); paintHome(); }).catch(function (er) { toast('Not changed: ' + er.message); draw(); });
}
function onBInput(e) {
  var t = e.target, k = t.getAttribute && t.getAttribute('data-bk'); if (!k || !F.bw || !mayBrief()) return;
  F.bw[k] = t.value; if (t.tagName === 'TEXTAREA') grow(t); touchB();
}

/* ---------- mounting the card (Today, for supervisors and managers) ---------- */
function mount(host) {
  if (F.host === host && host.firstChild) { draw(); return; }
  F.host = host;
  host.innerHTML = '<div class="pl-days" role="group" aria-label="Pick a day"></div>'
    + '<div class="fl-tabs" role="tablist"><button type="button" class="fl-tab" role="tab" data-tab="plan" aria-selected="true">Sections</button><button type="button" class="fl-tab" role="tab" data-tab="brief" aria-selected="false">Briefing sheet</button></div>'
    + '<div class="pl-bar"><span class="pl-ttl"></span><span class="pl-st" role="status"></span></div><div class="fl-body"></div>';
  host.querySelector('.pl-days').addEventListener('click', function (e) { var b = e.target.closest('[data-fld]'); if (b && b.getAttribute('data-fld') !== F.date) load(b.getAttribute('data-fld')); });
  host.querySelector('.fl-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b || b.getAttribute('data-tab') === F.tab) return;
    flush(); flushB(); F.tab = b.getAttribute('data-tab'); F.sel = null; host.querySelector('.fl-body').innerHTML = ''; draw();
  });
  var body = host.querySelector('.fl-body');
  body.addEventListener('click', onBody); body.addEventListener('input', onBodyInput);
  load(F.date && F.date >= today() ? F.date : today());
}
function unmount(host) { if (F.host === host) { flush(); flushB(); F.host = null; } host.innerHTML = ''; }

/* ---------- a person's Home: their section, and the briefing ---------- */
function paintHome() {
  var h2 = document.getElementById('eh-foh-h'), box = document.getElementById('eh-foh'), bh = document.getElementById('eh-brief-h'), bb = document.getElementById('eh-brief');
  if (!h2 || !box || !bh || !bb) return;
  var emp = isEmp(), x = emp ? nextMine() : null;
  h2.hidden = box.hidden = !x;
  if (!x) { box.innerHTML = ''; box._k = ''; }
  else {
    var k = x.date + '|' + keyOf(x.sent.areas[AREA]) + '|' + whenOf(x.sent);
    if (box._k !== k || !box.firstChild) { box._k = k; h2.textContent = x.date === today() ? 'Your section today' : 'Your place on ' + dayShort(x.date); box.innerHTML = cardHtml(x.sent.areas[AREA], x.me, x.date, x.sent); roMap(box.querySelector('.fl-map'), x.sent.areas[AREA], x.me.id); }
  }
  // the sheet is for front of house: shown on a day this person works outside the kitchen (or when that day's rota is not known here)
  var t = today(), bd = emp ? Object.keys(F.briefs).sort().filter(function (d) { var sh = shiftsOf(d); return d >= t && (!sh || sh.some(function (s) { return !s.open && isMe(s.emp) && venueOf(s) !== 'Kitchen'; })); })[0] : null;
  bh.hidden = bb.hidden = !bd;
  if (!bd) { bb.innerHTML = ''; bb._k = ''; return; }
  var bk = bd + '|' + F.briefs[bd].at + '|' + F.briefs[bd].upd;
  if (bb._k === bk && bb.firstChild) return;
  bb._k = bk; bh.textContent = bd === t ? "Today's briefing" : 'Briefing for ' + dayShort(bd);
  bb.innerHTML = '<p class="pl-hint" style="margin:0">Reading the briefing\u2026</p>';
  var view = live() ? api({ fn: 'brief', date: bd }) : Promise.resolve(clone(bDemo(bd)));
  Promise.all([view, ensureDay(bd)]).then(function (r) {
    var v = r[0]; if (bb._k !== bk) return;
    F.bfull[bd] = v;
    if (!v.f) { bh.hidden = bb.hidden = true; return; }
    var f = v.f, focus = valOf(f, 'focus').split('\n').filter(function (l) { return l.trim(); }).slice(0, 4);
    var h = '<div class="pl-hero"><div class="pl-e">' + esc((bd === t ? 'TODAY' : dayLong(bd).toUpperCase()) + ' \u00B7 PRE-SHIFT BRIEFING') + '</div>';
    h += '<div class="fl-heroK"><div><b>' + esc(valOf(f, 'covers') || '\u2013') + '</b>COVERS</div><div><b>' + esc(valOf(f, 'res') || '\u2013') + '</b>RESERVATIONS</div><div><b>' + esc(valOf(f, 'last') || '\u2013') + '</b>LAST RES.</div></div>';
    h += focus.map(function (l) { return '<div class="pl-stamp">' + esc(l) + '</div>'; }).join('');
    h += '<div class="pl-by">Shared by ' + esc(first(v.pub && v.pub.by || 'a manager')) + ' \u00B7 ' + esc(stamp(v.pub && v.pub.at)) + (v.upd && v.pub && v.upd > v.pub.at ? ' \u00B7 updated ' + esc(stamp(v.upd)) : '') + '</div></div>';
    h += '<div class="pl-btns" style="margin-top:0"><button type="button" class="pl-btn k" data-flread="' + bd + '">Read the sheet</button><button type="button" class="pl-btn" data-flpdf="' + bd + '">Download PDF</button></div>';
    bb.innerHTML = h;
  }).catch(function () { if (bb._k === bk) { bb._k = ''; bb.innerHTML = '<p class="pl-hint" style="margin:0">The briefing could not be read. It will try again when you open the app.</p>'; } });
}
function paint() {
  var h2 = document.getElementById('foh-h'), f = document.getElementById('f-foh'), card = document.getElementById('fl-card');
  if (!h2 || !f || !card) return;
  var emp = isEmp(), off = live() && !F.has;
  h2.hidden = f.hidden = emp || off; // supervisors and managers: on Today
  if (emp || off) { if (card.firstChild) unmount(card); }
  else mount(card);
  paintHome();
}

/* ---------- the app talks to this part through these ---------- */
window.FOH = {
  /* what came with the week: sent plans, shared sheets, and what this person may set */
  setWeek: function (p) {
    if (!p) return;
    if (p.plans) for (var d in p.plans) F.plans[d] = p.plans[d];
    if (p.briefs) { F.has = true; for (var b in p.briefs) F.briefs[b] = p.briefs[b]; }
    if (p.canFloor !== undefined) F.canFloor = !!p.canFloor;
    if (p.stMax) F.stMax = Math.max(3, Math.min(11, Number(p.stMax) || 3));
    if (p.canBrief !== undefined) F.canBrief = !!p.canBrief;
  },
  paint: function () { try { paint(); } catch (e) { if (window.console) console.warn('foh', e); } },
  /* the section next to a shift on someone's own schedule */
  tag: function (date) { try { var s = sentOf(date), m = s && meIn(s.areas[AREA]); return m ? '<button type="button" class="pl-tag" data-flday="' + esc(date) + '" aria-label="Your place: ' + esc(stName(m.st)) + '. Open the floor plan">' + esc(stName(m.st)) + '</button>' : ''; } catch (e) { return ''; } },
  openDay: openDay,
  _: F, ST: ST, DEF: DEF, sheetData: sheetData
};
document.addEventListener('click', function (e) {
  var t = e.target.closest && e.target.closest('[data-flday],[data-flread],[data-flpdf],[data-flshare]'); if (!t) return;
  if (t.hasAttribute('data-flday')) { e.stopPropagation(); e.preventDefault(); return openDay(t.getAttribute('data-flday')); }
  var d = t.getAttribute('data-flread') || t.getAttribute('data-flpdf') || t.getAttribute('data-flshare');
  var f = F.sheetF && F.sheetF.date === d && !t.hasAttribute('data-flread') && t.closest('#xm-body') ? F.sheetF.f : (mayBrief() && F.date === d && F.bw ? F.bw : ((F.bfull[d] || {}).f || {}));
  if (t.hasAttribute('data-flread')) return openSheetFor(d, f, false);
  if (t.hasAttribute('data-flshare')) return share(d, f);
  download(d, f);
}, true);
window.addEventListener('pagehide', function () { flush(); flushB(); });
})();
