/* selftestCET · 单词拼写
   依赖 data/words.js。纯前端，进度与错词存在 localStorage。 */
(function () {
  'use strict';

  var W = window.CET_WORDS || {};
  var C4 = W.cet4 || [];
  var C6 = W.cet6 || [];

  var LEVEL_NAME = { cet4: '四级', cet6: '六级', mix: '四六级混合' };
  var MODE_NAME = { cn: '看中文拼', listen: '听音拼写' };
  var NUM_CHOICES = [10, 20, 30, 50];
  var HINT_CHOICES = [['len', '字母数'], ['first', '首字母'], ['none', '无提示']];
  var LS = { wrong: 'spell6_wrong', hist: 'spell6_history', cfg: 'spell6_cfg' };
  var WRONG_MAX = 300;
  var HIST_MAX = 40;

  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
  function mmss(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + ((s % 60) < 10 ? '0' : '') + (s % 60);
  }

  var S = {
    level: 'cet4', mode: 'cn', n: 20, hint: 'len',
    queue: [], idx: 0, cur: null, judged: false, ok: 0,
    answers: [], startedAt: 0, tick: null, early: false
  };

  /* ---------------- 存储 ---------------- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 隐私模式忽略 */ }
  }
  function loadWrong() {
    var o = readJSON(LS.wrong, {});
    return (o && typeof o.items === 'object' && o.items) ? o.items : {};
  }
  function saveWrong(items) {
    var keys = Object.keys(items);
    if (keys.length > WRONG_MAX) {
      keys.sort(function (a, b) { return (items[a].at || 0) - (items[b].at || 0); });
      keys.slice(0, keys.length - WRONG_MAX).forEach(function (k) { delete items[k]; });
    }
    writeJSON(LS.wrong, { v: 1, items: items });
  }
  function addWrong(e) {
    var items = loadWrong();
    var it = items[e.w] || { w: e.w, p: e.p, cn: e.cn, times: 0, at: 0 };
    it.p = e.p; it.cn = e.cn;
    it.times = (it.times || 0) + 1;
    it.at = Date.now();
    items[e.w] = it;
    saveWrong(items);
  }
  function wrongList() {
    var items = loadWrong();
    return Object.keys(items).map(function (k) { return items[k]; })
      .sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  }
  function loadHist() {
    var h = readJSON(LS.hist, []);
    return Array.isArray(h) ? h : [];
  }
  function pushHist(rec) {
    var h = loadHist();
    h.unshift(rec);
    writeJSON(LS.hist, h.slice(0, HIST_MAX));
  }
  function loadCfg() {
    var c = readJSON(LS.cfg, {});
    if (c && typeof c === 'object') {
      if (c.level === 'cet4' || c.level === 'cet6' || c.level === 'mix') S.level = c.level;
      if (c.mode === 'cn' || c.mode === 'listen') S.mode = c.mode;
      if (NUM_CHOICES.indexOf(c.n) >= 0) S.n = c.n;
      if (['len', 'first', 'none'].indexOf(c.hint) >= 0) S.hint = c.hint;
    }
  }
  function saveCfg() { writeJSON(LS.cfg, { level: S.level, mode: S.mode, n: S.n, hint: S.hint }); }

  /* ---------------- 抽词 ---------------- */
  function poolOf(level) {
    if (level === 'cet6') return C6.slice();
    if (level === 'mix') return C4.concat(C6);
    return C4.slice();
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickWords(level, n) {
    var p = shuffle(poolOf(level));
    return p.slice(0, Math.min(n, p.length));
  }
  function accept(e) {
    var arr = [e.w];
    if (e.alt) arr = arr.concat(String(e.alt).split('|'));
    return arr.map(norm);
  }

  /* ---------------- 发音 ---------------- */
  var ttsOK = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  function speak(text) {
    if (!ttsOK) return false;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.88;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- 视图 ---------------- */
  function show(view, keepScroll) {
    ['pick', 'quiz', 'result'].forEach(function (v) {
      var el = document.getElementById('view-' + v);
      if (el) el.classList.toggle('hidden', v !== view);
    });
    document.body.classList.toggle('sp-quiz', view === 'quiz');
    $('#topTitle').textContent = view === 'quiz' ? '单词拼写' : (view === 'result' ? '练习结果' : '单词拼写');
    if (!keepScroll) window.scrollTo(0, 0);
  }

  function chip(on, label, attr) {
    return '<button class="chip' + (on ? ' on' : '') + '" ' + attr + '>' + esc(label) + '</button>';
  }

  function renderPick() {
    show('pick');
    stopClock();

    var total = C4.length + C6.length;
    $('#spStat').textContent = '词库 ' + total + ' 词 · 错词 ' + wrongList().length;

    $('#lvChips').innerHTML =
      chip(S.level === 'cet4', '四级 ' + C4.length + ' 词', 'data-lv="cet4"') +
      chip(S.level === 'cet6', '六级 ' + C6.length + ' 词', 'data-lv="cet6"') +
      chip(S.level === 'mix', '混合 ' + total + ' 词', 'data-lv="mix"');

    $('#modeChips').innerHTML =
      chip(S.mode === 'cn', '看中文拼英文', 'data-mode="cn"') +
      chip(S.mode === 'listen', '听音拼写', 'data-mode="listen"');

    $('#numChips').innerHTML = NUM_CHOICES.map(function (n) {
      return chip(S.n === n, n + ' 词', 'data-n="' + n + '"');
    }).join('');

    $('#hintChips').innerHTML = HINT_CHOICES.map(function (h) {
      return chip(S.hint === h[0], h[1], 'data-hint="' + h[0] + '"');
    }).join('');

    var poolN = poolOf(S.level).length;
    var realN = Math.min(S.n, poolN);
    $('#cfgTip').textContent = '从' + LEVEL_NAME[S.level] + ' ' + poolN + ' 词中随机抽 ' + realN +
      ' 个，' + (S.mode === 'listen' ? '先听发音再拼写。' : '看释义写出英文。');

    renderWrongBox();
    renderHist();
  }

  function renderWrongBox() {
    var list = wrongList();
    var box = $('#wrongBox');
    $('#wrongN').textContent = list.length ? '共 ' + list.length + ' 词' : '';
    $('#btnPracticeWrong').classList.toggle('hidden', !list.length);
    $('#btnClearWrong').classList.toggle('hidden', !list.length);

    if (!list.length) {
      box.innerHTML = '<div class="sp-empty">还没有错词。拼错的词会自动记在这里，可以直接拿来重练。</div>';
      return;
    }
    var shown = list.slice(0, 12);
    box.innerHTML = '<div class="sp-wlist">' + shown.map(function (it) {
      return '<div class="sp-witem">' +
        '<div class="wt"><div class="w">' + esc(it.w) + '</div>' +
        '<div class="c">' + esc((it.p ? it.p + ' ' : '') + (it.cn || '')) + '</div></div>' +
        '<span class="t">错 ' + (it.times || 1) + '</span>' +
        '<button class="spk" data-say="' + esc(it.w) + '" title="发音">🔊</button>' +
        '</div>';
    }).join('') + '</div>' +
      (list.length > 12 ? '<p class="sp-hintline">另有 ' + (list.length - 12) + ' 个，点「重练错词」一起练。</p>' : '');
  }

  function renderHist() {
    var h = loadHist().slice(0, 8);
    if (!h.length) {
      $('#histBox').innerHTML = '<div class="sp-empty">还没有练习记录。</div>';
      return;
    }
    $('#histBox').innerHTML = h.map(function (r) {
      var pct = r.total ? Math.round(r.ok / r.total * 100) : 0;
      var d = new Date(r.at || Date.now());
      var stamp = (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
        ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      return '<div class="hrow">' +
        '<span>' + stamp + '</span>' +
        '<span class="drill-tag">' + esc(LEVEL_NAME[r.level] || '') + '</span>' +
        '<span>' + (r.total || 0) + ' 词 · 对 ' + (r.ok || 0) + '</span>' +
        '<span class="r ' + (pct >= 80 ? 'good' : pct >= 60 ? '' : 'bad') + '">' + pct + '%</span>' +
        '</div>';
    }).join('');
  }

  /* ---------------- 答题 ---------------- */
  function start(opts) {
    opts = opts || {};
    var words = opts.words || pickWords(opts.level || S.level, opts.n || S.n);
    if (!words.length) return;

    S.queue = words;
    S.idx = 0;
    S.ok = 0;
    S.answers = [];
    S.startedAt = Date.now();
    S.early = false;
    S.done = false;

    show('quiz');
    $('#spTag').textContent = (LEVEL_NAME[opts.level || S.level] || '') + ' · ' +
      (MODE_NAME[opts.mode || S.mode] || '');
    startClock();
    renderQuestion();
  }

  function startClock() {
    stopClock();
    updateClock();
    S.tick = setInterval(updateClock, 500);
  }
  function stopClock() {
    if (S.tick) { clearInterval(S.tick); S.tick = null; }
  }
  function updateClock() {
    var el = $('#spClock');
    if (el) el.textContent = mmss(Date.now() - S.startedAt);
  }

  function renderQuestion() {
    var e = S.queue[S.idx];
    S.cur = e;
    S.judged = false;

    $('#spIdx').textContent = S.idx + 1;
    $('#spTotal').textContent = S.queue.length;
    $('#spOk').textContent = S.ok;

    var listen = S.mode === 'listen';
    $('#spMode').textContent = MODE_NAME[S.mode] || '';
    $('#spCn').textContent = listen ? '🔊' : e.cn;
    $('#spPos').textContent = listen ? '' : e.p;
    $('#spHide').classList.toggle('hidden', !listen);
    $('#spHide').textContent = '听发音，写出这个单词，听不清可多点几次';

    var inp = $('#spInput');
    inp.value = '';
    inp.className = 'sp-input';
    inp.disabled = false;
    $('#spFb').innerHTML = '';
    var check = $('#spCheck');
    check.textContent = '检查';
    check.classList.remove('hidden');
    $('#spReveal').classList.remove('hidden');

    // 提示占位
    var mask = $('#spMask');
    if (S.hint === 'none') {
      mask.innerHTML = '';
      mask.classList.add('hidden');
    } else {
      mask.classList.remove('hidden');
      var n = e.w.length;
      var cells = [];
      for (var i = 0; i < n; i++) {
        if (i === 0 && S.hint === 'first') cells.push('<span class="cell">' + esc(e.w[0]) + '</span>');
        else cells.push('<span class="cell"></span>');
      }
      mask.innerHTML = cells.join('');
    }

    if (listen) {
      speak(e.w);
    }
    setTimeout(function () {
      if (!S.judged) inp.focus();
    }, 60);
  }

  function shake() {
    var inp = $('#spInput');
    inp.classList.remove('shake');
    void inp.offsetWidth;
    inp.classList.add('shake');
  }

  function submit() {
    if (!S.cur || S.judged) return;
    var val = $('#spInput').value;
    if (!val.trim()) { shake(); return; }
    judge(norm(val));
  }

  function reveal() {
    if (!S.cur || S.judged) return;
    judge(null);
  }

  function diffHtml(answer, mine) {
    var a = String(answer);
    if (mine == null) return esc(a);
    var i = 0, j = a.length, k = mine.length;
    while (i < a.length && i < mine.length && a[i].toLowerCase() === mine[i].toLowerCase()) i++;
    while (j > i && k > i && a[j - 1].toLowerCase() === mine[k - 1].toLowerCase()) { j--; k--; }
    return esc(a.slice(0, i)) + '<em>' + esc(a.slice(i, j)) + '</em>' + esc(a.slice(j));
  }

  function judge(val) {
    var e = S.cur;
    S.judged = true;
    var ok = val !== null && accept(e).indexOf(val) >= 0;
    var inp = $('#spInput');
    inp.disabled = true;

    if (ok) {
      inp.classList.add('ok');
      S.ok++;
      $('#spOk').textContent = S.ok;
      $('#spFb').innerHTML = '<div class="yes">✓ 正确</div>';
      S.answers.push({ w: e.w, p: e.p, cn: e.cn, ok: true, mine: val });
      speak(e.w);
      setTimeout(function () {
        if (S.judged) next();
      }, 640);
    } else {
      inp.classList.add('bad');
      S.answers.push({ w: e.w, p: e.p, cn: e.cn, ok: false, mine: val });
      $('#spFb').innerHTML =
        '<div class="no">✗ ' + (val === null ? '已看答案' : '拼写不对') + '</div>' +
        '<div>正确答案<span class="ans">' + diffHtml(e.w, val) + '</span></div>' +
        (val !== null && val !== '' ? '<div class="mine">你写的是 <s>' + esc(val) + '</s></div>' : '') +
        (S.mode === 'listen' ? '<div class="mine">' + esc(e.p) + ' ' + esc(e.cn) + '</div>' : '');
      addWrong(e);
      $('#spCheck').textContent = '下一词 →';
      $('#spReveal').classList.add('hidden');
      if (S.mode === 'listen') speak(e.w);
    }
  }

  function next() {
    if (S.done) return;
    if (S.idx + 1 >= S.queue.length) return finish(false);
    S.idx++;
    renderQuestion();
  }

  function finish(early) {
    if (S.done) return;
    S.done = true;
    stopClock();
    var used = Date.now() - S.startedAt;
    var total = S.answers.length;
    var ok = S.answers.filter(function (a) { return a.ok; }).length;
    var skipped = S.queue.length - total;
    S.early = !!early;

    if (total > 0) {
      pushHist({
        at: Date.now(), level: S.level, mode: S.mode,
        total: total, ok: ok, sec: Math.round(used / 1000)
      });
    }

    var pct = total ? Math.round(ok / total * 100) : 0;
    $('#spResultHead').innerHTML =
      '<div class="score-ring" style="--p:' + pct + '%"><div>' +
        '<div class="n">' + pct + '</div><div class="u">正确率 %</div>' +
      '</div></div>' +
      '<div class="score-meta">' +
        '<h2>拼写练习 · ' + esc(LEVEL_NAME[S.level] || '') + '</h2>' +
        '<p>共 ' + total + ' 词 · 答对 ' + ok + ' · 答错 ' + (total - ok) +
          ' · 用时 ' + mmss(used) + (skipped > 0 ? ' · 未作答 ' + skipped : '') + '</p>' +
        '<div class="rs-split">' +
          '<span class="drill-tag">' + esc(MODE_NAME[S.mode] || '') + '</span>' +
          '<span class="drill-tag src">平均每题 ' + (total ? (used / total / 1000).toFixed(1) : '0') + ' 秒</span>' +
          (ok === total && total ? '<span class="drill-tag src">全对，很稳</span>' : '') +
        '</div>' +
      '</div>';

    var wrongs = S.answers.filter(function (a) { return !a.ok; });
    if (wrongs.length) {
      $('#spReview').innerHTML = '<h3>这组拼错的词（' + wrongs.length + '）</h3>' +
        wrongs.map(function (a) {
          return '<div class="rw" data-say="' + esc(a.w) + '" style="cursor:pointer">' +
            '<span class="w">' + esc(a.w) + '</span>' +
            '<span class="c">' + esc((a.p ? a.p + ' ' : '') + (a.cn || '')) + '</span>' +
            '<span class="mine">' + (a.mine ? '你写：' + esc(a.mine) : '已看答案') + '</span>' +
            '</div>';
        }).join('') +
        '<p class="sp-hintline">点词可听发音。这些词已进错词本。</p>';
      $('#btnRetryWrong').classList.remove('hidden');
    } else {
      $('#spReview').innerHTML = '<h3>全部拼对</h3><p class="sp-hintline">这一组没有错词。换一组继续，或去错词本看看之前的积累。</p>';
      $('#btnRetryWrong').classList.add('hidden');
    }

    show('result');
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    $('#lvChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-lv]');
      if (!b) return;
      S.level = b.getAttribute('data-lv');
      saveCfg(); renderPick();
    });
    $('#modeChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]');
      if (!b) return;
      S.mode = b.getAttribute('data-mode');
      saveCfg(); renderPick();
    });
    $('#numChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-n]');
      if (!b) return;
      S.n = parseInt(b.getAttribute('data-n'), 10) || 20;
      saveCfg(); renderPick();
    });
    $('#hintChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-hint]');
      if (!b) return;
      S.hint = b.getAttribute('data-hint');
      saveCfg(); renderPick();
    });

    $('#btnStart').addEventListener('click', function () { start({}); });

    $('#wrongBox').addEventListener('click', function (e) {
      var b = e.target.closest('[data-say]');
      if (b) speak(b.getAttribute('data-say'));
    });

    $('#btnPracticeWrong').addEventListener('click', function () {
      var list = wrongList();
      if (!list.length) return;
      var words = shuffle(list).slice(0, 50).sort(function (a, b) { return (b.times || 0) - (a.times || 0); });
      start({ words: words });
    });

    $('#btnClearWrong').addEventListener('click', function () {
      if (!window.confirm('清空错词本？此操作不可撤销。')) return;
      saveWrong({});
      renderPick();
    });

    $('#spCheck').addEventListener('click', function () {
      if (S.judged) next(); else submit();
    });
    $('#spReveal').addEventListener('click', reveal);
    $('#spSpeak').addEventListener('click', function () {
      if (!S.cur) return;
      if (!speak(S.cur.w)) $('#spFb').innerHTML = '<div class="mine">当前浏览器不支持语音合成，可以看答案里的拼写。</div>';
    });
    $('#spQuit').addEventListener('click', function () {
      if (S.answers.length === 0 && !S.judged) { renderPick(); return; }
      if (!window.confirm('结束本组？已作答的会记入结果。')) return;
      finish(true);
    });

    $('#spInput').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (S.judged) next(); else submit();
    });

    $('#btnAgain').addEventListener('click', function () { start({}); });
    $('#btnRetryWrong').addEventListener('click', function () {
      var wrongs = S.answers.filter(function (a) { return !a.ok; });
      if (!wrongs.length) return;
      var items = loadWrong();
      var words = wrongs.map(function (a) {
        var it = items[a.w];
        return it ? { w: it.w, p: it.p, cn: it.cn } : { w: a.w, p: a.p, cn: a.cn };
      });
      start({ words: words });
    });
    $('#btnBack').addEventListener('click', function () { renderPick(); });

    $('#spReview').addEventListener('click', function (e) {
      var r = e.target.closest('[data-say]');
      if (r) speak(r.getAttribute('data-say'));
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    loadCfg();
    bind();
    renderPick();

    var q = new URLSearchParams(location.search);
    var lv = q.get('level');
    if (lv === 'cet4' || lv === 'cet6' || lv === 'mix') S.level = lv;
    var md = q.get('mode');
    if (md === 'cn' || md === 'listen') S.mode = md;
    var n = parseInt(q.get('n'), 10);
    if (NUM_CHOICES.indexOf(n) >= 0) S.n = n;
    renderPick();

    if (q.get('wrong') === '1') {
      var list = wrongList();
      if (list.length) start({ words: shuffle(list).slice(0, 50) });
    } else if (q.get('auto') === '1') {
      start({});
    }
  }

  // 供自测与外部调用
  window.SelfTestSpell = {
    state: S,
    start: start,
    finish: finish,
    pickWords: pickWords,
    wrongList: wrongList,
    loadWrong: loadWrong,
    judge: judge,
    speak: speak,
    renderPick: renderPick
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
