"""RC 36.20 — abertura nova, instalação, atalhos, selo dos avisos e uso sem internet de ponta a ponta (Chromium + Firebase simulado)."""
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); URL = 'http://localhost:8765/index.html'
R = []
def ok(c, n, x=None): R.append(bool(c)); print('ok   ' if c else 'FALHA', n, '' if c else x, flush=True)
def png(f):
    d = open(os.path.join(RAIZ, f), 'rb').read(); return int.from_bytes(d[16:20], 'big'), int.from_bytes(d[20:24], 'big')
async def main():
    m = json.load(open(os.path.join(RAIZ, 'manifest.json'), encoding='utf-8'))
    ok(m['id'] == '/' and m['orientation'] == 'any' and m['lang'] == 'pt-BR' and m['start_url'] == './' and m['scope'] == './', 'manifesto: mesma identidade do app já instalado e tela livre para girar')
    ok({'any', 'maskable', 'monochrome'} <= {i['purpose'] for i in m['icons']} and all(i['src'].endswith('.svg') or png(i['src'])[0] == int(i['sizes'].split('x')[0]) for i in m['icons'] + [j for a in m['shortcuts'] for j in a['icons']]), 'manifesto: ícones existem e têm o tamanho declarado')
    ok(len(m['shortcuts']) == 4 and all(os.path.exists(os.path.join(RAIZ, s['src'])) for s in m['screenshots']), 'manifesto: quatro atalhos e telas do instalador')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Manaus', user_agent='Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36')
        pg = await ctx.new_page(); err = []; E = pg.evaluate; W = pg.wait_for_timeout
        await ctx.add_init_script("(()=>{window.__tm=[];const o=Element.prototype.setAttribute;Element.prototype.setAttribute=function(k,v){if(k==='data-theme'&&this===document.documentElement)window.__tm.push(v);return o.apply(this,arguments)}})()")
        pg.on('pageerror', lambda e: err.append(str(e)[:200])); await pg.goto(URL); await pg.wait_for_function("document.querySelector('.screen.active')"); await W(600)
        await E("mtSemente({semanas:6});setTheme('zepp');saveData()"); await W(3000)
        # abertura
        async def abre(tema, extra=''):
            await E("t=>{setTheme(t);saveData()}", tema); await W(3000); await E("t=>{sessionStorage.clear();localStorage.setItem('mt_tema_conf',t)}", tema); await pg.reload(wait_until='commit')
            await pg.wait_for_function("document.body && (document.getElementById('mt-abertura') || document.querySelector('.screen.active'))")
            r = await E("({ab:!!document.getElementById('mt-abertura'),app:typeof saveData==='function',monte:getComputedStyle(document.querySelector('.abx-monte')||document.body).backgroundImage,t:document.documentElement.dataset.theme,ls:localStorage.getItem('metatreino_theme')})"); print(r) if os.environ.get('V') else None; return r
        cen = {}
        for t in ('zepp', 'ardosia', 'areia', 'natal'):
            r = await abre(t); cen[t] = r['monte'].split('/')[-1][:-2]; ok(r['ab'], f'abertura já no primeiro quadro, tema {t}', r)
            await W(1200); ok(await E("!document.querySelector('.c-arvore,.nat-lapa,.nat-estrela,.szt-presepio')"), f'abertura {t}: sem os desenhos antigos') if t == 'natal' else None
            await pg.wait_for_function("!document.getElementById('mt-abertura')", timeout=12000)
            v = await E("[...new Set(window.__tm)]"); ok(v == [t], f'tema {t}: não troca de cor durante a abertura', v)
        ok(cen == {'zepp': 'monte-noite.webp', 'ardosia': 'monte-cume.webp', 'areia': 'monte-dia.webp', 'natal': 'monte-neve.webp'}, 'abertura: cada tema com a sua montanha', cen)
        await pg.reload(); await W(900); ok(await E("!document.getElementById('mt-abertura')"), 'abertura: não repete na mesma sessão')
        await E("sessionStorage.clear();localStorage.setItem('mt_descanso',JSON.stringify({fim:Date.now()+60000}))"); await pg.reload(wait_until='commit'); await W(500); ok(await E("!document.getElementById('mt-abertura')"), 'abertura: não aparece com descanso em andamento'); await E("localStorage.removeItem('mt_descanso')")
        await pg.emulate_media(reduced_motion='reduce'); await E("sessionStorage.clear()"); await pg.reload(wait_until='commit'); await W(500); ok(await E("!document.getElementById('mt-abertura')"), 'abertura: respeita "reduzir movimento"'); await pg.emulate_media(reduced_motion='no-preference')
        await W(2500); await E("closeModal();setTheme('zepp')")
        for q, fase in (('natal', 'dia'), ('natal', 'antes'), ('anonovo', 'dia')):
            await E("([i,f])=>mtSazonalMostra({id:i,fase:f,ano:2027})", [q, fase]); await W(400)
            ok(await E("(()=>{const o=document.getElementById('mt-saz-ov');return !!o&&!!o.querySelector('.abx-monte')&&!!o.querySelector('.szt')&&o.querySelector('.ab-saz').innerText.length>5})()"), f'cena de {q} ({fase}): cenário novo e a sua mensagem', await E("(document.getElementById('mt-saz-ov')||{}).className"))
            await E("(document.querySelector('#mt-saz-ov .saz-fechar')||{click(){}}).click()"); await W(800)
        # instalação
        await E("goTab('profile');pfVista('cfg');cfgIr('ajuda')"); await W(500); ok(await E("!!document.querySelector('#cfg-l-ajuda #cfg-instalar-row') && !!document.querySelector('#cfg-l-ajuda #cfg-offline-row')"), 'Ajuda e sobre: linhas de instalar e uso sem internet')
        await E("deferredInstall=null"); await pg.click('#cfg-instalar-row'); await W(400); t = await E("document.getElementById('modal-inner').innerText"); ok('três pontinhos' in t and 'Instalar app' in t, 'instalar no Android sem convite do navegador: mostra o caminho', t); await E("closeModal()")
        await E("window.__pr=0;deferredInstall={prompt(){window.__pr++},userChoice:Promise.resolve({outcome:'accepted'})};mt3620Instalar()"); await W(300); await pg.click('#mt3620-go'); await W(300); ok(await E("window.__pr===1 && !document.getElementById('modal-back').classList.contains('on')"), 'instalar com convite do navegador: um toque')
        # selo dos avisos
        r = await E("""(async()=>{const reg=await navigator.serviceWorker.ready;const v=[];const p=ServiceWorkerRegistration.prototype.showNotification;return [mt351PayloadFinal({nome:'x',fimEm:Date.now(),icone:'./icon-512.png'}).opcoes.badge,mt351PayloadCronometro({nome:'x',fimEm:Date.now()+9e4,restanteSeg:90,icone:'./icon-512.png',agora:Date.now()}).opcoes.badge]})()"""); ok(all('icon-aviso-96' in x for x in r), 'avisos: selo branco próprio para a barra do Android', r)
        # sem internet, de ponta a ponta
        await E("navigator.serviceWorker.ready"); await W(1500); await E("window.mt3617.guardar(true)"); c = await E("mt3620Confere()"); ok(c['app'] and c['precisa'] > 0 and c['imagens'] == c['precisa'], 'antes de sair da internet: app e imagens do plano guardados', c)
        await E("sessionStorage.clear()"); await ctx.set_offline(True); await pg.reload(wait_until='commit'); await pg.wait_for_function("document.body && document.getElementById('mt-abertura')", timeout=8000)
        ok(await E("new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>100);i.onerror=()=>r(false);i.src='./cena/monte-noite.webp'})"), 'sem internet: abertura com a montanha')
        await pg.wait_for_function("document.querySelector('.screen.active') && document.querySelector('.screen.active').id==='scr-home' && !document.getElementById('mt-abertura')", timeout=15000); await W(1500)
        ok(await E("navigator.onLine===false && state.modules.lift.plan.workouts.length>0"), 'sem internet: abre no Início com a conta e o plano')
        n = await E("""(async()=>{switchModule('lift');goTab('sessions');await new Promise(r=>setTimeout(r,900));const f=[...document.querySelectorAll('.exi-mini img')];await Promise.all(f.map(i=>{i.loading='eager';return i.decode().catch(()=>0)}));return [f.length,f.filter(i=>i.naturalWidth>0).length,document.querySelector('.screen.active').innerText.slice(0,300)]})()"""); ok(n[0] > 0 and n[0] == n[1], 'sem internet: fotos dos exercícios do treino', n)
        ex = await E("(()=>{const e=state.modules.lift.plan.workouts[0].exercises[0];openSetLog(e.id,e.name);curLog.entry.sets=[{peso:42,reps:9}];curLog.feitas=[true];return {id:e.id,ent:Object.keys(curLog)}})()"); await W(300)
        await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#modal-inner button')].find(x=>/^(salvar|concluir|registrar|finalizar)/i.test(x.innerText.trim()));window.__bt=b?b.innerText+' | '+b.getAttribute('onclick'):null;if(b)b.click()})()"); await W(900)
        await E("closeModal()"); s = await E("JSON.stringify(state).includes('\"peso\":42')"); ok(s, 'sem internet: série registrada', await E("window.__bt"))
        await E("mt36CheckIn()"); await W(400); await E("(()=>{const g=[...document.querySelectorAll('#modal-inner .mt36r-opc')];g.slice(0,6).forEach(x=>x.querySelectorAll('button')[2]&&x.querySelectorAll('button')[2].click())})()"); await W(300); await E("mt36CkSalvar()"); await W(700)
        ok(await E("Object.keys((state.recup||{}).c||{}).length>0"), 'sem internet: check-in salvo'); ok(await E("mt3611Pendente()>0"), 'sem internet: marcado como aguardando sincronização')
        await E("closeModal();mt3620SemInternet()"); await W(500); ok(await E("/pronto para abrir/.test(document.getElementById('modal-inner').innerText) && !document.getElementById('mt3620-img')"), 'sem internet: a tela informa que está pronto'); await E("closeModal()")
        await pg.reload(); await W(3500); ok(await E("JSON.stringify(state).includes('\"peso\":42') && Object.keys((state.recup||{}).c||{}).length>0"), 'sem internet: fecha, abre de novo e nada se perde')
        # atalhos do ícone, ainda sem internet
        for d, prova in (('treino', "document.querySelector('.screen.active').id==='scr-sessions'"), ('checkin', "document.getElementById('modal-back').classList.contains('on') && !!document.querySelector('#modal-inner .mt36r-opc')"), ('conquistas', "/Conquistas/.test(document.getElementById('modal-inner').innerText)"), ('progresso', "document.querySelector('.screen.active').id==='scr-perf'")):
            await pg.goto(URL.replace('index.html', '') + '?mt359=' + d); await W(3800); ok(await E(prova) and 'mt359' not in pg.url, f'atalho do ícone sem internet: {d}', [pg.url, await E("document.querySelector('.screen.active').id"), await E("document.getElementById('modal-inner').innerText.slice(0,80)")])
        await ctx.set_offline(False); await W(4500); ok(await E("mt3611Pendente()===0"), 'internet voltou: pendência resolvida sozinha')
        k = await E("(()=>{const f=JSON.stringify(Object.assign({},window.__mockFS));return f.includes('\\\"peso\\\":42')||f.includes('\"peso\":42')})()"); ok(k, 'internet voltou: a série chegou à nuvem (simulada)')
        await pg.set_viewport_size({'width': 844, 'height': 390}); await E("closeModal();goTab('home')"); await W(500); ok(await E("document.documentElement.scrollWidth<=844"), 'deitado: Início sem rolagem lateral')
        ok(not err, 'sem erros de JavaScript', err[:3]); await b.close()
    print(f'{sum(R)} ok / {len(R)-sum(R)} falhas')
asyncio.run(main())
