# 2027 RC 12 — Etapa 1: temas Ardósia (permanente) e Natal (temporada 1º/11 a 1º/1, data de Brasília).
# Firebase simulado, Chromium sem tela, relógio controlado. Uso: python3 testes/rc12-temas.py [URL]
import asyncio, sys, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc4.py'), encoding='utf-8').read()
_ns = {'__name__': 'rc4_aux'}; argv0 = sys.argv[:]; sys.argv = sys.argv[:2]; exec(compile(_src[:_src.index('async def vai(')], 'rc4.py', 'exec'), _ns); sys.argv = argv0
from playwright.async_api import async_playwright
from datetime import datetime, timezone, timedelta
ts, PLANOS, SERIES, SALVA, pagina = _ns['ts'], _ns['PLANOS'], _ns['SERIES'], _ns['SALVA'], _ns['pagina']
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
BRT = timezone(timedelta(hours=-3))
def brt(y, m, d, h, mi=0): return datetime(y, m, d, h, mi, tzinfo=BRT).timestamp()

CONTRASTE = """(()=>{ const cs = getComputedStyle(document.documentElement); const v = n=>cs.getPropertyValue(n).trim();
  const rgb = c=>{ const d = document.createElement('div'); d.style.color = c; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/[\\d.]+/g).map(Number); d.remove(); return m; };
  const mistura = (fg, bg)=>{ const a = fg[3] == null ? 1 : fg[3]; return [0,1,2].map(i=>fg[i]*a + bg[i]*(1-a)); };
  const L = c=>{ const f = x=>{ x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); }; return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2]); };
  const cr = (a, b)=>{ const x = L(a), y = L(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const bg = rgb(v('--bg')); const card = mistura(rgb(v('--surface')), bg); const card2 = mistura(rgb(v('--surface-2')), bg);
  const r = n=>Math.round(n*10)/10;
  return { texto_bg: r(cr(rgb(v('--text')), bg)), texto_card: r(cr(rgb(v('--text')), card)), dim_card: r(cr(rgb(v('--text-dim')), card)), mute_card: r(cr(rgb(v('--text-mute')), card)),
    mute_bg: r(cr(rgb(v('--text-mute')), bg)), botao: r(cr(rgb(v('--on-primary')), rgb(v('--primary')))), primaria_card: r(cr(rgb(v('--primary')), card)),
    erro_card: r(cr(rgb(v('--danger')), card)), sucesso_card: r(cr(rgb(v('--accent')), card)), dim_card2: r(cr(rgb(v('--text-dim')), card2)) }; })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        print('1. Temporada do Natal (data de Brasília)')
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Manaus')
        pg, err = await pagina(ctx, 'tm1', tempo=brt(2026,10,31,23,30)*1000)
        casos = [((2026,10,31,23,30), False, '31/10 23:30'), ((2026,11,1,0,5), True, '1º/11 00:05'), ((2026,12,25,12), True, '25/12'),
                 ((2026,12,26,23,50), True, '26/12 23:50'), ((2026,12,27,0,10), False, '27/12 00:10 (Ano Novo)'), ((2027,6,15,12), False, 'junho'),
                 ((2027,11,1,9), True, '1º/11 do ano seguinte')]
        res = []
        for tup, esperado, nome in casos:
            r = await pg.evaluate("(t)=>({ t: natalTemporada(new Date(t)) })", brt(*tup)*1000)
            res.append((nome, r['t'], esperado))
        confere('RC 16: 1º/11 aparece, 26/12 inclusive disponível, 27/12 sai (vira Ano Novo), volta em 1º/11 do ano seguinte', all(a == c for _, a, c in res), res)
        r = await pg.evaluate("natalTemporada(new Date(Date.UTC(2026,11,27,2,30)))")   # 26/12 23:30 em Brasília = 27/12 02:30 UTC
        confere('usa a data de Brasília (27/12 02:30 UTC ainda é 26/12 23:30 no Brasil → Natal)', r is True, r)
        await ctx.close()

        print('2. Escolha, fim da temporada e volta (preferência preservada)')
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Manaus')
        pg, err = await pagina(ctx, 'tm2', tempo=brt(2026,12,20,10)*1000)
        await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8))
        await pg.evaluate("setTheme('areia'); setTheme('natal')")
        r = await pg.evaluate("({ dt: document.documentElement.getAttribute('data-theme'), ls: localStorage.getItem('metatreino_theme'), conta: state.prefs.tema, antes: state.prefs.temaForaNatal, natal: _tcOrdem().includes('natal') })")
        confere('em dezembro: Natal aparece, aplica, fica salvo no aparelho e na conta (e guarda o tema de antes)', r == {'dt':'natal','ls':'natal','conta':'natal','antes':'areia','natal':True}, r)
        await pg.clock.set_system_time(brt(2027,1,3,9))
        await pg.reload(); await pg.clock.run_for(2500)
        r = await pg.evaluate("({ dt: document.documentElement.getAttribute('data-theme'), ls: localStorage.getItem('metatreino_theme'), conta: (state.prefs||{}).tema, natal: _tcOrdem().includes('natal'), atual: currentTheme() })")
        confere('3/1 (depois das temporadas) ao abrir: usa o tema de antes (Areia) sem apagar a escolha "natal"; Natal some da lista', r['dt'] == 'areia' and r['ls'] == 'natal' and r['conta'] == 'natal' and not r['natal'] and r['atual'] == 'areia', r)
        t = await pg.evaluate("setTheme('natal'); document.documentElement.getAttribute('data-theme')")
        confere('fora da temporada não dá para escolher o Natal (avisa a data de volta)', t == 'areia')
        await pg.clock.set_system_time(brt(2027,11,1,8))
        await pg.reload(); await pg.clock.run_for(2500)
        r = await pg.evaluate("({ dt: document.documentElement.getAttribute('data-theme'), natal: _tcOrdem().includes('natal') })")
        confere('1º/11 do ano seguinte: o Natal volta sozinho para quem tinha escolhido', r == {'dt':'natal','natal':True}, r)
        confere('sem erros de página', not err, err[:2])
        await ctx.close()

        print('3. Gratuito para Básico, regras do Premium intactas, temas antigos iguais')
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Manaus')
        pg, err = await pagina(ctx, 'tm3', tempo=brt(2026,11,28,10)*1000)
        await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8))
        r = await pg.evaluate("""(()=>{ window.__mtPlanoPronto = true; const orig = window.mtPremium; window.mtPremium = ()=>false;
          const o = { natal: temaLiberado('natal'), ardosia: temaLiberado('ardosia'), ametista: temaLiberado('ametista'), oceano: temaLiberado('oceano'), brasa: temaLiberado('zepp'), areia: temaLiberado('areia') };
          applyTheme('ametista'); o.aplicadoAmetista = document.documentElement.getAttribute('data-theme'); window.mtPremium = orig; return o; })()""")
        confere('Básico: Natal e Ardósia liberados; Ametista/Oceano continuam Premium (Ametista vira Brasa)', r == {'natal':True,'ardosia':True,'ametista':False,'oceano':False,'brasa':True,'areia':True,'aplicadoAmetista':'zepp'}, r)
        antigos = {'zepp':'#000000','aurora':'#070a1a','classico':'#050914','oceano':'#04111b','claro':'#f5f6fb','amoled':'#000000','rubi':'#0f0d0f','areia':'#f6f1e8','ametista':'#100b17','coral':'#fff8f4'}
        difs = []
        for k, cor in antigos.items():
            v = await pg.evaluate("(k)=>{ document.documentElement.setAttribute('data-theme', k); return getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase(); }", k)
            if v != cor: difs.append((k, v, cor))
        confere('os 10 temas antigos continuam com as mesmas cores de fundo', not difs, difs)

        print('4. Contraste (WCAG) dos dois temas novos')
        for k in ('ardosia', 'natal'):
            await pg.evaluate("(k)=>{ document.documentElement.setAttribute('data-theme', k); }", k)
            c = await pg.evaluate(CONTRASTE)
            bons = c['texto_bg'] >= 7 and c['texto_card'] >= 7 and c['dim_card'] >= 4.5 and c['mute_bg'] >= 4.5 and c['mute_card'] >= 3.5 and c['botao'] >= 4.5 and c['primaria_card'] >= 3 and c['erro_card'] >= 3 and c['sucesso_card'] >= 3
            confere(f'{k}: texto ≥ 7, secundário ≥ 4,5, legenda ≥ 3,5 no cartão, botão ≥ 4,5, cores de estado ≥ 3', bons, c)
        await ctx.close()

        print('5. Telas principais e enfeites')
        for k in ('ardosia', 'natal'):
            for w in (360, 412):
                ctx = await b.new_context(viewport={'width':w,'height':844}, locale='pt-BR', timezone_id='America/Manaus', has_touch=True, is_mobile=True)
                pg, err = await pagina(ctx, f'{k}{w}', tempo=brt(2026,11,28,20)*1000)
                P = await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8))
                await pg.evaluate(SERIES + "('%s',[20,25],[0,1])" % P['lift'][0][0]); await pg.evaluate(SALVA + "('%s', 6)" % P['lift'][0][0])
                await pg.evaluate("(k)=>{ setTheme(k); try{ closeModal(); }catch(e){} }", k); await pg.clock.run_for(7000)
                await pg.evaluate("document.querySelectorAll('.toast,#toast').forEach(t=>t.remove()); [...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Agora não').forEach(x=>x.click())"); await pg.clock.run_for(800)
                for aba in ('home','sessions','challenges','perf','profile'):
                    await pg.evaluate("(a)=>{ goTab(a); window.scrollTo(0,0); }", aba); await pg.clock.run_for(1500)
                    if w == 360: await asyncio.sleep(0.9); await pg.screenshot(path=f'/tmp/rc12-{k}-{aba}.png')
                    r = await pg.evaluate("""(()=>({ dt: document.documentElement.getAttribute('data-theme'), larg: document.documentElement.scrollWidth <= innerWidth + 1,
                      orn: !!document.getElementById('natal-orn') && getComputedStyle(document.getElementById('natal-orn')).display !== 'none' }))()""")
                    if r['dt'] != k or not r['larg']: confere(f'{k} {w}px {aba}', False, r)
                    if k == 'natal' and aba != 'home' and not r['orn']: confere(f'natal: fio de luzes em {aba}', False, r)
                    if k == 'ardosia' and r['orn']: confere('ardósia sem enfeite de Natal', False, r)
                await pg.evaluate("goTab('home')"); await pg.clock.run_for(300)
                cena = await pg.evaluate("(document.querySelector('#app-deco svg')||{getAttribute:()=>''}).getAttribute('data-cena') || ''")
                if k == 'natal' and w == 360:
                    r = await pg.evaluate("""(()=>{ const l = document.querySelector('#natal-orn .nl'); const e = document.querySelector('#app-deco .nat-estrela');
                      return { luz: l ? getComputedStyle(l).animationName : '', estrela: e ? getComputedStyle(e).animationName : '', n: document.querySelectorAll('#natal-orn .nl').length }; })()""")
                    confere('natal: pisca-pisca nas luzes e estrela brilhando (poucas luzes: leve)', r['luz'] == 'natPisca' and r['estrela'] == 'natBrilho' and 4 <= r['n'] <= 16, r)
                    await pg.emulate_media(reduced_motion='reduce')
                    r = await pg.evaluate("getComputedStyle(document.querySelector('#natal-orn .nl')).animationName")
                    confere('natal: com "reduzir movimento" no celular, nada pisca', r == 'none', r)
                    await pg.emulate_media(reduced_motion='no-preference')
                if k == 'natal': confere(f'natal {w}px: cena do Início com pinheiro e estrela; fio de luzes nas outras abas; sem rolagem lateral', cena.endswith('-natal'), cena)
                else: confere(f'ardósia {w}px: aplicado em Início, Treinos, Desafios, Progresso e Perfil, sem enfeite e sem rolagem lateral', not cena.endswith('-natal'), cena)
                await pg.evaluate("openWeekSummary ? openWeekSummary() : null"); await pg.clock.run_for(300)
                if w == 360: await pg.screenshot(path=f'/tmp/rc12-{k}-modal.png')
                await pg.evaluate("closeModal()")
                await pg.evaluate("localStorage.setItem('metatreino_deco','0'); goTab('perf')"); await pg.clock.run_for(300)
                if k == 'natal':
                    r = await pg.evaluate("(()=>{ mtNatalEnfeites(); return !!document.getElementById('natal-orn'); })()")
                    confere(f'natal {w}px: "Fundo decorativo" desligado tira os enfeites', r is False, r)
                confere(f'{k} {w}px: sem erros de página', not err, err[:2])
                await ctx.close()
        await b.close()
    print(f'\nRC 12 (temas): {ok} ok, {fal} falha(s)')
asyncio.run(main())
