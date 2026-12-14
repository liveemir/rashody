/* IQ-тесты — генераторы невербальных заданий: матрицы, «недостающий кусок», серии, классификации, топология */
(function () {
  'use strict';
  var IQ = window.IQ, D = IQ.draw;
  var G = IQ.gen = IQ.gen || {};

  var SH_NOM = ['circle', 'square', 'triangle', 'pentagon', 'hexagon', 'star', 'cross', 'diamond'];
  var SH_OUTER = ['circle', 'square', 'hexagon', 'pentagon', 'octagon'];
  var SH_INNER = ['circle', 'square', 'triangle', 'star', 'cross', 'diamond'];
  var FILLS5 = [0, 1, 2, 3, 'hatch'];

  function cl(o) { return JSON.parse(JSON.stringify(o)); }
  function key(o) { return JSON.stringify(o); }
  function mod(a, m) { return ((a % m) + m) % m; }
  function popcount(m) { var c = 0; while (m) { c += m & 1; m >>>= 1; } return c; }
  function setOp(op, a, b) { return op === 'or' ? (a | b) : op === 'xor' ? (a ^ b) : op === 'and' ? (a & b) : (a & ~b); }
  function randMask(rng, n, lo, hi) {
    var k = rng.int(lo, hi), bits = rng.sample(IQ.range(n), k), m = 0;
    bits.forEach(function (b) { m |= (1 << b); });
    return m;
  }
  G.util = { popcount: popcount, setOp: setOp, randMask: randMask, cl: cl, key: key, mod: mod };

  // ---------- Сетки значений 3×3 для правил по строкам ----------
  function progGrid(rng, min, max, steps) {
    var ok = steps.filter(function (d) { return max - min >= 2 * Math.abs(d); });
    var d = rng.pick(ok.length ? ok : [1]);
    var lo = Math.max(min, min - 2 * d), hi = Math.min(max, max - 2 * d);
    var g = [];
    for (var r = 0; r < 3; r++) { var s = rng.int(lo, hi); g.push([s, s + d, s + 2 * d]); }
    return { g: g, d: d };
  }
  function cycGrid(rng, m, steps) {
    var d = rng.pick(steps), g = [];
    for (var r = 0; r < 3; r++) { var s = rng.int(0, m - 1); g.push([s, mod(s + d, m), mod(s + 2 * d, m)]); }
    return { g: g, d: d };
  }
  function distGrid(rng, pool, dir) {
    var v = rng.sample(pool, 3); dir = dir || rng.pick([1, -1]);
    var g = [];
    for (var r = 0; r < 3; r++) { var row = []; for (var c = 0; c < 3; c++) row.push(v[mod(c + r * dir, 3)]); g.push(row); }
    return { g: g, vals: v, dir: dir };
  }
  function constGrid(rng, pool, distinct) {
    var vals = distinct ? rng.sample(pool, 3) : [rng.pick(pool), rng.pick(pool), rng.pick(pool)];
    return { g: vals.map(function (v) { return [v, v, v]; }), vals: vals };
  }
  function arithGrid(rng, op, maxv) {
    var g = [];
    for (var r = 0; r < 3; r++) {
      var x, y;
      if (op === 'add') { x = rng.int(1, maxv - 1); y = rng.int(1, maxv - x); g.push([x, y, x + y]); }
      else { x = rng.int(3, maxv); y = rng.int(1, x - 1); g.push([x, y, x - y]); }
    }
    return { g: g, op: op };
  }
  function setGrid(rng, op, nbits, lo, hi) {
    var g = [];
    for (var r = 0; r < 3; r++) {
      for (var t = 0; t < 400; t++) {
        var a = randMask(rng, nbits, lo, hi), b = randMask(rng, nbits, lo, hi), c = setOp(op, a, b);
        if (a === b || c === 0 || c === a || c === b) continue;
        if (r > 0 && (a === g[r - 1][0] || c === g[r - 1][2])) continue;
        g.push([a, b, c]); break;
      }
    }
    return { g: g, op: op };
  }
  function cells3(fn) { var out = []; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) out.push(fn(r, c)); return out; }

  // ---------- Описатели атрибутов (для правдоподобных неверных ответов) ----------
  function attr(li, field, alts) {
    return {
      get: function (s) { return s.layers[li][field]; },
      set: function (s, v) { s.layers[li][field] = v; },
      alts: alts
    };
  }
  function altList(list) { return function (v) { return list.filter(function (x) { return key(x) !== key(v); }); }; }
  function altNum(min, max, deltas) { return function (v) { return deltas.map(function (d) { return v + d; }).filter(function (x) { return x >= min && x <= max && x !== v; }); }; }
  function altRot(v) { return [mod(v + 45, 360), mod(v - 45, 360), mod(v + 90, 360), mod(v + 180, 360)].filter(function (x) { return x !== v; }); }
  function countAttr(li, max) {
    return {
      get: function (s) { return s.layers[li].pos.length; },
      set: function (s, v) { s.layers[li].pos = D.COUNT_POS[v].slice(); },
      alts: function (v) { return [v - 1, v + 1, v - 2, v + 2].filter(function (x) { return x >= 1 && x <= (max || 9) && x !== v; }); }
    };
  }
  function maskAttr(li, field, a, b, nbits) {
    return {
      get: function (s) { return s.layers[li][field]; },
      set: function (s, v) { s.layers[li][field] = v; },
      alts: function (v) {
        var arr = [a | b, a ^ b, a & b, a & ~b, b & ~a, a, b];
        for (var i = 0; i < nbits; i++) arr.push(v ^ (1 << i));
        var seen = {}, out = [];
        arr.forEach(function (x) { if (x > 0 && x !== v && !seen[x]) { seen[x] = 1; out.push(x); } });
        return out.slice(0, 7 + 3);
      }
    };
  }
  function posAttr(li, a, b) { // позиции точек (маска 9 бит) хранятся как массив
    function toMask(pos) { var m = 0; pos.forEach(function (p) { m |= (1 << p); }); return m; }
    function toPos(m) { var p = []; for (var i = 0; i < 9; i++) if (m & (1 << i)) p.push(i); return p; }
    var inner = maskAttr(0, 'x', a, b, 9);
    return {
      get: function (s) { return toMask(s.layers[li].pos); },
      set: function (s, v) { s.layers[li].pos = toPos(v); },
      alts: inner.alts
    };
  }

  // ---------- Сборка вариантов ответа (дерево мутаций, как в I-RAVEN) ----------
  G.buildOptions = function (rng, answer, attrs, nOpt) {
    var usable = rng.shuffle(attrs.filter(function (a) { return a.alts(a.get(answer)).length > 0; }));
    var chosen = usable.slice(0, 3);
    var opts = [cl(answer)];
    chosen.forEach(function (a) {
      var alts = a.alts(a.get(answer));
      var v2 = rng.pick(alts);
      var add = opts.map(function (o) { var c = cl(o); a.set(c, v2); return c; });
      opts = opts.concat(add);
    });
    // убрать дубли
    var seen = {}, uniq = [];
    opts.forEach(function (o) { var k = key(o); if (!seen[k]) { seen[k] = 1; uniq.push(o); } });
    // добрать до нужного числа одиночными мутациями
    var guard = 0;
    while (uniq.length < nOpt && guard++ < 200 && usable.length) {
      var base = rng.chance(0.6) ? uniq[0] : rng.pick(uniq);
      var a2 = rng.pick(usable), c2 = cl(base), al = a2.alts(a2.get(base));
      if (!al.length) continue;
      a2.set(c2, rng.pick(al));
      var k2 = key(c2);
      if (!seen[k2]) { seen[k2] = 1; uniq.push(c2); }
    }
    var ans = uniq[0];
    var others = rng.shuffle(uniq.slice(1)).slice(0, nOpt - 1);
    var all = rng.shuffle([ans].concat(others));
    var idx = 0;
    for (var i = 0; i < all.length; i++) if (key(all[i]) === key(ans)) { idx = i; break; }
    return { options: all, answer: idx };
  };

  // ---------- Шаблоны матриц 3×3 ----------
  function E(shape, size, fill, rot, extra) {
    var o = { k: 'ent', shape: shape, size: size, fill: fill, rot: rot || 0 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var T3 = {};
  T3.size = { lvl: 1, make: function (rng) {
    var sz = progGrid(rng, 0, 3, [1, -1]), sh = constGrid(rng, SH_NOM, true), fl = constGrid(rng, [0, 2, 3, 'hatch'], false);
    return { cells: cells3(function (r, c) { return { layers: [E(sh.g[r][c], sz.g[r][c], fl.g[r][c])] }; }),
      attrs: [attr(0, 'size', altNum(0, 3, [-1, 1, -2, 2])), attr(0, 'shape', altList(sh.vals.concat(['star']))), attr(0, 'fill', altList([0, 2, 3, 'hatch']))] };
  } };
  T3.count = { lvl: 1, make: function (rng) {
    var cn = progGrid(rng, 1, 9, [1, 2, -1]), sh = constGrid(rng, ['circle', 'square', 'triangle', 'star', 'diamond'], true), fl = constGrid(rng, [0, 3], false);
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[cn.g[r][c]].slice(), shape: sh.g[r][c], fill: fl.g[r][c], size: 1 }] }; }),
      attrs: [countAttr(0), attr(0, 'shape', altList(sh.vals.concat(['cross']))), attr(0, 'fill', altList([0, 3, 2]))] };
  } };
  T3.shapeDist = { lvl: 2, make: function (rng) {
    var sh = distGrid(rng, SH_NOM), sz = constGrid(rng, [1, 2, 3], false), fl = constGrid(rng, [0, 2, 3, 'hatch'], true);
    return { cells: cells3(function (r, c) { return { layers: [E(sh.g[r][c], sz.g[r][c], fl.g[r][c])] }; }),
      attrs: [attr(0, 'shape', altList(sh.vals.concat([rng.pick(SH_NOM)]))), attr(0, 'size', altNum(0, 3, [-1, 1])), attr(0, 'fill', altList(fl.vals.concat([1])))] };
  } };
  T3.fill = { lvl: 2, make: function (rng) {
    var fl = progGrid(rng, 0, 3, [1, -1]), sh = constGrid(rng, SH_NOM, true), sz = constGrid(rng, [2, 3], false);
    return { cells: cells3(function (r, c) { return { layers: [E(sh.g[r][c], sz.g[r][c], fl.g[r][c])] }; }),
      attrs: [attr(0, 'fill', altNum(0, 3, [-1, 1, -2, 2])), attr(0, 'shape', altList(sh.vals)), attr(0, 'size', altNum(0, 3, [-1, 1]))] };
  } };
  T3.shapeSize = { lvl: 3, make: function (rng) {
    var sh = distGrid(rng, SH_NOM), sz = progGrid(rng, 0, 3, [1, -1]), fl = constGrid(rng, [0, 2, 3], false);
    return { cells: cells3(function (r, c) { return { layers: [E(sh.g[r][c], sz.g[r][c], fl.g[r][c])] }; }),
      attrs: [attr(0, 'shape', altList(sh.vals)), attr(0, 'size', altNum(0, 3, [-1, 1, -2])), attr(0, 'fill', altList([0, 2, 3]))] };
  } };
  T3.countAdd = { lvl: 3, make: function (rng) {
    var cn = arithGrid(rng, 'add', 9), sh = constGrid(rng, ['circle', 'square', 'triangle', 'star', 'diamond'], true), fl = constGrid(rng, [0, 3], false);
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[cn.g[r][c]].slice(), shape: sh.g[r][c], fill: fl.g[r][c], size: 1 }] }; }),
      attrs: [countAttr(0), attr(0, 'shape', altList(sh.vals)), attr(0, 'fill', altList([0, 3, 2]))] };
  } };
  T3.arrowRot = { lvl: 4, make: function (rng) {
    var ro = cycGrid(rng, 8, [1, 2, -1, -2, 3]), fl = distGrid(rng, FILLS5), sz = constGrid(rng, [2, 3], false);
    var shape = rng.pick(['arrow', 'arrow', 'tee', 'flag']);
    return { cells: cells3(function (r, c) { return { layers: [E(shape, sz.g[r][c], fl.g[r][c], ro.g[r][c] * 45)] }; }),
      attrs: [attr(0, 'rot', altRot), attr(0, 'fill', altList(fl.vals.concat([3]))), attr(0, 'size', altNum(0, 3, [-1, 1]))] };
  } };
  T3.nest = { lvl: 4, make: function (rng) {
    var os = distGrid(rng, SH_OUTER), inS = constGrid(rng, SH_INNER, true), ifl = progGrid(rng, 0, 3, [1, -1]), isz = rng.pick([0, 1]);
    return { cells: cells3(function (r, c) { return { layers: [E(os.g[r][c], 3, 0), E(inS.g[r][c], isz, ifl.g[r][c])] }; }),
      attrs: [attr(0, 'shape', altList(os.vals.concat(['octagon']))), attr(1, 'fill', altNum(0, 3, [-1, 1, 2, -2])), attr(1, 'shape', altList(inS.vals))] };
  } };
  T3.countShape = { lvl: 5, make: function (rng) {
    var cn = distGrid(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]), sh = distGrid(rng, ['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon'], -1), fl = constGrid(rng, [0, 3], false);
    sh = distGrid(rng, ['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon'], -cn.dir);
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[cn.g[r][c]].slice(), shape: sh.g[r][c], fill: fl.g[r][c], size: 1 }] }; }),
      attrs: [countAttr(0), attr(0, 'shape', altList(sh.vals)), attr(0, 'fill', altList([0, 3]))] };
  } };
  T3.linesOr = { lvl: 5, make: function (rng) {
    var m = setGrid(rng, 'or', 8, 1, 3), a = m.g[2][0], b = m.g[2][1];
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'lines', mask: m.g[r][c] }] }; }),
      attrs: [maskAttr(0, 'mask', a, b, 8)] };
  } };
  T3.nestDist2 = { lvl: 6, make: function (rng) {
    var os = distGrid(rng, SH_OUTER, 1), inS = distGrid(rng, SH_INNER, -1), ifl = constGrid(rng, [0, 2, 3], true);
    return { cells: cells3(function (r, c) { return { layers: [E(os.g[r][c], 3, 0), E(inS.g[r][c], 0, ifl.g[r][c])] }; }),
      attrs: [attr(0, 'shape', altList(os.vals)), attr(1, 'shape', altList(inS.vals)), attr(1, 'fill', altList([0, 2, 3]))] };
  } };
  T3.linesXor = { lvl: 6, make: function (rng) {
    var m = setGrid(rng, 'xor', 8, 2, 4), a = m.g[2][0], b = m.g[2][1];
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'lines', mask: m.g[r][c] }] }; }),
      attrs: [maskAttr(0, 'mask', a, b, 8)] };
  } };
  T3.posXor = { lvl: 7, make: function (rng) {
    var m = setGrid(rng, 'xor', 9, 2, 5), shape = rng.pick(['circle', 'square', 'triangle']);
    function toPos(mm) { var p = []; for (var i = 0; i < 9; i++) if (mm & (1 << i)) p.push(i); return p; }
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'grid', pos: toPos(m.g[r][c]), shape: shape, fill: 3, size: 1 }] }; }),
      attrs: [posAttr(0, m.g[2][0], m.g[2][1]), attr(0, 'fill', altList([0, 3]))] };
  } };
  T3.lr = { lvl: 7, make: function (rng) {
    var ro = cycGrid(rng, 8, [1, 2, -1, -2]), sh = distGrid(rng, SH_NOM), fl = progGrid(rng, 0, 3, [1, -1]);
    return { cells: cells3(function (r, c) {
      return { layers: [E('arrow', 2, 3, ro.g[r][c] * 45, { cx: 28, rmax: 21 }), E(sh.g[r][c], 2, fl.g[r][c], 0, { cx: 72, rmax: 21 })] };
    }), attrs: [attr(0, 'rot', altRot), attr(1, 'shape', altList(sh.vals)), attr(1, 'fill', altNum(0, 3, [-1, 1, 2]))] };
  } };
  T3.triple = { lvl: 8, make: function (rng) {
    var d1 = rng.pick([1, -1]);
    var sh = distGrid(rng, SH_NOM, d1), sz = distGrid(rng, [1, 2, 3], -d1), fl = distGrid(rng, FILLS5, d1);
    // форма и заливка идут в одном направлении, но со сдвигом — ответ не выводится из одной строки
    return { cells: cells3(function (r, c) { return { layers: [E(sh.g[r][c], sz.g[r][c], fl.g[r][c])] }; }),
      attrs: [attr(0, 'shape', altList(sh.vals)), attr(0, 'size', altList(sz.vals)), attr(0, 'fill', altList(fl.vals))] };
  } };
  T3.linesAnd = { lvl: 8, make: function (rng) {
    var op = rng.pick(['and', 'sub']), m = setGrid(rng, op, 8, 3, 5), a = m.g[2][0], b = m.g[2][1];
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'lines', mask: m.g[r][c] }] }; }),
      attrs: [maskAttr(0, 'mask', a, b, 8)] };
  } };
  T3.nestComplex = { lvl: 9, make: function (rng) {
    var os = distGrid(rng, SH_OUTER, 1), ro = cycGrid(rng, 8, [1, -1, 2, -2, 3]), ifl = distGrid(rng, [2, 3, 'hatch'], -1);
    return { cells: cells3(function (r, c) { return { layers: [E(os.g[r][c], 3, 0), E('arrow', 1, ifl.g[r][c], ro.g[r][c] * 45)] }; }),
      attrs: [attr(0, 'shape', altList(os.vals)), attr(1, 'rot', altRot), attr(1, 'fill', altList(ifl.vals.concat([0])))] };
  } };
  T3.countSub = { lvl: 9, make: function (rng) {
    var cn = arithGrid(rng, 'sub', 9), sh = distGrid(rng, ['circle', 'square', 'triangle', 'star', 'diamond']), fl = distGrid(rng, [0, 2, 3], -sh.dir);
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[cn.g[r][c]].slice(), shape: sh.g[r][c], fill: fl.g[r][c], size: 1 }] }; }),
      attrs: [countAttr(0), attr(0, 'shape', altList(sh.vals)), attr(0, 'fill', altList(fl.vals))] };
  } };
  T3.lr2 = { lvl: 10, make: function (rng) {
    var sh = distGrid(rng, SH_NOM, 1), fl = progGrid(rng, 0, 3, [1, -1]), ro = cycGrid(rng, 8, [1, 2, 3, -1, -2]), sz = distGrid(rng, [0, 1, 2], -1);
    return { cells: cells3(function (r, c) {
      return { layers: [E(sh.g[r][c], 2, fl.g[r][c], 0, { cx: 28, rmax: 21 }), E('arrow', sz.g[r][c] + 1, 3, ro.g[r][c] * 45, { cx: 72, rmax: 21 })] };
    }), attrs: [attr(0, 'shape', altList(sh.vals)), attr(0, 'fill', altNum(0, 3, [-1, 1])), attr(1, 'rot', altRot), attr(1, 'size', altList([1, 2, 3]))] };
  } };
  T3.xorPosShape = { lvl: 10, make: function (rng) {
    var m = setGrid(rng, 'xor', 9, 2, 5), sh = distGrid(rng, ['circle', 'square', 'triangle', 'star', 'diamond']);
    function toPos(mm) { var p = []; for (var i = 0; i < 9; i++) if (mm & (1 << i)) p.push(i); return p; }
    return { cells: cells3(function (r, c) { return { layers: [{ k: 'grid', pos: toPos(m.g[r][c]), shape: sh.g[r][c], fill: 3, size: 1 }] }; }),
      attrs: [posAttr(0, m.g[2][0], m.g[2][1]), attr(0, 'shape', altList(sh.vals))] };
  } };
  G.T3 = T3;

  function pickTemplate(rng, table, level) {
    var keys = Object.keys(table);
    var exact = keys.filter(function (k) { return table[k].lvl === level; });
    if (!exact.length) {
      var best = 1e9;
      keys.forEach(function (k) { best = Math.min(best, Math.abs(table[k].lvl - level)); });
      exact = keys.filter(function (k) { return Math.abs(table[k].lvl - level) === best; });
    }
    return table[rng.pick(exact)];
  }

  G.matrixStem = function (cells, n, bg) {
    var html = '<div class="mx mx' + n + '">';
    for (var i = 0; i < n * n; i++) html += '<div class="mxc">' + (i === n * n - 1 ? D.question(bg) : D.panel(cells[i], { bg: bg })) + '</div>';
    return html + '</div>';
  };

  // Матрица 3×3; level 1..10; nOpt — число вариантов
  G.matrix3 = function (rng, level, nOpt, opts) {
    opts = opts || {};
    for (var tries = 0; tries < 30; tries++) {
      var tpl = opts.tpl ? T3[Array.isArray(opts.tpl) ? rng.pick(opts.tpl) : opts.tpl] : pickTemplate(rng, T3, Math.round(level));
      var t = tpl.make(rng);
      var answer = t.cells[8];
      var built = G.buildOptions(rng, answer, t.attrs, nOpt || 8);
      if (built.options.length < (nOpt || 8)) continue;
      return {
        type: 'mc', kind: 'fig', layout: 'matrix',
        stem: G.matrixStem(t.cells, 3, opts.bg),
        options: built.options.map(function (o) { return D.panel(o, { bg: opts.bg }); }),
        answer: built.answer, level: level
      };
    }
    throw new Error('matrix3 failed');
  };

  // ---------- Матрицы 2×2 (аналогии: строка задаёт одно, столбец — другое) ----------
  var T2 = {};
  function rc2(rowVals, colVals, build) {
    return [build(rowVals[0], colVals[0]), build(rowVals[0], colVals[1]), build(rowVals[1], colVals[0]), build(rowVals[1], colVals[1])];
  }
  T2.fill = { lvl: 1, make: function (rng) {
    var sh = rng.sample(SH_NOM, 2), fl = rng.sample([0, 3, 'hatch', 1], 2), sz = rng.pick([2, 3]);
    return { cells: rc2(sh, fl, function (s, f) { return { layers: [E(s, sz, f)] }; }),
      attrs: [attr(0, 'shape', altList(sh.concat([rng.pick(SH_NOM)]))), attr(0, 'fill', altList(fl.concat([2]))), attr(0, 'size', altNum(0, 3, [-1, -2]))] };
  } };
  T2.size = { lvl: 1, make: function (rng) {
    var sh = rng.sample(SH_NOM, 2), sz = rng.sample([0, 1, 2, 3], 2), f = rng.pick([0, 3, 'hatch']);
    return { cells: rc2(sh, sz, function (s, z) { return { layers: [E(s, z, f)] }; }),
      attrs: [attr(0, 'shape', altList(sh.concat([rng.pick(SH_NOM)]))), attr(0, 'size', altList([0, 1, 2, 3])), attr(0, 'fill', altList([0, 3, 'hatch', 2]))] };
  } };
  T2.count = { lvl: 2, make: function (rng) {
    var sh = rng.sample(['circle', 'square', 'triangle', 'star', 'diamond'], 2), cn = rng.sample([1, 2, 3, 4, 5, 6], 2), f = rng.pick([0, 3]);
    return { cells: rc2(sh, cn, function (s, c) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[c].slice(), shape: s, fill: f, size: 1 }] }; }),
      attrs: [countAttr(0, 8), attr(0, 'shape', altList(sh)), attr(0, 'fill', altList([0, 3, 2]))] };
  } };
  T2.rot = { lvl: 2, make: function (rng) {
    var shape = rng.pick(['arrow', 'flag', 'lshape', 'tee']);
    var r0 = rng.int(0, 7), r1 = mod(r0 + rng.pick([2, 3, 5, 6]), 8), d = rng.pick([2, -2, 4]);
    var fl = rng.sample([0, 3, 'hatch'], 2);
    var cells = [
      { layers: [E(shape, 2, fl[0], r0 * 45)] }, { layers: [E(shape, 2, fl[0], mod(r0 + d, 8) * 45)] },
      { layers: [E(shape, 2, fl[1], r1 * 45)] }, { layers: [E(shape, 2, fl[1], mod(r1 + d, 8) * 45)] }
    ];
    return { cells: cells, attrs: [attr(0, 'rot', altRot), attr(0, 'fill', altList(fl.concat([2]))), attr(0, 'size', altNum(0, 3, [1, -1]))] };
  } };
  T2.nest = { lvl: 3, make: function (rng) {
    var os = rng.sample(SH_OUTER, 2), is = rng.sample(SH_INNER, 2), f = rng.pick([3, 2]);
    return { cells: rc2(os, is, function (o, i) { return { layers: [E(o, 3, 0), E(i, 0, f)] }; }),
      attrs: [attr(0, 'shape', altList(os.concat([rng.pick(SH_OUTER)]))), attr(1, 'shape', altList(is)), attr(1, 'fill', altList([0, 2, 3]))] };
  } };
  T2.two = { lvl: 3, make: function (rng) {
    var sh = rng.sample(SH_NOM, 2), fz = [[rng.pick([0, 1]), 3], [rng.pick([2, 3]) === 3 ? 'hatch' : 2, 1]];
    if (rng.chance(0.5)) fz = [fz[1], fz[0]];
    return { cells: rc2(sh, fz, function (s, p) { return { layers: [E(s, p[1], p[0])] }; }),
      attrs: [attr(0, 'shape', altList(sh)), attr(0, 'fill', altList([0, 1, 2, 3, 'hatch'])), attr(0, 'size', altList([1, 2, 3]))] };
  } };
  T2.mirror = { lvl: 4, make: function (rng) {
    var shapes = rng.sample(['flag', 'lshape', 'scalene', 'parallelogram'], 2), r = rng.int(0, 3) * 90, fl = rng.sample([0, 3, 'hatch'], 2);
    var cells = [
      { layers: [E(shapes[0], 2, fl[0], r, { mirror: false })] }, { layers: [E(shapes[0], 2, fl[0], r, { mirror: true })] },
      { layers: [E(shapes[1], 2, fl[1], r, { mirror: false })] }, { layers: [E(shapes[1], 2, fl[1], r, { mirror: true })] }
    ];
    return { cells: cells, attrs: [attr(0, 'mirror', altList([false, true])), attr(0, 'rot', altRot), attr(0, 'fill', altList(fl.concat([2])))] };
  } };
  T2.lines = { lvl: 4, make: function (rng) {
    var bits = rng.sample(IQ.range(8), 5), base = 1 << bits[0];
    var row = [0, 1 << bits[1]], col = [0, 1 << bits[2]];
    if (rng.chance(0.5)) row = [1 << bits[3], 1 << bits[1]];
    var cells = rc2(row, col, function (rv, cv) { return { layers: [{ k: 'lines', mask: base | rv | cv }] }; });
    var ans = cells[3].layers[0].mask;
    return { cells: cells, attrs: [maskAttr(0, 'mask', cells[1].layers[0].mask, cells[2].layers[0].mask, 8)], extra: ans };
  } };
  T2.posShape = { lvl: 5, make: function (rng) {
    var p = rng.sample([0, 1, 2, 3, 5, 6, 7, 8], 2), shp = rng.sample(['circle', 'square', 'triangle', 'star'], 2), big = rng.pick(['square', 'circle']);
    var cells = rc2(shp, p, function (s, pp) { return { layers: [E(big, 3, 0), { k: 'grid', pos: [pp], shape: s, fill: 3, size: 2 }] }; });
    return { cells: cells, attrs: [
      { get: function (s) { return s.layers[1].pos[0]; }, set: function (s, v) { s.layers[1].pos = [v]; }, alts: altList([0, 1, 2, 3, 5, 6, 7, 8]) },
      attr(1, 'shape', altList(shp.concat(['diamond']))), attr(1, 'fill', altList([0, 3]))] };
  } };
  G.T2 = T2;

  G.matrix2 = function (rng, level, nOpt, opts) {
    opts = opts || {};
    for (var tries = 0; tries < 30; tries++) {
      var t = pickTemplate(rng, T2, Math.round(level)).make(rng);
      var built = G.buildOptions(rng, t.cells[3], t.attrs, nOpt || 6);
      if (built.options.length < (nOpt || 6)) continue;
      return {
        type: 'mc', kind: 'fig', layout: 'matrix',
        stem: G.matrixStem(t.cells, 2, opts.bg),
        options: built.options.map(function (o) { return D.panel(o, { bg: opts.bg }); }),
        answer: built.answer, level: level
      };
    }
    throw new Error('matrix2 failed');
  };

  // ---------- «Найди недостающий кусок» (узоры с вырезом) ----------
  var PAL = [
    { bg: '#fff3c4', col: '#1d3c8f' }, { bg: '#ffe2cf', col: '#8a1f17' }, { bg: '#dff1ff', col: '#0f5c34' },
    { bg: '#efe6ff', col: '#3d1f73' }, { bg: '#e6f7dc', col: '#7a2e00' }
  ];
  function baseTexture(rng, level, col, W, H, hole) {
    var hx = hole.x + hole.w / 2, hy = hole.y + hole.h / 2;
    var simple = [
      function () { return { kind: 'stripes', ang: rng.pick([0, 90]), sp: rng.int(13, 18), w: rng.int(3, 5), ph: rng.int(0, 9), col: col }; },
      function () { return { kind: 'dots', sp: rng.int(15, 20), r: rng.int(3, 4), px: rng.int(4, 10), py: rng.int(4, 10), stag: false, col: col }; },
      function () { return { kind: 'checker', sp: rng.int(14, 20), px: rng.int(0, 10), py: rng.int(0, 10), col: col }; },
      function () { return { kind: 'grid', ang: 0, sp: rng.int(14, 19), w: 2.5, ph: rng.int(0, 8), ph2: rng.int(0, 8), col: col }; }
    ];
    var mid = [
      function () { return { kind: 'stripes', ang: rng.pick([45, 135]), sp: rng.int(13, 17), w: rng.int(3, 5), ph: rng.int(0, 9), col: col }; },
      function () { return { kind: 'waves', sp: rng.int(15, 20), amp: rng.int(4, 6), wl: rng.int(36, 52), ph: rng.int(0, 10), xph: rng.int(0, 20), w: 3, col: col }; },
      function () { return { kind: 'dots', sp: rng.int(14, 18), r: 3.4, px: rng.int(4, 10), py: rng.int(4, 10), stag: true, col: col }; },
      function () { return { kind: 'grid', ang: 45, sp: rng.int(14, 18), w: 2.4, ph: rng.int(0, 8), ph2: rng.int(0, 8), col: col }; },
      function () { return { kind: 'bricks', sp: rng.int(12, 16), w: 2.4, px: rng.int(0, 10), py: rng.int(0, 8), col: col }; },
      function () { return { kind: 'zigzag', sp: rng.int(15, 20), amp: 5, wl: rng.int(20, 28), ph: rng.int(0, 10), xph: 0, w: 3, col: col }; }
    ];
    var hard = [
      function () { return { kind: 'rings', cx: hx + rng.int(-60, 60), cy: hy + rng.int(-40, 40), sp: rng.int(11, 15), w: 3, col: col }; },
      function () { return { kind: 'spokes', cx: hx + rng.int(-50, 50), cy: hy + rng.int(-35, 35), n: rng.pick([12, 16, 18]), rot: rng.int(0, 15), w: 3, col: col }; },
      function () { return { kind: 'gstripes', x0: rng.int(2, 8), base: rng.int(5, 8), growth: rng.pick([0.35, 0.45, 0.55]), w: 3, col: col }; },
      function () {
        var a = mid[0](), b = rng.pick(simple)();
        return { kind: 'split', dir: 'v', at: Math.round(hx + rng.int(-12, 12)), a: a, b: b };
      },
      function () {
        var a = rng.pick(simple)(), b = mid[rng.int(0, 2)]();
        return { kind: 'split', dir: 'h', at: Math.round(hy + rng.int(-8, 8)), a: a, b: b };
      },
      function () {
        var parts = [rng.pick(simple)(), rng.pick(mid)(), rng.pick(mid)(), rng.pick(simple)()];
        return { kind: 'quad', cx: Math.round(hx + rng.int(-10, 10)), cy: Math.round(hy + rng.int(-8, 8)), parts: parts };
      }
    ];
    if (level <= 2) return rng.pick(simple)();
    if (level <= 4) return rng.pick(mid)();
    if (level <= 6) return rng.pick(mid.concat(hard.slice(0, 2)))();
    return rng.pick(hard)();
  }
  function shiftTexture(t, frac) {
    var c = cl(t);
    switch (c.kind) {
      case 'stripes': c.ph += c.sp * frac; break;
      case 'grid': c.ph += c.sp * frac; c.ph2 = (c.ph2 || 0) + c.sp * frac; break;
      case 'dots': c.px += c.sp * frac; c.py += c.sp * frac; break;
      case 'checker': c.px += c.sp; break;
      case 'rings': c.cx += c.sp * frac * 1.4; break;
      case 'waves': c.xph += c.wl * 0.5; break;
      case 'zigzag': c.ph += c.sp * 0.5; break;
      case 'spokes': c.rot += 180 / c.n; break;
      case 'gstripes': c.growth = c.growth * 1.8 + 0.2; break;
      case 'bricks': c.px += c.sp; break;
      case 'split': c.at += c.dir === 'v' ? 18 : 14; break;
      case 'quad': c.parts = [c.parts[1], c.parts[0], c.parts[3], c.parts[2]]; break;
    }
    return c;
  }
  function variantTexture(rng, t, how, col) {
    var c = cl(t);
    switch (how) {
      case 'shift': return shiftTexture(t, 0.5);
      case 'rotate':
        if (c.kind === 'stripes' || c.kind === 'grid') { c.ang = (c.ang + (c.kind === 'grid' ? 45 : 90)) % 180; return c; }
        if (c.kind === 'waves' || c.kind === 'zigzag') return { kind: 'stripes', ang: 90, sp: c.sp, w: c.w, ph: 3, col: c.col };
        if (c.kind === 'dots') { c.stag = !c.stag; return c; }
        if (c.kind === 'split') { var tmp = c.a; c.a = c.b; c.b = tmp; return c; }
        if (c.kind === 'quad') { c.parts = [c.parts[2], c.parts[3], c.parts[0], c.parts[1]]; return c; }
        return shiftTexture(t, 0.5);
      case 'scale':
        if (c.sp) { c.sp = Math.round(c.sp * (rng.chance(0.5) ? 1.6 : 0.62)); return c; }
        if (c.kind === 'gstripes') { c.base = c.base + 6; return c; }
        if (c.kind === 'spokes') { c.n = c.n === 12 ? 18 : 12; return c; }
        if (c.kind === 'split') { c.b = variantTexture(rng, c.b, 'scale', col); return c; }
        if (c.kind === 'quad') { c.parts[3] = variantTexture(rng, c.parts[3], 'scale', col); return c; }
        return shiftTexture(t, 0.33);
      case 'other': {
        var pool = [
          { kind: 'stripes', ang: 0, sp: 15, w: 4, ph: 2, col: col }, { kind: 'stripes', ang: 90, sp: 15, w: 4, ph: 2, col: col },
          { kind: 'dots', sp: 17, r: 3.5, px: 6, py: 6, stag: false, col: col }, { kind: 'checker', sp: 16, px: 0, py: 0, col: col },
          { kind: 'grid', ang: 0, sp: 16, w: 2.5, ph: 3, ph2: 3, col: col }, { kind: 'waves', sp: 17, amp: 5, wl: 44, ph: 4, xph: 0, w: 3, col: col }
        ].filter(function (p) { return p.kind !== c.kind; });
        return rng.pick(pool);
      }
      case 'half':
        if (c.kind === 'split') return rng.chance(0.5) ? cl(c.a) : cl(c.b);
        if (c.kind === 'quad') return cl(rng.pick(c.parts));
        return shiftTexture(t, 0.25);
      default: return shiftTexture(t, 0.5);
    }
  }
  G.pattern = function (rng, level, opts) {
    opts = opts || {};
    var W = 240, H = 160;
    var hole = { w: 64, h: 48 };
    hole.x = rng.int(36, W - hole.w - 36); hole.y = rng.int(26, H - hole.h - 26);
    var pal = opts.colored ? rng.pick(PAL) : { bg: '#ffffff', col: '#111111' };
    var t = baseTexture(rng, level, pal.col, W, H, hole);
    t.bg = pal.bg;
    var hows = level <= 2 ? ['other', 'other', 'rotate', 'scale', 'other', 'shift']
      : level <= 4 ? ['shift', 'rotate', 'scale', 'other', 'shift', 'half']
        : ['shift', 'half', 'scale', 'rotate', 'shift', 'other'];
    var nOpt = opts.nOpt || 6;
    var cand = [t], seen = {};
    seen[key(t)] = 1;
    var guard = 0;
    for (var i = 0; cand.length < nOpt && guard < 60; i++, guard++) {
      var v = variantTexture(rng, t, hows[i % hows.length], pal.col);
      v.bg = (opts.colored && level <= 2 && rng.chance(0.3)) ? rng.pick(PAL).bg : pal.bg;
      if (i >= hows.length) v = shiftTexture(variantTexture(rng, t, rng.pick(['scale', 'rotate', 'other']), pal.col), rng.pick([0.25, 0.5]));
      if (!v.bg) v.bg = pal.bg;
      var k = key(v);
      if (seen[k]) continue;
      seen[k] = 1; cand.push(v);
    }
    var order = rng.shuffle(IQ.range(cand.length));
    var options = order.map(function (j) { return D.patch(cand[j], W, H, hole); });
    return {
      type: 'mc', kind: 'fig', layout: 'board',
      stem: '<div class="boardwrap">' + D.board(t, W, H, hole) + '</div>',
      options: options, answer: order.indexOf(0), level: level
    };
  };

  // ---------- Серии (что идёт следующим) ----------
  var SER = {};
  function sv(rng, states, render, attrs) { return { states: states, render: render, attrs: attrs }; }
  SER.alt = { lvl: 1, make: function (rng) {
    var a = rng.sample(SH_NOM, 2), f = rng.sample([0, 3, 'hatch'], 2);
    var st = [0, 1, 0, 1].map(function (i) { return { s: a[i], f: f[i] }; });
    return sv(rng, st, function (x) { return { layers: [E(x.s, 2, x.f)] }; },
      [{ get: function (x) { return x.s; }, set: function (x, v) { x.s = v; }, alts: altList(a.concat(SH_NOM.slice(0, 3))) },
        { get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altList([0, 3, 'hatch', 2]) }]);
  } };
  SER.grow = { lvl: 1, make: function (rng) {
    var s = rng.pick(SH_NOM), f = rng.pick([0, 3, 'hatch']), up = rng.chance(0.7);
    var st = [0, 1, 2, 3].map(function (i) { return { s: s, z: up ? i : 3 - i, f: f }; });
    return sv(rng, st, function (x) { return { layers: [E(x.s, x.z, x.f)] }; },
      [{ get: function (x) { return x.z; }, set: function (x, v) { x.z = v; }, alts: altNum(0, 3, [-1, -2, 1, -3, 3]) },
        { get: function (x) { return x.s; }, set: function (x, v) { x.s = v; }, alts: altList(SH_NOM) },
        { get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altList([0, 2, 3, 'hatch']) }]);
  } };
  SER.count = { lvl: 2, make: function (rng) {
    var s = rng.pick(['circle', 'square', 'triangle', 'star']), d = rng.pick([1, 1, 2]), c0 = d === 2 ? rng.int(1, 2) : rng.int(1, 4);
    var st = [0, 1, 2, 3].map(function (i) { return { c: c0 + i * d, s: s }; });
    return sv(rng, st, function (x) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[x.c].slice(), shape: x.s, fill: 3, size: 1 }] }; },
      [{ get: function (x) { return x.c; }, set: function (x, v) { x.c = v; }, alts: altNum(1, 9, [-1, 1, -2, 2]) },
        { get: function (x) { return x.s; }, set: function (x, v) { x.s = v; }, alts: altList(['circle', 'square', 'triangle', 'star']) }]);
  } };
  SER.fill = { lvl: 2, make: function (rng) {
    var s = rng.pick(SH_NOM), up = rng.chance(0.6);
    var st = [0, 1, 2, 3].map(function (i) { return { s: s, f: up ? i : 3 - i }; });
    return sv(rng, st, function (x) { return { layers: [E(x.s, 3, x.f)] }; },
      [{ get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altNum(0, 3, [-1, 1, -2, 2, -3, 3]) },
        { get: function (x) { return x.s; }, set: function (x, v) { x.s = v; }, alts: altList(SH_NOM) }]);
  } };
  SER.move = { lvl: 3, make: function (rng) {
    var d = rng.pick([1, 2, -1, -2, 3]), p0 = rng.int(0, 7), fr = rng.pick(['square', 'circle']), sh = rng.pick(['circle', 'square', 'triangle']);
    var st = [0, 1, 2, 3].map(function (i) { return { p: mod(p0 + i * d, 8) }; });
    return sv(rng, st, function (x) { return { layers: [{ k: 'frame', shape: fr }, { k: 'pdot', pos: x.p, shape: sh }] }; },
      [{ get: function (x) { return x.p; }, set: function (x, v) { x.p = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 2, 8), mod(v + 4, 8), mod(v - 2, 8), mod(v - d, 8)].filter(function (z) { return z !== v; }); } }]);
  } };
  SER.rot = { lvl: 3, make: function (rng) {
    var d = rng.pick([1, 2, -1, -2]), r0 = rng.int(0, 7), sh = rng.pick(['arrow', 'arrow', 'flag', 'tee', 'lshape']), f = rng.pick([0, 3]);
    var st = [0, 1, 2, 3].map(function (i) { return { r: mod(r0 + i * d, 8) }; });
    return sv(rng, st, function (x) { return { layers: [E(sh, 3, f, x.r * 45)] }; },
      [{ get: function (x) { return x.r; }, set: function (x, v) { x.r = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 2, 8), mod(v + 4, 8), mod(v - 2, 8), mod(v + 3, 8)].filter(function (z) { return z !== v; }); } }]);
  } };
  SER.sides = { lvl: 4, make: function (rng) {
    var seq = ['triangle', 'square', 'pentagon', 'hexagon'];
    if (rng.chance(0.4)) seq = seq.slice().reverse();
    var f = rng.pick([0, 3, 'hatch']);
    var st = [0, 1, 2, 3].map(function (i) { return { s: seq[i], f: f }; });
    return sv(rng, st, function (x) { return { layers: [E(x.s, 3, x.f)] }; },
      [{ get: function (x) { return x.s; }, set: function (x, v) { x.s = v; }, alts: altList(['triangle', 'square', 'pentagon', 'hexagon', 'octagon', 'circle', 'star']) },
        { get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altList([0, 3, 'hatch', 2]) }]);
  } };
  SER.moveRot = { lvl: 5, make: function (rng) {
    var d = rng.pick([1, 2, -1, -2, 3]), p0 = rng.int(0, 7), dr = rng.pick([1, 2, -1, -2]), r0 = rng.int(0, 7);
    var st = [0, 1, 2, 3].map(function (i) { return { p: mod(p0 + i * d, 8), r: mod(r0 + i * dr, 8) }; });
    return sv(rng, st, function (x) { return { layers: [{ k: 'frame', shape: 'square' }, E('arrow', 2, 0, x.r * 45, { rmax: 28 }), { k: 'pdot', pos: x.p }] }; },
      [{ get: function (x) { return x.p; }, set: function (x, v) { x.p = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 2, 8), mod(v + 4, 8)]; } },
        { get: function (x) { return x.r; }, set: function (x, v) { x.r = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 2, 8), mod(v + 4, 8)]; } }]);
  } };
  SER.countAlt = { lvl: 6, make: function (rng) {
    var sh = rng.sample(['circle', 'square', 'triangle', 'star', 'diamond'], 2), c0 = rng.int(1, 3), d = rng.pick([1, 2]);
    var st = [0, 1, 2, 3].map(function (i) { return { c: c0 + i * d, s: sh[i % 2], f: i % 2 ? 0 : 3 }; });
    return sv(rng, st, function (x) { return { layers: [{ k: 'grid', pos: D.COUNT_POS[x.c].slice(), shape: x.s, fill: x.f, size: 1 }] }; },
      [{ get: function (x) { return x.c; }, set: function (x, v) { x.c = v; }, alts: altNum(1, 9, [-1, 1, -2, 2]) },
        { get: function (x) { return x.s; }, set: function (x, v) { x.s = v; }, alts: altList(sh) },
        { get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altList([0, 3]) }]);
  } };
  SER.twoDots = { lvl: 7, make: function (rng) {
    var p0 = rng.int(0, 7), q0 = rng.int(0, 7), d1 = rng.pick([1, 2]), d2 = -rng.pick([1, 3]);
    var st = [0, 1, 2, 3].map(function (i) { return { p: mod(p0 + i * d1, 8), q: mod(q0 + i * d2, 8) }; });
    if (st.some(function (x) { return x.p === x.q; })) { q0 = mod(q0 + 1, 8); st = [0, 1, 2, 3].map(function (i) { return { p: mod(p0 + i * d1, 8), q: mod(q0 + i * d2, 8) }; }); }
    return sv(rng, st, function (x) { return { layers: [{ k: 'frame', shape: 'square' }, { k: 'pdot', pos: x.p, fill: 3 }, { k: 'pdot', pos: x.q, fill: 0, shape: 'square', r: 6.5 }] }; },
      [{ get: function (x) { return x.p; }, set: function (x, v) { x.p = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 2, 8)]; } },
        { get: function (x) { return x.q; }, set: function (x, v) { x.q = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 3, 8)]; } }]);
  } };
  SER.accel = { lvl: 8, make: function (rng) {
    var p0 = rng.int(0, 7), dir = rng.pick([1, -1]);
    var pos = [p0, mod(p0 + dir, 8), mod(p0 + 3 * dir, 8), mod(p0 + 6 * dir, 8)]; // шаг растёт: 1, 2, 3
    var sh = rng.pick(['circle', 'triangle']);
    var st = pos.map(function (p, i) { return { p: p, f: i % 2 ? 0 : 3 }; });
    return sv(rng, st, function (x) { return { layers: [{ k: 'frame', shape: 'circle' }, { k: 'pdot', pos: x.p, shape: sh, fill: x.f }] }; },
      [{ get: function (x) { return x.p; }, set: function (x, v) { x.p = v; }, alts: function (v) { return [mod(v + dir, 8), mod(v - dir, 8), mod(v + 2 * dir, 8), mod(v - 2 * dir, 8)]; } },
        { get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altList([0, 3]) }]);
  } };
  SER.growRot = { lvl: 9, make: function (rng) {
    var r0 = rng.int(0, 7), dr = rng.pick([1, -1, 3]), f0 = rng.pick([0, 1]);
    var st = [0, 1, 2, 3].map(function (i) { return { z: i, r: mod(r0 + i * dr, 8), f: (f0 + i) % 2 ? 3 : 0 }; });
    return sv(rng, st, function (x) { return { layers: [E('arrow', x.z, x.f, x.r * 45)] }; },
      [{ get: function (x) { return x.z; }, set: function (x, v) { x.z = v; }, alts: altNum(0, 3, [-1, -2]) },
        { get: function (x) { return x.r; }, set: function (x, v) { x.r = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 4, 8)]; } },
        { get: function (x) { return x.f; }, set: function (x, v) { x.f = v; }, alts: altList([0, 3]) }]);
  } };
  SER.hands = { lvl: 10, make: function (rng) {
    // две «стрелки часов» вращаются с разной скоростью и в разные стороны
    var a0 = rng.int(0, 7), b0 = rng.int(0, 7), da = rng.pick([1, 3]), db = -rng.pick([2, 1]);
    var st = [0, 1, 2, 3].map(function (i) { return { a: mod(a0 + i * da, 8), b: mod(b0 + i * db, 8) }; });
    function hand(idx, L, w) { var an = (idx * 45 - 90) * Math.PI / 180; return { k: 'seg', x1: 50, y1: 50, x2: 50 + L * Math.cos(an), y2: 50 + L * Math.sin(an), w: w }; }
    return sv(rng, st, function (x) { return { layers: [{ k: 'frame', shape: 'circle' }, hand(x.a, 36, 3), hand(x.b, 22, 6.5), { k: 'dots', pts: [[50, 50]], r: 4 }] }; },
      [{ get: function (x) { return x.a; }, set: function (x, v) { x.a = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v + 2, 8), mod(v - da, 8)].filter(function (z) { return z !== v; }); } },
        { get: function (x) { return x.b; }, set: function (x, v) { x.b = v; }, alts: function (v) { return [mod(v + 1, 8), mod(v - 1, 8), mod(v - db, 8), mod(v + 4, 8)].filter(function (z) { return z !== v; }); } }]);
  } };
  G.SER = SER;

  G.series = function (rng, level, nOpt, opts) {
    opts = opts || {};
    for (var tries = 0; tries < 30; tries++) {
      var t = pickTemplate(rng, SER, Math.round(level)).make(rng);
      var ansState = t.states[3];
      var built = G.buildOptions(rng, { layers: [], st: ansState }, t.attrs.map(function (a) {
        return { get: function (s) { return a.get(s.st); }, set: function (s, v) { a.set(s.st, v); }, alts: a.alts };
      }), nOpt || 5);
      if (built.options.length < (nOpt || 5)) continue;
      var stem = '<div class="series">' + t.states.slice(0, 3).map(function (s) { return '<div class="mxc">' + D.panel(t.render(s), { bg: opts.bg }) + '</div>'; }).join('') +
        '<div class="mxc">' + D.question() + '</div></div>';
      // проверка: в вариантах нет дублей по картинке
      var svgs = built.options.map(function (o) { return D.panel(t.render(o.st), { bg: opts.bg }); });
      var uniq = {}, dup = false;
      svgs.forEach(function (s) { var k = s.replace(/hp\d+/g, 'hp'); if (uniq[k]) dup = true; uniq[k] = 1; });
      if (dup) continue;
      return { type: 'mc', kind: 'fig', layout: 'series', stem: stem, options: svgs, answer: built.answer, level: level };
    }
    throw new Error('series failed');
  };

  // ---------- Классификации: «какая фигура лишняя» (1 из 5) или «какие две лишние» (2 из 5) ----------
  var CLS = {};
  CLS.shape = { lvl: 1, make: function (rng, nodd) {
    var s = rng.sample(SH_NOM, 2);
    return function (odd) { return { layers: [E(odd ? s[1] : s[0], rng.int(1, 3), rng.pick([0, 3, 'hatch']), 0)] }; };
  } };
  CLS.fill = { lvl: 2, make: function (rng) {
    var f = rng.sample([0, 3, 'hatch'], 2);
    return function (odd) { return { layers: [E(rng.pick(SH_NOM), rng.int(1, 3), odd ? f[1] : f[0], 0)] }; };
  } };
  CLS.dotIn = { lvl: 3, make: function (rng) {
    var inside = rng.chance(0.7);
    return function (odd) {
      var sh = rng.pick(['circle', 'square', 'hexagon', 'pentagon']);
      var inn = odd ? !inside : inside;
      var ang = rng.float(0, Math.PI * 2), rr = inn ? rng.float(0, 12) : rng.float(42, 45);
      var x = 50 + rr * Math.cos(ang), y = 50 + rr * Math.sin(ang);
      x = IQ.clamp(x, 7, 93); y = IQ.clamp(y, 7, 93);
      return { layers: [E(sh, 2, 0), { k: 'dots', pts: [[x, y]], r: 4.6 }] };
    };
  } };
  CLS.sameInner = { lvl: 4, make: function (rng) {
    var pool = ['circle', 'square', 'triangle', 'hexagon', 'pentagon'];
    return function (odd) {
      var o = rng.pick(pool), i = o;
      if (odd) i = rng.pick(pool.filter(function (p) { return p !== o; }));
      return { layers: [E(o, 3, 0), E(i, 0, rng.pick([3, 2, 'hatch']))] };
    };
  } };
  CLS.symmetry = { lvl: 5, make: function (rng) {
    var symPool = ['triangle', 'square', 'pentagon', 'hexagon', 'star', 'cross', 'diamond', 'trapezoid', 'kite', 'arrow', 'tee'];
    var asymPool = ['lshape', 'flag', 'scalene'];
    var majSym = rng.chance(0.75);
    return function (odd) {
      var useSym = odd ? !majSym : majSym;
      var s = rng.pick(useSym ? symPool : asymPool);
      return { layers: [E(s, rng.int(2, 3), rng.pick([0, 3, 'hatch']), rng.pick([0, 0, 90, 180]))] };
    };
  } };
  CLS.crossLine = { lvl: 5, make: function (rng) {
    var through = rng.chance(0.6);
    return function (odd) {
      var t = odd ? !through : through;
      var sh = rng.pick(['circle', 'square', 'hexagon']), ang = rng.float(0, Math.PI);
      var L = t ? 46 : 14, dx = Math.cos(ang) * L, dy = Math.sin(ang) * L;
      var cx = t ? 50 : 50 + rng.int(-6, 6), cy = t ? 50 : 50 + rng.int(-6, 6);
      return { layers: [E(sh, 2, 0), { k: 'seg', x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy, w: 3.5 }] };
    };
  } };
  CLS.mirror = { lvl: 7, make: function (rng) {
    var s = rng.pick(['lshape', 'flag', 'scalene', 'parallelogram']), f = rng.pick([0, 3, 'hatch']);
    var used = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7]), k = 0;
    return function (odd) { var r = used[k++ % 8] * 45; return { layers: [E(s, 3, f, r, { mirror: !!odd })] }; };
  } };
  CLS.parity = { lvl: 8, make: function (rng) {
    var even = rng.chance(0.5), sh = rng.pick(['circle', 'square', 'star', 'triangle']);
    var ev = [2, 4, 6, 8], od = [1, 3, 5, 7, 9];
    var a = rng.shuffle(even ? ev : od), b = rng.shuffle(even ? od : ev), ia = 0, ib = 0;
    return function (odd) {
      var c = odd ? b[ib++ % b.length] : a[ia++ % a.length];
      return { layers: [{ k: 'grid', pos: D.COUNT_POS[c].slice(), shape: sh, fill: rng.pick([0, 3]), size: 1 }] };
    };
  } };
  CLS.sidesDots = { lvl: 9, make: function (rng) {
    // число точек внутри равно числу сторон фигуры (у «лишних» — не равно)
    var polys = [['triangle', 3], ['square', 4], ['pentagon', 5], ['hexagon', 6]];
    return function (odd) {
      var p = rng.pick(polys), n = p[1];
      if (odd) n = rng.pick([n - 1, n + 1, n + 2].filter(function (x) { return x >= 1 && x <= 7; }));
      var pts = [];
      for (var i = 0; i < n; i++) { var a = (i / n) * Math.PI * 2 - Math.PI / 2; pts.push([50 + 13 * Math.cos(a), 54 + 13 * Math.sin(a)]); }
      if (n === 1) pts = [[50, 54]];
      return { layers: [E(p[0], 3, 0), { k: 'dots', pts: pts, r: 3.6 }] };
    };
  } };
  G.CLS = CLS;

  G.classify = function (rng, level, nOdd, opts) {
    opts = opts || {};
    for (var tries = 0; tries < 30; tries++) {
      var maker = pickTemplate(rng, CLS, Math.round(level)).make(rng, nOdd);
      var oddIdx = rng.sample([0, 1, 2, 3, 4], nOdd || 1).sort();
      var specs = [0, 1, 2, 3, 4].map(function (i) { return maker(oddIdx.indexOf(i) >= 0); });
      var svgs = specs.map(function (s) { return D.panel(s, { bg: opts.bg }); });
      var seen = {}, dup = false;
      svgs.forEach(function (s) { var k = s.replace(/hp\d+/g, 'hp'); if (seen[k]) dup = true; seen[k] = 1; });
      if (dup) continue;
      return { type: 'mc', kind: 'fig', layout: 'classify', stem: '', options: svgs, answer: nOdd > 1 ? oddIdx : oddIdx[0], multi: nOdd > 1 ? nOdd : 0, level: level };
    }
    throw new Error('classify failed');
  };

  // ---------- Топология («условия»): где можно поставить точку так же, как в образце ----------
  function topoShapes(rng, types) {
    return types.map(function (t) {
      if (t === 'circle') return { t: t, cx: rng.int(30, 70), cy: rng.int(30, 70), r: rng.int(17, 27) };
      if (t === 'square') { var s = rng.int(32, 50); return { t: t, x: rng.int(8, 92 - s), y: rng.int(8, 92 - s), s: s }; }
      if (t === 'triangle') { var z = rng.int(44, 62); return { t: t, cx: rng.int(28, 72), cy: rng.int(40, 66), s: z }; }
      var w = rng.int(48, 70), hh = rng.int(16, 26); return { t: 'rect', x: rng.int(6, 94 - w), y: rng.int(8, 92 - hh), w: w, h: hh };
    });
  }
  function triPts(s) { return [[s.cx, s.cy - s.s * 0.6], [s.cx - s.s * 0.52, s.cy + s.s * 0.3], [s.cx + s.s * 0.52, s.cy + s.s * 0.3]]; }
  function inside(s, x, y) {
    if (s.t === 'circle') return (x - s.cx) * (x - s.cx) + (y - s.cy) * (y - s.cy) < s.r * s.r;
    if (s.t === 'square') return x > s.x && x < s.x + s.s && y > s.y && y < s.y + s.s;
    if (s.t === 'rect') return x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h;
    var p = triPts(s);
    function sg(a, b, c) { return (c[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (c[1] - b[1]); }
    var q = [x, y], d1 = sg(q, p[0], p[1]), d2 = sg(q, p[1], p[2]), d3 = sg(q, p[2], p[0]);
    var neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  }
  function code(shapes, x, y) { var c = 0; for (var i = 0; i < shapes.length; i++) if (inside(shapes[i], x, y)) c |= 1 << i; return c; }
  // Карта кодов на сетке с шагом 2 (47×47 точек) — считается один раз на конфигурацию
  var GN = 47;
  function codeMap(shapes) {
    var m = new Uint8Array(GN * GN);
    for (var j = 0; j < GN; j++) for (var i = 0; i < GN; i++) m[j * GN + i] = code(shapes, 4 + i * 2, 4 + j * 2);
    return m;
  }
  function solidPoints(shapes, target, cm) {
    cm = cm || codeMap(shapes);
    var pts = [], k = 2;
    for (var j = k; j < GN - k; j++) for (var i = k; i < GN - k; i++) {
      var p = j * GN + i;
      if (cm[p] !== target) continue;
      if (cm[p - k] !== target || cm[p + k] !== target || cm[p - k * GN] !== target || cm[p + k * GN] !== target) continue;
      if (cm[p - k - k * GN] !== target || cm[p + k + k * GN] !== target || cm[p + k - k * GN] !== target || cm[p - k + k * GN] !== target) continue;
      pts.push([4 + i * 2, 4 + j * 2]);
    }
    return pts;
  }
  function anyPoints(shapes, target, cm) {
    cm = cm || codeMap(shapes);
    var n = 0;
    for (var p = 0; p < cm.length; p++) if (cm[p] === target) n++;
    // дополнительная проверка тонких щелей на более мелкой сетке
    if (n === 0) {
      for (var y = 3; y <= 97; y += 0.75) for (var x = 3; x <= 97; x += 0.75) if (code(shapes, x, y) === target) return 1;
    }
    return n;
  }
  function topoSvg(shapes, dot) {
    var s = '';
    shapes.forEach(function (sh) {
      var a = ' fill="none" stroke="#111" stroke-width="2.2"';
      if (sh.t === 'circle') s += '<circle cx="' + sh.cx + '" cy="' + sh.cy + '" r="' + sh.r + '"' + a + '/>';
      else if (sh.t === 'square') s += '<rect x="' + sh.x + '" y="' + sh.y + '" width="' + sh.s + '" height="' + sh.s + '"' + a + '/>';
      else if (sh.t === 'rect') s += '<rect x="' + sh.x + '" y="' + sh.y + '" width="' + sh.w + '" height="' + sh.h + '"' + a + '/>';
      else s += '<polygon points="' + triPts(sh).map(function (p) { return D.f2(p[0]) + ',' + D.f2(p[1]); }).join(' ') + '"' + a + '/>';
    });
    if (dot) s += '<circle cx="' + dot[0] + '" cy="' + dot[1] + '" r="3.8" fill="#111"/>';
    return '<svg viewBox="0 0 100 100" class="fig" aria-hidden="true">' + s + '</svg>';
  }
  G.topology = function (rng, level, nOpt) {
    nOpt = nOpt || 5;
    var types = level <= 3 ? rng.sample(['circle', 'square', 'triangle', 'rect'], 2) : rng.sample(['circle', 'square', 'triangle', 'rect'], 3);
    var n = types.length, full = (1 << n) - 1;
    var targets = [];
    for (var c = 1; c <= full; c++) { if (popcount(c) >= (n === 2 ? 1 : 2) || (level >= 6 && popcount(c) === 1)) targets.push(c); }
    for (var outer = 0; outer < 60; outer++) {
      var target = rng.pick(targets);
      if (n === 2 && level <= 2) target = full;
      var ref = null, refPts = null;
      for (var t = 0; t < 400 && !ref; t++) {
        var sh = topoShapes(rng, types), pts = solidPoints(sh, target);
        if (pts.length >= 10) { ref = sh; refPts = pts; }
      }
      if (!ref) continue;
      var good = null;
      for (t = 0; t < 400 && !good; t++) {
        var s2 = topoShapes(rng, types);
        if (solidPoints(s2, target).length >= 14 && JSON.stringify(s2) !== JSON.stringify(ref)) good = s2;
      }
      if (!good) continue;
      var bads = [];
      for (t = 0; t < 2500 && bads.length < nOpt - 1; t++) {
        var s3 = topoShapes(rng, types), cm3 = codeMap(s3);
        var hist = {};
        for (var pp = 0; pp < cm3.length; pp++) hist[cm3[pp]] = (hist[cm3[pp]] || 0) + 1;
        if (hist[target]) continue;
        // фигуры всё же должны где-то пересекаться, чтобы вариант выглядел похоже
        var overl = 0;
        for (var cc = 1; cc <= full; cc++) if (popcount(cc) >= 2 && (hist[cc] || 0) > 12) overl++;
        if (n > 2 && overl === 0) continue;
        if (anyPoints(s3, target, cm3) > 0) continue;
        bads.push(s3);
      }
      if (bads.length < nOpt - 1) continue;
      // точка — в самой «толстой» части области
      var best = refPts[0], bestScore = -1;
      refPts.forEach(function (p) {
        var sc = 0;
        for (var dy = -8; dy <= 8; dy += 2) for (var dx = -8; dx <= 8; dx += 2) if (code(ref, p[0] + dx, p[1] + dy) === target) sc++;
        if (sc > bestScore) { bestScore = sc; best = p; }
      });
      var all = [good].concat(bads), order = rng.shuffle(IQ.range(all.length));
      return {
        type: 'mc', kind: 'fig', layout: 'topo',
        stem: '<div class="topo-ref"><div class="mxc">' + topoSvg(ref, best) + '</div></div>',
        options: order.map(function (j) { return topoSvg(all[j], null); }),
        answer: order.indexOf(0), level: level
      };
    }
    throw new Error('topology failed');
  };
})();
