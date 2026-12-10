#!/usr/bin/env python3
# 2027 RC 21 — revisão: prontidão, início/progresso enxutos, copiar a última vez, sugestões do assistente,
# sequência única, quem está sumindo, meta de peso e as correções da RC 20 · Etapa 2.
# Uso: python3 testes/rc21-revisao.py [URL]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'r21', displayName:'Aluno', email:'r21@example.com', emailVerified:true};"
PLANO = "JSON.stringify([state.modules.lift.plan, state.modules.run && state.modules.run.plan])"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-12-04T10:00:00-03:00'); await pg.add_init_script(USER)
        await pg.goto(URL); await pg.clock.run_for(5000)
        await pg.evaluate("mtSemente({semanas:4})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        # hoje (sexta) é o Treino C e ainda não foi feito; sem relatos de cansaço; sem sono e alimentação registrados
        await pg.evaluate("""(()=>{ const h0 = new Date(); h0.setHours(0,0,0,0); ['lift','run'].forEach(m=>{ const M = state.modules[m]; if(M) M.history = (M.history||[]).filter(h=>h.at < h0.getTime()); });
          Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].filter(p=>p.date < h0.getTime()); if(!state.progress[k].length) delete state.progress[k]; });
          state.active = 'lift'; state.relatosCansaco = []; state.skips = []; delete state.inicioOcultos; delete state.progressoMod; delete state.progressoOcultos; state.sono = {}; state.agua = {}; state.nutriLog = {}; delete state.nutriAval;
          try{ curSessionDoneEntry = null; }catch(e){} saveData(); goTab('home'); return 1; })()""")
        await pg.clock.run_for(800)
        plano0 = await pg.evaluate(PLANO)

        print('1. Correções da Etapa 2')
        r = await pg.evaluate("(()=>{ const P = mtPlanoSemana(); return { faltam:P.faltam, hoje: state.modules.lift.plan.workouts.find(w=>w.dayIdx===getDayIdx()).k }; })()")
        confere('plano da semana: o treino de HOJE não conta como falta antes de feito', ('Treino ' + r['hoje']) not in r['faltam'], r)
        txt = await pg.evaluate("mtPersonaRedige('O <b>Treino B</b> de ontem não foi registrado. Duas opções: fazer hoje ou seguir o plano.<br><br>Pergunte ou escolha uma opção abaixo.', {})")
        await pg.evaluate("state.prefs.maPersona = 'direto'; Object.keys(localStorage).filter(k=>k.startsWith('mt_pers_')).forEach(k=>localStorage.removeItem(k)); 1")
        txt = await pg.evaluate("mtPersonaRedige('O <b>Treino B</b> de ontem não foi registrado. Duas opções: fazer hoje ou seguir o plano.<br><br>Pergunte ou escolha uma opção abaixo.', {})")
        confere('Direto: não repete a cobrança da semana logo depois da observação de falta', 'Plano da semana:' not in txt, txt)
        await pg.evaluate("delete state.prefs.maPersona; 1")

        print('2. Prontidão do dia')
        P = await pg.evaluate("mtProntidao()")
        confere('dia de treino ainda não feito: prontidão aparece', P['tem'] is True and P['nivel'] == 'boa', P)
        confere('"Por quê" explica também o dia bom', len(P['motivos']) >= 2, P['motivos'])
        confere('a prontidão não fala de sono (RC 22: saiu do app)', not any('sono' in m for m in P['motivos']), P['motivos'])
        await pg.evaluate("renderHome(); 1"); await pg.clock.run_for(300)
        o = await pg.evaluate("(()=>{ const ord = id=>+getComputedStyle(document.getElementById(id)).order; return { p: ord('home-pront'), t: ord('today-slot'), q: ord('home-quick'), vis: getComputedStyle(document.getElementById('home-pront')).display !== 'none' }; })()")
        # RC 29: a Semana (home-quick) subiu para o cabeçalho, antes do treino de hoje; a prontidão continua logo depois do treino
        confere('no Início, logo depois do treino de hoje', o['vis'] and o['t'] < o['p'] and (o['q'] > o['p'] or o['q'] < o['t']), o)
        await pg.evaluate("state.relatosCansaco = [Date.now() - 3600e3]; 1")
        P = await pg.evaluate("mtProntidao()")
        confere('cansaço relatado: "pegue leve", com o motivo', P['nivel'] == 'leve' and any('cansado' in m for m in P['motivos']), P)
        await pg.evaluate("state.relatosCansaco = []; const d = 864e5; const H = state.modules.lift.history, base = H[H.length-1]; H.push(Object.assign(JSON.parse(JSON.stringify(base)), { at:Date.now()-14*3600e3, rpe:9, sid:'tst1' }), Object.assign(JSON.parse(JSON.stringify(base)), { at:Date.now()-12*3600e3, rpe:10, sid:'tst2' })); 1")
        P = await pg.evaluate("(()=>{ const m = window.mtMotor; mtProntidaoLimpa(); window.mtMotor = ()=>({ sinais:[] }); const P = mtProntidao(); window.mtMotor = m; mtProntidaoLimpa(); return P; })()")   # isola a regra do esforço (o motor tem a dele)
        confere('duas sessões seguidas no limite (9 e 10): "manter cargas"', P['nivel'] == 'manter' and any('esforço' in m for m in P['motivos']), P)
        dica = """(()=>{ const w = state.modules.lift.plan.workouts.find(w=>w.dayIdx===getDayIdx()); const ex = w.exercises.find(e=>!exUsaTempo(e.id) && !exCargaOpcional(e.id));
          const R = repRangeFor(ex.id), d = 864e5, antes = state.progress[ex.id];
          state.progress[ex.id] = [10, 5].map(n=>({ date: Date.now() - n*d, sets:[{peso:40, reps:R.hi}, {peso:40, reps:R.hi}, {peso:40, reps:R.hi}] }));
          let h = null; try{ h = smartProgressionHint(ex.id); } finally { if(antes) state.progress[ex.id] = antes; else delete state.progress[ex.id]; } return h; })()"""
        h = await pg.evaluate(dica)
        confere('dica da janela de registro: com prontidão "manter", não manda subir carga hoje', h['cls'] != 'card-ok' and 'prontidão' in h['txt'], h)
        await pg.evaluate("state.modules.lift.history = state.modules.lift.history.filter(x=>!(x.rpe>=9 && x.at > Date.now() - 3*864e5)); 1")
        h = await pg.evaluate(dica)
        confere('com prontidão boa, a mesma dica continua mandando subir (nada mudou para quem está bem)', h['cls'] == 'card-ok', h)
        await pg.evaluate("state.modules.lift.history.push({id:'C', name:'Treino C', at:Date.now()-60e3, module:'lift', duration:40}); renderHome(); 1"); await pg.clock.run_for(300)
        confere('treino de hoje feito: prontidão sai do Início', await pg.evaluate("!document.getElementById('home-pront')"))
        await pg.evaluate("state.modules.lift.history.pop(); renderHome(); 1")

        confere('aviso de recuperação do motor: "manter cargas" (não "pegue leve")', await pg.evaluate("(()=>{ const m = window.mtMotor; mtProntidaoLimpa(); window.mtMotor = ()=>({ sinais:[{ id:'x', nivel:'atencao', hoje:true, titulo:'Teste' }] }); const P = mtProntidao(); window.mtMotor = m; mtProntidaoLimpa(); return P.nivel === 'manter'; })()"))

        print('3. Sequência única')
        r = await pg.evaluate("({ lift: calcStreak(state.modules.lift.history), run: calcStreak(state.modules.run.history), todas: calcStreak([...state.modules.lift.history, ...state.modules.run.history]) })")
        confere('a sequência é a mesma no Início e no Progresso (todas as modalidades)', r['lift'] == r['todas'] == r['run'], r)

        print('4. Início e Progresso enxutos')
        io = await pg.evaluate("inicioOcultos()")
        confere('quem nunca personalizou: a frase e a lista repetida ficam ocultas (RC 26: e o cartão do peso, que foi para "Seu progresso")', set(io) == {'frase','treinos','peso'}, io)
        await pg.evaluate("state.agua = {}; state.inicioOcultos = ['peso']; 1")
        confere('quem já personalizou fica exatamente como escolheu', await pg.evaluate("JSON.stringify(inicioOcultos())") == '["peso"]')
        await pg.evaluate("delete state.inicioOcultos; 1")
        po = await pg.evaluate("perfOcultos()")
        confere('Progresso: Metas (repetida do Início) e Distribuição ocultas por padrão', set(po) >= {'metas','distribuicao'}, po)
        await pg.evaluate("(()=>{ const c = _pfCfg(); c.ocultos = ['calendario']; return 1; })()")
        confere('Progresso personalizado depois continua como a pessoa escolheu', await pg.evaluate("JSON.stringify(perfOcultos())") == '["calendario"]')
        confere('blocos ocultos por padrão continuam na lista de Personalizar', await pg.evaluate("['frase','treinos'].every(k=>INICIO_BLOCOS.some(b=>b.k===k)) && ['metas','distribuicao'].every(k=>PERF_BLOCOS.some(b=>b.k===k))"))

        print('5. Copiar a última vez')
        r = await pg.evaluate("""(()=>{ const w = state.modules.lift.plan.workouts.find(w=>w.dayIdx===getDayIdx());
          const ex = w.exercises.find(e=>(state.progress[e.id]||[]).length && !exUsaTempo(e.id)); if(!ex) return null;
          window.__ex = ex; const n0 = state.progress[ex.id].length; goTab('sessions'); openSetLog(ex.id, ex.name);
          const b = document.getElementById('sl-copia'); return { id: ex.id, bt: !!b && /Copiar a última vez/.test(b.textContent), n0 }; })()""")
        confere('registro vazio com registro anterior: botão "Copiar a última vez" com o resumo', r and r['bt'], r)
        await pg.evaluate("document.getElementById('sl-copia').click(); 1"); await pg.clock.run_for(200)
        r2 = await pg.evaluate("({ n: curLog.entry.sets.length, pre: curLog.entry.sets.filter(s=>s.__pre).length, nota: !!document.querySelector('.sl-copia-nota') })")
        confere('preenche as séries como "a confirmar", com aviso', r2['n'] > 0 and r2['pre'] == r2['n'] and r2['nota'], r2)
        await pg.evaluate("closeSetLog(true); 1"); await pg.clock.run_for(300)
        n1 = await pg.evaluate("(id)=>(state.progress[id]||[]).length", r['id'])
        confere('salvar sem confirmar nada: nada vira registro', n1 == r['n0'], [n1, r['n0']])
        await pg.evaluate("openSetLog(window.__ex.id, window.__ex.name); document.getElementById('sl-copia').click(); 1"); await pg.clock.run_for(200)
        await pg.evaluate("concluirSerie(0); 1"); await pg.clock.run_for(200)
        await pg.evaluate("closeSetLog(true); 1"); await pg.clock.run_for(300)
        r3 = await pg.evaluate("(id)=>{ const L = state.progress[id]; const u = L[L.length-1]; return { n: L.length, sets: u.sets.length, pre: u.sets.some(s=>'__pre' in s) }; }", r['id'])
        confere('confirmar 1 série: só ela é salva, sem marca interna', r3['n'] == r['n0'] + 1 and r3['sets'] == 1 and not r3['pre'], r3)
        await pg.evaluate("try{ stopRest && stopRest(); }catch(e){} try{ clearInterval(restTimerInt); restTimerInt = null; }catch(e){} 1")
        await pg.evaluate("openSetLog(window.__ex.id, window.__ex.name); 1"); await pg.clock.run_for(200)
        confere('com séries de hoje já registradas, o botão não aparece', await pg.evaluate("!document.getElementById('sl-copia') || !/Copiar/.test(document.getElementById('sl-copia').textContent)"))
        await pg.evaluate("closeSetLog(false); goTab('home'); 1")

        print('6. Sugestões do assistente')
        s = await pg.evaluate("(maSugsHTML().match(/maAsk\\('([^']+)'\\)/g)||[]).map(x=>x.slice(7,-2))")
        confere('musculação: até 10 atalhos, os principais primeiro e "Mais perguntas" no fim', 4 <= len(s) <= 10 and s[0] == 'visao' and s[-1] == '_comandos', s)
        await pg.evaluate("state.active = 'run'; 1")
        s = await pg.evaluate("(maSugsHTML().match(/maAsk\\('([^']+)'\\)/g)||[]).map(x=>x.slice(7,-2))")
        confere('corrida: atalhos da corrida', 'run_hoje' in s and 'treino_hoje' not in s, s)
        await pg.evaluate("state.active = 'lift'; 1")
        confere('pergunta digitada fora dos atalhos continua respondida', await pg.evaluate("maInterpret('quanta proteína por dia') === 'proteina' && typeof MA_ANSWERS.proteina === 'function'"))
        await pg.evaluate("maPending = {type:'light'}; 1")
        s = await pg.evaluate("(maSugsHTML().match(/maAsk\\('([^']+)'\\)/g)||[]).map(x=>x.slice(7,-2))")
        confere('pergunta pendente: só Sim e Não', s == ['_yes','_no'], s)
        await pg.evaluate("maPending = null; 1")
        await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mt_ma_')).forEach(k=>localStorage.removeItem(k)); maThread = []; 1")
        ab = await pg.evaluate("maOpeningSummary()")
        confere('abertura mais curta: sem "Já concluiu" e "Está no MetaTreino há", com a prontidão', 'Já concluiu' not in ab and 'Está no MetaTreino há' not in ab and 'Prontidão:' in ab and 'Percebi isso' not in ab, ab)

        print('7. Painel: quem está sumindo')
        r = await pg.evaluate("""(()=>{ const d = 864e5, n = Date.now(); const u0 = usuariosCache, a0 = allowCache;
          const h = (dias)=>({ estadoApp:{ user:{ name:'Aluno '+dias }, modules:{ lift:{ history:[{ name:'Treino A — X', at:n - dias*d }] } } } });
          usuariosCache = { 'a@x.com':h(3), 'b@x.com':h(10), 'c@x.com':h(40), 'd@x.com':h(200), 'e@x.com':h(15) };
          allowCache = { 'a@x.com':{active:true}, 'b@x.com':{active:true}, 'c@x.com':{active:true, expiresAt:n + 9*d}, 'd@x.com':{active:true}, 'e@x.com':{active:false} };
          const L = mtAdmSumindo(); usuariosCache = u0; allowCache = a0; return L.map(x=>x.email + ':' + x.dias); })()""")
        confere('lista só acesso ativo parado de 7 a 90 dias, do mais parado ao menos', r == ['c@x.com:40', 'b@x.com:10'], r)

        print('8. Meta de peso com prazo')
        r = await pg.evaluate("""(()=>{ const d = 864e5, n = Date.now(); state.weights = [{date:n-30*d, weight:84}, {date:n-15*d, weight:83}, {date:n-1*d, weight:82}];
          const v1 = mtMetaPesoSalvar(20, n + 60*d), v2 = mtMetaPesoSalvar(78, n + 2*d), v3 = mtMetaPesoSalvar(78, n + 70*d);
          return { v1, v2, v3, S: mtMetaPesoStatus() }; })()""")
        confere('valida peso e prazo (mínimo 1 semana)', r['v1'] is False and r['v2'] is False and r['v3'] is True, r)
        confere('status com ritmo das últimas semanas e progresso', r['S'] and 'kg/sem' in r['S']['status'] and 0 <= r['S']['pct'] <= 100, r['S'])
        r = await pg.evaluate("mtMetaPesoSalvar(70, Date.now() + 14*864e5); mtMetaPesoStatus()")
        confere('prazo agressivo (> 1% do peso por semana): avisa', r and '1% do seu peso' in r['aviso'], r)
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(500)
        confere('no Perfil, abaixo de "Registrar peso hoje"', await pg.evaluate("!!document.querySelector('#meta-peso .mp-card')"))
        await pg.evaluate("mtMetaPesoRemover(); goTab('home'); 1")

        print('9. Integridade')
        ms = await pg.evaluate("(()=>{ const t = performance.now(); mtProntidaoLimpa(); mtMotor(); goTab('sessions'); renderSessions(); goTab('home'); return performance.now() - t; })()")
        confere('sem recursão motor ↔ dica ↔ prontidão: Treinos abre rápido (%d ms)' % ms, ms < 5000, ms)
        confere('plano igual ao início (nada aqui muda o plano)', await pg.evaluate(PLANO) == plano0)
        confere('sem erros de página', not err, err[:5])
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
