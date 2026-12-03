#!/usr/bin/env python3
"""Monta o app-plus.js da RC 18 a partir do app-plus.js da RC 17 (partes 00–94 já montadas) + partes novas (95+).
Mesmo resultado do fonte/montar.py (concatenação simples, em ordem alfabética), sem precisar das partes 01–90,
que não vieram no ZIP incremental. Confere a sintaxe com o Node."""
import glob, os, subprocess, sys
RC17, RC18 = '/home/claude/src_zip', '/home/claude/rc18'
base = open(f'{RC17}/app-plus.js', encoding='utf-8').read()
p00_old = open(f'{RC17}/fonte/app-plus/00-base-utilitarios-ganchos.js', encoding='utf-8').read()
p00_new = open(f'{RC18}/fonte/app-plus/00-base-utilitarios-ganchos.js', encoding='utf-8').read()
assert base.startswith(p00_old), 'app-plus.js da RC 17 não começa pela parte 00'
ult = sorted(glob.glob(f'{RC17}/fonte/app-plus/9*.js'))[-1]
assert base.endswith(open(ult, encoding='utf-8').read()), 'app-plus.js da RC 17 não termina pela parte 94'
novas = [p for p in sorted(glob.glob(f'{RC18}/fonte/app-plus/*.js')) if os.path.basename(p) > '95' or os.path.basename(p).startswith('95')]
novas = [p for p in novas if os.path.basename(p)[:2].isdigit() and int(os.path.basename(p)[:2]) >= 95]
saida = p00_new + base[len(p00_old):] + ''.join(open(p, encoding='utf-8').read() for p in novas)
open(f'{RC18}/app-plus.js', 'w', encoding='utf-8').write(saida)
r = subprocess.run(['node', '--check', f'{RC18}/app-plus.js'], capture_output=True, text=True)
print('partes novas:', [os.path.basename(p) for p in novas]); print('tamanho:', len(saida.encode()), 'bytes')
if r.returncode: print(r.stderr[:2000]); sys.exit(1)
print('sintaxe ok')
