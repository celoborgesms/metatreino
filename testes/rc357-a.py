#!/usr/bin/env python3
# RC 35.7 item 1+2 — Chromium headless + Firebase simulado.
# A camada nova entra por interceptação do app-plus.js (base + camada),
# sem editar index.html/app-plus.js: simula a montagem da integração.
# Não é aparelho/Firebase real.
import asyncio, sys, os, urllib.request
from playwright.async_api import async_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8777/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc357a-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, str(extra)[:700])

async def main():
    base = open(os.path.join(RAIZ, 'app-plus.js'), encoding='utf-8').read()
    camada = open(os.path.join(RAIZ, 'fonte/app-plus/999999-rc357-a-config-falta.js'),
                  encoding='utf-8').read()
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome'
              if os.path.exists('/usr/bin/google-chrome') else None)
        proxy = os.environ.get('https_proxy') or os.environ.get('HTTPS_PROXY')
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'],
            proxy={'server': proxy, 'bypass': 'localhost,127.0.0.1'} if proxy else None)
        ctx = await b.new_context(viewport={'width':360,'height':844}, locale='pt-BR',
            timezone_id='America/Manaus', service_workers='block',
            is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        cache_cdn = {}
        async def intercepta(route):
            url = route.request.url
            if 'www.gstatic.com/firebasejs' in url:
                # CDN via rede do ambiente (o navegador headless pode não
                # ter o proxy); Firebase continua simulado/sem conta real
                if url not in cache_cdn:
                    cache_cdn[url] = urllib.request.urlopen(url, timeout=20).read()
                await route.fulfill(status=200,
                    content_type='application/javascript; charset=utf-8',
                    body=cache_cdn[url])
            elif 'fonts.googleapis.com' in url:
                await route.fulfill(status=200, content_type='text/css', body='')
            elif 'app-plus.js' in url:
                await route.fulfill(status=200,
                    content_type='application/javascript; charset=utf-8',
                    body=base + '\n' + camada)
            else:
                await route.continue_()
        await pg.route('**/*', intercepta)
        await pg.clock.install(time='2026-12-16T21:27:00-04:00')  # quarta
        await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1500)
        for _ in range(3):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)

        # ---------- 1) linhas das configurações (captura Natal) ----------
        await pg.evaluate("""document.documentElement.setAttribute('data-theme','natal');
          goTab('profile'); 1""")
        await pg.clock.run_for(700)
        await pg.evaluate("pfVista('cfg'); cfgIr('treino'); mt357Manutencao(); 1")
        await pg.clock.run_for(700)
        GEOM = """(() => {
          const linhas = [...document.querySelectorAll('#cfg-l-treino .list-row, #cfg-l-treino .pf-toggle-row')];
          return linhas.filter(l => l.offsetParent !== null).map(l => {
            const rot = l.querySelector('.mt357-rotulo');
            const val = l.querySelector('.mt357-valor');
            const lr = l.getBoundingClientRect();
            const rr = rot ? rot.getBoundingClientRect() : null;
            const vr = val && val.textContent.trim() ? val.getBoundingClientRect() : null;
            return { texto:(rot ? rot.textContent : l.textContent).trim().slice(0, 40),
              rotW: rr ? Math.round(rr.width) : 0, rotH: rr ? Math.round(rr.height) : 0,
              linhaH: Math.round(lr.height),
              rotDentro: !rr || (rr.bottom <= lr.bottom + 1 && rr.top >= lr.top - 1),
              valDentro: !vr || (vr.bottom <= lr.bottom + 1 && vr.right <= lr.right + 1) };
          });
        })()"""
        for w in (320, 360, 412):
            for tema in ('natal', 'amoled', 'claro'):
                await pg.set_viewport_size({'width':w,'height':844})
                await pg.evaluate(f"""document.documentElement.setAttribute('data-theme','{tema}');
                  document.documentElement.style.fontSize='20px'; mt357Manutencao(); 1""")
                await pg.clock.run_for(450)
                r = await pg.evaluate(GEOM)
                alvo = [x for x in r if x['texto'].startswith(
                    ('Estou com dor', 'Meu grupo', 'Botão'))]
                conf(f'linhas alvo legiveis {w}px {tema} fonte ampliada',
                     len(alvo) == 3 and all(x['rotW'] >= 90 and x['rotDentro']
                     and x['valDentro'] and x['linhaH'] <= 110 for x in alvo), alvo)
                conf(f'sem sobreposicao {w}px {tema}',
                     all(x['rotDentro'] and x['valDentro'] for x in r), r)
        await pg.set_viewport_size({'width':360,'height':844})
        await pg.evaluate("""document.documentElement.setAttribute('data-theme','natal');
          document.documentElement.style.fontSize=''; mt357Manutencao();
          document.getElementById('pf-pain-row').scrollIntoView(); 1""")
        await pg.clock.run_for(500)
        await pg.screenshot(path=f'{SHOTS}/rc357a-config-natal.png')
        # clique preservado: Estou com dor abre o modal de dor
        r = await pg.evaluate("""(() => {
          document.getElementById('pf-pain-row').click();
          const mb = document.getElementById('modal-back');
          const mi = document.getElementById('modal-inner');
          return { abriu: mb.classList.contains('on'),
                   titulo: mi.querySelector('h3') ? mi.querySelector('h3').textContent : '' };
        })()""")
        await pg.clock.run_for(400)
        conf('clique Estou com dor intacto', r['abriu'] and 'dor' in r['titulo'].lower(), r)
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)

        # ---------- 2) falta: feito ontem + organizar -> Home sem falta ----------
        PREPARA = """(hist) => {
          const plano = [
            {k:'A',name:'Costas + Peito + Ombro + Tríceps',dayIdx:1,dayName:'Segunda',
             parts:['Costas','Peito','Ombro','Tríceps'],
             exercises:[{id:'remada'},{id:'supino'},{id:'desenv'},{id:'triceps-polia'}]},
            {k:'B',name:'Pernas + Glúteos + Panturrilha + Core',dayIdx:3,dayName:'Quarta',
             parts:['Pernas','Glúteos','Panturrilha','Core'],
             exercises:[{id:'agachamento'},{id:'leg'}]},
            {k:'C',name:'Costas + Pernas + Peito + Bíceps',dayIdx:6,dayName:'Sábado',
             parts:['Costas','Pernas','Peito','Bíceps'],
             exercises:[{id:'terra'},{id:'rosca'}]}];
          const mod = state.modules.lift;
          mod.plan = { type:'lift', workouts: plano };
          mod.duplaBackup = { em: Date.now(), workouts: JSON.parse(JSON.stringify(plano)) };
          // organizar equipamentos/dupla: permuta dias e troca exercício
          mod.plan.workouts = [
            {...plano[2], dayIdx:1, dayName:'Segunda'},
            {...plano[1]},
            {...plano[0], dayIdx:6, dayName:'Sábado',
             exercises:[{id:'remada-maquina'},{id:'supino'},{id:'desenv'},{id:'triceps-corda'}]}];
          mod.history = hist;
          mod.createdAt = Date.now() - 60*86400000;
          state.active = 'lift'; state.skips = []; state.progress = {};
          state.ui = state.ui || {};
          delete state.ui.mt357FaltaDispensada; delete state.ui.missedDismiss;
          goTab('home'); renderHome(); mt357Manutencao();
          const card = document.getElementById('card-missed');
          return { visivel: !card.classList.contains('hidden'),
                   faltas: missedWorkoutsThisWeek(mod).map(w => w.k) };
        }"""
        ontem = await pg.evaluate("Date.now() - 86400000")
        r = await pg.evaluate(PREPARA, [{'id':'ma','module':'lift','at':ontem,
            'name':'Treino registrado — Peito + Costas + Tríceps + Ombro',
            'parts':['Peito','Costas','Tríceps','Ombro'],'exercisesDone':[]}])
        await pg.clock.run_for(500)
        r2 = await pg.evaluate("""({visivel: !document.getElementById('card-missed')
            .classList.contains('hidden')})""")
        conf('feito ontem + organizar: Home sem falta',
             not r['visivel'] and not r2['visivel'] and r['faltas'] == [], (r, r2))

        # falta verdadeira: aparece uma vez, compacta, texto inteiro, 2 ações
        r = await pg.evaluate(PREPARA, [])
        # sem organizar (plano original) para a falta ser a de segunda
        await pg.evaluate("""(() => { const mod = state.modules.lift;
          mod.plan.workouts = mod.duplaBackup.workouts; delete mod.duplaBackup;
          renderHome(); mt357Manutencao(); })()""")
        await pg.clock.run_for(600)
        r = await pg.evaluate("""(() => {
          const card = document.getElementById('card-missed');
          const msg = document.getElementById('missed-msg');
          return { visivel: !card.classList.contains('hidden'),
            quantos: document.querySelectorAll('#card-missed').length,
            titulo: document.getElementById('missed-title').textContent,
            msg: msg.textContent, clamp: msg.classList.contains('clamp2'),
            verMais: !!card.querySelector('.link-mais'),
            botoes: [...card.querySelectorAll('.mt357-acoes .btn')]
              .map(b => b.textContent.trim()),
            altura: Math.round(card.getBoundingClientRect().height) };
        })()""")
        conf('falta verdadeira uma vez com acoes', r['visivel'] and r['quantos'] == 1
             and r['botoes'] == ['Recuperar em outro dia', 'Deixar para lá'], r)
        conf('texto inteiro sem truncar nem culpa', not r['clamp'] and not r['verMais']
             and 'sem problema' in r['msg'] and 'muda pouco' in r['msg']
             and r['msg'].startswith('Costas + Peito + Ombro + Tríceps'), r)
        await pg.evaluate("document.getElementById('card-missed').scrollIntoView(); 1")
        await pg.clock.run_for(400)
        await pg.screenshot(path=f'{SHOTS}/rc357a-falta-natal.png')
        # Recuperar abre a escolha (sem obrigação), fechar não dispensa
        r = await pg.evaluate("""(() => {
          document.getElementById('mt357-recuperar').click();
          const mi = document.getElementById('modal-inner');
          return { abriu: document.getElementById('modal-back').classList.contains('on'),
                   texto: mi.innerText.slice(0, 200) };
        })()""")
        await pg.clock.run_for(400)
        conf('recuperar abre escolha sem obrigacao',
             r['abriu'] and 'obrigatório' in r['texto'], r)
        await pg.evaluate("closeModal(); renderHome(); mt357Manutencao(); 1")
        await pg.clock.run_for(400)
        # Deixar para lá: some e não repete nesta semana
        await pg.evaluate("document.getElementById('mt357-deixar').click(); 1")
        await pg.clock.run_for(400)
        r = await pg.evaluate("""(() => {
          renderHome(); mt357Manutencao(); renderHome(); mt357Manutencao();
          return { visivel: !document.getElementById('card-missed')
              .classList.contains('hidden'),
            gravado: !!(state.ui.mt357FaltaDispensada &&
                        state.ui.mt357FaltaDispensada.lift) };
        })()""")
        await pg.clock.run_for(400)
        r2 = await pg.evaluate("""({visivel: !document.getElementById('card-missed')
            .classList.contains('hidden')})""")
        conf('deixar para la definitivo na semana',
             not r['visivel'] and not r2['visivel'] and r['gravado'], (r, r2))
        conf('zero erros de pagina', not err, err)
        await b.close()
    print(f'RC35.7-A navegador: {ok} ok / {len(falhas)} falhas')
    if falhas: print('Falhas:', falhas); sys.exit(1)
asyncio.run(main())
