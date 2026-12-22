"""RC 36.17 — medalhas novas e imagens dos exercícios (Chromium + Firebase simulado; nenhum teste em aparelho real)."""
import asyncio, json, os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
from playwright.async_api import async_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); R = []
def ok(c, n, x=None): R.append(bool(c)); print('ok   ' if c else 'FALHA', n, '' if c else x, flush=True)
async def main():
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:6}'); falhas = []
        pg.on('response', lambda r: falhas.append(r.url) if r.status >= 400 and re.search('medalhas|exercicios', r.url) else None)
        await pg.wait_for_timeout(5000); E = pg.evaluate
        await E("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove());closeModal()")
        ex = await E("(()=>{const n=[];for(const v of Object.values(EX_BANK))(Array.isArray(v)?v:Object.values(v).flat()).forEach(e=>{if(e&&e.name&&e.sub)n.push(e.name)});Object.values(CALI_EX).forEach(e=>n.push(e.nome||e.name));return [...new Set(n)].map(x=>[x,mt3617.achar(x)])})()")
        com = [x for x in ex if x[1]]; print(f'      exercícios da biblioteca: {len(ex)}; com imagem exata: {len(com)}; sem: {len(ex)-len(com)}')
        arq = {f[:-5] for f in os.listdir(os.path.join(RAIZ, 'exercicios'))}
        ok(all(f in arq for x in com for f in x[1]['fotos']), 'toda imagem citada existe no pacote')
        usados = await E("[...new Set(Object.values(MT_EXI).flatMap(x=>x[0]))]"); ok(arq == set(usados), 'nenhuma imagem sobrando no pacote', arq ^ set(usados))
        ok(all(await E("['Leg Press Horizontal','V-sit','Straddle planche','Glúteo na Máquina (Kickback)','Exercício inventado'].map(x=>mt3617.achar(x)===null)")), 'sem imagem exata: o app não mostra imagem parecida')
        await E("openExerciseSheet('Supino Reto com Halteres','supino-reto-com-halteres')"); await pg.wait_for_timeout(700)
        ok(await E("[...document.querySelectorAll('#modal-inner .exi img')].length===2&&[...document.querySelectorAll('#modal-inner .exi img')].every(i=>i.naturalWidth===400&&i.alt)"), 'ficha: duas posições carregadas, com descrição')
        ok(await E("!!document.querySelector('#modal-inner .exi-cred a[href=\"https://repdb.co\"]')&&!!document.querySelector('#modal-inner .exi-yt')&&/COMO EXECUTAR/i.test(document.getElementById('modal-inner').innerText)"), 'ficha: crédito visível, busca de vídeo e instruções continuam')
        await E("closeModal();openExerciseSheet('Leg Press Horizontal','leg-press-horizontal')"); await pg.wait_for_timeout(500)
        ok(await E("!document.querySelector('#modal-inner .exi')&&!!document.querySelector('#modal-inner .ex-noVideo')"), 'exercício sem imagem: tela de antes, sem espaço vazio')
        await E("closeModal();openSwapExercise(state.modules.lift.plan.workouts[0].exercises[0].id)"); await pg.wait_for_timeout(700)
        ok(await E("document.querySelectorAll('#modal-inner .tx-item .exi-mini').length>1"), 'trocar exercício: miniaturas nas opções')
        await E("closeModal();state.activeModule!=='lift'&&switchModule('lift');goTab('sessions')"); await pg.wait_for_timeout(900)
        ok(await E("document.querySelectorAll('.exi-lado').length>2&&[...document.querySelectorAll('.exi-lado')].every(e=>e.querySelector('.ex-num'))"), 'treino: miniatura e número em cada exercício')
        await E("document.querySelector('.exi-lado .exi-mini').click()"); await pg.wait_for_timeout(700)
        ok(await E("document.getElementById('modal-back').classList.contains('on')&&!!document.querySelector('#modal-inner .exi')"), 'tocar na miniatura abre como fazer')
        # medalhas
        med = {f[:-5] for f in os.listdir(os.path.join(RAIZ, 'medalhas'))}
        ids = await E("TROPHIES.map(t=>(/data-med=\"([\\w-]+)\"/.exec(trophyIco(t))||[])[1])"); tid = await E("TROPHIES.map(t=>t.id)")
        ok(ids == tid and set(ids) <= med, 'as conquistas usam cada uma a sua medalha', [x for x in tid if x not in med])
        ev = await E("Object.keys(TROPHY_GLYPH).filter(k=>k.startsWith('ev_')).map(k=>(/data-med=\"([\\w-]+)\"/.exec(medalSvg(k,'2026'))||[])[1])"); ok(set(ev) <= med, 'desafios temáticos têm medalha')
        ok(await E("/data-med=\"base-rara\"/.test(medalSvg('bolt','9','','rara'))&&/tb-sobre/.test(medalSvg('bolt','9','','rara'))"), 'símbolo sem arte própria usa a base de metal com o símbolo')
        nv = await E("TROPHIES.filter(t=>/^(streak_30|lift_100|run_21k_run|run_42k_run)$/.test(t.id)).map(t=>medalNivel(t)+cqXpDe(t))"); ok(sorted(nv) == ['especial120','rara80','rara80','rara80'], 'Maratona especial; Meia, Centurião e 30 dias raras (RC 36.18)', nv)
        antes = await E("JSON.stringify([state.trophies,TROPHIES.length])")
        await E("closeModal();openTrophies()"); await pg.wait_for_timeout(700); ok(await E("document.querySelectorAll('#modal-inner .tb-med').length>30"), 'lista de conquistas com medalhas novas')
        ok(await E("JSON.stringify([state.trophies,TROPHIES.length])") == antes, 'abrir as conquistas não muda o que foi ganho')
        for i in ('run_42k_run', 'walk_5k'):
            w = await E(f"(async()=>{{const d=mtsDeConquista('{i}');const m=await _mtsMedalhaImg(d.medalha.svg,'#fff');return [d.medalha.svg.includes('{i}'),m&&m.naturalWidth]}})()"); ok(w[0] and w[1], f'cartão de compartilhar usa a medalha certa ({i})', w)
        w = await E("(async()=>{const m=await _mtsMedalhaImg(medalSvg('ev_natal','2026'),'#fff');const c=document.createElement('canvas');c.width=c.height=60;const g=c.getContext('2d');g.drawImage(m,0,0,60,60);return g.getImageData(30,52,1,1).data[3]})()"); ok(w > 0, 'cartão do desafio: medalha com o ano, e o desenho pode ser exportado', w)
        ok(not falhas, 'nenhuma imagem faltando na rede', falhas[:4]); ok(not err, 'sem erros de JavaScript', err[:3])
        await b.close()
    print(f'{sum(R)} ok / {len(R)-sum(R)} falhas')
asyncio.run(main())
