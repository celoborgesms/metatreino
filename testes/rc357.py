#!/usr/bin/env python3
# RC 35.7 — Chromium headless + Firebase simulado. Não é aparelho/Firebase real.
import asyncio, sys, os, urllib.request
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8777/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc357-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, str(extra)[:700])
async def main():
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        proxy = os.environ.get('https_proxy') or os.environ.get('HTTPS_PROXY')
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'],
            proxy={'server': proxy, 'bypass': 'localhost,127.0.0.1'} if proxy else None)
        ctx = await b.new_context(viewport={'width':360,'height':844}, locale='pt-BR',
            timezone_id='America/Manaus', service_workers='block', is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        cache_cdn = {}
        async def intercepta(route):
            url = route.request.url
            if 'www.gstatic.com/firebasejs' in url:
                if url not in cache_cdn:
                    cache_cdn[url] = urllib.request.urlopen(url, timeout=20).read()
                await route.fulfill(status=200, content_type='application/javascript; charset=utf-8', body=cache_cdn[url])
            elif 'fonts.googleapis.com' in url:
                await route.fulfill(status=200, content_type='text/css', body='')
            else:
                await route.continue_()
        await pg.route('**/*', intercepta)
        await pg.clock.install(time='2026-12-16T21:31:00-04:00')
        await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1500)
        for _ in range(3):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)
        conf('versao 35.8 sobre 35.7', await pg.evaluate("APP_VERSION") == '2027-rc.35.8')
        conf('camadas 35.7 presentes', await pg.evaluate(
            "!!(window.MT357A && window.MT357B && window.MT357C && window.MT357D && window.MT357E)"))

        # Configurações: geometria nas larguras/temas/fonte ampliada
        await pg.evaluate("goTab('profile'); pfVista('cfg'); cfgIr('treino'); mt357Manutencao(); 1")
        await pg.clock.run_for(700)
        GEOM = """(() => [...document.querySelectorAll('#cfg-l-treino .list-row,#cfg-l-treino .pf-toggle-row')]
          .filter(l=>l.offsetParent!==null).map(l=>{const r=l.querySelector('.mt357-rotulo'),v=l.querySelector('.mt357-valor');
          const lr=l.getBoundingClientRect(),rr=r?r.getBoundingClientRect():null,vr=v&&v.textContent.trim()?v.getBoundingClientRect():null;
          return {t:(r?r.textContent:l.textContent).trim().slice(0,40),w:rr?Math.round(rr.width):0,
          dentro:!rr||(rr.bottom<=lr.bottom+1&&rr.top>=lr.top-1),
          vdentro:!vr||(vr.bottom<=lr.bottom+1&&vr.right<=lr.right+1)};}))()"""
        for w in (320,360,412):
            for tema in ('natal','amoled','claro'):
                await pg.set_viewport_size({'width':w,'height':844})
                await pg.evaluate(f"document.documentElement.setAttribute('data-theme','{tema}');document.documentElement.style.fontSize='20px';mt357Manutencao();1")
                await pg.clock.run_for(350)
                r = await pg.evaluate(GEOM)
                alvo=[x for x in r if x['t'].startswith(('Estou com dor','Meu grupo','Botão'))]
                conf(f'config legivel {w} {tema}', len(alvo)==3 and all(x['w']>=90 and x['dentro'] and x['vdentro'] for x in alvo), alvo)
        await pg.set_viewport_size({'width':360,'height':844})
        await pg.evaluate("document.documentElement.setAttribute('data-theme','natal');document.documentElement.style.fontSize='';mt357Manutencao();document.getElementById('pf-pain-row').scrollIntoView();1")
        await pg.clock.run_for(500); await pg.screenshot(path=f'{SHOTS}/rc357-config-natal.png')

        # Home: feito ontem + organizar nao vira falta; falta real tem acoes
        PREPARA = """(hist)=>{const plano=[
          {k:'A',name:'Costas + Peito + Ombro + Tríceps',dayIdx:1,dayName:'Segunda',parts:['Costas','Peito','Ombro','Tríceps'],exercises:[{id:'remada'},{id:'supino'}]},
          {k:'B',name:'Pernas + Glúteos + Panturrilha + Core',dayIdx:3,dayName:'Quarta',parts:['Pernas','Glúteos','Panturrilha','Core'],exercises:[{id:'agachamento'}]},
          {k:'C',name:'Costas + Pernas + Peito + Bíceps',dayIdx:6,dayName:'Sábado',parts:['Costas','Pernas','Peito','Bíceps'],exercises:[{id:'terra'}]}];
          const mod=state.modules.lift;mod.plan={type:'lift',workouts:plano};
          mod.duplaBackup={em:Date.now(),workouts:JSON.parse(JSON.stringify(plano))};
          mod.plan.workouts=[{...plano[2],dayIdx:1,dayName:'Segunda'},{...plano[1]},{...plano[0],dayIdx:6,dayName:'Sábado'}];
          mod.history=hist;mod.createdAt=Date.now()-60*86400000;state.active='lift';state.skips=[];state.progress={};
          state.ui=state.ui||{};delete state.ui.mt357FaltaDispensada;delete state.ui.missedDismiss;
          document.documentElement.setAttribute('data-theme','amoled');goTab('home');renderHome();mt357Manutencao();
          const c=document.getElementById('card-missed');return {visivel:!c.classList.contains('hidden'),faltas:missedWorkoutsThisWeek(mod).map(w=>w.k)};}"""
        ontem = await pg.evaluate("Date.now()-86400000")
        r = await pg.evaluate(PREPARA,[{'id':'ma','module':'lift','at':ontem,'name':'Treino registrado — Peito + Costas + Tríceps + Ombro','parts':['Peito','Costas','Tríceps','Ombro'],'exercisesDone':[]}])
        await pg.clock.run_for(500)
        conf('home sem falta falsa', not r['visivel'] and r['faltas']==[], r)
        await pg.screenshot(path=f'{SHOTS}/rc357-home-sem-falta-amoled.png')
        r = await pg.evaluate(PREPARA,[])
        await pg.evaluate("(()=>{const m=state.modules.lift;m.plan.workouts=m.duplaBackup.workouts;delete m.duplaBackup;renderHome();mt357Manutencao();})()")
        await pg.clock.run_for(500)
        r = await pg.evaluate("""(()=>{const c=document.getElementById('card-missed');return {visivel:!c.classList.contains('hidden'),
          botoes:[...c.querySelectorAll('.mt357-acoes .btn')].map(b=>b.textContent.trim()),msg:document.getElementById('missed-msg').textContent};})()""")
        conf('falta real compacta com acoes', r['visivel'] and r['botoes']==['Recuperar em outro dia','Deixar para lá'] and 'sem problema' in r['msg'], r)
        await pg.evaluate("mt357DeixarParaLa(); renderHome(); mt357Manutencao(); 1"); await pg.clock.run_for(400)
        conf('deixar para la nao repete', not await pg.evaluate("!document.getElementById('card-missed').classList.contains('hidden')"))

        # Dupla: tela injeta secao e desconectar pede confirmacao sem apagar dados
        r = await pg.evaluate("""(()=>{const mi=document.getElementById('modal-inner'),mb=document.getElementById('modal-back');
          mi.innerHTML='<div id="dupla-tela"><h3>Equipamentos e treino em dupla</h3><button class="btn btn-ghost btn-block">Fechar</button></div>';
          mb.classList.add('on'); mt357bInjetaDupla();
          return {texto:mi.innerText.slice(0,1200),secao:!!document.getElementById('mt357b-dupla')};})()""")
        await pg.clock.run_for(600)
        conf('dupla secao desconectar/sair', r['secao'] and ('Desconectar' in r['texto'] or 'Sair do grupo' in r['texto'] or 'Dupla e grupo' in r['texto']), r)
        await pg.screenshot(path=f'{SHOTS}/rc357-dupla-amoled.png')
        await pg.evaluate("closeModal();1"); await pg.clock.run_for(300)

        # Comunidade: funcoes/filtros locais e estado sem erro
        r = await pg.evaluate("""(()=>{const posts=[
          {id:'1',autor:'a',tipo:'musculacao',titulo:'Treino A',criadoEm:Date.now(),expiraEm:Date.now()+3600000},
          {id:'2',autor:'b',tipo:'livre',legenda:'foto',fotoId:'f',criadoEm:Date.now(),expiraEm:Date.now()+3600000}];
          return {todos:MT357C.filtrarPosts(posts,{filtro:'todos'}).length,
            treinos:MT357C.filtrarPosts(posts,{filtro:'treinos'}).length,
            fotos:MT357C.filtrarPosts(posts,{filtro:'fotos'}).length};})()""")
        conf('comunidade filtros locais', r=={'todos':2,'treinos':1,'fotos':1}, r)
        await pg.evaluate("goTab('profile'); pfVista('pf'); 1"); await pg.clock.run_for(700)
        await pg.evaluate("socRender(); 1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(()=>{const box=document.getElementById('pf-social')||document.body;
          return {texto:box.innerText.slice(0,1200),filtros:!!document.querySelector('.mt357c-barra,.mt357c-chip')};})()""")
        conf('comunidade tela com filtros', r['filtros'] or 'Comunidade' in r['texto'], r)
        await pg.evaluate("(()=>{const el=document.querySelector('.mt357c-barra')||document.getElementById('pf-social'); if(el) el.scrollIntoView();})()")
        await pg.clock.run_for(400); await pg.screenshot(path=f'{SHOTS}/rc357-comunidade-amoled.png')
        await pg.evaluate("closeModal();1"); await pg.clock.run_for(300)

        # Premium aprovado e tabela honesta
        await pg.evaluate("mt357dHub();1"); await pg.clock.run_for(700)
        r = await pg.evaluate("""(()=>{const t=document.getElementById('modal-inner').innerText;return {texto:t.slice(0,1600),
          proibido:/desafio em dupla|calendário de prova|relatório para personal|biblioteca offline|comparativo anônimo|modelos ilimitados|relógio\\/saúde/i.test(t)};})()""")
        conf('premium pacote aprovado', all(x in r['texto'] for x in ('Ajuste da semana','Plano B de hoje','Diagnóstico','Meta / prova','Relatório mensal')) and not r['proibido'], r)
        await pg.screenshot(path=f'{SHOTS}/rc357-premium-amoled.png')
        await pg.evaluate("openPlanos();1"); await pg.clock.run_for(700)
        r = await pg.evaluate("document.getElementById('modal-inner').innerText")
        conf('tabela premium honesta', 'Prontidão do dia' in r and 'Ajuste semanal inteligente' in r and 'Plano B do dia' in r, r[:500])
        await pg.evaluate("closeModal();1"); await pg.clock.run_for(300)

        # Conquistas/medalha/eventos
        await pg.evaluate("openTrophies();1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(()=>{const t=document.getElementById('modal-inner').innerText;return {texto:t.slice(0,1800),
          proximas:!!document.querySelector('.mt357e-prox'),filtros:!!document.getElementById('mt357e-filtros')};})()""")
        conf('conquistas proximas e filtros', r['proximas'] and r['filtros'], r)
        await pg.screenshot(path=f'{SHOTS}/rc357-conquistas-amoled.png')
        await pg.evaluate("closeModal(); openMonthly();1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(()=>{const t=document.getElementById('modal-inner').innerText;return {texto:t.slice(0,1800),
          constancia:/constância/i.test(t)};})()""")
        conf('medalha constancia mensal', r['constancia'], r)
        await pg.screenshot(path=f'{SHOTS}/rc357-medalha-mensal-amoled.png')
        await pg.evaluate("closeModal();1"); await pg.clock.run_for(300)

        conf('zero erros de pagina', not err, err)
        await b.close()
    print(f'RC35.7 navegador: {ok} ok / {len(falhas)} falhas')
    if falhas: print('falhas:', falhas); sys.exit(1)
asyncio.run(main())
