#!/usr/bin/env python3
# 2027 RC 25 — nova identidade visual: tema MetaTreino (verde e dourado), Início com a SEMANA em um cartão só,
# evolução compacta, Progresso em três perguntas, coleção nova de avatares, telas pequenas e todos os temas.
# Uso: python3 testes/rc25.py [URL]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
TEMAS = ['esmeralda','zepp','aurora','classico','oceano','claro','amoled','rubi','areia','ametista','coral','ardosia','natal','anonovo']
async def pagina(ctx, uid, quando='2026-12-05T10:00:00-03:00', init='', espera=5000):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando); await pg.add_init_script(USER % (uid, uid) + init)
    await pg.goto(URL); await pg.clock.run_for(espera)
    return pg, err
# contraste WCAG entre duas cores CSS calculadas
CONTRASTE = """([a, b])=>{ const rgb = s=>{ const m = s.match(/[\\d.]+/g).map(Number); return m.slice(0,3); };
  const L = c=>{ const v = rgb(c).map(x=>{ x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); }); return .2126*v[0] + .7152*v[1] + .0722*v[2]; };
  const l1 = L(a), l2 = L(b); return (Math.max(l1,l2) + .05) / (Math.min(l1,l2) + .05); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')

        print('1. Tema MetaTreino')
        # aparelho novo, fora da temporada: abre no tema-assinatura
        pg, err = await pagina(ctx, 'r25a', quando='2027-02-10T10:00:00-03:00')
        confere('aparelho sem tema guardado (fora do Natal) abre no MetaTreino', await pg.evaluate("document.documentElement.dataset.theme") == 'esmeralda')
        confere('MetaTreino está nos temas grátis, nos noturnos e é o primeiro da escolha', await pg.evaluate("TEMAS_GRATIS[0]==='esmeralda' && TEMAS_NOTURNOS.includes('esmeralda') && TEMA_ORDEM_CAD[0]==='esmeralda' && THEMES.esmeralda.nome==='MetaTreino'"))
        cores = await pg.evaluate("(()=>{ const c = getComputedStyle(document.documentElement); return { bg:c.getPropertyValue('--bg').trim(), pri:c.getPropertyValue('--primary').trim(), txt:c.getPropertyValue('--text').trim() }; })()")
        confere('paleta: fundo verde profundo e destaque dourado', cores['bg'] == '#06120d' and cores['pri'] == '#cfa95e', cores)
        await pg.close()
        # quem já escolheu um tema continua nele
        ctx2 = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')   # aparelho limpo
        pg, err = await pagina(ctx2, 'r25b', quando='2027-02-10T10:00:00-03:00', init="localStorage.setItem('metatreino_theme','ardosia');")
        confere('quem já tinha tema (Ardósia) continua no seu tema', await pg.evaluate("document.documentElement.dataset.theme") == 'ardosia', await pg.evaluate("[document.documentElement.dataset.theme, localStorage.getItem('metatreino_theme'), JSON.stringify(state.prefs||{})]"))
        await pg.close()
        # natal na temporada continua igual
        pg, err = await pagina(ctx, 'r25c', quando='2026-12-05T10:00:00-03:00')
        confere('em dezembro, aparelho novo continua abrindo no Natal (temporada intacta)', await pg.evaluate("document.documentElement.dataset.theme") == 'natal')
        confere('fora do Natal o padrão de volta é o MetaTreino', await pg.evaluate("temaForaNatal()") == 'esmeralda')
        await pg.close()

        pg, err = await pagina(ctx, 'r25')
        await pg.evaluate("mtSemente({semanas:10})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; applyTheme('esmeralda', true); goTab('home'); 1"); await pg.clock.run_for(500)

        print('2. Início: SEMANA em um cartão só')
        t = await pg.evaluate("document.getElementById('home-quick').innerText")
        confere('cartão SEMANA com os 7 dias e "X de Y treinos"', all(d in t for d in ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']) and ' de ' in t and 'treino' in t, t)
        confere('os anéis saíram (sem svg de anéis no Início)', await pg.evaluate("!document.querySelector('#home-quick .act-rings, #home-quick svg.rings')"))
        confere('a grade antiga "Semana" não aparece (sem informação repetida)', await pg.evaluate("getComputedStyle(document.querySelector('#scr-home .week')).display === 'none'"))
        confere('modalidades separadas na legenda (musculação e corrida com km)', 'Musculação' in t and 'Corrida' in t and 'km' in t, t)
        W = await pg.evaluate("(()=>{ const W = mtSemanaIntegrada(); return { n:W.dias.length, hoje:W.dias.filter(d=>d.hoje).length, plan:W.plan, feitos:W.feitos }; })()")
        confere('dados da semana: 7 dias, 1 é hoje', W['n'] == 7 and W['hoje'] == 1, W)
        # dois treinos no mesmo dia: os dois aparecem
        n2 = await pg.evaluate("""(()=>{ const h0 = mtDia0(); state.modules.run.history.push({ at:h0 + 3600e3, name:'Rodagem', distance:5, duration:30 }); state.modules.lift.history.push({ at:h0 + 7200e3, name:'Treino extra' });
          const W = mtSemanaIntegrada(); mtSemanaCartao(); return W.dias.find(d=>d.hoje).itens.length; })()""")
        confere('dois treinos no mesmo dia (musculação + corrida): os dois aparecem no dia', n2 >= 2, n2)
        confere('tocar no dia abre o detalhe do dia', await pg.evaluate("(()=>{ let ok = 0; const o = window.openDayDetail; window.openDayDetail = ()=>{ ok = 1; }; document.querySelector('#home-quick .si-dia.hoje').click(); window.openDayDetail = o; return ok; })()") == 1)
        confere('dias com rótulo acessível (leitor de tela)', await pg.evaluate("[...document.querySelectorAll('#home-quick .si-dia')].every(b=>/^(Seg|Ter|Qua|Qui|Sex|Sáb|Dom): /.test(b.getAttribute('aria-label')))"))
        confere('personalizar: "Semana" aparece uma vez só e "Evolução e meta" entrou', await pg.evaluate("INICIO_BLOCOS.filter(b=>b.nome==='Semana').length===1 && !INICIO_BLOCOS.some(b=>b.k==='semana') && INICIO_BLOCOS.some(b=>b.k==='evolucao')"))

        print('3. Início: evolução e meta, ordem')
        e = await pg.evaluate("(document.getElementById('home-evo')||{}).innerText || ''")
        confere('cartão compacto "Sua evolução" com o exercício que mais evoluiu', 'SUA EVOLUÇÃO' in e.upper() and '%' in e, e)
        await pg.evaluate("state.user.profile.metaPeso = { kg:76, ate: Date.now() + 90*864e5, iniKg:81, iniEm: Date.now() - 30*864e5 }; renderHome(); 1"); await pg.clock.run_for(300)
        e = await pg.evaluate("(document.getElementById('home-evo')||{}).innerText || ''")
        confere('com meta de peso: aparece a meta e a porcentagem', 'Meta de peso' in e and '76 kg' in e, e)
        o = await pg.evaluate("(()=>{ const g = id=>+getComputedStyle(document.getElementById(id)).order; return { hoje:g('today-slot'), semana:g('home-quick'), evo:g('home-evo'), smart:g('home-smart') }; })()")
        confere('ordem padrão: treino de hoje → semana → evolução → sugestão', o['hoje'] < o['semana'] < o['evo'] < o['smart'], o)
        await pg.evaluate("state.inicioOrdem = ['peso','atividade','prontidao']; renderHome(); 1"); await pg.clock.run_for(300)
        confere('quem reordenou o Início mantém a ordem (sem regra nova por cima)', await pg.evaluate("document.getElementById('rc25-ordem-css').textContent === ''"))
        await pg.evaluate("state.inicioOrdem = null; state.inicioOcultos = ['atividade','semana']; renderHome(); 1"); await pg.clock.run_for(300)
        confere('quem tinha escondido os dois blocos de semana continua sem a SEMANA', await pg.evaluate("inicioOcultos().includes('atividade')"))
        await pg.evaluate("state.inicioOcultos = ['atividade']; 1")
        confere('quem escondeu só os anéis mas via a grade continua vendo a SEMANA', await pg.evaluate("!inicioOcultos().includes('atividade')"))
        await pg.evaluate("state.inicioOcultos = null; renderHome(); 1")

        print('4. Progresso em três perguntas')
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(600)
        s = await pg.evaluate("[...document.querySelectorAll('#scr-perf .pf-sec')].map(h=>h.textContent)")
        confere('seções: mais forte / corrida / constante', s == ['Estou ficando mais forte?','Estou melhorando na corrida?','Estou sendo constante?'], s)
        o = await pg.evaluate("(()=>{ const g = s=>{ const e = document.querySelector('#scr-perf .wrap > ' + s); return e ? +getComputedStyle(e).order : null; }; return { forca:g('.pf-sec[data-sec=forca]'), evo:g('#perf-evo'), corrida:g('.pf-sec[data-sec=corrida]'), run:g('#perf-run-card'), cons:g('.pf-sec[data-sec=const]'), res:g('#perf-resumo') }; })()")
        confere('blocos ficam embaixo da pergunta certa', o['forca'] < o['evo'] < o['corrida'] < o['run'] < o['cons'] < o['res'], o)
        await pg.evaluate("(()=>{ const c = _pfCfg(); c.ordem = ['resumo','evolucao']; try{ state.perfCfg = c; }catch(e){} mtProgressoSecoes(); return 1; })()")
        personal = await pg.evaluate("!!_pfCfg().ordem")
        if personal:
            confere('quem personalizou a ordem do Progresso não ganha seções por cima', await pg.evaluate("document.querySelectorAll('#scr-perf .pf-sec').length === 0"))
        await pg.evaluate("(()=>{ const c = _pfCfg(); c.ordem = null; try{ state.perfCfg = c; }catch(e){} mtProgressoSecoes(); return 1; })()")

        print('5. Avatares')
        n = await pg.evaluate("AVATARES_NOVOS.length")
        confere('coleção nova com 24 avatares, todos desenhando SVG válido', n == 24 and await pg.evaluate("AVATARES_NOVOS.every(a=>{ const d = new DOMParser().parseFromString(mtAvatarSvg(a.id), 'image/svg+xml'); return !d.querySelector('parsererror') && d.documentElement.tagName === 'svg'; })"))
        v = await pg.evaluate("(()=>{ const A = AVATARES_NOVOS; return { g:[...new Set(A.map(a=>a.g))].sort().join(''), pele:new Set(A.map(a=>a.p)).size, cab:new Set(A.map(a=>a.h)).size, barba:A.filter(a=>a.b).length, ace:[...new Set(A.filter(a=>a.a).map(a=>a.a))].sort().join(',') }; })()")
        confere('variedade: masculino/feminino/neutro, 6 tons de pele, 10+ cabelos, barbas e 4 acessórios', v['g'] == 'fmn' and v['pele'] == 6 and v['cab'] >= 10 and v['barba'] >= 6 and v['ace'] == 'bone,faixa,fone,oculos', v)
        confere('os 18 antigos continuam válidos (ninguém perde a escolha)', await pg.evaluate("['p01','p04','s03','s06'].every(id=>AV_POR_ID[id] && mtAvatarSvg(id).includes('<svg'))"))
        confere('ids de degradê únicos (dois avatares iguais na tela não se misturam)', await pg.evaluate("(()=>{ const a = mtAvatarSvg('v01'), b = mtAvatarSvg('v01'); const id = s=>s.match(/id=\"(avn[^\"]+)b\"/)[1]; return id(a) !== id(b); })()"))
        await pg.evaluate("state.user.profile.avatar = 'p03'; state.user.profile.imgModo = 'avatar'; _ip = null; mtImagemPerfil(); _ipModo('avatar'); 1"); await pg.clock.run_for(200)
        g = await pg.evaluate("[...document.querySelectorAll('#modal-inner .ip-grade .ip-grp')].map(x=>x.textContent)")
        confere('tela de escolha: "Coleção MetaTreino" e "Clássicos"', g == ['Coleção MetaTreino','Clássicos'], g)
        confere('quem usa um avatar antigo continua com ele marcado', await pg.evaluate("!!document.querySelector('#modal-inner .ip-av.on[data-av=\"p03\"]')"))
        await pg.evaluate("_ipAvatar('v08'); _ipSalva(); 1"); await pg.clock.run_for(300)
        confere('escolher um novo salva no perfil (vai para a nuvem como antes)', await pg.evaluate("state.user.profile.avatar") == 'v08')
        await pg.evaluate("try{closeModal()}catch(e){}; goTab('profile'); 1"); await pg.clock.run_for(400)
        confere('o avatar novo aparece no perfil', await pg.evaluate("!!document.querySelector('#pf-avatar svg.mt-av2')"))

        print('6. Todos os temas e telas pequenas')
        ruins = []
        for tema in TEMAS:
            await pg.evaluate(f"applyTheme('{tema}', true); goTab('home'); 1"); await pg.clock.run_for(200)
            c = await pg.evaluate("(()=>{ const q = document.querySelector('#home-quick'); const h = q.querySelector('.si-cab h3'); const r = q.querySelector('.si-res'); let bg = getComputedStyle(q).backgroundColor; const al = (bg.match(/rgba\\([^)]*,\\s*([\\d.]+)\\)/) || [])[1]; if(bg === 'transparent' || (al !== undefined && +al < .5)) { const t = document.createElement('i'); t.style.color = 'var(--bg)'; document.body.appendChild(t); bg = getComputedStyle(t).color; t.remove(); } return [getComputedStyle(h).color, getComputedStyle(r).color, bg]; })()")
            k1 = await pg.evaluate(CONTRASTE, [c[0], c[2]]); k2 = await pg.evaluate(CONTRASTE, [c[1], c[2]])
            if k1 < 4.5 or k2 < 4.5: ruins.append((tema, round(k1,1), round(k2,1), c))
        confere('contraste do cartão SEMANA ≥ 4,5:1 em todos os 14 temas', not ruins, ruins)
        await pg.evaluate("applyTheme('esmeralda', true); 1")
        for w in (320, 360):
            await pg.set_viewport_size({'width':w, 'height':740})
            for aba in ('home','sessions','perf','challenges','profile'):
                await pg.evaluate(f"goTab('{aba}'); 1"); await pg.clock.run_for(300)
                x = await pg.evaluate("document.documentElement.scrollWidth")
                confere(f'{w}px · {aba}: sem rolagem lateral', x <= w, x)
        await pg.set_viewport_size({'width':390, 'height':844})
        await pg.evaluate("document.documentElement.style.fontSize = '125%'; goTab('home'); 1"); await pg.clock.run_for(300)
        confere('fonte grande (125%): cartão SEMANA sem estourar', await pg.evaluate("(()=>{ const q = document.getElementById('home-quick'); return q.scrollWidth <= q.clientWidth + 1; })()"))
        await pg.evaluate("document.documentElement.style.fontSize = ''; 1")
        confere('nenhum erro de página', not err, err)
        await b.close()
    print(f'\nRC25: {ok} ok, {fal} falha(s)'); sys.exit(1 if fal else 0)
asyncio.run(main())
