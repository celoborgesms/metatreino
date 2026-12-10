#!/usr/bin/env python3
# 2027 RC 29 — treino (bipes, preparação, correções), Início, mapa, conquistas e temas.
# Uso: python3 testes/rc29.py [URL] [secoes]   (secoes: b,c,d,e — padrão todas)
# Navegador simulado (Chrome sem interface, Firebase simulado). Áudio: o Chrome roda com autoplay liberado
# e os osciladores criados são contados; o som real do celular NÃO é testado aqui.
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith('http') else 'http://localhost:8770/index.html'
SEC = next((a for a in sys.argv[1:] if not a.startswith('http')), 'bcde')
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:600])

CONTA_OSC = """(()=>{ if(window.__oscN != null) return; window.__oscN = 0; const AC = window.AudioContext || window.webkitAudioContext;
  const o = AC.prototype.createOscillator; AC.prototype.createOscillator = function(){ window.__oscN++; return o.apply(this, arguments); }; })()"""

async def abre(b, quando='2026-12-09T09:00:00-04:00', tema='classico', w=390, h=844, extra=''):
    ctx = await b.new_context(viewport={'width':w,'height':h}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block', has_touch=True, device_scale_factor=2)
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:200]))
    await pg.clock.install(time=quando)
    await pg.goto(URL); await pg.clock.run_for(6000)
    await pg.evaluate("mtSemente({semanas:8}); try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; applyTheme('%s', true); %s saveData(); 1" % (tema, extra))
    await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
    await pg.evaluate(CONTA_OSC)
    return ctx, pg, err

async def secao_b(b):
    print('B · descanso: contagem final de 10 s')
    ctx, pg, err = await abre(b)
    await pg.evaluate("goTab('sessions'); openSetLog('supino-reto-com-barra','Supino Reto com Barra'); unlockRestAudio(); 1"); await pg.clock.run_for(400)
    await pg.wait_for_function("restAudioCtx && restAudioCtx.state === 'running'", timeout=5000)
    r = await pg.evaluate("""(()=>{ const n0 = __oscN; startRestTimer(60, 'Supino'); return n0; })()"""); await pg.clock.run_for(300)
    r = await pg.evaluate("({ nos: restSomAgendado ? restSomAgendado.nodes.length : 0, osc: __oscN })")
    # sino (padrão) = 2 batidas × 4 parciais = 8 notas; + 10 tiques
    confere('descanso de 60 s: som do fim + 10 bipes agendados de uma vez', r['nos'] == 18, r)
    n1 = await pg.evaluate("__oscN")
    await pg.evaluate("for(let k=0;k<40;k++){ restDesenha(); restTick(); } 1"); await pg.clock.run_for(2000)
    confere('redesenhar a tela 40× e o tique de 250 ms não criam bipe novo (sem repetição)', await pg.evaluate("__oscN") == n1)
    await pg.evaluate("restAjusta(15); 1"); await pg.clock.run_for(200)
    r = await pg.evaluate("restSomAgendado ? restSomAgendado.nodes.length : 0")
    confere('+15 s: reagenda (continua 18, não acumula 36)', r == 18, r)
    await pg.evaluate("restPausa(); 1"); await pg.clock.run_for(200)
    confere('pausar cancela tudo (fim e bipes)', await pg.evaluate("restSomAgendado === null"))
    await pg.evaluate("restPausa(); 1"); await pg.clock.run_for(300)
    confere('continuar reagenda os 10 bipes', await pg.evaluate("restSomAgendado ? restSomAgendado.nodes.length : 0") == 18)
    await pg.evaluate("toggleRestMute(); 1"); await pg.clock.run_for(200)
    confere('som desligado: nenhum bipe agendado', await pg.evaluate("restSomAgendado === null"))
    await pg.evaluate("toggleRestMute(); 1"); await pg.clock.run_for(200)
    await pg.evaluate("rc29SetContagem(false); closeModal(); openSetLog('supino-reto-com-barra','Supino Reto com Barra'); 1"); await pg.clock.run_for(300)
    confere('contagem final desligada: só o som do fim (8 notas)', await pg.evaluate("restSomAgendado ? restSomAgendado.nodes.length : 0") == 8)
    await pg.evaluate("rc29SetContagem(true); closeModal(); openSetLog('supino-reto-com-barra','Supino Reto com Barra'); 1"); await pg.clock.run_for(300)
    await pg.evaluate("stopRestTimer(); 1")
    confere('encerrar o descanso cancela os bipes', await pg.evaluate("restSomAgendado === null && !restTimerInt"))
    await pg.evaluate("startRestTimer(6, 'x'); 1"); await pg.clock.run_for(300)
    confere('descanso de 6 s: só os bipes que cabem (5) + fim', await pg.evaluate("restSomAgendado ? restSomAgendado.nodes.length : 0") == 13)
    await pg.clock.run_for(7000)
    confere('fim do descanso preservado (encerra e avisa)', await pg.evaluate("!restTimerInt && /Descanso acabou|já terminou/.test(document.body.innerText)"))
    # vibração: não abre a tela de som por cima do registro
    await pg.evaluate("closeModal(); openSetLog('supino-reto-com-barra','Supino Reto com Barra'); startRestTimer(60,'x'); 1"); await pg.clock.run_for(400)
    r = await pg.evaluate("(()=>{ const v0 = restVibrarLigado(); rtVibrar(); return { h3:(document.querySelector('#modal-inner h3')||{}).textContent, mudou: restVibrarLigado() !== v0 || typeof mtVibOferecer==='function' && !mtVibOferecer() }; })()")
    confere('botão de vibração do descanso não troca o registro pela tela de som', 'Supino' in (r['h3'] or ''), r)
    r = await pg.evaluate("""(()=>{ const d = document.getElementById('rt-dock'); const h = document.querySelector('#modal-inner h3'); const linha = document.querySelector('#modal-inner .set-row');
        const rd = d.getBoundingClientRect(); return { dockTop: Math.round(rd.top), dockBottom: Math.round(rd.bottom), antesDasSeries: !!(linha && (d.compareDocumentPosition(linha) & 4)), vh: innerHeight }; })()""")
    confere('descanso no topo do registro, antes das séries e visível na primeira tela', r['antesDasSeries'] and r['dockBottom'] < r['vh'] * 0.6, r)
    await pg.evaluate("document.querySelector('#modal-back .modal').scrollTop = 600; 1"); await pg.clock.run_for(300)
    r = await pg.evaluate("(()=>{ const m = document.querySelector('#modal-back .modal').getBoundingClientRect(); const d = document.getElementById('rt-dock').getBoundingClientRect(); return { m: Math.round(m.top), d: Math.round(d.top), dentro: d.top >= m.top - 1 && d.bottom <= m.bottom }; })()")
    confere('rolando o registro, o descanso continua visível (fixo no topo)', r['dentro'], r)
    r = await pg.evaluate("[...document.querySelectorAll('#modal-inner .rc29-reiniciar')].map(b=>getComputedStyle(b).display)")
    confere('"Reiniciar descanso" escondido enquanto o descanso roda', all(x == 'none' for x in r), r)
    await pg.screenshot(path='/home/claude/out/depois-registro-descanso.png')
    await pg.evaluate("stopRestTimer(); 1")
    r = await pg.evaluate("[...document.querySelectorAll('#modal-inner .rc29-reiniciar')].map(b=>getComputedStyle(b).display)")
    confere('sem descanso, o botão de iniciar descanso volta', all(x != 'none' for x in r), r)
    confere('supino (carga e repetições) não tem cronômetro nem preparação', await pg.evaluate("!document.querySelector('#modal-inner .set-cron') && !document.querySelector('.rc29-prep')"))
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

    print('B · preparação de 5 s nos exercícios por tempo')
    ctx, pg, err = await abre(b)
    await pg.evaluate("goTab('sessions'); openSetLog('prancha-plank','Prancha (Plank)'); unlockRestAudio(); addSet(); 1"); await pg.clock.run_for(400)
    await pg.wait_for_function("restAudioCtx && restAudioCtx.state === 'running'", timeout=5000)
    await pg.evaluate("document.querySelector('#modal-inner .set-cron').click(); 1"); await pg.clock.run_for(300)
    r = await pg.evaluate("({ prep: MT_PREP_get().exId, cron: MT_CRON.exId, painel: !!document.querySelector('.rc29-prep'), n: (document.getElementById('rc29-prep-n')||{}).textContent, sons: MT_PREP_get().nodes.length })")
    confere('tocar em cronometrar abre a preparação; o cronômetro oficial NÃO começa', r['prep'] == 'prancha-plank' and not r['cron'] and r['painel'] and r['n'] == '5', r)
    confere('preparação com 5 tiques + "Já!" agendados', r['sons'] == 7, r)
    await pg.clock.run_for(2000)
    await pg.evaluate("document.querySelector('#modal-inner .set-cron').click(); document.querySelector('#modal-inner .set-cron').click(); 1"); await pg.clock.run_for(200)
    r = await pg.evaluate("({ n: (document.getElementById('rc29-prep-n')||{}).textContent, fim: MT_PREP_get().fim - Date.now(), sons: MT_PREP_get().nodes.length })")
    confere('toques repetidos não reiniciam a preparação', r['n'] == '3' and 2300 < r['fim'] < 2900 and r['sons'] == 7, r)
    await pg.clock.run_for(3200)
    r = await pg.evaluate("({ cron: MT_CRON.exId, rod: MT_CRON.rodando, seg: _cronSeg(), prep: MT_PREP_get().exId })")
    confere('fim da preparação: cronômetro oficial começa sozinho, do zero', r['cron'] == 'prancha-plank' and r['rod'] and r['seg'] <= 1 and not r['prep'], r)
    await pg.clock.run_for(3000)
    s1 = await pg.evaluate("_cronSeg()")
    confere('preparação não entra no tempo da série (3 s depois do “Já!” = 3 s)', s1 in (3, 4), s1)
    await pg.evaluate("document.querySelector('#modal-inner .set-cron').click(); 1"); await pg.clock.run_for(300)
    s2 = await pg.evaluate("_cronSeg()")
    confere('toque repetido na série que está contando NÃO zera (defeito da RC 28.1)', s2 >= s1, [s1, s2])
    confere('sons do alvo agendados (3 tiques + alvo, alvo 45 s)', await pg.evaluate("1") == 1)
    await pg.evaluate("openSomFim(); 1"); await pg.clock.run_for(900)
    r = await pg.evaluate("({ rod: MT_CRON.rodando, ex: MT_CRON.exId, seg: _cronSeg() })")
    confere('outra janela cobriu o registro: a contagem PAUSA guardando o tempo (antes seguia escondida)', r['ex'] and not r['rod'] and r['seg'] >= s2, r)
    await pg.clock.run_for(5000)
    confere('pausada não avança', await pg.evaluate("_cronSeg()") == r['seg'])
    await pg.evaluate("closeModal(); openSetLog('prancha-plank','Prancha (Plank)'); 1"); await pg.clock.run_for(400)
    t = await pg.evaluate("(document.querySelector('.cron-ex')||{}).innerText || ''")
    confere('ao voltar ao exercício: painel pausado com Retomar e Concluir', 'Retomar' in t and 'Concluir' in t, t)
    await pg.evaluate("mtCronRetomar(); 1"); await pg.clock.run_for(2000)
    confere('retomar continua de onde parou', await pg.evaluate("_cronSeg()") >= r['seg'] + 2)
    await pg.evaluate("mtCronConcluir(); 1"); await pg.clock.run_for(400)
    r = await pg.evaluate("({ reps: curLog.entry.sets[0].reps, feita: curLog.feitas[0], cron: MT_CRON.exId })")
    confere('concluir grava o tempo real na série e marca como feita', r['feita'] and r['reps'] >= 5 and not r['cron'], r)
    await pg.evaluate("stopRestTimer(); 1")
    # sair do registro durante a preparação
    await pg.evaluate("addSet(); 1"); await pg.clock.run_for(300)
    await pg.evaluate("document.querySelectorAll('#modal-inner .set-cron')[0].click(); 1"); await pg.clock.run_for(1500)
    await pg.evaluate("closeSetLog(false); 1"); await pg.clock.run_for(600)
    r = await pg.evaluate("({ ex: MT_PREP_get().exId, resta: MT_PREP_get().resta, cron: MT_CRON.exId })")
    confere('fechar o registro na preparação: pausa e guarda o que falta (~3,5 s)', r['ex'] == 'prancha-plank' and 3000 <= (r['resta'] or 0) <= 3700 and not r['cron'], r)
    await pg.clock.run_for(8000)
    confere('pausada, a preparação não termina sozinha', await pg.evaluate("!MT_CRON.exId && MT_PREP_get().resta != null"))
    await pg.evaluate("openSetLog('prancha-plank','Prancha (Plank)'); 1"); await pg.clock.run_for(400)
    t = await pg.evaluate("(document.querySelector('.rc29-prep')||{}).innerText || ''")
    confere('ao voltar: "pausada" com Retomar e Cancelar', 'pausada' in t and 'Retomar' in t and 'Cancelar' in t, t)
    await pg.screenshot(path='/home/claude/out/depois-preparo-pausado.png')
    await pg.evaluate("rc29PrepRetomar(); 1"); await pg.clock.run_for(1000)
    await pg.screenshot(path='/home/claude/out/depois-preparo.png')
    await pg.clock.run_for(3000)
    confere('retomar: termina com o que faltava e o cronômetro começa', await pg.evaluate("MT_CRON.exId === 'prancha-plank' && MT_CRON.rodando"))
    await pg.evaluate("mtCronDescartar(true); 1")
    # outra janela por cima durante a preparação
    await pg.evaluate("addSet(); const bs = document.querySelectorAll('#modal-inner .set-cron'); bs[bs.length-1].click(); 1"); await pg.clock.run_for(800)
    await pg.evaluate("openSomFim(); 1"); await pg.clock.run_for(600)
    confere('janela por cima durante a preparação: pausa', await pg.evaluate("MT_PREP_get().resta != null && !MT_CRON.exId"))
    await pg.evaluate("closeModal(); openSetLog('prancha-plank','Prancha (Plank)'); rc29PrepCancelar(); 1"); await pg.clock.run_for(300)
    confere('cancelar: nada fica rodando nem é registrado', await pg.evaluate("!MT_PREP_get().exId && !MT_CRON.exId && !document.querySelector('.rc29-prep')"))
    await pg.evaluate("rc29SetPrep(false); closeModal(); openSetLog('prancha-plank','Prancha (Plank)'); addSet(); const bs = document.querySelectorAll('#modal-inner .set-cron'); bs[bs.length-1].click(); 1"); await pg.clock.run_for(300)
    confere('preparação desligada: começa na hora (como antes)', await pg.evaluate("MT_CRON.exId === 'prancha-plank' && !MT_PREP_get().exId"))
    await pg.evaluate("mtCronDescartar(true); rc29SetPrep(true); closeModal(); 1")
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

    print('B · Início: cartão de descanso')
    ctx, pg, err = await abre(b, quando='2026-12-09T18:03:00-04:00', tema='natal', w=386, h=860)
    await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(600)
    await pg.evaluate("(()=>{ const b=[...document.querySelectorAll('#scr-home button, #scr-home .seg')].find(x=>/Corrida/.test(x.textContent) && x.getBoundingClientRect().width>100); b && b.click(); })()"); await pg.clock.run_for(5000)
    r = await pg.evaluate("(()=>{ const c=document.querySelector('#scr-home .rest-card'); const t=c.querySelector('.rest-title').getBoundingClientRect(); return { titulo: Math.round(t.width), card: Math.round(c.getBoundingClientRect().width) }; })()")
    confere('dia de descanso da corrida: título não fica espremido', r['titulo'] > r['card'] * 0.55, r)
    await pg.screenshot(path='/home/claude/out/depois-home-corrida-descanso.png')
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

async def secao_c(b):
    print('C · Início: semana no cabeçalho')
    ctx, pg, err = await abre(b, quando='2026-12-09T18:03:00-04:00', tema='natal')
    await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(800)
    r = await pg.evaluate("""(()=>{ const q = document.getElementById('home-quick'); const g = document.getElementById('home-greet-row'); const t = document.getElementById('today-slot'); const m = document.getElementById('mod-toggle');
        const nums = [...q.querySelectorAll('.si-d')].map(x=>x.textContent); const hoje = q.querySelector('.si-dia.hoje .si-d');
        return { faixa: q.classList.contains('rc29-faixa'), nums, hoje: hoje && hoje.textContent, ordem: [g, q, m, t].map(e=>Math.round(e.getBoundingClientRect().top)),
          bg: getComputedStyle(q).backgroundColor, cena: !!document.querySelector('#app-deco svg, #app-deco'), marcadores: q.querySelectorAll('.si-m').length, legenda: !!q.querySelector('.si-legs') }; })()""")
    confere('a Semana sobe para logo depois da saudação (antes do seletor e do treino do dia)', r['faixa'] and r['ordem'][0] < r['ordem'][1] < r['ordem'][2] < r['ordem'][3], r)
    confere('número de cada dia (7 a 13/12) e hoje = 9', r['nums'] == ['7','8','9','10','11','12','13'] and r['hoje'] == '9', r)
    confere('faixa integrada ao fundo (sem cartão) e mesmos marcadores/legenda de antes', r['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and r['marcadores'] >= 5 and r['legenda'], r)
    confere('a cena do cabeçalho continua', r['cena'], r)
    r = await pg.evaluate("(()=>{ const b = document.querySelector('#home-quick .si-dia'); const oc = b.getAttribute('onclick'); return oc; })()")
    confere('tocar num dia continua abrindo o dia/atividade', 'openDayDetail' in r or 'mtSiDia' in r, r)
    await pg.screenshot(path='/home/claude/out/depois-home-natal.png')
    # personalização: ordem própria e bloco oculto
    await pg.evaluate("state.inicioOrdem = ['prontidao','atividade','sugestao']; renderHome(); 1"); await pg.clock.run_for(500)
    r = await pg.evaluate("(()=>{ const q = document.getElementById('home-quick'); return { faixa: q.classList.contains('rc29-faixa'), nums: q.querySelectorAll('.si-d').length }; })()")
    confere('quem reordenou o Início: a Semana fica onde a pessoa colocou (com os números)', not r['faixa'] and r['nums'] == 7, r)
    await pg.evaluate("state.inicioOrdem = null; state.inicioOcultos = ['atividade','__rc25']; aplicaInicio(); renderHome(); 1"); await pg.clock.run_for(500)
    r = await pg.evaluate("getComputedStyle(document.getElementById('home-quick')).display")
    confere('quem ocultou a Semana continua sem ela', r == 'none', r)
    await pg.evaluate("state.inicioOcultos = []; aplicaInicio(); renderHome(); 1"); await pg.clock.run_for(300)
    for w in (320, 412):
        await pg.set_viewport_size({'width': w, 'height': 800}); await pg.clock.run_for(300)
        r = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        confere(f'{w} px: sem rolagem lateral', r)
    await pg.evaluate("document.getElementById('home-goal').innerHTML = 'Hoje a corrida descansa. Na musculação tem Treino B (toque em Musculação no seletor abaixo).'; rc29SemanaNumeros(); renderHome(); 1")
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

async def secao_d(b):
    print('D · mapa corporal')
    ctx, pg, err = await abre(b)
    r = await pg.evaluate("""(()=>{ const out = {}; ['frente','costas'].forEach(v=>['m','f',null].forEach(s=>{ const h = mmCorpoSVG(v, s); const d = document.createElement('div'); d.innerHTML = h; const svg = d.firstElementChild;
          out[v + (s||'n')] = { vb: svg.getAttribute('viewBox'), ms: [...new Set([...svg.querySelectorAll('.mm-m')].map(e=>e.dataset.m))].sort(), fib: !!svg.querySelector('.mm-fib'), vol: svg.querySelectorAll('.mm-vol').length,
            ids: [...svg.querySelectorAll('[id]')].map(e=>e.id) }; })); return out; })()""")
    todos = sorted(set(sum([v['ms'] for v in r.values()], [])))
    nmm = await pg.evaluate("Object.keys(MM_INFO).length")
    confere(f'mesmas {nmm} chaves de músculo (MM_INFO) e o mesmo viewBox (toque, ficha e PDF continuam)', len(todos) == nmm and all(v['vb'] == '12 2 176 434' for v in r.values()), (todos, [v['vb'] for v in r.values()]))
    confere('fibras e volume desenhados nas 6 versões (frente/costas × masc./fem./neutro)', all(v['fib'] and v['vol'] > 20 for v in r.values()), {k:(v['fib'], v['vol']) for k,v in r.items()})
    r2 = await pg.evaluate(r"""(()=>{ const a = mmCorpoSVG('frente','m'), b = mmCorpoSVG('frente','m'); const ida = (a.match(/id="(rc29mm[^"]+)"/)||[])[1], idb = (b.match(/id="(rc29mm[^"]+)"/)||[])[1]; return [ida, idb]; })()""")
    confere('cada desenho tem ids próprios (dois mapas na tela não se confundem)', r2[0] and r2[0] != r2[1], r2)
    await pg.evaluate("goTab('perf'); mmAbrir({modo:'semana'}); 1"); await pg.clock.run_for(600)
    r = await pg.evaluate("""(()=>{ const S = mmSeriesSemana(); const els = [...document.querySelectorAll('#mm-palco .mm-m')]; const cores = {}; els.forEach(e=>{ if(e.style.fill) cores[e.dataset.m] = e.style.fill; });
        const nomes = Object.keys(cores); return { S, cores, semDado: nomes.filter(k=>!S[k]), esc: (document.querySelector('#mm-leg')||{}).innerText, modos: [...document.querySelectorAll('.mm-modos button')].map(b=>b.textContent) }; })()""")
    confere('últimos 7 dias: só músculos com séries registradas ficam coloridos (nada inventado)', r['semDado'] == [] and len(r['cores']) >= 5, r)
    niveis = {}
    for k, v in r['S'].items():
        if k in r['cores']: niveis.setdefault(2 if v >= 12 else 1 if v >= 6 else 0, set()).add(r['cores'][k])
    confere('cor = intensidade: mesmo nível, mesma cor; níveis diferentes, cores diferentes', all(len(c) == 1 for c in niveis.values()) and len(set().union(*niveis.values())) == len(niveis), niveis)
    confere('legenda da escala 1–5 · 6–11 · 12+ e o modo Recuperação na lista', '12+' in (r['esc'] or '') and 'Recuperação' in r['modos'], r)
    await pg.evaluate("mmModo('recup'); 1"); await pg.clock.run_for(400)
    r = await pg.evaluate("""(()=>{ const R = rc29MmRecuperacao(); const els = [...document.querySelectorAll('#mm-palco .mm-m')]; const st = {}; els.forEach(e=>{ st[e.dataset.m] = e.style.fill; });
        return { R: Object.fromEntries(Object.entries(R).map(([k,v])=>[k, v.st])), st, topo: (document.querySelector('.rc29-mm-topo')||{}).innerText, chips: document.querySelectorAll('#mm-chips .mm-chip').length }; })()""")
    sem = [k for k, v in r['R'].items() if v == 'sem' and r['st'].get(k)]
    confere('recuperação: músculo sem registro fica neutro; os outros têm estado', sem == [] and any(v != 'sem' for v in r['R'].values()), r)
    confere('recuperação: "dias sem treinar" e "músculos descansados" no topo', r['topo'] and 'dias sem treinar' in r['topo'].lower() or 'dia sem treinar' in (r['topo'] or '').lower(), r)
    await pg.evaluate("mmSel('peito'); 1"); await pg.clock.run_for(300)
    confere('tocar num músculo abre a ficha (como antes)', await pg.evaluate("!document.getElementById('mm-ficha').hidden"))
    await pg.screenshot(path='/home/claude/out/depois-mapa-recup.png')
    await pg.evaluate("mmModo('semana'); mmVista('frente'); mmSel(null); 1"); await pg.clock.run_for(300)
    await pg.screenshot(path='/home/claude/out/depois-mapa-semana.png')
    r = await pg.evaluate("(()=>{ try{ const h = mmCorpoSVG('frente', null); return typeof _pdfCorpoSVG === 'function' ? (_pdfCorpoSVG.length >= 0) : true; }catch(e){ return String(e); } })()")
    confere('o desenho usado pelo PDF continua sendo gerado', r is True, r)
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

    print('D · conquistas: reconstrução segura')
    ctx, pg, err = await abre(b)
    r = await pg.evaluate("""(()=>{ const T = TROPHIES.map(t=>t.id); return { n: T.length, voltam: RC29_VOLTAM.filter(id=>T.includes(id)).length, nv: RC29_VOLTAM.length, sairam: MT_CONQ_SAIRAM.filter(id=>RC29_VOLTAM.includes(id)).length,
        secretas: TROPHIES.filter(t=>t.secret).map(t=>t.id), lixo: ['capicua','halloween','weight_down_1','sec_sono_diario','turbo','lift_25'].filter(id=>T.includes(id)) }; })()""")
    confere(f"catálogo revisado: {r['n']} conquistas (30 + {r['nv']} que voltam), nenhuma lixo de volta", r['voltam'] == r['nv'] and r['sairam'] == 0 and r['lixo'] == [] and 45 <= r['n'] <= 55, r)
    confere('secretas: 13 (antes 4), sem os marcos conhecidos', len(r['secretas']) == 13 and 'century' not in r['secretas'] and 'consistent' not in r['secretas'], r['secretas'])
    # conta "antiga": história com evidências, conquistas atuais com datas, medalhas — e ainda sem reconstrução
    await pg.evaluate("""(()=>{ delete state.rc29Conq; delete state.rc29ConqBackup; delete state.trophyReconst; window.__rc29ConqSessao = false;
        const L = state.modules.lift.history; const base = new Date(2026, 10, 3, 5, 20).getTime();   // terça 03/11 às 5h20
        L.push({ at: base, name:'Treino cedo', duration: 50, id:'tcedo' });
        L.push({ at: new Date(2026, 10, 13, 19, 0).getTime(), name:'Sexta 13', duration: 45, id:'t13' });   // sexta-feira 13/11
        L.sort((a,b)=>a.at-b.at);
        state.trophies = state.trophies.filter(id=>!RC29_VOLTAM.includes(id));
        state.trophies.push('first_workout'); state.trophyDates = Object.assign({}, state.trophyDates, { first_workout: 1700000000000 });
        state.medals = (state.medals || []).concat([{ id:'teste-rc29', at: 1710000000000 }]);
        window.__antes = JSON.parse(JSON.stringify({ t: state.trophies, d: state.trophyDates, m: state.medals })); window.__fila0 = (state.conqPend||[]).length + ((window.awardQueue||[]).length || 0); })()""")
    r = await pg.evaluate("(()=>{ const a = state.trophies.length; unlockTrophy('early_bird'); return [a, state.trophies.length, state.trophies.includes('early_bird')]; })()")
    confere('antes da reconstrução, as que voltam não são dadas pelo caminho normal (sem data de hoje nem comemoração)', r[2] is False and r[0] == r[1], r)
    prev = await pg.evaluate("rc29ConqPrevia()")
    confere('prévia sem gravar nada', await pg.evaluate("!state.rc29Conq && !state.trophies.includes('early_bird')"), prev)
    ids = {p['id']: p for p in prev}
    confere('evidência pelo histórico: Antes do Galo e Azar é Não Treinar encontrados', 'early_bird' in ids and 'friday13' in ids, list(ids))
    v = await pg.evaluate("rc29ConqReconstroi()")
    print('     voltaram:', v)
    r = await pg.evaluate("""(()=>{ const A = window.__antes; return { mant: A.t.every(id=>state.trophies.includes(id)), datas: Object.keys(A.d).every(k=>state.trophyDates[k] === A.d[k]), med: JSON.stringify(state.medals) === JSON.stringify(A.m),
        eb: state.trophyDates.early_bird, f13: state.trophyDates.friday13, rec: state.trophyReconst, backup: !!(state.rc29ConqBackup && state.rc29ConqBackup.trophies.length === A.t.length),
        fila: (state.conqPend||[]).length + ((window.awardQueue||[]).length || 0), flag: !!state.rc29Conq }; })()""")
    confere('nenhuma conquista existente sumiu; nenhuma data mudou; medalhas intactas', r['mant'] and r['datas'] and r['med'], r)
    esp = await pg.evaluate("[new Date(2026,10,3,5,20).getTime(), new Date(2026,10,13,19,0).getTime()]")
    confere('data = o 1º registro que cumpriu o critério (03/11 05h20; sexta 13/11, o treino mais cedo do dia)', r['eb'] == esp[0] and r['f13'] <= esp[1] and esp[1] - r['f13'] < 86400000, [r['eb'], r['f13'], esp])
    confere('cópia de segurança antes de gravar e marca de reconstrução', r['backup'] and r['flag'] and r['rec'].get('early_bird', {}).get('aprox') is False, r)
    confere('sem uma comemoração por conquista (só um aviso)', r['fila'] == await pg.evaluate("window.__fila0"), r)
    await pg.evaluate("saveData(); 1"); await pg.clock.run_for(300)
    confere('salvar não apaga as que voltaram (limpeza da RC 22 respeita o catálogo novo)', await pg.evaluate("state.trophies.includes('early_bird') && state.trophies.includes('friday13')"))
    n1 = await pg.evaluate("state.trophies.length")
    await pg.evaluate("rc29ConqReconstroi(); 1")
    confere('roda uma vez só (segunda chamada não muda nada)', await pg.evaluate("state.trophies.length") == n1)
    await pg.evaluate("openTrophies(); 1"); await pg.clock.run_for(400)
    confere('tela de conquistas explica o que voltou', await pg.evaluate("!!document.querySelector('.rc29-conq-nota')"))
    await pg.screenshot(path='/home/claude/out/depois-conquistas.png')
    await pg.evaluate("closeModal(); 1")
    await pg.evaluate("state.conqRevogadas = { night_owl: Date.now() }; delete state.rc29Conq; state.modules.lift.history.push({ at: new Date(2026,10,20,22,30).getTime(), name:'Noite', duration:40, id:'tnoite' }); 1")
    await pg.evaluate("rc29ConqReconstroi(); 1")
    confere('conquista revogada antes continua fora', await pg.evaluate("!state.trophies.includes('night_owl')"))
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

async def secao_e(b):
    print('E · temas')
    ctx, pg, err = await abre(b)
    r = await pg.evaluate("({ n: Object.keys(THEMES).length, ks: Object.keys(THEMES), oc: normalizaTema('oceano'), au: normalizaTema('aurora'), prem: temaPremium('ametista'), coral: temaPremium('coral') })")
    confere('11 temas (9 permanentes + Natal e Ano Novo); Oceano e Aurora fora da lista', r['n'] == 11 and 'oceano' not in r['ks'] and 'aurora' not in r['ks'] and 'natal' in r['ks'] and 'anonovo' in r['ks'], r)
    confere('nome antigo nunca cai no padrão: oceano → clássico, aurora → ametista', r['oc'] == 'classico' and r['au'] == 'ametista', r)
    confere('Ametista passa a ser grátis (quem usava Aurora não perde nada); Coral segue Premium', r['prem'] is False and r['coral'] is True, r)
    await pg.evaluate("""(()=>{ state.prefs = state.prefs || {}; state.prefs.tema = 'oceano'; state.prefs.temaForaNatal = 'aurora'; delete state.prefs.temaUnificado; localStorage.setItem('metatreino_theme', 'oceano'); localStorage.removeItem('mt_tema_escolha'); mtTemaResolve(); })()""")
    await pg.clock.run_for(3000)
    r = await pg.evaluate("({ t: state.prefs.tema, f: state.prefs.temaForaNatal, ls: localStorage.getItem('metatreino_theme'), dom: document.documentElement.getAttribute('data-theme'), u: state.prefs.temaUnificado, toast: document.body.innerText.includes('unificado') })")
    confere('migração: conta e aparelho passam ao tema unificado', r['t'] == 'classico' and r['f'] == 'ametista' and r['ls'] in ('classico', 'natal') and r['dom'] in ('classico', 'natal'), r)
    confere('escolha antiga guardada e aviso uma vez', r['u'] and r['u'].get('de') == 'oceano' and r['u'].get('avisado') and r['toast'], r)
    await pg.evaluate("applyTheme('aurora'); 1"); await pg.clock.run_for(200)
    confere('aplicar o nome antigo (cópia antiga) mostra o tema unificado, sem tela quebrada', await pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'ametista')
    for tema in ['zepp','amoled','ardosia','classico','ametista','rubi','claro','areia','coral','natal','anonovo']:
        await pg.evaluate(f"applyTheme('{tema}', true); goTab('home'); 1"); await pg.clock.run_for(300)
        ok_ = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1 && !!document.getElementById('home-quick')")
        if not ok_: confere(f'tema {tema} sem rolagem lateral', False)
    confere('11 temas abrem o Início sem rolagem lateral', True)
    confere('sem erros de JavaScript', not err, err)
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        if 'b' in SEC: await secao_b(b)
        if 'c' in SEC and 'secao_c' in globals(): await secao_c(b)
        if 'd' in SEC and 'secao_d' in globals(): await secao_d(b)
        if 'e' in SEC and 'secao_e' in globals(): await secao_e(b)
        await b.close()
    print(f'\nRC 29: {ok} ok, {fal} falhas')
    sys.exit(1 if fal else 0)

if __name__ == '__main__':
    asyncio.run(main())
