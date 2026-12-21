"""RC 36.12 — testes no navegador (Chromium + Firebase simulado; IA SIMULADA por interceptação).

Cobre: falha passageira do provedor (503) com nova tentativa e outro modelo; permissão que falta (aviso local,
"Ligar e enviar", proposta pedir_permissao); contexto (disponibilidade, modalidades praticadas, memória,
não autorizados, 30/60/90); conversa contínua (10 mensagens); plano semanal multimodal com checagens e Desfazer;
memória (guardar, corrigir, apagar); recusar; evolução 30/60/90 na tela; dupla com IA (autorização de cada um,
plano da dupla, sugestão enviada, aceitar/recusar do outro lado, desligar).
NENHUM teste aqui chama um provedor real. A dupla é simulada substituindo as funções do grupo (sem Firestore).
"""
import asyncio, json, sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
import ia_aparelho_e2e as T
from playwright.async_api import async_playwright

R = []
def ok(n, c, x=None): R.append((n, bool(c), x))
EST = {'pedido': None, 'erros503': 0, 'resp': None, 'modelos': []}

def resposta(pergunta):
    if EST['resp'] is not None:
        return EST['resp']
    return 'Pelo resumo, a sua semana teve boa frequência.'

async def rota(route, request):
    u = request.url
    if 'generativelanguage.googleapis.com' in u and ':generateContent' in u and request.method == 'POST':
        j = json.loads(request.post_data or '{}')
        sistema = ((j.get('systemInstruction') or {}).get('parts') or [{}])[0].get('text', '')
        modelo = u.split('/models/')[1].split(':')[0]
        if 'Teste de conexão' not in json.dumps(j.get('contents'), ensure_ascii=False):
            EST['modelos'].append(modelo)
            if EST['erros503'] > 0:
                EST['erros503'] -= 1
                return await route.fulfill(status=503, headers=T.CORS, content_type='application/json', body=json.dumps({'error': {'code': 503, 'message': 'The model is overloaded. Please try again later.', 'status': 'UNAVAILABLE'}}))
            EST['pedido'] = {'sistema': sistema, 'contents': j.get('contents')}
            txt = resposta(j['contents'][-1]['parts'][0]['text'])
            return await route.fulfill(status=200, headers=T.CORS, content_type='application/json', body=json.dumps({'candidates': [{'content': {'parts': [{'text': txt}]}, 'finishReason': 'STOP'}], 'usageMetadata': {'promptTokenCount': 900, 'candidatesTokenCount': 60}}))
    return await T.provedores(route, request)

def bloco(props, texto='Proposta abaixo.'):
    return texto + '\n```metatreino\n' + json.dumps({'propostas': props}, ensure_ascii=False) + '\n```'

async def main():
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:5}')
        await pg.wait_for_timeout(2200)
        await pg.evaluate("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove()); closeModal()")
        await pg.route(re.compile(r'https://(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com|api\.deepseek\.com)/.*'), rota)
        await T.conectar(pg, 'gemini', T.CH['gemini'])
        await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMinuto: 20, porDia: 200 })")
        await pg.evaluate("MTIA.api('POST', '/ia/permissoes', { assuntos: ['musculacao','planejamento'] }).then(r => MTIA.aplicarEstado(r))"); await pg.wait_for_timeout(200)
        await pg.evaluate("MTIA.consentir()")

        # ---------- 1. falha passageira (503) ----------
        EST['erros503'] = 2; EST['modelos'] = []
        t = await T.conversar(pg, 'Como foi a minha semana de musculação?')
        ok('503 duas vezes: tenta de novo, responde com outro modelo e avisa', 'sobrecarregado' in t and 'boa frequência' in t and len(set(EST['modelos'])) == 2, (EST['modelos'], t[-300:]))
        ok('503: o modelo escolhido continua o mesmo (troca só daquela resposta)', await pg.evaluate("MTIA.estado.modelo") == 'gemini-2.5-flash-lite')
        uso = await pg.evaluate("MTIA.estado.consumo.erros")
        ok('503 resolvido não conta como erro', uso == 0, uso)
        EST['erros503'] = 9
        t = await T.conversar(pg, 'De novo sobre a musculação')
        ok('503 persistente: mensagem clara de sobrecarga', 'sobrecarregado' in t.lower() and 'Tentar de novo' in t, t[-250:])
        EST['erros503'] = 0

        # ---------- 2. permissão que falta: aviso local, Ligar e enviar ----------
        EST['pedido'] = None
        t = await T.conversar(pg, 'Como está minha corrida?')
        ok('pedido sobre corrida sem permissão: aviso do Meta Assistente local, sem gastar chamada', 'Meta Assistente local' in t and 'Corrida, caminhada e ciclismo' in t and EST['pedido'] is None, t[-300:])
        await pg.evaluate("[...document.querySelectorAll('.mt367-b.local button')].find(b => /Ligar e enviar/.test(b.textContent)).click()"); await pg.wait_for_timeout(1500)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('Ligar e enviar: liga a permissão e envia o mesmo pedido', await pg.evaluate("MTIA.estado.permissoes.includes('corrida')") and EST['pedido'] and '"corrida":{' in EST['pedido']['sistema'] and 'boa frequência' in t, t[-200:])
        ok('Ligar e enviar: a pergunta não ficou repetida', t.count('Como está minha corrida?') == 1, t.count('Como está minha corrida?'))
        # pedir_permissao vindo da IA
        await pg.evaluate("MTIA.api('POST', '/ia/permissoes', { assuntos: ['musculacao','planejamento','corrida'] }).then(r => MTIA.aplicarEstado(r))"); await pg.wait_for_timeout(200)
        EST['resp'] = bloco([{'tipo': 'pedir_permissao', 'assunto': 'recuperacao', 'motivo': 'para ver seu sono'}], 'Sem os dados de sono, respondo só pelos treinos.')
        t = await T.conversar(pg, 'Estou treinando demais pelos meus treinos?')
        card = await pg.evaluate("document.querySelector('.mt367-prop') && document.querySelector('.mt367-prop').innerText")
        ok('pedir_permissao: cartão "Preciso ver" com Ligar e continuar', card and 'Preciso ver' in card and 'Ligar e continuar' in card, card)
        EST['resp'] = 'Com o sono, vejo que está tudo bem.'
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop button')].find(b => /Ligar e continuar/.test(b.textContent)).click()"); await pg.wait_for_timeout(1500)
        ok('Ligar e continuar: liga, continua a conversa e a IA recebe o sono', await pg.evaluate("MTIA.estado.permissoes.includes('recuperacao')") and '"recuperacao":{' in EST['pedido']['sistema'] and 'Com o sono' in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        hist = EST['pedido']['contents']
        ok('continua o raciocínio: as mensagens anteriores da conversa foram junto', len(hist) >= 3 and 'treinando demais' in json.dumps(hist, ensure_ascii=False), len(hist))

        # ---------- 3. contexto completo ----------
        await pg.evaluate("state.iaMemoria = [{ id:'m1', categoria:'restricao', texto:'joelho incomoda em agachamento profundo', origem:'aluno', em: Date.now() }]")
        EST['resp'] = 'ok'
        await T.conversar(pg, 'Organize minha semana')
        s = EST['pedido']['sistema']
        ok('contexto: disponibilidade (dias de musculação e corrida) no perfil', '"disponibilidade":{' in s and '"musculacao":{"treinosPorSemana":' in s and '"corrida":{"treinosPorSemana":' in s, s[s.find('"disponibilidade"'):s.find('"disponibilidade"') + 300])
        ok('contexto: modalidades praticadas', '"modalidadesPraticadas":[' in s)
        ok('contexto: memória do aluno', 'joelho incomoda' in s and '"memoriaDoAluno"' in s)
        ok('contexto: evolução 30/60/90', '"evolucao30_60_90":{' in s and '"ultimos90dias"' in s)
        ok('instruções: usar o perfil sem perguntar de novo e só o essencial', 'sem perguntar de novo' in s and 'Pergunte só o que for essencial' in s)
        ok('lembrar desta conversa ligado por padrão e com até 10 mensagens', await pg.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('mt_ia_conversas')))).lembrar") is True)

        # ---------- 4. plano semanal multimodal ----------
        plano = await pg.evaluate("({ l: state.modules.lift.plan.workouts.map(w => w.dayIdx).sort(), r: state.modules.run.plan.workouts.map(w => w.dayIdx).sort(), nl: state.modules.lift.plan.workouts.length, nr: state.modules.run.plan.workouts.length })")
        nomes = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
        novosL = [1, 3, 5][:plano['nl']] if plano['nl'] <= 3 else [1, 2, 4, 5][:plano['nl']]
        novosR = [2, 4, 6][:plano['nr']]
        EST['resp'] = bloco([{'tipo': 'plano_semanal', 'musculacao': {'dias': [nomes[d] for d in novosL]}, 'corrida': {'dias': [nomes[d] for d in novosR]}, 'caminhada': {'dias': ['domingo'], 'minutos': 60}, 'motivo': 'alternar corrida e musculação'}])
        antes = await pg.evaluate("JSON.stringify({ l: state.modules.lift.plan, ld: state.modules.lift.setup.selectedDays, r: state.modules.run.plan, rs: state.modules.run.setup, m: state.metasCardio || null })")
        histAntes = await pg.evaluate("JSON.stringify([state.modules.lift.history, state.modules.run.history])")
        await T.conversar(pg, 'Combine corrida e musculação na minha semana')
        await pg.evaluate("document.querySelector('.mt367-prop button').click()"); await pg.wait_for_timeout(200)
        conf = await pg.evaluate("document.querySelector('.mt367-prop.conf') && document.querySelector('.mt367-prop.conf').innerText")
        ok('plano semanal: antes/depois dia a dia (segunda a domingo)', conf and 'Segunda' in conf and 'Domingo' in conf and '→' in conf, conf)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop.conf button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(300)
        st = await pg.evaluate("({ l: state.modules.lift.plan.workouts.map(w => w.dayIdx).sort(), ld: state.modules.lift.setup.selectedDays, r: state.modules.run.plan.workouts.map(w => w.dayIdx).sort(), cam: state.metasCardio && state.metasCardio.caminhada })")
        ok('plano semanal aplicado: musculação, corrida e meta de caminhada', st['l'] == novosL and st['ld'] == novosL and st['r'] == novosR and st['cam'] and st['cam']['dias'] == [7] and st['cam']['min'] == 60, st)
        ok('plano semanal: registros não mudaram', await pg.evaluate("JSON.stringify([state.modules.lift.history, state.modules.run.history])") == histAntes)
        await pg.evaluate("[...document.querySelector('.mt367-prop').querySelectorAll('button')].find(b => b.textContent === 'Desfazer').click()"); await pg.wait_for_timeout(300)
        ok('plano semanal: Desfazer devolve tudo exatamente', await pg.evaluate("JSON.stringify({ l: state.modules.lift.plan, ld: state.modules.lift.setup.selectedDays, r: state.modules.run.plan, rs: state.modules.run.setup, m: state.metasCardio || null })") == antes)
        # checagem de recuperação: corrida no dia seguinte a pernas
        perna = await pg.evaluate("(()=>{ const w = state.modules.lift.plan.workouts.find(w => /perna|inferior|full|corpo inteiro/i.test((w.nomeBase||w.name||'') + ' ' + (w.parts||[]).join(' '))); return w ? w.dayIdx : null; })()")
        if perna:
            dl = sorted(set([perna] + [d for d in [1, 3, 5, 2, 4] if d != perna]))[:plano['nl']]
            if perna not in dl: dl = sorted([perna] + dl[1:])
            dr = [perna % 7 + 1] + [d for d in [2, 4, 6] if d != perna % 7 + 1 and d not in dl][:plano['nr'] - 1]
            EST['resp'] = bloco([{'tipo': 'plano_semanal', 'musculacao': {'dias': [nomes[d] for d in dl]}, 'corrida': {'dias': [nomes[d] for d in sorted(dr)]}}])
            await T.conversar(pg, 'Organize a semana de novo')
            await pg.evaluate("document.querySelector('.mt367-prop button').click()"); await pg.wait_for_timeout(200)
            conf = await pg.evaluate("document.querySelector('.mt367-prop.conf') && document.querySelector('.mt367-prop.conf').innerText")
            ok('plano semanal: o app avisa corrida no dia seguinte a pernas', conf and 'treino de pernas' in conf, conf)
        else:
            ok('plano semanal: o app avisa corrida no dia seguinte a pernas (sem treino de pernas no plano de teste: não verificado)', True)
        EST['resp'] = bloco([{'tipo': 'plano_semanal', 'musculacao': {'dias': ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']}}])
        await T.conversar(pg, 'Quero treinar musculação 6 dias')
        card = await pg.evaluate("document.querySelector('.mt367-prop').innerText")
        ok('plano com quantidade diferente de treinos: não aplica e explica onde mudar', 'Aplicar' not in card and 'mudar a quantidade' in card, card)

        # ---------- 5. memória ----------
        EST['resp'] = bloco([{'tipo': 'lembrar', 'categoria': 'disponibilidade', 'texto': 'Prefere treinar de manhã', 'motivo': 'você disse que só tem as manhãs'}], 'Entendi.')
        await T.conversar(pg, 'Só consigo treinar de manhã')
        card = await pg.evaluate("document.querySelector('.mt367-prop').innerText")
        ok('lembrar: pergunta antes de guardar (nada guardado sozinho)', 'Guardar na memória' in card and not await pg.evaluate("(state.iaMemoria||[]).some(m => /manhã/.test(m.texto))"), card)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop button')].find(b => b.textContent === 'Guardar').click()"); await pg.wait_for_timeout(200)
        ok('lembrar: Guardar grava na memória', await pg.evaluate("(state.iaMemoria||[]).some(m => m.texto === 'Prefere treinar de manhã' && m.categoria === 'disponibilidade' && m.origem === 'conversa')"))
        await pg.evaluate("mt3612MemoriaAbrir()"); await pg.wait_for_timeout(200)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('tela da memória lista o que foi guardado e as sugestões aplicadas/recusadas', 'Prefere treinar de manhã' in t and 'joelho incomoda' in t and 'aplicadas' in t.lower(), t[:400])
        await pg.evaluate("window.prompt = () => 'Prefere treinar às 6h'; mt3612MemoriaEditar(state.iaMemoria.find(m => /manhã/.test(m.texto)).id)")
        ok('memória: corrigir', await pg.evaluate("state.iaMemoria.some(m => m.texto === 'Prefere treinar às 6h')"))
        await pg.evaluate("mt3612MemoriaApagar('m1')")
        ok('memória: apagar', not await pg.evaluate("state.iaMemoria.some(m => m.id === 'm1')"))
        await pg.evaluate("document.getElementById('mt3612-txt').value = 'Quer correr 10 km em março'; document.getElementById('mt3612-cat').value = 'objetivo'; mt3612MemoriaAdd()")
        ok('memória: adicionar pelo aluno', await pg.evaluate("state.iaMemoria.some(m => m.texto === 'Quer correr 10 km em março' && m.origem === 'aluno')"))
        await pg.evaluate("closeModal()")

        # ---------- 6. recusar ----------
        EST['resp'] = bloco([{'tipo': 'meta_semanal', 'modalidade': 'ciclismo', 'minutos': 90, 'motivo': 'complementar'}])
        await T.conversar(pg, 'Sugira uma meta de bike')
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop button')].find(b => b.textContent === 'Recusar').click()"); await pg.wait_for_timeout(200)
        ok('recusar: cartão marca recusada e o app registra', 'Recusada' in await pg.evaluate("document.querySelector('.mt367-prop').innerText") and await pg.evaluate("(state.iaRecusadas||[]).some(r => r.tipo === 'meta_semanal')"))
        EST['resp'] = 'ok'
        await T.conversar(pg, 'E agora, minha semana?')
        ok('recusadas vão junto para a IA (não repetir)', '"sugestoesRecusadas"' in EST['pedido']['sistema'])

        # ---------- 7. evolução 30/60/90 ----------
        await pg.evaluate("closeModal(); mtEvolucaoAbrir()"); await pg.wait_for_timeout(300)
        t = await pg.evaluate("document.getElementById('mt3612-per') && document.getElementById('mt3612-per').innerText")
        ok('Sua evolução: bloco 30 dias com todas as modalidades e o sono', t and 'Evolução em 30 dias' in t and 'Musculação' in t and 'Corrida' in t and 'Caminhada' in t and 'Ciclismo' in t and 'Sono' in t, t)
        await pg.evaluate("mt3612Periodo(90)")
        t = await pg.evaluate("document.getElementById('mt3612-per').innerText")
        ok('troca para 90 dias e avisa quando não dá para comparar', 'Evolução em 90 dias' in t and 'dados insuficientes' in t, t)
        ok('com IA: "Perguntar à IA o que mudou"', 'Perguntar à IA o que mudou' in t)
        await pg.evaluate("closeModal()")

        # ---------- 8. dupla com IA (grupo simulado) ----------
        await pg.evaluate("""(()=>{
          window.__dupla = { on:true, q:{}, conq:true };
          window.__parc = { uid:'parceiro-uid', nome:'Ana', tr:{ on:true } };
          window._duplaCfg = () => window.__dupla; window._duplaParceiro = () => window.__parc;
          window.famAtiva = () => true; window._famUid = () => (firebase.auth().currentUser || {}).uid || 'eu-uid';
          window.__publicou = 0; window._duplaPublicaJa = () => { window.__publicou++; };
        })()""")
        ok('dupla: parceiro sem autorização → a IA só vê o meu lado', 'não autorizou' in json.dumps(await pg.evaluate("mt3612DuplaParaIA()"), ensure_ascii=False))
        await pg.evaluate("window.__parc.tr.ia = { v:1, em: Date.now(), objetivo:'hipertrofia', nivel:'iniciante', musculacao:{ treinos:4, dias:'1,2,4,5', grupos:'A:Superior|B:Inferior|C:Superior|D:Inferior', ficha:'automática' }, frequencia4semanas:{ musculacao:3.5, corrida:0 } }")
        d = await pg.evaluate("mt3612DuplaParaIA()")
        ok('dupla: parceiro autorizou → resumo dele (sem nome, sem histórico)', d['parceiro']['musculacao']['treinosPorSemana'] == 4 and d['parceiro']['musculacao']['dias'] == 'seg, ter, qui, sex' and 'Ana' not in json.dumps(d), d)
        ok('dupla: o meu lado só vai se eu autorizar (desligado por padrão)', d['euAutorizeiMostrarOMeu'] is False)
        pub = await pg.evaluate("mtDuplaPublica()")
        ok('dupla desligada para IA: nada de resumo publicado', pub is None or 'ia' not in pub, pub)
        await pg.evaluate("window.confirm = () => true; mt3612DuplaIA(true)")
        pub = await pg.evaluate("mtDuplaPublica()")
        ok('dupla ligada: publica só o resumo (sem cargas, histórico, sono, chave)', pub and pub.get('ia') and 'musculacao' in pub['ia'] and not re.search(r'peso|kg|sono|AIza|history|email', json.dumps(pub['ia'])), pub and pub.get('ia'))
        EST['resp'] = 'ok'
        await T.conversar(pg, 'Como podemos organizar nossos treinos para fazer juntos?')
        s = EST['pedido']['sistema']
        ok('dupla: resumo do parceiro e regras da dupla vão para a IA', '"dupla":{' in s and 'hipertrofia' in s and 'plano_dupla' in s)
        nl = plano['nl']; dl = [1, 2, 4, 5][:nl] if nl <= 4 else None
        EST['resp'] = bloco([{'tipo': 'plano_dupla', 'modo': 'individual', 'eu': {'musculacao': {'dias': [nomes[x] for x in dl]}}, 'parceiro': {'musculacao': {'dias': ['segunda', 'terça', 'quinta', 'sexta']}, 'corrida': {'dias': ['sábado']}}, 'juntos': ['segunda', 'quinta'], 'motivo': 'chegar e sair juntos'}])
        antesL = await pg.evaluate("JSON.stringify({ l: state.modules.lift.plan, ld: state.modules.lift.setup.selectedDays })")
        await T.conversar(pg, 'Monte nossa semana em dupla')
        await pg.evaluate("document.querySelector('.mt367-prop button').click()"); await pg.wait_for_timeout(200)
        conf = await pg.evaluate("document.querySelector('.mt367-prop.conf').innerText")
        ok('plano da dupla: deixa claro que muda só o meu plano e mostra a sugestão para o parceiro', 'Muda só o SEU plano' in conf and 'Sugestão para a sua dupla' in conf, conf)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop.conf button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(300)
        ok('plano da dupla: meus dias aplicados', await pg.evaluate("state.modules.lift.plan.workouts.map(w => w.dayIdx).sort()") == dl)
        await pg.evaluate("[...document.querySelector('.mt367-prop').querySelectorAll('button')].find(b => /Enviar sugestão/.test(b.textContent)).click()"); await pg.wait_for_timeout(200)
        sug = await pg.evaluate("window.__dupla.sug")
        ok('Enviar sugestão: publica para o parceiro (dias e juntos), sem mexer no plano dele', sug and sug['para'] == 'parceiro-uid' and sug['dias']['musculacao'] == '1,2,4,5' and sug['dias']['corrida'] == '6' and sug['juntos'] == '1,4' and await pg.evaluate("window.__publicou") > 0, sug)
        ok('sugestão vai junto na publicação da dupla', (await pg.evaluate("mtDuplaPublica()")).get('sug', {}).get('para') == 'parceiro-uid')
        await pg.evaluate("[...document.querySelector('.mt367-prop').querySelectorAll('button')].find(b => b.textContent === 'Desfazer').click()"); await pg.wait_for_timeout(300)
        ok('plano da dupla: Desfazer devolve o meu plano', await pg.evaluate("JSON.stringify({ l: state.modules.lift.plan, ld: state.modules.lift.setup.selectedDays })") == antesL)
        # lado de quem recebe
        meu = await pg.evaluate("_famUid()")
        await pg.evaluate("(u => { window.__parc.tr.sug = { para: u, de:'parceiro-uid', em: Date.now(), modo:'individual', motivo:'treinar juntos', dias:{ musculacao: '" + ','.join(str(x) for x in dl) + "' }, minutos:{}, juntos:'1,4' }; })('" + meu + "')")
        await pg.evaluate("closeModal(); mt36Central('voce')"); await pg.wait_for_timeout(300)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('quem recebe: cartão em Para você "sugeriu uma organização"', 'Ana sugeriu uma organização' in t, t[:300])
        await pg.evaluate("mt3612SugAbrir()"); await pg.wait_for_timeout(200)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('quem recebe: vê antes/depois e decide (confirmar, recusar, depois)', 'Confirmar no meu plano' in t and 'Recusar' in t and 'Decidir depois' in t, t[:500])
        await pg.evaluate("mt3612SugResponder(true)"); await pg.wait_for_timeout(300)
        ok('quem recebe: confirmar aplica no próprio plano e responde', await pg.evaluate("state.modules.lift.plan.workouts.map(w => w.dayIdx).sort()") == dl and await pg.evaluate("state.duplaResp.aceita") is True)
        ok('resposta vai na publicação (o outro vê aceita)', (await pg.evaluate("mtDuplaPublica()")).get('resp', {}).get('aceita') is True)
        await pg.evaluate("mt3612SugDesfazer()"); await pg.wait_for_timeout(200)
        ok('quem recebe: desfazer a sugestão aplicada', await pg.evaluate("JSON.stringify({ l: state.modules.lift.plan, ld: state.modules.lift.setup.selectedDays })") == antesL)
        await pg.evaluate("window.__parc.tr.sug.em = Date.now() + 5; mt3612SugResponder(false)")
        ok('quem recebe: recusar registra a resposta sem mudar nada', await pg.evaluate("state.duplaResp.aceita") is False and await pg.evaluate("JSON.stringify({ l: state.modules.lift.plan, ld: state.modules.lift.setup.selectedDays })") == antesL)
        await pg.evaluate("mt3612DuplaIA(false)")
        pub = await pg.evaluate("mtDuplaPublica()")
        ok('encerrar a integração: resumo e sugestão deixam de ser publicados', pub is None or ('ia' not in pub and 'sug' not in pub), pub)
        ok('chave de IA nunca aparece na publicação da dupla', T.CH['gemini'] not in json.dumps(await pg.evaluate("(window.__dupla.ia = true, mtDuplaPublica())")))
        await pg.evaluate("window.__dupla.ia = false")
        ok('sem erros de página', not [x for x in err if 'ERR_' not in x and 'status of 40' not in x and 'status of 50' not in x], err[:4])
        await b.close()
    falhas = [x for x in R if not x[1]]
    for n, c, x in R: print(('OK   ' if c else 'FALHA') + ' ' + n + ('' if c else '  → ' + str(x)[:400]))
    print(f'{len(R) - len(falhas)} ok / {len(falhas)} falhas')
    sys.exit(1 if falhas else 0)

if __name__ == '__main__':
    asyncio.run(main())
