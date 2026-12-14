/* IQ-тесты — весы, пазлы, кубики Коса, домино, числовые и буквенные ряды, символы для заданий на скорость */
(function () {
  'use strict';
  var IQ = window.IQ, D = IQ.draw;
  var G = IQ.gen = IQ.gen || {};
  var f2 = D.f2;
  function cl(o) { return JSON.parse(JSON.stringify(o)); }

  // ================= Весы (Figure Weights) =================
  var WSH = [
    { s: 'circle', c: '#e0473e' }, { s: 'square', c: '#2d6cdf' }, { s: 'triangle', c: '#f2b02c' },
    { s: 'star', c: '#2c9b54' }, { s: 'hexagon', c: '#8a4fd6' }, { s: 'diamond', c: '#f07c1f' }
  ];
  function msWeight(ms, w) { var t = 0; for (var k in ms) t += ms[k] * w[k]; return t; }
  function msCount(ms) { var t = 0; for (var k in ms) t += ms[k]; return t; }
  function msKey(ms) { return Object.keys(ms).filter(function (k) { return ms[k] > 0; }).sort().map(function (k) { return k + ':' + ms[k]; }).join(','); }
  function drawItems(ms, cx, y, shapes, size) {
    var list = [];
    Object.keys(ms).sort().forEach(function (k) { for (var i = 0; i < ms[k]; i++) list.push(+k); });
    var n = list.length, per = n > 4 ? Math.ceil(n / 2) : n, out = '', s = size || 13;
    for (var i = 0; i < n; i++) {
      var row = Math.floor(i / per), col = i % per, inRow = row === 0 ? Math.min(per, n) : n - per;
      var x = cx + (col - (inRow - 1) / 2) * (s * 2.05), yy = y - s - row * (s * 2.05);
      var sh = shapes[list[i]];
      out += D.shape(sh.s, x, yy, s * 0.95, { fill: sh.c, sw: 1.6 });
    }
    return out;
  }
  function scaleSvg(L, R, shapes, opts) {
    opts = opts || {};
    var W = 300, H = 120;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="scale-svg" aria-hidden="true">';
    s += '<line x1="150" y1="40" x2="150" y2="112" stroke="#555" stroke-width="4"/><polygon points="130,114 170,114 150,100" fill="#555"/>';
    s += '<line x1="40" y1="44" x2="260" y2="44" stroke="#333" stroke-width="5" stroke-linecap="round"/>';
    s += '<line x1="40" y1="44" x2="40" y2="92" stroke="#888" stroke-width="1.5"/><line x1="260" y1="44" x2="260" y2="92" stroke="#888" stroke-width="1.5"/>';
    s += '<path d="M8 92 Q40 104 72 92 Z" fill="#c9ccda" stroke="#666"/><path d="M228 92 Q260 104 292 92 Z" fill="#c9ccda" stroke="#666"/>';
    s += drawItems(L, 40, 92, shapes, opts.size || 11);
    if (R) s += drawItems(R, 260, 92, shapes, opts.size || 11);
    else s += '<text x="260" y="80" text-anchor="middle" font-size="34" font-weight="800" fill="#9aa0b4" font-family="system-ui, sans-serif">?</text>';
    return s + '</svg>';
  }
  function optionSvg(ms, shapes) {
    var n = msCount(ms), s = 12;
    var h = n > 4 ? 64 : 38;
    var svg = '<svg viewBox="0 0 100 ' + h + '" class="fig" aria-hidden="true">' + drawItems(ms, 50, h - 4, shapes, s * 0.9) + '</svg>';
    return svg;
  }
  G.weights = function (rng, level) {
    for (var tries = 0; tries < 200; tries++) {
      var nSh = level <= 3 ? 2 : level <= 6 ? 3 : 4;
      var shapes = rng.sample(WSH, nSh);
      // веса: последняя фигура = 1, остальные — кратные
      var w = {}, clues = [];
      var idx = IQ.range(nSh);
      w[nSh - 1] = 1;
      for (var i = nSh - 2; i >= 0; i--) {
        var mult = rng.int(2, level >= 7 ? 4 : 3);
        if (level >= 5 && i < nSh - 2 && rng.chance(0.5)) {
          // A = B + C (сумма)
          w[i] = w[i + 1] + w[nSh - 1] * rng.int(1, 2);
        } else w[i] = w[i + 1] * mult;
      }
      // подсказки: связать каждую фигуру со следующей
      for (i = 0; i < nSh - 1; i++) {
        var a = i, b = i + 1, L = {}, R = {};
        if (w[a] % w[b] === 0) { L[a] = 1; R[b] = w[a] / w[b]; }
        else {
          // найти комбинацию из b и последней фигуры
          var rem = w[a], cb = Math.floor(rem / w[b]);
          R[b] = cb; rem -= cb * w[b];
          if (rem > 0) R[nSh - 1] = (R[nSh - 1] || 0) + rem / w[nSh - 1];
          L[a] = 1;
        }
        if (msCount(R) > 6) { L = {}; R = {}; L[a] = 1; L[b] = 0; }
        clues.push([L, R]);
      }
      if (clues.some(function (c) { return msCount(c[1]) === 0 || msCount(c[1]) > 6; })) continue;
      if (level >= 8 && rng.chance(0.5)) clues = rng.shuffle(clues);
      // цель: левая чаша
      var left = {};
      if (level <= 2) left[0] = rng.int(1, 2);
      else if (level <= 5) { left[0] = 1; left[rng.int(1, nSh - 1)] = (left[1] || 0) + 1; }
      else { left[0] = rng.int(1, 2); left[rng.int(1, nSh - 2) || 1] = rng.int(1, 2); }
      var target = msWeight(left, w);
      // правильный ответ: выразить вес через фигуры, которых нет слева (или самые мелкие)
      var right = null;
      var cand = [];
      function enumerate(k, cur, wsum) {
        if (k === nSh) { if (wsum === target && msCount(cur) >= 1 && msCount(cur) <= 6) cand.push(cl(cur)); return; }
        for (var c = 0; c <= 6; c++) {
          if (wsum + c * w[k] > target) break;
          cur[k] = c; enumerate(k + 1, cur, wsum + c * w[k]);
        }
        cur[k] = 0;
      }
      enumerate(0, {}, 0);
      cand = cand.filter(function (m) { var same = true; for (var k in left) if (left[k] !== (m[k] || 0)) same = false; for (var k2 in m) if ((m[k2] || 0) !== (left[k2] || 0)) same = false; return !same; });
      cand = cand.filter(function (m) { for (var k in left) if (left[k] && m[k] && level <= 6) return false; return true; });
      if (!cand.length) continue;
      right = rng.pick(cand);
      // неверные варианты: вес отличается
      var wrong = [], seen = {};
      seen[msKey(right)] = 1;
      var g = 0;
      while (wrong.length < 4 && g++ < 400) {
        var m = cl(right), k3 = +rng.pick(Object.keys(m).filter(function (q) { return m[q] > 0; }).concat(IQ.range(nSh).map(String)));
        var d = rng.pick([1, -1, 1, 2, -2]);
        m[k3] = Math.max(0, (m[k3] || 0) + d);
        if (rng.chance(0.3)) { var k4 = rng.int(0, nSh - 1); m[k4] = Math.max(0, (m[k4] || 0) + rng.pick([1, -1])); }
        var cnt = msCount(m);
        if (cnt < 1 || cnt > 6) continue;
        if (msWeight(m, w) === target) continue;
        var ky = msKey(m);
        if (seen[ky]) continue;
        seen[ky] = 1; wrong.push(m);
      }
      if (wrong.length < 4) continue;
      var all = [right].concat(wrong), order = rng.shuffle([0, 1, 2, 3, 4]);
      var stem = '<div class="scales">' + clues.map(function (c) { return scaleSvg(c[0], c[1], shapes); }).join('') + scaleSvg(left, null, shapes) + '</div>';
      return { type: 'mc', kind: 'fig', layout: 'weights', stem: stem, options: order.map(function (j) { return optionSvg(all[j], shapes); }), answer: order.indexOf(0), level: level };
    }
    throw new Error('weights failed');
  };

  // ================= Пазлы из клеток (Visual Puzzles / Form Patterns) =================
  function norm(cells) {
    var mx = Infinity, my = Infinity;
    cells.forEach(function (c) { mx = Math.min(mx, c[0]); my = Math.min(my, c[1]); });
    return cells.map(function (c) { return [c[0] - mx, c[1] - my]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  }
  function rot90(cells) { return norm(cells.map(function (c) { return [-c[1], c[0]]; })); }
  function orients(cells) { var o = [norm(cells)]; for (var i = 0; i < 3; i++) o.push(rot90(o[o.length - 1])); return o; }
  function pkey(cells) { return norm(cells).map(function (c) { return c[0] + '.' + c[1]; }).join('|'); }
  function canonKey(cells) { return orients(cells).map(pkey).sort()[0]; }
  function connected(cells) {
    if (!cells.length) return false;
    var set = {}; cells.forEach(function (c) { set[c[0] + ',' + c[1]] = 1; });
    var seen = {}, st = [cells[0]]; seen[cells[0][0] + ',' + cells[0][1]] = 1; var n = 1;
    while (st.length) {
      var c = st.pop();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var k = (c[0] + d[0]) + ',' + (c[1] + d[1]);
        if (set[k] && !seen[k]) { seen[k] = 1; n++; st.push([c[0] + d[0], c[1] + d[1]]); }
      });
    }
    return n === cells.length;
  }
  function canTile(target, pieces, allowRot) {
    var tset = {}; target.forEach(function (c) { tset[c[0] + ',' + c[1]] = 1; });
    var total = 0; pieces.forEach(function (p) { total += p.length; });
    if (total !== target.length) return false;
    var used = {};
    var po = pieces.map(function (p) { return allowRot ? orients(p) : [norm(p)]; });
    function firstFree() {
      var best = null;
      target.forEach(function (c) { var k = c[0] + ',' + c[1]; if (!used[k] && (!best || c[1] < best[1] || (c[1] === best[1] && c[0] < best[0]))) best = c; });
      return best;
    }
    var placed = pieces.map(function () { return false; });
    function rec(n) {
      if (n === pieces.length) return true;
      var f = firstFree(); if (!f) return false;
      for (var i = 0; i < pieces.length; i++) {
        if (placed[i]) continue;
        for (var o = 0; o < po[i].length; o++) {
          var cells = po[i][o];
          // клетка cells[0] (первая по порядку) кладётся на свободную клетку f
          var dx = f[0] - cells[0][0], dy = f[1] - cells[0][1], ok = true, keys = [];
          for (var j = 0; j < cells.length; j++) {
            var k = (cells[j][0] + dx) + ',' + (cells[j][1] + dy);
            if (!tset[k] || used[k]) { ok = false; break; }
            keys.push(k);
          }
          if (!ok) continue;
          keys.forEach(function (kk) { used[kk] = 1; }); placed[i] = true;
          if (rec(n + 1)) return true;
          keys.forEach(function (kk) { delete used[kk]; }); placed[i] = false;
        }
      }
      return false;
    }
    return rec(0);
  }
  function outlineSvg(cells, color, unit, pad, vbW, vbH, oy) {
    var set = {}; cells.forEach(function (c) { set[c[0] + ',' + c[1]] = 1; });
    var s = '', px = pad, py = oy == null ? pad : oy;
    cells.forEach(function (c) { s += '<rect x="' + f2(px + c[0] * unit) + '" y="' + f2(py + c[1] * unit) + '" width="' + f2(unit + 0.4) + '" height="' + f2(unit + 0.4) + '" fill="' + color + '"/>'; });
    var e = '';
    cells.forEach(function (c) {
      var x = f2(px + c[0] * unit), y = f2(py + c[1] * unit); unit = f2(unit);
      if (!set[c[0] + ',' + (c[1] - 1)]) e += 'M' + x + ' ' + y + 'H' + (x + unit);
      if (!set[c[0] + ',' + (c[1] + 1)]) e += 'M' + x + ' ' + (y + unit) + 'H' + (x + unit);
      if (!set[(c[0] - 1) + ',' + c[1]]) e += 'M' + x + ' ' + y + 'V' + (y + unit);
      if (!set[(c[0] + 1) + ',' + c[1]]) e += 'M' + (x + unit) + ' ' + y + 'V' + (y + unit);
    });
    s += '<path d="' + e + '" stroke="#1b1d29" stroke-width="2.2" stroke-linecap="square" fill="none"/>';
    return '<svg viewBox="0 0 ' + vbW + ' ' + vbH + '" class="fig" aria-hidden="true">' + s + '</svg>';
  }
  function pieceSvg(cells, color) {
    var n = norm(cells), w = 0, h = 0;
    n.forEach(function (c) { w = Math.max(w, c[0] + 1); h = Math.max(h, c[1] + 1); });
    var unit = Math.min(80 / Math.max(w, h, 3), 22);
    var ox = (100 - w * unit) / 2, oy = (100 - h * unit) / 2;
    return outlineSvg(n, color, unit, ox, 100, 100, oy);
  }
  function growRegion(rng, n, maxW, maxH) {
    var cells = [[0, 0]], set = { '0,0': 1 };
    while (cells.length < n) {
      var c = rng.pick(cells), d = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      var x = c[0] + d[0], y = c[1] + d[1], k = x + ',' + y;
      if (set[k]) continue;
      var test = norm(cells.concat([[x, y]])), W = 0, H = 0;
      test.forEach(function (q) { W = Math.max(W, q[0] + 1); H = Math.max(H, q[1] + 1); });
      if (W > maxW || H > maxH) continue;
      set[k] = 1; cells.push([x, y]);
    }
    return norm(cells);
  }
  function hasHole(cells) {
    var set = {}, W = 0, H = 0;
    cells.forEach(function (c) { set[c[0] + ',' + c[1]] = 1; W = Math.max(W, c[0] + 1); H = Math.max(H, c[1] + 1); });
    // заливка снаружи
    var seen = {}, st = [[-1, -1]]; seen['-1,-1'] = 1;
    while (st.length) {
      var c = st.pop();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var x = c[0] + d[0], y = c[1] + d[1], k = x + ',' + y;
        if (x < -1 || y < -1 || x > W || y > H || seen[k] || set[k]) return;
        seen[k] = 1; st.push([x, y]);
      });
    }
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var k = x + ',' + y; if (!set[k] && !seen[k]) return true; }
    return false;
  }
  function partition(rng, cells, k, minSize) {
    for (var t = 0; t < 60; t++) {
      var seeds = rng.sample(cells, k), owner = {}, front = [];
      seeds.forEach(function (s, i) { owner[s[0] + ',' + s[1]] = i; front.push([s, i]); });
      var set = {}; cells.forEach(function (c) { set[c[0] + ',' + c[1]] = 1; });
      var guard = 0;
      while (Object.keys(owner).length < cells.length && guard++ < 5000) {
        var f = rng.pick(front), c = f[0], d = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        var kx = (c[0] + d[0]) + ',' + (c[1] + d[1]);
        if (set[kx] && owner[kx] == null) { owner[kx] = f[1]; front.push([[c[0] + d[0], c[1] + d[1]], f[1]]); }
      }
      if (Object.keys(owner).length < cells.length) continue;
      var pieces = IQ.range(k).map(function () { return []; });
      cells.forEach(function (c) { pieces[owner[c[0] + ',' + c[1]]].push(c); });
      if (pieces.some(function (p) { return p.length < minSize || !connected(p); })) continue;
      return pieces.map(norm);
    }
    return null;
  }
  function mutatePiece(rng, p) {
    for (var t = 0; t < 50; t++) {
      var cells = cl(p), i = rng.int(0, cells.length - 1);
      var set = {}; cells.forEach(function (c) { set[c[0] + ',' + c[1]] = 1; });
      cells.splice(i, 1);
      var nb = [];
      cells.forEach(function (c) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var k = (c[0] + d[0]) + ',' + (c[1] + d[1]); if (!set[k]) nb.push([c[0] + d[0], c[1] + d[1]]); }); });
      if (!nb.length) continue;
      var add = rng.pick(nb);
      if (rng.chance(0.25)) cells.push(add); else cells.push(add);
      if (rng.chance(0.2) && cells.length > 3) cells.pop();
      if (!connected(cells)) continue;
      var r = norm(cells);
      if (canonKey(r) !== canonKey(p)) return r;
    }
    return null;
  }
  // k — число частей (2 или 3); rotate — показывать части повёрнутыми
  G.puzzle = function (rng, level, opts) {
    opts = opts || {};
    var k = opts.k || 3, nOpt = opts.nOpt || 6;
    var size = level <= 2 ? 7 + k : level <= 5 ? 9 + k * 2 : 11 + k * 2;
    var rotate = level >= 4;
    var color = opts.color || '#3f7fd9';
    for (var tries = 0; tries < 200; tries++) {
      var target = growRegion(rng, size, level <= 3 ? 4 : 5, 4);
      if (hasHole(target)) continue;
      var pieces = partition(rng, target, k, size >= 9 ? 3 : 2);
      if (!pieces) continue;
      var opts2 = pieces.map(function (p) { return p; }), seen = {};
      pieces.forEach(function (p) { seen[canonKey(p)] = 1; });
      if (Object.keys(seen).length < k) continue;
      var g = 0;
      while (opts2.length < nOpt && g++ < 200) {
        var base = rng.pick(pieces), m = mutatePiece(rng, base);
        if (!m) continue;
        var ck = canonKey(m);
        if (seen[ck]) continue;
        seen[ck] = 1; opts2.push(m);
      }
      if (opts2.length < nOpt) continue;
      // проверка единственности решения
      var combos = [], ok = true, idx = IQ.range(nOpt);
      (function choose(start, cur) {
        if (cur.length === k) { combos.push(cur.slice()); return; }
        for (var i = start; i < nOpt; i++) { cur.push(i); choose(i + 1, cur); cur.pop(); }
      })(0, []);
      var solutions = 0;
      combos.forEach(function (cmb) { if (canTile(target, cmb.map(function (i) { return opts2[i]; }), true)) solutions++; });
      if (solutions !== 1) continue;
      var shown = opts2.map(function (p) {
        if (!rotate) return p;
        var o = orients(p); return o[rng.int(0, 3)];
      });
      var order = rng.shuffle(idx);
      var ans = [];
      order.forEach(function (j, pos) { if (j < k) ans.push(pos); });
      var W = 0, H = 0;
      target.forEach(function (c) { W = Math.max(W, c[0] + 1); H = Math.max(H, c[1] + 1); });
      var unit = 22, vbW = W * unit + 12, vbH = H * unit + 12;
      return {
        type: 'mc', kind: 'fig', layout: 'puzzle',
        stem: '<div class="vp-target">' + outlineSvg(target, color, unit, 6, vbW, vbH) + '</div>',
        options: order.map(function (j) { return pieceSvg(shown[j], color); }),
        answer: ans.sort(function (a, b) { return a - b; }), multi: k, level: level
      };
    }
    throw new Error('puzzle failed');
  };

  // ================= Кубики Коса (Block Design) =================
  // 0 белая, 1 красная, 2..5 — половинки (красный угол: 2 низ-лево, 3 низ-право, 4 верх-право, 5 верх-лево)
  var RED = '#d0312d';
  G.face = function (f, size) {
    size = size || 50;
    var s = size, p = '';
    if (f === 1) p = '<rect width="' + s + '" height="' + s + '" fill="' + RED + '"/>';
    else if (f === 2) p = '<polygon points="0,0 0,' + s + ' ' + s + ',' + s + '" fill="' + RED + '"/>';
    else if (f === 3) p = '<polygon points="' + s + ',0 ' + s + ',' + s + ' 0,' + s + '" fill="' + RED + '"/>';
    else if (f === 4) p = '<polygon points="0,0 ' + s + ',0 ' + s + ',' + s + '" fill="' + RED + '"/>';
    else if (f === 5) p = '<polygon points="0,0 ' + s + ',0 0,' + s + '" fill="' + RED + '"/>';
    return '<svg viewBox="0 0 ' + s + ' ' + s + '" aria-hidden="true"><rect width="' + s + '" height="' + s + '" fill="#fff"/>' + p + '</svg>';
  };
  G.designSvg = function (faces, n, lines) {
    var u = 50, s = '<svg viewBox="0 0 ' + (n * u) + ' ' + (n * u) + '" class="fig" aria-hidden="true">';
    for (var i = 0; i < n * n; i++) {
      var x = (i % n) * u, y = Math.floor(i / n) * u, f = faces[i];
      s += '<g transform="translate(' + x + ',' + y + ')">' + G.face(f, u).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>';
      if (lines) s += '<rect x="' + x + '" y="' + y + '" width="' + u + '" height="' + u + '" fill="none" stroke="#999" stroke-width="1"/>';
    }
    return s + '<rect x="1" y="1" width="' + (n * u - 2) + '" height="' + (n * u - 2) + '" fill="none" stroke="#333" stroke-width="2"/></svg>';
  };
  var MIRV = [0, 1, 3, 2, 5, 4];   // отражение слева-направо
  var MIRH = [0, 1, 5, 4, 3, 2];   // отражение сверху-вниз
  var ROTC = [0, 1, 5, 2, 3, 4];   // поворот на 90° по часовой: красный угол BL→TL, BR→BL, TR→BR, TL→TR
  ROTC = [0, 1, 5, 2, 3, 4];
  function symmetric(rng, n, kind, halfShare) {
    var f = new Array(n * n).fill(0);
    function rnd() { return rng.chance(halfShare) ? rng.int(2, 5) : rng.pick([0, 1]); }
    var r, c;
    if (kind === 'v') {
      for (r = 0; r < n; r++) for (c = 0; c < Math.ceil(n / 2); c++) {
        var v = rnd(); if (c === n - 1 - c && v >= 2) v = rng.pick([0, 1]);
        f[r * n + c] = v; f[r * n + (n - 1 - c)] = MIRV[v];
      }
    } else if (kind === 'h') {
      for (r = 0; r < Math.ceil(n / 2); r++) for (c = 0; c < n; c++) {
        var v2 = rnd(); if (r === n - 1 - r && v2 >= 2) v2 = rng.pick([0, 1]);
        f[r * n + c] = v2; f[(n - 1 - r) * n + c] = MIRH[v2];
      }
    } else if (kind === 'rot') {
      // поворотная симметрия 4-го порядка
      var m = Math.ceil(n / 2);
      for (r = 0; r < Math.floor(n / 2); r++) for (c = 0; c < m; c++) {
        var v3 = rnd(), rr = r, cc = c;
        for (var k = 0; k < 4; k++) { f[rr * n + cc] = v3; var nr = cc, nc = n - 1 - rr; rr = nr; cc = nc; v3 = ROTC[v3]; }
      }
      if (n % 2) f[(n >> 1) * n + (n >> 1)] = rng.pick([0, 1]);
    } else {
      for (var i = 0; i < n * n; i++) f[i] = rnd();
    }
    return f;
  }
  G.blockDesign = function (rng, level) {
    var n = level <= 4 ? 2 : 3;
    for (var t = 0; t < 200; t++) {
      var kind = level <= 2 ? rng.pick(['v', 'h']) : level <= 4 ? rng.pick(['v', 'h', 'rot']) : level <= 7 ? rng.pick(['v', 'h', 'rot']) : rng.pick(['rot', 'none', 'v']);
      var half = level <= 1 ? 0.25 : level <= 3 ? 0.6 : level <= 6 ? 0.55 : 0.75;
      var f = symmetric(rng, n, kind, half);
      var halves = f.filter(function (x) { return x >= 2; }).length;
      var reds = f.filter(function (x) { return x === 1; }).length;
      if (n === 2 && level === 1 && (halves > 0 || reds === 0 || reds === 4)) { if (t < 150) continue; }
      if (n === 2 && level >= 2 && halves < 2) continue;
      if (n === 3 && halves < 4) continue;
      if (f.every(function (x) { return x === f[0]; })) continue;
      return { type: 'block', n: n, faces: f, level: level };
    }
    return { type: 'block', n: n, faces: n === 2 ? [2, 3, 4, 5] : [5, 1, 4, 1, 0, 1, 3, 1, 2], level: level };
  };

  // ================= Домино (Айзенк) =================
  var PIPS = {
    0: [], 1: [[0.5, 0.5]], 2: [[0.25, 0.25], [0.75, 0.75]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
    4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
    6: [[0.25, 0.22], [0.75, 0.22], [0.25, 0.5], [0.75, 0.5], [0.25, 0.78], [0.75, 0.78]]
  };
  G.domino = function (top, bot, q) {
    var s = '<svg viewBox="0 0 50 98" class="dom" aria-hidden="true"><rect x="1.5" y="1.5" width="47" height="95" rx="7" fill="#fff" stroke="#111" stroke-width="2.4"/><line x1="7" y1="49" x2="43" y2="49" stroke="#111" stroke-width="2"/>';
    if (q) s += '<text x="25" y="62" text-anchor="middle" font-size="30" font-weight="800" fill="#9aa0b4" font-family="system-ui,sans-serif">?</text>';
    else {
      [[top, 2], [bot, 50]].forEach(function (h) {
        PIPS[h[0]].forEach(function (p) { s += '<circle cx="' + f2(3 + p[0] * 44) + '" cy="' + f2(h[1] + p[1] * 46) + '" r="4.2" fill="#111"/>'; });
      });
    }
    return s + '</svg>';
  };
  G.dominoSeq = function (rng, level) {
    for (var t = 0; t < 100; t++) {
      var dt = level <= 3 ? rng.pick([1, -1]) : level <= 6 ? rng.pick([1, 2, -1, -2, 3]) : rng.pick([2, 3, -2, -3]);
      var db = level <= 2 ? 0 : level <= 5 ? rng.pick([1, -1, 2]) : rng.pick([2, -2, 3, -3, 1]);
      var t0 = rng.int(0, 6), b0 = rng.int(0, 6), n = 5;
      var seq = [];
      for (var i = 0; i < n; i++) seq.push([((t0 + i * dt) % 7 + 7) % 7, ((b0 + i * db) % 7 + 7) % 7]);
      if (level >= 8 && rng.chance(0.5)) { // чередование верх/низ
        seq = seq.map(function (d, i) { return i % 2 ? [d[1], d[0]] : d; });
      }
      var ans = seq[n - 1], seen = {}, opts = [ans];
      seen[ans.join()] = 1;
      var cands = [[ans[0] + 1, ans[1]], [ans[0] - 1, ans[1]], [ans[0], ans[1] + 1], [ans[0], ans[1] - 1], [ans[1], ans[0]], [seq[n - 2][0], seq[n - 2][1]], [ans[0] + dt, ans[1]], [ans[0], ans[1] + db + 1]]
        .map(function (d) { return [((d[0] % 7) + 7) % 7, ((d[1] % 7) + 7) % 7]; });
      rng.shuffle(cands).forEach(function (d) { if (opts.length < 6 && !seen[d.join()]) { seen[d.join()] = 1; opts.push(d); } });
      if (opts.length < 6) continue;
      var order = rng.shuffle(IQ.range(6));
      return {
        type: 'mc', kind: 'fig', layout: 'domino',
        stem: '<div class="domino-row">' + seq.slice(0, n - 1).map(function (d) { return G.domino(d[0], d[1]); }).join('') + G.domino(0, 0, true) + '</div>',
        options: order.map(function (j) { return G.domino(opts[j][0], opts[j][1]); }), answer: order.indexOf(0), level: level
      };
    }
    throw new Error('domino failed');
  };

  // ================= Числовые ряды =================
  G.numberSeries = function (rng, level) {
    var seq, ans, show = 5, rule = '';
    for (var t = 0; t < 200; t++) {
      var a = rng.int(1, 9), d = rng.int(2, 9), k = rng.int(2, 3), i;
      seq = [];
      switch (Math.min(level, 10)) {
        case 1: a = rng.int(1, 20); for (i = 0; i < 6; i++) seq.push(a + i * d); rule = '+' + d; break;
        case 2: d = rng.int(3, 9); a = rng.int(5 * d + 2, 99); for (i = 0; i < 6; i++) seq.push(a - i * d); rule = '−' + d; break;
        case 3: a = rng.int(1, 5); for (i = 0; i < 6; i++) seq.push(a * Math.pow(2, i)); rule = '×2'; if (rng.chance(0.5)) { seq = []; var x = rng.int(2, 9); for (i = 0; i < 6; i++) { seq.push(x); x += i + 1 + (d > 5 ? 1 : 0); } rule = 'шаг растёт'; } break;
        case 4: { var p = rng.int(1, 9), q = rng.int(10, 30), dp = rng.int(2, 5), dq = rng.int(2, 6); for (i = 0; i < 7; i++) seq.push(i % 2 ? q + (i >> 1) * dq : p + (i >> 1) * dp); show = 6; rule = 'два ряда'; break; }
        case 5: { var x5 = rng.int(1, 6); for (i = 0; i < 6; i++) { seq.push(x5); x5 = x5 * 2 + (rng.chance(0.5) ? 1 : -1) * 0 + 1; } rule = '×2+1'; if (rng.chance(0.5)) { seq = []; var s1 = rng.int(1, 5), s2 = rng.int(2, 6); seq.push(s1, s2); for (i = 2; i < 7; i++) seq.push(seq[i - 1] + seq[i - 2]); show = 6; rule = 'сумма двух'; } break; }
        case 6: { var b6 = rng.int(1, 4); for (i = 0; i < 6; i++) seq.push((b6 + i) * (b6 + i) + (rng.chance(0) ? 1 : 0)); rule = 'квадраты'; if (rng.chance(0.5)) { seq = []; var x6 = rng.int(2, 6), m6 = rng.int(2, 3), a6 = rng.int(1, 4); for (i = 0; i < 6; i++) { seq.push(x6); x6 = i % 2 ? x6 * m6 : x6 + a6; } rule = 'чередование ×/+'; } break; }
        case 7: { var x7 = rng.int(2, 10), d7 = rng.int(1, 3), dd = rng.int(1, 3); for (i = 0; i < 6; i++) { seq.push(x7); x7 += d7; d7 += dd; } rule = 'разности растут'; if (rng.chance(0.5)) { seq = []; var x8 = rng.int(1, 3); for (i = 0; i < 6; i++) { seq.push(x8); x8 = x8 * (i + 2); } rule = '×2, ×3, ×4…'; } break; }
        case 8: { var p8 = rng.int(2, 4), q8 = rng.int(60, 99), d8 = rng.int(3, 9); for (i = 0; i < 7; i++) seq.push(i % 2 ? q8 - (i >> 1) * d8 : p8 * Math.pow(2, i >> 1)); show = 6; rule = 'два ряда разных типов'; break; }
        case 9: { var n9 = rng.int(1, 3); for (i = 0; i < 6; i++) seq.push(Math.pow(n9 + i, 3)); rule = 'кубы'; if (rng.chance(0.5)) { seq = []; var pr = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]; var st = rng.int(0, 4); for (i = 0; i < 6; i++) seq.push(pr[st + i]); rule = 'простые'; } break; }
        default: { var x10 = rng.int(1, 4), y10 = rng.int(2, 5); seq.push(x10, y10); for (i = 2; i < 7; i++) seq.push(seq[i - 1] * 2 - seq[i - 2] + i); show = 6; rule = 'сложная разность'; break; }
      }
      if (seq.length <= show) continue;
      ans = seq[show];
      if (Math.abs(ans) > 9999 || seq.slice(0, show).some(function (v) { return v < 0 || v > 9999; })) continue;
      break;
    }
    return {
      type: 'num', layout: 'numseq', level: level, rule: rule,
      prompt: 'Какое число должно стоять вместо знака вопроса?',
      stemText: seq.slice(0, show).join(',  ') + ',  ?', answer: ans
    };
  };

  // ================= Буквенные ряды (русский алфавит без Ё) =================
  var ABC = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
  G.ABC = ABC;
  G.letterSeries = function (rng, level) {
    var N = ABC.length;
    for (var t = 0; t < 200; t++) {
      var idx = [], i, start = rng.int(0, 10), ansI, show = 5;
      if (level <= 2) { var d = rng.int(1, 3); for (i = 0; i < 6; i++) idx.push(start + i * d); }
      else if (level <= 4) { var d2 = rng.int(2, 4); for (i = 0; i < 6; i++) idx.push(start + i * d2 + (i > 0 ? 0 : 0)); if (rng.chance(0.5)) { idx = []; var x = start; for (i = 0; i < 6; i++) { idx.push(x); x += i + 1; } } }
      else if (level <= 7) { var a = rng.int(0, 6), b = rng.int(20, 31); for (i = 0; i < 7; i++) idx.push(i % 2 ? b - (i >> 1) * 2 : a + (i >> 1) * 3); show = 6; }
      else { var y = rng.int(0, 4), dd = 1; for (i = 0; i < 6; i++) { idx.push(y); y += dd; dd *= 2; } if (rng.chance(0.5)) { idx = []; y = rng.int(0, 3); for (i = 0; i < 6; i++) { idx.push(y); y += (i % 2 ? 1 : 4); } } }
      if (idx.some(function (v) { return v < 0 || v >= N; })) continue;
      ansI = idx[show];
      var ans = ABC[ansI];
      var opts = [ans], seen = {}; seen[ans] = 1;
      [ansI + 1, ansI - 1, ansI + 2, ansI - 2, idx[show - 1] + 1, ansI + 3].forEach(function (j) { if (j >= 0 && j < N && opts.length < 6 && !seen[ABC[j]]) { seen[ABC[j]] = 1; opts.push(ABC[j]); } });
      if (opts.length < 6) continue;
      var order = rng.shuffle(IQ.range(6));
      return {
        type: 'mc', kind: 'text', layout: 'letters', level: level,
        prompt: 'Какая буква должна стоять вместо знака вопроса? (алфавит без «Ё»)',
        stemText: idx.slice(0, show).map(function (j) { return ABC[j]; }).join('  ') + '  ?',
        options: order.map(function (j) { return opts[j]; }), answer: order.indexOf(0), big: true
      };
    }
    throw new Error('letters failed');
  };

  // ================= Числа в фигурах (Айзенк) =================
  G.numberFigure = function (rng, level) {
    var rules = [
      { f: function (a, b, c) { return a + b + c; }, lvl: 1 },
      { f: function (a, b, c) { return a + b - c; }, lvl: 3 },
      { f: function (a, b, c) { return a * b - c; }, lvl: 5 },
      { f: function (a, b, c) { return (a + b) * c; }, lvl: 6 },
      { f: function (a, b, c) { return a * b + c; }, lvl: 7 },
      { f: function (a, b, c) { return (a - c) * b; }, lvl: 9 }
    ].filter(function (r) { return r.lvl <= Math.max(1, level); });
    var rule = rules[rules.length - 1];
    if (rules.length > 1 && rng.chance(0.4)) rule = rules[rules.length - 2];
    var groups = [];
    for (var g = 0; g < 4; g++) {
      var a, b, c, v, t = 0;
      do { a = rng.int(1, 9); b = rng.int(1, 9); c = rng.int(1, 9); v = rule.f(a, b, c); t++; } while ((v < 0 || v > 120) && t < 100);
      groups.push([a, b, c, v]);
    }
    function tri(gp, q) {
      return '<svg viewBox="0 0 100 92" class="fig" aria-hidden="true"><polygon points="50,6 94,84 6,84" fill="#fff" stroke="#111" stroke-width="2.4"/>' +
        '<text x="50" y="26" text-anchor="middle" font-size="15" font-weight="700" font-family="system-ui,sans-serif">' + gp[0] + '</text>' +
        '<text x="20" y="78" text-anchor="middle" font-size="15" font-weight="700" font-family="system-ui,sans-serif">' + gp[1] + '</text>' +
        '<text x="80" y="78" text-anchor="middle" font-size="15" font-weight="700" font-family="system-ui,sans-serif">' + gp[2] + '</text>' +
        '<text x="50" y="64" text-anchor="middle" font-size="19" font-weight="800" fill="' + (q ? '#9aa0b4' : '#3c42d6') + '" font-family="system-ui,sans-serif">' + (q ? '?' : gp[3]) + '</text></svg>';
    }
    return {
      type: 'num', layout: 'numfig', level: level,
      prompt: 'Числа в каждом треугольнике связаны одним правилом. Какое число в центре последнего?',
      stem: '<div class="series">' + groups.map(function (gp, i) { return '<div class="mxc" style="border:0">' + tri(gp, i === 3) + '</div>'; }).join('') + '</div>',
      answer: groups[3][3]
    };
  };

  // ================= Символы для «Шифровки» и «Поиска символов» =================
  var GLYPHS = [
    'M5 19 H19 M12 19 V5', 'M5 5 V13 A7 7 0 0 0 19 13 V5', 'M5 5 L19 19 M19 5 L5 19', 'M4 9 H20 M4 15 H20', 'M4 19 L12 5 L20 19',
    'M5 19 V5 H19 V19', 'M12 4 A8 8 0 1 0 12.01 4 M12 11 V13', 'M18 5 L6 12 L18 19 Z', 'M5 5 H19 M5 5 V19',
    'M4 12 H20 M12 4 V20', 'M5 19 L12 5 L19 19 M8 13 H16', 'M6 5 H18 L6 19 H18', 'M12 4 V20 M6 9 L12 4 L18 9', 'M5 12 A7 7 0 0 1 19 12',
    'M5 5 H19 V19 H5 Z M5 5 L19 19', 'M12 4 L20 12 L12 20 L4 12 Z', 'M5 7 H19 M5 12 H19 M5 17 H19', 'M7 4 V20 M17 4 V20 M7 12 H17',
    'M4 6 L12 18 L20 6', 'M12 5 A7 7 0 1 0 12.01 5 M5 12 H19', 'M5 19 V9 L12 4 L19 9 V19', 'M5 5 L19 5 L12 19 Z M12 5 V19'
  ];
  G.GLYPHS = GLYPHS;
  G.glyph = function (i, w) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + GLYPHS[i] + '" fill="none" stroke="#111" stroke-width="' + (w || 2.3) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };

  // Расположение 9 кубиков в задании «Кубики Корси» (в процентах)
  G.CORSI = [[8, 66], [22, 16], [42, 40], [62, 8], [78, 30], [30, 74], [56, 66], [80, 74], [6, 36]];
})();
