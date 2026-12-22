/* La Cuadrilla — motion (v0.36).
   Small movements that answer three questions: where am I, did it work, what changed.
   Everything here is an extra: if this file does not load, the app works as it did before.
   Less movement: the phone's own "reduce motion" setting, or the switch on Me (body.calm). */
(function () {
'use strict';

var RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
var WIDE = window.matchMedia ? matchMedia('(min-width:900px)') : { matches: false };
function calm() { return RM.matches || document.body.classList.contains('calm'); }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function raf2(f) { requestAnimationFrame(function () { requestAnimationFrame(f); }); }

/* ---------- styles ---------- */
var CSS = [
':root{--mo-ease:cubic-bezier(.23,1,.32,1)}',
'.mo-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
'@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition-duration:1ms!important;animation-duration:1ms!important;animation-iteration-count:1!important}}',
'body.calm *,body.calm *::before,body.calm *::after{transition-duration:1ms!important;animation-duration:1ms!important;animation-iteration-count:1!important}',

/* the pill that slides under the chosen option (switches, and the menu on a laptop) */
'.mo-gl{position:absolute;left:0;top:0;z-index:0;pointer-events:none;border-radius:9px;background:var(--glass-2);box-shadow:0 1px 6px rgba(60,30,15,.18);transition:transform 260ms var(--mo-ease),width 260ms var(--mo-ease),height 260ms var(--mo-ease)}',
'html[data-theme^=ledger] .mo-gl{background:var(--txt);box-shadow:none;border-radius:4px}',
'.mo-on>button,.mo-on>.tab{position:relative;z-index:1}',
'.seg.mo-on>button{transition:color 200ms ease}',
'.seg.mo-on>button[aria-pressed="true"]{background:transparent!important;box-shadow:none!important}',
'@media (min-width:900px){html[data-theme^=ledger] nav .tgroup>.mo-gl{background:var(--bargrad);border-radius:9px}',
'html[data-theme^=ledger] nav .tgroup.mo-on .tab{transition:color 200ms ease}',
'html[data-theme^=ledger] nav .tgroup.mo-on .tab[aria-pressed="true"],html[data-theme^=ledger] body.navmin nav:not(:hover) .tgroup.mo-on .tab[aria-pressed="true"]{background:transparent}}',

/* messages that stack; the old single message stays as the line a screen reader hears */
'body.mo #toast{position:absolute!important;left:0!important;bottom:auto!important;top:0;width:1px;height:1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;transform:none!important;transition:none!important;opacity:1}',
'#mo-toasts{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));width:min(92vw,400px);height:50px;margin:0;padding:0;list-style:none;transform:translateX(-50%);z-index:60;pointer-events:none}',
'@media (min-width:900px){#mo-toasts{bottom:28px}}',
'.mo-toast{position:absolute;bottom:0;left:0;right:0;min-height:50px;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 16px;border-radius:14px;background:#17130F;color:#fff;font-size:13.5px;font-weight:600;line-height:1.3;box-shadow:0 10px 30px rgba(0,0,0,.28);pointer-events:none;',
'  transform:translateY(calc(var(--i,0) * -10px)) scale(calc(1 - var(--i,0) * .05));transition:transform 380ms var(--mo-ease),opacity 300ms ease}',
'html[data-theme=ledger-night] .mo-toast,html[data-theme=dusk] .mo-toast{background:#F3F1EA;color:#111}',
/* the ones behind are a shade lighter, not see-through, so the page does not show through them */
'@supports (background:color-mix(in srgb,red 50%,blue)){.mo-toast{background:color-mix(in srgb,#17130F calc(100% - var(--i,0) * 16%),#9A9186)}html[data-theme=ledger-night] .mo-toast,html[data-theme=dusk] .mo-toast{background:color-mix(in srgb,#F3F1EA calc(100% - var(--i,0) * 16%),#6F6A62)}}',
/* a plain message lets a tap through to what is under it, as the old one did; only a message with a button catches taps */
'.mo-toast.act,#mo-toasts.open .mo-toast{pointer-events:auto}',
'.mo-toast>span{flex:1;padding:4px 8px 4px 0}',
'.mo-toast>button{flex:none;min-height:38px;min-width:64px;border-radius:99px;border:1.5px solid currentColor;background:transparent;color:inherit;font:700 13px var(--disp,inherit);cursor:pointer}',
'.mo-toast.enter{transform:translateY(130%);opacity:0}',
'#mo-toasts.open .mo-toast{transform:translateY(calc(var(--i,0) * -58px));opacity:1}',

/* approve: a ring while Deputy answers, then a tick that draws itself; then the row closes */
'.mo-busy{background:transparent!important;border-color:transparent!important;box-shadow:none!important;pointer-events:none;opacity:1!important;display:inline-flex;align-items:center;justify-content:center}',
'.mo-chk{display:inline-flex}.mo-chk svg{display:block;width:26px;height:26px;fill:none;stroke:var(--good);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}',
'.mo-chk .ring{stroke-dasharray:100;stroke-dashoffset:72;transform-origin:center;animation:mo-spin 800ms linear infinite;transition:stroke-dashoffset 380ms var(--mo-ease)}',
'.mo-chk .tick{stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 320ms var(--mo-ease) 300ms}',
'.mo-chk.done .ring{stroke-dashoffset:0;animation:none}.mo-chk.done .tick{stroke-dashoffset:0}',
'@keyframes mo-spin{to{transform:rotate(360deg)}}',
'.mo-leaving{background:var(--goodbg)!important;opacity:0;transform:translateX(-8px);transition:opacity 220ms ease,transform 220ms var(--mo-ease),background-color 140ms ease}',
'.mo-closing{height:0!important;min-height:0!important;padding-top:0!important;padding-bottom:0!important;margin-top:0!important;margin-bottom:0!important;border-top-width:0!important;border-bottom-width:0!important;overflow:hidden;transition:height 260ms var(--mo-ease),min-height 260ms var(--mo-ease),padding 260ms var(--mo-ease),margin 260ms var(--mo-ease)}',

/* a number that rolls to its new value */
'.mo-odo{display:inline-flex;align-items:flex-start;height:1.15em;line-height:1.15;overflow:hidden;font-variant-numeric:tabular-nums}',
'.mo-odo .c{display:block;height:1.15em}',
'.mo-odo .r{display:flex;flex-direction:column;transition:transform 520ms var(--mo-ease)}',
'.mo-odo .r.dn{transform:translateY(-50%)}.mo-odo.go .r.up{transform:translateY(-50%)}.mo-odo.go .r.dn{transform:none}',

/* a button that shows its own progress, then the result */
'.mo-wk{position:relative;opacity:1!important;display:inline-flex;align-items:center;justify-content:center}',
'.mo-trk{display:block;width:100%;min-width:120px;height:6px;border-radius:9px;background:rgba(127,127,127,.32);overflow:hidden}',
'.mo-trk i{display:block;height:100%;background:currentColor;transform-origin:left;transform:scaleX(.04);transition:transform 2600ms cubic-bezier(.1,.7,.2,1)}',
'.mo-wk.go .mo-trk i{transform:scaleX(.9)}',
'.mo-ok{animation:mo-ok 1100ms var(--mo-ease)}',
'@keyframes mo-ok{0%{box-shadow:0 0 0 0 var(--good)}30%{box-shadow:0 0 0 3px var(--good)}100%{box-shadow:0 0 0 3px transparent}}',
'.mo-okt{display:inline-block;width:1.05em;height:1.05em;margin-right:7px;vertical-align:-.16em;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}',
'.mo-okt path{stroke-dasharray:100;stroke-dashoffset:100;animation:mo-draw 420ms var(--mo-ease) 120ms forwards}',
'@keyframes mo-draw{to{stroke-dashoffset:0}}',

/* loading shapes, and the real thing arriving in their place */
'.mo-sk{display:block;border-radius:7px;background:currentColor;opacity:.13;position:relative;overflow:hidden}',
'.mo-skw{position:relative;overflow:hidden}',
'.mo-skw::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:translateX(-100%);animation:mo-shim 1.3s infinite}',
'html[data-theme=ledger-night] .mo-skw::after,html[data-theme=dusk] .mo-skw::after{background:linear-gradient(90deg,transparent,rgba(255,255,255,.07),transparent)}',
'@keyframes mo-shim{to{transform:translateX(100%)}}',
'.mo-in>*{animation:mo-in 320ms var(--mo-ease) both}',
'@keyframes mo-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}',

/* the switch on Me */
'.mo-setrow{display:flex;align-items:center;gap:14px;min-height:52px}',
'.mo-setrow>span{flex:1;font-weight:700;font-size:14.5px}.mo-setrow small{display:block;font-weight:500;color:var(--dim);font-size:12.5px;margin-top:2px;line-height:1.35}',
'.mo-switch{flex:none;width:52px;height:32px;border-radius:99px;border:0;position:relative;background:#8a8478;transition:background-color 200ms ease;padding:0;cursor:pointer}',
'.mo-switch::before{content:"";position:absolute;top:2px;left:2px;width:28px;height:28px;border-radius:99px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform 300ms var(--mo-ease),width 150ms var(--mo-ease)}',
'.mo-switch::after{content:"";position:absolute;inset:-8px -4px}',
'.mo-switch:active::before{width:34px}',
'.mo-switch[aria-checked="true"]{background:var(--good)}',
'.mo-switch[aria-checked="true"]::before{transform:translateX(20px)}',
'.mo-switch[aria-checked="true"]:active::before{transform:translateX(14px)}',
'.mo-switch:disabled{opacity:.6;cursor:default}',

/* the night look spreads out from the moon button */
'::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}'
].join('\n');
(function () { var s = document.createElement('style'); s.id = 'mo-css'; s.textContent = CSS; document.head.appendChild(s); })();

/* ====================================================================
   1. The sliding pill: every switch (.seg) and, on a laptop, the menu.
   The app keeps drawing its switches as before; this only watches them.
   ==================================================================== */
var GL = { pos: {}, click: null, queued: false };
function glKey(g) { return g.id || g.getAttribute('data-tg') || (g.classList.contains('tgroup') ? 'tgroup' : ''); }
function glBox(el, b) { el.style.width = b[2] + 'px'; el.style.height = b[3] + 'px'; el.style.transform = 'translate(' + b[0] + 'px,' + b[1] + 'px)'; el.setAttribute('data-sig', b.join(',')); }
function glPlace(g) {
  var menu = g.classList.contains('tgroup');
  var ok = !menu || (WIDE.matches && /^ledger/.test(document.documentElement.getAttribute('data-theme') || ''));
  var on = ok ? g.querySelectorAll(':scope>button[aria-pressed="true"]') : [], b = on.length === 1 ? on[0] : null;
  var gl = g.querySelector(':scope>.mo-gl');
  if (!b || !b.offsetWidth) { if (gl) gl.remove(); if (g.classList.contains('mo-on')) g.classList.remove('mo-on'); return; }
  if (getComputedStyle(g).position === 'static') g.style.position = 'relative';
  var box = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], sig = box.join(','), k = glKey(g);
  if (!gl) {
    gl = document.createElement('span'); gl.className = 'mo-gl'; gl.setAttribute('aria-hidden', 'true');
    /* a switch that the app has just drawn again after a tap: start the pill where it was, so it still slides */
    var from = k && GL.pos[k], fresh = GL.click && GL.click.k === k && Date.now() - GL.click.t < 700;
    gl.style.transition = 'none'; glBox(gl, fresh && from ? from : box);
    g.appendChild(gl); g.classList.add('mo-on'); void gl.offsetWidth; gl.style.transition = '';
  }
  if (gl.getAttribute('data-sig') !== sig) glBox(gl, box);
  if (k) GL.pos[k] = box;
}
function glSync() { GL.queued = false; var l = document.querySelectorAll('.seg,nav .tgroup'); for (var i = 0; i < l.length; i++) glPlace(l[i]); }
function glQueue() { if (GL.queued) return; GL.queued = true; requestAnimationFrame(glSync); }
function glStart() {
  document.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('.seg,.tgroup'); if (g) GL.click = { k: glKey(g), t: Date.now() }; }, true);
  if (window.MutationObserver) {
    new MutationObserver(glQueue).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'class', 'hidden'] });
    new MutationObserver(glQueue).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  addEventListener('resize', glQueue);
  if (WIDE.addEventListener) WIDE.addEventListener('change', glQueue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(glQueue);
  glQueue();
}

/* ====================================================================
   2. Messages that stack. toast(text) as before; toast(text, {undo: fn}) adds an Undo button.
   ==================================================================== */
var TS = { box: null, open: false };
function tsBox() {
  if (TS.box) return TS.box;
  var b = document.createElement('ol'); b.id = 'mo-toasts'; document.body.appendChild(b);   /* #toast stays the line a screen reader hears */
  b.addEventListener('click', function (e) {
    if (e.target.closest('button') || b.children.length < 2) return;
    tsOpen(!TS.open);
  });
  return (TS.box = b);
}
/* a spread stack waits for you, but not for ever: after 8 seconds it folds and the messages leave */
function tsOpen(on) {
  var b = tsBox(); TS.open = !!on; b.classList.toggle('open', TS.open); clearTimeout(TS.t);
  [].forEach.call(b.children, function (li) { clearTimeout(li._t); if (!TS.open) li._t = setTimeout(li._leave, 2600); });
  if (TS.open) TS.t = setTimeout(function () { tsOpen(false); }, 8000);
}
function tsOrder() { var b = tsBox(); [].forEach.call(b.children, function (t, i) { t.style.setProperty('--i', i); t.style.zIndex = 10 - i; }); if (b.children.length < 2 && TS.open) tsOpen(false); }
function toast(text, opt) {
  var b = tsBox(), li = document.createElement('li'), sp = document.createElement('span');
  li.className = 'mo-toast enter'; sp.textContent = text; li.appendChild(sp);
  li._leave = function () { if (!li.parentNode || li._gone) return; li._gone = true; li.classList.add('enter'); setTimeout(function () { if (li.parentNode) li.parentNode.removeChild(li); tsOrder(); }, calm() ? 0 : 300); };
  if (opt && typeof opt.undo === 'function') {
    li.classList.add('act'); var u = document.createElement('button'); u.type = 'button'; u.textContent = opt.label || 'Undo';
    u.addEventListener('click', function (e) { e.stopPropagation(); li._leave(); opt.undo(); }); li.appendChild(u);
  }
  b.insertBefore(li, b.firstChild); tsOrder(); raf2(function () { li.classList.remove('enter'); });
  while (b.children.length > 3) b.removeChild(b.lastChild);
  if (TS.open) tsOpen(true); else li._t = setTimeout(li._leave, opt && opt.undo ? 6000 : 3200);
}

/* ====================================================================
   3. Approve: ring, tick, and the row that closes
   ==================================================================== */
var CHK = '<span class="mo-chk"><svg viewBox="0 0 52 52" aria-hidden="true"><circle class="ring" cx="26" cy="26" r="22" pathLength="100"/><path class="tick" d="M15 27l8 8 15-17" pathLength="100"/></svg></span>';
/* The button shows a ring while the answer is awaited. .done() draws the tick; .reset() puts the button back. */
function tick(btn, label) {
  var was = btn.innerHTML, mw = btn.style.minWidth;
  btn.style.minWidth = btn.offsetWidth + 'px'; btn.classList.add('mo-busy');
  btn.innerHTML = CHK + '<span class="mo-sr">' + esc(label || 'Working') + '</span>';
  return {
    done: function () { var c = btn.querySelector('.mo-chk'); if (!c) return Promise.resolve(); c.classList.add('done'); return wait(calm() ? 120 : 780); },
    reset: function () { btn.classList.remove('mo-busy'); btn.style.minWidth = mw; btn.innerHTML = was; }
  };
}
/* Tints the row, fades it, then closes its space so the rows below slide up. Resolves when it is closed. */
function closeRow(row) {
  if (!row || !row.parentNode || calm()) return Promise.resolve();
  row.style.height = row.offsetHeight + 'px'; row.classList.add('mo-leaving');
  return wait(220).then(function () { row.classList.add('mo-closing'); return wait(270); });
}

/* ====================================================================
   4. Numbers that roll, only when they change
   ==================================================================== */
function num(s) { var m = String(s).replace(/,/g, '').match(/-?[\d.]+/); return m ? parseFloat(m[0]) : 0; }
/* roll(el, text): shows text in el. If el showed another number before, the digits that differ roll to the new ones. */
function roll(el, text) {
  text = String(text); var prev = el.getAttribute('data-mo-v'); el.setAttribute('data-mo-v', text);
  var plain = function () { if (el.firstElementChild || el.textContent !== text) el.textContent = text; };
  if (prev === null || prev === text || calm() || !el.offsetWidth || !/\d/.test(text) || !/\d/.test(prev)) { clearTimeout(el._mo); return plain(); }
  var n = Math.max(prev.length, text.length), a = prev, b = text; while (a.length < n) a = ' ' + a; while (b.length < n) b = ' ' + b;
  var up = num(text) >= num(prev), h = '';
  for (var i = 0; i < n; i++) {
    var x = a[i] === ' ' ? '\u00A0' : esc(a[i]), y = b[i] === ' ' ? '\u00A0' : esc(b[i]);
    h += a[i] === b[i] ? '<span class="c">' + y + '</span>' : '<span class="r ' + (up ? 'up' : 'dn') + '" style="transition-delay:' + (i * 30) + 'ms"><span class="c">' + (up ? x : y) + '</span><span class="c">' + (up ? y : x) + '</span></span>';
  }
  el.innerHTML = '<span class="mo-odo" aria-hidden="true">' + h + '</span><span class="mo-sr">' + esc(text) + '</span>';
  var o = el.firstChild; raf2(function () { o.classList.add('go'); });
  clearTimeout(el._mo); el._mo = setTimeout(function () { if (el.getAttribute('data-mo-v') === text) el.textContent = text; }, 700 + n * 30);
}
/* rollAll(root): for parts the app draws again from scratch. Each [data-roll="key"] rolls from the value that key showed last time. */
var RS = {};
function rollAll(root) {
  var l = (root || document).querySelectorAll('[data-roll]');
  for (var i = 0; i < l.length; i++) {
    var el = l[i], k = el.getAttribute('data-roll'), t = el.textContent, p = RS[k]; RS[k] = t;
    if (p !== undefined && p !== t) { el.setAttribute('data-mo-v', p); roll(el, t); }
  }
}

/* ====================================================================
   5. A button that shows its own progress
   ==================================================================== */
/* work(btn, label): the button turns into a bar that fills while the answer is awaited. The app draws the button again
   when the answer arrives; ok(newButton) then marks it with a tick. .reset() puts the button back if it failed. */
function work(btn, label) {
  if (!btn) return { reset: function () {} };
  var was = btn.innerHTML, mw = btn.style.minWidth;
  btn.style.minWidth = btn.offsetWidth + 'px'; btn.disabled = true; btn.classList.add('mo-wk');
  btn.innerHTML = '<span class="mo-sr">' + esc(label) + '</span><span class="mo-trk" role="progressbar" aria-label="' + esc(label) + '"><i></i></span>';
  raf2(function () { btn.classList.add('go'); });
  return { reset: function () { btn.classList.remove('mo-wk', 'go'); btn.style.minWidth = mw; btn.innerHTML = was; btn.disabled = false; } };
}
function ok(btn) {
  if (!btn) return;
  btn.insertAdjacentHTML('afterbegin', '<svg class="mo-okt" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="100"/></svg>');
  btn.classList.add('mo-ok'); setTimeout(function () { btn.classList.remove('mo-ok'); }, 1200);
}

/* ====================================================================
   6. Loading shapes
   ==================================================================== */
/* shapes(lines): grey blocks in the shape of what is coming. Each line is [width, height] or a list of them for one row. */
function shapes(lines) {
  return '<div class="mo-skw" aria-hidden="true">' + lines.map(function (l) {
    if (typeof l[0] === 'object') return '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">' + l.map(function (c) { return '<span class="mo-sk" style="width:' + c[0] + ';height:' + c[1] + 'px"></span>'; }).join('') + '</div>';
    return '<span class="mo-sk" style="width:' + l[0] + ';height:' + l[1] + 'px;margin-top:12px"></span>';
  }).join('') + '</div>';
}
/* arrive(el): the real content has just replaced the shapes */
function arrive(el) { if (!el || calm()) return; el.classList.remove('mo-in'); void el.offsetWidth; el.classList.add('mo-in'); setTimeout(function () { el.classList.remove('mo-in'); }, 500); }

/* ====================================================================
   7. Day and night: the new look spreads out from the button
   ==================================================================== */
function wipe(from, apply) {
  if (!document.startViewTransition || calm() || !from) { apply(); return; }
  var r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), t;
  try { t = document.startViewTransition(apply); } catch (e) { apply(); return; }
  t.ready.then(function () {
    document.documentElement.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
      { duration: 520, easing: 'cubic-bezier(.23,1,.32,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(function () { /* the look has changed already; only the wipe is missing */ });
}

/* ====================================================================
   8. Less movement: the switch on Me. init() is called by the app once its settings are read.
   ==================================================================== */
function init() {
  var cfg = typeof CFG !== 'undefined' ? CFG : {};
  document.body.classList.toggle('calm', !!cfg.calm);
  var sw = document.getElementById('mo-calm'); if (!sw) return;
  var paint = function () {
    sw.setAttribute('aria-checked', String(RM.matches || !!cfg.calm)); sw.disabled = RM.matches;
    var n = document.getElementById('mo-calm-n'); if (n) n.textContent = RM.matches ? 'On, because this device is set to reduce motion.' : 'Turns off the sliding, rolling and drawing. Everything still works.';
  };
  sw.addEventListener('click', function () {
    cfg.calm = !cfg.calm; try { LS.set(cfg); } catch (e) {}
    document.body.classList.toggle('calm', !!cfg.calm); paint(); glQueue();
    if (typeof window.toast === 'function') window.toast(cfg.calm ? 'Less movement is on' : 'Movement is back on');
  });
  if (RM.addEventListener) RM.addEventListener('change', paint);
  paint();
}

document.body.classList.add('mo');
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', glStart); else glStart();

window.MO = { calm: calm, toast: toast, tick: tick, closeRow: closeRow, roll: roll, rollAll: rollAll, work: work, ok: ok, shapes: shapes, arrive: arrive, wipe: wipe, init: init, sync: glQueue };
})();
