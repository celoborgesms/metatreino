# 2027 RC 13 (um aparelho): Perfil sem ilustração, presépio/árvore no Início sem cobrir conteúdo, animações de clima
# (Premium; Natal também no Básico), redução de movimento, pausa, e o Natal como tema padrão sem forçar escolhas.
# Firebase simulado, Chromium sem tela, relógio controlado. Uso: python3 testes/rc13-natal-animacoes.py [URL]
# Dois aparelhos e sair/entrar: testes/rc13-dois-aparelhos.py.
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

ESTADO = "({ dt: document.documentElement.getAttribute('data-theme'), ls: localStorage.getItem('metatreino_theme'), conta: (state.prefs||{}).tema || null })"
ANIM = """((sel)=>{ const e = document.querySelector(sel); return e ? getComputedStyle(e).animationName : 'sem-elemento'; })"""
CLASSES = "({ natal: document.documentElement.classList.contains('mt-anim-natal'), clima: document.documentElement.classList.contains('mt-anim-clima') })"
CLIMA = """((code, hora)=>{ weatherData = { code, at: Date.now(), temp: 24 }; const el = document.getElementById('app-deco'); delete el.dataset.k; updateDeco('home'); return el.querySelector('svg') ? el.querySelector('svg').getAttribute('data-cena') : ''; })"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()

        print('1. Perfil sem a ilustração de pessoa; avatar e pisca-pisca continuam')
        ctx, pg, err = await abre(b, 'pf1', brt(2026,12,5,20))
        res = []
        for t in ('natal','zepp','areia','ardosia','oceano'):
            r = await pg.evaluate("""(t)=>{ setTheme(t); goTab('profile'); window.scrollTo(0,0); const d = document.getElementById('app-deco');
              return { t, k: d.dataset.k || '', vazio: !d.innerHTML.trim(), av: !!document.querySelector('#pf-avatar') && document.getElementById('pf-avatar').textContent.trim().length === 1,
                fio: !!document.querySelector('#natal-orn') && getComputedStyle(document.getElementById('natal-orn')).display !== 'none' }; }""", t)
            await pg.clock.run_for(200); res.append(r)
        confere('Perfil sem desenho de fundo em 5 temas (Natal, Brasa, Areia, Ardósia, Oceano)', all(r['vazio'] for r in res), res)
        confere('avatar/inicial do perfil continua; fio de luzes aparece no Perfil só no tema Natal', all(r['av'] for r in res) and res[0]['fio'] and not any(r['fio'] for r in res[1:]), res)
        r = await pg.evaluate("(()=>{ goTab('perf'); return document.getElementById('app-deco').innerHTML.length > 50; })()")
        confere('as outras telas mantêm o desenho (Progresso)', r)
        await pg.evaluate("setTheme('natal'); goTab('profile'); mtImagemPerfil(); _ipModo('avatar'); _ipAvatar('p03'); _ipSalva()"); await pg.clock.run_for(300)
        r = await pg.evaluate("({ svg: !!document.querySelector('#pf-avatar svg.mt-av'), deco: document.getElementById('app-deco').innerHTML.trim() })")
        confere('avatar escolhido aparece no Perfil sem a ilustração por trás', r['svg'] and r['deco'] == '', r)
        await ctx.close()

        print('2. Início no tema Natal: presépio e árvore, sem cobrir texto, botões ou foto')
        for w in (360, 412):
            for hora in (20, 11):
                ctx, pg, err = await abre(b, 'pr%d%d' % (w, hora), brt(2026,12,5,hora), w=w)
                await pg.evaluate("setTheme('natal'); goTab('home'); window.scrollTo(0,0)"); await pg.clock.run_for(500)
                r = await pg.evaluate("""(()=>{ const d = document.getElementById('app-deco'); const q = s=>d.querySelector(s);
                  const caixa = el=>{ const r = el.getBoundingClientRect(); return { l:r.left, t:r.top, r:r.right, b:r.bottom }; };
                  const cruza = (a, c)=>a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
                  const desenhos = ['.nat-presepio','.c-arvore-g','.nat-estrela'].map(s=>q(s)).filter(Boolean).map(caixa);
                  const conteudo = [...document.querySelectorAll('#home-greet-row h1, #home-greet-row h2, #home-greet-row p, #home-greet-row .greet, #home-greet-row [class*=sub], #home-brand-row .brand-name, #home-avatar')]
                    .filter(e=>e.offsetWidth && e.textContent !== undefined).map(e=>{ const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()];
                      return rs.length ? rs.map(x=>({ l:x.left, t:x.top, r:x.right, b:x.bottom })) : [caixa(e)]; }).flat();
                  const choques = []; desenhos.forEach((a, i)=>conteudo.forEach(c=>{ if(cruza(a, c)) choques.push(i); }));
                  const cards = [...document.querySelectorAll('#scr-home .card')].filter(e=>e.offsetHeight).map(caixa);
                  const sobreCard = desenhos.some(a=>cards.some(c=>cruza(a, c) && a.b - c.t > 6));
                  return { presepio: !!q('.nat-presepio'), arvore: !!q('.c-arvore-g'), estrela: !!q('.nat-estrela'), choques, sobreCard, n: conteudo.length,
                    toque: getComputedStyle(d).pointerEvents, dentro: desenhos.every(a=>a.r <= innerWidth + 1) }; })()""")
                confere(f'{w}px {hora}h: presépio, árvore e estrela no Início, sem cruzar texto nem foto, sem entrar nos cartões, sem bloquear toques',
                        r['presepio'] and r['arvore'] and r['estrela'] and not r['choques'] and not r['sobreCard'] and r['toque'] == 'none' and r['dentro'] and r['n'] >= 2, r)
                if w == 360: await asyncio.sleep(0.4); await pg.screenshot(path=f'/tmp/rc13-inicio-{hora}h.png', clip={'x':0,'y':0,'width':360,'height':230})
                est = await pg.evaluate("getComputedStyle(document.querySelector('#app-deco .nat-estrela')).fill")
                confere(f'{w}px {hora}h: estrela de Belém amarela', est == 'rgb(245, 205, 79)', est)
                confere(f'{w}px {hora}h: sem erros', not err, err[:2])
                await ctx.close()
        ctx, pg, err = await abre(b, 'pr25', brt(2026,12,25,11))
        await pg.evaluate("setTheme('ardosia'); goTab('home')"); await pg.clock.run_for(400)
        r = await pg.evaluate("({ cena: document.querySelector('#app-deco svg').getAttribute('data-cena'), presepio: !!document.querySelector('#app-deco .nat-presepio'), belem: !!document.querySelector('#app-deco .nat-estrela'), orn: !!document.getElementById('natal-orn') })")
        confere('24/25 em outro tema (Ardósia): presépio e estrela de Belém, sem o fio de luzes (enfeite só do tema Natal)', r == {'cena':'data-natal','presepio':True,'belem':True,'orn':False}, r)
        await pg.evaluate("setTheme('natal'); goTab('home')"); await pg.clock.run_for(400)
        r = await pg.evaluate("({ cena: document.querySelector('#app-deco svg').getAttribute('data-cena'), presepio: document.querySelectorAll('#app-deco .nat-presepio').length, est: getComputedStyle(document.querySelector('#app-deco .nat-estrela')).fill })")
        confere('25/12 no tema Natal: presépio uma vez só e estrela amarela', r['cena'] == 'data-natal' and r['presepio'] == 1 and r['est'] == 'rgb(245, 205, 79)', r)
        await ctx.close()
        ctx, pg, err = await abre(b, 'pr20', brt(2026,12,20,11))
        await pg.evaluate("setTheme('ardosia'); goTab('home')"); await pg.clock.run_for(400)
        r = await pg.evaluate("({ presepio: !!document.querySelector('#app-deco .nat-presepio'), belem: !!document.querySelector('#app-deco .nat-estrela') })")
        confere('20/12 em outro tema (Ardósia): sem presépio e sem estrela de Belém (fora da véspera e do Natal)', r == {'presepio':False,'belem':False}, r)
        await ctx.close()

        print('3. Animações: Natal para todos; demais temas só no Premium')
        ctx, pg, err = await abre(b, 'an1', brt(2026,12,5,11))
        casos = []
        for prem in (False, True):
            for t in ('natal','ardosia','areia'):
                await pg.evaluate("([p, t])=>{ window.mtPremium = ()=>p; setTheme(t); goTab('home'); mtAnimacoesConfere(); }", [prem, t]); await pg.clock.run_for(200)
                c = await pg.evaluate(CLASSES); sol = await pg.evaluate(ANIM, '#app-deco .c-gira')
                casos.append((prem, t, c, sol))
        esperado = {(False,'natal'):(True,True), (False,'ardosia'):(False,False), (False,'areia'):(False,False), (True,'natal'):(True,True), (True,'ardosia'):(False,True), (True,'areia'):(False,True)}
        ruins = [(p_, t_, c_, s_) for p_, t_, c_, s_ in casos if (c_['natal'], c_['clima']) != esperado[(p_, t_)] or ((s_ == 'clGira') != esperado[(p_, t_)][1] and s_ != 'sem-elemento')]
        confere('Básico+Natal anima; Básico+Ardósia/Areia parado; Premium anima em todos', not ruins, ruins or casos)
        await pg.evaluate("window.mtPremium = ()=>true; setTheme('ardosia'); goTab('home'); mtAnimacoesConfere()")
        cl = {}
        for nome, code, sel, anim in (('sol', 0, '.c-gira', 'clGira'), ('nuvens', 3, '.c-nuvem', 'clNuvem'), ('chuva', 63, '.c-chuva', 'clChuva'), ('tempestade', 95, '.c-relampago', 'clRaio'), ('neve', 73, '.c-floco', 'clFloco'), ('névoa', 45, '.c-nevoa', 'clNevoa')):
            cena = await pg.evaluate(CLIMA, code); a = await pg.evaluate(ANIM, '#app-deco ' + sel); cl[nome] = (cena, a == anim, a)
        confere('Premium: sol gira devagar, nuvens andam, chuva cai, relâmpago discreto, neve, névoa — conforme o clima real da cena', all(v[1] for v in cl.values()), cl)
        await pg.clock.set_system_time(brt(2026,12,5,21) / 1000); await pg.clock.run_for(500)
        cena = await pg.evaluate(CLIMA, 0); a = await pg.evaluate(ANIM, '#app-deco .c-estrela')
        confere('noite de céu limpo: estrelas com brilho suave', cena.startswith('noite') and a == 'clEstrela', (cena, a))
        n = await pg.evaluate("document.getAnimations().filter(a=>a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#app-deco,#natal-orn')).length")
        confere(f'poucos elementos animados na cena ({n}, sem criar elementos novos)', 0 < n <= 30, n)
        # adaptação às paletas: as cores vêm do tema (mesmo desenho, cor do tema)
        cores = {}
        for t in ('ardosia','areia','natal','oceano'):
            cores[t] = await pg.evaluate("(t)=>{ setTheme(t); goTab('home'); const e = document.querySelector('#app-deco .c-estrela'); return e ? getComputedStyle(e).fill : ''; }", t)
        confere('as estrelas usam a cor de cada tema (paletas diferentes)', len(set(cores.values())) >= 3, cores)
        # pausa: segundo plano e cena fora da tela
        await pg.evaluate("setTheme('ardosia'); goTab('home'); window.scrollTo(0,0)")
        r = await pg.evaluate("""(()=>{ Object.defineProperty(document, 'hidden', { get:()=>true, configurable:true }); document.dispatchEvent(new Event('visibilitychange'));
          const e = document.querySelector('#app-deco .c-estrela'); const r = { classe: document.documentElement.classList.contains('mt-anim-pausa'), estado: getComputedStyle(e).animationPlayState };
          delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); r.volta = getComputedStyle(e).animationPlayState; return r; })()""")
        confere('app em segundo plano: animações pausadas; ao voltar, continuam', r == {'classe':True,'estado':'paused','volta':'running'}, r)
        await pg.evaluate("document.body.style.minHeight = '3000px'; window.scrollTo(0, 1800)"); await asyncio.sleep(0.5); await pg.clock.run_for(100)
        r = await pg.evaluate("document.documentElement.classList.contains('mt-anim-pausa')")
        await pg.evaluate("window.scrollTo(0,0)"); await asyncio.sleep(0.5); await pg.clock.run_for(100)
        r2 = await pg.evaluate("document.documentElement.classList.contains('mt-anim-pausa')")
        confere('cena fora da tela (rolou para baixo): pausa; voltou ao topo: anima', r is True and r2 is False, (r, r2))
        r = await pg.evaluate("(()=>{ localStorage.setItem('metatreino_deco','0'); updateDeco('home'); mtAnimacoesConfere(); const c = " + CLASSES + "; localStorage.setItem('metatreino_deco','1'); updateDeco('home'); mtAnimacoesConfere(); return c; })()")
        confere('"Fundo decorativo" desligado: nada anima', r == {'natal':False,'clima':False}, r)
        confere('sem erros', not err, err[:2])
        await ctx.close()
        ctx, pg, err = await abre(b, 'an2', brt(2026,12,5,20), reduced_motion='reduce')
        await pg.evaluate("window.mtPremium = ()=>true; setTheme('natal'); goTab('home'); mtAnimacoesConfere()"); await pg.clock.run_for(300)
        r = await pg.evaluate("({ c: " + CLASSES + ", est: getComputedStyle(document.querySelector('#app-deco .nat-estrela')).animationName, presepio: !!document.querySelector('#app-deco .nat-presepio') })")
        confere('"Reduzir movimento": decoração aparece parada (presépio visível, nenhuma animação)', r['c'] == {'natal':False,'clima':False} and r['est'] == 'none' and r['presepio'], r)
        await ctx.close()

        print('4. Natal como tema padrão (sem forçar)')
        ctx, pg, err = await abre(b, 'tp1', brt(2026,11,20,10))
        r = await pg.evaluate(ESTADO)
        confere('conta que nunca escolheu tema, na temporada: entra no Natal, sem aviso, sem gravar escolha na conta', r == {'dt':'natal','ls':None,'conta':None} and not await pg.evaluate("document.querySelector('#modal-back.on') !== null"), r)
        await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        confere('reabrindo: continua no Natal (padrão)', (await pg.evaluate(ESTADO))['dt'] == 'natal')
        await pg.evaluate("setTheme('ardosia')"); await pg.clock.run_for(300)
        await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO)
        confere('escolheu Ardósia: salvo na conta e continua em Ardósia ao abrir de novo (não volta para o Natal)', r == {'dt':'ardosia','ls':'ardosia','conta':'ardosia'}, r)
        await pg.clock.set_system_time(brt(2027,1,3,9) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        confere('depois das temporadas (3/1): quem escolheu Ardósia continua em Ardósia', (await pg.evaluate(ESTADO))['dt'] == 'ardosia')
        await pg.clock.set_system_time(brt(2027,11,1,9) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO)
        confere('temporada seguinte: a escolha manual (Ardósia) NÃO é sobrescrita pelo Natal', r['dt'] == 'ardosia' and r['conta'] == 'ardosia', r)
        await ctx.close()

        ctx, pg, err = await abre(b, 'tp2', brt(2026,12,10,10))
        await pg.clock.set_system_time(brt(2026,12,26,22) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        confere('26/12 (último dia do Natal): padrão ainda é o Natal', (await pg.evaluate(ESTADO))['dt'] == 'natal')
        await pg.clock.set_system_time(brt(2027,1,1,22) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        confere('RC 16: 1º/1: padrão é o Ano Novo (sem gravar escolha)', (await pg.evaluate(ESTADO)) == {'dt':'anonovo','ls':None,'conta':None}, await pg.evaluate(ESTADO))
        await pg.clock.set_system_time(brt(2027,1,3,9) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO + " && Object.assign(" + ESTADO + ", { lista: _tcOrdem().includes('natal') })")
        confere('3/1: sem escolha manual → tema padrão normal (Brasa), Natal fora da lista, nada gravado na conta', r['dt'] == 'zepp' and r['conta'] is None and not r['lista'], r)
        await pg.clock.set_system_time(brt(2027,11,1,9) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO)
        confere('1º/11 do ano seguinte: quem nunca escolheu recebe o Natal de novo', r['dt'] == 'natal' and r['conta'] is None, r)
        await ctx.close()

        ctx, pg, err = await abre(b, 'tp3', brt(2026,12,10,10))
        await pg.evaluate("setTheme('areia'); setTheme('natal')"); await pg.clock.run_for(200)
        await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO)
        confere('escolheu o Natal manualmente: salvo como escolha (conta = natal) e mantido', r == {'dt':'natal','ls':'natal','conta':'natal'}, r)
        await pg.clock.set_system_time(brt(2027,1,3,9) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO)
        confere('depois da temporada: volta ao último tema válido escolhido (Areia), sem apagar a escolha', r['dt'] == 'areia' and r['conta'] == 'natal', r)
        await pg.clock.set_system_time(brt(2027,11,2,9) / 1000); await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        confere('temporada seguinte: o Natal escolhido volta', (await pg.evaluate(ESTADO))['dt'] == 'natal')
        await ctx.close()

        ctx, pg, err = await abre(b, 'tp4', brt(2026,12,10,10))
        await pg.evaluate("state.prefs = state.prefs || {}; delete state.prefs.tema; saveData(); localStorage.setItem('metatreino_theme','oceano'); localStorage.setItem('metatreino_theme_uid', uidDados())")
        await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
        r = await pg.evaluate(ESTADO)
        confere('conta antiga com tema escolhido só no aparelho (Oceano): respeitado, não vira Natal', r['dt'] == 'oceano', r)
        await ctx.close()

        ctx, pg, err = await abre(b, 'tp5', brt(2026,12,10,10))
        await pg.evaluate("setTheme('ardosia')"); await pg.clock.run_for(200)
        await pg.evaluate("doLogout()"); await pg.clock.run_for(1500)
        r = await pg.evaluate("({ dt: document.documentElement.getAttribute('data-theme'), fora: localStorage.getItem('metatreino_tema_fora_natal') })")
        confere('sair da conta na temporada: a tela de entrada fica no tema padrão (Natal), sem tema pessoal guardado', r['dt'] == 'natal' and r['fora'] is None, r)
        confere('sem erros', not err, err[:2])
        await ctx.close()
        await b.close()
    print(f'\nRC 13 (natal, animações, tema padrão): {ok} ok, {fal} falha(s)')
asyncio.run(main())
