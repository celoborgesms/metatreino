#!/usr/bin/env python3
# 2027 RC 27 — carga combinada (musculação + corrida) e estabilização. Os 15 cenários pedidos + verificações das
# funções inteligentes (esforço registrado entra nas contas, sem previsão sem histórico, recusas respeitadas) e de
# integridade (reabrir, outro aparelho, troca de conta, sem internet, navegação, painel).
# Uso: python3 testes/rc27.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900].replace('\n', ' ⏎ '))
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
QUA = '2026-12-09T09:00:00-03:00'   # uma quarta-feira
LIMPA = "sessionStorage.clear(); Object.keys(localStorage).filter(k=>!/^__mock/.test(k)).forEach(k=>localStorage.removeItem(k)); 1"
# monta o cenário no aparelho (plano de hoje + registros dos últimos dias); h = horas atrás, d = dias atrás
SETUP = r"""(c)=>{
  const D = 864e5, di = getDayIdx(), h0 = mtDia0();
  const L = state.modules.lift, R = state.modules.run;
  if(c.soMusc){ state.modules.run = { history:[], plan:null }; }
  if(c.soCorr){ state.modules.lift = { history:[], plan:null }; }
  const lift = state.modules.lift, run = state.modules.run;
  if(lift && lift.plan){ lift.plan.workouts.forEach(w=>{ if(w.dayIdx === di) w.dayIdx = ((di + 2) % 7) + 1; });
    if(c.liftHoje){ const w = lift.plan.workouts.find(x=>(x.exercises||[]).some(e=>/Pernas|Glúteos/.test(e.part||''))) || lift.plan.workouts[0]; w.dayIdx = di; window.__wk = w.k; } }
  if(run && run.plan){ run.plan.workouts.forEach(w=>{ if(w.dayIdx === di || w.dayIdx === (di % 7) + 1) w.dayIdx = ((di + 3) % 7) + 1; });
    if(c.runHoje){ const w = run.plan.workouts[0]; w.dayIdx = di; w.name = c.runHoje; w.duration = 40; } }
  // limpa os 5 últimos dias e põe os registros do cenário
  if(lift && lift.history) lift.history = lift.history.filter(x=>x.at < h0 - 5*D);
  if(run && run.history) run.history = run.history.filter(x=>x.at < h0 - 5*D);
  (c.reg || []).forEach((r, i)=>{ const at = h0 - (r.d||0)*D + (r.h != null ? r.h : 7)*3600e3 - (r.d ? 0 : 0);
    if(r.m === 'lift') lift.history.push({ id:'X'+i, name:r.n || 'Treino de pernas', at, duration:r.min||55, module:'lift', rpe:r.rpe, parts:r.parts || ['Pernas','Glúteos'], exercisesDone:[] });
    else run.history.push({ id:'R'+i, name:r.n || 'Corrida', at, duration:r.min||40, distance:r.km||6, module:'run', activity:'corrida', rpe:r.rpe }); });
  try{ _motCache = null; }catch(e){} try{ mtProntidaoLimpa(); }catch(e){}
  try{ closeAwards(); }catch(e){} try{ closeModal(); }catch(e){}
  goTab('sessions'); goTab('home'); return { di, sinais: mtMotor().sinais.map(s=>s.id), prop: ccPropostas().map(p=>p.tipo) };
}"""
async def abre(ctx, uid, quando=QUA, init=''):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando); await pg.add_init_script(USER % (uid, uid) + init)
    await pg.goto(URL); await pg.clock.run_for(6000)
    return pg, err
async def pula(pg, ms):
    # avança o relógio sem disparar dias de temporizadores (run_for de 7 dias rodaria cada intervalo do app)
    t = await pg.evaluate(f"new Date(Date.now() + {ms}).toISOString()"); await pg.clock.set_system_time(t); await pg.clock.run_for(500)
async def prepara(pg, semanas=6):
    await pg.evaluate(f"mtSemente({{semanas:{semanas}}})"); await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
async def cen(pg, c):
    r = await pg.evaluate(SETUP, c); await pg.clock.run_for(300); return r
CARD = "(()=>{ const e = document.getElementById('cc-card'); return e ? { estado:e.dataset.estado, txt:e.innerText } : null; })()"
def novo_ctx(b, **kw): return b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block', **kw)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

        print('5 e 3. Pernas pesadas ontem + corrida forte hoje; e a mesma combinação SEM esforço alto')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27a'); await prepara(pg)
        r = await cen(pg, { 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':1, 'h':19, 'rpe':8 }] })
        confere('pernas com esforço 8 ontem + intervalado hoje → aviso do motor e proposta "corrida leve"', 'pernas_corrida' in r['sinais'] and r['prop'] == ['run_leve'], r)
        c = await pg.evaluate(CARD)
        confere('cartão no Início: programado, sugestão, porquê e as 3 opções', c and c['estado'] == 'proposta' and 'PROGRAMADO' in c['txt'].upper() and 'Intervalado 6×400 m' in c['txt'] and 'SUGESTÃO' in c['txt'].upper() and 'leve' in c['txt'] and all(x in c['txt'] for x in ('Aplicar','Agora não','Mais tarde')), c)
        mot = await pg.evaluate("ccPropostas()[0].motivos")
        confere('o porquê usa os registros reais (treino de ontem com o esforço informado)', any('8/10' in m or 'esforço 8' in m for m in mot), mot)
        r = await cen(pg, { 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':3, 'h':19, 'rpe':6 }] })
        confere('pernas leves (esforço 6) há 3 dias + intervalado hoje → nada a ajustar (a combinação não é ruim por si)', r['prop'] == [] and not await pg.evaluate(CARD), r)
        r = await cen(pg, { 'runHoje':'Rodagem leve 30 min', 'reg':[{ 'm':'lift', 'd':1, 'h':19, 'rpe':8 }] })
        confere('pernas pesadas ontem + corrida LEVE hoje → nada a ajustar', r['prop'] == [], r)

        print('9. Aceitar e depois desfazer')
        r = await cen(pg, { 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':1, 'h':19, 'rpe':8 }] })
        pid = await pg.evaluate("ccPropostas()[0].id")
        await pg.evaluate(f"ccDecide('{pid}','aplicar'); 1"); await pg.clock.run_for(200)
        c = await pg.evaluate(CARD)
        confere('aplicado: cartão mostra o ajuste de hoje, o que era programado e "Desfazer"', c and c['estado'] == 'aplicado' and 'Programado era' in c['txt'] and 'Desfazer' in c['txt'], c)
        await pg.evaluate("switchModule('run'); goTab('sessions'); 1"); await pg.clock.run_for(300)
        confere('Treinos (corrida): o ajuste aparece no topo da sessão', await pg.evaluate("!!document.querySelector('#cc-treinos[data-estado=aplicado]')"))
        print('12. Fechar e reabrir o app')
        await pg.evaluate("sessionStorage.clear(); 1"); await pg.reload(); await pg.clock.run_for(6000)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; switchModule('lift'); goTab('home'); 1"); await pg.clock.run_for(300)
        c = await pg.evaluate(CARD)
        confere('reabrir: o ajuste aplicado continua (salvo na conta)', c and c['estado'] == 'aplicado', c)
        print('13. Outro aparelho (só os dados da nuvem)')
        await pg.evaluate(LIMPA); await pg.reload(); await pg.clock.run_for(6000)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; goTab('home'); 1"); await pg.clock.run_for(300)
        x = await pg.evaluate("({ aj: (state.cargaComb||{}).ajustes ? state.cargaComb.ajustes.length : 0, card: (document.getElementById('cc-card')||{dataset:{}}).dataset.estado })")
        confere('outro aparelho: o ajuste chegou pela nuvem', x['aj'] >= 1 and x['card'] == 'aplicado', x)
        await pg.evaluate(f"ccDecide('{pid}','desfazer'); 1"); await pg.clock.run_for(200)
        confere('desfazer: volta ao programado e o cartão some no dia', not await pg.evaluate(CARD) and await pg.evaluate("!ccAjusteHoje('run')"))
        dec = await pg.evaluate("state.cargaComb.decisoes.map(d=>d.acao).join(',')")
        confere('a decisão fica registrada (aplicou → desfez)', 'aplicou' in dec and 'desfez' in dec, dec)
        await ctx.close()

        print('8. Aluno que ignora as recomendações')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27b'); await prepara(pg)
        cenario = { 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':1, 'h':19, 'rpe':8 }] }
        await cen(pg, cenario); pid = await pg.evaluate("ccPropostas()[0].id")
        await pg.evaluate(f"ccDecide('{pid}','ignorar'); 1"); await pg.clock.run_for(200)
        confere('"Agora não": o cartão some no dia, e o treino não muda', not await pg.evaluate(CARD) and await pg.evaluate("!ccAjusteHoje('run')"))
        await pg.evaluate("goTab('sessions'); goTab('home'); 1"); await pg.clock.run_for(200)
        confere('…e não volta ao trocar de aba no mesmo dia', not await pg.evaluate(CARD))
        # mesmo aluno no dia seguinte (mesma semana): recusa de novo
        await pula(pg, 86400000); await cen(pg, cenario)
        confere('no dia seguinte, a situação se repete: a sugestão aparece de novo (é outro dia)', (await pg.evaluate(CARD) or {}).get('estado') == 'proposta')
        pid2 = await pg.evaluate("ccPropostas()[0].id")
        await pg.evaluate(f"ccDecide('{pid2}','ignorar'); 1")
        await pula(pg, 86400000); await cen(pg, cenario)
        v = await pg.evaluate("ccVisivel(ccPropostas()[0])")
        confere('o mesmo tipo recusado 2 vezes em 14 dias não volta como cartão (sem insistir)', v == 'silenciado' and not await pg.evaluate(CARD), v)
        await pg.evaluate("ccAnalise(); 1")
        confere('…mas continua visível na análise da semana, com o motivo', 'preferiu não ajustar' in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        await pg.evaluate("closeModal(); 1")
        await ctx.close()

        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27b2'); await prepara(pg)
        await cen(pg, cenario); pid3 = await pg.evaluate("ccPropostas()[0].id")
        await pg.evaluate(f"ccDecide('{pid3}','adiar'); 1")
        confere('"Mais tarde": some agora…', not await pg.evaluate(CARD))
        await pula(pg, 3*3600000 + 60000); await pg.evaluate("renderHome(); 1"); await pg.clock.run_for(200)
        confere('…e volta depois de 3 horas', (await pg.evaluate(CARD) or {}).get('estado') == 'proposta')
        await ctx.close()

        print('1. Só musculação · 4. dias intensos seguidos · 7. esforço alto repetido · 10. mais de uma atividade')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27c'); await prepara(pg)
        r = await cen(pg, { 'soMusc':True, 'liftHoje':True, 'reg':[{ 'm':'lift', 'd':1, 'rpe':9, 'n':'Treino A' }, { 'm':'lift', 'd':2, 'rpe':8, 'n':'Treino B' }, { 'm':'lift', 'd':3, 'rpe':9, 'n':'Treino C' }] })
        confere('só musculação, 3 dias seguidos com esforço 8–9 → "musculação mais leve hoje" (sem nada de corrida)', 'esforco_seguido' in r['sinais'] and r['prop'] == ['lift_leve'], r)
        p0 = await pg.evaluate("ccPropostas()[0]")
        antes = await pg.evaluate("(()=>{ const w = state.modules.lift.plan.workouts.find(x=>x.k === window.__wk); const e = w.exercises.find(x=>+x.sets >= 3); window.__ex = e.id; return { sets:+e.sets, sp:seriesPlanejadas(e.id), hint:(smartProgressionHint(e.id)||{}).cls }; })()")
        await pg.evaluate(f"ccDecide('{p0['id']}','aplicar'); 1")
        depois = await pg.evaluate("({ sp:seriesPlanejadas(window.__ex), hint:smartProgressionHint(window.__ex) })")
        confere('aplicado: 1 série a menos nos exercícios de 3+ séries de HOJE', depois['sp'] == antes['sp'] - 1, [antes, depois])
        confere('aplicado: a dica do exercício não manda subir carga hoje', not depois['hint'] or depois['hint'].get('cls') != 'card-ok', depois)
        await pg.evaluate(f"ccDecide('{p0['id']}','desfazer'); 1")
        confere('desfeito: séries de volta', await pg.evaluate("seriesPlanejadas(window.__ex)") == antes['sp'])
        # 7. o mesmo treino no limite várias vezes: não manda subir carga
        lim = await pg.evaluate("""(()=>{ const w = state.modules.lift.plan.workouts[0]; const H = state.modules.lift.history; const ex = w.exercises[0];
          [10,6,2].forEach((d,i)=>H.push({ id:w.k, name:w.name, at:mtDia0() - d*864e5 + 8*3600e3, duration:50, module:'lift', rpe:[9,9,10][i], parts:w.parts, exercisesDone:[{ id:ex.id, name:ex.name, part:ex.part, sets:3 }] }));
          try{ _motCache = null; }catch(e){} mtProntidaoLimpa(); return { lim: !!mtTreinoNoLimite(w.k), hint: (smartProgressionHint(ex.id)||{}).cls, pront: mtProntidao().nivel }; })()""")
        confere('esforço 9–10 repetido no mesmo treino → nunca "suba a carga"; prontidão não é "boa"', lim['lim'] and lim['hint'] != 'card-ok' and lim['pront'] != 'boa', lim)
        await ctx.close()

        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27d'); await prepara(pg)
        r = await cen(pg, { 'liftHoje':True, 'runHoje':'Tempo run 20 min', 'reg':[{ 'm':'lift', 'd':1, 'rpe':9 }, { 'm':'run', 'd':2, 'rpe':8, 'n':'Fartlek' }, { 'm':'lift', 'd':3, 'rpe':9 }] })
        confere('musculação e corrida hoje + dias intensos → as DUAS propostas (uma por modalidade)', sorted(r['prop']) == ['lift_leve','run_leve'], r)
        c = await pg.evaluate("(()=>{ const e = document.getElementById('cc-card'); return e ? { n: e.querySelectorAll('.cc-dl, .cc-ap').length, mais: !!e.querySelector('.cc-mais') } : null; })()")
        confere('um cartão só, com as duas (sem cartões repetidos no Início)', c and c['n'] == 2 and c['mais'] and await pg.evaluate("document.querySelectorAll('#cc-card').length") == 1, c)
        print('6. Histórico insuficiente')
        await ctx.close()
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27e'); await prepara(pg, semanas=1)
        r = await cen(pg, { 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':1, 'h':19, 'rpe':None }] })
        est = await pg.evaluate("(()=>{ const s = mtMotor().sinais.find(x=>x.id === 'pernas_corrida'); return { s: s ? s.estimado : null, pouco: mtMotor().dados.pouco, prop: ccPropostas().length }; })()")
        confere('sem esforço registrado e com poucos dados: aviso estimado NÃO vira proposta', est['prop'] == 0, est)
        await pg.evaluate("ccAnalise(); 1")
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('análise: sem 4 semanas de registros, não compara com "o seu normal"', 'Ainda não há 4 semanas' in t, t[:400])
        confere('análise: atividade sem esforço registrado aparece como "(estimado)"', '(estimado)' in t, t[:600])
        await pg.evaluate("closeModal(); 1")
        e2 = await pg.evaluate("(()=>{ const H = state.modules.lift.history; H.forEach(h=>delete h.rpe); try{ _motCache = null; }catch(e){} return mtMotor().sinais.some(s=>s.id === 'esforco_seguido'); })()")
        confere('"vários dias de esforço alto" só com esforço REGISTRADO (estimado não conta)', e2 is False)
        await ctx.close()

        print('2. Só corrida (volume subindo rápido)')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27f'); await prepara(pg, semanas=6)
        r = await cen(pg, { 'soCorr':True, 'runHoje':'Longão 16 km', 'reg':[{ 'm':'run', 'd':1, 'km':14, 'min':80, 'rpe':7 }, { 'm':'run', 'd':2, 'km':12, 'min':70, 'rpe':7 }, { 'm':'run', 'd':4, 'km':15, 'min':85, 'rpe':7 }] })
        confere('só corrida: sem musculação no plano, nenhuma proposta de musculação', all(x.startswith('run') for x in r['prop']), r)
        confere('volume bem acima do normal + corrida forte hoje → corrida leve sugerida', ('carga_pico' in r['sinais'] or 'corrida_volume' in r['sinais']) and r['prop'] == ['run_leve'], r)
        await ctx.close()

        print('11. Temas e telas pequenas')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27g'); await prepara(pg)
        await cen(pg, { 'liftHoje':True, 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':1, 'rpe':9 }, { 'm':'run', 'd':2, 'rpe':8 }, { 'm':'lift', 'd':3, 'rpe':9 }] })
        ruins = []
        for t in ['zepp','aurora','classico','oceano','claro','amoled','rubi','areia','ametista','coral','ardosia','natal']:
            await pg.evaluate(f"applyTheme('{t}', true); renderHome(); 1"); await pg.clock.run_for(150)
            k = await pg.evaluate("""(()=>{ const e = document.querySelector('#cc-card .cc-tit'); if(!e) return null; const rgb = c=>{ const m = c.match(/[\\d.]+/g).map(Number); return m; };
              const L = c=>{ const v = rgb(c).slice(0,3).map(x=>{ x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); }); return .2126*v[0] + .7152*v[1] + .0722*v[2]; };
              const t = document.createElement('i'); t.style.color = 'var(--surface)'; document.body.appendChild(t); let bg = getComputedStyle(t).color; t.remove();
              const a = rgb(bg); if(a.length > 3 && a[3] < 1){ const t2 = document.createElement('i'); t2.style.color = 'var(--bg)'; document.body.appendChild(t2); bg = getComputedStyle(t2).color; t2.remove(); }
              const l1 = L(getComputedStyle(e).color), l2 = L(bg); return (Math.max(l1,l2) + .05)/(Math.min(l1,l2) + .05); })()""")
            if not k or k < 4.5: ruins.append((t, k))
        confere('cartão de ajuste legível nos 12 temas (contraste ≥ 4,5:1)', not ruins, ruins)
        await pg.evaluate("applyTheme('zepp', true); 1")
        await pg.set_viewport_size({'width':320,'height':700}); await pg.evaluate("renderHome(); 1"); await pg.clock.run_for(200)
        confere('320 px: cartão de ajuste sem estourar', await pg.evaluate("(()=>{ const e = document.getElementById('cc-card'); return document.documentElement.scrollWidth <= 320 && e.scrollWidth <= e.clientWidth + 1; })()"))
        await pg.evaluate("ccAnalise(); 1"); await pg.clock.run_for(100)
        confere('320 px: análise da semana sem estourar', await pg.evaluate("(()=>{ const m = document.getElementById('modal-inner'); return m.scrollWidth <= m.clientWidth + 1; })()"))
        await pg.evaluate("closeModal(); 1"); await pg.set_viewport_size({'width':390,'height':844})
        confere('sem erros de página (cenários)', not err, err)
        await ctx.close()

        print('Troca de conta no mesmo aparelho, sem internet, navegação e painel')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27h'); await prepara(pg)
        await cen(pg, { 'runHoje':'Intervalado 6×400 m', 'reg':[{ 'm':'lift', 'd':1, 'h':19, 'rpe':8 }] })
        await pg.evaluate("ccDecide(ccPropostas()[0].id, 'aplicar'); state.metasDesempenho = [{ id:'mdX', tipo:'corrida', km:5, alvo:25, ini:{v:30, em:Date.now()}, criadaEm:Date.now() }]; saveData(); 1"); await pg.clock.run_for(1500)
        await pg.evaluate("try{ doLogout() }catch(e){}; 1"); await pg.clock.run_for(1500); await pg.close()
        pg, err2 = await abre(ctx, 'c27i')
        x = await pg.evaluate("({ aj: ((state.cargaComb||{}).ajustes||[]).length, metas: (state.metasDesempenho||[]).length, uid: uidDados() })")
        confere('outra conta no mesmo aparelho: não vê ajustes nem metas da conta anterior', x['aj'] == 0 and x['metas'] == 0, x)
        await pg.close()
        pg, err3 = await abre(ctx, 'c27i', init="window.__MOCK_OFFLINE = true;")
        x = await pg.evaluate("({ user: !!(state && state.user), home: !!document.querySelector('#scr-home.active, #scr-quiz.active') })")
        confere('sem internet: o app abre com os dados do aparelho, sem erro de página', x['user'] and not err3, [x, err3[:2]])
        await pg.close()
        pg, err = await abre(ctx, 'c27h'); await prepara(pg)
        erros_nav = []
        for mod in ('lift','run'):
            await pg.evaluate(f"switchModule('{mod}'); 1")
            for aba in ('home','sessions','perf','challenges','profile','history','library'):
                try: await pg.evaluate(f"goTab('{aba}'); 1"); await pg.clock.run_for(150)
                except Exception as e: erros_nav.append(f'{mod}/{aba}: {e}')
        confere('14. navegação: todas as abas nas duas modalidades sem erro', not erros_nav and not err, erros_nav + err)
        await pg.evaluate("goTab('perf'); mdNova('forca'); 1"); await pg.clock.run_for(150)
        await pg.evaluate("closeModal(); 1"); await pg.clock.run_for(100)
        confere('fechar uma janela volta para a mesma aba', await pg.evaluate("document.getElementById('scr-perf').classList.contains('active')"))
        adm = await pg.evaluate("""(async()=>{ const out = { admin: typeof mtAdmin === 'function' ? mtAdmin() : null, erros: [] };
          for(const f of ['goAdmin','openAdminEventos','openAdminLog','openCuponsPromo','openAdminPermissoes','openContasExcluidas','openDiagnosticoAcesso','openSpecialAwardAdmin','openMuralAdmin']){
            try{ if(typeof window[f] === 'function'){ await window[f](); } }catch(e){ out.erros.push(f + ': ' + e); } try{ closeModal(); }catch(e){} }
          return out; })()"""); await pg.clock.run_for(500)
        confere('15. painel administrativo: telas abrem sem erro (conta de teste administradora)', not adm['erros'] and not err, adm)
        await ctx.close()

        print('Funções inteligentes: texto sobre dias sem registro')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'c27j'); await prepara(pg)
        t = await pg.evaluate("(()=>{ const out = []; Object.values(MA_VOZ).forEach(V=>{ if(V && V.parado) out.push(V.parado(4, 'Treino A')); }); return out.join(' | '); })()")
        confere('assistente: "dias sem treino REGISTRADO" (não presume que a pessoa parou)', 'registrad' in t and 'sem treinar' not in t, t)
        await ctx.close()
        await b.close()
    print(f'\nRC27: {ok} ok, {fal} falha(s)'); sys.exit(1 if fal else 0)
asyncio.run(main())
