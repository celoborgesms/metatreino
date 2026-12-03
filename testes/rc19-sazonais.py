#!/usr/bin/env python3
# 2027 RC 19 (ajuste) — Animações de Natal e Ano Novo no cenário do MetaTreino + regressão da Metamorfose.
# Uso: python3 testes/rc19-sazonais.py [URL] [pasta-das-fotos]
# Datas pedidas (01/12, 24/12, 25/12, 26/12, 31/12, 01/01, 05/01, 06/01), mensagens certas, viradas com o app
# aberto (24→25/12 e 31/12→01/01), uma vez por dia, reabertura, entrada logo depois da abertura, não atrapalha
# treino/descanso/janelas, reduzir movimento, temas, Perfil só com liga/desliga, sem Papai Noel.
import asyncio, sys, os
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
FOTOS = sys.argv[2] if len(sys.argv) > 2 else None
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:600])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
TZ = '-03:00'
PREP = 'Que a esperança e a união preparem nossos corações para o Natal.'
JESUS = 'Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações.'
async def pagina(b, uid, quando, reduz=False, prefs=None):
    ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', reduced_motion='reduce' if reduz else 'no-preference', service_workers='block')
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando + TZ); await pg.add_init_script(USER % (uid, uid))
    await pg.goto(URL); await pg.clock.run_for(3500)
    await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
    if prefs: await pg.evaluate("(p)=>{ Object.assign(state.prefs = state.prefs || {}, p); saveData(); }", prefs)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; document.querySelectorAll('#mt-abertura,#mt-saz-ov').forEach(e=>e.remove()); Object.keys(localStorage).filter(k=>k.startsWith('mt_saz_')).forEach(k=>localStorage.removeItem(k)); 1")
    return ctx, pg, err
async def home(pg, ms=2200):
    await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(ms)
async def tela(pg): return await pg.evaluate("(()=>{ const o = document.getElementById('mt-saz-ov'); return o ? { cls:o.className, txt:o.innerText.replace(/\\s+/g,' ') } : null; })()")
async def espera_tela(pg, max_s=70):
    for _ in range(max_s):
        await pg.clock.run_for(1000); t = await tela(pg)
        if t: return t
    return None

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print('1. Período e mensagem de cada data (data local)')
        datas = [('2026-12-01T08:00:00', 'natal', 'Tempo de Natal', PREP), ('2026-12-24T21:00:00', 'natal', 'Tempo de Natal', PREP),
                 ('2026-12-25T09:00:00', 'natal', 'Feliz Natal!', JESUS), ('2026-12-26T09:00:00', 'anonovo', 'Um novo ciclo se aproxima', '2027'),
                 ('2026-12-31T22:00:00', 'anonovo', 'Um novo ciclo se aproxima', '2027'), ('2027-01-01T09:00:00', 'anonovo', 'Feliz Ano Novo!', '2027'),
                 ('2027-01-05T20:00:00', 'anonovo', 'Feliz Ano Novo!', '2027'), ('2027-01-06T08:00:00', None, None, None), ('2026-11-30T20:00:00', None, None, None)]
        for i, (q, cena, tit, extra) in enumerate(datas):
            ctx, pg, err = await pagina(b, f'dt{i}', q)
            await home(pg); t = await tela(pg)
            dd = q[8:10] + '/' + q[5:7]
            if cena is None:
                confere(f'{dd}: abertura normal, sem animação especial', t is None, t)
            else:
                cond = t and f'saz-{cena}' in t['cls'] and tit in t['txt'] and extra in t['txt']
                if cena == 'natal' and tit != 'Feliz Natal!': cond = cond and 'Feliz Natal' not in t['txt']
                if cena == 'anonovo' and 'ciclo' in tit: cond = cond and 'Feliz Ano Novo' not in t['txt']
                confere(f'{dd}: {"Natal" if cena=="natal" else "Ano Novo"} — "{tit}"', cond, t)
            if FOTOS and i in (0, 2, 3, 5): await pg.screenshot(path=os.path.join(FOTOS, f'rc19b-{dd.replace("/","-")}.png'))
            if err: confere(f'{dd}: sem erro de página', False, err)
            await ctx.close()

        print('2. Cena: montanha e bandeira M do MetaTreino, tema cristão, sem Papai Noel')
        ctx, pg, err = await pagina(b, 'cn1', '2026-12-25T10:00:00')
        await home(pg)
        r = await pg.evaluate("""(()=>{ const o = document.getElementById('mt-saz-ov'); const q = s=>!!o.querySelector(s);
          return { mont: q('.sz-mont'), band: q('.sz-mont .sz-band'), estrela: q('.sz-belem'), presepio: q('.sz-presepio'), arvore: q('.sz-arvore'), treno: q('.sz-treno'), img: q('img'),
                   bandCor: o.querySelector('.sz-band path').getAttribute('fill') }; })()""")
        confere('Natal: montanha e bandeira M dentro da cena, estrela de Belém, manjedoura e árvore', r['mont'] and r['band'] and r['estrela'] and r['presepio'] and r['arvore'], r)
        confere('sem trenó/Papai Noel e sem imagem externa', not r['treno'] and not r['img'], r)
        confere('bandeira usa a cor do tema', 'var(--primary' in r['bandCor'], r)
        confere('não existe mais escolha de estilo (MT_SAZ_MSG só com mensagens cristãs/Ano Novo)', await pg.evaluate("typeof _sazCenaTradicional === 'undefined' && !/Papai|tren/i.test(JSON.stringify(MT_SAZ_MSG))"))
        await ctx.close()
        ctx, pg, err = await pagina(b, 'an1', '2027-01-01T10:00:00')
        await home(pg)
        r = await pg.evaluate("(()=>{ const o = document.getElementById('mt-saz-ov'); return { mont: !!o.querySelector('.sz-mont .sz-band'), fogos: o.querySelectorAll('.sz-fogo').length, ano: (o.querySelector('.saz-ano')||{}).textContent }; })()")
        confere('Ano Novo: montanha com bandeira M, 6 fogos, ano em destaque', r['mont'] and r['fogos'] >= 5 and r['ano'] == '2027', r)
        await ctx.close()

        print('3. Uma vez por dia, reabertura e dia seguinte')
        ctx, pg, err = await pagina(b, 'rp1', '2026-12-10T09:00:00')
        await home(pg); confere('primeira entrada do dia: aparece', await tela(pg) is not None)
        await pg.clock.run_for(5500)
        confere('some sozinha em ~4,6 s', await tela(pg) is None)
        await home(pg, 3000); confere('voltar ao Início no mesmo dia: não repete', await tela(pg) is None)
        await pg.reload(); await pg.clock.run_for(5000); await home(pg)
        confere('reabrir o app no mesmo dia: não repete', await tela(pg) is None)
        await pg.clock.run_for(24*3600*1000); await pg.reload()
        t = await espera_tela(pg, 10)
        confere('dia seguinte (11/12): aparece de novo, uma vez', t is not None and 'Tempo de Natal' in t['txt'], t)
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('4. Viradas com o app aberto no Início')
        ctx, pg, err = await pagina(b, 'vr1', '2026-12-24T23:59:30')
        await home(pg); t = await tela(pg)
        confere('24/12 23:59: mensagem de preparação', t and 'Tempo de Natal' in t['txt'], t)
        await pg.clock.run_for(6000)
        t = await espera_tela(pg)
        quando = await pg.evaluate("new Date().toTimeString().slice(0,8)")
        confere(f'meia-noite do dia 25 com o app aberto: "Feliz Natal!" aparece ({quando})', t and 'Feliz Natal!' in t['txt'] and quando.startswith('00:0'), [t, quando])
        await ctx.close()
        ctx, pg, err = await pagina(b, 'vr2', '2026-12-31T23:59:30')
        await home(pg); t = await tela(pg)
        confere('31/12 23:59: expectativa, sem "Feliz Ano Novo", ano que vai começar', t and 'Um novo ciclo' in t['txt'] and 'Feliz Ano Novo' not in t['txt'] and '2027' in t['txt'], t)
        await pg.clock.run_for(6000)
        t = await espera_tela(pg)
        quando = await pg.evaluate("new Date().toTimeString().slice(0,8) + ' ' + new Date().getFullYear()")
        confere(f'virada dezembro → janeiro com o app aberto: "Feliz Ano Novo!" com 2027 ({quando})', t and 'Feliz Ano Novo!' in t['txt'] and '2027' in t['txt'] and quando.startswith('00:0') and quando.endswith('2027'), [t, quando])
        await pg.clock.run_for(8000); await pg.clock.run_for(65000)
        confere('não repete no mesmo dia', await tela(pg) is None)
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('5. Entrada do app: depois da abertura da montanha, sem interromper nada')
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg0 = await ctx.new_page(); await pg0.clock.install(time='2026-12-05T08:00:00' + TZ); await pg0.add_init_script(USER % ('en1', 'en1'))
        await pg0.goto(URL); await pg0.clock.run_for(3500); await pg0.evaluate("mtSemente({semanas:2})"); await pg0.clock.run_for(1500)
        await pg0.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mt_saz_')).forEach(k=>localStorage.removeItem(k)); 1"); await pg0.close()
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-12-05T08:10:00' + TZ); await pg.add_init_script(USER % ('en1', 'en1'))
        await pg.goto(URL); seq = []
        for _ in range(40):
            await pg.clock.run_for(250)
            seq.append(await pg.evaluate("(document.getElementById('mt-abertura')?'A':'') + (document.getElementById('mt-saz-ov')?'S':'')"))
            if 'S' in seq[-1]: break
        abriu = 'A' in ''.join(seq); junto = any(x == 'AS' for x in seq); i_fimA = max([i for i, x in enumerate(seq) if 'A' in x] or [-1]); i_S = next((i for i, x in enumerate(seq) if 'S' in x), None)
        confere('abertura da montanha continua aparecendo primeiro', abriu, seq)
        confere('animação especial entra logo depois da abertura (sem as duas juntas, menos de 1,5 s depois)', i_S is not None and not junto and (i_S - i_fimA) * 0.25 <= 1.5, seq)
        confere('sem erro de página', not err, err)
        await ctx.close()
        ctx, pg, _ = await pagina(b, 'oc1', '2026-12-25T10:00:00')
        await pg.evaluate("restTimerInt = setInterval(()=>{}, 1000); 1"); await home(pg, 6000)
        confere('com descanso do cronômetro rodando: não aparece', await tela(pg) is None)
        await pg.evaluate("clearInterval(restTimerInt); restTimerInt = null; document.getElementById('modal-inner').innerHTML='<h3>x</h3>'; document.getElementById('modal-back').classList.add('on'); 1"); await home(pg, 6000)
        confere('com janela aberta: não aparece', await tela(pg) is None)
        await pg.evaluate("closeModal(); const ex = state.modules.lift.plan.workouts[0].exercises[0]; window.__mtTSA = mtTemSeriesAbertasHoje; mtTemSeriesAbertasHoje = id=>id===ex.id; window.mtTemSeriesAbertasHoje = mtTemSeriesAbertasHoje; 1"); await home(pg, 6000)
        confere('com séries abertas no treino de hoje: não aparece', await tela(pg) is None)
        await pg.evaluate("mtTemSeriesAbertasHoje = window.__mtTSA; window.mtTemSeriesAbertasHoje = window.__mtTSA; 1"); await home(pg)
        confere('livre de novo: aparece', await tela(pg) is not None)
        await pg.click('#mt-saz-ov .saz-fechar'); await pg.clock.run_for(800)
        confere('"Fechar" sai na hora', await tela(pg) is None)
        await ctx.close()

        print('6. Reduzir movimento e temas')
        ctx, pg, _ = await pagina(b, 'rm1', '2027-01-01T09:00:00', reduz=True)
        await home(pg); t = await tela(pg)
        confere('com "reduzir movimento": cena parada', t and 'saz-parado' in t['cls'] and await pg.evaluate("getComputedStyle(document.querySelector('#mt-saz-ov .saz-tit')).animationName") == 'none', t)
        await ctx.close()
        ctx, pg, err = await pagina(b, 'tm1', '2026-12-20T10:00:00')
        cores = {}
        for tema in ['amoled', 'claro', 'areia', 'natal', 'ardosia', 'anonovo']:
            await pg.evaluate(f"setTheme('{tema}'); document.querySelectorAll('#mt-saz-ov').forEach(e=>e.remove()); mtSazonalMostra(mtSazonalAtual(), {{duracao:20000}}); 1"); await pg.clock.run_for(400)
            cores[tema] = await pg.evaluate("getComputedStyle(document.querySelector('#mt-saz-ov .sz-band path')).fill")
            if FOTOS and tema in ('claro', 'areia'): await pg.screenshot(path=os.path.join(FOTOS, f'rc19b-tema-{tema}.png'))
        await pg.evaluate("document.querySelectorAll('#mt-saz-ov').forEach(e=>e.remove()); 1")
        confere('6 temas (inclusive claro e areia): cena abre, bandeira na cor de cada tema', len(set(cores.values())) >= 3 and all(cores.values()), cores)
        confere('sem erro de página nos temas', not err, err)
        await ctx.close()

        print('7. Perfil: só liga/desliga, ligado por padrão')
        ctx, pg, err = await pagina(b, 'pf1', '2026-12-03T10:00:00')
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(600)
        r = await pg.evaluate("(()=>{ const e = document.getElementById('pf-saz-row'); return e ? { sel: e.querySelectorAll('select').length, chk: e.querySelector('input[type=checkbox]').checked, txt: e.innerText } : null; })()")
        confere('Perfil: uma linha "Animações de datas especiais", sem escolha de estilo, ligada', r and r['sel'] == 0 and r['chk'] and 'Papai' not in r['txt'], r)
        chaves = await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mt_saz_')).length")
        await pg.evaluate("mtSazonalPrevia(); 1"); await pg.clock.run_for(300)
        confere('"Ver agora" mostra a animação de hoje', (await tela(pg) or {}).get('txt','').find('Tempo de Natal') >= 0)
        await pg.mouse.click(200, 700); await pg.clock.run_for(800)
        confere('toque fecha; prévia não conta como vista', await tela(pg) is None and chaves == await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mt_saz_')).length"))
        await pg.evaluate("mtSazPref(false); 1"); await home(pg)
        confere('desligado: não aparece', await tela(pg) is None and await pg.evaluate("state.prefs.sazAnim") is False)
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('8. Aniversário (correção RC 19) e Metamorfose aprovada')
        ctx, pg, err = await pagina(b, 'sz9', '2026-11-10T10:00:00')
        await pg.evaluate("state.user.profile.birth = '1996-11-10'; saveData(); 1")
        msgs = []
        for _ in range(3):
            await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(200); await home(pg, 400)
            msgs.append(await pg.evaluate("(document.getElementById('bday-msg')||{}).textContent || ''"))
        confere('visitar o Início 3x no aniversário não dá erro e mantém a mensagem nova', not err and len(set(msgs)) == 1 and msgs[0], [err, msgs])
        await ctx.close()
        ctx, pg, err = await pagina(b, 'sz8', '2026-11-03T10:00:00')
        r = await pg.evaluate("({ forma: typeof MT_FORMAS.coracao, run: Object.values(MT_MF_RUN), det: Object.keys(MT_DETALHES).filter(k=>k!=='m'&&MT_DETALHES[k].length>200) })")
        confere('Metamorfose igual à aprovada: sem coração, 9 objetos com detalhes', r['forma'] == 'undefined' and 'coracao' not in r['run'] and len(r['det']) == 9, r)
        await pg.evaluate("runBuildingScreen('run', buildingSteps('run', state.modules.run.setup), ()=>{}); 1")
        await pg.clock.run_for(1300)
        d = await pg.evaluate("(()=>{ const g = document.querySelector('#mt-monta-ov .mf-det'); return g ? { on: g.classList.contains('on'), n: g.querySelectorAll('.d').length } : null; })()")
        confere('montagem: detalhes aparecem depois do traço', d and d['on'] and d['n'] >= 3, d)
        await pg.clock.run_for(30000)
        confere('montagem termina e sai da tela', await pg.evaluate("!document.getElementById('mt-monta-ov')"))
        confere('sem erro de página', not err, err)
        await ctx.close()
        await b.close()
    print(f'\nRC19 datas especiais + Metamorfose: {ok} ok, {fal} falhas'); sys.exit(1 if fal else 0)
asyncio.run(main())
