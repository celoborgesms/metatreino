#!/usr/bin/env python3
# RC 35.5 — Chromium headless + Firebase simulado. Não é aparelho/Firebase real.
import asyncio, sys, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8776/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc355-shots')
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
        await pg.evaluate("document.documentElement.setAttribute('data-theme','amoled'); 1")

        # gráficos: parcial marcado, comparação mesmo trecho, ritmo invertido
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(1000)
        r = await pg.evaluate("""(() => {
          mtLS('mt_evo_k','volume'); mtLS('mt_evo_p','mes'); renderEvolucao();
          const el = document.getElementById('perf-evo');
          return { texto: el.innerText, parcial: !!el.querySelector('.mt355-parcial'),
            rotulos: el.querySelectorAll('.ch-ax').length };
        })()""")
        conf('grafico volume parcial marcado', r['parcial'] and 'em curso' in r['texto'], r)
        conf('comparacao mesmo trecho', 'mesmo trecho anterior' in r['texto'] or 'sem registros do mesmo trecho' in r['texto'], r)
        r = await pg.evaluate("""(() => {
          const html = mtChart({tipo:'line', inverter:true, ini:0, fim:100,
            pts:[{v:6,t:0,rot:'a'},{v:5,t:100,rot:'b'}]});
          const ys = [...html.matchAll(/cy="([\\d.]+)"/g)].map(m=>+m[1]);
          return { ys, maisRapidoAcima: ys[2] < ys[0] };
        })()""")
        conf('ritmo invertido: rapido sobe', r['maisRapidoAcima'], r)
        await pg.screenshot(path=f'{SHOTS}/rc355-graficos-amoled.png', full_page=True)

        # perfil atalhos
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(1000)
        r = await pg.evaluate("""(() => {
          const g = document.getElementById('mt355-perfil-atalhos');
          return { grade: !!g, botoes: g ? g.querySelectorAll('[data-atalho]').length : 0,
            texto: g ? g.innerText : '', perfil: document.getElementById('scr-profile').innerText };
        })()""")
        conf('perfil acesso rapido', r['grade'] and r['botoes'] >= 6, r)
        conf('perfil sem Meta Assistente', 'Meta Assistente' not in r['perfil'], r['perfil'][:400])
        conf('perfil plano/notificacoes/sair', all(x in r['texto'] for x in ['Meu plano','Notificações e som','Sair da conta']), r)
        await pg.screenshot(path=f'{SHOTS}/rc355-perfil-amoled.png', full_page=True)

        # fechamento semanal: dois blocos + decisao, recusar silencia
        r = await pg.evaluate("""(() => {
          mt353ResumoSemana();
          const sheet = document.querySelector('.sheet, #sheet, .modal');
          const texto = document.body.innerText;
          return { fechamento: texto.includes('Fechamento da semana'),
            musc: texto.includes('Musculação:'), corrida: texto.includes('Corrida'),
            decisao: texto.includes('Decisão da semana') };
        })()""")
        await pg.clock.run_for(500)
        conf('fechamento semanal abre', r['fechamento'] and r['musc'] and r['decisao'], r)
        await pg.screenshot(path=f'{SHOTS}/rc355-fechamento-amoled.png', full_page=True)
        r = await pg.evaluate("""(() => {
          state.exFalhas = [{motivo:'dor',at:Date.now()},{motivo:'dor',at:Date.now()}];
          const antes = JSON.stringify(state.modules.lift.plan.workouts.map(w=>w.exercises.map(e=>e.id)));
          mt355DecidirSemana('recusar');
          const depois = JSON.stringify(state.modules.lift.plan.workouts.map(w=>w.exercises.map(e=>e.id)));
          return { planoIntacto: antes === depois,
            registrado: !!(state.rc355Semana && state.rc355Semana.decisoes.length) };
        })()""")
        conf('recusar nao muda plano e registra', r['planoIntacto'] and r['registrado'], r)
        await pg.evaluate("try{closeSheet()}catch(e){}; try{closeModal()}catch(e){}; 1")

        # linha Semana em Treinos sem falso recuar
        await pg.evaluate("goTab('sessions'); 1"); await pg.clock.run_for(1000)
        r = await pg.evaluate("""(() => {
          const el = document.querySelector('.mt354-semana');
          return { texto: el ? el.innerText : '', fech: window.mt355Fechamento().decisao.decisao };
        })()""")
        conf('linha semana real', 'Semana:' in r['texto'] and 'Fechamento da semana' in r['texto'], r)

        # videos: diagnostico classifica sem chave, teste nao expoe chave
        r = await pg.evaluate("""(() => {
          const st = MT355.videoStatus({reason:'API_KEY_HTTP_REFERRER_BLOCKED'});
          return { id: st.id, semChave: !/AIza/.test(st.titulo + st.proximo) };
        })()""")
        conf('video restricao classificada', r['id'] == 'restricao' and r['semChave'], r)
        r = await pg.evaluate("""() => mt355TestarVideos().then(() => {
          const raw = localStorage.getItem('mt355_video_status') || '';
          return { status: raw, semChave: !/AIza/.test(raw) };
        })""")
        await pg.clock.run_for(500)
        conf('teste videos grava status sanitizado', r['semChave'] and len(r['status']) > 10, r)

        # matriz visual 320/360/412 claro/escuro/Natal + fonte ampliada
        for w in (320, 360, 412):
            for tema in ('amoled', 'claro', 'natal'):
                await pg.set_viewport_size({'width':w,'height':844})
                await pg.evaluate(f"document.documentElement.setAttribute('data-theme','{tema}'); document.documentElement.style.fontSize='20px'; goTab('perf'); 1")
                await pg.clock.run_for(500)
                r = await pg.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
                conf(f'sem transbordo {w}px {tema}', r['sw'] <= r['iw'] + 1, r)
        await pg.evaluate("document.documentElement.style.fontSize=''; document.documentElement.setAttribute('data-theme','amoled'); 1")
        conf('zero erros de pagina', not err, err)
        await b.close()
    print(f'RC35.5 navegador: {ok} ok / {len(falhas)} falhas')
    if falhas: print('Falhas:', falhas); sys.exit(1)
asyncio.run(main())
