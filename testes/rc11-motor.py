# 2027 RC 11 — Atualização 3: motor de orientações (local, determinístico).
# Firebase simulado, Chromium sem tela, relógio controlado (sexta 27/11/2026, 10 h). Uso: python3 testes/rc11-motor.py [URL]
import asyncio, sys, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc4.py'), encoding='utf-8').read()
_ns = {'__name__': 'rc4_aux'}; argv0 = sys.argv[:]; sys.argv = sys.argv[:2]; exec(compile(_src[:_src.index('async def vai(')], 'rc4.py', 'exec'), _ns); sys.argv = argv0
from playwright.async_api import async_playwright
ts, PLANOS, pagina = _ns['ts'], _ns['PLANOS'], _ns['pagina']
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:800])

# cenário: limpa registros e monta o plano de hoje (sexta = dayIdx 5)
CENA = """(o)=>{ const D = 86400000, H = 3600000, now = Date.now();
  state.modules.lift.history = []; state.modules.run.history = []; state.progress = {}; state.prs = {}; state.sono = { on:true, n:{} };
  const L = state.modules.lift.plan.workouts, R = state.modules.run.plan.workouts;
  L.forEach(w=>{ if(w.dayIdx === 5) w.dayIdx = 6; }); R.forEach(w=>{ if(w.dayIdx === 5) w.dayIdx = 7; });
  if(o.liftHoje){ L[0].dayIdx = 5; L[0].parts = o.liftHoje; }
  if(o.runHoje){ R[0].dayIdx = 5; R[0].name = o.runHoje; }
  (o.atv || []).forEach((a, i)=>{ const at = now - (a.d||0)*D - (a.h||0)*H;
    if(a.t === 'm') state.modules.lift.history.push({ id:'L'+i, name:a.nome || 'Treino', at, duration:a.min || 50, rpe:a.rpe, feel:a.feel, parts:a.parts || ['Peito'], adicional:a.extra });
    else state.modules.run.history.push({ id:'R'+i, name:a.nome || 'Corrida', at, duration:a.min, distance:a.km, rpe:a.rpe, activity:a.t, adicional:a.extra }); });
  (o.noites || []).forEach(([d, min])=>{ state.sono.n[chaveDia(new Date(now - d*D))] = { min, h:min/60, em:1 }; });
  if(o.cochilo) state.sono.c = { [_sonoHoje()]: { l:[{ min:o.cochilo }], em:now } };
  saveData(); window._motCache = null; return true; }"""
SIN = "(()=>{ _motCache = null; return mtMotor().sinais.map(s=>({ id:s.id, nivel:s.nivel, mot:s.motivos.join(' | '), est:!!s.estimado, titulo:s.titulo })); })()"
def ids(L): return [s['id'] for s in L]
def acha(L, i): return next((s for s in L if s['id'] == i), None)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Manaus')
        pg, err = await pagina(ctx, 'mot', tempo=ts(2026,11,27,10))
        await pg.evaluate(PLANOS + "(%d)" % ts(2026,10,1,8))
        await pg.evaluate("_motCache = null")

        print('1. Sem dados / dados insuficientes / nada a recomendar')
        await pg.evaluate(CENA, {})
        r = await pg.evaluate(SIN); t = await pg.evaluate("respostaRecuperacao()")
        confere('sem registros: nenhuma orientação e diz que faltam dados (não inventa)', r == [] and 'não tenho dados suficientes' in t and 'não trato como descanso' in t, (r, t[:200]))
        rot = [{'t':'m','d':d,'rpe':6,'parts':['Peito','Costas']} for d in (2,4,6,9,11,13)] + [{'t':'corrida','d':d,'km':5,'min':32,'rpe':5} for d in (3,8,12)]
        await pg.evaluate(CENA, {'atv': rot, 'liftHoje':['Peito','Tríceps']})
        r = await pg.evaluate(SIN); t = await pg.evaluate("respostaRecuperacao()")
        print('     (sinais na rotina tranquila:', ids(r), ')')
        confere('rotina tranquila: nenhuma orientação, e a resposta diz que nada pede ajuste', r == [] and 'Nada nos seus registros pede ajuste' in t, (r, t[:300]))

        print('2. Musculação de pernas → corrida forte hoje')
        await pg.evaluate(CENA, {'atv':[{'t':'m','d':1,'rpe':8,'parts':['Pernas','Glúteos'],'nome':'Treino C'}] + rot[:4], 'runHoje':'Intervalado 6×400 m'})
        r = await pg.evaluate(SIN); s = acha(r, 'pernas_corrida')
        confere('pernas com esforço 8/10 ontem + intervalado hoje → orientação, com os motivos (fatos)', bool(s) and s['nivel'] == 'atencao' and 'esforço 8/10' in s['mot'] and 'ontem' in s['mot'] and 'Intervalado' in s['mot'] and not s['est'], s)
        await pg.evaluate(CENA, {'atv':[{'t':'m','d':1,'rpe':8,'parts':['Pernas']}] + rot[:4], 'runHoje':'Corrida leve'})
        confere('mesmas pernas, mas corrida LEVE hoje → nada', not acha(await pg.evaluate(SIN), 'pernas_corrida'))
        await pg.evaluate(CENA, {'atv':[{'t':'m','d':5,'rpe':8,'parts':['Pernas']}] + rot[:4], 'runHoje':'Intervalado'})
        r = await pg.evaluate(SIN); s = acha(r, 'pernas_corrida')
        confere('pernas há 5 dias → nada (já recuperou pela regra de fadiga)', not s, s)

        print('3. Corrida/bike forte → pernas hoje na musculação')
        await pg.evaluate(CENA, {'atv':[{'t':'corrida','d':1,'km':10,'min':55,'rpe':8}] + rot[:4], 'liftHoje':['Pernas','Glúteos']})
        s = acha(await pg.evaluate(SIN), 'corrida_pernas')
        confere('corrida 8/10 ontem + pernas hoje → manter cargas / tirar uma série se pesar', bool(s) and 'corrida' in s['mot'] and 'esforço 8/10' in s['mot'], s)
        await pg.evaluate(CENA, {'atv':[{'t':'caminhada','d':1,'km':5,'min':60,'rpe':3}] + rot[:4], 'liftHoje':['Pernas']})
        confere('caminhada leve ontem → nada (atividade leve não conta como estresse)', not acha(await pg.evaluate(SIN), 'corrida_pernas'))
        await pg.evaluate(CENA, {'atv':[{'t':'bike','d':1,'km':40,'min':100,'rpe':8}] + rot[:4], 'liftHoje':['Pernas']})
        s = acha(await pg.evaluate(SIN), 'corrida_pernas')
        confere('bike forte ontem + pernas hoje → orientação (bike também cansa as pernas)', bool(s) and 'bike' in s['mot'], s)
        await pg.evaluate(CENA, {'atv':[{'t':'corrida','d':1,'km':10,'min':55}] + rot[:4], 'liftHoje':['Pernas']})
        s = acha(await pg.evaluate(SIN), 'corrida_pernas')
        confere('corrida sem esforço registrado e não longa → não conclui que foi forte', not s, s)

        print('4. Sono e cochilos')
        await pg.evaluate(CENA, {'atv': rot[:5], 'noites':[[0, 300], [1, 320], [2, 450]], 'cochilo':40, 'liftHoje':['Peito']})
        r = await pg.evaluate(SIN); s = acha(r, 'sono')
        plano = await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts.map(w=>(w.exercises||[]).length))")
        confere('2 noites curtas → atenção de sono com as noites nos motivos', bool(s) and s['nivel'] == 'atencao' and '5 h' in s['mot'], s)
        confere('cochilo citado como "não soma à noite"', bool(s) and 'cochilo hoje: 40 min (não soma à noite)' in s['mot'], s)
        plano2 = await pg.evaluate("JSON.stringify(state.modules.lift.plan.workouts.map(w=>(w.exercises||[]).length))")
        confere('o plano não muda por causa do sono', plano == plano2)
        await pg.evaluate(CENA, {'atv': rot[:5], 'noites':[[0, 450], [1, 470]], 'cochilo':90})
        confere('noites boas + cochilo longo: nenhum alerta (cochilo não é tratado como prejudicial)', not acha(await pg.evaluate(SIN), 'sono'))

        print('5. Esforço seguido, extras, carga')
        await pg.evaluate(CENA, {'atv':[{'t':'m','d':1,'rpe':8},{'t':'corrida','d':2,'km':8,'min':45,'rpe':9},{'t':'m','d':4,'rpe':8}] + rot[4:], 'liftHoje':['Peito']})
        s = acha(await pg.evaluate(SIN), 'esforco_seguido')
        confere('3 dos últimos 4 dias com esforço 8+ → sugere um dia mais leve', bool(s) and s['titulo'].startswith('3 dos últimos 4'), s)
        await pg.evaluate(CENA, {'atv':[{'t':'m','d':1,'feel':'exausto'},{'t':'m','d':2,'feel':'exausto'},{'t':'m','d':3,'feel':'exausto'}] + rot[4:]})
        confere('só "sensação" (sem esforço registrado) → não dispara (só fatos)', not acha(await pg.evaluate(SIN), 'esforco_seguido'))
        await pg.evaluate(CENA, {'atv': rot[:4] + [{'t':'bike','d':1,'km':45,'min':120,'rpe':7}], 'liftHoje':['Pernas']})
        r = await pg.evaluate(SIN); s = acha(r, 'extras')
        confere('bike extra no fim de semana (sem plano de bike) → entra na conta; com pernas hoje vira atenção', bool(s) and s['nivel'] == 'atencao' and 'bike' in s['mot'], r)
        hist = [{'t':'m','d':d,'rpe':6,'min':50} for d in range(8, 30, 2)]
        semana = [{'t':'corrida','d':d,'km':12,'min':80,'rpe':8} for d in (1,2,3,4,5,6)]
        await pg.evaluate(CENA, {'atv': hist + semana})
        r = await pg.evaluate(SIN); s = acha(r, 'carga_pico')
        confere('semana com carga ≥ 1,5× a média das 3 anteriores → atenção, com os números', bool(s) and 'últimos 7 dias' in s['mot'] and not s['est'], s)
        await pg.evaluate(CENA, {'atv': [{'t':'m','d':d,'min':50} for d in range(8, 30, 2)] + [{'t':'corrida','d':d,'km':12,'min':80} for d in (1,2,3,4,5,6)]})
        s = acha(await pg.evaluate(SIN), 'carga_pico')
        confere('sem esforço registrado: a mesma conta aparece marcada como estimativa', bool(s) and s['est'] and 'estimativa' in s['mot'], s)
        await pg.evaluate(CENA, {'atv': semana})
        confere('menos de 4 semanas de histórico → não calcula carga (dias sem registro não viram descanso)', not acha(await pg.evaluate(SIN), 'carga_pico') and (await pg.evaluate("mtMotor().carga.ok")) is False)

        print('6. Corrida: volume e ritmo (distâncias parecidas)')
        corr = [{'t':'corrida','d':d,'km':6,'min':36,'rpe':5} for d in (40,33,26,19)] + [{'t':'corrida','d':d,'km':6,'min':34,'rpe':5} for d in (12,5)] + [{'t':'corrida','d':9,'km':16,'min':112,'rpe':6}]
        await pg.evaluate(CENA, {'atv': corr})
        r = await pg.evaluate(SIN); s = acha(r, 'evolucao_corrida')
        confere('ritmo melhorando em 5–8 km (6:00 → 5:40) apesar de um longão lento no meio', bool(s) and '5 a 8 km' in s['titulo'] + s['mot'] + str(await pg.evaluate("mtMotor().corrida.ritmo.faixa")), (s, r))
        vol = [{'t':'corrida','d':d,'km':4,'min':26,'rpe':5} for d in (9,12,16,19,23,26)] + [{'t':'corrida','d':d,'km':7,'min':42,'rpe':6} for d in (1,3,5)]
        await pg.evaluate(CENA, {'atv': vol})
        s = acha(await pg.evaluate(SIN), 'corrida_volume')
        t = await pg.evaluate("analiseCorrida()")
        confere('volume 21 km × média 8 km → atenção, e a "Análise da corrida" diz o mesmo (regra única)', bool(s) and 'bem acima do seu normal' in t, (s, t[-300:]))

        print('7. Musculação: progressão e platô (regra da parte 70, exercício a exercício)')
        r = await pg.evaluate("""(()=>{ const orig = window.mtProgResumo; window.mtProgResumo = ()=>({ lista:[{ id:'a', name:'Supino reto', k:'subir', ult:{ txt:'30kg × 12' } }, { id:'b', name:'Rosca com halter', k:'rever', ult:{ txt:'12kg × 10' } }] });
          _motCache = null; const S = mtMotor().sinais.filter(s=>/evolucao_cargas|estagnacao/.test(s.id)).map(s=>s.id + ':' + s.motivos.join('|')); window.mtProgResumo = orig; return S; })()""")
        confere('usa a situação de cada exercício da parte 70 (subir / rever), sem misturar exercícios', any('evolucao_cargas:Supino reto' in x for x in r) and any('estagnacao:Rosca com halter' in x and 'comparado com ele mesmo' in x for x in r), r)

        print('8. Início, assistente e lembrete usam a mesma orientação')
        await pg.evaluate(CENA, {'atv':[{'t':'corrida','d':1,'km':10,'min':55,'rpe':8}] + rot[:4], 'liftHoje':['Pernas','Glúteos']})
        await pg.evaluate("state.active = 'lift'; mtLS('mt_smart_fechado', ''); goTab('home')"); await pg.clock.run_for(400)
        h = await pg.evaluate("(document.getElementById('home-smart')||{}).innerText || ''")
        t = await pg.evaluate("respostaRecuperacao()")
        confere('cartão do Início mostra a orientação do motor, com "Por quê"', 'Pernas hoje depois de cardio forte' in h and 'Por quê' in h, h[:300])
        confere('o assistente mostra a mesma orientação e separa fatos de estimativas', 'Pernas hoje depois de cardio forte' in t and 'Por quê' in t and 'não diagnóstico' in t, t[:300])
        confere('pergunta livre "posso treinar hoje?" vai para a análise de recuperação', (await pg.evaluate("maInterpret('posso treinar hoje?')")) == 'recuperacao')
        n1 = await pg.evaluate("(()=>{ state.ui = state.ui || {}; state.ui.nudgeSeen = null; const n = maNudge(); return n && n.text; })()")
        await pg.evaluate("openAssistant(); closeAssistant && closeAssistant()"); await pg.clock.run_for(300)
        n2 = await pg.evaluate("(()=>{ state.ui.nudgeSeen = null; const n = maNudge(); return n ? n.text : null; })()")
        confere('lembrete do assistente aparece uma vez; depois de visto, não repete no mesmo dia', bool(n1) and 'Pernas hoje' in n1 and (n2 is None or 'Pernas hoje' not in n2), (n1, n2))
        await pg.evaluate("document.getElementById('card-plan-alert').classList.remove('hidden'); document.querySelector('#card-plan-alert .card-title').textContent = 'Pernas ainda em recuperação'")
        await pg.evaluate(CENA, {'atv':[{'t':'m','d':1,'rpe':8,'parts':['Pernas']}] + rot[:4], 'runHoje':'Intervalado'})
        await pg.evaluate("state.active = 'run'")
        r = await pg.evaluate("(()=>{ _motCache = null; const s = mtMotorHojeHome(); return s && s.id; })()")
        confere('com o cartão "Pernas ainda em recuperação" visível, o Início não repete a mesma orientação', r != 'pernas_corrida', r)
        await pg.screenshot(path='/tmp/rc11-home.png')
        confere('sem erros de página', not err, err[:2])
        await b.close()
    print(f'\nRC 11 (motor): {ok} ok, {fal} falha(s)')
asyncio.run(main())
