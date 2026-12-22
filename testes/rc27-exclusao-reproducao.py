#!/usr/bin/env python3
# Reprodução da falha relatada (exclusão "fazia a animação, mas os dados voltavam"), para rodar contra a versão
# ANTERIOR e contra a atual. A nuvem simulada passa a exigir login para ler e gravar — como as regras reais do
# Firestore. Com isso o simulador mostra o que o Firestore real faz com uma exclusão disparada sem esperar e
# seguida de signOut: a operação chega sem login e não vale (no SDK real ela fica parada na fila local).
# Uso: python3 testes/rc27-exclusao-reproducao.py URL
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1]
REGRAS = """window.__mockRegras = ()=> firebase.auth().currentUser ? null : 'sem login';
window.__mockRegrasLeitura = ()=> firebase.auth().currentUser ? null : 'sem login';"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', service_workers='block')
        pg = await ctx.new_page()
        await pg.add_init_script("window.__MOCK_USER = {uid:'rep1', displayName:'Aluno Teste', email:'rep1@example.com', emailVerified:true};")
        await pg.goto(URL); await pg.wait_for_timeout(5500)
        await pg.evaluate("mtSemente({semanas:5}); try{closeAwards()}catch(e){}; saveData(); syncToCloud(); 1"); await pg.wait_for_timeout(1500)
        await pg.evaluate("db.collection('usuarios').doc('rep1b').set({ email:'rep1@example.com', estadoApp:{ modules:{ lift:{ history:[{at:1,name:'outro login'}] } } } }); db.collection('contas').doc('rep1@example.com').set({ uid:'rep1', uids:['rep1','rep1b'] }); 1")
        await pg.wait_for_timeout(600)
        await pg.evaluate(REGRAS + "1")
        await pg.evaluate("openModal('delete-account'); 1"); await pg.wait_for_timeout(300)
        antigo = await pg.evaluate("!document.getElementById('ex-abre')")
        if antigo:
            # versão anterior: "Excluir minha conta definitivamente" → appConfirm → "Sim, excluir conta"
            await pg.evaluate("doDeleteAccount(); 1"); await pg.wait_for_timeout(300); await pg.click('#appconfirm-ok')
            await pg.wait_for_timeout(400)
            meta = await pg.evaluate("!!document.getElementById('mt-monta-ov')")
            print('animação (Metamorfose) na tela logo após confirmar:', meta)
            await pg.wait_for_timeout(9000)
        else:
            await pg.click('#ex-abre'); await pg.click('#ex-pesq-pula'); await pg.fill('#ex-palavra', 'EXCLUIR'); await pg.click('#ex-go')
            await pg.wait_for_function("!!document.getElementById('mt-adeus') || !!document.getElementById('ex-retenta')", timeout=30000)
            print('despedida:', await pg.evaluate("!!document.getElementById('mt-adeus')"))
        nuvem = await pg.evaluate("Object.keys(window.__mockFS).filter(k=>k.includes('rep1') && !k.startsWith('usuariosAutorizados/')).sort()")
        negados = await pg.evaluate("(window.__mockNegados||[]).length")
        print('na nuvem depois da exclusão:', nuvem, '| operações recusadas por falta de login:', negados)
        # entrar de novo (o Google cria o login de novo → uid novo, mesmo e-mail)
        await pg.close()
        pg = await ctx.new_page()
        await pg.add_init_script("window.__MOCK_USER = {uid:'rep1novo', displayName:'Aluno Teste', email:'rep1@example.com', emailVerified:true}; window.__MOCK_RECRIA = true;")
        await pg.goto(URL); await pg.wait_for_timeout(7000)
        r = await pg.evaluate("({ treinos: ((state.modules.lift||{}).history||[]).length + ((state.modules.run||{}).history||[]).length, plano: !!((state.modules.lift||{}).plan) })")
        print('novo login com o mesmo e-mail:', r)
        await b.close()
asyncio.run(main())
