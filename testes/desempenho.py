import asyncio, json
from playwright.async_api import async_playwright
INIT = """window.__iv = 0; const _si = window.setInterval; window.setInterval = function(){ window.__iv++; return _si.apply(this, arguments); };
window.__mo = 0; { const _MO = window.MutationObserver; window.MutationObserver = class extends _MO { constructor(cb){ super(cb); window.__mo++; } }; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844}, service_workers='block')).new_page()
        err = []; pg.on('pageerror', lambda e: err.append(str(e)[:200]))
        await pg.add_init_script(INIT + "window.__MOCK_USER = {uid:'pf', displayName:'A', email:'pf@example.com', emailVerified:true};")
        t0 = await pg.evaluate("performance.now()") if False else None
        await pg.goto('http://localhost:8769/index.html')
        await pg.wait_for_function("window.__mtOk && typeof state !== 'undefined' && !!state.user", timeout=15000)
        pronto = await pg.evaluate("Math.round(performance.now())")
        await pg.wait_for_timeout(3000)
        await pg.evaluate("mtSemente({semanas:10})"); await pg.wait_for_timeout(2000)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        base = await pg.evaluate("({ iv: window.__iv, mo: window.__mo, nos: document.getElementsByTagName('*').length, log: (window.__mockLog||[]).length, heap: performance.memory ? performance.memory.usedJSHeapSize : 0 })")
        tempos = {}
        for aba in ['home','sessions','perf','challenges','profile']:
            ms = await pg.evaluate(f"(()=>{{ const t = performance.now(); goTab('{aba}'); return Math.round(performance.now() - t); }})()")
            await pg.wait_for_timeout(300); tempos[aba] = ms
        nos = []
        for i in range(90):
            for aba in ['home','sessions','perf','challenges','profile']:
                await pg.evaluate(f"goTab('{aba}'); 1")
            await pg.wait_for_timeout(30)
            if i % 30 == 29: await pg.evaluate("goTab('home')"); await pg.wait_for_timeout(300); nos.append(await pg.evaluate("[document.getElementsByTagName('*').length, document.querySelectorAll('style').length, performance.memory.usedJSHeapSize]"))
        print('crescimento', nos)
        await pg.wait_for_timeout(1500)
        depois = await pg.evaluate("({ iv: window.__iv, mo: window.__mo, nos: document.getElementsByTagName('*').length, log: (window.__mockLog||[]).length, heap: performance.memory ? performance.memory.usedJSHeapSize : 0, escritas: (window.__mockLog||[]).slice(-200).map(x=>x[0]).join(',') })")
        print(json.dumps({ 'pronto_ms': pronto, 'abrir_aba_ms': tempos, 'antes': base, 'depois_150_trocas': {k:v for k,v in depois.items() if k!='escritas'}, 'ops_nuvem_nas_trocas': depois['log'] - base['log'], 'erros': err }, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
