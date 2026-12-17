#!/usr/bin/env python3
# RC 35.8 — Chromium headless + Firebase simulado. Não é aparelho/Firebase real.
import asyncio, sys, os, urllib.request
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8777/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc358-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, str(extra)[:800])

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
            elif 'fonts.googleapis.com' in url or 'i.ytimg.com' in url:
                await route.fulfill(status=200, content_type='image/jpeg', body=b'')
            else:
                await route.continue_()
        await pg.route('**/*', intercepta)
        await pg.clock.install(time='2026-12-16T22:11:00-04:00')
        await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.add_script_tag(path='testes/rc18-kit/semente.js')
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1500)
        for _ in range(3):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)
        conf('versao 35.8', await pg.evaluate("APP_VERSION") == '2027-rc.35.8')
        conf('camada 35.8 presente', await pg.evaluate("!!window.MT358"))

        # Home limpa: prontidão compacta, sem pilha permanente
        await pg.evaluate("document.documentElement.setAttribute('data-theme','amoled'); goTab('home'); mt358Limpar(); 1")
        await pg.clock.run_for(700)
        r = await pg.evaluate("""(() => { const c=document.getElementById('home-pront');
          return { existe:!!c, texto:c?c.innerText:'', botoes:c?[...c.querySelectorAll('button')].map(b=>b.textContent.trim()):[],
            quote:getComputedStyle(document.querySelector('#scr-home .quote')).display }; })()""")
        conf('home prontidao compacta', r['existe'] and r['botoes'] == ['Ajustar hoje','Entendi']
             and 'Como esta leitura é feita' not in r['texto'] and 'Carga da semana' not in r['texto']
             and 'Estou cansado' not in r['texto'] and r['quote'] == 'none', r)
        await pg.evaluate("document.querySelectorAll('#toast-wrap .toast').forEach(t=>t.remove());document.getElementById('home-pront')?.scrollIntoView({block:'center'});1")
        await pg.clock.run_for(300)
        await pg.screenshot(path=f'{SHOTS}/rc358-home-amoled.png')
        await pg.evaluate("mt358AjustarHoje('home'); 1"); await pg.clock.run_for(400)
        r = await pg.evaluate("document.getElementById('modal-inner').innerText")
        conf('menu ajustar guarda funcoes', all(x in r for x in
             ('Estou cansado','Pouco tempo','Estou com dor','Carga da semana','Resumo da semana')), r[:600])
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)

        # Treinos limpa: cards permanentes somem, ações compactas ficam
        await pg.evaluate("goTab('sessions'); mt358Limpar(); 1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(() => { const vis=sel=>{const e=document.querySelector(sel);
            return !!e && getComputedStyle(e).display!=='none' && e.offsetParent!==null;};
          const ex=document.querySelector('#scr-sessions .ex');
          return { ajustar:vis('#mt354-ajustar-hoje'), programacao:vis('#weekly-info'),
            progressao:vis('#pg-entrada'), premium:vis('#scr-sessions .mt357d-card'),
            acoes:document.getElementById('mt358-treinos-acoes')?.innerText||'',
            exercicio:ex?ex.innerText.slice(0,900):'',
            botoes:ex?[...ex.querySelectorAll('button')].map(b=>b.textContent.trim()):[] }; })()""")
        conf('treinos sem cards permanentes', not any(r[k] for k in
             ('ajustar','programacao','progressao','premium'))
             and 'Ajustar hoje' in r['acoes'] and 'Resumo da semana' in r['acoes'], r)
        conf('exercicio registrar video e texto', 'Registrar' in r['botoes']
             and any('Ver execução' in b for b in r['botoes']) and '☰ Como fazer' in r['botoes']
             and 'Alvo:' in r['exercicio'], r)
        await pg.screenshot(path=f'{SHOTS}/rc358-treinos-amoled.png')

        # Resumo recebe programação/progressão e não chama futuro de falta
        await pg.evaluate("mt353ResumoSemana(); 1"); await pg.clock.run_for(700)
        r = await pg.evaluate("document.getElementById('modal-inner').innerText")
        conf('resumo com programacao e progressao', 'Programação semanal' in r
             and 'Progressão das cargas' in r and 'Ainda por vir' in r, r[:1200])
        await pg.screenshot(path=f'{SHOTS}/rc358-resumo-amoled.png')
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)

        # Registro: alvo/última/vídeo/texto, campos grandes, valores preservados
        r = await pg.evaluate("""(() => { const w=currentSelectedWorkout(state.modules.lift);
          const ex=w.exercises[0]; window.__mt358ex=ex; openSetLog(ex.id, ex.name);
          if(!curLog.entry.sets.length) addSet();
          const inputs=document.querySelectorAll('#modal-inner .set-row input');
          if(inputs[0]){ inputs[0].value='37.5'; inputs[0].dispatchEvent(new Event('input',{bubbles:true})); }
          if(inputs[1]){ inputs[1].value='9'; inputs[1].dispatchEvent(new Event('input',{bubbles:true})); }
          mt358Limpar();
          const mi=document.getElementById('modal-inner');
          return { texto:mi.innerText.slice(0,1400),
            botoes:[...mi.querySelectorAll('button')].map(b=>b.textContent.trim()),
            campo:inputs[0]?inputs[0].getBoundingClientRect().height:0,
            tecnica:!!mi.querySelector('.mt358-tecnica') }; })()""")
        await pg.clock.run_for(500)
        conf('registro completo', r['tecnica'] and r['campo'] >= 48
             and '▶ Ver execução' in r['botoes'] and '☰ Como fazer' in r['botoes']
             and 'Alvo' in r['texto'] and 'Última vez' in r['texto'], r)
        await pg.screenshot(path=f'{SHOTS}/rc358-registro-amoled.png')

        # Vídeo vertical sem corte + ficha; voltar fecha sheet antes do modal
        r = await pg.evaluate("""(() => { const ex=window.__mt358ex;
          videoLinks[ex.id]='https://www.youtube.com/shorts/abcdefghijk';
          mt358Execucao(ex.id, ex.name, 'registro', 'video');
          const sh=document.getElementById('mt358-sheet');
          const palco=sh.querySelector('.mt358-palco');
          const img=sh.querySelector('.mt358-play img');
          return { existe:!!sh, formato:palco.className, fit:img?getComputedStyle(img).objectFit:'',
            texto:sh.innerText.slice(0,1200), iframe:!!sh.querySelector('iframe'),
            modal:document.getElementById('modal-back').classList.contains('on') }; })()""")
        await pg.clock.run_for(500)
        conf('video vertical inteiro e pausado', r['existe'] and ' v' in r['formato']
             and r['fit'] == 'contain' and not r['iframe'] and 'como executar' in r['texto'].lower(), r)
        await pg.screenshot(path=f'{SHOTS}/rc358-video-vertical-amoled.png')
        await pg.go_back(); await pg.clock.run_for(500)
        r = await pg.evaluate("""(() => ({ sheet:!!document.getElementById('mt358-sheet'),
          modal:document.getElementById('modal-back').classList.contains('on'),
          valores:[...document.querySelectorAll('#modal-inner .set-row input')].map(i=>i.value) }))()""")
        conf('voltar fecha sheet e preserva registro', not r['sheet'] and r['modal']
             and '37.5' in r['valores'] and '9' in r['valores'], r)

        # Toast dentro do modal vira aviso inline, não overlay
        r = await pg.evaluate("""(() => { toast('Aviso de teste 35.8');
          return { inline:document.querySelector('.mt358-toast-inline')?.textContent||'',
            wrap:getComputedStyle(document.getElementById('toast-wrap')).display }; })()""")
        conf('toast nao sobrepoe modal', r['inline'] == 'Aviso de teste 35.8' and r['wrap'] == 'none', r)
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(400)

        # Navegação: uma renderização por troca e sem animação de tela/modal
        r = await pg.evaluate("""(() => { window.__renders358=0;
          const orig=renderSessions;
          renderSessions=function(){ window.__renders358++; return orig.apply(this,arguments); };
          goTab('home'); goTab('sessions');
          renderSessions=orig;
          const scr=document.querySelector('.screen.active');
          return { renders:window.__renders358, ativa:scr.id,
            anim:getComputedStyle(scr).animationName,
            premium:!!document.querySelector('#scr-sessions .mt357d-card:not(.mt358-oculto)') }; })()""")
        await pg.clock.run_for(700)
        conf('navegacao uma renderizacao sem flash', r['renders'] == 1 and r['ativa'] == 'scr-sessions'
             and r['anim'] == 'none' and not r['premium'], r)

        # Perfil/configurações/Desafios clicáveis sem fantasma nem erro
        for aba in ('profile','challenges','perf','home','sessions'):
            await pg.evaluate(f"goTab('{aba}'); mt358Limpar(); 1")
            await pg.clock.run_for(500)
        await pg.evaluate("goTab('profile'); pfVista('cfg'); cfgIr('treino'); mt358Limpar(); 1")
        await pg.clock.run_for(700)
        r = await pg.evaluate("""(() => ({ vista:document.getElementById('scr-profile').dataset.vista,
          sec:document.getElementById('cfg-vista').dataset.sec,
          visiveis:[...document.querySelectorAll('#cfg-vista .cfg-sec')].filter(e=>!e.hidden).map(e=>e.id) }))()""")
        conf('configuracoes uma secao visivel', r['vista'] == 'cfg' and r['sec'] == 'treino'
             and r['visiveis'] == ['cfg-s-treino'], r)
        await pg.screenshot(path=f'{SHOTS}/rc358-config-amoled.png')

        # Desafio 7/6
        r = await pg.evaluate("""(() => { const mi=document.getElementById('modal-inner');
          mi.innerHTML='<h3>Desafio do mês</h3><p>7/6 dias ativos</p>';
          document.getElementById('modal-back').classList.add('on'); mt358Limpar();
          return mi.innerText; })()""")
        conf('desafio 7/6 meta cumprida', '6/6 · meta cumprida (+1 além da meta)' in r, r)
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)

        # Matriz visual: larguras, temas e fonte ampliada sem transbordo horizontal
        for w in (320,360,412):
            for tema in ('amoled','claro','natal'):
                await pg.set_viewport_size({'width':w,'height':844})
                await pg.evaluate(f"document.documentElement.setAttribute('data-theme','{tema}');document.documentElement.style.fontSize='20px';goTab('sessions');mt358Limpar();1")
                await pg.clock.run_for(450)
                r = await pg.evaluate("""(() => ({ largura:innerWidth,
                  doc:document.documentElement.scrollWidth,
                  cards:[...document.querySelectorAll('#mt354-ajustar-hoje,#pg-entrada,#scr-sessions .mt357d-card')]
                    .filter(e=>getComputedStyle(e).display!=='none').length }))()""")
                conf(f'matriz {w} {tema}', r['doc'] <= r['largura'] + 1 and r['cards'] == 0, r)
        await pg.set_viewport_size({'width':360,'height':844})
        await pg.evaluate("document.documentElement.style.fontSize='';document.documentElement.setAttribute('data-theme','amoled');goTab('sessions');1")
        await pg.clock.run_for(500)
        await pg.screenshot(path=f'{SHOTS}/rc358-treinos-final-amoled.png')

        conf('zero erros de pagina', not err, err)
        await b.close()
    print(f'RC35.8 navegador: {ok} ok / {len(falhas)} falhas')
    if falhas: print('falhas:', falhas); sys.exit(1)
asyncio.run(main())
