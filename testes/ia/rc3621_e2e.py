"""RC 36.21 — fotos (compartilhar, comunidade, antes e depois), entrada, computador e conferência final (Chromium + Firebase simulado)."""
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
from playwright.async_api import async_playwright
R = []
def ok(c, n, x=None): R.append(bool(c)); print('ok   ' if c else 'FALHA', n, '' if c else x, flush=True)
FOTOS = """(async()=>{const mk=(c,h)=>new Promise(r=>{const k=document.createElement('canvas');k.width=600;k.height=800;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,600,800);x.fillStyle=h;x.fillRect(200,150,200,650);k.toBlob(r,'image/jpeg',.9)});
 await fotoSalvarRec({id:'a1',data:Date.now()-100*864e5,pose:'frente',peso:84,blob:await mk('#c9b8a3','#333')});await fotoSalvarRec({id:'b1',data:Date.now()-864e5,pose:'frente',peso:78.5,blob:await mk('#a9c3d4','#333')});return (await fotoListar()).length})()"""
ESPIA = """(()=>{window.__txt=[];const o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t){window.__txt.push(String(t));return o.apply(this,arguments)}})()"""
async def main():
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:6}'); E = pg.evaluate; W = pg.wait_for_timeout; await W(4000)
        await E("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove());closeModal()"); await E(ESPIA)
        ok(await E(FOTOS) == 2, 'fotos de evolução: salvas no aparelho')
        await E("openComparar()"); await W(600); ok(await E("!!document.getElementById('cmp') && document.querySelectorAll('.mt3621-sel select').length===2 && ![...document.querySelectorAll('.mt3621-sel option')].some(o=>/kg/.test(o.textContent))"), 'antes e depois: comparar por deslizar continua, datas sem corte')
        await E("[...document.querySelectorAll('#modal-inner .seg')].find(x=>/Lado/.test(x.textContent)).click()"); await W(500); ok(await E("!!document.querySelector('.cmp-duo')"), 'antes e depois: lado a lado continua')
        await E("window.__txt=[];fotoCompartilhar()"); await W(1500); t = await E("window.__txt"); ok('ANTES' in t and 'DEPOIS' in t and any('99 dias' in x for x in t), 'imagem de antes e depois: rótulos, datas e intervalo', t)
        ok(not any('kg' in x for x in t), 'imagem de antes e depois: o peso não aparece sozinho', t)
        await E("window.__txt=[];mt3621Op('peso',true)"); await W(700); ok(any('78,5 kg' in x for x in await E("window.__txt")), 'imagem de antes e depois: o peso aparece se o aluno ligar')
        await E("closeModal();openComparar()"); await W(300); await E("window.__txt=[];fotoCompartilhar()"); await W(900); ok(not any('kg' in x for x in await E("window.__txt")), 'imagem de antes e depois: o peso volta desligado na próxima vez')
        dim = []
        for f in ('story', 'feed', 'quadrado'): await E("f=>mt3621Op('fmt',f)", f); await W(500); dim.append(await E("[document.getElementById('mt3621-cv').width,document.getElementById('mt3621-cv').height]"))
        ok(dim == [[1080, 1920], [1080, 1350], [1080, 1080]], 'imagem de antes e depois: três formatos', dim)
        async with pg.expect_download() as d: await pg.click('text=Salvar imagem')
        ok((await d.value).suggested_filename == 'metatreino-antes-e-depois-quadrado.jpg', 'imagem de antes e depois: salvar no celular')
        await E("(()=>{navigator.canShare=()=>true;navigator.share=o=>{window.__sh=[o.files[0].name,o.files[0].type,o.files[0].size>20000];return Promise.resolve()}})()"); await pg.click('#mt3621-go'); await W(900); ok(await E("window.__sh && window.__sh[2]"), 'imagem de antes e depois: abre o compartilhamento do celular'); await E("closeModal()")
        # treino do histórico
        await E("shareWorkoutImage(state.modules.lift.history.length-1)"); await W(900); ok(await E("(()=>{const r=document.querySelector('#modal-inner .mts-acoes').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>0&&document.getElementById('modal-inner').scrollTop===0})()"), 'treino do histórico: Compartilhar e Salvar à vista, sem rolar')
        ok(await E("!document.getElementById('mt3621-com')"), 'sem perfil na comunidade: não oferece publicar')
        async with pg.expect_download() as d: await pg.click('text=Salvar imagem')
        ok((await d.value).suggested_filename.startswith('metatreino-musculacao'), 'treino do histórico: salvar no celular')
        await E("closeModal()"); await E("socCriarPerfil('testefoto','Teste',false)"); await E("MTS.cargas='tudo';_mtsSalvaPref('cargas','tudo');_mtsSalvaPref('vol','1');shareWorkoutImage(state.modules.lift.history.length-1)"); await W(900)
        antes = await E("Object.keys(window.__mockFS).filter(k=>/^publicacoes|^posts|^fotos/.test(k)).length"); await E("window.__txt=[]"); await pg.click('#mt3621-com'); await W(1500)
        t = await E("window.__txt"); ok(await E("/Nova publicação/.test(document.getElementById('modal-inner').innerText) && /^data:image/.test(window.__socFoto||'')"), 'comunidade: abre a publicação com o cartão pronto')
        ok(not any(' kg' in x or 'olume' in x for x in t), 'comunidade: o cartão vai sem cargas e sem volume, mesmo se no celular estiver ligado', t)
        ok(await E("Object.keys(window.__mockFS).filter(k=>/^publicacoes|^posts|^fotos/.test(k)).length") == antes, 'comunidade: nada é publicado antes do toque em Publicar')
        await E("closeModal()"); ok(await E("Object.values(window.__mockFS).every(v=>!/\"pose\":\"frente\"/.test(JSON.stringify(v)))"), 'fotos de evolução: nada delas na nuvem')
        await E("goTab('history')"); await W(600); ok(await E("!/\\d\\.\\dh/.test(document.getElementById('h-total').textContent)"), 'histórico: horas com vírgula')
        for t in ('zepp', 'ardosia', 'areia', 'natal'): await E("t=>setTheme(t)", t); await E("(()=>{window.__e=mtEtapasAbrir('Preparando seu relatório',{total:3,primeiro:'Reunindo'})})()"); await W(300); v = await E("getComputedStyle(document.querySelector('#mt-etapas-ov .et-cena')).backgroundImage"); ok('monte-' in v, f'relatório: carregamento com a montanha do tema {t}', v); await E("window.__e.fim('Pronto')"); await W(2200)
        # entrada
        await E("setTheme('zepp');document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));document.getElementById('scr-auth').classList.add('active')"); await W(400)
        ok(await E("!!document.querySelector('#scr-auth .ent-cena .abx-monte') && ['google-btn','auth-email','auth-pass','auth-submit','auth-forgot'].every(i=>document.getElementById(i))"), 'entrada: cenário novo e todos os campos no lugar')
        await E("toggleAuthMode()"); await W(200); ok(await E("!document.getElementById('auth-name-field').classList.contains('hidden')"), 'entrada: criar conta continua')
        err = [e for e in err if 'ERR_' not in str(e) and '404' not in str(e)]; ok(not err, 'celular: sem erros de JavaScript', err[:3]); await b.close()
        # computador
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h in ((1024, 768), (1440, 900), (1920, 1080)):
            c = await b.new_context(viewport={'width': w, 'height': h}, locale='pt-BR', timezone_id='America/Manaus'); pg = await c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:150])); E = pg.evaluate
            await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_function("document.querySelector('.screen.active')&&document.querySelector('.screen.active').id==='scr-quiz'", timeout=20000); await E("mtSemente({semanas:8});setTheme('zepp')"); await pg.wait_for_timeout(5000)
            await E("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso,#mt-abertura').forEach(e=>e.remove());closeModal();goTab('home')"); await pg.wait_for_timeout(900)
            r = await E("(()=>{const f=[...document.querySelector('#scr-home .wrap').children].filter(e=>e.offsetHeight&&e.offsetWidth).map(e=>e.getBoundingClientRect());let s=0;for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++){const a=f[i],b=f[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>4&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>4)s++}const q=document.getElementById('home-quick').getBoundingClientRect(),t=document.getElementById('today-slot').getBoundingClientRect(),m=document.querySelector('#mt-cena .c-monte').getBoundingClientRect();return{s,col:q.left>t.right,lat:document.documentElement.scrollWidth<=innerWidth,m:m.right<=innerWidth+2&&m.width<700}})()")
            ok(r['col'] and r['s'] == 0 and r['lat'] and r['m'], f'computador {w}: Início em duas colunas, sem sobreposição, montanha inteira', r)
            await pg.mouse.move(w*.6, h*.7); await pg.mouse.wheel(0, 500); await pg.wait_for_timeout(500); ok(await E("scrollY>0||[...document.querySelectorAll('.screen.active,.screen.active .wrap')].some(e=>e.scrollTop>0)"), f'computador {w}: a tela rola com o mouse')
            ok(not er, f'computador {w}: sem erros', er[:2]); await c.close()
        await b.close()
    print(f'{sum(R)} ok / {len(R)-sum(R)} falhas')
asyncio.run(main())
