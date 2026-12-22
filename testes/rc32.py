#!/usr/bin/env python3
# RC 32 — caminhos do usuário em navegador real (Chrome headless) + Firebase SIMULADO
# (testes/rc18-kit). NÃO é Firebase real nem Android físico: vibração/notificação do
# sistema e display-mode standalone de verdade só no aparelho.
# Uso: python3 testes/rc18-kit/monta_site.py . /tmp/mt-site32
#      (cd /tmp/mt-site32 && python3 -m http.server 8766 &)
#      python3 testes/rc32.py http://localhost:8766/index.html
import asyncio, sys, json, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8766/index.html')
BASE = URL.rsplit('/', 1)[0] + '/'
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:400]) if extra != '' else '')
async def js(pg, code, espera=400):
    r = await pg.evaluate(code); await pg.clock.run_for(espera); return r
async def main():
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':360,'height':800}, locale='pt-BR',
                                  timezone_id='America/Cuiaba', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(800)
        for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)

        print('[Identidade e Home]')
        fab = await js(pg, "(()=>{const f=document.querySelector('[aria-label=\"Meta Assistente\"]');return f?f.outerHTML.slice(0,200):''})()")
        conf('FAB do Meta Assistente sem emoji (RC33)', bool(fab) and '💬' not in fab, fab)
        corpo = await js(pg, "document.body.innerText.slice(0,4000)")
        conf('sem "Vetor" visível na tela (RC33)', 'Vetor' not in corpo)
        vermais = await js(pg, "!![...document.querySelectorAll('button,a')].find(e=>/ver mais/i.test(e.textContent))")
        conf('Home enxuta com "ver mais" p/ quem nunca personalizou', vermais is True)
        card = await js(pg, "!!document.getElementById('rc32-vetor-card')")
        conf('sem cartão duplicado do assistente na Home (RC33)', card is False)

        print('[Meta Assistente: memória round-trip e compreensão]')
        await js(pg, "openAssistant(); 1", 1200)
        await js(pg, "vetorPergunta('meu joelho ta doendo'); 1", 3500)
        mem = await js(pg, "Object.keys(localStorage).filter(k=>k.startsWith('mt_vetor_mem_')).map(k=>k+'='+localStorage.getItem(k)).join(' ')")
        conf('dor no joelho gravada na memória local', 'joelho' in (mem or ''), mem)
        await pg.reload(); await pg.clock.run_for(6000)
        for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)
        await js(pg, "openAssistant(); 1", 1200)
        await js(pg, "vetorPergunta('quero correr hoje, o que voce sugere?'); 1", 4000)
        th = await js(pg, "document.getElementById('ma-thread').innerText")
        conf('após recarregar, resposta usa a memória (joelho/sem impacto)', 'joelho' in th.lower() or 'impacto' in th.lower(), th[-500:])
        await js(pg, "vetorPergunta('to canssado hj'); 1", 4000)
        th = await js(pg, "document.getElementById('ma-thread').innerText")
        conf('typo "canssado" compreendido (não cai no desconhecido)', 'surpresa' not in th.lower(), th[-400:])
        await js(pg, "vetorPergunta('xyzzy plugh'); 1", 3500)
        botoes = await js(pg, "document.querySelectorAll('#ma-thread button').length")
        conf('desconhecido oferece botões de comandos próximos', (botoes or 0) >= 3, botoes)
        await js(pg, "closeAssistant(); 1", 500)

        print('[Semana de corrida e setup 2 dias]')
        await js(pg, "goTab('sessions'); renderSessions(); 1", 1200)
        btn = await js(pg, "[...document.querySelectorAll('#scr-sessions button')].filter(e=>/semana de corrida/i.test(e.textContent)).length")
        conf('botão Semana de corrida na aba Treinos (sem duplicar)', btn == 1, btn)
        await js(pg, "[...document.querySelectorAll('#scr-sessions button')].find(e=>/semana de corrida/i.test(e.textContent)).click(); 1", 900)
        modal = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('botão abre a semana de corrida', 'corrida' in modal.lower(), modal[:300])
        await js(pg, "closeModal(); openSetupScreen('lift'); 1", 1500)
        dois = await js(pg, "[...document.querySelectorAll('#lift-days .opt, #lift-days .rc32-opt')].map(e=>e.textContent.trim()).join('|')")
        conf('setup oferece opção 2 dias', '2' in (dois or ''), dois)
        await js(pg, "closeModal(); 1", 400)

        print('[Vibração: diagnóstico e armadilha desarmada]')
        await js(pg, "localStorage.setItem('mt_vib_ok','0'); localStorage.removeItem('mt_vib_ok_em'); openSomFim(); 1", 900)
        som = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('tela de som tem testar vibração + permissão + orientações',
             'vibra' in som.lower() and ('silencioso' in som.lower() or 'não perturbe' in som.lower()), som[:600])
        estado = await js(pg, "typeof mtVibOferecer==='function' ? mtVibOferecer() : null")
        conf('"não senti" antigo sem data não desliga para sempre', estado is True, estado)
        await js(pg, "closeModal(); 1", 400)

        print('[Conheca standalone]')
        pg2 = await ctx.new_page()
        await pg2.add_init_script("const mm=window.matchMedia; window.matchMedia=q=>q.includes('standalone')?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:mm(q);")
        await pg2.goto(BASE + 'conheca/'); await pg2.wait_for_timeout(1500)
        conf('/conheca em standalone redireciona p/ o app', pg2.url.rstrip('/').endswith(BASE.rstrip('/')) or pg2.url == BASE, pg2.url)
        pg3 = await ctx.new_page()
        await pg3.goto(BASE + 'conheca/?ver=1'); await pg3.wait_for_timeout(1200)
        txt = await pg3.evaluate("document.body.innerText.slice(0,3000)")
        conf('?ver=1 mostra a divulgação, já com Meta Assistente (RC33)', 'Meta Assistente' in txt and 'Vetor' not in txt, txt[:300])

        conf('zero erros de página', not err, err[:3])
        print(f"\nRC32 navegador+mock: {ok} ok / {len(falhas)} falhas")
        if falhas: print('falhas:', falhas); sys.exit(1)
asyncio.run(main())
