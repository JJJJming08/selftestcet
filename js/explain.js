/* 答案解析浏览页：按级别 / 套卷 / 题型翻看全部题目的答案与解析，支持跨卷搜索。
   数据来自 data/papers.js（window.__PAPERS），本页只读，不写作答状态。 */
(function () {
  'use strict';

  const PAPERS = window.__PAPERS || [];

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const FIELD_LABEL = {
    '定位': '定位句', '信号': '信号词', '替换': '同义替换', '排除': '干扰项排除',
    '词性槽': '词性判断', '依据': '选择依据', '竞争词': '竞争词辨析', '易错': '易错提醒',
    '锚点': '定位锚点', '改写': '同义改写', '辨邻': '邻段辨析',
    '判型': '题型判断', '拆句': '题干拆解', '选项': '选项分析',
    '翻译': '题干翻译', '题目': '题目', '解析': '解析', '分析': '分析'
  };

  const PARTS = {
    listening: '听力理解',
    cloze: '选词填空',
    long: '长篇阅读',
    reading: '仔细阅读',
    writing: '写作',
    translation: '翻译'
  };
  const PART_ORDER = ['listening', 'cloze', 'long', 'reading', 'writing', 'translation'];
  const LEVELS = [['cet6', '六级'], ['cet4', '四级']];

  const S = { level: 'cet6', pid: '', part: 'all', kw: '' };

  /* ---------------- 工具 ---------------- */

  const papersOf = (lv) => PAPERS.filter(p => p.level === lv);
  const paperById = (id) => PAPERS.find(p => p.id === id);

  function clozeSentence(p, no) {
    const txt = (p.cloze.paragraphs || []).join('\n');
    const parts = txt.split(/(?<=[.?!])\s+/);
    const hit = parts.find(x => new RegExp('_{2,}\\s*' + no + '\\s*_{2,}').test(x));
    return hit || '';
  }

  const markBlank = (t) => esc(t).replace(/_{2,}\s*(\d{1,2})\s*_{2,}/g, '<b style="color:#1f5fb0">（$1）</b>');

  function expHtml(explain, skip) {
    const keys = Object.keys(explain || {}).filter(k => k !== skip && String(explain[k] || '').trim());
    if (!keys.length) return '';
    const rows = keys.map(k => `<div class="exp-field"><span class="k">${esc(FIELD_LABEL[k] || k)}</span><div class="v">${esc(explain[k])}</div></div>`).join('');
    return `<div class="exp"><div class="exp-title">解析</div>${rows}</div>`;
  }

  function optsHtml(opts, answer) {
    if (!opts || !opts.length) return '';
    return `<div class="opts">${opts.map(o => `
      <div class="opt ${o.letter === answer ? 'right' : ''}">
        <span class="lt">${esc(o.letter)}</span><span>${esc(o.text)}</span>
        <span class="mark">${o.letter === answer ? '正确答案' : ''}</span>
      </div>`).join('')}</div>`;
  }

  const ansBadge = (a) => `<span class="ex-ans">答案 <b>${esc(a || '-')}</b></span>`;

  function card(id, head, body) {
    return `<div class="ex-card" id="${id}" data-q="${id.replace('q', '')}">
      <div class="ex-card-head"><span class="ex-no">${id.replace('q', '')}</span>${head}<span class="sp"></span>${body.tag || ''}</div>
      ${body.html}
    </div>`;
  }

  /* ---------------- 各题型渲染 ---------------- */

  function partOf(p, part) {
    const tag = '';

    if (part === 'listening') {
      const groups = p.listening || [];
      const n = groups.reduce((s, g) => s + g.questions.length, 0);
      const body = groups.map(g => `
        <div class="ex-intro" style="margin:16px 0 10px;color:#3b4757">${esc(g.intro || ('Questions ' + g.from + ' to ' + g.to))}</div>
        ${g.questions.map(q => {
          const stem = (q.stem || (q.explain && q.explain['题目']) || '').trim();
          return card('q' + q.no,
            ansBadge(q.answer),
            {
              tag,
              html: `${stem ? `<div class="ex-stem">${esc(stem)}</div>` : ''}
                     ${optsHtml(q.options, q.answer)}
                     ${expHtml(q.explain, stem === (q.explain && q.explain['题目']) ? '题目' : '')}`
            });
        }).join('')}`).join('');
      return section('listening', '听力理解', `${n} 题 · Section A/B/C`, body);
    }

    if (part === 'cloze') {
      const c = p.cloze || {};
      const bank = (c.bank || []).map(b => `<span class="${(c.blanks || []).some(x => x.answer === b.letter) ? 'on' : ''}">${esc(b.letter)}. ${esc(b.word)}</span>`).join('');
      const body = `
        <div class="ex-intro">${esc(c.directions || '')}</div>
        <div class="ex-bank">${bank}</div>
        <details style="margin:0 0 12px"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0">展开原文</summary>
          <div class="passage" style="font-size:14.5px;margin-top:8px">${(c.paragraphs || []).map(t => `<p>${markBlank(t)}</p>`).join('')}</div>
        </details>
        ${(c.blanks || []).map(b => {
          const sent = clozeSentence(p, b.no);
          const word = (c.bank || []).find(x => x.letter === b.answer);
          return card('q' + b.no,
            `${ansBadge(b.answer)}${word ? `<span class="ex-ans" style="color:#2c3846;background:#f2f7fd">${esc(word.word)}</span>` : ''}`,
            { tag, html: `${sent ? `<div class="ex-stem">${markBlank(sent)}</div>` : ''}${expHtml(b.explain)}` });
        }).join('')}`;
      return section('cloze', PARTS.cloze, `${(c.blanks || []).length} 题`, body);
    }

    if (part === 'long') {
      const g = p.long || {};
      const paras = g.paragraphs || [];
      const body = `
        <div class="ex-intro">${esc(g.directions || '')}</div>
        <details style="margin:0 0 12px"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0">展开原文段落</summary>
          <div class="paras" style="margin-top:8px">${paras.map(x => `<div class="para"><span class="lt">${esc(x.letter)}</span><div>${esc(x.text)}</div></div>`).join('')}</div>
        </details>
        ${(g.statements || []).map(st => {
          const hit = paras.find(x => x.letter === st.answer);
          return card('q' + st.no,
            ansBadge(st.answer),
            {
              tag,
              html: `<div class="ex-stem">${esc(st.stem || '')}</div>
                     ${hit ? `<div class="ex-intro" style="margin:-4px 0 6px">对应 ${esc(hit.letter)} 段：${esc(hit.text.slice(0, 90))}${hit.text.length > 90 ? '…' : ''}</div>` : ''}
                     ${expHtml(st.explain)}`
            });
        }).join('')}`;
      return section('long', PARTS.long, `${(g.statements || []).length} 题`, body);
    }

    if (part === 'reading') {
      const body = (p.reading || []).map((ps, i) => `
        <div class="ex-intro" style="margin:16px 0 10px;color:#3b4757;font-weight:700">${esc(ps.title || ('Passage ' + (i + 1)))}</div>
        <details style="margin:0 0 12px"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0">展开原文</summary>
          <div class="passage" style="font-size:14.5px;margin-top:8px">${(ps.paragraphs || []).map(t => `<p>${esc(t)}</p>`).join('')}</div>
        </details>
        ${(ps.questions || []).map(q => card('q' + q.no, ansBadge(q.answer), {
          tag,
          html: `${q.stem ? `<div class="ex-stem">${esc(q.stem)}</div>` : ''}${optsHtml(q.options, q.answer)}${expHtml(q.explain)}`
        })).join('')}`).join('');
      const n = (p.reading || []).reduce((s, x) => s + (x.questions || []).length, 0);
      return section('reading', PARTS.reading, `${n} 题 · ${(p.reading || []).length} 篇`, body);
    }

    if (part === 'writing' || part === 'translation') {
      const isW = part === 'writing';
      const d = isW ? p.writing : p.translation;
      const prompt = isW ? (d.directions || '') : (d.paragraphs || []).join('\n');
      const body = `
        <div class="ex-stem" style="color:#1b2430">${esc(prompt)}</div>
        ${d.opening ? `<div class="ex-intro">首句：${esc(d.opening)}</div>` : ''}
        <div class="exp"><div class="exp-title">参考${isW ? '范文' : '译文'}</div>
          <pre class="ex-sample">${esc(d.sample || '（暂无）')}</pre></div>`;
      const anchor = isW ? 'qW' : 'qT';
      return `<section class="ex-sec" id="sec-${part}"><div id="${anchor}" style="scroll-margin-top:250px"></div>
        <div class="ex-sec-head"><h2>${esc(PARTS[part])}</h2><span class="n">${esc(isW ? (d.minWords || 150) + '–' + (d.maxWords || 200) + ' 词' : (d.paragraphs || []).join('').length + ' 字原文')}</span></div>
        ${body}</section>`;
    }

    return '';
  }

  function section(part, title, sub, body) {
    return `<section class="ex-sec" id="sec-${part}">
      <div class="ex-sec-head"><h2>${esc(title)}</h2><span class="n">${esc(sub)}</span></div>
      ${body}
    </section>`;
  }

  /* ---------------- 搜索 ---------------- */

  function eachItem(p, fn) {
    (p.listening || []).forEach(g => (g.questions || []).forEach(q => fn('listening', q, g)));
    (p.cloze && p.cloze.blanks || []).forEach(b => fn('cloze', b, p.cloze));
    (p.long && p.long.statements || []).forEach(s => fn('long', s, p.long));
    (p.reading || []).forEach(ps => (ps.questions || []).forEach(q => fn('reading', q, ps)));
  }

  function haystack(part, it, p) {
    if (part === 'writing' || part === 'translation') {
      const d = part === 'writing' ? p.writing : p.translation;
      return [d.directions, d.opening, (d.paragraphs || []).join(' '), d.sample].join(' ');
    }
    const stem = it.stem || (it.explain && it.explain['题目']) || '';
    return [stem, (it.options || []).map(o => o.text).join(' '),
      it.explain ? Object.values(it.explain).join(' ') : '', it.answer].join(' ');
  }

  function runSearch(kw) {
    const q = kw.trim().toLowerCase();
    if (!q) return [];
    const hits = [];
    PAPERS.forEach(p => {
      ['writing', 'translation'].forEach(part => {
        if (haystack(part, null, p).toLowerCase().includes(q)) {
          hits.push({ p, part, no: part === 'writing' ? 'W' : 'T' });
        }
      });
      eachItem(p, (part, it) => {
        if (haystack(part, it, p).toLowerCase().includes(q)) hits.push({ p, part, no: it.no, it });
      });
    });
    return hits;
  }

  function snippet(part, it, p, kw) {
    let txt = '';
    if (part === 'writing') txt = (p.writing.directions || '');
    else if (part === 'translation') txt = (p.translation.paragraphs || []).join('');
    else txt = it.stem || (it.explain && it.explain['题目']) || Object.values(it.explain || {})[0] || '';
    txt = String(txt).replace(/\s+/g, ' ').trim();
    const i = txt.toLowerCase().indexOf(kw.toLowerCase());
    if (i < 0) return esc(txt.slice(0, 110)) + (txt.length > 110 ? '…' : '');
    const s = Math.max(0, i - 40);
    const seg = txt.slice(s, s + 130);
    const re = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
    return (s > 0 ? '…' : '') + esc(seg).replace(re, m => `<mark>${m}</mark>`) + (s + 130 < txt.length ? '…' : '');
  }

  function renderSearch() {
    const hits = runSearch(S.kw);
    if (!hits.length) {
      return `<div class="ex-empty">没有搜到「${esc(S.kw)}」，换个词试试。</div>`;
    }
    const list = hits.slice(0, 80).map(h => {
      const it = h.it;
      return `<button class="ex-hit" data-goto="${esc(h.p.id)}|${h.part}|${h.no}">
        <span class="h-top">
          <span class="drill-tag">${esc(PARTS[h.part])}</span>
          <span class="drill-tag src">${esc(h.p.label)}</span>
          <span>第 ${esc(h.no)} 题</span>
          <span style="margin-left:auto;color:#17794a;font-weight:700">答案 ${esc(it ? it.answer : '—')}</span>
        </span>
        <span class="h-txt">${snippet(h.part, it, h.p, S.kw)}</span>
      </button>`;
    }).join('');
    return `<div class="ex-hit-list">${list}</div>
      <p class="ex-intro" style="margin-top:12px">共 ${hits.length} 条${hits.length > 80 ? '，只显示前 80 条' : ''}。点任意一条跳到该题原位置。</p>`;
  }

  /* ---------------- 渲染 ---------------- */

  function renderChips() {
    document.getElementById('lvChips').innerHTML = LEVELS.map(([v, n]) =>
      `<button class="chip ${S.level === v ? 'on' : ''}" data-lv="${v}">${n}</button>`).join('');

    const ps = papersOf(S.level);
    document.getElementById('paperChips').innerHTML = ps.map(p =>
      `<button class="chip ${S.pid === p.id ? 'on' : ''}" data-pid="${esc(p.id)}">${esc(p.label)}</button>`).join('');

    document.getElementById('partChips').innerHTML =
      `<button class="chip ${S.part === 'all' ? 'on' : ''}" data-part="all">全部</button>` +
      PART_ORDER.map(k => `<button class="chip ${S.part === k ? 'on' : ''}" data-part="${k}">${PARTS[k]}</button>`).join('');
  }

  function renderRail(p) {
    const rail = document.getElementById('exRail');
    if (!p || S.kw) { rail.innerHTML = ''; return; }
    const nums = [];
    const push = (part, no) => nums.push({ part, no });
    if (S.part === 'all' || S.part === 'listening') (p.listening || []).forEach(g => g.questions.forEach(q => push('listening', q.no)));
    if (S.part === 'all' || S.part === 'cloze') (p.cloze && p.cloze.blanks || []).forEach(b => push('cloze', b.no));
    if (S.part === 'all' || S.part === 'long') (p.long && p.long.statements || []).forEach(s => push('long', s.no));
    if (S.part === 'all' || S.part === 'reading') (p.reading || []).forEach(ps => ps.questions.forEach(q => push('reading', q.no)));
    if (S.part === 'all' || S.part === 'writing') push('writing', 'W');
    if (S.part === 'all' || S.part === 'translation') push('translation', 'T');

    let html = '';
    let lastPart = '';
    nums.forEach(x => {
      if (S.part === 'all' && lastPart && x.part !== lastPart) html += '<div class="rail-sep"></div>';
      lastPart = x.part;
      html += `<button data-scroll="${x.part === 'writing' ? 'qW' : x.part === 'translation' ? 'qT' : 'q' + x.no}">${x.no}</button>`;
    });
    rail.innerHTML = html;
  }

  function render() {
    const ps = papersOf(S.level);
    if (!ps.length) { document.getElementById('exMain').innerHTML = '<div class="ex-empty">题库为空</div>'; return; }
    if (!S.pid || !ps.some(p => p.id === S.pid)) S.pid = ps[0].id;
    const p = paperById(S.pid);

    renderChips();
    renderRail(p);

    const stat = document.getElementById('exStat');
    const total = PAPERS.reduce((s, x) => s + x.listening.reduce((a, g) => a + g.questions.length, 0)
      + x.cloze.blanks.length + x.long.statements.length + x.reading.reduce((a, r) => a + r.questions.length, 0), 0);
    if (stat) stat.textContent = `${PAPERS.length} 套卷 · ${total} 道客观题`;

    const main = document.getElementById('exMain');
    if (S.kw.trim()) {
      main.innerHTML = renderSearch();
    } else {
      const parts = S.part === 'all' ? PART_ORDER : [S.part];
      main.innerHTML = parts.map(k => partOf(p, k)).join('') || '<div class="ex-empty">这套卷没有该题型</div>';
    }

    document.getElementById('topTitle').textContent = S.kw.trim()
      ? `搜索「${S.kw.trim()}」`
      : `${p.label} · ${S.part === 'all' ? '全部题型' : PARTS[S.part]}`;

    const q = new URLSearchParams();
    q.set('lv', S.level);
    q.set('paper', S.pid);
    if (S.part !== 'all') q.set('part', S.part);
    if (S.kw.trim()) q.set('kw', S.kw.trim());
    try { history.replaceState(null, '', location.pathname + '?' + q.toString()); } catch (e) { /* file:// 下忽略 */ }
  }

  /* ---------------- 交互 ---------------- */

  function gotoQuestion(no) {
    const el = document.getElementById('q' + no);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 1600);
  }

  function bind() {
    document.getElementById('exBar').addEventListener('click', (e) => {
      const lv = e.target.closest('[data-lv]');
      const pid = e.target.closest('[data-pid]');
      const part = e.target.closest('[data-part]');
      if (lv) { S.level = lv.dataset.lv; S.pid = ''; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (pid) { S.pid = pid.dataset.pid; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (part) { S.part = part.dataset.part; S.kw = ''; document.getElementById('exSearch').value = ''; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });

    document.getElementById('exRail').addEventListener('click', (e) => {
      const b = e.target.closest('[data-scroll]');
      if (!b) return;
      document.querySelectorAll('#exRail button.on').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const id = b.dataset.scroll;
      const no = id === 'qW' ? 'W' : id === 'qT' ? 'T' : id.replace('q', '');
      gotoQuestion(no);
    });

    document.getElementById('exMain').addEventListener('click', (e) => {
      const hit = e.target.closest('[data-goto]');
      if (!hit) return;
      const [pid, part, no] = hit.dataset.goto.split('|');
      S.kw = ''; document.getElementById('exSearch').value = '';
      S.pid = pid; S.part = part;
      const p = paperById(pid);
      if (p) S.level = p.level;
      render();
      setTimeout(() => gotoQuestion(no), 60);
    });

    const input = document.getElementById('exSearch');
    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { S.kw = input.value; render(); }, 220);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { clearTimeout(timer); S.kw = input.value; render(); }
    });
    document.getElementById('exClear').addEventListener('click', () => {
      input.value = ''; S.kw = ''; render();
    });
  }

  function boot() {
    const q = new URLSearchParams(location.search);
    const lv = q.get('lv');
    if (lv === 'cet4' || lv === 'cet6') S.level = lv;
    const pid = q.get('paper');
    if (pid && paperById(pid)) { S.pid = pid; S.level = paperById(pid).level; }
    const part = q.get('part');
    if (part && PARTS[part]) S.part = part;
    const kw = q.get('kw');
    if (kw) { S.kw = kw; document.getElementById('exSearch').value = kw; }

    bind();
    render();

    const no = q.get('no');
    if (no) setTimeout(() => gotoQuestion(no), 120);
  }

  window.SelfTestExplain = { state: S, render, gotoQuestion };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
