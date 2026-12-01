# -*- coding: utf-8 -*-
"""
把 12 套真题（六级 6 套 + 四级 6 套；Word 卷面 + 解析版 PDF 文本）构建成前端可用的 JSON 数据。
输出：E:/1/itest/data/papers.js  (window.__PAPERS = [...])
"""
import re, os, json, zipfile, html

SRC = r'E:/1/itest/data_src'
TXT = SRC + '/txt'

PAPERS = [
    ('2026-06-1', 'cet6', '2026-06-1', '2026年6月六级真题第1套', '2026年6月 · 第1套', '2026-06-1'),
    ('2026-06-2', 'cet6', '2026-06-2', '2026年6月六级真题第2套', '2026年6月 · 第2套', '2026-06-2'),
    ('2026-06-3', 'cet6', '2026-06-3', '2026年6月六级真题第3套', '2026年6月 · 第3套', '2026-06-3'),
    ('2025-12-1', 'cet6', '2025-12-1', '2025年12月六级真题第1套', '2025年12月 · 第1套', '2025-12-1'),
    ('2025-12-2', 'cet6', '2025-12-2', '2025年12月六级真题第2套', '2025年12月 · 第2套', '2025-12-2'),
    ('2025-12-3', 'cet6', '2025-12-3', '2025年12月六级真题第3套', '2025年12月 · 第3套', '2025-12-3'),
    ('2025-06-1', 'cet6', 'cet6-2025-06-1', '2025年6月六级真题第1套', '2025年6月 · 第1套', '2025-06-1'),
    ('2025-06-2', 'cet6', 'cet6-2025-06-2', '2025年6月六级真题第2套', '2025年6月 · 第2套', '2025-06-2'),
    ('2025-06-3', 'cet6', 'cet6-2025-06-3', '2025年6月六级真题第3套', '2025年6月 · 第3套', '2025-06-3'),
    ('2024-12-1', 'cet6', 'cet6-2024-12-1', '2024年12月六级真题第1套', '2024年12月 · 第1套', '2024-12-1'),
    ('2024-12-2', 'cet6', 'cet6-2024-12-2', '2024年12月六级真题第2套', '2024年12月 · 第2套', '2024-12-2'),
    ('2024-12-3', 'cet6', 'cet6-2024-12-3', '2024年12月六级真题第3套', '2024年12月 · 第3套', '2024-12-3'),
    ('c4-2026-06-1', 'cet4', 'cet4-2026-06-1', 'cet4-2026年6月四级真题第1套', '2026年6月 · 第1套', '2026-06-1'),
    ('c4-2026-06-2', 'cet4', 'cet4-2026-06-2', 'cet4-2026年6月四级真题第2套', '2026年6月 · 第2套', '2026-06-2'),
    ('c4-2026-06-3', 'cet4', 'cet4-2026-06-3', 'cet4-2026年6月四级真题第3套', '2026年6月 · 第3套', '2026-06-3'),
    ('c4-2025-12-1', 'cet4', 'cet4-2025-12-1', 'cet4-2025年12月四级真题第1套', '2025年12月 · 第1套', '2025-12-1'),
    ('c4-2025-12-2', 'cet4', 'cet4-2025-12-2', 'cet4-2025年12月四级真题第2套', '2025年12月 · 第2套', '2025-12-2'),
    ('c4-2025-12-3', 'cet4', 'cet4-2025-12-3', 'cet4-2025年12月四级真题第3套', '2025年12月 · 第3套', '2025-12-3'),
]

LEVEL_NAME = {'cet6': '六级真题', 'cet4': '四级真题'}

FOOTER_RE = re.compile(r'懒笔记\s*·\s*https?://|english-exam\.lazynote\.cn')
BLANK_RE = re.compile(r'_{2,}\s*\(?(\d{2})\)?\s*_{2,}|_{2,}\s*(\d{3})?\s*_{2,}')


def tidy_cn(s):
    return re.sub(r'(?<=[\u4e00-\u9fff])[ \t]+(?=[\u4e00-\u9fff])', '', s)


def clean(s):
    s = html.unescape(s)
    s = s.replace('\u00ad', '').replace('\xa0', ' ')
    return s.strip()


def docx_paras(path):
    z = zipfile.ZipFile(path)
    xml = z.read('word/document.xml').decode('utf-8')
    xml = re.sub(r'<w:tab[^>]*/>', '\t', xml)
    xml = re.sub(r'<w:br[^>]*/>', '\n', xml)
    paras = re.findall(r'<w:p[ >].*?</w:p>', xml, re.S)
    out = []
    for p in paras:
        # 段落内可能有多个 run，用换行衔接
        txt = ''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, re.S))
        txt = clean(txt)
        if not txt:
            continue
        if '<w:' in txt:  # 首段样式垃圾
            txt = re.sub(r'<[^>]+>', '', txt).strip()
            if not txt:
                continue
        if FOOTER_RE.search(txt):
            continue
        out.append(txt)
    return out


NUM_Q = re.compile(r'^(\d{1,2})\.\s*(.*)$')
OPT = re.compile(r'^([A-O])\)\s*(.+)$')
BANK2 = re.compile(r"^([A-O])\s+([A-Za-z][A-Za-z\-']{1,18})$")
GROUP = re.compile(r'^Questions?\s+(\d{1,2})\s*(?:to|-|–|~|and|&)\s*(\d{1,2})\s+are based on', re.I)


def parse_paper(text_name, pid=None):
    paras = docx_paras(f'{SRC}/{pid or text_name}.docx')
    paper = {
        'id': '', 'title': '', 'writing': {}, 'listening': [], 'cloze': {},
        'long': {}, 'reading': [], 'translation': {},
    }
    state = None          # writing | listening | cloze | long | reading | translation
    sub = None            # listening: A/B/C ; reading: passage
    buf = []              # 当前语段缓冲
    cur_q = None          # 当前题目
    bank = []             # 词库
    group = None          # 听力题组
    passage = None

    def flush_passage():
        nonlocal buf
        if buf:
            if state == 'cloze':
                paper['cloze'].setdefault('paragraphs', []).extend(buf)
            elif state == 'long':
                # 段落缓冲（标题等）
                paper['long'].setdefault('title_parts', []).extend(buf)
            elif state == 'reading' and passage is not None:
                passage.setdefault('paragraphs', []).extend(buf)
            elif state == 'writing':
                paper['writing'].setdefault('extra', []).extend(buf)
            elif state == 'translation':
                paper['translation'].setdefault('paragraphs', []).extend(buf)
            buf = []

    for raw in paras:
        line = raw.strip()
        if not line:
            continue

        # ---------- Part 标题 ----------
        if re.match(r'^Part\s+(?:I{1,3}V?|\u2160|\u2161|\u2162|\u2163)\s', line):
            flush_passage()
            low = line.lower()
            if 'writing' in low:
                state = 'writing'; sub = None
                paper['writing']['title'] = 'Part I  Writing (30 minutes)'
            elif 'listening' in low:
                state = 'listening'; sub = None
                paper['listening_title'] = 'Part II  Listening Comprehension (30 minutes)'
            elif 'reading' in low:
                state = 'reading'; sub = None
                paper['reading_title'] = 'Part III  Reading Comprehension (40 minutes)'
            elif 'translation' in low:
                state = 'translation'; sub = None
                paper['translation']['title'] = 'Part IV  Translation (30 minutes)'
            continue

        # ---------- Directions ----------
        if line.startswith('Directions:'):
            if state == 'writing':
                paper['writing']['directions'] = line
                m = re.search(r'begins with the sentence\s*["\u201c]([^"\u201d]+)["\u201d]', line, re.I)
                if m:
                    paper['writing']['opening'] = m.group(1)
                m2 = re.search(r'least\s+(\d+)\s+words', line, re.I)
                if m2:
                    paper['writing']['minWords'] = int(m2.group(1))
                m3 = re.search(r'(?:no|not)\s+more than\s+(\d+)\s+words', line, re.I)
                if m3:
                    paper['writing']['maxWords'] = int(m3.group(1))
            elif state == 'listening':
                if sub and group is None:
                    pass
                paper.setdefault('listening_directions', {})
                paper['listening_directions'][sub or 'A'] = line
            elif state == 'cloze':
                paper['cloze']['directions'] = line
            elif state == 'long':
                paper['long']['directions'] = line
            elif state == 'reading':
                paper['reading_directions'] = line
            elif state == 'translation':
                paper['translation']['directions'] = line
            continue

        # ---------- Section ----------
        if re.match(r'^Section\s+[ABC]$', line):
            flush_passage()
            sub = line.split()[-1]
            cur_q = None
            if state in ('reading', 'cloze', 'long'):
                if sub == 'A':
                    state = 'cloze'
                    paper['cloze'] = {'section': 'A', 'directions': '', 'paragraphs': [], 'bank': [], 'blanks': []}
                elif sub == 'B':
                    state = 'long'
                    paper['long'] = {'section': 'B', 'directions': '', 'paragraphs': [], 'statements': []}
                elif sub == 'C':
                    state = 'reading'
                    paper['reading_section'] = 'C'
            if state == 'listening':
                group = None
            continue

        # ---------- 听力题组 ----------
        g = GROUP.match(line)
        if state == 'listening' and g:
            flush_passage()
            group = {'from': int(g.group(1)), 'to': int(g.group(2)), 'intro': line, 'questions': []}
            paper['listening'].append(group)
            cur_q = None
            continue

        # ---------- 阅读 Section C 的 Passages ----------
        if state == 'reading' and re.match(r'^Passage\s+(One|Two|Three)$', line):
            flush_passage()
            passage = {'title': line, 'paragraphs': [], 'questions': []}
            paper['reading'].append(passage)
            cur_q = None
            continue

        # ---------- 选词填空词库 ----------
        if state == 'cloze' and not cur_q and len(paper['cloze']['bank']) < 15:
            bm = OPT.match(line) or BANK2.match(line)
            if bm:
                flush_passage()
                paper['cloze']['bank'].append({'letter': bm.group(1), 'word': bm.group(2)})
                continue

        # ---------- 长篇阅读段落 ----------
        if state == 'long':
            m = OPT.match(line)
            if m and not re.match(r'^\d', line):
                # 段落 A) ...（在出现第 36 题之前都算段落）
                if not any(s.get('no') for s in paper['long'].get('statements', [])):
                    flush_passage()
                    paper['long']['paragraphs'].append({'letter': m.group(1), 'text': m.group(2)})
                    continue

        # ---------- 题目 ----------
        m = NUM_Q.match(line)
        if m and state in ('listening', 'reading', 'long'):
            no = int(m.group(1))
            rest = m.group(2).strip()
            # 排除误判：词库行等
            valid = False
            if state == 'listening' and group and group['from'] <= no <= group['to']:
                valid = True
            elif state == 'reading' and passage is not None and 46 <= no <= 60:
                valid = True
            elif state == 'long' and 36 <= no <= 45:
                valid = True
            if valid:
                flush_passage()
                if state == 'long':
                    paper['long']['statements'].append({'no': no, 'stem': rest, 'options': []})
                    cur_q = paper['long']['statements'][-1]
                else:
                    cur_q = {'no': no, 'stem': rest, 'options': []}
                    if state == 'listening':
                        group['questions'].append(cur_q)
                    else:
                        passage['questions'].append(cur_q)
                continue

        # ---------- 选项 ----------
        if OPT.match(line) and cur_q is not None:
            m = OPT.match(line)
            cur_q['options'].append({'letter': m.group(1), 'text': m.group(2)})
            continue

        # ---------- 其他文本 ----------
        if state in ('cloze', 'long', 'reading', 'writing', 'translation'):
            # Section C 的 "Questions 46 to 50 are based on..." 提示行
            if re.match(r'^Questions?\s+\d+\s+to\s+\d+\s+are based on', line, re.I):
                continue
            # 选词填空的题目编号散行（如 "30 / 31 / 32 / 33 / 34 35"）
            if state == 'cloze' and re.fullmatch(r'(\d{2}\s*)+', line):
                continue
            buf.append(line)

    flush_passage()
    return paper


# ---------------- 解析文本 ----------------
FIELD_RE = re.compile(r'^【([^】]{1,8})】\s*(.*)$')


def parse_explanations(txt, level='cet6'):
    """解析版 PDF 的块顺序为：【题目】【翻译】中文选项 → 【答案】【定位】…【排除】→ 英文选项倾倒
    → 页脚 → 下一题的【题目】…。因此「题目/翻译」属于紧邻的下一题，必须从【答案】向前回扫取当前题。"""
    lines = [l.rstrip() for l in txt.split('\n')]
    ans_idx = [i for i, l in enumerate(lines) if l.strip().startswith('【答案】')]
    blocks = []
    for ki, i in enumerate(ans_idx):
        body = lines[i].strip()[len('【答案】'):].strip()
        letter = None
        m = re.match(r'^([A-Z])\s*\)?\s*(.*)$', body)
        if m:
            letter = m.group(1)
        else:
            m = re.match(r'^([A-Z])\s*段(.*)$', body)
            if m:
                letter = m.group(1)
        prev_end = ans_idx[ki - 1] if ki > 0 else -1

        # ---- 向前回扫：当前题的【题目】【翻译】 ----
        pre_start = None
        for j in range(i - 1, prev_end, -1):
            if lines[j].strip().startswith('【题目】'):
                pre_start = j
                break
        pre = {'题目': '', '翻译': ''}
        if pre_start is not None:
            cur_key = '题目'
            for j in range(pre_start, i):
                t = lines[j].strip()
                if not t:
                    continue
                fm = FIELD_RE.match(t)
                if fm:
                    cur_key = fm.group(1)
                    if cur_key not in pre:
                        continue
                    pre[cur_key] = fm.group(2).strip()
                    continue
                if re.match(r'^[A-D]\)', t):
                    cur_key = None  # 中文选项译文，丢弃
                    continue
                if cur_key in pre:
                    pre[cur_key] = (pre[cur_key] + '\n' + t).strip()
        pre = {k: strip_dump(v) for k, v in pre.items() if v}

        # ---- 向后收集：答案/定位/信号/替换/排除 ----
        fields = dict(pre)
        fields['答案'] = body
        cur = '答案'
        j = i + 1
        while j < len(lines):
            t = lines[j].strip()
            if t.startswith('【答案】') or t.startswith('【题目】'):
                break
            if 'S E N T E N C E' in t or '句 子 精 讲' in t or '题目与逐题解析' in t:
                break
            fm = FIELD_RE.match(t)
            if fm:
                cur = fm.group(1)
                fields.setdefault(cur, fm.group(2))
                j += 1
                continue
            if t and not FOOTER_RE.search(t):
                if cur == '答案':
                    fields[cur] = (fields[cur] + ' ' + t).strip()
                else:
                    fields[cur] = (fields.get(cur, '') + '\n' + t).strip()
            j += 1

        sec = ''
        root = f'/{level}/sections/'
        for jj in range(i, max(0, i - 60), -1):
            pos = lines[jj].find(root)
            if pos < 0:
                continue
            tail = lines[jj][pos + len(root):]
            parts = [x for x in re.split(r'[/?#]', tail) if x]
            if not parts:
                continue
            if parts[0] == 'listening':
                sec = 'listening'
            elif len(parts) > 1 and parts[0].startswith('20'):
                sec = parts[1]
            else:
                sec = parts[0]
            break
        fields = {k: strip_dump(v)[:4500] for k, v in fields.items()}
        blocks.append({'letter': letter, 'ansText': '', 'fields': fields, 'section': sec})
    return blocks


def strip_footer(s):
    return '\n'.join(l for l in s.split('\n') if not FOOTER_RE.search(l)).strip()


ATOM = re.compile(r'^\d{1,2}\.\s')
CJK_ONLY = re.compile(r'^[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef0-9\s，。、；：“”‘’（）—…·]+$')


def segment_blocks(txt, blocks):
    """为每个答案块截取所属的解析正文。
    切块规则：下一题起点 = 【题目】 / 后面不跟 A)-D) 选项的题号行 / 紧邻下一答案的中文题干行。"""
    lines = txt.split('\n')
    idx = [i for i, l in enumerate(lines) if l.strip().startswith('【答案】')]
    out = []
    for k, bi in enumerate(idx):
        end = idx[k + 1] if k + 1 < len(idx) else len(lines)
        seg = lines[bi:end]
        for t in range(len(seg)):
            if 'S E N T E N C E' in seg[t] or '句 子 精 讲' in seg[t]:
                seg = seg[:t]
                break
        cut = len(seg)
        # 规则1：下一题的中文题干（在下一个答案前 6 行内）
        if k + 1 < len(idx):
            win_start = max(bi + 1, idx[k + 1] - 6)
            for t in range(win_start - bi, len(seg)):
                sline = seg[t].strip()
                if sline and CJK_ONLY.match(sline) and len(sline) > 8 and not sline.startswith('【'):
                    cut = min(cut, t)
                    break
        # 规则2：【题目】 或 独立题号行（其后不跟 A)-D) 选项）
        for t in range(1, min(cut, len(seg))):
            sline = seg[t].strip()
            if sline.startswith('【题目】'):
                cut = t
                break
            if ATOM.match(sline):
                nxt = [x.strip() for x in seg[t + 1:t + 3]]
                if any(re.match(r'^[A-D]\)', x) for x in nxt):
                    continue  # 纸面选项倾倒，不是新题
                cut = t
                break
        seg = seg[:cut]
        cleaned = []
        for s in seg:
            s = s.rstrip()
            if FOOTER_RE.search(s):
                continue
            cleaned.append(s)
        out.append('\n'.join(cleaned).strip())
    return out


def strip_dump(text):
    """去掉插入解析中的“题号 + A) B) C) D)”纸面倾倒"""
    out, skip = [], False
    for line in text.split('\n'):
        s = line.strip()
        if FOOTER_RE.search(s):
            continue
        if re.match(r'^\d{1,2}\.\s', s):
            skip = True
            continue
        if skip and re.match(r'^[A-D]\)', s):
            continue
        skip = False
        out.append(s)
    return '\n'.join(out).strip()


def parse_fields_from_text(text):
    """把解析正文拆成 {字段: 内容}"""
    fields = {}
    cur = None
    for line in text.split('\n'):
        fm = FIELD_RE.match(line.strip())
        if fm:
            cur = fm.group(1)
            fields[cur] = fm.group(2).strip()
        elif cur:
            if line.strip():
                fields[cur] = (fields.get(cur, '') + '\n' + line.strip()).strip()
    return {k: strip_dump(v)[:4500] for k, v in fields.items()}


# ---------------- 试卷答案速查（HTML） ----------------
def fetch_answer_key(pid, level='cet6'):
    import urllib.request
    url = f'https://english-exam.lazynote.cn/{level}/paper/{pid}/'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    h = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'ignore')
    i = h.find('wp-answers')
    seg = h[i:i + 30000] if i >= 0 else h
    text = re.sub(r'<[^>]+>', ' ', seg)
    text = re.sub(r'\s+', ' ', text)
    key = {}
    # 1 B · 2 C · ...
    for m in re.finditer(r'(\d{1,2})\s+([A-O])\b', text):
        no = int(m.group(1))
        if 1 <= no <= 55 and no not in key:
            key[no] = m.group(2)
    return key


def build():
    out = []
    for pid, level, docx_key, fname, label, url_pid in PAPERS:
        paper = parse_paper('', docx_key)
        paper['id'] = pid
        paper['label'] = label
        paper['level'] = level
        paper['levelLabel'] = '四级' if level == 'cet4' else '六级'

        # 解析
        atxt = open(f'{TXT}/{fname}.txt', encoding='utf-8').read()
        blocks = parse_explanations(atxt, level)
        texts = segment_blocks(atxt, blocks)

        # 按题型分区分配答案
        def pick(sec_key):
            return [b for b in blocks if sec_key in (b.get('section') or '')]

        lst = pick('listening')
        cza = pick('part3-section-a')
        czb = pick('part3-section-b')
        czc = pick('part3-section-c')

        lis_nos = [q['no'] for g in paper['listening'] for q in g['questions']]
        cloze_nos = [26 + i for i in range(10)]
        stmt_nos = [x['no'] for x in paper['long'].get('statements', [])]
        read_nos = [q['no'] for p in paper['reading'] for q in p['questions']]

        answers = {}
        need_listening = len(lst) == 0
        if need_listening:
            key = fetch_answer_key(url_pid, level)
            for no in lis_nos:
                if no in key:
                    answers[no] = {'letter': key[no], 'fields': {}, 'note': '本套听力解析暂缺，答案来自官方答案速查表'}
        else:
            for no, b in zip(lis_nos, lst):
                answers[no] = b
        for no, b in zip(cloze_nos, cza):
            answers[no] = b
        for no, b in zip(stmt_nos, czb):
            answers[no] = b
        for no, b in zip(read_nos, czc):
            answers[no] = b

        if len(lst) and len(lst) != len(lis_nos):
            print('  ! listening block mismatch', len(lst), len(lis_nos))
        if len(cza) != len(cloze_nos):
            print('  ! cloze block mismatch', len(cza))
        if len(czb) != len(stmt_nos):
            print('  ! long block mismatch', len(czb), len(stmt_nos))
        if len(czc) != len(read_nos):
            print('  ! reading block mismatch', len(czc), len(read_nos))

        # 写入题目
        def apply(q, no, extra_opts=None):
            a = answers.get(no)
            if not a:
                return
            q['answer'] = a['letter']
            f = a['fields']
            f.pop('答案', None)
            q['explain'] = f
            if a.get('note'):
                q['note'] = a['note']

        for g in paper['listening']:
            for q in g['questions']:
                apply(q, q['no'])

        for blk in paper['cloze'].get('bank', []):
            pass
        cloze_nos = [26 + i for i in range(10)]
        paper['cloze']['bank'] = paper['cloze'].get('bank', [])
        paper['cloze']['blanks'] = []
        for no in cloze_nos:
            a = answers.get(no, {})
            f = dict(a.get('fields', {}))
            f.pop('答案', None)
            paper['cloze']['blanks'].append({'no': no, 'answer': a.get('letter'), 'explain': f})

        for st in paper['long'].get('statements', []):
            a = answers.get(st['no'], {})
            st['answer'] = a.get('letter')
            f = a.get('fields', {}).copy()
            f.pop('答案', None)
            st['explain'] = f

        for p in paper['reading']:
            for q in p['questions']:
                apply(q, q['no'])

        # 听力共用（多题多卷：第3套听力与第1套相同）
        if not paper['listening']:
            src = next((x for x in out if x['id'] == pid[:-1] + '1'), None)
            if src:
                paper['listening'] = json.loads(json.dumps(src['listening']))
                paper['listening_shared'] = f"本套听力与{src['label']}共用同一音频，题目与解析一致"
            else:
                paper['listening_shared_pending'] = True

        # 写作范文 / 翻译参考译文
        m = re.search(r'【参考范文[^】]*】\s*(.*?)(?=\n【第\s*1\s*段】|\n【解析】|\n懒笔记)', atxt, re.S)
        if m:
            paper['writing']['sample'] = strip_footer(m.group(1))[:3000]
        m = re.search(r'【参考译文】\s*(.*?)(?=\n【|\n懒笔记)', atxt, re.S)
        if m:
            paper['translation']['sample'] = tidy_cn(strip_footer(m.group(1)))[:3000]

        paper['translation']['paragraphs'] = [tidy_cn(x) for x in paper['translation'].get('paragraphs', [])]

        # 统计
        print(pid, level, 'listening groups', len(paper['listening']),
              'L', sum(len(g['questions']) for g in paper['listening']),
              'bank', len(paper['cloze']['bank']),
              'long', len(paper['long'].get('statements', [])),
              'read', sum(len(p['questions']) for p in paper['reading']),
              'ans', len(answers))
        out.append(paper)
    return out


if __name__ == '__main__':
    data = build()
    os.makedirs(r'E:/1/itest/data', exist_ok=True)
    js = 'window.__PAPERS = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n'
    open(r'E:/1/itest/data/papers.js', 'w', encoding='utf-8').write(js)
    print('written', len(js), 'bytes')
