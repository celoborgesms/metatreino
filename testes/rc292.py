#!/usr/bin/env python3
# RC 29.2 — testes automáticos: XP e níveis, conquistas, Configurações, Perfil/Progresso sem duplicação,
# botão do assistente e COMUNIDADE (vários usuários na mesma nuvem simulada, com o modelo das regras
# testes/rc18-kit/regras-social.js — que espelha firestore.rules.social-rc30 desde a RC 30; S5 e o intervalo entre publicações foram ajustados às regras novas).
# Navegador simulado (Chrome headless) + Firebase simulado. NÃO é teste em celular nem no Firebase real.
# Uso: python3 testes/rc292.py [URL]
import asyncio, sys, json, re
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8772/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False)[:400]) if extra != '' else '')

async def pagina(b, largura=390, semente=True):
    ctx = await b.new_context(viewport={'width':largura,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
    pg = await ctx.new_page(); pg._err = []; pg.on('pageerror', lambda e: pg._err.append(str(e)[:300]))
    await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
    if semente: await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(800)
    for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(400)
    return ctx, pg
async def js(pg, code, espera=300):
    r = await pg.evaluate(code); await pg.clock.run_for(espera); return r
async def aguarda(pg, code, espera=200):
    # roda uma promessa do app (as operações da nuvem simulada usam setTimeout: o relógio precisa andar)
    await pg.evaluate("window.__r = undefined; window.__e = undefined; Promise.resolve().then(()=>(" + code + ")).then(v=>{ window.__r = v === undefined ? null : v; }, e=>{ window.__e = (e && (e.code || e.message)) || String(e); })")
    for _ in range(60):
        await pg.clock.run_for(espera)
        r = await pg.evaluate("({ r: window.__r, e: window.__e })")
        if r['r'] is not None or r['e'] is not None: return r
    return { 'r': None, 'e': 'tempo esgotado' }

USU = {
  'A': "{uid:'aluno1', email:'aluno1@example.com', displayName:'Aluno Teste', emailVerified:true}",
  'B': "{uid:'bia', email:'bia@example.com', displayName:'Bia', emailVerified:true}",
  'C': "{uid:'caio', email:'caio@example.com', displayName:'Caio', emailVerified:true}",
  'U': "{uid:'intruso', email:'intruso@example.com', displayName:'Intruso', emailVerified:false}",
}
async def como(pg, k):
    await pg.evaluate(f"__mockTrocaUsuario({USU[k]}); MTC.cacheEm = 0; MTC.carregado = false; MTC.perfil = null; MTC.ultComentario = 0; 1")
    await aguarda(pg, "socCarregar(true)")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        # ======================= [X] XP e níveis =======================
        print('[X] XP, níveis e títulos')
        ctx, pg = await pagina(b)
        R = await js(pg, """(()=>{ const R = mtEvolucao(); return { xp:R.xp, nivel:R.nivel, n200: evoNivelDe(evoXpAte(250)), grande: evoNivelDe(1e8), t40: evoTituloNivel(40), t49: evoTituloNivel(49), t50: evoTituloNivel(50), t75: evoTituloNivel(75), t100: evoTituloNivel(100), t300: evoTituloNivel(300),
           inv: [1,2,9,10,11,57,200,431].every(n=>evoNivelDe(evoXpAte(n)) === n && evoNivelDe(evoXpAte(n) - 1) === Math.max(1, n - 1)) }; })()""")
        conf('X1 sem teto de nível (antes parava no 200)', R['n200'] == 250 and R['grande'] > 1000, R)
        conf('X2 fórmula do nível é exata (ida e volta)', R['inv'], R)
        conf('X3 títulos continuam depois do 40 (Mítico 50, Imortal 75, Eterno 100)', R['t40'] == 'Lenda' and R['t49'] == 'Lenda' and R['t50'] == 'Mítico' and R['t75'] == 'Imortal' and R['t100'] == 'Eterno' and R['t300'] == 'Eterno', R)
        x0 = R['xp']
        S = await js(pg, """(()=>{ const D=864e5; const H = state.modules.run.history; const t = Date.now() - 0.3*D;
             H.push({ at:t, duration:30, distance:5, activity:'corrida', module:'run', rpe:6 }); const um = mtEvolucao().xp;
             H.pop(); for(let i=0;i<6;i++) H.push({ at:t + i*60000, duration:5, distance:5/6, activity:'corrida', module:'run', rpe:6 }); const seis = mtEvolucao().xp;
             H.splice(H.length - 6, 6); return { um, seis }; })()""")
        conf('X4 dividir uma corrida em 6 registros não rende mais XP que 1', S['seis'] <= S['um'], S)
        S = await js(pg, """(()=>{ const D=864e5; const H = state.modules.lift.history; const t = Date.now() - 0.2*D; const base = mtEvolucao().xp;
             H.push({ id:'X', name:'Curto', at:t, duration:2, module:'lift', exercisesDone:[{ id:'e1', name:'E', sets:1 }] }); const curto = mtEvolucao().xp; H.pop();
             return { base, curto }; })()""")
        conf('X5 registro de musculação curto (2 min, 1 série) não dá XP de treino', S['curto'] == S['base'], S)
        S = await js(pg, """(()=>{ const R = mtEvolucao(); const marcos = R.eventos.filter(e=>e.tipo==='marco').map(e=>e.txt); return { marcos, xp10: R.eventos.some(e=>e.txt==='10 treinos registrados') }; })()""")
        conf('X6 marcos que repetiam conquistas saíram (10 treinos, 100 km...)', not S['xp10'] and all(not re.match(r'^(10|50|100) treinos|^(100|500) km', m) for m in S['marcos']), S)
        S = await js(pg, """(()=>{ const w = _evoSemana(Date.now()); saveData(); const foto = (state.evoPlano||{})[w];
             const R1 = mtEvolucao().xp; const old = state.evoPlano; state.evoPlano = {}; Object.keys(old).forEach(k=>state.evoPlano[k] = 99); _evoCache = null; const R2 = mtEvolucao().xp; state.evoPlano = old; _evoCache = null;
             return { foto, R1, R2 }; })()""")
        conf('X7 tamanho do plano fica guardado por semana e é o que vale para o bônus daquela semana', S['foto'] is not None and S['R2'] <= S['R1'], S)
        S = await js(pg, """(()=>{ const a = mtEvolucao().xp; const H = state.modules.lift.history; const x = H.pop(); const b = mtEvolucao().xp; H.push(x); const c = mtEvolucao().xp; return { a, b, c }; })()""")
        conf('X8 apagar um treino tira só o XP dele; voltar o registro devolve o mesmo XP', S['b'] < S['a'] and S['c'] == S['a'], S)
        S = await js(pg, """(()=>{ const a = mtEvolucao().xp; const H = state.modules.lift.history; H.push(JSON.parse(JSON.stringify(H[H.length-1]))); const b = mtEvolucao().xp; H.pop(); return { a, b }; })()""")
        conf('X9 duplicar um registro não muda o XP', S['a'] == S['b'], S)
        S = await js(pg, """(()=>{ const a = mtEvolucao().xp; const copia = JSON.parse(JSON.stringify(state)); Object.assign(state, copia); _evoCache = null; return { a, b: mtEvolucao().xp }; })()""")
        conf('X10 importar/restaurar o mesmo histórico reconstrói o mesmo XP', S['a'] == S['b'], S)
        await pg.clock.set_system_time(await pg.evaluate("Date.now()") + 400*86400000)
        S = await js(pg, "mtEvolucao().xp")
        conf('X11 400 dias parado: XP não cai e não zera por mês ou ano', S >= x0, (S, x0))
        await ctx.close()

        # ======================= [Q] Conquistas =======================
        print('[Q] Conquistas com XP, condição, data e progresso')
        ctx, pg = await pagina(b)
        await js(pg, "state.trophies = ['first_workout']; state.trophyDates = { first_workout: Date.now() - 5*864e5 }; openTrophies(); 1", 600)
        S = await js(pg, """(()=>{ const t = [...document.querySelectorAll('#modal-inner .cq-tile')]; const ok = t.find(x=>x.classList.contains('st-ok')); const blq = t.find(x=>!x.classList.contains('st-ok') && !x.classList.contains('cq-oculta'));
             return { n:t.length, okXp: ok && (ok.querySelector('.cq-xp')||{}).textContent, blqXp: blq && (blq.querySelector('.cq-xp')||{}).textContent, blqClica: !!(blq && blq.getAttribute('onclick')), secretaSemXp: t.filter(x=>x.classList.contains('cq-oculta')).every(x=>!x.querySelector('.cq-xp')) }; })()""")
        conf('Q1 cada conquista mostra o XP (ganha: +XP; bloqueada: quanto vale)', S['okXp'] and S['okXp'].startswith('+') and S['blqXp'] and 'XP' in S['blqXp'], S)
        conf('Q2 conquista bloqueada agora abre (antes não fazia nada)', S['blqClica'], S)
        conf('Q3 conquista secreta não revela o XP', S['secretaSemXp'], S)
        S = await js(pg, "openTrophyDetail('lift_50'); document.getElementById('modal-inner').innerText", 500)
        conf('Q4 bloqueada: estado, condição, progresso, quanto falta e XP', all(k in S for k in ['Em curso','Como conseguir','Progresso','faltam','+40 XP']) and 'Conquistado em' not in S and 'Compartilhar' not in S, S[:300])
        S = await js(pg, "openTrophyDetail('first_workout'); document.getElementById('modal-inner').innerText", 500)
        conf('Q5 ganha: data, descrição e XP recebido', 'Conquistado em' in S and 'XP recebido' in S and '+40 XP' in S, S[:300])
        await js(pg, "closeModal(); goTab('profile'); pfVista('pf'); 1", 600)
        S = await js(pg, "!![...document.querySelectorAll('#scr-profile [onclick=\"openMedals()\"]')].some(e=>e.offsetParent)")
        conf('Q6 Perfil não tem mais atalho de conquistas (elas ficam em Desafios)', not S)
        S = await js(pg, "openEvolucao(); document.getElementById('modal-inner').innerText", 500)
        conf('Q7 Evolução não repete troféus/medalhas: aponta para Desafios › Conquistas', 'Desafios › Conquistas' in S and 'Troféus' not in S.split('Histórico')[0].split('Equilíbrio')[0], S[:200])
        await js(pg, "closeModal(); 1")
        conf('Q8 sem erros de página (conquistas)', not pg._err, pg._err)
        await ctx.close()

        # ======================= [C] Configurações, Perfil e Progresso =======================
        print('[C] Configurações, Perfil e Progresso')
        ctx, pg = await pagina(b)
        await js(pg, "goTab('profile'); 1", 800)
        S = await js(pg, """(()=>{ const v = id=>{ const e = document.getElementById(id); return !!(e && e.offsetParent); };
             return { gear: v('pf-bt-cfg'), com: v('pf-bt-com'), head: !!document.querySelector('#pf-vista .profile-head'), evo: v('evo-perfil'), social: v('pf-social'),
                      corpoNoPerfil: !!document.querySelector('#scr-profile #pf-body-card'), linhas: [...document.querySelectorAll('#pf-vista .list-row')].filter(e=>e.offsetParent).length,
                      alturaPerfil: document.getElementById('pf-vista').offsetHeight }; })()""")
        conf('C1 Perfil: foto/nome, comunidade, nível; engrenagem e comunidade no topo', S['gear'] and S['com'] and S['head'] and S['evo'] and S['social'], S)
        conf('C2 Perfil sem opções de configuração e sem peso (antes 2.200 px de tela)', S['linhas'] == 0 and not S['corpoNoPerfil'] and S['alturaPerfil'] < 900, S)
        await js(pg, "document.getElementById('pf-bt-cfg').click(); 1", 600)
        S = await js(pg, """(()=>{ const sec = [...document.querySelectorAll('#cfg-vista .cfg-sec')].map(s=>s.id.replace('cfg-s-','')).filter(k=>k !== 'adm');   /* RC 30.2: cada categoria abre a própria tela */
             const em = (sel, k)=>{ const e = document.querySelector(sel); return !!(e && e.closest('#cfg-l-' + k)); };
             return { vista: document.getElementById('scr-profile').dataset.vista, sec,
               conta: em('#pf-sair','conta') && em('#pf-pass-row','conta') && !!document.querySelector('#cfg-l-conta #pf-trial'),
               treino: em('#pf-pain-row','treino') && em('#pf-sentado-row','treino') && em('#pf-mod','treino') && em('#pf-plan-card','treino') && em('#scr-profile [onclick="toggleVacation()"]','treino'),
               aparencia: em('#theme-row','aparencia') && em('#inicio-row','aparencia') && em('#cfg-progresso-row','aparencia'),
               sons: em('[onclick="openSomFim()"]','sons') && em('#cfg-vibrar-row','sons') && em('#audio-row','sons'),
               assist: em('#cfg-persona-row','assistente'), priv: em('#cfg-social','privacidade'),
               dados: em('[onclick="arqRelatorio()"]','dados') && em('[onclick*="\\'backup\\'"]','dados') && !!document.querySelector('#cfg-l-dados [onclick*="delete-account"]'),
               ajuda: !!document.querySelector('#cfg-l-ajuda .pf-ajuda') && /MetaTreino/.test(document.getElementById('cfg-l-ajuda').innerText),
               indice: [...document.querySelectorAll('#cfg-menu .cfg-item')].filter(e=>e.offsetParent).length,
               fab: getComputedStyle(document.getElementById('ma-fab')).display }; })()""")
        conf('C3 engrenagem abre as Configurações com 8 categorias', S['vista'] == 'cfg' and len(S['sec']) == 8 and S['indice'] == 8, S)
        conf('C4 Conta: plano, dados, login, senha e sair', S['conta'], S)
        conf('C5 Treino e plano: módulo, plano, dor, férias, rotina', S['treino'], S)
        conf('C6 Aparência (tema, início, progresso) e Sons (cronômetro, vibração, vídeos)', S['aparencia'] and S['sons'], S)
        conf('C7 Meta Assistente, Privacidade, Seus dados (com excluir conta) e Ajuda', S['assist'] and S['priv'] and S['dados'] and S['ajuda'], S)
        conf('C8 balão do assistente some dentro das Configurações (não cobre as opções)', S['fab'] == 'none', S)
        S = await js(pg, """(()=>{ const ids = [...document.querySelectorAll('#scr-profile [id]')].map(e=>e.id); const d = ids.filter((x,i)=>ids.indexOf(x) !== i);
             const linhas = [...document.querySelectorAll('#cfg-vista .cfg-sec:not(#cfg-s-adm) .list-row, #cfg-vista .cfg-sec:not(#cfg-s-adm) .pf-toggle-row')].filter(e=>!e.closest('.pf-velho,.pf-fora,[hidden]:not(.cfg-sec)') && e.textContent.trim()).map(e=>e.textContent.replace(/\\s+/g,' ').trim());
             const rep = linhas.filter((x,i)=>linhas.indexOf(x) !== i); return { d, rep, n: linhas.length }; })()""")
        conf('C9 nenhuma opção repetida e nenhum id duplicado', not S['d'] and not S['rep'] and S['n'] >= 20, S)
        S = await js(pg, "document.getElementById('pf-pain-row').click(); !!document.getElementById('modal-back').classList.contains('on')", 500)
        await js(pg, "closeModal(); 1", 400)
        S2 = await js(pg, "document.getElementById('scr-profile').dataset.vista")
        conf('C10 opção abre a janela de sempre e, ao fechar, continua nas Configurações', S and S2 == 'cfg', (S, S2))
        await js(pg, "openSomFim(); 1", 400)
        await pg.evaluate("history.back()"); await pg.clock.run_for(600)
        S = await js(pg, "({ modal: document.getElementById('modal-back').classList.contains('on'), vista: document.getElementById('scr-profile').dataset.vista })")
        conf('C11 Voltar do Android fecha primeiro a janela e mantém as Configurações', not S['modal'] and S['vista'] == 'cfg', S)
        await pg.evaluate("history.back()"); await pg.clock.run_for(600)
        S = await js(pg, "({ vista: document.getElementById('scr-profile').dataset.vista, tab: state.ui.tab })")
        conf('C12 Voltar de novo: sai das Configurações para o Perfil', S['vista'] == 'pf' and S['tab'] == 'profile', S)
        await js(pg, "pfVista('cfg'); goTab('home'); goTab('profile'); 1", 600)
        S = await js(pg, "document.getElementById('scr-profile').dataset.vista")
        conf('C13 trocar de aba e voltar ao Perfil abre o Perfil (não a última vista)', S == 'pf', S)
        await js(pg, "goTab('perf'); 1", 1200)
        S = await js(pg, """(()=>{ const c = document.getElementById('pf-body-card'); const sec = document.getElementById('pf-corpo-sec');
             const metas = document.getElementById('mt-metas'); return { naPerf: !!(c && c.closest('#scr-perf')), visivel: !!(sec && sec.offsetParent), registrar: /Registrar peso hoje/.test(c.innerText), pesagens: !!document.getElementById('pf-corpo-pesagens'), meta: !!document.querySelector('#pf-corpo-sec #meta-peso'),
               metaRepetida: metas ? /Peso/.test([...metas.querySelectorAll('.md-l')].map(x=>x.innerText).join(' ')) : false, grafDup: (()=>{ const g = document.querySelector('#pf-corpo-sec #pf-weight-chart-slot'); return !!(g && g.offsetParent); })() }; })()""")
        conf('C14 Peso e corpo mora no Progresso (peso, registrar, pesagens, meta, fotos)', S['naPerf'] and S['visivel'] and S['registrar'] and S['pesagens'] and S['meta'], S)
        conf('C15 sem repetição no Progresso: meta de peso e gráfico de peso aparecem uma vez', not S['metaRepetida'] and not S['grafDup'], S)
        await js(pg, "openModal('add-weight'); document.getElementById('wt-val').value = '79.4'; saveWeight(); 1", 900)
        S = await js(pg, "({ tab: state.ui.tab, peso: (state.weights||[]).slice(-1)[0].weight, txt: document.getElementById('pf-body-card').innerText.includes('79,4') })")
        conf('C16 registrar peso no Progresso continua no Progresso e atualiza o cartão', S['tab'] == 'perf' and S['peso'] == 79.4 and S['txt'], S)
        S = await js(pg, "({ h: getComputedStyle(document.getElementById('home-personalizar')||document.body).display, p: getComputedStyle(document.getElementById('perf-personalizar')||document.body).display })")
        conf('C17 "Personalizar início/progresso" só nas Configurações (rodapés escondidos)', (S['h'] == 'none' or S['h'] == 'block') and S['p'] == 'none', S)
        await js(pg, "goTab('sessions'); 1", 600)
        S = await js(pg, "getComputedStyle(document.getElementById('ma-fab')).display")
        conf('C18 balão do assistente continua escondido durante o treino (aba Treinos)', S == 'none', S)
        await js(pg, "goTab('home'); 1", 600)
        S = await js(pg, "(()=>{ const f = document.getElementById('ma-fab'); const r = f.getBoundingClientRect(); const t = document.getElementById('tabbar').getBoundingClientRect(); return { vis: getComputedStyle(f).display !== 'none', acimaDaBarra: r.bottom <= t.top + 2, direita: innerWidth - r.right }; })()")
        conf('C19 balão nas telas principais, acima da barra de abas, no canto direito', S['vis'] and S['acimaDaBarra'] and S['direita'] < 40, S)
        conf('C20 sem erros de página (Configurações/Perfil/Progresso)', not pg._err, pg._err)
        await ctx.close()

        # ======================= [S] Comunidade (vários usuários) =======================
        print('[S] Comunidade — vários usuários, regras simuladas')
        ctx, pg = await pagina(b)
        await pg.evaluate("['bia','caio'].forEach(n=>__mockSet('usuariosAutorizados/' + n + '@example.com', { plano:'premium', active:true })); 1")
        await como(pg, 'A'); r = await aguarda(pg, "socCriarPerfil('ana_a', 'Ana', true)")
        conf('S1 A cria perfil (privado por padrão)', r['e'] is None and (r['r'] or {}).get('privado') is True, r)
        await como(pg, 'B'); r = await aguarda(pg, "socCriarPerfil('bia_b', 'Bia', false)")
        conf('S2 B cria perfil público', r['e'] is None, r)
        await como(pg, 'C'); r = await aguarda(pg, "socCriarPerfil('ana_a', 'Caio', true)")
        conf('S3 @ já usado é recusado', r['e'] == 'usuario-em-uso', r)
        r = await aguarda(pg, "socCriarPerfil('caio_c', 'Caio', true)"); conf('S3b C cria com outro @', r['e'] is None, r)
        await como(pg, 'U'); r = await aguarda(pg, "socBuscar('ana_a')")
        r2 = await aguarda(pg, "socCriarPerfil('intruso', 'X', false)")
        conf('S4 conta logada com e-mail NÃO verificado não lê nem cria nada (RC 30.1: plano Gratuito usa; ver rc30 B12)', 'permission' in str(r['e']) and 'permission' in str(r2['e']), (r, r2))
        await como(pg, 'B'); r = await aguarda(pg, "socBuscar('ana_a')")   # RC 30: busca pelo @ exato
        conf('S5 busca pelo @ encontra (só nome, @, nível e privado)', r['e'] is None and len(r['r']) == 1 and set(r['r'][0].keys()) <= {'uid','nome','usuario','usuarioMin','privado','nivel','titulo','criadoEm','atualizadoEm'}, r)
        r = await aguarda(pg, "socSeguir('aluno1')"); conf('S6 B segue A (privado) → pedido pendente', r['r'] == 'pendente', r)
        await como(pg, 'A'); n0 = await pg.evaluate("state.modules.lift.history.length")
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-1)[0], 'Treino bom')")
        post = r['r'] or {}
        conf('S7 A compartilha uma atividade (pendente não entra como leitor)', r['e'] is None and post.get('leitores') == [] and post.get('publico') is False, r)
        bad = [k for k in json.dumps(post, ensure_ascii=False).lower().split('"') if k in ('peso','carga','rpe','weight','email','metapeso','feel','kg')]
        conf('S8 publicação leva só o resumo (sem peso, carga, esforço, e-mail)', not bad and set((post.get('resumo') or {}).keys()) <= {'min','series','exercicios','nomes','km','ritmo','vel'}, bad)
        await como(pg, 'B'); r = await aguarda(pg, "socVerPerfil('aluno1').then(R=>({ rel:R.rel, n:R.posts.length }))")
        r2 = await aguarda(pg, "db.collection('posts').limit(50).get().then(s=>s.size)")
        r3 = await aguarda(pg, "db.collection('posts').where('autor','==','aluno1').limit(50).get().then(s=>s.size)")
        conf('S9 pendente não vê as publicações; consulta direta à nuvem é negada', r['r'] == {'rel':'pendente','n':0} and 'permission' in str(r2['e']) and 'permission' in str(r3['e']), (r, r2, r3))
        r = await aguarda(pg, "db.collection('usuarios').doc('aluno1').collection('x').limit(1).get().then(()=>'x')")
        r4 = await aguarda(pg, "db.collection('perfis').doc('aluno1').collection('seguidores').limit(5).get().then(s=>s.size)")
        conf('S10 B não lista os seguidores de A', 'permission' in str(r4['e']), r4)
        await como(pg, 'A'); r = await aguarda(pg, "socListas(true).then(L=>L.pend.map(x=>x.fid))")
        conf('S11 A vê o pedido de B', r['r'] == ['bia'], r)
        r = await aguarda(pg, "socAceitar('bia').then(()=>socListas(true)).then(L=>L.seguidores.map(x=>x.fid))")
        conf('S12 A aprova → B vira seguidor', r['r'] == ['bia'], r)
        await como(pg, 'B'); r = await aguarda(pg, "socFeed().then(F=>F.map(p=>p.autor))")
        conf('S13 depois de aprovado, a publicação de A aparece no feed de B', r['r'] and 'aluno1' in r['r'], r)
        pid = post.get('id')
        r = await aguarda(pg, f"socCurtir('{pid}', true).then(()=>socCurtir('{pid}', true)).then(()=>db.collection('posts').doc('{pid}').get()).then(d=>d.data().curtidas)")
        conf('S14 curtir duas vezes conta uma', r['r'] == ['bia'], r)
        r = await aguarda(pg, f"db.collection('posts').doc('{pid}').update({{ curtidas:['bia','caio'] }}).then(()=>'ok')")
        r2 = await aguarda(pg, f"db.collection('posts').doc('{pid}').update({{ titulo:'Alterado' }}).then(()=>'ok')")
        r3 = await aguarda(pg, f"db.collection('posts').doc('{pid}').delete().then(()=>'ok')")
        conf('S15 B não forja curtida de outro, não altera nem apaga a publicação de A', 'permission' in str(r['e']) and 'permission' in str(r2['e']) and 'permission' in str(r3['e']), (r, r2, r3))
        r = await aguarda(pg, f"socComentar('{pid}', 'Boa!').then(c=>c.texto)")
        await pg.clock.run_for(6000)
        r2 = await aguarda(pg, f"socComentar('{pid}', 'x'.repeat(400)).then(c=>c.texto.length)")
        await pg.clock.run_for(6000)
        r3 = await aguarda(pg, f"db.collection('posts').doc('{pid}').collection('comentarios').doc('forjado').set({{ autor:'bia', nome:'Bia', usuario:'bia_b', texto:'x'.repeat(301), em:Date.now() }}).then(()=>'ok')")
        r4 = await aguarda(pg, f"socComentar('{pid}', 'de novo').then(()=>'ok')")
        conf('S16 B comenta; texto acima de 300 é cortado pelo app e recusado pelas regras', r['r'] == 'Boa!' and r2['r'] == 300 and 'permission' in str(r3['e']), (r, r2, r3))
        r5 = await aguarda(pg, f"socComentar('{pid}', 'rapido').then(()=>socComentar('{pid}', 'rapido2')).then(()=>'ok')")
        conf('S17 comentários em sequência rápida são segurados pelo app', r5['e'] == 'devagar', r5)
        await como(pg, 'C'); r = await aguarda(pg, f"socComentarios('{pid}').then(L=>L.length)")
        r2 = await aguarda(pg, f"socComentar('{pid}', 'oi').then(()=>'ok')")
        r3 = await aguarda(pg, f"db.collection('posts').doc('{pid}').get().then(d=>d.exists)")
        conf('S18 quem não segue (C) não lê, não comenta e não abre a publicação privada', 'permission' in str(r['e']) and 'permission' in str(r2['e']) and 'permission' in str(r3['e']), (r, r2, r3))
        r = await aguarda(pg, "socSeguir('aluno1')"); conf('S19 C pede para seguir A', r['r'] == 'pendente', r)
        await como(pg, 'A'); r = await aguarda(pg, "socRemoverSeguidor('caio').then(()=>socListas(true)).then(L=>L.pend.length)")
        conf('S20 A recusa o pedido de C', r['r'] == 0, r)
        r = await aguarda(pg, "socBloquear('caio').then(()=>socListas(true)).then(L=>L.bloqueados.map(b=>b.bid))")
        conf('S21 A bloqueia C', r['r'] == ['caio'], r)
        await como(pg, 'C'); r = await aguarda(pg, "socVerPerfil('aluno1').then(R=>!!R.indisponivel)")
        r2 = await aguarda(pg, "db.collection('perfis').doc('aluno1').collection('seguidores').doc('caio').set({ fid:'caio', status:'pendente', em:Date.now(), nome:'Caio', usuario:'caio_c' }).then(()=>'ok')")
        conf('S22 bloqueado não abre o perfil e não consegue pedir para seguir', r['r'] is True and 'permission' in str(r2['e']), (r, r2))
        r = await aguarda(pg, "db.collection('perfis').doc('aluno1').collection('seguidores').doc('caio').set({ fid:'caio', status:'aceito', em:Date.now(), nome:'Caio', usuario:'caio_c' }).then(()=>'ok')")
        conf('S23 ninguém se aprova sozinho num perfil privado', 'permission' in str(r['e']), r)
        # perfil público: segue direto e entra nas publicações recentes
        await como(pg, 'B'); r = await aguarda(pg, "socCompartilhar({ _t:'corrida', at:Date.now()-3600e3, duration:30, distance:5 }, '').then(p=>p.publico)")
        conf('S24 B (público) compartilha: publicação pública', r['r'] is True, r)
        await como(pg, 'C'); r = await aguarda(pg, "socSeguir('bia')"); r2 = await aguarda(pg, "socFeed().then(F=>F.filter(p=>p.autor==='bia').length)")
        conf('S25 seguir perfil público é direto e as publicações recentes entram no feed', r['r'] == 'aceito' and r2['r'] == 1, (r, r2))
        r = await aguarda(pg, "socDeixarDeSeguir('bia').then(()=>socFeed()).then(F=>F.filter(p=>p.autor==='bia').length)")
        conf('S26 deixar de seguir tira as publicações do feed', r['r'] == 0, r)
        await como(pg, 'B'); r = await aguarda(pg, "socDeixarDeSeguir('aluno1').then(()=>socFeed()).then(F=>F.filter(p=>p.autor==='aluno1').length)")
        conf('S27 B deixa de seguir A: a publicação de A some do feed de B', r['r'] == 0, r)
        await como(pg, 'A'); r = await aguarda(pg, f"socApagarPost('{pid}').then(()=>db.collection('posts').doc('{pid}').get()).then(d=>d.exists)")
        n1 = await pg.evaluate("state.modules.lift.history.length")
        rc = await pg.evaluate(f"Object.keys(__mockFS).filter(k=>k.startsWith('posts/{pid}/')).length")
        conf('S28 apagar a publicação apaga os comentários e NÃO apaga o treino', (r['r'] is False or 'permission' in str(r['e'])) and rc == 0 and n0 == n1, (r, rc, n0, n1))
        await pg.clock.run_for(61000)   # RC 30: 1 publicação por minuto (limite do servidor)
        r = await aguarda(pg, "socDefinirPrivado(false).then(()=>socCompartilhar(mtHist().slice(-1)[0], '')).then(p=>p.publico)")
        r2 = await aguarda(pg, "socDefinirPrivado(true).then(()=>db.collection('posts').where('autor','==','aluno1').limit(20).get()).then(s=>s.docs.every(d=>d.data().publico===false))")
        conf('S29 trocar público ↔ privado atualiza as publicações que já existem', r['r'] is True and r2['r'] is True, (r, r2))
        # interface
        await js(pg, "socAbrir('feed'); 1", 1500)
        S = await js(pg, """(()=>{ const c = document.getElementById('com-vista'); return { vis: !!(c && c.offsetParent), posts: c.querySelectorAll('.soc-post').length, comp: /Compartilhar uma atividade/.test(c.innerText), tabs: c.querySelectorAll('.soc-tabs button').length, over: document.documentElement.scrollWidth - innerWidth, fab: getComputedStyle(document.getElementById('ma-fab')).display }; })()""")
        conf('S30 tela Comunidade: feed, compartilhar, abas, sem rolagem lateral, sem balão por cima', S['vis'] and S['posts'] >= 1 and S['comp'] and S['tabs'] == 3 and S['over'] <= 0 and S['fab'] == 'none', S)
        await js(pg, "socUiEscolherAtividade(); 1", 500)
        S = await js(pg, "({ ops: document.querySelectorAll('#modal-inner .soc-op').length, aviso: /nada de carga, peso ou esforço/.test(document.getElementById('modal-inner').innerText) })")
        conf('S31 compartilhar: escolhe a atividade e mostra o que vai (e o que não vai)', S['ops'] >= 3 and S['aviso'], S)
        await js(pg, "closeModal(); goTab('profile'); pfVista('pf'); 1", 1500)
        S = await js(pg, "document.getElementById('pf-social').innerText")
        conf('S32 Perfil mostra publicações · seguidores · seguindo e o @', 'publica' in S and 'seguidor' in S and 'seguindo' in S and '@ana_a' in S, S)
        await como(pg, 'B'); r = await aguarda(pg, "socApagarTudo().then(()=>[db.collection('perfis').doc('bia').get(), db.collection('nomesUsuario').doc('bia_b').get()]).then(a=>Promise.all(a)).then(a=>a.map(d=>d.exists))")
        rb = await pg.evaluate("Object.keys(__mockFS).filter(k=>/^posts\\//.test(k) && (__mockFS[k]||{}).autor === 'bia').length")
        conf('S33 apagar o perfil da comunidade apaga perfil, @ e publicações', r['r'] == [False, False] and rb == 0, (r, rb))
        await como(pg, 'A')
        await js(pg, "goTab('profile'); pfVista('pf'); 1", 1500)   # deixa o Perfil terminar as consultas dele
        await js(pg, "window.__nListas = 0; window.__oListas = socListas; window.socListas = function(){ window.__nListas++; return window.__oListas.apply(this, arguments); }; 1", 300)
        await js(pg, "MTC.cacheEm = 0; goTab('perf'); 1", 1200); await js(pg, "goTab('perf'); goTab('home'); goTab('perf'); 1", 1200)
        S = await js(pg, "window.__nListas")
        await js(pg, "window.socListas = window.__oListas; 1")
        conf('S34 fora do Perfil a comunidade não é consultada (sem leituras extras no Firebase)', S == 0, S)
        conf('S35 sem erros de página (comunidade)', not pg._err, pg._err)
        await ctx.close()

        # ======================= [L] larguras =======================
        print('[L] Larguras 360 / 375 / 390')
        for w in (360, 375, 390):
            ctx, pg = await pagina(b, largura=w)
            res = {}
            for nome, code in [('perfil', "goTab('profile'); pfVista('pf'); 1"), ('config', "pfVista('cfg'); 1"), ('comunidade', "socAbrir('feed'); 1"), ('progresso', "goTab('perf'); 1"), ('desafios', "goTab('challenges'); 1")]:
                await js(pg, code, 1500)
                res[nome] = await pg.evaluate("""(()=>{ const over = document.documentElement.scrollWidth - innerWidth;
                  const cortado = [...document.querySelectorAll('.screen.active .cfg-indice button, .screen.active .pf-num, .screen.active .soc-tabs button, .screen.active .pf-circ')].filter(e=>e.offsetParent && e.scrollWidth > e.clientWidth + 2).length;
                  return { over, cortado }; })()""")
            conf(f'L{w} sem rolagem lateral nem texto cortado ({w} px)', all(v['over'] <= 0 and v['cortado'] == 0 for v in res.values()), res)
            await pg.screenshot(path=f'/home/claude/out/rc292-{w}.png')
            await ctx.close()
        await b.close()
    print(f'\nRC 29.2: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
