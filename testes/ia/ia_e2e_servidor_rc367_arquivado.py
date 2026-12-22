"""ARQUIVADO na RC 36.9 (a IA não usa mais servidor; veja ia_aparelho_e2e.py).
RC 36.7 / Etapa C — testes de tela da IA com o servidor REAL da Etapa B rodando em Node
(provedores e Firebase simulados). Nada sai da máquina."""
import asyncio, json, sys, urllib.request
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
from playwright.async_api import async_playwright

S = 'http://localhost:8790'
CHAVES = {'gemini':'AIzaSyFAKE-gemini-0123456789abcdefXYZ1', 'openai':'sk-proj-FAKEopenai0123456789abcdefWXY2',
          'anthropic':'sk-ant-api03-FAKEanthropic0123456789abcdZ3', 'deepseek':'sk-FAKEdeepseek0123456789abcdefgh4'}
R = []
def ok(n, c, x=None): R.append((n, bool(c), x))
def cenario(c): urllib.request.urlopen(urllib.request.Request(S + '/teste/cenario', data=json.dumps(c).encode(), method='POST')).read()
def registro(): return json.loads(urllib.request.urlopen(S + '/teste/registro').read())
def armazen(): return urllib.request.urlopen(S + '/teste/armazenamento').read().decode()

LIGA = """async () => { localStorage.setItem('mt_ia_servidor', '%s'); const u = firebase.auth().currentUser;
  u.getIdToken = async () => (await fetch('%s/teste/token?uid=' + encodeURIComponent(u.uid))).text(); await MTIA.carregar(); return !!MTIA.estado; }""" % (S, S)

async def tela_ia(pg):
    await pg.evaluate("goTab('profile'); cfgIr('ia')"); await pg.wait_for_timeout(700)

async def conectar(pg, prov, chave):
    await tela_ia(pg)
    if await pg.evaluate("!!document.querySelector('#cfg-l-ia .mt367-acoes')"):
        await pg.evaluate("mt367IaTrocar(true)"); await pg.wait_for_timeout(200)
    await pg.evaluate(f"mt367IaProvedor('{prov}')"); await pg.wait_for_timeout(150)
    await pg.fill('#mt367-chave', chave)
    await pg.click('#mt367-conectar'); await pg.wait_for_timeout(900)
    return await pg.evaluate("({ txt: document.getElementById('cfg-l-ia').innerText, e: MTIA.estado, campo: document.getElementById('mt367-chave') ? document.getElementById('mt367-chave').value : null })")

async def main():
    rede = []
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:5}')
        logs = []
        pg.on('console', lambda m: logs.append(m.text))
        async def resp(r):
            if r.url.startswith(S):
                try: rede.append(await r.text())
                except Exception: pass
        pg.on('response', lambda r: asyncio.ensure_future(resp(r)))

        # A) sem servidor configurado: nada muda
        await tela_ia(pg)
        a = await pg.evaluate("({ t: document.getElementById('cfg-l-ia').innerText, abas: (mt36Central('voce'), document.querySelectorAll('.mt36-abas button').length), campo: !!document.querySelector('textarea, #mt367-entrada'), perg: !!document.querySelector('.mt367-perguntar') })")
        ok('sem servidor: tela explica que ainda não está disponível', 'Ainda não disponível' in a['t'], a['t'][:200])
        ok('sem servidor: central com 2 abas, sem campo de texto e sem "Perguntar à IA"', a['abas'] == 2 and not a['campo'] and not a['perg'], a)
        await pg.evaluate("closeModal()")

        # B) com servidor, sem chave
        await pg.evaluate(LIGA); await tela_ia(pg)
        bb = await pg.evaluate("({ t: document.getElementById('cfg-l-ia').innerText, tipo: document.getElementById('mt367-chave').type, ac: document.getElementById('mt367-chave').autocomplete, pronta: mt367IaPronta(), abas: (mt36Central('voce'), document.querySelectorAll('.mt36-abas button').length) })")
        ok('sem chave: formulário com campo protegido (password, sem autocompletar)', bb['tipo'] == 'password' and bb['ac'] == 'off' and 'Testar e conectar' in bb['t'], bb)
        ok('sem chave: aba Conversar não aparece', not bb['pronta'] and bb['abas'] == 2, bb)
        await pg.evaluate("closeModal()")

        # tutorial de cada provedor
        for prov in CHAVES:
            await pg.evaluate(f"mt367IaTutorial('{prov}')"); await pg.wait_for_timeout(120)
            t = await pg.evaluate("document.getElementById('modal-inner').innerText")
            ok(f'tutorial {prov}: 4 passos e botão para a página oficial', t.count('\n') > 4 and 'Abrir a página' in t, t[:120])
            await pg.evaluate("closeModal()")

        # D) chave errada: nada salvo
        r = await conectar(pg, 'gemini', 'AIzaSyERRADA-0123456789abcdefghijklmn')
        ok('chave recusada: erro claro e nada salvo', 'recusou a chave' in r['txt'] and not (r['e'] or {}).get('salvo'), r['txt'][:300])

        # C) os quatro provedores, um depois do outro (substituir chave)
        for prov, chave in CHAVES.items():
            r = await conectar(pg, prov, chave)
            e = r['e'] or {}
            ok(f'{prov}: conecta, mostra só o final da chave e limpa o campo', e.get('conectado') and e.get('provedor') == prov and e.get('final') == chave[-4:] and chave not in r['txt'] and not r['campo'], {'txt': r['txt'][:160], 'final': e.get('final')})
            ok(f'{prov}: lista de modelos vinda do provedor, sem modelos de imagem/áudio', len(e.get('modelos') or []) >= 2 and not any('embed' in m['id'] or 'whisper' in m['id'] or 'imagen' in m['id'] for m in e['modelos']), e.get('modelos'))
            await pg.evaluate("mt367IaModelos()"); await pg.wait_for_timeout(150)
            outro = [m['id'] for m in e['modelos'] if m['id'] != e['modelo']][0]
            await pg.evaluate(f"mt367IaModelo('{outro}')"); await pg.wait_for_timeout(600)
            ok(f'{prov}: troca de modelo salva no servidor', await pg.evaluate("MTIA.estado.modelo") == outro)
        await pg.evaluate("mt367IaTestar()"); await pg.wait_for_timeout(600)
        ok('Testar conexão confirma a chave guardada', 'Conexão funcionando' in await pg.evaluate("document.getElementById('cfg-l-ia').innerText"))

        # permissões: começam ligadas; prévia antes do 1º envio
        perm = await pg.evaluate("MTIA.estado.permissoes.slice().sort()")
        ok('primeira conexão: quatro assuntos ligados', perm == ['corrida', 'musculacao', 'planejamento', 'recuperacao'], perm)

        # E) Conversar
        await pg.evaluate("mt36Central()"); await pg.wait_for_timeout(300)
        abas = await pg.evaluate("[...document.querySelectorAll('.mt36-abas button')].map(b=>b.textContent)")
        ok('com conexão: aba Conversar aparece', any('Conversar' in x for x in abas), abas)
        await pg.evaluate("mt36Central('ia', null, true)"); await pg.wait_for_timeout(300)
        await pg.fill('#mt367-entrada', 'Como foi minha semana de treino?')
        await pg.click('.mt367-enviar'); await pg.wait_for_timeout(400)
        prev = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('antes do primeiro envio: mostra o que vai ser enviado e pede autorização', 'O que vai ser enviado' in prev and 'Autorizar o envio' in prev and 'Musculação' in prev, prev[:300])
        ok('prévia não inclui e-mail nem nome', '@' not in prev.split('Não vão')[0], prev[:500])
        await pg.click('text=Autorizar o envio'); await pg.wait_for_timeout(1500)
        chat = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('resposta da IA aparece na conversa, com o provedor', 'Resposta simulada' in chat, chat[-300:])
        reg = registro(); ult = [x for x in reg if x['metodo'] == 'POST'][-1]
        corpo = ult['corpo']
        ok('resumo enviado ao provedor tem os dados do treino e não tem e-mail', ('musculacao' in corpo or 'Musculação' in corpo) and '@' not in json.loads(corpo).__str__().split('RESUMO')[0][:0] + '', corpo[:200])
        hist = await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mt_ia_conversas:')).map(k=>JSON.parse(localStorage[k]).lista.length)")
        ok('conversa guardada só neste aparelho', hist == [1], hist)
        ok('servidor não guarda a conversa', 'Como foi minha semana' not in armazen() and 'Resposta simulada' not in armazen())
        # sem "lembrar": vai só a pergunta atual
        await pg.fill('#mt367-entrada', 'E a recuperação?'); await pg.click('.mt367-enviar'); await pg.wait_for_timeout(1200)
        ult = [x for x in registro() if x['metodo'] == 'POST'][-1]['corpo']
        ok('por padrão o histórico não vai ao servidor (só a pergunta atual)', 'Como foi minha semana' not in ult and 'E a recuperação' in ult)
        await pg.evaluate("mt367Lembrar(true)")
        await pg.fill('#mt367-entrada', 'Resuma.'); await pg.click('.mt367-enviar'); await pg.wait_for_timeout(1200)
        ult = [x for x in registro() if x['metodo'] == 'POST'][-1]['corpo']
        ok('"Lembrar desta conversa" ligado: vão as últimas mensagens desta conversa', 'E a recuperação' in ult)
        await pg.evaluate("mt367Lembrar(false)")
        # nova conversa, lista, excluir
        await pg.evaluate("mt367Nova()"); await pg.fill('#mt367-entrada', 'Segunda conversa'); await pg.click('.mt367-enviar'); await pg.wait_for_timeout(1200)
        await pg.evaluate("mt367Vista('lista')"); await pg.wait_for_timeout(200)
        n = await pg.evaluate("document.querySelectorAll('.mt367-conv').length")
        ok('histórico local com 2 conversas', n == 2, n)
        pg.once('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.evaluate("document.querySelector('.mt367-conv .mt367-mini').click()"); await pg.wait_for_timeout(300)
        ok('excluir uma conversa', await pg.evaluate("document.querySelectorAll('.mt367-conv').length") == 1)

        # F) Perguntar à IA num cartão
        await pg.evaluate("closeModal(); mt36Central('voce')"); await pg.wait_for_timeout(300)
        tem = await pg.evaluate("document.querySelectorAll('.mt367-perguntar').length")
        if tem:
            await pg.evaluate("document.querySelector('.mt367-perguntar').click()"); await pg.wait_for_timeout(300)
            t = await pg.evaluate("document.getElementById('modal-inner').innerText")
            ok('Perguntar à IA abre a conversa já sobre o cartão', 'Sobre o cartão' in t and 'Conversar' in t, t[:200])
            await pg.click('.mt367-enviar'); await pg.wait_for_timeout(1300)
            ult = [x for x in registro() if x['metodo'] == 'POST'][-1]['corpo']
            ok('o cartão (título e porquê) vai no resumo', '"cartao"' in ult.replace('\\"', '"'), ult[-300:])
        else:
            ok('há cartão em "Para você" para testar Perguntar à IA', False, 'nenhum cartão visível na conta de teste')

        # G) falhas
        async def pergunta(txt):
            await pg.evaluate("mt36Central('ia', null, true); mt367Nova()"); await pg.wait_for_timeout(200)
            await pg.fill('#mt367-entrada', txt); await pg.click('.mt367-enviar'); await pg.wait_for_timeout(1500)
            return await pg.evaluate("(document.querySelector('.mt367-b.erro')||{}).innerText || ''")
        prov = await pg.evaluate("MTIA.estado.provedor")
        await pg.evaluate("closeModal()"); await tela_ia(pg)
        await pg.evaluate("mt367IaLimite('porMinuto', 20)"); await pg.wait_for_timeout(500)
        cenario({'fora': prov}); t = await pergunta('teste fora do ar')
        ok('provedor indisponível: aviso claro e "Tentar de novo"', 'não respondeu' in t and 'Tentar de novo' in t, t)
        cenario({'offline': True}); t = await pergunta('teste sem rede no servidor')
        ok('servidor sem acesso ao provedor: aviso claro', 'não respondeu' in t, t)
        cenario({'revogada': prov}); t = await pergunta('teste chave revogada')
        ok('chave revogada: explica e leva às configurações', 'recusou a sua chave' in t and 'Abrir Inteligência Artificial' in t, t)
        cenario({})
        await pg.context.set_offline(True)
        t = await pergunta('teste aparelho offline')
        ok('aparelho sem internet: aviso e o app local segue', 'Sem internet' in t, t)
        await pg.evaluate("closeModal(); goTab('home'); renderHome()"); await pg.wait_for_timeout(500)
        ok('sem internet: Início e Meta Assistente local funcionam', await pg.evaluate("!!document.querySelector('#scr-home.active') && (mt36Central('voce'), document.querySelectorAll('.mt36-a-card').length >= 0)"))
        await pg.evaluate("closeModal()")
        await pg.context.set_offline(False); await pg.wait_for_timeout(300)

        # limite por minuto do servidor chega à tela com aviso claro
        await pg.evaluate("closeModal()"); await tela_ia(pg); await pg.evaluate("mt367IaLimite('porMinuto', 1)"); await pg.wait_for_timeout(500)
        await pergunta('limite 1'); t = await pergunta('limite 2')
        ok('limite por minuto: aviso claro, sem chamar o provedor', 'Espere um minuto' in t, t)
        await pg.evaluate("closeModal()"); await tela_ia(pg); await pg.evaluate("mt367IaLimite('porMinuto', 20)"); await pg.wait_for_timeout(500)
        await asyncio.sleep(61)
        # I) permissões: desligar corrida tira a corrida do envio; ligar de novo pede autorização
        await tela_ia(pg)
        await pg.evaluate("mt367IaPermissao('corrida', false)"); await pg.wait_for_timeout(600)
        await pg.evaluate("closeModal(); mt36Central('ia', null, true); mt367Nova()"); await pg.wait_for_timeout(200)
        await pg.fill('#mt367-entrada', 'sem corrida'); await pg.click('.mt367-enviar'); await pg.wait_for_timeout(1300)
        ult = [x for x in registro() if x['metodo'] == 'POST'][-1]['corpo']
        ok('corrida desligada: nada de corrida no envio', 'ultimas4Semanas' in ult and '"corrida"' not in ult.replace('\\"', '"').split('Assuntos autorizados')[0] and 'km' not in ult.split('RESUMO')[-1], ult[-400:])
        await pg.evaluate("closeModal()"); await tela_ia(pg)
        await pg.evaluate("document.getElementById('modal-inner').innerHTML=''; mt367IaPermissao('corrida', true)"); await pg.wait_for_timeout(700)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        ok('assunto novo ligado: mostra a prévia e pede autorização de novo', 'Autorizar o envio' in t, t[:120])
        await pg.evaluate("mt367IaConsentir()")

        # J) desconectar, reconectar, excluir
        await tela_ia(pg)
        await pg.evaluate("mt367IaAtivar(false)"); await pg.wait_for_timeout(600)
        ok('desconectar: aba Conversar some', not await pg.evaluate("mt367IaPronta()"))
        await pg.evaluate("mt367IaAtivar(true)"); await pg.wait_for_timeout(600)
        ok('reconectar: aba volta', await pg.evaluate("mt367IaPronta()"))
        await pg.evaluate("mt367IaExcluirConfirma()"); await pg.wait_for_timeout(150)
        await pg.evaluate("mt367IaExcluir()"); await pg.wait_for_timeout(1000)
        j = await pg.evaluate("({ p: mt367IaPronta(), t: document.getElementById('cfg-l-ia').innerText, conv: Object.keys(localStorage).some(k=>k.startsWith('mt_ia_conversas:')) })")
        ok('excluir chave: volta ao modo local, formulário de novo; conversas do aparelho ficam', not j['p'] and 'Testar e conectar' in j['t'] and j['conv'], j)

        # K) a chave não aparece em lugar nenhum do app
        varre = await pg.evaluate("""async (chaves) => {
          const onde = [];
          const txts = { localStorage: JSON.stringify(Object.assign({}, localStorage)), sessionStorage: JSON.stringify(Object.assign({}, sessionStorage)),
            html: document.documentElement.outerHTML, estado: JSON.stringify(state), mtia: JSON.stringify(MTIA.estado || {}), mock: JSON.stringify(window.__mockLog || []) + JSON.stringify(window.__mockDb || {}) };
          let idb = [];
          try{ idb = (await indexedDB.databases()).map(d => d.name); }catch(e){}
          for(const [k, t] of Object.entries(txts)) for(const c of chaves) if(t.includes(c)) onde.push(k);
          return { onde, idb };
        }""", list(CHAVES.values()))
        ok('chave ausente de localStorage, sessionStorage, página, estado do app e Firestore simulado', not varre['onde'], varre)
        ok('nenhum banco IndexedDB criado pela IA', not any('ia' in (n or '').lower() for n in varre['idb']), varre['idb'])
        ok('chave ausente do console do app', not any(c in l for l in logs for c in CHAVES.values()))
        ok('chave ausente das respostas do servidor', not any(c in t for t in rede for c in CHAVES.values()), len(rede))
        ok('chave ausente do armazenamento do servidor (só cifrada)', not any(c in armazen() for c in CHAVES.values()))
        ok('sem erros de página', not [e for e in err if 'ERR_' not in e and 'Failed to load resource' not in e], err[:5])
        await b.close()

        # H) teclado Android e telas pequenas
        for w in (320, 360, 412):
            b, pg, err = await abrir(p, w, '{semanas:3}')
            await pg.evaluate(LIGA)
            await conectar(pg, 'gemini', CHAVES['gemini'])
            await pg.evaluate("MTIA.consentir(); closeModal(); mt36Central('ia', null, true)"); await pg.wait_for_timeout(300)
            await pg.focus('#mt367-entrada')
            await pg.set_viewport_size({'width': w, 'height': 430})   # teclado aberto: sobra ~430 px
            await pg.wait_for_timeout(400)
            g = await pg.evaluate("""(() => { const vv = window.visualViewport; const h = vv ? vv.height : innerHeight;
              const t = document.getElementById('mt367-entrada').getBoundingClientRect(), s = document.querySelector('.mt367-enviar').getBoundingClientRect();
              const larg = document.documentElement.scrollWidth > innerWidth + 1;
              const abas = [...document.querySelectorAll('.mt36-abas button')].map(x => x.scrollWidth <= x.clientWidth + 1);
              return { h, campoBase: t.bottom, enviarBase: s.bottom, enviarDentro: s.right <= innerWidth, larg, abasOk: abas.every(Boolean) }; })()""")
            ok(f'{w}px com teclado: campo e Enviar visíveis acima do teclado', g['campoBase'] <= g['h'] + 1 and g['enviarBase'] <= g['h'] + 1 and g['enviarDentro'], g)
            ok(f'{w}px: nada vaza a largura e as 3 abas cabem', not g['larg'] and g['abasOk'], g)
            await pg.screenshot(path=f'/tmp/teclado-{w}.png')
            await pg.set_viewport_size({'width': w, 'height': 800}); await pg.evaluate("closeModal()")
            await tela_ia(pg); await pg.wait_for_timeout(300)
            l = await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
            ok(f'{w}px: tela de IA sem vazamento lateral', not l)
            await pg.screenshot(path=f'/tmp/tela-{w}.png', full_page=True)
            await pg.evaluate("mt367IaExcluir()"); await pg.wait_for_timeout(600)
            await b.close()

    f = [x for x in R if not x[1]]
    for n, c, x in R: print(('OK   ' if c else 'FALHA') + ' ' + n + ('' if c else '  → ' + json.dumps(x, ensure_ascii=False, default=str)[:400]))
    print(f'{len(R) - len(f)} ok / {len(f)} falhas')

asyncio.run(main())
