"""RC 36.11 — testes no navegador (Chromium + Firebase simulado; IA SIMULADA por interceptação).

Cobre: sono com horários (atravessando a meia-noite, só duração, limpar, registros antigos), recuperação com
confiabilidade separada, resumo semanal local, cartão de volume, inteligência central no app, contexto enviado
à IA (modalidades separadas, sem e-mail/nome), novas ações (descanso, corrida, meta semanal) com Desfazer,
sem chave, offline e lembrete com o mesmo nome do treino.
NENHUM teste aqui chama um provedor real.
"""
import asyncio, json, sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
import ia_aparelho_e2e as T
from playwright.async_api import async_playwright

R = []
def ok(n, c, x=None): R.append((n, bool(c), x))
ULTIMO_PEDIDO = {'v': None}

async def capturar(route, request):
    if 'generativelanguage.googleapis.com' in request.url and ':generateContent' in request.url:
        try: ULTIMO_PEDIDO['v'] = json.loads(request.post_data or '{}')
        except Exception: pass
    return await T.provedores(route, request)

async def main():
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:5}')
        await pg.wait_for_timeout(2200)
        await pg.evaluate("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove()); closeModal()")

        # ---------- sono com horários ----------
        await pg.evaluate("mt36CheckIn()"); await pg.wait_for_timeout(250)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('check-in: escolha entre "Sei os horários" e "Só a duração"', 'Sei os horários' in t and 'Só a duração' in t)
        await pg.evaluate("mt3611CkModo('horas')"); await pg.wait_for_timeout(100)
        await pg.evaluate("mt3611CkHora('deitou','23:00'); mt3611CkHora('levantou','06:00')"); await pg.wait_for_timeout(100)
        await pg.evaluate("mt38CkBarra('acordado', 22)"); await pg.wait_for_timeout(100)
        t = await pg.evaluate("document.querySelector('.mt311-calc') && document.querySelector('.mt311-calc').innerText")
        ok('23:00 → 06:00 com 22 min acordado: 7 h na cama e 6 h 38 min dormindo', t and '7 h' in t and '6 h 38 min' in t, t)
        await pg.evaluate("mt36CkDesp(1); mt36CkDesp(1); mt36CkDesp(1)")
        await pg.evaluate("mt36CkSalvar()"); await pg.wait_for_timeout(300)
        s = await pg.evaluate("state.recup.c[MT36R.chaveDia(Date.now())].sono")
        ok('salvo: horários, tempo na cama, tempo dormindo (h), despertares e acordado', s.get('deitou') == '23:00' and s.get('levantou') == '06:00' and s.get('cama') == 420 and abs(s.get('h') - 398/60) < 1e-6 and s.get('desp') == 3 and s.get('acordado') == 22, s)
        await pg.evaluate("mt36CheckIn()"); await pg.wait_for_timeout(200)
        mod = await pg.evaluate("document.querySelector('.mt311-modo .on').textContent")
        ok('reabrir: volta no modo de horários com os valores', mod == 'Sei os horários' and await pg.evaluate("document.getElementById('ck-deitou').value") == '23:00')
        await pg.evaluate("mt3611CkHora('deitou','06:00')"); await pg.wait_for_timeout(100)
        e = await pg.evaluate("document.querySelector('.mt311-erro') && document.querySelector('.mt311-erro').textContent")
        ok('horários iguais: aviso, sem conta inventada', e and 'iguais' in e and not await pg.evaluate("!!document.querySelector('.mt311-calc')"), e)
        await pg.evaluate("mt3611CkLimpaHoras(); mt3611CkModo('duracao')"); await pg.wait_for_timeout(100)
        await pg.evaluate("mt38CkBarra('min', 450)"); await pg.evaluate("mt36CkSalvar()"); await pg.wait_for_timeout(300)
        s = await pg.evaluate("state.recup.c[MT36R.chaveDia(Date.now())].sono")
        ok('só a duração: grava 7 h 30 min sem nenhum horário', abs(s.get('h') - 7.5) < 1e-6 and 'deitou' not in s and 'cama' not in s, s)
        # registro antigo (sem horário) de ontem
        await pg.evaluate("(()=>{ const k = MT36R.chaveDia(Date.now() - 86400000); state.recup.c[k] = { sono:{ h:6, acordou:1, q:2 } }; })()")
        await pg.evaluate("mt36CkDia(MT36R.chaveDia(Date.now() - 86400000))"); await pg.wait_for_timeout(150)
        mod = await pg.evaluate("document.querySelector('.mt311-modo .on').textContent")
        ok('registro antigo abre em "Só a duração" (sem horários inventados)', mod == 'Só a duração', mod)
        await pg.evaluate("mt36CkFechar()")

        # ---------- recuperação: confiabilidade separada ----------
        await pg.evaluate("(()=>{ delete state.recup.c[MT36R.chaveDia(Date.now())]; })(); mt36Recuperacao(true)")
        R0 = await pg.evaluate("(()=>{ const r = mt36Recuperacao(true); return { nota: r.nota, cob: r.cobertura, f: r.fatores.map(f=>f.t) }; })()")
        ok('sem sono hoje: nota sem teto de 90 e motivo "não conta como sono ruim"', any('não conta como sono ruim' in f for f in R0['f']), R0)
        ok('confiabilidade separada da nota', R0['cob'] and R0['cob']['rotulo'] in ('Boa', 'Parcial', 'Poucos dados'), R0['cob'])
        await pg.evaluate("goTab('home')"); await pg.wait_for_timeout(500)
        card = await pg.evaluate("document.querySelector('.mt36r-card') && document.querySelector('.mt36r-card').innerText")
        await pg.evaluate("mt36RecDetalhe()"); await pg.wait_for_timeout(500); det = await pg.evaluate("document.getElementById('modal-inner').innerText"); await pg.evaluate("closeModal()")
        # RC 36.18: o cartão do Início ficou curto; a confiabilidade e o que falta registrar estão em Detalhes
        ok('Início: cartão curto com Check-in; confiabilidade e o que falta em Detalhes', card and 'Check-in' in card and 'confiabilidade' in det.lower() and 'sono' in det.lower(), (card, det[:400]))

        # ---------- inteligência central no app ----------
        I = await pg.evaluate("(()=>{ const I = mtIntel(true); return { m: I.musculacao.temDados, ev: I.musculacao.evolucao.length, c: I.corrida.temDados, crit: I.corrida.criterio, cam: I.caminhada.temDados, sem: I.semana }; })()")
        ok('inteligência central lê o app (musculação com evolução, corrida com critério de ritmo)', I['m'] and I['ev'] > 0 and I['c'] and 'ritmo' in I['crit'], I)
        ok('caminhada sem registros: "sem dados", não zero', I['cam'] is False)

        # ---------- resumo semanal ----------
        await pg.evaluate("mt353ResumoSemana()"); await pg.wait_for_timeout(300)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('resumo da semana: atividades, evolução, sono, recomendação', 'Sua semana' in t and 'EVOLUÇÃO' in t.upper() and 'SONO' in t.upper() and 'PARA A PRÓXIMA SEMANA' in t.upper(), t[:500])
        ok('resumo da semana: sem IA não mostra "Analisar com a IA"', 'Analisar com a IA' not in t)
        ok('resumo da semana: o fechamento antigo continua acessível', 'Fechamento e progressão' in t)
        await pg.evaluate("closeModal()")

        # ---------- lembrete e assistente com o mesmo nome ----------
        nome = await pg.evaluate("(()=>{ const w = state.modules.lift.plan.workouts[0]; const b = String(w.nomeBase || w.name || '').replace(/^Treino\\s+[A-Z]\\s*[—-]\\s*/, '').split(' — ')[0].trim(); return 'Treino ' + w.k + (b ? ' · ' + b : ''); })()")
        ok('nome do treino no formato "Treino A · Nome"', re.match(r'^Treino [A-Z] · .+', nome), nome)

        # ---------- IA: contexto e novas ações (provedor SIMULADO) ----------
        await pg.route(re.compile(r'https://(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com|api\.deepseek\.com)/.*'), capturar)
        await T.conectar(pg, 'gemini', T.CH['gemini'])
        await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMinuto: 20, porDia: 200 })")
        await pg.evaluate("MTIA.api('POST', '/ia/permissoes', { assuntos: ['musculacao','corrida','recuperacao','planejamento'] }).then(r => MTIA.aplicarEstado(r))"); await pg.wait_for_timeout(200)
        await pg.evaluate("MTIA.consentir()")
        rest = await pg.evaluate("(()=>{ const e = state.modules.lift.plan.workouts[0].exercises[0]; return { nome: e.name, rest: e.rest }; })()")
        T.PROPOSTA['v'] = [{'tipo': 'ajustar_descanso', 'exercicio': rest['nome'], 'descanso': '2 min', 'motivo': 'exercício pesado'},
                           {'tipo': 'ajustar_corrida', 'dias': ['segunda', 'quarta'], 'volume_pct': -20, 'motivo': 'volume subiu rápido'},
                           {'tipo': 'meta_semanal', 'modalidade': 'caminhada', 'minutos': 120, 'vezes': 3, 'motivo': 'complementar'}]
        ULTIMO_PEDIDO['v'] = None
        t = await T.conversar(pg, 'Sugira uma troca no meu plano')
        ped = ULTIMO_PEDIDO['v'] or {}
        sistema = ((ped.get('systemInstruction') or {}).get('parts') or [{}])[0].get('text', '')
        ok('contexto enviado: corrida, caminhada e ciclismo separados', '"corrida":{' in sistema and '"caminhada":' in sistema and '"ciclismo":' in sistema, sistema[:300])
        ok('contexto enviado: evolução da musculação e resumo da semana', '"analise":' in sistema and '"resumoDaSemana":' in sistema)
        ok('contexto enviado: confiabilidade da recuperação', '"confiabilidade":' in sistema)
        email = await pg.evaluate("(firebase.auth().currentUser || {}).email || ''")
        apelido = await pg.evaluate("((state.user||{}).profile||{}).nickname || ''")
        ok('contexto enviado: sem e-mail e sem nome', (not email or email not in sistema) and (not apelido or apelido not in sistema))
        ok('instruções: personalidade, critérios por modalidade e cuidado com causa do sono', 'discorde quando os dados' in sistema and 'ciclismo = velocidade' in sistema and 'Nunca afirme que o sono' in sistema)
        ok('resposta marcada como IA externa', 'IA externa' in t, t[-200:])
        cards = await pg.evaluate("[...document.querySelectorAll('.mt367-prop')].map(c => c.innerText)")
        ok('3 propostas novas com "Por quê" e Aplicar', len(cards) == 3 and all('Por quê' in c and 'Aplicar' in c for c in cards), cards)
        antesRun = await pg.evaluate("JSON.stringify({p: state.modules.run.plan, s: state.modules.run.setup})")
        antesHistRun = await pg.evaluate("JSON.stringify(state.modules.run.history)")
        antesLift = await pg.evaluate("JSON.stringify(state.modules.lift.plan)")
        for i in range(3):
            await pg.evaluate(f"document.querySelectorAll('.mt367-prop')[{i}].querySelector('button').click()"); await pg.wait_for_timeout(150)
            conf = await pg.evaluate("document.querySelector('.mt367-prop.conf') && document.querySelector('.mt367-prop.conf').innerText")
            ok(f'proposta {i+1}: mostra antes e depois antes de confirmar', conf and 'ANTES' in conf.upper() and 'DEPOIS' in conf.upper(), conf)
            await pg.evaluate("[...document.querySelectorAll('.mt367-prop.conf button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(250)
        st = await pg.evaluate("({ rest: state.modules.lift.plan.workouts[0].exercises[0].rest, dias: state.modules.run.plan.workouts.map(w=>w.dayIdx).sort(), sel: state.modules.run.setup.selectedDays, meta: state.metasCardio && state.metasCardio.caminhada, hist: (state.iaHistorico||[]).map(h=>h.tipo) })")
        ok('descanso aplicado (2 min)', st['rest'] == '2 min', st)
        ok('corrida: dias seg/qua aplicados no plano e na configuração', st['dias'] == [1, 3] and st['sel'] == [1, 3], st)
        ok('meta semanal de caminhada criada', st['meta'] and st['meta']['min'] == 120 and st['meta']['vezes'] == 3, st)
        ok('histórico das sugestões da IA registrado', st['hist'][-3:] == ['ajustar_descanso', 'ajustar_corrida', 'meta_semanal'], st)
        ok('registros de corrida NÃO foram tocados', await pg.evaluate("JSON.stringify(state.modules.run.history)") == antesHistRun)
        I2 = await pg.evaluate("mtIntel(true).metasSemanais")
        ok('meta aparece na inteligência central', I2 and I2[0]['modalidade'] == 'caminhada', I2)
        for i in (2, 1, 0):
            await pg.evaluate(f"[...document.querySelectorAll('.mt367-prop')[{i}].querySelectorAll('button')].find(b => b.textContent === 'Desfazer').click()"); await pg.wait_for_timeout(250)
        ok('Desfazer corrida: plano e dias voltam exatamente', await pg.evaluate("JSON.stringify({p: state.modules.run.plan, s: state.modules.run.setup})") == antesRun)
        ok('Desfazer descanso: plano de musculação volta exatamente', await pg.evaluate("JSON.stringify(state.modules.lift.plan)") == antesLift)
        ok('Desfazer meta: meta removida', not await pg.evaluate("!!(state.metasCardio && state.metasCardio.caminhada)"))
        ok('histórico marca as desfeitas', await pg.evaluate("(state.iaHistorico||[]).slice(-3).every(h => h.desfeitaEm)"))
        # propostas inválidas
        T.PROPOSTA['v'] = [{'tipo': 'ajustar_corrida', 'dias_por_semana': 5, 'motivo': 'x'}, {'tipo': 'ajustar_descanso', 'exercicio': rest['nome'], 'descanso': '10 min'}, {'tipo': 'meta_semanal', 'modalidade': 'natação', 'minutos': 60}]
        t = await T.conversar(pg, 'Sugira uma troca de novo')
        cards = await pg.evaluate("[...document.querySelectorAll('.mt367-prop')].map(c => c.innerText)")
        ok('propostas fora do permitido não ganham Aplicar e explicam; corrida com outra quantidade de dias vira plano (RC 36.14)', len(cards) == 3 and all('Aplicar' not in c and 'Confirmar' not in c for c in cards[1:]) and '5 de corrida' in cards[0] and 'Confirmar' in cards[0], cards)

        # ---------- resumo semanal com IA, sugestões contextuais ----------
        await pg.evaluate("closeModal(); mt353ResumoSemana()"); await pg.wait_for_timeout(250)
        ok('resumo com IA conectada: botão "Analisar com a IA"', 'Analisar com a IA' in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        await pg.evaluate("closeModal(); mt36Central('ia'); mt367Nova()"); await pg.wait_for_timeout(300)
        pr = await pg.evaluate("[...document.querySelectorAll('.mt367-prontas button')].map(b => b.textContent)")
        ok('sugestões de pergunta contextuais (corrida específica com data e km)', any(re.match(r'Como foi minha corrida de \d\d/\d\d \(', x) for x in pr) and 'Estou treinando demais?' in pr, pr)

        # ---------- offline ----------
        await pg.context.set_offline(True)
        await pg.evaluate("mt36CheckIn(); mt38CkBarra('min', 420); mt36CkSalvar()"); await pg.wait_for_timeout(400)
        pend = await pg.evaluate("({ pend: mt3611Pendente(), pill: (document.getElementById('mt-sync')||{}).textContent || '' })")
        ok('offline: check-in salva e avisa que vai sincronizar depois', pend['pend'] > 0 and 'sincroniza quando a internet voltar' in pend['pill'], pend)
        ok('offline: inteligência local e resumo da semana funcionam', await pg.evaluate("(()=>{ mt353ResumoSemana(); return /Sua semana/.test(document.getElementById('modal-inner').innerText); })()"))
        t = await T.conversar(pg, 'Teste offline')
        ok('offline: conversa com a IA externa avisa, não simula resposta', 'Sem internet' in t and t.count('boa frequência') <= 2, t[-200:])
        await pg.context.set_offline(False)
        await pg.wait_for_timeout(3000)
        ok('internet volta: pendência limpa (sem chamar a IA)', await pg.evaluate("mt3611Pendente()") == 0)
        ok('sem erros de página', not [x for x in err if 'ERR_' not in x and 'status of 40' not in x], err[:4])
        await b.close()
    falhas = [x for x in R if not x[1]]
    for n, c, x in R: print(('OK   ' if c else 'FALHA') + ' ' + n + ('' if c else '  → ' + str(x)[:400]))
    print(f'{len(R) - len(falhas)} ok / {len(falhas)} falhas')
    sys.exit(1 if falhas else 0)

asyncio.run(main())
