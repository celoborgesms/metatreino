#!/usr/bin/env python3
"""Monta o app-plus.js juntando as partes de fonte/app-plus/ (ordem alfabética, sem separador)
e confere sintaxe e versões.

  python3 fonte/montar.py                # monta e confere
  python3 fonte/montar.py --versao 2027.2.0             # troca a versão em todos os lugares e monta
  python3 fonte/montar.py --versao 2027.2.0 --teste 2   # versão de desenvolvimento: 2027.2.0-dev.2
  python3 fonte/montar.py --conferir ARQ # só compara a montagem com ARQ, byte a byte (sha256), sem gravar

Recriado na RC 29: o ZIP da RC 28.1 não trazia o montar.py nem as partes 01–94. As partes 01–94 foram
extraídas sem nenhuma mudança do app-plus.js da RC 28.1 para 01-94-legado-extraido-rc28.1.js, e a montagem
sem as partes novas reproduz o app-plus.js da RC 28.1 byte a byte (provado com sha256; ver relatório).
"""
import os, re, sys, hashlib, subprocess, shutil

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTES = os.path.join(RAIZ, 'fonte', 'app-plus')


def juntar(ate=None):
    nomes = sorted(n for n in os.listdir(PARTES) if n.endswith('.js'))
    if ate:
        nomes = [n for n in nomes if n <= ate]
    return b''.join(open(os.path.join(PARTES, n), 'rb').read() for n in nomes), nomes


def sha(b):
    return hashlib.sha256(b).hexdigest()


def troca_versao(n, teste=None):
    ident = texto = n + (f'-dev.{teste}' if teste else '')
    alvos = {
        'app.js': [(r"(// ===== MetaTreino )[\w.-]+( =====)", rf"\g<1>{texto}\g<2>"),
                   (r"(const APP_VERSION = ')[\w.-]+(')", rf"\g<1>{ident}\g<2>")],
        'service-worker.js': [(r"(const APP_VERSION = ')[\w.-]+(')", rf"\g<1>{ident}\g<2>")],
        'index.html': [(r"(\?v=)[\w.-]+", rf"\g<1>{ident}"),
                       (r'(<span id="pf-version"[^>]*>)[\w.-]+', rf"\g<1>{texto}")],
        os.path.join('fonte', 'app-plus', '00-base-utilitarios-ganchos.js'): [
            (r"(// MetaTreino )[\w.-]+( — app-plus\.js)", rf"\g<1>{texto}\g<2>"),
            (r"(const MTP = \{ versao: ')[\w.-]+(')", rf"\g<1>{ident}\g<2>")],
    }
    for arq, regras in alvos.items():
        p = os.path.join(RAIZ, arq)
        t = open(p, encoding='utf-8').read()
        for a, b in regras:
            t, k = re.subn(a, b, t)
            if not k:
                sys.exit(f'versão não encontrada em {arq}: {a}')
        open(p, 'w', encoding='utf-8').write(t)


def versoes():
    v = {}
    v['app.js'] = re.search(r"const APP_VERSION = '([^']+)'", open(os.path.join(RAIZ, 'app.js'), encoding='utf-8').read()).group(1)
    v['service-worker.js'] = re.search(r"const APP_VERSION = '([^']+)'", open(os.path.join(RAIZ, 'service-worker.js'), encoding='utf-8').read()).group(1)
    idx = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()
    v['index.html ?v='] = sorted(set(re.findall(r'\?v=([\w.-]+)', idx)))
    v['app-plus MTP'] = re.search(r"versao: '([^']+)'", open(os.path.join(PARTES, '00-base-utilitarios-ganchos.js'), encoding='utf-8').read()).group(1)
    return v


def main():
    a = sys.argv[1:]
    if '--conferir' in a:
        alvo = a[a.index('--conferir') + 1]
        ate = a[a.index('--ate') + 1] if '--ate' in a else None
        b, nomes = juntar(ate)
        o = open(alvo, 'rb').read()
        print(f'partes: {len(nomes)}  montado: {len(b)} bytes  sha256 {sha(b)}')
        print(f'alvo:   {os.path.basename(alvo)}  {len(o)} bytes  sha256 {sha(o)}')
        print('IDÊNTICO byte a byte' if b == o else 'DIFERENTE')
        sys.exit(0 if b == o else 1)
    if '--versao' in a:
        troca_versao(a[a.index('--versao') + 1], a[a.index('--teste') + 1] if '--teste' in a else None)
    b, nomes = juntar()
    saida = os.path.join(RAIZ, 'app-plus.js')
    open(saida, 'wb').write(b)
    print(f'app-plus.js montado: {len(nomes)} partes, {len(b)} bytes, sha256 {sha(b)[:16]}…')
    node = shutil.which('node')
    if node:
        for arq in ('app.js', 'app-plus.js', 'service-worker.js'):
            r = subprocess.run([node, '--check', os.path.join(RAIZ, arq)], capture_output=True, text=True)
            print(f'sintaxe {arq}:', 'ok' if r.returncode == 0 else 'ERRO\n' + r.stderr[-800:])
            if r.returncode:
                sys.exit(1)
    else:
        print('aviso: node não encontrado; sintaxe não conferida')
    v = versoes()
    uns = {v['app.js'], v['service-worker.js'], v['app-plus MTP'], *v['index.html ?v=']}
    print('versões:', v)
    if len(uns) != 1:
        sys.exit('ATENÇÃO: versões diferentes — os celulares podem não atualizar sozinhos.')


if __name__ == '__main__':
    main()
