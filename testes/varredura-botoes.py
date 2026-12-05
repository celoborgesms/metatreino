# varre telas e janelas e confere se cada onclick chama funções que existem
import asyncio, json, re
from playwright.async_api import async_playwright
TELAS = ['openPlanos()','openAparencia()','openPersonalizarInicio()','openPersonalizarProgresso()','openTrophies()','openMonthly()','openMedals()','openFamilia()','openMinhaCasa()','openSomFim()','openIntegracoes()','openCardio()','openProgressaoCargas()','openSincronizacao()','openParceiros()','openHistoricoEventos()','openSuggestions()','openWeekSummary()','openLastWeekDetail()','openActivityLog()','openModalidade()','openEstiloIcones()','openFotos()','openWeightHistory()','openRunPainel()','openTreinoDupla()','openFormasDeEntrar()','openAssistant()','mtEvolucaoAbrir()','mdNova("forca")','mdNova("corrida")','ccAnalise()','openRunLog()','mtImagemPerfil()','openCupom()','openSpecialTrophy()','openDayDetail(mtDia0())','mtFichaAbrir && mtFichaAbrir()','openAdminEventos()','openContasExcluidas()','openAdminLog()','openCuponsPromo()','openAudioVideos()','openVideosReportados()','openAdminPermissoes()','openDiagnosticoAcesso()','openCaliAdmin()','openMuralAdmin()','openSpecialAwardAdmin()','openVideoAdmin()','openContactAdmin()','openPerfDetail && openPerfDetail("freq")','openExerciseSheet && openExerciseSheet(state.modules.lift.plan.workouts[0].exercises[0].id)','openSwapExercise && openSwapExercise(state.modules.lift.plan.workouts[0].exercises[0].id)','openSetLog && openSetLog(state.modules.lift.plan.workouts[0].exercises[0].id)']
COLETA = r"""(()=>{ const out = []; document.querySelectorAll('[onclick],[onchange],[oninput]').forEach(e=>{ const v = (e.getAttribute('onclick')||'') + ';' + (e.getAttribute('onchange')||'') + ';' + (e.getAttribute('oninput')||''); out.push([v, String(e.innerText||e.getAttribute('aria-label')||e.id||'').trim().slice(0,40)]); }); return out; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844}, service_workers='block')).new_page()
        erros = []; pg.on('pageerror', lambda e: erros.append(str(e)[:200])); pg.on('console', lambda m: erros.append('console: '+m.text[:200]) if m.type == 'error' and 'ERR_TUNNEL' not in m.text and 'Failed to load resource' not in m.text else None)
        await pg.add_init_script("window.__MOCK_USER = {uid:'bt', displayName:'Admin', email:'bt@example.com', emailVerified:true};")
        await pg.goto('http://localhost:8769/index.html'); await pg.wait_for_timeout(5000)
        await pg.evaluate("mtSemente({semanas:6})"); await pg.wait_for_timeout(1500)
        handlers = {}
        async def coleta(onde):
            for v, rot in await pg.evaluate(COLETA): handlers.setdefault(v, set()).add(onde + ' · ' + rot)
        for mod in ['lift','run']:
            await pg.evaluate(f"try{{closeAwards()}}catch(e){{}}; try{{closeModal()}}catch(e){{}}; switchModule('{mod}'); 1"); await pg.wait_for_timeout(300)
            for aba in ['home','sessions','perf','challenges','profile','history','library','admin']:
                try: await pg.evaluate(f"try{{ goTab('{aba}') }}catch(e){{}}; document.querySelectorAll('details').forEach(d=>d.open=true); 1"); await pg.wait_for_timeout(400); await coleta(f'{mod}:{aba}')
                except Exception as e: erros.append(f'{aba}: {e}')
        for t in TELAS:
            try:
                await pg.evaluate(f"try{{closeModal()}}catch(e){{}}; try{{ {t} }}catch(e){{ console.error('TELA {t.replace(chr(39),'')}: '+e) }}; 1"); await pg.wait_for_timeout(450)
                await coleta(t)
            except Exception as e: erros.append(f'{t}: {str(e)[:120]}')
        # nomes chamados
        nomes = {}
        IGN = set('if else return try catch typeof new this event document window JSON Math String Number Object Array Date setTimeout clearTimeout parseInt parseFloat confirm alert prompt encodeURIComponent decodeURIComponent console location history navigator localStorage sessionStorage Boolean isNaN void function var let const for while switch case break await async'.split())
        for v, onde in handlers.items():
            v2 = re.sub(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|&quot;.*?&quot;", "''", v)
            for m in re.finditer(r'(?<![\.\w$])([A-Za-z_$][\w$]*)\s*\(', v2):
                n = m.group(1)
                if n in IGN: continue
                nomes.setdefault(n, set()).update(list(onde)[:2])
        falta = await pg.evaluate("(ns)=>ns.filter(n=>{ try{ return eval('typeof ' + n) !== 'function'; }catch(e){ return true; } })", list(nomes))
        res = { 'total_handlers': len(handlers), 'funcoes': len(nomes), 'faltando': {n: sorted(nomes[n])[:3] for n in falta}, 'erros': sorted(set(erros))[:40] }
        json.dump(res, open('/tmp/botoes.json','w'), ensure_ascii=False, indent=1)
        print(json.dumps(res, ensure_ascii=False, indent=1)[:4000])
        await b.close()
asyncio.run(main())
