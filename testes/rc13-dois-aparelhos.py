#!/usr/bin/env python3
"""2027 RC 13 — tema padrão de Natal com nuvem simulada compartilhada (testes/nuvem-simulada.py), celular e computador
na mesma conta, na temporada (data real do teste: precisa estar entre 1º/11 e 1º/1).
• conta sem escolha: Natal nos dois aparelhos, sem gravar escolha;
• escolha manual (Ardósia) num aparelho vale no outro, inclusive aberto, e depois de sair e entrar;
• escolher o Natal manualmente também é salvo e respeitado; aparelho novo recebe a escolha da conta.
Uso: python3 testes/rc13-dois-aparelhos.py PASTA_DO_PROJETO [porta]"""
import asyncio, sys, os, subprocess, time
AQUI = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(AQUI, 'dois-aparelhos.py'), encoding='utf-8').read()
_ns = {'__name__': 'dois_aux', '__file__': os.path.join(AQUI, 'dois-aparelhos.py')}
exec(compile(_src[:_src.index('async def main(')], 'dois-aparelhos.py', 'exec'), _ns)
from playwright.async_api import async_playwright
prepara, semear, nuvem, abre, espera, CEL, PC, EMAIL, PORTA = (_ns[k] for k in ('prepara','semear','nuvem','abre','espera','CEL','PC','EMAIL','PORTA'))
ok = 0; falhas = []
def confere(nome, cond, info=''):
    global ok
    if cond: ok += 1; print('  ✅', nome)
    else: falhas.append(nome); print('  ❌', nome, str(info)[:600])
TEMA = "({ dt: document.documentElement.getAttribute('data-theme'), conta: (state.prefs||{}).tema || null })"
ENTROU = "document.querySelector('.screen.active') && document.querySelector('.screen.active').id!=='scr-auth'"

async def sai_e_entra(pg):
    await pg.evaluate("doLogout()"); await pg.wait_for_timeout(800); await pg.evaluate("localStorage.clear()")
    await pg.reload(); await pg.wait_for_function(ENTROU, timeout=40000); await pg.wait_for_timeout(1500)

async def main():
    site = prepara()
    srv = subprocess.Popen([sys.executable, os.path.join(AQUI, 'nuvem-simulada.py'), site, str(PORTA)]); time.sleep(1)
    try:
        semear({ 'usuariosAutorizados/' + EMAIL: {'active':True, 'expiresAt':None, 'name':'Ana'} })
        async with async_playwright() as p:
            b = await p.chromium.launch()
            temporada = None
            print('\n1. Conta nova na temporada, dois aparelhos')
            cctx, cel = await abre(b, CEL, {'width':390,'height':844}, True)
            temporada = await cel.evaluate("natalTemporada()")
            if not temporada: print('  (fora da temporada: este teste só vale de 1º/11 a 1º/1)'); return
            await cel.evaluate("mtSemente()"); await cel.wait_for_timeout(2500)
            await cel.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; goTab('home')")
            r = await cel.evaluate(TEMA)
            confere('celular: conta sem escolha entra no Natal (sem gravar escolha)', r == {'dt':'natal','conta':None}, r)
            pctx, pc = await abre(b, PC, {'width':1366,'height':800}, False)
            r = await pc.evaluate(TEMA)
            confere('computador (mesma conta): também no Natal', r == {'dt':'natal','conta':None}, r)

            print('2. Escolha manual em um aparelho')
            await cel.evaluate("goTab('profile'); setTheme('ardosia')")
            okc = await espera(pc, "(state.prefs||{}).tema === 'ardosia'", 20000)
            await pc.evaluate("goTab('perf')"); await pc.wait_for_timeout(300)
            r = await pc.evaluate(TEMA)
            confere('a escolha (Ardósia) chega ao computador aberto e passa a valer sem reabrir', okc and r == {'dt':'ardosia','conta':'ardosia'}, r)
            await sai_e_entra(pc)
            r = await pc.evaluate(TEMA)
            confere('computador: sair, limpar o aparelho e entrar → Ardósia (não volta para o Natal)', r == {'dt':'ardosia','conta':'ardosia'}, r)
            await cel.reload(); await cel.wait_for_function(ENTROU, timeout=40000); await cel.wait_for_timeout(1500)
            confere('celular: abrir de novo (como depois de atualizar) → Ardósia', (await cel.evaluate(TEMA))['dt'] == 'ardosia')

            print('3. Natal escolhido manualmente')
            await pc.evaluate("goTab('profile'); setTheme('natal')")
            okn = await espera(cel, "(state.prefs||{}).tema === 'natal'", 20000)
            await cel.reload(); await cel.wait_for_function(ENTROU, timeout=40000); await cel.wait_for_timeout(1500)
            r = await cel.evaluate(TEMA)
            confere('Natal escolhido no computador fica salvo como escolha e vale no celular', okn and r == {'dt':'natal','conta':'natal'}, r)
            tctx, tab = await abre(b, dict(PC, uid='uid-tablet-ana'), {'width':800,'height':1000}, True)
            r = await tab.evaluate(TEMA)
            confere('aparelho novo da mesma conta: recebe a escolha da conta (Natal)', r == {'dt':'natal','conta':'natal'}, r)
            uid = await cel.evaluate("uidDados()")
            prefs = nuvem()['loja'].get('usuarios/' + uid, {}).get('estadoApp', {}).get('prefs', {})
            extras = [k for k in prefs if 'tema' in k.lower() and k not in ('tema', 'temaForaNatal', 'temaPremium')]
            confere('na nuvem: uma única escolha de tema (prefs.tema), sem campo novo duplicado', prefs.get('tema') == 'natal' and not extras, prefs)
            erros = cel.erros + pc.erros + tab.erros
            confere('sem erros de página', not erros, erros[:3])
            await b.close()
    finally:
        srv.terminate()
    print(f'\nRC 13 (dois aparelhos, tema): {ok} ok, {len(falhas)} falha(s)')
    if falhas: sys.exit(1)
asyncio.run(main())
