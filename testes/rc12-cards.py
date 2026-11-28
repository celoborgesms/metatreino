# 2027 RC 12 — Etapa 2: barra do modo de edição dos cards (fundo sólido, sem cobrir os blocos, ✕ visível,
# botões em área própria). Testa com 1, 2 e 3 blocos sobrando, em 360 e 412 px, e nos 12 temas.
# Firebase simulado, Chromium sem tela, toque de Android simulado (CDP). Uso: python3 testes/rc12-cards.py [URL]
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

async def toque(cdp, pg, x, y, ms, mover=None):
    await cdp.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[{'x':x, 'y':y}]})
    if mover:
        for dx, dy, espera in mover:
            await pg.clock.run_for(espera)
            await cdp.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[{'x':x+dx, 'y':y+dy}]})
    await pg.clock.run_for(ms)
    await cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
    await pg.clock.run_for(120)

async def prepara(b, w, nome):
    ctx = await b.new_context(viewport={'width':w,'height':760}, locale='pt-BR', timezone_id='America/Manaus', has_touch=True, is_mobile=True)
    pg, err = await pagina(ctx, nome, tempo=ts(2026,11,27,10))
    P = await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8))
    await pg.evaluate(SERIES + "('%s',[20,25],[0,1])" % P['lift'][0][0]); await pg.evaluate(SALVA + "('%s', 6)" % P['lift'][0][0])
    await pg.clock.run_for(6000)
    await pg.evaluate("[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Agora não').forEach(x=>x.click()); try{ closeModal(); }catch(e){}; document.querySelectorAll('.toast,#toast').forEach(t=>t.remove())")
    await pg.evaluate("goTab('home'); window.scrollTo(0,0)"); await pg.clock.run_for(400)
    return ctx, pg, err

# deixa só N blocos removíveis visíveis no Início e entra na edição
DEIXA = """(n)=>{ mtEdicaoSai(); state.inicioOcultos = []; state.inicioOrdem = null; aplicaInicio();
  const ks = ED_TELAS['scr-home'].itens().filter(i=>i.removivel).map(i=>i.k);
  state.inicioOcultos = ks.slice(n); saveData(); aplicaInicio(); window.scrollTo(0,0); mtEdicaoEntra('scr-home');
  return ED_TELAS['scr-home'].itens().filter(i=>i.removivel).map(i=>i.k); }"""

MEDE = """(()=>{ const b = document.getElementById('ed-barra'); const rb = b.getBoundingClientRect();
  window.scrollTo(0, document.documentElement.scrollHeight);
  const its = ED_TELAS['scr-home'].itens(); const ult = its[its.length-1].els[its[its.length-1].els.length-1].getBoundingClientRect();
  const fim = { ultBottom: Math.round(ult.bottom), barraTop: Math.round(b.getBoundingClientRect().top) };
  window.scrollTo(0,0);
  // ✕: cada um precisa estar por cima (não cortado nem coberto) quando rolado até ele
  const xs = [...document.querySelectorAll('.ed-x')]; let xsOk = 0, xsRuins = [];
  xs.forEach(x=>{ x.scrollIntoView({block:'center'}); const r = x.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
    if(e === x || x.contains(e)) xsOk++; else xsRuins.push((x.dataset.k||'') + '→' + (e ? (e.id || e.className || e.tagName) : 'nada')); });
  window.scrollTo(0,0);
  const bts = [...b.querySelectorAll('button')].map(x=>{ const r = x.getBoundingClientRect(); return { t: x.textContent.trim(), cabe: x.scrollWidth <= x.clientWidth + 1, alt: Math.round(r.height), dentro: r.left >= 0 && r.right <= innerWidth }; });
  const tab = document.getElementById('tabbar'); const fab = document.getElementById('ma-fab');
  return { dentro: rb.left >= 0 && rb.right <= innerWidth + 1 && rb.bottom <= innerHeight + 1, fim, xs: xs.length, xsOk, xsRuins, bts,
    tabOculta: !tab || getComputedStyle(tab).opacity === '0' || getComputedStyle(tab).pointerEvents === 'none',
    fabOculto: !fab || getComputedStyle(fab).opacity === '0' || getComputedStyle(fab).pointerEvents === 'none',
    larg: document.documentElement.scrollWidth <= innerWidth + 1 }; })()"""

CONTRASTE = """(()=>{ const b = document.getElementById('ed-barra'); if(!b) return null;
  const cs = getComputedStyle(document.documentElement); const v = n=>cs.getPropertyValue(n).trim();
  const rgb = c=>{ const d = document.createElement('div'); d.style.color = c; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/[\\d.]+/g).map(Number); d.remove(); return m; };
  const mis = (f, g)=>{ const a = f[3] == null ? 1 : f[3]; return [0,1,2].map(i=>f[i]*a + g[i]*(1-a)); };
  const L = c=>{ const f = x=>{ x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); }; return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2]); };
  const cr = (a, c)=>{ const x = L(a), y = L(c); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const bg = rgb(v('--bg')); const fundo = mis(rgb(v('--surface-2')), bg);
  const dica = rgb(getComputedStyle(b.querySelector('.ed-dica')).color);
  const bt = b.querySelector('.ed-b:not(.ed-ok)'); const btFundo = rgb(getComputedStyle(bt).backgroundColor); const btTxt = rgb(getComputedStyle(bt).color);
  const ok = b.querySelector('.ed-ok'); const okF = rgb(getComputedStyle(ok).backgroundColor); const okT = rgb(getComputedStyle(ok).color);
  const x = document.querySelector('.ed-x'); const xF = rgb(getComputedStyle(x).backgroundColor); const xT = rgb(getComputedStyle(x).color);
  const r = n=>Math.round(n*10)/10;
  return { bgOpaco: (bg[3] == null || bg[3] === 1), dica: r(cr(dica, fundo)), botao: r(cr(btTxt, mis(btFundo, fundo))), concluir: r(cr(okT, okF)), xIcone: r(cr(xT, xF)), xFundo: r(cr(xF, bg)) }; })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in (360, 412):
            print(f'{w} px')
            ctx, pg, err = await prepara(b, w, 'ed%d' % w)
            cdp = await ctx.new_cdp_session(pg)
            for n in (3, 2, 1):
                ks = await pg.evaluate(DEIXA, n); await pg.clock.run_for(300); await asyncio.sleep(0.35)
                r = await pg.evaluate(MEDE)
                if w == 360: await pg.screenshot(path=f'/tmp/rc12-ed-{n}.png')
                confere(f'{n} bloco(s): barra inteira na tela, fundo sólido, barra de abas e botão do assistente saem enquanto edita', r['dentro'] and r['tabOculta'] and r['fabOculto'] and r['larg'], r)
                confere(f'{n} bloco(s): rolando até o fim, o último bloco fica acima da barra (não fica coberto)', r['fim']['ultBottom'] <= r['fim']['barraTop'], r['fim'])
                confere(f'{n} bloco(s): todos os ✕ visíveis e tocáveis ({r["xsOk"]}/{r["xs"]})', r['xs'] >= n and r['xsOk'] == r['xs'], r['xsRuins'])
                confere(f'{n} bloco(s): botões com texto inteiro, altura ≥ 42 px, dentro da tela', all(x['cabe'] and x['alt'] >= 42 and x['dentro'] for x in r['bts']), r['bts'])
                if n == 3:
                    await pg.evaluate("(k)=>document.querySelector(`.ed-x[data-k=\"${k}\"]`).click()", ks[0]); await pg.clock.run_for(300)
                    r2 = await pg.evaluate("({ vis: ED_TELAS['scr-home'].itens().filter(i=>i.removivel).length, desf: !!document.querySelector('#ed-barra button[onclick*=Desfaz]'), on: ED.on })")
                    confere('3 blocos: ✕ esconde um (sobram 2), continua na edição, aparece Desfazer', r2 == {'vis':2, 'desf':True, 'on':True}, r2)
                    r3 = await pg.evaluate(MEDE)
                    confere('3 blocos: com Desfazer, os 4 botões cabem sem cortar texto', all(x['cabe'] for x in r3['bts']) and len(r3['bts']) == 4, r3['bts'])
                    await pg.evaluate("document.querySelector('#ed-barra button[onclick*=Desfaz]').click()"); await pg.clock.run_for(300)
                    r2 = await pg.evaluate("ED_TELAS['scr-home'].itens().filter(i=>i.removivel).length")
                    confere('Desfazer traz o bloco de volta (3 de novo)', r2 == 3, r2)
                if n == 2:
                    o0 = await pg.evaluate("ED_TELAS['scr-home'].itens().map(i=>i.k)")
                    a, c = ks[0], ks[1]
                    pos = await pg.evaluate("""([a, c])=>{ const its = ED_TELAS['scr-home'].itens(); const A = its.find(i=>i.k === a).els[0], C = its.find(i=>i.k === c).els;
                      A.scrollIntoView({block:'center'}); const ra = A.getBoundingClientRect(), rc = C[C.length-1].getBoundingClientRect();
                      return [Math.round(ra.left + ra.width/2), Math.round(ra.top + Math.min(ra.height/2, 30)), Math.round(rc.bottom - ra.top + 10)]; }""", [a, c])
                    x, y, alvo = pos
                    await toque(cdp, pg, x, y, 150, mover=[(0, 0, 260)] + [(0, int(alvo*k/6), 40) for k in range(1, 7)])
                    o1 = await pg.evaluate("ED_TELAS['scr-home'].itens().map(i=>i.k)")
                    confere('2 blocos: segurar e arrastar troca a ordem', o1.index(a) > o1.index(c) and o0.index(a) < o0.index(c), (o0, o1))
                    await pg.evaluate("mtEdicaoPadrao()"); await pg.clock.run_for(100)
                    await pg.evaluate("document.getElementById('appconfirm-ok').click()"); await pg.clock.run_for(300)
                    r2 = await pg.evaluate("({ oc: state.inicioOcultos, o: state.inicioOrdem, on: ED.on, bar: !!document.getElementById('ed-barra') })")
                    confere('2 blocos: logo depois de arrastar, Padrão (com confirmação) mostra tudo de novo na ordem original e continua editando', r2 == {'oc':[], 'o':None, 'on':True, 'bar':True}, r2)
                if n == 1:
                    await pg.evaluate("(k)=>document.querySelector(`.ed-x[data-k=\"${k}\"]`).click()", ks[0]); await pg.clock.run_for(300)
                    r2 = await pg.evaluate("ED_TELAS['scr-home'].itens().filter(i=>i.removivel).length")
                    confere('1 bloco: o último não pode ser escondido', r2 == 1, r2)
                    await pg.evaluate("document.querySelector('#ed-barra .ed-ok').click()"); await pg.clock.run_for(300); await asyncio.sleep(0.3)
                    r2 = await pg.evaluate("""({ on: ED.on, bar: !!document.getElementById('ed-barra'), tab: getComputedStyle(document.getElementById('tabbar')).opacity,
                      pad: getComputedStyle(document.querySelector('#scr-home .wrap')).paddingBottom, hEd: document.documentElement.style.getPropertyValue('--ed-h') })""")
                    confere('Concluir sai da edição: barra some, barra de abas volta, espaço extra some', not r2['on'] and not r2['bar'] and r2['tab'] == '1' and not r2['hEd'], r2)
            if w == 360:
                print('Contraste da barra e do ✕ nos 12 temas')
                await pg.evaluate("mtEdicaoEntra('scr-home')"); await pg.clock.run_for(200)
                ruins = []
                for t in ('zepp','aurora','classico','oceano','claro','amoled','rubi','areia','ametista','coral','ardosia','natal'):
                    await pg.evaluate("(t)=>{ document.documentElement.setAttribute('data-theme', t); document.documentElement.classList.toggle('tema-claro', ['claro','areia','coral'].includes(t)); }", t)
                    c = await pg.evaluate(CONTRASTE)
                    if not (c['bgOpaco'] and c['dica'] >= 4.5 and c['botao'] >= 4.5 and c['concluir'] >= 3 and c['xIcone'] >= 4.5 and c['xFundo'] >= 3): ruins.append((t, c))
                    if t in ('areia','natal'): await asyncio.sleep(0.3); await pg.screenshot(path=f'/tmp/rc12-ed-{t}.png')
                confere('12 temas: fundo da barra opaco, instruções e botões ≥ 4,5:1, ✕ ≥ 4,5:1 e destacado do fundo', not ruins, ruins)
            confere(f'{w} px: sem erros de página', not err, err[:2])
            await ctx.close()
        await b.close()
    print(f'\nRC 12 (edição dos cards): {ok} ok, {fal} falha(s)')
asyncio.run(main())
