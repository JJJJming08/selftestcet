/* 四六级翻译例库：逐句对照 + 遮住译文自测 */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  var DATA = window.CET_TRANS || [];
  var K_HIDE = 'trans6_hide';
  var S = { pid: 'all', level: 'all', kw: '', hide: false };

  var LEVEL_NAME = { 6: '六级', 4: '四级' };

  /* ---------- 工具 ---------- */
  function shortLabel(e) {
    if (e.short) return e.short;
    var m = String(e.label).match(/(\d{4})年(\d+)月.*?第(\d)套/);
    if (!m) return e.label;
    return m[1].slice(2) + '年' + m[2] + '月' + ('①②③'[Number(m[3]) - 1] || '');
  }

  function hl(text, kw) {
    var t = esc(text);
    if (!kw) return t;
    var safe = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return t.replace(new RegExp('(' + safe + ')', 'gi'), '<mark>$1</mark>');
    } catch (err) {
      return t;
    }
  }

  function match(e, kw) {
    if (!kw) return true;
    var k = kw.toLowerCase();
    var hit = function (s) { return String(s == null ? '' : s).toLowerCase().indexOf(k) >= 0; };
    if (hit(e.topic) || hit(e.label) || hit(e.short) || hit(e.cn)) return true;
    if (e.sents.some(function (s) { return hit(s.cn) || hit(s.en); })) return true;
    if (e.chunks.some(function (c) { return hit(c.cn) || hit(c.en); })) return true;
    return (e.tips || []).some(hit);
  }

  /* ---------- 渲染 ---------- */
  function renderChips() {
    var n6 = DATA.filter(function (e) { return e.level === 6; }).length;
    var n4 = DATA.length - n6;

    var lv = [
      { v: 'all', t: '全部 ' + DATA.length },
      { v: '6', t: '六级 ' + n6 },
      { v: '4', t: '四级 ' + n4 }
    ];
    $('#trLevel').innerHTML = lv.map(function (x) {
      return '<button class="chip' + (S.level === x.v ? ' on' : '') + '" data-level="' + x.v + '">' + esc(x.t) + '</button>';
    }).join('');

    var pool = DATA.filter(function (e) { return S.level === 'all' || String(e.level) === S.level; });
    $('#trChips').innerHTML = '<button class="chip' + (S.pid === 'all' ? ' on' : '') + '" data-pid="all">本级别全部 ' + pool.length + '</button>'
      + pool.map(function (e) {
        return '<button class="chip' + (S.pid === e.pid ? ' on' : '') + '" data-pid="' + e.pid + '" title="' + esc(e.topic) + '">'
          + esc(shortLabel(e)) + '</button>';
      }).join('');
  }

  function cardHTML(e, kw) {
    var sents = e.sents.map(function (s, i) {
      return '<div class="tr-sent" data-i="' + i + '">'
        + '<span class="tr-no">' + (i + 1) + '</span>'
        + '<div class="tr-lines">'
        +   '<p class="tr-cn">' + hl(s.cn, kw) + '</p>'
        +   '<p class="tr-en" tabindex="0" role="button" aria-label="显示第 ' + (i + 1) + ' 句参考译文">' + hl(s.en, kw) + '</p>'
        + '</div>'
        + '</div>';
    }).join('');

    var chunks = e.chunks.map(function (c) {
      return '<li><b>' + hl(c.cn, kw) + '</b><i>→</i><span>' + hl(c.en, kw) + '</span></li>';
    }).join('');

    var tips = (e.tips || []).map(function (t) {
      return '<li>' + hl(t, kw) + '</li>';
    }).join('');

    return '<article class="tr-card" id="tr-' + e.pid + '" data-pid="' + e.pid + '">'
      + '<div class="tr-cardhead">'
      +   '<div class="tr-titles">'
      +     '<h2>' + hl(e.topic, kw) + '</h2>'
      +     '<div class="tr-meta">'
      +       '<span class="tr-tag">' + esc(e.label) + '</span>'
      +       '<span class="tr-lv' + (e.level === 4 ? ' lv4' : '') + '">' + LEVEL_NAME[e.level] + '</span>'
      +       '<span>' + e.cjk + ' 字</span>'
      +       '<span>' + e.sents.length + ' 句</span>'
      +       '<span>译文 ' + e.words + ' 词</span>'
      +     '</div>'
      +   '</div>'
      +   '<button class="btn small tr-expand" data-act="expand"' + (S.hide ? '' : ' hidden') + '>显示本篇译文</button>'
      + '</div>'
      + '<div class="tr-src"><span>中文原文</span><p>' + hl(e.cn, kw) + '</p></div>'
      + '<div class="tr-body">' + sents + '</div>'
      + '<div class="tr-block"><span class="tr-sub">得分词块</span><ul class="tr-chunks">' + chunks + '</ul></div>'
      + (tips ? '<div class="tr-block"><span class="tr-sub">句式提示</span><ul class="tr-tips">' + tips + '</ul></div>' : '')
      + '</article>';
  }

  function render() {
    var kw = S.kw.trim();
    var list = DATA.filter(function (e) {
      if (S.level !== 'all' && String(e.level) !== S.level) return false;
      return (S.pid === 'all' || e.pid === S.pid) && match(e, kw);
    });

    $('#trList').innerHTML = list.map(function (e) { return cardHTML(e, kw); }).join('');
    $('#trEmpty').classList.toggle('hidden', list.length > 0);

    var sents = 0, words = 0;
    list.forEach(function (e) { sents += e.sents.length; words += e.words; });
    $('#trStat').textContent = list.length + ' 篇 · ' + sents + ' 句 · 参考译文共 ' + words + ' 词';

    document.body.classList.toggle('tr-hide', S.hide);
    var hint = $('#trHint');
    if (hint) hint.classList.toggle('hidden', !S.hide);
  }

  function applyHide() {
    document.body.classList.toggle('tr-hide', S.hide);
    var box = $('#trHide');
    if (box) box.checked = S.hide;
    var hint = $('#trHint');
    if (hint) hint.classList.toggle('hidden', !S.hide);
    $$('.tr-expand').forEach(function (b) { b.hidden = !S.hide; });
  }

  /* ---------- 事件 ---------- */
  function bind() {
    $('#trBar').addEventListener('click', function (ev) {
      var lv = ev.target.closest('[data-level]');
      if (lv) {
        S.level = lv.dataset.level;
        S.pid = 'all';
        renderChips();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var b = ev.target.closest('[data-pid]');
      if (!b) return;
      S.pid = b.dataset.pid;
      renderChips();
      render();
      if (S.pid !== 'all') {
        var el = $('#tr-' + S.pid);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    var timer = null;
    $('#trSearch').addEventListener('input', function (ev) {
      S.kw = ev.target.value;
      clearTimeout(timer);
      timer = setTimeout(render, 120);
    });
    $('#trSearch').addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.target.value = ''; S.kw = ''; render(); }
    });
    $('#trClear').addEventListener('click', function () {
      $('#trSearch').value = '';
      S.kw = '';
      render();
    });

    $('#trHide').addEventListener('change', function (ev) {
      S.hide = ev.target.checked;
      try { localStorage.setItem(K_HIDE, S.hide ? '1' : '0'); } catch (e) {}
      applyHide();
    });

    /* 遮住译文时：点一句显示一句；点整篇按钮全部显示 */
    $('#trList').addEventListener('click', function (ev) {
      var card = ev.target.closest('.tr-card');
      if (!card) return;
      if (ev.target.closest('[data-act="expand"]')) {
        $$('.tr-sent').forEach(function (n) {
          if (card.contains(n)) n.classList.add('on');
        });
        return;
      }
      if (!S.hide) return;
      var row = ev.target.closest('.tr-sent');
      if (row && card.contains(row)) row.classList.toggle('on');
    });

    $('#trList').addEventListener('keydown', function (ev) {
      if (!S.hide) return;
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var row = ev.target.closest('.tr-sent');
      if (!row) return;
      ev.preventDefault();
      row.classList.toggle('on');
    });
  }

  /* ---------- 初始化 ---------- */
  function init() {
    if (!DATA.length) {
      $('#trList').innerHTML = '<div class="empty">例库数据没加载出来，请确认 data/trans.js 存在。</div>';
      return;
    }

    try {
      if (localStorage.getItem(K_HIDE) === '1') S.hide = true;
    } catch (e) {}

    var qs = new URLSearchParams(location.search);
    var lv = qs.get('level');
    if (lv === '4' || lv === '6') S.level = lv;
    var pid = qs.get('pid');
    if (pid && DATA.some(function (e) { return e.pid === pid; })) {
      S.pid = pid;
      var one = DATA.filter(function (e) { return e.pid === pid; })[0];
      if (one) S.level = String(one.level);
    }
    if (qs.get('hide') === '1') S.hide = true;

    renderChips();
    render();
    applyHide();
    bind();

    if (S.pid !== 'all') {
      var el = $('#tr-' + S.pid);
      if (el) el.scrollIntoView({ block: 'start' });
    }
  }

  window.SelfTestTrans = {
    state: S, render: render, DATA: DATA, match: match, shortLabel: shortLabel,
    levelName: LEVEL_NAME
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
