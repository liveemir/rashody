/* IQ-тесты — устройство пяти тестов и их версий: разделы, порядок заданий, время, подсчёт */
(function () {
  'use strict';
  var IQ = window.IQ, G = IQ.gen, V = IQ.verbal, N = IQ.norms;
  var TS = IQ.tests = { list: [], byId: {} };
  function reg(v) { TS.list.push(v); TS.byId[v.id] = v; }
  function R(form, sec, i) { return new IQ.RNG(form + '|' + sec + '|' + i); }
  function lin(n, lo, hi) { var a = []; for (var i = 0; i < n; i++) a.push(lo + (hi - lo) * (n > 1 ? i / (n - 1) : 0)); return a; }
  function irtList(bs, c, a, extra) { return bs.map(function (b) { var o = { b: b, c: c, a: a || 1.3 }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }); }
  function tagged(it, label) { it.label = label; return it; }

  // ===================== Общие функции подсчёта =====================
  // Модель для норм: позиции заданий с параметрами трудности и правила порядка
  function modelOf(ver, sec, age) {
    var key = ver.id + '.' + sec.id + (sec.ageKey ? '.' + sec.ageKey(age) : '');
    if (sec.speed) return { id: key, speed: true, speedRaw: function (th, rng) { return Math.max(0, Math.round(sec.speed.mean + sec.speed.sd * (th * 0.93 + 0.37 * rng.normal()))); } };
    return { id: key, items: sec.irtAll(), ctl: function () { return sec.ctl(null, age); }, normN: 1600 };
  }
  TS.modelOf = modelOf;
  function zOf(ver, sec, raw, age) {
    var m = modelOf(ver, sec, age);
    return N.zFor(m, raw, N.mu(age, sec.domain));
  }
  TS.zOf = zOf;

  // ===================== ВЕКСЛЕР =====================
  function wSim(form) {
    return { id: 'SI', name: 'Сходство', domain: 'Gc', kind: 'linear', n: V.SIMIL.length,
      instr: 'Я назову два слова. Выберите, чем они похожи. Лучший ответ называет общее понятие (например, «яблоко и груша — фрукты»), а не случайный признак.',
      gen: function (i) { return V.simItem(R(form, 'SI', i), V.SIMIL[i]); },
      irtAll: function () { return lin(V.SIMIL.length, -4.2, 2.4).map(function (b) { return { b: b, b2: b + 0.9, c: 0.35, a: 1.3, graded: true, pts: 2, perfect: 2 }; }); },
      start: function (age) { return age < 9 ? 0 : age < 12 ? 2 : 3; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 3); },
      practice: function () { return [V.simItem(R(form, 'SIp', 0), ['кошка', 'мышь', ['Животные', 'У них есть хвост', 'Они серые', 'Живут в доме']])]; }
    };
  }
  function wVoc(form) {
    return { id: 'VC', name: 'Словарный запас', domain: 'Gc', kind: 'linear', n: V.VOCAB_W.length,
      instr: 'Выберите самое точное определение слова. Частично верные определения дают меньше баллов, как и в оригинале.',
      gen: function (i) { return V.vocabItem(R(form, 'VC', i), V.VOCAB_W[i]); },
      irtAll: function () { return lin(V.VOCAB_W.length, -4.4, 2.8).map(function (b) { return { b: b, b2: b + 0.9, c: 0.35, a: 1.3, graded: true, pts: 2, perfect: 2 }; }); },
      start: function (age) { return age < 9 ? 0 : age < 12 ? 2 : 4; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 3); },
      practice: function () { return [V.vocabItem(R(form, 'VCp', 0), ['стакан', ['Сосуд для питья', 'В него наливают', 'Тарелка', 'Ложка']])]; }
    };
  }
  var BD_LV = [1, 2, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8];
  function wBlock(form) {
    return { id: 'BD', name: 'Кубики Коса', domain: 'Gv', kind: 'linear', n: BD_LV.length,
      instr: 'Соберите узор как на образце. Кубики бывают белыми, красными и наполовину красными (по диагонали). Сначала узоры 2×2 (до 60 секунд), потом 3×3 (до 120 секунд); за быстрые решения трудных узоров начисляются бонусные баллы.',
      gen: function (i) {
        var it = G.blockDesign(R(form, 'BD', i), BD_LV[i]);
        it.pts = it.n === 2 ? 2 : 4; it.bonus = it.n === 3; it.limit = it.n === 2 ? 60 : 120;
        return it;
      },
      itemTime: function (i) { return BD_LV[i] <= 4 ? 60 : 120; },
      irtAll: function () { return lin(BD_LV.length, -3.6, 2.2).map(function (b, i) { var big = BD_LV[i] > 4; return { b: b, c: 0, a: 1.3, block: true, pts: big ? 4 : 2, bonus: big, perfect: big ? 4 : 2 }; }); },
      start: function (age) { return age < 9 ? 0 : 2; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 2); },
      practice: function () { var it = G.blockDesign(R(form, 'BDp', 0), 1); it.pts = 2; return [it]; }
    };
  }
  function wMR(form) {
    return { id: 'MR', name: 'Матрицы', domain: 'Gf', kind: 'linear', n: 26,
      instr: 'В каждой матрице не хватает одной части. Выберите из пяти вариантов ту, что подходит. Жёсткого лимита нет, но не задерживайтесь дольше 30 секунд.',
      gen: function (i) {
        var rng = R(form, 'MR', i);
        return i < 6 ? G.matrix2(rng, 1 + Math.floor(i * 4 / 6), 5) : G.matrix3(rng, 2 + Math.floor((i - 6) * 9 / 20), 5);
      },
      softTime: 30,
      irtAll: function () { return irtList(lin(26, -3.9, 2.5), 0.2, 1.3); },
      start: function (age) { return age < 9 ? 0 : age < 12 ? 2 : 3; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 3); },
      practice: function () { return [G.matrix2(R(form, 'MRp', 0), 1, 5)]; }
    };
  }
  function wFW(form) {
    return { id: 'FW', name: 'Весы', domain: 'Gq', kind: 'linear', n: 26,
      instr: 'Верхние весы показывают, какие фигуры весят одинаково. Выберите, что положить на правую чашу последних весов, чтобы они были в равновесии. На первые задания — 20 секунд, на трудные — 40.',
      gen: function (i) { return G.weights(R(form, 'FW', i), 1 + Math.floor(i * 10 / 26)); },
      itemTime: function (i) { return i < 12 ? 20 : 40; },
      irtAll: function () { return irtList(lin(26, -3.6, 2.5), 0.2, 1.3); },
      start: function (age) { return age < 9 ? 0 : age < 12 ? 2 : 3; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 3); },
      practice: function () { return [G.weights(R(form, 'FWp', 0), 1)]; }
    };
  }
  function wVP(form) {
    return { id: 'VP', name: 'Визуальные головоломки', domain: 'Gv', kind: 'linear', n: 24,
      instr: 'Выберите три детали, из которых можно сложить фигуру. Детали можно поворачивать, но не переворачивать. На первые задания — 20 секунд, дальше — 30.',
      gen: function (i) { return G.puzzle(R(form, 'VP', i), 1 + Math.floor(i * 9 / 24), { k: 3, nOpt: 6 }); },
      itemTime: function (i) { return i < 7 ? 20 : 30; },
      irtAll: function () { return irtList(lin(24, -3.3, 2.5), 0.05, 1.3); },
      start: function () { return 3; }, ageKey: function () { return 3; },
      ctl: function () { return N.ctl.wechsler(this.irtAll(), 3, 3); },
      practice: function () { return [G.puzzle(R(form, 'VPp', 0), 1, { k: 3, nOpt: 6 })]; }
    };
  }
  function digitSeq(rng, len, allowRepeat) {
    var out = [];
    while (out.length < len) {
      var d = rng.int(1, 9);
      if (out.length && out[out.length - 1] === d) continue;
      if (!allowRepeat && out.indexOf(d) >= 0 && out.length < 9) continue;
      out.push(d);
    }
    return out;
  }
  function spanSection(form, id, name, mode, lens, bs, instr, extra) {
    var trials = [], groups = [];
    lens.forEach(function (L, gi) { var g = []; for (var t = 0; t < 2; t++) { g.push(trials.length); trials.push({ L: L, b: bs[gi] }); } groups.push(g); });
    var sec = { id: id, name: name, domain: 'Gwm', kind: 'linear', n: trials.length, instr: instr,
      gen: function (i) {
        var rng = R(form, id, i), tr = trials[i];
        if (mode === 'last') { var total = tr.L + rng.int(1, 5); return { type: 'digits', mode: 'last', k: tr.L, seq: digitSeq(rng, total, true) }; }
        return { type: 'digits', mode: mode, seq: digitSeq(rng, tr.L, mode === 'seq' && tr.L > 4) };
      },
      irtAll: function () { return trials.map(function (t) { return { b: t.b, c: 0, a: 1.6 }; }); },
      ctl: function () { return N.ctl.span(groups); },
      practice: function () { return [mode === 'last' ? { type: 'digits', mode: 'last', k: 2, seq: [3, 8, 1, 6] } : { type: 'digits', mode: mode, seq: mode === 'seq' ? [5, 2, 8] : [4, 7, 2] }]; }
    };
    if (extra) for (var k in extra) sec[k] = extra[k];
    return sec;
  }
  function wDQ(form) {
    return spanSection(form, 'DQ', 'Цифровой порядок', 'seq', [2, 3, 4, 5, 6, 7, 8, 9], [-4.2, -3.1, -2.0, -0.9, 0.1, 1.0, 1.9, 2.7],
      'Вы увидите (и услышите) ряд цифр — по одной в секунду. Затем наберите эти цифры по возрастанию. Ряды становятся длиннее; задание прекращается, если не получились обе попытки одной длины.');
  }
  function wRD(form) {
    return spanSection(form, 'RD', 'Бегущие цифры', 'last', [3, 4, 5, 6, 7, 8], [-2.6, -1.5, -0.4, 0.6, 1.5, 2.4],
      'Цифры идут одна за другой, а длина ряда заранее неизвестна. Когда ряд закончится, наберите последние цифры (сколько — скажем заранее) в том же порядке.');
  }
  function wDS(form) { // WISC-V: прямой, обратный и упорядоченный порядок
    var parts = [['fwd', [2, 3, 4, 5, 6, 7, 8, 9], [-5.2, -4.2, -3.2, -2.2, -1.2, -0.1, 1.0, 2.1]], ['bwd', [2, 3, 4, 5, 6, 7, 8], [-4.4, -3.2, -2.0, -0.8, 0.3, 1.4, 2.5]], ['seq', [2, 3, 4, 5, 6, 7, 8, 9], [-4.3, -3.2, -2.1, -1.0, 0.0, 1.0, 1.9, 2.7]]];
    var trials = [], partGroups = [];
    parts.forEach(function (p) {
      var groups = [];
      p[1].forEach(function (L, gi) { var g = []; for (var t = 0; t < 2; t++) { g.push(trials.length); trials.push({ mode: p[0], L: L, b: p[2][gi] }); } groups.push(g); });
      partGroups.push(groups);
    });
    var names = { fwd: 'Прямой порядок', bwd: 'Обратный порядок', seq: 'По возрастанию' };
    return { id: 'DS', name: 'Повторение цифр', domain: 'Gwm', kind: 'linear', n: trials.length,
      instr: 'Три части: повторить цифры в том же порядке, затем в обратном, затем по возрастанию. В каждой части ряды удлиняются; часть заканчивается, если не получились обе попытки одной длины.',
      gen: function (i) { var tr = trials[i]; var it = { type: 'digits', mode: tr.mode, seq: digitSeq(R(form, 'DS', i), tr.L, tr.mode === 'seq' && tr.L > 4) }; it.partName = names[tr.mode]; return it; },
      irtAll: function () { return trials.map(function (t) { return { b: t.b, c: 0, a: 1.6 }; }); },
      ctl: function () {
        // несколько последовательных частей, в каждой — своё правило прекращения
        var flat = [], meta = {};
        partGroups.forEach(function (groups, pi) { groups.forEach(function (g, gi) { g.forEach(function (i) { flat.push(i); meta[i] = { p: pi, g: gi }; }); }); });
        return {
          init: function (ctx) { ctx.scores = {}; ctx.pos = 0; return flat[0]; },
          next: function (ctx, i, s) {
            ctx.scores[i] = s;
            var m = meta[i], g = partGroups[m.p][m.g];
            if (i === g[g.length - 1] && g.every(function (k) { return !ctx.scores[k]; })) {
              // перейти к следующей части
              var nextPart = m.p + 1;
              if (nextPart >= partGroups.length) return null;
              var first = partGroups[nextPart][0][0];
              ctx.pos = flat.indexOf(first);
              return first;
            }
            ctx.pos += 1;
            return ctx.pos < flat.length ? flat[ctx.pos] : null;
          },
          raw: function (ctx) { var t = 0; for (var k in ctx.scores) t += ctx.scores[k]; return t; }
        };
      },
      practice: function () { return [{ type: 'digits', mode: 'fwd', seq: [6, 1, 9] }, { type: 'digits', mode: 'bwd', seq: [2, 5] }]; }
    };
  }
  function makeCoding(rng, len) {
    var key = rng.sample(IQ.range(G.GLYPHS.length), 9), seq = [], last = 0;
    while (seq.length < len) { var d = rng.int(1, 9); if (d === last) continue; seq.push(d); last = d; }
    return { type: 'coding', key: key, seq: seq, palette: rng.shuffle(key) };
  }
  function wCD(form, child) {
    return { id: 'CD', name: 'Шифровка', domain: 'Gs', kind: 'speed', duration: 120,
      speed: { mean: child ? 55 : 62, sd: 12 },
      instr: 'В ключе сверху у каждой цифры свой значок. Для каждой цифры как можно быстрее нажимайте её значок. Время — 120 секунд. Ошибки не засчитываются.',
      genSpeed: function () { return makeCoding(R(form, 'CD', 0), 200); },
      practice: function () { var c = makeCoding(R(form, 'CDp', 0), 6); return [c]; }
    };
  }
  var SS_GROUPS = [[0, 5, 8, 14], [1, 13, 19, 6], [2, 9, 15, 3], [4, 10, 18, 20], [7, 11, 16, 21], [12, 17, 3, 9]];
  function makeSymSearch(rng, n) {
    var trials = [];
    for (var i = 0; i < n; i++) {
      var grp = rng.pick(SS_GROUPS), pool = rng.chance(0.5) ? grp.concat(rng.sample(IQ.range(G.GLYPHS.length), 3)) : IQ.range(G.GLYPHS.length);
      var targets = rng.sample(pool, 2), has = rng.chance(0.5), rest = pool.filter(function (g) { return targets.indexOf(g) < 0; });
      var search = rng.sample(rest.length >= 5 ? rest : IQ.range(G.GLYPHS.length).filter(function (g) { return targets.indexOf(g) < 0; }), has ? 4 : 5);
      if (has) search.splice(rng.int(0, 4), 0, rng.pick(targets));
      trials.push({ targets: targets, search: search, has: has });
    }
    return { type: 'symsearch', trials: trials };
  }
  function wSS(form) {
    return { id: 'SS', name: 'Поиск символов', domain: 'Gs', kind: 'speed', duration: 120,
      speed: { mean: 34, sd: 8 },
      instr: 'Слева от черты два значка-образца. Решите, есть ли один из них среди значков справа. Отвечайте быстро и точно: баллы = верные ответы минус ошибки. Время — 120 секунд.',
      genSpeed: function () { return makeSymSearch(R(form, 'SS', 0), 120); },
      practice: function () { return [makeSymSearch(R(form, 'SSp', 0), 4)]; }
    };
  }
  // Составные показатели Векслера
  function wechslerScore(ver, raws, age, sections) {
    var byId = {}; sections.forEach(function (s) { byId[s.id] = s; });
    var z = {}, parts = [];
    sections.forEach(function (s) {
      if (raws[s.id] == null) return;
      z[s.id] = zOf(ver, s, raws[s.id], age);
      parts.push({ id: s.id, name: s.name, raw: raws[s.id], scaled: N.scaled(z[s.id]), z: z[s.id], domain: s.domain });
    });
    function comp(ids, r) { var zs = ids.filter(function (k) { return z[k] != null; }).map(function (k) { return z[k]; }); return zs.length === ids.length ? N.composite(zs, r) : null; }
    var fsiqIds = ver.fsiq, idx = [];
    (ver.indexes || []).forEach(function (ix) { var c = comp(ix.ids, 0.6); if (c != null) idx.push({ name: ix.name, short: ix.short, iq: Math.round(IQ.clamp(N.toIQ(c), 45, 155)) }); });
    var zMain = comp(fsiqIds, 0.45);
    return { z: zMain, iq: Math.round(IQ.clamp(N.toIQ(zMain), 40, 160)), parts: parts, indexes: idx };
  }

  var W_INDEXES = [
    { name: 'Понимание речи (VCI)', short: 'VCI', ids: ['SI', 'VC'] },
    { name: 'Зрительно-пространственный (VSI)', short: 'VSI', ids: ['BD', 'VP'] },
    { name: 'Подвижный интеллект (FRI)', short: 'FRI', ids: ['MR', 'FW'] },
    { name: 'Рабочая память (WMI)', short: 'WMI', ids: ['DQ', 'RD'] },
    { name: 'Скорость обработки (PSI)', short: 'PSI', ids: ['CD', 'SS'] }
  ];
  reg({
    id: 'wais5-short', family: 'wechsler', title: 'WAIS-5 · короткая версия', sub: '7 субтестов → общий IQ (FSIQ)', ages: [16, 90], minutes: '40–50',
    weights: { Gc: 2, Gv: 1, Gf: 1, Gq: 1, Gwm: 1, Gs: 1 }, rel: 0.93, sd: 15, mainLabel: 'Общий IQ (FSIQ)',
    sections: [wBlock('wA'), wSim('wA'), wMR('wA'), wDQ('wA'), wCD('wA'), wVoc('wA'), wFW('wA')],
    fsiq: ['SI', 'VC', 'BD', 'MR', 'FW', 'DQ', 'CD'],
    indexes: [],
    score: function (raws, age) { return wechslerScore(this, raws, age, this.sections); }
  });
  reg({
    id: 'wais5-full', family: 'wechsler', title: 'WAIS-5 · полная версия', sub: '10 основных субтестов → FSIQ и пять индексов', ages: [16, 90], minutes: '60–75',
    weights: { Gc: 2, Gv: 1, Gf: 1, Gq: 1, Gwm: 1, Gs: 1 }, rel: 0.94, sd: 15, mainLabel: 'Общий IQ (FSIQ)',
    sections: [wBlock('wA'), wSim('wA'), wMR('wA'), wDQ('wA'), wCD('wA'), wVoc('wA'), wFW('wA'), wVP('wA'), wRD('wA'), wSS('wA')],
    fsiq: ['SI', 'VC', 'BD', 'MR', 'FW', 'DQ', 'CD'],
    indexes: W_INDEXES,
    score: function (raws, age) { return wechslerScore(this, raws, age, this.sections); }
  });
  reg({
    id: 'wisc5', family: 'wechsler', title: 'WISC-V · для детей 6–16 лет', sub: '7 субтестов → общий IQ (FSIQ)', ages: [6, 16], minutes: '45–60',
    weights: { Gc: 2, Gv: 1, Gf: 1, Gq: 1, Gwm: 1, Gs: 1 }, rel: 0.92, sd: 15, mainLabel: 'Общий IQ (FSIQ)',
    sections: [wBlock('wC'), wSim('wC'), wMR('wC'), wDS('wC'), wCD('wC', true), wVoc('wC'), wFW('wC')],
    fsiq: ['SI', 'VC', 'BD', 'MR', 'FW', 'DS', 'CD'],
    indexes: [],
    score: function (raws, age) { return wechslerScore(this, raws, age, this.sections); }
  });

  // ===================== РАВЕН =====================
  var C_TPL = ['size', 'count', 'size', 'fill', 'count', 'shapeSize', 'fill', 'countAdd', 'shapeSize', 'countAdd', 'arrowRot', 'nest'];
  var D_TPL = ['shapeDist', 'shapeDist', 'countShape', 'shapeDist', 'nest', 'countShape', 'nestDist2', 'lr', 'nestDist2', 'lr', 'triple', 'triple'];
  var E_TPL = ['linesOr', 'linesOr', 'linesXor', 'posXor', 'linesXor', 'linesAnd', 'posXor', 'linesAnd', 'nestComplex', 'countSub', 'xorPosShape', 'lr2'];
  function fixedSection(o) {
    o.kind = 'nav';
    o.ctl = function () { return N.ctl.fixed(o.n); };
    return o;
  }
  // параметры трудности: центр m и ширина w подобраны так, чтобы средний взрослый 20–34 лет решал «типичное» число заданий
  function fixedIrt(n, m, w, c, a) { return lin(n, m - w / 2, m + w / 2).map(function (b) { return { b: b, c: c, a: a || 1.3 }; }); }
  var SPM = fixedSection({ id: 'SPM', name: 'Серии A–E', domain: 'Gf', n: 60, timeLimit: null,
    instr: 'В каждом задании — узор или таблица фигур, в которой не хватает части. Найдите закономерность и выберите недостающую часть. Задания постепенно усложняются. Время не ограничено, но обычно хватает 20–45 минут. Можно возвращаться и менять ответы.',
    gen: function (i) {
      var rng = R('spm', 'S', i), set = Math.floor(i / 12), j = i % 12, it;
      if (set === 0) it = G.pattern(rng, [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6][j], { nOpt: 6 });
      else if (set === 1) it = G.matrix2(rng, [1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5][j], 6);
      else if (set === 2) it = G.matrix3(rng, 0, 8, { tpl: C_TPL[j] });
      else if (set === 3) it = G.matrix3(rng, 0, 8, { tpl: D_TPL[j] });
      else it = G.matrix3(rng, 0, 8, { tpl: E_TPL[j] });
      return tagged(it, 'ABCDE'[set] + (j + 1));
    },
    irtAll: function () {
      // серии A и B лёгкие для взрослых, C–E постепенно труднее (как в оригинальной структуре)
      var ranges = [[-3.9, -2.5], [-3.1, -1.7], [-2.1, -0.6], [-1.5, 0.3], [-0.5, 2.1]], out = [];
      ranges.forEach(function (r) { lin(12, r[0], r[1]).forEach(function (b) { out.push({ b: b, c: 0.15, a: 1.35 }); }); });
      return out;
    },
    practice: function () { return [G.pattern(R('spm', 'P', 0), 1, { nOpt: 6 })]; }
  });
  reg({ id: 'raven-spm', family: 'raven', title: 'Стандартные матрицы (SPM)', sub: '60 заданий, серии A–E, без лимита времени', ages: [8, 90], minutes: '20–45',
    weights: { Gf: 1 }, rel: 0.9, sd: 15, mainLabel: 'IQ (стандартные матрицы)',
    sections: [SPM],
    score: function (raws, age) {
      var z = zOf(this, SPM, raws.SPM, age);
      var sets = raws._items ? 'ABCDE'.split('').map(function (L, s) { var t = 0; for (var j = 0; j < 12; j++) t += raws._items.SPM[s * 12 + j] || 0; return { name: 'Серия ' + L, raw: t, max: 12 }; }) : [];
      return { z: z, iq: Math.round(IQ.clamp(N.toIQ(z), 45, 155)), parts: sets, rawTotal: raws.SPM, rawMax: 60 };
    }
  });
  var CPM_BG = ['#fff3c4', '#ffe2cf', '#dff1ff', '#e9f7dd'];
  var CPM = fixedSection({ id: 'CPM', name: 'Серии A, Ab, B', domain: 'Gf', n: 36, timeLimit: null,
    instr: 'Цветные картинки с пропущенным кусочком. Найдите, какой кусочек подходит. Время не ограничено (обычно 15–30 минут). Можно возвращаться.',
    gen: function (i) {
      var rng = R('cpm', 'C', i), set = Math.floor(i / 12), j = i % 12, it;
      if (set === 0) it = G.pattern(rng, [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4][j], { colored: true, nOpt: 6 });
      else if (set === 1) it = j < 8 ? G.pattern(rng, [2, 2, 3, 3, 4, 4, 5, 5][j], { colored: true, nOpt: 6 }) : G.matrix2(rng, 1, 6, { bg: CPM_BG[j % 4] });
      else it = G.matrix2(rng, [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5][j], 6, { bg: CPM_BG[j % 4] });
      return tagged(it, ['A', 'Ab', 'B'][set] + (j + 1));
    },
    irtAll: function () {
      var ranges = [[-4.6, -3.3], [-3.9, -2.4], [-3.2, -1.0]], out = [];
      ranges.forEach(function (r) { lin(12, r[0], r[1]).forEach(function (b) { out.push({ b: b, c: 0.15, a: 1.3 }); }); });
      return out;
    },
    practice: function () { return [G.pattern(R('cpm', 'P', 0), 1, { colored: true, nOpt: 6 })]; }
  });
  reg({ id: 'raven-cpm', family: 'raven', title: 'Цветные матрицы (CPM)', sub: '36 заданий для детей 5–11 лет и пожилых', ages: [5, 90], minutes: '15–30',
    weights: { Gf: 1 }, rel: 0.85, sd: 15, mainLabel: 'IQ (цветные матрицы)',
    sections: [CPM],
    score: function (raws, age) {
      var z = zOf(this, CPM, raws.CPM, age);
      var sets = raws._items ? ['A', 'Ab', 'B'].map(function (L, s) { var t = 0; for (var j = 0; j < 12; j++) t += raws._items.CPM[s * 12 + j] || 0; return { name: 'Серия ' + L, raw: t, max: 12 }; }) : [];
      return { z: z, iq: Math.round(IQ.clamp(N.toIQ(z), 45, 155)), parts: sets, rawTotal: raws.CPM, rawMax: 36 };
    }
  });
  var APM_I_TPL = ['shapeSize', 'countAdd', 'arrowRot', 'nest', 'countShape', 'linesOr', 'nestDist2', 'linesXor', 'lr', 'triple', 'posXor', 'linesAnd'];
  var APM1 = fixedSection({ id: 'APM1', name: 'Серия I (тренировочная)', domain: 'Gf', n: 12, timeLimit: null,
    instr: 'Серия I — 12 тренировочных заданий без ограничения времени, чтобы освоиться с форматом. Её результат показывается отдельно.',
    gen: function (i) { return tagged(G.matrix3(R('apm', 'I', i), 0, 8, { tpl: APM_I_TPL[i] }), 'I-' + (i + 1)); },
    irtAll: function () { return fixedIrt(12, -1.0, 3.6, 0.125, 1.3); },
    practice: function () { return [G.matrix3(R('apm', 'P', 0), 1, 8)]; }
  });
  var APM2 = fixedSection({ id: 'APM2', name: 'Серия II', domain: 'Gf', n: 36, timeLimit: 40 * 60,
    instr: 'Серия II — 36 трудных заданий, на всё 40 минут. Задания расположены по возрастанию трудности. Можно пропускать и возвращаться.',
    gen: function (i) { return tagged(G.matrix3(R('apm', 'II', i), Math.min(10, 4 + Math.floor(i * 7 / 36)), 8), 'II-' + (i + 1)); },
    irtAll: function () { return fixedIrt(36, 0.55, 5.4, 0.125, 1.3); }
  });
  reg({ id: 'raven-apm', family: 'raven', title: 'Продвинутые матрицы (APM)', sub: 'серия I (12) + серия II (36 заданий, 40 минут)', ages: [12, 90], minutes: '45–55',
    weights: { Gf: 1 }, rel: 0.86, sd: 15, mainLabel: 'IQ (продвинутые матрицы, серия II)',
    sections: [APM1, APM2],
    score: function (raws, age) {
      var z = zOf(this, APM2, raws.APM2, age);
      return { z: z, iq: Math.round(IQ.clamp(N.toIQ(z), 55, 160)), parts: [{ name: 'Серия I', raw: raws.APM1, max: 12 }, { name: 'Серия II', raw: raws.APM2, max: 36 }], rawTotal: raws.APM2, rawMax: 36 };
    }
  });
  var R2 = fixedSection({ id: 'R2', name: 'Короткая форма', domain: 'Gf', n: 24, timeLimit: null, fresh: true,
    instr: '24 задания, подобранных из банка по возрастанию трудности (как в цифровой форме Raven’s 2: у каждого прохождения свой набор). Время не ограничено.',
    gen: function (i, seed) {
      var rng = R('r2-' + seed, 'R', i);
      return tagged(i < 4 ? G.matrix2(rng, 1 + i, 6) : G.matrix3(rng, 2 + Math.floor((i - 4) * 9 / 20), 8), String(i + 1));
    },
    irtAll: function () { return fixedIrt(24, -0.45, 6.2, 0.14, 1.35); },
    practice: function () { return [G.matrix2(R('r2', 'P', 0), 1, 6)]; }
  });
  reg({ id: 'raven2-short', family: 'raven', title: 'Raven’s 2 · короткая форма', sub: '24 задания из банка, новый набор при каждом запуске', ages: [8, 90], minutes: '15–20',
    weights: { Gf: 1 }, rel: 0.82, sd: 15, mainLabel: 'IQ (Raven’s 2, короткая форма)',
    sections: [R2],
    score: function (raws, age) { var z = zOf(this, R2, raws.R2, age); return { z: z, iq: Math.round(IQ.clamp(N.toIQ(z), 50, 155)), parts: [], rawTotal: raws.R2, rawMax: 24 }; }
  });

  // ===================== КЕТТЕЛЛ =====================
  function cattellSections(scale, form) {
    var s2 = scale === 2, key = 'cfit' + scale + form;
    var ser = fixedSection({ id: 'C1', name: 'Серии', domain: 'Gf', n: s2 ? 12 : 13, timeLimit: 180,
      instr: 'В каждом ряду три рамки показывают, как меняется фигура. Выберите, какая фигура должна быть в пустой рамке. Время — 3 минуты.',
      gen: function (i) { return tagged(G.series(R(key, 'S', i), s2 ? 1 + Math.floor(i * 7 / 12) : 3 + Math.floor(i * 8 / 13), 5), String(i + 1)); },
      practice: function () { return [G.series(R(key, 'Sp', 0), 1, 5), G.series(R(key, 'Sp', 1), 2, 5)]; }
    });
    var cls = fixedSection({ id: 'C2', name: 'Классификации', domain: 'Gf', n: 14, timeLimit: 240,
      instr: s2 ? 'Из пяти фигур одна чем-то отличается от остальных четырёх. Найдите её. Время — 4 минуты.' : 'Из пяти фигур ДВЕ чем-то отличаются от остальных трёх. Найдите обе. Время — 4 минуты.',
      gen: function (i) { return tagged(G.classify(R(key, 'C', i), s2 ? 1 + Math.floor(i * 7 / 14) : 3 + Math.floor(i * 7 / 14), s2 ? 1 : 2), String(i + 1)); },
      practice: function () { return [G.classify(R(key, 'Cp', 0), 1, s2 ? 1 : 2), G.classify(R(key, 'Cp', 1), 2, s2 ? 1 : 2)]; }
    });
    var mat = fixedSection({ id: 'C3', name: 'Матрицы', domain: 'Gf', n: s2 ? 12 : 13, timeLimit: 180,
      instr: 'В таблице не хватает одной фигуры. Выберите, какая из пяти подходит. Время — 3 минуты.',
      gen: function (i) {
        var rng = R(key, 'M', i);
        if (s2) return tagged(i < 7 ? G.matrix2(rng, 1 + Math.floor(i * 5 / 7), 5) : G.matrix3(rng, 2 + (i - 7), 5), String(i + 1));
        return tagged(G.matrix3(rng, 3 + Math.floor(i * 8 / 13), 5), String(i + 1));
      },
      practice: function () { return [G.matrix2(R(key, 'Mp', 0), 1, 5)]; }
    });
    var top = fixedSection({ id: 'C4', name: 'Условия (топология)', domain: 'Gf', n: s2 ? 8 : 10, timeLimit: 150,
      instr: 'В образце слева точка стоит в определённом месте: внутри одних фигур и снаружи других. Выберите вариант, где точку можно поставить ТАК ЖЕ (внутри тех же фигур и снаружи остальных). Время — 2,5 минуты.',
      gen: function (i) { return tagged(G.topology(R(key, 'T', i), s2 ? 1 + Math.floor(i * 6 / 8) : 4 + Math.floor(i * 7 / 10), 5), String(i + 1)); },
      practice: function () { return [G.topology(R(key, 'Tp', 0), 1, 5)]; }
    });
    var secs = [ser, cls, mat, top];
    var total = secs.reduce(function (t, s) { return t + s.n; }, 0);
    // общий центр трудности по шкале: шкала 2 — средний взрослый решает около 30 из 46; шкала 3 — около 25 из 50
    var m = s2 ? -0.6 : 0.15, w = 5.6;
    var all = fixedIrt(total, m, w, s2 ? 0.18 : 0.12, 1.25), off = 0;
    secs.forEach(function (s) { var a = off; s.irtAll = function () { return all.slice(a, a + s.n); }; off += s.n; });
    return secs;
  }
  function cattellScore(ver, raws, age) {
    var total = 0; ver.sections.forEach(function (s) { total += raws[s.id] || 0; });
    var model = ver._model || (ver._model = { id: ver.id + '.total', items: ver.sections.reduce(function (a, s) { return a.concat(s.irtAll()); }, []), ctl: function () { return N.ctl.fixed(this.items.length); }, normN: 1600 });
    var z = N.zFor(model, total, N.mu(age, 'Gf'));
    return { z: z, iq: Math.round(IQ.clamp(N.toIQ(z, 24), 40, 180)), iq15: Math.round(IQ.clamp(N.toIQ(z), 55, 155)), parts: ver.sections.map(function (s) { return { name: s.name, raw: raws[s.id] || 0, max: s.n }; }), rawTotal: total, rawMax: model.items.length, totalModel: model };
  }
  [[2, 'A'], [2, 'B'], [3, 'A'], [3, 'B']].forEach(function (p) {
    reg({ id: 'cattell-' + p[0] + p[1].toLowerCase(), family: 'cattell', title: 'Шкала ' + p[0] + ', форма ' + p[1], sub: (p[0] === 2 ? '46 заданий; 8–14 лет и взрослые со средним уровнем' : '50 заданий; с 14 лет, взрослые с высоким уровнем') + ' · 12,5 минуты',
      ages: p[0] === 2 ? [8, 90] : [14, 90], minutes: '25–30', weights: { Gf: 1 }, rel: 0.85, sd: 24, mainLabel: 'IQ по шкале Кеттелла (σ = 24)',
      sections: cattellSections(p[0], p[1]),
      score: function (raws, age) { return cattellScore(this, raws, age); }
    });
  });

  // ===================== АЙЗЕНК =====================
  var EPLAN = ['num1', 'ana1', 'dom1', 'odd2', 'm2_2', 'let1', 'nf1', 'hom', 'num2', 'ser3', 'ana2', 'anag', 'dom3', 'num3', 'oddH', 'm3_3', 'let3', 'nf3', 'ana3', 'num4',
    'hom', 'ser5', 'dom5', 'oddH', 'm3_5', 'num5', 'let5', 'anaH', 'nf5', 'anag', 'num6', 'm3_6', 'syl', 'dom7', 'num7', 'oddH', 'let8', 'nf7', 'num8', 'm3_8'];
  function eysenckSection(v) {
    var key = 'eys' + v, counters = {};
    // для «банковых» заданий — у каждого варианта свои
    var plan = EPLAN.map(function (t) { counters[t] = (counters[t] || 0) + 1; return { t: t, k: counters[t] - 1 }; });
    function bankPick(bank, k, per) { return bank[((v - 1) * per + k) % bank.length]; }
    return fixedSection({ id: 'EYS', name: 'Вариант ' + v, domain: 'Gf', n: 40, timeLimit: 30 * 60,
      instr: '40 заданий, на всё — 30 минут. Встретятся числа, буквы, слова, домино и фигуры. Не задерживайтесь слишком долго на одном задании: можно пропустить и вернуться. Но и не сдавайтесь слишком быстро — большинство заданий решаются, если подумать.',
      gen: function (i) {
        var p = plan[i], rng = R(key, 'E', i), t = p.t, it;
        var lv = parseInt(t.replace(/\D/g, ''), 10) || 3;
        if (t.indexOf('num') === 0) it = G.numberSeries(rng, lv);
        else if (t === 'anaH') it = V.analogyHardItem(rng, bankPick(V.ANALOGY_HARD, p.k, 2));
        else if (t.indexOf('ana') === 0 && t !== 'anag') it = V.analogyItem(rng, lv + 1);
        else if (t.indexOf('dom') === 0) it = G.dominoSeq(rng, lv);
        else if (t === 'odd2') it = V.oddGenItem(rng, 4);
        else if (t === 'oddH') it = V.oddHardItem(rng, bankPick(V.ODD_HARD, p.k, 3));
        else if (t.indexOf('m2_') === 0) it = G.matrix2(rng, lv, 6);
        else if (t.indexOf('m3_') === 0) it = G.matrix3(rng, lv, 6);
        else if (t.indexOf('let') === 0) it = G.letterSeries(rng, lv);
        else if (t.indexOf('nf') === 0) it = G.numberFigure(rng, lv);
        else if (t === 'hom') it = V.homonymItem(rng, bankPick(V.HOMONYM, p.k, 2));
        else if (t.indexOf('ser') === 0) it = G.series(rng, lv, 6);
        else if (t === 'anag') it = V.anagramItem(rng, 5);
        else if (t === 'syl') it = V.syllogItem(rng, bankPick(V.SYLLOG, p.k, 1));
        return tagged(it, String(i + 1));
      },
      irtAll: function () { return EPLAN.map(function (t, i) { var b = -2.4 + 5.4 * i / 39; var open = /^(num|nf)/.test(t); return { b: b, c: open ? 0 : 0.19, a: 1.2 }; }); },
      practice: function () { return [G.numberSeries(R(key, 'P', 0), 1)]; }
    });
  }
  [1, 2, 3, 4].forEach(function (v) {
    var sec = eysenckSection(v);
    reg({ id: 'eysenck-' + v, family: 'eysenck', title: 'Вариант ' + v, sub: '40 заданий · 30 минут', ages: [16, 90], minutes: '30',
      weights: { Gf: 0.5, Gc: 0.25, Gq: 0.25 }, rel: 0.82, sd: 15, mainLabel: 'IQ (тест Айзенка)',
      sections: [sec],
      score: function (raws, age) {
        var m = modelOf(this, sec, age);
        var z = N.zFor(m, raws.EYS, N.muMix(age, this.weights));
        return { z: z, iq: Math.round(IQ.clamp(N.toIQ(z), 55, 160)), parts: [], rawTotal: raws.EYS, rawMax: 40 };
      }
    });
  });

  // ===================== СТЭНФОРД-БИНЕ =====================
  function levelB(L, j) { return -3.3 + 1.15 * L + 0.15 * j; }
  function levelSection(o) { // 6 уровней по 3 задания
    o.kind = 'linear'; o.n = 18;
    var levels = [0, 1, 2, 3, 4, 5].map(function (L) { return [L * 3, L * 3 + 1, L * 3 + 2]; });
    o.levels = levels;
    o.irtAll = function () { var a = []; for (var L = 0; L < 6; L++) for (var j = 0; j < 3; j++) a.push({ b: levelB(L, j), c: o.guess || 0.2, a: 1.4 }); return a; };
    o.ctl = function (state) {
      return N.ctl.levels(levels, function (ctx) {
        if (ctx.theta != null) return Math.round(IQ.clamp(ctx.theta + 3.0, 0, 5));
        return state && state.levels && state.levels[o.route] != null ? state.levels[o.route] : 3;
      });
    };
    return o;
  }
  function sbSections(form) {
    var nvfr = { id: 'NVFR', name: 'Серии и матрицы (стартовый, невербальный)', short: 'Невербальный подвижный интеллект', domain: 'Gf', factor: 'FR', verbal: false, kind: 'linear', n: 30,
      instr: 'Стартовый субтест. Найдите, какая фигура продолжает ряд или дополняет матрицу. Задания идут с вашего уровня; после нескольких ошибок подряд субтест закончится. По нему подбирается уровень сложности для остальных невербальных заданий.',
      gen: function (i) {
        var rng = R(form, 'NVFR', i);
        if (i < 12) return G.series(rng, 1 + Math.floor(i / 2), 5);
        if (i < 18) return G.matrix2(rng, 1 + (i - 12), 5);
        return G.matrix3(rng, 2 + Math.floor((i - 18) * 9 / 12), 5);
      },
      irtAll: function () { return irtList(lin(30, -4.4, 2.7), 0.2, 1.3); },
      start: function (age) { return age < 10 ? 0 : age < 16 ? 6 : 10; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 4); },
      practice: function () { return [G.series(R(form, 'NVFRp', 0), 1, 5)]; }
    };
    var vkn = { id: 'VKN', name: 'Словарь (стартовый, вербальный)', short: 'Вербальные знания', domain: 'Gc', factor: 'KN', verbal: true, kind: 'linear', n: 8 + V.VOCAB_S.length,
      instr: 'Стартовый субтест. Сначала покажите названный предмет, потом выберите самое точное определение слова. По нему подбирается уровень для остальных словесных заданий.',
      gen: function (i) { var rng = R(form, 'VKN', i); return i < 8 ? V.picVocabItem(rng, V.PICVOCAB[i]) : V.vocabItem(rng, V.VOCAB_S[i - 8]); },
      irtAll: function () {
        var a = lin(8, -5.4, -3.6).map(function (b) { return { b: b, c: 0.25, a: 1.3 }; });
        return a.concat(lin(V.VOCAB_S.length, -3.6, 2.9).map(function (b) { return { b: b, b2: b + 0.9, c: 0.35, a: 1.3, graded: true, pts: 2, perfect: 2 }; }));
      },
      start: function (age) { return age < 8 ? 0 : age < 13 ? 8 : 14; },
      ageKey: function (age) { return this.start(age); },
      ctl: function (st, age) { return N.ctl.wechsler(this.irtAll(), this.start(age), 4); },
      practice: function () { return [V.picVocabItem(R(form, 'VKNp', 0), ['стул', '🪑', ['🪑', '🛏️', '🚪', '🪟']])]; }
    };
    var nvkn = levelSection({ id: 'NVKN', name: 'Знания (картинки)', domain: 'Gc', factor: 'KN', verbal: false, route: 'NV', guess: 0.25,
      instr: 'Задания на житейские знания с картинками: что нужно для дела, что нарисовано неправильно, в каком порядке происходят события.',
      gen: function (i) { var L = Math.floor(i / 3), j = i % 3; var pool = V.NVK.filter(function (e) { return e.lvl === L + 1; }); return V.nvkItem(R(form, 'NVKN', i), pool[j % pool.length]); },
      practice: function () { return [V.nvkItem(R(form, 'NVKNp', 0), { kind: 'tool', q: '✉️', p: 'Куда это отнести?', opts: ['📮', '🗑️', '🛏️', '🚿'] })]; }
    });
    var nvqr = levelSection({ id: 'NVQR', name: 'Количества (картинки)', domain: 'Gq', factor: 'QR', verbal: false, route: 'NV', guess: 0,
      instr: 'Считайте предметы и решайте «задачи с картинками»: одинаковые картинки означают одинаковые числа.',
      gen: function (i) { return V.nvqItem(R(form, 'NVQR', i), Math.floor(i / 3) + 1); },
      practice: function () { return [V.nvqItem(R(form, 'NVQRp', 0), 1)]; }
    });
    var nvvs = levelSection({ id: 'NVVS', name: 'Сложи фигуру', domain: 'Gv', factor: 'VS', verbal: false, route: 'NV', guess: 0.1,
      instr: 'Выберите детали, из которых складывается фигура (детали можно поворачивать).',
      gen: function (i) { var L = Math.floor(i / 3); return G.puzzle(R(form, 'NVVS', i), [1, 2, 3, 5, 7, 9][L], { k: L < 3 ? 2 : 3, nOpt: L < 2 ? 4 : L < 4 ? 5 : 6, color: '#e0861a' }); },
      practice: function () { return [G.puzzle(R(form, 'NVVSp', 0), 1, { k: 2, nOpt: 4, color: '#e0861a' })]; }
    });
    var nvwm = levelSection({ id: 'NVWM', name: 'Кубики (память)', domain: 'Gwm', factor: 'WM', verbal: false, route: 'NV', guess: 0,
      instr: 'Кубики загораются по очереди. Нажмите их в том же порядке. С каждым уровнем последовательность длиннее.',
      gen: function (i) { var L = Math.floor(i / 3), rng = R(form, 'NVWM', i); return { type: 'corsi', seq: rng.sample(IQ.range(9), L + 2) }; },
      practice: function () { return [{ type: 'corsi', seq: [2, 6] }]; }
    });
    var vfr = levelSection({ id: 'VFR', name: 'Словесные рассуждения', domain: 'Gf', factor: 'FR', verbal: true, route: 'V', guess: 0.22,
      instr: 'Аналогии, нелепости и логические задачи. Выберите лучший ответ.',
      gen: function (i) {
        var L = Math.floor(i / 3), j = i % 3, rng = R(form, 'VFR', i);
        if (L === 0) return V.analogyItem(rng, 1);
        if (L === 1) return V.analogyItem(rng, 3);
        if (L === 2) return V.absurdItem(rng, V.ABSURD[j]);
        if (L === 3) return V.absurdItem(rng, V.ABSURD[3 + j]);
        if (L === 4) return j < 2 ? V.analogyHardItem(rng, V.ANALOGY_HARD[j]) : V.analogyItem(rng, 6);
        return j === 0 ? V.analogyHardItem(rng, V.ANALOGY_HARD[2 + (form === 'sbA' ? 0 : 1)]) : V.syllogItem(rng, V.SYLLOG[j + 1]);
      },
      practice: function () { return [V.analogyItem(R(form, 'VFRp', 0), 1)]; }
    });
    var vqr = levelSection({ id: 'VQR', name: 'Задачи в уме', domain: 'Gq', factor: 'QR', verbal: true, route: 'V', guess: 0,
      instr: 'Решите задачу в уме и наберите ответ. Бумагу и калькулятор не используйте.',
      gen: function (i) { return V.wordProblem(R(form, 'VQR', i), Math.floor(i / 3) + 1); },
      practice: function () { return [V.wordProblem(R(form, 'VQRp', 0), 1)]; }
    });
    var vvs = levelSection({ id: 'VVS', name: 'Положение и направление', domain: 'Gv', factor: 'VS', verbal: true, route: 'V', guess: 0.25,
      instr: 'Представьте расположение предметов и маршруты по сторонам света.',
      gen: function (i) { return V.directionItem(R(form, 'VVS', i), Math.floor(i / 3) + 1); },
      practice: function () { return [V.directionItem(R(form, 'VVSp', 0), 1)]; }
    });
    var vwm = levelSection({ id: 'VWM', name: 'Память на предложения', domain: 'Gwm', factor: 'WM', verbal: true, route: 'V', guess: 0,
      instr: 'Сначала запоминайте предложения точно, затем — последние слова в серии вопросов.',
      gen: function (i) {
        var L = Math.floor(i / 3), j = i % 3, rng = R(form, 'VWM', i);
        if (L < 2) {
          var s = V.SENTENCES[L * 3 + j], sh = V.shuffleMC(rng, [s[0], s[1][0], s[1][1]], 0);
          return { type: 'sentence', text: s[0], options: sh.options, answer: sh.answer };
        }
        var k = L; // 2..5 вопросов
        var qs = rng.sample(V.LASTWORD, k), words = qs.map(function (q) { return q[1]; });
        var foils = rng.sample(V.LASTWORD.filter(function (q) { return words.indexOf(q[1]) < 0; }), 3).map(function (q) { return q[1]; });
        return { type: 'lastword', qs: qs, bank: rng.shuffle(words.concat(foils)) };
      },
      practice: function () { return [{ type: 'lastword', qs: [V.LASTWORD[0], V.LASTWORD[1]], bank: ['хвост', 'небу', 'дороге', 'чашки'] }]; }
    });
    return { nvfr: nvfr, vkn: vkn, rest: [nvkn, nvqr, nvvs, nvwm, vfr, vqr, vvs, vwm] };
  }
  function sbScore(ver, raws, age) {
    var z = {}, parts = [];
    ver.sections.forEach(function (s) {
      if (raws[s.id] == null) return;
      z[s.id] = zOf(ver, s, raws[s.id], age);
      parts.push({ id: s.id, name: s.name, raw: raws[s.id], scaled: N.scaled(z[s.id]), z: z[s.id], domain: s.domain, verbal: s.verbal, factor: s.factor });
    });
    var nv = parts.filter(function (p) { return !p.verbal; }).map(function (p) { return p.z; });
    var vb = parts.filter(function (p) { return p.verbal; }).map(function (p) { return p.z; });
    if (ver.id === 'sb5-abiq') {
      var za = N.composite([z.NVFR, z.VKN], 0.55);
      return { z: za, iq: Math.round(IQ.clamp(N.toIQ(za), 45, 155)), parts: parts, indexes: [] };
    }
    var zf = N.composite(nv.concat(vb), 0.45);
    var idx = [
      { name: 'Невербальный IQ (NVIQ)', short: 'NVIQ', iq: Math.round(IQ.clamp(N.toIQ(N.composite(nv, 0.5)), 45, 155)) },
      { name: 'Вербальный IQ (VIQ)', short: 'VIQ', iq: Math.round(IQ.clamp(N.toIQ(N.composite(vb, 0.5)), 45, 155)) }
    ];
    [['FR', 'Подвижный интеллект'], ['KN', 'Знания'], ['QR', 'Количественное мышление'], ['VS', 'Пространственное мышление'], ['WM', 'Рабочая память']].forEach(function (f) {
      var zs = parts.filter(function (p) { return p.factor === f[0]; }).map(function (p) { return p.z; });
      if (zs.length === 2) idx.push({ name: f[1] + ' (' + f[0] + ')', short: f[0], iq: Math.round(IQ.clamp(N.toIQ(N.composite(zs, 0.5)), 45, 155)) });
    });
    return { z: zf, iq: Math.round(IQ.clamp(N.toIQ(zf), 40, 160)), parts: parts, indexes: idx };
  }
  (function () {
    var s = sbSections('sbA');
    reg({ id: 'sb5-abiq', family: 'binet', title: 'SB5 · краткая шкала (ABIQ)', sub: '2 стартовых субтеста → краткий IQ', ages: [6, 90], minutes: '15–20',
      weights: { Gf: 1, Gc: 1 }, rel: 0.88, sd: 15, mainLabel: 'Краткий IQ (ABIQ)',
      sections: [s.nvfr, s.vkn],
      score: function (raws, age) { return sbScore(this, raws, age); }
    });
    var s2 = sbSections('sbA');
    reg({ id: 'sb5-full', family: 'binet', title: 'SB5 · полная шкала', sub: '10 субтестов → NVIQ, VIQ, общий IQ и 5 факторов', ages: [6, 90], minutes: '50–75',
      weights: { Gf: 2, Gc: 2, Gq: 2, Gv: 2, Gwm: 2 }, rel: 0.93, sd: 15, mainLabel: 'Общий IQ (FSIQ)',
      sections: [s2.nvfr, s2.vkn].concat(s2.rest),
      score: function (raws, age) { return sbScore(this, raws, age); }
    });
  })();

  // Уровень для невербальных/вербальных субтестов по результату стартового
  TS.routeLevel = function (ver, sec, raw, age) {
    var m = modelOf(ver, sec, age);
    var th = N.thetaFor(m, raw);
    return Math.round(IQ.clamp(th + 3.0, 0, 5));
  };

  TS.FAMILY_ORDER = ['wechsler', 'raven', 'binet', 'cattell', 'eysenck'];
  TS.byFamily = function (f) { return TS.list.filter(function (v) { return v.family === f; }); };
})();
