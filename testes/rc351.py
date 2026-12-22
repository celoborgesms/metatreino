#!/usr/bin/env python3
# RC 35.1 — vibração/notificação do descanso.
# Chromium headless + Firebase SIMULADO (testes/rc18-kit) + Notification e
# serviceWorker SIMULADOS (mock injetado na página). NÃO é aparelho físico,
# NÃO prova notificação real do Android nem que o motor vibra.
# Uso: python3 fonte/montar.py
#      python3 testes/rc18-kit/monta_site.py . /tmp/mt-site351
#      (cd /tmp/mt-site351 && python3 -m http.server 8771 &)
#      python3 testes/rc351.py http://localhost:8771/index.html [pasta-de-prints]
import asyncio, sys, json, os
from playwright.async_api import async_playwright

URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8771/index.html')
SHOTS = next((a for a in sys.argv[1:] if not a.startswith('http')), '/tmp/rc351-shots')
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
        print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:600]) if extra != '' else '')

async def js(pg, code, espera=600):
    r = await pg.evaluate(code)
    await pg.clock.run_for(espera)
    return r

MOCK = r"""(() => {
  window.__notifs = [];
  window.__vibracoes = [];
  window.__swMsg = null;
  const reg = { maxActions: 3,
    showNotification: async (titulo, opcoes) => {
      const n = { titulo, opcoes, fechada:false, close(){ this.fechada = true; } };
      window.__notifs.push(n); return n;
    },
    getNotifications: async (q) => window.__notifs.filter(n =>
      !n.fechada && (!q || !q.tag || n.opcoes.tag === q.tag))
  };
  window.__regMock = reg;
  window.__swOriginal = navigator.serviceWorker;
  Object.defineProperty(window, 'Notification', { configurable:true, value:{
    permission:'granted', requestPermission: async () => 'granted', prototype:{} } });
  Object.defineProperty(navigator, 'serviceWorker', { configurable:true, value:{
    ready: Promise.resolve(reg),
    addEventListener:(t, fn) => { if(t === 'message') window.__swMsg = fn; },
    getRegistration: async () => reg
  }});
  try { Object.defineProperty(navigator, 'vibrate', { configurable:true,
    value:(p) => { window.__vibracoes.push(p); return true; } }); } catch(e) {}
  localStorage.setItem('mt_descanso_vibrar', '1');
  localStorage.setItem('mt_descanso_notif_cronometro', '1');
  localStorage.removeItem('mt351_descanso_avisado');
  localStorage.removeItem('mt351_descanso_pendente');
  return { notif: Notification.permission, sw: !!navigator.serviceWorker.ready,
           vibrate: typeof navigator.vibrate };
})()"""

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
        await pg.clock.install(time='2026-12-16T12:36:00-04:00')
        await pg.goto(URL)
        await pg.clock.run_for(6000)
        await pg.evaluate("mtSemente({semanas:6}); 1")
        await pg.clock.run_for(1000)
        for _ in range(2):
            await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
            await pg.clock.run_for(300)

        print('[Versão e mock de notificação]')
        versao = await js(pg, "({app:APP_VERSION, mtp:MTP.versao, perfil:(document.getElementById('pf-version')||{}).textContent})")
        conf('app/app-plus/perfil em 2027 RC 35.3',
             versao and versao['app'] == '2027-rc.35.3' and versao['mtp'] == '2027-rc.35.3'
             and versao['perfil'] == '2027 RC 35.3', versao)
        mock = await js(pg, MOCK)
        conf('Notification/serviceWorker simulados instalados',
             mock and mock['notif'] == 'granted' and mock['sw'], mock)

        print('[Tela de som/vibração]')
        await js(pg, "openSomFim(); 1", 1200)
        tela = await js(pg, """(()=>{const x=document.getElementById('mt351-som-extra');
          return {existe:!!x, texto:x?x.innerText:'', toggle:!!(x&&x.querySelector('input[type=checkbox]')),
            marcado:!!(x&&x.querySelector('input[type=checkbox]').checked),
            teste:[...document.querySelectorAll('#modal-inner button')].map(b=>b.textContent.trim())};})()""")
        conf('configuração explica caminho, interruptor ligado e diagnóstico',
             tela and tela['existe'] and tela['toggle'] and tela['marcado']
             and 'notificação do sistema' in tela['texto']
             and 'horário exato de término' in tela['texto']
             and 'Último envio de notificação' in tela['texto']
             and 'não confirma que o motor vibrou' in tela['texto']
             and 'Enviar notificação de teste' in tela['teste'], tela)
        await js(pg, "(()=>{const x=document.getElementById('mt351-som-extra'); x.scrollIntoView({block:'start'}); const mi=document.getElementById('modal-inner'); if(mi) mi.scrollTop=Math.max(0,mi.scrollTop-70); return 1;})()", 600)
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=SHOTS + '/rc351-configuracao.png')

        print('[Persistente: iniciar, minimizar, ajustar, pausar, ação +30s]')
        await js(pg, "closeModal(); startRestTimer(90, 'Supino Reto'); 1", 1200)
        ini = await js(pg, """(()=>{const ns=window.__notifs.filter(n=>n.opcoes.tag==='mt-descanso-cronometro');
          const n=ns[ns.length-1];
          return {qtd:ns.length, silent:n&&n.opcoes.silent, corpo:n&&n.opcoes.body,
            acoes:n&&n.opcoes.actions.map(a=>a.action), banner:!!document.getElementById('rest-timer-banner'),
            fim:restFimEm};})()""")
        conf('iniciar cria persistente silenciosa com término exato e ações',
             ini and ini['qtd'] >= 1 and ini['silent'] is True and 'termina às' in (ini['corpo'] or '')
             and ini['acoes'] == ['abrir','mais30','pular'] and ini['banner'], ini)
        await js(pg, """(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});
          document.dispatchEvent(new Event('visibilitychange')); return document.visibilityState;})()""", 1000)
        minz = await js(pg, """(()=>{const ns=window.__notifs.filter(n=>n.opcoes.tag==='mt-descanso-cronometro'&&!n.fechada);
          return {abertas:ns.length, corpo:ns.length?ns[ns.length-1].opcoes.body:''};})()""")
        conf('minimizar mantém/atualiza a persistente',
             minz and minz['abertas'] >= 1 and 'termina às' in minz['corpo'], minz)
        await js(pg, """(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'});
          document.dispatchEvent(new Event('visibilitychange')); return 1;})()""", 1000)
        antes = await js(pg, "restFimEm")
        await js(pg, "restAjusta(15); 1", 1000)
        depois = await js(pg, """(()=>{const ns=window.__notifs.filter(n=>n.opcoes.tag==='mt-descanso-cronometro');
          return {fim:restFimEm, corpo:ns[ns.length-1].opcoes.body};})()""")
        conf('ajustar +15s atualiza fim e persistente',
             depois and depois['fim'] == antes + 15000 and 'termina às' in depois['corpo'], depois)
        await js(pg, "restPausa(); 1", 1000)
        pausa = await js(pg, """(()=>{const ns=window.__notifs.filter(n=>n.opcoes.tag==='mt-descanso-cronometro');
          return {titulo:ns[ns.length-1].titulo, corpo:ns[ns.length-1].opcoes.body, pausado:restPausaRestante!=null};})()""")
        conf('pausar atualiza persistente para pausado',
             pausa and pausa['pausado'] and 'pausado' in pausa['titulo'] and 'Pausado com' in pausa['corpo'], pausa)
        await js(pg, "restPausa(); 1", 1000)
        fim_acao = await js(pg, "restFimEm")
        await js(pg, "window.__swOriginal.dispatchEvent(new MessageEvent('message',{data:{type:'mt351-descanso-acao',action:'mais30',fimEm:" + str(fim_acao) + "}})); 1", 1000)
        acao = await js(pg, "({fim:restFimEm, rodando:!!restTimerInt})")
        conf('ação +30s da notificação chega à página e soma 30s',
             acao and acao['rodando'] and acao['fim'] == fim_acao + 30000, acao)

        print('[Fim vibrante e teste pelo mesmo caminho]')
        await js(pg, "window.__vibracoes.length = 0; restFimEm = Date.now() - 500; restTermina(); 1", 1500)
        fim = await js(pg, """(()=>{const fs=window.__notifs.filter(n=>String(n.opcoes.tag).startsWith('mt-descanso-fim-'));
          const cs=window.__notifs.filter(n=>n.opcoes.tag==='mt-descanso-cronometro');
          return {finais:fs.length, silent:fs.length?fs[0].opcoes.silent:null,
            vibrate:fs.length?fs[0].opcoes.vibrate:null, renotify:fs.length?fs[0].opcoes.renotify:null,
            corpo:fs.length?fs[0].opcoes.body:'', cronoAbertas:cs.filter(n=>!n.fechada).length,
            vibracoes:window.__vibracoes.length, diag:JSON.parse(localStorage.getItem('mt351_notif_ultimo')||'null')};})()""")
        conf('fim dispara final vibrante uma vez, fecha persistente, sem buzz duplicado',
             fim and fim['finais'] == 1 and fim['silent'] is False and fim['renotify'] is True
             and fim['vibrate'] == [450,150,450,150,650] and fim['cronoAbertas'] == 0
             and fim['vibracoes'] == 0 and fim['diag'] and fim['diag']['ok'] is True, fim)
        await js(pg, "mt32TestarNotificacao(); 1", 1200)
        teste = await js(pg, """(()=>{const n=window.__notifs.find(x=>x.opcoes.tag==='mt-descanso-teste');
          return n?{titulo:n.titulo,silent:n.opcoes.silent,renotify:n.opcoes.renotify,vibrate:n.opcoes.vibrate,corpo:n.opcoes.body}:null;})()""")
        conf('teste usa mesmo payload essencial do fim real',
             teste and teste['titulo'] == 'Descanso acabou' and teste['silent'] is False
             and teste['renotify'] is True and teste['vibrate'] == [450,150,450,150,650], teste)

        print('[Voltar após fim escondido sem permissão]')
        await js(pg, """(()=>{Notification.permission='denied'; window.__vibracoes.length=0;
          Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});
          startRestTimer(60,'Remada Baixa'); return 1;})()""", 1000)
        await js(pg, "restFimEm = Date.now() - 120000; restTermina(); 1", 1200)
        pend = await js(pg, "({pendente:!!localStorage.getItem('mt351_descanso_pendente'), vibracoes:window.__vibracoes.length})")
        conf('fim escondido sem permissão vibra pela reserva e guarda pendente',
             pend and pend['pendente'] and pend['vibracoes'] >= 1, pend)
        await js(pg, """(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'});
          document.dispatchEvent(new Event('visibilitychange')); return 1;})()""", 1500)
        volta = await js(pg, "({pendente:!!localStorage.getItem('mt351_descanso_pendente'), vibracoes:window.__vibracoes.length})")
        conf('voltar em até 5 min avisa uma vez e limpa pendente',
             volta and not volta['pendente'] and volta['vibracoes'] >= 2, volta)
        await js(pg, "Notification.permission='granted'; 1", 300)

        print('[Comunidade e mapa sem regressão]')
        await js(pg, """(()=>{localStorage.removeItem('mt32_notif_vistas');
          window.soc31Notificacoes = async () => [{id:'rc351-n1',lida:false,de:'outro',emMs:Date.now()-60000,trecho:'boa!'}];
          window.socUid = () => 'eu';
          return mt32ComunidadeChecar('teste-rc351');})()""", 1500)
        com = await js(pg, """(()=>{const n=window.__notifs.find(x=>x.opcoes.tag==='mt-comunidade-rc351-n1');
          return n?{titulo:n.titulo,corpo:n.opcoes.body}:null;})()""")
        conf('comunidade continua espelhando notificação do sistema',
             com and 'Comunidade' in com['titulo'], com)
        await js(pg, "mmAbrir({modo:'livre'}); 1", 1200)
        mapa = await js(pg, """(()=>({botoes:[...document.querySelectorAll('.mm-vistas button')].map(b=>b.textContent.trim()),
          svgs:document.querySelectorAll('#mm-palco > svg.mm-svg').length, vista:_mm.vista}))()""")
        conf('mapa RC35 continua só Frente/Costas',
             mapa and mapa['botoes'] == ['Frente','Costas'] and mapa['svgs'] == 1, mapa)
        await js(pg, "closeModal(); 1", 500)

        print('[Matriz 320/360/412 × claro/escuro: configuração e banner]')
        for tema, rotulo in (('zepp','escuro'), ('claro','claro')):
            for largura in (320, 360, 412):
                await pg.set_viewport_size({'width': largura, 'height': 844})
                await js(pg, f"setTheme('{tema}'); openSomFim(); 1", 1200)
                medida = await js(pg, """(()=>{const mi=document.getElementById('modal-inner');
                  const x=document.getElementById('mt351-som-extra');
                  const r=mi.getBoundingClientRect();
                  return {existe:!!x, esquerda:r.left, direita:r.right,
                    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                    toggle:!!(x&&x.querySelector('input[type=checkbox]'))};})()""", 300)
                conf(f'{rotulo} {largura}px configuração sem transbordo',
                     medida and medida['existe'] and medida['toggle']
                     and medida['esquerda'] >= -1 and medida['direita'] <= largura + 1
                     and medida['overflow'] <= 1, medida)
                if largura == 360:
                    await js(pg, "(()=>{const x=document.getElementById('mt351-som-extra'); x.scrollIntoView({block:'start'}); const mi=document.getElementById('modal-inner'); if(mi) mi.scrollTop=Math.max(0,mi.scrollTop-70); return 1;})()", 600)
                    await pg.wait_for_timeout(400)
                    await pg.screenshot(path=f'{SHOTS}/rc351-configuracao-{rotulo}.png')
                await js(pg, "closeModal(); startRestTimer(90,'Supino Reto'); 1", 1000)
                banner = await js(pg, """(()=>{const e=document.getElementById('rest-timer-banner');
                  if(!e) return null; const r=e.getBoundingClientRect();
                  return {esquerda:r.left,direita:r.right,largura:r.width,
                    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};})()""", 300)
                conf(f'{rotulo} {largura}px banner do descanso sem transbordo',
                     banner and banner['esquerda'] >= -1 and banner['direita'] <= largura + 1
                     and banner['overflow'] <= 1, banner)
                await js(pg, "stopRestTimer(); 1", 700)

        conf('sem erros de página', len(err) == 0, err[:5])
        await b.close()

    print(f"\nRC35.1 navegador (Firebase/Notification/SW simulados): {ok} ok / {len(falhas)} falhas")
    if falhas:
        print('Falhas:', falhas)
    sys.exit(1 if falhas else 0)

asyncio.run(main())
