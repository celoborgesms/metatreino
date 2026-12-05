#!/usr/bin/env python3
# 2027 RC 25.1 — revisão corretiva: temas (MetaTreino retirado, contraste), tema resolvido pela conta e abertura
# neutra (Natal só no tema Natal), aniversário, semana com 2+ atividades, indicador da aba Desafios, acabamento.
# Uso: python3 testes/rc251.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
TEMAS = ['zepp','aurora','classico','oceano','claro','amoled','rubi','areia','ametista','coral','ardosia','natal','anonovo']
DEZ = '2026-12-05T10:00:00-03:00'
LIMPA_APARELHO = "sessionStorage.clear(); Object.keys(localStorage).filter(k=>!/^__mock/.test(k)).forEach(k=>localStorage.removeItem(k)); 1"
ESTADO = "[document.documentElement.dataset.theme, !!document.querySelector('#mt-abertura.saz-temp'), (document.getElementById('mt-abertura')||{className:''}).className]"

async def ctx_novo(b, **kw):
    return await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block', **kw)
async def abre(ctx, uid, quando=DEZ, init='', espera=6000):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando); await pg.add_init_script((USER % (uid, uid) if uid else '') + init)
    await pg.goto(URL); await pg.clock.run_for(espera)
    return pg, err
async def fecha_tudo(pg):
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
async def escolhe_tema(pg, t):
    # um toque de verdade (como na tela de Aparência)
    await pg.evaluate(f"(()=>{{ const b = document.createElement('button'); b.id = 'tt-bt'; b.textContent = 'x'; b.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;width:80px;height:40px'; b.onclick = ()=>setTheme('{t}'); document.body.appendChild(b); return 1; }})()")
    await pg.click('#tt-bt'); await pg.evaluate("document.getElementById('tt-bt').remove(); 1"); await pg.clock.run_for(2500)
# reabre como "outro aparelho": só os dados da conta (Firebase simulado) ficam
async def reabre_outro_aparelho(pg, quando_ms=1300):
    await pg.evaluate(LIMPA_APARELHO); await pg.reload(); await pg.clock.run_for(quando_ms)
    cedo = await pg.evaluate(ESTADO); await pg.clock.run_for(6000)
    return cedo, await pg.evaluate(ESTADO)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

        print('1. Temas')
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251t', quando='2027-02-10T10:00:00-03:00', init="localStorage.setItem('metatreino_theme','esmeralda'); localStorage.setItem('metatreino_theme_uid','r251t');")
        confere('tema "MetaTreino" (esmeralda) não existe mais em nenhuma lista', await pg.evaluate("!THEMES.esmeralda && !TEMAS_GRATIS.includes('esmeralda') && !TEMAS_NOTURNOS.includes('esmeralda') && !TEMA_ORDEM_CAD.includes('esmeralda')"))
        confere('aparelho que estava no MetaTreino abre no Zepp (substituto)', await pg.evaluate("document.documentElement.dataset.theme") == 'zepp' and await pg.evaluate("localStorage.getItem('metatreino_theme')") in ('zepp', None))
        await pg.evaluate("state.prefs.tema = 'esmeralda'; state.prefs.temaForaNatal = 'esmeralda'; mtTemaMigra(); 1")
        confere('na conta: tema e "tema fora do Natal" = esmeralda viram zepp', await pg.evaluate("state.prefs.tema === 'zepp' && state.prefs.temaForaNatal === 'zepp'"))
        A = await pg.evaluate("""(()=>{ const T = %s; const out = {};
          const rgb = c=>{ const e = document.createElement('i'); e.style.color = c; document.body.appendChild(e); const m = getComputedStyle(e).color.match(/[\\d.]+/g).map(Number); e.remove(); return m.length > 3 ? m : [...m, 1]; };
          const mix = (a, b)=>[0,1,2].map(i=>a[i]*a[3] + b[i]*(1 - a[3]));
          const L = c=>{ const v = c.slice(0,3).map(x=>{ x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x + .055)/1.055, 2.4); }); return .2126*v[0] + .7152*v[1] + .0722*v[2]; };
          const K = (a, b)=>{ const l1 = L(a), l2 = L(b); return (Math.max(l1,l2) + .05)/(Math.min(l1,l2) + .05); };
          const lab = c=>{ let [r,g,b] = c.slice(0,3).map(x=>{ x /= 255; return x > .04045 ? Math.pow((x + .055)/1.055, 2.4) : x/12.92; }); const x = (r*.4124 + g*.3576 + b*.1805)/.95047, y = r*.2126 + g*.7152 + b*.0722, z = (r*.0193 + g*.1192 + b*.9505)/1.08883; const f = t=>t > .008856 ? Math.cbrt(t) : 7.787*t + 16/116; return [116*f(y) - 16, 500*(f(x) - f(y)), 200*(f(y) - f(z))]; };
          const dE = (a, b)=>{ const p = lab(a), q = lab(b); return Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]); };
          const antes = document.documentElement.getAttribute('data-theme');
          for(const t of T){ document.documentElement.setAttribute('data-theme', t); const cs = getComputedStyle(document.documentElement); const v = k=>rgb(cs.getPropertyValue('--' + k).trim());
            const bg = v('bg'), sf = mix(v('surface'), bg);
            out[t] = { dim:K(v('text-dim'), sf), mute:K(v('text-mute'), sf), pri:K(v('primary'), sf), onp:K(v('on-primary'), v('primary')), runLift:dE(v('run'), v('lift')) }; }
          document.documentElement.setAttribute('data-theme', antes); return out; })()""" % json.dumps(TEMAS))
        ruins = {t:{k:round(x,1) for k,x in v.items()} for t,v in A.items() if v['dim'] < 4.5 or v['mute'] < 4.5 or v['pri'] < 4.5}
        confere('13 temas: texto de apoio, cinza e destaque com contraste ≥ 4,5:1 (texto dos botões: navegador.py, nos elementos reais)', not ruins, ruins)
        perto = {t:round(v['runLift'],1) for t,v in A.items() if v['runLift'] < 50}
        confere('13 temas: cor da corrida bem diferente da musculação (ΔE ≥ 50)', not perto, perto)
        await ctx.close()

        print('2. Tema pela conta e abertura (dezembro)')
        # A) aluno que trocou para Ardósia; abre em OUTRO aparelho → nunca a abertura de Natal
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251a'); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500); await fecha_tudo(pg)
        confere('dezembro, conta nova: entra no Natal (regra da temporada)', await pg.evaluate("document.documentElement.dataset.theme") == 'natal')
        await escolhe_tema(pg, 'ardosia')
        confere('troca manual para Ardósia: vale e fica guardada como recusa da temporada', await pg.evaluate("document.documentElement.dataset.theme === 'ardosia' && state.prefs.tema === 'ardosia' && state.prefs.temaTemp.recusa === true"))
        cedo, fim = await reabre_outro_aparelho(pg)
        confere('outro aparelho: a abertura NÃO ganha a cena de Natal (Ardósia)', not cedo[1] and not fim[1], [cedo, fim])
        confere('outro aparelho: a abertura começa neutra', 'ab-neutra' in cedo[2], cedo)
        confere('outro aparelho: termina no Ardósia', fim[0] == 'ardosia', fim)
        # mesmo aparelho, reabrindo
        await pg.evaluate("sessionStorage.clear(); 1"); await pg.reload(); await pg.clock.run_for(1300)
        r = await pg.evaluate(ESTADO); await pg.clock.run_for(6000)
        confere('mesmo aparelho: Ardósia desde o começo e sem cena de Natal', r[0] == 'ardosia' and not r[1] and await pg.evaluate("document.documentElement.dataset.theme") == 'ardosia', r)
        await ctx.close()
        # B) aluno que continua no Natal → a cena aparece (no tema Natal)
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251b'); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500)
        cedo, fim = await reabre_outro_aparelho(pg)
        confere('aluno no Natal, outro aparelho: cena de Natal na abertura e tema Natal', cedo[1] and cedo[0] == 'natal' and fim[0] == 'natal', [cedo, fim])
        await ctx.close()
        # C) tema claro com recusa → abertura neutra clara
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251c'); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500); await fecha_tudo(pg)
        await escolhe_tema(pg, 'areia')
        await pg.evaluate("sessionStorage.clear(); 1"); await pg.reload(); await pg.clock.run_for(1000)
        r = await pg.evaluate(ESTADO); await pg.clock.run_for(6000)
        confere('tema claro (Areia): abertura neutra CLARA, sem Natal, termina no Areia', 'ab-neutra-clara' in r[2] and not r[1] and await pg.evaluate("document.documentElement.dataset.theme") == 'areia', r)
        # D) o "tema não pegava": escolha aplicada uns segundos depois do toque (carrossel), sem ativação do navegador
        await pg.mouse.click(5, 300); await pg.clock.run_for(5500)
        await pg.evaluate("setTheme('rubi'); 1"); await pg.clock.run_for(800)
        confere('escolha que chega até 8 s depois do toque (carrossel) conta como escolha da pessoa', await pg.evaluate("state.prefs.tema === 'rubi' && state.prefs.temaTemp.recusa === true"))
        await ctx.close()
        # E) antes de a conta responder: o Natal guardado no aparelho (sem confirmação da conta) não vira tema provisório
        ctx = await ctx_novo(b)
        pg = await ctx.new_page(); await pg.clock.install(time=DEZ)
        await pg.add_init_script("localStorage.setItem('metatreino_theme','natal');")
        segura = asyncio.Event()
        async def atrasa(route):
            await segura.wait(); await route.continue_()
        await pg.route('**/app.js*', atrasa)
        await pg.goto(URL, wait_until='commit'); await pg.wait_for_function("document.documentElement && document.documentElement.getAttribute('data-theme')")
        prim = await pg.evaluate("document.documentElement.getAttribute('data-theme')")
        segura.set()
        confere('tema provisório (antes da conta): não é o Natal sem confirmação da conta', prim and prim != 'natal', prim)
        await pg.evaluate("localStorage.setItem('mt_tema_conf','natal'); 1")
        segura.clear(); await pg.reload(wait_until='commit'); await pg.wait_for_function("document.documentElement && document.documentElement.getAttribute('data-theme')")
        prim2 = await pg.evaluate("document.documentElement.getAttribute('data-theme')"); segura.set()
        confere('…com a confirmação da conta neste aparelho, abre direto no Natal', prim2 == 'natal', prim2)
        await ctx.close()
        # F) reduzir movimento: a cena parada aparece só com o tema Natal
        ctx = await ctx_novo(b, reduced_motion='reduce')
        pg, err = await abre(ctx, 'r251f'); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(800)
        await pg.evaluate(LIMPA_APARELHO); await pg.reload(); await pg.clock.run_for(2500)
        confere('reduzir movimento + Natal: cena parada (sem animação) depois de a conta confirmar', await pg.evaluate("!!document.querySelector('#mt-saz-ov.ab-estatico') || window.__mtSazAbertura === 'parada'"))
        await ctx.close()

        print('3. Aniversário')
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251n'); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500); await fecha_tudo(pg)
        aniv = "(()=>{ const d = new Date(); state.user.profile.birth = '1996-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); state.user.profile.nickname = 'Marcelo'; goTab('sessions'); goTab('home'); return 1; })()"
        await pg.evaluate(aniv); await pg.clock.run_for(600)
        c = await pg.evaluate("(()=>{ const k = document.getElementById('card-birthday'); return { cls:k.className, txt:k.innerText, bal: /ellipse/.test(CENA.baloes) }; })()")
        confere('cartão novo (bd3) com nome e mensagem; balões trocados por bandeirinha', 'bd3-card' in c['cls'] and 'Marcelo' in c['txt'] and not c['bal'], c)
        confere('1ª vez no dia: com a apresentação animada', 'bd3-anim' in c['cls'], c['cls'])
        await pg.evaluate("document.getElementById('card-birthday').dataset.bd3 = ''; goTab('sessions'); goTab('home'); 1"); await pg.clock.run_for(400)
        confere('depois: sem repetir a animação (marcado na conta)', await pg.evaluate("!document.getElementById('card-birthday').classList.contains('bd3-anim') && state.prefs.bday.visto === true"))
        await pg.evaluate("mtAniversarioFechar(); goTab('sessions'); goTab('home'); 1"); await pg.clock.run_for(400)
        confere('fechar no ✕: some até o fim do dia', await pg.evaluate("getComputedStyle(document.getElementById('card-birthday')).display === 'none'"))
        confere('mensagem sem repetição a cada abertura (estado na conta: visto + fechado)', await pg.evaluate("state.prefs.bday.fechado === true && state.prefs.bday.ano === new Date().getFullYear()"))

        print('4. Semana com uma, duas e mais atividades')
        await pg.evaluate("""(()=>{ const D = 864e5, ini = mtSemanaIni(Date.now()), qua = ini + 2*D, h0 = mtDia0();
          const R = state.modules.run.history, Lh = state.modules.lift.history;
          R.push({ id:'w-r1', at:qua + 19*3600e3, name:'Rodagem leve', distance:4.2, duration:27, module:'run', activity:'corrida' });
          if(!Lh.some(h=>h.at >= qua && h.at < qua + D)) Lh.push({ id:'w-l1', at:qua + 7*3600e3, name:'Treino de pernas', duration:52, module:'lift' });
          R.push({ id:'w-r2', at:h0 + 7*3600e3, name:'Intervalado', distance:5.1, duration:32, module:'run', activity:'corrida' });
          R.push({ id:'w-r3', at:h0 + 8*3600e3, name:'Caminhada', distance:2, duration:25, module:'run', activity:'caminhada' });
          if(!Lh.some(h=>h.at >= h0 && h.at < h0 + D)) Lh.push({ id:'w-l2', at:h0 + 9*3600e3, name:'Treino extra', duration:40, module:'lift' });
          _siSel = null; mtSemanaCartao(); return 1; })()""")
        W = await pg.evaluate("(()=>{ const q = document.getElementById('home-quick'); const ds = [...q.querySelectorAll('.si-dia')]; return { multi: ds.map(d=>{ const m = d.querySelector('.si-duo, .com-cont'); if(!m) return ''; const c = m.querySelector('.si-cont'); return (m.classList.contains('si-duo') ? 'duo' : '') + (c ? c.textContent : ''); }), linhas:[...q.querySelectorAll('.si-linha')].map(l=>l.innerText.replace(/\\n/g,' ')), titulo:(q.querySelector('.si-lista-t')||{}).textContent, simples: q.querySelectorAll('.si-dia .si-m:not(.si-multi):not(.livre)').length, alto: q.getBoundingClientRect().height }; })()")
        confere('dia com 2 atividades: um marcador só (RC 26: círculo diagonal musculação/corrida), sem ícones amontoados', 'duo' in W['multi'], W['multi'])
        confere('dia com 3 atividades: marcador com "3" no canto e 3 linhas na lista (hoje aberto por padrão)', any(x.endswith('3') for x in W['multi']) and len(W['linhas']) == 3 and 'Hoje' in (W['titulo'] or ''), W)
        confere('linhas: modalidade, nome, situação e medida', any('Corrida' in l and 'Feito' in l and 'km' in l for l in W['linhas']) and any('Musculação' in l for l in W['linhas']), W['linhas'])
        confere('dias com uma atividade continuam com o ícone de sempre', W['simples'] >= 2, W)
        await pg.evaluate("(()=>{ const qua = [...document.querySelectorAll('#home-quick .si-dia')][2]; qua.click(); return 1; })()"); await pg.clock.run_for(200)
        q = await pg.evaluate("[...document.querySelectorAll('#home-quick .si-linha')].map(l=>l.innerText.replace(/\\n/g,' '))")
        confere('tocar na quarta (2 atividades) mostra as duas linhas: musculação e corrida 4,2 km', len(q) == 2 and any('Musculação' in l for l in q) and any('4,2 km' in l for l in q), q)
        ab = await pg.evaluate("""(()=>{ let r = null; const o = window.openHistoryEntry; window.openHistoryEntry = i=>{ r = { i, m: state.active, item: state.modules[state.active].history[i] }; }; const L = [...document.querySelectorAll('#home-quick .si-linha')].find(l=>/Corrida/.test(l.innerText)); L.click(); window.openHistoryEntry = o; return r ? { m:r.m, id:r.item && r.item.id } : null; })()""")
        confere('cada linha abre a SUA atividade (corrida → registro da corrida)', ab and ab['m'] == 'run' and ab['id'] == 'w-r1', ab)
        await pg.evaluate("switchModule('lift'); goTab('home'); 1"); await pg.clock.run_for(300)
        await pg.set_viewport_size({'width':320, 'height':740}); await pg.clock.run_for(200)
        x = await pg.evaluate("(()=>{ const q = document.getElementById('home-quick'); return { lado: document.documentElement.scrollWidth <= 320, corte: [...q.querySelectorAll('.si-l-t b, .si-st')].every(e=>e.scrollWidth <= e.clientWidth + 1) }; })()")
        confere('320 px: sem rolagem lateral e sem cortar modalidade/situação', x['lado'] and x['corte'], x)
        await pg.set_viewport_size({'width':390, 'height':844})
        t = await pg.evaluate("document.querySelector('#home-quick .si-legs').innerText")
        confere('feitos além do previsto aparecem como "extra" (não mais "4 de 2")', 'extra' in t, t)
        await ctx.close()

        print('5. Indicador da aba Desafios')
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251d'); await pg.evaluate("mtSemente({semanas:2})"); await pg.clock.run_for(1500); await fecha_tudo(pg)
        num = "(document.querySelector('.tab[data-tab=challenges] .cq-dot')||{}).textContent || ''"
        await pg.evaluate("state.conqPend = []; state.desafiosEncerrados = (state.desafiosEncerrados||[]).map(d=>Object.assign(d,{visto:true})); cqIndicadores(); 1")
        confere('desafio do mês novo: número 1 na aba', await pg.evaluate(num) == '1')
        await pg.evaluate("goTab('challenges'); 1"); await pg.clock.run_for(400)
        confere('entrar na aba: o número some e o "visto" vai para a conta', await pg.evaluate(num) == '' and await pg.evaluate("(state.prefs.chalVistos||[]).includes(eventoPrincipal().key)"))
        await pg.evaluate("goTab('home'); localStorage.removeItem('mt_chal_visto'); cqIndicadores(); 1")
        confere('apagar o dado do aparelho (sair da conta / outro aparelho): não volta', await pg.evaluate(num) == '')
        await pg.evaluate("state.conqPend.push({k:'t_nao_existe', tid:'nao_existe', kind:'trofeu', at:Date.now()}); state.conqPend.push({k:'t_sono_7', tid:'sono_7', kind:'trofeu', at:Date.now()}); state.conqPend.push({k:'sem_tid', kind:'trofeu', at:Date.now()}); cqIndicadores(); 1")
        await pg.evaluate("goTab('challenges'); 1"); await pg.clock.run_for(400)
        confere('fila: itens de conquistas que não existem mais saem (não podiam ser vistos)', await pg.evaluate("state.conqPend.length") == 0 and await pg.evaluate(num) == '')
        tid = await pg.evaluate("TROPHIES[0].id")
        await pg.evaluate(f"state.conqPend.push({{k:'t_{tid}', tid:'{tid}', kind:'trofeu', at:Date.now()}}); goTab('home'); goTab('challenges'); 1"); await pg.clock.run_for(400)
        nv = await pg.evaluate("(()=>{ const b = document.getElementById('chal-novidades'); return b ? b.innerText : ''; })()")
        confere('conquista nova de verdade: fica (não é apagada) e aparece em "Novidades" na própria aba', 'Novidades' in nv and await pg.evaluate(num) == '1', nv)
        await pg.evaluate("document.querySelector('#chal-novidades .chal-nov-l').click(); 1"); await pg.clock.run_for(400)
        await pg.evaluate("try{closeModal()}catch(e){}; goTab('home'); 1"); await pg.clock.run_for(200)
        confere('tocar na novidade: abre e o número zera', await pg.evaluate(num) == '' and await pg.evaluate("state.conqPend.length") == 0)
        await pg.evaluate("state.desafiosEncerrados = (state.desafiosEncerrados||[]).concat({key:'mes-2026-11', tema:{nome:'Novembro Ativo'}, visto:false}); cqIndicadores(); 1")
        confere('resumo de desafio encerrado não visto: conta 1', await pg.evaluate(num) == '1')
        await pg.evaluate("goTab('challenges'); 1"); await pg.clock.run_for(300)
        confere('…e aparece em "Novidades" na aba', 'Novembro Ativo' in await pg.evaluate("(document.getElementById('chal-novidades')||{}).innerText||''"))
        await pg.evaluate("openTrophies(); closeModal(); goTab('home'); 1"); await pg.clock.run_for(200)
        confere('ver o resumo: zera', await pg.evaluate(num) == '')
        confere('a bolinha antiga (#tab-dot-chal) nunca aparece (era um 2º indicador)', await pg.evaluate("(()=>{ const d = document.getElementById('tab-dot-chal'); if(!d) return true; d.classList.add('on'); const r = getComputedStyle(d).display === 'none'; d.classList.remove('on'); return r; })()"))
        confere('sem erros de página', not err, err)
        await ctx.close()

        print('6. Acabamento')
        ctx = await ctx_novo(b)
        pg, err = await abre(ctx, 'r251v'); await pg.evaluate("mtSemente({semanas:6})"); await pg.clock.run_for(1500); await fecha_tudo(pg)
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(500)
        f = await pg.evaluate("(()=>{ const e = document.querySelector('.stat-val, .stat-mini-val'); return e ? getComputedStyle(e).fontFamily : ''; })()")
        confere('números dos cartões na fonte do app (não mais a fonte de código)', 'Mono' not in f, f)
        r = await pg.evaluate("(()=>{ const c = document.querySelector('#perf-evo .evo-chips'); return c ? [getComputedStyle(c).flexWrap, c.getBoundingClientRect().height] : null; })()")
        confere('Evolução: opções de gráfico em uma linha', r is None or (r[0] == 'nowrap' and r[1] < 60), r)
        for w in (320, 360):
            await pg.set_viewport_size({'width':w, 'height':740})
            for aba in ('home','sessions','perf','challenges','profile'):
                await pg.evaluate(f"goTab('{aba}'); 1"); await pg.clock.run_for(250)
                x = await pg.evaluate("document.documentElement.scrollWidth")
                confere(f'{w}px · {aba}: sem rolagem lateral', x <= w, x)
        confere('sem erros de página', not err, err)
        await b.close()
    print(f'\nRC25.1: {ok} ok, {fal} falha(s)'); sys.exit(1 if fal else 0)
asyncio.run(main())
