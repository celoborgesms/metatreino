"""Sonda da Etapa 2: abre o app de teste, semeia uma conta e roda um trecho JS por cenário.
Uso: python3 sonda.py CENARIO [largura]
Cenários definidos em CENARIOS (JS devolvendo um objeto JSON)."""
import asyncio, json, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/index.html'

async def abrir(p, largura=390, semente='{}', relogio=None):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': largura, 'height': 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='pt-BR', timezone_id='America/Manaus')
    pg = await ctx.new_page()
    if relogio:
        import datetime
        await pg.clock.install(time=datetime.datetime.fromisoformat(relogio))
    erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)[:200]))
    pg.on('console', lambda m: erros.append('console: ' + m.text[:200]) if m.type == 'error' else None)
    await pg.goto(URL)
    await pg.wait_for_function("document.querySelector('.screen.active') && document.querySelector('.screen.active').id==='scr-quiz'", timeout=20000)
    await pg.evaluate(f"mtSemente({semente})")
    await pg.wait_for_timeout(1500)
    await pg.evaluate("try{closeModal()}catch(e){}; document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove())")
    return b, pg, erros

async def rodar(js_lista, largura=390, semente='{}', fotos=None, relogio=None):
    async with async_playwright() as p:
        b, pg, erros = await abrir(p, largura, semente, relogio)
        saidas = []
        for i, js in enumerate(js_lista):
            if isinstance(js, (int, float)):
                await pg.wait_for_timeout(js); continue
            if isinstance(js, dict) and 'hora' in js:
                import datetime
                await pg.clock.set_system_time(datetime.datetime.fromisoformat(js['hora']))
                await pg.wait_for_timeout(300); continue
            try:
                r = await pg.evaluate(js)
            except Exception as e:
                r = 'ERRO: ' + str(e)[:300]
            saidas.append(r)
            if fotos:
                await pg.screenshot(path=f'{fotos}-{i}.png')
        await b.close()
        return saidas, erros

if __name__ == '__main__':
    arq = sys.argv[1]
    cfg = json.load(open(arq))
    s, e = asyncio.run(rodar(cfg['js'], cfg.get('largura', 390), cfg.get('semente', '{}'), cfg.get('fotos'), cfg.get('relogio')))
    print(json.dumps({'saidas': s, 'erros': e[:15]}, ensure_ascii=False, indent=1)[:12000])
