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
    custom: { label: '自定义 / 本地代理', baseUrl: 'http://127.0.0.1:8787/v1', model: '' }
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

  function endpoint(baseUrl) {
    let b = (baseUrl || '').trim().replace(/\/+$/, '');
    if (!b) throw new Error('请先填写接口地址（Base URL）');
    if (/\/chat\/completions$/.test(b)) return b;
    return b + '/chat/completions';
  }

  async function chat(messages, opts) {
    const cfg = Object.assign({}, getConfig(), opts || {});
    const url = endpoint(cfg.baseUrl);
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
      if (err && err.name === 'AbortError') throw new Error('请求超时（' + cfg.timeout + 's）。可调大超时或换更快的模型。');
      throw new Error('无法连接接口：' + err.message + '\n如果接口本身不允许浏览器跨域（CORS），请用项目里的 proxy.py 起本地代理，把接口地址改为 http://127.0.0.1:8787/v1。');
    }
    clearTimeout(timer);
    const raw = await resp.text();
    if (!resp.ok) {
      let detail = raw.slice(0, 400);
      try { const j = JSON.parse(raw); detail = (j.error && (j.error.message || j.error.code)) || detail; } catch (e) {}
      throw new Error('接口返回 ' + resp.status + '：' + detail);
    }
    let data;
    try { data = JSON.parse(raw); } catch (e) { throw new Error('接口返回的不是 JSON：' + raw.slice(0, 200)); }
    const msg = data.choices && data.choices[0] && (data.choices[0].message || data.choices[0].delta);
    const content = msg && (msg.content || msg.reasoning_content);
    if (!content) throw new Error('接口没有返回文本内容，请检查模型名是否可用。');
    return { text: content, usage: data.usage || null };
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

  window.API = { STORE_KEY, DEFAULT_PROMPT, PRESETS, getConfig, saveConfig, chat, gradeEssay, parseJsonLoose };
})();
