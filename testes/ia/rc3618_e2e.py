"""RC 36.18 — Início, metas do mês, toque duplo, ficha e conquista especial (Chromium + Firebase simulado; nada em aparelho real)."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sonda import abrir
from playwright.async_api import async_playwright
R = []
def ok(c, n, x=None): R.append(bool(c)); print('ok   ' if c else 'FALHA', n, '' if c else x, flush=True)
LIMPA = "document.querySelectorAll('.sa-stage,#special-reveal,.cq-aviso').forEach(e=>e.remove());closeModal()"
async def main():
    async with async_playwright() as p:
        # terça: musculação descansa e a corrida tem treino
        b, pg, err = await abrir(p, 390, '{semanas:6}', '2027-03-09T10:00:00'); E = pg.evaluate; W = pg.wait_for_timeout; await W(4500); await E(LIMPA); await E("goTab('home')"); await W(900)
        ok(await E("mtModalidadeDoDia()==='run' && !/modalidadeDeHoje/.test(String(mt3618.inicio))"), 'modalidade do dia: vale a regra que o app já tinha')
        ok(await E("(()=>{const c=document.querySelector('#home-pront');const p=c.querySelector('.mt36r-acoes');return !!p&&p.children.length>=2&&c.offsetHeight<190})()"), 'recuperação em cartão curto, com Detalhes e Check-in')
        ok(await E("!/seletor/.test(document.getElementById('home-goal').textContent)"), 'saudação sem instrução de seletor')
        x = await E("(()=>{const e=document.querySelector('#home-evo .mt3618-prox');return e&&[e.innerText,!!e.querySelector('.tb-med'),document.querySelectorAll('.mt3618-prox').length]})()"); ok(x and x[1] and x[2] == 1, 'próxima conquista com medalha, uma vez só', x)
        antes = await E("JSON.stringify([state.trophies,state.xp,state.progress])")
        await E("openMonthly()"); await W(700)
        ok(await E("!!document.querySelector('.mt3618-emblema svg') && document.querySelectorAll('.mt3618-deg').length>=6 && !/🥉|🥈|🥇/.test(document.getElementById('modal-inner').textContent)"), 'metas do mês: medalha no topo e degraus desenhados')
        ok(await E("[...document.querySelectorAll('#modal-inner details')].length>=1 && /\\+\\d+ XP/.test(document.querySelector('.mt3618-como-mes').textContent)"), 'explicação de XP continua, recolhida')
        await E("closeModal();openMedals()"); await W(700); ok(await E("document.querySelectorAll('.mt3618-hmed').length>0||/Nenhuma medalha/.test(document.getElementById('modal-inner').textContent)"), 'medalhas dos meses anteriores com desenho')
        ok(await E("JSON.stringify([state.trophies,state.xp,state.progress])") == antes, 'abrir as páginas não muda dados')
        await E("closeModal();openExerciseSheet('Supino Reto com Halteres','supino-reto-com-halteres')"); await W(600)
        ok(await E("/Ver em vídeo/.test(document.querySelector('#modal-inner .ex-tools').textContent) && !/Buscar vídeo/.test(document.getElementById('modal-inner').textContent)"), 'sem vídeo cadastrado: botão "Ver em vídeo"')
        await E("closeModal();videoLinks['hack-machine']='https://www.youtube.com/watch?v=dQw4w9WgXcQ';openExerciseSheet('Hack Machine','hack-machine')"); await W(600)
        ok(await E("!document.querySelector('#modal-inner .exi-yt') && !!document.querySelector('#modal-inner .exi') && !!document.querySelector('#modal-inner .exi-cred')"), 'com vídeo cadastrado: sem busca no YouTube, com as posições')
        await E("closeModal();openSetLog('hack-machine','Hack Machine')"); await W(500); ok(await E("!document.querySelector('#modal-inner .exi') && !document.querySelector('#modal-inner .exi-mini')"), 'registrar série continua limpo'); await E("closeModal()")
        # gráfico
        await E("switchModule('run');goTab('perf')"); await W(1000); ok(await E("document.querySelectorAll('.mt-ch .ch-val').length>0"), 'gráfico de barras mostra o valor em cima')
        ok(await E("!/\\d\\.\\d{4,}/.test(document.getElementById('scr-perf')?document.getElementById('scr-perf').innerText:document.body.innerText)"), 'nenhum número quebrado no Progresso')
        # toque duplo
        await E("""()=>{window.__l=[];socCurtir=async(a,o)=>{__l.push('curtir'+o)};window.socUiFotoAmpliar=()=>__l.push('foto');const d=document.createElement('div');d.id='tst';d.style='position:fixed;inset:80px 12px auto;z-index:500';
          d.innerHTML=_socPostHTML({id:'p1',tipo:'livre',autor:'u2',nome:'E',usuario:'e',criadoEm:Date.now()-6e5,legenda:'Treino feito',curtidas:[],publico:true});d.querySelector('.soc-leg').insertAdjacentHTML('afterend','<button type=button class=soc-foto style="width:100%;height:200px" onclick="socUiFotoAmpliar(1)">x</button>');document.body.appendChild(d)}""")
        c = await (await pg.query_selector('#tst .soc-foto')).bounding_box(); X, Y = c['x']+80, c['y']+90
        await pg.mouse.click(X, Y); await W(500); ok(await E("__l.splice(0).join()") == 'foto', 'um toque na foto continua ampliando')
        await pg.mouse.dblclick(X, Y); await W(100); ok(await E("!!document.querySelector('.mt3618-coracao')"), 'coração aparece no toque duplo'); await W(900); ok(await E("__l.splice(0).join()") == 'curtirtrue', 'toque duplo curte uma vez e não amplia')
        await pg.mouse.dblclick(X, Y); await W(700); ok(await E("__l.join()+document.querySelector('#tst .soc-acao').classList.contains('on')") == 'true', 'repetir não descurte nem grava de novo'); await E("document.getElementById('tst').remove()")
        # conquista especial
        await E("state.specialTrophy={emo:'💍',titulo:'Nosso Sim',descricao:'O pedido mais importante da nossa vida.',nome:'Teste',data:'2026-06-12',frases:['Toda jornada é melhor a dois']};openTrophies()"); await W(600)
        ok(await E("!!document.querySelector('.cq-eterna-emo img')"), 'cartão da conquista eterna com o anel')
        await E("openSpecialTrophy()"); await W(3800)
        ok(await E("(()=>{const c=document.querySelector('.sa-stage canvas');const g=c.getContext('2d');const d=g.getImageData(c.width*.25,c.height*.18,c.width*.5,c.height*.3).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>330)n++;return n/(d.length/4)>.06})()"), 'palco: anel desenhado e exportável no vídeo')
        await E("saFecharPalco();state.specialTrophy.emo='🏆';openSpecialTrophy()"); await W(1500); ok(await E("window.mt3618Anel('🏆')===null && !!document.querySelector('.sa-stage canvas')"), 'outra conquista especial continua com o símbolo escolhido')
        err = [e for e in err if 'ERR_TUNNEL' not in str(e)]; ok(not err, 'sem erros de JavaScript', err[:3]); await b.close()
    print(f'{sum(R)} ok / {len(R)-sum(R)} falhas')
asyncio.run(main())
