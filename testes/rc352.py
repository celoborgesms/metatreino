#!/usr/bin/env python3
# RC 35.2 — prontidão/assistente/musculação.
# Chromium headless + Firebase SIMULADO (testes/rc18-kit). Não é aparelho físico
# nem Firebase real.
# Uso: python3 fonte/montar.py
#      python3 testes/rc18-kit/monta_site.py . /tmp/mt-site352
#      (cd /tmp/mt-site352 && python3 -m http.server 8772 &)
#      python3 testes/rc352.py http://localhost:8772/index.html [pasta-de-prints]
import asyncio, sys, json, os
from playwright.async_api import async_playwright

URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8772/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc352-shots')
os.makedirs(SHOTS, exist_ok=True)
ok = 0
falhas = []

def conf(nome, cond, extra=''):
    global ok
    if cond:
        ok += 1
        print('  ok  ', nome)
    else:
        falhas.append(nome)
        print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:900]) if extra != '' else '')

async def js(pg, code, espera=700):
    r = await pg.evaluate(code)
    await pg.clock.run_for(espera)
    return r

async def main():
    async with async_playwright() as p:
        exe = os.environ.get('MT_CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 360, 'height': 844}, locale='pt-BR',
                                  timezone_id='America/Manaus', service_workers='block',
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        err = []
        pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-16T12:47:00-04:00')
        await pg.goto(URL)
        await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1")
        await pg.clock.run_for(1200)
        for _ in range(3):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)

        print('[Versão e card do cenário do print: deload/manter]')
        versao = await js(pg, "({app:APP_VERSION, mtp:MTP.versao, perfil:(document.getElementById('pf-version')||{}).textContent})")
        conf('app/app-plus/perfil em 2027 RC 35.2',
             versao and versao['app'] == '2027-rc.35.2' and versao['mtp'] == '2027-rc.35.2'
             and versao['perfil'] == '2027 RC 35.2', versao)
        await js(pg, """(() => {
          window.__mtProntidaoReal352 = mtProntidao;
          window.__P352 = { nivel:'manter', tem:true, titulo:'Manter cargas — semana leve',
            txt:'Faça o treino normal, sem tentar subir carga hoje.',
            motivos:['semana leve do ciclo (deload) — a cada 4 semanas o plano alivia para consolidar',
                     'esforço: as 2 últimas musculações foram 9 e 9/10',
                     'poucos registros nos últimos 14 dias: a leitura fica mais precisa com 2–3 semanas de treinos'] };
          mtProntidao = () => JSON.parse(JSON.stringify(window.__P352));
          goTab('home'); renderHome(); return 1;
        })()""", 1400)
        card = await js(pg, """(() => { const c=document.getElementById('home-pront');
          const botoes=c?[...c.querySelectorAll('.mt352-pront-rodape button')]:[];
          const r=botoes.map(x=>x.getBoundingClientRect());
          return { existe:!!c, texto:c?c.innerText:'', selo:!!(c&&c.querySelector('.mt352-pront-selo')),
            velho:!!(c&&c.querySelector('.mt33-pront-btn')), ccSolto:!!(c&&c.querySelector(':scope > .cc-link')),
            botoes:botoes.map(x=>x.textContent.trim()),
            sobrepoe:r.length===2 && r[0].left < r[1].right && r[1].left < r[0].right && r[0].top < r[1].bottom && r[1].top < r[0].bottom,
            motivosVisiveis:c?c.querySelectorAll('.mt352-pront-porque li').length:0,
            detalhes:c?c.querySelector('.mt352-pront-det summary').textContent.trim():''}; })()""")
        conf('card sem selo duplicado, motivos visíveis e rodapé único',
             card and card['existe'] and not card['selo'] and not card['velho'] and not card['ccSolto']
             and card['botoes'] == ['Carga da semana', 'Conversar sobre hoje']
             and not card['sobrepoe'] and card['motivosVisiveis'] == 2
             and 'Ver todos os motivos (3)' in card['detalhes']
             and 'semana leve do ciclo' in card['texto'], card)
        await js(pg, "(()=>{const c=document.getElementById('home-pront'); c.scrollIntoView({block:'center'}); return 1;})()", 500)
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=SHOTS + '/rc352-prontidao-deload.png')
        await js(pg, "(()=>{const d=document.querySelector('#home-pront details'); d.open=true; return d.innerText;})()", 400)
        aberto = await js(pg, "document.getElementById('home-pront').innerText")
        conf('Por quê aberto mostra todos os motivos e nota médica',
             'poucos registros' in aberto and 'Não é avaliação médica' in aberto, aberto)

        print('[Conversa contextual: thread anterior, dedupe, atalhos e follow-up]')
        await js(pg, """(() => {
          maThread = [{who:'user', txt:'Mensagem anterior importante'},
                      {who:'bot', txt:'Resposta anterior preservada'}];
          maSaveThread(); closeModal(); return maThread.length;
        })()""", 500)
        await js(pg, "document.querySelector('#home-pront .mt352-pront-rodape .btn-primary').click(); 1", 2600)
        conversa = await js(pg, """(() => ({ thread:maThread.map(m=>({who:m.who,txt:m.txt,ctxId:m.ctxId||null})),
          texto:document.getElementById('ma-thread').innerText,
          atalhos:[...document.querySelectorAll('#ma-thread button')].map(x=>x.textContent.trim()) }))()""")
        conf('clique abre falando do caso real e preserva thread anterior',
             conversa and any('Mensagem anterior importante' in (m['txt'] or '') for m in conversa['thread'])
             and 'Manter cargas — semana leve' in conversa['texto']
             and 'semana leve do ciclo' in conversa['texto']
             and 'Por que manter?' in conversa['atalhos']
             and 'Posso subir a carga?' in conversa['atalhos']
             and 'Ver carga da semana' in conversa['atalhos'], conversa)
        await js(pg, "(()=>{const th=document.getElementById('ma-thread'); th.scrollTop=280; return 1;})()", 400)
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=SHOTS + '/rc352-conversa-contextual.png')
        await js(pg, "mt352ConversarProntidao(); 1", 2600)
        dedupe = await js(pg, """(() => ({ ctx:maThread.filter(m=>m.ctxId).length,
          perguntas:maThread.filter(m=>m.txt==='Quero conversar sobre a prontidão de hoje').length }))()""")
        conf('clique repetido não duplica mensagem contextual',
             dedupe and dedupe['ctx'] == 1 and dedupe['perguntas'] == 1, dedupe)
        await js(pg, """(() => { const i=document.getElementById('ma-input');
          i.value='e se eu subir só no último?'; maAskText(); return 1; })()""", 3400)
        follow = await js(pg, "maThread.filter(m=>m.who==='bot'&&m.txt).slice(-3).map(m=>m.txt).join(' ')")
        conf('follow-up curto usa contexto e segura carga no deload',
             'não subiria' in follow and 'nem só no último' in follow, follow)
        await js(pg, """(() => { const i=document.getElementById('ma-input');
          i.value='não estou cansado'; maAskText(); return 1; })()""", 3400)
        neg = await js(pg, "maThread.filter(m=>m.who==='bot'&&m.txt).slice(-3).map(m=>m.txt).join(' ')")
        conf('negação de cansaço não vira relato novo', 'apaguei o fato de cansaço' in neg, neg)
        await js(pg, """(() => { const i=document.getElementById('ma-input');
          i.value='quero treinar hoje'; maAskText(); return 1; })()""", 3400)
        hoje = await js(pg, "maThread.filter(m=>m.who==='bot'&&m.txt).slice(-3).map(m=>m.txt).join(' ')")
        conf('"quero treinar hoje" não cai em desambiguação errada',
             'Prontidão' in hoje and 'Manter cargas' in hoje, hoje)
        await js(pg, """(() => { const i=document.getElementById('ma-input');
          i.value='banana roxa voando ontem'; maAskText(); return 1; })()""", 1200)
        desconhecida = await js(pg, "document.getElementById('ma-thread').innerText")
        conf('não-entendi oferece caminhos úteis e transparência',
             'regras e contexto local' in desconhecida and 'Resumo do treinador' in desconhecida, desconhecida[-800:])
        chips = await js(pg, """(() => [...document.querySelectorAll('#ma-sugs button')]
          .map(b=>b.textContent.trim()))()""")
        conf('chips sem duplicar Resumo da semana e com Resumo do treinador',
             chips.count('Resumo da semana') <= 1 and 'Resumo do treinador' in chips, chips)
        await js(pg, "mt352ResumoTreinador(true); 1", 1200)
        resumo = await js(pg, "document.getElementById('ma-thread').innerText")
        conf('resumo do treinador é acionável e separa próximo ajuste',
             'Resumo do treinador' in resumo and 'Aderência' in resumo
             and 'Deltoide no plano' in resumo and 'Próximo ajuste' in resumo, resumo[-1400:])

        print('[Personas: números preservados]')
        personas = {}
        for persona in ('parceiro', 'direto', 'calmo', 'analitico'):
            await js(pg, f"state.prefs=state.prefs||{{}}; state.prefs.maPersona='{persona}'; mt352Atalho('porque'); 1", 5200)
            personas[persona] = await js(pg, "maThread.filter(m=>m.who==='bot'&&m.txt).slice(-3).map(m=>m.txt).join(' ').replace(/<[^>]+>/g,' ')")
        conf('quatro personas respondem diferente sem mudar 9 e 9/10',
             len(set(personas.values())) == 4 and all('9 e 9/10' in v for v in personas.values()), personas)
        await js(pg, "state.prefs.maPersona='parceiro'; closeModal(); mtProntidao=window.__mtProntidaoReal352; 1", 600)

        print('[P5 matriz de planos e setup]')
        matriz = await js(pg, """(() => {
          const combos = [
            {barra:false,banco:false,paralelas:false}, {barra:true,banco:false,paralelas:false},
            {barra:false,banco:true,paralelas:false}, {barra:false,banco:false,paralelas:true},
            {barra:true,banco:true,paralelas:false}, {barra:true,banco:false,paralelas:true},
            {barra:false,banco:true,paralelas:true}, {barra:true,banco:true,paralelas:true}
          ];
          let planos=0, proibidos=0, duplicadosDia=0, tetoSeries=0, duracaoMax=0, costasVazias=0;
          const casos=[];
          for(const equip of ['casa','halteres']) for(const casaEquip of combos)
            casos.push({equip,casaEquip,days:4,level:'intermediario',goal:'hipertrofia'});
          for(const equip of ['casa','halteres']) for(const days of [2,3,4,5,6])
          for(const level of ['iniciante','intermediario','avancado'])
          for(const goal of ['hipertrofia','forca'])
            casos.push({equip,casaEquip:combos[0],days,level,goal});
          for(const caso of casos){ const {equip,casaEquip,days,level,goal}=caso;
            const setup={goal,days,equip,level,tempo:90,casaEquip,rc352Treino:true,rc34Treino:true,
              selectedDays:days===2?[1,4]:days===3?[1,3,5]:days===4?[1,3,5,7]:days===5?[1,2,4,5,7]:[1,2,3,4,5,6]};
            const plan=generatePlan('lift', JSON.parse(JSON.stringify(setup)));
            planos++;
            (plan.workouts||[]).forEach(w=>{
              const ids=(w.exercises||[]).map(e=>e.id);
              if(new Set(ids).size!==ids.length) duplicadosDia++;
              if((w.parts||[]).includes('Costas') && !(w.exercises||[]).some(e=>e.part==='Costas')) costasVazias++;
              const series=(w.exercises||[]).reduce((a,e)=>a+(+e.sets||0),0);
              if(series>30) tetoSeries++;
              duracaoMax=Math.max(duracaoMax,+w.duration||0);
              (w.exercises||[]).forEach(e=>{ if(!MT352.permitidoSetup(e,setup)) proibidos++; });
            });
          }
          const customSem=generatePlan('lift',{goal:'hipertrofia',days:3,equip:'custom',level:'intermediario',tempo:60,
            equipList:['halteres','banco'],selectedDays:[1,3,5],rc34Treino:true});
          const customProibidos=customSem.workouts.flatMap(w=>w.exercises)
            .filter(e=>/barra fixa|chin-up|paralelas/i.test(e.name)).length;
          const academia=generatePlan('lift',{goal:'hipertrofia',days:3,equip:'academia',level:'intermediario',tempo:60,
            selectedDays:[1,3,5],rc34Treino:true});
          return {planos,proibidos,duplicadosDia,tetoSeries,duracaoMax,costasVazias,customProibidos,
            academiaEx:academia.workouts.reduce((a,w)=>a+w.exercises.length,0)};
        })()""", 1500)
        conf('76 planos casa/halteres respeitam equipamentos, sem duplicar no dia',
             matriz and matriz['planos'] == 76 and matriz['proibidos'] == 0
             and matriz['duplicadosDia'] == 0 and matriz['tetoSeries'] == 0
             and matriz['costasVazias'] == 0 and matriz['customProibidos'] == 0, matriz)
        await js(pg, "openSetupScreen('lift'); 1", 1200)
        await js(pg, """(() => { document.querySelector('#lift-equip .opt[data-val="casa"]').click(); return 1; })()""", 700)
        setup_ui = await js(pg, """(() => { const b=document.getElementById('mt352-casa-equip');
          return {existe:!!b, visivel:!!b&&b.style.display!=='none',
            checks:b?b.querySelectorAll('input[data-casa]').length:0, texto:b?b.innerText:''}; })()""")
        conf('setup casa pergunta barra fixa/banco/paralelas',
             setup_ui and setup_ui['existe'] and setup_ui['visivel'] and setup_ui['checks'] == 3
             and 'Barra fixa' in setup_ui['texto'], setup_ui)
        await js(pg, """(() => { const btn=[...document.querySelectorAll('button')]
          .find(x=>x.textContent.trim()==='Continuar' && x.offsetParent); if(btn) btn.click(); return !!btn; })()""", 900)
        await js(pg, "(()=>{const b=document.getElementById('mt352-casa-equip'); b.scrollIntoView({block:'center'}); return 1;})()", 500)
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=SHOTS + '/rc352-equipamentos-casa.png')
        await js(pg, """(() => { document.querySelector('#lift-equip .opt[data-val="academia"]').click(); return 1; })()""", 700)
        academia_ui = await js(pg, "document.getElementById('mt352-casa-equip').style.display")
        conf('setup academia não pergunta equipamentos de casa', academia_ui == 'none', academia_ui)

        print('[Migração opcional, pin incompatível e P8]')
        print('  .. migração: abrir Treinos')
        await js(pg, """(() => {
          const mod=state.modules.lift;
          mod.setup.equip='casa'; delete mod.setup.casaEquip; delete state.rc352CasaMigracaoAte;
          mod.setup.volumeRecusadaEm=Date.now(); mod.setup.deloadRecusadaEm=Date.now();
          mod.setup.retomadaRecusadaEm=Date.now(); state.rc34EquilibrioAte=Date.now()+86400000;
          state.active='lift'; goTab('sessions'); renderSessions(); return 1;
        })()""", 1400)
        migracao = await js(pg, """(() => { const c=document.getElementById('mt352-migracao');
          return {existe:!!c, texto:c?c.innerText:'', checks:c?c.querySelectorAll('input[data-casa]').length:0}; })()""")
        conf('plano antigo recebe cartão opcional sem mudar sozinho',
             migracao and migracao['existe'] and migracao['checks'] == 3
             and 'Sem responder, seu plano atual fica como está' in migracao['texto'], migracao)
        print('  .. migração: aplicar sem equipamentos')
        await js(pg, """(() => {
          const mod=state.modules.lift;
          const w=mod.plan.workouts.find(x=>(x.parts||[]).includes('Costas')) || mod.plan.workouts[0];
          w.pins=[...(w.pins||[]), {part:'Costas', id:'barra-fixa', origId:'remada-com-toalha-na-porta'}];
          document.querySelectorAll('#mt352-migracao input[data-casa]').forEach(i=>i.checked=false);
          mt352AplicarCasaEquip(); return 1;
        })()""", 1400)
        pos_migracao = await js(pg, """(() => { const mod=state.modules.lift;
          const exs=mod.plan.workouts.flatMap(w=>w.exercises);
          return {casaEquip:mod.setup.casaEquip,
            proibidos:exs.filter(e=>!MT352.permitidoSetup(e,mod.setup)).map(e=>e.name),
            pinGuardado:mod.plan.workouts.some(w=>(w.pins||[]).some(p=>p.id==='barra-fixa')),
            barraAplicada:exs.some(e=>e.id==='barra-fixa')}; })()""")
        conf('aceite remonta sem proibidos e preserva pin incompatível sem aplicar',
             pos_migracao and pos_migracao['casaEquip'] == {'barra': False, 'banco': False, 'paralelas': False}
             and not pos_migracao['proibidos'] and pos_migracao['pinGuardado']
             and not pos_migracao['barraAplicada'], pos_migracao)
        print('  .. P8: preparar dica')
        await js(pg, """(() => {
          window.__P352={nivel:'boa',tem:true,titulo:'Boa — siga o plano',txt:'Nada pede ajuste.',motivos:[]};
          mtProntidao=()=>JSON.parse(JSON.stringify(window.__P352));
          const mod=state.modules.lift;
          let w=mod.plan.workouts.find(x=>(x.parts||[]).includes('Peito')) || mod.plan.workouts[0];
          w.exercises[0]={id:'flexao-de-braco',name:'Flexão de Braço',sub:'Peito / Tríceps',sets:3,reps:'8-12',rest:'60s',part:'Peito',equip:['casa','halteres','academia']};
          state.progress=state.progress||{};
          state.progress['flexao-de-braco']=[
            {date:Date.now()-86400000,sets:[{reps:12},{reps:12},{reps:12}]},
            {date:Date.now()-4*86400000,sets:[{reps:12},{reps:12},{reps:12}]}
          ];
          delete state.rc352ProgRecusas;
          return smartProgressionHint('flexao-de-braco');
        })()""", 900)
        hint = await js(pg, "smartProgressionHint('flexao-de-braco')")
        conf('dica nomeia próximo degrau e pede aceite',
             hint and 'Flexão Diamante' in hint['txt'] and 'Aceitar progressão' in hint['txt'], hint)
        print('  .. P8: aceitar')
        await js(pg, "mt352ProgAceitar('flexao-de-braco','flexao-diamante'); 1", 1000)
        prog_ok = await js(pg, """(() => { const mod=state.modules.lift;
          const ex=mod.plan.workouts.flatMap(w=>w.exercises).find(e=>e.id==='flexao-diamante');
          const pin=mod.plan.workouts.flatMap(w=>w.pins||[]).find(p=>p.id==='flexao-diamante');
          return {ex:ex&&{name:ex.name,reps:ex.reps,sets:ex.sets}, pin}; })()""")
        conf('aceite P8 troca com faixa própria e pin.reps',
             prog_ok and prog_ok['ex'] and prog_ok['ex']['reps'] == '6-12'
             and prog_ok['pin'] and prog_ok['pin']['reps'] == '6-12', prog_ok)
        print('  .. P8: desfazer pelo assistente')
        await js(pg, """(() => { openAssistant(); return 1; })()""", 2200)
        await js(pg, """(() => { const i=document.getElementById('ma-input'); i.value='desfazer'; maAskText(); return 1; })()""", 1200)
        desfez = await js(pg, """(() => { const exs=state.modules.lift.plan.workouts.flatMap(w=>w.exercises);
          const volta=exs.find(e=>e.id==='flexao-de-braco'); return {flexao:!!volta, reps:volta&&volta.reps,
            ultimo:maThread.filter(m=>m.who==='bot').slice(-1)[0].txt}; })()""")
        conf('desfazer textual reverte progressão aceita',
             desfez and desfez['flexao'] and desfez['reps'] == '8-12' and 'voltei para' in desfez['ultimo'], desfez)
        await js(pg, "closeModal(); mtProntidao=window.__mtProntidaoReal352; 1", 600)

        print('[Mapa/deltoide, carga da semana e matriz visual]')
        await js(pg, "mmAbrir({modo:'livre'}); 1", 1200)
        await js(pg, "(()=>{try{_mm.sel='deltoide'; mmFicha();}catch(e){} return document.getElementById('modal-inner').innerText;})()", 900)
        mapa = await js(pg, """(() => ({botoes:[...document.querySelectorAll('.mm-vistas button')].map(b=>b.textContent.trim()),
          svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length,
          delt:!!document.querySelector('.mt352-delt'),
          texto:(document.querySelector('.mt352-delt')||{}).innerText||''}))()""")
        conf('mapa continua Frente/Costas e ficha lê deltoide em 3 partes',
             mapa and mapa['botoes'] == ['Frente','Costas'] and mapa['svgs'] == 1
             and mapa['delt'] and 'Anterior' in mapa['texto'] and 'Posterior' in mapa['texto'], mapa)
        await js(pg, "closeModal(); mt352CargaSemana(); 1", 1200)
        carga = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('Carga da semana abre análise existente', 'Carga da semana' in carga or 'últimos 7 dias' in carga, carga[:500])
        await js(pg, """(() => {
          window.__P352={nivel:'leve',tem:true,titulo:'Pegue leve',txt:'Treine no esforço mais baixo da faixa.',
            motivos:['você contou que estava cansado nos últimos 2 dias']};
          mtProntidao=()=>JSON.parse(JSON.stringify(window.__P352));
          closeModal(); goTab('home'); renderHome(); return 1;
        })()""", 1400)
        for tema, rotulo in (('zepp','escuro'), ('claro','claro'), ('natal','natal')):
            for largura in (320, 360, 412):
                await pg.set_viewport_size({'width': largura, 'height': 844})
                await js(pg, f"setTheme('{tema}'); document.documentElement.style.fontSize='20px'; renderHome(); 1", 1000)
                medida = await js(pg, """(() => { const c=document.getElementById('home-pront');
                  if(!c) return null; const r=c.getBoundingClientRect();
                  const bs=[...c.querySelectorAll('.mt352-pront-rodape button')].map(x=>x.getBoundingClientRect());
                  return {esquerda:r.left,direita:r.right,
                    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                    botoes:bs.length, alturas:bs.map(x=>x.height),
                    sobrepoe:bs.length===2&&bs[0].left<bs[1].right&&bs[1].left<bs[0].right&&bs[0].top<bs[1].bottom&&bs[1].top<bs[0].bottom}; })()""", 300)
                conf(f'{rotulo} {largura}px fonte ampliada sem transbordo/sobreposição',
                     medida and medida['esquerda'] >= -1 and medida['direita'] <= largura + 1
                     and medida['overflow'] <= 1 and medida['botoes'] == 2
                     and all(h >= 44 for h in medida['alturas']) and not medida['sobrepoe'], medida)
                if tema == 'claro' and largura == 320:
                    await js(pg, "(()=>{document.getElementById('home-pront').scrollIntoView({block:'center'}); return 1;})()", 400)
                    await pg.wait_for_timeout(350)
                    await pg.screenshot(path=SHOTS + '/rc352-prontidao-claro-320-fonte-ampliada.png')
        await js(pg, "document.documentElement.style.fontSize=''; setTheme('zepp'); mtProntidao=window.__mtProntidaoReal352; 1", 500)
        conf('sem erros de página', len(err) == 0, err[:5])
        await b.close()

    print(f"\nRC35.2 navegador (Firebase simulado): {ok} ok / {len(falhas)} falhas")
    if falhas:
        print('Falhas:', falhas)
    sys.exit(1 if falhas else 0)

asyncio.run(main())
