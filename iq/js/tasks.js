/* IQ-тесты — отображение заданий и приём ответов */
(function () {
  'use strict';
  var IQ = window.IQ, h = IQ.h, G = IQ.gen;
  var T = IQ.tasks = {};

  function scoreMC(item, sel) {
    if (item.multi) {
      var a = item.answer.slice().sort().join(','), b = (sel || []).slice().sort().join(',');
      return a === b ? 1 : 0;
    }
    if (item.points) return item.points[sel] || 0;
    return sel === item.answer ? 1 : 0;
  }
  T.scoreMC = scoreMC;
  function isRight(item, sel) { return item.points ? scoreMC(item, sel) === (item.maxPts || 2) : scoreMC(item, sel) === 1; }

  function promptBlock(item) {
    var kids = [];
    if (item.prompt) kids.push(h('div', { class: 'prompt' }, item.prompt));
    if (item.stem) kids.push(h('div', { class: 'stem', html: item.stem }));
    if (item.stemText) kids.push(h('div', { class: 'wordbox' + (item.longStem ? '' : ''), style: item.longStem ? { fontSize: '17px', fontWeight: '500', textAlign: 'left', lineHeight: '1.5' } : (item.big ? { fontSize: '26px', letterSpacing: '2px' } : null) }, item.stemText));
    return kids;
  }
  function feedbackBox(ok, text) { return h('div', { class: 'feedback ' + (ok ? 'ok' : 'bad') }, (ok ? '✓ Верно. ' : '✗ Неверно. ') + (text || '')); }

  // ---------- Выбор ответа ----------
  T.mc = function (item, host, api) {
    var n = item.options.length, sel = api.prev != null ? api.prev : (item.multi ? [] : null);
    if (item.multi && !Array.isArray(sel)) sel = [];
    var done = false;
    var kind = item.kind || 'fig';
    var cls = kind === 'text' ? 'topt' : kind === 'emojirow' ? 'topt' : 'opts n' + n + (item.layout === 'board' ? ' patches' : '') + (kind === 'emoji' ? ' eopts' : '');
    var wrap = h('div', { class: cls });
    var btns = item.options.map(function (o, i) {
      var b = h('button', { class: 'opt', type: 'button', 'aria-label': 'Вариант ' + (i + 1) });
      if (kind === 'fig') { b.innerHTML = o; b.appendChild(h('span', { class: 'lbl' }, String(i + 1))); }
      else if (kind === 'emoji') { b.textContent = o; }
      else if (kind === 'emojirow') { b.appendChild(h('span', { style: { fontSize: '28px', letterSpacing: '4px' } }, o)); }
      else { b.appendChild(h('span', { class: 'lbl' }, String(i + 1))); b.appendChild(h('span', null, o)); }
      b.addEventListener('click', function () { pick(i); });
      wrap.appendChild(b);
      return b;
    });
    var fb = h('div');
    var doneBtn = item.multi ? h('button', { class: 'btn block', type: 'button', disabled: true, onclick: function () { submit(); } }, 'Готово') : null;
    var hint = item.multi ? h('div', { class: 'small muted' }, 'Выберите ' + item.multi + ' ' + IQ.plural(item.multi, 'вариант', 'варианта', 'вариантов') + '.') : null;
    function refresh() {
      btns.forEach(function (b, i) { b.classList.toggle('sel', item.multi ? sel.indexOf(i) >= 0 : sel === i); });
      if (doneBtn) doneBtn.disabled = sel.length !== item.multi;
    }
    function pick(i) {
      if (done) return;
      IQ.vibrate(8);
      if (item.multi) {
        var p = sel.indexOf(i);
        if (p >= 0) sel.splice(p, 1); else if (sel.length < item.multi) sel.push(i); else { sel.shift(); sel.push(i); }
        refresh();
        if (api.onChange) api.onChange(sel.slice(), scoreMC(item, sel));
        return;
      }
      sel = i; refresh();
      if (api.onChange) api.onChange(sel, scoreMC(item, sel));
      if (!api.practice && api.autoNext === false) return;
      setTimeout(submit, api.practice ? 60 : 230);
    }
    function submit() {
      if (done) return;
      if (item.multi && sel.length !== item.multi) return;
      done = true;
      var sc = scoreMC(item, sel);
      if (api.practice) {
        var right = isRight(item, sel);
        var ans = Array.isArray(item.answer) ? item.answer : [item.answer];
        ans.forEach(function (k) { btns[k].classList.add('right'); });
        if (!right) (item.multi ? sel : [sel]).forEach(function (k) { if (ans.indexOf(k) < 0) btns[k].classList.add('wrong'); });
        var txt = right ? (item.explain || '') : ('Правильный ответ отмечен зелёным. ' + (item.explain || ''));
        fb.appendChild(feedbackBox(right, txt));
        fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(sc, sel); } }, 'Дальше'));
        if (doneBtn) doneBtn.style.display = 'none';
      } else api.onAnswer(sc, sel);
    }
    refresh();
    promptBlock(item).forEach(function (k) { host.appendChild(k); });
    if (hint) host.appendChild(hint);
    host.appendChild(wrap);
    if (doneBtn) host.appendChild(doneBtn);
    host.appendChild(fb);
    return function () { done = true; };
  };

  // ---------- Числовой ответ ----------
  T.num = function (item, host, api) {
    var val = api.prev != null ? String(api.prev) : '', done = false;
    if (item.layout === 'numseq') {
      host.appendChild(h('div', { class: 'prompt' }, item.prompt));
      host.appendChild(h('div', { class: 'wordbox', style: { fontSize: '24px', letterSpacing: '1px' } }, item.stemText.replace(/,  /g, ', ')));
    } else promptBlock(item).forEach(function (k) { host.appendChild(k); });
    var line = h('div', { class: 'answer-line' }, val || ' ');
    var fb = h('div');
    function upd() { line.textContent = val || ' '; }
    var pad = h('div', { class: 'keypad' });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach(function (k) {
      var b = h('button', { type: 'button', class: k === 'OK' ? 'ok' : (k === '⌫' ? 'fn' : '') }, k === 'OK' ? 'Ответ' : k);
      b.addEventListener('click', function () {
        if (done) return;
        IQ.vibrate(6);
        if (k === '⌫') val = val.slice(0, -1);
        else if (k === 'OK') { if (val !== '') submit(); return; }
        else if (val.length < 7) val += k;
        upd();
      });
      pad.appendChild(b);
    });
    function submit() {
      done = true;
      var v = parseInt(val, 10), sc = v === item.answer ? 1 : 0;
      if (api.practice) {
        fb.appendChild(feedbackBox(sc === 1, sc ? '' : 'Правильный ответ: ' + item.answer + '.'));
        fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(sc, v); } }, 'Дальше'));
      } else api.onAnswer(sc, v);
    }
    host.appendChild(line); host.appendChild(pad); host.appendChild(fb);
    return function () { done = true; };
  };

  // ---------- Кубики Коса ----------
  T.block = function (item, host, api) {
    var n = item.n, faces = item.faces, cur = new Array(n * n).fill(0), done = false, t0 = Date.now(), selFace = 1;
    var lines = item.level <= 6;
    host.appendChild(h('div', { class: 'prompt' }, 'Сложите такой же узор из кубиков. Выберите грань внизу и нажимайте на клетки.'));
    var target = h('div', { style: { width: '42%', maxWidth: '190px' }, html: G.designSvg(faces, n, lines) });
    var grid = h('div', { class: 'bd-grid edit', style: { gridTemplateColumns: 'repeat(' + n + ', 1fr)', width: '46%', maxWidth: '210px' } });
    var cells = [];
    for (var i = 0; i < n * n; i++) {
      (function (k) {
        var c = h('button', { class: 'bd-cell', type: 'button', html: G.face(0) });
        c.addEventListener('click', function () {
          if (done) return;
          cur[k] = cur[k] === selFace ? 0 : selFace; c.innerHTML = G.face(cur[k]); IQ.vibrate(6); check();
        });
        cells.push(c); grid.appendChild(c);
      })(i);
    }
    host.appendChild(h('div', { class: 'bd-wrap' }, target, grid));
    var pal = h('div', { class: 'bd-pal' });
    var pbtns = [0, 1, 2, 3, 4, 5].map(function (f) {
      var b = h('button', { type: 'button', html: G.face(f), class: f === selFace ? 'on' : '' });
      b.addEventListener('click', function () { selFace = f; pbtns.forEach(function (x, j) { x.classList.toggle('on', j === f); }); });
      pal.appendChild(b); return b;
    });
    host.appendChild(pal);
    var fb = h('div');
    host.appendChild(h('div', { class: 'btns' }, h('button', { class: 'btn ghost', type: 'button', onclick: function () { if (!done) finish(false); } }, api.practice ? 'Показать ответ' : 'Не получается, дальше')));
    host.appendChild(fb);
    function check() {
      for (var j = 0; j < n * n; j++) if (cur[j] !== faces[j]) return;
      finish(true);
    }
    function finish(ok) {
      done = true;
      var sec = (Date.now() - t0) / 1000, sc = 0;
      if (ok) {
        sc = item.pts || 2;
        if (item.bonus) { var lim = item.limit || 120; sc += sec <= lim * 0.25 ? 3 : sec <= lim * 0.4 ? 2 : sec <= lim * 0.6 ? 1 : 0; }
      }
      if (api.practice) {
        if (!ok) cells.forEach(function (c, j) { c.innerHTML = G.face(faces[j]); });
        fb.appendChild(feedbackBox(ok, ok ? 'Узор собран.' : 'Так выглядит правильный узор.'));
        fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(sc, ok); } }, 'Дальше'));
      } else api.onAnswer(sc, { ok: ok, sec: Math.round(sec) });
    }
    return function () { done = true; };
  };

  // ---------- Цифры на память (прямой, обратный, по возрастанию, последние N) ----------
  var MODE_TXT = {
    fwd: 'Повторите цифры в том же порядке.',
    bwd: 'Повторите цифры в обратном порядке.',
    seq: 'Назовите цифры по возрастанию — от меньшей к большей.',
    last: 'Назовите последние цифры ряда в том же порядке.'
  };
  T.digits = function (item, host, api) {
    var done = false, timers = [], entered = '';
    var head = h('div', { class: 'prompt' }, item.mode === 'last' ? 'Запоминайте цифры. В конце нужно будет назвать последние ' + item.k + '.' : 'Запоминайте цифры.');
    var flash = h('div', { class: 'flash' }, '…');
    host.appendChild(head); host.appendChild(flash);
    var inputArea = h('div');
    host.appendChild(inputArea);
    var speak = IQ.store.get('voice', true) && IQ.speech.supported;
    var seq = item.seq;
    var step = 1000;
    timers.push(setTimeout(function run() {
      var i = 0;
      (function show() {
        if (done) return;
        if (i >= seq.length) { flash.textContent = ''; ask(); return; }
        flash.textContent = String(seq[i]);
        if (speak) IQ.speech.say(String(seq[i]), { rate: 1.1 });
        timers.push(setTimeout(function () { flash.textContent = ''; }, 750));
        i++;
        timers.push(setTimeout(show, step));
      })();
    }, 700));
    function expected() {
      if (item.mode === 'bwd') return seq.slice().reverse();
      if (item.mode === 'seq') return seq.slice().sort(function (a, b) { return a - b; });
      if (item.mode === 'last') return seq.slice(seq.length - item.k);
      return seq.slice();
    }
    function ask() {
      var need = expected().length;
      head.textContent = MODE_TXT[item.mode] + (item.mode === 'last' ? ' (' + item.k + ' ' + IQ.plural(item.k, 'цифра', 'цифры', 'цифр') + ')' : '');
      flash.style.display = 'none';
      var line = h('div', { class: 'answer-line' }, ' ');
      var pad = h('div', { class: 'keypad' });
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach(function (k) {
        var b = h('button', { type: 'button', class: k === 'OK' ? 'ok' : (k === '⌫' ? 'fn' : '') }, k === 'OK' ? 'Готово' : k);
        b.addEventListener('click', function () {
          if (done) return;
          IQ.vibrate(6);
          if (k === '⌫') entered = entered.slice(0, -1);
          else if (k === 'OK') { if (entered.length) submit(); return; }
          else if (entered.length < 12) entered += k;
          line.textContent = entered.split('').join(' ') || ' ';
          if (entered.length === need && api.autoSubmit !== false) { /* ждём «Готово» — как в оригинале, ответ можно исправить */ }
        });
        pad.appendChild(b);
      });
      inputArea.appendChild(line); inputArea.appendChild(pad);
      var fb = h('div'); inputArea.appendChild(fb);
      function submit() {
        done = true;
        var exp = expected().join(''), ok = entered === exp;
        if (api.practice) {
          fb.appendChild(feedbackBox(ok, ok ? '' : 'Правильно: ' + expected().join(' ') + '.'));
          fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(ok ? 1 : 0, entered); } }, 'Дальше'));
        } else api.onAnswer(ok ? 1 : 0, entered);
      }
    }
    return function () { done = true; timers.forEach(clearTimeout); IQ.speech.stop(); };
  };

  // ---------- Кубики Корси (зрительно-пространственная память) ----------
  T.corsi = function (item, host, api) {
    var done = false, timers = [], taps = [];
    host.appendChild(h('div', { class: 'prompt' }, 'Смотрите, какие кубики загораются, и затем нажмите их в том же порядке.'));
    var board = h('div', { class: 'corsi' });
    var bs = G.CORSI.map(function (p, i) {
      var b = h('button', { type: 'button', style: { left: p[0] + '%', top: p[1] + '%' }, 'aria-label': 'Кубик ' + (i + 1) });
      b.disabled = true;
      b.addEventListener('click', function () {
        if (done || b.disabled) return;
        IQ.vibrate(8); taps.push(i); b.classList.add('tap');
        setTimeout(function () { b.classList.remove('tap'); }, 220);
        status.textContent = 'Нажато: ' + taps.length + ' из ' + item.seq.length;
        if (taps.length === item.seq.length) submit();
      });
      board.appendChild(b); return b;
    });
    var status = h('div', { class: 'center muted small' }, 'Смотрите…');
    var fb = h('div');
    host.appendChild(board); host.appendChild(status); host.appendChild(fb);
    var k = 0;
    timers.push(setTimeout(function show() {
      if (done) return;
      if (k > 0) bs[item.seq[k - 1]].classList.remove('lit');
      if (k >= item.seq.length) { bs.forEach(function (b) { b.disabled = false; }); status.textContent = 'Ваша очередь: нажмите кубики по порядку'; return; }
      bs[item.seq[k]].classList.add('lit'); k++;
      timers.push(setTimeout(function () { bs[item.seq[k - 1]].classList.remove('lit'); }, 700));
      timers.push(setTimeout(show, 1000));
    }, 800));
    function submit() {
      done = true; bs.forEach(function (b) { b.disabled = true; });
      var ok = taps.join() === item.seq.join();
      if (api.practice) {
        fb.appendChild(feedbackBox(ok, ok ? '' : 'Порядок был другим.'));
        fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(ok ? 1 : 0, taps); } }, 'Дальше'));
      } else setTimeout(function () { api.onAnswer(ok ? 1 : 0, taps); }, 250);
    }
    return function () { done = true; timers.forEach(clearTimeout); };
  };

  // ---------- «Последнее слово» и память на предложения ----------
  T.lastword = function (item, host, api) {
    var done = false, qi = 0, picked = [];
    var box = h('div');
    host.appendChild(h('div', { class: 'prompt' }, 'Ответьте «Да» или «Нет» и запоминайте ПОСЛЕДНЕЕ слово каждого вопроса.'));
    host.appendChild(box);
    function showQ() {
      box.innerHTML = '';
      var q = item.qs[qi];
      box.appendChild(h('div', { class: 'qnum' }, 'Вопрос ' + (qi + 1) + ' из ' + item.qs.length));
      box.appendChild(h('div', { class: 'wordbox' }, q[0]));
      var yn = h('div', { class: 'big-yn mt' });
      ['Да', 'Нет'].forEach(function (t) {
        yn.appendChild(h('button', { class: 'btn sec', type: 'button', onclick: function () { if (done) return; qi++; if (qi < item.qs.length) showQ(); else recall(); } }, t));
      });
      box.appendChild(yn);
    }
    function recall() {
      box.innerHTML = '';
      var need = item.qs.map(function (q) { return q[1]; });
      box.appendChild(h('div', { class: 'prompt' }, 'Нажмите последние слова вопросов в том порядке, в каком они были.'));
      var line = h('div', { class: 'wordbox', style: { minHeight: '56px' } }, ' ');
      var bank = h('div', { class: 'chips', style: { gap: '8px' } });
      item.bank.forEach(function (w) {
        var b = h('button', { class: 'btn sec small', type: 'button' }, w);
        b.addEventListener('click', function () {
          if (done || picked.length >= need.length) return;
          picked.push(w); b.disabled = true; line.textContent = picked.join(' → ');
        });
        bank.appendChild(b);
      });
      var fb = h('div');
      box.appendChild(line); box.appendChild(bank);
      box.appendChild(h('div', { class: 'btns' },
        h('button', { class: 'btn ghost', type: 'button', onclick: function () { if (done) return; picked = []; line.textContent = ' '; IQ.$$('button', bank).forEach(function (x) { x.disabled = false; }); } }, 'Заново'),
        h('button', { class: 'btn', type: 'button', onclick: function () { if (done) return; submit(); } }, 'Готово')));
      box.appendChild(fb);
      function submit() {
        done = true;
        var ok = picked.join('|') === need.join('|');
        if (api.practice) {
          fb.appendChild(feedbackBox(ok, ok ? '' : 'Правильно: ' + need.join(' → ') + '.'));
          fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(ok ? 1 : 0, picked); } }, 'Дальше'));
        } else api.onAnswer(ok ? 1 : 0, picked);
      }
    }
    showQ();
    return function () { done = true; };
  };
  T.sentence = function (item, host, api) {
    var done = false, timers = [];
    host.appendChild(h('div', { class: 'prompt' }, 'Запомните предложение точно. Потом выберите его среди похожих.'));
    var box = h('div', { class: 'wordbox' }, item.text);
    var bar = h('div', { class: 'progress' }, h('i', { style: { width: '100%' } }));
    host.appendChild(box); host.appendChild(bar);
    var area = h('div'); host.appendChild(area);
    var ms = 3500 + item.text.length * 45, t0 = Date.now();
    timers.push(setInterval(function () { var p = 1 - (Date.now() - t0) / ms; bar.firstChild.style.width = Math.max(0, p * 100) + '%'; }, 100));
    timers.push(setTimeout(function () {
      box.style.display = 'none'; bar.style.display = 'none';
      var sub = { type: 'mc', kind: 'text', prompt: 'Какое предложение вы видели?', options: item.options, answer: item.answer };
      T.mc(sub, area, { practice: api.practice, onAnswer: function (s, r) { done = true; api.onAnswer(s, r); } });
    }, ms));
    return function () { done = true; timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); };
  };

  // ---------- Шифровка (120 секунд) ----------
  T.coding = function (item, host, api) {
    // item: {key: [glyph index for digits 1..9], seq: [digits...], practice}
    var done = false, pos = 0, correct = 0, tries = 0;
    var key = h('div', { class: 'coding-key' });
    for (var d = 1; d <= 9; d++) key.appendChild(h('div', null, h('span', null, String(d)), h('span', { html: G.glyph(item.key[d - 1]) })));
    var dig = h('div', { class: 'dig' }, String(item.seq[0]));
    var next = h('div', { class: 'small muted' }, 'дальше: ' + item.seq.slice(1, 6).join(' '));
    host.appendChild(h('div', { class: 'prompt' }, 'Для каждой цифры нажмите её значок из ключа.'));
    host.appendChild(key);
    host.appendChild(h('div', { class: 'coding-cur' }, dig, next));
    var pal = h('div', { class: 'coding-pal' });
    var order = item.palette;
    order.forEach(function (gi) {
      var b = h('button', { type: 'button', html: G.glyph(gi) });
      b.addEventListener('click', function () {
        if (done) return;
        IQ.vibrate(5);
        tries++;
        var want = item.key[item.seq[pos] - 1];
        if (gi === want) correct++;
        if (api.practice) {
          if (gi !== want) { b.style.borderColor = 'var(--bad)'; setTimeout(function () { b.style.borderColor = ''; }, 400); tries--; return; }
        }
        pos++;
        if (pos >= item.seq.length) { finish(); return; }
        dig.textContent = String(item.seq[pos]);
        next.textContent = 'дальше: ' + item.seq.slice(pos + 1, pos + 6).join(' ');
      });
      pal.appendChild(b);
    });
    host.appendChild(pal);
    var fb = h('div'); host.appendChild(fb);
    function finish() {
      if (done) return;
      done = true;
      if (api.practice) {
        fb.appendChild(feedbackBox(true, 'Пример пройден. В основном задании будет 120 секунд.'));
        fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(correct, tries); } }, 'Дальше'));
      } else api.onAnswer(correct, { tries: tries });
    }
    api.onTimeUp = function () { finish(); };
    return function () { done = true; };
  };

  // ---------- Поиск символов (120 секунд) ----------
  T.symsearch = function (item, host, api) {
    // item: {trials: [{targets:[a,b], search:[...5], has: bool}]}
    var done = false, i = 0, right = 0, wrong = 0;
    host.appendChild(h('div', { class: 'prompt' }, 'Есть ли слева от черты значок, который встречается справа?'));
    var row = h('div', { class: 'ss-row' });
    host.appendChild(row);
    var counter = h('div', { class: 'center small muted' }, '');
    function draw() {
      var t = item.trials[i];
      row.innerHTML = '';
      t.targets.forEach(function (g) { row.appendChild(h('div', { class: 'sym', html: G.glyph(g, 2.2) })); });
      row.appendChild(h('div', { class: 'sep' }));
      t.search.forEach(function (g) { row.appendChild(h('div', { class: 'sym', html: G.glyph(g, 2.2) })); });
      counter.textContent = api.practice ? 'Пример ' + (i + 1) + ' из ' + item.trials.length : '';
    }
    var fb = h('div');
    var yn = h('div', { class: 'big-yn' },
      h('button', { class: 'btn', type: 'button', onclick: function () { answer(true); } }, 'Есть'),
      h('button', { class: 'btn sec', type: 'button', onclick: function () { answer(false); } }, 'Нет'));
    host.appendChild(yn); host.appendChild(counter); host.appendChild(fb);
    function answer(v) {
      if (done) return;
      IQ.vibrate(5);
      var ok = v === item.trials[i].has;
      if (ok) right++; else wrong++;
      if (api.practice && !ok) { fb.innerHTML = ''; fb.appendChild(feedbackBox(false, item.trials[i].has ? 'Здесь один значок совпадает.' : 'Здесь совпадений нет.')); }
      else fb.innerHTML = '';
      i++;
      if (i >= item.trials.length) { finish(); return; }
      draw();
    }
    function finish() {
      if (done) return;
      done = true;
      if (api.practice) {
        fb.innerHTML = '';
        fb.appendChild(feedbackBox(true, 'Пример пройден. В основном задании будет 120 секунд.'));
        fb.appendChild(h('button', { class: 'btn block mt', type: 'button', onclick: function () { api.onAnswer(right - wrong, { right: right, wrong: wrong }); } }, 'Дальше'));
      } else api.onAnswer(Math.max(0, right - wrong), { right: right, wrong: wrong });
    }
    api.onTimeUp = function () { finish(); };
    draw();
    return function () { done = true; };
  };

  T.render = function (item, host, api) {
    var fn = T[item.type];
    if (!fn) { host.appendChild(h('div', null, 'Неизвестный тип задания')); return function () {}; }
    return fn(item, host, api);
  };
})();
