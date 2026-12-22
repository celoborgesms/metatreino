"""RC 36.15 — temas, cenário e barra no Chromium com Firebase simulado (site de teste em localhost:8765)."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from sonda import abrir
from playwright.async_api import async_playwright
N = [0, 0]
def ok(c, m): N[0 if c else 1] += 1; print(('OK    ' if c else 'FALHA ') + m)
async def main():
    async with async_playwright() as p:
        # 1. migração: cada tema antigo, na conta e no aparelho
        b, pg, er = await abrir(p, 390, '{semanas:6}', '2027-03-10T10:00:00'); E = pg.evaluate; await pg.wait_for_timeout(3500)
        ok(await E("Object.keys(THEMES).sort().join()") == 'anonovo,ardosia,areia,natal,zepp', 'só três temas, mais os dois de temporada')
        ok(await E("['zepp','ardosia','areia'].every(k=>temaLiberado(k)&&!temaPremium(k))"), 'os três liberados para todos')
        for de, para in (('classico','zepp'),('amoled','zepp'),('ametista','zepp'),('aurora','zepp'),('oceano','zepp'),('rubi','ardosia'),('claro','areia'),('coral','areia')):
            r = await E("""([d])=>{ state.prefs.tema=d; delete state.prefs.tema3615; localStorage.setItem('metatreino_theme',d); localStorage.setItem('mt_tema_conf',d); localStorage.removeItem('mt_tema_escolha'); mtTemaMigra(); mtTemaResolve(); return [state.prefs.tema, localStorage.getItem('metatreino_theme'), document.documentElement.getAttribute('data-theme'), document.documentElement.classList.contains('tema-claro')].join() }""", [de])
            ok(r == f"{para},{para},{para},{'true' if para=='areia' else 'false'}", f'{de} vira {para}: {r}')
        ok(await E("(()=>{ const a=JSON.stringify(state.prefs.tema3615); mtTemaMigra(); return a===JSON.stringify(state.prefs.tema3615) })()"), 'o aviso de troca não se repete')
        await E("setTheme('ardosia')"); await pg.wait_for_timeout(300)
        ok(await E("state.prefs.tema") == 'ardosia', 'a escolha do tema fica salva na conta')
        # 2. cenário: atrás de tudo, sem toque, um só
        await E("goTab('home')"); await pg.wait_for_timeout(900)
        ok(await E("document.querySelectorAll('#mt-cena').length===1 && getComputedStyle(document.getElementById('mt-cena')).pointerEvents==='none' && getComputedStyle(document.getElementById('app-deco')).display==='none'"), 'camada única, sem toque; desenhos antigos desligados')
        for aba in ('home','sessions','challenges','perf','library'):
            await E(f"goTab('{aba}')"); await pg.wait_for_timeout(500)
            r = await E("""()=>{ const s=document.querySelector('.screen.active'); let n=0,ruim=0; s.querySelectorAll('button,h1,h2,h3,.card').forEach(e=>{ const b=e.getBoundingClientRect(); if(b.width<4||b.top<0||b.bottom>innerHeight-90) return; const x=document.elementsFromPoint(b.left+b.width/2,b.top+b.height/2); const c=x.findIndex(v=>v.id==='mt-cena'||v.closest&&v.closest('#mt-cena')); const i=x.findIndex(v=>v===e||e.contains(v)||v.contains(e)); n++; if(c>=0&&i>c) ruim++; }); const z=v=>+getComputedStyle(v).zIndex||0; return [n,ruim,z(document.getElementById('mt-cena'))<z(s)] }""")
            ok(r[0] >= 3 and r[1] == 0 and r[2], f'{aba}: cenário atrás de {r[0]} textos e botões')
        # 3. clima real
        await E("goTab('home')")
        async def clima(cod): 
            await E(f"weatherData={{code:{cod},temp:27,at:Date.now()}}; updateDeco('home')"); await pg.wait_for_timeout(250); return await E("JSON.parse(JSON.stringify(mt3615Cena.estado()))")
        e = await clima(0); ok(e['clima'] == 'limpo' and e['chuva'] == 0 and e['sol'], 'céu limpo de dia: sol, sem chuva')
        e = await clima(63); ok(e['clima'] == 'chuva' and e['chuva'] == 2 and not e['sol'], 'chuva real: chove no cenário')
        e = await clima(95); ok(e['raio'] and e['chuva'] == 3, 'tempestade real')
        e = await clima(3); ok(e['nuvens'] == 2 and not e['chuva'], 'nublado real')
        await E("weatherData=null; updateDeco('home')"); await pg.wait_for_timeout(200)
        ok(await E("mt3615Cena.estado().clima") is None, 'sem dado de clima: nada inventado')
        # 4. trilha = semana
        ok(await E("(()=>{ const W=mtSemanaIntegrada(), c=[...document.querySelectorAll('#mt-cena .c-trilha circle:not(.c-onda)')]; return c.length===Math.min(10,W.plan) && c.filter(x=>x.getAttribute('fill')==='var(--primary)').length===Math.min(W.feitos,W.plan) })()"), 'trilha: um ponto por treino previsto, feitos acesos')
        # 5. bateria
        await clima(63); await pg.wait_for_timeout(300); ok(await E("mt3615Cena.quadros()"), 'anima no Início')
        await E("mt36CheckIn()"); await pg.wait_for_timeout(500); ok(not await E("mt3615Cena.quadros()") and await E("document.getElementById('mt-cena').classList.contains('para')"), 'janela aberta: parado')
        await E("closeModal()"); await pg.wait_for_timeout(500); ok(await E("mt3615Cena.quadros()"), 'janela fechada: volta')
        await E("goTab('perf')"); await pg.wait_for_timeout(500); ok(not await E("mt3615Cena.quadros()"), 'outra aba: parado')
        await E("goTab('home');window.scrollTo(0,1500)"); await pg.wait_for_timeout(700); ok(not await E("mt3615Cena.quadros()"), 'rolou para baixo: parado'); await E("window.scrollTo(0,0)")
        await pg.wait_for_timeout(300); await E("toggleDeco()"); await pg.wait_for_timeout(500)
        ok(await E("document.getElementById('mt-cena').hidden && !document.documentElement.classList.contains('com-cena')"), 'fundo decorativo desligado: some'); await E("toggleDeco()"); await pg.wait_for_timeout(500)
        ok(not await E("document.getElementById('mt-cena').hidden"), 'ligado: volta')
        # 6. barra
        ok(await E("[...document.querySelectorAll('#tabbar .tab')].map(t=>t.dataset.tab).join()") == 'home,sessions,challenges,progress,profile', 'as cinco áreas, na mesma ordem')
        ok(await E("[...document.querySelectorAll('#tabbar .tab')].every(t=>{const b=t.getBoundingClientRect();return b.width>=44&&b.height>=44})"), 'toque de pelo menos 44 px')
        ok(await E("!/maximum-scale|user-scalable/.test(document.querySelector('meta[name=viewport]').content)"), 'zoom com os dedos liberado')
        ok(await E("document.fonts.check('16px Outfit') && ![...document.querySelectorAll('link')].some(l=>/googleapis/.test(l.href))"), 'letra guardada no app, sem Google Fonts')
        ok(not [x for x in er if 'ERR_' not in x and 'Failed to load' not in x], 'sem erros de página: ' + str(er[:2])); await b.close()
        # 7. temporada
        for rel, tema in (('2026-12-20T20:00:00','natal'),('2026-12-29T20:00:00','anonovo'),('2027-01-05T20:00:00','zepp')):
            b, pg, er = await abrir(p, 390, '{semanas:4}', rel); await pg.wait_for_timeout(4000)
            ok(await pg.evaluate("document.documentElement.getAttribute('data-theme')") == tema, f'{rel[:10]}: tema {tema}'); await b.close()
        # 8. movimento reduzido e offline
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        c = await nav.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce', locale='pt-BR'); g = await c.new_page(); await g.goto('http://localhost:8765/index.html'); await g.wait_for_function("document.querySelector('.screen.active')?.id==='scr-quiz'"); await g.evaluate("mtSemente({semanas:4})"); await g.wait_for_timeout(2500); await g.evaluate("closeModal();goTab('home')"); await g.wait_for_timeout(600)
        ok(await g.evaluate("!mt3615Cena.quadros() && !document.getElementById('mt-cena').classList.contains('anda') && !document.getElementById('mt-cena').hidden"), 'reduzir movimento: cena parada, mas presente'); await c.close()
        c = await nav.new_context(viewport={'width':390,'height':844}); g = await c.new_page(); await g.goto('http://localhost:8765/index.html'); await g.evaluate("navigator.serviceWorker.ready"); await g.wait_for_timeout(4500); await c.set_offline(True); await g.reload(); await g.wait_for_timeout(2500)
        ok(await g.evaluate("Promise.all(['monte-noite','monte-cume','monte-dia','monte-neve','mata-longe','mata-perto','nuvens'].map(n=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.width>10);i.onerror=()=>r(false);i.src='./cena/'+n+'.webp'}))).then(a=>a.every(Boolean))"), 'sem internet: os cenários de todos os temas abrem')
        ok(await g.evaluate("document.fonts.load('16px Archivo').then(f=>f.length>0)"), 'sem internet: a letra abre'); await nav.close()
    print(f'{N[0]} ok / {N[1]} falhas')
asyncio.run(main())
