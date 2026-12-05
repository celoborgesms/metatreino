#!/usr/bin/env python3
# 2027 RC 20 · Etapa 2 — Meta Assistente: voz das personalidades, cumprimento por período, iniciativa e controle.
# Uso: python3 testes/rc20-e2-assistente.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'e2', displayName:'Aluno', email:'e2@example.com', emailVerified:true};"
# zera marcas do assistente neste aparelho, a conversa e o balão do dia
RESET = """(()=>{ Object.keys(localStorage).filter(k=>k.startsWith('mt_ma_')).forEach(k=>localStorage.removeItem(k)); try{ maThread = []; }catch(e){} state.ui.nudgeSeen = ''; try{ maNudgeAtivo = null; }catch(e){} try{ closeModal(); }catch(e){} return 1; })()"""
BOT = "maThread.filter(m=>m.who==='bot' && m.txt).map(m=>m.txt).join('\\n')"
# quinta-feira 03/12/2026 14h: ontem (quarta, dia 3) era o Treino B da musculação
async def abre(pg, espera=9000):
    await pg.evaluate("openAssistant(); 1"); await pg.clock.run_for(espera)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-12-03T14:00:00-03:00'); await pg.add_init_script(USER)
        await pg.goto(URL); await pg.clock.run_for(5000)
        await pg.evaluate("mtSemente({semanas:3})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        # ontem e hoje sem nenhum treino; sem pulos; sem férias; musculação ativa
        await pg.evaluate("""(()=>{ const h0 = new Date(); h0.setHours(0,0,0,0); const ont = h0.getTime() - 864e5;
          ['lift','run'].forEach(m=>{ const M = state.modules[m]; if(M) M.history = (M.history||[]).filter(h=>h.at < ont); });
          state.skips = []; state.relatosCansaco = []; state.vacation = null; state.active = 'lift'; state.prefs = state.prefs || {}; delete state.prefs.maProativo; delete state.prefs.maPersona; saveData(); return 1; })()""")
        plano0 = await pg.evaluate("JSON.stringify([state.modules.lift.plan, state.modules.run && state.modules.run.plan])")
        hist0 = await pg.evaluate("JSON.stringify([state.modules.lift.history, state.modules.run && state.modules.run.history])")
        await pg.evaluate(RESET)

        print('1. Observação: treino de ontem sem registro')
        o = await pg.evaluate("mtMaObservacao()")
        confere('detecta o Treino B de ontem', o and o['tipo'] == 'falta' and o['w']['k'] == 'B', o)
        await abre(pg)
        t = await pg.evaluate(BOT)
        confere('abertura cumprimenta com a voz do parceiro (padrão)', 'Boa tarde, <b>' in t and 'Que bom te ver' in t, t[:300])
        confere('abertura traz a observação com "Fazer hoje", "Hoje não" e "Não falar de faltas"', 'Notei que o <b>Treino B' in t and 'Fazer hoje' in t and 'Hoje não' in t and 'Não falar de faltas' in t, t)
        confere('a cobrança genérica da semana (🟡/🔴) não aparece junto', '🟡' not in t and '🔴' not in t, t)
        confere('a observação não se repete: marcada como mostrada', await pg.evaluate("mtMaObservacao() === null || mtMaObservacao().tipo !== 'falta'"))
        await pg.evaluate("mtMaAcao('hojenao'); 1"); await pg.clock.run_for(4000)
        t = await pg.evaluate(BOT)
        confere('"Hoje não": responde e segue o plano', 'O plano segue normal' in t, t[-300:])
        await pg.evaluate("mtMaAcao('fazer','lift','B'); 1"); await pg.clock.run_for(800)
        r = await pg.evaluate("({ tab: state.ui.tab, sel: state.ui.selectedSession, modal: !!document.querySelector('#modal-back.on'), active: state.active })")
        confere('"Fazer hoje": fecha o assistente e abre o Treino B na aba Treinos', r['tab'] == 'sessions' and r['sel'] == 'B' and not r['modal'], r)
        confere('nada de plano ou histórico mudou com as observações', await pg.evaluate("JSON.stringify([state.modules.lift.plan, state.modules.run && state.modules.run.plan])") == plano0 and await pg.evaluate("JSON.stringify([state.modules.lift.history, state.modules.run && state.modules.run.history])") == hist0)
        await pg.evaluate("goTab('home'); 1")
        # condições que calam a observação
        await pg.evaluate(RESET)
        await pg.evaluate("(()=>{ const ont = new Date(); ont.setHours(0,0,0,0); state.skips = [{ at: ont.getTime() - 864e5, module:'lift', k:'B', dayIdx:3, planDay:3 }]; return 1; })()")
        confere('treino de ontem marcado como pulado: não é falta', await pg.evaluate("(mtMaObservacao(true).find(o=>o.tipo==='falta')) == null"))
        await pg.evaluate("state.skips = []; state.vacation = { active:true }; 1")
        confere('em férias: nenhuma falta', await pg.evaluate("(mtMaObservacao(true).find(o=>o.tipo==='falta')) == null"))
        await pg.evaluate("state.vacation = null; state.modules.run.history.push({ id:'X', name:'Corrida', at: Date.now() - 3600e3, duration:20, distance:3, module:'run' }); 1")
        confere('já treinou hoje: não puxa a falta de ontem', await pg.evaluate("(mtMaObservacao(true).find(o=>o.tipo==='falta')) == null"))
        await pg.evaluate("state.modules.run.history.pop(); 1")

        print('2. Personalidades com voz diferente')
        vozes = {}
        for k in ('parceiro', 'direto', 'calmo', 'analitico'):
            await pg.evaluate(RESET); await pg.evaluate(f"state.prefs.maPersona = '{k}'; 1")
            await abre(pg)
            vozes[k] = await pg.evaluate(BOT)
            await pg.evaluate("closeAssistant(); 1")
        confere('direto: "Vamos ao que importa", sem 👋 e com as duas opções', 'Vamos ao que importa' in vozes['direto'] and '👋' not in vozes['direto'] and 'Duas opções' in vozes['direto'], vozes['direto'][:600])
        confere('calmo: "Que bom que você passou por aqui" e "imprevistos acontecem"', 'passou por aqui' in vozes['calmo'] and 'imprevistos acontecem' in vozes['calmo'], vozes['calmo'][:600])
        confere('analítico: "Resumo com base nos seus registros" e números do plano da semana', 'Resumo com base nos seus registros' in vozes['analitico'] and 'Plano da semana:' in vozes['analitico'], vozes['analitico'][:700])
        confere('as quatro aberturas são diferentes entre si', len(set(vozes.values())) == 4)
        ex = await pg.evaluate("Object.keys(MA_VOZ).map(k=>MA_VOZ[k].falta('Treino B', {feitos:1, previstos:2}))")
        confere('a mesma observação tem texto próprio em cada personalidade', len(set(ex)) == 4, ex)
        await pg.evaluate("delete state.prefs.maPersona; 1")

        print('3. Cumprimento uma vez por período')
        await pg.evaluate(RESET)
        await pg.clock.set_system_time('2026-12-03T17:40:00-03:00')
        await abre(pg); await pg.evaluate("closeAssistant(); 1")
        n1 = await pg.evaluate("maThread.filter(m=>m.who==='bot').length")
        await abre(pg, 5000)
        n2 = await pg.evaluate("maThread.filter(m=>m.who==='bot').length")
        confere('reabrir no mesmo período: não cumprimenta de novo', n2 == n1, [n1, n2])
        await pg.evaluate("closeAssistant(); 1")
        await pg.clock.set_system_time('2026-12-03T18:10:00-03:00')
        await abre(pg, 6000)
        t = await pg.evaluate("maThread.filter(m=>m.who==='bot').slice(-3).map(m=>m.txt).join(' ')")
        confere('período novo com a conversa retomada: chega "Boa noite" curto', 'Boa noite' in t and await pg.evaluate("maThread.filter(m=>m.who==='bot').length") > n2, t[:300])
        await pg.evaluate("closeAssistant(); 1")
        await pg.clock.set_system_time('2026-12-03T22:30:00-03:00')   # conversa expirou (3 h), mesmo período
        await abre(pg)
        t = await pg.evaluate(BOT)
        confere('conversa nova no mesmo período: "De volta", sem repetir "Boa noite"', 'De volta, <b>' in t and 'Boa noite' not in t, t[:300])
        await pg.evaluate("closeAssistant(); 1")
        await pg.evaluate("mtMaProDefine('saud', false); 1")
        await pg.clock.set_system_time('2026-12-04T08:30:00-03:00'); await pg.evaluate(RESET)
        await pg.evaluate("maThread = [{who:'bot', txt:'conversa anterior'}]; maSaveThread(); 1")
        await abre(pg, 5000)
        confere('cumprimento desligado: conversa retomada sem "Bom dia"', 'Bom dia' not in await pg.evaluate(BOT))
        await pg.evaluate("closeAssistant(); mtMaProDefine('saud', true); 1")
        await pg.clock.set_system_time('2026-12-03T14:30:00-03:00')

        print('4. Balão do botão do assistente')
        await pg.evaluate(RESET)
        n = await pg.evaluate("(()=>{ const n = maNudge(); return n && { text:n.text, tone:n.tone, obs: n._obs && n._obs.tipo }; })()")
        if n and n['tone'] != 'curio' and not n.get('obs'):
            confere('balão: aviso mais importante do app tem prioridade (' + str(n['tone']) + ')', True)
        else:
            confere('balão mostra a observação em texto curto', n and n.get('obs') == 'falta' and 'ficou sem registro' in n['text'], n)
            await pg.evaluate("goTab('home'); updateFabNudge(); 1"); await pg.clock.run_for(300)
            await pg.evaluate("document.getElementById('fab-bubble').click(); 1"); await pg.clock.run_for(6000)
            t = await pg.evaluate(BOT)
            confere('tocar no balão abre direto na observação com os botões', 'Treino B' in t and 'Fazer hoje' in t, t[:400])
            confere('depois do balão a mesma observação não volta', await pg.evaluate("(mtMaObservacao()||{}).tipo !== 'falta'"))
            await pg.evaluate("closeAssistant(); 1")

        print('5. Outras observações')
        await pg.evaluate(RESET)
        await pg.evaluate("(()=>{ const h0 = new Date(); h0.setHours(0,0,0,0); state.skips = [{ at: h0.getTime() - 864e5, module:'lift', k:'B', dayIdx:3, planDay:3 }]; return 1; })()")
        o = await pg.evaluate("mtMaObservacao()")
        hoje_tem = await pg.evaluate("!!_maTreinoHoje()")
        confere('descanso ontem e treino hoje: pergunta como está', (o and o['tipo'] == 'descanso') if hoje_tem else o is None or o['tipo'] != 'descanso', [o, hoje_tem])
        if o and o['tipo'] == 'descanso':
            await abre(pg)
            await pg.evaluate("mtMaAcao('cansado'); 1"); await pg.clock.run_for(5000)
            r = await pg.evaluate("({ pend: typeof maPending !== 'undefined' && maPending && maPending.type, leve: !!state.user.lightMode, rel: (state.relatosCansaco||[]).length, sim: /Sim, por favor/.test(document.getElementById('modal-inner').innerText) })")
            confere('"Ainda cansado": usa o fluxo de cansaço e PERGUNTA antes de deixar leve', r['pend'] == 'light' and not r['leve'] and r['rel'] == 1 and r['sim'], r)
            await pg.evaluate("maAsk('_no'); 1"); await pg.clock.run_for(3000)
            confere('responder "Não" mantém os treinos como estão', await pg.evaluate("!state.user.lightMode") and await pg.evaluate("JSON.stringify([state.modules.lift.plan, state.modules.run && state.modules.run.plan])") == plano0)
            await pg.evaluate("closeAssistant(); state.relatosCansaco = []; 1")
        # parado: último treino há 4 dias (desliga falta/descanso para isolar)
        await pg.evaluate(RESET)
        await pg.evaluate("(()=>{ state.skips = []; mtMaProDefine('falta', false); mtMaProDefine('descanso', false); const lim = new Date(); lim.setHours(0,0,0,0); const c = lim.getTime() - 4*864e5; window.__h = [state.modules.lift.history.slice(), state.modules.run.history.slice()]; state.modules.lift.history = state.modules.lift.history.filter(h=>h.at < c); state.modules.run.history = state.modules.run.history.filter(h=>h.at < c); state.modules.run.history.push({ id:'Y', name:'Corrida', at: c + 10*3600e3, duration:20, distance:3, module:'run' }); return 1; })()")
        o = await pg.evaluate("mtMaObservacao()")
        confere('4 dias sem treino: observação "parado" com o número de dias', o and o['tipo'] == 'parado' and 3 <= o['d'] <= 5 and str(o['d']) + ' dias' in await pg.evaluate("mtMaObsHTML(mtMaObservacao(true).find(x=>x.tipo==='parado'))"), o)
        await pg.evaluate("state.modules.lift.history = window.__h[0]; state.modules.run.history = window.__h[1]; mtMaProDefine('falta', true); mtMaProDefine('descanso', true); 1")
        # cargas paradas
        await pg.evaluate("""(()=>{ const d = 864e5, ag = Date.now(); window.__lh = state.modules.lift.history.slice();
          [21,14,7,2].forEach((n,i)=>state.modules.lift.history.push({ id:'A', name:'Treino A', at: ag - n*d, duration:50, module:'lift', parts:['Peito'], exercisesDone:[{ id:'supino-teste', name:'Supino Teste', part:'Peito', sets:3, best:'40kg×8' }, { id:'remada-teste', name:'Remada Teste', part:'Costas', sets:3, best: (40 + i*2) + 'kg×8' }] }));
          state.modules.lift.history.sort((a,b)=>a.at-b.at); return 1; })()""")
        L = await pg.evaluate("mtMaCargasParadas().map(x=>x.id)")
        confere('cargas: detecta o exercício com a mesma melhor série em 4 treinos (14+ dias)', 'supino-teste' in L and 'remada-teste' not in L, L)
        o = await pg.evaluate("(()=>{ const m = window.mtMotor; window.mtMotor = ()=>({ sinais:[] }); const r = _maObsCargas(); window.mtMotor = m; return r; })()")
        confere('cargas: observação com sugestão de +1 repetição e "Ver evolução"', o and o['ex']['id'] == 'supino-teste' and 'Ver evolução' in await pg.evaluate("(o)=>mtMaObsHTML(o)", o), o)
        confere('cargas: com o motor indicando subir carga, não comenta', await pg.evaluate("(()=>{ const m = window.mtMotor; window.mtMotor = ()=>({ sinais:[{id:'evolucao_cargas'}] }); const r = _maObsCargas(); window.mtMotor = m; return r === null; })()"))
        confere('cargas: plano Básico não recebe (recurso Premium, como a pergunta de cargas)', await pg.evaluate("(()=>{ const t = window.mtTem; window.mtTem = ()=>false; const r = _maObsCargas(); window.mtTem = t; return r === null; })()"))
        await pg.evaluate("state.modules.lift.history = window.__lh; 1")
        confere('semana completa: comemora', await pg.evaluate("(()=>{ const f = window.mtPlanoSemana; let tot = 0; ['lift','run'].forEach(m=>{ const M = state.modules[m]; if(M && M.plan) tot += M.plan.workouts.length; }); window.mtPlanoSemana = ()=>({ feitos:tot, previstos:tot, faltam:[] }); const r = _maObsSemana(); window.mtPlanoSemana = f; return !!r && r.tipo === 'semana' && /Semana do plano/.test(mtMaObsHTML(r)); })()"))

        print('6. Controle do aluno')
        await pg.evaluate(RESET)
        await pg.evaluate("mtMaProDefine('falta', false); 1")
        confere('"Não falar de faltas": a falta some, o resto continua', await pg.evaluate("(mtMaObservacao(true)).every(o=>o.tipo !== 'falta') && mtMaProLigado('parado')"))
        await pg.evaluate("mtMaProDefine('falta', true); 1")
        await pg.evaluate("openAssistant(); mtPersonaTela(); 1"); await pg.clock.run_for(500)
        sw = await pg.evaluate("[...document.querySelectorAll('#ma-ini .ma-ini')].map(b=>[b.innerText.split('\\n')[0], b.getAttribute('aria-checked')])")
        confere('tela de personalidade traz "Iniciativa do assistente" com 9 chaves ligadas (RC 23: + Sugestões para a Minha ficha; RC 24: + Treino pesado demais)', len(sw) == 9 and all(x[1] == 'true' for x in sw), sw)
        await pg.evaluate("document.querySelector('#ma-ini .ma-ini').click(); 1"); await pg.clock.run_for(200)
        r = await pg.evaluate("({ nada: state.prefs.maProativo.nada, obs: mtMaObservacao(true).length, dis: [...document.querySelectorAll('#ma-ini .ma-ini[disabled]')].length })")
        confere('"Puxar assunto sozinho" desligado: nenhuma observação e as chaves dependentes ficam inativas', r['nada'] is True and r['obs'] == 0 and r['dis'] == 7, r)
        await pg.evaluate("state.ui.nudgeSeen = ''; 1")
        confere('desligado: balão também não puxa assunto', await pg.evaluate("(()=>{ const n = maNudge(); return !n || !n._obs; })()"))
        await pg.evaluate("document.querySelector('#ma-ini .ma-ini').click(); 1"); await pg.clock.run_for(200)
        confere('religar volta a observar', await pg.evaluate("state.prefs.maProativo.nada === false && mtMaObservacao(true).length > 0"))
        confere('a preferência vai com a conta (state.prefs)', await pg.evaluate("typeof state.prefs.maProativo === 'object'"))
        confere('"pare de me cobrar" leva ao ajuste de iniciativa', await pg.evaluate("maInterpret('pare de me cobrar') === 'iniciativa' && /Ajustar iniciativa/.test(MA_ANSWERS.iniciativa())"))
        await pg.evaluate("closeModal(); 1")

        print('7. Integridade')
        confere('plano e histórico iguais ao início', await pg.evaluate("JSON.stringify([state.modules.lift.plan, state.modules.run && state.modules.run.plan])") == plano0 and await pg.evaluate("JSON.stringify([state.modules.lift.history, state.modules.run && state.modules.run.history])") == hist0)
        confere('sem erros de página', not err, err[:5])
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
