#!/usr/bin/env python3
"""RC 36.15: leva os tamanhos de letra e os cantos do app para uma escala única.
  letras: 12 13 14 16 18 20 24 28 34 44 (nada abaixo de 12 px)   cantos: 8 12 16 20 (menores que 7 e pílulas ficam)
Desenhos (SVG, gráficos, telas em canvas) não são tocados. Pode rodar de novo: o resultado não muda."""
import re, os, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def letra(v):
    for lim, n in ((12.5,12),(13.5,13),(14.5,14),(16.5,16),(18.9,18),(21.5,20),(25.5,24),(31,28),(38,34),(48,44)):
        if v <= lim: return n
    return v
def canto(v):
    if v < 7 or v > 30: return v
    return 8 if v <= 9 else 12 if v <= 13 else 16 if v <= 18 else 20
DESENHO = re.compile(r'text-anchor|<text|<svg|<tspan|canvas|\bfill:|stroke|viewBox|toDataURL|jsPDF|\.ch-ax|\.tg-|\.tb-|-svg|svg\b', re.I)
SELETOR = re.compile(r'(^|[}\s])[^{}]*$')
nl = nc = 0
def troca(t):
    global nl, nc
    out = []
    for lin in t.split('\n'):
        ps = re.split(r'((?<=\})|(?<=;)(?=[^"\']*\{))', lin) if lin.count('{') > 3 else [lin]
        novo = []
        for p in ps:
            if p and not DESENHO.search(p):
                def f(m):
                    global nl
                    v = float(m.group(2)); n = letra(v)
                    if n != v: nl += 1
                    return m.group(1) + (f'{n:g}') + 'px'
                def g(m):
                    global nc
                    v = float(m.group(2)); n = canto(v)
                    if n != v: nc += 1
                    return m.group(1) + (f'{n:g}') + 'px' + m.group(3)
                p = re.sub(r'(font-size:\s*)(\d+(?:\.\d+)?)px', f, p)
                p = re.sub(r'(border-radius:\s*)(\d+(?:\.\d+)?)px(\s*(?:!important)?\s*[;}"\'`])', g, p)
            novo.append(p or '')
        out.append(''.join(novo))
    return '\n'.join(out)
for a in [os.path.join(R, 'index.html'), os.path.join(R, 'app.js')] + sorted(glob.glob(os.path.join(R, 'fonte/app-plus/*.js'))):
    if '-rc3615-' in a: continue
    t = open(a, encoding='utf-8').read(); n = troca(t)
    if n != t: open(a, 'w', encoding='utf-8').write(n)
print('letras ajustadas:', nl, '| cantos ajustados:', nc)
