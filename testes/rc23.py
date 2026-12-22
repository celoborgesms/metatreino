#!/usr/bin/env python3
# 2027 RC 23 — Ficha assistida (sugestões com antes/depois, aplicar só com toque, desfazer) e Sua evolução.
# Uso: python3 testes/rc23.py [URL]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'r23', displayName:'Aluno', email:'r23@example.com', emailVerified:true};"
BASICO = "window.__temOrig = window.__temOrig || window.mtTem; window.mtTem = k=>MT_RECURSOS[k] ? false : true; 1"
PREMIUM = "if(window.__temOrig) window.mtTem = window.__temOrig; 1"
SUG = "mtFichaSugestoes().map(s=>s.tipo)"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-12-07T09:00:00-03:00'); await pg.add_init_script(USER)   # segunda-feira
        await pg.goto(URL); await pg.clock.run_for(5000)
        await pg.evaluate("mtSemente({semanas:4})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; state.active = 'lift'; state.relatosCansaco = []; goTab('home'); 1")

        print('1. Ficha assistida')
        confere('sem ficha: nenhuma sugestão', await pg.evaluate(SUG) == [])
        await pg.evaluate("mtFichaAbrir(); mtFichaSalvar(); 1"); await pg.clock.run_for(300)
        confere('ficha nova, sem registro parado: nenhuma sugestão', await pg.evaluate(SUG) == [], await pg.evaluate(SUG))
        # exercício parado: mesma melhor série em 4 treinos ao longo de 21 dias
        ex = await pg.evaluate("""(()=>{ const w = state.modules.lift.plan.workouts[0]; const e = w.exercises[1]; const d = 864e5;
          state.progress[e.id] = [21, 14, 7, 2].map(n=>({ date: Date.now() - n*d, sets:[{peso:30, reps:10}, {peso:30, reps:10}, {peso:30, reps:9}] }));
          [21, 14, 7, 2].forEach(n=>state.modules.lift.history.push({ id:w.k, name:w.name, at: Date.now() - n*d, module:'lift', duration:50, exercisesDone:[{ id:e.id, name:e.name, part:e.part, sets:3, best:'30kg×10' }] }));
          state.modules.lift.history.sort((a,b)=>a.at-b.at); return { id:e.id, name:e.name, part:e.part, sets:e.sets, reps:e.reps, w:w.k }; })()""")
        await pg.evaluate("mtProntidaoLimpa(); 1")
        S = await pg.evaluate("mtFichaSugestoes()")
        t = [s for s in S if s['tipo'] == 'trocar']
        confere('exercício parado há 4 treinos: propõe trocar por variação do mesmo grupo', t and t[0]['exId'] == ex['id'] and t[0]['novo']['part'] == ex['part'] and t[0]['novo']['id'] != ex['id'], S)
        confere('mostra o porquê, o antes e o depois', t and 'há 4 treinos' in t[0]['porque'] and ex['name'] in t[0]['antes'][0] and t[0]['novo']['name'] in t[0]['depois'][0], t)
        await pg.evaluate("state.relatosCansaco = [Date.now() - 3600e3]; mtProntidaoLimpa(); 1")
        confere('com cansaço relatado, não sugere trocar (o problema é descanso)', 'trocar' not in await pg.evaluate(SUG))
        await pg.evaluate("state.relatosCansaco = []; mtProntidaoLimpa(); 1")
        f0 = await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)")
        await pg.evaluate("goTab('plan'); 1"); await pg.clock.run_for(300)
        confere('cartão "Sugestões para a sua ficha" em Meu plano', await pg.evaluate("/Sugestões para a sua ficha/.test((document.getElementById('fa-card')||{}).innerText||'')"))
        confere('nada mudou sem tocar em Aplicar', await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)") == f0)
        await pg.evaluate("mtFichaAplicar('trocar_' + %r); 1" % ex['id']); await pg.clock.run_for(300)
        confere('ao aplicar, a tela de montagem (Metamorfose) mostra a mudança', await pg.evaluate("!!document.getElementById('mt-monta-ov')"))
        await pg.clock.run_for(15000)
        confere('a tela de montagem fecha sozinha', await pg.evaluate("!document.getElementById('mt-monta-ov')"))
        r = await pg.evaluate("(id)=>{ const P = state.modules.lift.plan; const w = P.workouts[0]; const e = w.exercises[1]; return { novo: e.id !== id, sets: e.sets, reps: e.reps, log: (P.fichaLog||[]).length, salva: JSON.stringify(state.fichaSalva) === JSON.stringify(P.workouts) }; }", ex['id'])
        confere('Aplicar: troca o exercício mantendo séries e repetições; registra no histórico da ficha', r['novo'] and r['sets'] == ex['sets'] and r['reps'] == ex['reps'] and r['log'] == 1 and r['salva'], r)
        await pg.evaluate("mtFichaDesfazer(); 1"); await pg.clock.run_for(200)
        confere('Desfazer volta exatamente ao que era', await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)") == f0 and await pg.evaluate("(state.modules.lift.plan.fichaLog||[]).length") == 0)
        await pg.evaluate("mtFichaAdiar('trocar_' + %r); 1" % ex['id'])
        confere('"Agora não": some por 7 dias', 'trocar' not in await pg.evaluate(SUG))
        await pg.evaluate("_faCfg().adiadas = {}; mtFichaNunca('trocar'); 1")
        confere('"Não sugerir isso": some de vez; "Voltar a receber" traz de volta', 'trocar' not in await pg.evaluate(SUG) and await pg.evaluate("mtFichaReativa(); mtFichaSugestoes().some(s=>s.tipo==='trocar')"))
        # semana de recuperação
        # RC 24: contam semanas EFETIVAS de treino — 7 semanas com sessões de musculação (sem pausa de 10+ dias)
        await pg.evaluate("""(()=>{ const d = 864e5, n = Date.now(); state.modules.lift.plan.fichaEm = n - 7*7*d; const w = state.modules.lift.plan.workouts[0];
          for(let s = 0; s < 7; s++) state.modules.lift.history.push({ id:w.k, name:w.name, at:n - s*7*d - 3*d, module:'lift', duration:50, exercisesDone:[] });
          state.modules.lift.history.sort((a,b)=>a.at - b.at); return 1; })()""")
        S = await pg.evaluate(SUG)
        confere('7 semanas de treino sem semana leve: propõe semana de recuperação', 'recuperar' in S, S)
        sp0 = await pg.evaluate("(()=>{ const w = state.modules.lift.plan.workouts.find(w=>w.dayIdx===getDayIdx()) || state.modules.lift.plan.workouts[0]; state.ui.selectedSession = w.k; return { id:w.exercises[0].id, n: seriesPlanejadas(w.exercises[0].id) }; })()")
        await pg.evaluate("mtFichaAplicar(mtFichaSugestoes().find(s=>s.tipo==='recuperar').id); goTab('sessions'); 1"); await pg.clock.run_for(400)
        r = await pg.evaluate("(id)=>({ n: seriesPlanejadas(id), banner: !!document.getElementById('fa-rec'), ficha: JSON.stringify(state.modules.lift.plan.workouts) })", sp0['id'])
        confere('Aplicar: 1 série a menos por 7 dias, aviso em Treinos, ficha salva intacta', r['n'] == max(1, sp0['n'] - 1) and r['banner'] and r['ficha'] == f0, [r['n'], sp0, r['banner']])
        await pg.evaluate("state.modules.lift.plan.fichaAjuste.ate = Date.now() - 1000; renderSessions(); 1"); await pg.clock.run_for(200)
        confere('no fim dos 7 dias volta sozinha ao normal', await pg.evaluate("(id)=>seriesPlanejadas(id)", sp0['id']) == sp0['n'] and not await pg.evaluate("!!state.modules.lift.plan.fichaAjuste"))
        # renovar acessórios
        # RC 24: 9 semanas EFETIVAS de treino (as 7 de antes + mais 2)
        await pg.evaluate("""(()=>{ const d = 864e5, n = Date.now(); const P = state.modules.lift.plan; P.fichaEm = n - 9*7*d; P.fichaLog = []; const w = P.workouts[0];
          [7, 8].forEach(s=>state.modules.lift.history.push({ id:w.k, name:w.name, at:n - s*7*d - 3*d, module:'lift', duration:50, exercisesDone:[] }));
          state.modules.lift.history.sort((a,b)=>a.at - b.at); return 1; })()""")
        s = await pg.evaluate("mtFichaSugestoes().find(s=>s.tipo==='renovar')")
        confere('9 semanas de treino com a ficha igual: propõe renovar só o último exercício de cada treino', s and all(t['exId'] == next(w for w in s['trocas'] if w['w'] == t['w'])['exId'] for t in s['trocas']) and len(s['antes']) == len(s['depois']) >= 1, s)
        ult = await pg.evaluate("state.modules.lift.plan.workouts.map(w=>[w.k, w.exercises[0].id, w.exercises[w.exercises.length-1].id])")
        await pg.evaluate("mtFichaAplicar(mtFichaSugestoes().find(s=>s.tipo==='renovar').id); 1")
        r = await pg.evaluate("state.modules.lift.plan.workouts.map(w=>[w.k, w.exercises[0].id, w.exercises[w.exercises.length-1].id])")
        trocados = {t['w'] for t in s['trocas']}
        confere('renovar: troca o último exercício dos treinos propostos e mantém o principal', all(a[1] == c[1] for a, c in zip(ult, r)) and all((a[2] != c[2]) == (a[0] in trocados) for a, c in zip(ult, r)), [ult, r])
        await pg.evaluate("mtFichaDesfazer(); 1")
        # equilíbrio
        await pg.evaluate("""(()=>{ const P = state.modules.lift.plan; window.__fw = JSON.stringify(P.workouts); P.workouts.forEach(w=>{ w.exercises = w.exercises.filter(e=>e.part !== 'Costas'); }); return 1; })()""")
        s = await pg.evaluate("mtFichaSugestoes().find(s=>s.tipo==='equilibrio')")
        confere('ficha com peito e sem costas: aponta o que falta', s and 'Costas' in s['titulo'], s)
        await pg.evaluate("mtFichaAplicar(mtFichaSugestoes().find(s=>s.tipo==='equilibrio').id); 1"); await pg.clock.run_for(200)
        confere('no equilíbrio, Aplicar só abre a Minha ficha (não escolhe por você)', await pg.evaluate("!!document.getElementById('fc')"))
        await pg.evaluate("mtFichaFechar(); state.modules.lift.plan.workouts = JSON.parse(window.__fw); 1")
        # Básico
        await pg.evaluate(BASICO)
        await pg.evaluate("document.getElementById('fa-card') && document.getElementById('fa-card').remove(); goTab('plan'); renderPlan(); 1"); await pg.clock.run_for(300)
        t = await pg.evaluate("(document.getElementById('fa-card')||{}).innerText || ''")
        confere('Básico: vê quantas sugestões existem e o que é o recurso, sem botão Aplicar', 'sugest' in t and 'Ver no Premium' in t and 'Aplicar' not in t, t[:300])
        f1 = await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)")
        await pg.evaluate("mtFichaAplicar(mtFichaSugestoes()[0].id); 1"); await pg.clock.run_for(200)
        confere('Básico: Aplicar não muda nada (mostra o Premium)', await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)") == f1)
        confere('Básico: o assistente não puxa sugestão de ficha', await pg.evaluate("!(mtMaObservacao(true)||[]).some(o=>o.tipo==='ficha')"))
        await pg.evaluate("closeModal(); " + PREMIUM)
        o = await pg.evaluate("(mtMaObservacao(true)||[]).find(o=>o.tipo==='ficha')")
        confere('Premium: o assistente traz a sugestão com antes/depois e Aplicar', o and 'Aplicar' in await pg.evaluate("(o)=>mtMaObsHTML(o)", o), o)
        await pg.evaluate("mtMaProDefine('ficha', false); 1")
        confere('Iniciativa do assistente › "Sugestões para a Minha ficha" desligada: não puxa', await pg.evaluate("!(mtMaObservacao(true)||[]).some(o=>o.tipo==='ficha')"))
        await pg.evaluate("mtMaProDefine('ficha', true); 1")

        print('2. Sua evolução')
        r = await pg.evaluate("[mt1rm(100,1), Math.round(mt1rm(80,10)*100)/100, mt1rm(0,10)]")
        confere('força estimada (Epley): 100×1 = 100; 80×10 ≈ 106,67; sem carga = 0', r == [100, 106.67, 0], r)
        await pg.evaluate("""(()=>{ const d = 864e5; state.progress['teste-evo'] = [{ date:Date.now()-40*d, sets:[{peso:20, reps:10}] }, { date:Date.now()-20*d, sets:[{peso:22, reps:10}] }, { date:Date.now()-2*d, sets:[{peso:25, reps:10}] }];
          state.progress['teste-curto'] = [{ date:Date.now()-5*d, sets:[{peso:20, reps:10}] }, { date:Date.now()-1*d, sets:[{peso:30, reps:10}] }]; return 1; })()""")
        L = await pg.evaluate("mtEvolucaoExercicios()")
        e = next((x for x in L if x['id'] == 'teste-evo'), None)
        confere('compara o começo com as últimas sessões: 20 → 25 kg × 10 = +25%', e and e['pct'] == 25 and e['ini']['kg'] == 20 and e['fim']['kg'] == 25, e)
        confere('menos de 14 dias de registro não entra', not any(x['id'] == 'teste-curto' for x in L))
        r = await pg.evaluate("(()=>{ const d = new Date(); const a = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); const ant = state.progress; state.progress = { x:[{ date:a - 10*864e5, sets:[{peso:20,reps:10}] }, { date:a + 864e5, sets:[{peso:22,reps:10}] }, { date:a + 2*864e5, sets:[{peso:21,reps:10}] }] }; const M = mtEvolucaoMes(); state.progress = ant; return M.atual.recs; })()")
        confere('recordes do mês: conta só a sessão que passou de tudo o que veio antes', r == 1, r)
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(400)
        confere('cartão "Sua evolução" no topo do Progresso', await pg.evaluate("/Sua evolução/i.test((document.getElementById('ev-card')||{}).innerText||'')"))
        await pg.evaluate("mtEvolucaoAbrir(); 1"); await pg.clock.run_for(200)
        n = await pg.evaluate("document.querySelectorAll('#ev .ev-ex').length")
        confere('Premium: todos os exercícios, mês comparado e equilíbrio muscular', n == len(L) and await pg.evaluate("document.querySelectorAll('#ev .ev-eq').length > 0 && /vs\\. mês passado|igual ao mês passado/.test(document.getElementById('ev').innerText)"), n)
        await pg.evaluate("closeModal(); " + BASICO + "; mtEvolucaoAbrir(); 1"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ n: document.querySelectorAll('#ev .ev-ex').length, lock: /no Premium/.test(document.getElementById('ev').innerText), eq: document.querySelectorAll('#ev .ev-eq').length })")
        confere('Básico: vê o exercício que mais evoluiu e o resumo do mês; o resto mostra o Premium', r['n'] == 1 and r['lock'] and r['eq'] == 0, r)
        await pg.evaluate("closeModal(); " + PREMIUM + "; openPlanos(); 1"); await pg.clock.run_for(300)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('tabela de planos mostra Ficha assistida e Sua evolução', 'Ficha assistida' in t and 'Sua evolução' in t, t[:800])
        await pg.evaluate("closeModal(); 1")
        confere('assistente: "estou evoluindo?" leva à Sua evolução', await pg.evaluate("maInterpret('estou evoluindo?') === 'evolucao_forca' && /Ver Sua evolução/.test(MA_ANSWERS.evolucao_forca())"))

        print('3. Início: cartão do Peso sem espaço vazio')
        await pg.evaluate("(()=>{ const d = 864e5, n = Date.now(); state.weights = [30, 20, 10, 3].map((x,i)=>({ date:n - x*d, weight:[84, 83.2, 82.5, 82][i] })); delete state.user.profile.metaPeso; state.inicioOcultos = []; state.prefs.rc26Peso = Date.now(); goTab('home'); renderHome(); return 1; })()");   # RC 26: o cartão do peso saiu do padrão; aqui ele é religado em Personalizar início await pg.clock.run_for(400)
        r = await pg.evaluate("(()=>{ const m = document.querySelector('#home-metrics .met[onclick*=\"add-weight\"]'); const c = m && m.querySelector('.mp-curva'); return { cls: m && m.classList.contains('met-peso2'), curva: !!c, larg: c ? Math.round(c.getBoundingClientRect().width) : 0, cols: m ? getComputedStyle(m).gridTemplateColumns : '' }; })()")
        confere('Peso usa a largura: curva das últimas pesagens à direita', r['cls'] and r['curva'] and r['larg'] > 100 and len(r['cols'].split()) == 2, r)
        await pg.evaluate("mtMetaPesoSalvar(78, Date.now() + 70*864e5); renderHome(); 1"); await pg.clock.run_for(300)
        confere('com meta de peso: mostra a meta e a barra no mesmo cartão', await pg.evaluate("/Meta 78 kg/.test((document.querySelector('#home-metrics .mp-dir')||{}).textContent||'') && !!document.querySelector('#home-metrics .mp-bar i')"))
        await pg.evaluate("state.weights = state.weights.slice(-1); mtMetaPesoRemover(); renderHome(); 1"); await pg.clock.run_for(300)
        confere('só 1 pesagem: convida a registrar outra (sem gráfico vazio)', await pg.evaluate("!document.querySelector('#home-metrics .mp-curva') && /Registre outra pesagem/.test((document.querySelector('#home-metrics .mp-dir')||{}).textContent||'')"))

        print('4. Integridade')
        confere('sem erros de página', not err, err[:5])
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
