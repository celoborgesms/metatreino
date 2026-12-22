#!/usr/bin/env python3
# RC 30.1 — nomes de função repetidos (a última declaração substituía a primeira em TODO o app):
#  1) _dataBR: datas do relatório em PDF saíam "[object Object]";
#  2) evoNomeNivel: a oferta de evolução do plano dizia "Pronto para o nível Novato?".
# Também procura qualquer outra função declarada duas vezes no app-plus.js.
# Uso: python3 testes/rc301-nomes.py [URL]
import asyncio, sys, json, re, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8781/index.html')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, '— ' + json.dumps(extra, ensure_ascii=False, default=str)[:500])
async def main():
    s = open(os.path.join(RAIZ, 'app-plus.js'), encoding='utf-8').read()
    nomes = re.findall(r'^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(', s, re.M)
    rep = sorted({n for n in nomes if nomes.count(n) > 1})
    conf('N1 nenhuma função declarada duas vezes no app-plus.js', not rep, rep)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')).new_page()
        err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:10}); try{closeAwards()}catch(e){}; 1"); await pg.clock.run_for(800)
        r = await pg.evaluate("""(async()=>{ const jsPDF = await _carregaJsPDF(); const txt = [];
          const J = function(o){ const d = new jsPDF(o); const t = d.text.bind(d); d.text = function(s){ [].concat(s).forEach(v=>txt.push(String(v))); return t.apply(d, arguments); }; return d; };
          const out = {}; for(const per of ['3m','6m','1a','tudo']){ txt.length = 0; arqMontarPDF(J, { per, lift:true, run:true, sess:true }, '', null);
            out[per] = { ruins: txt.filter(t=>/object Object|undefined|NaN/.test(t)).slice(0,4), cab: txt.find(t=>/ a \\d\\d\\/\\d\\d\\/\\d\\d\\)/.test(t)) || null }; }
          return out; })()""")
        conf('N2 PDF (3 meses, 6 meses, 1 ano, tudo): nenhuma data "[object Object]", nenhum "undefined"/"NaN"', all(not v['ruins'] for v in r.values()), r)
        conf('N3 PDF: cabeçalho com o período em datas (dd/mm/aa a dd/mm/aa)', all(v['cab'] for v in r.values()), {k:v['cab'] for k,v in r.items()})
        r = await pg.evaluate("[_dataBR(new Date()).a > 2000, typeof _ttData(new Date()).m]")
        conf('N4 a outra _dataBR (fuso das animações sazonais) continua devolvendo ano/mês/dia', r == [True, 'number'], r)
        await pg.evaluate("""state.evolucao = state.evolucao || {}; state.evolucao.lift = Object.assign(state.evolucao.lift||{}, { oferta:{ de:'iniciante', para:'intermediario', em:Date.now(), motivos:['cargas subindo'] } });
          try{ localStorage.removeItem('mt_smart_fechado'); }catch(e){}; goTab('home'); 1""")
        await pg.clock.run_for(1200)
        r = await pg.evaluate("""(()=>{ try{ renderHomeSmart(); }catch(e){} const el = document.querySelector('#home-smart .evo-card .smart-t');
          return { card: el && el.textContent, conversa: evoOfertaHtml('lift').replace(/<[^>]+>/g,''), run: evoNomeNivel('run', 3) }; })()""")
        conf('N5 oferta de evolução: "Pronto para o nível Intermediário?" (antes: "Novato")', r['card'] == 'Pronto para o nível Intermediário?' and 'nível Intermediário?' in r['conversa'], r)
        conf('N6 nome do nível da corrida continua certo', r['run'] == 'Intermediário avançado', r)
        r = await pg.evaluate("(()=>{ _evoCache = null; const R = mtEvolucao(); return [R.nome, evoTituloNivel(1), evoTituloNivel(50), evoTituloNivel(100)]; })()")
        conf('N7 títulos de nível do XP continuam (Novato, Mítico, Eterno)', r[1] == 'Novato' and r[2] == 'Mítico' and r[3] == 'Eterno' and bool(r[0]), r)
        conf('N8 sem erros de página', not err, err)
        await b.close()
    print(f'\nRC 30.1 nomes: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
