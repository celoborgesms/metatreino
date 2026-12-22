#!/usr/bin/env python3
# Página de apresentação /conheca — testes no navegador (Chrome sem tela). NÃO é teste em celular real.
# Larguras de celular (Android/iPhone), tablet e computador; links e âncoras; planos calculados pelo config.js;
# contato (painel/WhatsApp/e-mail); galeria de telas; simulação de instalação; menu; perguntas; acessibilidade
# básica; SEO/compartilhamento; peso da página; e a convivência com o app (rota "/" e service worker).
# Uso: python3 testes/conheca.py [URL_BASE]   (padrão http://localhost:8790)
import asyncio, sys, json, re, os
from playwright.async_api import async_playwright
BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8790').rstrip('/')
URL = BASE + '/conheca/'
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:500]) if extra != '' else '')
UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
UA_AND = 'Mozilla/5.0 (Linux; Android 14; moto g84 5G) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
CONFIG_EXEMPLO = """window.MT_CONHECA = { mensalReferencia: 29.99, planos: [
  { id:'mensal', nome:'Mensal', meses:1, total:29.99, ativo:true },
  { id:'trimestral', nome:'Trimestral', meses:3, total:79.90, ativo:true },
  { id:'semestral', nome:'Semestral', meses:6, total:null, ativo:true },
  { id:'anual', nome:'Anual', meses:12, total:299.00, ativo:true, destaque:true } ],
  contato:{ whatsapp:'5566999990000', email:'' }, emailPadrao:'metatreinooficial@gmail.com', appUrl:'/', comunidade:true, diasPremium:30 };"""
async def abre(b, w, h, ua=None, config=None, movimento=True):
    ctx = await b.new_context(viewport={'width':w,'height':h}, user_agent=ua, device_scale_factor=2 if w < 800 else 1, locale='pt-BR', service_workers='block',
                              reduced_motion=None if movimento else 'reduce', has_touch=w < 800, is_mobile=w < 800)
    pg = await ctx.new_page(); pg._err = []
    pg.on('pageerror', lambda e: pg._err.append(str(e)[:200]))
    if config: await pg.route('**/conheca/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=config))
    await pg.goto(URL, wait_until='load'); await pg.wait_for_timeout(900)
    return ctx, pg
async def rola_tudo(pg):
    H = await pg.evaluate("document.body.scrollHeight")
    for y in range(0, H, 500): await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(700); await pg.evaluate("window.scrollTo(0,0)")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print('[R] responsividade (celulares, tablet, computador)')
        res = []
        for w, h, ua, nome in ((360,780,UA_AND,'Android 360'),(375,812,UA_IOS,'iPhone 375'),(390,844,UA_IOS,'iPhone 390'),(412,915,UA_AND,'Android 412'),(768,1024,None,'tablet 768'),(1024,768,None,'tablet 1024'),(1280,800,None,'PC 1280'),(1440,900,None,'PC 1440'),(1920,1080,None,'PC 1920')):
            ctx, pg = await abre(b, w, h, ua)
            await rola_tudo(pg)
            r = await pg.evaluate("""(()=>{ const sw = document.documentElement.scrollWidth - innerWidth;
              const fora = [...document.querySelectorAll('main *, header *, footer *')].filter(e=>{ const r = e.getBoundingClientRect(); const st = getComputedStyle(e);
                if(!r.width || st.position === 'fixed' || e.closest('.demo-abas,.hero-vis,.sim,.nav,.cena')) return false; return r.right > innerWidth + 1 || r.left < -1; }).slice(0,4).map(e=>e.tagName + '.' + e.className);
              const imgs = [...document.images].filter(i=>i.complete && i.naturalWidth === 0 && i.getAttribute('src') && !/icon-512/.test(i.src)).map(i=>i.src);
              const pequenos = [...document.querySelectorAll('a.btn, button, .nav a, summary')].filter(e=>e.offsetParent && !e.closest('.sim')).filter(e=>{ const r = e.getBoundingClientRect(); return r.height < 40; }).map(e=>e.textContent.trim().slice(0,20));
              const fonte = Math.min(...[...document.querySelectorAll('p, li, summary, td, th')].filter(e=>e.offsetParent && !e.closest('.sim')).map(e=>parseFloat(getComputedStyle(e).fontSize)));
              return { sw, fora, imgs, pequenos: pequenos.slice(0,5), fonte }; })()""")
            res.append((nome, r, pg._err))
            if nome == 'iPhone 390': await pg.screenshot(path='/tmp/conheca-390-topo.png')
            await ctx.close()
        conf('R1 sem rolagem lateral e nada saindo da tela em 9 tamanhos (360 a 1920 px)', all(r['sw'] <= 0 and not r['fora'] for _, r, _ in res), [(n, r['sw'], r['fora']) for n, r, _ in res if r['sw'] > 0 or r['fora']])
        conf('R2 todas as imagens carregam', all(not r['imgs'] for _, r, _ in res), [(n, r['imgs']) for n, r, _ in res if r['imgs']])
        conf('R3 botões e links fáceis de tocar (≥ 40 px de altura)', all(not r['pequenos'] for _, r, _ in res), [(n, r['pequenos']) for n, r, _ in res if r['pequenos']])
        conf('R4 texto legível (nada abaixo de 12 px)', all(r['fonte'] >= 12 for _, r, _ in res), [(n, r['fonte']) for n, r, _ in res])
        conf('R5 sem erros de página', all(not e for _, _, e in res), [(n, e) for n, _, e in res if e])

        print('[L] links, âncoras e textos públicos')
        ctx, pg = await abre(b, 390, 844, UA_AND)
        r = await pg.evaluate("""(()=>{ const ids = new Set([...document.querySelectorAll('[id]')].map(e=>e.id));
          const ancoras = [...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href').slice(1)).filter(h=>h && !ids.has(h));
          const app = [...document.querySelectorAll('[data-app]')].map(a=>a.getAttribute('href'));
          const txt = document.body.innerText;
          return { ancoras, app, n: app.length, proibidos: (txt.match(/\\b(RC ?\\d|beta|Beta \\d|firestore|firebase|\\.js\\b|APK|Play Store|App Store|depoimento)/gi)||[]),
            alimento: /aliment|card[aá]pio|dieta/i.test(txt), natal: /natal|ano.novo/i.test(txt), dias: [...document.querySelectorAll('[data-dias]')].every(e=>e.textContent === '30') }; })()""")
        conf('L1 todos os links internos (#) apontam para seções que existem', not r['ancoras'], r['ancoras'])
        conf('L2 todos os botões de cadastro levam ao app (/)', r['n'] >= 6 and all(h == '/' for h in r['app']), r['app'])
        conf('L3 nada de versão de desenvolvimento, nomes técnicos, lojas ou depoimentos no texto público', not r['proibidos'], r['proibidos'])
        conf('L4 não apresenta alimentação (removida do app) nem temas sazonais', not r['alimento'] and not r['natal'], r)
        conf('L5 "30 dias" vem da configuração (o mesmo valor do app)', r['dias'])

        print('[P] planos e contato')
        r = await pg.evaluate("""(()=>{ const cards = [...document.querySelectorAll('#planos-lista .plano')].map(c=>({ t:c.querySelector('h3').textContent, p:c.querySelector('.preco').textContent.replace(/\\s+/g,' ').trim() }));
          const a = document.querySelector('[data-assinar]'); return { cards, href: a && a.getAttribute('href'), canal: (document.querySelector('.canal')||{}).textContent }; })()""")
        conf('P1 configuração publicada: Básico grátis + Premium Mensal R$ 29,99 (pacotes sem valor confirmado NÃO aparecem)', [c['t'] for c in r['cards']] == ['Básico', 'Premium · Mensal'] and 'R$ 29,99' in r['cards'][1]['p'], r)
        conf('P2 sem contato no config.js e sem acesso ao painel: "Quero assinar" vai para o e-mail oficial do app', (r['href'] or '').startswith('mailto:metatreinooficial@gmail.com') and 'MetaTreino%20Premium' in r['href'], r)
        await ctx.close()
        ctx, pg = await abre(b, 1280, 800, None, config=CONFIG_EXEMPLO)
        r = await pg.evaluate("""[...document.querySelectorAll('#planos-lista .plano-prem')].map(c=>({ t:c.querySelector('h3').textContent, preco:c.querySelector('.preco-v').textContent,
            sub:c.querySelector('.plano-sub').textContent, calc:c.querySelector('.plano-calc').innerText.replace(/\\s+/g,' '), dest: !!c.querySelector('.etiqueta'), href:c.querySelector('[data-assinar]').href }))""")
        r = json.loads(json.dumps(r, ensure_ascii=False).replace("\u00a0", " "))  # moeda pt-BR usa espaço fixo
        tri = next((x for x in r if 'Trimestral' in x['t']), None); anu = next((x for x in r if 'Anual' in x['t']), None)
        conf('P3 pacote sem valor (semestral com total vazio) não aparece', not any('Semestral' in x['t'] for x in r), [x['t'] for x in r])
        conf('P4 cálculos: trimestral R$ 79,90 → R$ 26,63/mês, economia R$ 10,07 (11%), total e "no mensal seria R$ 89,97"',
             tri and 'R$ 26,63' in tri['preco'] and 'R$ 10,07' in tri['sub'] and '(11%)' in tri['sub'] and 'R$ 79,90' in tri['calc'] and 'R$ 89,97' in tri['calc'] and '3 meses' in tri['calc'], tri)
        conf('P5 anual R$ 299,00 → R$ 24,92/mês, economia R$ 60,88 (17%), etiqueta "Mais vantajoso"', anu and 'R$ 24,92' in anu['preco'] and 'R$ 60,88' in anu['sub'] and '(17%)' in anu['sub'] and anu['dest'], anu)
        conf('P6 com WhatsApp no config.js: "Quero assinar" abre o WhatsApp com a mensagem do plano escolhido', tri and tri['href'].startswith('https://wa.me/5566999990000?text=') and 'Trimestral' in tri['href'], tri and tri['href'])
        conf('P7 Comunidade aparece só quando ligada no config.js', await pg.evaluate("!document.querySelector('.mod[data-comunidade]').hidden"))
        await pg.screenshot(path='/tmp/conheca-planos-exemplo.png', full_page=True, clip={'x':0,'y':await pg.evaluate("document.getElementById('planos').offsetTop"),'width':1280,'height':900})
        await ctx.close()
        # contato do painel (config/contato) — resposta simulada da API pública do Firestore
        ctx = await b.new_context(viewport={'width':390,'height':844}); pg = await ctx.new_page()
        await pg.route('https://firestore.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin':'*'},
            body=json.dumps({ 'fields': { 'whatsapp': { 'stringValue':'5566988887777' }, 'email': { 'stringValue':'contato@exemplo.com' } } })))
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("({ href: document.querySelector('[data-assinar]').href, rod: document.getElementById('contato').innerText })")
        conf('P8 sem contato no config.js: usa o WhatsApp e o e-mail do Painel Admin (config/contato)', r['href'].startswith('https://wa.me/5566988887777') and 'contato@exemplo.com' in r['rod'], r)
        await ctx.close()

        print('[D] demonstração, instalação, menu e perguntas')
        ctx, pg = await abre(b, 390, 844, UA_AND)
        await pg.evaluate("document.getElementById('demo').scrollIntoView()"); await pg.wait_for_timeout(400)
        await pg.click('#demo-abas [data-img="progresso"]'); await pg.wait_for_timeout(700)
        r = await pg.evaluate("({ src: document.getElementById('demo-img').getAttribute('src'), t: document.getElementById('demo-t2').textContent, sel: document.querySelector('#demo-abas [aria-selected=true]').dataset.img })")
        await pg.focus('#demo-abas [data-img="progresso"]'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(700)
        r2 = await pg.evaluate("document.getElementById('demo-img').getAttribute('src')")
        conf('D1 galeria: tocar em "Progresso" mostra a tela real; seta do teclado vai para a próxima', r['src'] == 'img/progresso.webp' and r['t'] == 'Progresso' and r2 == 'img/corrida-treinos.webp', (r, r2))
        await pg.evaluate("document.getElementById('instalar').scrollIntoView()"); await pg.wait_for_timeout(300)
        estados = []
        for _ in range(4):
            await pg.click('#inst-prox'); await pg.wait_for_timeout(600)
            estados.append(await pg.evaluate("({ p: document.getElementById('inst-sim').dataset.passo, menu: getComputedStyle(document.querySelector('.sim-menu')).opacity, dial: getComputedStyle(document.querySelector('.sim-dialogo')).opacity, home: getComputedStyle(document.querySelector('.sim-home')).opacity, marcado: (document.querySelector('.sim .marcado')||{}).textContent || '' })"))
        conf('D2 Android: menu ⋮ → "Instalar app" → "Instalar" → ícone na tela inicial', [e['p'] for e in estados] == ['1','2','3','4'] and estados[1]['menu'] == '1' and estados[1]['marcado'] == 'Instalar app' and estados[2]['dial'] == '1' and estados[2]['marcado'] == 'Instalar' and estados[3]['home'] == '1', estados)
        await pg.click('#aba-ios'); await pg.wait_for_timeout(300); est = []
        for _ in range(4):
            await pg.click('#inst-prox'); await pg.wait_for_timeout(600)
            est.append(await pg.evaluate("({ p: document.getElementById('inst-sim').dataset.passo, folha: getComputedStyle(document.querySelector('.sim-folha')).transform, marcado: (document.querySelector('.sim .marcado')||{}).textContent || '', passos: document.getElementById('inst-passos').innerText })"))
        conf('D3 iPhone: Compartilhar → "Adicionar à Tela de Início" → "Adicionar" → ícone', est[1]['marcado'] == 'Adicionar à Tela de Início' and est[2]['marcado'] == 'Adicionar' and est[3]['p'] == '4' and 'Safari' in est[0]['passos'], est)
        t = await pg.evaluate("document.querySelector('.sim-home img').getAttribute('src')")
        conf('D4 o ícone da simulação é o mesmo arquivo que o celular instala (../icon-512.png do manifesto)', t == '../icon-512.png', t)
        await pg.click('#menu-bt'); await pg.wait_for_timeout(200)
        a1 = await pg.evaluate("({ ab: document.getElementById('nav').classList.contains('aberto'), ex: document.getElementById('menu-bt').getAttribute('aria-expanded') })")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        a2 = await pg.evaluate("document.getElementById('menu-bt').getAttribute('aria-expanded')")
        await pg.click('#menu-bt'); await pg.click('#nav a[href="#planos"]'); await pg.wait_for_timeout(900)
        a3 = await pg.evaluate("({ fechado: !document.getElementById('nav').classList.contains('aberto'), y: Math.round(document.getElementById('planos').getBoundingClientRect().top) })")
        conf('D5 menu do celular: abre, fecha com Esc e com o toque num item, e leva até a seção', a1 == {'ab':True,'ex':'true'} and a2 == 'false' and a3['fechado'] and abs(a3['y']) < 120, (a1, a2, a3))
        await pg.click('#perguntas details:nth-of-type(2) summary'); await pg.wait_for_timeout(200)
        conf('D6 perguntas abrem e fecham (sem script, nativo)', await pg.evaluate("document.querySelector('#perguntas details:nth-of-type(2)').open"))
        await ctx.close()
        ctx, pg = await abre(b, 390, 844, UA_IOS)
        conf('D7 no iPhone a demonstração já abre no passo a passo do iPhone', await pg.evaluate("document.getElementById('aba-ios').getAttribute('aria-selected') === 'true' && document.getElementById('inst-sim').dataset.so === 'ios'"))
        await ctx.close()

        print('[A] acessibilidade e movimento')
        ctx, pg = await abre(b, 1280, 800)
        r = await pg.evaluate("""(()=>{ const h1 = document.querySelectorAll('h1').length;
          const semAlt = [...document.images].filter(i=>!i.hasAttribute('alt')).length;
          const semNome = [...document.querySelectorAll('button, a')].filter(e=>!(e.textContent.trim() || e.getAttribute('aria-label'))).map(e=>e.outerHTML.slice(0,60));
          const niveis = [...document.querySelectorAll('h1,h2,h3,h4')].map(h=>+h.tagName[1]); let salto = false; for(let i=1;i<niveis.length;i++) if(niveis[i] > niveis[i-1] + 1) salto = true;
          return { h1, semAlt, semNome, salto, lang: document.documentElement.lang, pular: !!document.querySelector('.pular[href="#conteudo"]'), tabs: document.querySelectorAll('[role=tab][aria-selected]').length }; })()""")
        conf('A1 um título principal, níveis de título em ordem, toda imagem com alt, todo botão com nome, idioma pt-BR, atalho "Pular"', r['h1'] == 1 and not r['salto'] and r['semAlt'] == 0 and not r['semNome'] and r['lang'] == 'pt-BR' and r['pular'], r)
        cont = await pg.evaluate("""(()=>{ const lum = c=>{ const m = c.match(/[\\d.]+/g).map(Number); const f = v=>{ v/=255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }; return .2126*f(m[0]) + .7152*f(m[1]) + .0722*f(m[2]); };
          const fundo = lum('rgb(15,39,43)'); const ruins = [];
          document.querySelectorAll('p, li, summary, td, th, .nav a, .demo-abas button, h1, h2, h3').forEach(e=>{ if(!e.offsetParent || e.closest('.sim') || e.closest('.grad') || e.getAttribute('aria-selected') === 'true') return; const c = getComputedStyle(e).color; if(/rgba\\(0, 0, 0, 0\\)/.test(c)) return;
            const L = lum(c); const r = (Math.max(L, fundo) + .05) / (Math.min(L, fundo) + .05); if(r < 4.5) ruins.push(e.tagName + ' ' + r.toFixed(1) + ' ' + e.textContent.trim().slice(0,30)); });
          return ruins.slice(0,6); })()""")
        conf('A2 contraste do texto sobre o fundo ≥ 4,5:1 (WCAG AA)', not cont, cont)
        await ctx.close()
        ctx, pg = await abre(b, 390, 844, UA_AND, movimento=False)
        r = await pg.evaluate("({ anim: getComputedStyle(document.querySelector('.fone-frente')).animationName, revela: getComputedStyle(document.querySelector('.revela')).opacity })")
        conf('A3 "reduzir movimento" do celular: sem animações, tudo visível', r['anim'] == 'none' and r['revela'] == '1', r)
        await ctx.close()

        print('[S] SEO, compartilhamento e peso')
        ctx, pg = await abre(b, 1280, 800)
        r = await pg.evaluate("""(()=>{ const m = n=>(document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)||{}).content || '';
          return { title: document.title, desc: m('description'), canon: (document.querySelector('link[rel=canonical]')||{}).href, ogt: m('og:title'), ogi: m('og:image'), ogu: m('og:url'), tw: m('twitter:card'), ld: !!document.querySelector('script[type="application/ld+json"]') }; })()""")
        conf('S1 título, descrição, endereço canônico e cartão de compartilhamento (WhatsApp/redes) com imagem própria', r['title'].startswith('MetaTreino') and 60 < len(r['desc']) <= 170 and r['canon'] == 'https://metatreino.app/conheca/' and r['ogi'] == 'https://metatreino.app/conheca/img/compartilhar.jpg' and r['ogu'] == 'https://metatreino.app/conheca/' and r['tw'] == 'summary_large_image' and r['ld'], r)
        raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        og = os.path.join(raiz, 'conheca', 'img', 'compartilhar.jpg')
        from PIL import Image
        conf('S2 imagem de compartilhamento 1200×630 e leve', os.path.exists(og) and Image.open(og).size == (1200, 630) and os.path.getsize(og) < 300_000, os.path.exists(og) and (Image.open(og).size, os.path.getsize(og)))
        await ctx.close()
        ctx = await b.new_context(viewport={'width':390,'height':844}, service_workers='block'); pg = await ctx.new_page(); total = {'n':0}
        async def soma(resp):
            try:
                if resp.url.startswith(BASE): total['n'] += len(await resp.body())
            except Exception: pass
        pg.on('response', lambda r: asyncio.ensure_future(soma(r)))
        await pg.goto(URL, wait_until='load'); await pg.wait_for_timeout(1500)
        conf(f'S3 primeira tela leve: {total["n"]//1024} KB do próprio site (as outras telas carregam ao rolar)', total['n'] < 450_000, total['n'])
        await ctx.close()

        print('[V] convivência com o app')
        ctx = await b.new_context(viewport={'width':390,'height':844}); pg = await ctx.new_page()
        await pg.goto(BASE + '/index.html'); await pg.wait_for_timeout(4000)
        app = await pg.evaluate("({ tem: typeof goTab === 'function', sw: !!navigator.serviceWorker && !!navigator.serviceWorker.controller })")
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("({ titulo: document.title, ehConheca: !!document.getElementById('planos-lista'), controlada: !!(navigator.serviceWorker && navigator.serviceWorker.controller) })")
        cache = await pg.evaluate("caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys()).then(rs=>rs.map(x=>x.url))))).then(a=>a.flat().filter(u=>/\\/conheca/.test(u)))")
        conf('V1 com o app instalado (service worker ativo), /conheca abre a página certa e não entra no cache do app', app['tem'] and r['ehConheca'] and r['titulo'].startswith('MetaTreino —') and cache == [], (app, r, cache))
        await pg.goto(BASE + '/'); await pg.wait_for_timeout(3000)
        conf('V2 o app continua abrindo normalmente em "/"', await pg.evaluate("typeof goTab === 'function' && !document.getElementById('planos-lista')"))
        await ctx.close()
        await b.close()
    print(f'\nConheça: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
