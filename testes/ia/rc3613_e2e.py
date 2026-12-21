"""RC 36.13 — orçamento interno × consumo no provedor (Chromium + Firebase simulado; provedores SIMULADOS).

Para os 4 provedores: painel certo (consumo e limite de cobrança), orientações próprias, aviso de que não há
consulta automática (Gemini, OpenAI, Claude) e a consulta oficial de saldo do DeepSeek (com sucesso, sem saldo
e bloqueada pelo navegador). Limite mensal interno com avisos de 70/85/100%, pausa só da conversa, e garantias:
chave nunca na tela nem na consulta de saldo de outro provedor, saldo não gravado, nada de valor inventado.
NENHUM provedor real é chamado.
"""
import asyncio, json, sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
import ia_aparelho_e2e as T
from playwright.async_api import async_playwright

R = []
def ok(n, c, x=None): R.append((n, bool(c), x))
EST = {'saldo': 'ok', 'saldo_chamadas': [], 'openai_ok': True}

async def rota(route, request):
    u, h = request.url, request.headers
    if request.method == 'OPTIONS':
        return await route.fulfill(status=204, headers=T.CORS, body='')
    if 'api.deepseek.com/user/balance' in u:
        EST['saldo_chamadas'].append(dict(h))
        if EST['saldo'] == 'bloqueado': return await route.abort('failed')
        if h.get('authorization') != 'Bearer ' + T.CH['deepseek']:
            return await route.fulfill(status=401, headers=T.CORS, content_type='application/json', body=json.dumps({'error': {'message': 'Authentication Fails'}}))
        corpo = {'is_available': True, 'balance_infos': [{'currency': 'USD', 'total_balance': '7.42', 'granted_balance': '0.00', 'topped_up_balance': '7.42'}]} if EST['saldo'] == 'ok' \
            else {'is_available': False, 'balance_infos': [{'currency': 'USD', 'total_balance': '0.00', 'granted_balance': '0.00', 'topped_up_balance': '0.00'}]}
        return await route.fulfill(status=200, headers=T.CORS, content_type='application/json', body=json.dumps(corpo))
    if 'api.openai.com' in u and EST['openai_ok']:   # aqui o OpenAI é simulado aceitando o navegador, para mostrar o painel dele
        if h.get('authorization') != 'Bearer ' + T.CH['openai']:
            return await route.fulfill(status=401, headers=T.CORS, content_type='application/json', body=json.dumps({'error': {'message': 'Incorrect API key'}}))
        if u.endswith('/models'):
            return await route.fulfill(status=200, headers=T.CORS, content_type='application/json', body=json.dumps({'data': [{'id': 'gpt-x-mini'}, {'id': 'gpt-x'}]}))
        return await route.fulfill(status=200, headers=T.CORS, content_type='application/json', body=json.dumps({'choices': [{'message': {'content': 'ok'}, 'finish_reason': 'stop'}], 'usage': {'prompt_tokens': 10, 'completion_tokens': 2}}))
    return await T.provedores(route, request)

URLS = {
    'gemini': ('https://aistudio.google.com/', 'https://aistudio.google.com/', 'Monthly spend cap'),
    'openai': ('https://platform.openai.com/usage', 'https://platform.openai.com/settings/organization/limits', 'Enforce a hard limit'),
    'anthropic': ('https://platform.claude.com/spending', 'https://platform.claude.com/settings/spend-limits', 'Spend limits'),
    'deepseek': ('https://platform.deepseek.com/', 'https://platform.deepseek.com/top_up', 'pré-pago'),
}
SEM_AUTO = 'Consulte seu consumo diretamente na plataforma do provedor.'

async def tela(pg):
    return await pg.evaluate("document.getElementById('cfg-l-ia').innerText")

async def main():
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:5}')
        await pg.wait_for_timeout(2200)
        await pg.evaluate("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove()); closeModal()")
        await pg.route(re.compile(r'https://(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com|api\.deepseek\.com)/.*'), rota)
        await pg.evaluate("window.__abertos = []; window.open = (u) => { window.__abertos.push(u); return null; }")

        # ---------- os quatro provedores ----------
        for prov in ['gemini', 'openai', 'anthropic', 'deepseek']:
            r = await T.conectar(pg, prov, T.CH[prov])
            ok(f'{prov}: conecta (simulado)', (r['e'] or {}).get('provedor') == prov, r['txt'][:200])
            t = await tela(pg)
            nome = {'gemini': 'Gemini', 'openai': 'OpenAI', 'anthropic': 'Claude', 'deepseek': 'DeepSeek'}[prov]
            ok(f'{prov}: duas áreas separadas (orçamento interno × consumo real no provedor)', 'ORÇAMENTO INTERNO DO METATREINO' in t.upper() and 'CONSUMO REAL NO PROVEDOR' in t.upper() and 'Não é dinheiro' in t, t[:300])
            ok(f'{prov}: provedor em uso aparece', re.search(r'Provedor\s*\n?\s*' + nome, t) is not None, t[t.upper().find('CONSUMO REAL'):][:200])
            await pg.evaluate("window.__abertos = []; mt367IaPainel('consumo'); mt367IaPainel('limite')")
            ab = await pg.evaluate("window.__abertos")
            ok(f'{prov}: "Consultar consumo no provedor" abre o painel certo', ab[0] == URLS[prov][0], ab)
            ok(f'{prov}: limite de cobrança abre a página certa', ab[1] == URLS[prov][1], ab)
            await pg.evaluate("document.querySelector('.mt313-onde').open = true")
            onde = await pg.evaluate("document.querySelector('.mt313-onde').innerText")
            ok(f'{prov}: orientações próprias (consumo, créditos, gastos, limite)', all(x in onde for x in ['Consumo', 'Créditos ou saldo', 'Gastos', 'Limite de gasto']) and URLS[prov][2] in onde, onde[:400])
            ok(f'{prov}: a chave não aparece na tela', T.CH[prov] not in t and T.CH[prov] not in onde)
            if prov != 'deepseek':
                ok(f'{prov}: sem consulta automática → manda para o painel, sem valores', SEM_AUTO in t and 'Consultar saldo agora' not in t and not re.search(r'(US\$|USD)\s*\d', t), t[t.upper().find('CONSUMO REAL'):][:400])
                s = await pg.evaluate("MTIA.api('GET', '/ia/saldo')")
                ok(f'{prov}: explicação própria de por que não há consulta automática', ('administrativa' in t) == (prov in ('openai', 'anthropic')) and ('não oferece uma consulta oficial' in t) == (prov == 'gemini'), t[t.upper().find('CONSUMO REAL'):][:400])
                ok(f'{prov}: motor responde "sem consulta automática" sem chamar nada', s.get('automatico') is False and not EST['saldo_chamadas'], s)
        # outras chaves nunca foram para a consulta de saldo; assinaturas ficam separadas
        nomes = await pg.evaluate("[...document.querySelectorAll('.mt313-onde dd')].map(d => d.textContent).join(' ')")

        # ---------- DeepSeek: saldo oficial ----------
        t = await tela(pg)
        ok('deepseek: oferece "Consultar saldo agora" e explica que é consulta oficial', 'Consultar saldo agora' in t and 'Consulta oficial do DeepSeek' in t and SEM_AUTO not in t, t[t.upper().find('CONSUMO REAL'):][:400])
        await pg.evaluate("mt367IaSaldo()"); await pg.wait_for_timeout(700)
        t = await tela(pg)
        ok('deepseek: mostra o saldo informado pelo provedor, com data, e diz que saldo não é gasto do mês', '7,42 USD' in t and 'Saldo informado pelo DeepSeek' in t and 'Saldo não é o gasto do mês' in t, t[t.upper().find('CONSUMO REAL'):][:500])
        h = EST['saldo_chamadas'][-1]
        ok('deepseek: a consulta usa só a chave do aluno, direto para api.deepseek.com', h.get('authorization') == 'Bearer ' + T.CH['deepseek'] and len(EST['saldo_chamadas']) == 1, h)
        arm = await pg.evaluate(T.TODO_ARMAZENADO)
        ok('deepseek: saldo não é gravado (nem localStorage, nem estado, nem cofre)', '7.42' not in json.dumps(arm), [k for k, v in arm.items() if '7.42' in json.dumps(v)])
        EST['saldo'] = 'vazio'
        await pg.evaluate("mt367IaSaldo()"); await pg.wait_for_timeout(700)
        t = await tela(pg)
        ok('deepseek: conta sem saldo é dita claramente', '0,00 USD' in t and 'sem saldo para chamadas' in t, t[t.upper().find('CONSUMO REAL'):][:400])
        EST['saldo'] = 'bloqueado'
        await pg.evaluate("mt367IaSaldo()"); await pg.wait_for_timeout(700)
        t = await tela(pg)
        ok('deepseek: se o navegador bloquear, avisa e manda para o painel (sem valor antigo nem inventado)', 'não permitiu a consulta' in t and 'painel do provedor' in t and '0,00 USD' not in t and '7,42' not in t, t[t.upper().find('CONSUMO REAL'):][:400])
        EST['saldo'] = 'ok'

        # ---------- orçamento interno: limite mensal e avisos ----------
        await T.conectar(pg, 'gemini', T.CH['gemini'])
        await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMinuto: 20, porDia: 200 })")
        await pg.evaluate("MTIA.api('POST', '/ia/permissoes', { assuntos: ['musculacao'] }).then(r => MTIA.aplicarEstado(r))")
        await pg.evaluate("MTIA.consentir()")
        e = await pg.evaluate("MTIA.carregar().then(() => MTIA.estado.limites)")
        ok('limite mensal padrão de 300 mensagens, avisos 70/85/100 ligados', e.get('porMes') == 300 and e.get('alertas') == [70, 85, 100], e)
        await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMes: 10 }).then(r => MTIA.aplicarEstado(r))")
        usado = await pg.evaluate("MTIA.estado.consumo.req")
        alertas = []
        for i in range(usado, 10):
            r = await pg.evaluate(f"MTIA.api('POST', '/ia/conversar', {{ mensagens: [{{ papel:'aluno', texto:'pergunta {i}' }}], contexto: {{}}, persona:'parceiro' }}).then(r => r.alertaMes || null)")
            if r: alertas.append((i + 1, r['pct']))
        ok('avisos em 70%, 85% e 100%, uma vez cada', [a[1] for a in alertas] == [70, 85, 100] and alertas[0][0] == 7, alertas)
        try:
            await pg.evaluate("MTIA.api('POST', '/ia/conversar', { mensagens: [{ papel:'aluno', texto:'mais uma' }], contexto: {}, persona:'parceiro' })")
            ok('100%: conversa pausa', False, 'respondeu')
        except Exception as x:
            ok('100%: conversa pausa com mensagem clara (limite do MetaTreino, resto do app igual)', 'limite mensal de 10 mensagens' in str(x) and 'resto do app continua' in str(x), str(x)[:300])
        await T.tela_ia(pg)
        t = await tela(pg)
        ok('tela: usadas, restantes, limite e barra cheia', '10\nusadas no mês' in t and '0\nrestantes' in t and '100% do limite mensal' in t and await pg.evaluate("document.querySelector('.mt313-barra').classList.contains('cheio') && document.querySelector('.mt313-barra').getAttribute('aria-valuenow') === '100'"), t[:600])
        ok('tela: pausa explicada sem bloquear o app', 'conversa pausada até o mês que vem' in t)
        ok('resto do app funciona com a IA pausada (Meta Assistente local)', await pg.evaluate("(closeModal(), mt36Central('voce'), document.getElementById('modal-inner').innerText.length > 50)"))
        await T.tela_ia(pg)
        # mudar limite e avisos pela tela
        await pg.evaluate("[...document.querySelectorAll('#cfg-l-ia .mt367-passo')].find(p => /Limite mensal/.test(p.textContent)).querySelectorAll('button')[1].click()"); await pg.wait_for_timeout(400)
        ok('tela: "+" aumenta o limite mensal', await pg.evaluate("MTIA.estado.limites.porMes") == 20)
        await pg.evaluate("[...document.querySelectorAll('.mt313-alertas input')][1].click()"); await pg.wait_for_timeout(400)
        ok('tela: desligar o aviso de 85%', await pg.evaluate("MTIA.estado.limites.alertas") == [70, 100])
        r = await pg.evaluate("MTIA.api('POST', '/ia/conversar', { mensagens: [{ papel:'aluno', texto:'depois de aumentar' }], contexto: {}, persona:'parceiro' }).then(r => !!r.texto)")
        ok('depois de aumentar o limite, a conversa volta', r)
        # aviso na conversa (bolha)
        await pg.evaluate("MTIA.api('POST', '/ia/limites', { porMes: 16, alertas: [70, 85, 100] }).then(r => MTIA.aplicarEstado(r))")
        t = await T.conversar(pg, 'Como foi meu treino de hoje?')
        ok('na conversa: aviso de consumo interno, separado do gasto real', 'do seu limite mensal no MetaTreino' in t and 'gasto real fica no painel do provedor' in t, t[-400:])
        await T.tela_ia(pg)
        await pg.evaluate("[...document.querySelectorAll('#cfg-l-ia .mt367-link')].find(b => /Tirar o limite mensal/.test(b.textContent)).click()"); await pg.wait_for_timeout(400)
        t = await tela(pg)
        ok('tirar o limite mensal: sem barra, mostra só as usadas', await pg.evaluate("MTIA.estado.limites.porMes") is None and 'sem limite mensal' in t and not await pg.evaluate("!!document.querySelector('.mt313-barra')"), t[:400])
        await pg.evaluate("[...document.querySelectorAll('#cfg-l-ia .mt367-link')].find(b => /Definir limite mensal/.test(b.textContent)).click()"); await pg.wait_for_timeout(400)
        ok('definir de novo: volta para 300', await pg.evaluate("MTIA.estado.limites.porMes") == 300)
        ok('limites por minuto e por dia continuam na tela', 'Por minuto' in await tela(pg) and 'Por dia' in await tela(pg))
        ok('nenhuma estimativa de dinheiro na tela', not re.search(r'US\$\s*\d|R\$\s*\d|estimad', await tela(pg)))
        # offline: tela e app continuam
        await pg.context.set_offline(True)
        await pg.evaluate("Object.defineProperty(navigator, 'onLine', { configurable:true, get: () => false })")
        await T.tela_ia(pg)
        t = await tela(pg)
        ok('offline: a tela do orçamento abre normalmente', 'ORÇAMENTO INTERNO' in t.upper() and 'Consultar consumo no provedor' in t)
        await pg.context.set_offline(False)
        ok('sem erros de página', not [x for x in err if 'ERR_' not in x and 'status of 40' not in x and 'status of 50' not in x], err[:4])
        await b.close()
    falhas = [x for x in R if not x[1]]
    for n, c, x in R: print(('OK   ' if c else 'FALHA') + ' ' + n + ('' if c else '  → ' + str(x)[:400]))
    print(f'{len(R) - len(falhas)} ok / {len(falhas)} falhas')
    sys.exit(1 if falhas else 0)

if __name__ == '__main__':
    asyncio.run(main())
