#!/usr/bin/env python3
# RC 35.4 — Chromium headless + Firebase simulado (rc18-kit). Não é aparelho/Firebase real.
import asyncio, sys, json, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8775/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc354-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, str(extra)[:600])
async def main():
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':360,'height':844}, locale='pt-BR',
            timezone_id='America/Manaus', service_workers='block', is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-16T16:37:00-04:00')
        await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1500)
        for _ in range(3):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)
        await pg.evaluate("document.documentElement.setAttribute('data-theme','amoled'); goTab('home'); 1")
        await pg.clock.run_for(800)
        # cabeçalho com clima forçado
        r = await pg.evaluate("""(() => {
          let clima = document.getElementById('home-clima');
          if(!clima){ clima = document.createElement('div'); clima.id='home-clima';
            document.getElementById('home-brand-row').appendChild(clima); }
          clima.innerHTML = '<b>30°</b><span>Ensolarado</span>'; clima.style.display='inline-flex';
          mt354Limpar();
          const nome = document.querySelector('#home-brand-row .brand-name').getBoundingClientRect();
          const sino = document.getElementById('mt353-sino').getBoundingClientRect();
          const cl = clima.getBoundingClientRect();
          const pers = document.getElementById('home-personalizar');
          return { nomeFim:nome.right, sinoIni:sino.left, climaIni:cl.left, climaFim:cl.right,
            persVisivel: !!pers && getComputedStyle(pers).display !== 'none' && /Personalizar/.test(pers.textContent),
            semFab: !document.getElementById('ma-fab') || getComputedStyle(document.getElementById('ma-fab')).display==='none' };
        })()""")
        conf('sino não sobrepõe marca', r['nomeFim'] <= r['sinoIni'] + 1, r)
        conf('clima não sobrepõe sino', r['climaFim'] <= r['sinoIni'] + 1, r)
        conf('Personalizar visível Home', r['persVisivel'], r)
        await pg.screenshot(path=f'{SHOTS}/rc354-topo-amoled.png')
        # planos
        r = await pg.evaluate("openPlanos(); document.getElementById('modal-inner').innerText")
        conf('planos sem Meta Assistente', 'Meta Assistente' not in r, r[:300])
        conf('planos temas 4/9', '4 + temporada' in r and '9 + temporada' in r)
        conf('planos prontidão nos dois', 'Prontidão do dia' in r)
        await pg.screenshot(path=f'{SHOTS}/rc354-planos-amoled.png')
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)
        # temas grade
        r = await pg.evaluate("""(() => { const h=document.createElement('div'); document.body.appendChild(h);
          mtTemaCarrossel(h,'perfil'); const res={grade:!!h.querySelector('.mt354-temas'),n:h.querySelectorAll('.mt354-tema').length,trilho:!!h.querySelector('.tc-trilho')}; h.remove(); return res; //
          })()""")
        conf('temas em grade sem roleta', r['grade'] and not r['trilho'] and r['n'] >= 9, r)
        # treinos sem card genérico
        await pg.evaluate("goTab('sessions'); 1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(() => { const antiga=document.getElementById('mt354-ajustar-hoje');
          const compacta=document.getElementById('mt358-treinos-acoes');
          return { barra: !!document.getElementById('mt353-treino-barra'),
            antigaVisivel: !!(antiga && getComputedStyle(antiga).display !== 'none'),
            ajustar: !!compacta, texto: compacta ? compacta.innerText : '' }; })()""")
        conf('Treinos sem card genérico', not r['barra'] and not r['antigaVisivel'] and r['ajustar'], r)
        conf('Ajustar hoje compacto + resumo', 'Ajustar hoje' in r['texto'] and 'Resumo da semana' in r['texto'], r)
        await pg.screenshot(path=f'{SHOTS}/rc354-treinos-amoled.png')
        # progresso personalizar + captura gráficos
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(() => { const e=document.getElementById('perf-personalizar');
          return !!e && getComputedStyle(e).display!=='none' && /Personalizar/.test(e.textContent); })()""")
        conf('Personalizar visível Progresso', r)
        await pg.screenshot(path=f'{SHOTS}/rc354-progresso-amoled.png', full_page=True)
        # perfil captura
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(900)
        await pg.screenshot(path=f'{SHOTS}/rc354-perfil-amoled.png', full_page=True)
        # descanso reiniciar rodando/pausado + payload honesto
        r = await pg.evaluate("""(() => {
          startRestTimer(90, 'Supino'); restAjusta(-60);
          const antes = restRestante();
          const btn = document.querySelector('.mt354-reiniciar');
          if(btn){ btn.click(); btn.click(); }
          const depois = restRestante();
          restPausa(); restAjusta(-30);
          const btn2 = document.querySelector('.mt354-reiniciar');
          if(btn2){ btn2.click(); btn2.click(); }
          const pausado = restPausaRestante;
          const p = mt351PayloadCronometro({ nome:'Supino', fimEm:Date.now()+90000, restanteSeg:90, maxActions:3, agora:Date.now() });
          stopRestTimer();
          return { antes, depois, pausado, titulo:p.titulo, corpo:p.opcoes.body, ts:!!p.opcoes.timestamp };
        })()""")
        conf('Reiniciar rodando volta ao programado', r['depois'] >= 89, r)
        conf('Reiniciar pausado mantém pausa', r['pausado'] >= 89, r)
        conf('payload horário exato', r['titulo'].startswith('Descanso até') and 'termina às' in r['corpo'] and r['ts'], r)
        # vídeo dentro do registro + reiniciar sessão
        await pg.evaluate("""(() => { goTab('sessions');
          const w = state.modules.lift.plan.workouts.find(x => x.exercises && x.exercises.length);
          openSetLog(w.exercises[0].id, w.exercises[0].name); return 1; })()""")
        await pg.clock.run_for(2000)
        r = await pg.evaluate("""(() => {
          const bt = document.querySelector('.mt354-video-bt');
          if(!curLog.entry.sets.length) addSet();
          return { bt: !!bt };
        })()""")
        await pg.clock.run_for(2000)
        r2 = await pg.evaluate("""(() => {
          const inputs = document.querySelectorAll('#modal-inner .set-row input');
          if(inputs[0]) inputs[0].value = '42';
          if(inputs[1]) inputs[1].value = '9';
          const bt = document.querySelector('.mt354-video-bt');
          if(bt) bt.click();
          const sheet = document.getElementById('mt358-sheet') || document.getElementById('mt354-video-sheet');
          const sheetTxt = sheet ? sheet.innerText : '';
          const valsAntes = [...document.querySelectorAll('#modal-inner .set-row input')].map(i => i.value);
          return { bt: !!bt, sheet: !!sheet, honesto: /Ainda não há vídeo|Voltar para marcar|Como fazer/.test(sheetTxt), valsAntes };
        })()""")
        await pg.screenshot(path=f'{SHOTS}/rc354-execucao-amoled.png')
        r3 = await pg.evaluate("""(() => {
          const sheet = document.getElementById('mt358-sheet') || document.getElementById('mt354-video-sheet');
          if(sheet) sheet.querySelector('.mt358-x, .mt354-video-x').click();
          const vals = [...document.querySelectorAll('#modal-inner .set-row input')].map(i => i.value);
          closeSetLog(false);
          mtSessaoComecar('teste');
          const s0 = mtSessao(); s0.inicio = Date.now() - 600000;
          const antes = mtSessaoTempos(s0).efetivo;
          const fakeBtn = document.createElement('button');
          mt354SessaoReiniciar(fakeBtn); mt354SessaoReiniciar(fakeBtn);
          const depois = mtSessaoTempos(mtSessao()).efetivo;
          return { vals, antes, depois, fechou: !document.getElementById('mt358-sheet') && !document.getElementById('mt354-video-sheet') };
        })()""")
        conf('botão Ver execução no registro', r2['bt'], (r, r2))
        conf('sheet de vídeo abre/fecha', r2['sheet'] and r2['honesto'] and r3['fechou'], (r2, r3))
        conf('valores preservados após vídeo', '42' in r3['vals'] and '9' in r3['vals'], r3)
        conf('Reiniciar tempo da sessão zera só o tempo', r3['antes'] > 500000 and r3['depois'] < 5000, r3)
        # larguras/temas sem transbordo do cabeçalho
        for w in (320, 360, 412):
            await pg.set_viewport_size({'width':w,'height':844})
            await pg.evaluate("goTab('home'); mt354Limpar(); 1"); await pg.clock.run_for(400)
            r = await pg.evaluate("""(() => { const row=document.getElementById('home-brand-row');
              return row.scrollWidth <= row.clientWidth + 2; })()""")
            conf(f'cabeçalho sem transbordo {w}px', r)
        conf('zero erros de página', not err, err)
        print(f'rc354 navegador: {ok} ok / {len(falhas)} falhas')
        await b.close()
        sys.exit(1 if falhas else 0)
asyncio.run(main())
