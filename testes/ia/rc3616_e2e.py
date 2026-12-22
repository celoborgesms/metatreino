"""RC 36.16 — janela única, teclado, perguntas do app, Voltar do Android, avisos, computador e bandeira."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from sonda import abrir
from playwright.async_api import async_playwright
N = [0, 0]
def ok(c, m): N[0 if c else 1] += 1; print(('OK    ' if c else 'FALHA ') + m)
VIS = "(s)=>{const e=document.querySelector(s);if(!e)return false;const b=e.getBoundingClientRect(),v=window.__vv||{t:0,h:innerHeight};return b.width>0&&b.top>=v.t-1&&b.bottom<=v.t+v.h+1}"
async def main():
    async with async_playwright() as p:
        b, pg, er = await abrir(p, 390, '{semanas:6}', '2027-03-10T10:00:00'); E = pg.evaluate; W = pg.wait_for_timeout; await W(4500)
        # topo e ações fixos com o conteúdo rolado
        await E("mt36CheckIn()"); await W(400)
        ok(await E(VIS, '.jan-x') and await E(VIS, '.jan-pe .btn-primary'), 'check-in: ✕ e Salvar à vista ao abrir')
        await E("document.getElementById('modal-inner').scrollTop=99999"); await W(200)
        ok(await E(VIS, '.jan-x') and await E(VIS, '.jan-pe .btn-primary'), 'check-in: continuam à vista no fim da rolagem')
        ok(await E("(()=>{const m=document.getElementById('modal-inner'),p=m.querySelector('.jan-pe').getBoundingClientRect();const u=[...m.querySelectorAll('textarea,input,button')].filter(e=>!e.closest('.jan-pe,.jan-topo')&&e.offsetParent).pop().getBoundingClientRect();return u.bottom<=p.top+2})()"), 'check-in: o último campo não fica atrás das ações')
        ok(await E("document.querySelectorAll('#modal-inner .jan-topo').length===1 && document.getElementById('modal-inner').getAttribute('role')==='dialog'"), 'um topo só, janela identificada para leitor de tela')
        # redesenho interno não duplica
        await E("[...document.querySelectorAll('#modal-inner button')].find(b=>/Sei os horários/.test(b.textContent)).click()"); await W(300)
        ok(await E("document.querySelectorAll('#modal-inner .jan-topo').length===1 && document.querySelectorAll('#modal-inner .jan-pe').length===1"), 'redesenhar a janela não repete topo nem ações')
        # teclado (visualViewport simulado: 844 -> 430)
        await E("""()=>{ const vv=visualViewport; window.__vv={t:0,h:430}; Object.defineProperty(vv,'height',{get:()=>window.__vv?430:innerHeight,configurable:true}); }""")
        await E("[...document.querySelectorAll('#modal-inner input,#modal-inner textarea')].filter(e=>e.offsetParent).pop().focus()"); await E("visualViewport.dispatchEvent(new Event('resize'))"); await W(600)
        r = await E("(()=>{const m=document.getElementById('modal-inner').getBoundingClientRect(),a=document.activeElement.getBoundingClientRect(),p=document.querySelector('.jan-pe').getBoundingClientRect(),t=document.querySelector('.jan-topo').getBoundingClientRect();return [m.bottom<=430,a.top>=t.bottom-1&&a.bottom<=p.top+1,/INPUT|TEXTAREA/.test(document.activeElement.tagName)]})()")
        ok(all(r), f'teclado aberto: janela na área livre e campo em uso visível {r}'); ok(await E(VIS, '.jan-x') and await E(VIS, '.jan-pe .btn-primary'), 'teclado aberto: ✕ e Salvar à vista')
        await E("window.__vv=null;visualViewport.dispatchEvent(new Event('resize'))"); await W(200); ok(not await E("document.documentElement.classList.contains('jan-teclado')"), 'teclado fechado: volta ao tamanho normal')
        # pergunta dentro da janela: digitar o sono
        await E("closeModal()"); await W(400); await E("state.iaMemoria=[{id:'k1',categoria:'objetivo',texto:'Ganhar força',em:Date.now(),origem:'aluno'}];mt3612MemoriaAbrir()"); await W(400); await E("window.__p=mt3612MemoriaEditar('k1');void 0"); await W(300)
        ok(await E("!!document.getElementById('mt-perg') && document.getElementById('modal-back').classList.contains('on')"), 'pergunta aparece por cima, janela continua embaixo')
        await pg.fill('#mp-v', 'Correr 10 km'); await pg.keyboard.press('Enter'); await W(700)
        ok(await E("!document.getElementById('mt-perg') && state.iaMemoria[0].texto==='Correr 10 km' && /Correr 10 km/.test(document.getElementById('modal-inner').innerText) && document.getElementById('modal-back').classList.contains('on')"), 'responder grava o texto e mantém a janela aberta')
        # Voltar do Android com a pergunta aberta fecha só a pergunta
        await E("window.__p=mt3612MemoriaEditar('k1');void 0"); await W(300); await E("history.back()"); await W(600)
        ok(await E("!document.getElementById('mt-perg') && document.getElementById('modal-back').classList.contains('on')"), 'Voltar: fecha a pergunta, não a janela')
        await E("history.back()"); await W(700)
        aberta = await E("document.getElementById('modal-back').classList.contains('on')"); desc = await E("!!document.querySelector('.jan-descarta')")
        ok((not aberta) or desc, 'Voltar de novo: fecha a janela (ou pergunta se quer descartar)')
        await E("(()=>{const x=document.querySelector('.jan-descarta [data-k=sai]');if(x)x.click();closeModal()})()"); await W(500)
        # confirmação perigosa: cancelar não apaga, confirmar apaga
        await E("state.metasDesempenho=[{id:'m1',tipo:'forca',nome:'Supino',ex:'x',alvo:80,em:Date.now()}];window.__p=mdExcluir('m1');void 0"); await W(300)
        ok(await E("document.activeElement.dataset.r==='0'"), 'pergunta de exclusão: foco começa em Cancelar'); await pg.click('#mt-perg [data-r="0"]'); await W(600)
        ok(await E("state.metasDesempenho.length===1"), 'cancelar não apaga'); await E("window.__p=mdExcluir('m1');void 0"); await W(300); await pg.click('#mt-perg [data-r="1"]'); await W(700)
        ok(await E("state.metasDesempenho.length===0 && document.querySelector('.screen.active').id!=='scr-auth'"), 'confirmar apaga e o app continua na tela')
        # avisos
        await E("goTab('home');toast('Teste de aviso no topo')"); await W(400)
        ok(await E("(()=>{const t=document.querySelector('#toast-wrap .toast');const b=t&&t.getBoundingClientRect();return !!b&&b.bottom<150})()"), 'aviso rápido aparece no topo')
        # bandeira
        a = await E("(()=>{const c=document.querySelector('.c-pano');return c.toDataURL().length+':'+c.toDataURL().slice(-400)})()"); await W(500); c2 = await E("(()=>{const c=document.querySelector('.c-pano');return c.toDataURL().length+':'+c.toDataURL().slice(-400)})()")
        ok(a != c2, 'bandeira: o tecido se move'); ms = await E("mt3615Cena.custoBandeira?mt3615Cena.custoBandeira():-1"); print('      custo por quadro da bandeira (ms, neste computador):', ms)
        ok(not [x for x in er if 'ERR_' not in x and 'Failed to load' not in x], 'sem erros de página: ' + str(er[:2])); await b.close()
        # deitado e computador
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for nome, w, h, mob in (('deitado', 844, 390, True), ('computador', 1440, 900, False), ('computador menor', 1100, 760, False)):
            c = await nav.new_context(viewport={'width':w,'height':h}, is_mobile=mob, has_touch=mob, locale='pt-BR', timezone_id='America/Manaus'); g = await c.new_page(); await g.goto('http://localhost:8765/index.html'); await g.wait_for_function("document.querySelector('.screen.active')?.id==='scr-quiz'"); await g.evaluate("mtSemente({semanas:8})"); await g.wait_for_timeout(5000); await g.evaluate("closeModal();mt36CheckIn()"); await g.wait_for_timeout(500)
            r = await g.evaluate("(()=>{const m=document.getElementById('modal-inner').getBoundingClientRect();return [Math.abs((m.left+m.right)/2-innerWidth/2)<3,m.top>=0&&m.bottom<=innerHeight,Math.round(m.width)]})()"); ok(r[0] and r[1] and await g.evaluate(VIS, '.jan-pe .btn-primary'), f'{nome}: janela centralizada, com Salvar à vista {r}')
            if not mob:
                for aba in ('home', 'sessions', 'perf', 'history'):
                    await g.evaluate(f"closeModal();goTab('{aba}')"); await g.wait_for_timeout(1500)
                    n = await g.evaluate("""()=>{const w=document.querySelector('.screen.active .wrap'),e=[...w.children].filter(x=>x.offsetHeight>3&&getComputedStyle(x).position!=='absolute').map(x=>[x.id||x.className,x.getBoundingClientRect()]);const r=[];e.forEach((a,i)=>e.slice(i+1).forEach(b=>{const x=Math.min(a[1].right,b[1].right)-Math.max(a[1].left,b[1].left),y=Math.min(a[1].bottom,b[1].bottom)-Math.max(a[1].top,b[1].top);if(x>3&&y>3)r.push(a[0]+' x '+b[0]+' '+Math.round(y))}));return r}"""); ok(not n, f'{nome}, {aba}: nenhum cartão sobre outro {n[:4]}')
                    if w == 1440 and aba in ('perf','home'): await g.screenshot(path=f'/tmp/d-{aba}.png')
            else: await g.screenshot(path='/tmp/d-deit.png'); await g.evaluate("closeModal();goTab('home')"); await g.wait_for_timeout(1200); await g.screenshot(path='/tmp/d-deit2.png')
            await c.close()
        await nav.close()
    print(f'{N[0]} ok / {N[1]} falhas')
asyncio.run(main())
