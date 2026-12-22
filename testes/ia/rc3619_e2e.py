"""RC 36.19 — @ do app só para o dono, cartão de compartilhar, Meta Assistente e Configurações (Chromium + Firebase simulado)."""
import asyncio, os, sys, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
import ia_aparelho_e2e as T
from playwright.async_api import async_playwright
R = []
def ok(c, n, x=None): R.append(bool(c)); print('ok   ' if c else 'FALHA', n, '' if c else x, flush=True)
CTR = """(s)=>{const e=document.querySelector(s);if(!e)return 0;const c=t=>{const d=document.createElement('canvas').getContext('2d',{willReadFrequently:true});d.fillStyle=t;d.fillRect(0,0,1,1);return [...d.getImageData(0,0,1,1).data].slice(0,3)};
 const L=v=>{const a=v.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};const g=getComputedStyle(e);let p=e,b=g.backgroundColor;while(/rgba\\(0, 0, 0, 0\\)|transparent/.test(b)&&p.parentElement){p=p.parentElement;b=getComputedStyle(p).backgroundColor}
 const x=L(c(g.color)),y=L(c(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}"""
async def main():
    async with async_playwright() as p:
        b, pg, err = await abrir(p, 390, '{semanas:6}'); E = pg.evaluate; W = pg.wait_for_timeout; await W(4500)
        await E("document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove());closeModal()")
        CRIA = "(async(u)=>{try{await socCriarPerfil(u,'Teste',false);return 'salvo '+MTC.perfil.usuario}catch(e){return (e.code||'')+' '+e.message}})"
        # aluno comum
        r = [await E(CRIA, u) for u in ('metatreino', 'metatreinooficial')]; ok(all('reservado' in x for x in r), 'aluno comum: os dois nomes continuam reservados', r)
        # o aluno tentando gravar direto no banco, sem passar pela tela, com as regras novas
        r = await E("(async()=>{window.__regrasNome3619=true;try{await db.collection('nomesUsuario').doc('metatreino').set({uid:socUid()});return 'gravou'}catch(e){return e.code||String(e)}finally{window.__regrasNome3619=false}})()"); ok('permission' in r, 'aluno comum: as regras (simuladas) também recusam', r)
        # dono
        await E("state.user.email=ADMIN_EMAIL;const u=firebase.auth().currentUser;Object.defineProperty(u,'email',{value:ADMIN_EMAIL,configurable:true,writable:true})")
        r = await E(CRIA, 'metatreino'); ok('regras do Firebase' in r, 'dono, regras antigas: mensagem clara, nada gravado pela metade', r)
        await E("window.__regrasNome3619=true"); r = await E(CRIA, 'metatreino'); ok(r == 'salvo metatreino', 'dono, regras novas: salva @metatreino', r)
        r = await E(CRIA, 'metatreinooficial'); ok(r == 'salvo metatreinooficial', 'dono: pode trocar para @metatreinooficial', r)
        r = [await E(CRIA, u) for u in ('admin', 'suporte', 'metatreino_br', 'metatreino2', 'oficial')]; ok(all('reservado' in x for x in r), 'dono: os outros nomes reservados continuam bloqueados', r)
        await E("state.user.email='aluno1@example.com'")
        # cartão de compartilhar
        f = await E("""(async()=>{const o={};for(const e of ['escuro','cume','claro','tema','natal']){const c=document.createElement('canvas');await mtsDesenhar(c,mtsDeSemana(),Object.assign({},MTS,{fmt:'story',estilo:e,foto:null}));const g=c.getContext('2d');const d=g.getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=3997)h=(h*31+d[i])%1e9;o[e]=[c.width,c.height,h,c.toDataURL('image/png').length>4e5]}return o})()""")
        ok(len({v[2] for v in f.values()}) >= 4 and all(v[3] for v in f.values()), 'cartão: quatro cenários diferentes, exportáveis', f)
        await E("mtsAbrir(mtsDeSemana())"); await W(900); t = await E("document.getElementById('modal-inner').innerText"); ok(all(x in t for x in ('Noite', 'Cume', 'Dia', 'Meu tema')), 'cartão: opções de cenário na tela'); await E("closeModal()")
        # assistente
        await E("mt36Central('voce')"); await W(600)
        ok(await E("!!document.querySelector('.mt3619-oi b') && document.querySelectorAll('.mt36-a-card').length>0 && [...document.querySelectorAll('.mt36-a-card')].every(c=>c.querySelector('.mt3619-ic svg')&&c.querySelector('.mt36-a-tit'))"), 'assistente: resumo do dia e cartões com ícone')
        ok(await E("[...document.querySelectorAll('.mt36-a-card')].filter(c=>c.querySelector('.mt36-a-regra')).every(c=>/Agora não/.test(c.textContent)&&/Recusar/.test(c.textContent))"), 'assistente: Agora não, Recusar e explicação continuam')
        n = await E("document.querySelectorAll('.mt36-a-card').length"); await E("[...document.querySelectorAll('.mt36-a-card')].find(c=>c.querySelector('.mt36-a-regra')).querySelectorAll('.mt36-a-agora')[0].click()"); await W(500); ok(await E("document.querySelectorAll('.mt36-a-card').length") < n + 1 and await E("/Ocultos e recusados/.test(document.getElementById('modal-inner').textContent)"), 'assistente: Agora não funciona')
        await E("closeModal()")
        await pg.route(re.compile(r'https://(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com|api\.deepseek\.com)/.*'), T.provedores)
        await T.conectar(pg, 'gemini', T.CH['gemini']); await E("closeModal();MTIA.consentir();mt36Central()"); await W(600)
        ok(await E("document.getElementById('mt367-msgs').scrollTop===0 && !!document.querySelector('.mt3619-av.g') && document.querySelectorAll('.mt367-prontas button').length>3"), 'conversa vazia: começa do alto, com sugestões')
        a = await E("document.querySelector('.mt367-lembrar input').checked"); await pg.click('.mt367-lembrar'); await W(300); ok(await E("document.querySelector('.mt367-lembrar input').checked") != a, 'conversa: a chave de lembrar liga e desliga'); await pg.click('.mt367-lembrar')
        await T.conversar(pg, 'Como foi minha semana?')
        for tema in ('zepp', 'ardosia', 'areia', 'natal', 'anonovo'):
            await E("t=>{setTheme(t)}", tema); await W(250); c = await E(CTR, '.mt367-b.aluno p'); ok(c >= 4.5, f'conversa: mensagem do aluno legível no tema {tema}', c)
        await E("closeModal();setTheme('zepp');goTab('profile')"); await W(700)
        ok(await E("[...document.querySelectorAll('.mt355-atalho')].every(b=>b.querySelectorAll('.mt3619-at svg').length===1)"), 'Perfil: um ícone em cada atalho')
        err = [e for e in err if 'ERR_' not in str(e) and '404' not in str(e)]; ok(not err, 'sem erros de JavaScript', err[:3]); await b.close()
    print(f'{sum(R)} ok / {len(R)-sum(R)} falhas')
asyncio.run(main())
