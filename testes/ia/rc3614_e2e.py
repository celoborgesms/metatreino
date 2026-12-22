"""RC 36.14 — autonomia para planejar (Chromium + Firebase simulado; IA SIMULADA). Nenhum provedor real é chamado.
Os treinos são montados pelos geradores REAIS do app. Cobre os testes obrigatórios do pedido."""
import asyncio, json, sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
import ia_aparelho_e2e as T, rc3612_e2e as E
from playwright.async_api import async_playwright
R = []
def ok(n, c, x=None): R.append((n, bool(c), x))
ROTA = re.compile(r'https://(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com|api\.deepseek\.com)/.*')
FILA = []; PEDIDOS = []
async def rota(route, request):
    if ':generateContent' in request.url and request.method == 'POST':
        j = json.loads(request.post_data or '{}')
        if 'Teste de conexão' not in json.dumps(j.get('contents'), ensure_ascii=False):
            PEDIDOS.append(j); txt = FILA.pop(0) if FILA else 'Tudo certo.'
            return await route.fulfill(status=200, headers=T.CORS, content_type='application/json', body=json.dumps({'candidates': [{'content': {'parts': [{'text': txt}]}, 'finishReason': 'STOP'}], 'usageMetadata': {'promptTokenCount': 900, 'candidatesTokenCount': 60}}))
    return await T.provedores(route, request)

HIST = "JSON.stringify(['lift','run'].map(m => ((state.modules[m]||{}).history)||[]).concat([state.progress||{}]))"
TUDO = """JSON.stringify(['lift','run'].map(m => { const M = state.modules[m]; if(!M) return null; const o = Object.assign({}, M); delete o.history; delete o.planAt; if(o.setup){ o.setup = Object.assign({}, o.setup); delete o.setup.dupla; } return o; }).concat([state.metasCardio||null, state.planosCardio||null, state.fichaSalva||null, state.active]))"""
DIAS_L = "state.modules.lift.plan.workouts.map(w => w.dayIdx).sort()"
async def an(pg, p): return await pg.evaluate("p => { const a = mt369Analisar(p); return JSON.parse(JSON.stringify(Object.assign({}, a, { novo: undefined }))); }", p)
async def ap(pg, p): return await pg.evaluate("p => mt369Aplicar(p)", p)
async def des(pg, i): return await pg.evaluate("i => mt369Desfazer(i)", i)
def ps(**k): return dict(tipo='plano_semanal', **k)
async def home(pg):
    await pg.evaluate("closeModal(); goTab('home')"); await pg.wait_for_timeout(500)
    return await pg.evaluate("({ txt: document.getElementById('home-quick').innerText, aria: [...document.querySelectorAll('#home-quick .si-dia')].map(b => b.getAttribute('aria-label')) })")

async def nova(p, larg=390, semente='{semanas:5}'):
    b, pg, err = await abrir(p, larg, semente); await pg.wait_for_timeout(2000)
    await pg.evaluate("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove()); closeModal()")
    await pg.route(ROTA, rota); return b, pg, err
async def ligar(pg):
    await T.conectar(pg, 'gemini', T.CH['gemini'])
    await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMinuto: 20, porDia: 200 })")
    await pg.evaluate("MTIA.api('POST', '/ia/permissoes', { assuntos: ['musculacao','planejamento','corrida','recuperacao'] }).then(r => MTIA.aplicarEstado(r))"); await pg.wait_for_timeout(200)
    await pg.evaluate("MTIA.consentir()")

async def main():
    async with async_playwright() as p:
        b, pg, err = await nova(p)
        # conta de 3 dias de musculação, sem plano de corrida, só com 4 caminhadas: a situação dos prints
        base = """(() => { const L = state.modules.lift; const s = Object.assign({}, L.setup, { days:3, selectedDays:[1,3,5], level:'intermediario' }); delete s.split4; delete s.split5; L.setup = s; L.plan = generatePlan('lift', s); L.startAt = Date.now() - 60*864e5;
          const D = 864e5, h = [3,9,15,22].map((d,i) => ({ id:'livre', name:'Caminhada', activity:'caminhada', at: Date.now() - d*D, duration:35, distance:3, pace:'11:40/km' }));
          state.modules.run = { setup:{ logOnly:true }, plan:null, history:h, createdAt: Date.now() - 40*D }; delete state.planosCardio; delete state.metasCardio; delete state.equipCardio; state.iaAplicadas = []; state.active = 'lift'; saveData(); })()"""
        await pg.evaluate(base)
        h0 = await pg.evaluate(HIST); t0 = await pg.evaluate(TUDO)

        # ---- musculação ----
        for n, ds in [(4, ['segunda', 'terça', 'quinta', 'sexta']), (5, ['segunda', 'terça', 'quarta', 'sexta', 'sábado']), (2, ['segunda', 'quinta'])]:
            q = ps(musculacao={'dias': ds}); a = await an(pg, q)
            ok(f'musculação 3 → {n}: prévia com {n} treinos e exercícios de verdade', a['ok'] and len(a['secoes'][0]['itens']) == n and all('×' in i['v'] for i in a['secoes'][0]['itens']), a)
            ok(f'musculação 3 → {n}: a prévia não grava nada', await pg.evaluate(TUDO) == t0)
            r = await ap(pg, q)
            st = await pg.evaluate("({ d:" + DIAS_L + ", s:state.modules.lift.setup.days, v: state.modules.lift.plan.workouts.map(w => w.exercises.length), t: state.modules.lift.plan.workouts.map(w => 'x').length, ex: state.modules.lift.plan.workouts.slice().sort((a,b)=>a.dayIdx-b.dayIdx).map(w => w.exercises.map(e => e.name).join()).join('|') })")
            ok(f'musculação 3 → {n}: aplicada de verdade no módulo', r['ok'] and len(st['d']) == n and st['s'] == n and all(v >= 3 for v in st['v']), st)
            ok(f'musculação 3 → {n}: o que foi aplicado é o que a prévia mostrou', all(e in ' '.join(i['v'] for i in a['secoes'][0]['itens']) for e in st['ex'].replace('|', ',').split(',')), (st['ex'][:200], a['secoes'][0]['itens'][0]))
            ok(f'musculação 3 → {n}: históricos e cargas preservados', await pg.evaluate(HIST) == h0)
            await pg.evaluate("closeModal(); goTab('sessions')"); await pg.wait_for_timeout(300)
            ok(f'musculação 3 → {n}: Treinos mostra {n} dias', await pg.evaluate("document.querySelectorAll('#sessions-chips .dia-chip').length") == n)
            u = await des(pg, r['id'])
            ok(f'musculação 3 → {n}: Desfazer devolve tudo', u['ok'] and await pg.evaluate(TUDO) == t0, u)
        a = await an(pg, ps(musculacao={'dias': ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']}))
        ok('7 dias de musculação: não aplica, explica e dá alternativa', not a['ok'] and 'até 6 dias' in a['porque'], a)
        a = await an(pg, ps(musculacao={'dias': ['terça', 'quinta', 'sábado']}))
        ok('só trocar os dias mantém os mesmos exercícios', a['ok'] and not a['secoes'] and 'Terça' in json.dumps(a['semana'], ensure_ascii=False), a)

        # ---- corrida do zero ----
        q = ps(corrida={'dias': ['terça', 'quinta', 'sábado']}); a = await an(pg, q)
        ok('corrida sem plano: prévia com sessões, durações e ponto de partida honesto', a['ok'] and len(a['secoes'][0]['itens']) == 3 and 'min' in a['secoes'][0]['itens'][0]['v'] and 'Sem corridas registradas' in a['nota'], a)
        r = await ap(pg, q)
        st = await pg.evaluate("({ d: state.modules.run.plan.workouts.map(w=>w.dayIdx).sort(), m: !!state.modules.run.plan.motor, nv: state.modules.run.plan.motor.nivel, log: state.modules.run.setup.logOnly, dur: state.modules.run.plan.workouts.map(w=>w.duration), goal: state.modules.run.setup.goal })")
        ok('corrida criada pelo mesmo gerador do módulo (motor com progressão), nível de iniciante', st['d'] == [2, 4, 6] and st['m'] and st['nv'] == 0 and not st['log'] and all(10 <= x <= 60 for x in st['dur']), st)
        ok('corrida: histórico de caminhadas preservado', await pg.evaluate(HIST) == h0)
        await pg.evaluate("closeModal(); switchModule('run'); goTab('sessions')"); await pg.wait_for_timeout(500)
        ok('corrida: módulo abre com o plano', await pg.evaluate("document.querySelectorAll('#sessions-chips .dia-chip').length") == 3)
        # alteração de plano existente
        q2 = ps(corrida={'dias': ['terça', 'quinta', 'sábado', 'domingo']}); tr = await pg.evaluate(TUDO); r2 = await ap(pg, q2)
        ok('corrida existente 3 → 4 dias', r2['ok'] and await pg.evaluate("state.modules.run.plan.workouts.length") == 4 and await pg.evaluate("state.modules.run.setup.days") == 4, r2)
        ok('corrida existente: Desfazer volta ao plano de 3', (await des(pg, r2['id']))['ok'] and await pg.evaluate(TUDO) == tr)
        r3 = await ap(pg, dict(tipo='ajustar_corrida', dias=['segunda', 'quarta'], motivo='x'))
        ok('ajustar_corrida com outra quantidade também funciona', r3['ok'] and await pg.evaluate("state.modules.run.plan.workouts.length") == 2, r3)
        await des(pg, r3['id'])
        await pg.evaluate("runSync(true)")   # o motor refaz a semana sozinho: o Desfazer continua valendo
        u = await des(pg, r['id']); ok('corrida criada: Desfazer tira o plano e mantém os registros, mesmo depois da atualização semanal', u['ok'] and await pg.evaluate("state.modules.run.plan") is None and await pg.evaluate(HIST) == h0, u)
        await pg.evaluate("state.active = 'lift'")

        # ---- caminhada (sem bicicleta, sem equipamento) ----
        q = ps(caminhada={'sessoes': [{'dia': d, 'minutos': 40, 'intensidade': 'leve'} for d in ['terça', 'quinta', 'domingo']]}); a = await an(pg, q)
        ok('caminhada: plano com dias, ao ar livre, sem pedir equipamento nem bicicleta', a['ok'] and not a.get('pedirBike') and 'icicleta' not in json.dumps(a, ensure_ascii=False) and '3 de caminhada (120 min)' in a['totais'], a)
        t1 = await pg.evaluate(TUDO); r = await ap(pg, q)
        P = await pg.evaluate("state.planosCardio.caminhada")
        ok('caminhada gravada por dia', [s['dia'] for s in P['sessoes']] == [2, 4, 7] and P['local'] == 'Ao ar livre', P)
        hm = await home(pg)
        ok('Home: caminhada nos dias certos da Semana', all('caminhada' in hm['aria'][i] for i in (3, 6)) and not any('caminhada previst' in hm['aria'][i] or 'caminhada hoje' in hm['aria'][i] for i in (0, 2, 4)), hm['aria'])
        ok('Home: placar soma as modalidades e mostra Caminhada', 'de 6 atividades' in hm['txt'] and 'Caminhada' in hm['txt'] and 'Ciclismo' not in hm['txt'], hm['txt'])
        await pg.evaluate("[...document.querySelectorAll('#home-quick .si-dia')][6].click()"); await pg.wait_for_timeout(200)
        ok('Home: tocar no domingo mostra caminhada, tempo', '40 min' in (await pg.evaluate("document.querySelector('.si-lista').innerText")))
        await pg.evaluate("document.querySelector('.si-lista .si-linha.walk').click()"); await pg.wait_for_timeout(200)
        ok('Home: abre o plano de caminhada', 'Plano de caminhada' in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        await pg.evaluate("closeModal(); switchModule('run')"); await pg.wait_for_timeout(500)
        t = await pg.evaluate("document.querySelector('.screen.active').innerText")
        ok('Módulo Corrida (sem plano de corrida): cartão do plano de caminhada', 'Caminhada' in t and 'Ter 40 min' in t and 'Montar plano de ciclismo' not in t, t[:400])
        await pg.evaluate("switchModule('lift')")
        cal = await pg.evaluate("(() => { const n = new Date(); return Object.values(MT36C.mes({ ano:n.getFullYear(), mes:n.getMonth(), agora:Date.now(), run:{history:[],workouts:[]}, cardio: state.planosCardio })).flatMap(d => d.planejados.map(x => x.nome)); })()")
        ok('Agenda (calendário): caminhada planejada aparece', len(cal) >= 1 and all(c == 'Caminhada 40 min' for c in cal), cal)
        # registrar a caminhada conta no placar
        await pg.evaluate("window.__h = state.modules.run.history.slice(); state.modules.run.history.push({ id:'livre', name:'Caminhada', activity:'caminhada', at: Date.now(), duration:40, distance:3.4 })")
        W = await pg.evaluate("(() => { const w = mtSemanaIntegrada(); return { f:w.tot.walk.f, r:w.tot.run.f }; })()")
        ok('caminhada registrada conta como caminhada, não como corrida', W['f'] >= 1 and W['r'] == 0, W)
        await pg.evaluate("state.modules.run.history = window.__h")
        ok('caminhada: Desfazer', (await des(pg, r['id']))['ok'] and await pg.evaluate(TUDO) == t1, None)

        # ---- ciclismo: só com bicicleta confirmada ----
        q = ps(caminhada={'dias': ['terça', 'quinta'], 'minutos_por_dia': 30}, ciclismo={'sessoes': [{'dia': 'sábado', 'minutos': 60}]}); a = await an(pg, q)
        ok('sem bicicleta informada: ciclismo não entra, a caminhada entra', a['ok'] and 'ciclismo' not in a['mud'] and 'caminhada' in a['mud'] and a['pedirBike'] and 'Ciclismo ficou de fora' in a['nota'], a)
        a = await an(pg, dict(tipo='meta_semanal', modalidade='ciclismo', minutos=60))
        ok('meta de ciclismo sem bicicleta: também não', not a['ok'], a)
        await pg.evaluate("MTPlan.marcaBike(true)"); q = ps(ciclismo={'sessoes': [{'dia': 'quarta', 'minutos': 50, 'km': 15, 'intensidade': 'moderada'}, {'dia': 'sábado', 'minutos': 60}]})
        t1 = await pg.evaluate(TUDO); r = await ap(pg, q); hm = await home(pg)
        ok('com bicicleta: ciclismo com dias definidos, na Home', r['ok'] and 'ciclismo' in hm['aria'][2] and 'ciclismo' in hm['aria'][5] and 'Ciclismo' in hm['txt'], hm)
        ok('ciclismo: Desfazer', (await des(pg, r['id']))['ok'] and await pg.evaluate(TUDO) == t1)

        # ---- todas juntas ----
        q = ps(musculacao={'dias': ['segunda', 'terça', 'quinta', 'sexta']}, corrida={'dias': ['quarta', 'sábado']}, caminhada={'sessoes': [{'dia': 'terça', 'minutos': 30}, {'dia': 'domingo', 'minutos': 40}, {'dia': 'sábado', 'minutos': 20}]}, ciclismo={'sessoes': [{'dia': 'sábado', 'minutos': 40}]})
        a = await an(pg, q); r = await ap(pg, q); hm = await home(pg)
        ok('todas as modalidades: aplicadas juntas', r['ok'] and await pg.evaluate("[state.modules.lift.plan.workouts.length, state.modules.run.plan.workouts.length, state.planosCardio.caminhada.sessoes.length, state.planosCardio.ciclismo.sessoes.length]") == [4, 2, 3, 1], a)
        ok('todas: Home mostra cada uma no seu dia', 'musculação' in hm['aria'][3] and 'corrida' in hm['aria'][5] and 'caminhada' in hm['aria'][5] and 'ciclismo' in hm['aria'][5] and 'caminhada' in hm['aria'][6], hm['aria'])
        ok('todas: dia com 3 modalidades vira um marcador com o número (sem poluir)', await pg.evaluate("document.querySelectorAll('#home-quick .si-dia')[5].querySelector('.si-n3').textContent") == '3')
        await pg.locator('#home-quick').screenshot(path='/home/claude/tmp/p1-home.png')
        ok('Home enxuta também mostra a Semana', await pg.evaluate("document.getElementById('home-quick').offsetHeight") > 80)
        larg = await pg.evaluate("document.documentElement.scrollWidth")
        ok('todas: Home não vaza da tela', larg <= 390, larg)
        ok('todas: históricos preservados', await pg.evaluate(HIST) == h0)
        await pg.evaluate("switchModule('run'); goTab('sessions')"); await pg.wait_for_timeout(400); await pg.screenshot(path='/home/claude/tmp/p2-corrida.png', full_page=True); await pg.evaluate("switchModule('lift')")
        ok('todas: Desfazer integral', (await des(pg, r['id']))['ok'] and await pg.evaluate(TUDO) == t1)
        ok('mudança por outro caminho depois: Desfazer avisa em vez de apagar', await pg.evaluate("(q => { const r = mt369Aplicar(q); state.modules.lift.setup.selectedDays = [1,2]; const u = mt369Desfazer(r.id); return u.ok; })(" + json.dumps(ps(musculacao={'dias': ['segunda', 'terça', 'quinta', 'sexta']})) + ")") is False)
        await pg.evaluate("window.__h2 = state.modules.run.history"); await pg.evaluate(base)

        # ---- a conversa dos prints ----
        await ligar(pg); FILA.clear(); PEDIDOS.clear()
        FILA.extend(['Para mudar a quantidade, ajuste em Treinos.', E.bloco([ps(musculacao={'dias': ['segunda', 'terça', 'quinta', 'sexta']}, corrida={'dias': ['quarta', 'sábado']}, caminhada={'sessoes': [{'dia': 'domingo', 'minutos': 40}]}, motivo='emagrecer')], 'Montei sua semana.')])
        t = await T.conversar(pg, 'Estou disponível todos os dias. Pode aumentar minha musculação e organizar a corrida e caminhada da melhor maneira.')
        ok('resposta sem plano: o app pede o cartão de novo e ele vem', len(PEDIDOS) == 2 and 'Plano da semana: musculação 4x, corrida 2x, caminhada 1x' in t and 'ajuste em Treinos' not in t, t[-700:])
        ok('contou como uma mensagem só', await pg.evaluate("MTIA.carregar().then(() => MTIA.estado.consumo.req)") == 1)
        sis = PEDIDOS[0]['systemInstruction']['parts'][0]['text']
        ok('instruções: autonomia, sem a trava antiga', 'você TEM autonomia' in sis and 'MESMA quantidade' not in sis and 'Montar plano' not in sis)
        ok('contexto: equipamentos informados, bicicleta não presumida', '"bicicleta":"não informado"' in sis, sis[sis.find('"equipamentos"'):][:200])
        await pg.evaluate("document.querySelector('.mt367-prop details').open = true; document.querySelector('.mt3614-sem').scrollIntoView({block:'start'})"); await pg.screenshot(path='/home/claude/tmp/p3-cartao.png')
        ok('cartão: semana inteira, avisos e botão Confirmar à vista', all(x in t for x in ['Seg', 'Dom', 'Treinos de musculação', 'Treinos de corrida', 'Confirmar', 'Pedir ajuste', 'Recusar']))
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(400)
        ok('Confirmar aplica nas 3 modalidades', await pg.evaluate("[state.modules.lift.plan.workouts.length, state.modules.run.plan.workouts.length, state.planosCardio.caminhada.sessoes.length]") == [4, 2, 1])
        FILA.append('Certo.'); await pg.fill('#mt367-entrada', 'O que ficou para sábado?'); await pg.evaluate("mt367Enviar()"); await pg.wait_for_timeout(1200)
        ok('a IA fica sabendo que o cartão foi aplicado', 'aplicado)' in json.dumps(PEDIDOS[-1]['contents'], ensure_ascii=False), PEDIDOS[-1]['contents'])
        # IA nunca devolve o plano → o app monta
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop button')].find(b => b.textContent === 'Desfazer').click()"); PEDIDOS.clear(); FILA.extend(['Texto.', 'Texto de novo.'])
        t = await T.conversar(pg, 'Pode aumentar os dias da minha musculação e montar uma caminhada')
        ok('IA fraca (só texto duas vezes): o próprio app monta o plano e diz isso', len(PEDIDOS) == 2 and 'montado pelo próprio MetaTreino' in t and 'musculação 4x' in t and 'Confirmar' in t, t[-600:])
        PEDIDOS.clear(); FILA.append('Você treinou 3 vezes.'); await T.conversar(pg, 'Como foi minha semana?')
        ok('pergunta comum não gasta segunda chamada', len(PEDIDOS) == 1, len(PEDIDOS))
        # botão "Tenho bicicleta"
        FILA.append(E.bloco([ps(caminhada={'dias': ['terça'], 'minutos_por_dia': 30}, ciclismo={'sessoes': [{'dia': 'sábado', 'minutos': 40}]})]))
        t = await T.conversar(pg, 'Monte caminhada e pedal na semana'); ok('cartão pergunta da bicicleta sem travar a caminhada', 'Tenho bicicleta' in t and 'Confirmar' in t, t[-500:])
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop button')].find(b => b.textContent === 'Tenho bicicleta').click()"); await pg.wait_for_timeout(200)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText"); ok('"Tenho bicicleta": o ciclismo entra no mesmo cartão', '1 de ciclismo (40 min)' in t, t[-500:])
        # montagem manual de caminhada
        await pg.evaluate("closeModal(); delete state.planosCardio; mt3614CardioEditar('caminhada'); mt3614Ed('dia',1); mt3614Ed('dia',3); mt3614Ed('min',3,5)"); ok('editor de caminhada não vaza da janela', await pg.evaluate("(m => m.scrollWidth <= m.clientWidth + 1 && [...m.querySelectorAll('select')].every(s => s.getBoundingClientRect().right <= m.getBoundingClientRect().right))(document.getElementById('modal-inner'))")); await pg.screenshot(path='/home/claude/tmp/p4-editor.png')
        await pg.evaluate("mt3614Ed('salvar')"); ok('aluno também monta e ajusta a caminhada à mão', await pg.evaluate("state.planosCardio.caminhada.sessoes.map(s => [s.dia, s.min]).join('|')") == '1,30|3,35')
        # offline
        await pg.context.set_offline(True); r = await ap(pg, ps(caminhada={'dias': ['sexta'], 'minutos_por_dia': 30})); ok('sem internet: confirmar e desfazer um cartão continuam funcionando', r['ok'] and (await des(pg, r['id']))['ok']); await pg.context.set_offline(False)
        ok('sem erros de página', not [x for x in err if 'ERR_' not in x and 'status of' not in x], err[:4]); await b.close()

        # ---- conta sem nenhuma ficha nem equipamento ----
        b, pg, err = await nova(p, 360)
        await pg.evaluate("(() => { const h = state.modules.lift.history; state.modules = { lift:{ setup:{}, plan:null, history:h, createdAt:Date.now() } }; delete state.fichaSalva; delete state.planosCardio; delete state.metasCardio; state.active='lift'; saveData(); })()")
        h0 = await pg.evaluate(HIST); q = ps(musculacao={'vezes': 3}, corrida={'vezes': 2}, caminhada={'dias': ['domingo'], 'minutos_por_dia': 30}); a = await an(pg, q)
        ok('sem ficha anterior: cria musculação do zero com peso do corpo e avisa', a['ok'] and 'peso do corpo' in a['nota'] and len(a['secoes'][0]['itens']) == 3, a)
        r = await ap(pg, q)
        sobra = await pg.evaluate("state.modules.lift.plan.workouts.flatMap(w => w.exercises).filter(e => !(e.equip||[]).includes('casa') || /barra fixa|paralelas|no banco/i.test(e.name)).map(e => e.name)")
        ok('sem equipamento: nenhum exercício pede aparelho, barra fixa ou banco', r['ok'] and not sobra, sobra)
        ok('falta de equipamento não impede corrida nem caminhada', await pg.evaluate("state.modules.run.plan.workouts.length === 2 && !!state.planosCardio.caminhada && !state.planosCardio.ciclismo"))
        await home(pg); await pg.evaluate("goTab('sessions')"); await pg.wait_for_timeout(300); await pg.evaluate("goTab('plan')"); await pg.wait_for_timeout(300)
        ok('telas abrem com o plano novo', 'Peso do corpo' in await pg.evaluate("document.getElementById('plan-details').innerText"))
        u = await des(pg, r['id']); ok('sem ficha anterior: Desfazer volta a ficar sem planos, com o histórico', u['ok'] and await pg.evaluate("!state.modules.lift.plan && !state.modules.run && !state.planosCardio") and await pg.evaluate(HIST) == h0, u)
        # ficha com exercício que exige aparelho
        q = ps(musculacao={'treinos': [{'dia': d, 'nome': 'Corpo', 'exercicios': [{'nome': n, 'series': 3, 'repeticoes': '10-12'} for n in await pg.evaluate("['Peito','Costas','Pernas'].map(g => EX_BANK.find(c => c.name === g).items.find(i => !(i.equip||[]).includes('casa') && !(i.equip||[]).includes('halteres')).name)")]} for d in ['segunda', 'quinta']]})
        a = await an(pg, q); ok('exercício de academia para quem não tem: trocado por um possível, e avisado', a['ok'] and 'Trocado pelo equipamento que você tem' in a['nota'], a)
        ok('conta sem plano: sem erros de página', not [x for x in err if 'ERR_' not in x and 'status of' not in x], err[:4]); await b.close()
    f = [x for x in R if not x[1]]
    for n, c, x in R: print(('OK   ' if c else 'FALHA') + ' ' + n + ('' if c else '  → ' + str(x)[:700]))
    print(f'{len(R) - len(f)} ok / {len(f)} falhas'); sys.exit(1 if f else 0)
if __name__ == '__main__': asyncio.run(main())
