# 2027 RC 16: temporadas Natal (1º/11–26/12) e Ano Novo (27/12–2/1), tema Ano Novo, fogos e mensagem com o ano.
# Firebase simulado, Chromium sem tela, relógio controlado. Uso: python3 testes/rc16-ano-novo.py [URL]
import asyncio, sys, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc4.py'), encoding='utf-8').read()
_ns = {'__name__': 'rc4_aux'}; argv0 = sys.argv[:]; sys.argv = sys.argv[:2]; exec(compile(_src[:_src.index('async def vai(')], 'rc4.py', 'exec'), _ns); sys.argv = argv0
from playwright.async_api import async_playwright
from datetime import datetime, timezone, timedelta
ts, PLANOS, pagina = _ns['ts'], _ns['PLANOS'], _ns['pagina']
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
BRT = timezone(timedelta(hours=-3))
def brt(y, m, d, h, mi=0): return datetime(y, m, d, h, mi, tzinfo=BRT).timestamp() * 1000
async def limpa(pg):
    await pg.clock.run_for(6000); await asyncio.sleep(0.3)
    await pg.evaluate("[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Agora não').forEach(x=>x.click()); try{ closeAwards(); }catch(e){}; try{ closeModal(); }catch(e){}")
async def abre(b, uid, quando, w=390, **kw):
    ctx = await b.new_context(viewport={'width':w,'height':844}, locale='pt-BR', timezone_id='America/Manaus', **kw)
    pg, err = await pagina(ctx, uid, tempo=quando)
    await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8)); await limpa(pg)
    return ctx, pg, err
async def vai_para(pg, quando):
    await pg.clock.set_system_time(quando / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
ESTADO = "({ dt: document.documentElement.getAttribute('data-theme'), conta: (state.prefs||{}).tema || null, lista: _tcOrdem().filter(k=>k==='natal'||k==='anonovo') })"
CONTRASTE = """(()=>{ const cs = getComputedStyle(document.documentElement); const v = n=>cs.getPropertyValue(n).trim();
  const rgb = c=>{ const d = document.createElement('div'); d.style.color = c; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/[\\d.]+/g).map(Number); d.remove(); return m; };
  const mis = (f, g)=>{ const a = f[3] == null ? 1 : f[3]; return [0,1,2].map(i=>f[i]*a + g[i]*(1-a)); };
  const L = c=>{ const f = x=>{ x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); }; return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2]); };
  const cr = (a, b)=>{ const x = L(a), y = L(b); return Math.round((Math.max(x,y)+.05)/(Math.min(x,y)+.05)*10)/10; };
  const bg = rgb(v('--bg')); const card = mis(rgb(v('--surface')), bg);
  return { texto: cr(rgb(v('--text')), card), dim: cr(rgb(v('--text-dim')), card), mute: cr(rgb(v('--text-mute')), card), botao: cr(rgb(v('--on-primary')), rgb(v('--primary'))),
    prim: cr(rgb(v('--primary')), card), erro: cr(rgb(v('--danger')), card), ok: cr(rgb(v('--accent')), card) }; })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        print('1. Datas das temporadas (Brasília)')
        ctx, pg, err = await abre(b, 'an1', brt(2026,12,10,10))
        casos = [((2026,10,31,23), None), ((2026,11,1,0,5), 'natal'), ((2026,12,24,12), 'natal'), ((2026,12,26,23,50), 'natal'), ((2026,12,27,0,10), 'anonovo'),
                 ((2026,12,31,23,59), 'anonovo'), ((2027,1,1,10), 'anonovo'), ((2027,1,2,23,50), 'anonovo'), ((2027,1,3,0,10), None)]
        res = [(c, await pg.evaluate("(t)=>temporadaAtual(new Date(t))", brt(*c))) for c, _ in casos]
        confere('Natal 1º/11–26/12; Ano Novo 27/12–2/1; nada de 3/1 a 31/10', all(r == e for (c, r), (_, e) in zip(res, casos)), res)
        r = await pg.evaluate("[anoDaVirada(new Date(%d)), anoDaVirada(new Date(%d)), anoDaVirada(new Date(%d))]" % (brt(2026,12,27,10), brt(2026,12,31,23), brt(2027,1,2,10)))
        confere('ano da mensagem: 27–31/12/2026 → 2027; 2/1/2027 → 2027', r == [2027, 2027, 2027], r)
        await ctx.close()

        print('2. Quem nunca escolheu: Natal → Ano Novo → padrão, sem gravar nada')
        ctx, pg, err = await abre(b, 'an2', brt(2026,12,20,10))
        seq = []
        for q in (brt(2026,12,26,21), brt(2026,12,27,8), brt(2027,1,2,20), brt(2027,1,3,8), brt(2027,11,1,8)):
            await vai_para(pg, q); seq.append(await pg.evaluate(ESTADO))
        esperado = [('natal',['natal']), ('anonovo',['anonovo']), ('anonovo',['anonovo']), ('zepp',[]), ('natal',['natal'])]
        confere('26/12 Natal · 27/12 Ano Novo · 2/1 Ano Novo · 3/1 Brasa · 1º/11 Natal; só o tema da temporada aparece na lista; conta sem escolha',
                [(x['dt'], x['lista']) for x in seq] == esperado and all(x['conta'] is None for x in seq), seq)
        await ctx.close()

        print('3. Escolhas manuais')
        ctx, pg, err = await abre(b, 'an3', brt(2026,12,20,10))
        await pg.evaluate("setTheme('areia'); setTheme('natal')"); await pg.clock.run_for(200)
        await vai_para(pg, brt(2026,12,28,9)); r1 = await pg.evaluate(ESTADO)
        await vai_para(pg, brt(2027,1,3,9)); r2 = await pg.evaluate(ESTADO)
        await vai_para(pg, brt(2027,11,2,9)); r3 = await pg.evaluate(ESTADO)
        confere('escolheu Natal: em 27/12 passa ao Ano Novo; em 3/1 volta ao tema de antes (Areia); em novembro, Natal de novo — escolha mantida',
                r1['dt'] == 'anonovo' and r2['dt'] == 'areia' and r3['dt'] == 'natal' and r1['conta'] == r2['conta'] == r3['conta'] == 'natal', (r1, r2, r3))
        await ctx.close()
        ctx, pg, err = await abre(b, 'an4', brt(2026,12,28,10))
        await pg.evaluate("setTheme('ardosia')"); await pg.clock.run_for(200)
        await vai_para(pg, brt(2026,12,31,22)); r1 = await pg.evaluate(ESTADO)
        await vai_para(pg, brt(2027,11,5,9)); r2 = await pg.evaluate(ESTADO)
        confere('escolheu Ardósia no Ano Novo: continua Ardósia na virada e na temporada seguinte', r1['dt'] == r2['dt'] == 'ardosia' and r2['conta'] == 'ardosia', (r1, r2))
        r = await pg.evaluate("(()=>{ setTheme('anonovo'); return document.documentElement.getAttribute('data-theme'); })()")
        confere('fora da temporada não dá para escolher o Ano Novo', r == 'ardosia', r)
        await vai_para(pg, brt(2026,12,29,9))
        r = await pg.evaluate("(()=>{ setTheme('anonovo'); return " + ESTADO + "; })()")
        confere('na temporada, dá para escolher o Ano Novo (fica salvo como escolha)', r['dt'] == 'anonovo' and r['conta'] == 'anonovo', r)
        r = await pg.evaluate("(()=>{ window.mtPremium = ()=>false; return temaLiberado('anonovo'); })()")
        confere('Ano Novo é gratuito (Básico)', r is True, r)
        await ctx.close()

        print('4. Tela inicial no tema Ano Novo: fogos e "Feliz Ano Novo 2027", sem encostar no texto')
        for w in (360, 412):
            ctx, pg, err = await abre(b, 'an5%d' % w, brt(2026,12,29,21), w=w)
            await pg.evaluate("window.mtPremium = ()=>false; goTab('home'); window.scrollTo(0,0); mtAnimacoesConfere()"); await pg.clock.run_for(400)
            r = await pg.evaluate("""(()=>{ const d = document.getElementById('app-deco'); const q = s=>[...d.querySelectorAll(s)];
              const cx = el=>{ const r = el.getBoundingClientRect(); return { l:r.left, t:r.top, r:r.right, b:r.bottom }; };
              const cruza = (a, c)=>a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
              const des = [...q('.c-fogo'), ...q('.an-msg')].map(cx);
              const txt = [...document.querySelectorAll('#home-greet-row *, #home-brand-row .brand-name, #home-avatar')].filter(e=>e.offsetWidth && [...e.childNodes].some(n=>n.nodeType===3 && n.textContent.trim()) || e.id==='home-avatar')
                .map(e=>{ const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()]; return rs.length ? rs.map(x=>({ l:x.left, t:x.top, r:x.right, b:x.bottom })) : [cx(e)]; }).flat();
              const cards = [...document.querySelectorAll('#scr-home .card')].filter(e=>e.offsetHeight).map(cx);
              return { fogos: q('.c-fogo').length, msg: (d.querySelector('.an-msg')||{}).textContent || '', cena: d.querySelector('svg').getAttribute('data-cena'),
                choque: des.some(a=>txt.some(c=>cruza(a, c))), sobreCard: des.some(a=>cards.some(c=>cruza(a, c) && a.b - c.t > 6)), dentro: des.every(a=>a.r <= innerWidth + 1),
                anim: getComputedStyle(d.querySelector('.c-fogo')).animationName, classes: [...document.documentElement.classList].filter(c=>c.startsWith('mt-anim')).sort() }; })()""")
            confere(f'{w}px: 3 fogos + "FELIZ ANO NOVO 2027", sem cruzar texto/foto/cartões, dentro da tela', r['fogos'] == 3 and r['msg'] == 'FELIZ ANO NOVO2027' and not r['choque'] and not r['sobreCard'] and r['dentro'], r)
            confere(f'{w}px: no Básico, dentro do tema Ano Novo, os fogos estouram (animação de temporada)', r['anim'] == 'anFogo' and 'mt-anim-anonovo' in r['classes'], r)
            await pg.evaluate("goTab('perf')"); await pg.clock.run_for(300)
            r = await pg.evaluate("(()=>{ const o = document.getElementById('anonovo-orn'); return { tem: !!o && getComputedStyle(o).display !== 'none', n: o ? o.querySelectorAll('.an-b').length : 0, anim: o ? getComputedStyle(o.querySelector('.an-b')).animationName : '', natal: !!document.getElementById('natal-orn') }; })()")
            confere(f'{w}px: outras abas com a faixa de brilhos (cintilando), sem o fio de Natal', r['tem'] and 4 <= r['n'] <= 12 and r['anim'] == 'anBrilho' and not r['natal'], r)
            if w == 360:
                await pg.evaluate("goTab('home'); window.scrollTo(0,0)"); await asyncio.sleep(0.5); await pg.screenshot(path='/tmp/rc16-inicio.png', clip={'x':0,'y':0,'width':360,'height':220})
            confere(f'{w}px: sem erros', not err, err[:2])
            await ctx.close()

        print('5. 31/12 e 1º/1 nos outros temas')
        ctx, pg, err = await abre(b, 'an6', brt(2026,12,31,20))
        await pg.evaluate("setTheme('ardosia'); window.mtPremium = ()=>false; goTab('home'); mtAnimacoesConfere()"); await pg.clock.run_for(400)
        r = await pg.evaluate("(()=>{ const d = document.getElementById('app-deco'); return { cena: d.querySelector('svg').getAttribute('data-cena'), msg: (d.querySelector('.an-msg')||{}).textContent || '', anim: getComputedStyle(d.querySelector('.c-fogo')).animationName, orn: !!document.getElementById('anonovo-orn') }; })()")
        confere('Ardósia em 31/12, Básico: fogos e mensagem do ano (parados), sem a faixa de brilhos do tema', r['cena'].startswith('data-anonovo') and r['msg'] == 'FELIZ ANO NOVO2027' and r['anim'] == 'none' and not r['orn'], r)
        await pg.evaluate("window.mtPremium = ()=>true; mtAnimacoesConfere()"); await pg.clock.run_for(100)
        r = await pg.evaluate("getComputedStyle(document.querySelector('#app-deco .c-fogo')).animationName")
        confere('Ardósia em 31/12, Premium: fogos animados', r == 'anFogo', r)
        await pg.evaluate("setTheme('areia')"); await pg.clock.run_for(200)
        c = await pg.evaluate("getComputedStyle(document.querySelector('#app-deco .an-ano')).fill")
        await pg.evaluate("setTheme('ardosia')"); await pg.clock.run_for(200)
        c2 = await pg.evaluate("getComputedStyle(document.querySelector('#app-deco .an-ano')).fill")
        confere('a mensagem usa a cor de cada tema', c != c2, (c, c2))
        await ctx.close()

        print('6. Cores, contraste e acessibilidade')
        ctx, pg, err = await abre(b, 'an7', brt(2026,12,29,10))
        await pg.evaluate("document.documentElement.setAttribute('data-theme','anonovo')")
        c = await pg.evaluate(CONTRASTE)
        confere('Ano Novo: texto ≥ 7, secundário ≥ 4,5, legenda ≥ 3,5, botão ≥ 4,5, cores de estado ≥ 3', c['texto'] >= 7 and c['dim'] >= 4.5 and c['mute'] >= 3.5 and c['botao'] >= 4.5 and c['prim'] >= 3 and c['erro'] >= 3 and c['ok'] >= 3, c)
        bg = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()")
        confere('fundo próprio (azul-marinho), diferente do Natal', bg == '#0a0e1c', bg)
        await pg.reload(); await pg.clock.run_for(50)
        r = await pg.evaluate("document.documentElement.getAttribute('data-theme')")
        confere('abre direto no Ano Novo (sem piscar outro tema)', r == 'anonovo', r)
        await ctx.close()
        ctx, pg, err = await abre(b, 'an8', brt(2026,12,29,21), reduced_motion='reduce')
        await pg.evaluate("goTab('home'); mtAnimacoesConfere()"); await pg.clock.run_for(300)
        r = await pg.evaluate("({ fogo: getComputedStyle(document.querySelector('#app-deco .c-fogo')).animationName, msg: !!document.querySelector('#app-deco .an-msg') })")
        confere('"Reduzir movimento": fogos e mensagem aparecem parados', r == {'fogo':'none','msg':True}, r)
        await ctx.close()
        await b.close()
    print(f'\nRC 16 (ano novo): {ok} ok, {fal} falha(s)')
asyncio.run(main())
