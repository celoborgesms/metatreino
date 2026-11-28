#!/usr/bin/env python3
"""2027 RC 12 — Etapa 3 com nuvem simulada compartilhada (testes/nuvem-simulada.py):
celular e computador na mesma conta + um administrador.
• desafio temático apagado pelo administrador some nos DOIS aparelhos e não volta pela sincronização;
• imagem do perfil (avatar / foto / sem imagem) passa de um aparelho para o outro e continua depois de sair e entrar.
Uso: python3 testes/rc12-dois-aparelhos.py PASTA_DO_PROJETO [porta]"""
import asyncio, sys, os, json, subprocess, time
from datetime import datetime, timedelta
AQUI = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(AQUI, 'dois-aparelhos.py'), encoding='utf-8').read()
_ns = {'__name__': 'dois_aux', '__file__': os.path.join(AQUI, 'dois-aparelhos.py')}
exec(compile(_src[:_src.index('async def main(')], 'dois-aparelhos.py', 'exec'), _ns)
from playwright.async_api import async_playwright
prepara, semear, nuvem, abre, espera, CEL, PC, EMAIL, PORTA = (_ns[k] for k in ('prepara','semear','nuvem','abre','espera','CEL','PC','EMAIL','PORTA'))
ok = 0; falhas = []
def confere(nome, cond, info=''):
    global ok
    if cond: ok += 1; print('  ✅', nome)
    else: falhas.append(nome); print('  ❌', nome, str(info)[:600])
ADM_EMAIL = 'adm.teste@example.com'
ADM = {'uid':'uid-adm', 'email':ADM_EMAIL, 'emailVerified':True, 'displayName':'Adm', 'providerData':[{'providerId':'password'}]}
def iso(n): return (datetime.now() + timedelta(days=n)).strftime('%Y-%m-%d')

async def main():
    site = prepara()
    srv = subprocess.Popen([sys.executable, os.path.join(AQUI, 'nuvem-simulada.py'), site, str(PORTA)]); time.sleep(1)
    from PIL import Image
    Image.new('RGB', (300, 300), (30, 140, 90)).save('/tmp/rc12-foto-c.png')
    try:
        semear({ 'usuariosAutorizados/' + EMAIL: {'active':True, 'expiresAt':None, 'name':'Ana'},
                 'usuariosAutorizados/' + ADM_EMAIL: {'active':True, 'expiresAt':None, 'name':'Adm'},
                 'admins/' + ADM_EMAIL: {'ativo':True},
                 'desafiosTematicos/dsync': {'nome':'Teste Beta', 'inicio':iso(-2), 'fim':iso(10), 'ativo':True, 'arte':'evolucao', 'fator':1, 'alvoFixo':40, 'missoes':[]} })   # meta alta: a semente tem muitos treinos e não pode concluir
        async with async_playwright() as p:
            b = await p.chromium.launch()
            print('\n1. Celular e computador na mesma conta; o aluno entra no desafio pelo celular')
            cctx, cel = await abre(b, CEL, {'width':390,'height':844}, True)
            await cel.evaluate("mtSemente()"); await cel.wait_for_timeout(2500)
            await cel.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}")
            pctx, pc = await abre(b, PC, {'width':1366,'height':800}, False)
            await cel.evaluate("(async ()=>{ await loadEventosCustom(); participaEvento('adm-dsync'); saveData(); try{ syncToCloud(); }catch(e){} })()")
            okp = await espera(pc, "!!(state.eventos||{})['adm-dsync']", 20000)
            confere('a participação chega ao computador', okp)
            await cel.wait_for_timeout(1500)
            parts = [k for k in nuvem()['loja'] if k.startswith('desafiosTematicos/adm-dsync/participantes/')]
            confere('participação registrada na nuvem para o painel', len(parts) >= 1, parts)

            print('2. O administrador apaga o desafio')
            actx, adm = await abre(b, ADM, {'width':390,'height':844}, True)
            await adm.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; window.mtAdmin = ()=>true; apagarEventoAdmin('dsync', false)")
            await espera(adm, "!!document.getElementById('appconfirm-ok')", 8000)
            txt = await adm.evaluate("document.getElementById('modal-inner').textContent")
            confere('confirmação do painel mostra 1 participante em andamento', '1 participante' in txt and '1 em andamento' in txt, txt[:300])
            await adm.evaluate("document.getElementById('appconfirm-ok').click()"); await adm.wait_for_timeout(2500)
            loja = nuvem()['loja']
            confere('documento do desafio e participação em andamento saem da nuvem', 'desafiosTematicos/dsync' not in loja and not [k for k in loja if k.startswith('desafiosTematicos/adm-dsync/')], [k for k in loja if 'dsync' in k])

            print('3. Sincronização entre os aparelhos')
            await pc.reload(); await pc.wait_for_function("document.querySelector('.screen.active') && document.querySelector('.screen.active').id!=='scr-auth'", timeout=40000)
            okpc = await espera(pc, "!(state.eventos||{})['adm-dsync']", 15000)
            confere('computador: ao abrir, a inscrição do desafio apagado some', okpc, await pc.evaluate("Object.keys(state.eventos||{})"))
            okcel = await espera(cel, "!(state.eventos||{})['adm-dsync']", 25000)
            confere('celular (aberto o tempo todo, sem recarregar): a remoção chega pela sincronização', okcel, await cel.evaluate("Object.keys(state.eventos||{})"))
            await cel.evaluate("checkMonthly(); saveData()"); await cel.wait_for_timeout(4000)
            uid = await cel.evaluate("uidDados()")
            doc = nuvem()['loja'].get('usuarios/' + uid, {})
            confere('não volta: a nuvem fica sem a inscrição, mesmo depois de o celular salvar de novo', 'adm-dsync' not in (doc.get('estadoApp', {}).get('eventos') or {}), list((doc.get('estadoApp', {}).get('eventos') or {}).keys()))
            confere('computador continua sem ela depois do novo salvamento do celular', await espera(pc, "!(state.eventos||{})['adm-dsync']", 5000))
            hist = await cel.evaluate("(()=>{ openHistoricoEventos(); const t = document.getElementById('modal-inner').textContent; closeModal(); return t; })()")
            confere('Histórico do celular sem "Teste Beta"', 'Teste Beta' not in hist, hist[:200])

            print('4. Imagem do perfil entre aparelhos e depois de sair e entrar')
            await cel.evaluate("goTab('profile'); mtImagemPerfil(); _ipModo('avatar'); _ipAvatar('p05'); document.getElementById('ip-salvar').click()")
            okav = await espera(pc, "state.user.profile && state.user.profile.avatar==='p05' && state.user.profile.imgModo==='avatar'", 20000)
            confere('avatar escolhido no celular aparece no computador', okav, await pc.evaluate("state.user.profile"))
            await pc.evaluate("doLogout()"); await pc.wait_for_timeout(800); await pc.evaluate("localStorage.clear()")
            await pc.reload(); await pc.wait_for_function("document.querySelector('.screen.active') && document.querySelector('.screen.active').id!=='scr-auth'", timeout=40000); await pc.wait_for_timeout(1500)
            r = await pc.evaluate("goTab('profile'); ({ a: state.user.profile.avatar, m: state.user.profile.imgModo, svg: !!document.querySelector('#pf-avatar svg.mt-av') })")
            confere('computador: sair, limpar o aparelho e entrar → avatar continua', r == {'a':'p05','m':'avatar','svg':True}, r)
            await pc.evaluate("mtImagemPerfil(); _ipModo('foto')"); await pc.set_input_files('#photo-input', '/tmp/rc12-foto-c.png'); await pc.wait_for_timeout(600)
            await pc.evaluate("document.getElementById('ip-usar').click()")
            okf = await espera(cel, "state.user.profile && state.user.profile.imgModo==='foto' && /^data:image\\/jpeg/.test(state.user.profile.photo||'')", 20000)
            confere('foto própria escolhida no computador aparece no celular', okf)
            await cel.evaluate("mtImagemPerfil(); _ipModo('nenhuma'); document.getElementById('ip-salvar').click()")
            okn = await espera(pc, "state.user.profile.imgModo==='nenhuma' && !!state.user.profile.photo", 20000)
            confere('"Sem imagem" no celular chega ao computador, sem apagar a foto guardada', okn)
            await cel.evaluate("doLogout()"); await cel.wait_for_timeout(800); await cel.evaluate("localStorage.clear()")
            await cel.reload(); await cel.wait_for_function("document.querySelector('.screen.active') && document.querySelector('.screen.active').id!=='scr-auth'", timeout=40000); await cel.wait_for_timeout(1500)
            r = await cel.evaluate("goTab('profile'); ({ m: state.user.profile.imgModo, foto: !!state.user.profile.photo, txt: document.getElementById('pf-avatar').textContent.trim(), img: !!document.querySelector('#pf-avatar img,#pf-avatar svg') })")
            confere('celular: sair e entrar → continua "Sem imagem" (inicial)', r['m'] == 'nenhuma' and r['foto'] and len(r['txt']) == 1 and not r['img'], r)
            erros = cel.erros + pc.erros + adm.erros
            confere('sem erros de página', not erros, erros[:3])
            await b.close()
    finally:
        srv.terminate()
    print(f'\nRC 12 (dois aparelhos): {ok} ok, {len(falhas)} falha(s)')
    if falhas: sys.exit(1)
asyncio.run(main())
