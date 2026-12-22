#!/usr/bin/env python3
# RC 30.1 — sessão no MESMO aparelho: conta A sai, conta B entra, A volta, e "reinstalação" (aparelho apagado,
# só a nuvem fica). Confere que nada de A aparece para B nem vai para a nuvem de B, que A volta inteira e que
# a Comunidade de A não aparece para B. Navegador simulado + Firebase simulado (a "nuvem" sobrevive ao recarregar).
# NÃO é teste em Android nem no Firebase real.
# Uso: python3 testes/rc301-sessao.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8780/index.html')
ok = 0; falhas = []
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, '— ' + json.dumps(extra, ensure_ascii=False, default=str)[:500])
A = "{uid:'aluno1', displayName:'Aluno Teste', email:'aluno1@example.com', emailVerified:true}"
B = "{uid:'bia', displayName:'Bia', email:'bia@example.com', emailVerified:true}"
async def espera(pg, cond, ms=20000):
    for _ in range(ms // 250):
        try:
            if await pg.evaluate(cond): return True
        except Exception: pass
        await pg.wait_for_timeout(250)
    return False
RESUMO = """(()=>{ const L = (((state.modules||{}).lift||{}).history||[]).length, R = (((state.modules||{}).run||{}).history||[]).length;
  let xp = null; try{ _evoCache = null; xp = mtEvolucao().xp; }catch(e){}
  return { uid: (firebase.auth().currentUser||{}).uid || null, email: (state.user||{}).email || null, L, R, xp, trof:(state.trophies||[]).length,
    tela: (document.querySelector('.screen.active, .scr.active')||{}).id || null }; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block')
        await ctx.add_init_script("try{ const u = sessionStorage.getItem('__teste_usuario'); if(u) window.__MOCK_USER = JSON.parse(u); }catch(e){}")
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        print('[1] conta A com dados e perfil na Comunidade')
        await pg.goto(URL); await espera(pg, "typeof mtSemente === 'function' && !!(state && state.user)")
        await pg.evaluate("__mockSet('usuariosAutorizados/bia@example.com', { plano:'premium', active:true }); mtSemente({semanas:6}); 1")
        await pg.wait_for_timeout(1500)
        await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
        await pg.evaluate("socCarregar(true).then(()=>socCriarPerfil('ana_a','Ana',true)).then(()=>{ window.__ok = 1; }, e=>{ window.__ok = String(e && (e.code||e.message)); })")
        await espera(pg, "window.__ok !== undefined")
        await pg.evaluate("saveData(); syncToCloud(); 1"); await pg.wait_for_timeout(1500)
        RA = await pg.evaluate(RESUMO)
        nuvemA = await pg.evaluate("(()=>{ const d = __mockGet('usuarios/aluno1'); const e = d && d.estadoApp || {}; return { L:(((e.modules||{}).lift||{}).history||[]).length, R:(((e.modules||{}).run||{}).history||[]).length }; })()")
        conf('S1 A tem histórico, XP e perfil na Comunidade; a nuvem de A tem o mesmo histórico', RA['L'] > 0 and RA['xp'] and nuvemA['L'] == RA['L'] and nuvemA['R'] == RA['R'], (RA, nuvemA))

        print('[2] A sai; B entra no mesmo aparelho')
        await pg.evaluate(f"sessionStorage.setItem('__teste_usuario', JSON.stringify({B})); doLogout(); 1")
        await pg.wait_for_load_state('load'); await espera(pg, "!!firebase.auth().currentUser && firebase.auth().currentUser.uid === 'bia' && typeof uidDados === 'function' && uidDados() === 'bia'")
        await pg.wait_for_timeout(4000)
        RB = await pg.evaluate(RESUMO)
        conf('S2 B não vê o histórico, o XP nem as conquistas de A', RB['uid'] == 'bia' and RB['L'] == 0 and RB['R'] == 0 and (RB['xp'] or 0) < (RA['xp'] or 0) and RB['email'] in (None, 'bia@example.com'), RB)
        await pg.wait_for_timeout(2000)
        nuvemB = await pg.evaluate("(()=>{ const d = __mockGet('usuarios/bia'); if(!d) return null; const e = d.estadoApp || {}; return { L:(((e.modules||{}).lift||{}).history||[]).length, R:(((e.modules||{}).run||{}).history||[]).length, email:d.email }; })()")
        conf('S3 nada de A foi gravado na nuvem de B', nuvemB is None or (nuvemB['L'] == 0 and nuvemB['R'] == 0 and nuvemB['email'] == 'bia@example.com'), nuvemB)
        r = await pg.evaluate("socCarregar(true).then(p=>p ? p.usuario : null)")
        conf('S4 a Comunidade de A não aparece para B (B não tem perfil)', r is None, r)
        cache = await pg.evaluate("Object.keys(localStorage).filter(k=>/aluno1/.test(k))")
        conf('S5 a cópia local de A continua guardada separada (chave da conta A), sem ser usada por B', len(cache) >= 1, cache)

        print('[3] B sai; A volta')
        await pg.evaluate(f"sessionStorage.setItem('__teste_usuario', JSON.stringify({A})); doLogout(); 1")
        await pg.wait_for_load_state('load'); await espera(pg, "!!firebase.auth().currentUser && firebase.auth().currentUser.uid === 'aluno1' && (((state.modules||{}).lift||{}).history||[]).length > 0")
        await pg.wait_for_timeout(2500)
        RA2 = await pg.evaluate(RESUMO)
        conf('S6 A volta com o mesmo histórico, XP e conquistas', RA2['L'] == RA['L'] and RA2['R'] == RA['R'] and RA2['xp'] == RA['xp'] and RA2['trof'] == RA['trof'], (RA, RA2))
        r = await pg.evaluate("socCarregar(true).then(p=>p ? p.usuario : null)")
        conf('S7 a Comunidade de A continua (perfil @ana_a)', r == 'ana_a', r)

        print('[4] "reinstalação": o aparelho perde tudo, só a nuvem fica')
        await pg.evaluate("Object.keys(localStorage).filter(k=>!/^__mock/.test(k)).forEach(k=>localStorage.removeItem(k)); 1")
        await pg.reload(); await espera(pg, "!!firebase.auth().currentUser && (((state.modules||{}).lift||{}).history||[]).length > 0")
        await pg.wait_for_timeout(2500)
        RA3 = await pg.evaluate(RESUMO)
        conf('S8 depois de apagar o aparelho, A volta inteira pela nuvem (histórico, XP, conquistas)', RA3['L'] == RA['L'] and RA3['R'] == RA['R'] and RA3['xp'] == RA['xp'] and RA3['trof'] == RA['trof'], (RA, RA3))
        r = await pg.evaluate("socCarregar(true).then(p=>p ? p.usuario : null)")
        conf('S9 a Comunidade de A continua depois da reinstalação', r == 'ana_a', r)
        conf('S10 sem erros de página', not err, err)
        await b.close()
    print(f'\nRC 30.1 sessão: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
