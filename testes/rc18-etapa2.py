#!/usr/bin/env python3
# 2027 RC 18 — Etapa 2 (compartilhamento). Uso: python3 testes/rc18-etapa2.py [URL] [pasta-das-fotos]
# Ocultar pesos (4 modos), ocultar pace, card com mapa (GPS verdadeiro × ilustrativo), temas Natal e Ano Novo
# (só na temporada e só escolhidos à mão), formatos preservados, registros intactos.
import asyncio, sys, os, base64, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
FOTOS = sys.argv[2] if len(sys.argv) > 2 else None
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
IGNORA = ('ERR_TUNNEL', 'Failed to load resource')
async def pagina(ctx, uid, tempo):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=tempo); await pg.add_init_script(USER % (uid, uid))
    await pg.goto(URL); await pg.clock.run_for(3500)
    await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}")
    return pg, err
async def foto(pg, nome):
    if not FOTOS: return
    u = await pg.evaluate("document.getElementById('mts-cv').toDataURL('image/png')")
    open(os.path.join(FOTOS, nome), 'wb').write(base64.b64decode(u.split(',')[1]))
async def desenha(pg): await pg.evaluate("mtsDesenhaPrev()"); await pg.clock.run_for(900)
ATV = r"""(async ([gps, dias])=>{ const t0 = mtDia0() - dias*86400000 + 7*3600e3; const P = []; let d = 0;
  for(let i=0;i<=1800;i+=5){ d += 2.9*5; const a = i/1800*Math.PI*2; const p = { t:t0 + i*1000, d, hr: 140 };
    if(gps){ p.lat = -12.545 + Math.sin(a)*0.006 + Math.sin(a*3)*0.0012; p.lon = -55.72 + (1-Math.cos(a))*0.008; } P.push(p); }
  const A = atvCalcula({ pontos:P, inicio:t0, esporte:'corrida', m:d, timerS:1800, elapsedS:1800 }); A.formato = 'fit';
  const r = atvSalvar(A, { origem:'arquivo', hash:'e2'+gps+dias }); await atvLocalGuarda(r.id, { track:A.track, arq:'x.fit', fmt:'fit' }); saveData();
  return state.modules.run.history.findIndex(x=>x.imp && x.imp.id === r.id); })"""

async def privacidade(b):
    print('1. Ocultar pesos (musculação) e ocultar pace (corrida)')
    ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'pr1', '2026-12-03T19:00:00-03:00')
    antes = await pg.evaluate("JSON.stringify([state.progress, state.modules.lift.history, state.prs])")
    await pg.evaluate("mtsAbrir(mtsDeHistorico(state.modules.lift.history.slice(-1)[0]))"); await pg.clock.run_for(900)
    r = await pg.evaluate("({ chips: [...document.querySelectorAll('#mts-priv-op button')].map(b=>b.textContent), nota: !!document.querySelector('#mts-priv-op .mts-nota') })")
    confere('tela mostra "Cargas no card" com os 4 modos e o aviso de que só a imagem muda', r['chips'] == ['Mostrar tudo','Sem pesos','Só a divisão','Exercícios sem carga'] and r['nota'], r)
    await foto(pg, 'e2-cargas-tudo.png')
    for modo in ['sem', 'divisao', 'nomes']:
        await pg.evaluate(f"mtsCargas('{modo}')"); await pg.clock.run_for(900)
        r = await pg.evaluate("(()=>{ const c = mtsAplicaPrivacidade(MTS.d, MTS); const txt = JSON.stringify([c.desc, c.nums, c.lista, c.hero, c._volTxt]); return { kg: /kg|carga|volume|tonel/i.test(txt), hero: c.hero, nums: (c.nums||[]).map(n=>n.l), lista: (c.lista||[]).slice(0,2), original: MTS.d.desc, volVisivel: !!([...document.querySelectorAll('.mts-nome')].find(l=>/volume/i.test(l.textContent) && !l.hidden)) }; })()")
        cond = not r['kg'] and not r['volVisivel'] and 'Maior carga' in (r['original'] or '')
        if modo == 'divisao': cond = cond and r['hero'] and not r['nums']
        if modo == 'nomes': cond = cond and len(r['lista']) >= 1 and 'série' in r['lista'][0]['dia']
        confere(f'modo "{modo}": nenhum peso na imagem, dados originais do card intactos', cond, r)
        await foto(pg, f'e2-cargas-{modo}.png')
    pref = await pg.evaluate("localStorage.getItem('mt_share_cargas')")
    confere('escolha lembrada no aparelho', pref == 'nomes', pref)
    depois = await pg.evaluate("JSON.stringify([state.progress, state.modules.lift.history, state.prs])")
    confere('registros, histórico e recordes não mudam', antes == depois)
    await pg.evaluate("mtsCargas('tudo'); closeModal()")
    # corrida: pace
    await pg.evaluate("mtsAbrir(mtsDeHistorico(state.modules.run.history.slice(-1)[0]))"); await pg.clock.run_for(900)
    t = await pg.evaluate("!!document.querySelector('#mts-priv-op input[type=checkbox]')")
    confere('corrida: opção "Mostrar ritmo (pace)"', t)
    r1 = await pg.evaluate("mtsAplicaPrivacidade(MTS.d, MTS).nums.map(n=>n.l)")
    await pg.evaluate("mtsPace(false)"); await desenha(pg)
    r2 = await pg.evaluate("mtsAplicaPrivacidade(MTS.d, MTS).nums.map(n=>n.l)")
    confere('pace desligado: sem ritmo nem velocidade, sem espaço vazio (números sobem)', any('Ritmo' in x for x in r1) and not any(('Ritmo' in x or 'Velocidade' in x) for x in r2) and len(r2) >= 1, [r1, r2])
    reg = await pg.evaluate("state.modules.run.history.slice(-1)[0].pace")
    confere('registro da corrida mantém o pace', bool(reg), reg)
    await foto(pg, 'e2-corrida-sem-pace.png')
    await pg.evaluate("mtsPace(true); closeModal()")
    confere('sem erros de página', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

async def mapa(b):
    print('2. Card de corrida com mapa (GPS verdadeiro × ilustrativo)')
    ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'mp1', '2026-12-03T19:00:00-03:00')
    idx = await pg.evaluate(ATV, [True, 1])
    await pg.evaluate(f"atvCompartilhar('run', {idx})"); await pg.clock.run_for(900)
    r = await pg.evaluate("({ estilos: Object.keys(MTS_ESTILOS), rota: (MTS.d.rota||[]).length })")
    confere('estilo "Mapa" disponível no card de corrida, com o percurso do arquivo', 'mapa' in r['estilos'] and r['rota'] > 10, r)
    await pg.evaluate("window.__leg = 0; const f = window._mtsLegendaMapa; window._mtsLegendaMapa = function(){ window.__leg++; return f.apply(this, arguments); }; mtsEstilo('mapa')"); await pg.clock.run_for(1200)
    for fmt in ['story','feed','quadrado']:
        await pg.evaluate(f"mtsFmt('{fmt}')"); await pg.clock.run_for(1200)
        r = await pg.evaluate("""(()=>{ const c = document.getElementById('mts-cv'); const x = c.getContext('2d'); const W = c.width, H = c.height;
          // cor do percurso (acento da corrida) presente na metade de cima
          const d = x.getImageData(0, Math.round(W*0.17), W, Math.round(H*0.3)).data; let n = 0; for(let i=0;i<d.length;i+=4){ if(d[i] < 90 && d[i+1] > 170 && d[i+2] > 140) n++; }
          return { W, H, n, leg: window.__leg }; })()""")
        tam = {'story':(1080,1920),'feed':(1080,1350),'quadrado':(1080,1080)}[fmt]
        confere(f'{fmt}: proporção preservada e percurso verdadeiro desenhado (sem legenda de ilustração)', (r['W'], r['H']) == tam and r['n'] > 800 and r['leg'] == 0, r)
        await foto(pg, f'e2-mapa-gps-{fmt}.png')
    await pg.evaluate("mtsFmt('story'); closeModal()")
    # corrida manual (sem GPS)
    await pg.evaluate("mtsAbrir(mtsDeHistorico(state.modules.run.history.find(x=>!x.imp)))"); await pg.clock.run_for(1200)
    r = await pg.evaluate("({ est: MTS.estilo, rota: !!(MTS.d.rota && MTS.d.rota.length), leg: window.__leg, nota: /ilustrativo/.test(document.getElementById('modal-inner').innerText) })")
    confere('sem GPS: mapa ilustrativo, sem trajeto, com a legenda e o aviso na tela', r['est'] == 'mapa' and not r['rota'] and r['leg'] >= 1 and r['nota'], r)
    await foto(pg, 'e2-mapa-ilustrativo.png')
    await pg.evaluate("closeModal(); mtsAbrir(mtsDeHistorico(state.modules.lift.history.slice(-1)[0]))"); await pg.clock.run_for(900)
    r = await pg.evaluate("({ est: MTS.estilo, lista: Object.keys(MTS_ESTILOS), pref: localStorage.getItem('mt_share_estilo') })")
    confere('musculação não oferece Mapa; usa Escuro sem apagar a preferência', 'mapa' not in r['lista'] and r['est'] == 'escuro' and r['pref'] == 'mapa', r)
    confere('sem erros de página', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

async def temporadas(b):
    print('3. Temas Natal e Ano Novo no compartilhamento')
    for quando, esperado, nome in [('2026-12-03T19:00:00-03:00', 'natal', 'Natal'), ('2026-12-29T19:00:00-03:00', 'anonovo', 'Ano Novo'), ('2027-02-10T19:00:00-03:00', None, 'fora')]:
        ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
        pg, err = await pagina(ctx, 'tp' + quando[5:7] + quando[8:10], quando)
        await pg.evaluate("localStorage.setItem('mt_share_estilo', 'escuro'); mtsAbrir(mtsDeHistorico(state.modules.lift.history.slice(-1)[0]))"); await pg.clock.run_for(900)
        r = await pg.evaluate("({ lista: Object.keys(MTS_ESTILOS), est: MTS.estilo })")
        sazonais = [k for k in r['lista'] if k in ('natal','anonovo')]
        confere(f'{quando[:10]} ({nome}): estilos de temporada = {esperado}; o habitual continua escolhido', sazonais == ([esperado] if esperado else []) and r['est'] == 'escuro', r)
        if esperado:
            await pg.evaluate(f"mtsEstilo('{esperado}')"); await pg.clock.run_for(1200)
            await foto(pg, f'e2-tema-{esperado}-musculacao.png')
            await pg.evaluate("closeModal(); mtsAbrir(mtsDeHistorico(state.modules.run.history.slice(-1)[0]))"); await pg.clock.run_for(1200)
            await foto(pg, f'e2-tema-{esperado}-corrida.png')
            # com foto: moldura, foto livre
            await pg.evaluate("""(async ()=>{ const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d'); const g = x.createLinearGradient(0,0,900,1200); g.addColorStop(0,'#6a8caf'); g.addColorStop(1,'#d9a066'); x.fillStyle = g; x.fillRect(0,0,900,1200); MTS.foto = c; mtsAbrir(MTS.d, MTS.classico); })()"""); await pg.clock.run_for(1200)
            await foto(pg, f'e2-tema-{esperado}-foto.png')
            r = await pg.evaluate("({ w: document.getElementById('mts-cv').width, h: document.getElementById('mts-cv').height })")
            confere(f'{nome} com foto própria: desenha (moldura) sem mudar o formato', r['w'] == 1080 and r['h'] == 1920, r)
        else:
            await pg.evaluate("localStorage.setItem('mt_share_estilo', 'natal'); closeModal(); mtsAbrir(mtsDeHistorico(state.modules.lift.history.slice(-1)[0]))"); await pg.clock.run_for(900)
            r = await pg.evaluate("({ est: MTS.estilo, pref: localStorage.getItem('mt_share_estilo') })")
            confere('fora da temporada: preferência "Natal" guardada vira Escuro só na tela (não é apagada)', r['est'] == 'escuro' and r['pref'] == 'natal', r)
        confere(f'sem erros de página ({nome})', not [e for e in err if not any(i in e for i in IGNORA)], err)
        await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for f in [privacidade, mapa, temporadas]:
            if os.environ.get('SO') and f.__name__ not in os.environ['SO'].split(','): continue
            try: await f(b)
            except Exception as e: confere(f'{f.__name__}: execução sem exceção', False, repr(e)[:600])
        await b.close()
    print(f'\nRC 18 · Etapa 2: {ok} ok, {fal} falha(s)')
asyncio.run(main())
