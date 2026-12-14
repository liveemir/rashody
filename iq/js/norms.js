/* IQ-тесты — возрастные модели, моделирование норм и подсчёт IQ.
   Нормы условные: распределения сырых баллов получены моделированием (теория ответа на задание),
   а не на выборке людей. Поэтому результат — оценка, а не клинический показатель. */
(function () {
  'use strict';
  var IQ = window.IQ;
  var N = IQ.norms = {};

  // Средний уровень способностей по возрасту относительно эталонной группы 20–34 лет (в стандартных отклонениях).
  // Обобщение данных о возрастной динамике (Salthouse, 2009; Hartshorne & Germine, 2015; эталонная группа WAIS).
  var AGES = [6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];
  var CURVES = {
    Gf: [-3.0, -2.2, -1.5, -1.0, -0.6, -0.3, -0.1, 0.0, 0.05, 0.0, -0.1, -0.2, -0.3, -0.45, -0.6, -0.75, -0.95, -1.15, -1.4, -1.65, -1.9, -2.1],
    Gc: [-3.0, -2.4, -1.8, -1.3, -0.9, -0.6, -0.4, -0.25, 0.0, 0.15, 0.25, 0.35, 0.4, 0.45, 0.5, 0.5, 0.5, 0.45, 0.35, 0.2, 0.0, -0.2],
    Gs: [-3.5, -2.6, -1.8, -1.2, -0.7, -0.35, -0.05, 0.05, 0.0, -0.1, -0.25, -0.4, -0.55, -0.7, -0.85, -1.0, -1.2, -1.4, -1.65, -1.9, -2.15, -2.4],
    Gwm: [-2.8, -2.0, -1.4, -0.9, -0.5, -0.25, -0.1, 0.0, 0.05, 0.05, 0.0, -0.1, -0.2, -0.3, -0.4, -0.5, -0.65, -0.8, -1.0, -1.2, -1.4, -1.6],
    Gv: [-2.9, -2.1, -1.45, -0.95, -0.55, -0.28, -0.1, 0.0, 0.03, 0.0, -0.08, -0.17, -0.27, -0.4, -0.53, -0.67, -0.85, -1.03, -1.25, -1.48, -1.7, -1.9],
    Gq: [-3.0, -2.3, -1.65, -1.15, -0.75, -0.45, -0.25, -0.12, 0.0, 0.05, 0.05, 0.05, 0.0, -0.05, -0.1, -0.15, -0.25, -0.35, -0.5, -0.65, -0.85, -1.05]
  };
  N.AGES = AGES;
  N.DOMAINS = {
    Gf: 'Логика (подвижный интеллект)', Gc: 'Знания и словарь', Gs: 'Скорость обработки', Gwm: 'Рабочая память', Gv: 'Пространственное мышление', Gq: 'Количественное мышление'
  };
  N.mu = function (age, dom) {
    var c = CURVES[dom] || CURVES.Gf;
    if (age <= AGES[0]) return c[0];
    if (age >= AGES[AGES.length - 1]) return c[c.length - 1];
    for (var i = 1; i < AGES.length; i++) {
      if (age <= AGES[i]) { var t = (age - AGES[i - 1]) / (AGES[i] - AGES[i - 1]); return c[i - 1] + t * (c[i] - c[i - 1]); }
    }
    return 0;
  };
  // Смесь областей: weights = {Gf: 0.5, Gc: 0.3, ...}
  N.muMix = function (age, w) {
    var s = 0, tw = 0;
    for (var d in w) { s += w[d] * N.mu(age, d); tw += w[d]; }
    return tw ? s / tw : 0;
  };

  // ---------- Модель ответа на задание ----------
  function pCorrect(theta, it) {
    var c = it.c || 0, a = it.a || 1.2;
    return c + (1 - c) / (1 + Math.exp(-1.7 * a * (theta - it.b)));
  }
  N.pCorrect = pCorrect;
  // Сколько баллов получил бы «модельный» человек с уровнем theta
  N.simItem = function (theta, it, rng) {
    var a = it.a || 1.2;
    if (it.graded) { // 0/1/2
      var p1 = pCorrect(theta, { a: a, b: it.b, c: it.c || 0 });
      var p2 = 1 / (1 + Math.exp(-1.7 * a * (theta - (it.b2 != null ? it.b2 : it.b + 0.9))));
      var u = rng.next();
      if (u < Math.min(p2, p1)) return 2;
      if (u < p1) return 1;
      return 0;
    }
    if (it.block) { // кубики: успех + бонус за скорость
      if (rng.next() >= pCorrect(theta, it)) return 0;
      if (!it.bonus) return it.pts || 2;
      var bonus = Math.round(IQ.clamp(1.3 + 1.1 * (theta - it.b) + rng.normal() * 0.8, 0, 3));
      return (it.pts || 4) + bonus;
    }
    return rng.next() < pCorrect(theta, it) ? (it.pts || 1) : 0;
  };

  // ---------- Контроллеры порядка заданий (одни и те же для человека и для модели) ----------
  // Каждый контроллер: init(ctx) -> первый индекс; next(ctx, i, score) -> следующий индекс или null; raw(ctx) -> сырой балл
  N.ctl = {};
  N.ctl.fixed = function (n) {
    return {
      init: function (ctx) { ctx.scores = {}; return 0; },
      next: function (ctx, i, s) { ctx.scores[i] = s; return i + 1 < n ? i + 1 : null; },
      raw: function (ctx) { var t = 0; for (var k in ctx.scores) t += ctx.scores[k]; return t; }
    };
  };
  // Правила Векслера: точка старта, обратный порядок при неудаче на первых двух, прекращение после k нулей подряд
  N.ctl.wechsler = function (items, start, discK) {
    var n = items.length;
    function perfect(i, s) { return s >= (items[i].perfect || items[i].pts || 1); }
    return {
      init: function (ctx) {
        ctx.scores = {}; ctx.credit = 0; ctx.phase = 'f'; ctx.zeros = 0; ctx.fwdMax = Math.min(start, n - 1); ctx.revPerf = 0; ctx.start = Math.min(start, n - 1);
        return ctx.start;
      },
      next: function (ctx, i, s) {
        ctx.scores[i] = s;
        ctx.zeros = s === 0 ? ctx.zeros + 1 : 0;
        if (ctx.zeros >= discK) return null;
        var st = ctx.start;
        if (ctx.phase === 'f') {
          ctx.fwdMax = Math.max(ctx.fwdMax, i);
          if (i === st + 1 && st > 0 && ctx.revDone !== true) {
            if (perfect(st, ctx.scores[st]) && perfect(st + 1, s)) { creditBelow(ctx, st); ctx.revDone = true; }
            else { ctx.phase = 'r'; ctx.revPerf = 0; ctx.revDone = true; return st - 1; }
          }
          if (i === st && st === n - 1) return null;
          return i + 1 < n ? i + 1 : null;
        }
        // обратный порядок
        ctx.revPerf = perfect(i, s) ? ctx.revPerf + 1 : 0;
        if (ctx.revPerf >= 2 || i === 0) {
          if (ctx.revPerf >= 2) creditBelow(ctx, i);
          ctx.phase = 'f';
          var nx = ctx.fwdMax + 1;
          return nx < n ? nx : null;
        }
        return i - 1;
      },
      raw: function (ctx) { var t = ctx.credit || 0; for (var k in ctx.scores) t += ctx.scores[k]; return t; }
    };
    function creditBelow(ctx, k) {
      var c = 0;
      for (var j = 0; j < k; j++) if (ctx.scores[j] == null) c += (items[j].perfect || items[j].pts || 1);
      ctx.credit = c;
    }
  };
  // Задания на объём памяти: группы по длине, прекращение после провала всех попыток одной длины
  N.ctl.span = function (groups) { // groups: [[idx, idx], ...]
    var flat = [], gOf = {};
    groups.forEach(function (g, gi) { g.forEach(function (i) { flat.push(i); gOf[i] = gi; }); });
    return {
      init: function (ctx) { ctx.scores = {}; ctx.pos = 0; return flat[0]; },
      next: function (ctx, i, s) {
        ctx.scores[i] = s;
        var g = groups[gOf[i]], last = g[g.length - 1];
        if (i === last && g.every(function (k) { return !ctx.scores[k]; })) return null;
        ctx.pos += 1;
        return ctx.pos < flat.length ? flat[ctx.pos] : null;
      },
      raw: function (ctx) { var t = 0; for (var k in ctx.scores) t += ctx.scores[k]; return t; }
    };
  };
  // Уровни Стэнфорд-Бине: старт с уровня из маршрутных субтестов, базальный и потолочный уровни
  N.ctl.levels = function (levels, startLevel) { // levels: массив из 6 массивов индексов
    var L = levels.length;
    function levelScore(ctx, lv) { var t = 0; levels[lv].forEach(function (i) { t += ctx.scores[i] || 0; }); return t; }
    return {
      init: function (ctx) {
        ctx.scores = {}; ctx.lv = IQ.clamp(startLevel(ctx), 0, L - 1); ctx.startLv = ctx.lv; ctx.dir = 'up'; ctx.k = 0; ctx.basal = null; ctx.stopAfterBasal = false;
        return levels[ctx.lv][0];
      },
      next: function (ctx, i, s) {
        ctx.scores[i] = s;
        ctx.k += 1;
        if (ctx.k < levels[ctx.lv].length) return levels[ctx.lv][ctx.k];
        // уровень пройден
        var sc = levelScore(ctx, ctx.lv), half = levels[ctx.lv].length / 2, ceil = sc <= 1;
        var nextLv = null;
        if (ctx.dir === 'up') {
          if (ctx.lv === ctx.startLv && ctx.basal == null) {
            if (sc < half && ctx.lv > 0) { ctx.dir = 'down'; ctx.stopAfterBasal = ceil; nextLv = ctx.lv - 1; }
            else { ctx.basal = ctx.lv; nextLv = ceil ? null : ctx.lv + 1; }
          } else nextLv = ceil ? null : ctx.lv + 1;
        } else {
          if (sc >= half || ctx.lv === 0) {
            ctx.basal = ctx.lv; ctx.dir = 'up';
            nextLv = ctx.stopAfterBasal ? null : ctx.startLv + 1;
          } else nextLv = ctx.lv - 1;
        }
        if (nextLv == null || nextLv >= L || nextLv < 0) return null;
        ctx.lv = nextLv; ctx.k = 0;
        return levels[ctx.lv][0];
      },
      raw: function (ctx) {
        var t = 0;
        for (var k in ctx.scores) t += ctx.scores[k];
        if (ctx.basal != null) for (var lv = 0; lv < ctx.basal; lv++) levels[lv].forEach(function (i) { if (ctx.scores[i] == null) t += 1; });
        return t;
      }
    };
  };

  // ---------- Моделирование распределения сырых баллов ----------
  var cache = {};
  N.simRaw = function (model, theta, rng) {
    var ctx = { theta: theta }, ctl = model.ctl();
    var i = ctl.init(ctx), guard = 0;
    while (i != null && guard++ < 500) {
      var s = N.simItem(theta, model.items[i], rng);
      i = ctl.next(ctx, i, s);
    }
    return ctl.raw(ctx);
  };
  // Отсортированные сырые баллы модельной группы с уровнем ~ N(mu, sd)
  N.normSample = function (model, mu, sd, n) {
    var key = model.id + '|' + mu.toFixed(3) + '|' + (sd || 1) + '|' + (n || 2000);
    if (cache[key]) return cache[key];
    var rng = new IQ.RNG(model.id + ':' + mu.toFixed(3));
    var out = [];
    for (var k = 0; k < (n || 2000); k++) {
      var th = mu + (sd || 1) * rng.normal();
      out.push(model.speed ? model.speedRaw(th, rng) : N.simRaw(model, th, rng));
    }
    out.sort(function (a, b) { return a - b; });
    cache[key] = out;
    return out;
  };
  N.percentile = function (sorted, raw) {
    var less = 0, eq = 0;
    for (var i = 0; i < sorted.length; i++) { if (sorted[i] < raw) less++; else if (sorted[i] === raw) eq++; }
    return (less + 0.5 * eq + 0.5) / (sorted.length + 1);
  };
  // z-оценка сырого балла относительно группы со средним mu
  N.zFor = function (model, raw, mu) {
    var p = N.percentile(N.normSample(model, mu, 1, model.normN || 2000), raw);
    return IQ.clamp(IQ.invPhi(p), -3.4, 3.4);
  };
  // Уровень theta, при котором ожидаемый сырой балл равен полученному
  N.thetaFor = function (model, raw) {
    var key = model.id + '|curve';
    var curve = cache[key];
    if (!curve) {
      curve = [];
      var rng = new IQ.RNG(model.id + ':curve');
      for (var th = -6; th <= 4.001; th += 0.25) {
        var s = 0, n = 120;
        for (var k = 0; k < n; k++) s += model.speed ? model.speedRaw(th, rng) : N.simRaw(model, th, rng);
        curve.push([th, s / n]);
      }
      // монотонность
      for (var j = 1; j < curve.length; j++) if (curve[j][1] < curve[j - 1][1]) curve[j][1] = curve[j - 1][1];
      cache[key] = curve;
    }
    if (raw <= curve[0][1]) return curve[0][0];
    if (raw >= curve[curve.length - 1][1]) return curve[curve.length - 1][0];
    for (var i = 1; i < curve.length; i++) {
      if (raw <= curve[i][1]) {
        var a = curve[i - 1], b = curve[i];
        return b[1] === a[1] ? a[0] : a[0] + (raw - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
      }
    }
    return 0;
  };

  // ---------- Шкалы ----------
  N.toIQ = function (z, sd) { return 100 + (sd || 15) * z; };
  N.scaled = function (z) { return IQ.clamp(Math.round(10 + 3 * z), 1, 19); };
  // Составной показатель из нескольких z: делим сумму на её стандартное отклонение
  N.composite = function (zs, r) {
    var k = zs.length; if (!k) return 0;
    var sd = Math.sqrt(k + k * (k - 1) * (r == null ? 0.5 : r));
    return IQ.clamp(IQ.sum(zs) / sd, -4, 4);
  };
  N.compositeMuFactor = function (k, r) { return k / Math.sqrt(k + k * (k - 1) * (r == null ? 0.5 : r)); };
  N.ci = function (iq, rel, sd) { var sem = (sd || 15) * Math.sqrt(1 - rel); return [Math.round(iq - 1.645 * sem), Math.round(iq + 1.645 * sem)]; };
  N.describe = function (iq) {
    if (iq >= 130) return 'Очень высокий';
    if (iq >= 120) return 'Высокий';
    if (iq >= 110) return 'Выше среднего';
    if (iq >= 90) return 'Средний';
    if (iq >= 80) return 'Ниже среднего';
    if (iq >= 70) return 'Низкий';
    return 'Очень низкий';
  };
  N.DESCR_TABLE = [['130 и выше', 'Очень высокий', '2,2%'], ['120–129', 'Высокий', '6,7%'], ['110–119', 'Выше среднего', '16,1%'], ['90–109', 'Средний', '50%'], ['80–89', 'Ниже среднего', '16,1%'], ['70–79', 'Низкий', '6,7%'], ['ниже 70', 'Очень низкий', '2,2%']];
  N.pctOfIQ = function (iq, sd) { return IQ.phi((iq - 100) / (sd || 15)); };
})();
