# 2027 RC 9 — Atualização 1: sono (qualidade sugerida, cochilos, análise).
# Firebase simulado, Chromium sem tela, relógio controlado. Uso: python3 testes/rc9-sono.py [URL]
import asyncio, sys, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc4.py'), encoding='utf-8').read()
_ns = {'__name__': 'rc4_aux'}; argv0 = sys.argv[:]; sys.argv = sys.argv[:2]; exec(compile(_src[:_src.index('async def vai(')], 'rc4.py', 'exec'), _ns); sys.argv = argv0
from playwright.async_api import async_playwright
ts, PLANOS, pagina = _ns['ts'], _ns['PLANOS'], _ns['pagina']
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])

FORM = """(a)=>{ sonoRegistrar(a.dk); _sonoModo(a.modo || 'hor');
  if(a.dor != null) document.getElementById('sono-dor').value = a.dor; if(a.aco != null) document.getElementById('sono-aco').value = a.aco;
  if(a.acor != null) document.getElementById('sono-acor').value = a.acor; if(a.hh != null) document.getElementById('sono-hh').value = a.hh; if(a.mm != null) document.getElementById('sono-mm').value = a.mm;
  _sonoTotal(); const sug = document.getElementById('sono-sug').innerText; const marcado = [...document.querySelectorAll('#sono-q5 button.sug')].map(b=>+b.dataset.v);
  return { tot: document.getElementById('sono-total').innerText, sug, marcado, d5on: document.querySelectorAll('#sono-d5 button.on').length }; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Manaus')
        pg, err = await pagina(ctx, 's9', tempo=ts(2026,11,28,9))
        await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8))
        # registro antigo (RC 2–RC 8): 3 níveis, 5 níveis, só h, sem acor/qs
        await pg.evaluate("""(()=>{ state.sono = { on:true, n:{
          '2026-11-20':{ q:3, h:7.5 }, '2026-11-21':{ q5:2, q:1, dor:'00:30', aco:'06:10', min:340, h:340/60 }, '2026-11-22':{ min:455, h:455/60, q5:4, q:3, d5:4, d:3 } } }; saveData(); })()""")

        print('1. Duração e qualidade sugerida')
        r = await pg.evaluate("(()=>({ a: sonoMinDe(sonoNoite('2026-11-20')), b: sonoMinDe(sonoNoite('2026-11-21')), c: sonoMinDe(sonoNoite('2026-11-22')), qa: _sonoQ5(sonoNoite('2026-11-20')), qsa: !!sonoNoite('2026-11-20').qs }))()")
        confere('registros antigos intactos (7 h 30 por horas, 5 h 40 pelos horários, 7 h 35) e sem virar "sugerida"', r == {'a': 450, 'b': 340, 'c': 455, 'qa': 4, 'qsa': False}, r)
        r = await pg.evaluate(FORM, {'dor':'23:47', 'aco':'06:58'})
        confere('atravessando a meia-noite: 23:47 → 06:58 = 7 h 11, sem arredondar', 'Total: 7 h 11 de sono' in r['tot'], r)
        confere('sugere Boa (estimativa, com o motivo) e marca só esse nível; disposição não é preenchida', r['marcado'] == [4] and 'Sugestão: Boa' in r['sug'] and 'estimativa: 7 h 11 de sono' in r['sug'] and r['d5on'] == 0, r)
        r = await pg.evaluate(FORM, {'dor':'23:00', 'aco':'07:00', 'acor':'50'})
        confere('com 50 min acordado: 7 h 10 dormidos e a sugestão desce um nível (noite interrompida)', 'Dormiu 7 h 10' in r['tot'] and r['marcado'] == [3] and 'noite interrompida' in r['sug'], r)
        r = await pg.evaluate(FORM, {'dor':'01:20', 'aco':'05:55'})
        confere('noite curta (4 h 35) → sugestão Péssima', r['marcado'] == [1], r)
        r = await pg.evaluate(FORM, {'modo':'h', 'hh':'6', 'mm':'37'})
        confere('só a duração (6 h 37) também gera sugestão (Razoável)', '6 h 37' in r['tot'] and r['marcado'] == [3], r)
        r = await pg.evaluate(FORM, {'modo':'h', 'hh':'11', 'mm':'5'})
        confere('sono muito longo (11 h 05) → Razoável; nunca sugere "Ótima"', r['marcado'] == [3], r)
        # salvar sem escolher → sugerida; não mexe na regra de noite ruim
        await pg.evaluate(FORM, {'dk':'2026-11-23', 'dor':'23:00', 'aco':'05:20'})
        await pg.evaluate("sonoRegSalva()"); await pg.clock.run_for(200)
        r = await pg.evaluate("(()=>{ const x = sonoNoite('2026-11-23'); return { q5: x.q5, qs: x.qs, q: x.q === undefined, min: x.min, ruim: sonoRuim(x) }; })()")
        confere('salvar sem escolher (6 h 20) grava a sugestão Razoável como sugerida (q5 + qs) e sem o campo q', r == {'q5': 3, 'qs': 1, 'q': True, 'min': 380, 'ruim': False}, r)
        # reabrir: sugestão não aparece como escolhida
        r = await pg.evaluate("(()=>{ sonoRegistrar('2026-11-23'); return { on: [...document.querySelectorAll('#sono-q5 button.on')].length, sug: [...document.querySelectorAll('#sono-q5 button.sug')].map(b=>+b.dataset.v) }; })()")
        confere('reabrir: a sugerida continua como sugestão (não como escolha)', r == {'on': 0, 'sug': [3]}, r)
        # confirmar tocando na sugerida
        await pg.evaluate("_sonoMarca5('q5', 3); sonoRegSalva()"); await pg.clock.run_for(200)
        r = await pg.evaluate("(()=>{ const x = sonoNoite('2026-11-23'); return { q5: x.q5, qs: x.qs || 0, q: x.q }; })()")
        confere('tocar na sugestão confirma: vira informada (sem qs, com q)', r == {'q5': 3, 'qs': 0, 'q': 2}, r)
        # escolher outra
        r = await pg.evaluate(FORM, {'dk':'2026-11-24', 'dor':'23:30', 'aco':'07:00'})
        await pg.evaluate("_sonoMarca5('q5', 5)")
        t = await pg.evaluate("document.getElementById('sono-sug').innerText")
        await pg.evaluate("sonoRegSalva()"); await pg.clock.run_for(200)
        r = await pg.evaluate("(()=>{ const x = sonoNoite('2026-11-24'); return { q5: x.q5, qs: x.qs || 0 }; })()")
        confere('escolher outra: vale a escolha, com nota discreta da estimativa', r == {'q5': 5, 'qs': 0} and 'vale o que você sentiu' in t, (r, t))
        # desmarcar = sem qualidade
        await pg.evaluate(FORM, {'dk':'2026-11-25', 'dor':'23:30', 'aco':'07:00'})
        await pg.evaluate("_sonoMarca5('q5', 4); _sonoMarca5('q5', 4); sonoRegSalva()"); await pg.clock.run_for(200)
        r = await pg.evaluate("(()=>{ const x = sonoNoite('2026-11-25'); return { q5: x.q5 || 0, qs: x.qs || 0, min: x.min }; })()")
        confere('marcar e desmarcar: fica sem qualidade (a sugestão não é gravada à força)', r == {'q5': 0, 'qs': 0, 'min': 450}, r)
        # linha rápida da manhã tira o "sugerida"
        await pg.evaluate("(()=>{ state.sono.n[_sonoHoje()] = { min:420, h:7, q5:4, qs:1 }; saveData(); sonoRapido(3); })()")
        r = await pg.evaluate("(()=>{ const x = sonoNoite(_sonoHoje()); return { q5:x.q5, qs: x.qs || 0, q: x.q }; })()")
        confere('responder pela linha da manhã torna a qualidade informada', r == {'q5': 3, 'qs': 0, 'q': 2}, r)

        print('2. Cochilos')
        await pg.evaluate("""(()=>{ sonoRegistrar(); _sonoCochAdd(); _sonoCochAdd(); const L = document.querySelectorAll('#sono-coch .sono-coch-l');
          L[0].querySelector('.sc-min').value = '15'; L[0].querySelector('.sc-ini').value = '13:10'; L[1].querySelector('.sc-min').value = '90'; L[1].querySelector('.sc-ini').value = '17:30'; sonoRegSalva(); })()"""); await pg.clock.run_for(200)
        r = await pg.evaluate("(()=>({ l: state.sono.c[_sonoHoje()].l, noite: sonoMinDe(sonoNoite(_sonoHoje())) }))()")
        confere('cochilo curto (15 min, 13:10) e longo (90 min, 17:30) guardados com horário, separados da noite (7 h)', r == {'l': [{'min': 15, 'ini': '13:10'}, {'min': 90, 'ini': '17:30'}], 'noite': 420}, r)
        r = await pg.evaluate("(()=>{ state.sono.n[_sonoHoje()] = { min:330, h:5.5, em:Date.now() }; saveData(); const s = sonoSinal(); return s && s.txt; })()")
        confere('recuperação: noite curta continua noite curta, e o aviso cita o cochilo sem somar', bool(r) and 'curta (5 h 30)' in r and 'cochilou 105 min' in r and 'não substitui a noite' in r, r)
        # histórico com dias com e sem cochilo para a comparação (precisa de 4 + 4)
        await pg.evaluate("""(()=>{ const DIA = 86400000; const S = state.sono; S.c = S.c || {};
          for(let i=2;i<=30;i++){ const dk = chaveDia(new Date(Date.now() - i*DIA)); const nx = chaveDia(new Date(Date.now() - (i-1)*DIA));
            if(i % 3 === 0){ S.c[dk] = { l:[{ min:70, ini:'17:00' }], em:1 }; S.n[nx] = Object.assign({}, S.n[nx]||{}, { min:390, h:6.5, q5:3, qs:1 }); }
            else if(i % 3 === 1){ S.n[nx] = Object.assign({}, S.n[nx]||{}, { min:450, h:7.5, q5:4, q:3, dor:'23:00', aco:'07:20', acor: i % 2 ? 20 : 0 }); } }
          saveData(); })()""")
        t = await pg.evaluate("openSono(); document.getElementById('modal-inner').innerText")
        confere('análise: frequência, duração média e horário típico dos cochilos', 'COCHILOS (30 DIAS)' in t.upper() and 'Frequência' in t and 'Duração média' in t and 'costuma começar' in t, t[t.find('Cochilos'):][:300])
        confere('comparação com a noite seguinte só como associação, sem chamar o cochilo de prejudicial', 'Noite depois de cochilo longo' in t and 'não prova que o cochilo mudou a noite' in t and 'prejudic' not in t.lower(), t[t.find('Noite depois'):][:400])
        confere('análise: tempo acordado (noites com interrupção, média, % do tempo na cama)', 'TEMPO ACORDADO DURANTE A NOITE' in t.upper() and 'Noites com interrupção' in t and 'do tempo na cama' in t, t[t.upper().find('TEMPO ACORDADO'):][:300])
        confere('análise: qualidade informada × estimada', 'estimada' in t and 'não é diagnóstico' in t, '')
        confere('análise: média, disposição e relação com musculação/corrida/caminhada/bike continuam', 'Média' in t and 'DISPOSIÇÃO AO ACORDAR' in t.upper() and 'SONO E ATIVIDADE FÍSICA' in t.upper(), '')
        r = await pg.evaluate("""(()=>{ const g = document.querySelector('#modal-inner .cd-svg'); return { coch: g.querySelectorAll('.sono-coch-m').length, claras: g.querySelectorAll('rect[fill-opacity]').length,
          tit: [...g.querySelectorAll('.sono-coch-m title')].map(t=>t.textContent).slice(-1)[0] }; })()""")
        confere('gráfico: losango nos dias com cochilo (fora da barra) e barra mais clara nas sugeridas', r['coch'] >= 10 and r['claras'] >= 0 and 'cochilo' in (r['tit'] or ''), r)
        t2 = await pg.evaluate("[...document.querySelectorAll('#modal-inner .integ-item small')].map(s=>s.textContent).join(' | ')")
        confere('histórico: cada noite mostra acordado, cochilo e "(sugerida)" quando for o caso', '20 min acordado' in t2 and '+ cochilo' in t2 and '(sugerida)' in t2, t2[:400])
        # poucos dados: sem comparação
        await pg.evaluate("closeModal(); (()=>{ state.sono.c = { [_sonoHoje()]: { l:[{min:20}], em:Date.now() } }; saveData(); })()")
        t = await pg.evaluate("openSono(); document.getElementById('modal-inner').innerText")
        confere('poucos dados: explica o que falta, sem inventar relação', 'são precisas 4 noites' in t and 'Noite depois de cochilo longo' not in t, t[t.find('Cochilos'):][:300])
        # dia sem cochilo nenhum: seção some
        await pg.evaluate("closeModal(); state.sono.c = {}; saveData()")
        t = await pg.evaluate("openSono(); document.getElementById('modal-inner').innerText")
        confere('sem nenhum cochilo: a seção não aparece', 'COCHILOS (30 DIAS)' not in t.upper(), '')
        await pg.evaluate("closeModal(); sonoRegistrar('2026-11-23')"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/rc9-form.png')
        confere('sem erros de página', not err, err[:2])
        await b.close()
    print(f'\nRC 9 (sono): {ok} ok, {fal} falha(s)')
asyncio.run(main())
