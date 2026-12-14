/* IQ-тесты — экраны приложения: меню, описания, страны и возраст, прохождение теста, результаты */
(function () {
  'use strict';
  var IQ = window.IQ, h = IQ.h, TS = IQ.tests, DATA = IQ.data, N = IQ.norms, T = IQ.tasks;
  var root = document.getElementById('app');
  var run = null;

  var SV = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
  var ICON = {
    tests: SV('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.4 15h9.2"/>'),
    about: SV('<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5V21h16"/><path d="M8 7h8M8 11h6"/>'),
    world: SV('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    back: SV('<path d="M15 18l-6-6 6-6"/>'),
    close: SV('<path d="M6 6l12 12M18 6L6 18"/>'),
    speaker: SV('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
    grid: SV('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>')
  };

  // ---------- Общие элементы ----------
  function topbar(title, sub, backHash) {
    var bar = h('div', { class: 'topbar' });
    if (backHash) bar.appendChild(h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Назад', html: ICON.back, onclick: function () { go(backHash); } }));
    bar.appendChild(h('div', { class: 'grow' }, h('h1', null, title), sub ? h('div', { class: 'sub' }, sub) : null));
    return bar;
  }
  function tabbar(active) {
    var tb = h('nav', { class: 'tabbar' });
    var inner = h('div', { class: 'inner' });
    [['tests', 'IQ-тесты', '#/'], ['about', 'Описание', '#/about'], ['world', 'Страны и возраст', '#/world']].forEach(function (t) {
      inner.appendChild(h('button', { type: 'button', class: active === t[0] ? 'on' : '', onclick: function () { go(t[2]); } }, h('span', { html: ICON[t[0]] }), t[1]));
    });
    tb.appendChild(inner);
    return tb;
  }
  function toast(msg, ms) {
    var t = h('div', { class: 'toast' }, msg);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 2200);
  }
  function modal(title, text, buttons) {
    var bg = h('div', { class: 'modal-bg' });
    var m = h('div', { class: 'modal' }, h('h3', null, title), text ? h('p', { class: 'muted', style: { margin: '0 0 6px' } }, text) : null);
    var row = h('div', { class: 'btns' });
    buttons.forEach(function (b) {
      row.appendChild(h('button', { class: 'btn ' + (b.cls || ''), type: 'button', onclick: function () { close(); if (b.fn) b.fn(); } }, b.text));
    });
    m.appendChild(row); bg.appendChild(m);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg);
    function close() { if (bg.parentNode) bg.parentNode.removeChild(bg); }
    return close;
  }
  function famOf(id) { return DATA.FAMILIES[id]; }
  function chips(list) { return h('div', { class: 'chips' }, list.filter(Boolean).map(function (c) { return Array.isArray(c) ? h('span', { class: 'chip ' + c[1] }, c[0]) : h('span', { class: 'chip gray' }, c); })); }
  function ageText(v) { return v.ages[0] + '–' + v.ages[1] + ' лет'; }
  function speakBtn(text) {
    if (!IQ.speech.supported) return null;
    return h('button', { class: 'btn ghost small', type: 'button', onclick: function () { IQ.speech.say(text); } }, h('span', { html: ICON.speaker, style: { width: '18px', height: '18px', display: 'inline-flex' } }), 'Прослушать');
  }

  // ---------- Маршруты ----------
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function render() {
    var hash = location.hash || '#/';
    if (run) {
      if (hash !== run.hash) {
        var back = run.hash;
        history.replaceState(null, '', back);
        confirmAbort(function () { var to = hash; stopRun(); location.hash = to; render(); });
      }
      return;
    }
    var parts = hash.replace(/^#\/?/, '').split('/');
    root.className = '';
    root.innerHTML = '';
    window.scrollTo(0, 0);
    IQ.speech.stop();
    try {
      if (parts[0] === 'about') viewAbout();
      else if (parts[0] === 'world') viewWorld(parts[1] || 'countries');
      else if (parts[0] === 'test' && TS.byId[parts[1]]) viewPretest(TS.byId[parts[1]]);
      else if (parts[0] === 'result') viewResult(parts[1]);
      else if (parts[0] === 'history') viewHistory();
      else viewHome();
    } catch (e) {
      root.innerHTML = '';
      root.appendChild(topbar('Ошибка', null, '#/'));
      root.appendChild(h('div', { class: 'page' }, h('div', { class: 'card' }, 'Что-то пошло не так: ' + e.message)));
      if (window.console) console.error(e);
    }
  }
  window.addEventListener('hashchange', render);

  // ===================== Раздел 1: IQ-тесты =====================
  function viewHome() {
    root.appendChild(topbar('IQ-тесты', '5 самых известных тестов в оригинальном формате'));
    var page = h('div', { class: 'page' });
    page.appendChild(h('p', { class: 'lead' }, 'Выберите тест и версию. Устройство, порядок заданий, время и шкалы — как в оригиналах; сами задания составлены для этого приложения.'));
    var hist = IQ.store.get('history', []);
    if (hist.length) {
      var hc = h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', { class: 'grow' }, 'Мои результаты'), h('button', { class: 'btn ghost small', type: 'button', onclick: function () { go('#/history'); } }, 'Все')));
      hist.slice(0, 3).forEach(function (r) { hc.appendChild(histRow(r)); });
      page.appendChild(hc);
    }
    TS.FAMILY_ORDER.forEach(function (f) { page.appendChild(familyCard(f)); });
    page.appendChild(h('div', { class: 'note' }, h('b', null, 'Важно. '), 'Это неофициальная версия для самопроверки. Оригинальные задания этих тестов защищены авторским правом и хранятся в тайне, поэтому здесь задания свои, а IQ — оценка по модели, а не клинический результат. Названия тестов используются только чтобы обозначить формат; приложение не связано с их издателями.'));
    root.appendChild(page);
    root.appendChild(tabbar('tests'));
  }
  function familyCard(f) {
    var fam = famOf(f), vers = TS.byFamily(f);
    var card = h('div', { class: 'card fam' });
    card.appendChild(h('div', { class: 'head' },
      h('div', { class: 'logo', style: { background: fam.color } }, fam.logo),
      h('div', { class: 'grow' }, h('h2', null, fam.name), h('div', { class: 'small muted' }, fam.orig), h('div', { class: 'small', style: { marginTop: '4px' } }, fam.who))));
    var list = h('div', { class: 'vers' });
    vers.forEach(function (v) {
      list.appendChild(h('button', { class: 'ver', type: 'button', onclick: function () { go('#/test/' + v.id); } },
        h('div', { class: 'grow' }, h('div', { class: 't' }, v.title), h('div', { class: 'd' }, v.sub + ' · ' + v.minutes + ' мин · ' + ageText(v))),
        h('span', { class: 'go' }, '›')));
    });
    card.appendChild(list);
    return card;
  }
  function histRow(r) {
    return h('div', { class: 'hist-item', onclick: function () { go('#/result/' + r.id); } },
      h('div', { class: 'iqv' }, String(r.iq)),
      h('div', { class: 'grow' }, h('div', { style: { fontWeight: '650' } }, r.famName + ' · ' + r.title), h('div', { class: 'small muted' }, IQ.fmtDate(r.date) + ' · ' + r.desc)),
      h('span', { class: 'go', style: { color: 'var(--pri)', fontWeight: '700' } }, '›'));
  }
  function viewHistory() {
    root.appendChild(topbar('Мои результаты', 'Хранятся только на этом устройстве', '#/'));
    var page = h('div', { class: 'page' });
    var hist = IQ.store.get('history', []);
    var card = h('div', { class: 'card' });
    if (!hist.length) card.appendChild(h('p', { class: 'muted' }, 'Пока нет пройденных тестов.'));
    hist.forEach(function (r) { card.appendChild(histRow(r)); });
    page.appendChild(card);
    if (hist.length) page.appendChild(h('button', { class: 'btn danger block', type: 'button', onclick: function () {
      modal('Удалить все результаты?', 'Историю нельзя будет восстановить.', [{ text: 'Отмена', cls: 'sec' }, { text: 'Удалить', cls: 'danger', fn: function () { IQ.store.set('history', []); render(); } }]);
    } }, 'Очистить историю'));
    root.appendChild(page);
    root.appendChild(tabbar('tests'));
  }

  // ---------- Перед тестом ----------
  function viewPretest(v) {
    var fam = famOf(v.family);
    root.appendChild(topbar(fam.name, v.title, '#/'));
    var page = h('div', { class: 'page' });
    var card = h('div', { class: 'card' });
    card.appendChild(h('h2', null, v.title));
    card.appendChild(h('p', { class: 'muted', style: { marginTop: '2px' } }, v.sub));
    card.appendChild(chips([['⏱ ' + v.minutes + ' мин'], ['👤 ' + ageText(v)], v.sd === 24 ? ['σ = 24', 'warn'] : null].map(function (x) { return x; })));
    card.appendChild(h('h3', null, 'Разделы'));
    var tbl = h('table', { class: 't' });
    tbl.appendChild(h('tr', null, h('th', null, '#'), h('th', null, 'Раздел'), h('th', null, 'Время')));
    v.sections.forEach(function (s, i) {
      var tm = s.timeLimit ? (s.timeLimit % 60 ? IQ.num(s.timeLimit / 60, 1) : s.timeLimit / 60) + ' мин' : s.duration ? s.duration + ' с' : s.itemTime ? 'лимит на задание' : 'без лимита';
      tbl.appendChild(h('tr', null, h('td', null, String(i + 1)), h('td', null, s.name), h('td', null, tm)));
    });
    card.appendChild(tbl);
    page.appendChild(card);

    var set = h('div', { class: 'card' });
    var ageIn = h('input', { class: 'input', type: 'number', inputmode: 'numeric', min: '5', max: '99', value: String(IQ.store.get('age', '') || ''), placeholder: 'Например, 25' });
    var warn = h('div', { class: 'small', style: { color: 'var(--warn)', marginTop: '6px' } });
    function checkAge() {
      var a = parseInt(ageIn.value, 10);
      warn.textContent = (a && (a < v.ages[0] || a > v.ages[1])) ? 'Эта версия рассчитана на возраст ' + ageText(v) + '. Пройти можно, но оценка будет менее точной.' : '';
    }
    ageIn.addEventListener('input', checkAge); checkAge();
    set.appendChild(h('div', { class: 'field' }, h('label', null, 'Ваш возраст (полных лет) — IQ считается относительно ровесников'), ageIn, warn));
    if (IQ.speech.supported) {
      var vc = h('input', { type: 'checkbox' }); vc.checked = IQ.store.get('voice', true);
      vc.addEventListener('change', function () { IQ.store.set('voice', vc.checked); });
      set.appendChild(h('label', { class: 'toggle' }, h('span', null, 'Озвучивать цифры в заданиях на память'), vc));
    }
    page.appendChild(set);
    page.appendChild(h('div', { class: 'card' },
      h('h3', { style: { marginTop: 0 } }, 'Правила'),
      h('p', { class: 'small' }, '• Перед каждым разделом — инструкция и пример с подсказкой.'),
      h('p', { class: 'small' }, '• Таймеры работают как в оригинале и не ставятся на паузу. Закрывать страницу во время теста нельзя — прогресс пропадёт.'),
      h('p', { class: 'small' }, '• Не пользуйтесь бумагой, калькулятором и подсказками. Лучше всего — тихое место и 100% внимания.'),
      h('p', { class: 'small' }, '• ' + famOf(v.family).timing)));
    page.appendChild(h('button', { class: 'btn block', type: 'button', onclick: function () {
      var a = parseInt(ageIn.value, 10);
      if (!a || a < 4 || a > 110) { toast('Укажите возраст'); ageIn.focus(); return; }
      IQ.store.set('age', a);
      if (IQ.store.get('voice', true)) IQ.speech.unlock();
      startRun(v, a);
    } }, 'Начать тест'));
    root.appendChild(page);
    root.appendChild(tabbar('tests'));
  }

  // ===================== Прохождение теста =====================
  function startRun(v, age) {
    run = { ver: v, age: age, seed: IQ.freshSeed(), secIdx: 0, raws: {}, items: {}, levels: {}, t0: Date.now(), hash: location.hash, cleanup: null, timer: null };
    root.className = 'running';
    sectionIntro();
  }
  function stopRun() {
    if (!run) return;
    if (run.cleanup) { try { run.cleanup(); } catch (e) { /* ignore */ } }
    if (run.timer) clearInterval(run.timer);
    if (run.itemTimer) clearInterval(run.itemTimer);
    IQ.speech.stop();
    run = null;
  }
  function confirmAbort(onYes) {
    modal('Прервать тест?', 'Результат не сохранится.', [{ text: 'Продолжить тест', cls: 'sec' }, { text: 'Прервать', cls: 'danger', fn: onYes }]);
  }
  function runnerShell(secName, opts) {
    opts = opts || {};
    root.innerHTML = '';
    window.scrollTo(0, 0);
    var shell = h('div', { class: 'runner' });
    var timer = h('div', { class: 'timer free' }, '');
    if (!opts.timer) timer.style.visibility = 'hidden';
    var prog = h('div', { class: 'progress' }, h('i', { style: { width: '0%' } }));
    var head = h('div', { class: 'rhead' },
      h('div', { class: 'l1' },
        h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Прервать', html: ICON.close, onclick: function () { confirmAbort(function () { stopRun(); go('#/'); render(); }); } }),
        h('div', { class: 'grow' }, h('div', { class: 'name' }, run.ver.title), h('div', { class: 'secname' }, secName)),
        timer),
      prog);
    var body = h('div', { class: 'rbody' });
    var foot = h('div', { class: 'rfoot' });
    shell.appendChild(head); shell.appendChild(body); shell.appendChild(foot);
    root.appendChild(shell);
    return { body: body, foot: foot, timer: timer, prog: prog.firstChild, secEl: head.querySelector('.secname') };
  }
  function secLabel() { var v = run.ver; return 'Раздел ' + (run.secIdx + 1) + ' из ' + v.sections.length + ' · ' + v.sections[run.secIdx].name; }
  function timeInfo(s) {
    if (s.timeLimit) return 'Время на раздел: ' + (s.timeLimit % 60 ? IQ.num(s.timeLimit / 60, 1) : s.timeLimit / 60) + ' мин. Когда время выйдет, раздел завершится автоматически.';
    if (s.duration) return 'Время: ' + s.duration + ' секунд.';
    if (s.itemTime) return 'На каждое задание есть лимит времени (он показан вверху).';
    return 'Время не ограничено.';
  }
  function sectionIntro() {
    var s = run.ver.sections[run.secIdx];
    var ui = runnerShell(secLabel());
    ui.prog.style.width = Math.round(run.secIdx / run.ver.sections.length * 100) + '%';
    ui.body.appendChild(h('div', { class: 'card' },
      h('div', { class: 'qnum' }, 'Раздел ' + (run.secIdx + 1) + ' из ' + run.ver.sections.length),
      h('h2', { style: { margin: '4px 0 8px' } }, s.name),
      h('p', null, s.instr),
      h('p', { class: 'small muted' }, timeInfo(s)),
      speakBtn(s.name + '. ' + s.instr + ' ' + timeInfo(s))));
    var hasPractice = !!s.practice;
    ui.body.appendChild(h('button', { class: 'btn block', type: 'button', onclick: function () { IQ.speech.stop(); if (hasPractice) runPractice(s); else runSection(s); } }, hasPractice ? 'Посмотреть пример' : 'Начать'));
    if (hasPractice) ui.body.appendChild(h('button', { class: 'btn ghost block', type: 'button', onclick: function () { IQ.speech.stop(); runSection(s); } }, 'Пропустить пример и начать'));
  }
  function runPractice(s) {
    var items;
    try { items = s.practice(new IQ.RNG(run.seed + ':p')); } catch (e) { items = []; }
    var k = 0;
    (function next() {
      if (run.cleanup) { run.cleanup(); run.cleanup = null; }
      if (k >= items.length) {
        var ui2 = runnerShell(secLabel());
        ui2.body.appendChild(h('div', { class: 'card center' }, h('h2', null, 'Пример пройден'), h('p', { class: 'muted' }, 'Теперь основное задание. ' + timeInfo(s))));
        ui2.body.appendChild(h('button', { class: 'btn block', type: 'button', onclick: function () { runSection(s); } }, 'Начать'));
        return;
      }
      var ui = runnerShell(secLabel());
      ui.body.appendChild(h('div', null, h('span', { class: 'practice-badge' }, 'Пример ' + (k + 1) + (items.length > 1 ? ' из ' + items.length : '') + ' · не засчитывается')));
      var host = h('div', { class: 'rbody', style: { padding: 0 } });
      ui.body.appendChild(host);
      var it = items[k++];
      var api = { practice: true, onAnswer: function () { next(); } };
      run.cleanup = T.render(it, host, api);
      if (it.type === 'coding' || it.type === 'symsearch') { /* без таймера */ }
    })();
  }
  function genItem(s, i) {
    for (var t = 0; t < 4; t++) {
      try { return s.gen(i, t === 0 ? run.seed : run.seed + t); } catch (e) { if (window.console) console.warn('gen', s.id, i, e); }
    }
    return IQ.gen.matrix2(new IQ.RNG('fallback' + i), 1, 6);
  }
  function startClock(ui, opts) { // opts: {limit (с), onEnd}
    if (run.timer) clearInterval(run.timer);
    var t0 = Date.now(), end = opts.limit ? t0 + opts.limit * 1000 : null;
    ui.timer.style.visibility = 'visible';
    function tick() {
      if (!run) return;
      if (end) {
        var left = Math.max(0, (end - Date.now()) / 1000);
        ui.timer.textContent = IQ.fmtTime(Math.ceil(left));
        ui.timer.className = 'timer' + (left <= 30 ? ' low' : '');
        if (opts.bar) opts.bar.style.width = (left / opts.limit * 100) + '%';
        if (left <= 0) { clearInterval(run.timer); run.timer = null; opts.onEnd(); }
      } else {
        ui.timer.textContent = IQ.fmtTime((Date.now() - t0) / 1000);
        ui.timer.className = 'timer free';
      }
    }
    tick();
    run.timer = setInterval(tick, 250);
  }

  // Раздел с фиксированным набором заданий и свободной навигацией (Равен, Кеттелл, Айзенк)
  function runNav(s) {
    var S = { items: [], ans: [], scores: new Array(s.n).fill(0), cur: 0, finished: false };
    var ui = runnerShell(secLabel(), { timer: true });
    var host = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    ui.body.appendChild(host);
    var back = h('button', { class: 'btn ghost', type: 'button', onclick: function () { if (S.cur > 0) show(S.cur - 1); } }, '‹ Назад');
    var ov = h('button', { class: 'btn sec', type: 'button', 'aria-label': 'Обзор заданий', onclick: overview }, h('span', { html: ICON.grid, style: { width: '18px', height: '18px', display: 'inline-flex' } }));
    var fwd = h('button', { class: 'btn', type: 'button', onclick: function () { advance(); } }, 'Далее ›');
    ui.foot.appendChild(back); ui.foot.appendChild(ov); ui.foot.appendChild(fwd);
    function answered() { var c = 0; for (var i = 0; i < s.n; i++) if (S.ans[i] != null && !(Array.isArray(S.ans[i]) && S.ans[i].length === 0)) c++; return c; }
    function updProg() { ui.prog.style.width = Math.round(answered() / s.n * 100) + '%'; }
    function show(i) {
      if (S.finished) return;
      if (run.cleanup) { run.cleanup(); run.cleanup = null; }
      S.cur = i;
      host.innerHTML = '';
      window.scrollTo(0, 0);
      var it = S.items[i] || (S.items[i] = genItem(s, i));
      if (window.__IQ_TEST) window.__IQ_TEST.item = it;
      host.appendChild(h('div', { class: 'qnum' }, 'Задание ' + (i + 1) + ' из ' + s.n + (it.label && it.label !== String(i + 1) ? ' · ' + it.label : '')));
      var box = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
      host.appendChild(box);
      run.cleanup = T.render(it, box, {
        prev: S.ans[i],
        onChange: function (sel, sc) { S.ans[i] = sel; S.scores[i] = sc; updProg(); },
        onAnswer: function (sc, sel) { S.ans[i] = sel; S.scores[i] = sc; updProg(); advance(); }
      });
      back.disabled = i === 0;
      fwd.textContent = i === s.n - 1 ? 'Завершить' : 'Далее ›';
    }
    function advance() {
      if (S.finished) return;
      if (S.cur < s.n - 1) { show(S.cur + 1); return; }
      var miss = s.n - answered();
      if (miss > 0) modal('Завершить раздел?', 'Без ответа: ' + miss + ' ' + IQ.plural(miss, 'задание', 'задания', 'заданий') + '. Пропущенные считаются неверными.', [{ text: 'Вернуться', cls: 'sec', fn: overview }, { text: 'Завершить', fn: finish }]);
      else finish();
    }
    function overview() {
      var bg = h('div', { class: 'modal-bg' });
      var grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px', maxHeight: '55vh', overflow: 'auto' } });
      for (var i = 0; i < s.n; i++) {
        (function (k) {
          var done = S.ans[k] != null && !(Array.isArray(S.ans[k]) && !S.ans[k].length);
          grid.appendChild(h('button', { class: 'btn small ' + (done ? '' : 'ghost'), type: 'button', style: k === S.cur ? { outline: '3px solid var(--acc)' } : null, onclick: function () { close(); show(k); } }, String(k + 1)));
        })(i);
      }
      var m = h('div', { class: 'modal' }, h('h3', null, 'Обзор заданий'), h('p', { class: 'small muted' }, 'Синие — с ответом, белые — без ответа. Нажмите, чтобы перейти.'), grid,
        h('div', { class: 'btns' }, h('button', { class: 'btn sec', type: 'button', onclick: function () { close(); } }, 'Закрыть'), h('button', { class: 'btn', type: 'button', onclick: function () { close(); finish(); } }, 'Завершить раздел')));
      bg.appendChild(m);
      bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
      document.body.appendChild(bg);
      function close() { if (bg.parentNode) bg.parentNode.removeChild(bg); }
    }
    function finish() {
      if (S.finished) return;
      S.finished = true;
      if (run.cleanup) { run.cleanup(); run.cleanup = null; }
      var raw = IQ.sum(S.scores);
      run.items[s.id] = S.scores.slice();
      endSection(s, raw);
    }
    startClock(ui, { limit: s.timeLimit || null, onEnd: function () { toast('Время раздела вышло'); finish(); } });
    show(0);
  }

  // Раздел с правилами порядка (Векслер, Стэнфорд-Бине)
  function runLinear(s) {
    var ctl = s.ctl(run, run.age), ctx = {}, count = 0, finished = false;
    var ui = runnerShell(secLabel(), { timer: true });
    ui.prog.style.width = Math.round(run.secIdx / run.ver.sections.length * 100) + '%';
    var host = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    ui.body.appendChild(host);
    var hint = h('div', { class: 'small', style: { color: 'var(--warn)', textAlign: 'center' } });
    ui.foot.appendChild(hint);
    var first = ctl.init(ctx);
    function show(i) {
      if (finished) return;
      if (run.cleanup) { run.cleanup(); run.cleanup = null; }
      count++;
      host.innerHTML = ''; hint.textContent = '';
      window.scrollTo(0, 0);
      var it = genItem(s, i), answeredOnce = false, pending = null;
      if (window.__IQ_TEST) window.__IQ_TEST.item = it;
      host.appendChild(h('div', { class: 'qnum' }, 'Задание ' + count + (it.partName ? ' · ' + it.partName : '')));
      var box = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
      host.appendChild(box);
      function done(sc) { if (answeredOnce) return; answeredOnce = true; if (run.itemTimer) { clearInterval(run.itemTimer); run.itemTimer = null; } next(i, sc); }
      run.cleanup = T.render(it, box, { onAnswer: function (sc) { done(sc); }, onChange: function (sel, sc) { pending = { sel: sel, sc: sc }; } });
      var lim = s.itemTime ? s.itemTime(i) : null;
      if (run.itemTimer) clearInterval(run.itemTimer);
      if (lim) {
        var end = Date.now() + lim * 1000;
        ui.timer.style.visibility = 'visible';
        var tk = function () {
          var left = Math.max(0, (end - Date.now()) / 1000);
          ui.timer.textContent = IQ.fmtTime(Math.ceil(left));
          ui.timer.className = 'timer' + (left <= 10 ? ' low' : '');
          if (left <= 0) {
            clearInterval(run.itemTimer); run.itemTimer = null;
            var sc = 0;
            if (pending && it.multi && Array.isArray(pending.sel) && pending.sel.length === it.multi) sc = pending.sc;
            toast('Время на задание вышло', 1200);
            done(sc);
          }
        };
        tk(); run.itemTimer = setInterval(tk, 250);
      } else {
        var t0 = Date.now();
        ui.timer.className = 'timer free';
        var tk2 = function () {
          var sec = (Date.now() - t0) / 1000;
          ui.timer.textContent = IQ.fmtTime(sec);
          if (s.softTime && sec > s.softTime) hint.textContent = 'Постарайтесь ответить — выберите самый вероятный вариант.';
        };
        tk2(); run.itemTimer = setInterval(tk2, 500);
      }
    }
    function next(i, sc) {
      var nx = ctl.next(ctx, i, sc);
      if (nx == null) finish(); else show(nx);
    }
    function finish() {
      if (finished) return;
      finished = true;
      if (run.cleanup) { run.cleanup(); run.cleanup = null; }
      if (run.itemTimer) { clearInterval(run.itemTimer); run.itemTimer = null; }
      endSection(s, ctl.raw(ctx));
    }
    show(first);
  }

  // Задание на скорость (120 секунд)
  function runSpeed(s) {
    var ui = runnerShell(secLabel(), { timer: true });
    var host = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    ui.body.appendChild(host);
    var item = s.genSpeed(), finished = false;
    if (window.__IQ_TEST) window.__IQ_TEST.item = item;
    var api = { onAnswer: function (raw) { if (finished) return; finished = true; if (run.timer) { clearInterval(run.timer); run.timer = null; } if (run.cleanup) { run.cleanup(); run.cleanup = null; } endSection(s, raw); } };
    run.cleanup = T.render(item, host, api);
    startClock(ui, { limit: s.duration, bar: ui.prog, onEnd: function () { if (api.onTimeUp) api.onTimeUp(); } });
  }
  function runSection(s) {
    if (run.cleanup) { run.cleanup(); run.cleanup = null; }
    if (s.kind === 'speed') runSpeed(s);
    else if (s.kind === 'nav') runNav(s);
    else runLinear(s);
  }
  function endSection(s, raw) {
    if (run.timer) { clearInterval(run.timer); run.timer = null; }
    run.raws[s.id] = raw;
    if (run.ver.family === 'binet') {
      if (s.id === 'NVFR') run.levels.NV = TS.routeLevel(run.ver, s, raw, run.age);
      if (s.id === 'VKN') run.levels.V = TS.routeLevel(run.ver, s, raw, run.age);
    }
    run.secIdx++;
    if (run.secIdx >= run.ver.sections.length) { finishTest(); return; }
    var nextS = run.ver.sections[run.secIdx];
    var ui = runnerShell(secLabel());
    ui.prog.style.width = Math.round(run.secIdx / run.ver.sections.length * 100) + '%';
    ui.body.appendChild(h('div', { class: 'card center' }, h('div', { style: { fontSize: '40px' } }, '✓'), h('h2', null, 'Раздел «' + s.name + '» завершён'), h('p', { class: 'muted' }, 'Следующий: «' + nextS.name + '». Можно перевести дух.')));
    ui.body.appendChild(h('button', { class: 'btn block', type: 'button', onclick: sectionIntro }, 'Дальше'));
  }
  function finishTest() {
    var ui = runnerShell('Подсчёт результата');
    ui.prog.style.width = '100%';
    ui.body.appendChild(h('div', { class: 'card center' }, h('h2', null, 'Тест завершён'), h('p', { class: 'muted' }, 'Считаю результат и сравниваю с ровесниками…')));
    setTimeout(function () {
      var res;
      try { res = buildResult(run); }
      catch (e) { if (window.console) console.error(e); toast('Ошибка подсчёта: ' + e.message, 4000); stopRun(); go('#/'); return; }
      var hist = IQ.store.get('history', []);
      hist.unshift(res);
      IQ.store.set('history', hist.slice(0, 60));
      stopRun();
      location.hash = '#/result/' + res.id;
      render();
    }, 60);
  }
  var PROFILE_AGES = [6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90];
  function buildResult(r) {
    var v = r.ver, age = r.age;
    var raws = {}; for (var k in r.raws) raws[k] = r.raws[k];
    raws._items = r.items;
    var sc = v.score(raws, age);
    var sd = v.sd || 15, z = sc.z;
    var iq15 = sc.iq15 != null ? sc.iq15 : Math.round(IQ.clamp(100 + 15 * z, 40, 160));
    var prof = PROFILE_AGES.map(function (a) { var s2 = v.score(raws, a); return [a, s2.iq15 != null ? s2.iq15 : Math.round(IQ.clamp(100 + 15 * s2.z, 40, 160))]; });
    var parts = (sc.parts || []).map(function (p) { return { name: p.name, raw: p.raw, max: p.max, scaled: p.scaled }; });
    return {
      id: Date.now().toString(36), testId: v.id, family: v.family, famName: famOf(v.family).name, title: v.title,
      date: Date.now(), age: age, iq: sc.iq, iq15: iq15, sd: sd, z: z, pct: IQ.phi(z), ci: N.ci(sc.iq, v.rel, sd),
      desc: N.describe(iq15), mainLabel: v.mainLabel, parts: parts, indexes: sc.indexes || [],
      rawTotal: sc.rawTotal, rawMax: sc.rawMax, ageProfile: prof, dur: Math.round((Date.now() - r.t0) / 1000)
    };
  }

  // ===================== Результаты =====================
  function findResult(id) { var hist = IQ.store.get('history', []); for (var i = 0; i < hist.length; i++) if (hist[i].id === id) return hist[i]; return null; }
  function viewResult(id) {
    var r = findResult(id);
    if (!r) { root.appendChild(topbar('Результат', null, '#/')); root.appendChild(h('div', { class: 'page' }, h('div', { class: 'card' }, 'Результат не найден.'))); root.appendChild(tabbar('tests')); return; }
    root.appendChild(topbar('Результат', r.famName + ' · ' + r.title, '#/'));
    var page = h('div', { class: 'page' });
    var pctPeers = Math.round(IQ.clamp(r.pct * 100, 0.1, 99.9));
    var hero = h('div', { class: 'card hero' },
      h('div', { class: 'label' }, r.mainLabel),
      h('div', { class: 'iq' }, String(r.iq)),
      h('div', { class: 'desc' }, r.desc),
      h('div', { class: 'ci' }, 'Вероятный диапазон (90%): ' + r.ci[0] + '–' + r.ci[1]),
      r.sd === 24 ? h('div', { class: 'ci' }, 'По шкале Векслера (σ = 15) это ' + r.iq15 + '. У Кеттелла σ = 24, поэтому числа выше: 148 у Кеттелла = 130 у Векслера.') : null,
      h('p', { style: { marginTop: '10px', fontWeight: '600' } }, 'Выше, чем у ' + (pctPeers >= 99.5 ? '99,5' : IQ.num(pctPeers)) + '% людей вашего возраста (' + r.age + ' ' + IQ.plural(r.age, 'год', 'года', 'лет') + ').'));
    page.appendChild(hero);

    // Детали
    var det = h('div', { class: 'card' }, h('h2', null, 'Подробности'));
    var kv = h('div', { class: 'kv' });
    function row(k, v2) { kv.appendChild(h('div', null, k)); kv.appendChild(h('div', { class: 'v' }, v2)); }
    if (r.rawTotal != null) row('Решено (сырой балл)', r.rawTotal + (r.rawMax ? ' из ' + r.rawMax : ''));
    row('Процентиль среди ровесников', IQ.num(pctPeers));
    row('Время прохождения', IQ.fmtTime(r.dur));
    row('Дата', IQ.fmtDate(r.date));
    det.appendChild(kv);
    if (r.indexes && r.indexes.length) {
      det.appendChild(h('h3', null, 'Индексы'));
      det.appendChild(barList(r.indexes.map(function (x) { return [x.name, x.iq, 40, 160, 100]; })));
    }
    if (r.parts && r.parts.length) {
      var hasScaled = r.parts.some(function (p) { return p.scaled != null; });
      det.appendChild(h('h3', null, hasScaled ? 'Субтесты (шкальные баллы 1–19, среднее 10)' : 'По разделам'));
      if (hasScaled) det.appendChild(barList(r.parts.map(function (p) { return [p.name + ' · ' + p.raw, p.scaled, 1, 19, 10]; })));
      else {
        var t = h('table', { class: 't' });
        r.parts.forEach(function (p) { t.appendChild(h('tr', null, h('td', null, p.name), h('td', { class: 'n' }, p.raw + (p.max ? ' / ' + p.max : '')))); });
        det.appendChild(t);
      }
    }
    page.appendChild(det);

    page.appendChild(ageCard(r));
    page.appendChild(countryCard(r));

    page.appendChild(h('div', { class: 'note' }, 'Это оценка по модели, а не официальный результат: задания составлены для приложения, а нормы рассчитаны моделированием, а не на выборке людей. Для диагностики нужен очный тест у психолога.'));
    page.appendChild(h('div', { class: 'btns' },
      h('button', { class: 'btn', type: 'button', onclick: function () { share(r); } }, 'Поделиться'),
      h('button', { class: 'btn sec', type: 'button', onclick: function () { go('#/'); } }, 'Другой тест')));
    page.appendChild(h('div', { class: 'btns' },
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { go('#/test/' + r.testId); } }, 'Пройти ещё раз'),
      h('button', { class: 'btn danger', type: 'button', onclick: function () {
        modal('Удалить этот результат?', null, [{ text: 'Отмена', cls: 'sec' }, { text: 'Удалить', cls: 'danger', fn: function () { IQ.store.set('history', IQ.store.get('history', []).filter(function (x) { return x.id !== r.id; })); go('#/'); } }]);
      } }, 'Удалить')));
    root.appendChild(page);
    root.appendChild(tabbar('tests'));
  }
  function barList(rows) { // [label, value, min, max, mid]
    var wrap = h('div', { class: 'bars' });
    rows.forEach(function (r) {
      var p = IQ.clamp((r[1] - r[2]) / (r[3] - r[2]), 0, 1) * 100, mid = (r[4] - r[2]) / (r[3] - r[2]) * 100;
      wrap.appendChild(h('div', { class: 'bar' }, h('div', { class: 'small' }, r[0]), h('div', { class: 'track' }, h('i', { style: { width: p + '%' } }), h('b', { style: { left: mid + '%' } })), h('div', { class: 'n' }, String(r[1]))));
    });
    wrap.querySelectorAll('.bar').forEach(function (b) { b.style.gridTemplateColumns = '1fr 110px 36px'; });
    return wrap;
  }
  function rangesText(ages, ok) {
    var out = [], st = null;
    for (var i = 0; i < ages.length; i++) {
      if (ok[i] && st == null) st = i;
      if ((!ok[i] || i === ages.length - 1) && st != null) {
        var en = ok[i] ? i : i - 1;
        out.push(st === en ? String(ages[st]) : ages[st] + '–' + (en === ages.length - 1 ? ages[en] + '+' : ages[en]));
        st = null;
      }
    }
    return out;
  }
  function ageCard(r) {
    var card = h('div', { class: 'card' }, h('h2', null, 'Место по возрасту'));
    var place = Math.max(1, Math.min(100, Math.round(100 - r.pct * 100) + (r.pct >= 0.995 ? 0 : 1)));
    card.appendChild(h('p', null, 'Если собрать 100 человек вашего возраста и выстроить по результату, вы были бы примерно на ', h('b', null, place + '-м месте'), '.'));
    var prof = r.ageProfile || [];
    if (prof.length) {
      var ages = prof.map(function (p) { return p[0]; });
      var rtUp = rangesText(ages, prof.map(function (p) { return p[1] >= 102; }));
      var rtEq = rangesText(ages, prof.map(function (p) { return p[1] > 98 && p[1] < 102; }));
      if (rtUp.length) card.appendChild(h('p', null, 'Ваш «абсолютный» уровень (без поправки на возраст) выше среднего у людей в возрасте: ', h('b', null, rtUp.join(', ') + ' лет'), '.'));
      if (rtEq.length) card.appendChild(h('p', null, 'Примерно на уровне среднего — для возраста: ', h('b', null, rtEq.join(', ') + ' лет'), '.'));
      if (!rtUp.length && !rtEq.length) card.appendChild(h('p', null, 'Ваш «абсолютный» уровень пока ниже среднего для всех возрастов в модели — у детей и подростков это нормально: способности ещё растут.'));
      card.appendChild(h('div', { html: lineChart([{ pts: prof, color: 'var(--pri)' }], { ymin: 40, ymax: 160, hline: 100, marker: [r.age, r.iq15], ylabel: 'IQ при том же результате' }) }));
      card.appendChild(h('p', { class: 'small muted' }, 'По горизонтали — возраст. Линия показывает, какой IQ дал бы этот же результат человеку другого возраста. Ниже всего она там, где способности на пике (примерно 20–35 лет): к ним самые строгие требования.'));
      var t = h('table', { class: 't' });
      t.appendChild(h('tr', null, h('th', null, 'Если бы вам было'), h('th', null, 'IQ')));
      prof.filter(function (p) { return [10, 16, 20, 30, 40, 50, 60, 70, 80].indexOf(p[0]) >= 0; }).forEach(function (p) { t.appendChild(h('tr', null, h('td', null, p[0] + ' лет'), h('td', { class: 'n' }, String(p[1])))); });
      card.appendChild(h('details', null, h('summary', null, 'Тот же результат в другом возрасте'), t));
    }
    return card;
  }
  function countryCard(r) {
    var card = h('div', { class: 'card' }, h('h2', null, 'Сравнение со странами'));
    var you = r.iq15, list = DATA.COUNTRIES.slice().sort(function (a, b) { return b.iq - a.iq; });
    var beaten = list.filter(function (c) { return c.iq < you; });
    var above = list.filter(function (c) { return c.iq >= you; });
    card.appendChild(h('p', null, 'Ваш IQ ', h('b', null, String(you)), (r.sd === 24 ? ' (по шкале σ = 15)' : '') + ' выше среднего значения ', h('b', null, beaten.length + ' из ' + list.length), ' стран и территорий рейтинга.'));
    card.appendChild(h('p', null, 'Среднее по миру в этом рейтинге — ', h('b', null, '100'), you >= 100 ? '; вы выше на ' + (you - 100) + '.' : '; до него не хватает ' + (100 - you) + '.'));
    var myCode = IQ.store.get('country', 'UZ'), my = DATA.countryByCode(myCode);
    if (my) card.appendChild(h('p', null, 'Ваша страна — ' + DATA.flag(my.code) + ' ' + my.name + ': ' + IQ.num(my.iq, 1) + '. ', h('b', null, you > my.iq ? 'Вы выше на ' + IQ.num(you - my.iq, 1) : you < my.iq ? 'Ниже на ' + IQ.num(my.iq - you, 1) : 'Ровно на уровне'), '.'));
    if (above.length && beaten.length) {
      var up = above.slice(-2), down = beaten.slice(0, 2);
      var fmtC = function (c) { return DATA.flag(c.code) + ' ' + c.name + ' (' + IQ.num(c.iq, 1) + ')'; };
      card.appendChild(h('p', null, 'Ближе всего к вам: чуть выше — ', h('b', null, up.reverse().map(fmtC).join(', ')), '; чуть ниже — ', h('b', null, down.map(fmtC).join(', ')), '.'));
    } else if (!above.length) card.appendChild(h('p', null, 'Это выше, чем у любой страны рейтинга (максимум — ' + DATA.flag(list[0].code) + ' ' + list[0].name + ', ' + IQ.num(list[0].iq, 1) + ').'));
    if (beaten.length) {
      var cl = h('div', { class: 'clist' });
      beaten.forEach(function (c) { cl.appendChild(countryRow(c, list.indexOf(c) + 1, c.code === myCode)); });
      card.appendChild(h('details', null, h('summary', null, 'Каких стран вы выше (' + beaten.length + ')'), cl));
    }
    card.appendChild(h('p', { class: 'small muted' }, 'Источник: ' + DATA.COUNTRIES_SRC + '. Это результаты добровольных онлайн-тестов, а не измерение всего населения — подробнее во вкладке «Страны и возраст».'));
    return card;
  }
  function countryRow(c, rank, me) {
    var w = IQ.clamp((c.iq - 82) / (109 - 82), 0, 1) * 100;
    return h('div', { class: 'crow' + (me ? ' me' : '') }, h('div', { class: 'rk' }, String(rank)), h('div', { class: 'fl' }, DATA.flag(c.code)),
      h('div', null, h('div', null, c.name), h('div', { class: 'mini', style: { width: w + '%' } })), h('div', { class: 'val' }, IQ.num(c.iq, 1)));
  }
  function share(r) {
    var text = 'Мой результат — ' + r.famName + ', ' + r.title + ': IQ ' + r.iq + (r.sd === 24 ? ' (σ = 24; по шкале Векслера ' + r.iq15 + ')' : '') + ' — ' + r.desc.toLowerCase() + '. Выше, чем у ' + Math.round(r.pct * 100) + '% ровесников.';
    var url = location.href.split('#')[0];
    if (navigator.share) { navigator.share({ title: 'IQ-тест', text: text, url: url }).catch(function () { }); return; }
    var full = text + ' ' + url;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(function () { toast('Текст скопирован'); }, function () { toast(full, 5000); });
    else toast(full, 5000);
  }

  // Простой линейный график (SVG)
  function lineChart(series, o) {
    var W = 340, H = 190, L = 34, Rr = 10, Tt = 10, B = 28;
    var xs = []; series.forEach(function (s) { s.pts.forEach(function (p) { xs.push(p[0]); }); });
    var xmin = o.xmin != null ? o.xmin : Math.min.apply(null, xs), xmax = o.xmax != null ? o.xmax : Math.max.apply(null, xs);
    var ymin = o.ymin, ymax = o.ymax;
    function X(x) { return L + (x - xmin) / (xmax - xmin) * (W - L - Rr); }
    function Y(y) { return Tt + (1 - (IQ.clamp(y, ymin, ymax) - ymin) / (ymax - ymin)) * (H - Tt - B); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="curve-svg" aria-hidden="true">';
    for (var gy = ymin; gy <= ymax; gy += (o.ystep || 20)) {
      s += '<line x1="' + L + '" y1="' + Y(gy) + '" x2="' + (W - Rr) + '" y2="' + Y(gy) + '" stroke="var(--line)" stroke-width="1"/>';
      s += '<text x="' + (L - 6) + '" y="' + (Y(gy) + 4) + '" text-anchor="end" font-size="10" fill="var(--muted)">' + gy + '</text>';
    }
    [10, 20, 30, 40, 50, 60, 70, 80, 90].forEach(function (gx) { if (gx >= xmin && gx <= xmax) s += '<text x="' + X(gx) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="10" fill="var(--muted)">' + gx + '</text>'; });

    if (o.hline != null) s += '<line x1="' + L + '" y1="' + Y(o.hline) + '" x2="' + (W - Rr) + '" y2="' + Y(o.hline) + '" stroke="var(--muted)" stroke-dasharray="4 4" stroke-width="1.2"/>';
    series.forEach(function (se) {
      var d = se.pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
      s += '<path d="' + d + '" fill="none" stroke="' + se.color + '" stroke-width="' + (se.w || 2.6) + '" stroke-linejoin="round" stroke-linecap="round"/>';
      if (se.label) { var lp = se.pts[se.pts.length - 1]; s += '<text x="' + (X(lp[0]) - 2) + '" y="' + (Y(lp[1]) - 6) + '" text-anchor="end" font-size="10" font-weight="700" fill="' + se.color + '">' + se.label + '</text>'; }
    });
    if (o.marker) s += '<circle cx="' + X(o.marker[0]) + '" cy="' + Y(o.marker[1]) + '" r="5.5" fill="var(--acc)" stroke="#fff" stroke-width="2"/>';
    return s + '</svg>';
  }

  // ===================== Раздел 2: Описание =====================
  function viewAbout() {
    root.appendChild(topbar('Описание', 'Какой тест кому подходит'));
    var page = h('div', { class: 'page' });
    page.appendChild(pickerCard());
    var rc = h('div', { class: 'card' }, h('h2', null, 'Кому какой тест'));
    DATA.RECO.forEach(function (r) {
      rc.appendChild(h('div', { style: { padding: '9px 0', borderBottom: '1px solid var(--line)' } },
        h('div', { style: { fontWeight: '650' } }, r.who),
        h('div', { class: 'chips' }, r.tests.map(function (id) { var v = TS.byId[id]; return h('button', { class: 'chip', type: 'button', style: { border: 0, cursor: 'pointer' }, onclick: function () { go('#/test/' + id); } }, famOf(v.family).name.split(' ').slice(-1)[0] + ': ' + v.title); })),
        h('div', { class: 'small muted' }, r.why)));
    });
    page.appendChild(rc);
    page.appendChild(h('div', { class: 'sect-title' }, 'Все тесты'));
    TS.FAMILY_ORDER.forEach(function (f) {
      var fam = famOf(f), vers = TS.byFamily(f);
      var c = h('div', { class: 'card' });
      c.appendChild(h('div', { class: 'row' }, h('div', { class: 'logo', style: { width: '40px', height: '40px', borderRadius: '11px', background: fam.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800' } }, fam.logo), h('div', { class: 'grow' }, h('h2', null, fam.name), h('div', { class: 'small muted' }, fam.orig))));
      c.appendChild(h('p', { style: { fontWeight: '600' } }, 'Кому: ', h('span', { style: { fontWeight: '400' } }, fam.who)));
      fam.about.forEach(function (p) { c.appendChild(h('p', { class: 'small' }, p)); });
      c.appendChild(h('p', { class: 'small' }, h('b', null, 'Время в приложении: '), fam.timing));
      c.appendChild(h('h3', null, 'Версии в приложении'));
      vers.forEach(function (v) {
        c.appendChild(h('div', { class: 'ver', style: { padding: '9px 0' }, onclick: function () { go('#/test/' + v.id); } },
          h('div', { class: 'grow' }, h('div', { class: 't' }, v.title), h('div', { class: 'd' }, v.sub + ' · ' + v.minutes + ' мин · ' + ageText(v))), h('span', { class: 'go' }, '›')));
      });
      page.appendChild(c);
    });
    var sc = h('div', { class: 'card' }, h('h2', null, 'Как читать IQ'),
      h('p', { class: 'small' }, 'IQ показывает, где вы находитесь среди ровесников. Средний результат — 100. У Векслера, Стэнфорд-Бине, Равена и Айзенка стандартное отклонение — 15 баллов, поэтому 115 — это лучше, чем у 84% людей, а 130 — лучше, чем у 98%. У Кеттелла отклонение 24, поэтому его числа «растянуты».'));
    var t = h('table', { class: 't' });
    t.appendChild(h('tr', null, h('th', null, 'IQ (σ = 15)'), h('th', null, 'Уровень'), h('th', null, 'Доля людей')));
    N.DESCR_TABLE.forEach(function (r) { t.appendChild(h('tr', null, h('td', null, r[0]), h('td', null, r[1]), h('td', { class: 'n' }, r[2]))); });
    sc.appendChild(t);
    page.appendChild(sc);
    page.appendChild(h('div', { class: 'card' }, h('h2', null, 'Честно о точности'),
      h('p', { class: 'small' }, 'Настоящие задания WAIS, Равена, SB5 и других тестов защищены авторским правом, а психологи обязаны хранить их в тайне. Поэтому в приложении повторено устройство тестов — типы заданий, их число и порядок, правила старта и остановки, время и шкалы, — а задания составлены заново.'),
      h('p', { class: 'small' }, 'Официальные таблицы норм тоже закрыты. Здесь нормы получены моделированием: каждому заданию приписана трудность, а распределение баллов ровесников рассчитано по модели. Поэтому IQ — ориентировочная оценка. Повторное прохождение той же формы даёт завышенный результат из-за знакомства с заданиями.')));
    var src = h('ul', { class: 'src' });
    DATA.SOURCES.forEach(function (s) { src.appendChild(h('li', null, h('a', { href: s[1], target: '_blank', rel: 'noopener' }, s[0]))); });
    page.appendChild(h('div', { class: 'card' }, h('h2', null, 'Источники'), src));
    root.appendChild(page);
    root.appendChild(tabbar('about'));
  }
  function pickerCard() {
    var c = h('div', { class: 'card' }, h('h2', null, 'Подобрать тест'));
    var ageIn = h('input', { class: 'input', type: 'number', inputmode: 'numeric', min: '5', max: '99', value: String(IQ.store.get('age', '') || '') , placeholder: 'Возраст' });
    var goal = h('select', { class: 'input' },
      h('option', { value: 'quick' }, 'Быстро узнать IQ (15–25 минут)'),
      h('option', { value: 'full' }, 'Самый полный результат с профилем'),
      h('option', { value: 'nonverbal' }, 'Без слов (язык не важен)'),
      h('option', { value: 'high' }, 'Трудный тест для высокого уровня'),
      h('option', { value: 'classic' }, 'Классика «из книжки»'));
    var out = h('div');
    function upd() {
      out.innerHTML = '';
      var a = parseInt(ageIn.value, 10);
      if (!a) { out.appendChild(h('p', { class: 'small muted' }, 'Укажите возраст.')); return; }
      var g = goal.value, ids;
      if (g === 'quick') ids = a < 8 ? ['raven-cpm'] : a < 14 ? ['raven2-short', 'sb5-abiq', 'cattell-2a'] : ['raven2-short', 'sb5-abiq', 'cattell-3a'];
      else if (g === 'full') ids = a < 16 ? ['wisc5', 'sb5-full'] : ['wais5-full', 'sb5-full'];
      else if (g === 'nonverbal') ids = a < 12 ? ['raven-cpm', 'cattell-2a'] : a >= 70 ? ['raven-spm', 'raven-cpm'] : ['raven-spm', 'cattell-2a'];
      else if (g === 'high') ids = a < 12 ? ['raven-spm', 'cattell-2a'] : ['raven-apm', 'cattell-3a'];
      else ids = a < 16 ? ['raven-spm'] : ['eysenck-1', 'eysenck-2'];
      ids.forEach(function (id) {
        var v = TS.byId[id];
        out.appendChild(h('button', { class: 'ver', type: 'button', style: { padding: '10px 0' }, onclick: function () { IQ.store.set('age', a); go('#/test/' + id); } },
          h('div', { class: 'grow' }, h('div', { class: 't' }, famOf(v.family).name + ' — ' + v.title), h('div', { class: 'd' }, v.sub + ' · ' + v.minutes + ' мин')), h('span', { class: 'go' }, '›')));
      });
    }
    ageIn.addEventListener('input', upd); goal.addEventListener('change', upd);
    c.appendChild(h('div', { class: 'row', style: { gap: '8px' } }, h('div', { style: { width: '96px' } }, ageIn), h('div', { class: 'grow' }, goal)));
    c.appendChild(out);
    upd();
    return c;
  }

  // ===================== Раздел 3: Страны и возраст =====================
  function viewWorld(sub) {
    root.appendChild(topbar('Страны и возраст', 'Средний IQ по странам и по возрастам'));
    var page = h('div', { class: 'page' });
    var seg = h('div', { class: 'seg' });
    [['countries', 'Страны'], ['ages', 'Возраст']].forEach(function (s) {
      seg.appendChild(h('button', { type: 'button', class: sub === s[0] ? 'on' : '', onclick: function () { go('#/world/' + s[0]); } }, s[1]));
    });
    page.appendChild(seg);
    page.appendChild(h('div', { style: { height: '12px' } }));
    if (sub === 'ages') agesView(page); else countriesView(page);
    root.appendChild(page);
    root.appendChild(tabbar('world'));
  }
  function countriesView(page) {
    var list = DATA.COUNTRIES.slice().sort(function (a, b) { return b.iq - a.iq; });
    var last = (IQ.store.get('history', []) || [])[0];
    page.appendChild(h('div', { class: 'card' },
      h('h2', null, 'Средний IQ по странам'),
      h('p', { class: 'small' }, 'Данные: ' + DATA.COUNTRIES_SRC + '. Шкала рейтинга: среднее по всем участникам = 100, отклонение 15. В списке ' + list.length + ' стран и территорий; медиана — ' + IQ.num(DATA.median, 1) + '.'),
      h('div', { class: 'note' }, h('b', null, 'Как понимать эти цифры. '), 'Это средние результаты тех, кто сам прошёл онлайн-тест на сайте, а не всего населения страны: в выборку чаще попадают молодые, образованные люди с интернетом. Научные сводки «национальных IQ» (Lynn & Becker, 2019) дают другие числа и подвергаются серьёзной критике за плохие выборки. Различия между странами в первую очередь связаны с образованием, здоровьем, питанием и привычкой к тестам; это не «врождённый» уровень народов. Разброс между людьми внутри любой страны намного больше, чем разница между странами.')));
    var tools = h('div', { class: 'card' });
    var myCode = IQ.store.get('country', 'UZ');
    var sel = h('select', { class: 'input' }, h('option', { value: '' }, '— не выбрана —'));
    DATA.COUNTRIES.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); }).forEach(function (c) { var o = h('option', { value: c.code }, c.name); if (c.code === myCode) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { IQ.store.set('country', sel.value); draw(); });
    var q = h('input', { class: 'input', type: 'search', placeholder: 'Поиск страны' });
    var sort = h('select', { class: 'input' }, h('option', { value: 'desc' }, 'По убыванию IQ'), h('option', { value: 'asc' }, 'По возрастанию IQ'), h('option', { value: 'name' }, 'По алфавиту'));
    tools.appendChild(h('div', { class: 'field', style: { marginTop: 0 } }, h('label', null, 'Моя страна'), sel));
    tools.appendChild(h('div', { class: 'row', style: { gap: '8px' } }, h('div', { class: 'grow' }, q), h('div', { style: { width: '46%' } }, sort)));
    var info = h('div', { class: 'small', style: { marginTop: '10px' } });
    tools.appendChild(info);
    page.appendChild(tools);
    var lc = h('div', { class: 'card clist' });
    page.appendChild(lc);
    q.addEventListener('input', draw); sort.addEventListener('change', draw);
    function draw() {
      lc.innerHTML = '';
      var mc = IQ.store.get('country', ''), my = DATA.countryByCode(mc);
      info.innerHTML = '';
      if (my) info.appendChild(h('span', null, DATA.flag(my.code) + ' ' + my.name + ': ' + IQ.num(my.iq, 1) + ' — ' + (list.indexOf(my) + 1) + '-е место из ' + list.length + '. '));
      if (last) info.appendChild(h('span', null, 'Ваш последний результат: ', h('b', null, String(last.iq15)), ' — выше ' + list.filter(function (c) { return c.iq < last.iq15; }).length + ' стран.'));
      var arr = list.slice();
      if (sort.value === 'asc') arr.reverse();
      if (sort.value === 'name') arr.sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
      var term = q.value.trim().toLowerCase();
      if (term) arr = arr.filter(function (c) { return c.name.toLowerCase().indexOf(term) >= 0; });
      var youShown = false;
      arr.forEach(function (c) {
        if (last && !youShown && !term && sort.value === 'desc' && c.iq < last.iq15) { lc.appendChild(youRow(last)); youShown = true; }
        if (last && !youShown && !term && sort.value === 'asc' && c.iq > last.iq15) { lc.appendChild(youRow(last)); youShown = true; }
        lc.appendChild(countryRow(c, list.indexOf(c) + 1, c.code === mc));
      });
      if (last && !youShown && !term && sort.value !== 'name') lc.appendChild(youRow(last));
      if (!arr.length) lc.appendChild(h('p', { class: 'muted' }, 'Ничего не найдено.'));
    }
    function youRow(r) { return h('div', { class: 'crow you' }, h('div', { class: 'rk' }, '★'), h('div', { class: 'fl' }, '🧠'), h('div', null, 'Вы (' + r.title + ')'), h('div', { class: 'val' }, String(r.iq15))); }
    draw();
  }
  function agesView(page) {
    page.appendChild(h('div', { class: 'card' },
      h('h2', null, 'Средний IQ в любом возрасте — 100'),
      h('p', { class: 'small' }, 'IQ всегда считается относительно ровесников: ребёнка 8 лет сравнивают с восьмилетними, человека 70 лет — с семидесятилетними. Поэтому средний IQ в каждой возрастной группе по определению равен 100, а у 68% людей он находится между 85 и 115.'),
      h('p', { class: 'small' }, 'Меняются сами способности — и меняются по-разному. В большом исследовании Хартсхорна и Гермин (2015, около 50 тысяч участников) скорость обработки информации достигала пика примерно в 18–19 лет, кратковременная память улучшалась примерно до 25 и начинала снижаться около 35, а словарный запас и знания росли до 60–70 лет. Логическое мышление (подвижный интеллект) обычно постепенно снижается после 30.')));
    var ages = []; for (var a = 6; a <= 90; a += 2) ages.push(a);
    function curve(dom) { return ages.map(function (x) { return [x, Math.round(100 + 15 * N.mu(x, dom))]; }); }
    var series = [
      { pts: curve('Gc'), color: '#0f9d8a', name: 'знания' },
      { pts: curve('Gf'), color: '#3c42d6', name: 'логика' },
      { pts: curve('Gwm'), color: '#d9900f', name: 'память' },
      { pts: curve('Gs'), color: '#d4443b', name: 'скорость' }
    ];
    var c = h('div', { class: 'card' }, h('h2', null, 'Как меняются способности'),
      h('p', { class: 'small muted' }, 'Уровень способностей в сравнении с людьми 20–34 лет (их средний уровень = 100). Обобщённая модель по данным исследований, не нормы конкретного теста.'),
      h('div', { html: lineChart(series, { ymin: 40, ymax: 120, hline: 100, ystep: 20 }) }),
      h('div', { class: 'chips' }, series.map(function (s) { return h('span', { class: 'chip', style: { background: 'transparent', color: s.color, border: '1.5px solid ' + s.color } }, s.name); })));
    page.appendChild(c);
    var t = h('table', { class: 't' });
    t.appendChild(h('tr', null, h('th', null, 'Возраст'), h('th', null, 'Логика'), h('th', null, 'Знания'), h('th', null, 'Память'), h('th', null, 'Скорость')));
    [6, 8, 10, 12, 14, 16, 20, 25, 30, 40, 50, 60, 70, 80, 90].forEach(function (x) {
      t.appendChild(h('tr', null, h('td', null, x + (x === 90 ? '+' : '')), ['Gf', 'Gc', 'Gwm', 'Gs'].map(function (d) { return h('td', { class: 'n' }, String(Math.round(100 + 15 * N.mu(x, d)))); })));
    });
    page.appendChild(h('div', { class: 'card' }, h('h2', null, 'Уровень по возрастам'), h('p', { class: 'small muted' }, 'В тех же единицах: 100 — средний уровень людей 20–34 лет. Средний IQ каждой группы при этом всё равно 100, потому что IQ считается внутри своей группы.'), t));
    page.appendChild(h('div', { class: 'card' }, h('h2', null, 'Эффект Флинна'),
      h('p', { class: 'small' }, 'В XX веке результаты IQ-тестов во многих странах росли примерно на 3 балла за десятилетие — вместе с образованием, питанием и здоровьем. Поэтому тесты периодически перенормируют, а старые нормы завышают результат.')));
    var last = (IQ.store.get('history', []) || [])[0];
    if (last) page.appendChild(h('div', { class: 'card' }, h('h2', null, 'Ваш последний результат'), h('p', { class: 'small' }, last.famName + ' · ' + last.title + ': IQ ' + last.iq + '. Подробное сравнение по возрасту — на экране результата.'), h('button', { class: 'btn sec block', type: 'button', onclick: function () { go('#/result/' + last.id); } }, 'Открыть результат')));
  }

  render();
})();
