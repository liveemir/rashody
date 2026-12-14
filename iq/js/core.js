/* IQ-тесты — ядро: генератор случайных чисел, математика, DOM, хранилище, озвучка */
(function () {
  'use strict';
  var IQ = window.IQ = window.IQ || {};

  // ---------- Детерминированный генератор (одни и те же формы теста при каждом запуске) ----------
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function mulberry32(a) {
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function RNG(seed) {
    var s = (typeof seed === 'number') ? (seed >>> 0) : xmur3(String(seed))();
    this._r = mulberry32(s);
  }
  RNG.prototype.next = function () { return this._r(); };
  RNG.prototype.int = function (a, b) { return a + Math.floor(this._r() * (b - a + 1)); };
  RNG.prototype.float = function (a, b) { return a + this._r() * (b - a); };
  RNG.prototype.pick = function (arr) { return arr[Math.floor(this._r() * arr.length)]; };
  RNG.prototype.chance = function (p) { return this._r() < p; };
  RNG.prototype.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(this._r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  RNG.prototype.sample = function (arr, k) { return this.shuffle(arr).slice(0, k); };
  RNG.prototype.sub = function (tag) { return new RNG((Math.floor(this._r() * 4294967296) ^ xmur3(String(tag))()) >>> 0); };
  RNG.prototype.normal = function () {
    var u = 0, v = 0; while (u === 0) u = this._r(); while (v === 0) v = this._r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  IQ.RNG = RNG;
  IQ.freshSeed = function () { return ((Date.now() % 2147483647) ^ Math.floor(Math.random() * 1e9)) >>> 0; };

  // ---------- Математика ----------
  function erf(x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  IQ.phi = function (z) { return 0.5 * (1 + erf(z / Math.SQRT2)); };
  IQ.invPhi = function (p) {
    if (p <= 0) return -8; if (p >= 1) return 8;
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    var pl = 0.02425, q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p <= 1 - pl) { q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  };
  IQ.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  IQ.logistic = function (x) { return 1 / (1 + Math.exp(-x)); };
  IQ.range = function (n, from) { var a = []; for (var i = 0; i < n; i++) a.push((from || 0) + i); return a; };
  IQ.sum = function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; };
  IQ.mean = function (a) { return a.length ? IQ.sum(a) / a.length : 0; };
  IQ.deepEq = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  IQ.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  // ---------- DOM ----------
  IQ.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; });
  };
  // h('div', {class:'x', onclick: fn}, child1, 'text', [children])
  IQ.h = function (tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') { for (var sk in v) el.style[sk] = v[sk]; }
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    for (var i = 2; i < arguments.length; i++) appendKid(el, arguments[i]);
    return el;
  };
  function appendKid(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { appendKid(el, x); }); return; }
    if (typeof c === 'string' || typeof c === 'number') el.appendChild(document.createTextNode(String(c)));
    else el.appendChild(c);
  }
  IQ.$ = function (sel, root) { return (root || document).querySelector(sel); };
  IQ.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ---------- Хранилище (в браузере; если недоступно — работаем без него) ----------
  var memStore = {};
  IQ.store = {
    get: function (k, def) {
      try { var v = window.localStorage.getItem('iqapp.' + k); return v == null ? def : JSON.parse(v); }
      catch (e) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : def; }
    },
    set: function (k, v) {
      memStore[k] = v;
      try { window.localStorage.setItem('iqapp.' + k, JSON.stringify(v)); } catch (e) { /* приватный режим и т. п. */ }
    }
  };

  // ---------- Форматирование ----------
  IQ.plural = function (n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  };
  IQ.num = function (x, d) { return (d ? x.toFixed(d) : String(Math.round(x))).replace('.', ','); };
  IQ.fmtTime = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  };
  IQ.fmtDate = function (ts) {
    var d = new Date(ts);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };

  // ---------- Озвучка (инструкции, цифры в заданиях на память) ----------
  IQ.speech = {
    supported: typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function',
    voice: null,
    init: function () {
      if (!this.supported) return;
      var self = this;
      var pick = function () {
        try {
          var vs = window.speechSynthesis.getVoices() || [];
          self.voice = vs.filter(function (v) { return /^ru/i.test(v.lang); })[0] || null;
        } catch (e) { self.voice = null; }
      };
      pick();
      try { window.speechSynthesis.onvoiceschanged = pick; } catch (e) { /* ignore */ }
    },
    say: function (text, opts) {
      if (!this.supported) { if (opts && opts.onend) setTimeout(opts.onend, 10); return; }
      try {
        var u = new window.SpeechSynthesisUtterance(text);
        u.lang = 'ru-RU';
        if (this.voice) u.voice = this.voice;
        u.rate = (opts && opts.rate) || 1;
        if (opts && opts.onend) u.onend = opts.onend;
        if (!(opts && opts.queue)) window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch (e) { if (opts && opts.onend) setTimeout(opts.onend, 10); }
    },
    stop: function () { if (this.supported) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } } },
    unlock: function () { // iOS разрешает озвучку только после нажатия пользователя
      if (!this.supported || this._unlocked) return;
      try { var u = new window.SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'ru-RU'; window.speechSynthesis.speak(u); this._unlocked = true; } catch (e) { /* ignore */ }
    }
  };
  IQ.speech.init();

  // ---------- Мелочи ----------
  IQ.vibrate = function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 15); } catch (e) { /* ignore */ } };
  IQ.uid = (function () { var n = 0; return function (p) { n += 1; return (p || 'u') + n; }; })();
})();
