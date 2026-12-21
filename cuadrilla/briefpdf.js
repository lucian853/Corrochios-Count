/* La Cuadrilla · the briefing sheet as a PDF (v0.32)
   Draws the approved pre-shift sheet (the classic Excel look) as a one-page A4 PDF, in the browser,
   with the two standard fonts every PDF reader has (Helvetica and Helvetica Bold). Nothing is sent anywhere.
   BRIEFPDF.make(sheet) gives the bytes; BRIEFPDF.runs(line) is the rule for what is bold on a line. */
(function () {
'use strict';
var WN = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], WB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
/* characters outside Latin-1 that the standard fonts have (Windows-1252) */
var CP = { 0x20AC: 128, 0x201A: 130, 0x0192: 131, 0x201E: 132, 0x2026: 133, 0x2020: 134, 0x2021: 135, 0x02C6: 136, 0x2030: 137, 0x0160: 138, 0x2039: 139, 0x0152: 140, 0x017D: 142,
  0x2018: 145, 0x2019: 146, 0x201C: 147, 0x201D: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x02DC: 152, 0x2122: 153, 0x0161: 154, 0x203A: 155, 0x0153: 156, 0x017E: 158, 0x0178: 159 };
var SWAP = { '\u2192': '\u203A', '\u2190': '\u2039', '\u2212': '-', '\u2011': '-', '\u2010': '-', '\u00A0': ' ', '\u2009': ' ', '\u202F': ' ', '\u2713': 'x', '\u2714': 'x', '\u00D7': 'x' };
function code(ch) {
  var c = ch.charCodeAt(0);
  if (c >= 32 && c < 127) return c;
  if (c >= 160 && c <= 255) return c;
  if (CP[c]) return CP[c];
  return 0;
}
/* text the fonts can show: swaps a few signs, drops accents the fonts lack, leaves out the rest (emoji) */
function clean(s) {
  var out = '';
  s = String(s == null ? '' : s);
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i), c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDFFF) continue;
    if (SWAP[ch]) ch = SWAP[ch];
    if (ch === '\t') ch = ' ';
    if (ch === '\n') { out += ch; continue; }
    if (code(ch)) { out += ch; continue; }
    var base = ch.normalize ? ch.normalize('NFD').charAt(0) : '';
    if (base && base !== ch && code(base)) out += base;
  }
  return out;
}
function widthOf(s, bold, size) { var t = bold ? WB : WN, w = 0; for (var i = 0; i < s.length; i++) { var c = code(s.charAt(i)); w += c ? t[c - 32] : 0; } return w * size / 1000; }
function hex(s) { var h = ''; for (var i = 0; i < s.length; i++) { var c = code(s.charAt(i)) || 63; h += (c < 16 ? '0' : '') + c.toString(16); } return h; }

/* what is bold on a line: a line in capitals, a time at the start ("18:00", "17:45–18:45"), or a label before a colon */
function runs(line) {
  line = clean(line).replace(/\s+$/, '');
  if (!line) return [];
  var letters = line.replace(/[^A-Za-z\u00C0-\u00FF]/g, '');
  if (letters.length >= 3 && letters === letters.toUpperCase() && line.length <= 60) return [{ t: line, b: 1 }];
  var m = /^(\s*(?:\d\)|\u2022)?\s*\d{1,2}[:.]\d{2}(?:\s*[\u2013-]\s*\d{1,2}[:.]\d{2})?)(\s+)(?=\S)/.exec(line);
  if (m) return [{ t: m[1], b: 1 }, { t: m[2] + line.slice(m[0].length), b: 0 }];
  m = /^(.{2,44}?:)(\s+)(?=\S)/.exec(line);
  if (m && !/^\d+\)/.test(m[1])) return [{ t: m[1], b: 1 }, { t: m[2] + line.slice(m[0].length), b: 0 }];
  return [{ t: line, b: 0 }];
}
/* lines of text -> rows of runs that fit a width */
function wrap(parts, width, size) {
  var rows = [], row = [], x = 0;
  function push() { rows.push(row); row = []; x = 0; }
  function add(t, b) { if (!t) return; var last = row[row.length - 1]; if (last && last.b === b) last.t += t; else row.push({ t: t, b: b }); x += widthOf(t, b, size); }
  parts.forEach(function (r) {
    var words = r.t.split(/( +)/);
    words.forEach(function (wd) {
      if (!wd) return;
      var ww = widthOf(wd, r.b, size);
      if (/^ +$/.test(wd)) { if (x > 0 && x + ww <= width) add(wd, r.b); return; }
      if (x + ww <= width + 0.01) return add(wd, r.b);
      if (x > 0) { // take the trailing space off, start a new row
        var l = row[row.length - 1]; if (l) l.t = l.t.replace(/ +$/, '');
        push();
      }
      while (widthOf(wd, r.b, size) > width && wd.length > 1) { // one word wider than the box
        var n = wd.length - 1; while (n > 1 && widthOf(wd.slice(0, n), r.b, size) > width) n--;
        add(wd.slice(0, n), r.b); push(); wd = wd.slice(n);
      }
      add(wd, r.b);
    });
  });
  if (row.length || !rows.length) rows.push(row);
  return rows;
}
/* a block of text (several lines) -> wrapped rows */
function para(text, width, size, o) {
  o = o || {};
  var out = [];
  (Array.isArray(text) ? text : clean(text).split('\n')).forEach(function (ln) {
    var rr = typeof ln === 'string' ? (o.plain ? [{ t: clean(ln), b: o.bold ? 1 : 0 }] : runs(ln)) : ln;
    if (o.bold) rr.forEach(function (r) { r.b = 1; });
    if (!rr.length) { if (o.keepEmpty) out.push([]); return; }
    wrap(rr, width, size).forEach(function (r) { out.push(r); });
  });
  return out;
}

var COL = { BLUE: [74, 134, 232], LBLUE: [164, 194, 244], CREAM: [255, 242, 204], RED: [234, 67, 53], NAVY: [28, 69, 135], YEL: [255, 255, 0], GRN: [147, 196, 125],
  PINK: [234, 153, 153], LPINK: [244, 204, 204], ORANGE: [246, 178, 107], LORANGE: [252, 229, 205], LGREY: [243, 243, 243], WHITE: [255, 255, 255] };
function rgb(c) { return (c[0] / 255).toFixed(3) + ' ' + (c[1] / 255).toFixed(3) + ' ' + (c[2] / 255).toFixed(3); }
function f2(n) { return (Math.round(n * 100) / 100).toString(); }

var PW = 595.28, PH = 841.89, MX = 20, MY = 20, GAP = 9;
var LH = 1.2; // line height as a share of the font size

function make(d) {
  d = d || {};
  var W = PW - 2 * MX, unit = W / 121, cw = [10, 13, 13, 13, 24, 24, 24].map(function (n) { return n * unit; });
  var X = [MX]; cw.forEach(function (w, i) { X.push(X[i] + w); }); // X[0]=B … X[7]=right edge
  var ops = [], y = 0; // y runs down from the top of the content; turned over when written
  var S = 8, SH = 10.5; // body and heading sizes

  function need(rows, size, padY) { return Math.max(1, rows.length) * size * LH + 2 * (padY == null ? 3 : padY); }
  /* a cell: box, fill, text. o: {bg, color, size, align:'c'|'l', valign:'m'|'t', padX, padY} */
  function cell(x, top, w, h, rows, o) {
    o = o || {};
    var size = o.size || S, padX = o.padX == null ? 4 : o.padX, padY = o.padY == null ? 3 : o.padY;
    ops.push({ k: 'box', x: x, y: top, w: w, h: h, bg: o.bg || null });
    if (!rows || !rows.length) return;
    var th = rows.length * size * LH, ty = o.valign === 't' ? top + padY : top + (h - th) / 2;
    rows.forEach(function (row, i) {
      var rw = 0; row.forEach(function (r) { rw += widthOf(r.t, r.b, size); });
      var tx = o.align === 'l' ? x + padX : x + (w - rw) / 2, base = ty + i * size * LH + size * 0.93;
      row.forEach(function (r) { if (r.t) ops.push({ k: 'txt', x: tx, y: base, t: r.t, b: r.b, size: size, color: o.color || [0, 0, 0] }); tx += widthOf(r.t, r.b, size); });
    });
  }
  function txt(text, w, size, o) { return para(text, w - 8, size || S, o); }
  function one(text, bold) { return [[{ t: clean(text), b: bold ? 1 : 0 }]]; }

  /* ----- 1. header, staff on the left, the service notes on the right ----- */
  cell(X[0], y, W, 18, one(d.title || 'Corrochios \u00B7 Restaurant', 1), { bg: COL.BLUE, size: 11 }); y += 18;
  cell(X[0], y, cw[0], 16, one('Section', 1), { bg: COL.LGREY });
  cell(X[1], y, cw[1] + cw[2], 16, one('Staff', 1), { bg: COL.LGREY });
  cell(X[3], y, X[7] - X[3], 16, one(d.date || '', 1), { bg: COL.LGREY }); y += 16;
  var top1 = y, lw = cw[1] + cw[2];
  var groups = (d.staff || []).map(function (g) {
    var rows = [], ppl = g.people || [];
    if (ppl.length === 1) { rows = txt([[{ t: clean(ppl[0].n), b: 1 }]], lw, S); if (ppl[0].sub) rows = rows.concat(txt([[{ t: clean(ppl[0].sub), b: 0 }]], lw, S)); }
    else ppl.forEach(function (p) { rows = rows.concat(txt([[{ t: clean(p.n), b: 1 }, { t: p.sub ? '  ' + clean(p.sub) : '', b: 0 }]], lw, S)); });
    return { g: g, rows: rows, h: Math.max(24, need(rows, S, 3.5)) };
  });
  var right = [
    { k: 'mgr', h: 24 }, { k: 'host', h: 24 }, { k: 'cov', h: 24 },
    { k: 'service', lab: 'General\nService\nNotes', rows: txt(d.service || '', X[7] - X[4], 8.6), size: 8.6 },
    { k: 'food', lab: 'Food Menu\nNotes', rows: txt(d.food || '', X[7] - X[4], S), size: S },
    { k: 'bar', lab: 'Bar Notes', rows: txt(d.bar || '', X[7] - X[4], S), size: S }
  ];
  right.forEach(function (r) { if (r.rows) r.h = Math.max(r.k === 'service' ? 40 : 30, need(r.rows, r.size, 5)); });
  var hl = 0, hr = 0; groups.forEach(function (g) { hl += g.h; }); right.forEach(function (r) { hr += r.h; });
  var H1 = Math.max(hl, hr);
  if (hl < H1 && groups.length) { var ex = (H1 - hl) / groups.length; groups.forEach(function (g) { g.h += ex; }); }
  if (hr < H1) right[3].h += H1 - hr;
  var yy = top1;
  groups.forEach(function (g) {
    cell(X[0], yy, cw[0], g.h, txt(g.g.label, cw[0] + 4, S, { bold: 1, plain: 1 }), { bg: COL[g.g.bg] || COL.LBLUE });
    cell(X[1], yy, lw, g.h, g.rows, { bg: COL.CREAM }); yy += g.h;
  });
  if (!groups.length) cell(X[0], yy, cw[0] + lw, H1, [], {});
  yy = top1;
  var rw3 = X[7] - X[4];
  right.forEach(function (r) {
    if (r.k === 'mgr') { cell(X[3], yy, cw[3], r.h, one('Manager', 1), { bg: COL.NAVY, color: [255, 255, 255] }); cell(X[4], yy, rw3, r.h, txt(d.mgr || '', rw3, S, { bold: 1, plain: 1 }), {}); }
    else if (r.k === 'host') { cell(X[3], yy, cw[3], r.h, one('Host', 1), { bg: COL.RED, color: [255, 255, 255] }); cell(X[4], yy, rw3, r.h, txt(d.host || '', rw3, S, { bold: 1, plain: 1 }), {}); }
    else if (r.k === 'cov') {
      cell(X[3], yy, cw[3], r.h, [], {});
      cell(X[4], yy, cw[4], r.h, one('COVERS ' + (d.covers || ''), 1), {}); cell(X[5], yy, cw[5], r.h, one('RESERVATIONS ' + (d.res || ''), 1), {}); cell(X[6], yy, cw[6], r.h, one('LAST RES. ' + (d.last || ''), 1), {});
    } else { cell(X[3], yy, cw[3], r.h, txt(r.lab, cw[3], S, { bold: 1, plain: 1 }), {}); cell(X[4], yy, rw3, r.h, r.rows, { align: 'l', size: r.size, padX: 6 }); }
    yy += r.h;
  });
  y = top1 + H1 + GAP;

  /* ----- 2. tonight's notes: one labelled row per topic ----- */
  cell(X[0], y, W, 18, one(d.notesTitle || "TONIGHT'S NOTES \u00B7 RESTAURANT", 1), { bg: COL.ORANGE, size: SH }); y += 18;
  var nlw = cw[0] + cw[1], ntw = X[7] - X[2];
  (d.notes || []).forEach(function (n) {
    var rows = txt(n.text || '', ntw - 4, S), h = Math.max(22, need(rows, S, 5));
    cell(X[0], y, nlw, h, txt(n.label, nlw, S, { bold: 1, plain: 1 }), n.red ? { bg: COL.RED, color: [255, 255, 255] } : { bg: n.grey ? COL.LGREY : COL.LORANGE });
    cell(X[2], y, ntw, h, rows, { align: 'l', padX: 6 }); y += h;
  });
  y += GAP;

  /* ----- 3. focus of the night ----- */
  var fl = clean(d.focus || '').split('\n').filter(function (l) { return l.trim(); }).slice(0, 6);
  while (fl.length < 2) fl.push('');
  var fx = X[3], fw = X[7] - X[3], fr = fl.map(function (l) { var rows = txt(l, fw - 4, S); return { rows: rows, h: Math.max(22, need(rows, S, 5)) }; }), fh = 0;
  fr.forEach(function (r) { fh += r.h; });
  cell(X[0], y, fx - X[0], fh, txt('FOCUS OF\nTHE NIGHT', fx - X[0], SH, { bold: 1, plain: 1 }), { bg: COL.ORANGE, size: SH });
  fr.forEach(function (r) { cell(fx, y, fw, r.h, r.rows, { bg: COL.LORANGE, align: 'l', padX: 6 }); y += r.h; });
  y += GAP;

  /* ----- 4. dessert cocktail, when there is one ----- */
  if (d.dessert && (d.dessert.n || d.dessert.w || d.dessert.h)) {
    var dw = X[7] - X[4], r1 = txt(d.dessert.w || '', dw - 4, S, { plain: 1 }), r2 = txt(d.dessert.h || '', dw - 4, S, { plain: 1 });
    var h1 = Math.max(24, need(r1, S, 5)), h2 = Math.max(24, need(r2, S, 5));
    cell(X[0], y, fx - X[0], h1 + h2, txt('DESSERT COCKTAIL\nOF THE NIGHT\n' + (d.dessert.n || ''), fx - X[0], 9, { bold: 1, plain: 1 }), { bg: COL.PINK, size: 9 });
    cell(X[3], y, cw[3], h1, one('What it is', 1), { bg: COL.LPINK }); cell(X[4], y, dw, h1, r1, { align: 'l', padX: 6 });
    cell(X[3], y + h1, cw[3], h2, one('How to sell it', 1), { bg: COL.LPINK }); cell(X[4], y + h1, dw, h2, r2, { align: 'l', padX: 6 });
    y += h1 + h2 + GAP;
  }

  /* ----- 5. reminders ----- */
  var rem = d.rem || ['', '', ''], rcw = [cw[3] + cw[4], cw[5], cw[6]], rx = [X[3], X[5], X[6]];
  var rrows = rem.map(function (t, i) {
    var lines = clean(t).split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return [{ t: '\u2022 ' + l.replace(/^\s*[\u2022*-]\s*/, ''), b: 0 }]; });
    return txt(lines, rcw[i] - 2, S);
  });
  var rh = 30; rrows.forEach(function (r) { rh = Math.max(rh, need(r, S, 5)); });
  cell(X[0], y, X[3] - X[0], 15 + rh, one('REMINDERS', 1), { bg: COL.PINK, size: SH });
  ['DURING SERVICE', 'ALLERGENS & ADMIN', 'CLOSING'].forEach(function (t, i) { cell(rx[i], y, rcw[i], 15, one(t, 1), { bg: COL.LPINK, size: 7.4 }); cell(rx[i], y + 15, rcw[i], rh, rrows[i], { align: 'l', valign: 't', padX: 5, padY: 5 }); });
  y += 15 + rh + GAP;

  /* ----- 6. upcoming events ----- */
  var ev = (d.events || []).filter(function (e) { return e && (e[0] || e[1] || e[2]); });
  cell(X[0], y, cw[0], 16, one('DATE', 1), { bg: COL.LPINK }); cell(X[1], y, X[6] - X[1], 16, one('UPCOMING EVENTS', 1), { bg: COL.LPINK }); cell(X[6], y, cw[6], 16, one('WHERE?', 1), { bg: COL.LPINK }); y += 16;
  if (!ev.length) ev = [['', '', '']];
  ev.forEach(function (e) {
    var a = txt(e[0] || '', cw[0] + 4, S, { plain: 1 }), b = txt(e[1] || '', X[6] - X[1] - 4, 7.6, { plain: 1, bold: 1 }), c = txt(e[2] || '', cw[6], S, { plain: 1 });
    var h = Math.max(20, need(a, S, 4), need(b, 7.6, 4), need(c, S, 4));
    cell(X[0], y, cw[0], h, a, {}); cell(X[1], y, X[6] - X[1], h, b, { align: 'l', size: 7.6, padX: 6 }); cell(X[6], y, cw[6], h, c, {}); y += h;
  });

  /* ----- fit to one page, like the spreadsheet did, then write the file ----- */
  var avail = PH - 2 * MY, k = y > avail ? avail / y : 1, ox = (PW - PW * k) / 2;
  var c = ['q', k.toFixed(4) + ' 0 0 ' + k.toFixed(4) + ' ' + f2(ox) + ' ' + f2((PH - MY) * (1 - k)) + ' cm']; // smaller around the top centre: the top margin stays
  c.push('0.5 w 0 0 0 RG');
  function py(v) { return PH - MY - v; }
  ops.forEach(function (o) {
    if (o.k === 'box') {
      var r = f2(o.x) + ' ' + f2(py(o.y + o.h)) + ' ' + f2(o.w) + ' ' + f2(o.h) + ' re';
      c.push(o.bg ? rgb(o.bg) + ' rg ' + r + ' B' : r + ' S');
    } else {
      c.push('BT /' + (o.b ? 'F2' : 'F1') + ' ' + f2(o.size) + ' Tf ' + rgb(o.color) + ' rg ' + f2(o.x) + ' ' + f2(py(o.y)) + ' Td <' + hex(o.t) + '> Tj ET');
    }
  });
  c.push('Q');
  var stream = c.join('\n');
  var objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
    '<< /Title <' + hex(clean((d.title || 'Briefing') + ' ' + (d.date || ''))) + '> /Producer (La Cuadrilla) >>'
  ];
  var out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', offs = [];
  objs.forEach(function (o, i) { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  var xref = out.length;
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
  offs.forEach(function (n) { out += ('0000000000' + n).slice(-10) + ' 00000 n \n'; });
  out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info 7 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  var bytes = new Uint8Array(out.length);
  for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return { bytes: bytes, scale: k, height: y };
}

window.BRIEFPDF = { make: make, runs: runs, clean: clean, widthOf: widthOf, wrap: wrap };
})();
