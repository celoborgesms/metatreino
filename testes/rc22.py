#!/usr/bin/env python3
# 2027 RC 22 — sono e alimentação fora, conquistas enxutas (especial do Painel intacta), Minha ficha e bi-set.
# Uso: python3 testes/rc22.py [URL]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'r22', displayName:'Aluno', email:'r22@example.com', emailVerified:true};"
VARRE = """(async()=>{ const out = {}; for(const t of ['home','sessions','perf','history','profile','challenges']){ goTab(t); await new Promise(r=>setTimeout(r,250));
  const id = 'scr-' + t; out[t] = [...new Set([...document.querySelectorAll('#' + id + ' *')].filter(e=>e.offsetParent && !e.children.length && /\\bsono\\b|água|alimenta|refeiç|cardáp|nutri|hidrata/i.test(e.textContent)).map(e=>e.textContent.trim().slice(0,60)))]; }
  goTab('home'); return out; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-12-05T09:00:00-03:00'); await pg.add_init_script(USER)   # sábado
        await pg.goto(URL); await pg.clock.run_for(5000)
        await pg.evaluate("mtSemente({semanas:3})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; state.active = 'lift'; goTab('home'); 1")

        print('1. Sono e alimentação fora do app')
        r = await pg.evaluate("({ ib: INICIO_BLOCOS.map(b=>b.k), pb: PERF_BLOCOS.map(b=>b.k), rec: Object.keys(MT_RECURSOS), chips: MA_SUGGESTIONS.map(s=>s.key) })")
        confere('Início e Progresso sem blocos de sono/alimentação', not any(k in r['ib'] for k in ('sono','alimentacao')) and 'sono' not in r['pb'], r)
        confere('Premium sem "Plano alimentar" e "PDF do plano alimentar"', 'alimentacao' not in r['rec'] and 'pdfAlimentacao' not in r['rec'], r['rec'])
        confere('assistente sem atalhos de água/sono/comida', not any(k in r['chips'] for k in ('agua','sono','comer_treino','plano_alimentar')), r['chips'])
        v = await pg.evaluate(VARRE)
        confere('nenhuma tela principal fala de sono, água ou alimentação', all(not x for x in v.values()), v)
        await pg.evaluate("openNutri(); openAgua(); openSono(); 1"); await pg.clock.run_for(300)
        confere('entradas antigas (cardápio, água, sono) só avisam que saíram', await pg.evaluate("!document.querySelector('#modal-back.on') || !/card[áa]pio|litros|noite/i.test(document.getElementById('modal-inner').innerText)"))
        r = await pg.evaluate("maTryCommand('bebi 500 ml de água')")
        confere('"bebi 500 ml de água": explica que saiu, não registra', r and 'saíram' in r['msg'] and not await pg.evaluate("'agua' in state"), r)
        confere('pergunta de conhecimento continua ("quanta proteína por dia")', await pg.evaluate("typeof MA_ANSWERS.proteina === 'function'"))
        await pg.evaluate("state.sono = { n:{ '2026-12-01':{ x:1 } } }; state.agua = { '2026-12-01':1500 }; state.nutriLog = { a:1 }; state.nutriAval = { b:1 }; state.nutri = { objetivo:'x', familia:{ id:'ABC123', desde:1 } }; saveData(); 1")
        r = await pg.evaluate("({ sono: 'sono' in state, agua: 'agua' in state, log: 'nutriLog' in state, av: 'nutriAval' in state, nutri: state.nutri })")
        confere('dados antigos apagados da conta; do state.nutri fica só o grupo (treino em dupla)', not r['sono'] and not r['agua'] and not r['log'] and not r['av'] and r['nutri'] == {'familia':{'id':'ABC123','desde':1}}, r)
        await pg.evaluate("delete state.nutri; saveData(); goTab('profile'); 1"); await pg.clock.run_for(600)
        confere('Perfil › Meu grupo: "treino em dupla", sem cardápio', await pg.evaluate("!/card[áa]pio/i.test((document.getElementById('pf-casa-val')||{}).textContent||'')"))
        await pg.evaluate("openMinhaCasa(); 1"); await pg.clock.run_for(600)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('tela do grupo fala de treino junto e não de comida', 'treina junto' in t and not any(w in t.lower() for w in ('cardápio','refeiç','plano alimentar','compras')), t[:500])
        await pg.evaluate("closeModal(); goTab('home'); 1")

        print('2. Conquistas')
        r = await pg.evaluate("({ n: TROPHIES.length, ids: TROPHIES.map(t=>t.id) })")
        confere('30 conquistas (eram 101)', r['n'] == 30, r['n'])
        confere('saem as de curiosidade e as de sono/alimentação', not any(k in r['ids'] for k in ('capicua','friday13','halloween','sec_sono_diario','sec_agua_5','sec_prato_7')), r['ids'])
        confere('ficam marcos que valem (primeiro treino, sequência 30, Centurião, maratona…)', all(k in r['ids'] for k in ('first_workout','streak_30','lift_100','run_42k_run','century')))
        await pg.evaluate("state.trophies = ['first_workout','capicua','mes_2026_11','sec_agua_5']; state.trophyDates = { capicua:1, first_workout:2 }; saveData(); 1")
        r = await pg.evaluate("({ t: state.trophies, d: state.trophyDates })")
        confere('conquista removida sai da conta; as que ficam e as de desafio/temporada continuam', r['t'] == ['first_workout','mes_2026_11'] and 'capicua' not in r['d'] and r['d'].get('first_workout') == 2, r)
        await pg.evaluate("unlockTrophy('capicua'); 1")
        confere('conquista removida não volta a ser ganha', await pg.evaluate("!state.trophies.includes('capicua')"))
        confere('conquista especial do Painel (pedido de casamento) intacta', await pg.evaluate("['loadSpecialAward','checkSpecialAward','openSpecialAwardAdmin','saveSpecialAward','openSpecialTrophy'].every(f=>typeof window[f] === 'function')"))

        print('3. Minha ficha')
        auto0 = await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)")
        await pg.evaluate("goTab('plan'); 1"); await pg.clock.run_for(300)
        confere('entrada "Montar minha ficha" em Meu plano', await pg.evaluate("!!document.getElementById('fc-entrada')"))
        await pg.evaluate("document.getElementById('fc-entrada').click(); 1"); await pg.clock.run_for(200)
        n0 = await pg.evaluate("document.querySelectorAll('#fc .fc-tr').length")
        confere('começa a partir do plano atual', n0 == await pg.evaluate("state.modules.lift.plan.workouts.filter(w=>!w.cali).length"), n0)
        await pg.evaluate("mtFichaNovoTreino(); 1")
        r = await pg.evaluate("mtFichaSalvar()")
        confere('treino sem exercício não salva (com aviso)', r is False and 'sem exercícios' in await pg.evaluate("document.getElementById('fc-msg').textContent"))
        await pg.evaluate("""(()=>{ const t = 3; mtFichaEscolher(t, 'supino'); const it = document.querySelector('#fc-esc .fc-it:not([disabled])'); it.click();
          mtFichaEscolher(t, 'remada'); document.querySelector('#fc-esc .fc-it:not([disabled])').click(); mtFichaDia(t, 1); return 1; })()""")
        r = await pg.evaluate("mtFichaSalvar()")
        confere('dois treinos no mesmo dia não salva', r is False and 'mesm' in await pg.evaluate("document.getElementById('fc-msg').textContent") or 'Dois treinos' in await pg.evaluate("document.getElementById('fc-msg').textContent"))
        await pg.evaluate("mtFichaDia(3, 6); mtFichaEditaEx(3, 0); document.getElementById('fc-reps').value = '12-8'; mtFichaEditaOk(3, 0); 1")
        confere('faixa invertida de repetições é recusada', 'menor' in await pg.evaluate("document.getElementById('fc-msg').textContent"))
        await pg.evaluate("document.getElementById('fc-reps').value = '6-10'; document.getElementById('fc-sets').value = '3'; document.getElementById('fc-bi').checked = true; mtFichaEditaOk(3, 0); 1")
        r = await pg.evaluate("mtFichaSalvar()")
        P = await pg.evaluate("(()=>{ const P = state.modules.lift.plan; return { ficha:P.ficha, auto: !!(P.auto && P.auto.workouts.length), ws: P.workouts.map(w=>[w.k, w.dayIdx, w.exercises.length]), sab: P.workouts.find(w=>w.dayIdx===6) }; })()")
        confere('salva: ficha ativa, treinos por dia (A, B, C, D), plano anterior guardado', r is True and P['ficha'] and P['auto'] and [x[1] for x in P['ws']] == sorted(x[1] for x in P['ws']) and P['sab'] and len(P['sab']['exercises']) == 2, P)
        sab = P['sab']
        confere('exercício com séries, faixa e bi-set como escolhido', sab['exercises'][0]['sets'] == 3 and sab['exercises'][0]['reps'] == '6-10' and sab['exercises'][0].get('biset') is True and not sab['exercises'][1].get('biset'), sab['exercises'])
        f0 = await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)")
        await pg.evaluate("variarLiftExercises('semana'); regenLiftExercises(); rotacionarBlocoLift(); state.b33Fichas = false; b33CorrigeFichas(); regenAllPlans(); 1")
        confere('nada troca os exercícios sozinho (variação semanal, bloco, correção, regenerar)', await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)") == f0)
        r = await pg.evaluate("maApplyPain('Ombro')")
        confere('"estou com dor": avisa que a ficha não muda', 'Minha ficha' in r['msg'] and await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)") == f0, r['msg'][-200:])
        await pg.evaluate("state.user.pain = []; 1")
        r = await pg.evaluate("maApplySchedule('lift', [1,3,5])")
        confere('mudar dias pelo assistente: na ficha quem escolhe é você', 'Minha ficha' in r['msg'] and await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts)") == f0, r['msg'][:200])
        r = await pg.evaluate("evoLiftAplicar('avancado')")
        confere('subir de nível: atualiza o nível sem trocar a ficha', 'continua igual' in r and await pg.evaluate("state.modules.lift.setup.level === 'avancado' && JSON.stringify(state.modules.lift.plan.workouts)") == f0, r)
        await pg.evaluate("(()=>{ const w = document.getElementById('toast-wrap'); if(w) w.innerHTML = ''; toast('🔄 Semana nova: troquei os acessórios e mantive seus exercícios principais'); return 1; })()"); await pg.clock.run_for(100)
        confere('o aviso "troquei os acessórios" não aparece com ficha', 'troquei os acess' not in await pg.evaluate("(document.getElementById('toast-wrap')||{}).textContent || ''"))
        confere('assistente: "montar minha ficha" leva à ficha', await pg.evaluate("maInterpret('quero montar minha ficha') === 'minha_ficha' && /Minha ficha/.test(MA_ANSWERS.minha_ficha())"))

        print('4. Bi-set no treino')
        await pg.evaluate("state.ui.selectedSession = state.modules.lift.plan.workouts.find(w=>w.dayIdx===6).k; goTab('sessions'); 1"); await pg.clock.run_for(500)
        bd = await pg.evaluate("[...document.querySelectorAll('.bi-badge')].map(b=>b.textContent)")
        confere('os dois exercícios do par mostram o selo de bi-set', len(bd) == 2 and 'com' in bd[0] and 'depois de' in bd[1], bd)
        a, bb = sab['exercises'][0], sab['exercises'][1]
        await pg.evaluate("([id, nome])=>{ try{ stopRestTimer(); }catch(e){} openSetLog(id, nome); addSet(); curLog.entry.sets[0] = { peso:40, reps:8 }; concluirSerie(0); return 1; }", [a['id'], a['name']])
        await pg.clock.run_for(200)
        r = await pg.evaluate("({ desc: !!restTimerInt, ir: (document.querySelector('#bi-ir .btn')||{}).textContent || '' })")
        confere('1º do par: concluir a série NÃO inicia o descanso e mostra "Ir para …"', not r['desc'] and 'Ir para' in r['ir'], r)
        await pg.evaluate("document.querySelector('#bi-ir .btn').click(); 1"); await pg.clock.run_for(400)
        r = await pg.evaluate("({ ex: curLog && curLog.exId, salvo: (state.progress[%r]||[]).some(p=>!p.sid && p.sets.length) })" % a['id'])
        confere('"Ir para" salva o 1º e abre o 2º', r['ex'] == bb['id'] and r['salvo'], r)
        await pg.evaluate("addSet(); curLog.entry.sets[0] = { peso:30, reps:10 }; concluirSerie(0); 1"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ desc: !!restTimerInt, volta: (document.querySelector('#bi-ir .btn')||{}).textContent || '' })")
        confere('2º do par: descanso começa e aparece "← Voltar para …" (faltam séries no 1º)', r['desc'] and 'Voltar para' in r['volta'], r)
        await pg.evaluate("try{ stopRestTimer(); }catch(e){} closeSetLog(true); 1"); await pg.clock.run_for(300)

        print('5. Voltar ao plano automático')
        await pg.evaluate("mtFichaAbrir(); 1"); await pg.clock.run_for(200)
        await pg.evaluate("mtFichaSair(); 1"); await pg.clock.run_for(300)
        r = await pg.evaluate("({ ficha: !!state.modules.lift.plan.ficha, ws: JSON.stringify(state.modules.lift.plan.workouts), salva: !!state.fichaSalva })")
        confere('volta exatamente ao plano gerado de antes; a ficha fica guardada', not r['ficha'] and r['ws'] == auto0 and r['salva'], r['ficha'])
        await pg.evaluate("mtFichaAbrir(); 1"); await pg.clock.run_for(200)
        confere('"Usar a última ficha que salvei" aparece', await pg.evaluate("/Usar a última ficha/.test(document.getElementById('modal-inner').innerText)"))
        await pg.evaluate("mtFichaUsarSalva(); mtFichaSalvar(); 1"); await pg.clock.run_for(300)
        confere('reaplica a ficha salva', await pg.evaluate("!!state.modules.lift.plan.ficha && state.modules.lift.plan.workouts.some(w=>w.dayIdx===6)"))
        confere('histórico e recordes intactos com a ficha (o registro do bi-set está lá)', await pg.evaluate("(state.progress[%r]||[]).some(p=>p.sets.some(s=>s.peso===40))" % a['id']))

        print('6. Integridade')
        confere('sem erros de página', not err, err[:5])
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
