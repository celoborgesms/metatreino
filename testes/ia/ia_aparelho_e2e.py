"""RC 36.9 — IA sem servidor: chave cifrada no aparelho e chamada direta ao provedor.

ATENÇÃO: os provedores aqui são SIMULADOS (Playwright intercepta os endereços oficiais e responde no
formato documentado de cada um). Isso prova a tela, o cofre, o isolamento, os erros e a Etapa D;
NÃO prova que o provedor real aceita a conexão. O teste real é com uma chave verdadeira no celular.

Simulação de CORS: Gemini, Claude e DeepSeek respondem normalmente; a chamada à OpenAI é derrubada
(para a página, um bloqueio de CORS e uma falha de rede são o mesmo "Failed to fetch"), para conferir a
mensagem de "provedor não aceita conexão pelo navegador".
"""
import asyncio, json, sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
from playwright.async_api import async_playwright

CH = {'gemini': 'AIzaSyFAKEgemini0123456789abcdefXYZ1', 'anthropic': 'sk-ant-api03-FAKEanthropic0123456789abcdZ3',
      'openai': 'sk-proj-FAKEopenai0123456789abcdefWXY2', 'deepseek': 'sk-FAKEdeepseek0123456789abcdefgh4'}
R = []
def ok(n, c, x=None): R.append((n, bool(c), x))
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS'}
VISTOS = []          # (url, cabeçalhos) de cada chamada a provedor
FALHA = {'gemini-3.1-flash-lite'}   # modelos que a "chave" lista mas não consegue usar (como o 2.5 Flash-Lite no celular do Marcelo)
PROPOSTA = {'v': None}

def resposta_texto(pergunta):
    base = 'Pelo resumo, a sua semana teve boa frequência. Mantenha as cargas e durma bem.'
    if ('troca' in pergunta.lower() or 'ficha' in pergunta.lower()) and PROPOSTA['v']:
        return base + '\n```metatreino\n' + json.dumps({'propostas': PROPOSTA['v']}) + '\n```'
    return base

async def provedores(route, request):
    url, h = request.url, request.headers
    VISTOS.append((url, dict(h)))
    if request.method == 'OPTIONS':
        return await route.fulfill(status=204, headers=CORS, body='')
    corpo = request.post_data or ''
    if 'generativelanguage.googleapis.com' in url:
        if h.get('x-goog-api-key') != CH['gemini']:
            return await route.fulfill(status=400, headers=CORS, content_type='application/json', body=json.dumps({'error': {'message': 'API key not valid. Please pass a valid API key.', 'status': 'INVALID_ARGUMENT'}}))
        if '/models?' in url:
            return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'models': [
                {'name': 'models/gemini-2.0-flash-lite', 'displayName': 'Gemini 2.0 Flash-Lite', 'supportedGenerationMethods': ['generateContent']},
                {'name': 'models/gemini-2.5-flash-lite', 'displayName': 'Gemini 2.5 Flash-Lite', 'supportedGenerationMethods': ['generateContent']},
                {'name': 'models/gemini-3.1-flash-lite', 'displayName': 'Gemini 3.1 Flash Lite', 'supportedGenerationMethods': ['generateContent']},
                {'name': 'models/gemini-pro', 'displayName': 'Gemini Pro', 'supportedGenerationMethods': ['generateContent']},
                {'name': 'models/text-embedding-004', 'supportedGenerationMethods': ['embedContent']}]}))
        modelo = url.split('/models/')[1].split(':')[0]
        if modelo in FALHA:
            return await route.fulfill(status=404, headers=CORS, content_type='application/json', body=json.dumps({'error': {'code': 404, 'message': 'models/' + modelo + ' is not found for API version v1beta, or is not supported for generateContent.', 'status': 'NOT_FOUND'}}))
        j = json.loads(corpo); perg = j['contents'][-1]['parts'][0]['text']
        return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({
            'candidates': [{'content': {'parts': [{'text': resposta_texto(perg)}]}, 'finishReason': 'STOP'}], 'usageMetadata': {'promptTokenCount': 900, 'candidatesTokenCount': 60}}))
    if 'api.anthropic.com' in url:
        if h.get('x-api-key') != CH['anthropic']:
            return await route.fulfill(status=401, headers=CORS, content_type='application/json', body=json.dumps({'type': 'error', 'error': {'type': 'authentication_error', 'message': 'invalid x-api-key'}}))
        if h.get('anthropic-dangerous-direct-browser-access') != 'true':
            return await route.fulfill(status=401, headers=CORS, content_type='application/json', body=json.dumps({'error': {'message': "CORS requests must set 'anthropic-dangerous-direct-browser-access' header"}}))
        if '/models' in url:
            return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'data': [{'id': 'claude-haiku-x', 'display_name': 'Claude Haiku'}, {'id': 'claude-sonnet-x', 'display_name': 'Claude Sonnet'}]}))
        j = json.loads(corpo)
        return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'content': [{'type': 'text', 'text': resposta_texto(j['messages'][-1]['content'])}], 'stop_reason': 'end_turn', 'usage': {'input_tokens': 800, 'output_tokens': 50}}))
    if 'api.openai.com' in url:   # simula o bloqueio do navegador (CORS): para a página, a chamada falha como "Failed to fetch"
        return await route.abort('failed')
    if 'api.deepseek.com' in url:
        if h.get('authorization') != 'Bearer ' + CH['deepseek']:
            return await route.fulfill(status=401, headers=CORS, content_type='application/json', body=json.dumps({'error': {'message': 'Authentication Fails, Your api key is invalid'}}))
        if url.endswith('/models'):
            return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'data': [{'id': 'deepseek-chat'}, {'id': 'deepseek-reasoner'}]}))
        j = json.loads(corpo)
        return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'choices': [{'message': {'content': resposta_texto(j['messages'][-1]['content'])}, 'finish_reason': 'stop'}], 'usage': {'prompt_tokens': 700, 'completion_tokens': 40}}))
    return await route.abort()

TODO_ARMAZENADO = """async () => {
  const ls = JSON.stringify(Object.assign({}, localStorage)), ss = JSON.stringify(Object.assign({}, sessionStorage));
  const st = JSON.stringify(state), fs = JSON.stringify(window.__mockFS || {});
  const idb = await new Promise(ok => { const r = indexedDB.open('mt-ia-cofre'); r.onsuccess = () => { const d = r.result;
    if(!d.objectStoreNames.contains('kv')){ ok([]); return; }
    const t = d.transaction('kv').objectStore('kv'); const ks = t.getAllKeys(), vs = t.getAll();
    vs.onsuccess = () => ok(ks.result.map((k, i) => { const v = vs.result[i];
      let txt; try{ txt = JSON.stringify(v, (kk, x) => x instanceof Uint8Array ? new TextDecoder().decode(x) : (x instanceof CryptoKey ? { cryptoKey: true, extractable: x.extractable } : x)); }catch(e){ txt = String(v); }
      return [k, txt]; })); }; r.onerror = () => ok([]); });
  return { ls, ss, st, fs, idb };
}"""

async def tela_ia(pg):
    await pg.evaluate("closeModal(); goTab('profile'); cfgIr('ia')"); await pg.wait_for_timeout(500)

async def conectar(pg, prov, chave):
    await tela_ia(pg)
    if await pg.evaluate("!!document.querySelector('#cfg-l-ia .mt367-acoes')"):
        await pg.evaluate("mt367IaTrocar(true)"); await pg.wait_for_timeout(150)
    await pg.evaluate(f"mt367IaProvedor('{prov}')"); await pg.wait_for_timeout(150)
    await pg.fill('#mt367-chave', chave)
    await pg.click('#mt367-conectar'); await pg.wait_for_timeout(1200)
    return await pg.evaluate("({ txt: document.getElementById('cfg-l-ia').innerText, e: MTIA.estado, campo: document.getElementById('mt367-chave') ? document.getElementById('mt367-chave').value : null })")

async def conversar(pg, texto):
    await pg.evaluate("closeModal(); mt36Central('ia')"); await pg.wait_for_timeout(400)
    if await pg.evaluate("!!document.querySelector('.mt367-prev, #mt367-autorizar')"):
        await pg.evaluate("document.querySelector('#mt367-autorizar') && document.querySelector('#mt367-autorizar').click()")
    await pg.evaluate("mt367Nova()"); await pg.wait_for_timeout(150)
    await pg.fill('#mt367-entrada', texto)
    await pg.evaluate("mt367Enviar()"); await pg.wait_for_timeout(600)
    # consentimento na primeira vez
    t = await pg.evaluate("document.getElementById('modal-inner').innerText")
    if 'Autorizar' in t:
        await pg.evaluate("[...document.querySelectorAll('#modal-inner button')].find(b => /Autorizar/.test(b.textContent)).click()"); await pg.wait_for_timeout(1200)
    await pg.wait_for_timeout(800)
    return await pg.evaluate("document.getElementById('modal-inner').innerText")

async def main():
    logs = []
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:5}')
        pg.on('console', lambda m: logs.append(m.text))
        await pg.route(re.compile(r'https://(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com|api\.deepseek\.com)/.*'), provedores)

        # 1) sem chave
        await tela_ia(pg)
        t = await pg.evaluate("document.getElementById('cfg-l-ia').innerText")
        ok('sem chave: formulário pronto, sem "Ainda não disponível" e sem servidor', 'Testar e conectar' in t and 'Ainda não disponível' not in t and 'servidor' not in t.lower(), t[:300])
        ok('sem chave: aba Conversar não aparece; Meta Assistente local segue', not await pg.evaluate("mt367IaPronta()") and await pg.evaluate("(mt36Central('voce'), document.querySelectorAll('.mt36-abas button').length === 2 && document.querySelectorAll('.mt36-a-card').length > 0)"))

        # 2) chave errada
        r = await conectar(pg, 'gemini', 'AIzaSyERRADA0123456789abcdefghijklmn')
        a = await pg.evaluate(TODO_ARMAZENADO)
        ok('chave recusada: erro claro e nada guardado', 'recusou a chave' in r['txt'] and not any(k.startswith('cred:') for k, _ in a['idb']), r['txt'][:200])

        # 3) Gemini
        VISTOS.clear()
        r = await conectar(pg, 'gemini', CH['gemini'])
        e = r['e'] or {}
        ok('Gemini: conecta, mostra só o final e limpa o campo', e.get('conectado') and e.get('final') == CH['gemini'][-4:] and CH['gemini'] not in r['txt'] and not r['campo'], r['txt'][:200])
        ok('Gemini: modelos de texto só (sem embedding)', sorted(m['id'] for m in e.get('modelos', [])) == ['gemini-2.0-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-pro'], e.get('modelos'))
        ok('Gemini: testa de verdade e escolhe um modelo que RESPONDE (o 3.1 listado falha → fica o 2.5)', e.get('modelo') == 'gemini-2.5-flash-lite' and 'gemini-3.1-flash-lite' in (e.get('ruins') or {}), (e.get('modelo'), e.get('ruins')))
        await pg.evaluate("mt367IaModelo('gemini-3.1-flash-lite')"); await pg.wait_for_timeout(900)
        t = await pg.evaluate("document.getElementById('cfg-l-ia').innerText")
        ok('escolher um modelo que não responde: avisa e continua com o anterior', 'não respondeu com a sua chave' in t and await pg.evaluate("MTIA.estado.modelo") == 'gemini-2.5-flash-lite', t[:400])
        ok('tela sem a linha de Alimentação', 'Alimentação' not in t)
        ok('Gemini: chave vai no cabeçalho, nunca na URL', VISTOS and all(CH['gemini'] not in u for u, _ in VISTOS) and any(hh.get('x-goog-api-key') == CH['gemini'] for _, hh in VISTOS))
        ok('tela diz que a chave fica cifrada neste aparelho', 'cifrada neste aparelho' in r['txt'])
        a = await pg.evaluate(TODO_ARMAZENADO)
        k = CH['gemini']
        ok('chave NÃO está em localStorage, sessionStorage, state nem no Firestore (simulado)', all(k not in a[x] for x in ('ls', 'ss', 'st', 'fs')))
        ok('chave NÃO está legível no IndexedDB (só cifrada)', a['idb'] and all(k not in v for _, v in a['idb']), [x[0] for x in a['idb']])
        ok('chave do aparelho é CryptoKey não exportável', any('"extractable":false' in v for kk, v in a['idb'] if kk.startswith('cripto:')))

        # 4) conversar e Etapa D
        cand = await pg.evaluate("""(() => { const m = state.modules.lift; for(const w of m.plan.workouts){ for(const ex of (w.exercises||[])){
            const r = mtCandidatosTroca(w, ex, 'preferencia'); const it = r && [].concat(r.mais||[], r.compat||[], r.mesmoEq||[])[0];
            if(it) return { de: ex.name, para: it.ex.name, sets: ex.sets, reps: ex.reps }; } } return null; })()""")
        ok('plano de teste tem uma troca compatível', cand, cand)
        await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMinuto: 20, porDia: 200 })")   # o teste manda muitas perguntas seguidas
        PROPOSTA['v'] = [{'tipo': 'trocar_exercicio', 'de': cand['de'], 'para': cand['para'], 'motivo': 'variar o estímulo'},
                         {'tipo': 'trocar_exercicio', 'de': cand['de'], 'para': 'Exercício Inventado Qualquer', 'motivo': 'x'},
                         {'tipo': 'ajustar_series', 'exercicio': cand['de'], 'series': 4, 'repeticoes': '6-8', 'motivo': 'força'}]
        VISTOS.clear()
        t = await conversar(pg, 'Como foi a minha semana?')
        ok('conversa: resposta da IA aparece', 'boa frequência' in t, t[-300:])
        envio = [json.loads(x[1].get('x-dummy', '{}')) for x in []]
        ok('conversa: pedido foi direto ao Gemini, sem passar por servidor', VISTOS and all('generativelanguage.googleapis.com' in u for u, _ in VISTOS))
        t = await conversar(pg, 'Sugira uma troca para mim')
        cards = await pg.evaluate("[...document.querySelectorAll('.mt367-prop')].map(c => c.innerText)")
        ok('Etapa D: 3 cartões; o compatível e o de séries com "Aplicar…"', len(cards) == 3 and 'Aplicar' in cards[0] and 'Aplicar' in cards[2], cards)
        ok('Etapa D: exercício que o app não reconhece como compatível NÃO pode ser aplicado', 'Aplicar' not in cards[1] and 'compatíveis' in cards[1], cards[1])
        antes = await pg.evaluate(f"JSON.stringify(state.modules.lift.plan)")
        await pg.evaluate("document.querySelectorAll('.mt367-prop')[0].querySelector('button').click()"); await pg.wait_for_timeout(200)
        conf = await pg.evaluate("document.querySelector('.mt367-prop.conf') && document.querySelector('.mt367-prop.conf').innerText")
        depois = await pg.evaluate("JSON.stringify(state.modules.lift.plan)")
        if depois != antes:
            i = next(i for i,(x,y) in enumerate(zip(antes, depois)) if x != y); print('DIF A:', antes[i-200:i+100]); print('DIF D:', depois[i-200:i+100])
        ok('Etapa D: Aplicar mostra antes → depois e pede confirmação (nada muda ainda)', conf and 'ANTES' in conf.upper() and cand['para'] in conf and depois == antes, conf)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop.conf button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(300)
        nomes = await pg.evaluate("state.modules.lift.plan.workouts.flatMap(w => w.exercises.map(e => e.name))")
        ok('Etapa D: Confirmar troca o exercício no plano', cand['para'] in nomes and cand['de'] not in nomes)
        ok('Etapa D: cartão mostra "Aplicado" com Desfazer', 'Desfazer' in await pg.evaluate("document.querySelectorAll('.mt367-prop')[0].innerText"))
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop')[0].querySelectorAll('button')].find(b => b.textContent === 'Desfazer').click()"); await pg.wait_for_timeout(300)
        dd = await pg.evaluate("JSON.stringify(state.modules.lift.plan)")
        if dd != antes:
            i = next((i for i,(x,y) in enumerate(zip(antes, dd)) if x != y), min(len(antes), len(dd))); print('DIF A:', antes[i-250:i+150]); print('DIF D:', dd[i-250:i+150])
        ok('Etapa D: Desfazer devolve o plano exatamente como estava', dd == antes)
        await pg.evaluate("document.querySelectorAll('.mt367-prop')[2].querySelector('button').click()"); await pg.wait_for_timeout(150)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop.conf button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(300)
        sr = await pg.evaluate(f"state.modules.lift.plan.workouts.flatMap(w => w.exercises).filter(e => e.name === {json.dumps(cand['de'])}).map(e => e.sets + 'x' + e.reps)")
        ok('Etapa D: ajustar séries aplica 4x6-8', sr and all(x == '4x6-8' for x in sr), sr)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop')[2].querySelectorAll('button')].find(b => b.textContent === 'Desfazer').click()"); await pg.wait_for_timeout(300)
        ok('Etapa D: desfazer séries volta ao plano original', await pg.evaluate("JSON.stringify(state.modules.lift.plan)") == antes)
        ok('histórico da conversa (localStorage) não tem a chave', CH['gemini'] not in (await pg.evaluate(TODO_ARMAZENADO))['ls'])

        # 5) persistência: o cofre abre de novo depois de esquecer o estado em memória
        await pg.evaluate("MTIA.estado = null"); await pg.evaluate("MTIA.carregar()"); await pg.wait_for_timeout(300)
        ok('cofre: estado volta do aparelho (sem servidor)', await pg.evaluate("MTIA.estado && MTIA.estado.conectado && MTIA.estado.provedor === 'gemini'"))
        t = await conversar(pg, 'E o meu sono?')
        ok('cofre: a chave guardada é decifrada e a conversa segue', 'boa frequência' in t)
        FALHA.add('gemini-2.5-flash-lite')
        t = await conversar(pg, 'E a minha corrida?')
        ok('modelo parou de responder no meio do uso: troca sozinho, avisa e responde', 'passei a usar' in t and 'boa frequência' in t and await pg.evaluate("MTIA.estado.modelo") == 'gemini-2.0-flash-lite', t[-400:])
        FALHA.discard('gemini-2.5-flash-lite')
        # central com IA: Conversar primeiro e aberta por padrão; sino com ícone de IA
        await pg.evaluate("closeModal(); mt36Sino(); mt36Central()"); await pg.wait_for_timeout(400)
        cen = await pg.evaluate("({ abas: [...document.querySelectorAll('.mt36-abas button')].map(b => b.textContent.trim()), chat: !!document.querySelector('.mt367-chat, #mt367-entrada'), ia: document.querySelector('#mt353-sino svg') ? document.querySelector('#mt353-sino svg').dataset.ia : 'sem sino' })")
        ok('com IA: a central abre em Conversar, que é a primeira aba', cen['chat'] and cen['abas'][0].startswith('Conversar'), cen)
        ok('com IA: o sino do Início vira o ícone de IA', cen['ia'] in ('true', 'sem sino'), cen)
        # sem piscar: redesenhar a mesma tela não anima a janela
        an = await pg.evaluate("(async () => { mt36Central('voce', null, true); await new Promise(r => setTimeout(r, 400)); mt36Central('voce', null, true); await new Promise(r => setTimeout(r, 30)); return document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.id === 'modal-inner').length; })()")
        ok('sem piscar: tocar em algo na central não anima a janela de novo', an == 0, an)
        # Etapa D: ficha completa
        nomes = await pg.evaluate("EX_BANK.filter(c => ['Peito','Costas','Pernas','Ombro'].includes(c.name)).map(c => c.items.filter(i => !i.equip || !i.equip.length || i.equip.includes('academia')).slice(0, 3).map(i => i.name))")
        PROPOSTA['v'] = [{'tipo': 'ficha', 'nome': 'Força 3x', 'motivo': 'três dias por semana', 'dias': [
            {'dia': 'segunda', 'nome': 'Peito e Costas', 'exercicios': [{'nome': n, 'series': 3, 'repeticoes': '8-10'} for n in nomes[0][:2] + nomes[1][:2]]},
            {'dia': 'quarta', 'nome': 'Pernas', 'exercicios': [{'nome': n, 'series': 4, 'repeticoes': '10-12'} for n in nomes[2][:3]]},
            {'dia': 'sexta', 'nome': 'Ombro e Peito', 'exercicios': [{'nome': n} for n in nomes[3][:2] + nomes[0][2:3]]}]}]
        antes = await pg.evaluate("JSON.stringify(state.modules.lift.plan)")
        t = await conversar(pg, 'Monte uma ficha de 3 dias para mim')
        card = await pg.evaluate("document.querySelector('.mt367-prop') && document.querySelector('.mt367-prop').innerText")
        ok('ficha: cartão "Ficha sugerida" com Aplicar…', card and 'Ficha sugerida' in card and 'Aplicar' in card, card)
        await pg.evaluate("document.querySelector('.mt367-prop button').click()"); await pg.wait_for_timeout(200)
        conf = await pg.evaluate("document.querySelector('.mt367-prop.conf') && document.querySelector('.mt367-prop.conf').innerText")
        ok('ficha: confirmação lista os dias e os exercícios', conf and 'Segunda' in conf and nomes[2][0] in conf, conf)
        await pg.evaluate("[...document.querySelectorAll('.mt367-prop.conf button')].find(b => b.textContent === 'Confirmar').click()"); await pg.wait_for_timeout(300)
        P = await pg.evaluate("({ ficha: state.modules.lift.plan.ficha, n: state.modules.lift.plan.workouts.length, dias: state.modules.lift.plan.workouts.map(w => w.dayName), auto: !!state.modules.lift.plan.auto, ex: state.modules.lift.plan.workouts[1].exercises.map(e => e.sets + 'x' + e.reps) })")
        ok('ficha: vira a Minha ficha (3 treinos, seg/qua/sex, séries pedidas, plano automático guardado)', P['ficha'] and P['n'] == 3 and P['dias'] == ['Segunda', 'Quarta', 'Sexta'] and P['auto'] and P['ex'] == ['4x10-12'] * len(P['ex']) and len(P['ex']) == 3, P)
        await pg.evaluate("[...document.querySelector('.mt367-prop').querySelectorAll('button')].find(b => b.textContent === 'Desfazer').click()"); await pg.wait_for_timeout(300)
        ok('ficha: Desfazer devolve o plano exatamente como estava', await pg.evaluate("JSON.stringify(state.modules.lift.plan)") == antes)
        PROPOSTA['v'] = [{'tipo': 'ficha', 'nome': 'X', 'dias': [{'dia': 'segunda', 'exercicios': ['Supino Voador Quântico']}]}]
        t = await conversar(pg, 'Monte outra ficha')
        card = await pg.evaluate("document.querySelector('.mt367-prop') && document.querySelector('.mt367-prop').innerText")
        ok('ficha com exercício fora do catálogo: não aplica e explica', card and 'Aplicar' not in card and 'catálogo' in card, card)

        # 6) isolamento: outra conta no mesmo aparelho não usa a chave
        iso = await pg.evaluate("MTIALocal.tratar('GET', '/ia/estado', {}, 'outro-aluno-xyz').then(r => r.conectado)")
        ok('outra conta no mesmo aparelho: sem chave', iso is False)

        # 7) Claude
        VISTOS.clear()
        r = await conectar(pg, 'anthropic', CH['anthropic'])
        ok('Claude: conecta com o cabeçalho de acesso direto do navegador', (r['e'] or {}).get('provedor') == 'anthropic' and any(hh.get('anthropic-dangerous-direct-browser-access') == 'true' for _, hh in VISTOS), r['txt'][:150])
        t = await conversar(pg, 'Como foi a minha semana?')
        ok('Claude: conversa funciona', 'boa frequência' in t)

        # 8) OpenAI bloqueada pelo navegador (simulação de CORS)
        r = await conectar(pg, 'openai', CH['openai'])
        ok('OpenAI sem CORS: mensagem clara sugerindo Gemini/Claude e a chave anterior continua', 'direto do app' in r['txt'] and (r['e'] or {}).get('provedor') == 'anthropic', r['txt'][:300])
        await pg.evaluate("mt367IaTrocar(true)"); await pg.wait_for_timeout(100); await pg.evaluate("mt367IaProvedor('openai')"); await pg.wait_for_timeout(100)
        ok('OpenAI e DeepSeek aparecem como "em teste"', 'em teste' in await pg.evaluate("document.getElementById('cfg-l-ia').innerText"))

        # 9) DeepSeek
        r = await conectar(pg, 'deepseek', CH['deepseek'])
        ok('DeepSeek (simulado com CORS): conecta', (r['e'] or {}).get('provedor') == 'deepseek' and (r['e'] or {}).get('conectado'), r['txt'][:200])

        # 10) offline
        await pg.context.set_offline(True)
        t = await conversar(pg, 'Teste sem internet')
        ok('offline: aviso claro; nada trava', 'Sem internet' in t, t[-200:])
        await pg.context.set_offline(False)

        # 11) excluir
        await tela_ia(pg)
        await pg.evaluate("mt367IaExcluirConfirma()"); await pg.wait_for_timeout(150)
        await pg.evaluate("[...document.querySelectorAll('#modal-inner button')].find(b => /Excluir/.test(b.textContent) && !/Cancelar/.test(b.textContent)).click()"); await pg.wait_for_timeout(800)
        a = await pg.evaluate(TODO_ARMAZENADO)
        uid = await pg.evaluate("firebase.auth().currentUser.uid")
        ok('excluir: apaga chave, chave do aparelho, consumo e limites desta conta', not any(k.endswith(':' + uid) for k, _ in a['idb']), [k for k, _ in a['idb']])
        ok('excluir: aba Conversar some', not await pg.evaluate("mt367IaPronta()"))
        ok('nenhuma chave em nenhum log do console', not any(any(c in l for c in CH.values()) for l in logs))
        ok('sem erros de página', not [x for x in err if 'ERR_' not in x and 'status of 40' not in x], err[:5])
        await b.close()
    falhas = [x for x in R if not x[1]]
    for n, c, x in R: print(('OK   ' if c else 'FALHA') + ' ' + n + ('' if c else '  → ' + str(x)[:300]))
    print(f'{len(R) - len(falhas)} ok / {len(falhas)} falhas')
    sys.exit(1 if falhas else 0)

if __name__ == "__main__": asyncio.run(main())
