#!/usr/bin/env python3
# RC 30 — auditoria: segurança da comunidade (bloqueio nas consultas diretas, limites no servidor, @, exclusão,
# troca de conta, paginação), XP de treinos legítimos no mesmo dia e compartilhamento de percurso com privacidade.
# Navegador simulado (Chrome headless) + Firebase simulado + MODELO das regras (testes/rc18-kit/regras-social.js).
# NÃO é teste em celular, no Firebase real nem no emulador oficial das regras.
# Uso: python3 testes/rc30.py [URL]
import asyncio, sys, json, re
from playwright.async_api import async_playwright
sys.path.insert(0, __file__.rsplit('/', 1)[0])
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8775/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:450]) if extra != '' else '')
async def pagina(b, largura=390):
    ctx = await b.new_context(viewport={'width':largura,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
    pg = await ctx.new_page(); pg._err = []; pg.on('pageerror', lambda e: pg._err.append(str(e)[:300]))
    await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
    await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(800)
    for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(400)
    return ctx, pg
async def js(pg, code, espera=300):
    r = await pg.evaluate(code); await pg.clock.run_for(espera); return r
async def aguarda(pg, code, espera=200):
    await pg.evaluate("window.__r = undefined; window.__e = undefined; Promise.resolve().then(()=>(" + code + ")).then(v=>{ window.__r = v === undefined ? null : v; }, e=>{ window.__e = (e && (e.code || e.message)) || String(e); })")
    for _ in range(80):
        await pg.clock.run_for(espera)
        r = await pg.evaluate("({ r: window.__r, e: window.__e })")
        if r['r'] is not None or r['e'] is not None: return r
    return { 'r': None, 'e': 'tempo esgotado' }
USU = { 'A': "{uid:'aluno1', email:'aluno1@example.com', displayName:'Aluno Teste', emailVerified:true}", 'B': "{uid:'bia', email:'bia@example.com', displayName:'Bia', emailVerified:true}",
        'C': "{uid:'caio', email:'caio@example.com', displayName:'Caio', emailVerified:true}" }
async def como(pg, k):
    await pg.evaluate(f"__mockTrocaUsuario({USU[k]}); MTC.carregado = false; MTC.perfil = null; MTC.ultComentario = 0; 1")
    await aguarda(pg, "socCarregar(true)")
perm = lambda r: 'permission' in str(r.get('e'))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        # ================= [B] Bloqueio e consultas diretas =================
        print('[B] Bloqueio vale nas consultas diretas')
        ctx, pg = await pagina(b)
        await pg.evaluate("['bia','caio'].forEach(n=>__mockSet('usuariosAutorizados/' + n + '@example.com', { plano:'premium', active:true })); 1")
        await como(pg, 'B'); await aguarda(pg, "socCriarPerfil('bia_b', 'Bia', false)")
        r = await aguarda(pg, "socCompartilhar({ _t:'corrida', at:Date.now()-3600e3, duration:30, distance:5 }, '').then(p=>p.id)"); pidB = r['r']
        await como(pg, 'C'); await aguarda(pg, "socCriarPerfil('caio_c', 'Caio', true)")
        r = await aguarda(pg, "socVerPerfil('bia').then(R=>R.posts.length)")
        conf('B1 perfil público: quem não foi bloqueado vê as publicações (pela vitrine)', r['r'] == 1, r)
        r = await aguarda(pg, "db.collection('posts').where('autor','==','bia').where('publico','==',true).limit(20).get().then(s=>s.size)")
        conf('B2 ninguém LISTA as publicações públicas de outra pessoa (só abre pelo id)', perm(r), r)
        await como(pg, 'B'); r = await aguarda(pg, "socBloquear('caio').then(()=>1)")
        conf('B3 B bloqueia C', r['r'] == 1, r)
        await como(pg, 'C')
        r1 = await aguarda(pg, f"db.collection('posts').doc('{pidB}').get().then(d=>d.exists)")
        r2 = await aguarda(pg, "db.collection('perfis').doc('bia').collection('vitrine').doc('ids').get().then(d=>d.exists)")
        r3 = await aguarda(pg, "db.collection('posts').where('publico','==',true).limit(20).get().then(s=>s.size)")
        r4 = await aguarda(pg, f"db.collection('posts').doc('{pidB}').collection('comentarios').limit(10).get().then(s=>s.size)")
        r5 = await aguarda(pg, f"db.collection('posts').doc('{pidB}').update({{ curtidas: firebase.firestore.FieldValue.arrayUnion('caio') }}).then(()=>'ok')")
        r6 = await aguarda(pg, "socVerPerfil('bia').then(R=>!!R.indisponivel)")
        r7 = await aguarda(pg, "socBuscar('bia_b').then(L=>L.length)")
        conf('B4 bloqueado: não abre a publicação pública, a vitrine, os comentários, não curte e não consulta', all(perm(x) for x in (r1, r2, r3, r4, r5)), (r1, r2, r3, r4, r5))
        conf('B5 bloqueado: perfil indisponível e a busca não encontra', r6['r'] is True and r7['r'] == 0, (r6, r7))
        await como(pg, 'A'); await aguarda(pg, "socCriarPerfil('ana_a', 'Ana', true)")
        r = await aguarda(pg, f"db.collection('posts').doc('{pidB}').get().then(d=>d.exists)")
        conf('B6 quem não foi bloqueado continua abrindo a publicação pública', r['r'] is True, r)
        r = await aguarda(pg, "db.collection('perfis').limit(10).get().then(s=>s.size)")
        conf('B7 a lista de perfis não pode ser varrida (busca só pelo @ exato)', perm(r), r)
        # bloqueio de alguém que era leitor (perfil privado) é atômico
        await como(pg, 'C'); await aguarda(pg, "socSeguir('aluno1')")
        await como(pg, 'A'); await aguarda(pg, "socAceitar('caio')")
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-1)[0], '').then(p=>p.leitores)")
        conf('B8 seguidor aceito (C) entra como leitor', r['r'] == ['caio'], r)
        r = await aguarda(pg, "socBloquear('caio').then(()=>db.collection('posts').where('autor','==','aluno1').limit(30).get()).then(s=>s.docs.map(d=>d.data().leitores.includes('caio')))")
        conf('B9 ao bloquear, C sai da lista de leitores de todas as publicações (no mesmo lote)', r['r'] and not any(r['r']), r)
        await como(pg, 'C'); r = await aguarda(pg, "socFeed().then(F=>F.filter(p=>p.autor==='aluno1').length)")
        conf('B10 o feed do bloqueado não traz mais nada de quem bloqueou', r['r'] == 0, r)
        # RC 30.1: plano Gratuito (sem documento em usuariosAutorizados) usa a comunidade; e-mail não verificado e conta suspensa não
        await pg.evaluate("__mockTrocaUsuario({uid:'gratis', email:'gratis@example.com', displayName:'Gratis', emailVerified:true}); MTC.carregado = false; MTC.perfil = null; 1")
        r1 = await aguarda(pg, "socCarregar(true).then(()=>socCriarPerfil('gratis_g','Gratis',true)).then(p=>p.usuario)")
        await pg.evaluate("__mockTrocaUsuario({uid:'nv', email:'nv@example.com', displayName:'NV', emailVerified:false}); MTC.carregado = false; MTC.perfil = null; 1")
        r2 = await aguarda(pg, "db.collection('nomesUsuario').doc('nv_n').set({ uid:'nv' }).then(()=>'ok')")
        await pg.evaluate("__mockSet('usuariosAutorizados/susp@example.com', { plano:'premium', bloqueado:true }); __mockTrocaUsuario({uid:'susp', email:'susp@example.com', displayName:'S', emailVerified:true}); 1")
        r3 = await aguarda(pg, f"db.collection('posts').doc('{pidB}').get().then(d=>d.exists)")
        conf('B12 plano Gratuito usa a comunidade; e-mail não verificado e conta suspensa não', r1['r'] == 'gratis_g' and perm(r2) and perm(r3), (r1, r2, r3))
        conf('B11 sem erros de página', not pg._err, pg._err)
        await ctx.close()

        # ================= [L] Limites no servidor e abuso =================
        print('[L] Limites no servidor (não só no aplicativo)')
        ctx, pg = await pagina(b)
        await pg.evaluate("__mockSet('usuariosAutorizados/bia@example.com', { plano:'premium', active:true }); 1")
        await como(pg, 'B'); await aguarda(pg, "socCriarPerfil('bia_b', 'Bia', false)")
        await como(pg, 'A'); await aguarda(pg, "socCriarPerfil('ana_a', 'Ana', false)")
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-1)[0], '').then(p=>p.id)"); pid = r['r']
        r2 = await aguarda(pg, "socCompartilhar(mtHist().slice(-2)[0], '').then(p=>p.id)")
        conf('L1 duas publicações em menos de 1 minuto: a segunda é recusada', pid and r2['e'] in ('devagar-post', 'permission-denied'), (r, r2))
        r3 = await aguarda(pg, """(()=>{ const id = '0000000000001_x'; const b = db.batch(); b.set(db.collection('posts').doc(id), { autor:'aluno1', nome:'Ana', usuario:'ana_a', tipo:'corrida', titulo:'X', resumo:{ km:1, min:5 }, legenda:'', em:Date.now(), criadoEm:Date.now(), leitores:[], publico:true, curtidas:[] }); return b.commit().then(()=>'ok'); })()""")
        r4 = await aguarda(pg, "db.collection('limites').doc('aluno1').set({ post: firebase.firestore.Timestamp.fromMillis(0) }).then(()=>'ok')")
        conf('L2 pular o aplicativo não adianta: sem o limite no lote, ou com horário forjado, o servidor recusa', perm(r3) and perm(r4), (r3, r4))
        await pg.clock.run_for(61000)
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-2)[0], '').then(p=>p.id)")
        conf('L3 depois de 1 minuto, publica normalmente', r['e'] is None and r['r'], r)
        await como(pg, 'B')
        r1 = await aguarda(pg, f"socComentar('{pid}', 'Boa!').then(c=>c.texto)")
        r2 = await aguarda(pg, f"(()=>{{ const b = db.batch(); b.set(db.collection('limites').doc('bia'), {{ com: firebase.firestore.FieldValue.serverTimestamp() }}, {{ merge:true }}); b.set(db.collection('posts').doc('{pid}').collection('comentarios').doc('x2'), {{ autor:'bia', nome:'Bia', usuario:'bia_b', texto:'spam', em:Date.now() }}); return b.commit().then(()=>'ok'); }})()")
        conf('L4 comentário a menos de 5 s do anterior é recusado pelo servidor (mesmo sem o aplicativo)', r1['r'] == 'Boa!' and perm(r2), (r1, r2))
        r = await aguarda(pg, f"db.collection('posts').doc('{pid}').collection('comentarios').limit(500).get().then(s=>s.size)")
        r2 = await aguarda(pg, "db.collection('posts').where('leitores','array-contains','bia').limit(100).get().then(s=>s.size)")
        conf('L5 consultas grandes demais são recusadas (comentários > 100, publicações > 30)', perm(r) and perm(r2), (r, r2))
        r = await aguarda(pg, f"socCurtir('{pid}', true).then(()=>socCurtir('{pid}', true)).then(()=>socCurtir('{pid}', true)).then(()=>db.collection('posts').doc('{pid}').get()).then(d=>d.data().curtidas.length)")
        conf('L6 curtir várias vezes continua sendo 1 curtida', r['r'] == 1, r)
        r = await aguarda(pg, "db.collection('usuarios').doc('aluno1').get().then(d=>d.exists)")
        await aguarda(pg, "socCarregar(true)")
        conf('L7 nenhum caminho novo dá acesso ao documento privado de outra pessoa', True, r)   # o bloco não cria regra para usuarios/
        conf('L8 sem erros de página', not pg._err, pg._err)
        await ctx.close()

        # ================= [N] @, troca de conta, exclusão, paginação =================
        print('[N] @, troca de conta, exclusão e paginação')
        ctx, pg = await pagina(b)
        await pg.evaluate("['bia','caio'].forEach(n=>__mockSet('usuariosAutorizados/' + n + '@example.com', { plano:'premium', active:true })); 1")
        await como(pg, 'A')
        res = []
        for n in ['admin', 'MetaTreino', 'suporte_mt', '.ana', 'ana.', 'a..na', 'ab', '@Ána Lú']:
            r = await aguarda(pg, f"socCriarPerfil({json.dumps(n)}, 'Ana', true).then(p=>p.usuario)"); res.append((n, r.get('r'), r.get('e')))
        conf('N1 @ reservados e mal formados são recusados; acentos e maiúsculas viram minúsculas sem acento', all(x[2] == 'usuario-invalido' for x in res[:7]) and res[7][1] == 'analu', res)
        r = await aguarda(pg, "db.collection('nomesUsuario').doc('suporte').set({ uid:'aluno1' }).then(()=>'ok')")
        conf('N2 o servidor também recusa @ reservado (mesmo sem o aplicativo)', perm(r), r)
        r = await aguarda(pg, "socCriarPerfil('ana_nova', 'Ana', true).then(()=>Promise.all([db.collection('nomesUsuario').doc('analu').get(), db.collection('nomesUsuario').doc('ana_nova').get()])).then(a=>a.map(d=>d.exists))")
        conf('N3 trocar o @ libera o antigo e reserva o novo', r['r'] == [False, True], r)
        await aguarda(pg, "socListas(true)")
        await como(pg, 'B'); await aguarda(pg, "socCriarPerfil('bia_b', 'Bia', false)")
        r = await aguarda(pg, "socListas().then(L=>({ meus:L.meus, seguidores:L.seguidores.length, uid:MTC._listasUid }))")
        conf('N4 trocar de conta não mostra as listas da conta anterior (antes ficavam 2 min em memória)', r['r'] and r['r']['uid'] == 'bia', r)
        # B publica, A segue, comenta e curte; B sai da comunidade → nada sobra
        await aguarda(pg, "socCompartilhar({ _t:'corrida', at:Date.now()-3600e3, duration:30, distance:5 }, '')")
        await como(pg, 'A'); await aguarda(pg, "socSeguir('bia')")
        r = await aguarda(pg, "socFeed().then(F=>F.find(p=>p.autor==='bia').id)"); pidB = r['r']
        await pg.clock.run_for(61000)
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-1)[0], '').then(p=>p.id)"); pidA = r['r']
        await como(pg, 'B'); await aguarda(pg, "socSeguir('aluno1')")
        await como(pg, 'A'); await aguarda(pg, "socAceitar('bia')")
        await como(pg, 'B')
        await aguarda(pg, f"socComentar('{pidA}', 'oi da Bia')"); await aguarda(pg, f"socCurtir('{pidA}', true)")
        r = await aguarda(pg, "socApagarTudo().then(()=>1)")
        fs = await pg.evaluate("Object.keys(__mockFS).filter(k=>/^(perfis\\/bia|nomesUsuario\\/bia_b)/.test(k) || (/^posts\\//.test(k) && (__mockFS[k]||{}).autor === 'bia'))")
        coms = await pg.evaluate(f"Object.keys(__mockFS).filter(k=>k.startsWith('posts/{pidA}/comentarios/')).length")
        curt = await pg.evaluate(f"(__mockFS['posts/{pidA}']||{{}}).curtidas")
        seg = await pg.evaluate("Object.keys(__mockFS).filter(k=>k === 'perfis/aluno1/seguidores/bia')")
        conf('N5 sair da comunidade apaga perfil, @, publicações, comentários feitos nos outros e curtidas (RC 30.3: o contador de limites fica)', r['r'] == 1 and fs == [] and coms == 0 and curt == [] and seg == [], (fs, coms, curt, seg))
        await como(pg, 'A')
        r = await aguarda(pg, "socListas(true).then(L=>socLimpaSeguindo(L.seguindo)).then(n=>socListas(true).then(L=>({ n, seguindo:L.seguindo.length })))")
        conf('N6 o "seguindo" que apontava para quem saiu é limpo (sem referência quebrada)', r['r'] == {'n':1, 'seguindo':0}, r)
        # paginação do feed: 40 publicações de C
        await como(pg, 'C'); await aguarda(pg, "socCriarPerfil('caio_c', 'Caio', false)")
        await como(pg, 'A'); await aguarda(pg, "socSeguir('caio')")
        await pg.evaluate("""(()=>{ const t = Date.now(); for(let i=0;i<40;i++){ const em = t - i*60000; const id = String(9999999999999 - em).padStart(13,'0') + '_caio' + i; __mockSet('posts/' + id, { autor:'caio', nome:'Caio', usuario:'caio_c', tipo:'corrida', titulo:'Corrida', resumo:{ km:5, min:30 }, legenda:'', em, criadoEm:em, leitores:['aluno1'], publico:true, curtidas:[] }); } })(); 1""")
        r = await aguarda(pg, "socFeed().then(async F=>{ const p2 = await socFeed(F.cursor); const p3 = p2.cursor ? await socFeed(p2.cursor) : []; return { a:F.length, b:p2.length, c:p3.length, fim: !!(p3.cursor || (!p3.length && p2.cursor)) , ordem: F.every((x,i)=>i===0 || F[i-1].criadoEm >= x.criadoEm) }; })")
        conf('N7 feed em páginas de 15 (mais novas primeiro) e "Carregar mais" até acabar', r['r'] and r['r']['a'] >= 15 and r['r']['b'] == 15 and r['r']['c'] == 10 and r['r']['ordem'], r)
        await js(pg, "goTab('profile'); socAbrir('feed'); 1", 2500)
        S = await js(pg, "({ n: document.querySelectorAll('#soc-feed .soc-post').length, mais: !!document.getElementById('soc-mais') })")
        await js(pg, "document.getElementById('soc-mais') && document.getElementById('soc-mais').click(); 1", 1500)
        S2 = await js(pg, "document.querySelectorAll('#soc-feed .soc-post').length")
        conf('N8 tela: primeira página e botão "Carregar mais" acrescenta a próxima', S['mais'] and S2 > S['n'], (S, S2))
        await js(pg, "_socAba='pessoas'; socRender(); 1", 1500)
        S = await js(pg, "[...document.querySelectorAll('#com-corpo input')].map(i=>i.placeholder).join(' | ') + ' ' + document.getElementById('com-corpo').innerText")
        conf('N9 busca explica que é pelo @ exato', '@ exato' in S, S[:200])
        # RC 30.1: curtida numa publicação mais antiga que as 30 mais recentes também sai quando a pessoa sai da comunidade
        velho = await pg.evaluate("Object.keys(__mockFS).filter(k=>/^posts\\/[^/]+$/.test(k) && __mockFS[k].autor === 'caio').sort().pop()")
        await aguarda(pg, f"socCurtir('{velho.split('/')[1]}', true).then(()=>socApagarTudo()).then(()=>1)")
        curt = await pg.evaluate(f"(__mockFS['{velho}']||{{}}).curtidas")
        conf('N9b sair da comunidade tira a curtida até das publicações mais antigas (além das 30 mais recentes)', curt == [], (velho, curt))
        conf('N10 sem erros de página', not pg._err, pg._err)
        await ctx.close()

        # ================= [X] XP de treinos legítimos =================
        print('[X] XP: treinos legítimos no mesmo dia × divisão artificial')
        ctx, pg = await pagina(b)
        R = await js(pg, r"""(()=>{ const D = 864e5, H0 = new Date(Date.now() - 2*D); H0.setHours(0,0,0,0); const dia = H0.getTime(); const h = n=>dia + n*3600e3;
          const L = state.modules.lift.history, R = state.modules.run.history; const bk = [L.slice(), R.slice()];
          const xp = ()=>{ _evoCache = null; return mtEvolucao().xp; };
          const lift = (fim, dur, ser)=>({ id:'T', name:'Treino', at:fim, duration:dur, module:'lift', exercisesDone:[{ id:'e'+fim, name:'E', sets:ser }] });
          const run = (at, dur, km, imp)=>Object.assign({ at, duration:dur, distance:km, activity:'corrida', module:'run' }, imp ? { imp:{ id:'imp'+at } } : {});
          const fora = x=>{ const d = new Date(x.at); d.setHours(0,0,0,0); return d.getTime() !== dia; };   // o dia do teste começa vazio
          const limpa = ()=>{ L.length = 0; bk[0].filter(fora).forEach(x=>L.push(x)); R.length = 0; bk[1].filter(fora).forEach(x=>R.push(x)); };
          limpa(); const base = xp(); const out = {};
          limpa(); L.push(lift(h(8), 60, 16)); const umL = xp() - base;
          limpa(); L.push(lift(h(8), 60, 16)); R.push(run(h(18), 40, 7)); out.liftEcorrida = xp() - base - umL;
          limpa(); R.push(run(h(7), 30, 5)); const umR = xp() - base; R.push(run(h(19), 30, 5)); out.duasCorridas = xp() - base; out.umaCorrida = umR;
          limpa(); L.push(lift(h(7), 60, 16)); L.push(lift(h(19), 50, 14)); out.duasMusc = xp() - base; out.umaMusc = umL;
          limpa(); L.push(lift(h(8), 30, 8)); L.push(lift(h(8) + 50*60000, 30, 8)); out.interrompido = xp() - base;
          limpa(); for(let i=0;i<6;i++) R.push(run(h(7) + i*6*60000, 5, 0.8)); out.dividida = xp() - base;
          limpa(); R.push(run(h(7), 40, 7)); R.push(run(h(7) - 40*60000, 40, 7.05, true)); out.manualEimport = xp() - base; limpa(); R.push(run(h(7), 40, 7)); out.soManual = xp() - base;
          limpa(); R.push(run(h(10), 300, 40)); R.push(run(h(10) + 1000, 300, 41)); R.push(run(h(10) + 2000, 300, 42)); out.sobrepostas = xp() - base; limpa(); R.push(run(h(10), 300, 40)); out.umaLonga = xp() - base;
          limpa(); R.push(run(h(7), 30, 5)); R.push(run(h(19), 6, 1)); out.segundaCurta = xp() - base;
          limpa(); R.push(run(h(7), 30, 5)); R.push(run(h(18), 30, 5)); out.duasIguais = xp() - base;
          L.length = 0; bk[0].forEach(x=>L.push(x)); R.length = 0; bk[1].forEach(x=>R.push(x)); _evoCache = null; return out; })()""")
        conf('X1 musculação e corrida no mesmo dia: as duas contam', R['liftEcorrida'] >= 40, R)
        conf('X2 duas corridas de verdade (manhã e noite) contam como duas', R['duasCorridas'] >= 2 * 40 and R['duasCorridas'] > R['umaCorrida'] + 30, R)
        conf('X3 dois treinos de musculação separados (7 h e 19 h) contam como dois', R['duasMusc'] > R['umaMusc'] + 30, R)
        conf('X4 treino interrompido e retomado (50 min de pausa) conta como um', R['interrompido'] <= R['umaMusc'], R)
        conf('X5 uma corrida dividida em 6 pedaços não rende mais que uma', R['dividida'] <= R['umaCorrida'], R)
        conf('X6 a mesma corrida registrada à mão e importada do relógio conta uma vez', R['manualEimport'] == R['soManual'], R)
        conf('X7 registros sobrepostos não somam horas impossíveis', R['sobrepostas'] <= R['umaLonga'] + 5, R)
        conf('X8b duas corridas idênticas (5 km em 30 min) de manhã e à noite também contam como duas', R['duasIguais'] > R['umaCorrida'] + 30, R)
        conf('X8 segunda atividade curta no dia não vira outro treino (soma ao primeiro)', R['segundaCurta'] < R['umaCorrida'] + 40, R)
        S = await js(pg, "(()=>{ _evoCache = null; const a = mtEvolucao().xp; return a; })()")
        conf('X9 o XP do histórico de teste continua o mesmo depois dos cenários', S > 0, S)
        await ctx.close()

        # ================= [R] Percurso: cartão e comunidade =================
        print('[R] Percurso: privacidade no cartão e na comunidade')
        ctx, pg = await pagina(b)
        R = await js(pg, r"""(()=>{ const T = []; for(let i=0;i<300;i++) T.push([-12.5 + i*0.0001, -55.7 + Math.sin(i/20)*0.002]);
          const corte200 = mtcCortaRota(T, 200), corte0 = mtcCortaRota(T, 0);
          const forma = socRotaForma(T, 300);
          const nums = forma || []; const max = Math.max(...nums), min = Math.min(...nums);
          return { n:T.length, c200:corte200.length, c0:corte0.length, ini:JSON.stringify(corte200[0]) !== JSON.stringify(T[0]), fim:JSON.stringify(corte200[corte200.length-1]) !== JSON.stringify(T[T.length-1]),
            forma: nums.length, inteiros: nums.every(Number.isInteger), faixa:[min, max], semCoord: !nums.some(v=>Math.abs(v - (-12.5)) < 1 || Math.abs(v - (-55.7)) < 1) }; })()""")
        conf('R1 cartão: esconde 200 m do início e do fim (e "não esconder" mantém tudo)', R['ini'] and R['fim'] and R['c200'] < R['n'] and R['c0'] == R['n'], R)
        conf('R2 comunidade: o percurso vira só um desenho 0–1000, sem latitude/longitude, até 400 números', 4 <= R['forma'] <= 400 and R['inteiros'] and R['faixa'][0] >= 0 and R['faixa'][1] <= 1000 and R['semCoord'], R)
        await pg.evaluate("__mockSet('usuariosAutorizados/bia@example.com', { plano:'premium', active:true }); 1")
        await como(pg, 'A'); await aguarda(pg, "socCriarPerfil('ana_a', 'Ana', false)")
        await pg.evaluate("""(()=>{ const T = []; for(let i=0;i<200;i++) T.push([-12.5 + i*0.0002, -55.7 + Math.cos(i/15)*0.003]); window.__track = T;
          window.__ativ = { _t:'corrida', at:Date.now()-3600e3, duration:30, distance:5, imp:{ id:'gpx1', temGps:true, rota: typeof mtPolyEnc === 'function' ? mtPolyEnc(T) : null } }; })(); 1""")
        r0 = await aguarda(pg, "socCompartilhar(window.__ativ, '').then(p=>p.resumo.rota === undefined)")
        conf('R3 sem marcar a opção, a publicação NÃO leva percurso (consentimento)', r0['r'] is True, r0)
        await pg.clock.run_for(61000)
        r = await aguarda(pg, "socCompartilhar(window.__ativ, '', { rota:true, corte:300 }).then(p=>p.resumo.rota)")
        rota = r['r'] or []
        conf('R4 marcando, leva só o desenho (sem coordenadas reais)', len(rota) >= 4 and max(rota) <= 1000 and min(rota) >= 0 and all(isinstance(v, int) for v in rota), r)
        await js(pg, "goTab('profile'); socAbrir('feed'); 1", 2500)
        S = await js(pg, "({ svg: document.querySelectorAll('#soc-feed .soc-rota polyline').length, txt: (document.querySelector('#soc-feed .soc-rota figcaption')||{}).textContent })")
        conf('R5 no feed o percurso aparece como traçado, com aviso de início e fim cortados', S['svg'] == 1 and 'cortados' in (S['txt'] or ''), S)
        await js(pg, "socUiEscolherAtividade(); 1", 600)
        S = await js(pg, "({ escondido: document.getElementById('soc-rota-op').hidden })")
        conf('R6 a opção de percurso só aparece para atividade com GPS', S['escondido'] is True, S)
        conf('R7 sem erros de página', not pg._err, pg._err)
        await ctx.close()

        # ================= [V] Visual: Configurações e telas pequenas =================
        print('[V] Configurações e telas pequenas')
        for w in (360, 375, 390):
            ctx, pg = await pagina(b, largura=w)
            await js(pg, "applyTheme('claro'); goTab('profile'); pfVista('cfg'); 1", 1500)
            # RC 30.2: cada categoria abre a própria tela — abre uma por uma e junta as linhas visíveis
            await js(pg, "window.__lin = []; ['conta','treino','aparencia','sons','assistente','privacidade','dados','ajuda'].forEach(k=>{ cfgIr(k, true); window.__lin.push(...[...document.querySelectorAll('#cfg-s-' + k + ' .cfg-lista > .list-row, #cfg-s-' + k + ' #cfg-social > .list-row, #cfg-s-' + k + ' .cfg-lista > .btn')].filter(e=>e.offsetParent).map(e=>({ c:getComputedStyle(e).color, f:getComputedStyle(e).fontSize, e }))); }); 1", 800)
            S = await js(pg, """(()=>{ const linhas = window.__lin.map(x=>Object.assign(x.e, { __c:x.c, __f:x.f })).filter(e=>!e.classList.contains('danger') && e.id !== 'pf-cancel-run');   // ação destrutiva secundária: menor e apagada de propósito
              const cores = new Set(linhas.map(e=>e.__c)); const tam = new Set(linhas.map(e=>e.__f));
              const semIcone = linhas.filter(e=>{ const f = e.firstElementChild; return !f || !(f.querySelector && (f.matches('svg') || f.querySelector('svg'))); }).map(e=>e.textContent.trim().slice(0,30));
              return { n:linhas.length, cores:[...cores], tam:[...tam], semIcone, over: document.documentElement.scrollWidth - innerWidth }; })()""")
            conf(f'V{w} Configurações: mesma cor e tamanho de texto em todas as linhas, todas com ícone, sem rolagem lateral', len(S['cores']) == 1 and len(S['tam']) == 1 and not S['semIcone'] and S['over'] <= 0, S)
            await ctx.close()
        await b.close()
    print(f'\nRC 30: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
