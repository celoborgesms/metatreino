#!/usr/bin/env python3
# RC 33 — correções do Marcelo em navegador real (Chromium headless) + Firebase
# SIMULADO (testes/rc18-kit). NÃO é Android físico: vibração de verdade, avatar
# e espaçamento no Moto Edge 60 Fusion / Xiaomi só se confirmam lá.
# Uso: python3 testes/rc18-kit/monta_site.py . /tmp/mt-site33
#      (cd /tmp/mt-site33 && python3 -m http.server 8767 &)
#      python3 testes/rc33.py http://localhost:8767/index.html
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
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR',
                                  timezone_id='America/Cuiaba', service_workers='block',
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1000)
        for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)
        await js(pg, "setTheme('zepp'); 1", 600)

        print('[Nome e Home sem duplicação]')
        fab = await js(pg, "document.getElementById('ma-fab').getAttribute('aria-label')")
        conf('FAB é o Meta Assistente', fab == 'Meta Assistente', fab)
        card = await js(pg, "!!document.getElementById('rc32-vetor-card') || !!document.getElementById('vetor-card')")
        conf('sem cartão do assistente duplicando a prontidão', card is False, card)
        pront = await js(pg, "(()=>{const c=document.getElementById('home-pront');return c?c.innerText.slice(0,200):''})()")
        conf('prontidão continua no topo, uma vez', 'PRONTIDÃO' in (pront or '').upper(), pront)
        btn = await js(pg, "(()=>{const c=document.getElementById('home-pront');return !!c&&c.innerText.includes('Conversar sobre hoje')&&!c.querySelector('.mt33-pront-btn')})()")
        conf('botão Conversar dentro do cartão de prontidão', btn is True, btn)
        corpo = await js(pg, "document.body.innerText")
        conf('sem "Vetor" visível na Home', 'Vetor' not in (corpo or ''))

        print('[Espaçamento inferior]')
        await js(pg, "window.scrollTo(0, document.documentElement.scrollHeight); 1", 600)
        fim = await js(pg, """(()=>{
          const els=[...document.querySelectorAll('#scr-home .wrap > *')]
            .filter(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0);
          const ultimo=Math.max(...els.map(e=>e.getBoundingClientRect().bottom));
          const tab=document.querySelector('.tabbar').getBoundingClientRect().top;
          return {vazio:Math.round(tab-ultimo), bodyPad:getComputedStyle(document.body).paddingBottom};
        })()""")
        conf('vazio até a barra inferior é curto (<=28px; era 108px)', fim and fim['vazio'] <= 28, fim)
        await js(pg, "window.scrollTo(0,0); 1", 300)

        print('[Chat: personagem consistente, sem voz]')
        await js(pg, "openAssistant(); 1", 1500)
        await js(pg, "vetorPergunta('como estou indo?'); 1", 4000)
        chat = await js(pg, """(()=>{
          const mi=document.getElementById('modal-inner');
          return {titulo:mi.innerText.includes('Meta Assistente'),
            ouvir:mi.innerText.includes('Ouvir'),
            letraV:[...mi.querySelectorAll('div')].some(d=>d.children.length===0&&d.textContent.trim()==='V'),
            avatares:document.querySelectorAll('#modal-inner img[data-ma-avatar]').length,
            dentroBolha:document.querySelectorAll('#ma-thread img.mt322-chat-avatar').length,
            src:(document.querySelector('#modal-inner img[data-ma-avatar]')||{}).getAttribute?.('src')||''};
        })()""")
        conf('cabeçalho Meta Assistente', chat and chat['titulo'], chat)
        conf('sem botão Ouvir', chat and not chat['ouvir'], chat)
        conf('sem letra V solta', chat and not chat['letraV'], chat)
        conf('avatar do personagem no cabeçalho e nas bolhas', chat and chat['avatares'] >= 2, chat)
        conf('sem avatar duplicado dentro da bolha', chat and chat['dentroBolha'] == 0, chat)
        conf('uniforme acompanha o tema (zepp=laranja)', chat and chat['src'] == 'img/vetor/laranja.webp', chat)
        await js(pg, "closeAssistant(); 1", 400)

        print('[Personalização: Padrão × Tudo × Personalizado]')
        await js(pg, "openPersonalizarInicio(); 1", 900)
        presets = await js(pg, "[...document.querySelectorAll('.mt33-preset')].map(e=>e.innerText.replace(/\\n/g,' '))")
        conf('presets Padrão/Tudo/Personalizado visíveis',
             presets and any('Padrão' in x for x in presets) and any('Tudo' in x for x in presets), presets)
        # aplica Tudo pelo botão real
        await pg.click(".mt33-preset[data-preset='tudo']"); await pg.clock.run_for(700)
        tudo = await js(pg, "({preset:state.inicioPreset, ocultos:state.inicioOcultos})")
        conf('Tudo grava preset e não esconde bloco', tudo and tudo['preset']=='tudo' and tudo['ocultos']==[], tudo)
        # aplica Padrão pelo botão real
        await pg.click(".mt33-preset[data-preset='padrao']"); await pg.clock.run_for(700)
        padrao = await js(pg, "({preset:state.inicioPreset, ocultos:state.inicioOcultos})")
        conf('Padrão grava preset enxuto (diferente do Tudo)',
             padrao and padrao['preset']=='padrao' and len(padrao['ocultos'])>=5, padrao)
        await js(pg, "closeModal(); goTab('home'); 1", 900)
        vis = await js(pg, """(()=>{
          const v=sel=>{const e=document.querySelector(sel);return e?getComputedStyle(e).display!=='none':null};
          return {frase:v('#scr-home .quote'), plano:v('#scr-home .plan-card'), treinos:v('#your-list')};
        })()""")
        conf('Padrão esconde frase/plano na Home de verdade',
             vis and vis['frase'] in (False,None) and vis['plano'] in (False,None), vis)
        # volta ao Tudo e confere que os blocos reaparecem
        await js(pg, "openPersonalizarInicio(); 1", 800)
        await pg.click(".mt33-preset[data-preset='tudo']"); await pg.clock.run_for(700)
        await js(pg, "closeModal(); goTab('home'); 1", 900)
        vis2 = await js(pg, """(()=>{
          const v=sel=>{const e=document.querySelector(sel);return e?getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0:null};
          return {frase:v('#scr-home .quote'), plano:v('#scr-home .plan-card')};
        })()""")
        conf('Tudo traz os blocos de volta (visíveis)', vis2 and vis2['frase'] and vis2['plano'], vis2)
        # mexer num interruptor vira personalizado (se houver interruptores = Premium)
        await js(pg, "openPersonalizarInicio(); 1", 800)
        tem_sw = await js(pg, "document.querySelectorAll('#modal-inner .pi-sw').length")
        if tem_sw:
            await pg.click("#modal-inner .pi-sw"); await pg.clock.run_for(600)
            pers = await js(pg, "state.inicioPreset")
            conf('mexer num bloco vira Personalizado', pers == 'personalizado', pers)
        await js(pg, "mt33AplicarPreset('padrao'); closeModal(); 1", 500)
        await pg.reload(); await pg.clock.run_for(6000)
        for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)
        depois = await js(pg, "state.inicioPreset")
        conf('preset sobrevive a recarregar', depois == 'padrao', depois)

        print('[Vibração: interruptor governa, diagnóstico]')
        await js(pg, "localStorage.setItem('mt_vib_ok','0'); localStorage.setItem('mt_vib_ok_em',String(Date.now())); localStorage.setItem('mt_descanso_vibrar','1'); 1", 300)
        ligado = await js(pg, "restVibrarLigado()")
        conf('"não senti" recente NÃO desliga a vibração (era a trava)', ligado is True, ligado)
        await js(pg, "openSomFim(); 1", 1000)
        som = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('diagnóstico de vibração na tela de som', 'diagnóstico de vibração' in (som or '').lower(), (som or '')[-500:])
        conf('sem configuração de voz na tela de som', 'Testar a voz' not in (som or '') and 'Masculina' not in (som or ''))
        teste = await js(pg, "mtTestarVibracao()")
        conf('teste de vibração responde (enviado/recusado/sem-api)', teste in ('enviado','recusado','sem-api'), teste)
        status = await js(pg, "document.getElementById('mt32-vib-status').innerText")
        conf('resultado do teste é visível', bool(status and len(status) > 20), status)
        await js(pg, "mtVibResposta(false); 1", 800)
        pref = await js(pg, "localStorage.getItem('mt_descanso_vibrar')")
        conf('responder "não senti" não grava desligado', pref == '1', pref)
        await js(pg, "setRestVibrar(false); 1", 600)
        conf('interruptor desliga de verdade', await js(pg, "restVibrarLigado()") is False)
        await js(pg, "setRestVibrar(true); closeModal(); 1", 600)
        conf('interruptor religa de verdade', await js(pg, "restVibrarLigado()") is True)

        print('[Mapa muscular sem flash]')
        await js(pg, "mmAbrir({modo:'livre'}); 1", 900)
        svg1 = await js(pg, "document.querySelector('#mm-palco svg')?.outerHTML.length||0")
        await js(pg, "mmSel('peito'); 1", 500)
        mapa = await js(pg, """(()=>{
          const palco=document.getElementById('mm-palco');
          const sel=[...palco.querySelectorAll('.mm-m.sel')].map(e=>e.dataset.m);
          const coloridos=[...palco.querySelectorAll('.mm-m')].filter(e=>e.style.fill).map(e=>e.dataset.m);
          const trans=getComputedStyle(palco.querySelector('.mm-m')).transitionProperty;
          return {sel, coloridos:[...new Set(coloridos)], trans};
        })()""")
        conf('selecionar peito destaca só o peito', mapa and set(mapa['sel'])=={'peito'}, mapa)
        conf('só o selecionado fica colorido (Explorar)', mapa and set(mapa['coloridos'])=={'peito'}, mapa)
        conf('sem transition de fill (sem flash)', mapa and 'fill' not in mapa['trans'], mapa)
        for musculo in ['biceps','abdomen','quadriceps']:
            await js(pg, f"mmSel('{musculo}'); 1", 400)
            m2 = await js(pg, """(()=>{
              const palco=document.getElementById('mm-palco');
              return {sel:[...new Set([...palco.querySelectorAll('.mm-m.sel')].map(e=>e.dataset.m))],
                      coloridos:[...new Set([...palco.querySelectorAll('.mm-m')].filter(e=>e.style.fill).map(e=>e.dataset.m))]};
            })()""")
            conf(f'selecionar {musculo} troca limpo', m2 and m2['sel']==[musculo] and m2['coloridos']==[musculo], m2)
        await js(pg, "closeModal(); 1", 400)

        conf('zero erros de página', not err, err)
        await b.close()
    print(f"\nRC33 navegador+mock: {ok} ok / {len(falhas)} falhas")
    sys.exit(1 if falhas else 0)
asyncio.run(main())
