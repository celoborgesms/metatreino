#!/usr/bin/env python3
# 2027 RC 24 — confiabilidade: evolução com histórico completo e força estimada confiável, equilíbrio por semana
# treinada, semanas efetivas na ficha assistida, esforço repetido na progressão, abertura de Natal só no tema.
# Uso: python3 testes/rc24.py [URL]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
# exercício de teste: sessões em dias atrás (lista de (dias, [(kg, reps), ...]))
SESS = """([id, L])=>{ const d = 864e5, n = Date.now(); state.progress[id] = L.map(([dd, ss])=>({ date: n - dd*d, sets: ss.map(([kg, r])=>({ peso:kg, reps:r })) })); return 1; }"""
EV = "(id)=>{ _evFonteCache = null; const x = mtEvolucaoExercicios().find(x=>x.id === id); return x ? { pct:x.pct, conf:x.conf, ses:x.sessoes, dias:x.dias, ini:x.ini, fim:x.fim, pausa:x.pausaSem, adapt:x.adaptacao, maior:x.maior, de:x.de } : null; }"
async def pagina(ctx, uid, quando='2026-12-05T10:00:00-03:00', init='', espera=5000):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando); await pg.add_init_script(USER % (uid, uid) + init)
    await pg.goto(URL); await pg.clock.run_for(espera)
    return pg, err
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg, err = await pagina(ctx, 'r24')
        await pg.evaluate("mtSemente({semanas:3})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; state.active = 'lift'; 1")

        print('1. Força estimada confiável')
        await pg.evaluate(SESS, ['t-a', [[30, [[40, 8]]], [10, [[42, 8]]]]])
        confere('2 sessões: não aparece (falta base)', await pg.evaluate(EV, 't-a') is None)
        await pg.evaluate(SESS, ['t-b', [[30, [[40, 8]]], [20, [[42, 8]]], [5, [[45, 8]]]]])
        r = await pg.evaluate(EV, 't-b')
        confere('3 sessões em 25 dias: aparece com "poucos registros" e % arredondado de 5 em 5', r and r['conf'] == 'baixa' and r['pct'] % 5 == 0, r)
        # 7 sessões em 60 dias; 1ª sessão ruim (35 kg) não infla: começo = melhor das 2 primeiras (40×8)
        await pg.evaluate(SESS, ['t-c', [[60, [[35, 8]]], [52, [[40, 8]]], [45, [[41, 8]]], [30, [[42, 8]]], [20, [[44, 8]]], [10, [[45, 8]]], [3, [[46, 8]]]]])
        r = await pg.evaluate(EV, 't-c')
        confere('6+ sessões em 6+ semanas: confiança boa', r and r['conf'] == 'boa' and r['ses'] == 7, r)
        confere('começo = melhor das 2 primeiras sessões (40 kg, não os 35 da 1ª); agora = melhor das 3 últimas (46 kg)', r and r['ini']['kg'] == 40 and r['fim']['kg'] == 46 and r['pct'] == 15, r)
        # séries de 15 repetições não entram na força estimada (Epley superestima), mas a maior carga real aparece
        await pg.evaluate(SESS, ['t-d', [[50, [[20, 15], [30, 8]]], [40, [[30, 8]]], [30, [[31, 8]]], [20, [[31, 8]]], [10, [[32, 8]]], [2, [[50, 15], [33, 8]]]]])
        r = await pg.evaluate(EV, 't-d')
        confere('séries com 13+ repetições ficam fora da estimativa; a maior carga real é mostrada à parte', r and r['fim']['kg'] == 33 and r['maior']['kg'] == 50 and r['maior']['reps'] == 15, r)
        await pg.evaluate(SESS, ['t-e', [[90, [[40, 8]]], [85, [[41, 8]]], [80, [[42, 8]]], [40, [[40, 8]]], [30, [[42, 8]]], [20, [[43, 8]]], [10, [[44, 8]]]]])
        r = await pg.evaluate(EV, 't-e')
        confere('pausa de 5+ semanas entre sessões é informada', r and r['pausa'] >= 5, r)
        confere('mt1rm: 1 rep = a própria carga; 13+ reps = sem estimativa', await pg.evaluate("mt1rm(100,1) === 100 && mt1rm(50,13) === 0 && Math.round(mt1rm(40,10)*10)/10 === 53.3"))

        print('2. Histórico completo (arquivo anual)')
        await pg.evaluate("(()=>{ ['t-a','t-b','t-c','t-d','t-e'].forEach(k=>delete state.progress[k]); state.arquivo = Object.assign({}, state.arquivo, { docs:['2026-S20'] }); _evFonteCache = null; return 1; })()")
        await pg.evaluate(SESS, ['t-arq', [[60, [[50, 8]]], [40, [[52, 8]]], [20, [[54, 8]]], [5, [[55, 8]]]]])
        await pg.evaluate("mtEvolucaoAbrir(); 1"); await pg.clock.run_for(300)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('com arquivo e sem carregar: diz que considerou os últimos 90 dias e oferece incluir o histórico completo', 'Considerando os últimos 90 dias' in t and 'Incluir o histórico completo' in t, t[:700])
        confere('a tela não diz "desde o início" quando usou só parte dos registros', 'desde o início' not in t.lower())
        # arquivo: sessões de 200 e 150 dias atrás (formato do arquivo: valores em JSON)
        await pg.evaluate("""(()=>{ const d = 864e5, n = Date.now(); const p1 = { date:n-200*d, sets:[{peso:30, reps:8}] }, p2 = { date:n-150*d, sets:[{peso:32, reps:8}] };
          window.arqCarregar = async ()=>{ _arqMem = { uid: uidDados(), em: Date.now(), docs: { '2026-S20': { lift:{}, run:{}, resumo:{}, prog:{ 't-arq': { [p1.date]: JSON.stringify(p1), [p2.date]: JSON.stringify(p2) } } } } }; return _arqMem; };
          return 1; })()""")
        await pg.evaluate("document.querySelector('.ev-fonte .btn').click(); 1"); await pg.clock.run_for(800)
        r = await pg.evaluate(EV, 't-arq')
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('carregado sob demanda: a evolução passa a começar no arquivo (200 dias, 30 kg)', r and r['ini']['kg'] == 32 and r['ses'] == 6 and r['dias'] >= 190, r)
        confere('e informa o período real considerado, com o arquivo', 'Período considerado' in t and 'arquivo anual' in t, t[:600])
        confere('sem duplicar: mesma sessão no aparelho e no arquivo conta uma vez', await pg.evaluate("(()=>{ const n = Date.now(), d = 864e5; const L = state.progress['t-arq']; const dup = JSON.parse(JSON.stringify(L[0])); _arqMem.docs['2026-S20'].prog['t-arq'][dup.date] = JSON.stringify(dup); _evFonteCache = null; return mtEvolucaoExercicios().find(x=>x.id==='t-arq').sessoes === 6; })()"))
        await pg.evaluate("closeModal(); 1")

        print('3. Equilíbrio por semana treinada')
        await pg.evaluate("""(()=>{ const d = 864e5, n = Date.now(); window.__pg = state.progress; state.progress = {};
          const exP = state.modules.lift.plan.workouts.flatMap(w=>w.exercises).find(e=>e.part === 'Peito');
          state.progress[exP.id] = [{ date:n-2*d, sets:Array(12).fill({peso:20, reps:10}) }]; window.__exP = exP; return 1; })()""")
        r = await pg.evaluate("(()=>{ const E = mtEquilibrio(); return { s:E.semanas, p:E.poucas }; })()")
        confere('só 1 semana com treino nas últimas 4: não classifica ninguém como abaixo', r['s'] == 1 and r['p'] is True, r)
        await pg.evaluate("(()=>{ const d = 864e5, n = Date.now(); state.progress[__exP.id].push({ date:n-16*d, sets:Array(12).fill({peso:20, reps:10}) }); return 1; })()")
        r = await pg.evaluate("(()=>{ const E = mtEquilibrio(); return { s:E.semanas, p:E.poucas, peito:(E.find(e=>e.grupo === 'Peito')||{}).porSemana }; })()")
        confere('2 semanas treinadas em 4: média por semana TREINADA (24 séries ÷ 2 = 12, não ÷ 4 = 6)', r['s'] == 2 and not r['p'] and r['peito'] == 12, r)
        await pg.evaluate("mtEvolucaoAbrir(); 1"); await pg.clock.run_for(300)
        confere('a tela explica que semanas paradas não entram na conta', 'semanas paradas não entram' in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        await pg.evaluate("closeModal(); state.progress = window.__pg; 1")

        print('4. Ficha assistida: semanas efetivas de treino')
        await pg.evaluate("window.__faSemTela = true; mtFichaAbrir(); mtFichaSalvar(); 1"); await pg.clock.run_for(300)
        CEN = """(sem)=>{ const d = 864e5, n = Date.now(); const P = state.modules.lift.plan; P.fichaEm = n - 12*7*d; P.fichaLog = []; delete P.fichaAjuste;
          const w = P.workouts[0]; state.modules.lift.history = sem.map(s=>({ id:w.k, name:w.name, at:n - s*7*d - 2*d, module:'lift', duration:50, exercisesDone:[] })).sort((a,b)=>a.at-b.at);
          state.relatosCansaco = []; mtProntidaoLimpa(); return mtFichaSugestoes().map(s=>s.tipo); }"""
        r = await pg.evaluate(CEN, [0, 1, 2, 3, 4, 5])
        confere('6 semanas seguidas com treino: sugere semana de recuperação', 'recuperar' in r, r)
        r = await pg.evaluate(CEN, [0, 1, 2])
        confere('ficha há 12 semanas mas só 3 com treino: NÃO sugere recuperação (semana parada não conta)', 'recuperar' not in r, r)
        r = await pg.evaluate(CEN, [0, 1, 5, 6, 7, 8, 9])
        confere('pausa de 3 semanas no meio funciona como descanso: a contagem recomeça depois dela', 'recuperar' not in r, r)
        r = await pg.evaluate(CEN, [0, 1, 2, 3, 5, 7, 9, 11])
        confere('renovar: 8 semanas EFETIVAS de treino', 'renovar' in r, r)
        r = await pg.evaluate(CEN, [0, 2, 4, 6, 8, 10])
        confere('renovar: 12 semanas de calendário mas 6 com treino ainda não renova', 'renovar' not in r, r)

        print('5. Esforço do treino repetido')
        await pg.evaluate("mtFichaSair(); 1"); await pg.clock.run_for(200)
        LIM = """(rpes)=>{ const d = 864e5, n = Date.now(); const w = state.modules.lift.plan.workouts[0]; const ex = w.exercises.find(e=>!exUsaTempo(e.id) && !exCargaOpcional(e.id));
          state.modules.lift.history = rpes.map((r, i)=>({ id:w.k, name:w.name, at:n - (rpes.length - i)*3*d, module:'lift', duration:50, rpe:r, exercisesDone: i === 0 ? [{ id:ex.id, name:ex.name, part:ex.part, sets:3, best:'40kg×12' }] : [] }));
          window.__exL = ex; window.__wL = w; window.__t0 = n - rpes.length*3*d; return !!mtTreinoNoLimite(w.k); }"""
        confere('uma resposta isolada (10) não marca o treino como no limite', await pg.evaluate(LIM, [6, 7, 10]) is False)
        confere('2 das 3 últimas em 9–10 e a última 8+: treino no limite', await pg.evaluate(LIM, [9, 7, 10]) is True)
        confere('a última sessão foi tranquila (6): não está no limite', await pg.evaluate(LIM, [10, 9, 6]) is False)
        # o exercício foi feito por último numa sessão tranquila (6), mas as sessões seguintes do MESMO treino foram 9 e 10:
        # a dica do exercício sozinha mandaria subir; com o padrão do treino, mantém
        await pg.evaluate(LIM, [6, 9, 10])
        h = await pg.evaluate("""(()=>{ const ex = __exL; const R = repRangeFor(ex.id); const d = 864e5; const antes = state.progress[ex.id];
          state.progress[ex.id] = [__t0 - 4*d, __t0].map(t=>({ date: t, sets:[{peso:40, reps:R.hi}, {peso:40, reps:R.hi}, {peso:40, reps:R.hi}] }));
          state.modules.lift.history.forEach(h=>{ h.rpe = h.rpe; }); mtProntidaoLimpa();
          const P0 = window.mtProntidao; window.mtProntidao = ()=>({ nivel:'boa', tem:true, motivos:[], titulo:'', txt:'' });   // RC 29.1: isola a regra da RC 24 (a prontidão também seguraria)
          let h = null; try{ h = smartProgressionHint(ex.id); } finally { window.mtProntidao = P0; if(antes) state.progress[ex.id] = antes; else delete state.progress[ex.id]; } return h; })()""")
        confere('treino no limite: a dica de "subir carga" vira "mantenha a carga hoje", com os números', h and h['cls'] != 'card-ok' and 'mantenha a carga' in h['txt'] and '6, 9, 10' in h['txt'], h)
        h0 = await pg.evaluate("""(()=>{ const ex = __exL; const R = repRangeFor(ex.id); const d = 864e5; const antes = state.progress[ex.id]; const f = window.mtTreinoNoLimite; window.mtTreinoNoLimite = ()=>null; const C0 = window.cicloAtual; window.cicloAtual = ()=>null; const P0 = window.mtProntidao; window.mtProntidao = ()=>({ nivel:'boa', tem:true, motivos:[], titulo:'', txt:'' });
          state.progress[ex.id] = [__t0 - 4*d, __t0].map(t=>({ date: t, sets:[{peso:40, reps:R.hi}, {peso:40, reps:R.hi}, {peso:40, reps:R.hi}] }));
          let h = null; try{ h = smartProgressionHint(ex.id); } finally { window.mtTreinoNoLimite = f; window.cicloAtual = C0; window.mtProntidao = P0; if(antes) state.progress[ex.id] = antes; else delete state.progress[ex.id]; } return h; })()""")
        hp = await pg.evaluate("(()=>{ mtProntidaoLimpa(); return mtProntidao(); })()")
        confere('RC 29.1: com 9 e 10 nas 2 últimas musculações, a prontidão também segura (coerência)', hp['nivel'] != 'boa', hp)
        confere('controle: sem o padrão do treino, a mesma dica mandaria subir (a RC 24 é que segura)', h0 and h0['cls'] == 'card-ok', h0)
        r = await pg.evaluate("(()=>{ Object.keys(localStorage).filter(k=>k.startsWith('mt_ma_')).forEach(k=>localStorage.removeItem(k)); return mtMaObservacao(true).map(o=>o.tipo); })()")
        confere('o Meta Assistente comenta o treino no limite', 'limite' in r, r)
        confere('o texto do assistente tem os números e o botão para ver o treino', await pg.evaluate("(()=>{ const o = mtMaObservacao(true).find(o=>o.tipo==='limite'); const t = mtMaObsHTML(o); return /6, 9, 10/.test(t) && /Ver o treino/.test(t); })()"))
        confere('chave própria na Iniciativa do assistente', await pg.evaluate("MA_PRO_ITENS.some(x=>x[0] === 'limite')"))
        await pg.evaluate("mtMaProDefine('limite', false); 1")
        confere('desligada, a observação não aparece', 'limite' not in await pg.evaluate("mtMaObservacao(true).map(o=>o.tipo)"))
        confere('sem erros de página', not err, err[:5])
        await pg.close()

        print('6. Abertura de Natal só no tema de Natal')
        # aparelho com tema Ardósia e uma configuração antiga da temporada ("Natal ativo"); o "manter meu tema"
        # foi escolhido em outro aparelho e só chega da nuvem depois do login — o caso relatado
        c2 = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg, err = await pagina(c2, 'r24n', '2026-12-10T10:00:00-03:00', espera=700, init="try{ if(!sessionStorage.getItem('r24i')){ localStorage.setItem('metatreino_theme','ardosia'); localStorage.setItem('mt_saz_tema', JSON.stringify({ c:2026, recusa:false, semAno:false, ativo:true, aplicado:{ natal:true }, aviso:{} })); sessionStorage.setItem('r24i','1'); } }catch(e){}")
        r = await pg.evaluate("(()=>{ const a = document.getElementById('mt-abertura'); return { saz: !!(a && a.classList.contains('saz-temp')), tema: document.documentElement.getAttribute('data-theme') }; })()")
        # RC 25.1: a abertura começa neutra e só ganha a cena quando o tema FINAL (resolvido pela conta) é o Natal
        confere('RC 25.1: a cena de Natal na abertura acompanha o tema final (nunca Natal em outro tema)', r['saz'] == (r['tema'] == 'natal'), r)
        await pg.close()
        pg, err = await pagina(c2, 'r24n', '2026-12-11T10:00:00-03:00', espera=700, init="try{ localStorage.setItem('metatreino_theme','natal'); }catch(e){}")
        r = await pg.evaluate("(()=>{ const a = document.getElementById('mt-abertura'); return { tema: document.documentElement.getAttribute('data-theme'), saz: !!(a && a.classList.contains('saz-temp')) }; })()")
        confere('no tema de Natal: a abertura de Natal aparece', r['tema'] == 'natal' and r['saz'] is True, r)
        await pg.close(); await c2.close()
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
