#!/usr/bin/env python3
# RC 35 — correção do mapa muscular: somente Frente/Costas (desenho original),
# sem rotação/arrastar/vista lateral; bloqueio e "deixou de treinar" preservados.
# Navegador Chromium headless + Firebase SIMULADO (testes/rc18-kit).
# NÃO é aparelho físico nem Firebase real.
# Uso: python3 fonte/montar.py
#      python3 testes/rc18-kit/monta_site.py . /tmp/mt-site35
#      (cd /tmp/mt-site35 && python3 -m http.server 8769 &)
#      python3 testes/rc35.py http://localhost:8769/index.html [pasta-de-prints]
import asyncio, sys, json, os
from playwright.async_api import async_playwright

URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8769/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc35-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0
falhas = []

def conf(nome, cond, extra=''):
    global ok
    if cond:
        ok += 1
        print('  ok  ', nome)
    else:
        falhas.append(nome)
        print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:500]) if extra != '' else '')

async def js(pg, code, espera=500):
    r = await pg.evaluate(code)
    await pg.clock.run_for(espera)
    return r

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR',
                                  timezone_id='America/Cuiaba', service_workers='block',
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00')
        await pg.goto(URL)
        await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1")
        await pg.clock.run_for(1000)
        for _ in range(2):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)

        print('[Versão e ausência do giro]')
        versao = await js(pg, """(()=>({app:APP_VERSION, mtp:MTP.versao,
          perfil:(document.getElementById('pf-version')||{}).textContent,
          girar:typeof window.mm34Girar, angulo:typeof window.mt34MapaAngulo,
          girarPara:typeof window.mt34MapaGirarPara}))()""")
        conf('app e app-plus em 2027-rc.35.3 (mapa da RC35 preservado)', versao and versao['app'] == '2027-rc.35.3' and versao['mtp'] == '2027-rc.35.3', versao)
        conf('funções públicas de giro removidas',
             versao and versao['girar'] == 'undefined' and versao['angulo'] == 'undefined' and versao['girarPara'] == 'undefined', versao)

        print('[Frente/Costas e toque nas duas vistas]')
        await js(pg, "mmAbrir({modo:'livre'}); 1", 1200)
        frente = await js(pg, """(()=>({vista:_mm.vista,
          botoes:[...document.querySelectorAll('.mm-vistas button')].map(b=>b.textContent.trim()),
          svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
          camadas:document.querySelectorAll('.mm34-camada,.mm34-palco,[data-camada],.mm34-giro,.mm34-seta').length,
          aria:document.querySelector('#mm-palco svg').getAttribute('aria-label'),
          peito:!!document.querySelector('#mm-palco [data-m=peito]'),
          dorsal:!!document.querySelector('#mm-palco [data-m=dorsal]'),
          subzonas:document.querySelectorAll('#mm-palco [data-sub],#mm-palco .mm34-sub').length,
          texto:document.getElementById('mm-jan').innerText}))()""")
        conf('Frente: um desenho original e controles Frente/Costas',
             frente and frente['vista'] == 'frente' and frente['botoes'] == ['Frente', 'Costas'] and
             frente['svgs'] == 1 and frente['camadas'] == 0 and frente['peito'] and not frente['dorsal'] and
             frente['subzonas'] == 0 and '360' not in frente['texto'] and 'arraste' not in frente['texto'].lower(), frente)

        # toque real no caminho do peito (centro da caixa do SVG path)
        peito = await pg.query_selector('#mm-palco [data-m="peito"]')
        caixa = await peito.bounding_box() if peito else None
        if caixa:
            await pg.mouse.click(caixa['x'] + caixa['width'] / 2, caixa['y'] + caixa['height'] / 2)
            await pg.clock.run_for(700)
        sel_frente = await js(pg, "({sel:_mm.sel, ficha:document.getElementById('mm-ficha').innerText.slice(0,120)})")
        conf('toque na Frente seleciona o músculo e abre a ficha',
             sel_frente and sel_frente['sel'] == 'peito' and 'Peitoral' in sel_frente['ficha'], sel_frente)

        # arrastar sobre o palco não gira, não cria camada e não deforma o SVG
        palco = await pg.query_selector('#mm-palco')
        caixa_palco = await palco.bounding_box() if palco else None
        if caixa_palco:
            x = caixa_palco['x'] + caixa_palco['width'] * 0.35
            y = caixa_palco['y'] + caixa_palco['height'] * 0.45
            await pg.mouse.move(x, y)
            await pg.mouse.down()
            await pg.mouse.move(x + 130, y, steps=12)
            await pg.mouse.up()
            await pg.clock.run_for(700)
        arrasto = await js(pg, """(()=>{const svg=document.querySelector('#mm-palco > svg.mm-svg');
          const r=svg.getBoundingClientRect();
          return {vista:_mm.vista, svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
            camadas:document.querySelectorAll('.mm34-camada,[data-camada]').length,
            transform:svg.style.transform, proporcao:r.width/r.height,
            texto:document.getElementById('mm-jan').innerText};})()""")
        conf('arrastar não gira nem deforma o corpo',
             arrasto and arrasto['vista'] == 'frente' and arrasto['svgs'] == 1 and arrasto['camadas'] == 0 and
             not arrasto['transform'] and 0.36 < arrasto['proporcao'] < 0.45 and 'Lado ·' not in arrasto['texto'], arrasto)

        await js(pg, "document.querySelector('.mm-vistas button[data-v=costas]').click(); 1", 900)
        costas = await js(pg, """(()=>({vista:_mm.vista,
          svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
          aria:document.querySelector('#mm-palco svg').getAttribute('aria-label'),
          dorsal:!!document.querySelector('#mm-palco [data-m=dorsal]'),
          peito:!!document.querySelector('#mm-palco [data-m=peito]'),
          on:document.querySelector('.mm-vistas button.on').textContent.trim()}))()""")
        conf('Costas: um desenho original de costas',
             costas and costas['vista'] == 'costas' and costas['svgs'] == 1 and costas['dorsal'] and
             not costas['peito'] and costas['on'] == 'Costas', costas)
        dorsal = await pg.query_selector('#mm-palco [data-m="dorsal"]')
        caixa = await dorsal.bounding_box() if dorsal else None
        if caixa:
            await pg.mouse.click(caixa['x'] + caixa['width'] / 2, caixa['y'] + caixa['height'] / 2)
            await pg.clock.run_for(700)
        sel_costas = await js(pg, "({sel:_mm.sel, ficha:document.getElementById('mm-ficha').innerText.slice(0,120)})")
        conf('toque nas Costas seleciona o músculo e abre a ficha',
             sel_costas and sel_costas['sel'] == 'dorsal' and 'dorsal' in sel_costas['ficha'].lower(), sel_costas)
        await js(pg, "mmVista('lado'); 1", 700)
        lado = await js(pg, "({vista:_mm.vista, aria:document.querySelector('#mm-palco svg').getAttribute('aria-label')})")
        conf('mmVista("lado") não abre vista lateral', lado and lado['vista'] == 'frente', lado)

        print('[Bloqueio hoje/semana e deixou de treinar]')
        for modo in ('hoje', 'semana'):
            await js(pg, f"closeModal(); mmAbrir({{modo:'{modo}'}}); 1", 1200)
            bloqueio = await js(pg, """(()=>{const b=document.querySelector('#mm-palco .mm-m.mm35-bloq');
              const antes=_mm.sel; if(b) mmSel(b.dataset.m);
              return {musculo:b&&b.dataset.m, antes, depois:_mm.sel,
                pointer:b&&b.style.pointerEvents, aria:b&&b.getAttribute('aria-disabled'),
                legenda:document.getElementById('mm-leg').innerText.includes('bloqueado')};})()""")
            conf(f'{modo}: não treinado bloqueado e não seleciona',
                 bloqueio and bloqueio['musculo'] and bloqueio['depois'] == bloqueio['antes'] and
                 bloqueio['pointer'] == 'none' and bloqueio['aria'] == 'true' and bloqueio['legenda'], bloqueio)

        await js(pg, """(()=>{state.exFalhas=[
          {exId:'supino-reto-com-barra',nome:'Supino Reto com Barra',part:'Peito',tipo:'pulado',motivo:'dor',musculos:['peito'],at:Date.now()},
          {exId:'remada-baixa',nome:'Remada Baixa',part:'Costas',tipo:'incompleto',seriesFeitas:1,seriesPlanejadas:3,musculos:['dorsal'],at:Date.now()-2*86400000}
        ]; saveData(); closeModal(); mmAbrir({modo:'semana'}); return 1;})()""", 1200)
        deixou = await js(pg, """(()=>({contornos:document.querySelectorAll('#mm-palco .mm-m.mm35-deixou').length,
          chips:[...document.querySelectorAll('.mm35-chip-deixou')].map(c=>c.dataset.mm35Chip),
          legenda:document.getElementById('mm-leg').innerText.includes('deixou de treinar')}))()""")
        conf('semana: deixou de treinar com contorno/chip/legenda',
             deixou and deixou['contornos'] > 0 and 'dorsal' in deixou['chips'] and deixou['legenda'], deixou)
        await js(pg, "document.querySelector('[data-mm35-chip=dorsal]').click(); 1", 900)
        ficha_deixou = await js(pg, """(()=>({vista:_mm.vista, sel:_mm.sel,
          ficha:document.getElementById('mm-ficha').innerText}))()""")
        conf('chip de costas troca para Costas e ficha lista o exercício',
             ficha_deixou and ficha_deixou['vista'] == 'costas' and ficha_deixou['sel'] == 'dorsal' and
             'Remada Baixa' in ficha_deixou['ficha'] and 'incompleto' in ficha_deixou['ficha'], ficha_deixou)

        print('[Matriz visual 320/360/412 × claro/escuro × Frente/Costas]')
        for tema, rotulo in (('claro', 'claro'), ('zepp', 'escuro')):
            for largura in (320, 360, 412):
                await pg.set_viewport_size({'width': largura, 'height': 844})
                await js(pg, f"closeModal(); setTheme('{tema}'); mmAbrir({{modo:'semana'}}); 1", 1000)
                for vista in ('frente', 'costas'):
                    await js(pg, f"document.querySelector('.mm-vistas button[data-v={vista}]').click(); 1", 700)
                    medida = await js(pg, """(()=>{const svg=document.querySelector('#mm-palco > svg.mm-svg');
                      const r=svg.getBoundingClientRect(); const jan=document.getElementById('mm-jan');
                      return {vista:_mm.vista, svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
                        aria:svg.getAttribute('aria-label'), esquerda:r.left, direita:r.right,
                        largura:r.width, altura:r.height, proporcao:r.width/r.height,
                        overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                        botoes:[...document.querySelectorAll('.mm-vistas button')].map(b=>b.textContent.trim()),
                        claro:jan.classList.contains('mm-claro')};})()""", 200)
                    conf(f'{rotulo} {largura}px {vista}: corpo inteiro, sem transbordo',
                         medida and medida['vista'] == vista and medida['svgs'] == 1 and
                         medida['botoes'] == ['Frente', 'Costas'] and medida['esquerda'] >= -1 and
                         medida['direita'] <= largura + 1 and medida['overflow'] <= 1 and
                         0.36 < medida['proporcao'] < 0.45 and medida['claro'] == (tema == 'claro'), medida)
                    await pg.wait_for_timeout(450)
                    await pg.screenshot(path=f'{SHOTS}/rc35-mapa-{rotulo}-{largura}-{vista}.png')

        conf('sem erros de página', len(err) == 0, err[:5])
        await b.close()

    print(f"\nRC35 navegador (Firebase simulado): {ok} ok / {len(falhas)} falhas")
    if falhas:
        print('Falhas:', falhas)
    sys.exit(1 if falhas else 0)

asyncio.run(main())
