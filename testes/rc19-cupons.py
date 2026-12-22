#!/usr/bin/env python3
# 2027 RC 19 — Cupons promocionais. Uso: python3 testes/rc19-cupons.py [URL]
# Roda no Firebase SIMULADO com o espelho das regras (testes/rc18-kit/regras-cupons-mock.js). Confere o fluxo do
# administrador e do aluno, a segurança (tentativas de manipulação pelo console, duplicidade, concorrência, datas,
# cancelado, limite, e-mail não verificado, outra conta, leitura por quem não é administrador) e que os cupons
# individuais da Beta 48 continuam funcionando. NÃO substitui o teste das regras no emulador do Firebase.
import asyncio, sys, os, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
KIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc18-kit')
REGRAS = open(os.path.join(KIT, 'regras-cupons-mock.js'), encoding='utf-8').read()
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])
DIA = 86400000
USER = "window.__MOCK_USER = {uid:'%s', displayName:'%s', email:'%s', emailVerified:%s};"

async def abre(ctx, uid, email, verificado=True, nome='Pessoa'):
    pg = await ctx.new_page(); err = []
    pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.add_init_script(USER % (uid, nome, email, 'true' if verificado else 'false'))
    await pg.add_init_script(REGRAS)
    await pg.goto(URL); await pg.wait_for_timeout(2600)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; document.querySelectorAll('#mt-abertura,#mt-saz-ov').forEach(e=>e.remove()); 1")
    return pg, err

async def resgata(pg, cod):
    await pg.evaluate("openCupom(true); 1"); await pg.wait_for_timeout(150)
    await setv(pg, '#cupom-cod', cod); await pg.evaluate("cupomResgatar(); 1"); await pg.wait_for_timeout(700)
    return await pg.evaluate("(document.getElementById('cupom-msg')||{}).textContent || (document.querySelector('#modal-inner h3')||{}).textContent || ''")

FS = "(k=>{ const v = window.__mockFS[k]; return v === undefined ? null : JSON.parse(JSON.stringify(v)); })"
async def setv(pg, sel, v): await pg.evaluate("([s,v])=>{ const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input')); }", [sel, v])
async def fs(pg, k): return await pg.evaluate(FS, k)
async def grava(pg, ops):   # tentativa "pelo console": gravação direta no Firestore (passa pelas regras)
    return await pg.evaluate("""(ops)=>{ try{ ops.forEach(o=>{ if(o.d) Object.keys(o.d).forEach(k=>{ if(o.d[k] === '__TS__') o.d[k] = firebase.firestore.FieldValue.serverTimestamp(); if(o.d[k] === '__INC__') o.d[k] = firebase.firestore.FieldValue.increment(1); }); });
        window.__mockAplicaAtomico(ops); return 'aceito'; }catch(e){ return e.code || e.message; } }""", ops)
async def le(pg, tipo, path):
    return await pg.evaluate("""async ([t,p])=>{ try{ if(t==='list') await db.collection(p).get(); else await db.doc(p).get(); return 'aceito'; }catch(e){ return e.code || e.message; } }""", [tipo, path])

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        # ---------------- administrador ----------------
        print('1. Administrador: criar, validar, listar')
        boot = await ctx.new_page(); await boot.goto(URL); await boot.wait_for_timeout(800)
        await boot.evaluate("""()=>{ localStorage.clear(); const F = {}; F['admins/adm1@example.com'] = { ativo:true };
          F['cupons/ABCD2345'] = { campanha:'antiga', dias:10, validoAte:null, usadoPor:null, usadoEm:null, criadoEm:{seconds:1700000000,nanoseconds:0,__ts:1} };
          F['cupons/K7M2QX4P'] = { campanha:'antiga', dias:10, validoAte:null, usadoPor:null, usadoEm:null, criadoEm:{seconds:1700000000,nanoseconds:0,__ts:1} };
          localStorage.setItem('__mockFS', JSON.stringify(F)); }""")
        await boot.close()
        adm, errA = await abre(ctx, 'adm1', 'adm1@example.com', nome='Admin')
        confere('conta com admins/{email} ativo é administrador', await adm.evaluate("mtAdmin()"))
        await adm.evaluate("goAdmin(); 1"); await adm.wait_for_timeout(500)
        confere('Painel mostra "Cupons promocionais" ao lado dos cupons antigos', await adm.evaluate("!!document.getElementById('adm-cupomp-row') && !!document.getElementById('adm-cupom-row')"))
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(500)
        async def cria(cod, dias='30', lim='', ini=None, fim=None, sem=True):
            await setv(adm, '#cp-cod', cod); await setv(adm, '#cp-dias', dias); await setv(adm, '#cp-lim', lim)
            if ini: await setv(adm, '#cp-ini', ini)
            if sem: await adm.check('#cp-sem-fim')
            else:
                await adm.evaluate("document.getElementById('cp-sem-fim').checked=false; document.getElementById('cp-fim').disabled=false; 1")
                if fim: await setv(adm, '#cp-fim', fim)
            await adm.evaluate("cupomPromoCriar(); 1"); await adm.wait_for_timeout(600)
            return await adm.evaluate("(document.getElementById('cp-msg')||{}).textContent || ''")
        m = await cria('NATAL2026', '30', '2')
        c = await fs(adm, 'cuponsPromo/NATAL2026')
        confere('cria NATAL2026 (30 dias, até 2 pessoas, sem encerramento) com contador 0 e status ativo',
                c and c['dias'] == 30 and c['limite'] == 2 and c['usos'] == 0 and c['status'] == 'ativo' and c['fim'] is None and c['codigo'] == 'NATAL2026', [m, c])
        for cod, d, l, esperado in (('N@', '30', '', '3 a 20'), ('X', '30', '', '3 a 20'), ('BOM2027', '0', '', '1 a 365'), ('BOM2027', '30', '0', '100.000'), ('NATAL2026', '30', '', 'Já existe')):
            await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
            m = await cria(cod, d, l)
            confere(f'recusa criar "{cod}" dias={d} limite={l or "—"}: "{m[:60]}"', esperado in m, m)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        m = await cria('ABCD2345')
        confere('não deixa criar código igual a um cupom individual antigo', 'cupom individual' in m and not await fs(adm, 'cuponsPromo/ABCD2345'), m)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        m = await cria('VERAO27', '7', '', '2027-03-01', '2027-02-01', sem=False)
        confere('recusa encerramento antes do início', 'depois do início' in m, m)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        m = await cria('PROMOCAO50', '15', '', None, '2027-01-31', sem=False)
        c = await fs(adm, 'cuponsPromo/PROMOCAO50')
        confere('cria PROMOCAO50 com encerramento 31/01/2027 23:59 (data local)', c and c['fim'] == await adm.evaluate("new Date('2027-01-31T23:59:59.999').getTime()") and c['limite'] is None, [m, c])
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(500)
        t = await adm.evaluate("[...document.querySelectorAll('#cp-lista .cp-item')].map(e=>e.innerText.replace(/\\s+/g,' '))")
        n = next((x for x in t if 'NATAL2026' in x), '')
        confere('lista mostra código, status, validade, utilizações, restantes e data de criação',
                'Ativo' in n and 'sem encerramento' in n and '0 de 2' in n and 'restam 2' in n and 'criado em' in n, t)
        confere('PROMOCAO50 sem limite mostra "sem limite de pessoas"', any('PROMOCAO50' in x and 'sem limite de pessoas' in x for x in t), t)
        # cupons com datas para os testes do aluno (gravados direto na "nuvem", como se criados antes)
        agora = await adm.evaluate("Date.now()")
        await adm.evaluate("""(a)=>{ const D = 86400000, base = { dias:10, limite:null, usos:0, status:'ativo', criadoEm:firebase.firestore.Timestamp.now() };
          const put = (k, o)=>{ window.__mockFS['cuponsPromo/' + k] = JSON.parse(JSON.stringify(Object.assign({ codigo:k }, base, o))); };
          put('VENCIDO1', { inicio:a - 20*D, fim:a - D }); put('FUTURO1', { inicio:a + 5*D, fim:null }); put('CANCEL1', { inicio:a - D, fim:null, status:'cancelado' });
          put('UMSO1', { inicio:a - D, fim:null, limite:1 }); put('DUPLO1', { inicio:a - D, fim:null }); put('LIVRE1', { inicio:a - D, fim:null, dias:5 }); put('LIVRE2', { inicio:a - D, fim:null, dias:7 }); }""", agora)
        await adm.close()

        # ---------------- aluno ----------------
        print('2. Aluno: usar o cupom (servidor confere)')
        al, errS = await abre(ctx, 'al1', 'cp1@example.com', nome='Aluno Um')
        confere('aluno comum não é administrador e não abre o gerenciador', not await al.evaluate("mtAdmin()") and await al.evaluate("openCuponsPromo(); !document.querySelector('#modal-back.on')"))
        await al.evaluate("openCupom(true); 1"); await al.wait_for_timeout(200)
        r = await al.evaluate("({ max: document.getElementById('cupom-cod').maxLength, ph: document.getElementById('cupom-cod').placeholder, dis: document.getElementById('cupom-ok').disabled })")
        confere('tela "Tenho um cupom" aceita códigos de até 20 caracteres', r['max'] >= 20 and not r['dis'] and 'NATAL' in r['ph'], r)
        antes = await al.evaluate("Date.now()"); conta0 = await fs(al, 'usuariosAutorizados/cp1@example.com')
        base0 = max(antes, (conta0 or {}).get('premiumAte') or 0) if (conta0 or {}).get('plano') == 'premium' else antes
        m = await resgata(al, 'natal-2026')
        conta = await fs(al, 'usuariosAutorizados/cp1@example.com'); uso = await fs(al, 'cuponsPromo/NATAL2026/usos/cp1@example.com'); c = await fs(al, 'cuponsPromo/NATAL2026')
        confere('usa NATAL2026 (digitado "natal-2026") → +30 dias somados ao prazo que a conta já tinha', 'Cupom aplicado' in m and conta and conta['plano'] == 'premium' and abs(conta['premiumAte'] - (base0 + 30*DIA)) < 120000, [m, conta, conta0])
        confere('registro do uso: e-mail, uid, dias, prazo e data', uso and uso['email'] == 'cp1@example.com' and uso['uid'] == 'al1' and uso['dias'] == 30 and uso['premiumAte'] == conta['premiumAte'] and uso.get('em'), uso)
        confere('contador do cupom 0 → 1', c['usos'] == 1, c)
        confere('não mexe nos campos dos cupons antigos (cupom / cupomEm): o intervalo de 30 dias deles não muda', 'cupom' not in conta and 'cupomEm' not in conta, conta)
        confere('app vê o Premium na hora', await al.evaluate("planoAtual().premium === true"))
        m = await resgata(al, 'NATAL2026'); c2 = await fs(al, 'cuponsPromo/NATAL2026')
        confere('mesmo e-mail de novo: "Você já usou este cupom." e contador não muda', 'já usou' in m and c2['usos'] == 1, [m, c2])
        prazo1 = conta['premiumAte']
        m = await resgata(al, 'LIVRE1'); conta2 = await fs(al, 'usuariosAutorizados/cp1@example.com')
        confere('outro código promocional soma ao prazo que a pessoa já tem (+5 dias)', 'Cupom aplicado' in m and abs(conta2['premiumAte'] - (prazo1 + 5*DIA)) < 2000, [m, conta2, prazo1])
        for cod, esperado in (('VENCIDO1', 'encerrou'), ('FUTURO1', 'ainda não começou'), ('CANCEL1', 'não está disponível'), ('NAOEXISTE9', 'não encontrado')):
            m = await resgata(al, cod)
            confere(f'{cod}: "{m[:55]}"', esperado in m, m)
        m = await resgata(al, 'UMSO1'); confere('UMSO1 (limite 1): primeira pessoa consegue', 'Cupom aplicado' in m, m)

        print('3. Segurança: tentativas de manipulação pelo console (as regras recusam)')
        ag = await al.evaluate("Date.now()")
        tent = {
          'dar mais dias do que o cupom (365 dias) usando um cupom válido': [
            {'tipo':'update','path':'cuponsPromo/LIVRE2','d':{'usos':1}},
            {'tipo':'set','path':'cuponsPromo/LIVRE2/usos/cp1@example.com','d':{'email':'cp1@example.com','uid':'al1','codigo':'LIVRE2','dias':7,'premiumAte':conta2['premiumAte'] + 365*DIA,'em':'__TS__'}},
            {'tipo':'update','path':'usuariosAutorizados/cp1@example.com','d':{'plano':'premium','premiumAte':conta2['premiumAte'] + 365*DIA,'cupomPromo':'LIVRE2','cupomPromoEm':'__TS__'}}],
          'usar de novo o mesmo cupom apagando o registro antes': [{'tipo':'delete','path':'cuponsPromo/NATAL2026/usos/cp1@example.com'}],
          'alterar o próprio registro de uso': [{'tipo':'update','path':'cuponsPromo/NATAL2026/usos/cp1@example.com','d':{'dias':300}}],
          'só aumentar o contador (sem registro)': [{'tipo':'update','path':'cuponsPromo/PROMOCAO50','d':{'usos':'__INC__'}}],
          'Premium sem usar cupom (só a conta)': [{'tipo':'update','path':'usuariosAutorizados/cp1@example.com','d':{'premiumAte':ag + 999*DIA,'cupomPromo':'NATAL2026','cupomPromoEm':'__TS__'}}],
          'usar o cupom para OUTRA conta': [
            {'tipo':'update','path':'cuponsPromo/LIVRE2','d':{'usos':1}},
            {'tipo':'set','path':'cuponsPromo/LIVRE2/usos/outra@example.com','d':{'email':'outra@example.com','uid':'al1','codigo':'LIVRE2','dias':7,'premiumAte':ag + 7*DIA,'em':'__TS__'}},
            {'tipo':'set','path':'usuariosAutorizados/outra@example.com','d':{'plano':'premium','premiumAte':ag + 7*DIA,'cupomPromo':'LIVRE2','cupomPromoEm':'__TS__'}}],
          'aluno criar um cupom': [{'tipo':'set','path':'cuponsPromo/MEU100','d':{'codigo':'MEU100','dias':365,'limite':None,'usos':0,'inicio':0,'fim':None,'status':'ativo','criadoEm':'__TS__'}}],
          'aluno reativar cupom cancelado': [{'tipo':'update','path':'cuponsPromo/CANCEL1','d':{'status':'ativo'}}],
          'aluno zerar o contador': [{'tipo':'update','path':'cuponsPromo/NATAL2026','d':{'usos':0}}],
          'aluno apagar um cupom': [{'tipo':'delete','path':'cuponsPromo/LIVRE2'}],
          'usar cupom vencido gravando direto': [
            {'tipo':'update','path':'cuponsPromo/VENCIDO1','d':{'usos':1}},
            {'tipo':'set','path':'cuponsPromo/VENCIDO1/usos/cp1@example.com','d':{'email':'cp1@example.com','uid':'al1','codigo':'VENCIDO1','dias':10,'premiumAte':conta2['premiumAte'] + 10*DIA,'em':'__TS__'}},
            {'tipo':'update','path':'usuariosAutorizados/cp1@example.com','d':{'plano':'premium','premiumAte':conta2['premiumAte'] + 10*DIA,'cupomPromo':'VENCIDO1','cupomPromoEm':'__TS__'}}],
          'passar do limite gravando direto (UMSO1 já tem 1 de 1)': [
            {'tipo':'update','path':'cuponsPromo/UMSO1','d':{'usos':2}},
            {'tipo':'set','path':'cuponsPromo/UMSO1/usos/z@example.com','d':{'email':'z@example.com','uid':'al1','codigo':'UMSO1','dias':10,'premiumAte':ag + 10*DIA,'em':'__TS__'}}],
        }
        antesFS = await al.evaluate(r"JSON.stringify(Object.keys(window.__mockFS).filter(k=>/^(cuponsPromo|usuariosAutorizados|cupons)\//.test(k)).sort().map(k=>[k, window.__mockFS[k]]))")
        for nome, ops in tent.items():
            r = await grava(al, ops)
            confere(f'recusado: {nome}', r == 'permission-denied', r)
        confere('nada mudou na "nuvem" depois das tentativas recusadas', antesFS == await al.evaluate(r"JSON.stringify(Object.keys(window.__mockFS).filter(k=>/^(cuponsPromo|usuariosAutorizados|cupons)\//.test(k)).sort().map(k=>[k, window.__mockFS[k]]))"))
        for tipo, path, nome in (('list','cuponsPromo','listar todos os cupons'), ('list','cuponsPromo/NATAL2026/usos','ver a lista de e-mails que usaram'), ('get','cuponsPromo/NATAL2026/usos/outra@example.com','ler o registro de outra pessoa')):
            confere(f'aluno não consegue {nome}', await le(al, tipo, path) == 'permission-denied')
        confere('aluno consegue ler o PRÓPRIO registro e um cupom pelo código', await le(al, 'get', 'cuponsPromo/NATAL2026/usos/cp1@example.com') == 'aceito' and await le(al, 'get', 'cuponsPromo/NATAL2026') == 'aceito')
        # gravação "certa" feita à mão segue aceita (prova que o espelho não recusa tudo)
        r = await grava(al, [
            {'tipo':'update','path':'cuponsPromo/LIVRE2','d':{'usos':1}},
            {'tipo':'set','path':'cuponsPromo/LIVRE2/usos/cp1@example.com','d':{'email':'cp1@example.com','uid':'al1','codigo':'LIVRE2','dias':7,'premiumAte':conta2['premiumAte'] + 7*DIA,'em':'__TS__'}},
            {'tipo':'update','path':'usuariosAutorizados/cp1@example.com','d':{'plano':'premium','premiumAte':conta2['premiumAte'] + 7*DIA,'cupomPromo':'LIVRE2','cupomPromoEm':'__TS__'}}])
        confere('a gravação correta (mesmos dias do cupom, próprio e-mail) é aceita', r == 'aceito', r)

        print('4. Concorrência e toque duplo')
        r = await al.evaluate("""async ()=>{ openCupom(true); document.getElementById('cupom-cod').value = 'DUPLO1';
          const a = cupomResgatar(), b = cupomResgatar(); await Promise.all([a, b]); await new Promise(r=>setTimeout(r, 400));
          return window.__mockFS['cuponsPromo/DUPLO1'].usos; }""")
        confere('dois toques seguidos em "Usar cupom": um uso só', r == 1, r)
        await al.evaluate("""(a)=>{ window.__mockFS['cuponsPromo/DUPLO2'] = { codigo:'DUPLO2', dias:3, limite:null, usos:0, inicio:a - 86400000, fim:null, status:'ativo', criadoEm:{seconds:1,nanoseconds:0,__ts:1} }; }""", ag)
        r = await al.evaluate("""async ()=>{ window.__mockRetentativas = 0; openCupom(true); document.getElementById('cupom-cod').value = 'DUPLO2';
          // dois aparelhos da mesma conta ao mesmo tempo (sem a trava do botão)
          const p1 = cupomPromoResgatar('DUPLO2'); window.__cpUsando = false; const p2 = cupomPromoResgatar('DUPLO2');
          await Promise.all([p1, p2]); await new Promise(r=>setTimeout(r, 300));
          return { usos: window.__mockFS['cuponsPromo/DUPLO2'].usos, ret: window.__mockRetentativas }; }""")
        confere('mesma conta em dois aparelhos ao mesmo tempo: a transação refaz e só um uso vale', r['usos'] == 1 and r['ret'] >= 1, r)
        # gravação "atrasada" de outra pessoa (leu o contador antes do último uso): servidor recusa
        await al.evaluate("""(a)=>{ window.__mockFS['cuponsPromo/CORRIDA1'] = { codigo:'CORRIDA1', dias:3, limite:1, usos:1, inicio:a - 86400000, fim:null, status:'ativo', criadoEm:{seconds:1,nanoseconds:0,__ts:1} };
          window.__MOCK_USER = { uid:'b2', email:'b2@example.com', emailVerified:true }; }""", ag)
        r = await grava(al, [
            {'tipo':'update','path':'cuponsPromo/CORRIDA1','d':{'usos':1}},
            {'tipo':'set','path':'cuponsPromo/CORRIDA1/usos/b2@example.com','d':{'email':'b2@example.com','uid':'b2','codigo':'CORRIDA1','dias':3,'premiumAte':ag + 3*DIA,'em':'__TS__'}},
            {'tipo':'set','path':'usuariosAutorizados/b2@example.com','d':{'plano':'premium','premiumAte':ag + 3*DIA,'cupomPromo':'CORRIDA1','cupomPromoEm':'__TS__'}}])
        confere('limite 1 já atingido: gravação concorrente com contador velho é recusada', r == 'permission-denied', r)
        await al.evaluate("window.__MOCK_USER = { uid:'al1', email:'cp1@example.com', emailVerified:true, displayName:'Aluno Um' }; 1")
        confere('sem erro de página no aluno', not errS, errS)
        await al.close()

        print('5. Quem não pode usar')
        nv, _ = await abre(ctx, 'nv1', 'nv1@example.com', verificado=False)
        m = await resgata(nv, 'PROMOCAO50'); confere('e-mail não verificado: pede para confirmar', 'Confirme seu e-mail' in m, m)
        r = await grava(nv, [
            {'tipo':'update','path':'cuponsPromo/PROMOCAO50','d':{'usos':1}},
            {'tipo':'set','path':'cuponsPromo/PROMOCAO50/usos/nv1@example.com','d':{'email':'nv1@example.com','uid':'nv1','codigo':'PROMOCAO50','dias':15,'premiumAte':ag + 15*DIA,'em':'__TS__'}},
            {'tipo':'set','path':'usuariosAutorizados/nv1@example.com','d':{'plano':'premium','premiumAte':ag + 15*DIA,'cupomPromo':'PROMOCAO50','cupomPromoEm':'__TS__'}}])
        confere('e-mail não verificado gravando direto: recusado pelo servidor', r == 'permission-denied', r)
        await nv.close()
        tr, _ = await abre(ctx, 'tr1', 'joao@aluno.metatreino.app')
        m = await resgata(tr, 'PROMOCAO50'); confere('conta criada pelo treinador: não usa cupom', 'treinador' in m, m)
        await tr.close()
        await ctx.pages[0].evaluate("1") if ctx.pages else None
        vt, _ = await abre(ctx, 'vt1', 'vt1@example.com')
        await vt.evaluate("window.__mockFS['usuariosAutorizados/vt1@example.com'] = { plano:'premium', premiumAte:null }; myAccess = { plano:'premium', premiumAte:null }; 1")
        m = await resgata(vt, 'PROMOCAO50'); confere('Premium sem prazo: não precisa de cupom', 'sem prazo' in m, m)
        await vt.close()

        fr, errF = await abre(ctx, 'fr1', 'fr1@example.com')
        await fr.evaluate("(a)=>{ window.__mockFS['usuariosAutorizados/fr1@example.com'] = { plano:'premium', premiumAte: a - 5*86400000 }; myAccess = window.__mockFS['usuariosAutorizados/fr1@example.com']; }", ag)
        t0 = await fr.evaluate("Date.now()")
        m = await resgata(fr, 'PROMOCAO50'); acc = await fs(fr, 'usuariosAutorizados/fr1@example.com')
        confere('conta com Premium vencido: prazo conta a partir de agora (+15 dias)', 'Cupom aplicado' in m and abs(acc['premiumAte'] - (t0 + 15*DIA)) < 120000, [m, acc])
        confere('sem erro de página (conta vencida)', not errF, errF)
        await fr.close()
        print('6. Cupons individuais antigos (Beta 48) continuam')
        lg, errL = await abre(ctx, 'lg1', 'lg1@example.com')
        await lg.evaluate("window.__mockFS['usuariosAutorizados/lg1@example.com'] = { plano:'premium', premiumAte: Date.now() + 3*86400000 }; myAccess = window.__mockFS['usuariosAutorizados/lg1@example.com']; 1")
        p0 = await lg.evaluate("myAccess.premiumAte")
        m = await resgata(lg, 'K7M2-QX4P'); acc = await fs(lg, 'usuariosAutorizados/lg1@example.com'); cc = await fs(lg, 'cupons/K7M2QX4P')
        confere('código de 8 caracteres sem cupom promocional segue o fluxo antigo: +10 dias, cupom marcado como usado',
                'Cupom aplicado' in m and abs(acc['premiumAte'] - (p0 + 10*DIA)) < 2000 and cc['usadoPor'] == 'lg1' and acc.get('cupom') == 'K7M2QX4P', [m, acc, cc])
        confere('sem erro de página no fluxo antigo', not errL, errL)
        await lg.close()

        print('7. Administrador: ver quem usou, cancelar, reativar, editar, excluir')
        adm, errA2 = await abre(ctx, 'adm1', 'adm1@example.com', nome='Admin')
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(500)
        t = await adm.evaluate("[...document.querySelectorAll('#cp-lista .cp-item')].map(e=>e.innerText.replace(/\\s+/g,' '))")
        n = next((x for x in t if x.startswith('NATAL2026')), '')
        confere('NATAL2026 agora mostra 1 de 2 · restam 1', '1 de 2' in n and 'restam 1' in n, n)
        confere('VENCIDO1 aparece como "Encerrado", FUTURO1 como "Agendado", UMSO1 como "Esgotado"',
                any(x.startswith('VENCIDO1') and 'Encerrado' in x for x in t) and any(x.startswith('FUTURO1') and 'Agendado' in x for x in t) and any(x.startswith('UMSO1') and 'Esgotado' in x for x in t), t)
        i = await adm.evaluate("window.__cpLista.findIndex(c=>c.id==='NATAL2026')")
        await adm.evaluate(f"cupomPromoUsos({i}); 1"); await adm.wait_for_timeout(500)
        u = await adm.evaluate("document.getElementById('modal-inner').innerText")
        confere('abrir o cupom mostra os e-mails que usaram e a data', 'cp1@example.com' in u and 'usou em' in u, u)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        i = await adm.evaluate("window.__cpLista.findIndex(c=>c.id==='NATAL2026')")
        await adm.evaluate(f"cupomPromoStatus({i}, 'cancelado'); 1"); await adm.wait_for_timeout(200)
        await adm.evaluate("document.getElementById('appconfirm-ok').click(); 1"); await adm.wait_for_timeout(600)
        c = await fs(adm, 'cuponsPromo/NATAL2026')
        confere('cancelar: status cancelado, contador e registros preservados', c['status'] == 'cancelado' and c['usos'] == 1 and await fs(adm, 'cuponsPromo/NATAL2026/usos/cp1@example.com'), c)
        acc = await fs(adm, 'usuariosAutorizados/cp1@example.com')
        confere('cancelar não tira o Premium de quem já usou', acc['plano'] == 'premium' and acc['premiumAte'] > ag, acc)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        i = await adm.evaluate("window.__cpLista.findIndex(c=>c.id==='NATAL2026')")
        await adm.evaluate(f"cupomPromoStatus({i}, 'ativo'); 1"); await adm.wait_for_timeout(600)
        confere('reativar volta para ativo', (await fs(adm, 'cuponsPromo/NATAL2026'))['status'] == 'ativo')
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        i = await adm.evaluate("window.__cpLista.findIndex(c=>c.id==='NATAL2026')")
        await adm.evaluate(f"cupomPromoEditar({i}); 1"); await adm.wait_for_timeout(200)
        await setv(adm, '#cpe-lim', '0'); await adm.evaluate(f"cupomPromoSalvarEdicao({i}); 1"); await adm.wait_for_timeout(500)
        m = await adm.evaluate("document.getElementById('cpe-msg').textContent")
        confere('limite abaixo de quem já usou é recusado', 'Limite' in m or 'abaixo' in m, m)
        r = await grava(adm, [{'tipo':'update','path':'cuponsPromo/NATAL2026','d':{'limite':0}}])
        confere('…e o servidor também recusa limite menor que o contador', r == 'permission-denied', r)
        await adm.uncheck('#cpe-sem-fim'); await setv(adm, '#cpe-fim', '2026-12-31'); await setv(adm, '#cpe-lim', '50')
        await adm.evaluate(f"cupomPromoSalvarEdicao({i}); 1"); await adm.wait_for_timeout(600)
        c = await fs(adm, 'cuponsPromo/NATAL2026')
        confere('editar encerramento (31/12) e limite (50)', c['limite'] == 50 and c['fim'] == await adm.evaluate("new Date('2026-12-31T23:59:59.999').getTime()") and c['usos'] == 1 and c['dias'] == 30, c)
        r = await grava(adm, [{'tipo':'update','path':'cuponsPromo/NATAL2026','d':{'dias':365}}])
        confere('nem o administrador muda os dias de um cupom já criado (não altera benefícios)', r == 'permission-denied', r)
        r = await grava(adm, [{'tipo':'update','path':'cuponsPromo/NATAL2026','d':{'usos':0}}])
        confere('nem o administrador mexe no contador', r == 'permission-denied', r)
        # excluir com usos → arquiva
        i = await adm.evaluate("openCuponsPromo().then(()=>window.__cpLista.findIndex(c=>c.id==='NATAL2026'))")
        await adm.evaluate(f"cupomPromoExcluir({i}); 1"); await adm.wait_for_timeout(200)
        txt = await adm.evaluate("document.getElementById('modal-inner').innerText")
        confere('excluir pede confirmação e explica que fica arquivado', 'arquivado' in txt, txt)
        await adm.evaluate("document.getElementById('appconfirm-ok').click(); 1"); await adm.wait_for_timeout(700)
        c = await fs(adm, 'cuponsPromo/NATAL2026')
        confere('cupom usado é arquivado (exclusão lógica), com contador e registros', c and c['status'] == 'arquivado' and c['usos'] == 1 and await fs(adm, 'cuponsPromo/NATAL2026/usos/cp1@example.com'), c)
        acc = await fs(adm, 'usuariosAutorizados/cp1@example.com')
        confere('excluir não tira o Premium de quem já usou', acc['plano'] == 'premium' and acc['premiumAte'] > ag, acc)
        confere('arquivado sai da lista principal e fica em "Excluídos com histórico"', await adm.evaluate("!document.querySelector('#cp-lista [data-cod=NATAL2026]') && !!document.querySelector('.cp-arq [data-cod=NATAL2026]')"))
        r = await grava(adm, [{'tipo':'update','path':'cuponsPromo/NATAL2026','d':{'status':'ativo'}}])
        confere('arquivado não volta a valer (servidor recusa)', r == 'permission-denied', r)
        r = await grava(adm, [{'tipo':'delete','path':'cuponsPromo/NATAL2026'}])
        confere('cupom com usos não pode ser apagado de verdade (servidor recusa)', r == 'permission-denied', r)
        r = await grava(adm, [{'tipo':'delete','path':'cuponsPromo/NATAL2026/usos/cp1@example.com'}])
        confere('registro de uso não pode ser apagado nem pelo administrador', r == 'permission-denied', r)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        m = await cria('NATAL2026')
        confere('código de cupom arquivado não pode ser recriado (o histórico fica com ele)', 'excluído' in m, m)
        await adm.evaluate("openCuponsPromo(); 1"); await adm.wait_for_timeout(400)
        i = await adm.evaluate("window.__cpLista.findIndex(c=>c.id==='FUTURO1')")
        await adm.evaluate(f"cupomPromoExcluir({i}); 1"); await adm.wait_for_timeout(200)
        await adm.evaluate("document.getElementById('appconfirm-ok').click(); 1"); await adm.wait_for_timeout(700)
        confere('cupom sem nenhum uso é apagado', await fs(adm, 'cuponsPromo/FUTURO1') is None)
        await adm.evaluate("openCupons(); 1"); await adm.wait_for_timeout(600)
        confere('tela antiga "Cupons de Premium" continua abrindo', 'Campanhas' in await adm.evaluate("document.getElementById('modal-inner').textContent"))
        confere('sem erro de página no administrador', not errA and not errA2, errA + errA2)
        await b.close()
    print(f'\nRC19 cupons: {ok} ok, {fal} falhas'); sys.exit(1 if fal else 0)
asyncio.run(main())
