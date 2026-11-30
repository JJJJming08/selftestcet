/* 共享的 API 配置与批改调用（考试页 / API 页共用） */
(function () {
  const STORE_KEY = 'itest6_api_cfg_v1';

  const DEFAULT_PROMPT = [
    '你是一名资深大学英语四六级阅卷老师，熟悉 CET-4 / CET-6 写作与翻译评分标准。',
    '请按用户给出的考试级别（四级或六级）对照相应评分标准，严格按 15 分制评分（0-15 分，可给 0.5 分），并给出可执行的修改建议。',
    '要求：',
    '1. 先判断是否切题、字数是否达标、是否有明显跑题或抄袭模板；',
    '2. 从内容、结构、语言（词汇/句式/语法）四个维度分别打分（0-100）；',
    '3. 指出最影响分数的 2-3 个具体问题，引用原文片段说明；',
    '4. 给出一段改写示范（保持原意，提升到 12-13 分水平，长度与原文字数相当）。',
    '只输出 JSON，不要输出 Markdown 代码块或多余说明，格式为：',
    '{"score": 11.5, "band": "第四档（10-12分）", "dimensions": [{"name":"内容","score":82},{"name":"结构","score":78},{"name":"语言","score":70},{"name":"语法","score":75}], "strengths": "……", "problems": "……", "suggestions": "……", "revised": "……"}'
  ].join('\n');

  const PRESETS = {
    deepseek: { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    openai: { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    dashscope: { label: '阿里云百炼（通义）', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    zhipu: { label: '智谱 GLM', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
    moonshot: { label: 'Moonshot Kimi', baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
    ollama: { label: '本地 Ollama', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:7b' },
    custom: { label: '自定义 / 代理地址', baseUrl: 'http://127.0.0.1:8787/v1', model: '' }
  };

  function getConfig() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch (e) { saved = {}; }
    return Object.assign({
      provider: 'deepseek',
      baseUrl: PRESETS.deepseek.baseUrl,
      apiKey: '',
      model: PRESETS.deepseek.model,
      temperature: 0.3,
      timeout: 90,
      prompt: DEFAULT_PROMPT
    }, saved);
  }

  function saveConfig(cfg) {
    const clean = Object.assign({}, cfg);
    localStorage.setItem(STORE_KEY, JSON.stringify(clean));
  }

  /* 修正常见的手输错误：全角冒号/斜杠、零宽字符、多余空白、漏写协议 */
  function normalizeBase(raw) {
    let s = String(raw == null ? '' : raw)
      .replace(/[\u200b-\u200f\ufeff]/g, '')
      .replace(/：/g, ':')
      .replace(/／/g, '/')
      .replace(/．/g, '.')
      .replace(/，/g, ',')
      .replace(/　/g, ' ')
      .replace(/\s+/g, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
    return s.replace(/\/+$/, '');
  }

  function isLocalUrl(u) {
    return /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/i.test(u);
  }

  function endpoint(baseUrl) {
    const b = normalizeBase(baseUrl);
    if (!b) throw new Error('请先填写接口地址（Base URL），例如 https://api.deepseek.com/v1');
    if (/\/chat\/completions$/i.test(b)) return b;
    return b + '/chat/completions';
  }

  /* 组装一条能直接照做的错误说明 */
  function networkError(url, err) {
    const lines = [
      '无法连接接口：' + ((err && err.message) || err),
      '实际请求：' + url
    ];
    if (location.protocol === 'https:' && /^http:\/\//i.test(url) && !isLocalUrl(url)) {
      lines.push('原因：当前页面是 HTTPS，浏览器禁止它请求 HTTP 接口（混合内容拦截）。把地址改成 https:// 开头即可。');
      return lines.join('\n');
    }
    lines.push('常见原因，按可能性排序：');
    lines.push('① 接口地址不对：Base URL 只需到 /v1 这一级，多写路径会打到不存在的接口');
    lines.push('② 浏览器插件拦截：广告拦截、代理/加速类扩展会掐断请求，换无痕窗口可验证');
    lines.push('③ 网络到不了该域名：校园网、公司网、部分手机流量会拦 API 域名');
    lines.push('④ 服务商不允许浏览器直连（跨域）：需要加一层中转代理');
    lines.push('点上面的「环境自检」能自动判断属于哪一种。');
    return lines.join('\n');
  }

  async function chat(messages, opts) {
    const cfg = Object.assign({}, getConfig(), opts || {});
    const url = endpoint(cfg.baseUrl);
    if (location.protocol === 'https:' && /^http:\/\//i.test(url) && !isLocalUrl(url)) {
      throw new Error('当前页面是 HTTPS，接口地址却是 HTTP，浏览器会直接拦截（混合内容）。\n请把接口地址改成 https:// 开头。\n实际请求：' + url);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.max(10, cfg.timeout || 90) * 1000);
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) headers['Authorization'] = 'Bearer ' + cfg.apiKey;
    let resp;
    try {
      resp = await fetch(url, {
        method: 'POST',
        headers,
        signal: ctrl.signal,
        body: JSON.stringify({
          model: cfg.model,
          messages,
          temperature: Number(cfg.temperature) || 0,
          stream: false
        })
      });
    } catch (err) {
      clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        throw new Error('请求超时（' + cfg.timeout + 's）。可调大超时，或换更快的模型。\n实际请求：' + url);
      }
      throw new Error(networkError(url, err));
    }
    clearTimeout(timer);
    const raw = await resp.text();
    if (!resp.ok) {
      let detail = raw.slice(0, 400);
      try { const j = JSON.parse(raw); detail = (j.error && (j.error.message || j.error.code)) || detail; } catch (e) {}
      const hint = resp.status === 401 || resp.status === 403
        ? '\n→ Key 无效、没填、欠费或没有该模型权限，请到服务商控制台核对。'
        : resp.status === 404
          ? '\n→ 地址路径不对：Base URL 只填到 /v1，不要带 /chat/completions 之外的路径。'
          : resp.status === 429
            ? '\n→ 触发限流或余额不足，稍后再试。'
            : resp.status >= 500
              ? '\n→ 服务端故障，稍后重试或换服务商。'
              : '';
      throw new Error('接口返回 ' + resp.status + '：' + detail + hint + '\n实际请求：' + url);
    }
    let data;
    try { data = JSON.parse(raw); } catch (e) { throw new Error('接口返回的不是 JSON：' + raw.slice(0, 200) + '\n实际请求：' + url); }
    const msg = data.choices && data.choices[0] && (data.choices[0].message || data.choices[0].delta);
    const content = msg && (msg.content || msg.reasoning_content);
    if (!content) throw new Error('接口没有返回文本内容，请检查模型名是否可用（当前：' + (cfg.model || '未填') + '）。');
    return { text: content, usage: data.usage || null };
  }

  /* 逐层自检：地址格式 → 协议 → 网络可达 → 跨域放行。不发真实批改请求，也不带 Key。 */
  async function diagnose(cfg) {
    const out = { url: '', checks: [] };
    const add = (ok, title, detail) => out.checks.push({ ok: !!ok, title: title, detail: detail });

    let url;
    try {
      url = endpoint(cfg && cfg.baseUrl);
    } catch (e) {
      add(false, '地址格式', e.message);
      return out;
    }
    out.url = url;
    add(true, '地址格式', url);

    const pageProto = location.protocol.replace(':', '');
    if (location.protocol === 'https:' && /^http:\/\//i.test(url) && !isLocalUrl(url)) {
      add(false, '协议一致', '页面是 HTTPS，接口是 HTTP，浏览器会以混合内容为由直接拦下');
      add(false, '结论', '把接口地址改成 https:// 开头，或改用 HTTPS 的代理地址');
      return out;
    }
    add(true, '协议一致', pageProto.toUpperCase() + ' 页面 → ' + (url.split(':')[0]).toUpperCase() + ' 接口');

    const probe = async (opts, ms) => {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), ms || 15000);
      try { return { ok: true, resp: await fetch(url, Object.assign({ signal: c.signal }, opts)) }; }
      catch (e) { return { ok: false, err: e }; }
      finally { clearTimeout(t); }
    };

    // 1) no-cors：只验证网络层能不能到（TLS、DNS、防火墙）
    const net = await probe({ method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
    if (!net.ok) {
      const msg = net.err && net.err.name === 'AbortError' ? '15 秒内没有建立连接' : ((net.err && net.err.message) || '未知错误');
      add(false, '网络可达', '连不上：' + msg);
      add(false, '结论', '请求没发出去，属于网络或浏览器拦截，和 Key 无关。换个网络、关掉代理类扩展再试。');
      return out;
    }
    add(true, '网络可达', '域名解析、TLS 握手都正常');

    // 2) 真实跨域请求，不带 Key：能读到 401 也说明跨域放行
    const cors = await probe({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: (cfg && cfg.model) || 'ping', messages: [{ role: 'user', content: 'ping' }], stream: false })
    }, 20000);
    if (!cors.ok) {
      const msg = cors.err && cors.err.name === 'AbortError' ? '超时 20 秒' : ((cors.err && cors.err.message) || '未知错误');
      add(false, '跨域放行', '网络通，但浏览器读不到响应：' + msg);
      add(false, '结论', '该服务商不允许浏览器直连，需要加一层中转代理（页面底部有做法）');
      return out;
    }
    const st = cors.resp.status;
    add(true, '跨域放行', '浏览器能读到响应（HTTP ' + st + '）');
    if (st === 401 || st === 403) {
      add(true, '结论', '链路完全正常。401/403 是预期的——自检故意不带 Key，接下来只差一个有效的 API Key');
    } else {
      add(true, '结论', cfg && cfg.apiKey ? '链路正常，若批改仍失败请核对模型名：' + (cfg.model || '未填') : '链路正常，但还没填 API Key');
    }
    return out;
  }

  function parseJsonLoose(text) {
    let t = String(text).trim();
    t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const i = t.indexOf('{');
    const j = t.lastIndexOf('}');
    if (i >= 0 && j > i) t = t.slice(i, j + 1);
    return JSON.parse(t);
  }

  function buildMessages(payload) {
    const cfg = getConfig();
    const kind = payload.kind === 'translation' ? '汉译英（段落翻译）' : '写作（Essay）';
    const grade = payload.level === 'cet4' ? '大学英语四级（CET-4）' : '大学英语六级（CET-6）';
    const parts = [
      '题型：' + kind + '（' + grade + '）',
      '题目要求：' + (payload.prompt || '（未提供）'),
      payload.source ? '中文原文：\n' + payload.source : '',
      '学生作答：\n' + (payload.answer || '（空白）'),
      '字数统计：约 ' + (payload.words || 0) + ' 词'
    ].filter(Boolean);
    return [
      { role: 'system', content: cfg.prompt || DEFAULT_PROMPT },
      { role: 'user', content: parts.join('\n\n') }
    ];
  }

  async function gradeEssay(payload) {
    const messages = buildMessages(payload);
    const { text, usage } = await chat(messages);
    let obj;
    try {
      obj = parseJsonLoose(text);
    } catch (e) {
      obj = { score: null, band: '模型未返回标准 JSON', strengths: text, problems: '', suggestions: '', dimensions: [], revised: '' };
    }
    obj._raw = text;
    obj._usage = usage;
    return obj;
  }

  window.API = {
    STORE_KEY, DEFAULT_PROMPT, PRESETS,
    getConfig, saveConfig, normalizeBase, endpoint, chat, diagnose, gradeEssay, parseJsonLoose
  };
})();
