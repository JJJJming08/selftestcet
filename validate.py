# -*- coding: utf-8 -*-
"""校验答案与解析是否对齐"""
import json, re

s = open(r'E:/1/itest/data/papers.js', encoding='utf-8').read()
papers = json.loads(s[s.index('=') + 1:].rsplit(';', 1)[0])

def norm(t):
    t = re.sub(r'[^a-zA-Z ]', ' ', t or '').lower()
    return [w for w in t.split() if len(w) > 3]

bad = 0
for p in papers:
    qs = []
    for g in p['listening']:
        qs += g['questions']
    for pas in p['reading']:
        qs += pas['questions']
    for q in qs:
        opts = {o['letter']: o['text'] for o in q['options']}
        a = q.get('answer')
        if not a or a not in opts:
            print('NO ANSWER', p['id'], q['no'], a); bad += 1; continue
        exp = ' '.join(str(v) for v in q.get('explain', {}).values())
        ans_words = set(norm(opts[a]))
        exp_words = set(norm(exp))
        hit = len(ans_words & exp_words)
        if ans_words and hit == 0:
            print('MISMATCH', p['id'], q['no'], a, '|', opts[a][:60]); bad += 1
    # cloze
    bank = {b['letter']: b['word'] for b in p['cloze']['bank']}
    for bl in p['cloze']['blanks']:
        a = bl.get('answer')
        if not a:
            print('CLOZE NO ANS', p['id'], bl['no']); bad += 1; continue
        exp = ' '.join(str(v) for v in bl.get('explain', {}).values())
        if bank.get(a, 'x') not in exp:
            print('CLOZE MISMATCH', p['id'], bl['no'], a, bank.get(a)); bad += 1
    # long
    for st in p['long']['statements']:
        if not st.get('answer'):
            print('LONG NO ANS', p['id'], st['no']); bad += 1
print('problems:', bad)
# 结构概览
for p in papers:
    print(p['id'], 'listening', sum(len(g['questions']) for g in p['listening']),
          'cloze', len(p['cloze']['blanks']), 'long', len(p['long']['statements']),
          'reading', sum(len(x['questions']) for x in p['reading']))
