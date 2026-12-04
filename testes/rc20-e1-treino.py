#!/usr/bin/env python3
# 2027 RC 20 · Etapa 1 — próximo grupo sozinho, ordem pessoal, tempo de treino com pausa, e correção da Metamorfose.
# Uso: python3 testes/rc20-e1-treino.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
MIN = 60000
# escolhe o treino com mais grupos, sendo o primeiro grupo com 2+ exercícios; seleciona esse treino na tela
PREP = """(()=>{ const L = state.modules.lift; const ws = L.plan.workouts;
  const livre = x=>x.G.every(g=>g.exs.every(e=>!_tgExFeito(e)));   // treino ainda não feito hoje
  const cand = ws.map(w=>({ w, G: mtTreinoGrupos(w) })).filter(x=>x.G.length >= 3 && x.G[0].exs.length >= 2 && livre(x)).sort((a,b)=>b.G.length-a.G.length)[0] || ws.map(w=>({ w, G: mtTreinoGrupos(w) })).sort((a,b)=>b.G.length-a.G.length)[0];
  window.__tw = cand.w; goTab('sessions'); selectSession(String(cand.w.k||cand.w.dayIdx));
  return { k: cand.w.k, grupos: cand.G.map(g=>[g.g, g.exs.map(e=>e.id)]), sel: (currentSelectedWorkout(L)||{}).k }; })()"""
BLOCOS = """[...document.querySelectorAll('#session-detail-slot .block')].filter(b=>!/Extras/.test(b.textContent)).map(b=>{ const n = b.querySelector('.block-name'); return [String(n.childNodes[0].textContent).trim(), b.classList.contains('open')]; })"""
async def registra(pg, exId, series=2, espera=MIN, cancelar=False, vazio=False):
    await pg.evaluate("(id)=>{ const ex = window.__tw.exercises.find(e=>e.id===id); openSetLog(id, ex.name); }", exId)
    await pg.clock.run_for(espera)
    if cancelar:
        await pg.evaluate("closeSetLog(false); 1"); await pg.clock.run_for(300); return
    await pg.evaluate("([n, vazio])=>{ curLog.entry.sets = vazio ? [] : Array.from({length:n}, ()=>({ peso:20, reps:10 })); closeSetLog(true); }", [series, vazio])
    await pg.clock.run_for(400)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-11-18T08:00:00-03:00'); await pg.add_init_script(USER % ('tr1', 'tr1'))
        await pg.goto(URL); await pg.clock.run_for(5000)
        await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        # a semente já deixa treinos feitos nesta semana (a tela conta o treino da semana como feito): limpa a semana
        await pg.evaluate("(()=>{ const h0 = new Date(); h0.setHours(0,0,0,0); const L = state.modules.lift; L.history = (L.history||[]).filter(h=>h.at < h0.getTime() - 7*864e5); Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].filter(p=>p.date < h0.getTime()); }); try{ curSessionDoneEntry = null; }catch(e){} saveData(); })()")
        T = await pg.evaluate(PREP); await pg.clock.run_for(600)
        plano0 = await pg.evaluate("JSON.stringify(state.modules.lift.plan)")
        G = T['grupos']; print('   treino', T['k'], [g[0] + ':' + str(len(g[1])) for g in G])
        print('   feitos hoje no início:', await pg.evaluate("mtTreinoGrupos(window.__tw).map(g=>g.g + '=' + g.exs.map(e=>_tgExFeito(e)?1:0).join(''))"), await pg.evaluate("typeof curSessionDoneEntry !== 'undefined' && curSessionDoneEntry ? (curSessionDoneEntry.exercisesDone||[]).map(e=>e.id) : null"))

        print('1. Tela e tempo antes de começar')
        bl = await pg.evaluate(BLOCOS)
        confere('grupos na tela na mesma ordem e regra de agrupamento', [x[0] for x in bl] == [g[0] for g in G], [bl, G])
        confere('barra de tempo: "começa ao registrar o primeiro exercício" e "↕ Organizar"', await pg.evaluate("(()=>{ const t = document.getElementById('trc'); return !!t && /primeiro exercício/.test(t.innerText) && /Organizar/.test(t.innerText); })()"))
        confere('sem sessão de tempo antes de registrar', await pg.evaluate("mtSessao() === null"))
        await registra(pg, G[0][1][0], cancelar=True)
        confere('abrir o registro e cancelar não inicia o tempo', await pg.evaluate("mtSessao() === null"))
        await registra(pg, G[0][1][0], vazio=True)
        confere('salvar sem nenhuma série não conta (nem tempo nem exercício)', await pg.evaluate("mtSessao() === null"))

        print('2. Próximo grupo sozinho')
        t_abriu = await pg.evaluate("Date.now()")
        await registra(pg, G[0][1][0], espera=2*MIN)
        s = await pg.evaluate("mtSessao()")
        confere('primeiro registro salvo: tempo começa no momento em que o registro foi aberto', s and abs(s['inicio'] - t_abriu) < 2000, [s, t_abriu])
        bl = await pg.evaluate(BLOCOS)
        confere(f'{G[0][0]}: 1 de {len(G[0][1])} — continua aberto', bl[0][1] is True, bl)
        for exId in G[0][1][1:]: await registra(pg, exId, espera=MIN)
        bl = await pg.evaluate(BLOCOS)
        confere(f'{G[0][0]} completo: fecha e abre {G[1][0]}', bl[0][1] is False and bl[1][1] is True, bl)
        confere('aviso "concluído · seguindo para …"', 'seguindo para' in await pg.evaluate("document.body.innerText"))
        n_reg = await pg.evaluate("(id)=>(state.progress[id]||[]).filter(p=>!p.sid && p.sets.length).length", G[0][1][0])
        confere('nenhum registro duplicado pela automação', n_reg == 1, n_reg)
        # liberdade: abre de volta o grupo concluído, registra de novo um exercício dele
        await pg.evaluate("(()=>{ const h = document.querySelectorAll('#session-detail-slot .block .block-head')[0]; h.click(); })()"); await pg.clock.run_for(300)
        bl = await pg.evaluate(BLOCOS)
        confere('abrir de volta um grupo concluído: abre normal', bl[0][1] is True, bl)
        await registra(pg, G[0][1][0], espera=MIN)
        bl = await pg.evaluate(BLOCOS)
        confere('mexer num grupo que já estava concluído não pula de grupo', bl[0][1] is True and bl[1][1] is True, bl)
        # escolher outro grupo fora da ordem
        alvo = len(G) - 1
        await pg.evaluate(f"(()=>{{ const h = document.querySelectorAll('#session-detail-slot .block .block-head')[{alvo}]; h.click(); }})()"); await pg.clock.run_for(300)
        for exId in G[alvo][1]: await registra(pg, exId, espera=MIN)
        bl = await pg.evaluate(BLOCOS)
        confere(f'fazer {G[alvo][0]} fora da ordem: ao concluir, abre o próximo pendente ({G[1][0]}) e respeita o que estava aberto', bl[alvo][1] is False and bl[1][1] is True, bl)

        print('3. Ordem pessoal')
        await pg.evaluate("mtTreinoOrganizar(window.__tw.k); 1"); await pg.clock.run_for(300)
        r = await pg.evaluate("(()=>{ const l = document.querySelector('#modal-inner .pi-lista[data-tipo=g]'); return { n: l.querySelectorAll('.pi-row').length, alcas: l.querySelectorAll('.pi-alca').length }; })()")
        confere('janela "Ordem do treino" com grupos e alças ⠿', r['n'] == len(G) and r['alcas'] == len(G), r)
        await pg.evaluate("(()=>{ const l = document.querySelector('#modal-inner .pi-lista[data-tipo=g]'); const rows = l.querySelectorAll('.pi-row'); _piMover(rows[rows.length-1], -1); _piMover(l.querySelectorAll('.pi-row')[l.querySelectorAll('.pi-row').length-2], -1); _piSalvaOrdem(l); })()"); await pg.clock.run_for(300)
        nova = await pg.evaluate("mtTreinoOrdenado(window.__tw).map(g=>g.g)")
        esperado = [g[0] for g in G]; ult = esperado.pop(); esperado.insert(len(esperado)-2, ult)
        confere('arrastar muda a ordem dos grupos e salva', nova == esperado, [nova, esperado])
        await pg.evaluate("closeModal(); renderSessions(); 1"); await pg.clock.run_for(300)
        confere('a tela segue a nova ordem', [x[0] for x in await pg.evaluate(BLOCOS)] == esperado)
        # exercícios dentro do grupo
        await pg.evaluate("mtTreinoOrganizar(window.__tw.k); 1"); await pg.clock.run_for(300)
        g0 = G[0]
        await pg.evaluate("(g)=>{ const l = document.querySelector(`#modal-inner .pi-lista[data-tipo=ex][data-g=\"${g}\"]`); const rows = l.querySelectorAll('.pi-row'); _piMover(rows[1], -1); _piSalvaOrdem(l); }", g0[0]); await pg.clock.run_for(300)
        ex_ord = await pg.evaluate("(g)=>mtTreinoOrdenado(window.__tw).find(x=>x.g===g).exs.map(e=>e.id)", g0[0])
        confere('arrastar exercícios dentro do grupo (ficam no mesmo grupo)', ex_ord[0] == g0[1][1] and ex_ord[1] == g0[1][0] and sorted(ex_ord) == sorted(g0[1]), ex_ord)
        confere('o plano do aluno não mudou (só a apresentação)', await pg.evaluate("JSON.stringify(state.modules.lift.plan)") == plano0)
        confere('ordem salva na conta (state.treinoOrdem)', await pg.evaluate("!!(state.treinoOrdem && state.treinoOrdem[window.__tw.k] && state.treinoOrdem[window.__tw.k].g)"))
        # exercício substituído continua no lugar dele
        r = await pg.evaluate("""(g)=>{ const w = Object.assign({}, window.__tw); w.exercises = window.__tw.exercises.map(e=>e.id === g[1][1] ? Object.assign({}, e, { id: 'trocado-x' }) : e);
          return mtTreinoOrdenado(w).find(x=>x.g===g[0]).exs.map(e=>e.id); }""", g0)
        confere('exercício substituído fica no lugar do antigo', r.index('trocado-x') == g0[1].index(g0[1][1]) if len(g0[1]) > 1 else True, r)
        await pg.click('#modal-inner .btn-ghost.btn-block'); await pg.clock.run_for(300)
        confere('"Voltar à ordem original"', await pg.evaluate("mtTreinoOrdenado(window.__tw).map(g=>g.g)") == [g[0] for g in G] and await pg.evaluate("!(state.treinoOrdem||{})[window.__tw.k]"))
        await pg.evaluate("mtTreinoAvancoPref(false); closeModal(); 1")
        confere('opção "Abrir o próximo grupo sozinho" salva (desligada)', await pg.evaluate("state.prefs.treinoAvanco === false"))
        await pg.evaluate("mtTreinoAvancoPref(true); 1")

        print('4. Tempo: pausa, navegação, recarregar, salvar')
        await pg.clock.fast_forward(10*MIN)
        await pg.evaluate("mtSessaoPausar(); 1"); await pg.clock.fast_forward(5*MIN)
        r = await pg.evaluate("(()=>{ const t = mtSessaoTempos(mtSessao()); return [Math.round(t.efetivo/60000), Math.round(t.pausa/60000)]; })()")
        confere('pausado: tempo parado e pausa contando', r[1] == 5, r)
        await pg.evaluate("goTab('home'); 1"); await pg.clock.fast_forward(2*MIN); await pg.evaluate("goTab('sessions'); 1"); await pg.clock.run_for(300)
        confere('voltar à tela do treino: barra mostra "pausado"', await pg.evaluate("/pausado/.test(document.getElementById('trc').innerText)"))
        await pg.reload(); await pg.clock.run_for(5000)
        await pg.evaluate("(k)=>{ try{closeModal()}catch(e){}; window.__tw = state.modules.lift.plan.workouts.find(w=>String(w.k)===String(k)); goTab('sessions'); selectSession(String(k)); }", T['k']); await pg.clock.run_for(500)
        r = await pg.evaluate("(()=>{ const s = mtSessao(); return s ? { p: !!s.pausadoDesde, ini: s.inicio } : null; })()")
        confere('fechar e abrir o app: a sessão volta igual (pausada, mesmo início)', r and r['p'] and abs(r['ini'] - t_abriu) < 2000, r)
        await registra(pg, G[1][1][0], espera=MIN)
        confere('registrar com o tempo pausado retoma a contagem', await pg.evaluate("!mtSessao().pausadoDesde"))
        await pg.clock.fast_forward(3*MIN)
        t = await pg.evaluate("(()=>{ const t = mtSessaoTempos(mtSessao()); return { ef: t.efetivo/60000, pa: t.pausa/60000, to: t.total/60000 }; })()")
        await pg.evaluate("finishLiftWorkout(window.__tw.k); 1"); await pg.clock.run_for(300)
        txt = await pg.evaluate("(document.querySelector('#modal-inner .ts-res')||{}).innerText || ''")
        confere('"Salvar treino": mostra tempo de treino e sessão completa com a pausa', 'Tempo de treino' in txt and 'em pausa' in txt, txt)
        n0 = await pg.evaluate("state.modules.lift.history.length")
        await pg.evaluate("confirmLiftWorkout(window.__tw.k); 1"); await pg.clock.run_for(500)
        h = await pg.evaluate("state.modules.lift.history[state.modules.lift.history.length-1]")
        confere('histórico: duração = tempo contado sem as pausas; total e pausa guardados', h['duration'] == max(1, round(t['ef'])) and h['durationTotal'] == round(t['to']) and h.get('pausaMin') == round(t['pa']), [h.get('duration'), h.get('durationTotal'), h.get('pausaMin'), t])
        confere('sessão encerrada depois de salvar', await pg.evaluate("mtSessao() === null"))
        await pg.evaluate("confirmLiftWorkout(window.__tw.k); 1"); await pg.clock.run_for(300)
        confere('tocar "Salvar treino" de novo não duplica', await pg.evaluate("state.modules.lift.history.length") == n0 + 1)
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('5. Treino esquecido aberto, começo manual e dia seguinte')
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-11-19T07:00:00-03:00'); await pg.add_init_script(USER % ('tr2', 'tr2'))
        await pg.goto(URL); await pg.clock.run_for(5000)
        await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500); await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        T = await pg.evaluate(PREP); await pg.clock.run_for(500); G = T['grupos']
        t0 = await pg.evaluate("Date.now()")
        await pg.click('#trc .trc-b'); await pg.clock.run_for(300)
        confere('"Começar agora": tempo começa no toque (ex.: aquecimento)', abs(await pg.evaluate("mtSessao().inicio") - t0) < 2000)
        await pg.clock.fast_forward(8*MIN)
        await registra(pg, G[0][1][0], espera=MIN)
        confere('o primeiro registro não muda o início já marcado', abs(await pg.evaluate("mtSessao().inicio") - t0) < 2000)
        await pg.clock.fast_forward(4*60*MIN)
        await pg.evaluate("finishLiftWorkout(window.__tw.k); 1"); await pg.clock.run_for(300)
        txt = await pg.evaluate("(document.querySelector('#modal-inner .ts-longo')||{}).innerText || ''")
        confere('mais de 3 h aberto: pergunta qual tempo salvar (não decide sozinho)', 'ficou aberto' in txt and 'previsto' in txt, txt)
        await pg.evaluate("mtTsEscolhe(document.querySelector('.ts-c[data-v=plano]')); confirmLiftWorkout(window.__tw.k); 1"); await pg.clock.run_for(500)
        h = await pg.evaluate("state.modules.lift.history[state.modules.lift.history.length-1]")
        confere('escolheu "previsto": salva a duração prevista do treino', h['duration'] == h['plannedDuration'] and h['tempoFonte'] == 'aluno', [h.get('duration'), h.get('plannedDuration')])
        await registra(pg, G[1][1][0], espera=MIN)
        await pg.clock.fast_forward(24*60*MIN); await pg.reload(); await pg.clock.run_for(5000)
        confere('sessão de ontem não aparece hoje', await pg.evaluate("mtSessao() === null"))
        confere('sem erro de página', not err, err)
        await ctx.close()

        print('6. Metamorfose: nunca volta ao começo e termina no M')
        ctx = await b.new_context(viewport={'width':390,'height':844}, service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-11-20T10:00:00-03:00'); await pg.add_init_script(USER % ('mf1', 'mf1'))
        await pg.goto(URL); await pg.clock.run_for(5000); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
        casos = {
          'plano normal (musculação)': "buildingSteps('lift', state.modules.lift.setup)",
          'plano normal (corrida)': "buildingSteps('run', state.modules.run.setup)",
          'etapas sem objeto próprio e sem a de "pronto" (6)': "[{emo:'🎉',txt:'a'},{emo:'🔁',txt:'b'},{emo:'💪',txt:'c'},{emo:'🧹',txt:'d'},{emo:'🔐',txt:'e'},{emo:'🩹',txt:'f'}]",
          'corrida com etapas repetidas': "[{emo:'🎯',txt:'a'},{emo:'🏃',txt:'b'},{emo:'🛣️',txt:'c'},{emo:'📅',txt:'d'},{emo:'🏁',txt:'e'}]",
        }
        for nome, steps in casos.items():
            mod = 'run' if 'corrida' in nome else 'lift'
            r = await pg.evaluate(f"(()=>{{ const v = _mtEtapasVisiveis({steps}); return _mtFormasDasEtapas('{mod}', v); }})()")
            sem_volta = all(r[i] != r[0] for i in range(1, len(r)))
            sem_vizinho = all(r[i] != r[i-1] for i in range(1, len(r)))
            await pg.evaluate(f"runBuildingScreen('{mod}', {steps}, ()=>{{ window.__mfFim = (window.__mfFim||0) + 1; }}); 1")
            n = len(r); await pg.clock.run_for((n - 1) * 1700 + 2200)
            m = await pg.evaluate("(()=>{ const p = document.querySelector('#mt-monta-ov .mf-forma'); if(!p) return false; const pts = p.getAttribute('d').replace(/[MZ]/g,'').split('L').map(x=>x.trim()); const M = new Set(_mfD(_mfForma('m')).replace(/[MZ]/g,'').split('L').map(x=>x.trim())); return pts.length === M.size && pts.every(x=>M.has(x)); })()")
            await pg.clock.run_for(6000)
            confere(f'{nome}: {r} — sem voltar ao primeiro objeto, termina no M', sem_volta and sem_vizinho and m and await pg.evaluate("!document.getElementById('mt-monta-ov')"), [r, m])
        confere('sem erro de página', not err, err)
        await ctx.close()
        await b.close()
    print(f'\nRC20 Etapa 1: {ok} ok, {fal} falhas'); sys.exit(1 if fal else 0)
asyncio.run(main())
