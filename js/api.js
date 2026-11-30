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

  /* 清洗 Key：去零宽字符、引号、反引号、内部空白，以及误带的 Bearer 前缀。
     复制 Key 时最常见的三种污染都能在这里消掉，避免发出 Bearer Bearer sk-xxx。 */
  function normalizeKey(raw) {
    let k = String(raw == null ? '' : raw)
      .replace(/[\u200b-\u200f\ufeff]/g, '')
      .replace(/^[\s"'`]+/, '')
      .replace(/[\s"'`]+$/, '')
      .replace(/\s+/g, '');
    k = k.replace(/^Bearer/i, '').replace(/^[:：]+/, '');
    return k;
  }

  /* 给页面用的 Key 体检：只描述形态，不返回值本身 */
  function keyInfo(raw) {
    const s = String(raw == null ? '' : raw);
    const key = normalizeKey(raw);
    const notes = [];
    if (!key) return { key: '', len: 0, notes: ['还没填 Key'] };

    const quoted = /^[\s]*["'`]/.test(s) || /["'`][\s]*$/.test(s);
    if (quoted) notes.push('带了引号或反引号，已清掉');
    else if (/^\s|\s$/.test(s)) notes.push('首尾有空格或换行，已自动清除');

    const core = s.trim().replace(/^["'`]+|["'`]+$/g, '');
    if (/^Bearer/i.test(core)) notes.push('多写了 Bearer 前缀，已自动去掉');
    else if (/\s/.test(core)) notes.push('中间夹了空格或换行，已自动清除');

    if (/[\u200b-\u200f\ufeff]/.test(s)) notes.push('夹了不可见字符，已清除');
    if (/[^\x21-\x7e]/.test(key)) notes.push('含有中文标点或全角字符，Key 只会是英文数字和 -');
    if (!/^sk-/i.test(key) && !/^[A-Za-z0-9_-]{24,}$/.test(key)) notes.push('格式不像常见 Key（多数以 sk- 开头）');
    return { key: key, len: key.length, notes: notes };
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

  /* 401/403 精准归因：DeepSeek 等服务的鉴权层会回显 Key 末四位（****abcd）。
     有回显 = Key 确实发到了服务端，只是无效；无回显 = 请求里压根没带 Key。 */
  function authHint(raw, key) {
    const echo = /api key:\s*(\*+[A-Za-z0-9_\-]+)/i.exec(String(raw));
    if (!key) {
      return '\n→ 这次请求没有带上 API Key（Authorization 头是空的），服务端按匿名请求拒绝，和 Key 本身无关。'
        + '\n  ① 看「API Key」输入框里是不是真的有内容；'
        + '\n  ② 填完必须点一次「保存配置」——考试页读的是已保存的配置，没点保存就还是旧值。';
    }
    if (echo) {
      return '\n→ Key 已发到服务端（服务端看到的是 ' + echo[1] + '），但判定无效。'
        + '\n  常见于：复制时抄漏字符、Key 已被删除或过期、Key 不属于当前平台。'
        + '\n  到服务商控制台重新生成一个再试。';
    }
    return '\n→ Key 已随请求发出，但被网关拒绝且没有回显。'
      + '\n  先确认这个 Key 属于当前接口地址的服务商，再确认账户状态（欠费、被冻结）。';
  }

  async function chat(messages, opts) {
    const cfg = Object.assign({}, getConfig(), opts || {});
    const url = endpoint(cfg.baseUrl);
    if (location.protocol === 'https:' && /^http:\/\//i.test(url) && !isLocalUrl(url)) {
      throw new Error('当前页面是 HTTPS，接口地址却是 HTTP，浏览器会直接拦截（混合内容）。\n请把接口地址改成 https:// 开头。\n实际请求：' + url);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.max(10, cfg.timeout || 90) * 1000);
    const key = normalizeKey(cfg.apiKey);
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers['Authorization'] = 'Bearer ' + key;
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
        ? authHint(raw, key)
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

  /* 逐层自检：地址格式 → 协议 → 网络可达 → 跨域放行 → 鉴权有效性。
     前四层不带 Key（验证链路本身），最后一层带 Key（验证 Key 到底能不能用）。 */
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

    const key = normalizeKey(cfg && cfg.apiKey);
    if (!key) {
      add(false, '鉴权', '没有可用的 API Key，请求会以匿名身份发出，服务端必然返回 401');
      add(false, '结论', '把 Key 填进「API Key」并点一次「保存配置」——不点保存，考试页读到的仍是空值');
      return out;
    }

    const auth = await probe({
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: (cfg && cfg.model) || 'ping',
        messages: [{ role: 'user', content: 'hi' }],
        stream: false,
        max_tokens: 8
      })
    }, 30000);
    if (!auth.ok) {
      const msg = auth.err && auth.err.name === 'AbortError' ? '超时 30 秒' : ((auth.err && auth.err.message) || '未知错误');
      add(false, '鉴权', '带 Key 的请求没拿到响应：' + msg);
      add(false, '结论', '这一步失败多半是跨域被拦，回看上一行');
      return out;
    }

    const ast = auth.resp.status;
    const araw = await auth.resp.text().catch(() => '');
    const echo = /api key:\s*(\*+[A-Za-z0-9_\-]+)/i.exec(araw);
    if (ast === 200) {
      add(true, '鉴权', 'Key 有效，模型已正常返回内容');
      add(true, '结论', '配置完全可用，可以开始批改了');
    } else if (echo) {
      add(false, '鉴权', 'Key 已发到服务端（末四位 ' + echo[1] + '），但被判定无效');
      add(false, '结论', 'Key 抄错了、已被删除或不属于该平台，到控制台重新生成一个');
    } else if (ast === 401 || ast === 403) {
      add(false, '鉴权', '被拒绝且服务端没有回显 Key，说明 Authorization 头没真正发出去');
      add(false, '结论', '重新粘贴一次 Key，注意别带引号、空格或 Bearer 前缀');
    } else {
      add(false, '鉴权', 'HTTP ' + ast + '：' + araw.slice(0, 120));
      add(false, '结论', '鉴权已通过但调用出错，多半是模型名不对：' + ((cfg && cfg.model) || '未填'));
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
    getConfig, saveConfig, normalizeBase, normalizeKey, keyInfo, endpoint, chat, diagnose, gradeEssay, parseJsonLoose
  };
})();
