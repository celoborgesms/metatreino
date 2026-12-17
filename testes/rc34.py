#!/usr/bin/env python3
# RC 34 (sobre a RC35) — mapa Frente/Costas, falhas/substituição, prontidão, personas, vídeos/adm e treinos
# em navegador real (Chromium headless) + Firebase SIMULADO (testes/rc18-kit).
# NÃO é aparelho físico nem Firebase real; a API do YouTube não é chamada (sem chave).
# Uso: python3 fonte/montar.py
#      python3 testes/rc18-kit/monta_site.py . /tmp/mt-site34
#      (cd /tmp/mt-site34 && python3 -m http.server 8768 &)
#      python3 testes/rc34.py http://localhost:8768/index.html [pasta-de-prints]
import asyncio, sys, json, os
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8768/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc34-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:400]) if extra != '' else '')
async def js(pg, code, espera=500):
    r = await pg.evaluate(code); await pg.clock.run_for(espera); return r

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR',
                                  timezone_id='America/Cuiaba', service_workers='block',
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1"); await pg.clock.run_for(1000)
        for _ in range(2):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)

        print('[Item 3: prontidão refeita + prints antes/depois]')
        pront = await js(pg, """(()=>{const c=document.getElementById('home-pront'); if(!c) return null;
          const tit=c.querySelector('.mt358-pront-tit b, .mt352-pront-titulos b');
          const botoes=[...c.querySelectorAll('button')].map(b=>b.textContent.trim());
          return {titulo: tit&&tit.textContent, botoes,
                  compacta: botoes.length===2 && botoes[0]==='Ajustar hoje' && botoes[1]==='Entendi',
                  semPilha: !/Como esta leitura é feita|Carga da semana|Estou cansado|Resumo da semana/.test(c.innerText),
                  txt: c.innerText.slice(0,240)};})()""")
        conf('prontidão compacta com título (RC35.8)', pront and pront['titulo'] and pront['compacta'], pront)
        conf('funções da prontidão fora da pilha permanente', pront and pront['semPilha'], pront)
        # prints antes/depois: mesmo conteúdo, 360px, fonte ampliada (125%)
        await pg.set_viewport_size({'width':360,'height':800}); await pg.clock.run_for(400)
        await js(pg, """(()=>{ document.documentElement.style.fontSize='20px';
          const c=document.getElementById('home-pront'); c.scrollIntoView();
          window.__pt34Depois=c.innerHTML; return 1; })()""", 400)
        el = await pg.query_selector('#home-pront'); await el.screenshot(path=SHOTS + '/previa-rc34-prontidao-depois.png')
        await js(pg, """(()=>{ const c=document.getElementById('home-pront');
          c.innerHTML = `<div class="pt-cab"><i style="background:#e0a63a" aria-hidden="true"></i><span><small>Prontidão de hoje</small><b>Manter as cargas de hoje, sem subir</b></span></div>
            <p>Esforço alto nas últimas sessões e vários dias seguidos: hoje é dia de manter, não de forçar progressão.</p>
            <details><summary>Por quê</summary><ul><li>esforço das últimas sessões: 9 e 10/10</li></ul>
            <p class="pt-nota">Regra simples com os seus registros. Não é avaliação médica.</p></details>`;
          c.scrollIntoView(); return 1; })()""", 400)
        el = await pg.query_selector('#home-pront'); await el.screenshot(path=SHOTS + '/previa-rc34-prontidao-antes.png')
        await js(pg, "document.documentElement.style.fontSize=''; document.getElementById('home-pront').innerHTML=window.__pt34Depois; goTab('home'); 1", 800)
        # sem sobreposição em 320/360/412, claro e escuro
        for w in (320, 360, 412):
            await pg.set_viewport_size({'width':w,'height':800}); await pg.clock.run_for(300)
            ov = await js(pg, """(()=>{ const c=document.getElementById('home-pront'); if(!c) return null;
              return {scrollW: c.scrollWidth, clientW: c.clientWidth,
                      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth}; })()""", 200)
            conf(f'prontidão sem transbordo em {w}px', ov and ov['scrollW'] <= ov['clientW'] + 1, ov)
        await pg.set_viewport_size({'width':390,'height':844})

        print('[Item 1 corrigido na RC35: mapa Frente/Costas, bloqueio, deixou de treinar]')
        await js(pg, "mmAbrir({modo:'hoje'}); 1", 1200)
        mapa = await js(pg, """(()=>({svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
          camadas:document.querySelectorAll('.mm34-camada,.mm34-palco,[data-camada]').length,
          setas:document.querySelectorAll('.mm34-seta,.mm34-giro,.mm34-rotulo,.mm34-dica').length,
          botoes:[...document.querySelectorAll('.mm-vistas button')].map(b=>b.textContent.trim()),
          vista:_mm.vista, aria:document.querySelector('#mm-palco svg').getAttribute('aria-label'),
          bloq:document.querySelectorAll('#mm-palco .mm-m.mm35-bloq').length,
          legenda:document.getElementById('mm-leg').innerText.includes('bloqueado'),
          texto:document.getElementById('mm-jan').innerText}))()""")
        conf('um corpo original, botões Frente/Costas e nenhum giro/lado',
             mapa and mapa['svgs'] == 1 and mapa['camadas'] == 0 and mapa['setas'] == 0 and
             mapa['botoes'] == ['Frente', 'Costas'] and '360' not in mapa['texto'] and 'Lado ·' not in mapa['texto'], mapa)
        conf('não treinados bloqueados com legenda', mapa and mapa['bloq'] > 0 and mapa['legenda'], mapa)
        await pg.wait_for_timeout(600); await pg.screenshot(path=SHOTS + '/rc35-mapa-frente.png')
        await js(pg, "document.querySelector('.mm-vistas button[data-v=costas]').click(); 1", 900)
        costas = await js(pg, """(()=>({vista:_mm.vista, svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
          aria:document.querySelector('#mm-palco svg').getAttribute('aria-label'),
          dorsal:!!document.querySelector('#mm-palco [data-m=dorsal]'),
          peito:!!document.querySelector('#mm-palco [data-m=peito]'),
          on:document.querySelector('.mm-vistas button.on').textContent.trim()}))()""")
        conf('Costas alterna para o desenho original de costas',
             costas and costas['vista'] == 'costas' and costas['svgs'] == 1 and costas['dorsal'] and not costas['peito'] and costas['on'] == 'Costas', costas)
        await pg.wait_for_timeout(400); await pg.screenshot(path=SHOTS + '/rc35-mapa-costas.png')
        await js(pg, "document.querySelector('.mm-vistas button[data-v=frente]').click(); 1", 900)
        frente = await js(pg, """(()=>({vista:_mm.vista, peito:!!document.querySelector('#mm-palco [data-m=peito]'),
          dorsal:!!document.querySelector('#mm-palco [data-m=dorsal]'),
          on:document.querySelector('.mm-vistas button.on').textContent.trim()}))()""")
        conf('Frente volta ao desenho original de frente',
             frente and frente['vista'] == 'frente' and frente['peito'] and not frente['dorsal'] and frente['on'] == 'Frente', frente)
        # toque em músculo bloqueado não seleciona; treinado seleciona
        sel = await js(pg, """(()=>{ const b=document.querySelector('#mm-palco .mm-m.mm35-bloq');
          const antes=_mm.sel; if(b) mmSel(b.dataset.m);
          return {musculoBloq:b&&b.dataset.m, selAntes:antes, selDepois:_mm.sel}; })()""")
        conf('bloqueado não seleciona', sel and sel['selDepois'] == sel['selAntes'], sel)
        # deixou de treinar: registra falha hoje e reabre
        await js(pg, """(()=>{ state.exFalhas=[{exId:'supino-reto-com-barra',nome:'Supino Reto com Barra',part:'Peito',
          tipo:'pulado',motivo:'dor',musculos:['peito'],at:Date.now()}]; saveData(); closeModal(); mmAbrir({modo:'hoje'}); return 1; })()""", 1200)
        deixou = await js(pg, """(()=>({contorno:document.querySelectorAll('.mm-m.mm35-deixou').length,
          chip:!!document.querySelector('.mm35-chip-deixou'),
          legenda:document.getElementById('mm-leg').innerText.includes('deixou de treinar')}))()""")
        conf('deixou de treinar: contorno, chip e legenda', deixou and deixou['contorno'] > 0 and deixou['chip'] and deixou['legenda'], deixou)
        await js(pg, "mmSel('peito'); 1", 800)
        ficha = await js(pg, "document.getElementById('mm-ficha').innerText")
        conf('ficha lista o exercício que ficou de fora', ficha and 'deixou de treinar' in ficha.lower() and 'Supino Reto' in ficha and 'dor' in ficha, ficha)
        await pg.wait_for_timeout(400); await pg.screenshot(path=SHOTS + '/rc35-mapa-deixou.png')
        await js(pg, "closeModal(); 1", 400)

        print('[Item 2: pular com motivo, padrão e proposta]')
        await js(pg, "goTab('sessions'); 1", 1200)
        pular = await js(pg, "document.querySelectorAll('[data-mt34-pular]').length")
        conf('botão Pular nos cartões do treino', pular and pular > 0, pular)
        await js(pg, """(()=>{ const b=document.querySelector('[data-mt34-pular]'); if(b) b.click(); return b&&b.dataset.mt34Pular; })()""", 900)
        motivos = await js(pg, "document.getElementById('modal-inner').innerText.slice(0,300)")
        conf('motivos em um toque (dor/equipamento/difícil/tempo/gosto)',
             motivos and all(x in motivos for x in ['Dor', 'equipamento', 'Difícil', 'tempo', 'gosto']), motivos)
        await pg.wait_for_timeout(400); await pg.screenshot(path=SHOTS + '/rc34-pular-motivo.png')
        await js(pg, """(()=>{ const bs=[...document.querySelectorAll('#modal-inner .mt34-motivos button')];
          const dor=bs.find(b=>/Dor/.test(b.textContent)); if(dor) dor.click(); return bs.length; })()""", 1200)
        reg = await js(pg, "({falhas:(state.exFalhas||[]).length, ultima:(state.exFalhas||[]).slice(-1)[0]})")
        conf('falha salva no histórico com motivo', reg and reg['falhas'] >= 2 and reg['ultima'] and reg['ultima']['motivo'] == 'dor', reg)
        # segunda falha no mesmo exercício → proposta de troca (nunca troca sozinha)
        await js(pg, """(()=>{ const f=state.exFalhas[state.exFalhas.length-1];
          state.exFalhas.push({...f, at:Date.now()-7*86400000}); saveData(); renderSessions(); return f.exId; })()""", 1200)
        prop = await js(pg, """(()=>{ const c=document.getElementById('mt34-proposta');
          return c ? c.innerText : null; })()""")
        conf('padrão 2+ gera proposta com aceite/recusa', prop and 'Nada muda sem você aceitar' in prop, prop)
        await pg.wait_for_timeout(400); await pg.screenshot(path=SHOTS + '/rc34-proposta-troca.png')

        print('[Item 4: personas com voz própria]')
        vozes = await js(pg, """(()=>{ const base='Você fez <b>3 de 4 treinos</b> nesta semana e o supino subiu de 40 para 45 kg. Continue assim!';
          const out={}; ['parceiro','direto','calmo','analitico'].forEach(p=>{ state.prefs=state.prefs||{}; state.prefs.maPersona=p;
            out[p]=mtPersonaRedige(base,{}).replace(/<[^>]+>/g,''); }); return out; })()""")
        vals = list(vozes.values()) if vozes else []
        conf('mesma resposta, 4 textos diferentes', len(set(vals)) == 4, vozes)
        conf('números intactos nas 4 vozes', all('3 de 4' in v and '40' in v and '45' in v for v in vals), vozes)
        conf('direto sem emoji/enfeite; calmo sem exclamação; analítico com leitura de dados',
             vozes and '💪' not in vozes['direto'] and '!' not in vozes['calmo'] and
             any(x in vozes['analitico'] for x in ['Analisando', 'dados', 'Dados', 'registros']), vozes)

        print('[Itens 5-6: ficha sem vídeo (manual) e busca do painel adm]')
        await js(pg, "openExerciseSheet('Cadeira Adutora'); 1", 1500)
        ficha2 = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('ficha da adutora com contexto (não genérica)',
             ficha2 and 'Adutores' in ficha2 and 'contexto no treino' in ficha2.lower(), ficha2)
        conf('sem chave: aviso discreto + botão manual, sem redirecionar',
             ficha2 and 'Buscar vídeo no YouTube' in ficha2, ficha2)
        await pg.wait_for_timeout(400); await pg.screenshot(path=SHOTS + '/rc34-ficha-sem-video.png')
        await js(pg, "closeModal(); state.user.isAdmin=true; openVideoAdmin(); 1", 2500)
        await pg.wait_for_timeout(700); await pg.clock.run_for(1000)
        adm = await js(pg, """(()=>({busca:!!document.getElementById('mt34-adm-busca'),
          sem:!!document.getElementById('mt34-adm-sem'),
          conta:(document.getElementById('mt34-adm-conta')||{}).textContent,
          chave:!!document.getElementById('mt34-yt-chave'),
          status:(document.getElementById('mt34-yt-status')||{}).textContent}))()""")
        conf('painel com busca, filtro sem vídeo, contador e campo da chave',
             adm and adm['busca'] and adm['sem'] and adm['conta'] and adm['chave'], adm)
        await js(pg, """(()=>{ const i=document.getElementById('mt34-adm-busca'); i.value='elevacao';
          i.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()""", 600)
        filtro = await js(pg, """(()=>({conta:document.getElementById('mt34-adm-conta').textContent,
          visiveis:[...document.querySelectorAll('[data-mt34]')].filter(l=>l.style.display!=='none').map(l=>l.dataset.mt34Nome)}))()""")
        conf('busca sem acento filtra em tempo real',
             filtro and filtro['visiveis'] and all('leva' in v.lower() for v in filtro['visiveis']), filtro)
        await pg.wait_for_timeout(400); await pg.screenshot(path=SHOTS + '/rc34-adm-busca.png')
        await js(pg, "closeModal(); state.user.isAdmin=false; 1", 400)

        print('[Item 7: treinos — contexto, diagnóstico, plano novo]')
        diag = await js(pg, "mt34DiagnosticoPlano()")
        conf('diagnóstico do plano atual calculado', diag and 'razaoEmpurrarPuxar' in diag and 'zerados' in diag, diag)
        novo = await js(pg, """(()=>{ const setup={...state.modules.lift.setup, days:3, equip:'halteres', level:'intermediario', goal:'hipertrofia'};
          const plano=generatePlan('lift', setup);
          const ids=plano.workouts.flatMap(w=>w.exercises.map(e=>e.id));
          const repetidos=ids.filter((x,i)=>ids.indexOf(x)!==i);
          return {flag:!!setup.rc34Treino, treinos:plano.workouts.length, exercicios:ids.length, repetidos}; })()""", 900)
        conf('plano novo nasce com flag RC34 e sem repetir exercício na semana (halteres)',
             novo and novo['flag'] and novo['repetidos'] == [], novo)
        await js(pg, "libFilter='Todos'; libEquip='todos'; const q=document.getElementById('lib-search'); if(q) q.value=''; goTab('library'); renderLibrary(); 1", 1200)
        lib = await js(pg, """(()=>{ const itens=[...document.querySelectorAll('.lx-item')];
          const merg=itens.find(i=>i.textContent.includes('Mergulho no Banco'));
          return {total:itens.length, mergulho:merg?merg.textContent.slice(0,120):null}; })()""")
        conf('biblioteca com sub de exibição enriquecido', lib and lib['mergulho'] and 'peso do corpo' in lib['mergulho'], lib)

        print('[Temas claro/escuro sem transbordo]')
        for tema in ('claro', 'escuro'):
            await js(pg, f"(()=>{{ try{{setTheme('{tema}')}}catch(e){{}} goTab('home'); return document.documentElement.className; }})()", 900)
            ov = await js(pg, "document.documentElement.scrollWidth - document.documentElement.clientWidth", 200)
            conf(f'sem transbordo horizontal no tema {tema}', ov is not None and ov <= 1, ov)
            await pg.screenshot(path=f'{SHOTS}/rc34-home-{tema}.png')

        conf('sem erros de página', len(err) == 0, err[:5])
        await b.close()
    print(f"\nRC34 sobre RC35 navegador (Firebase simulado): {ok} ok / {len(falhas)} falhas")
    if falhas: print('Falhas:', falhas)
    sys.exit(1 if falhas else 0)

asyncio.run(main())
