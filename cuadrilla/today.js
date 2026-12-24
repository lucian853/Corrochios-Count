/* La Cuadrilla · the Today page for supervisors and managers (v0.35)
   Today sits beside tomorrow, and the page leads with the day that matters now:
   until the last person finishes that is today, after that it is tomorrow.
   1. One card per day: open or closed, who comes in first, when the floor and bar team starts, who is last out,
      the whole team in role colours, the day's notes, and the money (managers only).
   2. The week in seven small tiles.
   3. "Ready for …?": the rota, kitchen plan, floor plan, briefing sheet and day notes of the leading day.
   A day reads "Closed day" when people are on the rota but nobody serves: no waiter, no host and no chef.
   Everything here is read from what the app already holds. Nothing is written, and Deputy is never touched.
   This file reads the app's own helpers (WEEK, LIVE, today, api, venueOf, rkOf, bFromWeek …) when called. */
(function () {
'use strict';

var CSS = [
'.td-week,.td-seg{display:none}',
'#td2[hidden]{display:none}',
'#v-tonight.td2on #hero,#v-tonight.td2on #tiles{display:none}',
'#v-tonight.td2on .td-seg{display:flex;margin:0 0 12px}',
'#v-tonight.td2on .td-seg button{flex:1;justify-content:center;padding:9px 8px;font-size:13px}',
'.td-grid{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}',
'.td-card{position:relative;min-width:0;background:var(--card,var(--glass));border:1px solid var(--line);border-radius:16px;padding:18px;--tdg:var(--good);--tdw:var(--warn);--tdl:rgba(128,128,128,.32)}',
'.td-card.lead{background:linear-gradient(180deg,var(--heroa,#262626),var(--herob,#111) 60%);color:var(--herotx,#fff);border-color:transparent;--tdg:#7BE0AE;--tdw:#FF8F98;--tdl:rgba(255,255,255,.2)}',
'html[data-theme=ledger-night] .td-card.lead{--tdg:#2F6F46;--tdw:#C8102E;--tdl:rgba(0,0,0,.2)}',
'.td-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
'.td-hd .k{font:700 11px var(--mono,monospace);letter-spacing:.14em;text-transform:uppercase;opacity:.74}',
'.td-pill{margin-left:auto;border:1.5px solid currentColor;border-radius:6px;padding:3px 8px;font:700 10.5px var(--mono,monospace);letter-spacing:.12em;text-transform:uppercase;white-space:nowrap}',
'.td-pill.open{color:var(--tdg)}.td-pill.shut{opacity:.8}',
'.td-h{font:650 20px/1.3 var(--disp);letter-spacing:-.01em;margin:12px 0 2px}',
'.td-now{font-size:13px;font-weight:600;opacity:.82;margin-top:4px}',
'.td-now b.w{color:var(--tdw)}',
'.td-moms{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:8px;margin:14px 0 2px}',
'.td-mom{border:1px solid var(--tdl);border-radius:10px;padding:10px 12px;min-width:0}',
'.td-mom b{display:block;font:600 17px var(--mono,monospace)}',
'.td-mom span{display:block;font-size:12.5px;font-weight:650;margin-top:3px}',
'.td-mom i{display:block;font-style:normal;font-size:11.5px;opacity:.7;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.td-groups{columns:2 230px;column-gap:24px;margin-top:8px}',
'.td-g{min-width:0;break-inside:avoid}',
'.td-g .k,.td-notes .k{font:700 10.5px var(--mono,monospace);letter-spacing:.14em;text-transform:uppercase;opacity:.66;margin:12px 0 7px}',
'.td-chips{display:flex;flex-wrap:wrap;gap:6px}',
'.td-p{display:inline-flex;align-items:baseline;gap:7px;max-width:100%;padding:5px 9px;border-radius:7px;background:var(--rt,var(--glass-2));color:var(--txt);font-size:13px;line-height:1.25}',
'.td-p b{font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.td-p span{font:500 12px var(--mono,monospace);white-space:nowrap;opacity:.86}',
'.td-p .st{flex:none;align-self:center;width:8px;height:8px;border-radius:50%}',
'.td-p .st.in{background:var(--good)}.td-p .st.late{background:#D98A00}.td-p .st.miss{background:var(--warn)}.td-p .st.done{background:transparent;border:1.5px solid currentColor;opacity:.6}',
'.td-p.odd{outline:1.5px dashed var(--tdw);outline-offset:-1.5px}',
'.td-p.open{background:transparent;border:1.5px dashed var(--tdw);color:var(--tdw);padding:4px 8px}',
'.td-p.open span{opacity:1}',
'.td-notes ul{list-style:none;margin:0;padding:0;display:grid;gap:5px}',
'.td-notes li{font-size:13px;line-height:1.35;display:flex;gap:8px;align-items:baseline}',
'.td-notes em{flex:none;font:700 10px var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase;font-style:normal;border:1px solid var(--tdl);border-radius:5px;padding:2px 5px}',
'.td-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 14px;margin-top:16px;padding-top:12px;border-top:1px solid var(--tdl)}',
'.td-s .k{font:700 10.5px var(--mono,monospace);letter-spacing:.14em;text-transform:uppercase;opacity:.66}',
'.td-s .v{font:600 24px var(--mono,monospace);letter-spacing:-.02em;margin:5px 0 3px;font-variant-numeric:tabular-nums}',
'.td-s .v.g{color:var(--tdg)}.td-s .v.r{color:var(--tdw)}',
'.td-s .s{font-size:12px;opacity:.74}',
'.td-ft{display:flex;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1px solid var(--tdl);font-size:13px}',
'.td-ft b{font-family:var(--mono,monospace);font-weight:700}',
'.td-links{display:flex;gap:4px 18px;flex-wrap:wrap;margin-top:8px}',
'.td-link{appearance:none;background:none;border:0;color:inherit;font:700 13px var(--disp);padding:8px 0;min-height:36px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}',
'.td-d{appearance:none;display:block;text-align:left;min-width:0;border:1px solid var(--line);background:var(--card,var(--glass));color:var(--txt);border-radius:10px;padding:8px 10px 9px;cursor:pointer;font-family:var(--disp)}',
'.td-d .dw{display:flex;justify-content:space-between;align-items:baseline;font:700 10px var(--mono,monospace);letter-spacing:.12em;text-transform:uppercase;opacity:.72}',
'.td-d .dw b{font:600 14px var(--mono,monospace);letter-spacing:0;opacity:1}',
'.td-d .ds{display:block;font-size:13px;font-weight:750;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.td-d .dx{display:block;font-size:11.5px;color:var(--dim);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.td-d .dx.w{color:var(--warn);font-weight:700}',
'.td-d.none{background:repeating-linear-gradient(135deg,transparent 0 7px,rgba(128,128,128,.1) 7px 8px);color:var(--dim)}',
'.td-d.none .dw{opacity:1}',
'.td-d.now{border:2px solid var(--txt);padding:7px 9px 8px}',
'.td-d.lead{background:var(--herob,#111);color:var(--herotx,#fff);border-color:transparent}',
'.td-d.lead .dx{color:inherit;opacity:.74}',
'.td-ready{margin-top:12px;background:var(--card,var(--glass));border:1px solid var(--line);border-radius:16px;padding:14px 16px 16px}',
'.td-rh{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap}',
'.td-rh .k{font:700 11px var(--mono,monospace);letter-spacing:.14em;text-transform:uppercase}',
'.td-cnt{font:700 10.5px var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--line);border-radius:99px;padding:3px 9px;background:var(--field)}',
'.td-rh #wkbud{margin:0 0 0 auto;padding:0;border:0;background:none;flex:0 1 auto;font-size:13px;gap:6px 10px}',
'.td-rh #wkbud .k,.td-rh #wkbud .msbar{display:none}.td-rh #wkbud .t{flex:0 1 auto}.td-rh #wkbud .go{text-decoration:underline;text-underline-offset:3px}',
'.td-rt{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:12px}',
'.td-r{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 10px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-width:0}',
'.td-r .tk{grid-row:1 / span 2;width:26px;height:26px;border-radius:50%;border:1.5px dashed var(--faint);display:grid;place-items:center;color:transparent}',
'.td-r .tk svg{width:14px;height:14px}',
'.td-r b{font-size:14px;font-weight:750;min-width:0}',
'.td-r .s{grid-column:2;font-size:12.5px;color:var(--dim);min-width:0}',
'.td-r .btn{grid-column:3;grid-row:1 / span 2;min-width:74px;justify-content:center}',
'.td-r.ok{background:var(--goodbg);border-color:transparent}',
'.td-r.ok .tk{background:var(--good);border:0;color:#fff}',
'.td-r.na{opacity:.62}',
'.td-rnone{margin-top:10px;font-size:14px;color:var(--dim)}',
'.td-wait{font-size:14px;opacity:.7;margin-top:12px}',
'@media(max-width:899px){',
'  #v-tonight.td2on[data-pane=td] #td-tm,#v-tonight.td2on[data-pane=tm] #td-td,#v-tonight.td2on[data-pane=wk] #td-td,#v-tonight.td2on[data-pane=wk] #td-tm{display:none}',
'  #v-tonight.td2on[data-pane=wk] .td-week{display:grid;gap:6px;margin-bottom:12px}',
'  .td-week .td-d{display:grid;grid-template-columns:74px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;min-height:48px}',
'  .td-week .td-d.now{padding:9px 11px}',
'  .td-week .td-d .dw{display:block;font-size:11px}.td-week .td-d .dw b{margin-left:6px}',
'  .td-week .td-d .ds{margin:0;font-size:14px}.td-week .td-d .dx{margin:0;font-size:12.5px}',
'}',
'@media(min-width:900px){',
'  .td-top{display:flex;align-items:flex-end;gap:28px;margin-bottom:14px}',
'  .td-top .greet{margin-bottom:0;flex:0 1 auto}',
'  #v-tonight.td2on .td-seg{display:none}',
'  #v-tonight.td2on .td-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;flex:1 1 0;max-width:940px;margin-left:auto}',
'  .td-grid{grid-template-rows:auto 1fr;align-items:start}',
'  .td-grid.l-tm{grid-template-columns:minmax(0,1fr) minmax(0,1.45fr);grid-template-areas:"td tm" "nd tm"}',
'  .td-grid.l-td{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);grid-template-areas:"td tm" "td nd"}',
'  #td-td{grid-area:td}#td-tm{grid-area:tm}#td-needs{grid-area:nd;min-width:0}',
'  .td-card{padding:22px}.td-h{font-size:22px}',
'  .td-card:not(.lead) .td-moms{grid-template-columns:repeat(2,minmax(0,1fr))}',
'  #td-needs h2.sec{margin-top:6px}',
'  .td-rt{grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}',
'  .td-r{grid-template-columns:auto minmax(0,1fr);align-content:start;padding:12px}',
'  .td-r .btn{grid-column:1 / -1;grid-row:auto;margin-top:8px;width:100%}',
'  .td-r.ok{align-content:center}',
'}'
].join('\n');
(function () { var st = document.createElement('style'); st.id = 'td-css'; st.textContent = CSS; document.head.appendChild(st); })();

var T = { pane: null, lead: null, x: {}, xt: {}, mv: {}, html: {}, wait: {} };
var JOBS = [['Management', ['mgr', 'adm']], ['Bar', ['bar', 'bbk']], ['Floor', ['wai', 'hst']], ['Kitchen', ['kit', 'kp', 'run']]];
var WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function byId(id) { return document.getElementById(id); }
function dayOf(d) { return DAYS[new Date(d + 'T12:00:00Z').getUTCDay()]; }
function dayTag(d) { var x = new Date(d + 'T12:00:00Z'); return dayOf(d).slice(0, 3) + ' ' + x.getUTCDate() + ' ' + x.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }); }
function people(n) { return (n < WORDS.length ? WORDS[n] : String(n)) + (n === 1 ? ' person' : ' people'); }
function isOn() { return typeof atLeast === 'function' && atLeast('super'); }
function seesMoney() { return LIVE && atLeast('mgr'); }
function put(id, html) { var e = byId(id); if (!e || T.html[id] === html) return; T.html[id] = html; e.innerHTML = html; }

/* ---------- the rota of a day ---------- */
/* this week comes with the page; a Monday seen from Sunday is read from the week after */
function thisWeek() { return ROTAMON == null || ROTAMON === monday(today()); }
function listOf(d) {
  if (thisWeek() && WEEK[d]) return WEEK[d];
  return T.x[d] || null;
}
function fetchDay(d) {
  var mon = monday(d);
  if (!LIVE || (thisWeek() && WEEK[d]) || (T.xt[mon] && Date.now() - T.xt[mon] < 5 * 60e3)) return;
  T.xt[mon] = Date.now();
  var c = typeof cacheGet === 'function' ? cacheGet('wk-' + mon) : null;
  if (c && c.days) for (var k in c.days) T.x[k] = c.days[k];
  api({ fn: 'week', start: mon }).then(function (days) { for (var k in days) T.x[k] = days[k]; paint(); }).catch(function () { T.xt[mon] = 0; });
}
function rkS(s) { return rkOf(s.area, venueOf(s)); }
function serves(s) { var k = rkS(s); return k === 'wai' || k === 'hst' || k === 'kit'; }
/* open = a service runs; shut = people are in but nobody serves; none = nobody on the rota */
function kindOf(list) {
  if (!list || !list.length) return 'none';
  return list.some(serves) ? 'open' : (list.some(function (s) { return !s.open; }) ? 'shut' : 'open');
}
function onOf(list) { return (list || []).filter(function (s) { return !s.open && s.emp; }); }
/* a shift longer than 16 hours is almost always a slip of the finger in Deputy: it stays on the card, marked, but does not set the times */
function odd(s) { return (Date.parse(s.end) - Date.parse(s.start)) / 36e5 > 16; }
function saneOf(list) { return onOf(list).filter(function (s) { return !odd(s); }); }
function headsOf(list) { var seen = {}; onOf(list).forEach(function (s) { seen[s.emp] = 1; }); return Object.keys(seen).length; }
function hoursOf(list) { return saneOf(list).reduce(function (t, s) { return t + Math.max(0, (Date.parse(s.end) - Date.parse(s.start)) / 36e5); }, 0); }
function lastEnd(list) { var m = 0; saneOf(list).forEach(function (s) { var e = Date.parse(s.end); if (e > m) m = e; }); return m; }
function namesAt(list, key, iso) {
  var seen = {}, out = [];
  list.forEach(function (s) { if (s[key] === iso && !seen[s.emp]) { seen[s.emp] = 1; out.push(first(s.emp)); } });
  return out.length > 4 ? out.slice(0, 3).join(' \u00B7 ') + ' +' + (out.length - 3) : out.join(' \u00B7 ');
}
function firstOf(list, ks) {
  var l = list.filter(function (s) { return ks.indexOf(rkS(s)) >= 0; }); if (!l.length) return null;
  var a = l.map(function (s) { return s.start; }).sort()[0];
  return { t: fmtT(a), who: namesAt(l, 'start', a) };
}
function momentsOf(list) {
  var on = saneOf(list), out = [];
  var k = firstOf(on, ['kit', 'kp', 'run']), m = firstOf(on, ['mgr']), f = firstOf(on, ['wai', 'hst', 'bar', 'bbk']);
  if (k) out.push({ t: k.t, l: 'Kitchen in', who: k.who });
  if (m) out.push({ t: m.t, l: 'Manager in', who: m.who });
  if (f) out.push({ t: f.t, l: 'Floor and bar in', who: f.who, f: 1 });
  if (on.length) { var e = on.map(function (s) { return s.end; }).sort().slice(-1)[0]; out.push({ t: fmtT(e), l: 'Last out', who: namesAt(on, 'end', e), e: 1 }); }
  return out;
}
/* which day leads: today until its last shift ends, then tomorrow */
function leadNow() {
  var l = listOf(today());
  if (!l || !onOf(l).length) return 'tm';
  return Date.now() >= lastEnd(l) ? 'tm' : 'td';
}

/* ---------- who is clocked in (today only, once the timesheets are in) ---------- */
function clockOf(list) {
  var sh = typeof TODAYSH !== 'undefined' ? TODAYSH : null; if (!sh) return null;
  var by = {}, n = { in: 0, late: 0, miss: 0, done: 0 };
  onOf(list).forEach(function (s) {
    var c = wClock(s, sheetFor(s, sh), today()); if (!c) return;
    var was = by[s.emp];
    /* a split day is two shifts: the person counts once, by the part that says most */
    var rank = { late: 4, in: 3, miss: 2, done: 1, soon: 0 };
    if (!was || rank[c[0]] > rank[was[0]]) by[s.emp] = c;
  });
  Object.keys(by).forEach(function (k) { var c = by[k][0]; if (c === 'late') { n.in++; n.late++; } else if (n[c] !== undefined) n[c]++; });
  return { by: by, n: n };
}

/* ---------- one day, one card ---------- */
function chip(o, ck) {
  var P = bParts(o), m = bMain(P), k = m && m.k ? m.k : 'x';
  var a = o.segs[0].s, b = o.segs[o.segs.length - 1].e;
  if (!o.emp) return '<span class="td-p open"><b>Open shift' + (m && m.a ? ' \u00B7 ' + esc(m.a) : '') + '</b><span>' + a + '\u2013' + b + '</span></span>';
  var c = ck && ck.by[o.emp], dot = c && c[0] !== 'soon' ? '<i class="st ' + c[0] + '" role="img" aria-label="' + esc(c[1]) + '" title="' + esc(c[1]) + '"></i>' : '';
  var role = P.map(function (p) { return p.a || BRN[p.k] || ''; }).filter(Boolean).join(', then ');
  var long = P.reduce(function (t, p) { return t + p.h; }, 0) > 16;
  return '<span class="td-p rk-' + k + (long ? ' odd' : '') + '" title="' + esc(o.emp + (role ? ' \u00B7 ' + role : '') + (long ? ' \u00B7 longer than 16 hours, check it in Deputy' : '')) + '">' + dot + '<b class="rc-' + k + '">' + esc(first(o.emp)) + '</b><span>' + a + '\u2013' + b + '</span></span>';
}
function groupsHtml(list, ck) {
  var merged = bFromWeek(list), g = {}, other = [];
  merged.forEach(function (o) {
    var m = bMain(bParts(o)), k = m ? m.k : '', j = null;
    JOBS.forEach(function (J) { if (J[1].indexOf(k) >= 0) j = J[0]; });
    if (j) (g[j] = g[j] || []).push(o); else other.push(o);
  });
  var h = '';
  JOBS.concat([['Other', []]]).forEach(function (J) {
    var l = J[0] === 'Other' ? other : g[J[0]]; if (!l || !l.length) return;
    var n = l.filter(function (o) { return o.emp; }).length;
    h += '<div class="td-g"><div class="k">' + J[0] + ' \u00B7 ' + n + '</div><div class="td-chips">' + l.map(function (o) { return chip(o, ck); }).join('') + '</div></div>';
  });
  return h ? '<div class="td-groups">' + h + '</div>' : '';
}
function notesHtml(d) {
  var n = typeof dnList === 'function' ? dnList(d) : []; if (!n.length) return '';
  return '<div class="td-notes"><div class="k">Day notes \u00B7 ' + n.length + '</div><ul>' + n.slice(0, 3).map(function (x) { return '<li><em>' + esc(DNK[x.k] || 'Note') + '</em><span>' + esc(x.t) + '</span></li>'; }).join('') +
    (n.length > 3 ? '<li><button type="button" class="td-link" data-td="notes" data-d="' + d + '">+ ' + (n.length - 3) + ' more</button></li>' : '') + '</ul></div>';
}
function moneyHtml(d, which, list) {
  var hrs = hoursOf(list), heads = headsOf(list), hTxt = (Math.round(hrs * 10) / 10) + ' h';
  var v = T.mv[d] || {}, m = v.m, ml = v.ml, lw = dayOf(addDays(d, -7));
  if (!seesMoney()) return heads ? '<div class="td-ft"><span><b>' + hTxt + '</b> on the rota \u00B7 ' + people(heads).toLowerCase() + '</span></div>' : '';
  if (which === 'td') {
    var tg = m ? moneyTag(d, m) : null, pc = tg && /%$/.test(tg.t);
    return '<div class="td-stats">' +
      '<div class="td-s"><div class="k">Sales so far</div><div class="v" data-roll="td-sales">' + (m ? (m.sales != null ? gbp(m.sales) : '\u2014') : '\u2026') + '</div><div class="s">' + (m && m.sales == null ? 'add the Square key' : ml && ml.sales != null ? 'last ' + lw + ' ' + gbp(ml.sales) : 'from Square') + '</div></div>' +
      '<div class="td-s"><div class="k">Labour</div><div class="v' + (pc && tg.c ? ' ' + tg.c : '') + '" data-roll="td-lab">' + (tg ? esc(tg.t) : m ? gbp(m.labour) : '\u2026') + '</div><div class="s">' + (m ? (pc ? gbp(m.labour) + ' \u00B7 target ' + esc(m.target) + '%' : 'target ' + esc(m.target) + '% of sales') : 'true cost') + '</div></div>' +
      '<div class="td-s"><div class="k">Hours</div><div class="v" data-roll="td-hrs">' + (Math.round(hrs * 10) / 10) + '</div><div class="s">' + people(heads).toLowerCase() + '</div></div></div>';
  }
  if (!heads) return '';
  return '<div class="td-ft"><span>Rota cost <b>' + (m ? gbp(m.labour) : '\u2026') + '</b> \u00B7 ' + hTxt + '</span>' + (ml && ml.sales != null ? '<span>Last ' + lw + ' took <b>\u00A3' + kfmt(ml.sales) + '</b></span>' : '') + '</div>';
}
function cardHtml(d, which) {
  var list = listOf(d), isT = which === 'td', label = (isT ? 'Today' : 'Tomorrow') + ' \u00B7 ' + dayTag(d);
  if (!list) return '<div class="td-hd"><span class="k">' + label + '</span></div>' + (LIVE && window.MO ? '<p class="mo-sr">Reading the rota\u2026</p>' + MO.shapes([['78%', 24], ['46%', 16], [['23%', 62], ['23%', 62], ['23%', 62], ['23%', 62]], [['92px', 28], ['104px', 28], ['86px', 28], ['98px', 28], ['90px', 28]], ['60%', 14]]) : '<p class="td-wait">' + (LIVE ? 'Reading the rota\u2026' : 'No rota loaded for this day.') + '</p>');
  var kind = kindOf(list), on = onOf(list), heads = headsOf(list), opn = list.filter(function (s) { return s.open; }).length;
  var done = isT && on.length && Date.now() >= lastEnd(list), ck = isT ? clockOf(list) : null, mom = kind === 'open' ? momentsOf(list) : [];
  var pill = kind === 'open' ? '<span class="td-pill open">Open \u00B7 ' + heads + ' on</span>' : '<span class="td-pill shut">' + (kind === 'shut' ? 'Closed day' : 'Closed \u00B7 no rota') + '</span>';
  var h;
  var next = '';
  if (kind === 'none') {
    h = 'Nobody is on the rota.';
    if (thisWeek()) for (var nd = addDays(d, 1); WEEK[nd] !== undefined && !next; nd = addDays(nd, 1)) if (onOf(WEEK[nd]).length) next = '<div class="td-now">Next day with people in: ' + dayOf(nd) + ' ' + (+nd.slice(8)) + ' \u00B7 ' + headsOf(WEEK[nd]) + (kindOf(WEEK[nd]) === 'shut' ? ' in, closed day' : ' on') + '</div>';
  }
  else if (kind === 'shut') h = 'Closed day. ' + people(heads) + (heads === 1 ? (done ? ' was' : ' is') : (done ? ' were' : ' are')) + ' in.';
  else {
    var fl = mom.filter(function (x) { return x.f; })[0], lo = mom.filter(function (x) { return x.e; })[0], fi = saneOf(list).map(function (s) { return s.start; }).sort()[0];
    h = (fi ? 'First in ' + fmtT(fi) + '. ' : '') + (fl ? 'Floor and bar from ' + fl.t + '. ' : '') + (lo ? 'Last out ' + lo.t + '.' : '') || 'Shifts are open, nobody is on them yet.';
  }
  var now = next;
  if (ck && !done) {
    var bits = [ck.n.in ? ck.n.in + ' in now' : 'Nobody in yet'];
    if (ck.n.late) bits.push(ck.n.late + ' came in late');
    if (ck.n.miss) bits.push('<b class="w">' + ck.n.miss + ' not clocked in</b>');
    if (ck.n.done) bits.push(ck.n.done + ' finished');
    now = '<div class="td-now">' + bits.join(' \u00B7 ') + '</div>';
  } else if (ck && done && ck.n.miss) now = '<div class="td-now"><b class="w">' + ck.n.miss + ' did not clock in</b></div>';
  else if (opn) now = '<div class="td-now"><b class="w">' + opn + ' open shift' + (opn > 1 ? 's' : '') + ' still need' + (opn > 1 ? '' : 's') + ' cover</b></div>';
  var links = [];
  if (list.length && thisWeek() && WEEK[d]) links.push('<button type="button" class="td-link" data-td="who" data-d="' + d + '">Who\u2019s where \u203A</button>');
  if (isT && on.length) links.push('<button type="button" class="td-link" data-td="times">Today\u2019s timesheets \u203A</button>');
  return '<div class="td-hd"><span class="k">' + label + '</span>' + pill + '</div>' +
    '<div class="td-h">' + h + '</div>' + now +
    (mom.length ? '<div class="td-moms">' + mom.map(function (x) { return '<div class="td-mom"><b>' + x.t + '</b><span>' + x.l + '</span><i>' + esc(x.who) + '</i></div>'; }).join('') + '</div>' : '') +
    groupsHtml(list, ck) + notesHtml(d) + moneyHtml(d, which, list) +
    (links.length ? '<div class="td-links">' + links.join('') + '</div>' : '');
}

/* ---------- the money of a day (managers only): one call per day, shared with the rest of the page ---------- */
function loadMoney(d) {
  if (!seesMoney() || typeof moneyP !== 'function') return;
  var lw = addDays(d, -7);
  Promise.all([moneyP(d).catch(function () { return null; }), moneyP(lw).catch(function () { return null; })]).then(function (r) {
    var was = T.mv[d], sig = JSON.stringify(r);
    if (was && was.sig === sig) return;
    T.mv[d] = { m: r[0], ml: r[1], sig: sig }; paint();
  });
}

/* ---------- the week in seven tiles ---------- */
function weekHtml(t, lead) {
  if (!thisWeek()) return T.html['td-week'] || '';
  var mon = monday(t), h = '';
  for (var i = 0; i < 7; i++) {
    var d = addDays(mon, i), l = WEEK[d] || [], k = kindOf(l), n = headsOf(l), o = l.filter(function (s) { return s.open; }).length;
    var st = k === 'open' ? 'Open' : k === 'shut' ? 'Closed day' : 'Closed';
    var sub = k === 'none' ? 'no rota' : n + (k === 'shut' ? ' in' : ' on') + (o ? ' \u00B7 ' + o + ' open shift' + (o > 1 ? 's' : '') : '');
    h += '<button type="button" class="td-d ' + k + (d === t ? ' now' : '') + (d === lead ? ' lead' : '') + '" data-td="who" data-d="' + d + '" aria-label="' + esc(dayOf(d) + ' ' + d.slice(8) + ': ' + st + ', ' + sub) + '">' +
      '<span class="dw">' + dayOf(d).slice(0, 3) + '<b>' + (+d.slice(8)) + '</b></span><span class="ds">' + st + '</span><span class="dx' + (o ? ' w' : '') + '">' + sub + '</span></button>';
  }
  return h;
}

/* ---------- ready for the leading day? ---------- */
function sentAt(s, area) { var t = s && s.t && s.t[area] ? s.t[area] : s && s.at; return t && t.length >= 16 ? ' \u00B7 ' + t.slice(11, 16) : ''; }
function readyHtml(d, lead) {
  var list = listOf(d), q = lead === 'td' ? 'Ready for today?' : 'Ready for tomorrow?';
  var head = function (cnt) { return '<div class="td-rh"><span class="k">' + q + '</span>' + (cnt ? '<span class="td-cnt">' + cnt + '</span>' : '') + '</div>'; };
  if (!list) return head('') + '<p class="td-rnone">Reading the rota\u2026</p>';
  var on = onOf(list), heads = headsOf(list), opn = list.filter(function (s) { return s.open; }).length, mgr = atLeast('mgr');
  if (!list.length) return head('') + '<p class="td-rnone">Nobody is on the rota for ' + dayOf(d) + ', so there is nothing to prepare.</p>';
  var kit = on.some(function (s) { return venueOf(s) === 'Kitchen'; }), foh = on.some(function (s) { return venueOf(s) !== 'Kitchen'; });
  var P = window.PLAN && PLAN._, F = window.FOH && FOH._;
  var ks = P && P.plans[d] && P.plans[d].sent, kOk = !!(ks && ks.areas && ks.areas.kitchen);
  var fs = F && F.plans[d] && F.plans[d].sent, fOk = !!(fs && fs.areas && fs.areas.floor);
  var bOk = !!(F && F.briefs[d]), nn = typeof dnList === 'function' ? dnList(d).length : 0;
  var mayK = P && (LIVE ? P.canPlan : mgr), mayF = F && (LIVE ? F.canFloor : mgr), mayB = F && (LIVE ? F.canBrief : true);
  var rows = [
    { k: 'rota', t: 'Rota', ok: heads > 0 && !opn, s: heads ? heads + ' on \u00B7 ' + (opn ? opn + ' open shift' + (opn > 1 ? 's' : '') : 'no open shifts') : 'nobody yet', b: mgr ? 'Builder' : '' },
    { k: 'kitchen', t: 'Kitchen plan', na: !kit, ok: kOk, s: !kit ? 'nobody in the kitchen' : kOk ? 'sent to the kitchen' + sentAt(ks, 'kitchen') : 'not sent', b: kit && mayK ? (kOk ? 'Open' : 'Set it') : '' },
    { k: 'floor', t: 'Floor plan', na: !foh, ok: fOk, s: !foh ? 'nobody on the floor' : fOk ? 'sent to the team' + sentAt(fs, 'floor') : 'not sent to the team', b: foh && mayF ? 'Open' : '' },
    { k: 'brief', t: 'Briefing sheet', na: !foh, ok: bOk, s: !foh ? 'nobody on the floor' : bOk ? 'shared with the team' : 'not shared yet', b: foh && mayB ? (bOk ? 'Open' : 'Write') : '' },
    { k: 'notes', t: 'Day notes', ok: nn > 0, s: nn ? nn + ' note' + (nn > 1 ? 's' : '') : 'none for ' + dayOf(d), b: mgr ? 'Add' : '' }
  ];
  var live = rows.filter(function (r) { return !r.na; }), okN = live.filter(function (r) { return r.ok; }).length;
  return head(okN + ' of ' + live.length) + '<div class="td-rt">' + rows.map(function (r) {
    return '<div class="td-r' + (r.na ? ' na' : r.ok ? ' ok' : '') + '"><span class="tk">' + (r.ok && !r.na ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>' : '') + '</span>' +
      '<b>' + r.t + '</b><span class="s">' + (r.ok && !r.na ? '<span class="sr" style="position:absolute;left:-9999px">Done: </span>' : '') + esc(r.s) + '</span>' +
      (r.b ? '<button type="button" class="btn" data-td="go" data-k="' + r.k + '" data-d="' + d + '" aria-label="' + esc(r.t + ' for ' + dayOf(d) + ': ' + r.b) + '">' + r.b + '</button>' : '') + '</div>';
  }).join('') + '</div>';
}

/* ---------- putting the page together ---------- */
function arrange(on) {
  var v = byId('v-tonight'), ah = byId('alerts-h'), af = byId('f-alerts'), wb = byId('wkbud'), ph = byId('plan-h');
  if (on) {
    var nd = byId('td-needs'), hd = byId('td-ready').querySelector('.td-rh');
    if (ah.parentNode !== nd) { nd.appendChild(ah); nd.appendChild(af); }
    if (hd && wb.parentNode !== hd) hd.appendChild(wb);
  } else {
    if (ah.parentNode !== v) { v.insertBefore(ah, ph); v.insertBefore(af, ph); }
    if (wb.parentNode !== v || wb.nextElementSibling !== ah) v.insertBefore(wb, ah);
  }
}
/* One day's card. While the rota is being read it shows grey shapes; when the rota arrives the card fades in in their place.
   The three figures on today's card roll to their new value when they change. */
function card(id, d, which) {
  var el = byId(id), was = T.wait[id], now = !listOf(d), html = cardHtml(d, which), same = T.html[id] === html;
  put(id, html); T.wait[id] = now; el.setAttribute('aria-busy', String(now && LIVE));
  if (!window.MO || same) return;
  if (was && !now) MO.arrive(el);
  MO.rollAll(el);
}
function paint() {
  var v = byId('v-tonight'), box = byId('td2'); if (!v || !box) return;
  var on = isOn();
  v.classList.toggle('td2on', on); box.hidden = !on; byId('td-week').hidden = !on; byId('td-seg').hidden = !on;
  if (!on) { arrange(false); return; }
  if (!thisWeek()) return; /* another week is open in the Builder: leave the page as it was */
  var t = today(), tm = addDays(t, 1), lead = leadNow(), L = lead === 'td' ? t : tm;
  fetchDay(tm);
  if (T.lead !== lead) { T.lead = lead; T.pane = lead; }
  v.setAttribute('data-pane', T.pane);
  var seg = byId('td-seg').querySelectorAll('button'); for (var i = 0; i < seg.length; i++) seg[i].setAttribute('aria-pressed', String(seg[i].getAttribute('data-pane') === T.pane));
  byId('td-grid').className = 'td-grid l-' + lead;
  byId('td-td').className = 'td-card' + (lead === 'td' ? ' lead' : ''); byId('td-tm').className = 'td-card' + (lead === 'tm' ? ' lead' : '');
  card('td-td', t, 'td'); card('td-tm', tm, 'tm');
  put('td-week', weekHtml(t, L));
  /* the week-budget line lives in the strip's header: take it out before the strip is redrawn, put it back after */
  var wb = byId('wkbud'), rh = readyHtml(L, lead);
  if (T.html['td-ready'] !== rh) { if (byId('td-ready').contains(wb)) v.insertBefore(wb, byId('td2')); T.html['td-ready'] = rh; byId('td-ready').innerHTML = rh; }
  arrange(true);
  var sub = document.querySelector('#greet .sub'), tl = listOf(t);
  if (sub && lead === 'tm' && tl) sub.textContent = onOf(tl).length ? dayOf(t) + ' is done. Here is tomorrow.' : 'Nobody is in today. Here is tomorrow.';
  loadMoney(t); loadMoney(tm);
}
function unfold(k) { var f = byId('f-' + k), h = document.querySelector('h2.sec[data-f="' + k + '"]'); if (f && f.classList.contains('closed') && h) h.click(); return h; }
function go(k, d) {
  if (k === 'rota') { show('build'); try { location.hash = 'build'; } catch (e) {} return; }
  if (k === 'notes') { if (typeof dnOpen === 'function') dnOpen(d); return; }
  var kitchen = k === 'kitchen', h = unfold(kitchen ? 'plan' : 'foh'), card = byId(kitchen ? 'pl-card' : 'fl-card');
  if (!kitchen) { var tab = card.querySelector('.fl-tab[data-tab="' + (k === 'brief' ? 'brief' : 'plan') + '"]'); if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click(); }
  var day = card.querySelector(kitchen ? '.pl-day[data-pld="' + d + '"]' : '.pl-day[data-fld="' + d + '"]');
  if (day && day.getAttribute('aria-pressed') !== 'true') day.click();
  if (h) { var y = h.getBoundingClientRect().top + scrollY - 76; scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-td],#td-seg button'); if (!b || !byId('v-tonight').contains(b)) return;
  if (b.hasAttribute('data-pane')) { T.pane = b.getAttribute('data-pane'); paint(); return; }
  var a = b.getAttribute('data-td'), d = b.getAttribute('data-d');
  if (a === 'who') { if (!(thisWeek() && WEEK[d] && WEEK[d].length)) { toast('Nobody is on the rota for ' + dayOf(d)); return; } var keep = HERODATE; HERODATE = d; try { openBreakdown(); } finally { HERODATE = keep; } }
  else if (a === 'times') { if (typeof TPAGE !== 'undefined') TPAGE = 'day'; show('times'); try { location.hash = 'times'; } catch (err) {} }
  else if (a === 'notes') go('notes', d);
  else if (a === 'go') go(b.getAttribute('data-k'), d);
});
/* the leading day changes when the last shift ends: look again every minute while the page is open */
setInterval(function () { if (byId('v-tonight') && byId('v-tonight').classList.contains('on') && document.visibilityState === 'visible' && isOn() && T.lead && leadNow() !== T.lead) paint(); }, 60e3);

window.TD = { paint: function () { try { paint(); } catch (e) { if (window.console) console.warn('today', e); } }, _: T, kindOf: kindOf, leadNow: leadNow };
})();
