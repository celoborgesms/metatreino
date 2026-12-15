#!/usr/bin/env python3
# RC 32.2/RC33 — personagem do Meta Assistente em navegador real (Chrome headless) + Firebase
# SIMULADO (testes/rc18-kit). NÃO é Android físico: o avatar
# no aparelho do Marcelo só se confirmam lá.
# Uso: python3 testes/rc18-kit/monta_site.py . /tmp/mt-site322
#      (cd /tmp/mt-site322 && python3 -m http.server 8767 &)
#      python3 testes/rc322.py http://localhost:8767/index.html
import asyncio, sys, json, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8767/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:400]) if extra != '' else '')
async def js(pg, code, espera=500):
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

        print('[Avatar do personagem]')
        fab = await js(pg, "(()=>{const f=document.getElementById('ma-fab');const i=f&&f.querySelector('img.mt322-fab-img');return {src:i?i.getAttribute('src'):'',aria:f?f.getAttribute('aria-label'):''}})()")
        conf('FAB é o personagem com aria-label Meta Assistente', 'img/vetor/' in (fab or {}).get('src','') and 'Meta Assistente' in (fab or {}).get('aria',''), fab)
        card = await js(pg, "!!document.getElementById('rc32-vetor-card')")
        conf('sem cartão duplicado na Home (RC33)', card is False, card)
        await js(pg, "setTheme('ametista'); 1", 800)
        fab2 = await js(pg, "document.querySelector('#ma-fab img.mt322-fab-img').getAttribute('src')")
        conf('trocar para ametista troca o uniforme para roxo na hora', fab2 == 'img/vetor/roxo.webp', fab2)
        await js(pg, "setTheme('zepp'); 1", 800)
        fab3 = await js(pg, "document.querySelector('#ma-fab img.mt322-fab-img').getAttribute('src')")
        conf('trocar para zepp troca o uniforme para laranja', fab3 == 'img/vetor/laranja.webp', fab3)
        carregou = await js(pg, "(()=>{const i=document.querySelector('#ma-fab img');return i.complete&&i.naturalWidth>0})()")
        conf('imagem do avatar carrega de verdade', carregou is True, carregou)

        print('[Avatar no chat]')
        await js(pg, "openAssistant(); 1", 1200)
        await js(pg, "vetorPergunta('como estou indo?'); 1", 4000)
        chat = await js(pg, "document.querySelectorAll('#ma-thread img[data-ma-avatar]').length")
        conf('respostas têm avatar do personagem ao lado (RC33)', (chat or 0) >= 1, chat)
        ouvir = await js(pg, "document.getElementById('modal-inner').innerText.includes('Ouvir')")
        conf('sem botão Ouvir no chat (RC33)', ouvir is False, ouvir)
        await js(pg, "closeAssistant(); 1", 500)

        print('[Sem voz nas configurações (RC33)]')
        await js(pg, "openSomFim(); 1", 900)
        som = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('tela de som sem configuração de voz',
             'Voz do' not in som and 'Testar a voz' not in som and 'Masculina' not in som, som[-600:])
        conf('diagnóstico de vibração presente (RC33)', 'diagnóstico de vibração' in som.lower(), som[-600:])

        conf('zero erros de página', not err, err)
        await b.close()
    print(f"\nRC32.2 navegador: {ok} ok / {len(falhas)} falhas")
    sys.exit(1 if falhas else 0)
asyncio.run(main())
