/* selftestCET 四六级机考模拟 —— 主逻辑 */
(function () {
  const PAPERS = window.__PAPERS || [];
  // 六级 130 分钟（写作 30 + 听力 30 + 阅读 40 + 翻译 30）；四级 125 分钟（听力 25）
  const durationOf = (p) => ((p && p.level === 'cet4') ? 125 : 130) * 60;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const FIELD_LABEL = {
    '定位': '定位句', '信号': '信号词', '替换': '同义替换', '排除': '干扰项排除',
    '词性槽': '词性判断', '依据': '选择依据', '竞争词': '竞争词辨析', '易错': '易错提醒',
    '锚点': '定位锚点', '改写': '同义改写', '辨邻': '邻段辨析',
    '判型': '题型判断', '拆句': '题干拆解', '选项': '选项分析',
    '翻译': '题干翻译', '题目': '题目', '解析': '解析', '分析': '分析'
  };

  const PART_MAX = { listening: 248.5, cloze: 35.5, long: 71, reading: 142, writing: 106.5, translation: 106.5 };

  const S = {
    view: 'home',
    paper: null,
    units: [],
    ui: 0,
    answers: {},
    marked: {},
    submitted: false,
    remaining: 130 * 60,
    timerId: null,
    filter: 'all',
    ai: {},
    aiLoading: {},
    audio: {},      // 'listen-0' -> { url, name, size, blob, shared }
    audioAll: null, // 全卷听力共用的音频
    audioUrls: []   // 待回收的 blob URL
  };

  /* ---------------- 通用 ---------------- */
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), ms || 2400);
  }

  function wordCount(text) {
    const t = String(text || '').trim();
    if (!t) return 0;
    return t.split(/\s+/).filter(Boolean).length;
  }

  function storeKey(suffix, id) { return 'itest6_' + suffix + '_' + id; }

  function loadState(id) {
    try { S.answers = JSON.parse(localStorage.getItem(storeKey('ans', id)) || '{}') || {}; } catch (e) { S.answers = {}; }
    try { S.marked = JSON.parse(localStorage.getItem(storeKey('mark', id)) || '{}') || {}; } catch (e) { S.marked = {}; }
    try { S.ai = JSON.parse(localStorage.getItem(storeKey('ai', id)) || '{}') || {}; } catch (e) { S.ai = {}; }
    try {
      const at = JSON.parse(localStorage.getItem(storeKey('attempt', id)) || 'null');
      if (at && !at.submitted) {
        const spent = Math.floor((Date.now() - at.startAt) / 1000);
        S.remaining = Math.max(0, durationOf(S.paper) - spent);
        S.submitted = false;
        return at;
      }
      if (at && at.submitted) { S.submitted = true; S.remaining = 0; return at; }
    } catch (e) {}
    S.submitted = false;
    S.remaining = durationOf(S.paper);
    return null;
  }

  function saveAnswers() {
    if (!S.paper) return;
    localStorage.setItem(storeKey('ans', S.paper.id), JSON.stringify(S.answers));
  }
  function saveAi() {
    if (!S.paper) return;
    localStorage.setItem(storeKey('ai', S.paper.id), JSON.stringify(S.ai));
  }

  function saveMarks() {
    if (!S.paper) return;
    localStorage.setItem(storeKey('mark', S.paper.id), JSON.stringify(S.marked));
  }

  /* ---------------- 本地听力音频 ---------------- */
  const AUDIO_DB = 'selftestcet_audio';
  const AUDIO_STORE = 'files';

  let idbBroken = false;

  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('浏览器不支持 IndexedDB')); return; }
      if (idbBroken) { reject(new Error('IndexedDB 不可用')); return; }
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; idbBroken = true; reject(new Error('IndexedDB 打开超时')); } }, 4000);
      const req = indexedDB.open(AUDIO_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AUDIO_STORE)) db.createObjectStore(AUDIO_STORE);
      };
      req.onsuccess = () => { done = true; clearTimeout(timer); resolve(req.result); };
      req.onerror = () => { done = true; idbBroken = true; clearTimeout(timer); reject(req.error || new Error('IndexedDB 打开失败')); };
      req.onblocked = () => { done = true; idbBroken = true; clearTimeout(timer); reject(new Error('IndexedDB 被其他标签页占用')); };
    });
  }

  function idbReq(mode, fn) {
    return idbOpen().then(db => new Promise((resolve, reject) => {
      let result, settled = false;
      const finish = (fn2, v) => { if (settled) return; settled = true; clearTimeout(timer); try { db.close(); } catch (e) {} fn2(v); };
      const timer = setTimeout(() => finish(reject, new Error('IndexedDB 操作超时')), 6000);
      let tx;
      try { tx = db.transaction(AUDIO_STORE, mode); } catch (e) { finish(reject, e); return; }
      const req = fn(tx.objectStore(AUDIO_STORE));
      if (req) req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => finish(resolve, result);
      tx.onerror = () => finish(reject, tx.error || new Error('IndexedDB 事务失败'));
      tx.onabort = () => finish(reject, tx.error || new Error('IndexedDB 事务中断'));
    }));
  }

  const idbGet = (k) => idbReq('readonly', s => s.get(k)).catch(() => null);
  const idbDel = (k) => idbReq('readwrite', s => s.delete(k)).catch(() => {});
  async function idbPut(k, v) {
    try { await idbReq('readwrite', s => s.put(v, k)); return true; }
    catch (e) { console.warn('音频保存失败', e); return false; }
  }

  const audioKey = (suffix) => (S.paper ? S.paper.id + '|' + suffix : suffix);

  function makeEntry(rec, shared) {
    const url = URL.createObjectURL(rec.blob);
    S.audioUrls.push(url);
    return {
      url, blob: rec.blob, shared: !!shared,
      name: rec.name || '听力音频',
      size: rec.size || (rec.blob && rec.blob.size) || 0
    };
  }

  function releaseAudioUrls() {
    (S.audioUrls || []).forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
    S.audioUrls = [];
  }

  async function loadAudio(pid) {
    releaseAudioUrls();
    S.audio = {}; S.audioAll = null;
    const us = S.units.filter(u => u.kind === 'listening');
    const recs = await Promise.all(us.map(u => idbGet(pid + '|' + u.key)));
    us.forEach((u, i) => { if (recs[i] && recs[i].blob) S.audio[u.key] = makeEntry(recs[i], false); });
    const all = await idbGet(pid + '|__all__');
    if (all && all.blob) S.audioAll = makeEntry(all, true);
    paintAudio();
  }

  // 项目内置音频（audio/ 目录，随题库一起提供）
  function builtinAudio() {
    const m = (window.CET_AUDIO || {})[S.paper && S.paper.id];
    if (!m || !m.file) return null;
    return {
      url: m.file, builtin: true, shared: true,
      name: m.label || '听力音频',
      size: m.size || 0,
      sharedWith: m.sharedWith || ''
    };
  }

  function audioOf(u) {
    if (!u || u.kind !== 'listening') return null;
    return S.audio[u.key] || S.audioAll || builtinAudio();
  }

  function fmtSize(n) {
    if (!n) return '';
    return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function audioRate() {
    const r = Number(localStorage.getItem('itest6_audio_rate') || 1);
    return [0.75, 1, 1.25, 1.5].indexOf(r) >= 0 ? r : 1;
  }

  function audioCardHtml(u, a) {
    const srcLv = S.paper.level === 'cet4' ? 'cet4' : 'cet6';
    const srcId = String(S.paper.id).replace(/^c4-/, '');
    const srcLink = `<a class="btn small ghost" href="https://english-exam.lazynote.cn/${srcLv}/paper/${srcId}/?f=p" target="_blank" rel="noopener">来源页在线播放 ↗</a>`;
    const builtin = !!(a && a.builtin);
    const head = `<div class="ac-head">
        <span class="ac-label">听力音频</span>
        ${builtin ? '<span class="ac-badge">内置</span>' : ''}
        ${a ? `<span class="ac-file" title="${esc(a.name)}">${esc(a.name)}<i>${fmtSize(a.size)}${a.shared ? ' · 全卷共用' : ''}</i></span>`
      : '<span class="ac-file none">未导入本地音频</span>'}
        <span class="ac-spacer"></span>
        <button class="btn small ${a ? '' : 'primary'}" id="btnAudioPick">${a ? '更换音频' : '导入本地音频'}</button>
        ${a && !builtin ? '<button class="btn small ghost" id="btnAudioClear">移除</button>' : ''}
        ${srcLink}
      </div>`;
    const input = '<input type="file" id="audioFile" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.flac" multiple hidden>';

    if (!a) {
      const others = Object.keys(S.audio).filter(k => k !== u.key);
      const extra = (others.length && !S.audioAll)
        ? `<div class="hint" style="color:#a35c05;">其它听力部分已导入音频。若整卷共用一个文件，回到那一段点「本卷听力共用一个文件」即可全卷共用。</div>`
        : '';
      return `<div class="audio-card" data-sec="${u.key}">${head}${input}
        <div class="hint">支持 mp3 / m4a / wav 等格式，可一次选多个文件，按 Section A→B→C 依次对应。音频只保存在本机浏览器（IndexedDB），不会上传到任何服务器。</div>
        ${extra}
      </div>`;
    }

    const rate = audioRate();
    const rates = [0.75, 1, 1.25, 1.5].map(r =>
      `<button class="rate ${Math.abs(r - rate) < 0.01 ? 'on' : ''}" data-rate="${r}">${r}×</button>`).join('');
    const tail = builtin
      ? '<span class="ac-note">内置音频，已随题库离线提供；想用自己的录音点「更换音频」。</span>'
      : (a.shared ? '<button class="btn small" id="btnAudioSep">改为只用于本部分</button>'
        : '<button class="btn small" id="btnAudioAll">本卷听力共用一个文件</button>');
    return `<div class="audio-card" data-sec="${u.key}">${head}${input}
      <audio id="lisAudio" controls preload="metadata" src="${a.url}"></audio>
      <div class="ac-tools">
        <button class="btn small" data-seek="-5">回退 5 秒</button>
        <button class="btn small" data-seek="5">前进 5 秒</button>
        <span class="ac-rate">语速 ${rates}</span>
        <span class="ac-spacer"></span>
        ${tail}
      </div>
    </div>`;
  }

  function audioTimeKey(u, a) {
    return 'itest6_atime_' + S.paper.id + '_' + (a && a.shared ? 'all' : u.key);
  }

  function bindAudioHost(u) {
    const el = $('#lisAudio');
    if (!el) return;
    const a = audioOf(u);
    if (!a) return;
    const rate = audioRate();
    const tkey = audioTimeKey(u, a);
    const saved = Number(localStorage.getItem(tkey) || 0) || 0;

    const restore = () => {
      el.playbackRate = rate;
      el.defaultPlaybackRate = rate;
      el.defaultPlaybackRate = rate;
      if (saved > 0 && isFinite(el.duration) && saved < el.duration - 0.5) {
        try { el.currentTime = saved; } catch (e) {}
      }
    };
    if (el.readyState >= 1) restore();
    else el.addEventListener('loadedmetadata', restore, { once: true });

    let last = 0;
    el.addEventListener('timeupdate', () => {
      const now = Date.now();
      if (now - last < 2000) return;
      last = now;
      try { localStorage.setItem(tkey, String(el.currentTime)); } catch (e) {}
    });
    el.addEventListener('ended', () => { try { localStorage.removeItem(tkey); } catch (e) {} });
  }

  function paintAudio() {
    const host = $('#audioHost');
    if (!host) return;
    const u = S.units[S.ui];
    const hide = (pause) => {
      if (pause) { const el = $('#lisAudio'); if (el) el.pause(); }
      host.classList.add('hidden');
      host.innerHTML = '';
      host.dataset.sec = ''; host.dataset.sig = '';
    };
    if (S.view !== 'exam' || !S.paper) { hide(false); return; }
    if (!u || u.kind !== 'listening') { hide(true); return; }

    const a = audioOf(u);
    const sig = a ? a.url : 'empty';
    // 同一个音频（全卷共用）在 Section 之间切换时保留播放，不重建
    if (host.dataset.sig === sig && sig !== 'empty' && $('#lisAudio')) {
      host.dataset.sec = u.key;
      return;
    }
    host.dataset.sec = u.key;
    host.dataset.sig = sig;
    host.classList.remove('hidden');
    host.innerHTML = audioCardHtml(u, a);
    bindAudioHost(u);
  }

  async function importAudio(files) {
    const picked = Array.from(files || []).filter(f => f && f.size > 0);
    if (!picked.length) return;
    const us = S.units.filter(u => u.kind === 'listening');
    const cur = S.units[S.ui];
    const pos = Math.max(0, us.findIndex(u => u.key === (cur && cur.key)));
    const targets = us.slice(pos);
    const n = Math.min(picked.length, targets.length);
    let persisted = true;

    for (let i = 0; i < n; i++) {
      const f = picked[i], u = targets[i];
      const rec = { blob: f, name: f.name, size: f.size, type: f.type, at: Date.now() };
      const ok = await idbPut(audioKey(u.key), rec);
      if (!ok) {
        persisted = false;
        S.audio[u.key] = makeEntry(rec, false);
      }
    }
    if (persisted) await loadAudio(S.paper.id);
    else paintAudio();

    if (picked.length > n) toast(`已导入 ${n} 个音频；多余 ${picked.length - n} 个未使用`);
    else if (n === 1) toast('音频已导入，整卷共用一个文件时点「本卷听力共用一个文件」');
    else toast(`已导入 ${n} 个音频，按 Section 顺序对应`);

    if (!persisted) toast('浏览器未能持久保存音频，本次会话内有效', 3600);
  }

  async function clearAudio(u) {
    const a = audioOf(u);
    if (!a) return;
    if (a.shared) {
      if (!confirm('这个文件是本卷听力共用的，移除后所有听力部分都将没有音频。确定移除？')) return;
      await idbDel(audioKey('__all__'));
      S.audioAll = null;
    } else {
      await idbDel(audioKey(u.key));
      delete S.audio[u.key];
    }
    const el = $('#lisAudio');
    if (el) el.pause();
    paintAudio();
    toast('已移除本地音频');
  }

  async function shareAudioToAll(u) {
    const a = audioOf(u);
    if (!a || !a.blob) return;
    const ok = await idbPut(audioKey('__all__'), { blob: a.blob, name: a.name, size: a.size, type: a.type, at: Date.now() });
    for (const k of Object.keys(S.audio)) await idbDel(audioKey(k));
    S.audio = {};
    S.audioAll = makeEntry({ blob: a.blob, name: a.name, size: a.size }, true);
    paintAudio();
    toast(ok ? '已设为本卷听力共用音频' : '已应用（浏览器未持久保存，仅本次有效）');
  }

  async function unshareAudio(u) {
    const a = S.audioAll;
    if (!a || !a.blob) return;
    const rec = { blob: a.blob, name: a.name, size: a.size, type: a.type, at: Date.now() };
    await idbPut(audioKey(u.key), rec);
    await idbDel(audioKey('__all__'));
    S.audioAll = null;
    S.audio[u.key] = makeEntry(rec, false);
    paintAudio();
    toast('已改为仅本部分使用');
  }

  function setAudioRate(r) {
    localStorage.setItem('itest6_audio_rate', String(r));
    const el = $('#lisAudio');
    if (el) { el.playbackRate = r; el.defaultPlaybackRate = r; }
    $$('#audioHost [data-rate]').forEach(b => b.classList.toggle('on', Number(b.dataset.rate) === r));
  }

  /* ---------------- 单元构建 ---------------- */
  // 四级：A 1–7（短篇新闻）、B 8–15（长对话）、C 16–25（听力篇章）
  // 六级：A 1–8（长对话）、B 9–15（听力篇章）、C 16–25（讲座/讲话）
  function listeningSection(from, level) {
    const aMax = level === 'cet4' ? 7 : 8;
    if (from <= aMax) return 'Section A';
    if (from <= 15) return 'Section B';
    return 'Section C';
  }

  function buildUnits(p) {
    const units = [];
    units.push({
      key: 'writing', kind: 'writing', part: 'Part I', title: 'Writing',
      sub: '30 minutes · 1 篇作文', nos: ['W'], directions: p.writing.directions
    });
    (p.listening || []).forEach((g, i) => {
      units.push({
        key: 'listen-' + i, kind: 'listening', part: 'Part II',
        title: 'Listening Comprehension · ' + listeningSection(g.from, p.level),
        sub: `第 ${g.from}–${g.to} 题`,
        nos: g.questions.map(q => q.no), group: g
      });
    });
    units.push({
      key: 'cloze', kind: 'cloze', part: 'Part III', title: 'Reading · Section A',
      sub: '选词填空 · 第 26–35 题', nos: (p.cloze.blanks || []).map(b => b.no),
      directions: p.cloze.directions
    });
    units.push({
      key: 'long', kind: 'long', part: 'Part III', title: 'Reading · Section B',
      sub: '长篇阅读（信息匹配）· 第 36–45 题', nos: (p.long.statements || []).map(s => s.no),
      directions: p.long.directions
    });
    (p.reading || []).forEach((ps, i) => {
      units.push({
        key: 'read-' + i, kind: 'reading', part: 'Part III', title: 'Reading · Section C',
        sub: `${ps.title} · 第 ${ps.questions[0].no}–${ps.questions[ps.questions.length - 1].no} 题`,
        nos: ps.questions.map(q => q.no), passage: ps
      });
    });
    units.push({
      key: 'translation', kind: 'translation', part: 'Part IV', title: 'Translation',
      sub: '30 minutes · 汉译英', nos: ['T'], directions: p.translation.directions
    });
    return units;
  }

  function allObjective(p) {
    const list = [];
    (p.listening || []).forEach(g => g.questions.forEach(q => list.push({ ...q, part: 'listening' })));
    (p.cloze.blanks || []).forEach(b => list.push({ no: b.no, part: 'cloze', answer: b.answer, explain: b.explain, isCloze: true }));
    (p.long.statements || []).forEach(s => list.push({ no: s.no, part: 'long', answer: s.answer, explain: s.explain, stem: s.stem, isMatch: true }));
    (p.reading || []).forEach(ps => ps.questions.forEach(q => list.push({ ...q, part: 'reading', passage: ps })));
    return list;
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    S.view = 'home';
    document.body.classList.remove('in-quiz');
    $('#view-home').classList.remove('hidden');
    $('#view-exam').classList.add('hidden');
    $('#view-result').classList.add('hidden');
    $('#examTools').classList.add('hidden');
    $('#topTitle').textContent = '';
    stopTimer();

    const card = (p) => {
      const ans = (() => { try { return JSON.parse(localStorage.getItem(storeKey('ans', p.id)) || '{}'); } catch (e) { return {}; } })();
      const done = Object.keys(ans).filter(k => ans[k]).length;
      const total = 55 + 2;
      const pct = Math.round(done / total * 100);
      let at = null;
      try { at = JSON.parse(localStorage.getItem(storeKey('attempt', p.id)) || 'null'); } catch (e) {}
      const submitted = at && at.submitted;
      return `<div class="paper-card">
        <div class="pc-top">
          <span class="pc-tag">${p.level === 'cet4' ? 'CET-4' : 'CET-6'}</span>
          <span class="pc-meta">${(() => {
            const a = (window.CET_AUDIO || {})[p.id];
            if (!p.listening || !p.listening.length) return '缺少听力';
            if (a && a.sharedWith) return '听力·共用录音';
            return a ? '含听力音频' : '听力需导入音频';
          })()}</span>
        </div>
        <div class="pc-title">${esc(p.label)}</div>
        <div class="pc-meta"><span>55 题客观题</span><span>作文 + 翻译</span><span>${p.level === 'cet4' ? 125 : 130} 分钟</span></div>
        <div class="progress-line"><i style="width:${pct}%"></i></div>
        <div class="pc-meta"><span>已作答 ${done}/${total}</span><span>${submitted ? '已交卷' : '未交卷'}</span></div>
        <div class="pc-actions">
          <button class="btn primary small" data-start="${p.id}">${submitted ? '查看解析' : (done ? '继续作答' : '开始考试')}</button>
          ${submitted ? `<button class="btn small" data-review="${p.id}">查看解析</button>` : ''}
        </div>
      </div>`;
    };

    const grid = $('#paperGrid');
    const levels = [['cet6', '六级'], ['cet4', '四级']];
    grid.innerHTML = levels.map(([lv, name]) => {
      const list = PAPERS.filter(p => (p.level || 'cet6') === lv);
      if (!list.length) return '';
      return `<div class="level-head">
          <h3>${name}</h3>
          <span class="pc-meta">${list.length} 套 · ${name === '四级' ? 125 : 130} 分钟/套</span>
        </div>
        <div class="paper-grid">${list.map(card).join('')}</div>`;
    }).join('');

    const n4 = PAPERS.filter(p => p.level === 'cet4').length;
    const n6 = PAPERS.filter(p => (p.level || 'cet6') === 'cet6').length;
    $('#homeStat').textContent = `共 ${PAPERS.length} 套（六级 ${n6} · 四级 ${n4}）· ${PAPERS.length * 55} 道客观题`;
  }

  /* ---------------- 开始考试 ---------------- */
  function startPaper(id, gotoResult) {
    const p = PAPERS.find(x => x.id === id);
    if (!p) return;
    S.paper = p;
    S.units = buildUnits(p);
    S.ui = 0;
    S.ai = {};
    S.filter = 'all';
    loadAudio(id); // 异步恢复本机已导入的听力音频
    const at = loadState(id);
    if (gotoResult || S.submitted) {
      showResult(true);
      return;
    }
    if (!at) {
      localStorage.setItem(storeKey('attempt', id), JSON.stringify({ startAt: Date.now(), submitted: false }));
      S.remaining = durationOf(S.paper);
    }
    showExam();
  }

  function showExam() {
    S.view = 'exam';
    document.body.classList.add('in-quiz');
    $('#view-home').classList.add('hidden');
    $('#view-result').classList.add('hidden');
    $('#view-exam').classList.remove('hidden');
    $('#examTools').classList.remove('hidden');
    $('#topTitle').textContent = `${S.paper.label} · ${S.paper.level === 'cet4' ? 'CET-4' : 'CET-6'} 机考模拟`;
    renderUnit(0);
    startTimer();
  }

  /* ---------------- 计时 ---------------- */
  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? String(h) + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function startTimer() {
    stopTimer();
    paintTimer();
    S.timerId = setInterval(() => {
      S.remaining -= 1;
      paintTimer();
      if (S.remaining <= 0) {
        stopTimer();
        toast('考试时间到，自动交卷');
        doSubmit(true);
      }
    }, 1000);
  }
  function stopTimer() { if (S.timerId) { clearInterval(S.timerId); S.timerId = null; } }
  function paintTimer() {
    const el = $('#timer');
    if (!el) return;
    el.textContent = fmt(S.remaining);
    el.classList.toggle('low', S.remaining <= 5 * 60);
  }

  /* ---------------- 答题卡 ---------------- */
  function renderSheet() {
    const p = S.paper;
    const total = 55 + 2;
    const done = countAnswered();
    const groups = [
      { t: '写作', items: [{ k: 'W', label: '作文' }] },
      { t: '听力', items: range(1, 25) },
      { t: '选词填空', items: range(26, 35) },
      { t: '长篇阅读', items: range(36, 45) },
      { t: '仔细阅读', items: range(46, 55) },
      { t: '翻译', items: [{ k: 'T', label: '翻译' }] }
    ];
    const html = [`<h3>答题卡 <span>${done}/${total}</span></h3>`];
    groups.forEach(g => {
      const narrow = g.items.length === 1;
      html.push(`<div class="sheet-group"><div class="sg-title"><span>${g.t}</span><span>${g.items.filter(i => S.answers[i.k]).length}/${g.items.length}</span></div>`);
      html.push(`<div class="sheet-grid ${narrow ? 'wide' : ''}">`);
      g.items.forEach(it => {
        const k = it.k !== undefined ? it.k : it;
        const isCur = currentNoSet().has(k);
        const cls = ['qbtn'];
        if (S.answers[k]) cls.push('done');
        if (selectedMark(k)) cls.push('marked');
        if (isCur) cls.push('cur');
        html.push(`<button class="${cls.join(' ')}" data-goto="${k}">${it.label || it}</button>`);
      });
      html.push('</div></div>');
    });
    html.push(`<div class="legend"><span><i class="l-done"></i>已答</span><span><i></i>未答</span><span><i class="l-mark"></i>标记</span></div>`);
    $('#sheet').innerHTML = html.join('');
  }

  function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }

  function selectedMark(k) {
    const u = S.units[S.ui];
    return u && S.marked[u.key];
  }
  function currentNoSet() {
    const u = S.units[S.ui];
    return new Set(u ? u.nos.map(String) : []);
  }
  function countAnswered() {
    return Object.keys(S.answers).filter(k => S.answers[k] && String(S.answers[k]).trim()).length;
  }

  /* ---------------- 单元渲染 ---------------- */
  function renderUnit(i) {
    S.ui = Math.max(0, Math.min(S.units.length - 1, i));
    const u = S.units[S.ui];
    const p = S.paper;

    $('#paperHead').innerHTML = `
      <span class="part-chip">${u.part}</span>
      <h2>${esc(u.title)}</h2>
      <span class="sub">${esc(u.sub || '')}</span>`;

    let body = '';
    if (u.directions && u.kind !== 'writing' && u.kind !== 'translation') body += `<div class="directions">${esc(u.directions)}</div>`;

    if (u.kind === 'writing') body += renderWriting(p);
    if (u.kind === 'listening') body += renderListening(u);
    if (u.kind === 'cloze') body += renderCloze(p);
    if (u.kind === 'long') body += renderLong(p);
    if (u.kind === 'reading') body += renderReading(u);
    if (u.kind === 'translation') body += renderTranslation(p);

    const bodyEl = $('#unitBody');
    bodyEl.innerHTML = body;
    bodyEl.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    $('#pagerMid').textContent = `第 ${S.ui + 1} / ${S.units.length} 部分`;
    $('#btnPrev').disabled = S.ui === 0;
    $('#btnNext').disabled = S.ui === S.units.length - 1;
    $('#btnMark').textContent = S.marked[u.key] ? '取消标记' : '标记本题';
    paintAudio();
    renderSheet();
    bindUnitEvents();
  }

  function renderChoice(q, idx) {
    const cur = S.answers[q.no];
    const opts = (q.options || []).map(o => {
      const sel = cur === o.letter;
      return `<button class="opt ${sel ? 'sel' : ''}" data-pick="${q.no}" data-letter="${o.letter}">
        <span class="lt">${o.letter}</span><span>${esc(o.text)}</span></button>`;
    }).join('');
    return `<div class="qblock" id="q-${q.no}">
      <div class="qstem"><span class="qno">${q.no}</span>${q.stem ? `<span class="en">${esc(q.stem)}</span>` : '<span style="color:#99a2ae;font-size:13px">听力 · 第 ' + q.no + ' 题</span>'}</div>
      <div class="opts">${opts}</div>
    </div>`;
  }

  function renderWriting(p) {
    const w = p.writing;
    const val = S.answers['W'] || '';
    const wc = wordCount(val);
    const minW = w.minWords || 150;
    return `<div class="prompt-box">
        <span class="k">题目要求</span>
        ${esc(w.directions || '')}
        ${w.opening ? `<div class="quote" style="margin-top:10px">“${esc(w.opening)}”</div>` : ''}
      </div>
      <div class="write-area">
        <textarea class="answer" id="essayW" placeholder="在此输入你的作文…（建议 ${minW}–${w.maxWords || 200} 词）">${esc(val)}</textarea>
        <div class="wordcount"><span>要求 ${minW}–${w.maxWords || 200} 词</span><span id="wcW">${wc} 词</span></div>
      </div>`;
  }

  function renderTranslation(p) {
    const t = p.translation;
    const val = S.answers['T'] || '';
    const cn = (t.paragraphs || []).join('\n');
    return `<div class="prompt-box">
        <span class="k">中文原文</span>
        <div class="cn-text">${esc(cn)}</div>
      </div>
      <div class="write-area">
        <textarea class="answer" id="essayT" placeholder="在此输入你的英文译文…">${esc(val)}</textarea>
        <div class="wordcount"><span>要求：译文准确、通顺</span><span id="wcT">${wordCount(val)} 词</span></div>
      </div>`;
  }

  function renderListening(u) {
    const g = u.group;
    const sharedNote = S.paper.listening_shared
      ? `<div class="note" style="margin-bottom:16px;">${esc(S.paper.listening_shared)}</div>` : '';
    const hasBuiltin = !!((window.CET_AUDIO || {})[S.paper.id]);
    const tip = `<div class="note" style="margin-bottom:18px;">
      本部分为听力题，卷面只印选项，问题与原文都在音频里。音频在页面上方「听力音频」区播放${hasBuiltin ? '（本套录音已内置，打开即可听）' : '（需先导入本地音频文件）'}，听到题号后直接在下方作答。
    </div>`;
    return sharedNote + tip +
      `<p style="font-size:14px;color:#55616f;margin:0 0 6px;">${esc(g.intro || '')}</p>` +
      g.questions.map(q => renderChoice(q)).join('');
  }

  function renderCloze(p) {
    const bank = p.cloze.bank || [];
    const letters = bank.map(b => b.letter);
    const select = (no) => {
      const cur = S.answers[no] || '';
      const opts = ['<option value="">--</option>'].concat(bank.map(b =>
        `<option value="${b.letter}" ${cur === b.letter ? 'selected' : ''}>${b.letter}. ${esc(b.word)}</option>`)).join('');
      return `<span class="blank-sel"><select data-blank="${no}">${opts}</select></span>`;
    };
    const paras = (p.cloze.paragraphs || []).map(txt => {
      const html = esc(txt).replace(/_{2,}\s*(\d{2})\s*_{2,}/g, (m, no) => select(no));
      return `<p>${html}</p>`;
    }).join('');
    return `<div class="passage">${paras}</div>
      <div class="bank">${bank.map(b => `<span><b>${b.letter}</b>${esc(b.word)}</span>`).join('')}</div>`;
  }

  function renderLong(p) {
    const title = (p.long.title_parts || []).join(' ');
    const paras = (p.long.paragraphs || []).map(x =>
      `<div class="para"><span class="lt">${x.letter}</span><div>${esc(x.text)}</div></div>`).join('');
    const maxLetter = (p.long.paragraphs || []).reduce((m, x) => Math.max(m, x.letter.charCodeAt(0)), 65);
    const opts = ['<option value="">--</option>'];
    for (let c = 65; c <= maxLetter; c++) opts.push(`<option value="${String.fromCharCode(c)}">${String.fromCharCode(c)}</option>`);
    const rows = (p.long.statements || []).map(s => {
      const cur = S.answers[s.no] || '';
      const sel = opts.map(o => o.replace('value="' + cur + '"', 'value="' + cur + '" selected')).join('');
      return `<div class="match-row" id="q-${s.no}">
        <div class="st"><span class="qno">${s.no}</span>${esc(s.stem)}</div>
        <select data-match="${s.no}">${sel}</select>
      </div>`;
    }).join('');
    return `${title ? `<div class="title-en">${esc(title)}</div>` : ''}
      <div class="paras">${paras}</div>
      <div class="exp-title">下面的陈述分别来自哪一个段落？</div>
      ${rows}`;
  }

  function renderReading(u) {
    const ps = u.passage;
    const paras = (ps.paragraphs || []).map(t => `<p>${esc(t)}</p>`).join('');
    return `<div class="title-en">${esc(ps.title)}</div>
      <div class="passage">${paras}</div>
      <div style="height:8px"></div>
      ${ps.questions.map(q => renderChoice(q)).join('')}`;
  }

  /* ---------------- 事件 ---------------- */
  function bindUnitEvents() {
    $$('#unitBody .opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const no = btn.dataset.pick;
        const letter = btn.dataset.letter;
        S.answers[no] = S.answers[no] === letter ? '' : letter;
        saveAnswers();
        // 局部刷新，避免滚动跳动
        const block = btn.closest('.qblock');
        $$('.opt', block).forEach(b => b.classList.toggle('sel', S.answers[no] === b.dataset.letter));
        renderSheet();
      });
    });
    $$('#unitBody select[data-blank]').forEach(sel => {
      sel.addEventListener('change', () => {
        S.answers[sel.dataset.blank] = sel.value;
        saveAnswers(); renderSheet();
      });
    });
    $$('#unitBody select[data-match]').forEach(sel => {
      sel.addEventListener('change', () => {
        S.answers[sel.dataset.match] = sel.value;
        saveAnswers(); renderSheet();
      });
    });
    const w = $('#essayW');
    if (w) w.addEventListener('input', () => {
      S.answers['W'] = w.value;
      $('#wcW').textContent = wordCount(w.value) + ' 词';
      saveAnswers(); renderSheet();
    });
    const t = $('#essayT');
    if (t) t.addEventListener('input', () => {
      S.answers['T'] = t.value;
      $('#wcT').textContent = wordCount(t.value) + ' 词';
      saveAnswers(); renderSheet();
    });
  }

  function gotoKey(k) {
    const idx = S.units.findIndex(u => u.nos.map(String).includes(String(k)));
    if (idx < 0) return;
    if (idx !== S.ui) renderUnit(idx);
    const el = $('#q-' + k) || $('#essay' + (k === 'W' ? 'W' : 'T'));
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const u = S.units[S.ui];
    if (u.kind === 'writing' || u.kind === 'translation') {
      const ta = $('#unitBody textarea');
      if (ta) ta.focus();
    }
    renderSheet();
  }

  /* ---------------- 交卷 ---------------- */
  function askSubmit() {
    const done = countAnswered();
    const blank = 57 - done;
    $('#confirmTitle').textContent = '确认交卷？';
    $('#confirmText').textContent = `已作答 ${done} / 57 项，${blank > 0 ? '还有 ' + blank + ' 项未作答。' : '全部作答完毕。'}交卷后将立即出分并展示逐题解析。`;
    $('#confirmMask').classList.add('show');
  }

  /* ---------------- 错题入库（与专项练习共用 drill6_wrong） ---------------- */
  const WRONG_KEY = 'drill6_wrong';
  function harvestWrong() {
    try {
      let w = {};
      try { w = JSON.parse(localStorage.getItem(WRONG_KEY) || '{}') || {}; } catch (e) { w = {}; }
      const now = Date.now();
      const rows = [];
      const p = S.paper;
      (p.listening || []).forEach(g => (g.questions || []).forEach(q => rows.push(['listening', q])));
      (p.cloze.blanks || []).forEach(b => rows.push(['cloze', b]));
      (p.long.statements || []).forEach(s => rows.push(['long', s]));
      (p.reading || []).forEach(ps => (ps.questions || []).forEach(q => rows.push(['reading', q])));

      let added = 0;
      rows.forEach(([part, q]) => {
        const mine = S.answers[q.no];
        if (!mine) return;                       // 整卷里没作答的不算错题
        if (String(mine).trim().toUpperCase() === String(q.answer || '').trim().toUpperCase()) return;
        const k = p.id + '#' + q.no;
        const cur = w[k] || { pid: p.id, part, no: q.no, times: 0, first: now };
        cur.pid = p.id;
        cur.part = part;
        cur.no = q.no;
        cur.times = (Number(cur.times) || 0) + 1;
        cur.at = now;
        cur.streak = 0;
        cur.due = now;                           // 立刻排进待复习
        if (!cur.first) cur.first = now;
        w[k] = cur;
        added++;
      });

      const keys = Object.keys(w);
      if (keys.length > 300) {
        keys.sort((a, b) => (w[a].at || 0) - (w[b].at || 0));
        keys.slice(0, keys.length - 300).forEach(k => delete w[k]);
      }
      localStorage.setItem(WRONG_KEY, JSON.stringify(w));
      S.harvested = added;
    } catch (e) { S.harvested = 0; }
  }

  function doSubmit(auto) {
    $('#confirmMask').classList.remove('show');
    stopTimer();
    S.submitted = true;
    localStorage.setItem(storeKey('attempt', S.paper.id), JSON.stringify({ startAt: Date.now(), submitted: true, submitAt: Date.now() }));
    saveAnswers();
    harvestWrong();
    showResult();
  }

  /* ---------------- 判分 ---------------- */
  function calcScore() {
    const p = S.paper;
    const res = { listening: [0, 0], cloze: [0, 0], long: [0, 0], reading: [0, 0] };
    (p.listening || []).forEach(g => g.questions.forEach(q => {
      res.listening[1]++;
      if (S.answers[q.no] === q.answer) res.listening[0]++;
    }));
    (p.cloze.blanks || []).forEach(b => {
      res.cloze[1]++;
      if (S.answers[b.no] === b.answer) res.cloze[0]++;
    });
    (p.long.statements || []).forEach(s => {
      res.long[1]++;
      if (S.answers[s.no] === s.answer) res.long[0]++;
    });
    (p.reading || []).forEach(ps => ps.questions.forEach(q => {
      res.reading[1]++;
      if (S.answers[q.no] === q.answer) res.reading[0]++;
    }));

    const score = {
      listening: res.listening[1] ? res.listening[0] / res.listening[1] * PART_MAX.listening : 0,
      cloze: res.cloze[1] ? res.cloze[0] / res.cloze[1] * PART_MAX.cloze : 0,
      long: res.long[1] ? res.long[0] / res.long[1] * PART_MAX.long : 0,
      reading: res.reading[1] ? res.reading[0] / res.reading[1] * PART_MAX.reading : 0
    };
    score.objective = score.listening + score.cloze + score.long + score.reading;
    score.correct = { listening: res.listening[0], cloze: res.cloze[0], long: res.long[0], reading: res.reading[0] };
    score.totalQ = { listening: res.listening[1], cloze: res.cloze[1], long: res.long[1], reading: res.reading[1] };
    const w = S.ai['W'] && typeof S.ai['W'].score === 'number' ? S.ai['W'].score : null;
    const t = S.ai['T'] && typeof S.ai['T'].score === 'number' ? S.ai['T'].score : null;
    score.writing = w;
    score.translation = t;
    score.subjective = (w != null ? w / 15 * PART_MAX.writing : 0) + (t != null ? t / 15 * PART_MAX.translation : 0);
    score.hasSubjective = w != null || t != null;
    score.final = score.objective + score.subjective;
    return score;
  }

  /* ---------------- 结果页 ---------------- */
  function showResult() {
    S.view = 'result';
    document.body.classList.remove('in-quiz');
    $('#view-home').classList.add('hidden');
    $('#view-exam').classList.add('hidden');
    $('#view-result').classList.remove('hidden');
    $('#examTools').classList.add('hidden');
    $('#topTitle').textContent = `${S.paper.label} · 成绩与解析`;
    stopTimer();
    paintResultHead();
    renderReviewBar();
    renderReview();
  }

  function paintResultHead() {
    const s = calcScore();
    const shown = s.hasSubjective ? s.final : s.objective;
    const maxShown = s.hasSubjective ? 710 : 497.5;
    const pct = Math.min(100, shown / maxShown * 100);
    const label = s.hasSubjective ? '估算总分' : '客观题得分';
    const bar = (name, got, max) => `<div class="bar-row">
        <div class="lab"><span>${name}</span><span>${got.toFixed(1)} / ${max}</span></div>
        <div class="bar"><i style="width:${Math.min(100, got / max * 100)}%"></i></div>
      </div>`;
    $('#resultHead').innerHTML = `
      <div class="score-ring" style="--p:${pct.toFixed(1)}%"><div>
        <div class="n">${shown.toFixed(0)}</div><div class="u">${label} / ${maxShown}</div>
      </div></div>
      <div class="score-meta">
        <h2><span class="lv-tag ${S.paper.level === 'cet4' ? 'c4' : 'c6'}">${S.paper.level === 'cet4' ? 'CET-4' : 'CET-6'}</span>${esc(S.paper.label)}</h2>
        <p>客观题 ${s.objective.toFixed(1)} 分（听力 ${s.correct.listening}/${s.totalQ.listening} · 选词 ${s.correct.cloze}/${s.totalQ.cloze} · 长篇 ${s.correct.long}/${s.totalQ.long} · 仔细 ${s.correct.reading}/${s.totalQ.reading}）${s.hasSubjective ? '' : '；写作/翻译未批改，使用页面底部「AI 批改」可计入总分。'}</p>
        <div class="bars">
          ${bar('听力', s.listening, PART_MAX.listening)}
          ${bar('选词填空', s.cloze, PART_MAX.cloze)}
          ${bar('长篇阅读', s.long, PART_MAX.long)}
          ${bar('仔细阅读', s.reading, PART_MAX.reading)}
          ${bar('写作', s.writing != null ? s.writing / 15 * PART_MAX.writing : 0, PART_MAX.writing)}
          ${bar('翻译', s.translation != null ? s.translation / 15 * PART_MAX.translation : 0, PART_MAX.translation)}
        </div>
        ${S.harvested > 0 ? `<p class="pc-meta" style="margin-top:8px;">本轮答错的 ${S.harvested} 题已收进错题本 · <a href="drill.html?review=1">去复习 →</a></p>` : ''}
      </div>`;
  }

  function renderReviewBar() {
    const s = calcScore();
    const wrong = (s.totalQ.listening + s.totalQ.cloze + s.totalQ.long + s.totalQ.reading) -
      (s.correct.listening + s.correct.cloze + s.correct.long + s.correct.reading);
    $('#reviewBar').innerHTML = `
      <span class="pc-meta" style="margin-right:6px;">逐题解析</span>
      <button class="pill ${S.filter === 'all' ? 'on' : ''}" data-filter="all">全部 ${57}</button>
      <button class="pill ${S.filter === 'wrong' ? 'on' : ''}" data-filter="wrong">只看错题 ${wrong}</button>
      <button class="pill ${S.filter === 'blank' ? 'on' : ''}" data-filter="blank">未作答</button>
      <span style="flex:1"></span>
      <button class="btn small" id="btnExpand">展开/收起原文</button>`;
  }

  function expHtml(explain) {
    if (!explain || !Object.keys(explain).length) return '';
    const rows = Object.keys(explain).map(k => {
      const v = String(explain[k] || '').trim();
      if (!v) return '';
      const label = FIELD_LABEL[k] || k;
      return `<div class="exp-field"><span class="k">${esc(label)}</span><div class="v">${esc(v)}</div></div>`;
    }).join('');
    return `<div class="exp"><div class="exp-title">解析</div>${rows}</div>`;
  }

  function statusOf(no) {
    const q = allObjective(S.paper).find(x => x.no === no);
    if (!q) return { cls: 'miss', text: '未作答' };
    const mine = S.answers[no];
    if (!mine) return { cls: 'miss', text: '未作答' };
    return mine === q.answer ? { cls: 'correct', text: '回答正确' } : { cls: 'wrong', text: '回答错误' };
  }

  function clozeSentence(p, no) {
    const txt = (p.cloze.paragraphs || []).join('\n');
    const parts = txt.split(/(?<=[.?!])\s+/);
    const hit = parts.find(x => new RegExp('_{2,}\\s*' + no + '\\s*_{2,}').test(x));
    return hit || '';
  }

  function renderReview() {
    const p = S.paper;
    const list = [];
    const obj = allObjective(p);

    const objectiveCard = (q) => {
      const st = statusOf(q.no);
      if (S.filter === 'wrong' && st.cls === 'correct') return '';
      if (S.filter === 'blank' && st.cls !== 'miss') return '';
      let stem = q.stem || '';
      let opts = q.options || [];
      if (q.isCloze) {
        stem = clozeSentence(p, q.no) || `第 ${q.no} 题`;
        const bank = p.cloze.bank || [];
        opts = bank.map(b => ({ letter: b.letter, text: b.word }));
      }
      if (q.isMatch) {
        opts = (p.long.paragraphs || []).map(x => ({ letter: x.letter, text: '第 ' + x.letter + ' 段' }));
      }
      const mine = S.answers[q.no] || '';
      const optHtml = opts.map(o => {
        const isRight = o.letter === q.answer;
        const isMine = o.letter === mine;
        const cls = isRight ? 'right' : (isMine ? 'wrong' : '');
        const mark = isRight ? '正确答案' : (isMine ? '你的选择' : '');
        return `<div class="opt ${cls}"><span class="lt">${o.letter}</span><span>${esc(o.text)}</span><span class="mark">${mark}</span></div>`;
      }).join('');
      const srcDetail = q.passage
        ? `<details style="margin:8px 0 2px;"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0;">查看原文</summary>
            <div class="passage" style="font-size:14.5px;margin-top:8px;">${q.passage.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}</div></details>` : '';
      return `<div class="review-card ${st.cls}" id="rq-${q.no}">
        <div class="rc-head"><span class="qno">${q.no}</span>
          <span class="rc-status ${st.cls}">${st.text}</span>
          <span class="rc-note">正确答案 <b>${esc(q.answer || '-')}</b> · 你的答案 <b>${esc(mine || '未答')}</b></span>
        </div>
        ${stem ? `<div class="rc-stem">${esc(stem).replace(/_{2,}\s*\d{2}\s*_{2,}/g, '______')}</div>` : ''}
        <div class="opts">${optHtml}</div>
        ${srcDetail}
        ${expHtml(q.explain)}
      </div>`;
    };

    // 按单元顺序输出
    S.units.forEach(u => {
      if (u.kind === 'writing' || u.kind === 'translation') {
        list.push(renderSubjectiveCard(u));
        return;
      }
      if (u.kind === 'cloze' || u.kind === 'long') {
        const nos = u.nos;
        const cards = nos.map(no => objectiveCard(obj.find(x => x.no === no))).filter(Boolean);
        if (cards.length) {
          list.push(`<h3 style="font-size:15px;margin:22px 0 10px;color:#33414f;">${esc(u.part + ' ' + u.title)} · ${esc(u.sub)}</h3>`);
          list.push(cards.join(''));
        }
        return;
      }
      const cards = u.nos.map(no => objectiveCard(obj.find(x => x.no === no))).filter(Boolean);
      if (cards.length) {
        list.push(`<h3 style="font-size:15px;margin:22px 0 10px;color:#33414f;">${esc(u.part + ' ' + u.title)} · ${esc(u.sub)}</h3>`);
        list.push(cards.join(''));
      }
    });

    $('#reviewList').innerHTML = list.join('') || '<div class="empty">没有符合条件的题目</div>';
    // 事件
    $$('#reviewList [data-ai]').forEach(btn => {
      btn.addEventListener('click', () => runAi(btn.dataset.ai));
    });
    renderReviewBar();
  }

  function renderSubjectiveCard(u) {
    if (S.filter === 'wrong' || S.filter === 'blank') {
      // 主观题始终显示（便于批改），但“只看错题”时也保留
    }
    const isW = u.kind === 'writing';
    const key = isW ? 'W' : 'T';
    const ans = S.answers[key] || '';
    const prompt = isW ? (S.paper.writing.directions || '') : '';
    const source = isW ? '' : (S.paper.translation.paragraphs || []).join('\n');
    const sample = isW ? S.paper.writing.sample : S.paper.translation.sample;
    const ai = S.ai[key];
    const loading = S.aiLoading[key];

    const aiPanel = loading
      ? `<div class="ai-box"><h4>AI 批改中…</h4><div class="hint">正在请求模型评分，请稍候（可在 API 设置页调整模型与超时）。</div></div>`
      : (ai ? renderAiResult(ai) : '');

    return `<h3 style="font-size:15px;margin:22px 0 10px;color:#33414f;">${esc(u.part + ' ' + u.title)} · ${isW ? '作文' : '翻译'}</h3>
      <div class="review-card">
        <div class="rc-head"><span class="qno">${isW ? 'W' : 'T'}</span>
          <span class="rc-note">${isW ? '写作 · 15 分制' : '翻译 · 15 分制'} · 你的作答 ${wordCount(ans)} 词</span></div>
        ${isW ? `<div class="rc-stem">${esc(prompt)}</div>` : `<div class="rc-stem">${esc(source)}</div>`}
        <div class="exp-title" style="color:#6b7787">你的作答</div>
        <pre class="sample" style="border-left:3px solid #cfd8e6;">${esc(ans || '（未作答）')}</pre>
        ${sample ? `<details style="margin-top:10px;"><summary style="cursor:pointer;font-size:13px;color:#1f5fb0;">查看参考${isW ? '范文' : '译文'}</summary>
          <pre class="sample">${esc(sample)}</pre>${isW ? `<a class="sample-link" href="essay.html?pid=${esc(S.paper.id)}">按段落结构读这篇范文 →</a>` : ''}</details>` : ''}
        <div class="ai-box">
          <h4>AI 批改 ${ai ? '<span class="rc-note">（已生成，可重新批改）</span>' : ''}</h4>
          <div class="hint">按四六级 15 分制评分，给出四维得分、问题定位与改写示范。需要在「API 设置」里填好接口。</div>
          <div class="ai-actions">
            <button class="btn primary small" data-ai="${key}" ${loading ? 'disabled' : ''}>${ai ? '重新批改' : '开始批改'}</button>
            <a class="btn small" href="api.html" target="_blank" rel="noopener">API 设置</a>
          </div>
          ${aiPanel}
        </div>
      </div>`;
  }

  function renderAiResult(ai) {
    const dims = (ai.dimensions || []).map(d => `
      <div class="ai-dim"><div class="lab"><span>${esc(d.name)}</span><span>${esc(String(d.score))}</span></div>
      <div class="bar"><i style="width:${Math.max(0, Math.min(100, Number(d.score) || 0))}%"></i></div></div>`).join('');
    const sec = (title, txt) => txt ? `<div style="margin-top:12px"><div class="exp-title" style="color:#6b7787">${title}</div><div class="ai-text">${esc(txt)}</div></div>` : '';
    return `<div style="margin-top:14px;border-top:1px dashed #dbe6f4;padding-top:12px;">
      <div class="ai-score"><b>${ai.score != null ? esc(String(ai.score)) : '—'}</b><span style="color:#6b7787;font-size:13px">/ 15 分</span>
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
    const isW = key === 'W';
    const answer = S.answers[key] || '';
    if (!answer.trim()) { toast('还没有作答内容'); return; }
    S.aiLoading[key] = true;
    renderReview();
    try {
      const res = await window.API.gradeEssay({
        kind: isW ? 'writing' : 'translation',
        level: S.paper.level === 'cet4' ? 'cet4' : 'cet6',
        prompt: isW ? (S.paper.writing.directions || '') : '把下面的中文段落翻译成英文：' + (S.paper.translation.paragraphs || []).join(''),
        source: isW ? '' : (S.paper.translation.paragraphs || []).join('\n'),
        answer,
        words: wordCount(answer)
      });
      S.ai[key] = res;
      saveAi();
      toast('批改完成');
    } catch (err) {
      console.error(err);
      toast(err.message.split('\n')[0], 4200);
      alert('批改失败：\n' + err.message + '\n\n可打开「API 设置」检查接口地址、模型名与密钥。');
    } finally {
      S.aiLoading[key] = false;
      paintResultHead();
      renderReview();
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindGlobal() {
    document.addEventListener('click', (e) => {
      const start = e.target.closest('[data-start]');
      if (start) { startPaper(start.dataset.start, false); return; }
      const rev = e.target.closest('[data-review]');
      if (rev) { startPaper(rev.dataset.review, true); return; }
      const goto = e.target.closest('[data-goto]');
      if (goto) {
        if (S.view !== 'exam') return;
        gotoKey(goto.dataset.goto);
        return;
      }
      const filt = e.target.closest('[data-filter]');
      if (filt) { S.filter = filt.dataset.filter; renderReview(); return; }
      if (e.target.closest('#btnAudioPick')) {
        const inp = $('#audioFile');
        if (inp) inp.click();
        return;
      }
      if (e.target.closest('#btnAudioClear')) { clearAudio(S.units[S.ui]); return; }
      if (e.target.closest('#btnAudioAll')) { shareAudioToAll(S.units[S.ui]); return; }
      if (e.target.closest('#btnAudioSep')) { unshareAudio(S.units[S.ui]); return; }
      const rbtn = e.target.closest('#audioHost [data-rate]');
      if (rbtn) { setAudioRate(Number(rbtn.dataset.rate)); return; }
      const sbtn = e.target.closest('#audioHost [data-seek]');
      if (sbtn) {
        const el = $('#lisAudio');
        if (el) el.currentTime = Math.max(0, el.currentTime + Number(sbtn.dataset.seek));
        return;
      }
      if (e.target.closest('#btnExpand')) {
        $$('#reviewList details').forEach(d => { d.open = !d.open; });
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'audioFile') {
        const picked = Array.from(e.target.files || []);
        e.target.value = '';
        if (window.SelfTestCET) window.SelfTestCET.lastPicked = picked.length;
        importAudio(picked);
      }
    });

    $('#btnPrev').addEventListener('click', () => renderUnit(S.ui - 1));
    $('#btnNext').addEventListener('click', () => renderUnit(S.ui + 1));
    $('#btnMark').addEventListener('click', () => {
      const u = S.units[S.ui];
      S.marked[u.key] = !S.marked[u.key];
      saveMarks(); renderSheet();
      $('#btnMark').textContent = S.marked[u.key] ? '取消标记' : '标记本题';
    });
    $('#btnSubmit').addEventListener('click', askSubmit);
    $('#confirmCancel').addEventListener('click', () => $('#confirmMask').classList.remove('show'));
    $('#confirmOk').addEventListener('click', () => doSubmit(false));
    $('#btnSheet').addEventListener('click', () => {
      const s = $('#sheet');
      s.scrollIntoView({ behavior: 'smooth', block: 'start' });
      s.style.outline = '2px solid #bcd4ef';
      setTimeout(() => { s.style.outline = ''; }, 900);
    });
    $('#btnBackHome').addEventListener('click', renderHome);
    $('#btnRetake').addEventListener('click', () => {
      if (!confirm('重做将清空本套已保存的作答，确定吗？')) return;
      const id = S.paper.id;
      localStorage.removeItem(storeKey('ans', id));
      localStorage.removeItem(storeKey('mark', id));
      localStorage.removeItem(storeKey('attempt', id));
      localStorage.removeItem(storeKey('ai', id));
      S.answers = {}; S.marked = {}; S.submitted = false; S.ai = {};
      startPaper(id, false);
    });
    window.addEventListener('beforeunload', (e) => {
      if (S.view === 'exam' && countAnswered() > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  /* ---------------- 启动 ---------------- */
  // 调试 / 自测入口：便于脚本化导入听力音频，正常使用时无需调用
  window.SelfTestCET = {
    importAudio,
    clearAudio,
    shareAudioToAll,
    doSubmit,
    calcScore,
    state: S,
    lastPicked: null
  };

  function init() {
    if (!PAPERS.length) {
      document.body.innerHTML = '<div class="empty" style="padding:60px">未找到题库数据，请确认 data/papers.js 存在。</div>';
      return;
    }
    bindGlobal();
    renderHome();
    // 深链接：index.html?paper=2026-06-1[&result=1]
    const qs = new URLSearchParams(location.search);
    const pid = qs.get('paper');
    if (pid && PAPERS.some(x => x.id === pid)) {
      startPaper(pid, qs.get('result') === '1');
      if (qs.get('unit') && S.view === 'exam') renderUnit(Number(qs.get('unit')) || 0);
    }
  }

  init();
})();
