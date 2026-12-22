"""RC 36.22 — metamorfose com objetos reais, marca nova no fim e animação ao confirmar treino no Meta Assistente (Chromium; IA SIMULADA)."""
import asyncio, json, os, sys, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rc3614_e2e as P, rc3612_e2e as E3, ia_aparelho_e2e as T
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); R = []
def ok(c, n, x=None): R.append(bool(c)); print('ok   ' if c else 'FALHA', n, '' if c else x, flush=True)
FOTO = "JSON.stringify([state.modules.lift.plan,state.modules.run.plan,state.modules.lift.history.length])"
OBJ = "((document.querySelector('#mt-monta-ov .mf-obj')||{getAttribute(){return ''}}).getAttribute('href')||'').split('/').pop().replace('.webp','')"
MONTA = "([m,s])=>{window.__fim=0;window.__n=0;runBuildingScreen(m,s||buildingSteps(m,state.modules[m].setup||{},null),()=>{window.__fim=performance.now();window.__n++})}"
async def main():
    async with async_playwright() as p:
        b, pg, err = await P.nova(p); E = pg.evaluate; W = pg.wait_for_timeout; await W(1500); await E("setTheme('zepp')")
        # montagem normal
        for m, esp in (('lift', ['anilha', 'halter', 'ficha', 'kettlebell', 'barra']), ('run', ['pino', 'tenis', 'pista', 'cronometro'])):
            a = await E(FOTO); await E(MONTA, [m, None]); v = []
            await W(300); ok(await E("!!document.querySelector('#mt-monta-ov .mf-forma').getAttribute('d') && !document.querySelector('.mf-obj')"), f'{m}: começa pelo traço'); 
            for _ in range(130):
                o = await E(OBJ)
                if o and (not v or v[-1] != o): v.append(o)
                if await E("window.__fim>0"): break
                await W(110)
            await W(700); ok(v == esp, f'{m}: cada etapa vira o seu objeto real', v); ok(await E("window.__n===1 && !document.getElementById('mt-monta-ov')"), f'{m}: termina uma vez só e sai da frente'); ok(await E(FOTO) == a, f'{m}: a animação não mexe no plano')
        ok(await E("(()=>{const f=MT_FORMAS.m();return f.length===40})()"), 'fim: o traço fecha nos dois picos')
        # encaixe: a silhueta do objeto coincide com o traço
        f = await E("""(async()=>{const o={};for(const k of ['anilha','halter','barra','kettlebell','ficha','pino','tenis','pista','cronometro']){const i=new Image();i.src='./metamorfose/'+k+'.webp';await i.decode();const c=document.createElement('canvas');c.width=c.height=232;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,232,232);const A=g.getImageData(0,0,232,232).data;g.clearRect(0,0,232,232);g.setTransform(2,0,0,2,16,16);g.fill(new Path2D(_mfD(_mfForma(k))));const B=g.getImageData(0,0,232,232).data;let u=0,n=0;for(let j=3;j<A.length;j+=4){const a=A[j]>150,b=B[j]>127;if(a||b)u++;if(a&&b)n++}o[k]=+(n/u).toFixed(3)}return o})()""")
        ok(all(x >= .88 for x in f.values()), 'os 9 objetos encaixam no contorno do traço', f)
        # imagem indisponível: volta ao desenho em linhas
        await E("(()=>{window.__I=Image;window.Image=function(){return {}}})()"); await E(MONTA, ['lift', None]); await W(1300); ok(await E("!document.querySelector('.mf-obj') && document.querySelectorAll('#mt-monta-ov .mf-det.on .d').length>0 && getComputedStyle(document.querySelector('#mt-monta-ov .mf-forma')).opacity==='1'"), 'sem a imagem: continua o desenho em linhas, com o traço'); await pg.wait_for_function("window.__fim>0", timeout=26000); await E("void (window.Image=window.__I)"); await W(700)
        # Meta Assistente
        await P.ligar(pg); P.FILA.clear(); P.PEDIDOS.clear()
        P.FILA.append(E3.bloco([P.ps(musculacao={'dias': ['segunda', 'terça', 'quinta', 'sexta']}, corrida={'dias': ['quarta', 'sábado']}, motivo='condicionamento')], 'Montei sua semana.')); await T.conversar(pg, 'Monte minha semana'); a = await E(FOTO)
        CONF = "[...document.querySelectorAll('.mt367-prop button')].find(b=>b.textContent==='Confirmar').click()"
        ok(await E("!document.getElementById('mt-monta-ov')") and await E(FOTO) == a, 'Assistente: antes de confirmar, nada muda e nada anima')
        await E(CONF); await W(150); n = await E(FOTO); ok(n != a and await E("!!document.getElementById('mt-monta-ov')") and await E("state.iaAplicadas.length") == 1, 'Assistente: o plano já está salvo quando a animação aparece')
        v = []; tx = set()
        for _ in range(150):
            o = await E(OBJ); t = await E("(document.querySelector('#mt-monta-ov .mf-real')||{}).innerText||''"); tx.add(t)
            if o and (not v or v[-1] != o): v.append(o)
            if not await E("!!document.getElementById('mt-monta-ov')"): break
            await W(110)
        ok(v == ['halter', 'ficha', 'barra', 'tenis', 'cronometro'], 'Assistente: musculação e corrida na mesma animação', v)
        real = await E("(()=>{const w=state.modules.lift.plan.workouts,x=w.reduce((s,q)=>s+q.exercises.length,0),y=w.reduce((s,q)=>s+q.exercises.reduce((t,e)=>t+(+e.sets||0),0),0);return [x+' exercícios em '+w.length+' treinos',y+' séries na semana','Musculação: Seg, Ter, Qui e Sex','Corrida: Qua e Sáb']})()")
        ok(all(x in tx for x in real), 'Assistente: os números são os do plano aplicado', [real, list(tx)]); ok(await E(FOTO) == n, 'Assistente: a animação não mexe no plano')
        ok(await E("[...document.querySelectorAll('.mt367-prop button')].some(b=>/Desfazer/.test(b.textContent))"), 'Assistente: volta para a conversa com Desfazer'); await E("[...document.querySelectorAll('.mt367-prop button')].find(b=>/Desfazer/.test(b.textContent)).click()"); await W(300)
        ok(json.loads(await E(FOTO))[0]['workouts'][0]['dayIdx'] == json.loads(a)[0]['workouts'][0]['dayIdx'] and await E("state.modules.lift.plan.workouts.length") == len(json.loads(a)[0]['workouts']), 'Assistente: Desfazer continua funcionando')
        # tocar pula
        P.FILA.append(E3.bloco([P.ps(musculacao={'dias': ['segunda', 'quarta']}, motivo='menos tempo')], 'Pronto.')); await T.conversar(pg, 'Agora só 2 dias'); await E("[...document.querySelectorAll('.mt367-prop button')].filter(b=>b.textContent==='Confirmar').pop().click()"); await W(500); await pg.mouse.click(195, 700); await W(800)
        ok(await E("!document.getElementById('mt-monta-ov') && state.modules.lift.plan.workouts.length===2"), 'Assistente: um toque pula a animação e o plano fica')
        ok(await E("!mt3622Etapas({tipo:'ajustar_series'}) && !mt3622Etapas({tipo:'meta_semanal'}) && !mt3622Etapas({tipo:'plano_semanal',musculacao:{remover:true}}) && !mt3622Etapas({tipo:'plano_semanal',caminhada:{sessoes:[]}})"), 'Assistente: ajustes pequenos não abrem a animação')
        await pg.emulate_media(reduced_motion='reduce'); ok(await E("mt3622Mostra({tipo:'ficha'})===false"), 'Assistente: "reduzir movimento" dispensa a animação')
        err = [e for e in err if 'ERR_' not in str(e) and '404' not in str(e)]; ok(not err, 'sem erros de JavaScript', err[:3]); await b.close()
        sw = open(os.path.join(RAIZ, 'service-worker.js'), encoding='utf-8').read(); ok('metamorfose/' in sw, 'uso sem internet: os objetos entram no que fica guardado')
    print(f'{sum(R)} ok / {len(R)-sum(R)} falhas')
if __name__ == '__main__': asyncio.run(main())
