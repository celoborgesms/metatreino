#!/usr/bin/env python3
# 2027 RC 27.1 — a Semana do Início com planos de calistenia e híbridos: cada dia mostra o desenho da divisão
# (halter = musculação, pessoa na barra = calistenia, corredor = corrida; dois no mesmo dia = círculo cortado),
# e a contagem soma as sessões de calistenia. Uso: python3 testes/rc271-semana-calistenia.py [URL] [pasta-das-imagens]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/index.html'
PASTA = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:600])
# monta a semana igual à do relato: força seg/qua/sex/dom (seg e dom de calistenia no híbrido) e corrida ter/sáb/dom
MONTA = r"""(mod)=>{
  const L = state.modules.lift, R = state.modules.run;
  L.setup.modalidade = mod; L.history = []; R.history = []; state.skips = [];
  const base = L.plan.workouts[0];
  const dias = [1,3,5,7], nomes = { 1:'Calistenia · Superior', 3:'Pernas + Glúteos', 5:'Peito + Tríceps', 7:'Calistenia · Habilidades + core' };
  L.plan.workouts = dias.map((d,i)=>Object.assign(JSON.parse(JSON.stringify(base)), { k:'ABCD'[i], dayIdx:d, name:'Treino ' + 'ABCD'[i] + ' — ' + (mod === 'calistenia' ? 'Calistenia · Treino ' + (i+1) : nomes[d]),
    cali: mod === 'calistenia' ? true : mod === 'hibrido' ? (d === 1 || d === 7) : false }));
  const rb = R.plan.workouts[0]; R.plan.workouts = [2,6,7].map((d,i)=>Object.assign(JSON.parse(JSON.stringify(rb)), { k:'r' + i, dayIdx:d, name:'Caminhada ativa' }));
  // segunda já feita (para ver o "feito" no desenho próprio)
  const seg = mtSemanaIni(Date.now()) + 10*3600e3;
  if(seg < Date.now()) L.history.push({ id:'A', at:seg, name:L.plan.workouts[0].name, cali:L.plan.workouts[0].cali || undefined, sets:[], duration:30 });
  saveData(); goTab('sessions'); goTab('home'); mtSemanaCartao();
  const el = document.getElementById('home-quick');
  return { dias:[...el.querySelectorAll('.si-dia')].map(b=>b.getAttribute('aria-label')), leg:[...el.querySelectorAll('.si-leg')].map(x=>x.textContent.trim()),
    icos:[...el.querySelectorAll('.si-dia')].map(b=>[...b.querySelectorAll('[data-i]')].map(i=>i.dataset.i).join('+') || (b.querySelector('.si-duo') ? 'duo:' + (b.querySelector('.si-duo').innerHTML.includes('M3.5 3.5h17') ? 'cali' : 'halter') : '-')),
    res: el.querySelector('.si-res').textContent };
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.clock.install(time='2026-12-06T10:00:00-03:00')   # domingo
        await pg.add_init_script("window.__MOCK_USER = {uid:'sc271', displayName:'Aluno', email:'sc271@example.com', emailVerified:true};")
        await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:3}); try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(1500)
        for mod in ('musculacao', 'hibrido', 'calistenia'):
            r = await pg.evaluate(MONTA, mod); await pg.clock.run_for(300)
            print(mod, r['icos'], r['leg'], r['res'])
            nome = {'musculacao':'Musculação', 'hibrido':'Híbrido', 'calistenia':'Calistenia'}[mod]
            if mod == 'musculacao':
                confere('musculação: halter seg/qua/sex, corredor ter/sáb, domingo cortado (halter + corredor)', r['icos'] == ['dumbbell','run','dumbbell','-','dumbbell','run','duo:halter'], r['icos'])
            elif mod == 'hibrido':
                confere('híbrido: seg e dom com o desenho da calistenia, qua/sex com o halter, corrida ter/sáb', r['icos'] == ['cali','run','dumbbell','-','dumbbell','run','duo:cali'], r['icos'])
            else:
                confere('calistenia: todos os dias de força com o desenho da calistenia (dom cortado com a corrida)', r['icos'] == ['cali','run','cali','-','cali','run','duo:cali'], r['icos'])
            confere(f'{nome}: a legenda conta os 4 treinos de força ("{nome} 1 de 4") e a corrida 0 de 3', any(x.startswith(nome + ' 1 de 4') for x in r['leg']) and any(x.startswith('Corrida 0 de 3') for x in r['leg']), r['leg'])
            confere(f'{nome}: total da semana "1 de 7 treinos"', r['res'] == '1 de 7 treinos', r['res'])
            el = await pg.query_selector('#home-quick')
            await el.screenshot(path=f'{PASTA}/semana-{mod}.png')
        lst = await pg.evaluate("[...document.querySelectorAll('#home-quick .si-linha b')].map(x=>x.textContent)")
        confere('lista do dia com duas atividades diz "Calistenia" (não "Musculação")', lst[:1] == ['Calistenia'] and 'Corrida' in lst, lst)
        confere('sem erros de página', not err, err[:2])
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
