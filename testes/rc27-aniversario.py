#!/usr/bin/env python3
# 2027 RC 27 (complemento) — aniversário redesenhado: sem bandeirinhas, destaque atmosférico com bolo em traço,
# nome + mensagem, animação curta uma vez por dia, cartão mantido abaixo, temas claro e escuro.
# Uso: python3 testes/rc27-aniversario.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700].replace('\n', ' ⏎ '))
DIA = '2026-12-03T10:00:00-03:00'
ANIV = "state.user.profile.birth = '1994-12-03'; state.user.profile.nickname = 'Marina Souza'; try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; saveData(); goTab('sessions'); goTab('home'); 1"
ESTADO = r"""(()=>{ const c = document.getElementById('card-birthday'), h = document.getElementById('bd4-hero');
  const anims = h ? h.getAnimations({subtree:true}).map(a=>{ const t = a.effect.getComputedTiming(); return (t.delay||0) + (t.activeDuration||0); }) : [];
  return { card: !!c && !c.classList.contains('hidden') && getComputedStyle(c).display !== 'none', hero: !!h && getComputedStyle(h).display !== 'none',
    dentro: !!h && h.parentNode === c && c.firstElementChild === h, anim: !!h && h.classList.contains('bd4-anim'), fimAnim: anims.length ? Math.max(...anims) : 0,
    txt: h ? h.innerText : '', rodape: c ? (c.querySelector('.bd3-tx')||{}).innerText || '' : '', x: !!(c && c.querySelector('.bd3-x')),
    baloes: CENA.baloes, cena: (document.getElementById('app-deco')||{dataset:{}}).dataset.cena || '',
    pendurado: document.querySelectorAll('#app-deco .bd-cume, #app-deco ellipse.c-fill, #app-deco ellipse.c-acf, #bd4-hero [class*="band"], #card-birthday [class*="band"]').length,
    emoji: /[\u{1F300}-\u{1FAFF}]/u.test((c||{}).textContent || ''), visto: !!(state.prefs.bday||{}).visto, fechado: !!(state.prefs.bday||{}).fechado };
})()"""
CONTRASTE = r"""(()=>{ const lum = c=>{ const m = c.match(/[\d.]+/g).map(Number); const f = v=>{ v/=255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }; return .2126*f(m[0]) + .7152*f(m[1]) + .0722*f(m[2]); };
  const cr = (a,b)=>{ const x = lum(a), y = lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const c = document.getElementById('card-birthday'); let bg = getComputedStyle(c).backgroundColor; if(/rgba\(0, 0, 0, 0\)/.test(bg)) bg = getComputedStyle(document.body).backgroundColor;
  const q = s=>getComputedStyle(document.querySelector(s)).color;
  return { tema: document.documentElement.dataset.theme || '', nome: +cr(q('.bd4-nome'), bg).toFixed(2), dia: +cr(q('.bd4-dia'), bg).toFixed(2), msg: +cr(q('.bd4-msg'), bg).toFixed(2) }; })()"""
async def abre(ctx, uid, quando=DIA):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando)
    await pg.add_init_script("window.__MOCK_USER = {uid:'%s', displayName:'Marina', email:'%s@example.com', emailVerified:true};" % (uid, uid))
    await pg.goto(URL); await pg.clock.run_for(6000)
    return pg, err
def novo_ctx(b): return b.new_context(viewport={'width':390,'height':860}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'bd27')
        await pg.evaluate("mtSemente({semanas:4}); 1"); await pg.clock.run_for(1500)
        await pg.evaluate(ANIV); await pg.clock.run_for(300)
        e = await pg.evaluate(ESTADO)
        print('1. Dia do aniversário — 1ª abertura')
        confere('destaque no topo do cartão, com o cartão mantido abaixo (mensagem do ano + ✕)', e['card'] and e['hero'] and e['dentro'] and 'sua jornada até aqui' in e['rodape'].lower() and e['x'], e)
        confere('nome + "Hoje o dia é seu!" + a mensagem pedida, palavra por palavra',
                'Marina' in e['txt'] and 'Hoje o dia é seu!' in e['txt'] and 'Que seu novo ciclo seja cheio de saúde, conquistas e evolução. Continue construindo sua melhor versão, um dia de cada vez.' in e['txt'], e['txt'])
        confere('sem bandeirinhas, balões ou brilhos pendurados (topo e cartão); sem emoji', e['baloes'] == '' and e['pendurado'] == 0 and not e['emoji'], e)
        confere('topo mostra a paisagem do horário (não uma cena de festa)', e['cena'] and 'aniversario' not in e['cena'], e['cena'])
        confere('elemento central: bolo em traço com vela e chama; símbolo do MetaTreino discreto no bolo',
                await pg.evaluate("!!document.querySelector('#bd4-hero .bd4-arte .bd4-chama') && !!document.querySelector('#bd4-hero .bd4-arte .bd4-vela') && !!document.querySelector('#bd4-hero .bd4-arte .bd4-m') && document.querySelectorAll('#bd4-hero .bd4-ceu i').length >= 8"))
        confere('1ª vez no dia: animação curta (termina em até 3,5 s)', e['anim'] and 0 < e['fimAnim'] <= 3500, e['fimAnim'])
        await pg.clock.run_for(4000)
        await pg.screenshot(path='/tmp/p27/rc27-aniversario-escuro.png', clip={'x':0,'y':0,'width':390,'height':560})
        print('2. Mesma data, outras visitas')
        await pg.evaluate("goTab('profile'); goTab('home'); 1"); await pg.clock.run_for(400)
        e = await pg.evaluate(ESTADO)
        confere('voltar ao Início: destaque parado (sem repetir a animação), marcado na conta', e['hero'] and not e['anim'] and e['visto'], e)
        await pg.evaluate("sessionStorage.clear(); 1"); await pg.reload(); await pg.clock.run_for(6000); await pg.evaluate("try{closeAwards()}catch(e){}; goTab('home'); 1"); await pg.clock.run_for(400)
        e = await pg.evaluate(ESTADO)
        confere('reabrir o app no mesmo dia: aparece sem animação', e['hero'] and not e['anim'], e)
        msgs = []
        for _ in range(3):
            await pg.evaluate("goTab('sessions'); goTab('home'); 1"); await pg.clock.run_for(300)
            msgs.append(await pg.evaluate("document.getElementById('bd4-hero').innerText + '|' + document.getElementById('bday-msg').textContent"))
        confere('Início 3x: mesmo conteúdo, um só destaque, sem erros', len(set(msgs)) == 1 and await pg.evaluate("document.querySelectorAll('#bd4-hero').length") == 1 and not err, [msgs[:1], err[:2]])
        print('3. Temas claro e escuro')
        for t in ('claro', 'zepp', 'areia', 'amoled'):
            await pg.evaluate(f"applyTheme('{t}', true); goTab('sessions'); goTab('home'); 1"); await pg.clock.run_for(400)
            c = await pg.evaluate(CONTRASTE)
            confere(f'tema {t}: nome, "Hoje o dia é seu!" e mensagem legíveis (contraste ≥ 3 / 4,5)', c['nome'] >= 3 and c['dia'] >= 4.5 and c['msg'] >= 4.5, c)
            if t == 'claro': await pg.screenshot(path='/tmp/p27/rc27-aniversario-claro.png', clip={'x':0,'y':0,'width':390,'height':560})
        await pg.evaluate("applyTheme('zepp', true); 1")
        print('4. Fechar no ✕')
        await pg.click('#card-birthday .bd3-x'); await pg.clock.run_for(300)
        e = await pg.evaluate(ESTADO)
        confere('✕ fecha o destaque e o cartão juntos (na conta: fechado)', not e['card'] and not e['hero'] and e['fechado'], e)
        await pg.reload(); await pg.clock.run_for(6000); await pg.evaluate("try{closeAwards()}catch(e){}; goTab('home'); 1"); await pg.clock.run_for(400)
        e = await pg.evaluate(ESTADO)
        confere('continua fechado depois de reabrir (mesmo dia)', not e['card'] and not e['hero'], e)
        await pg.close()
        print('5. Fora do aniversário e Metamorfose normal')
        pg, err = await abre(ctx, 'bd27', '2026-12-04T10:00:00-03:00')
        await pg.evaluate("try{closeAwards()}catch(e){}; goTab('sessions'); goTab('home'); 1"); await pg.clock.run_for(300)
        e = await pg.evaluate(ESTADO)
        confere('no dia seguinte: sem destaque e sem cartão', not e['card'] and not e['hero'], e)
        confere('Metamorfose (montagem do plano) continua a mesma: sem referência ao aniversário', await pg.evaluate("typeof runBuildingScreen === 'function' && !/bd4|aniversario/.test(String(runBuildingScreen))"))
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
