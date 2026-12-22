#!/usr/bin/env python3
# 2027 RC 19 (ajuste 3) — temporadas: regras do tema (aviso, aplicação automática, escolha manual respeitada),
# abertura com a ilustração do Início no tema Natal / fogos no tema Ano Novo, card da semana com privacidade,
# e regressão (aniversário, Metamorfose). Uso: python3 testes/rc19-sazonais.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:600])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
TZ = '-03:00'
PREP = 'Que a esperança e a união preparem nossos corações para o Natal.'
JESUS = 'Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações.'
AB = """(()=>{ const a = document.getElementById('mt-abertura'); if(!a) return null;
  return { cls: a.className, txt: (a.querySelector('.ab-saz')||{innerText:''}).innerText.replace(/\\s+/g,' '), vb: a.querySelector('.ab-svg').getAttribute('viewBox'),
    lapinha: !!a.querySelector('.szt-presepio .nat-presepio .nat-fig'), estrela: !!a.querySelector('.szt-estrela .nat-estrela'), arvore: !!a.querySelector('.szt-arvore .c-arvore'),
    fogos: a.querySelectorAll('.szt-fogo').length, band: !!a.querySelector('.ab-band .ab-m'), sai: a.classList.contains('ab-sai') }; })()"""
TEMA = "[document.documentElement.getAttribute('data-theme'), (state.prefs||{}).tema || null]"

async def toca_tema(pg, tema):
    """troca de tema por um TOQUE de verdade (como no seletor de temas)"""
    await pg.evaluate("(t)=>{ const b = document.createElement('button'); b.id = 'tt-teste'; b.textContent = 'tema'; b.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;width:80px;height:40px'; b.onclick = ()=>{ setTheme(t); b.remove(); }; document.body.appendChild(b); }", tema)
    await pg.click('#tt-teste'); await pg.clock.run_for(400)
async def ctxp(b, reduz=False):
    return await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', reduced_motion='reduce' if reduz else 'no-preference', service_workers='block')
async def abre(ctx, uid, quando=None, init=''):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    if quando:
        try: await pg.clock.install(time=quando + TZ)
        except Exception: await ctx.clock.set_system_time(quando + TZ)
    await pg.add_init_script(USER % (uid, uid) + init)
    await pg.goto(URL); await pg.clock.run_for(700)
    return pg, err
async def pronto(pg, semente=False):
    await pg.clock.run_for(5000)
    if semente: await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; goTab('home'); 1"); await pg.clock.run_for(600)
async def dia_seguinte(ctx, pg, uid, dias=1):
    # o mesmo aparelho, N dias depois, abrindo o app de novo (nova sessão)
    alvo = await pg.evaluate(f"new Date(Date.now() + {dias}*86400000).toISOString()"); await pg.close()
    await ctx.clock.set_system_time(alvo)
    pg2 = await ctx.new_page(); err = []; pg2.on('pageerror', lambda e: err.append(str(e)))
    await pg2.add_init_script(USER % (uid, uid))
    await pg2.goto(URL); await pg2.clock.run_for(700)
    return pg2, err
async def membro_antigo(b, uid, quando, tema='ardosia'):
    """conta com tema escolhido à mão em outubro (antes da temporada)"""
    ctx = await ctxp(b)
    pg, err = await abre(ctx, uid, '2026-10-15T10:00:00'); await pronto(pg, semente=True)
    await toca_tema(pg, tema); await pg.evaluate("saveData(); 1"); await pg.clock.run_for(500)
    await pg.close()
    await ctx.clock.set_system_time(quando + TZ)
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.add_init_script(USER % (uid, uid))
    await pg.goto(URL); await pg.clock.run_for(700)
    return ctx, pg, err

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print('1. Regras do tema — membro antigo com tema escolhido (Ardósia)')
        ctx, pg, err = await membro_antigo(b, 'ma1', '2026-11-27T10:00:00'); await pronto(pg)
        confere('27/11: continua no tema dele (Natal ainda não é automático)', (await pg.evaluate(TEMA))[0] == 'ardosia', await pg.evaluate(TEMA))
        r = await pg.evaluate("(()=>{ const c = document.getElementById('tt-aviso'); return c ? c.innerText.replace(/\\s+/g,' ') : null; })()")
        confere('aviso no Início uns dias antes: "Em 1º de dezembro…" com "Aplicar agora" e "Manter meu tema"', r and '1º de dezembro' in r and 'Aplicar agora' in r and 'Manter meu tema' in r, r)
        a = await pg.evaluate("(mtAvisoImportante()||{}).html || ''")
        confere('o mesmo aviso chega pelo Meta Assistente', 'Natal' in a, a)
        pg, err = await dia_seguinte(ctx, pg, 'ma1', 4)   # 1º/12
        r = await pg.evaluate(AB); await pronto(pg)
        t = await pg.evaluate(TEMA)
        confere('1º/12: tema Natal aplicado sozinho (escolha manual dele guardada para a volta)', t[0] == 'natal' and t[1] == 'ardosia' and await pg.evaluate("temaForaNatal()") == 'ardosia', t)
        confere('1º/12: a abertura já é a de Natal (aplicada antes da abertura)', r and 'saz-natal' in r['cls'] and 'Tempo de Natal' in r['txt'], r)
        confere('aviso some depois que o tema entrou', await pg.evaluate("!document.getElementById('tt-aviso')"))
        pg, err = await dia_seguinte(ctx, pg, 'ma1', 26)  # 27/12
        await pronto(pg)
        confere('27/12: passa sozinho ao tema Ano Novo', (await pg.evaluate(TEMA))[0] == 'anonovo')
        pg, err = await dia_seguinte(ctx, pg, 'ma1', 7)   # 3/1
        await pronto(pg)
        confere('3/1: volta ao tema dele (Ardósia)', (await pg.evaluate(TEMA))[0] == 'ardosia', await pg.evaluate(TEMA))
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('2. Troca manual depois de aplicado: respeitada até o próximo ano')
        ctx, pg, err = await membro_antigo(b, 'ma2', '2026-12-02T10:00:00'); await pronto(pg)
        confere('2/12: Natal aplicado', (await pg.evaluate(TEMA))[0] == 'natal')
        await toca_tema(pg, 'areia')
        confere('aluno trocou para Areia: vale na hora', (await pg.evaluate(TEMA))[0] == 'areia')
        pg, err = await dia_seguinte(ctx, pg, 'ma2', 1); r = await pg.evaluate(AB); await pronto(pg)
        confere('dia seguinte: continua Areia (não volta ao Natal) e abertura normal', (await pg.evaluate(TEMA))[0] == 'areia' and (r is None or 'saz-temp' not in r['cls']), [await pg.evaluate(TEMA), r])
        pg, err = await dia_seguinte(ctx, pg, 'ma2', 24)  # 27/12
        await pronto(pg)
        confere('27/12: também não muda para o Ano Novo', (await pg.evaluate(TEMA))[0] == 'areia')
        pg, err = await dia_seguinte(ctx, pg, 'ma2', 339)  # 1º/12/2027
        await pronto(pg)
        confere('próximo ano (1º/12/2027): a regra recomeça e o Natal entra sozinho', (await pg.evaluate(TEMA))[0] == 'natal', await pg.evaluate("[new Date().toISOString(), document.documentElement.dataset.theme]"))
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('3. Aviso: "Aplicar agora" e "Manter meu tema"')
        ctx, pg, err = await membro_antigo(b, 'ma3', '2026-11-28T10:00:00'); await pronto(pg)
        await pg.click('#tt-aviso .btn-primary'); await pg.clock.run_for(500)
        confere('"Aplicar agora" (28/11): Natal na hora', (await pg.evaluate(TEMA))[0] == 'natal')
        await ctx.close()
        ctx, pg, err = await membro_antigo(b, 'ma4', '2026-11-28T10:00:00'); await pronto(pg)
        await pg.click('#tt-aviso .btn-ghost'); await pg.clock.run_for(500)
        pg, err = await dia_seguinte(ctx, pg, 'ma4', 4); await pronto(pg)
        confere('"Manter meu tema": em 1º/12 continua no tema dele', (await pg.evaluate(TEMA))[0] == 'ardosia')
        pg, err = await dia_seguinte(ctx, pg, 'ma4', 26); await pronto(pg)
        confere('…e em 27/12 também (vale para o ciclo)', (await pg.evaluate(TEMA))[0] == 'ardosia')
        await ctx.close()
        ctx, pg, err = await membro_antigo(b, 'ma5', '2026-12-23T10:00:00'); await pronto(pg)
        r = await pg.evaluate("(()=>{ const c = document.getElementById('tt-aviso'); return c ? c.innerText.replace(/\\s+/g,' ') : null; })()")
        confere('23/12: aviso do Ano Novo', r and '27 de dezembro' in r, r)
        await pg.click('#tt-aviso .btn-ghost'); await pg.clock.run_for(500)
        pg, err = await dia_seguinte(ctx, pg, 'ma5', 4); await pronto(pg)
        confere('"Manter meu tema" no Ano Novo: em 27/12 volta ao tema dele em vez do Ano Novo', (await pg.evaluate(TEMA))[0] == 'ardosia', await pg.evaluate(TEMA))
        await ctx.close()

        print('4. Membro novo')
        ctx = await ctxp(b)
        pg, err = await abre(ctx, 'nv1', '2026-12-05T10:00:00'); await pronto(pg, semente=True)
        confere('conta nova em dezembro: tema Natal', (await pg.evaluate(TEMA))[0] == 'natal')
        await ctx.close()

        print('5. Abertura: só com o tema da temporada, mensagens por data')
        ctx = await ctxp(b)
        pg, err = await abre(ctx, 'ab0', '2026-12-10T10:00:00'); await pronto(pg, semente=True)
        await pg.close()
        casos = [('2026-12-01T08:00:00', 'natal', 'Tempo de Natal', PREP), ('2026-12-24T21:00:00', 'natal', 'Tempo de Natal', PREP), ('2026-12-25T09:00:00', 'natal', 'Feliz Natal!', JESUS),
                 ('2026-12-26T09:00:00', None, None, None), ('2026-12-27T09:00:00', 'anonovo', 'Um novo ciclo se aproxima', '2027'), ('2026-12-31T22:00:00', 'anonovo', 'Um novo ciclo', '2027'),
                 ('2027-01-01T09:00:00', 'anonovo', 'Feliz Ano Novo!', '2027'), ('2027-01-02T20:00:00', 'anonovo', 'Feliz Ano Novo!', '2027'), ('2027-01-03T08:00:00', None, None, None), ('2026-11-20T08:00:00', None, None, None)]
        for q, cena, tit, extra in casos:
            pg, err = await abre(ctx, 'ab0', q); r = await pg.evaluate(AB); dd = q[8:10] + '/' + q[5:7]
            if cena is None: confere(f'{dd}: abertura normal', r and 'saz-temp' not in r['cls'] and r['vb'] == '150 0 240 108', r)
            else:
                cond = r and f'saz-{cena}' in r['cls'] and tit in r['txt'] and extra in r['txt'] and r['band']
                if cena == 'natal': cond = cond and r['lapinha'] and r['estrela'] and r['arvore'] and (tit == 'Feliz Natal!' or 'Feliz Natal' not in r['txt'])
                if cena == 'anonovo': cond = cond and r['fogos'] >= 5 and ('ciclo' not in tit or 'Feliz Ano Novo' not in r['txt'])
                confere(f'{dd}: {cena} — "{tit}"', cond, r)
            if err: confere(f'{dd}: sem erro', False, err)
            await pg.close()
        # RC 28.1: o toque no tema acontece com o app já aberto (como pelo Perfil). Antes o teste tocava 0,7 s depois de
        # carregar, por cima da abertura — algo que a pessoa não consegue fazer pela tela — e ficou intermitente.
        pg, err = await abre(ctx, 'ab0', '2026-12-10T10:00:00'); await pronto(pg)
        await toca_tema(pg, 'ardosia'); await pg.close()
        pg, err = await abre(ctx, 'ab0', '2026-12-10T10:00:00'); r = await pg.evaluate(AB)
        confere('outro tema escolhido: abertura normal, sem Natal', r and 'saz-temp' not in r['cls'], r)
        await pg.close(); await ctx.close()
        ctx = await ctxp(b)
        pg, err = await abre(ctx, 'tp1', '2026-12-10T10:00:00'); await pg.clock.run_for(2600)
        r = await pg.evaluate(AB); confere('tema Natal: abertura ainda na tela aos ~3,3 s (tempo de ler)', r and not r['sai'], r)
        await pg.clock.run_for(2000); confere('e sai até ~5,3 s', await pg.evaluate("!document.getElementById('mt-abertura')"))
        await ctx.close()
        ctx = await ctxp(b, reduz=True)
        pg, err = await abre(ctx, 'rm1', '2026-12-25T10:00:00')
        r = await pg.evaluate("(()=>{ const o = document.getElementById('mt-saz-ov'); return o ? { cls:o.className, txt:o.innerText, lap: getComputedStyle(o.querySelector('.szt-presepio')).opacity } : null; })()")
        confere('reduzir movimento: a mesma cena parada (lapinha visível), com a mensagem', r and 'ab-estatico' in r['cls'] and 'Feliz Natal!' in r['txt'] and r['lap'] == '1', r)
        await ctx.close()
        ctx = await ctxp(b)
        pg, err = await abre(ctx, 'vr1', '2026-12-24T23:58:30'); await pronto(pg, semente=True)
        t = None
        for _ in range(90):
            await pg.clock.run_for(1000); t = await pg.evaluate("(document.getElementById('mt-saz-ov')||{}).innerText || ''")
            if t: break
        confere('meia-noite do dia 25 com o app aberto: a cena passa com "Feliz Natal!"', 'Feliz Natal!' in t, t)
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('6. Compartilhar a semana: distâncias e tempos')
        ctx = await ctxp(b)
        pg, err = await abre(ctx, 'sm1', '2026-12-03T19:00:00'); await pronto(pg, semente=True)
        await pg.evaluate("mtsCompartilharSemana(mtSemanaIni(Date.now())); 1"); await pg.clock.run_for(900)
        r = await pg.evaluate("[...document.querySelectorAll('#mts-priv-op label')].map(l=>l.innerText.trim())")
        confere('card da semana: opções "Distâncias (km)" e "Tempos de treino"', r == ['Distâncias (km)', 'Tempos de treino'], r)
        await pg.evaluate("mtsSemana('km', false); mtsSemana('tempo', false); 1"); await pg.clock.run_for(600)
        r = await pg.evaluate("(()=>{ const c = mtsAplicaPrivacidade(MTS.d, MTS); return { txt: JSON.stringify([(c.nums||[]).map(n=>[n.l,n.v,n.u]), (c.lista||[]).map(i=>[i.dia,i.txt])]), orig: JSON.stringify((MTS.d.lista||[]).map(i=>i.txt)) }; })()")
        confere('desligadas: nenhuma distância nem tempo no card; dados originais intactos', not any(k in r['txt'] for k in [' km', ' min', 'Distância', 'Tempo']) and ' km' in r['orig'], r)
        confere('escolhas lembradas no aparelho', await pg.evaluate("[localStorage.getItem('mt_share_semkm'), localStorage.getItem('mt_share_semtempo')]") == ['0', '0'])
        await pg.evaluate("mtsSemana('km', true); mtsSemana('tempo', true); 1")
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('7. Regressão: aniversário e Metamorfose aprovada')
        ctx = await ctxp(b)
        pg, err = await abre(ctx, 'sz9', '2026-11-10T10:00:00'); await pronto(pg, semente=True)
        await pg.evaluate("state.user.profile.birth = '1996-11-10'; saveData(); 1")
        msgs = []
        for _ in range(3):
            await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(200); await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(400)
            msgs.append(await pg.evaluate("(document.getElementById('bday-msg')||{}).textContent || ''"))
        confere('Início 3x no aniversário: sem erro', not err and len(set(msgs)) == 1 and msgs[0], [err, msgs])
        r = await pg.evaluate("({ forma: typeof MT_FORMAS.coracao, det: Object.keys(MT_DETALHES).filter(k=>k!=='m'&&MT_DETALHES[k].length>200).length })")
        confere('Metamorfose igual à aprovada', r['forma'] == 'undefined' and r['det'] == 9, r)
        await pg.evaluate("runBuildingScreen('run', buildingSteps('run', state.modules.run.setup), ()=>{}); 1"); await pg.clock.run_for(31000)
        confere('montagem termina', await pg.evaluate("!document.getElementById('mt-monta-ov')"))
        await ctx.close()
        await b.close()
    print(f'\nRC19 temporadas + semana + regressão: {ok} ok, {fal} falhas'); sys.exit(1 if fal else 0)
asyncio.run(main())
