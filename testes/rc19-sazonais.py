#!/usr/bin/env python3
# 2027 RC 19 (ajuste 2) — Natal e Ano Novo DENTRO da abertura da montanha + regressão da Metamorfose.
# Uso: python3 testes/rc19-sazonais.py [URL] [pasta-das-fotos]
# Datas (01/12, 24/12, 25/12, 26/12, 31/12, 01/01, 05/01, 06/01, 30/11), mesma montanha/bandeira na cena, tempo da
# abertura (segura até ~3,8 s só na temporada), reabertura, viradas com o app aberto (24→25/12 e 31/12→01/01),
# não atrapalha descanso, reduzir movimento (cena parada), temas, Perfil (liga/desliga, ligado por padrão).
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
AB = """(()=>{ const a = document.getElementById('mt-abertura'); if(!a) return null; const s = a.querySelector('.ab-svg');
  return { cls: a.className, txt: (a.querySelector('.ab-saz')||{innerText:''}).innerText.replace(/\\s+/g,' '), vb: s && s.getAttribute('viewBox'),
           szt: !!a.querySelector('.szt'), mont: !!a.querySelector('.ab-mont'), band: !!a.querySelector('.ab-band .ab-m'), sai: a.classList.contains('ab-sai') }; })()"""
async def novo(b, uid, quando, reduz=False, init=''):
    ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', reduced_motion='reduce' if reduz else 'no-preference', service_workers='block')
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando + TZ); await pg.add_init_script(USER % (uid, uid) + init)
    return ctx, pg, err
async def abre(b, uid, quando, **k):
    ctx, pg, err = await novo(b, uid, quando, **k)
    await pg.goto(URL); await pg.clock.run_for(700)
    return ctx, pg, err
async def semeia(pg):
    await pg.clock.run_for(5000); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; goTab('home'); 1"); await pg.clock.run_for(500)
async def ov(pg): return await pg.evaluate("(()=>{ const o = document.getElementById('mt-saz-ov'); return o ? { cls:o.className, txt:o.innerText.replace(/\\s+/g,' ') } : null; })()")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print('1. Período e mensagem na abertura (data local)')
        datas = [('2026-12-01T08:00:00', 'natal', 'Tempo de Natal', PREP), ('2026-12-24T21:00:00', 'natal', 'Tempo de Natal', PREP),
                 ('2026-12-25T09:00:00', 'natal', 'Feliz Natal!', JESUS), ('2026-12-26T09:00:00', 'anonovo', 'Um novo ciclo se aproxima', '2027'),
                 ('2026-12-31T22:00:00', 'anonovo', 'Um novo ciclo se aproxima', '2027'), ('2027-01-01T09:00:00', 'anonovo', 'Feliz Ano Novo!', '2027'),
                 ('2027-01-05T20:00:00', 'anonovo', 'Feliz Ano Novo!', '2027'), ('2027-01-06T08:00:00', None, None, None), ('2026-11-30T20:00:00', None, None, None)]
        for i, (q, cena, tit, extra) in enumerate(datas):
            ctx, pg, err = await abre(b, f'dt{i}', q)
            r = await pg.evaluate(AB); dd = q[8:10] + '/' + q[5:7]
            if cena is None:
                confere(f'{dd}: abertura normal (sem camadas, mesmo enquadramento)', r and not r['szt'] and r['vb'] == '150 0 240 108' and not r['txt'], r)
            else:
                cond = r and f'saz-{cena}' in r['cls'] and r['szt'] and r['mont'] and r['band'] and tit in r['txt'] and extra in r['txt']
                if cena == 'natal' and tit != 'Feliz Natal!': cond = cond and 'Feliz Natal' not in r['txt']
                if cena == 'anonovo' and 'ciclo' in tit: cond = cond and 'Feliz Ano Novo' not in r['txt']
                confere(f'{dd}: {"Natal" if cena=="natal" else "Ano Novo"} na própria abertura — "{tit}"', cond, r)
            if err: confere(f'{dd}: sem erro de página', False, err)
            await ctx.close()

        print('2. A cena: mesma montanha e bandeira M, tema cristão')
        ctx, pg, err = await abre(b, 'cn1', '2026-12-25T10:00:00')
        r = await pg.evaluate("""(()=>{ const a = document.getElementById('mt-abertura'), q = s=>!!a.querySelector(s); const svg = a.querySelectorAll('.ab-svg');
          return { umSvg: svg.length === 1, estrela: q('.szt-estrela'), raio: q('.szt-raio'), presepio: q('.szt-presepio'), arvore: q('.szt-arvore'), luzes: a.querySelectorAll('.szt-luz').length,
                   treno: /tren|papai/i.test(a.innerHTML), img: q('img'), anim: getComputedStyle(a.querySelector('.ab-mont')).animationName, marca: (a.querySelector('.ab-marca')||{}).textContent }; })()""")
        confere('Natal dentro do MESMO desenho da abertura: estrela de Belém, raio, manjedoura, árvore com luzes', r['umSvg'] and r['estrela'] and r['raio'] and r['presepio'] and r['arvore'] and r['luzes'] >= 6, r)
        confere('sem Papai Noel/trenó, sem imagem externa', not r['treno'] and not r['img'], r)
        confere('animação da montanha intacta (mesmas animações da parte 97) e METATREINO', r['anim'].startswith('abDesenha') and r['marca'] == 'METATREINO', r)
        if FOTOS: await pg.clock.run_for(2400); await pg.screenshot(path=os.path.join(FOTOS, 'rc19c-natal.png'))
        await ctx.close()
        ctx, pg, err = await abre(b, 'an1', '2027-01-01T10:00:00')
        r = await pg.evaluate("(()=>{ const a = document.getElementById('mt-abertura'); return { fogos: a.querySelectorAll('.szt-fogo').length, ano: (a.querySelector('.ab-saz-ano')||{}).textContent, band: !!a.querySelector('.ab-band') }; })()")
        confere('Ano Novo: fogos acima da mesma montanha com a bandeira, ano em destaque', r['fogos'] >= 5 and r['ano'] == '2027' and r['band'], r)
        await ctx.close()

        print('3. Tempo da abertura')
        ctx, pg, err = await abre(b, 'tp1', '2026-12-10T10:00:00')
        await pg.clock.run_for(2600)   # 3,3 s desde o início
        r = await pg.evaluate(AB)
        confere('temporada: a abertura ainda está na tela aos ~3,3 s (tempo para ler)', r and not r['sai'], r)
        await pg.clock.run_for(2000)
        confere('temporada: sai sozinha até ~5,3 s com o app pronto', await pg.evaluate("!document.getElementById('mt-abertura')"))
        await ctx.close()
        ctx, pg, err = await abre(b, 'tp2', '2026-11-20T10:00:00')
        await pg.clock.run_for(2600)
        r = await pg.evaluate(AB)
        confere('fora da temporada: tempo de sempre (aos ~3,3 s já saiu ou está saindo)', r is None or r['sai'], r)
        await ctx.close()

        print('4. Reabertura e viradas com o app aberto')
        ctx, pg, err = await abre(b, 'rp1', '2026-12-24T23:58:30')
        await semeia(pg)
        await pg.reload(); await pg.clock.run_for(700)
        confere('recarregar na mesma sessão: sem abertura, como sempre (nada repete)', await pg.evaluate(AB) is None and await ov(pg) is None)
        t = None
        for _ in range(90):
            await pg.clock.run_for(1000); t = await ov(pg)
            if t: break
        quando = await pg.evaluate("new Date().toTimeString().slice(0,8)")
        confere(f'meia-noite do dia 25 com o Início aberto: a mesma cena com "Feliz Natal!" ({quando})', t and 'Feliz Natal!' in t['txt'] and 'METATREINO' in t['txt'] and quando.startswith('00:0'), [t, quando])
        await pg.clock.run_for(70000)
        confere('não repete', await ov(pg) is None)
        pg2 = await ctx.new_page(); await pg2.goto(URL); await pg2.clock.run_for(700)
        r = await pg2.evaluate(AB)
        confere('abrir o app de novo (nova sessão): a abertura com o Natal aparece de novo', r and 'Feliz Natal!' in r['txt'], r)
        confere('sem erro de página', not err, err)
        await ctx.close()
        ctx, pg, err = await abre(b, 'vr2', '2026-12-31T23:58:30')
        r = await pg.evaluate(AB)
        confere('31/12 23:58: abertura com expectativa, sem "Feliz Ano Novo"', r and 'Um novo ciclo' in r['txt'] and 'Feliz Ano Novo' not in r['txt'], r)
        await semeia(pg)
        t = None
        for _ in range(90):
            await pg.clock.run_for(1000); t = await ov(pg)
            if t: break
        quando = await pg.evaluate("new Date().toTimeString().slice(0,8) + ' ' + new Date().getFullYear()")
        confere(f'virada dezembro → janeiro com o app aberto: "Feliz Ano Novo!" 2027 ({quando})', t and 'Feliz Ano Novo!' in t['txt'] and '2027' in t['txt'] and quando.endswith('2027'), [t, quando])
        await ctx.close()
        ctx, pg, err = await abre(b, 'vr3', '2026-12-24T23:58:30')
        await semeia(pg); await pg.evaluate("restTimerInt = setInterval(()=>{}, 1000); 1")
        await pg.clock.run_for(100000)
        confere('virada com descanso rodando: não interrompe', await ov(pg) is None)
        await pg.evaluate("clearInterval(restTimerInt); restTimerInt = null; 1")
        t = None
        for _ in range(35):
            await pg.clock.run_for(1000); t = await ov(pg)
            if t: break
        confere('descanso terminou: aparece (na próxima conferência, até 30 s)', t is not None and 'Feliz Natal!' in t['txt'], t)
        await ctx.close()
        ctx, pg, err = await novo(b, 'ds1', '2026-12-25T10:00:00', init="localStorage.setItem('mt_descanso', JSON.stringify({fim: Date.now() + 60000}));")
        await pg.goto(URL); await pg.clock.run_for(700)
        confere('abrindo o app com descanso em andamento: sem abertura e sem cena (como antes)', await pg.evaluate(AB) is None and await ov(pg) is None)
        await ctx.close()

        print('5. Reduzir movimento')
        ctx, pg, err = await abre(b, 'rm1', '2027-01-01T09:00:00', reduz=True)
        t = await ov(pg)
        confere('com "reduzir movimento": a mesma cena PARADA com a mensagem', t and 'ab-estatico' in t['cls'] and 'Feliz Ano Novo!' in t['txt'] and await pg.evaluate("getComputedStyle(document.querySelector('#mt-saz-ov .ab-saz-tit')).animationName") == 'none', t)
        confere('montanha já desenhada (sem animação)', await pg.evaluate("getComputedStyle(document.querySelector('#mt-saz-ov .ab-mont')).fillOpacity") == '1')
        await pg.clock.run_for(3500)
        confere('sai sozinha em ~3 s', await ov(pg) is None)
        await ctx.close()

        print('6. Temas')
        cores = {}
        for tema in ['amoled', 'claro', 'areia', 'natal', 'ardosia']:
            ctx, pg, err = await novo(b, 'tm' + tema, '2026-12-20T10:00:00', init=f"localStorage.setItem('metatreino_theme','{tema}');")
            await pg.goto(URL); await pg.clock.run_for(700)
            r = await pg.evaluate(AB)
            cores[tema] = await pg.evaluate("(()=>{ const p = document.querySelector('#mt-abertura .ab-pano'); return p ? getComputedStyle(p).fill + ' / ' + getComputedStyle(document.getElementById('mt-abertura')).backgroundColor : null; })()")
            confere(f'tema {tema}: cena de Natal na abertura sem erro', r and r['szt'] and not err, [r, err])
            if FOTOS and tema in ('claro', 'areia'): await pg.clock.run_for(2400); await pg.screenshot(path=os.path.join(FOTOS, f'rc19c-{tema}.png'))
            await ctx.close()
        confere('cores do tema na bandeira e no fundo', len(set(cores.values())) >= 4, cores)

        print('7. Perfil: liga/desliga, ligado por padrão')
        ctx, pg, err = await abre(b, 'pf1', '2026-12-03T10:00:00')
        await semeia(pg)
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(600)
        r = await pg.evaluate("(()=>{ const e = document.getElementById('pf-saz-row'); return e ? { sel: e.querySelectorAll('select').length, chk: e.querySelector('input[type=checkbox]').checked, txt: e.innerText } : null; })()")
        confere('Perfil: só "Animações de datas especiais", ligado por padrão, sem escolha de estilo', r and r['sel'] == 0 and r['chk'], r)
        await pg.evaluate("mtSazonalPrevia(); 1"); await pg.clock.run_for(300)
        confere('"Ver agora" mostra a mesma cena da abertura', 'Tempo de Natal' in ((await ov(pg)) or {}).get('txt', ''))
        await pg.mouse.click(200, 700); await pg.clock.run_for(800)
        confere('toque fecha', await ov(pg) is None)
        await pg.evaluate("mtSazPref(false); 1")
        pg2 = await ctx.new_page(); await pg2.goto(URL); await pg2.clock.run_for(700)
        r = await pg2.evaluate(AB)
        confere('desligado: a próxima abertura é a normal', r and not r['szt'], r)
        await pg2.evaluate("mtSazPref(true); 1")
        pg3 = await ctx.new_page(); await pg3.goto(URL); await pg3.clock.run_for(700)
        confere('religado: volta', (await pg3.evaluate(AB) or {}).get('szt'))
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('8. Aniversário (correção RC 19) e Metamorfose aprovada')
        ctx, pg, err = await abre(b, 'sz9', '2026-11-10T10:00:00')
        await semeia(pg)
        await pg.evaluate("state.user.profile.birth = '1996-11-10'; saveData(); 1")
        msgs = []
        for _ in range(3):
            await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(200); await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(400)
            msgs.append(await pg.evaluate("(document.getElementById('bday-msg')||{}).textContent || ''"))
        confere('Início 3x no aniversário: sem erro, mensagem nova mantida', not err and len(set(msgs)) == 1 and msgs[0], [err, msgs])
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
