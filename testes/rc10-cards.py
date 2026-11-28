# 2027 RC 10 — Atualização 2: editar os cards na própria tela (toque longo). Início e Progresso.
# Firebase simulado, Chromium sem tela, relógio controlado. O toque de Android é simulado com eventos de toque reais
# do Chromium (CDP Input.dispatchTouchEvent), não com aparelho. Uso: python3 testes/rc10-cards.py [URL]
import asyncio, sys, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc4.py'), encoding='utf-8').read()
_ns = {'__name__': 'rc4_aux'}; argv0 = sys.argv[:]; sys.argv = sys.argv[:2]; exec(compile(_src[:_src.index('async def vai(')], 'rc4.py', 'exec'), _ns); sys.argv = argv0
from playwright.async_api import async_playwright
ts, PLANOS, SERIES, SALVA, pagina = _ns['ts'], _ns['PLANOS'], _ns['SERIES'], _ns['SALVA'], _ns['pagina']
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])

async def centro(pg, sel):
    # rolagem instantânea e espera curta: uma rolagem suave ainda andando cancelaria o toque longo (o app trata como rolagem)
    await pg.evaluate("(s)=>{ document.querySelector(s).scrollIntoView({block:'center', behavior:'instant'}); }", sel); await asyncio.sleep(0.25)
    return await pg.evaluate("(s)=>{ const el = document.querySelector(s); el.scrollIntoView({block:'center', behavior:'instant'}); const r = el.getBoundingClientRect(); return [Math.round(r.left + r.width/2), Math.round(r.top + Math.min(r.height/2, 40))]; }", sel)

async def toque(cdp, pg, x, y, ms, mover=None):
    await cdp.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':x, 'y':y}]})
    if mover:
        for dx, dy, espera in mover:
            await pg.clock.run_for(espera)
            await cdp.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[{'x':x+dx, 'y':y+dy}]})
    await pg.clock.run_for(ms)
    await cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
    await pg.clock.run_for(120)

async def prepara(b, w, nome, desk=False):
    if desk: ctx = await b.new_context(viewport={'width':w,'height':900}, locale='pt-BR', timezone_id='America/Manaus')
    else: ctx = await b.new_context(viewport={'width':w,'height':844}, locale='pt-BR', timezone_id='America/Manaus', has_touch=True, is_mobile=True)
    pg, err = await pagina(ctx, nome, tempo=ts(2026,11,27,10))
    P = await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8))
    await pg.evaluate(SERIES + "('%s',[20,25],[0,1])" % P['lift'][0][0]); await pg.evaluate(SALVA + "('%s', 6)" % P['lift'][0][0])
    # RC 12: a janela "Treino concluído" pode abrir depois (tempo real); fecha antes de testar os toques
    await pg.clock.run_for(6000); await asyncio.sleep(0.3)
    await pg.evaluate("[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Agora não').forEach(x=>x.click()); try{ closeModal(); }catch(e){}; document.querySelectorAll('.toast,#toast').forEach(t=>t.remove())")
    await pg.evaluate("goTab('home'); window.scrollTo(0,0)"); await pg.clock.run_for(400)
    return ctx, pg, err

ESTADO = "({ on: ED.on, tela: ED.tela, xs: document.querySelectorAll('.ed-x').length, barra: !!document.getElementById('ed-barra'), modal: document.getElementById('modal-back').classList.contains('on') })"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx, pg, err = await prepara(b, 390, 'c1')
        cdp = await ctx.new_cdp_session(pg)
        print('1. Toque longo × toque normal × rolagem (toque de Android simulado)')
        x, y = await centro(pg, '#home-quick .act-card')
        await toque(cdp, pg, x, y, 150)
        r = await pg.evaluate(ESTADO)
        confere('toque normal: abre o card (detalhe da semana) e não entra na edição', not r['on'] and r['modal'], r)
        await pg.evaluate("closeModal()")
        x, y = await centro(pg, '#home-quick .act-card')
        await toque(cdp, pg, x, y, 300, mover=[(0, -40, 120), (0, -90, 60)])
        await asyncio.sleep(1.5)   # RC 12: espera a inércia da rolagem simulada parar (senão o próximo toque longo é visto como rolagem)
        r = await pg.evaluate(ESTADO)
        confere('rolagem (dedo desliza): não entra na edição', not r['on'], r)
        x, y = await centro(pg, '#home-quick .act-card')
        await toque(cdp, pg, x, y, 700)
        r = await pg.evaluate(ESTADO)
        confere('toque longo (~0,55 s): entra na edição, com ✕ e barra; o card NÃO abre', r['on'] and r['tela'] == 'scr-home' and r['xs'] >= 4 and r['barra'] and not r['modal'], r)
        r = await pg.evaluate("(()=>{ const el = document.getElementById('home-quick'); return { anim: getComputedStyle(el).animationName, sel: getComputedStyle(document.getElementById('scr-home')).userSelect }; })()")
        confere('blocos com balanço discreto (animação) e sem seleção de texto', r['anim'] == 'edBalanca', r)
        r = await pg.evaluate("(()=>{ const t = document.querySelector('#today-slot'); return { hojeX: !!(t && t.querySelector('.ed-x')), hojeItem: !!(t && t.classList.contains('ed-item')) }; })()")
        confere('treino de hoje não tem ✕ nem entra na edição (fixo)', r == {'hojeX': False, 'hojeItem': False}, r)
        x, y = await centro(pg, '#home-quick .act-card')
        await toque(cdp, pg, x, y, 60)
        r = await pg.evaluate(ESTADO)
        confere('durante a edição, tocar num card não abre nada', r['on'] and not r['modal'], r)

        print('2. Remover, desfazer, mínimo de blocos')
        await pg.evaluate("document.querySelector('.ed-x[data-k=\"semana\"]').click()"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ oc: state.inicioOcultos, vis: getComputedStyle(document.querySelector('#scr-home .week')).display, xs: document.querySelectorAll('.ed-x').length, desf: !!document.querySelector('#ed-barra button[onclick*=Desfaz]') })")
        confere('✕ esconde o bloco (mesma lista do Personalizar) e aparece "Desfazer"', 'semana' in r['oc'] and r['vis'] == 'none' and r['desf'], r)
        await pg.evaluate("mtEdicaoDesfaz()"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ oc: state.inicioOcultos, vis: getComputedStyle(document.querySelector('#scr-home .week')).display })")
        confere('Desfazer traz o bloco de volta', 'semana' not in r['oc'] and r['vis'] != 'none', r)
        r = await pg.evaluate("""(()=>{ const ks = ED_TELAS['scr-home'].itens().filter(i=>i.removivel).map(i=>i.k); ks.forEach(k=>mtEdicaoRemove(k));
          return { sobrou: ED_TELAS['scr-home'].itens().filter(i=>i.removivel).length, total: ks.length }; })()""")
        confere('não deixa esconder todos: pelo menos um bloco fica', r['sobrou'] == 1 and r['total'] >= 3, r)
        r = await pg.evaluate("(()=>{ const t = document.getElementById('today-slot'); return getComputedStyle(t).display !== 'none'; })()")
        confere('treino de hoje continua na tela', r is True)
        await pg.evaluate("mtEdicaoPadrao()"); await pg.clock.run_for(100); await pg.evaluate("document.getElementById('appconfirm-ok').click()"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ oc: state.inicioOcultos, o: state.inicioOrdem, on: ED.on })")
        confere('Padrão (com confirmação) volta tudo e continua na edição', r == {'oc': [], 'o': None, 'on': True}, r)

        print('3. Arrastar para mudar a ordem')
        ordem0 = await pg.evaluate("ED_TELAS['scr-home'].itens().map(i=>i.k)")
        x, y = await centro(pg, '#home-quick')
        alvo = await pg.evaluate("(()=>{ const a = document.getElementById('home-quick').getBoundingClientRect(); const w = document.querySelector('#scr-home .week').getBoundingClientRect(); return Math.round(w.bottom - a.top + 10); })()")
        await toque(cdp, pg, x, y, 150, mover=[(0, 0, 260)] + [(0, int(alvo*k/6), 40) for k in range(1, 7)])
        ordem1 = await pg.evaluate("ED_TELAS['scr-home'].itens().map(i=>i.k)")
        i0 = ordem0.index('atividade'); i1 = ordem1.index('atividade')
        confere('segurar e arrastar para baixo: Atividade da semana passa para depois da Semana', i1 == i0 + 1 and ordem1[i0] == 'semana', (ordem0, ordem1))
        r = await pg.evaluate("({ o: state.inicioOrdem && state.inicioOrdem.slice(0,6), salvo: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/estado|state|mt_/i.test(k) && /inicioOrdem/.test(localStorage.getItem(k)||'')) || 'null') || 'null') !== null })")
        confere('ordem salva na mesma configuração do Personalizar (state.inicioOrdem)', bool(r['o']) and r['o'].index('semana') < r['o'].index('atividade'), r)
        x, y = await centro(pg, '#scr-home .week')
        await toque(cdp, pg, x, y, 200, mover=[(0, -30, 60)])
        ordem2 = await pg.evaluate("ED_TELAS['scr-home'].itens().map(i=>i.k)")
        confere('deslizar sem segurar (rolagem) na edição não muda a ordem', ordem2 == ordem1, (ordem1, ordem2))
        r = await pg.evaluate("""(()=>{ const vis = ED_TELAS['scr-home'].itens(); let ok = true, ult = -1e9;
          vis.forEach(it=>{ const t = it.els[0].getBoundingClientRect().top; if(t < ult) ok = false; ult = t; }); return ok; })()""")
        confere('blocos na tela seguem a ordem nova, sem sobreposição', r is True)
        await pg.evaluate("document.querySelector('#ed-barra .ed-ok').click()"); await pg.clock.run_for(200)
        r = await pg.evaluate(ESTADO)
        confere('Concluir sai da edição e tira ✕, barra e balanço', not r['on'] and r['xs'] == 0 and not r['barra'], r)

        print('4. Persistência (fechar e abrir o app)')
        await pg.reload(); await pg.clock.run_for(2500); await pg.evaluate("goTab('home')"); await pg.clock.run_for(400)
        r = await pg.evaluate("(()=>{ const a = document.getElementById('home-quick').getBoundingClientRect().top, w = document.querySelector('#scr-home .week').getBoundingClientRect().top; return { semanaAntes: w < a, o: (state.inicioOrdem||[]).slice(0,5) }; })()")
        confere('depois de reabrir, a ordem continua (Semana antes da Atividade)', r['semanaAntes'], r)

        print('5. Botão Personalizar continua e leva à mesma edição')
        await pg.evaluate("openPersonalizarInicio()"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ bt: !!document.getElementById('ed-na-tela'), lista: document.querySelectorAll('.pi-sw').length })")
        confere('janela Personalizar igual (chaves e lista) + "Editar na própria tela"', r['bt'] and r['lista'] >= 6, r)
        await pg.evaluate("document.getElementById('ed-na-tela').click()"); await pg.clock.run_for(200)
        r = await pg.evaluate(ESTADO)
        confere('"Editar na própria tela" abre o mesmo modo de edição', r['on'] and r['tela'] == 'scr-home' and not r['modal'], r)
        await pg.evaluate("goTab('treinos')"); await pg.clock.run_for(200)
        confere('trocar de aba sai da edição', not (await pg.evaluate("ED.on")))

        print('6. Progresso')
        await pg.evaluate("goTab('perf'); window.scrollTo(0,0)"); await pg.clock.run_for(800)
        x, y = await centro(pg, '#perf-resumo')
        await toque(cdp, pg, x, y, 700)
        r = await pg.evaluate(ESTADO)
        confere('toque longo no Progresso entra na edição do Progresso', r['on'] and r['tela'] == 'scr-perf' and r['xs'] >= 3, r)
        await pg.evaluate("document.querySelector('.ed-x[data-k=\"calendario\"]') ? document.querySelector('.ed-x[data-k=\"calendario\"]').click() : document.querySelectorAll('.ed-x')[1].click()"); await pg.clock.run_for(300)
        r = await pg.evaluate("({ oc: _pfCfg().ocultos, mod: state.active })")
        confere('✕ no Progresso grava na configuração da modalidade (_pfCfg)', len(r['oc']) == 1, r)
        await pg.evaluate("mtEdicaoSai()")
        await pg.screenshot(path='/tmp/rc10-perf.png')
        confere('sem erros de página', not err, err[:2])
        await ctx.close()

        print('7. Tamanhos de tela e quantidade de cards')
        for w in (360, 412):
            ctx, pg, err = await prepara(b, w, 't%d' % w)
            await pg.evaluate("state.inicioOcultos = ['frase','plano','desafio']; saveData(); goTab('home'); mtEdicaoEntra('scr-home')"); await pg.clock.run_for(300); await asyncio.sleep(0.4)
            r = await pg.evaluate("""(()=>{ const b = document.getElementById('ed-barra').getBoundingClientRect(); const xs = [...document.querySelectorAll('.ed-x')].map(x=>x.getBoundingClientRect());
              return { barra: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, xs: xs.length, dentro: xs.every(r=>r.right <= innerWidth + 1 && r.left >= -1), larg: document.documentElement.scrollWidth <= innerWidth + 1 }; })()""")
            confere(f'{w} px, 3 blocos já ocultos: barra e ✕ dentro da tela, sem rolagem lateral', r['barra'] and r['xs'] >= 3 and r['dentro'] and r['larg'], r)
            if w == 360: await pg.screenshot(path='/tmp/rc10-360.png')
            confere(f'{w} px: sem erros de página', not err, err[:2])
            await ctx.close()
        ctx, pg, err = await prepara(b, 1280, 'desk', desk=True)
        r = await pg.evaluate("document.documentElement.classList.contains('mt-desk')")
        await pg.evaluate("mtEdicaoEntra('scr-home')"); await pg.clock.run_for(300)
        r2 = await pg.evaluate("({ on: ED.on, xs: document.querySelectorAll('.ed-x').length, dica: document.querySelector('#ed-barra .ed-dica').innerText })")
        confere('computador (colunas): edição com ✕, sem arrastar (a dica diz isso)', (not r or 'Segure' not in r2['dica']) and r2['on'] and r2['xs'] >= 3, (r, r2))
        confere('computador: sem erros de página', not err, err[:2])
        await ctx.close()
        await b.close()
    print(f'\nRC 10 (cards): {ok} ok, {fal} falha(s)')
asyncio.run(main())
