#!/usr/bin/env python3
# RC 29.1 — testes automáticos: inteligência (progressão, prontidão, assistente), previsão das metas e Evolução (XP).
# Uso: python3 testes/rc291.py [URL]   (site montado com testes/rc18-kit/monta_site.py, que injeta semente.js e cenarios.js)
# Navegador simulado (Chrome headless). Não é teste em celular.
import asyncio, sys, json, re
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8771/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + str(extra)[:300]) if extra else '')

async def pagina(b, quando='2026-12-09T09:00:00-04:00', largura=390):
    ctx = await b.new_context(viewport={'width':largura,'height':844}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
    pg = await ctx.new_page(); pg._err = []; pg.on('pageerror', lambda e: pg._err.append(str(e)[:300]))
    await pg.clock.install(time=quando); await pg.goto(URL); await pg.clock.run_for(6000)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
    return ctx, pg
async def cen(pg, nome):
    r = await pg.evaluate(f"mtCenario('{nome}')"); await pg.clock.run_for(800)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); return r

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print('[A] progressão e prontidão')
        ctx, pg = await pagina(b); i = await cen(pg, 'esforco_alto'); s = await pg.evaluate(f"mtSonda('{i['exId']}')")
        conf('A1 esforço 9–10 repetido → prontidão "manter"', s['prontidao'].startswith('manter'), s['prontidao'])
        conf('A2 esforço 9–10 → dica não manda subir', 'sugere subir' not in s['dica'], s['dica'])
        r = await pg.evaluate("mtPergunta('posso aumentar a carga?')")
        conf('A3 "posso aumentar a carga?" usa os registros (esforço alto → não hoje)', 'Hoje não é dia de subir carga' in r and 'Prontos para subir' not in r, r)
        conf('A4 "segurar hoje" mostra a carga de cada exercício e o motivo', re.search(r'exaustão: .+\(\d', r) is not None, r)
        await ctx.close()
        ctx, pg = await pagina(b); i = await cen(pg, 'esforco_8')
        s0 = await pg.evaluate(f"mtSonda('{i['exId']}')")
        conf('A5 esforço 8 no topo da faixa → pode subir um degrau', 'sugere subir' in s0['dica'], s0['dica'])
        await pg.evaluate(f"(()=>{{ const L = state.progress['{i['exId']}']; const H = state.modules.lift.history; const d0=t=>{{const d=new Date(t); d.setHours(0,0,0,0); return d.getTime();}}; L.slice(0,2).forEach(p=>{{ H.filter(h=>d0(h.at)===d0(p.date)).forEach(h=>h.rpe=9); }}); try{{mtProntidaoLimpa()}}catch(e){{}} }})()")
        s1 = await pg.evaluate(f"mtSonda('{i['exId']}')")
        conf('A6 2 das 3 últimas sessões do exercício com esforço 9–10 → não sobe', 'sugere subir' not in s1['dica'] and '9–10' in s1['dica'], s1['dica'])
        await ctx.close()
        ctx, pg = await pagina(b); i = await cen(pg, 'deload'); s = await pg.evaluate(f"mtSonda('{i['exId']}')")
        conf('A7 semana de deload: ciclo detectado', (s['ciclo'] or '').startswith('Deload'), s['ciclo'])
        conf('A8 deload: dica não manda subir', 'sugere subir' not in s['dica'], s['dica'])
        conf('A9 deload: prontidão não diz "dia para progredir"', 'progredir' not in s['prontidao'] and s['prontidao'].startswith('manter'), s['prontidao'])
        r = await pg.evaluate("mtPergunta('posso aumentar a carga?')")
        conf('A10 deload: assistente explica a semana leve', 'semana leve' in r, r)
        await ctx.close()
        ctx, pg = await pagina(b); i = await cen(pg, 'evoluindo'); s = await pg.evaluate(f"mtSonda('{i['exId']}')")
        conf('A11 evoluindo (esforço 6–7, topo 2×) → sobe e prontidão boa', 'sugere subir' in s['dica'] and s['prontidao'].startswith('boa'), s)
        r = await pg.evaluate("mtPergunta('posso aumentar a carga?')")
        conf('A12 resposta de carga lista quem está pronto, com a regra e o botão', 'Prontos para subir' in r and 'Como eu decido' in r and 'Ver exercício por exercício' in r, r)
        r = await pg.evaluate("mtPergunta('como estou indo?')")
        conf('A13 "como estou indo?" traz evolução da musculação e ritmo da corrida', 'Evolução da musculação' in r and 'Ritmo da corrida' in r, r)
        r = await pg.evaluate("mtPergunta('como está minha corrida?')")
        conf('A14 números da corrida com vírgula (sem "6.2km")', not re.search(r'\d\.\d+\s?km', r) and not re.search(r'\dkm', r), r)
        await ctx.close()
        for nome, pct, menos in [('irregular', 90, False), ('parado_9', 90, False), ('parado_15', 80, True)]:
            ctx, pg = await pagina(b); i = await cen(pg, nome)
            E = await pg.evaluate("(()=>{ const E = estadoTreino(); return { tipo:E.tipo, pausa:E.pausa, pct:E.pct, menos:E.menosSeries, txt: textoRetomada(E) }; })()")
            conf(f'A15 retomada {nome} ({E.get("pausa")} dias) → {pct}% e {"uma série a menos" if menos else "séries normais"}', E['tipo'] == 'retomada' and E['pct'] == pct and bool(E['menos']) == menos, E)
            await ctx.close()
        ctx, pg = await pagina(b); await cen(pg, 'parado_15')
        await pg.evaluate("(()=>{ const D=864e5; ['lift','run'].forEach(m=>{ state.modules[m].history = state.modules[m].history.filter(x=>x.at < Date.now() - 30*D); }); Object.keys(state.progress).forEach(k=>{ state.progress[k] = state.progress[k].filter(p=>p.date < Date.now() - 30*D); }); })()")
        E = await pg.evaluate("(()=>{ const E = estadoTreino(); return { tipo:E.tipo, pausa:E.pausa, pct:E.pct, rc291:!!E.rc291 }; })()")
        conf('A16 pausa de 3+ semanas mantém a regra antiga (≤70%)', E['tipo'] == 'retomada' and E['pct'] <= 70 and not E['rc291'], E)
        await ctx.close()
        ctx, pg = await pagina(b, '2026-12-10T09:00:00-04:00'); await cen(pg, 'pernas_corrida')
        r = await pg.evaluate("mtPergunta('estou cansado')")
        conf('A17 "estou cansado" com corrida no plano de hoje não diz "dia de descanso"', 'dia de descanso' not in r and 'mais leves' in r, r)
        st = await pg.evaluate("!!state.user.lightMode")
        conf('A18 cansaço: nada muda no plano sem confirmação', st is False)
        await ctx.close()
        ctx, pg = await pagina(b); await cen(pg, 'poucos')
        P = await pg.evaluate("mtProntidao().motivos")
        conf('A19 poucos registros: prontidão avisa', any('poucos registros' in m for m in P), P)
        await ctx.close()
        ctx, pg = await pagina(b); await cen(pg, 'esforco_alto')
        R = {}
        for per in ['parceiro', 'direto', 'calmo', 'analitico']:
            await pg.evaluate(f"state.prefs = state.prefs || {{}}; state.prefs.maPersona = '{per}'; 1")
            R[per] = await pg.evaluate("mtPergunta('posso aumentar a carga?')")
        conf('A20 4 personalidades: mesma decisão (não subir hoje)', all('Hoje não é dia de subir carga' in v for v in R.values()), R)
        conf('A21 personalidades mudam só o estilo (direto/analítico sem emoji)', '🔋' not in R['direto'] and '🔋' not in R['analitico'] and '🔋' in R['parceiro'], {k:v[:60] for k,v in R.items()})
        conf('A22 sem erros de página (inteligência)', not pg._err, pg._err)
        await ctx.close()

        print('[B] previsão da meta de peso')
        ctx, pg = await pagina(b)
        await pg.evaluate("mtSemente({semanas:6}); 1")
        base = """(cfg)=>{ const D=864e5, now=Date.now(); state.weights = [];
          cfg.pts.forEach(([dias, kg])=>state.weights.push({ date: now - dias*D, weight: kg }));
          state.user.profile = state.user.profile || {}; state.user.profile.metaPeso = { kg: cfg.meta, ate: now + cfg.prazo*D, iniKg: cfg.ini, iniEm: now - 50*D };
          const S = mtMetaPesoStatus(); return { status:S.status, prev:S.prev, tend:S.tend, aviso:S.aviso, pct:S.pct }; }"""
        # perda de 0,5 kg/semana por 6 semanas + uma pesagem fora da curva (+3 kg)
        pts = [[42 - k*3.5, round(90 - 0.5*(k*3.5/7), 2)] for k in range(13)]; pts[9][1] += 3
        S = await pg.evaluate(base, {'pts':pts, 'meta':84, 'prazo':90, 'ini':90})
        conf('B1 tendência robusta: −0,5 kg/sem mesmo com uma pesagem +3 kg', abs(S['tend']['kgSem'] + 0.5) < 0.08, S['tend'])
        conf('B2 previsão com faixa de datas e comparação com o prazo', S['status'].startswith('Previsão:') and ('prazo' in S['status']), S['status'])
        conf('B3 confiança informada', S['prev'].get('confTxt', '').startswith('confiança'), S['prev'])
        conf('B4 ritmo seguro: sem alerta de ritmo', not S['prev'].get('alerta'), S['prev'])
        # método antigo (2 pontos) com a pesagem fora da curva no fim: a nova tendência não muda quase nada
        pts2 = [p[:] for p in pts]; pts2[9][1] -= 3; pts2[12][1] += 2.5
        S2 = await pg.evaluate(base, {'pts':pts2, 'meta':84, 'prazo':90, 'ini':90})
        conf('B5 última pesagem fora da curva não derruba a previsão', abs(S2['tend']['kgSem'] + 0.5) < 0.12, S2['tend'])
        # perda rápida: 1,5 kg/sem a 80 kg
        pts3 = [[35 - k*3.5, round(80 - 1.5*(k*3.5/7), 2)] for k in range(11)]
        S3 = await pg.evaluate(base, {'pts':pts3, 'meta':65, 'prazo':120, 'ini':80})
        conf('B6 perda acima de 1% do peso por semana → alerta de segurança', 'acima de 1%' in (S3['prev'].get('alerta') or ''), S3['prev'])
        conf('B7 alerta nunca sugere acelerar', 'Não tente acelerar' in (S3['prev'].get('alerta') or '') and 'aceler' not in S3['status'].lower(), S3)
        S4 = await pg.evaluate(base, {'pts':[[10, 90], [3, 89.6]], 'meta':84, 'prazo':90, 'ini':90})
        conf('B8 poucas pesagens → não prevê e explica o que falta', S4['prev'] and S4['prev'].get('ok') is False and 'registre o peso' in S4['status'], S4)
        pts5 = [[42 - k*3.5, round(88 + 0.3*(k*3.5/7), 2)] for k in range(13)]
        S5 = await pg.evaluate(base, {'pts':pts5, 'meta':84, 'prazo':90, 'ini':88})
        conf('B9 peso indo no sentido contrário → diz isso, sem data', 'contrário' in S5['status'], S5['status'])
        pts6 = [[42 - k*3.5, round(90 - 0.25*(k*3.5/7), 2)] for k in range(13)]
        S6 = await pg.evaluate(base, {'pts':pts6, 'meta':84, 'prazo':60, 'ini':90})
        conf('B10 previsão depois do prazo → mostra a diferença e sugere rever a data', 'depois do prazo' in S6['status'] and 'ajustar a data' in (S6['prev'].get('dica') or ''), S6)
        h = await pg.evaluate("mtMetaPesoHTML()")
        conf('B11 cartão do Perfil mostra confiança e dica (compacto)', 'mp-st2' in h and 'confiança' in h, h[:300])
        r = await pg.evaluate("mtPergunta('quando vou chegar no meu peso?')")
        conf('B12 assistente responde com a mesma previsão', 'Meta de peso' in r and 'depois do prazo' in r, r)
        pv = await pg.evaluate("""(()=>{ const D=864e5, now=Date.now(); const m = { id:'t', tipo:'forca', alvo:100, criadaEm: now - 60*D };
            const S = [0,1,2,3,4,5,6].map(k=>({ t: now - (49 - k*7)*D, v: 80 + k*1.5 + (k%2 ? 0.8 : -0.8) }));
            const PV = mdPrevisao(m, S); return { ok:PV.ok, quando:PV.quando, cedo:PV.cedo, tarde:PV.tarde, txt: mdPrevisaoTxt(m, PV) }; })()""")
        conf('B13 meta de força: previsão ganha faixa de datas', pv['ok'] and pv['cedo'] and pv['cedo'] <= pv['quando'] and ('entre' in pv['txt'] or 'talvez' in pv['txt']), pv)
        conf('B14 sem erros de página (metas)', not pg._err, pg._err)
        await ctx.close()

        print('[C] Evolução: XP, nível e atributos')
        ctx, pg = await pagina(b); await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(500)
        R = await pg.evaluate("(()=>{ const a = JSON.stringify(state); const R = mtEvolucao(); const b = JSON.stringify(state); return { xp:R.xp, nivel:R.nivel, nome:R.nome, atr:R.atr, puro: a === b }; })()")
        conf('C1 calcula XP, nível e 4 atributos', R['xp'] > 0 and R['nivel'] >= 1 and set(R['atr']) == {'forca','resistencia','ritmo','disciplina'}, R)
        conf('C2 cálculo não altera o estado (nada gravado)', R['puro'])
        x2 = await pg.evaluate("(()=>{ for(let i=0;i<5;i++) saveData(); return mtEvolucao().xp; })()")
        conf('C3 salvar de novo não muda o XP', x2 == R['xp'], (x2, R['xp']))
        x3 = await pg.evaluate("(()=>{ const H = state.modules.lift.history; H.push(JSON.parse(JSON.stringify(H[H.length-1]))); const R2 = state.modules.run.history; R2.push(JSON.parse(JSON.stringify(R2[R2.length-1]))); return mtEvolucao().xp; })()")
        conf('C4 registro duplicado conta uma vez', x3 == R['xp'], (x3, R['xp']))
        x4 = await pg.evaluate("(()=>{ const H = state.modules.lift.history; H[H.length-3].rpe = 4; H[H.length-3].feel = 'bem'; return mtEvolucao().xp; })()")
        conf('C5 editar o esforço de um treino não muda o XP', x4 == R['xp'], (x4, R['xp']))
        x5 = await pg.evaluate("(()=>{ state.modules.lift.history.push({ id:'F', name:'Futuro', at: Date.now() + 5*864e5, duration:60, module:'lift', exercisesDone:[{id:'x',sets:3}] }); return mtEvolucao().xp; })()")
        conf('C6 registro com data futura não conta', x5 == R['xp'], (x5, R['xp']))
        x6 = await pg.evaluate("(()=>{ const t = Date.now() - 864e5*0.2; for(let i=0;i<6;i++) state.modules.lift.history.push({ id:'D'+i, name:'Extra '+i, at:t+i*60000, duration:40, module:'lift', exercisesDone:[{id:'e'+i,sets:3}] }); state.modules.lift.history.sort((a,b)=>a.at-b.at); const R = mtEvolucao(); const d0 = new Date(t); d0.setHours(0,0,0,0); return R.eventos.filter(e=>e.tipo==='treino' && e.at >= d0.getTime() && e.at < d0.getTime()+864e5).length; })()")
        conf('C7 limite por dia: no máximo 3 treinos contam (2 de musculação)', x6 <= 3, x6)
        await pg.clock.set_system_time(await pg.evaluate("Date.now()") + 30*86400000)
        x7 = await pg.evaluate("mtEvolucao().xp")
        x7b = await pg.evaluate("(()=>{ return mtEvolucao().xp; })()")
        conf('C8 30 dias parado: XP não cai', x7 >= x6 and x7 == x7b, (x7,))
        await ctx.close()
        # atributos com dados controlados
        ctx, pg = await pagina(b); await pg.evaluate("mtSemente({semanas:2}); 1")
        T = await pg.evaluate("""(()=>{ const D=864e5, now=Date.now(); const R = state.modules.run; state.modules.lift.history = []; state.progress = {};
          const semana = n=>{ const d = new Date(now - n*7*D); const wd = d.getDay()||7; d.setDate(d.getDate()-(wd-1)); d.setHours(7,0,0,0); return d.getTime(); };
          R.history = [];
          const w5 = semana(3), w7 = semana(2);
          for(let i=0;i<5;i++) R.history.push({ at:w5 + i*D, duration:30, distance:5, activity:'corrida', module:'run', rpe:6 });
          for(let i=0;i<7;i++) R.history.push({ at:w7 + i*D, duration:30, distance:5, activity:'corrida', module:'run', rpe:6 });
          R.history.sort((a,b)=>a.at-b.at);
          const E = mtEvolucao().eventos.filter(e=>e.tipo==='disciplina');
          const pts = w=>E.filter(e=>e.at >= w && e.at < w + 7*D).reduce((s,e)=>s + e.a.disciplina, 0);
          return { cinco: pts(w5), sete: pts(w7), ritmo: mtEvolucao().atr.ritmo.pts }; })()""")
        conf('C9 Disciplina: 7 dias na semana não vale mais que 5', T['sete'] == T['cinco'] and T['cinco'] > 0, T)
        conf('C10 Ritmo: correr sempre no mesmo ritmo (mesmo rápido) não dá pontos', T['ritmo'] == 0, T)
        T2 = await pg.evaluate("""(()=>{ const D=864e5, now=Date.now(); const R = state.modules.run; R.history = [];
          [33,30,27,24,21,18,15,12].forEach((d,i)=>R.history.push({ at: now - d*D, duration: 5*(6.6 - i*0.09), distance:5, activity:'corrida', module:'run', rpe:6 }));
          const a = mtEvolucao().atr.ritmo.pts;
          R.history = []; [33,30,27,24].forEach(d=>R.history.push({ at: now - d*D, duration:30, distance:5, activity:'caminhada', module:'run' }));
          const cam = mtEvolucao().atr.resistencia.pts;
          R.history = []; [33,30,27,24].forEach(d=>R.history.push({ at: now - d*D, duration:30, distance:5, activity:'corrida', module:'run' }));
          const cor = mtEvolucao().atr.resistencia.pts;
          R.history = []; [33,30,27,24].forEach(d=>R.history.push({ at: now - d*D, duration:2, distance:5, activity:'corrida', module:'run' }));
          const absurdo = mtEvolucao().xp;
          return { ritmoMelhorando:a, cam, cor, absurdo }; })()""")
        conf('C11 Ritmo: ficar mais rápido que o próprio habitual dá pontos', T2['ritmoMelhorando'] > 0, T2)
        conf('C12 Resistência: 30 min de corrida vale mais que 30 min de caminhada', T2['cor'] > T2['cam'] > 0, T2)
        conf('C13 corrida impossível (5 km em 2 min) não conta', T2['absurdo'] == 0, T2)
        T3 = await pg.evaluate("""(()=>{ const D=864e5, now=Date.now(); state.modules.run.history = []; state.modules.lift.history = []; state.progress = {};
          const ex = state.modules.lift.plan.workouts[0].exercises.find(e=>exTipoRegistro(e.id)==='carga' && !exCargaOpcional(e.id)).id;
          const t = now - 3*D; state.modules.lift.history.push({ id:'A', name:'Treino A', at:t, duration:50, module:'lift', exercisesDone:[{id:ex,sets:20}] });
          state.progress[ex] = [{ date:t, sets: Array.from({length:20}, ()=>({peso:40, reps:10})) }];
          const f20 = mtEvolucao().atr.forca.pts;
          state.progress[ex] = [{ date:t, sets: Array.from({length:6}, ()=>({peso:40, reps:10})) }];
          const f6 = mtEvolucao().atr.forca.pts;
          return { f20, f6 }; })()""")
        conf('C14 Força: 20 séries do mesmo exercício valem o mesmo que 6 (volume não vira farra)', T3['f20'] == T3['f6'] > 0, T3)
        T4 = await pg.evaluate("""(()=>{ const D=864e5, now=Date.now(); state.progress = {};
          const ex = state.modules.lift.plan.workouts[0].exercises.find(e=>exTipoRegistro(e.id)==='carga' && !exCargaOpcional(e.id)).id;
          state.modules.lift.history = []; const kg = [40, 41, 42.5, 44, 46];
          kg.forEach((k,i)=>{ const t = now - (30 - i*7)*D; state.modules.lift.history.push({ id:'A', name:'Treino A', at:t, duration:50, module:'lift', exercisesDone:[{id:ex,sets:3}] });
            (state.progress[ex] = state.progress[ex] || []).push({ date:t, sets:[{peso:k,reps:10},{peso:k,reps:10},{peso:k,reps:10}] }); });
          const R = mtEvolucao(); return R.eventos.filter(e=>e.tipo==='pr').length; })()""")
        conf('C15 recordes: carga subindo semana a semana gera recordes (1ª sessão é referência)', 2 <= T4 <= 4, T4)
        await ctx.close()
        # interface e aviso de +XP
        ctx, pg = await pagina(b, largura=360); await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; goTab('profile'); 1"); await pg.clock.run_for(800)
        u = await pg.evaluate("(()=>{ const c = document.getElementById('evo-perfil'); const h = document.getElementById('pf-social') || document.querySelector('#scr-profile .profile-head'); return { tem: !!c, depoisDoTopo: !!(c && h && h.nextElementSibling === c), txt: c ? c.innerText : '', over: document.documentElement.scrollWidth - innerWidth }; })()")   # RC 29.2: depois da comunidade
        conf('C16 cartão de Evolução no Perfil, logo abaixo do topo', u['tem'] and u['depoisDoTopo'] and 'Nível' in u['txt'], u)
        conf('C17 sem rolagem horizontal a 360 px (Perfil)', u['over'] <= 0, u['over'])
        await pg.evaluate("openEvolucao(); 1"); await pg.clock.run_for(400)
        m = await pg.evaluate("(()=>{ const m = document.getElementById('modal-inner'); return { txt: m.innerText, over: m.scrollWidth - m.clientWidth }; })()")
        conf('C18 tela Evolução: nível, XP, equilíbrio, histórico e o caminho das conquistas (RC 29.2: sem repetir troféus)', all(k.lower() in m['txt'].lower() for k in ['Nível', 'XP', 'Equilíbrio de atributos', 'Histórico de XP', 'Desafios › Conquistas']), m['txt'][:300])
        conf('C19 tela Evolução cabe na largura', m['over'] <= 1, m['over'])
        await pg.screenshot(path='/home/claude/out/rc291-evolucao.png')
        await pg.evaluate("openEvoComo(); 1"); await pg.clock.run_for(300)
        c = await pg.evaluate("document.getElementById('modal-inner').innerText")
        conf('C20 "Como ganhar XP" explica fontes, atributos e regras', 'Como ganhar XP' in c and 'Disciplina' in c and 'nunca tira XP' in c, c[:200])
        await pg.screenshot(path='/home/claude/out/rc291-como-xp.png')
        await pg.evaluate("closeModal(); 1")
        g = await pg.evaluate("""(()=>{ localStorage.removeItem(_evoChaveLocal()); const a = evoConfereGanho();
          const ex = state.modules.lift.plan.workouts[0].exercises[0].id;
          state.modules.lift.history.push({ id:'N', name:'Treino novo', at: Date.now() - 60000, duration:55, module:'lift', rpe:7, exercisesDone:[{id:ex,sets:3}] });
          state.progress[ex] = (state.progress[ex]||[]).concat([{ date: Date.now() - 60000, sets:[{peso:20,reps:10},{peso:20,reps:10},{peso:20,reps:10}] }]);
          const b = evoConfereGanho(); const c = evoConfereGanho();
          state.modules.lift.history[state.modules.lift.history.length-1].rpe = 5; const d = evoConfereGanho();
          return { primeira:a, ganho:b, repetido:c, edicao:d }; })()""")
        conf('C21 aviso de +XP: silêncio na 1ª vez no aparelho', g['primeira'] is None, g)
        conf('C22 aviso de +XP depois de um treino novo, com atributos', g['ganho'] and g['ganho']['d'] > 0 and 'XP' in g['ganho']['msg'], g)
        conf('C23 sem aviso repetido nem por edição', g['repetido'] is None and g['edicao'] is None, g)
        await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(600)
        o = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        conf('C24 Início sem rolagem horizontal a 360 px', o <= 0, o)
        conf('C25 sem erros de página (Evolução)', not pg._err, pg._err)
        await ctx.close()
        # níveis: curva
        ctx, pg = await pagina(b)
        N = await pg.evaluate("({ n10: evoXpAte(10), n20: evoXpAte(20), n30: evoXpAte(30), nome1: evoTituloNivel(1), nome10: evoTituloNivel(10), nome40: evoTituloNivel(40), nv: evoNivelDe(evoXpAte(12)), nv2: evoNivelDe(evoXpAte(12)-1) })")
        conf('C26 curva de níveis crescente e nomes por faixa', N['n10'] < N['n20'] < N['n30'] and N['nv'] == 12 and N['nv2'] == 11 and N['nome1'] == 'Novato' and N['nome40'] == 'Lenda', N)
        await ctx.close()
        await b.close()
    print(f'\nRC 29.1: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
