#!/usr/bin/env python3
# RC 29.1 — auditoria do Meta Assistente e da progressão com alunos simulados.
# Uso: python3 testes/rc291-auditoria.py [URL] [saida.json]
# Para cada cenário: o que o app diz no registro de séries, a situação do exercício, a prontidão, os avisos do
# motor, o estado (retomada/recuperação), o cartão do treino de hoje e as respostas do assistente a perguntas
# reais — nas 4 personalidades para a pergunta de carga. Não decide nada sozinho: grava as respostas para comparação.
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8771/index.html')
SAIDA = next((a for a in sys.argv[1:] if a.endswith('.json')), '/tmp/auditoria.json')
CENARIOS = ['evoluindo', 'esforco_alto', 'esforco_8', 'pernas_corrida', 'parado_15', 'estagnado', 'corrida_rapida', 'sem_evolucao', 'poucos', 'cansado', 'iniciante', 'avancado', 'irregular', 'deload', 'parado_9', 'consistente', 'multimodal']
PERGUNTAS = ['posso aumentar a carga?', 'como estou indo?', 'como está minha corrida?', 'quero trocar um exercício', 'estou cansado']

async def um(b, cen, quando):
    ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
    await pg.clock.install(time=quando); await pg.goto(URL); await pg.clock.run_for(6000)
    info = await pg.evaluate(f"mtCenario('{cen}')"); await pg.clock.run_for(800)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
    r = { 'cenario':cen, 'alvo':info, 'sonda': await pg.evaluate(f"mtSonda({json.dumps(info['exId'])})"), 'respostas':{}, 'personas':{} }
    for q in PERGUNTAS:
        r['respostas'][q] = await pg.evaluate(f"mtPergunta({json.dumps(q)})"); await pg.clock.run_for(300)
        if q == 'estou cansado':
            r['depois_de_cansado'] = await pg.evaluate(f"mtSonda({json.dumps(info['exId'])})")
    for p in ['parceiro', 'direto', 'calmo', 'analitico']:
        await pg.evaluate(f"state.prefs = state.prefs || {{}}; state.prefs.maPersona = {json.dumps(p)}; 1")
        r['personas'][p] = await pg.evaluate("mtPergunta('posso aumentar a carga?')"); await pg.clock.run_for(200)
    r['personas_validas'] = await pg.evaluate("Object.keys(MA_PERSONAS)")
    r['erros'] = err
    await ctx.close(); return r

async def main():
    out = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for c in CENARIOS:
            quando = '2026-12-10T09:00:00-04:00' if c == 'pernas_corrida' else '2026-12-09T09:00:00-04:00'
            try: out.append(await um(b, c, quando))
            except Exception as e: out.append({ 'cenario':c, 'falha':str(e)[:400] })
            print('ok', c, flush=True)
        await b.close()
    json.dump(out, open(SAIDA, 'w'), ensure_ascii=False, indent=1)
    print('gravado', SAIDA)

asyncio.run(main())
