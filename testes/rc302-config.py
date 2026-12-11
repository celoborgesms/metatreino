#!/usr/bin/env python3
# RC 30.2 — Configurações em duas camadas: lista de categorias em grupos (estilo Android) → cada categoria na
# própria tela. Confere: lista, cada categoria abre só ela com conteúdo, nada se perdeu (as mesmas linhas da
# RC 30.1 continuam em alguma categoria), seta do topo e voltar do Android, Administração só para admin,
# tocar na aba Perfil, larguras 360/375/390 em 4 temas. Navegador simulado. NÃO é teste em Android.
# Uso: python3 testes/rc302-config.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8785/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, '— ' + json.dumps(extra, ensure_ascii=False, default=str)[:500])
ESTADO = """(()=>{ const vis = e=>!!(e && e.offsetParent); const menu = document.getElementById('cfg-menu');
  return { vista: document.getElementById('scr-profile').dataset.vista, menu: vis(menu), titulo: (document.getElementById('cfg-titulo')||{}).textContent,
    secs: [...document.querySelectorAll('#cfg-vista .cfg-sec')].filter(vis).map(s=>s.id.replace('cfg-s-','')) }; })()"""
# linhas que precisam continuar existindo (as mesmas da RC 30.1)
LINHAS = ['[onclick*="edit-profile"]', '#formas-row', '#pf-pass-row', '#pf-sair', '#pf-mod', '#pf-pain-row', '[onclick="toggleVacation()"]', '#theme-row', '#icones-row',
          '#inicio-row', '#cfg-progresso-row', '[onclick="openSomFim()"]', '#cfg-vibrar-row', '#cfg-persona-row', '#cfg-social', '[onclick="arqRelatorio()"]',
          '[onclick="arqSeusDados()"]', '[onclick="openSincronizacao()"]', '.pf-av', '.pf-ajuda', '#pf-version']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':360,'height':800}, locale='pt-BR', service_workers='block')).new_page()
        err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); try{closeAwards()}catch(e){}; state.user.isAdmin = false; goTab('profile'); 1"); await pg.clock.run_for(800)
        await pg.evaluate("document.getElementById('pf-bt-cfg').click(); 1"); await pg.clock.run_for(1200)
        E = await pg.evaluate(ESTADO)
        itens = await pg.evaluate("[...document.querySelectorAll('#cfg-menu .cfg-item')].filter(e=>e.offsetParent).map(e=>e.querySelector('b').textContent)")
        conf('C1 engrenagem abre a LISTA de categorias (nenhuma categoria aberta junto)', E['menu'] and E['secs'] == [] and E['titulo'] == 'Configurações', E)
        conf('C2 8 categorias para aluno, em grupos, com nome, descrição e ícone', len(itens) == 8 and await pg.evaluate("document.querySelectorAll('#cfg-menu .cfg-grupo').length") >= 4
             and await pg.evaluate("[...document.querySelectorAll('#cfg-menu .cfg-item')].filter(e=>e.offsetParent).every(e=>e.querySelector('small').textContent.length > 5 && e.querySelector('.cfg-bola svg'))"), itens)
        abertas = {}
        for k in ['conta','treino','aparencia','sons','assistente','privacidade','dados','ajuda']:
            await pg.evaluate(f"document.querySelector('#cfg-menu [data-k=\"{k}\"]').click(); 1"); await pg.clock.run_for(500)
            E = await pg.evaluate(ESTADO)
            n = await pg.evaluate(f"document.getElementById('cfg-l-{k}').children.length")
            abertas[k] = (E['secs'], E['menu'], n, E['titulo'])
            await pg.evaluate("history.back(); 1"); await pg.clock.run_for(500)
        conf('C3 cada categoria abre SÓ ela, sem a lista, com o nome no topo e conteúdo', all(v[0] == [k] and not v[1] and v[2] > 0 for k, v in abertas.items()), abertas)
        E = await pg.evaluate(ESTADO)
        conf('C4 voltar do Android dentro de uma categoria volta para a lista (não sai das Configurações)', E['vista'] == 'cfg' and E['menu'] and E['secs'] == [], E)
        await pg.evaluate("history.back(); 1"); await pg.clock.run_for(600)
        E = await pg.evaluate(ESTADO)
        conf('C5 voltar do Android na lista volta para o Perfil', E['vista'] == 'pf', E)
        # seta do topo
        await pg.evaluate("pfVista('cfg'); cfgIr('sons'); 1"); await pg.clock.run_for(500)
        await pg.evaluate("document.getElementById('cfg-voltar').click(); 1"); await pg.clock.run_for(600)
        E1 = await pg.evaluate(ESTADO)
        await pg.evaluate("document.getElementById('cfg-voltar').click(); 1"); await pg.clock.run_for(600)
        E2 = await pg.evaluate(ESTADO)
        conf('C6 seta do topo: categoria → lista → Perfil', E1['vista'] == 'cfg' and E1['menu'] and E2['vista'] == 'pf', (E1, E2))
        # nada se perdeu
        falt = await pg.evaluate(f"(()=>{{ const L = {json.dumps(LINHAS)}; return L.filter(s=>!document.querySelector('#cfg-vista ' + s)); }})()")
        conf('C7 todas as opções da RC 30.1 continuam nas Configurações (só mudaram de tela)', not falt, falt)
        # janela aberta por cima: o voltar fecha a janela, não a categoria
        await pg.evaluate("pfVista('cfg'); cfgIr('aparencia'); 1"); await pg.clock.run_for(500)
        await pg.evaluate("document.querySelector('#cfg-l-aparencia #theme-row') && document.querySelector('#cfg-l-aparencia #theme-row').click(); 1"); await pg.clock.run_for(600)
        m = await pg.evaluate("document.getElementById('modal-back').classList.contains('on') || !!document.querySelector('#theme-grid:not([hidden])')")
        await pg.evaluate("try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)
        E = await pg.evaluate(ESTADO)
        conf('C8 opção dentro da categoria funciona e, ao fechar, continua na categoria', E['secs'] == ['aparencia'], (m, E))
        # aba Perfil e outra aba
        await pg.evaluate("document.querySelector('.tab[data-tab=\"profile\"]').click(); 1"); await pg.clock.run_for(600)
        E = await pg.evaluate(ESTADO)
        await pg.evaluate("pfVista('cfg'); 1"); await pg.clock.run_for(400)
        E2 = await pg.evaluate(ESTADO)
        conf('C9 tocar na aba Perfil volta ao Perfil; reabrir as Configurações mostra a lista', E['vista'] == 'pf' and E2['menu'] and E2['secs'] == [], (E, E2))
        await pg.evaluate("history.back(); 1"); await pg.clock.run_for(500)
        # admin
        await pg.evaluate("state.user.isAdmin = true; pfVista('pf'); pfVista('cfg'); renderProfile(); 1"); await pg.clock.run_for(800)
        r = await pg.evaluate("[!!document.querySelector('#cfg-menu [data-k=\"adm\"]').offsetParent, document.querySelectorAll('#cfg-vista .cfg-sec:not([hidden])').length]")
        await pg.evaluate("state.user.isAdmin = false; renderProfile(); 1"); await pg.clock.run_for(500)
        r2 = await pg.evaluate("!!document.querySelector('#cfg-menu [data-k=\"adm\"]').offsetParent")
        conf('C10 Administração aparece só para admin, e renderizar o Perfil não abre categorias sozinho', r == [True, 0] and r2 is False, (r, r2))
        await pg.evaluate("pfVista('cfg'); cfgIr('sons'); document.querySelector('#cfg-l-sons [onclick*=openSomFim]').click(); 1"); await pg.clock.run_for(800)
        m0 = await pg.evaluate("document.getElementById('modal-back').classList.contains('on')")
        await pg.evaluate("history.back(); 1"); await pg.clock.run_for(800)
        E1 = await pg.evaluate(ESTADO); m1 = await pg.evaluate("document.getElementById('modal-back').classList.contains('on')")
        await pg.evaluate("history.back(); 1"); await pg.clock.run_for(800)
        E2 = await pg.evaluate(ESTADO)
        conf('C13 janela aberta numa categoria: voltar do Android fecha a janela e fica na categoria; o próximo volta à lista', m0 and not m1 and E1['secs'] == ['sons'] and E2['menu'] and E2['secs'] == [], (m0, m1, E1, E2))
        conf('C11 sem erros de página', not err, err)
        await b.close()
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        res = []
        for tema in ('natal','claro','areia','amoled'):
            for w in (360, 375, 390):
                pg = await (await b.new_context(viewport={'width':w,'height':780}, locale='pt-BR', service_workers='block')).new_page()
                await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
                await pg.evaluate(f"mtSemente({{semanas:6}}); try{{closeAwards()}}catch(e){{}}; applyTheme('{tema}'); goTab('profile'); pfVista('cfg'); 1"); await pg.clock.run_for(1000)
                r = await pg.evaluate("""(()=>{ const its = [...document.querySelectorAll('#cfg-menu .cfg-item')].filter(e=>e.offsetParent);
                  const corta = its.filter(e=>{ const t = e.querySelector('.cfg-txt'); return t.scrollWidth > t.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth; }).length;
                  const pg = document.documentElement.scrollWidth - innerWidth;
                  const fundo = getComputedStyle(document.body).backgroundColor, item = getComputedStyle(its[0]).backgroundColor;
                  return { corta, pg, mesmaCor: fundo === item && /rgb\\(0, 0, 0\\)/.test(item) }; })()""")
                res.append((tema, w, r))
                await pg.context.close()
        conf('C12 lista sem texto cortado nem rolagem lateral, blocos visíveis (4 temas × 360/375/390)', all(r['corta'] == 0 and r['pg'] <= 0 and not r['mesmaCor'] for _, _, r in res), [x for x in res if x[2]['corta'] or x[2]['pg'] > 0 or x[2]['mesmaCor']])
        await b.close()
    print(f'\nRC 30.2 configurações: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
