/* 六级写作范文浏览页 */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  var DATA = window.CET_ESSAYS || [];
  var K_CN = 'essay6_cn';
  var S = { pid: 'all', kw: '', cn: true };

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
    if (String(e.topic).toLowerCase().indexOf(k) >= 0) return true;
    if (String(e.label).toLowerCase().indexOf(k) >= 0) return true;
    if (String(e.opening).toLowerCase().indexOf(k) >= 0) return true;
    return e.paras.some(function (p) {
      return String(p.en).toLowerCase().indexOf(k) >= 0 || String(p.cn).indexOf(k) >= 0;
    });
  }

  /* ---------- 渲染 ---------- */
  function renderChips() {
    var exam = DATA.filter(function (e) { return e.kind !== 'topic'; });
    var topic = DATA.filter(function (e) { return e.kind === 'topic'; });

    var chipOf = function (e) {
      return '<button class="chip' + (S.pid === e.pid ? ' on' : '') + '" data-pid="' + e.pid + '" title="' + esc(e.topic) + '">'
        + esc(shortLabel(e)) + '</button>';
    };

    $('#esChips').innerHTML = '<button class="chip' + (S.pid === 'all' ? ' on' : '') + '" data-pid="all">全部 ' + DATA.length + '</button>'
      + exam.map(chipOf).join('');
    var box = $('#esChipsT');
    if (box) box.innerHTML = topic.map(chipOf).join('');
  }

  function cardHTML(e, kw) {
    var paras = e.paras.map(function (p, i) {
      return '<section class="es-para">'
        + '<div class="es-fn"><span class="es-n">' + (i + 1) + '</span>' + esc(p.fn) + '</div>'
        + '<p class="es-en">' + hl(p.en, kw) + '</p>'
        + '<p class="es-cn">' + hl(p.cn, kw) + '</p>'
        + '</section>';
    }).join('');

    var skel = (e.skeleton || []).map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('<i>→</i>');
    var isTopic = e.kind === 'topic';

    return '<article class="es-card' + (isTopic ? ' es-topic' : '') + '" id="es-' + e.pid + '">'
      + '<div class="es-cardhead">'
      +   '<div class="es-titles">'
      +     '<h2>' + hl(e.topic, kw) + '</h2>'
      +     '<div class="es-meta">'
      +       '<span class="es-tag' + (isTopic ? ' topic' : '') + '">' + esc(e.label) + '</span>'
      +       '<span>' + e.words + ' 词</span>'
      +       '<span>' + e.paras.length + ' 段</span>'
      +     '</div>'
      +   '</div>'
      +   '<div class="es-skel">' + skel + '</div>'
      + '</div>'
      + '<div class="es-opening' + (isTopic ? ' is-topic' : '') + '"><span>' + (isTopic ? '开头句（示范）' : '题目给定首句') + '</span><p>' + hl(e.opening, kw) + '</p></div>'
      + '<div class="es-body">' + paras + '</div>'
      + '</article>';
  }

  function render() {
    var kw = S.kw.trim();
    var list = DATA.filter(function (e) { return (S.pid === 'all' || e.pid === S.pid) && match(e, kw); });

    $('#esList').innerHTML = list.map(function (e) { return cardHTML(e, kw); }).join('');
    $('#esEmpty').classList.toggle('hidden', list.length > 0);

    var words = 0;
    list.forEach(function (e) { words += e.words; });
    $('#esStat').textContent = list.length + ' 篇 · 共 ' + words + ' 词 · 平均 ' + (list.length ? Math.round(words / list.length) : 0) + ' 词';

    document.body.classList.toggle('es-hide-cn', !S.cn);
  }

  function applyCn() {
    document.body.classList.toggle('es-hide-cn', !S.cn);
    var box = $('#esCn');
    if (box) box.checked = S.cn;
  }

  /* ---------- 事件 ---------- */
  function bind() {
    $('#esBar').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pid]');
      if (!b) return;
      S.pid = b.dataset.pid;
      renderChips();
      render();
      if (S.pid !== 'all') {
        var el = $('#es-' + S.pid);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    var timer = null;
    $('#esSearch').addEventListener('input', function (ev) {
      S.kw = ev.target.value;
      clearTimeout(timer);
      timer = setTimeout(render, 120);
    });

    $('#esSearch').addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.target.value = ''; S.kw = ''; render(); }
    });

    $('#esClear').addEventListener('click', function () {
      $('#esSearch').value = '';
      S.kw = '';
      render();
    });

    $('#esCn').addEventListener('change', function (ev) {
      S.cn = ev.target.checked;
      try { localStorage.setItem(K_CN, S.cn ? '1' : '0'); } catch (e) {}
      applyCn();
    });

    /* 点结构骨架里的某一环，滚到对应段落并短暂高亮 */
    $('#esList').addEventListener('click', function (ev) {
      var card = ev.target.closest('.es-card');
      if (!card || !ev.target.closest('.es-skel span')) return;
      var idx = Array.prototype.indexOf.call(card.querySelectorAll('.es-skel span'), ev.target.closest('span'));
      var para = card.querySelectorAll('.es-para')[idx];
      if (!para) return;
      para.scrollIntoView({ behavior: 'smooth', block: 'center' });
      para.classList.add('flash');
      setTimeout(function () { para.classList.remove('flash'); }, 1400);
    });
  }

  /* ---------- 初始化 ---------- */
  function init() {
    if (!DATA.length) {
      $('#esList').innerHTML = '<div class="empty">范文数据没加载出来，请确认 data/essays.js 存在。</div>';
      return;
    }

    try {
      var saved = localStorage.getItem(K_CN);
      if (saved === '0') S.cn = false;
    } catch (e) {}

    var qs = new URLSearchParams(location.search);
    var pid = qs.get('pid');
    if (pid && DATA.some(function (e) { return e.pid === pid; })) S.pid = pid;

    applyCn();
    renderChips();
    render();
    bind();

    if (S.pid !== 'all') {
      var el = $('#es-' + S.pid);
      if (el) el.scrollIntoView({ block: 'start' });
    }
  }

  window.SelfTestEssay = {
    state: S, render: render, DATA: DATA, match: match, shortLabel: shortLabel
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
