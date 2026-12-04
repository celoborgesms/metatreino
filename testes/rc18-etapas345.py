#!/usr/bin/env python3
# 2027 RC 18 — Etapas 3, 4 e 5. Uso: python3 testes/rc18-etapas345.py [URL] [pasta-das-fotos]
#  3: abertura (montanha + bandeira M), carregamento por etapas (plano, PDF, prazo), modalidade do dia,
#     aniversário, frase do dia mais alta
#  4: sono de dias anteriores, personalidades, integração do assistente, avisos pelo assistente, frases
#  5: carga por halter (tela, card, volume intacto), conquistas secretas de hábito
import asyncio, sys, os, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
FOTOS = sys.argv[2] if len(sys.argv) > 2 else None
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
IGNORA = ('ERR_TUNNEL', 'Failed to load resource')
CENA_JS = r"""(()=>{ const ov = document.getElementById('building-ov');
  return { fase: (ov.querySelector('.ld-fase')||{}).textContent || '',
    monta: ov.querySelector('.ld-lift') ? 'lift' : ov.querySelector('.ld-run') ? 'run' : null,
    montanha: !!ov.querySelector('.ab-mont, .et-band, .ab-mastro'),
    linhas: [...ov.querySelectorAll('.ld-row')].map(r=>r.textContent.replace(/\s+/g,' ').trim()),
    on: ov.querySelectorAll('.ld-row.on, .ld-grupos .on, .ld-dia.on, .ld-km .on').length,
    dias: [...ov.querySelectorAll('.ld-dia.tem')].map(d=>+d.dataset.d) }; })()"""
MF_JS = r"""(()=>{ const ov = document.getElementById('mt-monta-ov'); const base = document.getElementById('building-ov');
  if(!ov) return { ov:false };
  return { ov:true, baseOculta: !!(base && base.classList.contains('mf-base')), tag: (ov.querySelector('.mf-tag')||{}).textContent,
    montanha: !!ov.querySelector('.ab-mont, .et-band, .ab-mastro, .ld-corpo, .ld'), blocos: ov.querySelectorAll('.mf-fase').length,
    fase: (ov.querySelector('.mf-fase')||{}).textContent || '', d: (ov.querySelector('.mf-forma')||{getAttribute(){return ''}}).getAttribute('d') || '',
    pontos: ov.querySelectorAll('.mf-pontos i').length, pronto: ov.classList.contains('mf-pronto'), texto: ov.innerText, resumo: (ov.querySelector('.mf-fim-r')||{}).textContent || '' }; })()"""
def sem_erros(err): return not [e for e in err if not any(i in e for i in IGNORA)]
async def pagina(ctx, uid, tempo, op='{semanas:2}', semente=True, init=''):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=tempo); await pg.add_init_script(USER % (uid, uid) + init)
    await pg.goto(URL); await pg.clock.run_for(3500)
    if semente: await pg.evaluate(f"mtSemente({op})"); await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; window.mtTem=()=>true; window.mtPremium=()=>true")
    return pg, err

async def etapa3(b):
    print('3.1 Abertura')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    # RC 19: com o tema Natal/Ano Novo a abertura ganha a cena da temporada e segura ~1 s a mais (rc19-sazonais.py);
    # aqui se mede a abertura normal: aparelho no tema Brasa, que recusou o tema da temporada neste ciclo
    await pg.add_init_script(USER % ('ab1','ab1') + "localStorage.setItem('metatreino_theme','zepp'); (()=>{ const d = new Date(), c = d.getMonth() >= 10 ? d.getFullYear() : d.getFullYear() - 1; localStorage.setItem('mt_saz_tema', JSON.stringify({ c, recusa:true, aplicado:{}, aviso:{} })); })();"); await pg.goto(URL, wait_until='commit'); await pg.wait_for_selector('#mt-abertura', state='attached', timeout=8000); await pg.wait_for_timeout(250)   # tempos contados a partir do surgimento da abertura
    r = await pg.evaluate("({ on: !!document.getElementById('mt-abertura'), m: !!document.querySelector('#mt-abertura .ab-m'), band: !!document.querySelector('#mt-abertura .ab-band') })")
    confere('abertura aparece com a montanha, a bandeira e o M', r['on'] and r['m'] and r['band'], r)
    await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(()=>{ const o = document.getElementById('mt-abertura'); return { existe: !!o, saindo: !!(o && o.classList.contains('ab-sai')), dec: o ? performance.now() - +o.dataset.ini : 0 }; })()")
    confere('animação não é cortada: inteira enquanto não passa de 2,5 s', r['existe'] and (not r['saindo'] or r['dec'] >= 2500), r)
    await pg.evaluate("document.getElementById('mt-abertura') && document.getElementById('mt-abertura').dispatchEvent(new PointerEvent('pointerdown'))"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("(()=>{ const o = document.getElementById('mt-abertura'); return { ok: !!o && !o.classList.contains('ab-sai'), dec: o ? performance.now() - +o.dataset.ini : 9999 }; })()")
    confere('toque durante a animação não interrompe', r['ok'] or r['dec'] >= 2500, r)
    await pg.wait_for_timeout(1700)
    confere('app pronto: sai com transição logo depois da animação (sem espera extra, ~3,2 s no total)', await pg.evaluate("!document.getElementById('mt-abertura')"))
    await pg.evaluate("mtSemente({semanas:2})"); await pg.wait_for_timeout(800)
    for aba in ['sessions','perf','home']: await pg.evaluate(f"goTab('{aba}')"); await pg.wait_for_timeout(150)
    confere('trocar de aba não repete a abertura', await pg.evaluate("!document.getElementById('mt-abertura')"))
    await pg.reload(); await pg.wait_for_timeout(250)
    confere('recarregar na mesma sessão não repete', await pg.evaluate("!document.getElementById('mt-abertura')"))
    await ctx.close()
    # carregamento real ainda em curso: a cena final fica até o app ficar pronto (simulado: __mtOk só quando o teste mandar)
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR')
    pg = await ctx.new_page(); await pg.add_init_script(USER % ('ab4','ab4') + "Object.defineProperty(window, '__mtOk', { get(){ return window.__testePronto || false; }, set(v){}, configurable:true });"); await pg.goto(URL)
    await pg.wait_for_timeout(3600)
    r = await pg.evaluate("(()=>{ const o = document.getElementById('mt-abertura'); return { existe: !!o, espera: !!(o && o.classList.contains('ab-espera')) }; })()")
    confere('app ainda carregando: a cena final fica até o carregamento real terminar', r['existe'] and r['espera'], r)
    await pg.evaluate("window.__testePronto = true"); await pg.wait_for_timeout(1000)
    confere('carregou: sai em seguida', await pg.evaluate("!document.getElementById('mt-abertura')"))
    await ctx.close()
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR')
    pg = await ctx.new_page(); await pg.add_init_script(USER % ('ab5','ab5') + "Object.defineProperty(window, '__mtOk', { get(){ return false; }, set(v){}, configurable:true });"); await pg.goto(URL)
    await pg.wait_for_timeout(10800)
    confere('carregamento que não termina: a abertura sai sozinha no limite (9 s), sem ficar presa', await pg.evaluate("!document.getElementById('mt-abertura')"))
    await ctx.close()
    for nome, init, extra in [('reduzir movimento', '', {'reduced_motion':'reduce'}), ('descanso em andamento', "localStorage.setItem('mt_descanso', JSON.stringify({fim: Date.now()+60000, total:90}));", {})]:
        ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', **extra)
        pg = await ctx.new_page(); await pg.add_init_script(USER % ('ab2','ab2') + init); await pg.goto(URL); await pg.wait_for_timeout(250)
        confere(f'sem abertura com {nome}', await pg.evaluate("!document.getElementById('mt-abertura')"))
        await ctx.close()
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'ab3', '2026-12-03T15:00:00-03:00')
    r = await pg.evaluate("({ cena: /c-bandm/.test(cenaInicio().svg), tela: /c-bandm/.test((document.getElementById('app-deco')||document.body).innerHTML) })")
    confere('bandeira do Início com o mesmo M', r['cena'], r)
    print('3.2 Montagem do plano — "Metamorfose" (musculação × corrida)')
    for m in ['lift', 'run']:
        nome = 'musculação' if m == 'lift' else 'corrida'
        antes = await pg.evaluate(f"JSON.stringify(state.modules.{m}.plan)")
        n = await pg.evaluate(f"_mtEtapasVisiveis(buildingSteps('{m}', state.modules.{m}.setup)).length")
        await pg.evaluate(f"window.__fim = 0; runBuildingScreen('{m}', buildingSteps('{m}', state.modules.{m}.setup), ()=>{{ window.__fim++; }})")
        L = []
        for i in range(int(round((n - 1) * 1.7 / 0.85))):
            await pg.clock.run_for(850); L.append(await pg.evaluate(MF_JS))
        confere(f'{nome}: tela própria por cima, tela base invisível (mas rodando)', all(x['ov'] for x in L) and L[0]['baseOculta'] and L[0]['tag'] == ('Plano de corrida' if m == 'run' else 'Plano de musculação'), L[0])
        confere(f'{nome}: sem montanha, bandeira, boneco ou cenário', not any(x['montanha'] for x in L), L[0])
        confere(f'{nome}: uma etapa por vez (um título, um texto real), sem lista empilhada', all(x['blocos'] == 1 for x in L), L[:2])
        fases = [x['fase'] for x in L if x['fase']]
        confere(f'{nome}: o título muda conforme as etapas reais ({n})', len(set(fases)) >= min(n, 4), sorted(set(fases)))
        formas = [x['d'][:60] for x in L if x['d']]
        confere(f'{nome}: o traço se transforma (formas diferentes ao longo das etapas)', len(set(formas)) >= min(n, 4), len(set(formas)))
        confere(f'{nome}: indicador = etapas reais, sem porcentagem', L[0]['pontos'] == n and not any('%' in x['texto'] for x in L), [L[0]['pontos'], n])
        await pg.clock.run_for(1500)
        r = await pg.evaluate(MF_JS)
        confere(f'{nome}: final — vira o M e a assinatura METATREINO com o resumo real', r['pronto'] and 'METATREINO' in r['texto'] and ('treinos' in r['resumo'] if m == 'lift' else 'sessões' in r['resumo']), r['resumo'])
        confere(f'{nome}: o fim ainda não foi entregue enquanto a assinatura aparece', await pg.evaluate("window.__fim") == 0)
        await pg.clock.run_for(3200)
        r = await pg.evaluate(f"({{ fim: window.__fim, ov: !!document.getElementById('mt-monta-ov'), base: !!document.querySelector('#building-ov.on'), plano: JSON.stringify(state.modules.{m}.plan) }})")
        confere(f'{nome}: termina, entrega o fim uma única vez, some e não mexe no plano', r['fim'] == 1 and not r['ov'] and not r['base'] and r['plano'] == antes, {k: r[k] for k in ('fim','ov','base')})
        if FOTOS: await pg.screenshot(path=os.path.join(FOTOS, f'mf-fim-{m}.png'))
    # duas montagens seguidas
    await pg.evaluate("window.__fim = 0; runBuildingScreen('lift', buildingSteps('lift', state.modules.lift.setup), ()=>{ window.__fim++; })"); await pg.clock.run_for(14000)
    await pg.evaluate("runBuildingScreen('run', buildingSteps('run', state.modules.run.setup), ()=>{ window.__fim++; })"); await pg.clock.run_for(4000)
    confere('duas montagens seguidas: a segunda continua na tela', await pg.evaluate("!!document.querySelector('#mt-monta-ov.mf-run')"))
    await pg.clock.run_for(9000)
    confere('e termina normalmente (2 fins, nada aberto)', await pg.evaluate("window.__fim") == 2 and await pg.evaluate("!document.getElementById('mt-monta-ov') && !document.querySelector('#building-ov.on')"))
    # limite de segurança: mesmo que a tela base não termine, o fim é entregue (nunca carregamento infinito)
    await pg.evaluate("window.__fim = 0; window.__baseOrig = window.runBuildingScreen; runBuildingScreen('run', [{emo:'🎯', txt:'Meta'}, {emo:'✅', txt:'pronto'}], ()=>{ window.__fim++; })"); await pg.clock.run_for(26000)
    confere('limite de segurança: fim entregue e tela fechada mesmo em caso extremo', await pg.evaluate("window.__fim") == 1 and await pg.evaluate("!document.getElementById('mt-monta-ov')"))
    await pg.evaluate("window.__E = mtEtapasAbrir('Teste', { total:2, primeiro:'Etapa um' })"); await pg.clock.run_for(400)
    await pg.evaluate("__E.passo('Etapa dois')"); await pg.clock.run_for(400)
    t = await pg.evaluate("document.querySelector('#mt-etapas-ov .et-tx').textContent")
    await pg.evaluate("__E.fim('Pronto')"); await pg.clock.run_for(1200)
    confere('etapas genéricas: troca o texto e fecha no fim', t == 'Etapa dois' and await pg.evaluate("!document.getElementById('mt-etapas-ov')"), t)
    await pg.evaluate("window.__E = mtEtapasAbrir('Teste do prazo', { primeiro:'Esperando' })"); await pg.clock.run_for(41000)
    r = await pg.evaluate("({ erro: !!document.querySelector('#mt-etapas-ov.et-erro'), bt: !!document.querySelector('#mt-etapas-ov .et-acoes:not([hidden]) button') })")
    confere('nunca infinito: depois do prazo, mensagem e botão Fechar', r['erro'] and r['bt'], r)
    await pg.evaluate("document.querySelector('#mt-etapas-ov .et-acoes button').click()"); await pg.clock.run_for(600)
    confere('sem erros de página (etapas)', sem_erros(err), err)
    await ctx.close()

    print('3.3 Modalidade do dia na abertura (plano: musculação seg/qua/sex, corrida ter/qui)')
    casos = [('2026-12-01T07:00:00-03:00', 'run', 'terça: só corrida'), ('2026-12-02T07:00:00-03:00', 'lift', 'quarta: só musculação'), ('2026-12-06T07:00:00-03:00', None, 'domingo: nenhuma (fica a escolha do aluno)')]
    for quando, esperado, nome in casos:
        ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
        pg, err = await pagina(ctx, 'md' + quando[8:10], quando, op="{semanas:2, diasLift:[1,3,5], diasRun:[2,4]}")
        await pg.evaluate("state.active = 'run'; state.prefs = state.prefs || {}; state.prefs.modManual = 'run'; localStorage.removeItem('mt_mod_sugerida'); saveData()")
        await pg.evaluate("state.active = '" + ('lift' if esperado == 'run' else 'run') + "'; saveData()")
        await pg.reload(); await pg.clock.run_for(4000)
        a = await pg.evaluate("state.active")
        confere(f'{nome} → {esperado or "preferência (corrida)"}', a == (esperado or 'run'), a)
        await ctx.close()
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'mdduo', '2026-12-01T07:00:00-03:00', op="{semanas:2, diasLift:[2,4], diasRun:[2,4]}")
    await pg.evaluate("state.active = 'run'; localStorage.removeItem('mt_mod_sugerida'); saveData()"); await pg.reload(); await pg.clock.run_for(4000)
    confere('musculação e corrida no mesmo dia → musculação primeiro', await pg.evaluate("state.active") == 'lift')
    await pg.evaluate("switchModule('run')"); await pg.clock.run_for(500)
    await pg.evaluate("localStorage.removeItem('mt_mod_sugerida')"); await pg.reload(); await pg.clock.run_for(4000)
    confere('troca manual no dia é respeitada (não é sobrescrita)', await pg.evaluate("state.active") == 'run')
    await pg.evaluate("goTab('profile')"); await pg.clock.run_for(500)
    confere('opção "Abrir na modalidade do dia" no Perfil', await pg.evaluate("!!document.getElementById('pf-modauto-row')"))
    await pg.evaluate("mtModAutoLigar(false); state.active='run'; state.prefs.modManualEm = null; localStorage.removeItem('mt_mod_sugerida'); saveData()"); await pg.reload(); await pg.clock.run_for(4000)
    confere('desligada: abre na última escolha', await pg.evaluate("state.active") == 'run')
    await ctx.close()

    print('3.4 Aniversário e 3.5 frase do dia')
    ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'bd1', '2026-12-03T09:00:00-03:00')
    await pg.evaluate("state.user.profile.birth = '1996-12-03'; state.user.profile.nickname = 'Marina Souza'; saveData(); goTab('profile'); goTab('home')"); await pg.clock.run_for(800)
    r = await pg.evaluate("(()=>{ const c = document.getElementById('card-birthday'); if(!c) return null; const r = c.getBoundingClientRect(); return { vis: !c.classList.contains('hidden'), bd2: c.classList.contains('bd2-card'), nome: (c.querySelector('.bd2-tx b span')||{}).textContent, h: Math.round(r.height), emoji: /[\\u{1F300}-\\u{1FAFF}]/u.test(c.textContent) }; })()")
    confere('aniversário: cartão novo, nome em destaque, compacto e sem emoji', r and r['vis'] and r['bd2'] and r['nome'] == 'Marina' and r['h'] <= 110 and not r['emoji'], r)
    if FOTOS:
        await pg.evaluate("document.getElementById('card-birthday').scrollIntoView({block:'center'})"); await pg.clock.run_for(300); await pg.screenshot(path=os.path.join(FOTOS, 'e3-aniversario.png'))
    r = await pg.evaluate("(()=>{ const q = document.querySelector('#scr-home .wrap > .quote'); const t = document.getElementById('today-slot'); return { ordem: getComputedStyle(q).order, acimaDoTreino: q.getBoundingClientRect().top < (t ? t.getBoundingClientRect().top : 1e9), txt: q.textContent }; })()")
    confere('frase do dia mais alta por padrão (acima do treino de hoje)', r['ordem'] == '10' and r['acimaDoTreino'], r)
    await pg.evaluate("state.inicioOrdem = ['sugestao','calistenia','evento','atividade','semana','indicadores','desafio','plano','treinos','frase','acesso']; saveData(); aplicaInicio()"); await pg.clock.run_for(300)
    confere('quem já organizou o Início mantém a própria ordem', await pg.evaluate("getComputedStyle(document.querySelector('#scr-home .wrap > .quote')).order") == '60')
    confere('sem erros de página (aniversário/frase)', sem_erros(err), err)
    await ctx.close()

async def pdf(b):
    print('3.2b Relatório em PDF por etapas (relógio real)')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.add_init_script(USER % ('pdf1','pdf1')); await pg.goto(URL); await pg.wait_for_timeout(2500)
    await pg.evaluate("mtSemente({semanas:2})"); await pg.wait_for_timeout(1200); await pg.evaluate("try{closeModal()}catch(e){}")
    await pg.evaluate("window.__carregaOrig = window._carregaJsPDF; window._carregaJsPDF = ()=>Promise.reject(new Error('não carregou o gerador de PDF')); 1")
    await pg.evaluate("arqRelatorio()"); await pg.wait_for_timeout(300)
    await pg.evaluate("void arqGerarPDF().catch(()=>{})"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("({ erro: !!document.querySelector('#mt-etapas-ov.et-erro'), txt: (document.querySelector('#mt-etapas-ov .et-tx')||{}).textContent })")
    confere('PDF com erro (gerador não carregou): a tela de etapas mostra o erro e deixa fechar', r['erro'] and 'PDF' in (r['txt'] or ''), r)
    await pg.evaluate("document.querySelector('#mt-etapas-ov .et-acoes button').click(); window._carregaJsPDF = window.__carregaOrig; 1"); await pg.wait_for_timeout(500)
    tem_jspdf = await pg.evaluate("fetch('./jspdf.umd.min.js', {method:'HEAD'}).then(r=>r.ok).catch(()=>false)")
    if tem_jspdf:
        await pg.evaluate("window.__pdfOk = 0; const f = window._pdfMostrar; window._pdfMostrar = function(){ window.__pdfOk++; try{ return f.apply(this, arguments); }catch(e){} }; arqRelatorio()"); await pg.wait_for_timeout(300)
        await pg.evaluate("void arqGerarPDF().catch(()=>{})"); await pg.wait_for_timeout(9000)
        r = await pg.evaluate("({ ok: window.__pdfOk, aberto: !!document.getElementById('mt-etapas-ov'), erro: !!document.querySelector('#mt-etapas-ov.et-erro') })")
        confere('PDF gerado: etapas reais, "Relatório pronto" e a tela fecha sozinha', r['ok'] == 1 and not r['aberto'] and not r['erro'], r)
    else: print('   (sem jspdf.umd.min.js no site de teste: caminho de sucesso não testado)')
    confere('sem erros de página (PDF)', sem_erros(err), err)
    await ctx.close()

async def etapa4(b):
    print('4.1 Sono de dias anteriores')
    ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'so1', '2026-12-02T09:00:00-03:00', op="{semanas:2, sono:true}")   # quarta
    await pg.evaluate("delete state.sono.n['2026-11-30']; saveData()")   # esqueceu a noite de domingo para segunda
    antes = await pg.evaluate("({ n: JSON.stringify(Object.assign({}, state.sono.n, {'2026-11-30':undefined})), med: _sonoResumo(7).medMin, regs: _sonoResumo(7).n })")
    await pg.evaluate("openSono()"); await pg.clock.run_for(400)
    r = await pg.evaluate("({ box: !!document.getElementById('sono-outra'), dias: [...document.querySelectorAll('.sono-faltam button')].map(b=>b.getAttribute('onclick')) })")
    confere('histórico do sono oferece a segunda-feira sem registro', r['box'] and any('2026-11-30' in d for d in r['dias']), r)
    if FOTOS: await pg.screenshot(path=os.path.join(FOTOS, 'e4-sono-outra-noite.png'))
    await pg.evaluate("sonoOutraNoite('2026-11-30')"); await pg.clock.run_for(300)
    txt = await pg.evaluate("document.querySelector('#sono-reg > p').textContent")
    confere('formulário diz a noite certa (domingo para segunda)', 'domingo (29/11) para segunda (30/11)' in txt, txt)
    await pg.evaluate("document.getElementById('sono-dor').value='23:10'; document.getElementById('sono-aco').value='06:40'; _sonoTotal(); _sonoMarca5('q5', 4); sonoRegSalva()"); await pg.clock.run_for(600)
    r = await pg.evaluate("({ x: state.sono.n['2026-11-30'], outras: JSON.stringify(Object.assign({}, state.sono.n, {'2026-11-30':undefined})), med: _sonoResumo(7).medMin, regs: _sonoResumo(7).n, lista: !!document.getElementById('sono-tela'), nuvem: (window.__mockFS['usuarios/so1']||{}).estadoApp })")
    confere('noite salva no dia certo (450 min, qualidade 4), sem mexer nas outras', r['x'] and r['x']['min'] == 450 and r['x']['q5'] == 4 and r['outras'] == antes['n'], r['x'])
    confere('médias atualizadas (uma noite a mais nos 7 dias)', r['regs'] == antes['regs'] + 1, [antes, r['regs'], r['med']])
    confere('volta para o histórico do sono', r['lista'])
    await pg.clock.run_for(2500)
    nv = await pg.evaluate("((window.__mockFS['usuarios/so1']||{}).estadoApp||{}).sono.n['2026-11-30']")
    confere('vai para a nuvem (outro aparelho recebe)', nv and nv.get('min') == 450, nv)
    # editar de novo não duplica; data futura é recusada
    await pg.evaluate("sonoRegistrar('2026-11-30'); _sonoMarca5('q5', 4); _sonoMarca5('q5', 2); sonoRegSalva()"); await pg.clock.run_for(500)
    r = await pg.evaluate("({ chaves: Object.keys(state.sono.n).filter(k=>k==='2026-11-30').length, q: state.sono.n['2026-11-30'].q5 })")
    confere('corrigir a mesma noite: continua uma só, com o valor novo', r['chaves'] == 1 and r['q'] == 2, r)
    await pg.evaluate("closeModal(); window.__sonoDk = null; sonoRegistrar('2026-12-05')"); await pg.clock.run_for(300)
    confere('noite futura é recusada', await pg.evaluate("window.__sonoDk !== '2026-12-05' && !document.querySelector('#modal-back.on')"))
    # junção com outro aparelho: a edição mais nova vale
    r = await pg.evaluate("""(()=>{ const outra = JSON.parse(JSON.stringify(state)); outra.sono.n['2026-11-30'] = Object.assign({}, outra.sono.n['2026-11-30'], { q5:5, em: Date.now() + 5000 });
      const copia = JSON.parse(JSON.stringify(state)); mesclaEstado(copia, outra); return copia.sono.n['2026-11-30'].q5; })()""")
    confere('junção entre aparelhos: vale a edição mais recente da noite', r == 5, r)
    confere('sem erros de página (sono)', sem_erros(err), err)
    await ctx.close()

    print('4.2 Personalidades')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'pe1', '2026-12-03T09:00:00-03:00', op="{semanas:2, sono:true}")
    TXT = "📈 Você vem batendo recordes com regularidade — continue assim! Seu agachamento subiu de 60 para 65 kg.<br><br>⚠️ Se sentir dor no joelho, pare e procure um profissional."
    r = await pg.evaluate("""(t)=>{ const o = {}; ['parceiro','direto','calmo','analitico'].forEach(p=>{ state.prefs.maPersona = p; localStorage.removeItem('mt_pers_direto'); localStorage.removeItem('mt_pers_calmo'); o[p] = mtPersonaRedige(t); }); state.prefs.maPersona = 'parceiro'; return o; }""", TXT)
    confere('as quatro personalidades produzem textos diferentes', len(set(r.values())) == 4, r)
    confere('segurança preservada em todas (dor → profissional)', all('pare e procure um profissional' in v for v in r.values()), r)
    confere('números preservados em todas (60 → 65 kg)', all('60 para 65 kg' in v for v in r.values()), r)
    confere('analítico: sem frase motivacional, com a base de dados real', 'continue assim' not in r['analitico'].lower() and 'Base:' in r['analitico'], r['analitico'])
    confere('direto: sem emoji decorativo; com aviso de segurança não cobra', '📈' not in r['direto'] and 'Plano da semana' not in r['direto'], r['direto'])
    d2 = await pg.evaluate("(()=>{ state.prefs.maPersona = 'direto'; localStorage.removeItem('mt_pers_direto'); const t = mtPersonaRedige('📅 Seu dia mais consistente é <b>terça</b>. Continue assim!'); state.prefs.maPersona = 'parceiro'; return t; })()")
    confere('direto sem alerta: cobra com os números do plano da semana', 'Plano da semana' in d2 and '📅' not in d2, d2)
    confere('parceiro (padrão): igual ao jeito de sempre', r['parceiro'] == TXT)
    await pg.evaluate("openAssistant()"); await pg.clock.run_for(1500)
    await pg.evaluate("document.getElementById('ma-pers-bt').click()"); await pg.clock.run_for(300)
    n = await pg.evaluate("document.querySelectorAll('.ma-pers').length")
    if FOTOS: await pg.screenshot(path=os.path.join(FOTOS, 'e4-personalidades.png'))
    await pg.evaluate("mtPersonaEscolher('analitico')"); await pg.clock.run_for(4000)
    await pg.evaluate("maAsk('visao')"); await pg.clock.run_for(5000)
    r = await pg.evaluate("({ p: state.prefs.maPersona, ult: (maThread.filter(m=>m.who==='bot' && m.txt).slice(-2).map(m=>m.txt).join(' ')) })")
    confere('escolha na tela do assistente, salva na conta e aplicada às respostas', n == 4 and r['p'] == 'analitico' and 'Base:' in r['ult'], r)
    confere('sem erros de página (personalidades)', sem_erros(err), err)
    await ctx.close()

    print('4.3 Integração, 4.4 avisos e abertura do assistente')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'in1', '2026-12-03T07:30:00-03:00', op="{semanas:2, sono:true, diasLift:[1,3,5], diasRun:[2,4]}")   # quinta: corrida
    await pg.evaluate("""(()=>{ const w = state.modules.run.plan.workouts.find(x=>x.dayIdx===4); w.name = 'Intervalado 6×400 m';
      ['2026-12-03','2026-12-02'].forEach(dk=>{ state.sono.n[dk] = { min:300, h:5, q5:1, q:1, em: Date.now() }; }); saveData(); })()""")
    r = await pg.evaluate("(()=>{ const M = _mtMotorCalc(); return M.sinais.map(s=>s.id); })()")
    confere('sono ruim + corrida forte hoje → orientação específica', 'sono_corrida' in r, r)
    await pg.evaluate("goTab('profile'); goTab('home')"); await pg.clock.run_for(600)
    card = await pg.evaluate("((document.getElementById('home-smart')||{}).textContent||'')")
    confere('aviso importante não vira cartão no Início', 'Noites ruins e corrida forte' not in card, card[:200])
    n = await pg.evaluate("(()=>{ const n = maNudge(); return n && n.text; })()")
    confere('balão do assistente com o aviso do dia', bool(n), n)
    await pg.evaluate("localStorage.removeItem('mt_aviso_ma_mot_sono_corrida'); openAssistant()"); await pg.clock.run_for(6000)
    r = await pg.evaluate("maThread.filter(m=>m.who==='bot' && m.txt).map(m=>m.txt).join(' | ')")
    confere('aviso chega pelo Meta Assistente ao abrir', 'Noites ruins e corrida forte' in r or 'corrida forte' in r.lower(), r[:300])
    confere('abertura do assistente: musculação descansa, mas não é "dia de descanso" (tem corrida)', 'Hoje é seu dia de descanso' not in r, r[:300])
    # cargas prontas para subir × recuperação ruim
    r = await pg.evaluate("""(()=>{ const f = window.mtProgResumo; window.mtProgResumo = ()=>({ lista:[{ k:'subir', name:'Supino', ult:{ txt:'40 kg × 12' } }] }); const M = _mtMotorCalc(); window.mtProgResumo = f; const s = M.sinais.find(x=>x.id==='evolucao_cargas'); return s && { t:s.titulo, x:s.texto, n:s.nivel }; })()""")
    confere('progressão com recuperação ruim: segura a carga (não recomenda subir)', r and 'segure' in r['t'].lower() and 'mantenha a carga' in r['x'].lower(), r)
    v = await pg.evaluate("mtVisaoGeralHTML()")
    confere('visão geral: sono, alimentação, musculação, corrida e recuperação, com a origem de cada dado', all(x in v for x in ['Sono','Alimentação','Musculação','Corrida','Recuperação']) and 'sem registro' in v and 'registrado' in v, v[:300])
    confere('sem erros de página (integração)', sem_erros(err), err)
    await ctx.close()

    print('4.5 Frases do dia')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'fr1', '2026-12-03T09:00:00-03:00')
    r = await pg.evaluate("({ n: QUOTES.length, ruins: QUOTES.filter(q=>/pregui|desculpa|pombo|n[aã]o tem desculpa|sofrimento|culpa/i.test(q)), dup: QUOTES.length - new Set(QUOTES).size, tipos: [0,1,2,3,4,5].map(i=>Object.keys(MT_FRASES).find(k=>MT_FRASES[k].includes(QUOTES[i]))) })")
    confere('frases revisadas: sem culpa/preguiça, sem repetição', r['n'] >= 30 and not r['ruins'] and r['dup'] == 0, r)
    confere('dias seguidos alternam motivação, reflexão e constância', r['tipos'] == ['motivacao','reflexao','constancia','motivacao','reflexao','constancia'], r['tipos'])
    await ctx.close()

async def etapa5(b):
    print('5. Carga dos halteres e conquistas secretas')
    ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'ha1', '2026-12-03T19:00:00-03:00', op="{semanas:2, sono:true}")
    r = await pg.evaluate("""(()=>{ const ids = EX_BANK.flatMap(c=>c.items.map(i=>({ id:slug(i.name), n:i.name })));
      const pega = re=>ids.find(e=>re.test(e.n)); const par = pega(/com halteres/i), um = pega(/goblet|serrote|concentrad/i), barra = pega(/com barra/i), maq = pega(/m[aá]quina|leg press/i), corpo = pega(/flex[aã]o|prancha/i);
      return { par: par && [par.n, mtCargaInfo(par.id)], um: um && [um.n, mtCargaInfo(um.id)], barra: barra && [barra.n, mtCargaInfo(barra.id)], maq: maq && [maq.n, mtCargaInfo(maq.id)], corpo: corpo && [corpo.n, mtCargaInfo(corpo.id).modo] }; })()""")
    confere('dois halteres → peso de UM halter (fator 2 só informativo)', r['par'] and r['par'][1]['modo'] == 'par' and r['par'][1]['fator'] == 2, r['par'])
    confere('um halter, barra, máquina e peso do corpo com o conceito certo', r['um'][1]['modo'] == 'um' and r['barra'][1]['modo'] == 'barra' and r['maq'][1]['modo'] in ('maquina','lado') and r['corpo'][1] == 'corpo', r)
    exid = await pg.evaluate("(()=>{ const e = EX_BANK.flatMap(c=>c.items).find(i=>/com halteres/i.test(i.name)); openSetLog(slug(e.name), e.name); return slug(e.name); })()"); await pg.clock.run_for(300)
    r = await pg.evaluate("({ cab: [...document.querySelectorAll('#modal-inner .set-row div')].map(d=>d.textContent.trim()).filter(Boolean).slice(0,3), dica: (document.getElementById('sl-carga-dica')||{}).textContent })")
    confere('registro de séries diz "KG POR HALTER" e explica (10 kg em cada mão → 10)', 'KG POR HALTER' in r['cab'] and '10 kg em cada mão' in (r['dica'] or ''), r)
    if FOTOS: await pg.screenshot(path=os.path.join(FOTOS, 'e5-kg-por-halter.png'))
    await pg.evaluate("closeSetLog(false)")
    v = await pg.evaluate("""(()=>{ const x = state.modules.lift.history.slice(-1)[0]; const V = mtVolumeTreino(x); let s = 0; mtEntradasDoTreino(x).forEach(e=>(e.sets||[]).forEach(z=>{ if((+z.peso||0) > 0 && (z.reps||0) > 0) s += z.peso*z.reps; })); return { kg: V.kg, manual: Math.round(s) }; })()""")
    confere('volume não dobra halter: continua carga registrada × repetições', v['kg'] == v['manual'], v)
    print('   conquistas secretas')
    r = await pg.evaluate("(()=>{ const t = TROPHIES.filter(t=>MT_CQ_HABITO.some(c=>c.id===t.id)); return { n: t.length, secretas: t.every(x=>x.secret), tem: t.filter(x=>state.trophies.includes(x.id)).map(x=>x.id) }; })()")
    confere('9 conquistas novas, todas secretas', r['n'] == 9 and r['secretas'], r)
    # 7 noites preenchidas de uma vez agora (registro tardio): não desbloqueia o "Diário do sono"
    await pg.evaluate("""(()=>{ state.sono.n = {}; for(let i=0;i<8;i++){ const dk = chaveDia(new Date(Date.now() - i*86400000)); state.sono.n[dk] = { min:430, h:7.2, dor:'23:00', aco:'06:10', q5:4, em: Date.now() }; } state.trophies = state.trophies.filter(t=>!t.startsWith('sec_')); checkTrophies(); })()""")
    confere('7 noites preenchidas de uma vez (depois): não desbloqueia', not await pg.evaluate("state.trophies.includes('sec_sono_diario')"))
    await pg.evaluate("""(()=>{ for(let i=0;i<8;i++){ const dk = chaveDia(new Date(Date.now() - i*86400000)); state.sono.n[dk].em = new Date(dk + 'T08:00:00').getTime(); } checkTrophies(); })()""")
    confere('7 noites seguidas anotadas na manhã de cada dia: desbloqueia "Diário do Sono"', await pg.evaluate("state.trophies.includes('sec_sono_diario')"))
    confere('horário de dormir regular: desbloqueia "Relógio em Dia" só com 10 noites', not await pg.evaluate("state.trophies.includes('sec_sono_regular')"))
    await pg.evaluate("""(()=>{ const meta = aguaMeta(); state.agua = {}; for(let i=0;i<5;i++) state.agua[chaveDia(new Date(Date.now() - i*86400000))] = meta; checkTrophies(); })()""")
    confere('meta de água em 5 de 7 dias: "Hidratação em Dia"', await pg.evaluate("state.trophies.includes('sec_agua_5')"))
    await pg.evaluate("""(()=>{ state.agua = {}; for(let i=0;i<7;i++) state.agua[chaveDia(new Date(Date.now() - i*86400000))] = 9000; state.trophies = state.trophies.filter(t=>t!=='sec_agua_5'); checkTrophies(); })()""")
    confere('critério é a meta, não beber mais: exagero não muda nada (continua sendo só a meta)', await pg.evaluate("state.trophies.includes('sec_agua_5')"))
    r = await pg.evaluate("(()=>{ const t = TROPHIES.find(x=>x.id==='sec_tres_frentes'); return { lock: /lock/.test(trophyIcoLocked()), desc: t.desc }; })()")
    confere('secretas continuam escondidas até o desbloqueio (cadeado)', r['lock'], r)
    confere('sem erros de página (etapa 5)', sem_erros(err), err)
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for f in [etapa3, pdf, etapa4, etapa5]:
            if os.environ.get('SO') and f.__name__ not in os.environ['SO'].split(','): continue
            try: await f(b)
            except Exception as e: confere(f'{f.__name__}: execução sem exceção', False, repr(e)[:700])
        await b.close()
    print(f'\nRC 18 · Etapas 3–5: {ok} ok, {fal} falha(s)')
asyncio.run(main())
