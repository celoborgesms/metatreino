#!/usr/bin/env python3
"""RC 17 — Alimentação da casa com DOIS celulares, cada um com a própria avaliação (nuvem simulada com as regras
de "familias" de firestore.rules). Cobre os cenários 16, 17 e 18 do pedido + desvinculação:
 • duas contas ligadas com preferências diferentes: o prato compartilhado respeita as regras das duas;
 • a mesma base de cardápio nos dois celulares, quantidades de cada um;
 • sincronização: mudar a avaliação num celular muda o prato compartilhado no outro;
 • "tirar só para mim": sai só do prato de quem tirou, as calorias dela se mantêm, o prato do outro não muda;
 • lista de compras da casa somada por alimento, sem repetir;
 • no grupo só vão listas de alimentos (sem saúde, alergia, peso); ninguém altera o perfil do outro;
 • sair do grupo: cada um volta ao próprio cardápio e as regras de quem saiu deixam de valer para o grupo.
Uso: python3 testes/rc17-casa-dois-celulares.py PASTA_DO_PROJETO [porta]"""
import os, sys
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'casa-dois-celulares.py'), encoding='utf-8').read().split('async def main(')[0]
exec(_src)

AV = """((o)=>{ const a = { v:1, feita:Date.now(), consent:Date.now(), usaPerfil:true, dados:{}, obj:'manter', obj2:[], restr:{ alergias:[], intol:[], dieta:'onivoro', proibidos:[], saude:[], gest:'nao' },
  pref:{ grupos:{}, ids:{} }, bebidas:{}, rotina:{ acorda:'06:30', dorme:'22:30', refeicoes:5 }, pratica:{ modo:'variar' }, orc:'intermediario', extras:{ sempreTem:[], incluir:[], reduzir:[] } };
  const mg=(x,y)=>{ Object.keys(y).forEach(k=>{ if(y[k] && typeof y[k]==='object' && !Array.isArray(y[k])){ x[k]=x[k]||{}; mg(x[k],y[k]); } else x[k]=y[k]; }); };
  mg(a, o||{}); state.nutriAval = a; avalAplica(); saveData(); return true; })"""
SEMANA_CASA = """(()=>{ const out=[]; for(let d=1; d<=7; d++){ const pl = nutriMontarPlano(d); if(pl.erro) continue;
  pl.refeicoes.filter(m=>m.compartilhada).forEach(m=>out.push({ d, id:m.id, prato:m.prato, ids:m.itens.map(i=>i.id), kcal:Math.round(m.tot.kcal) })); } return out; })()"""

async def main():
    site = prepara()
    srv = subprocess.Popen([sys.executable, os.path.join(AQUI, 'nuvem-simulada.py'), site, str(PORTA)]); time.sleep(1)
    try:
        semear({ 'usuariosAutorizados/' + A['email']: {'active':True, 'expiresAt':None, 'name':'A'}, 'usuariosAutorizados/' + B['email']: {'active':True, 'expiresAt':None, 'name':'B'} })
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            ca, pa = await abre(b, A, PERFIL_A)
            cb, pb = await abre(b, B, PERFIL_B)

            print('16. Duas contas ligadas com preferências diferentes')
            await pa.evaluate(AV + "({ restr:{ alergias:['amendoim'], saude:[] }, pref:{ grupos:{ peixe:'nunca' }, ids:{ cenoura:'naogosto' } } })")
            await pb.evaluate(AV + "({ restr:{ alergias:['leite'] }, pref:{ ids:{ tomate:'nunca', salada:'nunca' } } })")
            await pa.evaluate("openFamilia(); famCriar()")
            await espera(pa, "!!(state.nutri.familia && state.nutri.familia.id)")
            cod = await pa.evaluate("state.nutri.familia.id")
            await pb.evaluate(f"openFamilia(); document.getElementById('fam-codigo').value = '{cod.lower()}'; famEntrar()")
            okJ = await espera(pb, "famAtiva() && famMembros().length === 2")
            await espera(pa, "famMembros().length === 2")
            confere('B entra no grupo de A pelo código', okJ)
            # cada um publica a própria lista (sem motivo)
            await pa.evaluate("saveData()"); await pb.evaluate("saveData()")
            okP = await espera(pa, "(()=>{ const c = famCache(); return !!(c.perfis && c.perfis.uA && c.perfis.uB && (c.perfis.uB.sx||[]).includes('tomate') && (c.perfis.uA.sx||[]).includes('amendoim')); })()", 20000)
            await espera(pb, "(()=>{ const c = famCache(); return !!(c.perfis && c.perfis.uA && (c.perfis.uA.sx||[]).includes('amendoim')); })()", 20000)
            k, d = familia_doc()
            confere('cada pessoa publica só a lista de alimentos que o prato do grupo não pode ter', okP and 'tomate' in json.dumps(d.get('perfis', {}).get('uB', {}).get('sx')), (d or {}).get('perfis'))
            txt = json.dumps(d)
            confere('no grupo não vai saúde, alergia, peso, objetivo nem respostas da avaliação', all(x not in txt for x in ['alergia', 'saude', 'renal', 'currentWeight', 'nutriAval', 'emagrecer', 'rotina', 'pref']), txt[:400])
            sa = await pa.evaluate(SEMANA_CASA); sb = await pb.evaluate(SEMANA_CASA)
            proibA = await pa.evaluate("[...new Set(" + json.dumps([i for m in sa for i in m['ids']]) + ")].filter(id=>nutriAnimal(id) && nutriTem(id,'peixe') || nutriTem(id,'amendoim') || nutriTem(id,'leite') || id==='tomate' || id==='salada')")
            confere('refeições do grupo na semana (almoço e jantar)', len(sa) >= 10 and len(sa) == len(sb), [len(sa), len(sb)])
            confere('prato compartilhado sem o que A nunca come (peixe, amendoim) e sem o que B nunca come (leite, tomate, salada)', not proibA, proibA)

            print('17. A mesma base de cardápio')
            confere('mesmo prato e mesmos alimentos nos dois celulares, todos os dias', [(m['d'], m['id'], m['prato'], m['ids']) for m in sa] == [(m['d'], m['id'], m['prato'], m['ids']) for m in sb], [sa[:2], sb[:2]])
            confere('quantidades diferentes (meta de cada um)', any(x['kcal'] != y['kcal'] for x, y in zip(sa, sb)))
            pessoalA = await pa.evaluate("nutriMontarPlano(getDayIdx()).refeicoes.filter(m=>!m.compartilhada).map(m=>m.prato)")
            pessoalB = await pb.evaluate("nutriMontarPlano(getDayIdx()).refeicoes.filter(m=>!m.compartilhada).map(m=>m.prato)")
            confere('refeições que não são do grupo seguem a avaliação de cada um', pessoalA and pessoalB)

            print('18. Sincronização nos dois celulares')
            ids_antes = set(i for m in sb for i in m['ids'])
            alvo = next((i for i in ['cenoura', 'brocolis', 'legumes', 'arroz', 'feijao'] if i in ids_antes), None)
            await pa.evaluate(f"(()=>{{ state.nutriAval.pref.ids['{alvo}'] = 'nunca'; avalAplica(); saveData(); }})()")
            okS = await espera(pb, f"(()=>{{ const c = famCache(); return (c.perfis.uA.sx||[]).includes('{alvo}'); }})()", 20000)
            await pb.wait_for_timeout(500)
            sb2 = await pb.evaluate(SEMANA_CASA); sa2 = await pa.evaluate(SEMANA_CASA)
            confere(f'A marca "{alvo}" como nunca → some do prato do grupo no celular de B', okS and not any(alvo in m['ids'] for m in sb2), [alvo, okS])
            confere('e os dois continuam com o mesmo prato', [(m['prato'], m['ids']) for m in sa2] == [(m['prato'], m['ids']) for m in sb2])
            r4 = await tenta(pb, f"db.collection('familias').doc('{cod}').update({{ 'perfis.uA.sx': [] }})")
            confere('ninguém altera a lista do outro (regras negam)', r4 == 'permission-denied', r4)

            print('Tirar só para mim')
            hoje = await pb.evaluate("getDayIdx()")
            mb = await pb.evaluate("(()=>{ const m = nutriMontarPlano(getDayIdx()).refeicoes.find(x=>x.compartilhada); return m ? { id:m.id, ids:m.itens.map(i=>i.id), kcal:Math.round(m.tot.kcal) } : null; })()")
            tira = next((i for i in mb['ids'] if i in ('feijao','feijaopreto','legumes','brocolis','abobora','couve','vagem','chuchu')), mb['ids'][-1])
            ma0 = await pa.evaluate(f"nutriMontarPlano(getDayIdx()).refeicoes.find(x=>x.id==='{mb['id']}').itens.map(i=>i.id)")
            await pb.evaluate(f"nutriDia(getDayIdx()); nutriSoEuAbrir('{mb['id']}')"); t = await pb.inner_text('#modal-inner')
            confere('tela "Tirar só para mim" com os itens do prato', 'só do seu prato' in t, t[:200])
            await pb.evaluate(f"nutriSoEu('{mb['id']}','{tira}','dia')")
            mb2 = await pb.evaluate(f"(()=>{{ const m = nutriMontarPlano(getDayIdx()).refeicoes.find(x=>x.id==='{mb['id']}'); return {{ ids:m.itens.map(i=>i.id), kcal:Math.round(m.tot.kcal), prato:m.prato, casa:m.compartilhada }}; }})()")
            confere(f'"{tira}" sai só do prato de B; continua refeição do grupo', tira not in mb2['ids'] and mb2['casa'], mb2)
            confere('as calorias de B nessa refeição se mantêm (porções do resto sobem)', abs(mb2['kcal'] - mb['kcal']) <= max(40, mb['kcal']*0.12), [mb['kcal'], mb2['kcal']])
            await pa.wait_for_timeout(2500)
            ma1 = await pa.evaluate(f"nutriMontarPlano(getDayIdx()).refeicoes.find(x=>x.id==='{mb['id']}').itens.map(i=>i.id)")
            confere('o prato de A não muda', ma0 == ma1, [ma0, ma1])

            print('Lista de compras da casa')
            okC = await espera(pa, f"(()=>{{ const c = famCache(); const d = c.perfis.uB && c.perfis.uB.compras && c.perfis.uB.compras.dias; return !!d && Object.keys(d).length > 0; }})()", 20000)
            r = await pa.evaluate("""(()=>{ const casa = nutriComprasTotais('7dias','casa'), eu = nutriComprasTotais('7dias','eu');
              const ids = Object.keys(casa.tot); const vezes = {}; Object.values(NUTRI_CATEG).forEach(([t, l])=>l.forEach(id=>{ if(casa.tot[id]) vezes[id] = (vezes[id]||0) + 1; }));
              const maior = ids.filter(id=>casa.tot[id].g >= (eu.tot[id] ? eu.tot[id].g : 0)).length;
              return { pessoas: casa.pessoas, n: ids.length, dup: Object.values(vezes).filter(v=>v>1).length, maior, porB: ids.filter(id=>casa.tot[id].por && casa.tot[id].por.uB).length }; })()""")
            confere('lista da casa soma as duas pessoas, cada alimento uma vez só', okC and r['pessoas'] == 2 and r['dup'] == 0 and r['porB'] > 0 and r['maior'] == r['n'], r)
            await pa.evaluate("nutriListaCompras('7dias','casa')"); t = await pa.inner_text('#modal-inner')
            linhas = [l for l in t.split('\n') if l.strip().startswith('☐') or l.strip().startswith('☑')]
            confere('tela da lista da casa sem linha repetida', len(linhas) == len(set(linhas)) and len(linhas) > 5, len(linhas))

            print('Sair do grupo (desvincular)')
            await pb.evaluate("closeModal(); famSair()"); await pb.wait_for_timeout(300)
            await pb.evaluate("document.querySelector('#modal-inner .btn-primary').click()"); await pb.wait_for_timeout(1500)
            k, d = familia_doc()
            confere('B sai: o grupo fica só com A e sem o perfil de B', d and d['membros'] == ['uA'] and 'uB' not in (d.get('perfis') or {}), d)
            await espera(pa, "famMembros().length === 1", 15000)
            rB = await pb.evaluate("(()=>{ const pl = nutriMontarPlano(getDayIdx()); return { erro: pl.erro || null, n: pl.refeicoes ? pl.refeicoes.length : 0, ativo: famAtiva() }; })()")
            confere('B continua com o próprio cardápio, sem erro', not rB['erro'] and rB['n'] == 5 and not rB['ativo'], rB)
            await pa.wait_for_timeout(800)
            r = await pa.evaluate("(()=>{ const P = famParams(); const X = _gerCtxCasa(P); const sem = " + SEMANA_CASA + "; return { tomate: X.H.has('tomate'), leite: X.H.has('leite'), amendoim: X.H.has('amendoim'), ruim: sem.filter(m=>m.ids.some(id=>nutriTem(id,'amendoim') || nutriTem(id,'peixe'))).length }; })()")
            confere('as regras de B deixam de valer para o grupo de A; as de A continuam (sem amendoim e peixe)', not r['tomate'] and not r['leite'] and r['amendoim'] and r['ruim'] == 0, r)
            neg = nuvem()['negados']
            confere('a única gravação negada foi a tentativa proibida do teste', len([x for x in neg if x[0] in ('update','set')]) == 1, neg)
            confere('sem erros de JavaScript', not pa.erros and not pb.erros, pa.erros + pb.erros)
            await b.close()
    finally:
        srv.terminate()
    print(f'\nRC 17 casa (dois celulares): {ok} ok, {len(falhas)} falha(s)')
    if falhas: sys.exit(1)
asyncio.run(main())
