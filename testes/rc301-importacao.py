#!/usr/bin/env python3
# RC 30.1 — importação REAL de GPX pela tela (Integrações) × XP × compartilhamento do percurso.
# Gera um GPX de corrida com GPS (ontem, 7:00–7:40), importa pelo campo de arquivo, e confere: 1 treino no XP,
# início vindo do arquivo, mesmo arquivo de novo = duplicata, registro manual complementado pelo arquivo +
# segunda corrida de verdade no dia (as duas contam), cartão de imagem com percurso cortado e opção de percurso
# na Comunidade. Navegador simulado + Firebase simulado. NÃO é teste em Android.
# Uso: python3 testes/rc301-importacao.py [URL]
import asyncio, sys, json, os, tempfile, math, datetime
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8780/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, '— ' + json.dumps(extra, ensure_ascii=False, default=str)[:500])
def gpx(ini_utc, minutos, km, nome):
    pts = []; n = minutos * 6
    for i in range(n + 1):
        t = ini_utc + datetime.timedelta(seconds=i * 10); f = i / n
        lat = -12.5450 + f * km / 111.0 * 0.7; lon = -55.7210 + math.sin(f * 6.28) * 0.004 + f * km / 111.0 * 0.7
        pts.append(f'<trkpt lat="{lat:.6f}" lon="{lon:.6f}"><ele>380</ele><time>{t.strftime("%Y-%m-%dT%H:%M:%SZ")}</time></trkpt>')
    xml = ('<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="teste" xmlns="http://www.topografix.com/GPX/1/1">'
           f'<trk><name>Corrida</name><type>running</type><trkseg>{"".join(pts)}</trkseg></trk></gpx>')
    p = os.path.join(tempfile.gettempdir(), nome); open(p, 'w').write(xml); return p
async def importa(pg, arq):
    await pg.evaluate("openIntegracoes()"); await pg.wait_for_timeout(400)
    await pg.set_input_files('#integ-arq', arq); await pg.wait_for_timeout(3000)
    return await pg.evaluate("({ txt: document.getElementById('modal-inner').innerText, salvar: [...document.querySelectorAll('#modal-inner .btn')].some(b=>/Salvar atividade/.test(b.textContent)) })")
XP = "(()=>{ _evoCache = null; return mtEvolucao().xp; })()"
async def main():
    # ontem, 7:00 em Cuiabá (UTC-4) = 11:00 UTC
    hoje = datetime.datetime.now(datetime.timezone.utc).astimezone(datetime.timezone(datetime.timedelta(hours=-4))).date()
    ontem = hoje - datetime.timedelta(days=1)
    ini = datetime.datetime(ontem.year, ontem.month, ontem.day, 11, 0, tzinfo=datetime.timezone.utc)
    A1 = gpx(ini, 40, 7.0, 'rc301-corrida-a.gpx')
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.goto(URL); await pg.wait_for_timeout(5000)
        await pg.evaluate("mtSemente({semanas:6}); try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.wait_for_timeout(1200)
        # o dia de ontem começa sem corrida (a semente pode ter uma)
        await pg.evaluate("""(()=>{ const d0 = new Date(); d0.setHours(0,0,0,0); const ini = d0.getTime() - 864e5; const R = state.modules.run.history;
          for(let i = R.length - 1; i >= 0; i--) if(R[i].at >= ini && R[i].at < d0.getTime()) R.splice(i, 1); const L = state.modules.lift.history;
          for(let i = L.length - 1; i >= 0; i--) if(L[i].at >= ini && L[i].at < d0.getTime()) L.splice(i, 1); saveData(); })(); 1""")
        await pg.evaluate("try{ ensureStats(); checkTrophies(); }catch(e){}; try{closeAwards()}catch(e){}; 1"); await pg.wait_for_timeout(800)   # a semente começa sem conquistas
        x0 = await pg.evaluate(XP)
        TR = "(()=>{ _evoCache = null; return mtEvolucao().eventos.filter(e=>e.tipo === 'treino').map(e=>[e.at, e.xp]); })()"
        t0 = await pg.evaluate(TR)
        print('[1] importar GPX')
        r = await importa(pg, A1)
        conf('I1 GPX lido: tela de confirmação com "Salvar atividade"', r['salvar'], r['txt'][:300])
        await pg.evaluate("atvConfirma()"); await pg.wait_for_timeout(2500); await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        e = await pg.evaluate("(()=>{ const e = state.modules.run.history.find(x=>x.imp && x.imp.id); return e ? { at:e.at, ini:e.imp.inicio, dur:e.duration, km:e.distance, gps:e.imp.temGps, id:e.imp.id } : null; })()")
        x1 = await pg.evaluate(XP)
        t1 = await pg.evaluate(TR); novos = [t for t in t1 if t not in t0]
        conf('I2 salvo com o início do arquivo, ~40 min, ~7 km, com GPS', e and e['at'] == e['ini'] and 35 <= e['dur'] <= 41 and 6.5 <= e['km'] <= 7.5 and e['gps'], e)
        conf('I3 vira exatamente UM treino no XP, de 40 a 60 (medalhas do mês à parte)', len(t1) == len(t0) + 1 and len(novos) == 1 and 40 <= novos[0][1] <= 60, (len(t0), len(t1), novos))
        loc = await pg.evaluate(f"atvLocalLe('{e['id']}').then(L=>L && L.track ? L.track.length : 0)")
        conf('I4 percurso guardado só no aparelho (IndexedDB)', loc > 100, loc)
        print('[2] mesmo arquivo de novo')
        r = await importa(pg, A1)
        conf('I5 avisa duplicata e não oferece salvar', 'já foi importada' in r['txt'] and not r['salvar'], r['txt'][:200])
        await pg.evaluate("try{atvCancela()}catch(e){}; try{closeModal()}catch(e){}; 1")
        conf('I6 XP igual depois da tentativa repetida', await pg.evaluate(XP) == x1)
        print('[3] cartão de imagem e Comunidade')
        idx = await pg.evaluate("state.modules.run.history.findIndex(x=>x.imp && x.imp.temGps)")
        await pg.evaluate(f"atvCompartilhar('run', {idx})"); await pg.wait_for_timeout(2000)
        S = await pg.evaluate("({ chips: !!document.getElementById('mtc-corte'), canvas: !!document.querySelector('#modal-inner canvas'), rota: !!(window.MTSd && MTSd.rota) })")
        conf('I7 cartão de imagem abre com os chips "Esconder início e fim do percurso"', S['chips'] and S['canvas'], S)
        await pg.evaluate("try{closeModal()}catch(e){}; 1"); await pg.wait_for_timeout(300)
        await pg.evaluate("socCarregar(true).then(()=>socCriarPerfil('teste_imp','Teste',true)).then(()=>{ goTab('profile'); socAbrir('feed'); }).then(()=>socUiEscolherAtividade()); 1"); await pg.wait_for_timeout(3000)
        S = await pg.evaluate("""(()=>{ const rs = [...document.querySelectorAll('input[name=soc-at]')]; const i = rs.findIndex((r, k)=>(window.__socLista||[])[k] && (window.__socLista||[])[k].imp && window.__socLista[k].imp.temGps);
          if(i >= 0){ rs[i].checked = true; rs[i].dispatchEvent(new Event('change', { bubbles:true })); try{ socUiRotaOp(); }catch(e){} }
          const op = document.getElementById('soc-rota-op'), cb = document.getElementById('soc-rota'); return { i, visivel: op && !op.hidden, marcado: cb && cb.checked }; })()""")
        conf('I8 Comunidade: atividade importada com GPS mostra "Incluir o desenho do percurso", desmarcado', S['i'] >= 0 and S['visivel'] and S['marcado'] is False, S)
        await pg.evaluate("try{closeModal()}catch(e){}; 1")
        print('[4] registro manual complementado pelo arquivo + segunda corrida de verdade')
        await pg.evaluate("""(()=>{ const R = state.modules.run.history; for(let i = R.length - 1; i >= 0; i--) if(R[i].imp) R.splice(i, 1); saveData(); })(); 1""")
        await pg.evaluate(f"atvLocalApaga('{e['id']}')"); await pg.wait_for_timeout(300)
        xb = await pg.evaluate(XP)
        # corrida registrada à mão às 7:40 (fim), 40 min, 7 km
        await pg.evaluate(f"""state.modules.run.history.push({{ at:{int(ini.timestamp()*1000) + 40*60000}, duration:40, distance:7, pace:'5:43', activity:'corrida', module:'run', name:'Corrida' }}); saveData(); 1""")
        xm = await pg.evaluate(XP)
        r = await importa(pg, A1)
        conf('I9 o arquivo da mesma corrida é reconhecido como o registro manual (complementar)', 'complement' in r['txt'].lower() or 'manual' in r['txt'].lower(), r['txt'][:300])
        await pg.evaluate("atvConfirma()"); await pg.wait_for_timeout(2500); await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        n = await pg.evaluate("state.modules.run.history.filter(x=>Math.abs(x.at - %d) < 3*3600e3).length" % int(ini.timestamp()*1000))
        xc = await pg.evaluate(XP)
        conf('I10 complementar não cria outro registro nem outro treino no XP', n == 1 and abs(xc - xm) <= 10, (n, xb, xm, xc))
        # segunda corrida de verdade: 9:10 às 9:40 (90 min depois do fim da primeira)
        await pg.evaluate(f"""state.modules.run.history.push({{ at:{int(ini.timestamp()*1000) + 160*60000}, duration:30, distance:5, pace:'6:00', activity:'corrida', module:'run', name:'Corrida' }}); saveData(); 1""")
        xd = await pg.evaluate(XP)
        conf('I11 segunda corrida de verdade no mesmo dia conta como outro treino (início vem do arquivo)', xd - xc >= 40, (xc, xd))
        conf('I12 sem erros de página', not err, err)
        await b.close()
    print(f'\nRC 30.1 importação: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
