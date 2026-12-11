#!/usr/bin/env python3
# 2027 RC 26 — metas de desempenho (força e corrida, previsão no Premium), "Seu progresso" no Início (peso sem
# gráfico repetido), marcador diagonal na Semana, brilhos no aniversário, resíduos.
# Uso: python3 testes/rc26.py [URL]
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900])
USER = "window.__MOCK_USER = {uid:'%s', displayName:'Aluno', email:'%s@example.com', emailVerified:true};"
async def abre(ctx, uid, quando='2026-12-05T10:00:00-03:00'):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.clock.install(time=quando); await pg.add_init_script(USER % (uid, uid))
    await pg.goto(URL); await pg.clock.run_for(6000)
    return pg, err
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        pg, err = await abre(ctx, 'r26')
        await pg.evaluate("mtSemente({semanas:10})"); await pg.clock.run_for(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")

        print('1. Metas de força')
        E = await pg.evaluate("_mdExercicios().slice(0,2).map(e=>({id:e.id, nome:e.nome, n:e.n, atual:e.atual}))")
        confere('lista de exercícios com a força estimada de hoje', E and E[0]['atual'] and E[0]['n'] >= 3, E)
        ex = E[0]
        S = await pg.evaluate(f"mdSerieForca('{ex['id']}').map(p=>p.v)")
        confere('série: um ponto por sessão, Epley (1–12 reps)', len(S) == ex['n'] and all(v > 0 for v in S), S[:5])
        confere('hoje = a melhor das 3 últimas sessões', abs(max(S[-3:]) - ex['atual']) < 0.01, [S[-3:], ex['atual']])
        await pg.evaluate(f"mdNova('forca'); _md.ex = '{ex['id']}'; _mdTela(); 1")
        await pg.evaluate(f"document.getElementById('md-alvo').value = '{ex['atual'] - 5}'; mdSalvar(); 1")
        confere('alvo abaixo do nível de hoje: recusado com explicação', 'Você já está' in await pg.evaluate("document.getElementById('md-erro').textContent"))
        await pg.evaluate(f"document.getElementById('md-alvo').value = '{round(ex['atual'] * 2)}'; mdSalvar(); 1")
        confere('alvo muito distante (+60%): pede uma etapa intermediária', 'muito distante' in await pg.evaluate("document.getElementById('md-erro').textContent"))
        await pg.evaluate(f"document.getElementById('md-alvo').value = '{round(ex['atual'] * 1.1)}'; document.getElementById('md-prazo').value = '2027-03-01'; mdSalvar(); 1"); await pg.clock.run_for(300)
        m = await pg.evaluate("mdLista()[0]")
        confere('meta criada: tipo, exercício, alvo, ponto de partida e prazo', m['tipo'] == 'forca' and m['ex'] == ex['id'] and abs(m['ini']['v'] - ex['atual']) < 0.01 and m['prazo'] and not m['concluidaEm'], m)

        print('2. Metas de corrida (tempo equivalente, Riegel)')
        r = await pg.evaluate("""(()=>{ const H = state.modules.run.history; const n0 = H.length;
          H.push({ id:'c1', at:Date.now() - 3*864e5, name:'Rodagem', distance:7, duration:42, module:'run', activity:'corrida' });
          H.push({ id:'c2', at:Date.now() - 2*864e5, name:'Caminhada longa', distance:6, duration:70, module:'run', activity:'caminhada' });
          H.push({ id:'c3', at:Date.now() - 1*864e5, name:'Curtinho', distance:2, duration:10, module:'run', activity:'corrida' });
          const S = mdSerieCorrida(10); const c1 = S.find(p=>p.km === 7); return { c1: c1 && c1.v, esperado: 42 * Math.pow(10/7, 1.06), cam: S.some(p=>p.km === 6), curto: S.some(p=>p.km === 2) }; })()""")
        confere('7 km em 42 min → equivalente de 10 km pela fórmula de Riegel', r['c1'] and abs(r['c1'] - r['esperado']) < 0.05, r)
        confere('caminhada e corrida curta (< 3 km) não entram', not r['cam'] and not r['curto'], r)
        confere('tempo: leitura e escrita (mm:ss e h:mm:ss)', await pg.evaluate("mdLeTempo('25:30') === 25.5 && Math.abs(mdLeTempo('1:55:00') - 115) < 1e-9 && mdTempo(25.5) === '25:30' && mdTempo(115) === '1:55:00' && mdLeTempo('25:75') === 0"))
        await pg.evaluate("mdNova('corrida'); _md.km = 10; _mdTela(); 1")
        at10 = await pg.evaluate("mdAtual({tipo:'corrida'}, mdSerieCorrida(10))")
        await pg.evaluate(f"document.getElementById('md-alvo').value = mdTempo({at10} - 3); mdSalvar(); 1"); await pg.clock.run_for(300)
        confere('meta de corrida criada (10 km)', await pg.evaluate("mdLista().some(m=>m.tipo === 'corrida' && m.km === 10 && m.alvo > 0)"))

        print('3. Previsão (Premium) e Básico')
        pv = await pg.evaluate("(()=>{ const m = mdLista()[0]; return mdPrevisao(m); })()")
        confere('previsão com 4+ semanas em 3+ semanas: data e confiança', pv['ok'] and ('quando' in pv or pv.get('semTendencia')) and pv['conf'] in ('boa','baixa'), pv)
        pv2 = await pg.evaluate("(()=>{ const m = { tipo:'forca', ex:'x', alvo:100, criadaEm:Date.now() }; return mdPrevisao(m, [{t:Date.now()-10*864e5, v:80},{t:Date.now()-5*864e5, v:81},{t:Date.now(), v:82}]); })()")
        confere('poucos pontos: sem previsão, com o motivo', not pv2['ok'] and 'precisa' in pv2['motivo'], pv2)
        pv3 = await pg.evaluate("(()=>{ const D = 864e5, n = Date.now(); const m = { tipo:'forca', alvo:100, criadaEm:n - 60*D }; return mdPrevisao(m, [0,7,14,21,28,35].map((d,i)=>({ t:n - 50*D + d*D, v:[80,79,80,79.5,79,80][i] }))); })()")
        confere('sem melhora nas últimas semanas: diz que não há tendência', pv3['ok'] and pv3.get('semTendencia'), pv3)
        await pg.evaluate("mdVer(mdLista()[0].id); 1"); await pg.clock.run_for(200)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('Premium: tela da meta com início/hoje/meta, gráfico e a previsão', 'Início' in t and 'Hoje' in t and 'Previsão' in t and 'No Premium' not in t and await pg.evaluate("!!document.querySelector('#modal-inner .md-graf')"), t[:300])
        await pg.evaluate("window.__p = window.mtPremium; window.mtPremium = ()=>false; mdVer(mdLista()[0].id); 1"); await pg.clock.run_for(200)
        t = await pg.evaluate("document.getElementById('modal-inner').innerText")
        confere('Básico: a meta e o progresso continuam; a previsão aparece bloqueada', 'Hoje' in t and 'No Premium' in t and 'No ritmo atual' not in t, t[-300:])
        await pg.evaluate("window.mtPremium = window.__p; closeModal(); 1")

        print('4. Progresso e Início')
        await pg.evaluate("goTab('perf'); 1"); await pg.clock.run_for(500)
        c = await pg.evaluate("(()=>{ const e = document.getElementById('mt-metas'); return e ? { txt:e.innerText, ordem:+getComputedStyle(e).order, linhas:e.querySelectorAll('.md-l').length } : null; })()")
        confere('Progresso: "Suas metas" no topo, com as 2 metas', c and 'Suas metas' in c['txt'] and c['linhas'] >= 2 and c['ordem'] < 6, c)
        await pg.evaluate("state.user.profile.metaPeso = { kg:77, ate:Date.now() + 100*864e5, iniKg:81, iniEm:Date.now() - 30*864e5 }; mdCartao(); 1")
        # RC 29.2: a meta de peso fica no bloco "Peso e corpo" do próprio Progresso (não repete em "Suas metas")
        await pg.evaluate("try{ pfCorpoAtualiza(); }catch(e){} 1"); await pg.clock.run_for(300)
        confere('a meta de peso (RC 21) aparece no Progresso, no bloco Peso e corpo (uma vez só)', await pg.evaluate("!!document.querySelector('#scr-perf #pf-corpo-sec #meta-peso') && !/Meta de peso|Peso/.test([...document.querySelectorAll('#mt-metas .md-l')].map(x=>x.innerText).join(' '))"))
        await pg.evaluate("goTab('home'); 1"); await pg.clock.run_for(500)
        h = await pg.evaluate("(()=>{ const e = document.getElementById('home-evo'); return e ? e.innerText : ''; })()")
        confere('Início: "Seu progresso" com meta, o que mais evoluiu e o peso', 'Seu progresso' in h and 'META' in h.upper() and 'MAIS EVOLUIU' in h.upper() and 'PESO' in h.upper(), h)
        confere('cartão separado do peso (gráfico) não aparece mais no Início por padrão', await pg.evaluate("inicioOcultos().includes('peso')"))
        confere('…e continua disponível em "Personalizar início"', await pg.evaluate("INICIO_BLOCOS.some(b=>b.k === 'peso')"))
        await pg.evaluate("state.inicioOcultos = ['frase']; state.prefs.rc26Peso = null; mdInicioPesoUmaVez(); 1")
        confere('quem personalizou o Início: o peso sai uma vez (marcado); depois a escolha da pessoa vale', await pg.evaluate("state.inicioOcultos.includes('peso') && !!state.prefs.rc26Peso"))
        await pg.evaluate("state.inicioOcultos = ['frase']; mdInicioPesoUmaVez(); 1")
        confere('…se a pessoa religar o cartão do peso, ele não some de novo', await pg.evaluate("!state.inicioOcultos.includes('peso')"))

        print('5. Meta alcançada')
        r = await pg.evaluate("""(()=>{ const m = mdLista().find(x=>x.tipo === 'forca'); const id = m.ex; const P = mtEvFonte().prog; (P[id] = P[id] || []).push({ date:Date.now(), sets:[{ peso:m.alvo, reps:3 }] }); try{ _evFonteCache = null; }catch(e){} if(state.progress && state.progress[id] !== P[id]) (state.progress[id] = state.progress[id] || []).push({ date:Date.now(), sets:[{ peso:m.alvo, reps:3 }] });
          const mudou = mdConfere(); const x = mdLista().find(y=>y.id === m.id); return { mudou, conc: !!x.concluidaEm }; })()""")
        confere('alcançou o alvo: a meta vai para "Concluídas"', r['conc'], r)
        await pg.evaluate("mdConcluidas(); 1"); await pg.clock.run_for(100)
        confere('lista de concluídas com a data', 'alcançada em' in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        await pg.evaluate("closeModal(); 1")
        n0 = await pg.evaluate("mdLista().length")
        await pg.evaluate("window.confirm = ()=>true; mdExcluir(mdLista().find(m=>!m.concluidaEm).id); 1")
        confere('excluir meta não mexe nos treinos', await pg.evaluate("mdLista().length") == n0 - 1 and await pg.evaluate("state.modules.run.history.length > 0"))
        confere('dados no documento principal sem lista dentro de lista', await pg.evaluate("mdLista().every(m=>Object.values(m).every(v=>!Array.isArray(v)))"))

        print('6. Semana: musculação + corrida no mesmo dia = círculo cortado na diagonal')
        await pg.evaluate("""(()=>{ const D = 864e5, qua = mtSemanaIni(Date.now()) + 2*D; const Lh = state.modules.lift.history, R = state.modules.run.history;
          R.push({ id:'sd-r', at:qua + 19*3600e3, name:'Rodagem', distance:4, duration:25, module:'run', activity:'corrida' });
          if(!Lh.some(h=>h.at >= qua && h.at < qua + D)) Lh.push({ id:'sd-l', at:qua + 7*3600e3, name:'Treino B', duration:50, module:'lift' });
          R.push({ id:'sd-r2', at:mtDia0() + 6*3600e3, name:'A', distance:3, duration:20, module:'run', activity:'corrida' }); R.push({ id:'sd-r3', at:mtDia0() + 8*3600e3, name:'B', distance:3.5, duration:22, module:'run', activity:'corrida' });
          _siSel = null; mtSemanaCartao(); return 1; })()""")
        d = await pg.evaluate("(()=>{ const q = document.getElementById('home-quick'); const duo = q.querySelector('.si-duo'); return { duo: !!duo, numero: duo ? duo.querySelector('.si-cont') ? duo.querySelector('.si-cont').textContent : '' : null, svg: duo ? duo.querySelectorAll('clipPath').length : 0, halter: duo ? !!duo.querySelector('.sd-il path') : false, corredor: duo ? !!duo.querySelector('.sd-ir circle, .sd-ir path') : false, cont: [...q.querySelectorAll('.si-dia')].map(x=>(x.querySelector('.si-cont')||{}).textContent||'') }; })()")
        dup = await pg.evaluate("(()=>{ const x = mtSemanaIntegrada().dias.find(d=>new Set(d.itens.map(i=>i.m)).size === 2); return x ? x.itens.length : 0; })()")
        confere('dia com as duas modalidades: círculo diagonal, metade halter e metade corredor (número só se repetir modalidade)', d['duo'] and d['svg'] == 3 and d['halter'] and d['corredor'] and (d['numero'] == '' if dup == 2 else d['numero'] == str(dup)), [d, dup])
        confere('dia com 2 corridas: ícone de corrida com um número pequeno no canto', '2' in d['cont'], d['cont'])
        confere('ids dos recortes únicos por dia (sem misturar entre dias)', await pg.evaluate("(()=>{ const ids = [...document.querySelectorAll('#home-quick clipPath')].map(c=>c.id); return ids.length === new Set(ids).size; })()"))

        print('6b. Tema: a escolha mais nova vale (app fechado antes de a nuvem gravar)')
        r = await pg.evaluate("""(()=>{ const c = _ttCiclo(); const agora = Date.now();
          state.prefs.temaTemp = { c, recusa:false, semAno:false, ativo:true, aplicado:{ natal:true }, aviso:{}, em: agora - 3600e3 };
          state.prefs.tema = null; state.prefs.temaEm = agora - 3600e3;
          localStorage.setItem('mt_saz_tema', JSON.stringify({ c, recusa:true, semAno:false, ativo:false, aplicado:{ natal:true }, aviso:{}, em: agora }));
          localStorage.setItem('mt_tema_escolha', JSON.stringify({ t:'ardosia', em: agora, uid: uidDados() }));
          return { recusa: _ttCfg().recusa, esperado: mtTemaEsperado(), conta: state.prefs.tema }; })()""")
        confere('configuração da temporada: a cópia mais nova (aparelho) vence a da conta', r['recusa'] is True, r)
        confere('tema esperado = a escolha recente do aparelho, e ela sobe para a conta', r['esperado'] == 'ardosia' and r['conta'] == 'ardosia', r)
        r = await pg.evaluate("""(()=>{ localStorage.setItem('mt_tema_escolha', JSON.stringify({ t:'rubi', em: Date.now() - 864e5, uid: uidDados() })); state.prefs.tema = 'claro'; state.prefs.temaEm = Date.now(); return mtTemaEsperado(); })()""")
        confere('…e quando a conta é mais nova (escolha feita em outro aparelho), vale a da conta', r == 'claro', r)
        await pg.evaluate("localStorage.removeItem('mt_tema_escolha'); state.prefs.tema = null; 1")

        print('7. Aniversário e resíduos')
        bal = await pg.evaluate("CENA.baloes")
        confere('desenho do aniversário (RC 27): nada pendurado no topo — sem balões, bandeirinhas ou brilhos', bal == '', bal[:120])
        await pg.evaluate("openIntegracoes(); 1"); await pg.clock.run_for(300)
        confere('Integrações: sem "calorias do dia" (era da alimentação)', 'calorias do dia' not in await pg.evaluate("document.getElementById('modal-inner').innerText"))
        await pg.evaluate("closeModal(); 1")
        for w in (320,):
            await pg.set_viewport_size({'width':w, 'height':740})
            for aba in ('home','perf'):
                await pg.evaluate(f"goTab('{aba}'); 1"); await pg.clock.run_for(300)
                x = await pg.evaluate("document.documentElement.scrollWidth")
                confere(f'{w}px · {aba}: sem rolagem lateral', x <= w, x)
            await pg.evaluate("mdNova('corrida'); 1"); await pg.clock.run_for(200)
            confere(f'{w}px · formulário de meta sem estourar', await pg.evaluate("(()=>{ const m = document.getElementById('modal-inner'); return m.scrollWidth <= m.clientWidth + 1; })()"))
        confere('sem erros de página', not err, err)
        await b.close()
    print(f'\nRC26: {ok} ok, {fal} falha(s)'); sys.exit(1 if fal else 0)
asyncio.run(main())
