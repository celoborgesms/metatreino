#!/usr/bin/env python3
# RC 35.3 — treinador silencioso + contador de comentários.
# Chromium headless + Firebase SIMULADO (testes/rc18-kit). Não é aparelho físico
# nem Firebase real.
# Uso: python3 fonte/montar.py --versao 35.3
#      python3 testes/rc18-kit/monta_site.py . /tmp/mt-site353
#      (cd /tmp/mt-site353 && python3 -m http.server 8774 &)
#      python3 testes/rc353.py http://localhost:8774/index.html [pasta-de-prints]
import asyncio, sys, json, os
from playwright.async_api import async_playwright

URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8774/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc353-shots')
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
        print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:1000]) if extra != '' else '')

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

        print('[Versão, Home sem chat/FAB/personagem, prontidão guiada]')
        await js(pg, """(() => {
          window.__mtProntidaoReal353 = mtProntidao;
          maThread = [{who:'user', txt:'Conversa antiga preservada'}, {who:'bot', txt:'Resposta antiga'}];
          maSaveThread();
          state.prefs = state.prefs || {}; state.prefs.maPersona = 'direto';
          window.__P353 = { nivel:'manter', tem:true, titulo:'Manter cargas — semana leve',
            txt:'Faça o treino normal, sem tentar subir carga hoje.',
            motivos:['semana leve do ciclo (deload)','esforço: as 2 últimas musculações foram 9 e 9/10'] };
          mtProntidao = () => JSON.parse(JSON.stringify(window.__P353));
          setTheme('amoled'); goTab('home'); renderHome(); return 1;
        })()""", 1600)
        home = await js(pg, """(() => {
          const c = document.getElementById('home-pront');
          const txt = document.body.innerText;
          return { versao:APP_VERSION, perfil:(document.getElementById('pf-version')||{}).textContent,
            card:!!c, cardTexto:c?c.innerText:'', sino:!!document.getElementById('mt353-sino'),
            fab:!!document.getElementById('ma-fab'), bubble:!!document.getElementById('fab-bubble'),
            input:!!document.getElementById('ma-input'), thread:!!document.getElementById('ma-thread'),
            avatar:document.querySelectorAll('.vetor-avatar,[data-ma-avatar],.ma-avatar-img,.mt322-avatar').length,
            conversar:/Conversar com o Meta Assistente|Conversar sobre hoje|Pergunte ou registre/i.test(txt),
            botoes:c?[...c.querySelectorAll('button')].map(x=>x.textContent.trim()):[],
            threadPreservada:(maThread||[]).some(m=>m.txt==='Conversa antiga preservada'),
            personaPreservada:state.prefs.maPersona,
            overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth };
        })()""")
        conf('versão 35.12 e Home sem FAB/chat/personagem', home and home['versao'] == '2027-rc.35.12'
             and home['perfil'] == '2027 RC 35.12' and home['card'] and home['sino']
             and not home['fab'] and not home['bubble'] and not home['input'] and not home['thread']
             and home['avatar'] == 0 and not home['conversar'] and home['overflow'] <= 1, home)
        conf('prontidão RC35.12 mantém orientação e controle do aluno', home
             and 'Manter cargas — semana leve' in home['cardTexto']
             and 'semana leve do ciclo' in home['cardTexto']
             and 'Ajustar hoje' in home['botoes'] and 'Entendi' in home['botoes']
             and home['threadPreservada'] and home['personaPreservada'] == 'direto', home)
        await js(pg, "(()=>{document.getElementById('home-pront').scrollIntoView({block:'center'}); return 1;})()", 500)
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=SHOTS + '/rc353-inicio-amoled.png')

        print('[Sino/central, por quê, resumo]')
        await js(pg, "mt353Avisos(); 1", 800)
        central = await js(pg, """(() => ({texto:document.getElementById('modal-inner').innerText,
          avatar:document.querySelectorAll('#modal-inner .vetor-avatar,#modal-inner [data-ma-avatar]').length,
          input:document.querySelectorAll('#modal-inner input,#modal-inner textarea').length}))()""")
        conf('central de notificações sem escrita/personagem', central and 'Notificações' in central['texto']
             and 'Nenhum aviso novo' in central['texto'] and 'Configurar notificações' in central['texto']
             and central['avatar'] == 0 and central['input'] == 0, central)
        await js(pg, "mt353Porque(); 1", 700)
        porque = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('por quê mostra evidências reais', 'semana leve do ciclo' in porque and '9 e 9/10' in porque, porque)
        await js(pg, "mt353ResumoSemana(); 1", 900)
        resumo = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('fechamento semanal sem chat/persona', 'Fechamento da semana' in resumo
             and 'Musculação:' in resumo and 'Corrida:' in resumo
             and 'Decisão da semana' in resumo and 'Meta Assistente' not in resumo, resumo[-1200:])
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=SHOTS + '/rc353-resumo-amoled.png')
        await js(pg, "closeModal(); 1", 400)

        print('[Fluxos cansaço/tempo/dor com aceite e desfazer]')
        await js(pg, "mt353FluxoCansaco(); 1", 600)
        await js(pg, "mt353CansacoNivel('moderado'); 1", 600)
        cans = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('cansaço propõe antes de aplicar', 'Tirar 1 série' in cans and 'Aceitar ajuste' in cans, cans)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=SHOTS + '/rc353-fluxo-cansaco-amoled.png')
        await js(pg, "mt353AceitarCansaco('moderado'); 1", 900)
        aplicado = await js(pg, "({ajuste:state.rc353Hoje, texto:document.getElementById('modal-inner').innerText})")
        conf('aceite cansaço aplica só hoje', aplicado and aplicado['ajuste'] and aplicado['ajuste']['tipo'] == 'cansaco-moderado'
             and 'Ajuste aplicado' in aplicado['texto'], aplicado)
        await js(pg, "mt353DesfazerAjuste(); 1", 800)
        conf('desfazer cansaço limpa ajuste', await js(pg, "!state.rc353Hoje"))
        await js(pg, "mt353TempoNivel(20); 1", 700)
        tempo = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('pouco tempo propõe versão curta sem cortar sozinho', ('Versão de cerca de 20 min' in tempo or 'Cabe no tempo' in tempo), tempo)
        if 'Aceitar versão curta' in tempo:
            await js(pg, "mt353AceitarTempo(20); 1", 900)
            t2 = await js(pg, "({ajuste:state.rc353Hoje, falhas:(state.exFalhas||[]).filter(f=>f.rc353).length})")
            conf('aceite tempo omite e registra sem-tempo', t2 and t2['ajuste'] and len(t2['ajuste'].get('omitir', [])) > 0 and t2['falhas'] > 0, t2)
            await js(pg, "mt353DesfazerTempo(); 1", 800)
            conf('desfazer tempo restaura falhas', await js(pg, "!state.rc353Hoje && !(state.exFalhas||[]).some(f=>f.rc353)"))
        await js(pg, "mt353DorNivel('Peito','leve'); 1", 600)
        peito = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('dor no peito segue segurança', 'Pare e procure ajuda' in peito and '192' in peito, peito)
        await js(pg, "mt353DorNivel('Joelho','leve'); 1", 600)
        dor = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('dor leve propõe adaptação com aceite', 'Proteger Joelho' in dor and 'Aceitar adaptação' in dor, dor)
        await js(pg, "closeModal(); 1", 400)

        print('[Treino/proposta e mapa]')
        await js(pg, "goTab('sessions'); renderSessions(); 1", 1400)
        treino = await js(pg, """(() => ({barraAntiga:!!document.getElementById('mt353-treino-barra'),
          acoes:!!document.getElementById('mt358-treinos-acoes'),
          fab:!!document.getElementById('ma-fab'),
          avatar:document.querySelectorAll('.vetor-avatar,[data-ma-avatar],.mt322-avatar').length}))()""")
        conf('Treinos usa ações compactas atuais, sem barra antiga/FAB/personagem', treino
             and not treino['barraAntiga'] and treino['acoes'] and not treino['fab'] and treino['avatar'] == 0, treino)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=SHOTS + '/rc353-treino-amoled.png')
        await js(pg, "mmAbrir({modo:'livre'}); 1", 1100)
        mapa = await js(pg, """(() => ({botoes:[...document.querySelectorAll('.mm-vistas button')].map(x=>x.textContent.trim()),
          svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length}))()""")
        conf('mapa continua Frente/Costas', mapa and mapa['botoes'] == ['Frente', 'Costas'] and mapa['svgs'] == 1, mapa)
        await js(pg, "closeModal(); 1", 400)

        print('[Configurações/ajuda sem persona/chat]')
        await js(pg, "goTab('profile'); renderProfile(); pfVista('cfg'); cfgIr('assistente', true); 1", 1400)
        # RC35.12: avança o relógio virtual e amostra durante os dois intervalos (2,5 s e 5 s).
        await pg.clock.run_for(2000)  # deixa a primeira normalização RC35.3 acontecer
        rotulos = []
        for _ in range(6):
          rotulos.append(await pg.evaluate("""(() => {
            const item=document.querySelector('#cfg-menu [data-k="assistente"] .cfg-txt');
            const sec=document.querySelector('#cfg-s-assistente .cfg-t span');
            const titulo=document.getElementById('cfg-titulo');
            const persona=document.getElementById('cfg-persona-row');
            const t=document.body.innerText;
            return { menu:item ? item.innerText : '', sec:sec ? sec.textContent : '',
              titulo:titulo ? titulo.textContent : '',
              persona:persona ? persona.innerText + '|' + persona.getAttribute('onclick') : '',
              aviso:/Notificações/.test(t), pessoa:/Personalidade e iniciativa|Meta Assistente/.test(t),
              fab:!!document.getElementById('ma-fab') };
          })()"""))
          await pg.clock.run_for(1000)
        perfil = rotulos[len(rotulos) - 1]
        estavel = all(x['menu'] == rotulos[0]['menu'] and x['sec'] == rotulos[0]['sec']
                       and x['titulo'] == rotulos[0]['titulo'] and x['persona'] == rotulos[0]['persona']
                       for x in rotulos)
        conf('perfil/configuração mantém rótulo e atalho estáveis por 6 amostras', estavel
             and perfil and perfil['aviso'] and 'Notificações' in perfil['menu']
             and 'Notificações' in perfil['sec'] and 'Notificações' in perfil['titulo']
             and 'mt359ConfigNotificacoes' in perfil['persona']
             and not perfil['pessoa'] and not perfil['fab'], { 'rotulos': rotulos, 'estavel': estavel })
        await js(pg, "mt359ConfigNotificacoes(); 1", 700)
        cfg = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('preferências de notificações sem persona', 'Notificações' in cfg
             and all(x in cfg for x in ['Fim do descanso', 'Treino do dia', 'Comunidade', 'Conquistas'])
             and 'personalidade' not in cfg.lower(), cfg)
        await js(pg, "closeModal(); openModal('faq'); 1", 900)
        faq = await js(pg, "document.getElementById('modal-inner').innerText")
        conf('FAQ explica botões e não promete conversa', 'Avisos do treino' in faq and 'Não há conversa escrita' in faq, faq[-700:])
        await js(pg, "closeModal(); 1", 400)

        print('[Comunidade: contador visível, antigo, comentar/apagar, permissão]')
        com = await js(pg, """(() => {
          const base = {autor:'outra', nome:'Ana', usuario:'ana', tipo:'livre', titulo:'', resumo:{},
            legenda:'Treino feito', criadoEm:Date.now(), expiraEm:Date.now()+3600000, publico:true};
          const posts = [
            Object.assign({}, base, {id:'p0', curtidas:[], comentariosTotal:0}),
            Object.assign({}, base, {id:'p1', curtidas:['u1'], comentariosTotal:1}),
            Object.assign({}, base, {id:'p7', curtidas:['u1','u2','u3'], comentariosTotal:7}),
            Object.assign({}, base, {id:'pantigo', curtidas:[]})
          ];
          const box = document.createElement('div'); box.id='mt353-teste-comunidade';
          box.innerHTML = posts.map(p=>_socPostHTML(p)).join('');
          document.getElementById('scr-sessions').querySelector('.wrap').prepend(box);
          return [...box.querySelectorAll('.soc-post')].map(a=>({
            id:a.dataset.id,
            likes:(a.querySelector('.mt353-like-count')||{}).textContent,
            com:(a.querySelector('.mt353-com-count')||{}).textContent,
            titulo:(a.querySelector('.mt353-com-count')||{}).title,
            texto:a.innerText
          }));
        })()""", 900)
        conf('feed mostra curtidas e comentários 0/1/vários', com and [x['likes'] for x in com] == ['0','1','3','0']
             and [x['com'] for x in com[:3]] == ['0','1','7'], com)
        conf('post antigo sem contador não inventa zero', com and com[3]['com'] == '—'
             and 'não sincronizada' in com[3]['titulo'], com)
        await js(pg, "mt353GravarContadorLocal('pantigo', 4, false); 1", 500)
        conf('abrir/sincronizar antigo atualiza cartão', await js(pg,
             "document.querySelector('.soc-post[data-id=\"pantigo\"] .mt353-com-count').textContent") == '4')
        # Falha de permissão no contador não impede comentar: simula db negando update do post.
        perm = await js(pg, """(async () => {
          const colReal = db.collection.bind(db);
          let comentou = false, erro = null;
          db.collection = () => ({ doc:() => ({ update:async () => { throw {code:'permission-denied'}; } }) });
          try { comentou = true; await mt353ContadorServidor('p1', 1); } catch(e){ erro = String(e); }
          db.collection = colReal;
          return {comentou, erro};
        })()""", 800)
        conf('permissão negada do contador é best-effort', perm and perm['erro'] is None, perm)
        await js(pg, "goTab('sessions'); renderSessions(); (()=>{const b=document.getElementById('mt353-teste-comunidade'); if(b) b.scrollIntoView({block:'start'}); return 1;})()", 900)
        await js(pg, """(() => { if(!document.getElementById('mt353-teste-comunidade')){
          const base={autor:'outra',nome:'Ana',usuario:'ana',tipo:'livre',titulo:'',resumo:{},legenda:'Treino feito',criadoEm:Date.now(),expiraEm:Date.now()+3600000,publico:true};
          const box=document.createElement('div'); box.id='mt353-teste-comunidade';
          box.innerHTML=[Object.assign({},base,{id:'p0',curtidas:[],comentariosTotal:0}),
            Object.assign({},base,{id:'p7',curtidas:['u1','u2','u3'],comentariosTotal:7}),
            Object.assign({},base,{id:'pantigo2',curtidas:[]})].map(p=>_socPostHTML(p)).join('');
          document.getElementById('scr-sessions').querySelector('.wrap').prepend(box); }
          document.getElementById('mt353-teste-comunidade').scrollIntoView({block:'start'}); return 1; })()""", 700)
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=SHOTS + '/rc353-comunidade-amoled.png')
        await js(pg, "document.getElementById('mt353-teste-comunidade').remove(); 1", 400)

        print('[Matriz visual 320/360/412 claro/escuro/Natal + fonte ampliada]')
        await js(pg, "goTab('home'); renderHome(); 1", 1200)
        for tema, rotulo in (('amoled','escuro'), ('claro','claro'), ('natal','natal')):
            for largura in (320, 360, 412):
                await pg.set_viewport_size({'width': largura, 'height': 844})
                await js(pg, f"setTheme('{tema}'); document.documentElement.style.fontSize='20px'; renderHome(); 1", 1000)
                medida = await js(pg, """(() => { const c=document.getElementById('home-pront');
                  if(!c) return null; const r=c.getBoundingClientRect();
                  const bs=[...c.querySelectorAll('button')].map(x=>x.getBoundingClientRect());
                  return {esquerda:r.left,direita:r.right,
                    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                    botoes:bs.length, alturas:bs.map(x=>x.height),
                    fab:!!document.getElementById('ma-fab'),
                    avatar:document.querySelectorAll('.vetor-avatar,[data-ma-avatar],.mt322-avatar').length}; })()""", 300)
                conf(f'{rotulo} {largura}px fonte ampliada sem transbordo/FAB/personagem',
                     medida and medida['esquerda'] >= -1 and medida['direita'] <= largura + 1
                     and medida['overflow'] <= 1 and medida['botoes'] >= 2
                     and all(h >= 36 for h in medida['alturas'])
                     and not medida['fab'] and medida['avatar'] == 0, medida)
        await js(pg, "document.documentElement.style.fontSize=''; setTheme('amoled'); mtProntidao=window.__mtProntidaoReal353; 1", 500)
        conf('sem erros de página', len(err) == 0, err[:5])
        await b.close()

    print(f"\nRC35.3 navegador (Firebase simulado): {ok} ok / {len(falhas)} falhas")
    if falhas:
        print('Falhas:', falhas)
    sys.exit(1 if falhas else 0)

asyncio.run(main())
