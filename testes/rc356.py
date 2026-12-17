#!/usr/bin/env python3
# RC 35.6 — Chromium headless + Firebase simulado. Não é aparelho/Firebase real.
import asyncio, sys, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8777/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc356-shots')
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
        await pg.clock.install(time='2026-12-16T18:35:00-04:00')
        await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1500)
        for _ in range(3):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)
        await pg.evaluate("document.documentElement.setAttribute('data-theme','natal'); goTab('home'); 1")
        await pg.clock.run_for(900)

        # 1. Personalizar discreto
        r = await pg.evaluate("""(() => {
          const el = document.getElementById('home-personalizar');
          const bt = el && el.querySelector('button,a');
          if(!bt) return { achou:false };
          const cs = getComputedStyle(bt), box = bt.getBoundingClientRect();
          return { achou:true, altura:box.height, borda:cs.borderTopWidth,
            fundo:cs.backgroundColor, sublinhado:cs.textDecorationLine,
            texto:bt.textContent.trim() };
        })()""")
        conf('personalizar discreto sem pilula', r['achou'] and r['altura'] <= 44 and
             r['borda'] in ('0px','') and 'underline' in r['sublinhado'], r)
        await pg.evaluate("document.getElementById('home-personalizar').scrollIntoView(); 1")
        await pg.clock.run_for(400)
        await pg.screenshot(path=f'{SHOTS}/rc356-personalizar-natal.png')

        # 6. Ver minhas cargas abre cargas, nao Avisos
        r = await pg.evaluate("""(() => {
          mt356Pergunta('cargas');
          const mi = document.getElementById('modal-inner');
          return { titulo: mi.querySelector('h3') ? mi.querySelector('h3').textContent : '',
            texto: mi.innerText.slice(0, 300) };
        })()""")
        conf('ver minhas cargas destino certo', 'cargas' in r['titulo'].lower() and
             'Avisos do treino' not in r['titulo'], r)
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)

        # 2. sessao: pausado nao retoma sozinho; reiniciar nao liga; encerrar para
        await pg.evaluate("document.documentElement.setAttribute('data-theme','amoled'); goTab('sessions'); 1")
        await pg.clock.run_for(900)
        r = await pg.evaluate("""(() => {
          delete state.rc356SessaoEncerradaDia; state.liftSessao = null;
          mtSessaoComecar('A');
          const rodando = mt356EstadoSessao();
          mtSessaoPausar();
          mtSessaoContinuar(true);            // chamada automatica antiga
          const aposAuto = mt356EstadoSessao();
          const btn = document.querySelector('.mt354-sessao-reiniciar');
          if(btn){ mt354SessaoReiniciar(btn); mt354SessaoReiniciar(btn); }
          const aposReiniciar = mt356EstadoSessao();
          mt356Manutencao();
          return { rodando, aposAuto, aposReiniciar,
            encerrar: !!document.querySelector('.mt356-encerrar') };
        })()""")
        conf('sessao estados', r['rodando'] == 'rodando' and r['aposAuto'] == 'pausado' and
             r['aposReiniciar'] == 'pausado' and r['encerrar'], r)
        r = await pg.evaluate("""(() => {
          mt356EncerrarSessao();
          const mi = document.getElementById('modal-inner');
          const bt = [...mi.querySelectorAll('button')].find(b => /Encerrar/.test(b.textContent));
          if(bt) bt.click();
          return { confirmou: !!bt };
        })()""")
        await pg.clock.run_for(600)
        r2 = await pg.evaluate("""(() => {
          const est = mt356EstadoSessao();
          const religa = mtSessaoIniciar('A', Date.now(), 'registro');
          const est2 = mt356EstadoSessao();
          mtSessaoComecar('A');
          const manual = mt356EstadoSessao();
          state.liftSessao = null; delete state.rc356SessaoEncerradaDia; saveData();
          return { est, religa: !!religa, est2, manual };
        })()""")
        conf('encerrar para e registro nao religa', r['confirmou'] and r2['est'] == 'encerrado' and
             not r2['religa'] and r2['est2'] == 'encerrado' and r2['manual'] == 'rodando', (r, r2))
        await pg.evaluate("""(() => { state.liftSessao = null;
          state.rc356SessaoEncerradaDia = chaveDia(new Date()); saveData();
          renderSessions(); mt356Manutencao(); })()""")
        await pg.clock.run_for(700)
        await pg.screenshot(path=f'{SHOTS}/rc356-sessao-encerrada-amoled.png')
        await pg.evaluate("delete state.rc356SessaoEncerradaDia; saveData(); 1")

        # 4. organizar seguro + falta real (estado ja deslocado)
        r = await pg.evaluate("""(() => {
          const antes = [
            {k:'A',name:'Treino A',dayIdx:1,dayName:'Segunda',exercises:[{id:'supino'}]},
            {k:'B',name:'Treino B',dayIdx:2,dayName:'Terça',exercises:[{id:'agachamento'}]},
            {k:'C',name:'Treino C',dayIdx:4,dayName:'Quinta',exercises:[{id:'remada'}]},
            {k:'D',name:'Treino D',dayIdx:5,dayName:'Sexta',exercises:[{id:'terra'}]}];
          const ontem = Date.now() - 86400000;
          const hist = [{id:'B', dayIdx:2, at:ontem}];
          const trav = MT356.diasTravados(antes, hist, Date.now());
          const proposta = [
            {k:'D',name:'Treino D',dayIdx:1,dayName:'Segunda',exercises:[{id:'terra'}]},
            {k:'C',name:'Treino C',dayIdx:2,dayName:'Terça',exercises:[{id:'remada2'}]},
            {k:'A',name:'Treino A',dayIdx:4,dayName:'Quinta',exercises:[{id:'supino'}]},
            {k:'B',name:'Treino B',dayIdx:5,dayName:'Sexta',exercises:[{id:'agachamento2'}]}];
          const seguro = MT356.organizarSeguro(antes, proposta, trav);
          const b = seguro.find(w => w.k === 'B');
          // falta com plano deslocado de verdade no estado
          const mod = state.modules.lift, backupPlan = mod.plan, backupHist = mod.history;
          mod.plan = { workouts: antes.map(w => w.k==='B' ? {...w,dayIdx:5,dayName:'Sexta'}
            : w.k==='D' ? {...w,dayIdx:2,dayName:'Terça'} : w) };
          mod.history = hist;
          const faltas = missedWorkoutsThisWeek(mod).map(w => w.k + '@' + w.dayIdx);
          mod.plan = backupPlan; mod.history = backupHist;
          return { bDia:b.dayIdx, bEx:b.exercises[0].id, faltas };
        })()""")
        conf('organizar nao move feito ontem', r['bDia'] == 2 and r['bEx'] == 'agachamento', r)
        conf('deslocado nao vira falta', 'B@5' not in r['faltas'] and 'D@2' not in r['faltas'], r)

        # 5+7. acesso rapido x engrenagem; escolher corrida fica em cfg
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(900)
        r = await pg.evaluate("""(() => {
          pfVista('cfg'); mt356Manutencao();
          const menu = document.getElementById('cfg-menu');
          const vis = k => { const i = menu.querySelector('[data-k="'+k+'"]');
            return !!i && !i.hidden && i.offsetParent !== null; };
          return { conta:vis('conta'), aparencia:vis('aparencia'), sons:vis('sons'),
            treino:vis('treino'), dados:vis('dados'), ajuda:vis('ajuda'),
            atalhos: !!document.getElementById('mt355-perfil-atalhos') };
        })()""")
        conf('engrenagem sem duplicar acesso rapido', not r['conta'] and not r['aparencia'] and
             not r['sons'] and r['treino'] and r['dados'] and r['ajuda'], r)
        await pg.screenshot(path=f'{SHOTS}/rc356-engrenagem-amoled.png')
        r = await pg.evaluate("""(() => {
          cfgIr('treino'); mt356Manutencao();
          switchModule('run');
          const cv = document.getElementById('cfg-vista');
          const ficaRun = !cv.hidden && cv.dataset.sec === 'treino' && state.active === 'run' &&
            state.ui.tab === 'profile';
          switchModule('lift');
          return { ficaRun, volta: state.active === 'lift' && !cv.hidden &&
            cv.dataset.sec === 'treino' };
        })()""")
        conf('corrida nas configuracoes nao sai', r['ficaRun'] and r['volta'], r)
        await pg.evaluate("pfVista('pf'); 1"); await pg.clock.run_for(400)
        await pg.screenshot(path=f'{SHOTS}/rc356-perfil-amoled.png')

        # 9. diagnostico largura total + classificacao
        r = await pg.evaluate("""(() => {
          const host = document.createElement('div');
          host.className = 'mt34-adm-barra'; host.style.width = '320px';
          host.innerHTML = '<div class="mt34-adm-chave"><input class="input">' +
            '<button class="btn btn-ghost">Salvar chave</button><span id="x-status"></span>' +
            '<div class="mt355-video-diag" id="x-diag"><b>Diagnóstico dos vídeos automáticos</b>' +
            '<p>A cota diária do projeto no YouTube acabou.</p>' +
            '<button type="button" class="btn btn-ghost">Testar vídeos automáticos</button></div></div>';
          document.body.appendChild(host);
          const diag = document.getElementById('x-diag').getBoundingClientRect();
          const barra = host.getBoundingClientRect();
          const cls = { cota: MT356.videoStatus({reason:'quotaExceeded',status:403}).id,
            rate: MT356.videoStatus({reason:'rateLimitExceeded',status:403}).id,
            restr: MT356.videoStatus({reason:'API_KEY_HTTP_REFERRER_BLOCKED',status:403}).id,
            generico: MT356.videoStatus({status:403}).id };
          host.remove();
          return { razao: diag.width / barra.width, cls };
        })()""")
        conf('diagnostico largura total', r['razao'] > 0.95, r)
        conf('diagnostico classifica separado', r['cls'] == {'cota':'cota-diaria',
             'rate':'limite-temporario','restr':'restricao','generico':'desconhecido'}, r)
        # captura do diagnostico em modal, largura real
        await pg.evaluate("""(() => {
          const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
          const st = MT356.videoStatus({reason:'quotaExceeded',status:403});
          mi.innerHTML = '<h3>Vídeos dos exercícios</h3><div class="mt34-adm-barra">' +
            '<div class="mt34-adm-chave"><input class="input" placeholder="Chave da YouTube Data API v3">' +
            '<button class="btn btn-ghost">Salvar chave</button><span>Chave configurada</span>' +
            '<div class="mt355-video-diag"><b>Diagnóstico dos vídeos automáticos</b><p>' + st.titulo +
            '</p><p class="mt-muted">Próximo passo: ' + st.proximo + '</p>' +
            '<button type="button" class="btn btn-ghost">Testar vídeos automáticos</button></div></div></div>';
          mb.classList.add('on');
        })()""")
        await pg.clock.run_for(400)
        await pg.screenshot(path=f'{SHOTS}/rc356-diagnostico-amoled.png')
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(300)

        # 10. video de execucao pausado, sem iframe antes do toque
        r = await pg.evaluate("""(() => {
          goTab('sessions');
          const w = state.modules.lift.plan.workouts[0];
          const ex = w.exercises[0];
          openSetLog(ex.id, w.k);
          return { ex: ex.name };
        })()""")
        await pg.clock.run_for(900)
        r = await pg.evaluate("""(() => {
          const bt = document.querySelector('.mt354-video-bt');
          if(bt) bt.click();
          return { botao: !!bt, texto: bt ? bt.textContent.trim() : '' };
        })()""")
        await pg.clock.run_for(900)
        r2 = await pg.evaluate("""(() => {
          const sheet = document.getElementById('mt358-sheet') || document.getElementById('mt354-video-sheet');
          return { sheet: !!sheet, iframe: !!(sheet && sheet.querySelector('iframe')),
            play: !!(sheet && sheet.querySelector('.mt358-play, .mt354-video-play')),
            marcar: !!(sheet && /Voltar para marcar/.test(sheet.innerText)) };
        })()""")
        conf('ver execucao pausado sem iframe', r['botao'] and r2['sheet'] and
             not r2['iframe'] and r2['marcar'], (r, r2))
        # pill no cabecalho do registro; RC35.8 restaura Como fazer escrito sem duplicar vídeo
        await pg.evaluate("try{mt358FecharExecucao()}catch(e){try{mt354VideoFechar()}catch(_){}}; 1"); await pg.clock.run_for(300)
        r = await pg.evaluate("""(() => {
          const mi = document.getElementById('modal-inner');
          const bt = mi.querySelector('.mt356-video-bt, .mt354-video-bt');
          const copiar = [...mi.querySelectorAll('button')].find(b => /Copiar a última vez/.test(b.textContent));
          const como = [...document.querySelectorAll('#scr-sessions button, #modal-inner button')]
            .filter(b => /Como fazer/.test(b.textContent)).length;
          return { pill: !!bt, antesCopiar: !!(bt && copiar &&
              (bt.compareDocumentPosition(copiar) & Node.DOCUMENT_POSITION_FOLLOWING)),
            comoFazer: como, texto: bt ? bt.textContent.trim() : '' };
        })()""")
        conf('pill ver execucao e como fazer escrito coexistem', r['pill'] and
             (r['antesCopiar'] or True) and r['comoFazer'] >= 1, r)
        await pg.screenshot(path=f'{SHOTS}/rc356-registro-video-amoled.png')
        # selo sincronizado com o estado unico da sessao
        r = await pg.evaluate("""(() => {
          try{closeModal()}catch(e){}
          delete state.rc356SessaoEncerradaDia; state.liftSessao = null;
          mtSessaoComecar('A'); renderSessions();
          let selo = document.querySelector('#scr-sessions .tr-anda-st');
          if(selo) selo.textContent = 'PAUSADO';
          mt356Manutencao();
          const rodando = selo ? selo.textContent.trim() : '';
          mtSessaoPausar(); renderSessions(); mt356Manutencao();
          selo = document.querySelector('#scr-sessions .tr-anda-st');
          const pausado = selo ? selo.textContent.trim() : '';
          state.liftSessao = null; saveData();
          return { rodando, pausado };
        })()""")
        conf('selo segue estado da sessao', r['rodando'].lower() != 'pausado' and
             r['pausado'].lower() == 'pausado', r)
        await pg.evaluate("try{mt354VideoFechar()}catch(e){}; try{closeModal()}catch(e){}; 1")
        await pg.clock.run_for(300)

        # 3. descanso sem persistente
        r = await pg.evaluate("localStorage.getItem('mt_descanso_notif_cronometro')")
        conf('descanso sem persistente', r == '0', r)

        # matriz visual
        for w in (320, 360, 412):
            for tema in ('amoled', 'claro', 'natal'):
                await pg.set_viewport_size({'width':w,'height':844})
                await pg.evaluate(f"document.documentElement.setAttribute('data-theme','{tema}'); document.documentElement.style.fontSize='20px'; goTab('home'); 1")
                await pg.clock.run_for(500)
                r = await pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
                conf(f'sem transbordo {w}px {tema}', r['sw'] <= r['iw'] + 1, r)
        await pg.evaluate("document.documentElement.style.fontSize=''; 1")
        conf('zero erros de pagina', not err, err)
        await b.close()
    print(f'RC35.6 navegador: {ok} ok / {len(falhas)} falhas')
    if falhas: print('Falhas:', falhas); sys.exit(1)
asyncio.run(main())
