#!/usr/bin/env python3
"""Monta o app-plus.js a partir do app-plus.js da RC 17 (que traz as partes 00–94 já juntas) + as partes atuais.
RC 22: as partes 91–94 (alimentação) saíram — este script corta as 91–94 da RC 17 e junta, em ordem alfabética,
a parte 00 atual + partes 01–90 (como vieram na RC 17) + todas as partes atuais de número 91 ou mais (95, 96 … 997).
É o mesmo resultado do fonte/montar.py com as partes 91–94 apagadas da pasta. Confere a sintaxe com o Node."""
import glob, os, subprocess, sys
RC17 = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/src_zip'
ATUAL = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/rc18'
base = open(f'{RC17}/app-plus.js', encoding='utf-8').read()
p00_old = open(f'{RC17}/fonte/app-plus/00-base-utilitarios-ganchos.js', encoding='utf-8').read()
p00_new = open(f'{ATUAL}/fonte/app-plus/00-base-utilitarios-ganchos.js', encoding='utf-8').read()
assert base.startswith(p00_old), 'app-plus.js da RC 17 não começa pela parte 00'
rc17_9x = ''.join(open(p, encoding='utf-8').read() for p in sorted(glob.glob(f'{RC17}/fonte/app-plus/9*.js')))
assert base.endswith(rc17_9x), 'app-plus.js da RC 17 não termina pelas partes 91–94'
miolo = base[len(p00_old):len(base) - len(rc17_9x)]          # partes 01–90
novas = [p for p in sorted(glob.glob(f'{ATUAL}/fonte/app-plus/*.js')) if os.path.basename(p)[:2].isdigit() and int(os.path.basename(p)[:2]) >= 91]
saida = p00_new + miolo + ''.join(open(p, encoding='utf-8').read() for p in novas)
open(f'{ATUAL}/app-plus.js', 'w', encoding='utf-8').write(saida)
r = subprocess.run(['node', '--check', f'{ATUAL}/app-plus.js'], capture_output=True, text=True)
print('partes depois das 01–90:', [os.path.basename(p) for p in novas]); print('tamanho:', len(saida.encode()), 'bytes')
if r.returncode: print(r.stderr[:2000]); sys.exit(1)
print('sintaxe ok')
