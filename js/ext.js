/* 跨考试拓展：22 个专题（词汇 / 阅读 / 写作 / 翻译 / 听力 / 口语），考试 + 模块筛选、搜索、遮住答案自测 */
(function () {
  'use strict';

  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  var D = window.CET_EXT || { exams: [], modules: [], blocks: [] };
  var EX = {}, MOD = {};
  D.exams.forEach(function (x) { EX[x.id] = x; });
  D.modules.forEach(function (x) { MOD[x.id] = x; });

  var K_HIDE = 'ext6_hide';
  var S = { exam: 'all', module: 'all', kw: '', hide: false };

  /* ---------- 文本工具 ---------- */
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

  function rich(text, kw) {
    return hl(text, kw).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function hay(b) {
    var a = [b.title, b.scenario, (b.intro || []).join(' '), b.quote || '', (b.tips || []).join(' ')];
    a.push((b.exams || []).map(function (id) { return EX[id] ? EX[id].name + ' ' + EX[id].full : id; }).join(' '));
    a.push(MOD[b.module] ? MOD[b.module].name : '');
    (b.sections || []).forEach(function (s) {
      a.push(s.head || '', s.q || '', s.a || '', s.note || '');
      (s.cols || []).forEach(function (c) { a.push(c); });
      (s.rows || []).forEach(function (r) {
        if (Array.isArray(r)) a.push(r.join(' '));
        else a.push(String(r));
      });
      (s.groups || []).forEach(function (g) { a.push(g.name + ' ' + (g.words || []).join(' ')); });
      (s.items || []).forEach(function (it) {
        if (typeof it === 'string') { a.push(it); return; }
        a.push(it.q || '', it.a || '', (it.pts || []).join(' '));
      });
    });
    return a.join('\n').toLowerCase();
  }

  function match(b, kw) {
    if (!kw) return true;
    return hay(b).indexOf(kw.toLowerCase()) >= 0;
  }

  /* ---------- 筛选条 ---------- */
  function renderChips() {
    var inExam = D.blocks.filter(function (b) {
      return S.exam === 'all' || b.exams.indexOf(S.exam) >= 0;
    });

    var examHtml = '<button class="chip' + (S.exam === 'all' ? ' on' : '') + '" data-exam="all">全部 ' + D.blocks.length + '</button>';
    examHtml += D.exams.map(function (e) {
      var n = D.blocks.filter(function (b) { return b.exams.indexOf(e.id) >= 0; }).length;
      return '<button class="chip' + (S.exam === e.id ? ' on' : '') + '" data-exam="' + e.id + '" title="' + esc(e.full) + '">'
        + esc(e.name) + ' ' + n + '</button>';
    }).join('');
    $('#extExam').innerHTML = examHtml;

    var modHtml = '<button class="chip' + (S.module === 'all' ? ' on' : '') + '" data-mod="all">全部 ' + inExam.length + '</button>';
    modHtml += D.modules.map(function (m) {
      var n = inExam.filter(function (b) { return b.module === m.id; }).length;
      return '<button class="chip' + (S.module === m.id ? ' on' : '') + '" data-mod="' + m.id + '">'
        + esc(m.name) + ' ' + n + '</button>';
    }).join('');
    $('#extMod').innerHTML = modHtml;
  }

  /* ---------- 区块渲染 ---------- */
  function renderRows(sec, kw) {
    var hide = sec.hide || [];
    var th = sec.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('');
    var tr = sec.rows.map(function (r) {
      return '<tr>' + r.map(function (c, ci) {
        var inner = rich(c, kw);
        if (hide.indexOf(ci) >= 0) inner = '<span class="ext-ans">' + inner + '</span>';
        return '<td data-label="' + esc(sec.cols[ci]) + '">' + inner + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="ext-sec"><span class="ext-sub">' + esc(sec.head) + '</span>'
      + '<div class="ext-tblwrap"><table class="ext-table"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table></div></div>';
  }

  function renderPairs(sec, kw) {
    var head = '';
    if (sec.q || sec.a) {
      head = '<div class="ext-pairhd"><span>' + esc(sec.q || '') + '</span><span>' + esc(sec.a || '') + '</span></div>';
    }
    var li = sec.rows.map(function (r) {
      return '<li class="ext-pair"><span class="ext-pq">' + rich(r[0], kw) + '</span>'
        + '<span class="ext-pa"><span class="ext-ans" tabindex="0" role="button" aria-label="显示答案">' + rich(r[1], kw) + '</span></span></li>';
    }).join('');
    return '<div class="ext-sec"><span class="ext-sub">' + esc(sec.head) + '</span>'
      + head + '<ul class="ext-pairs">' + li + '</ul></div>';
  }

  function renderGroups(sec, kw) {
    var gs = sec.groups.map(function (g) {
      var ws = (g.words || []).map(function (w) { return '<span>' + rich(w, kw) + '</span>'; }).join('');
      return '<div class="ext-group"><span class="ext-gname">' + esc(g.name) + '</span><div class="ext-gwords">' + ws + '</div></div>';
    }).join('');
    return '<div class="ext-sec"><span class="ext-sub">' + esc(sec.head) + '</span><div class="ext-groups">' + gs + '</div></div>';
  }

  function renderSamples(sec, kw, block) {
    var label = block && block.module === 'translation' ? '参考译文与采分点' : '示范';
    var its = sec.items.map(function (it, i) {
      var pts = (it.pts || []).length
        ? '<ul class="ext-pts">' + it.pts.map(function (p) { return '<li>' + rich(p, kw) + '</li>'; }).join('') + '</ul>'
        : '';
      return '<div class="ext-sample">'
        + '<div class="ext-sq"><span class="ext-sno">' + (i + 1) + '</span><p>' + rich(it.q, kw) + '</p></div>'
        + '<div class="ext-sa"><span class="ext-sa-lb">' + label + '</span>'
        + '<div class="ext-ans ext-sbody" tabindex="0" role="button" aria-label="显示' + label + '">'
        + '<p class="ext-at">' + rich(it.a, kw) + '</p>' + pts + '</div></div>'
        + '</div>';
    }).join('');
    var note = sec.note ? '<p class="ext-snote">' + esc(sec.note) + '</p>' : '';
    return '<div class="ext-sec"><span class="ext-sub">' + esc(sec.head) + '</span>' + note
      + '<div class="ext-samples">' + its + '</div></div>';
  }

  function renderList(sec, kw, kind) {
    var items = sec.items.map(function (x) { return '<li>' + rich(x, kw) + '</li>'; }).join('');
    var tag = kind === 'steps' ? 'ol' : 'ul';
    var cls = kind === 'steps' ? 'ext-steps' : 'ext-points';
    return '<div class="ext-sec"><span class="ext-sub">' + esc(sec.head) + '</span>'
      + '<' + tag + ' class="' + cls + '">' + items + '</' + tag + '></div>';
  }

  function renderSection(sec, kw, block) {
    switch (sec.kind) {
      case 'rows': return renderRows(sec, kw);
      case 'pairs': return renderPairs(sec, kw);
      case 'groups': return renderGroups(sec, kw);
      case 'samples': return renderSamples(sec, kw, block);
      case 'steps': return renderList(sec, kw, 'steps');
      case 'points': return renderList(sec, kw, 'points');
      default: return '';
    }
  }

  function cardHTML(b, kw) {
    var tags = '<span class="ext-mod">' + esc(MOD[b.module] ? MOD[b.module].name : b.module) + '</span>'
      + b.exams.map(function (id) {
        var e = EX[id] || { name: id, full: id };
        return '<span class="ext-tag ex-' + esc(id) + '" title="' + esc(e.full) + '">' + esc(e.name) + '</span>';
      }).join('');

    var intro = (b.intro || []).map(function (p) { return '<p class="ext-p">' + rich(p, kw) + '</p>'; }).join('');
    var quote = b.quote
      ? '<div class="ext-quote"><span>例句</span><p>' + rich(b.quote, kw) + '</p></div>'
      : '';
    var secs = (b.sections || []).map(function (s) { return renderSection(s, kw, b); }).join('');
    var tips = (b.tips || []).length
      ? '<div class="ext-sec ext-tipsex"><span class="ext-sub">提示</span><ul class="ext-tips">'
        + b.tips.map(function (t) { return '<li>' + rich(t, kw) + '</li>'; }).join('') + '</ul></div>'
      : '';

    return '<article class="ext-card" id="ext-' + esc(b.id) + '" data-id="' + esc(b.id) + '" data-module="' + esc(b.module) + '" data-exams="' + esc(b.exams.join(',')) + '">'
      + '<div class="ext-head">'
      +   '<div class="ext-ht">'
      +     '<div class="ext-tags">' + tags + '</div>'
      +     '<h2>' + rich(b.title, kw) + '</h2>'
      +     '<p class="ext-sc"><b>适用场景</b>' + rich(b.scenario, kw) + '</p>'
      +   '</div>'
      +   '<button class="btn small ext-expand" data-act="expand" type="button"' + (S.hide ? '' : ' hidden') + '>显示本篇答案</button>'
      + '</div>'
      + '<div class="ext-intro">' + intro + '</div>'
      + quote + secs + tips
      + '</article>';
  }

  /* ---------- 渲染列表 ---------- */
  function render() {
    var kw = S.kw.trim();
    var list = D.blocks.filter(function (b) {
      if (S.exam !== 'all' && b.exams.indexOf(S.exam) < 0) return false;
      if (S.module !== 'all' && b.module !== S.module) return false;
      return match(b, kw);
    });
    $('#extList').innerHTML = list.map(function (b) { return cardHTML(b, kw); }).join('');
    $('#extEmpty').classList.toggle('hidden', list.length > 0);

    var stat = list.length + ' / ' + D.blocks.length + ' 个专题';
    if (list.length) {
      var exN = {}, modN = {};
      list.forEach(function (b) {
        b.exams.forEach(function (x) { exN[x] = 1; });
        modN[b.module] = 1;
      });
      stat += ' · 覆盖 ' + Object.keys(exN).length + ' 类考试、' + Object.keys(modN).length + ' 个模块';
    }
    $('#extStat').textContent = stat;
    applyHide();
  }

  function applyHide() {
    document.body.classList.toggle('ext-hide', S.hide);
    var box = $('#extHide');
    if (box) box.checked = S.hide;
    var hint = $('#extHint');
    if (hint) hint.classList.toggle('hidden', !S.hide);
    $$('.ext-expand').forEach(function (btn) { btn.hidden = !S.hide; });
  }

  function clearReveals() {
    $$('.ext-ans.on').forEach(function (n) { n.classList.remove('on'); });
  }

  /* ---------- 事件 ---------- */
  function toggleAns(el) {
    if (!S.hide) return;
    el.classList.toggle('on');
  }

  function bind() {
    $('#extBar').addEventListener('click', function (ev) {
      var ex = ev.target.closest('[data-exam]');
      if (ex) {
        S.exam = ex.dataset.exam;
        S.module = 'all';
        renderChips();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var mo = ev.target.closest('[data-mod]');
      if (!mo) return;
      S.module = mo.dataset.mod;
      renderChips();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    var timer = null;
    $('#extSearch').addEventListener('input', function (ev) {
      S.kw = ev.target.value;
      clearTimeout(timer);
      timer = setTimeout(render, 120);
    });
    $('#extSearch').addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.target.value = ''; S.kw = ''; render(); }
    });
    $('#extClear').addEventListener('click', function () {
      $('#extSearch').value = '';
      S.kw = '';
      render();
    });

    $('#extHide').addEventListener('change', function (ev) {
      S.hide = ev.target.checked;
      try { localStorage.setItem(K_HIDE, S.hide ? '1' : '0'); } catch (e) {}
      clearReveals();
      applyHide();
    });

    $('#extList').addEventListener('click', function (ev) {
      var exp = ev.target.closest('[data-act="expand"]');
      if (exp) {
        var card = exp.closest('.ext-card');
        if (card) $$('.ext-ans', card).forEach(function (n) { n.classList.add('on'); });
        return;
      }
      if (!S.hide) return;
      var ans = ev.target.closest('.ext-ans');
      if (ans) toggleAns(ans);
    });

    $('#extList').addEventListener('keydown', function (ev) {
      if (!S.hide) return;
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var ans = ev.target.closest('.ext-ans');
      if (!ans || !ans.hasAttribute('tabindex')) return;
      ev.preventDefault();
      toggleAns(ans);
    });
  }

  /* ---------- 初始化 ---------- */
  function init() {
    if (!D.blocks.length) {
      $('#extList').innerHTML = '<div class="empty">专题数据没加载出来，请确认 data/ext.js 存在。</div>';
      return;
    }

    try { if (localStorage.getItem(K_HIDE) === '1') S.hide = true; } catch (e) {}

    var qs = new URLSearchParams(location.search);
    var ex = qs.get('exam');
    if (ex && EX[ex]) S.exam = ex;
    var mo = qs.get('module');
    if (mo && MOD[mo]) S.module = mo;
    var id = qs.get('id');
    var target = null;
    if (id) {
      target = D.blocks.filter(function (b) { return b.id === id; })[0] || null;
      if (target) {
        var visible = (S.exam === 'all' || target.exams.indexOf(S.exam) >= 0)
          && (S.module === 'all' || target.module === S.module);
        if (!visible) { S.exam = 'all'; S.module = 'all'; }
      }
    }
    if (qs.get('hide') === '1') S.hide = true;

    renderChips();
    render();
    bind();

    if (target) {
      var el = $('#ext-' + id);
      if (el) el.scrollIntoView({ block: 'start' });
    }
  }

  window.SelfTestExt = {
    state: S, DATA: D, ex: EX, mod: MOD, render: render, match: match, hay: hay
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
