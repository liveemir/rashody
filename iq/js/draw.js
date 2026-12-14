/* IQ-тесты — рисование фигур (SVG) */
(function () {
  'use strict';
  var IQ = window.IQ;
  var D = IQ.draw = {};
  var FILL = ['#ffffff', '#c6c6c6', '#6a6a6a', '#111111'];
  var INK = '#111111';
  D.FILL = FILL;
  D.INK = INK;
  D.SIZE = [0.42, 0.58, 0.75, 0.92];

  function f2(x) { return Math.round(x * 100) / 100; }
  D.f2 = f2;
  function rot(p, deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  }
  function place(pts, cx, cy, r, deg, mirror) {
    return pts.map(function (p) { var q = rot([(mirror ? -p[0] : p[0]) * r, p[1] * r], deg || 0); return f2(cx + q[0]) + ',' + f2(cy + q[1]); }).join(' ');
  }
  function regular(n, startDeg) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = (startDeg + i * 360 / n) * Math.PI / 180; pts.push([Math.cos(a), Math.sin(a)]); }
    return pts;
  }

  // Нормированные контуры (радиус около 1)
  var SHAPES = {
    triangle: regular(3, -90).map(function (p) { return [p[0] * 1.12, p[1] * 1.12 + 0.16]; }),
    square: [[-0.82, -0.82], [0.82, -0.82], [0.82, 0.82], [-0.82, 0.82]],
    diamond: [[0, -1.08], [1.08, 0], [0, 1.08], [-1.08, 0]],
    pentagon: regular(5, -90).map(function (p) { return [p[0] * 1.04, p[1] * 1.04 + 0.05]; }),
    hexagon: regular(6, 0).map(function (p) { return [p[0] * 1.0, p[1] * 1.0]; }),
    octagon: regular(8, 22.5).map(function (p) { return [p[0] * 0.98, p[1] * 0.98]; }),
    star: (function () { var a = []; for (var i = 0; i < 10; i++) { var rr = i % 2 ? 0.47 : 1.1; var t = (-90 + i * 36) * Math.PI / 180; a.push([rr * Math.cos(t), rr * Math.sin(t) + 0.06]); } return a; })(),
    cross: [[-0.3, -1], [0.3, -1], [0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3]],
    arrow: [[0, -1.08], [0.66, -0.08], [0.25, -0.08], [0.25, 1], [-0.25, 1], [-0.25, -0.08], [-0.66, -0.08]],
    lshape: [[-0.8, -1], [-0.28, -1], [-0.28, 0.48], [0.8, 0.48], [0.8, 1], [-0.8, 1]],
    flag: [[-0.7, -1], [0.85, -0.55], [-0.35, -0.1], [-0.35, 1], [-0.7, 1]],
    trapezoid: [[-0.5, -0.65], [0.5, -0.65], [0.98, 0.65], [-0.98, 0.65]],
    parallelogram: [[-0.45, -0.62], [1.0, -0.62], [0.45, 0.62], [-1.0, 0.62]],
    tright: [[-0.9, 0.9], [0.9, 0.9], [-0.9, -0.9]],
    scalene: [[-1.0, 0.72], [0.98, 0.72], [0.38, -0.98]],
    kite: [[0, -1.05], [0.62, -0.25], [0, 1.05], [-0.62, -0.25]],
    chevron: [[-1, -0.35], [0, -1], [1, -0.35], [1, 0.35], [0, -0.3], [-1, 0.35]],
    tee: [[-1, -0.95], [1, -0.95], [1, -0.45], [0.27, -0.45], [0.27, 1], [-0.27, 1], [-0.27, -0.45], [-1, -0.45]]
  };
  D.SHAPE_NAMES = Object.keys(SHAPES).concat(['circle', 'ring', 'semicircle', 'ellipse']);
  // Фигуры без зеркальной симметрии (для заданий на симметрию)
  D.ASYM = ['lshape', 'flag', 'scalene'];
  D.SYM = ['triangle', 'square', 'pentagon', 'hexagon', 'circle', 'star', 'cross', 'diamond', 'trapezoid', 'kite', 'arrow', 'tee'];

  function fillOf(fill) {
    if (fill == null) fill = 0;
    if (typeof fill === 'number') return { defs: '', fill: FILL[IQ.clamp(fill, 0, 3)] };
    if (fill === 'hatch' || fill === 'hatch2' || fill === 'hgrid') {
      var id = IQ.uid('hp');
      var ang = fill === 'hatch2' ? -45 : 45;
      var inner = fill === 'hgrid'
        ? '<rect width="7" height="7" fill="#fff"/><path d="M0 0V7M0 0H7" stroke="#111" stroke-width="1.6"/>'
        : '<rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#111" stroke-width="2.4"/>';
      return { defs: '<pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(' + (fill === 'hgrid' ? 0 : ang) + ')">' + inner + '</pattern>', fill: 'url(#' + id + ')' };
    }
    if (fill === 'none') return { defs: '', fill: 'none' };
    return { defs: '', fill: fill };
  }

  // Одна фигура: type, центр, радиус, опции {fill, rot, sw, stroke}
  D.shape = function (type, cx, cy, r, o) {
    o = o || {};
    var deg = o.rot || 0;
    var sw = o.sw != null ? o.sw : 2.4;
    var stroke = o.stroke || INK;
    var fa = fillOf(o.fill);
    var attr = ' fill="' + fa.fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"';
    var body;
    if (type === 'circle') body = '<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(r * 0.95) + '"' + attr + '/>';
    else if (type === 'ring') body = '<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(r * 0.95) + '"' + attr + '/><circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(r * 0.45) + '" fill="#fff" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
    else if (type === 'ellipse') body = '<ellipse cx="' + f2(cx) + '" cy="' + f2(cy) + '" rx="' + f2(r * 1.05) + '" ry="' + f2(r * 0.6) + '" transform="rotate(' + deg + ' ' + f2(cx) + ' ' + f2(cy) + ')"' + attr + '/>';
    else if (type === 'semicircle') {
      var p1 = rot([-r, r * 0.35], deg), p2 = rot([r, r * 0.35], deg);
      body = '<path d="M' + f2(cx + p1[0]) + ' ' + f2(cy + p1[1]) + ' A' + f2(r) + ' ' + f2(r) + ' 0 0 1 ' + f2(cx + p2[0]) + ' ' + f2(cy + p2[1]) + ' Z"' + attr + '/>';
    } else {
      var pts = SHAPES[type] || SHAPES.square;
      body = '<polygon points="' + place(pts, cx, cy, r, deg, !!o.mirror) + '"' + attr + '/>';
    }
    return fa.defs ? '<defs>' + fa.defs + '</defs>' + body : body;
  };

  // Позиции 3×3 и 2×2 внутри клетки 100×100
  D.gridPos = function (n, i) {
    if (n === 2) { var c2 = [29, 71]; return [c2[i % 2], c2[Math.floor(i / 2)]]; }
    var c3 = [21, 50, 79]; return [c3[i % 3], c3[Math.floor(i / 3)]];
  };
  // Раскладки «как на игральной кости» для количества 1..9
  D.COUNT_POS = { 1: [4], 2: [3, 5], 3: [3, 4, 5], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8], 7: [0, 2, 3, 4, 5, 6, 8], 8: [0, 1, 2, 3, 5, 6, 7, 8], 9: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  // Отрезки для заданий на наложение (маска из 9 бит)
  D.LINES = [
    [15, 15, 85, 15], [15, 85, 85, 85], [15, 15, 15, 85], [85, 15, 85, 85],
    [15, 15, 85, 85], [85, 15, 15, 85], [15, 50, 85, 50], [50, 15, 50, 85]
  ];
  D.PDOT = [[17, 17], [50, 13], [83, 17], [87, 50], [83, 83], [50, 87], [17, 83], [13, 50]];

  D.layer = function (L) {
    var out = '', i;
    switch (L.k) {
      case 'ent': {
        var rm = L.rmax || 38;
        var r = typeof L.size === 'number' && L.size <= 3 && Math.floor(L.size) === L.size ? rm * D.SIZE[L.size] : (L.r || rm * 0.75);
        out = D.shape(L.shape, L.cx == null ? 50 : L.cx, L.cy == null ? 50 : L.cy, r, { fill: L.fill, rot: L.rot || 0, sw: L.sw, mirror: L.mirror });
        break;
      }
      case 'grid': {
        var n = L.n || 3, cell = n === 2 ? 19 : 12.5;
        var sizes = [0.6, 0.75, 0.9, 1.0];
        var rr = cell * sizes[L.size == null ? 2 : L.size];
        for (i = 0; i < L.pos.length; i++) {
          var p = D.gridPos(n, L.pos[i]);
          out += D.shape(L.shape || 'circle', p[0], p[1], rr, { fill: L.fill == null ? 3 : L.fill, rot: L.rot || 0, sw: 2 });
        }
        break;
      }
      case 'lines': {
        for (i = 0; i < 8; i++) if (L.mask & (1 << i)) {
          var s = D.LINES[i];
          out += '<line x1="' + s[0] + '" y1="' + s[1] + '" x2="' + s[2] + '" y2="' + s[3] + '" stroke="' + INK + '" stroke-width="' + (L.w || 5) + '" stroke-linecap="round"/>';
        }
        if (L.mask & (1 << 8)) out += '<circle cx="50" cy="50" r="13" fill="none" stroke="' + INK + '" stroke-width="' + (L.w || 5) + '"/>';
        break;
      }
      case 'pdot': {
        var q = D.PDOT[((L.pos % 8) + 8) % 8];
        out = D.shape(L.shape || 'circle', q[0], q[1], L.r || 7, { fill: L.fill == null ? 3 : L.fill, rot: L.rot || 0, sw: 2 });
        break;
      }
      case 'frame': {
        out = L.shape === 'circle'
          ? '<circle cx="50" cy="50" r="40" fill="none" stroke="' + INK + '" stroke-width="2"/>'
          : '<rect x="10" y="10" width="80" height="80" fill="none" stroke="' + INK + '" stroke-width="2"/>';
        break;
      }
      case 'dots': {
        for (i = 0; i < L.pts.length; i++) out += '<circle cx="' + f2(L.pts[i][0]) + '" cy="' + f2(L.pts[i][1]) + '" r="' + (L.r || 4.2) + '" fill="' + (L.color || INK) + '"/>';
        break;
      }
      case 'seg': {
        out = '<line x1="' + f2(L.x1) + '" y1="' + f2(L.y1) + '" x2="' + f2(L.x2) + '" y2="' + f2(L.y2) + '" stroke="' + (L.color || INK) + '" stroke-width="' + (L.w || 4) + '" stroke-linecap="round"/>';
        break;
      }
      case 'raw': out = L.svg; break;
      default: out = '';
    }
    return out;
  };

  D.panelInner = function (spec) {
    var layers = spec && spec.layers ? spec.layers : [];
    var s = '';
    for (var i = 0; i < layers.length; i++) s += D.layer(layers[i]);
    return s;
  };
  D.panel = function (spec, opt) {
    opt = opt || {};
    var bg = opt.bg || (spec && spec.bg) || null;
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="fig" aria-hidden="true">' +
      (bg ? '<rect x="0" y="0" width="100" height="100" fill="' + bg + '"/>' : '') + D.panelInner(spec) + '</svg>';
  };
  D.question = function (bg) {
    return '<svg viewBox="0 0 100 100" class="fig q" aria-hidden="true">' + (bg ? '<rect width="100" height="100" fill="' + bg + '"/>' : '') + '<text x="50" y="64" text-anchor="middle" font-size="44" font-weight="700" fill="#9aa0b4" font-family="system-ui, -apple-system, sans-serif">?</text></svg>';
  };

  // ---------- Текстуры для заданий «найди недостающий кусок» (серия A у Равена) ----------
  function stripesSvg(t, W, H) {
    var a = t.ang * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    var corners = [[0, 0], [W, 0], [0, H], [W, H]];
    var pmin = 1e9, pmax = -1e9;
    corners.forEach(function (c) { var p = c[0] * nx + c[1] * ny; pmin = Math.min(pmin, p); pmax = Math.max(pmax, p); });
    var L = W + H, out = '';
    var k0 = Math.floor((pmin - t.ph) / t.sp) - 1, k1 = Math.ceil((pmax - t.ph) / t.sp) + 1;
    for (var k = k0; k <= k1; k++) {
      var p = t.ph + k * t.sp, cx = nx * p, cy = ny * p;
      var w = t.w;
      if (t.alt && (k % 2 !== 0)) w = t.alt;
      out += '<line x1="' + f2(cx - dx * L) + '" y1="' + f2(cy - dy * L) + '" x2="' + f2(cx + dx * L) + '" y2="' + f2(cy + dy * L) + '" stroke="' + (t.col || INK) + '" stroke-width="' + w + '"/>';
    }
    return out;
  }
  D.textureSvg = function (t, W, H) {
    var out = '', i, j;
    switch (t.kind) {
      case 'stripes': out = stripesSvg(t, W, H); break;
      case 'grid': out = stripesSvg(t, W, H) + stripesSvg({ ang: t.ang + 90, sp: t.sp2 || t.sp, w: t.w, ph: t.ph2 || 0, col: t.col }, W, H); break;
      case 'dots': {
        var sp = t.sp;
        for (j = -1; j * sp < H + sp; j++) for (i = -1; i * sp < W + sp; i++) {
          var x = t.px + i * sp + (t.stag && (j % 2 !== 0) ? sp / 2 : 0), y = t.py + j * sp;
          out += t.sq
            ? '<rect x="' + f2(x - t.r) + '" y="' + f2(y - t.r) + '" width="' + f2(2 * t.r) + '" height="' + f2(2 * t.r) + '" fill="' + (t.col || INK) + '"/>'
            : '<circle cx="' + f2(x) + '" cy="' + f2(y) + '" r="' + t.r + '" fill="' + (t.col || INK) + '"/>';
        }
        break;
      }
      case 'checker': {
        for (j = -1; j * t.sp < H + t.sp; j++) for (i = -1; i * t.sp < W + t.sp; i++) {
          if ((i + j) % 2 === 0) out += '<rect x="' + f2(t.px + i * t.sp) + '" y="' + f2(t.py + j * t.sp) + '" width="' + t.sp + '" height="' + t.sp + '" fill="' + (t.col || INK) + '"/>';
        }
        break;
      }
      case 'rings': {
        var maxR = Math.sqrt(W * W + H * H) + t.sp;
        for (var rr = t.sp; rr < maxR; rr += t.sp) out += '<circle cx="' + t.cx + '" cy="' + t.cy + '" r="' + f2(rr) + '" fill="none" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '"/>';
        break;
      }
      case 'waves': {
        for (var y0 = t.ph - t.sp; y0 < H + t.sp + t.amp; y0 += t.sp) {
          var d = 'M-10 ' + f2(y0 + t.amp * Math.sin(2 * Math.PI * (-10 + t.xph) / t.wl));
          for (var xx = -10; xx <= W + 10; xx += 3) d += ' L' + xx + ' ' + f2(y0 + t.amp * Math.sin(2 * Math.PI * (xx + t.xph) / t.wl));
          out += '<path d="' + d + '" fill="none" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '"/>';
        }
        break;
      }
      case 'zigzag': {
        for (var yz = t.ph - t.sp; yz < H + t.sp + t.amp; yz += t.sp) {
          var dz = '', first = true;
          for (var xz = -t.wl; xz <= W + t.wl; xz += t.wl / 2) {
            var up = Math.round((xz + t.xph) / (t.wl / 2)) % 2 === 0;
            dz += (first ? 'M' : ' L') + f2(xz) + ' ' + f2(yz + (up ? -t.amp : t.amp)); first = false;
          }
          out += '<path d="' + dz + '" fill="none" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '" stroke-linejoin="miter"/>';
        }
        break;
      }
      case 'spokes': {
        var R = W + H;
        for (i = 0; i < t.n; i++) {
          var an = (t.rot + i * 360 / t.n) * Math.PI / 180;
          out += '<line x1="' + t.cx + '" y1="' + t.cy + '" x2="' + f2(t.cx + R * Math.cos(an)) + '" y2="' + f2(t.cy + R * Math.sin(an)) + '" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '"/>';
        }
        break;
      }
      case 'gstripes': {
        for (i = 0; ; i++) {
          var xs = t.x0 + t.base * i + t.growth * i * i;
          if (xs > W + 10) break;
          out += '<line x1="' + f2(xs) + '" y1="-5" x2="' + f2(xs) + '" y2="' + (H + 5) + '" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '"/>';
        }
        break;
      }
      case 'bricks': {
        var bh = t.sp, bw = t.sp * 2;
        for (j = -1; j * bh < H + bh; j++) {
          out += '<line x1="-5" y1="' + f2(t.py + j * bh) + '" x2="' + (W + 5) + '" y2="' + f2(t.py + j * bh) + '" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '"/>';
          for (i = -1; i * bw < W + bw; i++) {
            var xb = t.px + i * bw + (j % 2 !== 0 ? bw / 2 : 0);
            out += '<line x1="' + f2(xb) + '" y1="' + f2(t.py + j * bh) + '" x2="' + f2(xb) + '" y2="' + f2(t.py + (j + 1) * bh) + '" stroke="' + (t.col || INK) + '" stroke-width="' + t.w + '"/>';
          }
        }
        break;
      }
      case 'split': {
        var ida = IQ.uid('ca'), idb = IQ.uid('cb');
        var polyA, polyB;
        if (t.dir === 'v') { polyA = '0,0 ' + t.at + ',0 ' + t.at + ',' + H + ' 0,' + H; polyB = t.at + ',0 ' + W + ',0 ' + W + ',' + H + ' ' + t.at + ',' + H; }
        else if (t.dir === 'h') { polyA = '0,0 ' + W + ',0 ' + W + ',' + t.at + ' 0,' + t.at; polyB = '0,' + t.at + ' ' + W + ',' + t.at + ' ' + W + ',' + H + ' 0,' + H; }
        else { var k2 = t.at; polyA = '0,0 ' + W + ',0 ' + W + ',' + f2(k2 - W * 0.6) + ' 0,' + f2(k2); polyB = '0,' + f2(k2) + ' ' + W + ',' + f2(k2 - W * 0.6) + ' ' + W + ',' + H + ' 0,' + H; }
        out = '<defs><clipPath id="' + ida + '"><polygon points="' + polyA + '"/></clipPath><clipPath id="' + idb + '"><polygon points="' + polyB + '"/></clipPath></defs>' +
          '<g clip-path="url(#' + ida + ')">' + D.textureSvg(t.a, W, H) + '</g><g clip-path="url(#' + idb + ')">' + D.textureSvg(t.b, W, H) + '</g>';
        break;
      }
      case 'quad': { // четыре четверти с разными узорами
        var ids = [IQ.uid('q'), IQ.uid('q'), IQ.uid('q'), IQ.uid('q')];
        var rects = [[0, 0, t.cx, t.cy], [t.cx, 0, W - t.cx, t.cy], [0, t.cy, t.cx, H - t.cy], [t.cx, t.cy, W - t.cx, H - t.cy]];
        out = '<defs>' + rects.map(function (rc, q) { return '<clipPath id="' + ids[q] + '"><rect x="' + rc[0] + '" y="' + rc[1] + '" width="' + rc[2] + '" height="' + rc[3] + '"/></clipPath>'; }).join('') + '</defs>';
        for (var q2 = 0; q2 < 4; q2++) out += '<g clip-path="url(#' + ids[q2] + ')">' + D.textureSvg(t.parts[q2], W, H) + '</g>';
        break;
      }
      default: out = '';
    }
    return out;
  };
  // Полное поле с «дырой»
  D.board = function (t, W, H, hole) {
    var bg = t.bg || '#ffffff';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="board" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + bg + '"/>' + D.textureSvg(t, W, H) +
      '<rect x="' + hole.x + '" y="' + hole.y + '" width="' + hole.w + '" height="' + hole.h + '" fill="#ffffff" stroke="#111" stroke-width="1.6"/>' +
      '<rect x="0.8" y="0.8" width="' + (W - 1.6) + '" height="' + (H - 1.6) + '" fill="none" stroke="#111" stroke-width="1.6"/></svg>';
  };
  // Кусок поля размером с «дыру» (вариант ответа)
  D.patch = function (t, W, H, hole) {
    var bg = t.bg || '#ffffff';
    return '<svg viewBox="' + hole.x + ' ' + hole.y + ' ' + hole.w + ' ' + hole.h + '" class="patch" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="' + (hole.x - 2) + '" y="' + (hole.y - 2) + '" width="' + (hole.w + 4) + '" height="' + (hole.h + 4) + '" fill="' + bg + '"/>' + D.textureSvg(t, W, H) +
      '<rect x="' + (hole.x + 0.6) + '" y="' + (hole.y + 0.6) + '" width="' + (hole.w - 1.2) + '" height="' + (hole.h - 1.2) + '" fill="none" stroke="#111" stroke-width="1.2"/></svg>';
  };
})();
