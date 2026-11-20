/* selftestCET 专项练习 —— 按题型拆卷训练 */
(function () {
  'use strict';

  const PAPERS = window.__PAPERS || [];
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const LEVELS = [['cet6', '六级'], ['cet4', '四级']];
  const LEVEL_NAME = { cet6: '六级', cet4: '四级' };
  const LEVEL_TAG = { cet6: 'CET-6', cet4: 'CET-4' };

  const PARTS = {
    listening: { name: '听力理解', en: 'Listening', icon: '听', hint: '按套卷 Section 练，整卷录音连续播放' },
    cloze: { name: '选词填空', en: 'Banked Cloze', icon: '填', hint: '10 题一组，15 个词里选 10 个' },
    long: { name: '长篇阅读', en: 'Matching', icon: '配', hint: '10 题一组，段落信息匹配' },
    reading: { name: '仔细阅读', en: 'Careful Reading', icon: '读', hint: '每篇 5 题，含原文与逐题解析' },
    writing: { name: '写作', en: 'Writing', icon: '写', hint: '30 分钟一篇，可接大模型批改' },
    translation: { name: '翻译', en: 'Translation', icon: '译', hint: '汉译英段落，可接大模型批改' }
  };
  const PART_ORDER = ['listening', 'cloze', 'long', 'reading', 'writing', 'translation'];

  const FIELD_LABEL = {
    '定位': '定位句', '信号': '信号词', '替换': '同义替换', '排除': '干扰项排除',
    '词性槽': '词性判断', '依据': '选择依据', '竞争词': '竞争词辨析', '易错': '易错提醒',
    '锚点': '定位锚点', '改写': '同义改写', '辨邻': '邻段辨析',
    '判型': '题型判断', '拆句': '题干拆解', '选项': '选项分析',
    '翻译': '题干翻译', '题目': '题目', '解析': '解析', '分析': '分析'
  };

  const K_WRONG = 'drill6_wrong';
  const K_HIST = 'drill6_history';
  const K_RATE = 'itest6_audio_rate';

  const S = {
    view: 'pick',
    level: 'cet6',
    part: null,
    cfg: { n: 1, pid: '', sec: 'all' },
    groups: [],
    items: [],
    gi: 0,
    answers: {},
    startAt: 0,
    timerId: null,
    submitted: false,
    meta: null,
    result: null,
    wrongTab: 'all',
    ai: {},
    aiLoading: {}
  };

  /* ---------------- 通用工具 ---------------- */
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), ms || 2400);
  }

  function wordCount(text) {
    const t = String(text || '').trim();
    return t ? t.split(/\s+/).filter(Boolean).length : 0;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }

  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? String(h) + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function loadJSON(k, dflt) {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; }
    catch (e) { return dflt; }
  }
  function saveJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  const keyOf = (it) => it.pid + '#' + it.no;
  const isSub = (part) => part === 'writing' || part === 'translation';
  const papersOf = (lv) => PAPERS.filter(p => (p.level || 'cet6') === lv);
  const findPaper = (pid) => PAPERS.find(p => p.id === pid);

  function clozeSentence(p, no) {
    const txt = (p.cloze.paragraphs || []).join('\n');
    const parts = txt.split(/(?<=[.?!])\s+/);
    const hit = parts.find(x => new RegExp('_{2,}\\s*' + no + '\\s*_{2,}').test(x));
    return hit || '';
  }

  /* ---------------- 题库拆分为「组」 ---------------- */
  // 组是练习的最小单位：选词/长篇 = 一套卷一组；仔细阅读 = 一篇文章一组；
  // 听力 = 一套卷的一个 Section；写作/翻译 = 一道题。
  const GCACHE = {};

  function groupsOf(level, part) {
    const ck = level + '|' + part;
    if (GCACHE[ck]) return GCACHE[ck];
    const out = [];
    papersOf(level).forEach(p => {
      const lv = p.level || 'cet6';
      if (part === 'cloze') {
        const gid = p.id + ':cloze';
        const items = (p.cloze.blanks || []).map(b => ({
          pid: p.id, level: lv, part, no: b.no, answer: b.answer, explain: b.explain,
          stem: clozeSentence(p, b.no), gid
        }));
        if (items.length) out.push({
          gid, pid: p.id, level: lv, part, label: p.label, paper: p,
          title: 'Reading · Section A', sub: '选词填空 第 26–35 题', items
        });
      } else if (part === 'long') {
        const gid = p.id + ':long';
        const items = (p.long.statements || []).map(s => ({
          pid: p.id, level: lv, part, no: s.no, stem: s.stem, answer: s.answer,
          explain: s.explain, gid
        }));
        if (items.length) out.push({
          gid, pid: p.id, level: lv, part, label: p.label, paper: p,
          title: 'Reading · Section B', sub: '长篇阅读 · 信息匹配 第 36–45 题', items
        });
      } else if (part === 'reading') {
        (p.reading || []).forEach((ps, i) => {
          const gid = p.id + ':read:' + i;
          const items = (ps.questions || []).map(q => ({
            pid: p.id, level: lv, part, no: q.no, stem: q.stem, options: q.options,
            answer: q.answer, explain: q.explain, gid, passage: ps
          }));
          if (!items.length) return;
          out.push({
            gid, pid: p.id, level: lv, part, label: p.label, paper: p, passage: ps,
            title: 'Reading · Section C · ' + (ps.title || ('Passage ' + (i + 1))),
            sub: '第 ' + items[0].no + '–' + items[items.length - 1].no + ' 题（' + items.length + ' 题）',
            items
          });
        });
      } else if (part === 'listening') {
        listeningGroups(p).forEach(g => out.push(g));
      } else if (part === 'writing') {
        const gid = p.id + ':writing';
        out.push({
          gid, pid: p.id, level: lv, part, label: p.label, paper: p,
          title: 'Part I · Writing', sub: '30 分钟 · 1 篇作文',
          items: [{ pid: p.id, level: lv, part, no: 'W', gid, answer: '', explain: {} }]
        });
      } else if (part === 'translation') {
        const gid = p.id + ':translation';
        out.push({
          gid, pid: p.id, level: lv, part, label: p.label, paper: p,
          title: 'Part IV · Translation', sub: '30 分钟 · 汉译英',
          items: [{ pid: p.id, level: lv, part, no: 'T', gid, answer: '', explain: {} }]
        });
      }
    });
    GCACHE[ck] = out;
    return out;
  }

  function secOf(from, aMax) {
    if (from <= aMax) return 'A';
    if (from <= 15) return 'B';
    return 'C';
  }

  function listeningGroups(p) {
    const lv = p.level || 'cet6';
    const aMax = lv === 'cet4' ? 7 : 8;
    const defs = lv === 'cet4'
      ? [['A', '短篇新闻', 1, 7], ['B', '长对话', 8, 15], ['C', '听力篇章', 16, 25]]
      : [['A', '长对话', 1, 8], ['B', '听力篇章', 9, 15], ['C', '讲座 / 讲话', 16, 25]];
    const res = [];
    defs.forEach(([sec, name, from, to]) => {
      const gs = (p.listening || []).filter(g => secOf(g.from, aMax) === sec);
      if (!gs.length) return;
      const gid = p.id + ':listen:' + sec;
      const items = [];
      gs.forEach(g => (g.questions || []).forEach(q => items.push({
        pid: p.id, level: lv, part: 'listening', no: q.no, stem: '',
        options: q.options, answer: q.answer, explain: q.explain,
        gid, intro: g.intro, sec
      })));
      items.sort((a, b) => a.no - b.no);
      if (!items.length) return;
      res.push({
        gid, pid: p.id, level: lv, part: 'listening', label: p.label, paper: p, sec,
        title: 'Listening · Section ' + sec,
        sub: name + ' · 第 ' + items[0].no + '–' + items[items.length - 1].no + ' 题',
        items
      });
    });
    return res;
  }

  /* ---------------- 全局索引（错题本 / 错题重练用） ---------------- */
  let INDEX = null;
  function index() {
    if (INDEX) return INDEX;
    const map = {}, gmap = {};
    LEVELS.forEach(([lv]) => {
      PART_ORDER.forEach(part => {
        groupsOf(lv, part).forEach(g => {
          gmap[g.gid] = g;
          g.items.forEach(it => { map[keyOf(it)] = it; });
        });
      });
    });
    INDEX = { map, gmap };
    return INDEX;
  }

  /* ---------------- 错题本 / 历史 ---------------- */
  function loadWrong() { return loadJSON(K_WRONG, {}) || {}; }
  function saveWrong(w) {
    const keys = Object.keys(w);
    if (keys.length > 300) {
      keys.sort((a, b) => (w[a].at || 0) - (w[b].at || 0));
      keys.slice(0, keys.length - 300).forEach(k => delete w[k]);
    }
    saveJSON(K_WRONG, w);
  }

  function addWrong(it) {
    const w = loadWrong();
    const k = keyOf(it);
    const cur = w[k] || { pid: it.pid, part: it.part, no: it.no, times: 0, first: Date.now() };
    cur.times = (cur.times || 0) + 1;
    cur.at = Date.now();
    w[k] = cur;
    saveWrong(w);
  }

  function loadHistory() { const h = loadJSON(K_HIST, []); return Array.isArray(h) ? h : []; }
  function pushHistory(row) {
    const h = loadHistory();
    h.unshift(row);
    saveJSON(K_HIST, h.slice(0, 40));
  }

  /* ---------------- 视图切换 ---------------- */
  function show(view, keepScroll) {
    S.view = view;
    ['pick', 'quiz', 'result', 'wrong'].forEach(v => {
      const el = $('#view-' + v);
      if (el) el.classList.toggle('hidden', v !== view);
    });
    $('#drillTools').classList.toggle('hidden', view !== 'quiz');
    document.body.classList.toggle('in-quiz', view === 'quiz');
    if (!keepScroll) window.scrollTo(0, 0);
  }

  /* ---------------- 选题页 ---------------- */
  function renderPick() {
    show('pick', S.view === 'pick');
    stopClock();
    $('#topTitle').textContent = '专项练习';

    $('#levelTabs').innerHTML = LEVELS.map(([lv, name]) => {
      const n = papersOf(lv).length;
      return `<button class="tab ${S.level === lv ? 'on' : ''}" data-level="${lv}">${name} · ${n} 套</button>`;
    }).join('');

    $('#kindGrid').innerHTML = PART_ORDER.map(part => {
      const def = PARTS[part];
      const groups = groupsOf(S.level, part);
      const totalQ = groups.reduce((a, g) => a + g.items.length, 0);
      const meta = part === 'writing' ? groups.length + ' 篇题目'
        : part === 'translation' ? groups.length + ' 段原文'
        : part === 'listening' ? groups.length + ' 个 Section · ' + totalQ + ' 题'
        : part === 'reading' ? groups.length + ' 篇 · ' + totalQ + ' 题'
        : groups.length + ' 组 · ' + totalQ + ' 题';
      return `<button class="dk-card ${S.part === part ? 'on' : ''}" data-part="${part}">
        <div class="dk-top">
          <span class="dk-ic">${def.icon}</span>
          <div><div class="dk-name">${def.name}</div><div class="dk-en">${def.en}</div></div>
        </div>
        <div class="dk-hint">${def.hint}</div>
        <div class="dk-meta">${meta}</div>
      </button>`;
    }).join('');

    const wrongN = Object.keys(loadWrong()).length;
    const hist = loadHistory();
    $('#drillStat').textContent = '错题本 ' + wrongN + ' 题 · 已练 ' + hist.length + ' 次';

    renderCfg();
    renderRecent();
  }

  function renderCfg() {
    const host = $('#cfgPanel');
    if (!S.part) { host.innerHTML = ''; return; }
    const part = S.part;
    const def = PARTS[part];

    let inner = '';
    let tipText = '';
    if (part === 'listening') {
      const ps = papersOf(S.level);
      if (!ps.length) { host.innerHTML = ''; return; }
      if (!S.cfg.pid || !ps.some(p => p.id === S.cfg.pid)) S.cfg.pid = ps[0].id;
      const p = ps.find(x => x.id === S.cfg.pid);
      const secs = listeningGroups(p);
      tipText = '整卷录音连续播放；只想练某一段就选对应的 Section。';
      inner = `<div class="cfg-row"><span class="k">套卷</span>${ps.map(x =>
        `<button class="chip ${x.id === S.cfg.pid ? 'on' : ''}" data-pid="${x.id}">${esc(x.label)}</button>`).join('')}</div>
        <div class="cfg-row"><span class="k">范围</span>
          <button class="chip ${S.cfg.sec === 'all' ? 'on' : ''}" data-sec="all">全部 25 题</button>
          ${secs.map(g => `<button class="chip ${S.cfg.sec === g.sec ? 'on' : ''}" data-sec="${g.sec}">Section ${g.sec} · ${g.items.length} 题</button>`).join('')}
        </div>`;
    } else if (part === 'writing' || part === 'translation') {
      const groups = groupsOf(S.level, part);
      const isW = part === 'writing';
      tipText = '点上面任意一套，直接开始写作 / 翻译；写完可调 AI 批改。';
      inner = `<div class="pick-list">${groups.map(g => {
        const p = g.paper;
        const txt = isW
          ? (p.writing.directions || '').replace(/^Directions:?\s*/i, '')
          : (p.translation.paragraphs || []).join('');
        return `<button class="pick-item" data-gid="${g.gid}">
          <span class="pi-top">${esc(p.label)} · ${isW ? (p.writing.minWords || 150) + '–' + (p.writing.maxWords || 200) + ' 词' : (p.translation.paragraphs || []).join('').length + ' 字原文'}</span>
          <span class="pi-txt">${esc(txt)}</span>
        </button>`;
      }).join('')}</div>`;
    } else {
      const all = groupsOf(S.level, part);
      const per = part === 'reading' ? 5 : 10;
      const maxN = Math.min(all.length, part === 'reading' ? 4 : 3);
      if (S.cfg.n > maxN) S.cfg.n = maxN;
      tipText = `从${LEVEL_NAME[S.level]} ${all.length} 组里随机抽 ${S.cfg.n} 组，每次抽到的题都不一样。`;
      inner = `<div class="cfg-row"><span class="k">题量</span>${range(1, maxN).map(n =>
        `<button class="chip ${S.cfg.n === n ? 'on' : ''}" data-n="${n}">${n * per} 题</button>`).join('')}</div>`;
    }

    const startBtn = (part === 'writing' || part === 'translation')
      ? ''
      : '<button class="btn primary" id="btnStart">开始练习</button>';

    host.innerHTML = `<div class="cfg">
      <h3>${def.name} · ${LEVEL_NAME[S.level]}</h3>
      <p class="cfg-sub">${def.hint}</p>
      ${inner}
      <div class="cfg-acts">${startBtn}<span class="tip">${tipText}</span></div>
    </div>`;
  }

  function renderRecent() {
    const host = $('#recentBox');
    const hist = loadHistory().slice(0, 8);
    if (!hist.length) { host.innerHTML = ''; return; }
    const rows = hist.map(h => {
      const rate = h.total ? Math.round(h.correct / h.total * 100) : null;
      const cls = rate == null ? '' : (rate >= 70 ? 'good' : (rate < 50 ? 'bad' : ''));
      const dt = new Date(h.at);
      const ds = (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
      return `<div class="hist-row">
        <span class="drill-tag">${LEVEL_TAG[h.level] || ''}</span>
        <span>${esc(PARTS[h.part] ? PARTS[h.part].name : '错题重练')}</span>
        <span class="pc-meta">${ds}</span>
        <span class="pc-meta">${h.correct}/${h.total} 题 · ${fmtClock(h.secs || 0)}</span>
        <span class="rate ${cls}">${rate == null ? '已提交' : rate + '%'}</span>
      </div>`;
    }).join('');
    host.innerHTML = `<div class="cfg" style="margin-top:18px;">
      <h3>最近练习</h3>
      <p class="cfg-sub">只保存在本机浏览器，最多保留 40 条。</p>
      ${rows}
    </div>`;
  }

  /* ---------------- 会话构建 ---------------- */
  function pickGroups(all, n) {
    const byPid = {};
    all.forEach(g => { (byPid[g.pid] = byPid[g.pid] || []).push(g); });
    Object.keys(byPid).forEach(k => { byPid[k] = shuffle(byPid[k]); });
    const pids = shuffle(Object.keys(byPid));
    const out = [];
    while (out.length < n) {
      let added = false;
      for (const pid of pids) {
        if (out.length >= n) break;
        if (byPid[pid].length) { out.push(byPid[pid].shift()); added = true; }
      }
      if (!added) break;
    }
    return out;
  }

  function startObjective(part) {
    const all = groupsOf(S.level, part);
    const n = Math.min(S.cfg.n || 1, all.length);
    if (!all.length) { toast('这个题型暂时没有题目'); return; }
    const groups = pickGroups(all, n);
    startSession(groups, { level: S.level, part, title: PARTS[part].name });
  }

  function startListening() {
    const p = findPaper(S.cfg.pid) || papersOf(S.level)[0];
    if (!p) { toast('没有可用的套卷'); return; }
    const gs = listeningGroups(p);
    if (!gs.length) { toast('这套卷没有听力数据'); return; }
    let group;
    if (S.cfg.sec === 'all') {
      group = {
        gid: p.id + ':listen:all', pid: p.id, level: p.level || 'cet6', part: 'listening',
        label: p.label, paper: p, sec: 'all',
        title: 'Listening Comprehension · 全部',
        sub: '第 1–25 题 · 整卷连续播放',
        items: [].concat.apply([], gs.map(g => g.items)).sort((a, b) => a.no - b.no)
      };
    } else {
      group = gs.find(g => g.sec === S.cfg.sec) || gs[0];
    }
    startSession([group], { level: S.level, part: 'listening', title: PARTS.listening.name });
  }

  function startPick(gid) {
    const g = groupsOf(S.level, S.part).find(x => x.gid === gid);
    if (!g) return;
    startSession([g], { level: S.level, part: S.part, title: PARTS[S.part].name });
  }

  function startSession(groups, meta) {
    S.groups = groups.map(g => Object.assign({}, g, {
      items: g.items.map(it => Object.assign({}, it))
    }));
    S.items = [].concat.apply([], S.groups.map(g => g.items));
    S.answers = {};
    S.gi = 0;
    S.submitted = false;
    S.result = null;
    S.ai = {};
    S.aiLoading = {};
    S.meta = meta;
    S.startAt = Date.now();
    S.view = 'quiz';

    show('quiz');
    $('#topTitle').textContent = `${LEVEL_TAG[meta.level]} ${meta.title} · 专项练习`;
    $('#drillAudio').innerHTML = '';
    if (meta.part === 'listening') renderAudio(S.groups[0]);
    renderGroup();
    startClock();
    bindUnload(true);
  }

  /* ---------------- 计时 ---------------- */
  function startClock() {
    stopClock();
    tickClock();
    S.timerId = setInterval(tickClock, 1000);
  }
  function stopClock() { if (S.timerId) { clearInterval(S.timerId); S.timerId = null; } }
  function tickClock() {
    const el = $('#clock');
    if (!el) return;
    el.textContent = fmtClock((Date.now() - S.startAt) / 1000);
  }

  /* ---------------- 听力音频 ---------------- */
  function audioRate() {
    const r = Number(localStorage.getItem(K_RATE) || 1);
    return [0.75, 1, 1.25, 1.5].indexOf(r) >= 0 ? r : 1;
  }

  function renderAudio(g) {
    const host = $('#drillAudio');
    const a = (window.CET_AUDIO || {})[g.pid];
    if (!a) {
      host.innerHTML = `<div class="audio-card" style="margin-bottom:14px;">
        <div class="ac-head"><span class="ac-label">听力音频</span><span class="ac-file none">本套没有内置录音</span></div>
        <div class="hint">可在试卷列表进入本套考试页导入本地音频；专项练习目前只支持内置录音。</div></div>`;
      return;
    }
    const rate = audioRate();
    const rates = [0.75, 1, 1.25, 1.5].map(r =>
      `<button class="rate ${Math.abs(r - rate) < 0.01 ? 'on' : ''}" data-rate="${r}">${r}×</button>`).join('');
    host.innerHTML = `<div class="audio-card" style="margin-bottom:14px;">
      <div class="ac-head">
        <span class="ac-label">听力音频</span>
        <span class="ac-badge">内置</span>
        <span class="ac-file" title="${esc(a.label || '')}">${esc(a.label || '听力录音')}<i>整卷录音 · ${g.sec === 'all' ? '第 1–25 题' : 'Section ' + g.sec}</i></span>
        <span class="ac-spacer"></span>
      </div>
      <audio id="dAudio" controls preload="metadata" src="${a.file}"></audio>
      <div class="ac-tools">
        <button class="btn small" data-seek="-5">回退 5 秒</button>
        <button class="btn small" data-seek="5">前进 5 秒</button>
        <span class="ac-rate">语速 ${rates}</span>
        <span class="ac-spacer"></span>
        <span class="ac-note">整卷连续录音，按题号顺序播放</span>
      </div>
    </div>`;
    const el = $('#dAudio');
    if (el) {
      el.addEventListener('loadedmetadata', () => { el.playbackRate = rate; el.defaultPlaybackRate = rate; });
      el.playbackRate = rate;
      el.defaultPlaybackRate = rate;
    }
  }

  function setRate(r) {
    localStorage.setItem(K_RATE, String(r));
    const el = $('#dAudio');
    if (el) { el.playbackRate = r; el.defaultPlaybackRate = r; }
    $$('#drillAudio [data-rate]').forEach(b => b.classList.toggle('on', Number(b.dataset.rate) === r));
  }

  /* ---------------- 渲染题目 ---------------- */
  function renderGroup() {
    const g = S.groups[S.gi];
    if (!g) return;
    const body = $('#groupBody');
    body.innerHTML = `<div class="gcard">
      <div class="gcard-head">
        <span class="part-chip">${PART_LABEL(g)}</span>
        <h2>${esc(g.title)}</h2>
        <span class="sub">${esc(g.sub || '')}</span>
        <span class="db-spacer" style="flex:1"></span>
        <span class="sub">${esc(g.label || '')}</span>
      </div>
      ${groupBodyHtml(g)}
    </div>`;

    bindGroup(g);
    updateBar();

    $('#btnGPrev').disabled = S.gi === 0;
    const last = S.gi === S.groups.length - 1;
    $('#btnGNext').classList.toggle('hidden', last);
    $('#gMid').textContent = S.groups.length > 1 ? `第 ${S.gi + 1} / ${S.groups.length} 组` : '';
    $('#btnFinish').textContent = isSub(g.part) ? '完成并看参考' : '交卷';
  }

  function PART_LABEL(g) {
    if (g.part === 'reading' || g.part === 'cloze' || g.part === 'long') return 'Part III';
    if (g.part === 'listening') return 'Part II';
    if (g.part === 'writing') return 'Part I';
    return 'Part IV';
  }

  function groupBodyHtml(g) {
    if (g.part === 'writing') return writingBody(g);
    if (g.part === 'translation') return translationBody(g);
    if (g.part === 'cloze') return clozeBody(g);
    if (g.part === 'long') return longBody(g);
    if (g.part === 'reading') return readingBody(g);
    if (g.part === 'listening') return listeningBody(g);
    return '';
  }

  function choiceHtml(it) {
    const k = keyOf(it);
    const cur = S.answers[k] || '';
    const opts = (it.options || []).map(o => {
      const sel = cur === o.letter;
      return `<button class="opt ${sel ? 'sel' : ''}" data-key="${k}" data-letter="${o.letter}">
        <span class="lt">${o.letter}</span><span>${esc(o.text)}</span></button>`;
    }).join('');
    return `<div class="qblock" id="dq-${it.pid}-${it.no}">
      <div class="qstem"><span class="qno">${it.no}</span>${it.stem ? `<span class="en">${esc(it.stem)}</span>` : '<span style="color:#99a2ae;font-size:13px">听力 · 第 ' + it.no + ' 题</span>'}</div>
      <div class="opts">${opts}</div>
    </div>`;
  }

  function writingBody(g) {
    const p = g.paper, w = p.writing || {};
    const k = keyOf({ pid: p.id, no: 'W' });
    const val = S.answers[k] || '';
    const minW = w.minWords || 150;
    return `<div class="prompt-box">
        <span class="k">题目要求</span>
        ${esc(w.directions || '')}
        ${w.opening ? `<div class="quote" style="margin-top:10px">“${esc(w.opening)}”</div>` : ''}
      </div>
      <div class="write-area">
        <textarea class="answer" id="dEssay" placeholder="在此输入你的作文…（建议 ${minW}–${w.maxWords || 200} 词）">${esc(val)}</textarea>
        <div class="wordcount"><span>要求 ${minW}–${w.maxWords || 200} 词</span><span id="dWc">${wordCount(val)} 词</span></div>
      </div>`;
  }

  function translationBody(g) {
    const p = g.paper, t = p.translation || {};
    const k = keyOf({ pid: p.id, no: 'T' });
    const val = S.answers[k] || '';
    return `<div class="prompt-box">
        <span class="k">中文原文</span>
        <div class="cn-text">${esc((t.paragraphs || []).join('\n'))}</div>
      </div>
      <div class="write-area">
        <textarea class="answer" id="dEssay" placeholder="在此输入你的英文译文…">${esc(val)}</textarea>
        <div class="wordcount"><span>要求：译文准确、通顺</span><span id="dWc">${wordCount(val)} 词</span></div>
      </div>`;
  }

  function clozeBody(g) {
    const p = g.paper;
    const bank = p.cloze.bank || [];
    const sel = (no) => {
      const k = p.id + '#' + no;
      const cur = S.answers[k] || '';
      const opts = ['<option value="">--</option>'].concat(bank.map(b =>
        `<option value="${b.letter}" ${cur === b.letter ? 'selected' : ''}>${b.letter}. ${esc(b.word)}</option>`)).join('');
      return `<span class="blank-sel"><select data-key="${k}">${opts}</select></span>`;
    };
    const paras = (p.cloze.paragraphs || []).map(txt => {
      const html = esc(txt).replace(/_{2,}\s*(\d{2})\s*_{2,}/g, (m, no) => sel(no));
      return `<p>${html}</p>`;
    }).join('');
    return `${p.cloze.directions ? `<div class="directions">${esc(p.cloze.directions)}</div>` : ''}
      <div class="passage">${paras}</div>
      <div class="bank">${bank.map(b => `<span><b>${b.letter}</b>${esc(b.word)}</span>`).join('')}</div>`;
  }

  function longBody(g) {
    const p = g.paper;
    const title = (p.long.title_parts || []).join(' ');
    const paras = (p.long.paragraphs || []).map(x =>
      `<div class="para"><span class="lt">${x.letter}</span><div>${esc(x.text)}</div></div>`).join('');
    const maxLetter = (p.long.paragraphs || []).reduce((m, x) => Math.max(m, x.letter.charCodeAt(0)), 65);
    const letters = [];
    for (let c = 65; c <= maxLetter; c++) letters.push(String.fromCharCode(c));
    const rows = g.items.map(it => {
      const k = keyOf(it);
      const cur = S.answers[k] || '';
      const opts = ['<option value="">--</option>'].concat(letters.map(L =>
        `<option value="${L}" ${cur === L ? 'selected' : ''}>${L}</option>`)).join('');
      return `<div class="match-row" id="dq-${it.pid}-${it.no}">
        <div class="st"><span class="qno">${it.no}</span>${esc(it.stem)}</div>
        <select data-key="${k}">${opts}</select>
      </div>`;
    }).join('');
    return `${title ? `<div class="title-en">${esc(title)}</div>` : ''}
      <div class="paras">${paras}</div>
      <div class="exp-title">下面的陈述分别来自哪一个段落？</div>${rows}`;
  }

  function readingBody(g) {
    const ps = g.passage || (g.paper.reading || [])[0];
    const paras = (ps.paragraphs || []).map(t => `<p>${esc(t)}</p>`).join('');
    return `<div class="title-en">${esc(ps.title || '')}</div>
      <div class="passage">${paras}</div>
      <div style="height:8px"></div>
      ${g.items.map(it => choiceHtml(it)).join('')}`;
  }

  function listeningBody(g) {
    const intro = g.items[0] && g.items[0].intro ? `<div class="note" style="margin-bottom:16px;">${esc(g.items[0].intro)}</div>` : '';
    return intro + '<div class="passage" style="font-size:15px;color:#55616f;margin-bottom:12px;">卷面只印选项，问题与原文都在录音里。听完整段后直接在下方作答。</div>'
      + g.items.map(it => choiceHtml(it)).join('');
  }

  function bindGroup(g) {
    $$('#groupBody .opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.key, letter = btn.dataset.letter;
        S.answers[k] = S.answers[k] === letter ? '' : letter;
        const block = btn.closest('.qblock');
        $$('.opt', block).forEach(b => b.classList.toggle('sel', S.answers[k] === b.dataset.letter));
        updateBar();
      });
    });
    $$('#groupBody select[data-key]').forEach(s => {
      s.addEventListener('change', () => {
        S.answers[s.dataset.key] = s.value;
        updateBar();
      });
    });
    const ta = $('#dEssay');
    if (ta) ta.addEventListener('input', () => {
      S.answers[keyOf(g.items[0])] = ta.value;
      const wc = $('#dWc');
      if (wc) wc.textContent = wordCount(ta.value) + ' 词';
      updateBar();
    });
  }

  function answeredCount() {
    return S.items.filter(it => {
      if (isSub(it.part)) return String(S.answers[keyOf(it)] || '').trim().length > 0;
      return !!S.answers[keyOf(it)];
    }).length;
  }

  function updateBar() {
    const g = S.groups[S.gi];
    if (!g) return;
    $('#dbPart').textContent = `${LEVEL_TAG[S.meta.level]} ${PART_LABEL(g)}`;
    $('#dbProgress').textContent = S.groups.length > 1
      ? `第 ${S.gi + 1}/${S.groups.length} 组 · ${esc(g.label || '')}`
      : esc(g.label || '');
    $('#dbCount').innerHTML = `已答 <b>${answeredCount()}</b> / ${S.items.length}`;
  }

  /* ---------------- 交卷 ---------------- */
  function askFinish() {
    const g = S.groups[S.gi];
    if (isSub(g.part)) {
      const k = keyOf(S.items[0]);
      if (!String(S.answers[k] || '').trim()) { toast('还没有写内容'); return; }
      doSubmit();
      return;
    }
    const total = S.items.length;
    const done = answeredCount();
    $('#confirmTitle').textContent = '确认交卷？';
    $('#confirmText').textContent = done >= total
      ? `共 ${total} 题，全部作答完毕。交卷后立即出分并展示逐题解析。`
      : `共 ${total} 题，已作答 ${done} 题，还有 ${total - done} 题未答。未答的题会按答错计入错题本。`;
    $('#confirmMask').classList.add('show');
  }

  function doSubmit() {
    $('#confirmMask').classList.remove('show');
    stopClock();
    S.submitted = true;
    bindUnload(false);
    const secs = Math.round((Date.now() - S.startAt) / 1000);
    const rows = S.groups.map(g => ({
      g,
      rows: g.items.map(it => {
        const mine = S.answers[keyOf(it)] || '';
        const sub = isSub(it.part);
        const ok = sub ? null : String(mine).trim().toUpperCase() === String(it.answer || '').trim().toUpperCase();
        return { it, mine, ok, sub };
      })
    }));
    let correct = 0, total = 0;
    rows.forEach(r => r.rows.forEach(x => {
      if (x.sub) return;
      total++;
      if (x.ok) correct++;
    }));
    S.result = { rows, correct, total, secs };

    // 错题入库
    rows.forEach(r => r.rows.forEach(x => {
      if (x.sub) return;
      if (!x.ok) addWrong(x.it);
    }));

    pushHistory({
      at: Date.now(), level: S.meta.level, part: S.meta.part,
      total, correct, secs
    });

    renderResult();
  }

  /* ---------------- 结果页 ---------------- */
  function renderResult() {
    show('result');
    $('#topTitle').textContent = `${LEVEL_TAG[S.meta.level]} ${S.meta.title} · 练习结果`;
    const r = S.result;
    const pct = r.total ? Math.round(r.correct / r.total * 100) : 0;

    const sub = r.total === 0;
    const ring = sub
      ? `<div class="score-ring" style="--p:100%"><div><div class="n" style="font-size:22px">✓</div><div class="u">已提交</div></div></div>`
      : `<div class="score-ring" style="--p:${pct}%"><div><div class="n">${pct}%</div><div class="u">正确率</div></div></div>`;

    const detail = r.rows.map(x => {
      const g = x.g;
      if (isSub(g.part)) return '';
      const ok = x.rows.filter(y => y.ok).length;
      return `<span class="drill-tag src">${esc(g.title.replace('Reading · Section ', 'Section '))} ${ok}/${x.rows.length}</span>`;
    }).filter(Boolean).join('');

    $('#resultHead').innerHTML = `${ring}
      <div class="score-meta">
        <h2><span class="lv-tag ${S.meta.level === 'cet4' ? 'c4' : 'c6'}">${LEVEL_TAG[S.meta.level]}</span>${esc(S.meta.title)}</h2>
        <p>${sub ? '写作 / 翻译已提交，参考范文与 AI 批改见下方。' : `答对 ${r.correct} / ${r.total} 题 · 用时 ${fmtClock(r.secs)} · 错题已收进错题本（${r.total - r.correct} 题）`}</p>
        <div class="rs-split">${detail}</div>
      </div>`;

    const html = [];
    r.rows.forEach(x => {
      const g = x.g;
      html.push(`<h3 style="font-size:15px;margin:22px 0 10px;color:#33414f;">
        ${esc(g.title)} · <span style="font-weight:400;color:var(--muted)">${esc(g.label || '')}</span></h3>`);
      if (isSub(g.part)) { html.push(subjectiveCard(g)); return; }
      html.push(x.rows.map(row => objectiveCard(g, row)).join(''));
    });
    $('#resultList').innerHTML = html.join('') || '<div class="empty">没有题目</div>';

    $$('#resultList [data-ai]').forEach(btn => {
      btn.addEventListener('click', () => runAi(btn.dataset.ai));
    });

    const wrongN = r.total - r.correct;
    $('#btnRetryWrong').classList.toggle('hidden', !wrongN);
    $('#btnAgain').classList.toggle('hidden', isSub(S.meta.part) || S.meta.part === 'listening' || S.meta.part === 'wrong');
  }

  function expHtml(explain) {
    if (!explain || !Object.keys(explain).length) return '';
    const rows = Object.keys(explain).map(k => {
      const v = String(explain[k] || '').trim();
      if (!v) return '';
      return `<div class="exp-field"><span class="k">${esc(FIELD_LABEL[k] || k)}</span><div class="v">${esc(v)}</div></div>`;
    }).join('');
    if (!rows) return '';
    return `<div class="exp"><div class="exp-title">解析</div>${rows}</div>`;
  }

  function objectiveCard(g, row) {
    const it = row.it;
    const k = keyOf(it);
    const mine = row.mine || '';
    let stem = it.stem || '';
    let opts = it.options || [];

    if (g.part === 'cloze') {
      stem = it.stem || (g.paper ? clozeSentence(g.paper, it.no) : '') || ('第 ' + it.no + ' 题');
      opts = (g.paper.cloze.bank || []).map(b => ({ letter: b.letter, text: b.word }));
    }
    if (g.part === 'long') {
      opts = (g.paper.long.paragraphs || []).map(x => ({ letter: x.letter, text: '第 ' + x.letter + ' 段' }));
    }

    const optHtml = opts.map(o => {
      const right = o.letter === it.answer;
      const isMine = o.letter === mine;
      const cls = right ? 'right' : (isMine ? 'wrong' : '');
      const mark = right ? '正确答案' : (isMine ? '你的选择' : '');
      return `<div class="opt ${cls}"><span class="lt">${o.letter}</span><span>${esc(o.text)}</span><span class="mark">${mark}</span></div>`;
    }).join('');

    const src = (g.part === 'reading')
      ? `<details style="margin:8px 0 2px;"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0;">查看原文</summary>
          <div class="passage" style="font-size:14.5px;margin-top:8px;">${((g.passage && g.passage.paragraphs) || []).map(t => `<p>${esc(t)}</p>`).join('')}</div></details>`
      : (g.part === 'long'
        ? `<details style="margin:8px 0 2px;"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0;">查看原文段落</summary>
            <div class="paras" style="font-size:14px;margin-top:8px;">${(g.paper.long.paragraphs || []).map(x => `<div class="para"><span class="lt">${x.letter}</span><div>${esc(x.text)}</div></div>`).join('')}</div></details>`
        : '');

    const cls = row.ok ? 'correct' : (mine ? 'wrong' : 'miss');
    const txt = row.ok ? '回答正确' : (mine ? '回答错误' : '未作答');

    return `<div class="review-card ${cls}" id="rq-${k}">
      <div class="rc-head">
        <span class="qno">${it.no}</span>
        <span class="rc-status ${cls}">${txt}</span>
        <span class="rc-note">正确答案 <b>${esc(it.answer || '-')}</b> · 你的答案 <b>${esc(mine || '未答')}</b></span>
        <span style="flex:1"></span>
        <span class="drill-tag src">${esc(g.label || '')}</span>
      </div>
      ${stem ? `<div class="rc-stem">${esc(stem).replace(/_{2,}\s*\d{2}\s*_{2,}/g, '______')}</div>` : ''}
      <div class="opts">${optHtml}</div>
      ${src}
      ${expHtml(it.explain)}
    </div>`;
  }

  function subjectiveCard(g) {
    const isW = g.part === 'writing';
    const p = g.paper;
    const k = p.id + '#' + (isW ? 'W' : 'T');
    const ans = S.answers[k] || '';
    const sample = isW ? p.writing.sample : p.translation.sample;
    const prompt = isW ? (p.writing.directions || '') : (p.translation.paragraphs || []).join('\n');
    const ai = S.ai[k];
    const loading = S.aiLoading[k];

    const panel = loading
      ? `<div class="ai-box"><h4>AI 批改中…</h4><div class="hint">正在请求模型评分，请稍候（可在 API 设置页调整模型与超时）。</div></div>`
      : (ai ? `<div class="ai-box">${aiInner(ai)}</div>` : '');

    return `<div class="review-card">
      <div class="rc-head"><span class="qno">${isW ? 'W' : 'T'}</span>
        <span class="rc-note">${isW ? '写作 · 15 分制' : '翻译 · 15 分制'} · 你的作答 ${wordCount(ans)} 词</span>
        <span style="flex:1"></span>
        <span class="drill-tag src">${esc(p.label || '')}</span></div>
      <div class="rc-stem">${esc(prompt)}</div>
      <div class="exp-title" style="color:#6b7787">你的作答</div>
      <pre class="sample" style="border-left:3px solid #cfd8e6;">${esc(ans || '（未作答）')}</pre>
      ${sample ? `<details style="margin-top:10px;"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0;">查看参考${isW ? '范文' : '译文'}</summary>
        <pre class="sample">${esc(sample)}</pre></details>` : ''}
      <div class="ai-box">
        <h4>AI 批改 ${ai ? '<span class="rc-note">（已生成，可重新批改）</span>' : ''}</h4>
        <div class="hint">按四六级 15 分制评分，给出四维得分、问题定位与改写示范。需要在「API 设置」里填好接口。</div>
        <div class="ai-actions">
          <button class="btn primary small" data-ai="${k}" ${loading ? 'disabled' : ''}>${ai ? '重新批改' : '开始批改'}</button>
          <a class="btn small" href="api.html" target="_blank" rel="noopener">API 设置</a>
        </div>
        ${panel}
      </div>
    </div>`;
  }

  function aiInner(ai) {
    const dims = (ai.dimensions || []).map(d => `
      <div class="ai-dim"><div class="lab"><span>${esc(d.name)}</span><span>${esc(String(d.score))}</span></div>
      <div class="bar"><i style="width:${Math.max(0, Math.min(100, Number(d.score) || 0))}%"></i></div></div>`).join('');
    const sec = (title, txt) => txt
      ? `<div style="margin-top:12px"><div class="exp-title" style="color:#6b7787">${title}</div><div class="ai-text">${esc(txt)}</div></div>`
      : '';
    return `<div style="margin-top:14px;border-top:1px dashed #dbe6f4;padding-top:12px;">
      <div class="ai-score"><b>${ai.score != null ? esc(String(ai.score)) : '—'}</b>
        <span style="color:#6b7787;font-size:13px">/ 15 分</span>
        <span class="rc-note">${esc(ai.band || '')}</span></div>
      ${dims ? `<div class="ai-dims">${dims}</div>` : ''}
      ${sec('亮点', ai.strengths)}
      ${sec('主要问题', ai.problems)}
      ${sec('提分建议', ai.suggestions)}
      ${sec('改写示范', ai.revised)}
      <div class="rc-note" style="margin-top:10px;">AI 评分仅供练习参考，与官方阅卷标准可能存在差异。</div>
    </div>`;
  }

  async function runAi(key) {
    if (S.aiLoading[key]) return;
    const it = S.items.find(x => keyOf(x) === key);
    if (!it) return;
    const isW = it.part === 'writing';
    const p = findPaper(it.pid);
    const answer = S.answers[key] || '';
    if (!answer.trim()) { toast('还没有作答内容'); return; }
    S.aiLoading[key] = true;
    renderResult();
    try {
      const res = await window.API.gradeEssay({
        kind: isW ? 'writing' : 'translation',
        level: it.level === 'cet4' ? 'cet4' : 'cet6',
        prompt: isW ? (p.writing.directions || '') : '把下面的中文段落翻译成英文：' + (p.translation.paragraphs || []).join(''),
        source: isW ? '' : (p.translation.paragraphs || []).join('\n'),
        answer,
        words: wordCount(answer)
      });
      S.ai[key] = res;
      toast('批改完成');
    } catch (err) {
      console.error(err);
      toast(String(err.message || err).split('\n')[0], 4200);
      alert('批改失败：\n' + err.message + '\n\n可打开「API 设置」检查接口地址、模型名与密钥。');
    } finally {
      S.aiLoading[key] = false;
      renderResult();
    }
  }

  /* ---------------- 错题本 ---------------- */
  function wrongEntries() {
    const w = loadWrong();
    const idx = index();
    return Object.keys(w).map(k => {
      const rec = w[k];
      const it = idx.map[k];
      return it ? Object.assign({}, rec, { key: k, item: it }) : null;
    }).filter(Boolean).sort((a, b) => (b.at || 0) - (a.at || 0));
  }

  function renderWrong() {
    show('wrong', S.view === 'wrong');
    $('#topTitle').textContent = '错题本';
    const list = wrongEntries();

    const byPart = {};
    list.forEach(e => { (byPart[e.part] = byPart[e.part] || []).push(e); });
    if (S.wrongTab !== 'all' && !byPart[S.wrongTab]) S.wrongTab = 'all';
    const tabs = [['all', '全部 ' + list.length]]
      .concat(PART_ORDER.filter(p => byPart[p]).map(p => [p, PARTS[p].name + ' ' + byPart[p].length]));

    $('#wrongTabs').innerHTML = tabs.map(([k, label]) =>
      `<button class="tab ${S.wrongTab === k ? 'on' : ''}" data-wtab="${k}">${label}</button>`).join('');

    const shown = S.wrongTab === 'all' ? list : list.filter(e => e.part === S.wrongTab);
    $('#wrongStat').innerHTML = `共 ${list.length} 题 · 按错误时间倒序`;

    if (!shown.length) {
      $('#wrongList').innerHTML = '<div class="empty">错题本还是空的。去做一组专项练习，答错或未答的题会自动收进来。</div>';
      $('#btnWrongPractice').disabled = true;
      return;
    }
    $('#btnWrongPractice').disabled = false;

    $('#wrongList').innerHTML = shown.map(e => {
      const it = e.item;
      const g = index().gmap[it.gid];
      const label = g ? g.label : findPaper(it.pid) ? findPaper(it.pid).label : '';
      let stem = it.stem || '';
      if (!stem && it.part === 'cloze' && g && g.paper) stem = clozeSentence(g.paper, it.no);
      if (!stem && it.part === 'listening') {
        stem = (it.options || []).map(o => o.letter + '. ' + o.text).join('   ');
      }
      if (!stem) stem = '第 ' + it.no + ' 题';
      return `<div class="wrong-card">
        <div class="wc-main">
          <div class="wc-meta">
            <span class="drill-tag">${PARTS[e.part] ? PARTS[e.part].name : e.part}</span>
            <span class="drill-tag src">${LEVEL_TAG[it.level] || ''}</span>
            <span>${esc(label)}</span>
            <span>第 ${e.no} 题</span>
            <span>错 ${e.times} 次</span>
          </div>
          <div class="wc-stem">${esc(String(stem).slice(0, 160))}${String(stem).length > 160 ? '…' : ''}</div>
          <div class="wc-meta"><span>正确答案 <b style="color:var(--ok)">${esc(it.answer || '-')}</b></span></div>
        </div>
        <div class="wc-acts">
          <button class="btn small" data-wdel="${e.key}">移除</button>
        </div>
      </div>`;
    }).join('');
  }

  function practiceWrong() {
    const list = wrongEntries();
    let picked = S.wrongTab === 'all' ? list : list.filter(e => e.part === S.wrongTab);
    if (!picked.length) { toast('没有可练的错题'); return; }
    if (picked.length > 60) picked = picked.slice(0, 60);

    const byGid = {};
    picked.forEach(e => { const it = e.item; (byGid[it.gid] = byGid[it.gid] || []).push(it); });
    const idx = index();
    const groups = Object.keys(byGid).map(gid => {
      const base = idx.gmap[gid];
      if (!base) return null;
      const nos = new Set(byGid[gid].map(x => x.no));
      return Object.assign({}, base, {
        items: base.items.filter(x => nos.has(x.no)).sort((a, b) => {
          const an = typeof a.no === 'number' ? a.no : 999;
          const bn = typeof b.no === 'number' ? b.no : 999;
          return an - bn;
        })
      });
    }).filter(Boolean);

    if (!groups.length) { toast('这些题已不在题库中'); return; }
    // 按套卷聚拢，便于连续做
    groups.sort((a, b) => String(a.pid).localeCompare(String(b.pid)) || String(a.gid).localeCompare(String(b.gid)));
    const lv = groups[0].level;
    startSession(groups, { level: lv, part: 'wrong', title: '错题重练' });
  }

  /* ---------------- 事件 ---------------- */
  function bindGlobal() {
    document.addEventListener('click', (e) => {
      const lv = e.target.closest('[data-level]');
      if (lv) { S.level = lv.dataset.level; S.part = null; S.cfg.pid = ''; renderPick(); return; }

      const kind = e.target.closest('[data-part]');
      if (kind) {
        S.part = kind.dataset.part;
        S.cfg.n = 1;
        renderPick();
        const cfg = $('#cfgPanel');
        if (cfg) cfg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      const n = e.target.closest('[data-n]');
      if (n) { S.cfg.n = Number(n.dataset.n); renderCfg(); return; }

      const pid = e.target.closest('[data-pid]');
      if (pid) { S.cfg.pid = pid.dataset.pid; S.cfg.sec = 'all'; renderCfg(); return; }

      const sec = e.target.closest('[data-sec]');
      if (sec) { S.cfg.sec = sec.dataset.sec; renderCfg(); return; }

      const gid = e.target.closest('[data-gid]');
      if (gid) { startPick(gid.dataset.gid); return; }

      if (e.target.closest('#btnStart')) {
        if (S.part === 'listening') startListening();
        else startObjective(S.part);
        return;
      }

      const rbtn = e.target.closest('#drillAudio [data-rate]');
      if (rbtn) { setRate(Number(rbtn.dataset.rate)); return; }
      const sbtn = e.target.closest('#drillAudio [data-seek]');
      if (sbtn) {
        const el = $('#dAudio');
        if (el) el.currentTime = Math.max(0, el.currentTime + Number(sbtn.dataset.seek));
        return;
      }

      const wt = e.target.closest('[data-wtab]');
      if (wt) { S.wrongTab = wt.dataset.wtab; renderWrong(); return; }
      const wd = e.target.closest('[data-wdel]');
      if (wd) {
        const w = loadWrong();
        delete w[wd.dataset.wdel];
        saveWrong(w);
        renderWrong();
        toast('已移除');
        return;
      }
    });

    $('#btnGPrev').addEventListener('click', () => {
      if (S.gi > 0) { S.gi--; renderGroup(); window.scrollTo(0, 0); }
    });
    $('#btnGNext').addEventListener('click', () => {
      if (S.gi < S.groups.length - 1) { S.gi++; renderGroup(); window.scrollTo(0, 0); }
    });
    $('#btnFinish').addEventListener('click', askFinish);
    $('#confirmCancel').addEventListener('click', () => $('#confirmMask').classList.remove('show'));
    $('#confirmOk').addEventListener('click', doSubmit);

    $('#btnQuit').addEventListener('click', () => {
      if (answeredCount() > 0 && !confirm('退出后本次作答不会保存，确定退出？')) return;
      stopClock();
      bindUnload(false);
      S.part = null;
      renderPick();
    });

    $('#btnWrongTop').addEventListener('click', () => {
      if (S.view === 'quiz' && answeredCount() > 0 && !confirm('离开后本次作答不会保存，确定去错题本？')) return;
      stopClock();
      bindUnload(false);
      renderWrong();
    });

    $('#btnResultHome').addEventListener('click', () => { S.part = null; renderPick(); });
    $('#btnAgain').addEventListener('click', () => {
      if (S.meta.part === 'listening') renderPick();
      else startObjective(S.meta.part === 'wrong' ? 'reading' : S.meta.part);
    });
    $('#btnRetryWrong').addEventListener('click', () => {
      const rows = S.result ? S.result.rows : [];
      const items = [];
      rows.forEach(r => r.rows.forEach(x => { if (!x.sub && !x.ok) items.push(x.it); }));
      if (!items.length) { toast('没有错题'); return; }
      const byGid = {};
      items.forEach(it => { (byGid[it.gid] = byGid[it.gid] || []).push(it); });
      const idx = index();
      const groups = Object.keys(byGid).map(gid => {
        const base = idx.gmap[gid];
        if (!base) return null;
        const nos = new Set(byGid[gid].map(x => x.no));
        return Object.assign({}, base, { items: base.items.filter(x => nos.has(x.no)) });
      }).filter(Boolean);
      if (!groups.length) { toast('无法重建这些题目'); return; }
      startSession(groups, { level: S.meta.level, part: 'wrong', title: '本次错题' });
    });

    $('#btnWrongHome').addEventListener('click', () => { S.part = null; renderPick(); });
    $('#btnWrongPractice').addEventListener('click', practiceWrong);
    $('#btnWrongClear').addEventListener('click', () => {
      if (!Object.keys(loadWrong()).length) { toast('错题本已经是空的'); return; }
      if (!confirm('清空错题本后无法恢复，确定？')) return;
      saveJSON(K_WRONG, {});
      renderWrong();
      toast('错题本已清空');
    });
  }

  function bindUnload(on) {
    window.onbeforeunload = on
      ? function (e) { if (S.view === 'quiz' && !S.submitted && answeredCount() > 0) { e.preventDefault(); e.returnValue = ''; } }
      : null;
  }

  /* ---------------- 启动 ---------------- */
  window.SelfTestDrill = {
    startObjective, startListening, startPick, startSession, groupsOf, renderWrong, practiceWrong,
    wrongEntries, loadWrong, answeredCount, doSubmit,
    state: S
  };

  function init() {
    if (!PAPERS.length) {
      document.body.innerHTML = '<div class="empty" style="padding:60px">未找到题库数据，请确认 data/papers.js 存在。</div>';
      return;
    }
    bindGlobal();
    const qs = new URLSearchParams(location.search);
    const lv = qs.get('level');
    if (lv === 'cet4' || lv === 'cet6') S.level = lv;
    if (qs.get('wrong') === '1') { renderWrong(); return; }
    const part = qs.get('part');
    if (part && PARTS[part]) {
      S.part = part;
      renderPick();
      const cfg = $('#cfgPanel');
      if (cfg) setTimeout(() => cfg.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
      return;
    }
    renderPick();
  }

  init();
})();
