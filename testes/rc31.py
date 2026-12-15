#!/usr/bin/env python3
# RC 31 — Vetor, publicação livre, expiração 48 h da publicação, respostas, curtida em
# comentário e notificações internas. Navegador real (Chrome headless) + Firebase SIMULADO
# + MODELO das regras RC31 (testes/rc18-kit/regras-social.js). NÃO é Firebase real nem Android.
# Uso: python3 testes/rc18-kit/monta_site.py . /tmp/mt-site && (cd /tmp/mt-site && python3 -m http.server 8765 &)
#      python3 testes/rc31.py http://localhost:8765/index.html
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8765/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:400]) if extra != '' else '')
USU = { 'A': "{uid:'aluno1', email:'aluno1@example.com', displayName:'Ana', emailVerified:true}",
        'B': "{uid:'bia', email:'bia@example.com', displayName:'Bia', emailVerified:true}" }
async def js(pg, code, espera=400):
    r = await pg.evaluate(code); await pg.clock.run_for(espera); return r
async def aguarda(pg, code, espera=200):
    await pg.evaluate("window.__r = undefined; window.__e = undefined; Promise.resolve().then(()=>(" + code + ")).then(v=>{ window.__r = v === undefined ? null : v; }, e=>{ window.__e = (e && (e.code || e.message)) || String(e); })")
    for _ in range(120):
        await pg.clock.run_for(espera)
        r = await pg.evaluate("({ r: window.__r, e: window.__e })")
        if r['r'] is not None or r['e'] is not None: return r
    return { 'r': None, 'e': 'tempo esgotado' }
async def como(pg, k):
    await aguarda(pg, "new Promise(ok=>{ try{ if(_sfDb) _sfDb.then(d=>d.close()).catch(()=>{}); }catch(e){} _sfDb = null; const r = indexedDB.deleteDatabase('mt-soc-fotos'); r.onsuccess = r.onerror = r.onblocked = ()=>ok(1); })")
    await pg.evaluate(f"__mockTrocaUsuario({USU[k]}); MTC.carregado = false; MTC.perfil = null; MTC.ultComentario = 0; MTC._limpouVencidas = false; MTF.av.clear(); MTF.pend.clear(); MTF._sincUid = null; MTF.cfg = null; 1")
    await aguarda(pg, "socCarregar(true)")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':360,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); __mockSet('usuariosAutorizados/bia@example.com', { plano:'premium', active:true }); 1")
        await pg.clock.run_for(800)
        for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)

        print('[Vetor]')
        await js(pg, "openAssistant(); 1", 1200)
        S = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('V1 assistente se chama Vetor, com subtítulo honesto (100% no aparelho)', 'Vetor' in S and '100% no aparelho' in S and 'Meta Assistente' not in S, S[:300])
        await js(pg, "vetorPergunta('Quem é você?'); 1", 3500)
        S = await js(pg, "document.getElementById('ma-thread').innerText")
        conf('V2 identidade: regras locais, sem IA generativa, sem custo', 'Vetor' in S and 'sem custo' in S, S[-400:])
        await js(pg, "vetorPergunta('Resumo da minha semana e consistência'); 1", 4000)
        S = await js(pg, "document.getElementById('ma-thread').innerText")
        conf('V3 análise com dados reais do histórico (dias ativos/consistência)', 'últimos 7 dias' in S and 'Consistência' in S, S[-400:])
        await js(pg, "closeAssistant(); rc31SemanaCorrida(); 1", 800)
        S = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('V4 semana de corrida calculada da base real', 'semana de corrida' in S and 'Nível pelos seus registros' in S, S[:300])
        await js(pg, "closeModal(); 1")

        print('[Comunidade RC31]')
        await como(pg, 'B'); await aguarda(pg, "socCriarPerfil('bia_b', 'Bia', true)")
        await como(pg, 'A'); await aguarda(pg, "socCriarPerfil('ana_a', 'Ana', false)")
        await como(pg, 'B'); await aguarda(pg, "socSeguir('aluno1')")
        await como(pg, 'A')
        r = await aguarda(pg, "soc31PublicarLivre('Hoje foi dia de conquista: fechei a semana!').then(p=>({id:p.id, tipo:p.tipo, vida:p.expiraEm-p.criadoEm}))")
        conf('C1 publicação livre só texto, expiraEm = criadoEm + 48 h', r['r'] and r['r']['tipo'] == 'livre' and r['r']['vida'] == 172800000, r)
        pid = r['r']['id']
        await pg.clock.run_for(61000)
        r = await aguarda(pg, "soc31PublicarLivre('', 'data:image/webp;base64,' + 'A'.repeat(2000)).then(p=>({id:p.id, foto:!!p.fotoId, legenda:p.legenda}))")
        conf('C2 publicação livre só foto (sem texto, sem treino)', r['r'] and r['r']['foto'] and r['r']['legenda'] == '', r)
        await como(pg, 'B'); await js(pg, "goTab('profile'); socAbrir('feed'); 1", 2500)
        S = await js(pg, "({ txt: document.getElementById('com-corpo').innerText, livre: !!document.querySelector('.soc-comp-livre'), sino: !!document.querySelector('.soc-sino'), posts: document.querySelectorAll('.soc-post').length, scrollX: document.documentElement.scrollWidth > 361 })")
        conf('C3 seguidora vê as publicações livres; botão livre + sino; sem rolagem lateral', 'conquista' in S['txt'] and S['livre'] and S['sino'] and S['posts'] >= 2 and not S['scrollX'], S)
        conf('C4 cartão avisa o tempo restante (48 h)', 'some em' in S['txt'], S['txt'][:300])

        print('[Curtidas, comentários, respostas, notificações]')
        await aguarda(pg, f"socCurtir('{pid}', true).then(()=>1)")
        await como(pg, 'A')
        r = await aguarda(pg, "soc31Notificacoes().then(L=>L.map(n=>n.tipo))")
        conf('N1 curtida gera notificação para a autora', r['r'] == ['curtida'], r)
        await como(pg, 'B'); await aguarda(pg, f"socCurtir('{pid}', false).then(()=>1)")
        await como(pg, 'A'); r = await aguarda(pg, "soc31Notificacoes().then(L=>L.length)")
        conf('N2 descurtir retira a notificação', r['r'] == 0, r)
        await como(pg, 'B'); await aguarda(pg, f"socCurtir('{pid}', true).then(()=>1)")
        await pg.clock.run_for(6000)
        r = await aguarda(pg, f"soc31Comentar('{pid}', 'Parabéns!').then(c=>c.id)")
        cid = r['r']; conf('N3 comentário criado', bool(cid), r)
        await como(pg, 'A'); r = await aguarda(pg, "soc31Notificacoes().then(L=>L.map(n=>n.tipo).sort())")
        conf('N4 autora notificada de curtida + comentário', r['r'] == ['comentario', 'curtida'], r)
        await pg.clock.run_for(6000)
        r = await aguarda(pg, f"soc31Comentar('{pid}', 'Obrigada!', '{cid}').then(c=>({{id:c.id, pai:c.parentId}}))")
        conf('N5 resposta ligada ao comentário pai', r['r'] and r['r']['pai'] == cid, r)
        await como(pg, 'B'); r = await aguarda(pg, "soc31Notificacoes().then(L=>L.map(n=>n.tipo))")
        conf('N6 resposta notifica a autora do comentário', r['r'] == ['resposta'], r)
        await aguarda(pg, f"soc31CurtirComentario('{pid}', '{cid}', true).then(()=>1)")
        r = await aguarda(pg, f"socComentarios('{pid}').then(L=>{{ const c=L.find(x=>x.id==='{cid}'); return c && c.curtidas; }})")
        conf('N7 curtida em comentário registrada (idempotente)', r['r'] == ['bia'], r)
        await js(pg, f"socUiComentarios('{pid}'); 1", 1500)
        S = await js(pg, "({ resp: !!document.querySelector('.soc-resp'), txt: document.getElementById('modal-inner').innerText })")
        conf('N8 interface: resposta recuada e identificável', S['resp'] and 'Parabéns' in S['txt'] and 'Obrigada' in S['txt'], S)
        await js(pg, "closeModal(); socUiNotificacoes(); 1", 1500)
        S = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('N9 lista de notificações com texto claro', 'respondeu seu comentário' in S, S[:300])
        await js(pg, "socUiNotifTodasLidas(); 1", 1500)
        r = await aguarda(pg, "soc31NotifBadge()")
        conf('N10 marcar todas como lidas zera o badge', r['r'] == 0, r)

        print('[Expiração 48 h]')
        await pg.evaluate("""(()=>{ const velho = Date.now() - 49*3600e3;
          __mockSet('posts/velho1', { autor:'aluno1', nome:'Ana', usuario:'ana_a', tipo:'livre', titulo:'', resumo:{}, legenda:'post de 3 dias atrás', em:velho, criadoEm:velho, leitores:['bia'], publico:true, curtidas:[] });
          __mockSet('posts/velho1/comentarios/cx', { autor:'bia', nome:'Bia', usuario:'bia_b', texto:'oi', em:velho });
          return 1; })()""")
        await js(pg, "closeModal(); goTab('profile'); socAbrir('feed'); 1", 3000)
        S = await js(pg, "document.getElementById('com-corpo').innerText")
        conf('E1 publicação de 49 h NÃO aparece no feed (bug dos 3 dias corrigido)', '3 dias atrás' not in S, S[:300])
        r = await aguarda(pg, "db.collection('posts').doc('velho1').get().then(d=>d.exists)")
        conf('E2 leitura direta de publicação vencida é recusada pelas regras RC31', r['e'] and 'permission' in str(r['e']), r)
        # a limpeza oportunista do feed (E1) ja deve ter apagado; a coleta manual confirma
        await aguarda(pg, "soc31ColetaPosts([{id:'velho1', autor:'aluno1', criadoEm:Date.now()-49*3600e3}])")
        existe = await pg.evaluate("!!__mockFS['posts/velho1'] || !!__mockFS['posts/velho1/comentarios/cx']")
        conf('E3 limpeza apaga publicação vencida de terceiro + comentários', not existe, existe)
        conf('E4 sem erros de página durante a bateria', not err, err)
        await b.close()
    print(f"\nRC31 navegador (Firebase simulado): {ok} ok / {len(falhas)} falhas")
    sys.exit(1 if falhas else 0)
asyncio.run(main())
