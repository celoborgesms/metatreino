#!/usr/bin/env python3
# 2027 RC 28 — Etapa B (lotes B1–B3): críticos, componentes compartilhados, Início e Treinos.
# Uso: python3 testes/rc28-visual.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
TEMAS = ['zepp','classico','amoled','aurora','oceano','rubi','ametista','ardosia','natal','anonovo','claro','areia','coral']
EMOJI = r"/\p{Extended_Pictographic}/u"
async def abre(b, uid, extra='', w=390, h=844):
    ctx = await b.new_context(viewport={'width':w,'height':h}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block', has_touch=True)
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:200]))
    await pg.clock.install(time='2026-12-06T10:00:00-03:00')   # domingo: descanso da musculação no plano de teste
    await pg.add_init_script("window.__MOCK_USER = {uid:'%s', displayName:'Marcelo Borges', email:'%s@example.com', emailVerified:true};%s" % (uid, uid, extra))
    await pg.goto(URL); await pg.clock.run_for(6000)
    await pg.evaluate("mtSemente({semanas:8}); try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; applyTheme('classico', true); saveData(); 1"); await pg.clock.run_for(1500)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
    return ctx, pg, err

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print('B1 · críticos')
        ctx, pg, err = await abre(b, 'v28a')
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(500)
        r = await pg.evaluate("""(()=>{ const c = document.querySelector('#perf-evo .evo-chips'); const cs = getComputedStyle(c); const ch = [...c.querySelectorAll('.nxchip')];
            c.scrollLeft = c.scrollWidth; const cr = c.getBoundingClientRect(); const u = ch[ch.length-1].getBoundingClientRect();
            return { ox: cs.overflowX, wrap: cs.flexWrap, n: ch.length, rola: c.scrollWidth > c.clientWidth, ultimoVisivel: u.right <= cr.right + 1 && u.left >= cr.left - 1, ultimo: ch[ch.length-1].textContent.trim() }; })()""")
        confere('C1 filtros da Evolução: uma linha que rola e chega ao último filtro', r['ox'] == 'auto' and r['wrap'] == 'nowrap' and r['rola'] and r['ultimoVisivel'] and r['n'] >= 4, r)
        await pg.evaluate("document.querySelector('#perf-evo .evo-chips .nxchip:last-child').click(); 1"); await pg.clock.run_for(300)
        confere('o último filtro pode ser escolhido', await pg.evaluate("document.querySelector('#perf-evo .evo-chips .nxchip:last-child').classList.contains('on')"))
        r = await pg.evaluate("""(()=>{ const R = state.modules.run; if(R && R.setup){ delete R.setup.terrain; }
            state.active = 'run'; goTab('plan'); const a = document.getElementById('plan-details').innerText; goTab('profile'); try{ pfVista('cfg'); cfgIr('treino'); }catch(e){} /* RC 29.2: o plano mora em Configurações (RC 30.2: categoria Treino e plano) */ const b2 = (document.getElementById('pf-plan-card')||{innerText:''}).innerText;
            state.active = 'lift'; return { plano:a, perfil:b2 }; })()""")
        confere('C2 nenhuma linha "undefined" no plano de corrida (Meu plano e Perfil)', 'undefined' not in r['plano'] and 'undefined' not in r['perfil'] and 'Duração' in r['plano'], r)
        r = await pg.evaluate("""(()=>{ const m = document.querySelector('meta[name=viewport]').content; const e = new Event('gesturestart', { cancelable:true, bubbles:true }); document.body.dispatchEvent(e);
            const ins = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]), select, textarea')].map(i=>parseFloat(getComputedStyle(i).fontSize));
            return { meta:m, gesto:e.defaultPrevented, toque:getComputedStyle(document.documentElement).touchAction, campos:[...new Set(ins)], n:ins.length }; })()""")
        confere('C3 zoom bloqueado: meta viewport (Android), gesto de pinça do iPhone, toque duplo', 'maximum-scale=1.0' in r['meta'] and 'user-scalable=no' in r['meta'] and r['gesto'] and r['toque'] == 'manipulation', r)
        confere('C3 todos os campos com 16 px (sem zoom automático do iPhone ao tocar)', r['n'] > 5 and r['campos'] == [16], r)
        r = await pg.evaluate("""(()=>{ const d = document.createElement('div'); d.className = 'leaflet-container'; document.body.appendChild(d); const e = new Event('gesturestart', { cancelable:true, bubbles:true }); d.dispatchEvent(e); d.remove(); return e.defaultPrevented; })()""")
        confere('o mapa do percurso continua com zoom próprio', r is False)

        print('B2 · componentes compartilhados')
        tot = {}
        for t in ('home','sessions','perf','history','challenges','profile','library'):
            await pg.evaluate(f"goTab('{t}'); 1"); await pg.clock.run_for(400)
            tot[t] = await pg.evaluate("""(()=>{ let n = 0; const ex = []; document.querySelectorAll('.screen.active *').forEach(e=>{ if(e.closest('svg')) return; const tx = [...e.childNodes].some(x=>x.nodeType===3 && x.textContent.trim()); if(!tx) return; const r = e.getBoundingClientRect(); if(!r.width) return; const fs = parseFloat(getComputedStyle(e).fontSize); if(fs < 10.9){ n++; ex.push(fs + ' ' + e.className + ' «' + e.textContent.trim().slice(0,16) + '»'); } }); return [n, ex.slice(0,4)]; })()""")
        soma = sum(v[0] for v in tot.values())
        confere('nenhum texto abaixo de 11 px nas 7 abas (fora dos números dos gráficos)', soma == 0, tot)
        await pg.evaluate("openTrophies(); 1"); await pg.clock.run_for(400)
        n = await pg.evaluate("""(()=>{ let n = 0; document.querySelectorAll('#modal-inner *').forEach(e=>{ if(e.closest('svg')) return; const tx = [...e.childNodes].some(x=>x.nodeType===3 && x.textContent.trim()); if(!tx) return; if(!e.getBoundingClientRect().width) return; if(parseFloat(getComputedStyle(e).fontSize) < 10.9) n++; }); return n; })()""")
        confere('Conquistas: nenhum texto abaixo de 11 px', n == 0, n)
        await pg.evaluate("closeModal(); goTab('library'); 1"); await pg.clock.run_for(400)
        r = await pg.evaluate("""(()=>{ const f = [...document.querySelectorAll('.screen.active .fav-btn')].find(x=>x.getBoundingClientRect().width); const r = f.getBoundingClientRect(); const a = getComputedStyle(f, '::after'); const ins = parseFloat(a.top) || 0;
            const ch = [...document.querySelectorAll('.screen.active .filter-chip')].find(x=>x.getBoundingClientRect().width).getBoundingClientRect().height; return { fav: Math.round(r.width - 2*ins), favDesenho: Math.round(r.width), chip: Math.round(ch) }; })()""")
        confere('estrela de favoritos: área de toque ≥ 40 px (desenho igual) · filtros com 36 px', r['fav'] >= 40 and r['chip'] >= 36, r)
        await pg.evaluate("goTab('profile'); 1"); await pg.clock.run_for(400)
        r = await pg.evaluate("""(()=>{ const o = document.querySelector('.screen.active .btn-outline'); if(!o) return null; const cs = getComputedStyle(o); return { bd: cs.borderTopColor, cor: cs.color, txt: getComputedStyle(document.body).color, pri: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() }; })()""")
        confere('botão secundário com contorno neutro (acento só na ação principal)', r and r['cor'] == r['txt'], r)
        r = await pg.evaluate("""(()=>{ const b = document.createElement('button'); b.className = 'btn btn-primary'; b.disabled = true; b.textContent = 'x'; document.querySelector('.screen.active').appendChild(b); const cs = getComputedStyle(b); const o = { op: +cs.opacity, pe: cs.pointerEvents, h: Math.round(b.getBoundingClientRect().height) }; b.remove(); return o; })()""")
        confere('estado desativado e altura padrão dos botões', r['op'] < .6 and r['pe'] == 'none' and r['h'] >= 46, r)
        r = await pg.evaluate("""(()=>{ const s = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(); return s; })()""")
        confere('clássico: cartões neutros (sem o verde de fundo)', '152,172,204' in r.replace(' ', ''), r)
        await ctx.close()

        print('B2 · ícones de estrutura no estilo emoji')
        ctx, pg, err = await abre(b, 'v28b', "localStorage.setItem('metatreino_estilo','colorido');")
        await pg.evaluate("goTab('sessions'); 1"); await pg.clock.run_for(800)
        r = await pg.evaluate("""(()=>{ const re = %s; const est = [...document.querySelectorAll('#scr-sessions button, #scr-sessions h1, #scr-sessions h2, #scr-sessions .card-icon, #scr-sessions .r28-chip')].filter(e=>e.getBoundingClientRect().width);
            const com = est.filter(e=>re.test(e.textContent)).map(e=>e.textContent.trim().slice(0,20)); return { sobrio: document.documentElement.classList.contains('sobrio'), n: est.length, com }; })()""" % EMOJI)
        confere('estilo emoji: botões, títulos e etiquetas de Treinos sem emoji (ícones de traço)', not r['sobrio'] and r['n'] > 5 and r['com'] == [], r)
        await pg.evaluate("toast('🎉 Treino salvo!'); 1"); await pg.clock.run_for(300)
        t = await pg.evaluate("[...document.querySelectorAll('#toast, .toast, [class*=toast]')].map(x=>x.textContent).join(' ')")
        confere('mensagens continuam com emoji (aviso)', '🎉' in t, t)
        await pg.evaluate("setEstiloIcones('linha'); 1"); await pg.clock.run_for(300)
        confere('trocar para o estilo minimalista continua funcionando', await pg.evaluate("document.documentElement.classList.contains('sobrio')"))
        await ctx.close()

        print('B3 · Início e Treinos')
        ctx, pg, err = await abre(b, 'v28c')
        await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(500)
        r = await pg.evaluate("""(()=>{ const c = document.querySelector('#today-slot .rest-card'); if(!c) return null; const a = [...c.querySelectorAll('.antic-card')];
            return { h: Math.round(c.getBoundingClientRect().height), treinos: a.length, umaLinha: a.length ? new Set(a.map(x=>Math.round(x.getBoundingClientRect().top))).size === 1 : false, divisor: getComputedStyle(c.querySelector('.rest-divider')).display }; })()""")
        confere('descanso compacto: ≤ 240 px, treinos para antecipar numa linha', r and r['h'] <= 240 and r['treinos'] >= 2 and r['umaLinha'] and r['divisor'] == 'none', r)
        await pg.evaluate("document.querySelector('#today-slot .antic-card').click(); 1"); await pg.clock.run_for(500)
        confere('antecipar treino continua abrindo a sessão', await pg.evaluate("!!document.querySelector('#scr-sessions.active, .screen.active .info-grid, #session-detail:not(.hidden)')"))
        r = await pg.evaluate("""(()=>{ goTab('home'); const m = document.getElementById('home-metrics'); const met = m && m.querySelector('.met[onclick*="add-weight"]');
            const linha = ()=>{ const l = [...document.querySelectorAll('#home-evo .sp-l')].find(x=>x.querySelector('[data-i="scale"]')); return l ? getComputedStyle(l).display !== 'none' : null; };
            const antes = (state.inicioOcultos||[]).slice(); const pesoK = INICIO_BLOCOS.find(b=>/add-weight/.test(b.sel||'')).k;
            state.inicioOcultos = inicioOcultos().concat([pesoK]); aplicaInicio(); renderHome(); const semBloco = linha();
            if(!state.weights || !state.weights.length) state.weights = [{ at:Date.now(), kg:80 }];
            state.inicioOcultos = inicioOcultos().filter(k=>k !== pesoK); aplicaInicio(); renderHome(); r28PesoUmaVez();
            const m2 = document.querySelector('#home-metrics .met[onclick*="add-weight"]'); const vis = !!(m2 && m2.offsetParent); const comBloco = linha();
            state.inicioOcultos = antes; aplicaInicio(); renderHome(); r28PesoUmaVez(); return { semBloco, comBloco, vis }; })()""")
        confere('peso aparece uma vez só: no "Seu progresso" quando o bloco Peso está oculto, e só no bloco quando ele aparece', r['semBloco'] is True and r['vis'] and r['comBloco'] is False, r)
        await pg.evaluate("goTab('sessions'); 1"); await pg.clock.run_for(600)
        r = await pg.evaluate("""(()=>{ const g = document.querySelector('#scr-sessions .info-grid'); return g ? { chips: [...g.querySelectorAll('.r28-chip')].map(c=>c.textContent.trim()), dia: /DIA/.test(g.textContent), h: Math.round(g.getBoundingClientRect().height) } : null; })()""")
        confere('treino do dia: 2 etiquetas ("min" e "exercícios"), sem o bloco "Dia" repetido', r and len(r['chips']) == 2 and r['chips'][0].endswith('min') and 'exercício' in r['chips'][1] and not r['dia'] and r['h'] <= 44, r)
        r = await pg.evaluate("""(()=>{ state.active = 'run'; goTab('sessions'); const ks = (state.modules.run.plan.workouts||[]).map(w=>w.k); try{ openSession(ks[0]); }catch(e){}
            const g = document.querySelector('#scr-sessions .info-grid'); const t = (document.getElementById('sessions-tag')||{}).textContent; const o = { chips: g ? [...g.querySelectorAll('.r28-chip')].map(c=>c.textContent.trim()) : [], tag: t }; state.active = 'lift'; return o; })()""")
        confere('corrida: etiquetas de tempo e distância; topo diz "Sessões · Corrida"', len(r['chips']) == 2 and 'km' in r['chips'][1] and r['tag'] == 'Sessões · Corrida', r)
        confere('sem erros de página', not err, err[:3])
        await ctx.close()


        print('B4 · Progresso, Histórico, Desafios, Biblioteca')
        ctx, pg, err = await abre(b, 'v28d')
        await pg.evaluate("goTab('library'); 1"); await pg.clock.run_for(500)
        r = await pg.evaluate("""(()=>{ const t = [...document.querySelectorAll('.screen.active .lx-tag')].find(x=>x.getBoundingClientRect().width); const cs = getComputedStyle(t); return { txt: t.textContent.trim(), bg: cs.backgroundColor, fs: parseFloat(cs.fontSize) }; })()""")
        confere('Biblioteca: equipamento vira complemento discreto (sem pílula repetida), ainda informado', r['txt'] and r['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and r['fs'] >= 11, r)
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(500)
        r = await pg.evaluate("""(()=>{ const d = [...document.querySelectorAll('#scr-perf .ch-tip')]; return { total: d.length, visiveis: d.filter(x=>x.offsetParent !== null).length }; })()""")
        confere('Progresso: a dica "Toque no gráfico" aparece uma vez só', r['total'] == 0 or r['visiveis'] == 1, r)
        r = await pg.evaluate("""(()=>{ const l = [...document.querySelectorAll('.screen.active .stat-lbl, .screen.active .stat-mini-lbl')]; return l.filter(x=>x.scrollWidth > x.clientWidth + 1).map(x=>x.textContent.trim()); })()""")
        confere('rótulos dos indicadores sem corte', r == [], r)
        await pg.evaluate("goTab('history'); 1"); await pg.clock.run_for(400)
        confere('Histórico: indicadores sem emoji solto (ícone de traço)', await pg.evaluate("![...document.querySelectorAll('.screen.active .stat-mini-emo')].some(e=>/\\p{Extended_Pictographic}/u.test(e.textContent))"))
        await ctx.close()

        print('B5 · Perfil, Assistente, modais e avisos')
        ctx, pg, err = await abre(b, 'v28e', "localStorage.setItem('metatreino_estilo','colorido');")
        await pg.evaluate("toast('primeiro aviso'); toast('segundo aviso'); 1"); await pg.clock.run_for(200)
        r = await pg.evaluate("""(()=>{ const t = [...document.querySelectorAll('#toast-wrap .toast')]; const w = document.getElementById('toast-wrap'); return { vis: t.filter(x=>getComputedStyle(x).display !== 'none').map(x=>x.textContent.trim()), dir: parseFloat(getComputedStyle(w).right) }; })()""")
        confere('um aviso por vez (o mais recente), afastado do botão do assistente', r['vis'] == ['segundo aviso'] and r['dir'] >= 70, r)
        await pg.evaluate("toast('Semana nova: troquei os acessórios e mantive seus exercícios principais para você evoluir a carga.'); 1")
        r = await pg.evaluate("(()=>{ const t = document.querySelector('#toast-wrap .toast:last-child'); const r = t.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; })()")
        confere('aviso longo quebra linha e entra sem sair da tela', r[0] >= 0 and r[1] <= r[2], r)
        await pg.evaluate("goTab('profile'); appConfirm('Começar do zero?', ()=>{}); 1"); await pg.clock.run_for(400)
        r = await pg.evaluate("""(()=>{ const i = document.querySelector('#modal-inner > div > div[style*="font-size:40px"]'); return i ? { emoji: /\\p{Extended_Pictographic}/u.test(i.textContent), ico: !!i.querySelector('.ico') } : null; })()""")
        confere('confirmação: ícone de traço no lugar do ⚠️ (estilo emoji)', r and not r['emoji'] and r['ico'], r)
        await pg.evaluate("try{ document.getElementById('appconfirm-cancel').click() }catch(e){ closeModal() }; goTab('profile'); openModal('delete-account'); 1"); await pg.clock.run_for(300)
        r = await pg.evaluate("""(()=>{ const b = document.getElementById('ex-abre'); const cs = getComputedStyle(b); return [cs.color, cs.backgroundColor]; })()""")
        confere('botão "Continuar com a exclusão" sólido e legível', r == ['rgb(255, 255, 255)', 'rgb(198, 40, 40)'], r)
        await pg.evaluate("closeModal(); goTab('home'); openAssistant(); 1"); await pg.clock.run_for(500)
        r = await pg.evaluate("""(()=>{ const s = document.getElementById('ma-sugs'); return s ? (getComputedStyle(s).maskImage || getComputedStyle(s).webkitMaskImage) : null; })()""")
        confere('sugestões do assistente: borda esmaecida mostra que a linha rola', r and 'gradient' in r, r)
        await ctx.close()

        print('B6 · temas')
        ctx, pg, err = await abre(b, 'v28f')
        for t in ('ardosia', 'natal', 'anonovo'):
            r = await pg.evaluate("""(t)=>{ applyTheme(t, true); const cs = getComputedStyle(document.documentElement); const rgb = h=>{ h = h.trim().replace('#',''); return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)); };
                const L = c=>{ const f = v=>{ v/=255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055,2.4); }; return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]); };
                const m = rgb(cs.getPropertyValue('--text-mute')); const s2 = cs.getPropertyValue('--surface-2').match(/[\\d.]+/g).map(Number); const bg = rgb(cs.getPropertyValue('--bg'));
                const sup = [0,1,2].map(i=>Math.round(s2[i]*s2[3] + bg[i]*(1-s2[3]))); const a = L(m), b2 = L(sup); return +(((Math.max(a,b2)+.05)/(Math.min(a,b2)+.05)).toFixed(2)); }""", t)
            confere(f'{t}: texto discreto sobre cartão com contraste ≥ 4,5', r >= 4.5, r)
        await ctx.close()

        print('Todos os temas e larguras: sem erros, sem nada para fora da tela')
        for tema in TEMAS:
            ctx, pg, err = await abre(b, 'v28t' + tema)
            await pg.evaluate(f"applyTheme('{tema}', true); 1")
            fora = []
            for t in ('home','sessions','perf','history','challenges','profile','library'):
                await pg.evaluate(f"goTab('{t}'); window.scrollTo(0,0); 1"); await pg.clock.run_for(300)
                if await pg.evaluate("document.scrollingElement.scrollWidth > innerWidth + 1"): fora.append(t)
            confere(f'tema {tema}: 7 abas sem rolagem lateral e sem erros', not fora and not err, [fora, err[:2]])
            await ctx.close()
        for w, h in ((320, 640), (412, 915)):
            ctx, pg, err = await abre(b, f'v28w{w}', '', w, h)
            fora = []
            for t in ('home','sessions','perf','history','challenges','profile','library'):
                await pg.evaluate(f"goTab('{t}'); 1"); await pg.clock.run_for(300)
                if await pg.evaluate("document.scrollingElement.scrollWidth > innerWidth + 1"): fora.append(t)
            confere(f'{w} px: 7 abas sem rolagem lateral e sem erros', not fora and not err, [fora, err[:2]])
            await ctx.close()
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
