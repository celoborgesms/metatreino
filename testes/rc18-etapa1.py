#!/usr/bin/env python3
# 2027 RC 18 — Etapa 1 (correções críticas). Firebase simulado, Chromium sem tela, relógio controlado.
# Uso: python3 testes/rc18-etapa1.py [URL] [pasta-das-fotos]
#  1. FIT: detalhe depois da volta pela nuvem (array dentro de array), fechar/reabrir, outro aparelho, campos ausentes
#  2. Musculação: voltar para a aba durante o descanso → treino em andamento (não o de segunda já concluído)
#  3. Semana: todos os caminhos pela Central, período certo, nenhum desenho antigo
#  4. Botões do compartilhamento aberto pelo histórico (320/360/393 px, fonte do sistema maior)
#  5. Conquistas com texto/números (11:11 e outras) centradas, também na imagem do card
#  6. Meta Assistente: dia só de corrida, dia de musculação, descanso geral
import asyncio, sys, json, os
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
async def pagina(ctx, uid, tempo=None, semente=True, op='{}'):
    pg = await ctx.new_page(); err = []
    pg.on('pageerror', lambda e: err.append(str(e)))
    if tempo: await pg.clock.install(time=tempo)
    await pg.add_init_script(USER % (uid, uid))
    await pg.goto(URL)
    if tempo: await pg.clock.run_for(3500)
    else: await pg.wait_for_timeout(2200)
    if semente:
        await pg.evaluate(f"mtSemente({op})")
        if tempo: await pg.clock.run_for(1500)
        else: await pg.wait_for_timeout(1200)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; window.mtTem=()=>true; window.mtPremium=()=>true")
    return pg, err
async def espera(pg, ms, rel):
    if rel: await pg.clock.run_for(ms)
    else: await pg.wait_for_timeout(ms)

# atividade sintética no formato que atvLeFIT devolve (pontos com t/lat/lon/d/hr/alt), com ou sem GPS
ATV = r"""(async ([gps, ini])=>{
  const P = []; const t0 = ini; let d = 0;
  for(let i=0;i<=1800;i+=5){ d += 2.9*5; const p = { t:t0 + i*1000, d, hr: 130 + Math.round(15*Math.sin(i/300)), alt: 300 + 8*Math.sin(i/200) };
    if(gps){ p.lat = -12.54 + i*0.0000031; p.lon = -55.72 + Math.sin(i/400)*0.0021; } P.push(p); }
  const L = { pontos:P, inicio:t0, esporte:'corrida', m:d, timerS:1800, elapsedS:1810, formato:'fit', dispositivo:'Relógio de teste' };
  const A = atvCalcula(L); A.formato = 'fit';
  const r = atvSalvar(A, { origem:'arquivo', hash:'teste'+(gps?'gps':'semgps')+ini });
  if(r && r.id) await atvLocalGuarda(r.id, { track:A.track, raw:null, arq:'teste.fit', fmt:'fit', em:Date.now() });
  saveData();
  const h = state.modules.run.history; const idx = h.findIndex(x=>x.imp && x.imp.id === r.id);
  return { id:r.id, idx, temSerie: !!(h[idx].imp.serie||[]).length, temParc: !!(h[idx].imp.parciais||[]).length, rota: !!h[idx].imp.rota };
})"""
ABRE = r"""(async (idx)=>{ await openAtividade('run', idx); await new Promise(r=>setTimeout(r, 400));
  const t = document.getElementById('modal-inner').innerText;
  return { erro: /Não foi possível montar/.test(t), msg: (t.match(/Não foi possível[^\n]*/)||[''])[0], parciais: /Parciais/.test(t), grafico: !!document.querySelector('#modal-inner .ip-graf, #modal-inner .gf-painel, #modal-inner svg polyline'),
    mapa: !!document.querySelector('#modal-inner .ip-mapa svg'), soAqui: /fica guardado só no aparelho/.test(t) }; })"""

async def fit(b):
    print('1. Importação FIT: detalhe continua completo depois da nuvem, de fechar e de outro aparelho')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'fit1')
    r = await pg.evaluate(ATV, [True, await pg.evaluate("Date.now() - 2*86400000")]); idx = r['idx']
    confere('atividade com GPS importada (série, parciais)', r['temSerie'] and r['temParc'], r)
    await pg.wait_for_timeout(2500)
    nuvem = await pg.evaluate("(()=>{ const d = window.__mockFS['usuarios/fit1']; const h = d && d.estadoApp && d.estadoApp.modules.run.history; const x = h && h.find(e=>e.imp); return x ? { parc0: x.imp.parciais && x.imp.parciais[0], serie0: x.imp.serie && x.imp.serie[0], rota: typeof x.imp.rota } : null; })()")
    confere('na nuvem as linhas viram { a:[...] } (limite do Firestore) — é a origem do erro', nuvem and isinstance(nuvem.get('parc0'), dict) and 'a' in nuvem['parc0'], nuvem)
    a = await pg.evaluate(ABRE, idx)
    confere('mesmo dia: detalhe completo', not a['erro'] and a['parciais'] and a['mapa'], a)
    # "um dia depois": a cópia da nuvem é a mais nova e passa a valer neste aparelho
    await pg.evaluate("closeModal(); const d = window.__mockFS['usuarios/fit1']; d.estadoApp._savedAt = Date.now() + 120000; d.estadoApp.marcaTeste = 1; window.__mockAvisa('usuarios/fit1')")
    await pg.wait_for_timeout(2500)
    veio = await pg.evaluate("state.marcaTeste === 1")
    confere('cópia da nuvem passou a valer no aparelho (cenário do dia seguinte)', veio)
    idx = await pg.evaluate("(id)=>state.modules.run.history.findIndex(x=>x.imp && x.imp.id===id)", r['id'])   # RC 20: o histórico vem ordenado por data (outra atividade depois desta muda a posição)
    a = await pg.evaluate(ABRE, idx)
    confere('depois da nuvem: detalhe sem "Não foi possível montar", com parciais, gráfico e mapa', not a['erro'] and a['parciais'] and a['grafico'] and a['mapa'], a)
    estr = await pg.evaluate(f"(()=>{{ const I = state.modules.run.history[{idx}].imp; return {{ p: Array.isArray(I.parciais[0]), s: Array.isArray(I.serie[0]), n: I.parciais.length }}; }})()")
    confere('registro recuperado no próprio estado (linhas voltam a ser listas, nada perdido)', estr['p'] and estr['s'] and estr['n'] > 0, estr)
    # fechar e reabrir
    await pg.reload(); await pg.wait_for_timeout(3000); await pg.evaluate("try{closeModal()}catch(e){}")
    idx = await pg.evaluate("(id)=>state.modules.run.history.findIndex(x=>x.imp && x.imp.id===id)", r['id'])   # RC 20: o histórico vem ordenado por data (outra atividade depois desta muda a posição)
    a = await pg.evaluate(ABRE, idx)
    confere('fechar e reabrir: detalhe completo', not a['erro'] and a['parciais'] and a['mapa'], a)
    # outro aparelho (sem cache local e sem o IndexedDB do percurso): estado vem só da nuvem
    ctx2 = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    nuvemFS = await pg.evaluate("JSON.stringify(window.__mockFS)")
    pg2 = await ctx2.new_page(); err2 = []; pg2.on('pageerror', lambda e: err2.append(str(e)))
    await pg2.add_init_script(USER % ('fit1', 'fit1') + " if(!localStorage.getItem('__mockFS')) localStorage.setItem('__mockFS', %s);" % json.dumps(nuvemFS))
    await pg2.goto(URL); await pg2.wait_for_timeout(3500); await pg2.evaluate("try{closeModal()}catch(e){}")
    idx = await pg2.evaluate("(id)=>state.modules.run.history.findIndex(x=>x.imp && x.imp.id===id)", r['id'])   # RC 20: o histórico vem ordenado por data (outra atividade depois desta muda a posição)
    a = await pg2.evaluate(ABRE, idx)
    confere('outro aparelho (só a nuvem): detalhe completo e percurso pela conta, sem o arquivo original', not a['erro'] and a['parciais'] and a['mapa'] and not a['soAqui'], a)
    confere('sem erros de página (outro aparelho)', not [e for e in err2 if not any(i in e for i in IGNORA)], err2)
    await ctx2.close()
    # sem GPS e campos opcionais ausentes ou em formatos antigos
    r2 = await pg.evaluate(ATV, [False, await pg.evaluate("Date.now() - 86400000")])
    a = await pg.evaluate(ABRE, r2['idx'])
    confere('sem GPS: detalhe abre (sem mapa, sem erro)', not a['erro'] and not a['mapa'], a)
    casos = await pg.evaluate("""(async ()=>{ const h = state.modules.run.history; const base = h[%d]; const out = [];
      const variantes = [ I=>{ delete I.serie; delete I.parciais; delete I.melhores; }, I=>{ I.parciais = {0:{a:[1,300,150]},1:{a:[2,290,null]}}; },
        I=>{ I.serie = [{a:[1,10,null,null]}, null, {a:[2,11,140,300]}, {a:[3,12,141,301]}, {a:[4,12,142,302]}]; }, I=>{ I.melhores = 5; I.parciais = 'x'; } ];
      for(const f of variantes){ const x = JSON.parse(JSON.stringify(base)); f(x.imp); h.push(x); const i = h.length-1;
        await openAtividade('run', i); await new Promise(r=>setTimeout(r, 250)); const t = document.getElementById('modal-inner').innerText; out.push(/Não foi possível montar/.test(t)); closeModal(); h.splice(i,1); }
      return out; })()""" % idx)
    confere('campos opcionais ausentes / objetos / linhas nulas: nenhum erro', casos == [False]*4, casos)
    confere('sem erros de página (FIT)', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

async def sessao(b):
    print('2. Descanso do cronômetro → outra aba → volta na musculação: treino de quinta, não o de segunda')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'ses1', tempo='2026-12-03T18:00:00-03:00', op="{diasLift:[1,4], semCorrida:true}")
    r = await pg.evaluate("""(()=>{ const ws = state.modules.lift.plan.workouts; const seg = ws.find(w=>w.dayIdx===1), qui = ws.find(w=>w.dayIdx===4);
      // exercício em comum entre segunda e quinta (o caso que reproduz o erro)
      const comum = qui.exercises[0]; if(!seg.exercises.some(e=>e.id===comum.id)) seg.exercises.unshift(JSON.parse(JSON.stringify(comum)));
      saveData(); return { seg: seg.k, qui: qui.k, comum: comum.id, segFeito: !!entradaConcluidaSemana(seg,'lift') }; })()""")
    confere('cenário: treino de segunda já concluído e exercício em comum com o de quinta', r['segFeito'], r)
    await pg.evaluate(f"goTab('sessions'); selectSession('{r['qui']}')"); await espera(pg, 3500, True)
    await pg.evaluate(f"""(()=>{{ const ex = state.modules.lift.plan.workouts.find(w=>w.k==='{r['qui']}').exercises[0]; openSetLog(ex.id, ex.name); curLog.entry.sets=[{{peso:30,reps:10}}]; curLog.feitas=[true]; closeSetLog(true); startRestTimer(90, ex.name); }})()""")
    await espera(pg, 1500, True)
    await pg.evaluate("goTab('home')"); await espera(pg, 800, True)
    await pg.evaluate("goTab('perf')"); await espera(pg, 800, True)
    await pg.evaluate("goTab('sessions')"); await espera(pg, 800, True)
    v = await pg.evaluate("({ sel: state.ui.selectedSession, rest: restTimerInt != null, series: (state.progress[state.modules.lift.plan.workouts.find(w=>w.dayIdx===4).exercises[0].id]||[]).filter(p=>!p.sid).map(p=>p.sets.length) })")
    confere('voltou no treino de quinta (em andamento), não no de segunda', v['sel'] == r['qui'], v)
    confere('cronômetro de descanso e séries preservados', v['rest'] and v['series'] == [1], v)
    # sem marca (registro aberto fora do treino): o de quinta ainda vence (mais exercícios abertos / dia de hoje)
    await pg.evaluate("delete state.ui.sessaoAtiva; stopRestTimer(); goTab('home')"); await espera(pg, 600, True)
    await pg.evaluate("goTab('sessions')"); await espera(pg, 600, True)
    v = await pg.evaluate("state.ui.selectedSession")
    confere('sem a marca da sessão: treino do dia com séries abertas', v == r['qui'], v)
    confere('sem erros de página (sessão)', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

async def semana(b):
    print('3. Compartilhar a semana: sempre a Central, com o período certo')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    # segunda-feira de manhã: a semana atual ainda está vazia
    pg, err = await pagina(ctx, 'sem1', tempo='2026-11-30T07:00:00-03:00')
    await pg.evaluate("window.__antigo = 0; ['buildShareCanvas','buildWeekCanvas'].forEach(k=>{ const f = window[k]; if(typeof f==='function') window[k] = function(){ window.__antigo++; return f.apply(this, arguments); }; })")
    await pg.evaluate("openLastWeekDetail()"); await espera(pg, 400, True)
    await pg.evaluate("[...document.querySelectorAll('#modal-inner button')].find(b=>/Compartilhar/.test(b.textContent)).click()"); await espera(pg, 1200, True)
    r = await pg.evaluate("({ central: !!document.getElementById('mts-cv'), titulo: MTS.d && MTS.d.titulo, periodo: MTS.d && MTS.d.periodo, n: MTS.d && MTS.d.hero && MTS.d.hero.v, antigo: window.__antigo })")
    confere('"Sua semana passada" → Central com a semana passada (não a atual, não o desenho antigo)', r['central'] and r['titulo'] == 'Semana passada' and '23' in (r['periodo'] or '') and r['antigo'] == 0, r)
    await pg.evaluate("closeModal(); shareWeekImage()"); await espera(pg, 600, True)
    r = await pg.evaluate("({ central: !!document.getElementById('mts-cv') && document.getElementById('modal-back').classList.contains('on'), antigo: window.__antigo, toast: (document.querySelector('.toast, #toast')||{}).textContent || '' })")
    confere('semana atual vazia: aviso, sem desenho antigo', not r['central'] and r['antigo'] == 0, r)
    await pg.evaluate("closeModal(); shareWeekSummary()"); await espera(pg, 600, True)
    confere('"Compartilhar minha semana" (Progresso) também não usa o desenho antigo', await pg.evaluate("window.__antigo") == 0)
    await pg.close()
    pg, err = await pagina(ctx, 'sem2', tempo='2026-12-03T19:00:00-03:00')
    await pg.evaluate("window.__antigo = 0; ['buildShareCanvas','buildWeekCanvas'].forEach(k=>{ const f = window[k]; if(typeof f==='function') window[k] = function(){ window.__antigo++; return f.apply(this, arguments); }; })")
    for chamada in ['openWeekSummary(); [...document.querySelectorAll("#modal-inner button")].find(b=>/Compartilhar/.test(b.textContent)).click()', 'shareWeekSummary()']:
        await pg.evaluate("try{closeModal()}catch(e){}; " + chamada); await espera(pg, 1200, True)
        r = await pg.evaluate("({ central: !!document.getElementById('mts-cv'), titulo: MTS.d && MTS.d.titulo, periodo: MTS.d && MTS.d.periodo, lista: (MTS.d && MTS.d.lista || []).length, antigo: window.__antigo, logo: !!document.querySelector('.mts-sec') })")
        confere(f'semana atual pela Central ({chamada[:22]}…): período e lista por dia, formatos e preferências', r['central'] and r['titulo'] == 'Esta semana' and r['lista'] >= 1 and r['antigo'] == 0, r)
    if FOTOS:
        await pg.screenshot(path=os.path.join(FOTOS, 'e1-semana-central.png'))
    confere('sem erros de página (semana)', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

async def botoes(b):
    print('4. Botões do compartilhamento aberto pelo histórico em telas estreitas e com fonte maior')
    for larg, alt, escala in [(320, 640, 1.0), (360, 760, 1.15), (393, 873, 1.0), (393, 873, 1.3), (412, 915, 1.15)]:
        ctx = await b.new_context(viewport={'width':larg,'height':alt}, device_scale_factor=2.75, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Sao_Paulo')
        pg, err = await pagina(ctx, 'bt%d' % larg)
        if escala != 1.0:   # emula a fonte do sistema maior (MIUI / Android "tamanho da fonte"): só o texto cresce
            await pg.add_style_tag(content=f"#modal-inner .btn{{font-size:calc(14.5px * {escala}) !important}} #modal-inner .mts-chips button{{font-size:calc(13px * {escala}) !important}}")
        await pg.evaluate("goTab('history'); openHistoryEntry(state.modules.lift.history.length-1)"); await pg.wait_for_timeout(500)
        await pg.evaluate("const b = [...document.querySelectorAll('#modal-inner button')].find(x=>/Compartilhar/.test(x.textContent)); b ? b.click() : mtsAbrir(mtsDeHistorico(state.modules.lift.history.slice(-1)[0]))"); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""(()=>{ const bs = [...document.querySelectorAll('.mts-acoes .btn')]; const W = innerWidth;
          return { n: bs.length, ruins: bs.filter(b=>{ const r = b.getBoundingClientRect(); return b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 2 || r.right > W + 0.5 || r.left < -0.5 || r.width < 90; }).map(b=>[b.textContent.trim(), Math.round(b.getBoundingClientRect().width), b.scrollWidth, b.clientWidth, b.scrollHeight, b.clientHeight]),
            pagina: document.documentElement.scrollWidth <= W + 1 }; })()""")
        confere(f'{larg}px, fonte ×{escala}: botões inteiros, sem texto vazando, sem passar da tela', r['n'] >= 2 and not r['ruins'] and r['pagina'], r)
        if FOTOS and larg in (320, 393):
            await pg.evaluate("document.querySelector('.mts-acoes').scrollIntoView({block:'end'})"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=os.path.join(FOTOS, f'e1-botoes-{larg}-{escala}.png'))
        await ctx.close()

async def conquistas(b):
    print('5. Conquistas com números/letras no desenho (11:11 e as demais)')
    ctx = await b.new_context(viewport={'width':393,'height':873}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg, err = await pagina(ctx, 'cq1')
    r = await pg.evaluate("""(()=>{ const out = {}; Object.keys(TROPHY_GLYPH).forEach(k=>{ const g = TROPHY_GLYPH[k]; if(/<text/.test(g)) out[k] = { anc: /text-anchor="middle"/.test(g), larg: /textLength=/.test(g) || /1º/.test(g), cor: /stroke="none"/.test(g) }; });
      return { digitalSemTexto: !/<text/.test(TROPHY_GLYPH.digital), textos: out }; })()""")
    confere('11:11 desenhado em segmentos (não depende de fonte nem de CSS)', r['digitalSemTexto'], r)
    confere('glifos com texto: alinhamento, largura e cor dentro do próprio SVG', all(v['anc'] and v['larg'] and v['cor'] for v in r['textos'].values()), r['textos'])
    # na imagem do card: mede o centro do desenho do 11:11 (pixels da cor da medalha dentro do visor)
    m = await pg.evaluate("""(async ()=>{ const svg = medalSvg('digital', '', '', 'comum'); const img = await _mtsMedalhaImg(svg, '#ff0000', '#ffffff');
      const c = document.createElement('canvas'); c.width = c.height = 480; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 480, 480);
      const d = x.getImageData(0,0,480,480).data; let sx=0, sy=0, n=0, minx=480, maxx=0;
      // só o interior do visor (fora do aro): pixels vermelhos fortes
      for(let y=170;y<310;y++) for(let i=150;i<330;i++){ const p=(y*480+i)*4; if(d[p]>200 && d[p+1]<80 && d[p+2]<80 && d[p+3]>200){ sx+=i; sy+=y; n++; minx=Math.min(minx,i); maxx=Math.max(maxx,i); } }
      return { cx: n ? sx/n : 0, n, minx, maxx }; })()""")
    confere('11:11 na imagem do card: centrado (desvio < 6 px em 480)', m['n'] > 50 and abs(m['cx'] - 240) < 6, m)
    if FOTOS:
        await pg.evaluate("""(async ()=>{ const ks = ['digital','calseg','cal1','calfds','hundred']; const box = document.createElement('div'); box.id='cqteste'; box.style.cssText='position:fixed;inset:0;z-index:99999;background:#111;padding:10px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px';
          for(const k of ks){ const a = document.createElement('div'); a.innerHTML = `<span class="tbadge secret" style="width:64px;height:64px;display:inline-block">${medalSvg(k,'','', 'comum')}</span>`; box.appendChild(a); }
          for(const k of ks){ const img = await _mtsMedalhaImg(medalSvg(k,'','','comum'), '#f5c451', '#fff'); const c = document.createElement('canvas'); c.width=c.height=120; c.style.width='64px'; c.getContext('2d').drawImage(img,0,0,120,120); box.appendChild(c); }
          for(const k of Object.keys(TROPHY_GLYPH).slice(0,40)){ const a = document.createElement('span'); a.className='tbadge run'; a.style.cssText='width:40px;height:40px;display:inline-block'; a.innerHTML = medalSvg(k,'','','comum'); box.appendChild(a); }
          document.body.appendChild(box); })()""")
        await pg.wait_for_timeout(400); await pg.screenshot(path=os.path.join(FOTOS, 'e1-conquistas.png'))
    confere('sem erros de página (conquistas)', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

PESADO = """(([dias, partes])=>{ const L = state.modules.lift; const at = mtDia0() - dias*86400000 + 18*3600e3;
  L.history.push({ id:'X', name:'Treino X — '+partes.join(' + '), at, duration:70, module:'lift', rpe:9, feel:'exausto', parts:partes, exercisesDone:[] }); ensureStats(); saveData(); })"""
async def assistente(b):
    print('6. Meta Assistente considera a modalidade do dia')
    ctx = await b.new_context(viewport={'width':393,'height':873}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    # quinta 03/12: corrida no plano, musculação descansa (plano seg/qua/sex); bíceps treinado pesado ontem
    pg, err = await pagina(ctx, 'ma1', tempo='2026-12-03T08:00:00-03:00', op="{diasLift:[1,3,5], diasRun:[2,4], semanas:2}")
    await pg.evaluate(PESADO, [1, ['Bíceps','Costas']])
    r = await pg.evaluate("({ ctx: (()=>{ const c = mtContextoHoje(); return { liftHoje:c.liftHoje, runHoje:c.runHoje, geral:c.descansoGeral, rec:c.recuperando.map(o=>o.g) }; })(), t: fatigueInsight() || '' })")
    confere('dia só de corrida com bíceps em recuperação: nada de "aumentar a carga" no bíceps', 'carga' not in r['t'].lower() and 'bíceps' not in r['t'].lower(), r)
    # pernas pesadas ontem + corrida hoje: fala da recuperação explicando a relação com a corrida
    await pg.evaluate(PESADO, [1, ['Pernas','Glúteos']])
    r = await pg.evaluate("fatigueInsight() || ''")
    confere('pernas em recuperação + corrida hoje: orientação ligada à corrida (sem carga)', 'corrida' in r.lower() and 'carga' not in r.lower(), r)
    await pg.close()
    # sexta 04/12: musculação no plano (treino C) — carga só se o grupo em recuperação estiver no treino de hoje
    pg, err = await pagina(ctx, 'ma2', tempo='2026-12-04T08:00:00-03:00', op="{diasLift:[1,3,5], diasRun:[2,4], semanas:2}")
    partes = await pg.evaluate("(state.modules.lift.plan.workouts.find(w=>w.dayIdx===5)||{}).parts || []")
    await pg.evaluate(PESADO, [1, [partes[0]]])
    r = await pg.evaluate("fatigueInsight() || ''")
    confere(f'dia de musculação com {partes[0]} no treino e em recuperação: orientação de carga', 'carga' in r.lower(), [partes, r])
    await pg.close()
    # domingo 06/12: descanso geral (nenhuma modalidade no plano)
    pg, err = await pagina(ctx, 'ma3', tempo='2026-12-06T08:00:00-03:00', op="{diasLift:[1,3,5], diasRun:[2,4], semanas:2}")
    await pg.evaluate(PESADO, [1, ['Bíceps','Costas']])
    r = await pg.evaluate("({ geral: mtContextoHoje().descansoGeral, t: fatigueInsight() || '' })")
    confere('descanso geral: fala de descanso, sem orientar carga', r['geral'] and 'descanso' in r['t'].lower() and 'aumentar a carga' not in r['t'].lower(), r)
    confere('sem erros de página (assistente)', not [e for e in err if not any(i in e for i in IGNORA)], err)
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        quais = os.environ.get('SO', '')
        for f in [fit, sessao, semana, botoes, conquistas, assistente]:
            if quais and f.__name__ not in quais.split(','): continue
            try: await f(b)
            except Exception as e: confere(f'{f.__name__}: execução sem exceção', False, repr(e)[:600])
        await b.close()
    print(f'\nRC 18 · Etapa 1: {ok} ok, {fal} falha(s)')
asyncio.run(main())
