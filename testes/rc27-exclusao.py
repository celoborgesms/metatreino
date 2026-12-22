#!/usr/bin/env python3
# 2027 RC 27 (complemento) — exclusão de conta de verdade + pesquisa de saída + despedida.
# Conta de teste dedicada (ex1…ex6, e-mail exN@example.com). Cada cenário confere a NUVEM simulada (__mockFS),
# a ordem das operações (__mockLog), o aparelho (localStorage) e a tela — nada de só olhar a navegação.
# Uso: python3 testes/rc27-exclusao.py [URL]
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/index.html'
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:900].replace('\n', ' ⏎ '))
def USER(uid, email=None, extra=''):
    return "window.__MOCK_USER = {uid:'%s', displayName:'Aluno Teste', email:'%s', emailVerified:true};%s" % (uid, email or uid + '@example.com', extra)
def novo_ctx(b): return b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')

# monta uma conta "cheia": plano, histórico, metas, conquistas, tema, arquivo anual, backups, desafio, 2º login
MONTA = r"""async (o)=>{
  mtSemente({semanas:6});
  await new Promise(r=>setTimeout(r, 1200));
  try{ closeAwards(); }catch(e){} try{ closeModal(); }catch(e){}
  state.metasDesempenho = [{ id:'m1', tipo:'forca', ex:'Supino reto', alvo:80, criadaEm:Date.now() }];
  state.trophies = (state.trophies || []).concat(['primeiro_treino']);
  try{ setTheme('coral'); }catch(e){}
  state.eventos = Object.assign({}, state.eventos, { 'ev-teste': { entrouEm:Date.now() } });
  saveData(); syncToCloud();
  await new Promise(r=>setTimeout(r, 1200));
  const u = o.uid, em = o.email;
  await db.collection('usuarios').doc(u).collection('arquivo').doc('2025-2').set({ periodo:'2025-2', v:2, lift:{ a:1 } });
  await db.collection('usuarios').doc(u).collection('arquivo').doc('2026-1').set({ periodo:'2026-1', v:2, run:{ b:2 } });
  await db.collection('usuarios').doc(u).collection('backups').doc('h1').set({ em:Date.now(), versao:'x', tam:10 });
  await db.collection('desafiosTematicos').doc('ev-teste').set({ nome:'Desafio teste', ativo:true });
  await db.collection('desafiosTematicos').doc('ev-teste').collection('participantes').doc(u).set({ nome:'Aluno Teste', pontos:3 });
  if(o.segundo){
    await db.collection('usuarios').doc(o.segundo).set({ email:em, nome:'Aluno Teste', atualizadoEm:1, estadoApp:{ modules:{ lift:{ history:[{ at:1, name:'antigo' }] } } } });
    await db.collection('contas').doc(em).set({ uid:u, uids:[u, o.segundo] }, { merge:true });
  }
  await new Promise(r=>setTimeout(r, 400));
  const d = (window.__mockFS['usuarios/' + u] || {}).estadoApp || {};
  return { hist: ((d.modules||{}).lift||{}).history ? d.modules.lift.history.length : 0, plano: !!(((d.modules||{}).lift||{}).plan),
    metas: (d.metasDesempenho||[]).length, trof: (d.trophies||[]).length, tema: (d.prefs||{}).tema || (d.prefs||{}).theme || null,
    nuvem: Object.keys(window.__mockFS).filter(k=>k.includes(u) && !k.startsWith('usuariosAutorizados/')).sort() };
}"""
# fotografa a nuvem e o registro de operações no instante em que a despedida aparece
ESPIA = r"""(u)=>{
  window.__snapAdeus = null;
  new MutationObserver((m, ob)=>{ if(document.getElementById('mt-adeus') && !window.__snapAdeus){
    window.__snapAdeus = { nuvem: Object.keys(window.__mockFS).filter(k=>k.includes(u) && !k.startsWith('usuariosAutorizados/')), log: window.__mockLog.slice(), em: Date.now() }; ob.disconnect(); } })
    .observe(document.body, { childList:true });
  return 1;
}"""
# usuariosAutorizados/{email} fica de propósito (registro de acesso: impede um 2º teste Premium) — conferido à parte
NUVEM = "(u)=>Object.keys(window.__mockFS).filter(k=>k.includes(u) && !k.startsWith('usuariosAutorizados/')).sort()"
TELA = "(()=>{ const o = document.getElementById('mt-ex'); return o ? o.innerText : ''; })()"

async def abre(ctx, uid, email=None, extra='', espera=5500):
    pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
    await pg.add_init_script(USER(uid, email, extra))
    await pg.goto(URL); await pg.wait_for_timeout(espera)
    await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1")
    return pg, err
async def ate(pg, js, ms=20000):
    try: await pg.wait_for_function(js, timeout=ms); return True
    except Exception: return False

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

        print('1–9. Conta de teste completa: exclusão pelo app, do começo ao fim')
        ctx = await novo_ctx(b)
        # outra conta já existente na mesma nuvem (não pode ser tocada)
        pg, err = await abre(ctx, 'outra1')
        await pg.evaluate("mtSemente({semanas:3}); saveData(); syncToCloud(); 1"); await pg.wait_for_timeout(3000)
        outra_antes = await pg.evaluate("JSON.stringify(window.__mockFS['usuarios/outra1'] || null).length")
        await pg.close()
        pg, err = await abre(ctx, 'ex1')
        m = await pg.evaluate(MONTA, { 'uid':'ex1', 'email':'ex1@example.com', 'segundo':'ex1b' })
        confere('conta de teste montada na nuvem: plano, histórico, metas, conquistas, tema, arquivo, backup, desafio e 2º login',
                m['hist'] > 5 and m['plano'] and m['metas'] == 1 and m['trof'] >= 1 and 'usuarios/ex1/arquivo/2025-2' in m['nuvem'] and 'usuarios/ex1/backups/h1' in m['nuvem'] and 'desafiosTematicos/ev-teste/participantes/ex1' in m['nuvem'], m)
        await pg.evaluate(ESPIA, 'ex1')
        await pg.evaluate("openModal('delete-account'); 1"); await pg.wait_for_timeout(400)
        j = await pg.evaluate("(()=>{ const t = document.getElementById('modal-inner').innerText; return { t, bt: !!document.getElementById('ex-abre') }; })()")
        confere('1ª confirmação: diz tudo o que será apagado (plano, histórico, metas, conquistas, preferências, desafios, login)',
                j['bt'] and all(x in j['t'] for x in ('plano de treino', 'histórico', 'metas, conquistas', 'preferências, tema', 'desafios', 'login', 'não pode ser desfeito')), j['t'][:400])
        await pg.click('#ex-abre'); await pg.wait_for_timeout(500)
        t = await pg.evaluate(TELA)
        confere('2. pesquisa: "Podemos saber por que você está saindo?" com as 7 opções, comentário e "Pular"',
                'Podemos saber por que você está saindo?' in t and all(x in t for x in ('Não estou mais treinando','Encontrei outro aplicativo','Não gostei da experiência','Faltam funcionalidades','Estou com dificuldades para utilizar','Não quero mais utilizar o aplicativo','Outro motivo','Pular')) and await pg.evaluate("!!document.getElementById('ex-coment')"), t[:300])
        confere('nada apagado e nenhuma despedida antes da confirmação definitiva', not await pg.evaluate("!!document.getElementById('mt-adeus')") and len(await pg.evaluate(NUVEM, 'ex1')) == len(m['nuvem']))
        await pg.click('#mt-ex input[value="outro-app"]')
        await pg.fill('#ex-coment', 'Gostei, mas vou usar outro. Meu e-mail é joao.silva@exemplo.com e zap 65 99999-1234')
        await pg.click('#ex-pesq-ok'); await pg.wait_for_timeout(400)
        t = await pg.evaluate(TELA)
        confere('3. confirmação definitiva (digitar EXCLUIR; Google pede para confirmar a identidade)', 'Última confirmação' in t and 'EXCLUIR' in t and 'Google' in t, t[:300])
        await pg.click('#ex-go'); await pg.wait_for_timeout(500)
        confere('sem digitar EXCLUIR: recusa, nada apagado, sem pedir login ao Google',
                'Digite EXCLUIR' in (await pg.evaluate(TELA)).replace('\n',' ') and len(await pg.evaluate(NUVEM, 'ex1')) == len(m['nuvem']) and not await pg.evaluate("window.__mockLog.some(x=>x && x.op==='auth.reauth')"))
        await pg.fill('#ex-palavra', 'excluir'); await pg.click('#ex-go')
        chegou = await ate(pg, "!!document.getElementById('mt-adeus')", 30000)
        confere('despedida aparece ao final', chegou, await pg.evaluate(TELA))
        s = await pg.evaluate("window.__snapAdeus")
        log = s['log'] if s else []
        i_reauth = next((i for i, x in enumerate(log) if isinstance(x, dict) and x.get('op') == 'auth.reauth'), -1)
        i_auth = next((i for i, x in enumerate(log) if isinstance(x, dict) and x.get('op') == 'auth.delete'), -1)
        deletes = [i for i, x in enumerate(log) if isinstance(x, list) and x[0] == 'delete']
        confere('4–5. no instante da despedida NADA desta conta existe na nuvem (inclui 2º login, arquivo, backups, desafio, vínculo)',
                s and s['nuvem'] == [] and not await pg.evaluate("!!window.__mockFS['contas/ex1@example.com']"), s and s['nuvem'])
        confere('ordem segura: identidade confirmada → dados apagados → login removido por último',
                0 <= i_reauth < (deletes[0] if deletes else 1e9) and i_auth > max(deletes or [0]) and len(deletes) >= 6, {'reauth':i_reauth, 'auth':i_auth, 'deletes':deletes})
        ua = await pg.evaluate("window.__mockFS['usuariosAutorizados/ex1@example.com'] || null")
        confere('fica só o registro de acesso (plano/teste), sem nenhum dado de treino', ua is not None and not any(k in json.dumps(ua) for k in ('history','estadoApp','modules','metas')), ua)
        confere('o documento antigo do 2º login (mesmo e-mail) também saiu', not await pg.evaluate("!!window.__mockFS['usuarios/ex1b']"))
        fb = await pg.evaluate("Object.keys(window.__mockFS).filter(k=>k.startsWith('feedbackSaida/')).map(k=>window.__mockFS[k])")
        txt = json.dumps(fb, ensure_ascii=False)
        confere('pesquisa guardada sem identificar a pessoa (sem uid, e-mail, nome, telefone; só motivo, comentário limpo, mês e versão)',
                len(fb) == 1 and fb[0]['motivo'] == 'outro-app' and sorted(fb[0].keys()) == ['comentario','mes','motivo','versao'] and 'ex1' not in txt and 'joao.silva' not in txt and '99999' not in txt and 'Aluno' not in txt, fb)
        ls = await pg.evaluate("Object.keys(localStorage).filter(k=>!/^__mock/.test(k))")
        confere('aparelho limpo: nada com o uid/e-mail desta conta, sem marca pendente, sem tema/sessão da conta',
                not any(('ex1' in k) for k in ls) and 'mt_exclusao_pendente' not in ls and 'mt_tema_escolha' not in ls and 'metatreino_sessao' not in ls, ls)
        outra_depois = await pg.evaluate("JSON.stringify(window.__mockFS['usuarios/outra1'] || null).length")
        # o que vale: nenhuma operação desta sessão (montagem + exclusão) tocou a outra conta, e ela segue na nuvem
        toques = await pg.evaluate("window.__mockLog.filter(x=>Array.isArray(x) && String(x[1]||'').includes('outra1'))")
        confere('a outra conta continua intacta na nuvem (nenhuma operação a tocou)', toques == [] and outra_depois > 100, [outra_antes, outra_depois, toques[:3]])
        t = await pg.evaluate("document.getElementById('mt-adeus').innerText")
        confere('6. despedida com os textos pedidos', all(x in t for x in ('Vamos sentir sua falta.', 'Obrigado por fazer parte da nossa jornada. Cada treino, cada conquista e cada evolução fizeram parte dessa história.', 'Que sua próxima jornada seja incrível!')), t)
        await pg.wait_for_timeout(5600)
        await pg.screenshot(path='/tmp/ex-despedida.png')
        await pg.click('#ad-volta'); await pg.wait_for_timeout(6000)
        st = await pg.evaluate("({ auth: !!document.querySelector('#scr-auth.active, #scr-auth:not(.hidden)') && getComputedStyle(document.getElementById('scr-auth')).display !== 'none', user: !!(window.fbUser || (typeof fbUser!=='undefined' && fbUser)), adeus: !!document.getElementById('mt-adeus'), hist: (typeof state!=='undefined' && state.modules && state.modules.lift && state.modules.lift.history || []).length })")
        confere('7. volta para o login, sem usuário e sem nenhum dado antigo em memória', st['auth'] and not st['user'] and not st['adeus'] and st['hist'] == 0, st)
        confere('a despedida nunca carregou o plano (sem erros de página)', not err, err[:3])
        await pg.close()

        print('8. Entrar de novo com o mesmo e-mail (mesmo login recriado e login novo)')
        for uid in ('ex1', 'ex1novo'):
            pg, err = await abre(ctx, uid, 'ex1@example.com', 'window.__MOCK_RECRIA = true;', 7000)
            r = await pg.evaluate("({ hist: ((state.modules.lift||{}).history||[]).length + ((state.modules.run||{}).history||[]).length, plano: !!((state.modules.lift||{}).plan), metas:(state.metasDesempenho||[]).length, trof:(state.trophies||[]).length, quiz: !!document.querySelector('#scr-quiz.active'), tema: document.documentElement.dataset.theme || '' })")
            confere(f'login {uid}: conta começa vazia (sem histórico, plano, metas, conquistas) e vai para o cadastro', r['hist'] == 0 and not r['plano'] and r['metas'] == 0 and r['trof'] == 0, r)
            await pg.wait_for_timeout(1500)
            n = await pg.evaluate("Object.keys(window.__mockFS).filter(k=>k.startsWith('usuarios/ex1') && window.__mockFS[k] && window.__mockFS[k].estadoApp && ((window.__mockFS[k].estadoApp.modules||{}).lift||{}).history && window.__mockFS[k].estadoApp.modules.lift.history.length)")
            confere(f'login {uid}: nenhum treino antigo voltou para a nuvem', n == [], n)
            await pg.close()
        pg, err = await abre(ctx, 'outra1')
        r = await pg.evaluate("((state.modules.lift||{}).history||[]).length")
        confere('9. a outra conta entra normalmente com os dados dela', r > 3, r)
        await pg.close(); await ctx.close()

        print('Falha simulada: a nuvem recusa apagar o documento principal')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'ex2')
        await pg.evaluate(MONTA, { 'uid':'ex2', 'email':'ex2@example.com' })
        await pg.evaluate("window.__mockRegras = (l)=>l.some(x=>x.path==='usuarios/ex2' && x.tipos.includes('delete')) ? 'teste: exclusão recusada' : null; 1")
        await pg.evaluate(ESPIA, 'ex2')
        await pg.evaluate("doDeleteAccount(); 1"); await pg.wait_for_timeout(300)
        confere('chamado de fora da janela: abre a confirmação com a lista do que sai', 'Excluir sua conta' in await pg.evaluate(TELA))
        await pg.click('#ex-continua'); await pg.click('#ex-pesq-pula'); await pg.fill('#ex-palavra', 'EXCLUIR'); await pg.click('#ex-go')
        await ate(pg, "!!document.getElementById('ex-retenta')", 30000)
        t = await pg.evaluate(TELA)
        confere('mostra a falha e diz que o login NÃO foi removido', 'Não consegui apagar tudo' in t and 'login NÃO foi removido' in t, t[-500:])
        confere('sem despedida, sem "conta excluída", login não tocado', not await pg.evaluate("!!document.getElementById('mt-adeus')") and not await pg.evaluate("window.__mockLog.some(x=>x && x.op==='auth.delete')") and 'excluída' not in t.lower().replace('não foi dada como excluída',''))
        confere('marca de exclusão pendente guardada no aparelho', await pg.evaluate("!!localStorage.getItem('mt_exclusao_pendente')"))
        confere('pesquisa pulada não grava nada', not await pg.evaluate("Object.keys(window.__mockFS).some(k=>k.startsWith('feedbackSaida/'))"))
        print('Exclusão interrompida: reabrir o app')
        await pg.evaluate("window.__mockRegras = null; 1")
        await pg.reload(); await pg.wait_for_timeout(6500)
        t = await pg.evaluate(TELA)
        confere('ao reabrir, oferece concluir a exclusão (sem carregar a cópia do aparelho para a nuvem)', 'A exclusão da sua conta não terminou' in t, t[:200])
        await pg.wait_for_timeout(1500)
        d = await pg.evaluate("(window.__mockFS['usuarios/ex2']||{}).atualizadoEm")
        await pg.click('#ex-retoma'); await pg.fill('#ex-palavra', 'EXCLUIR'); await pg.click('#ex-go')
        chegou = await ate(pg, "!!document.getElementById('mt-adeus')", 30000)
        confere('concluída depois: nada da conta na nuvem e despedida só no fim', chegou and await pg.evaluate(NUVEM, 'ex2') == [], await pg.evaluate(NUVEM, 'ex2'))
        await pg.close(); await ctx.close()

        print('Falha ao remover o login (sem internet) e pedido de login recente')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'ex3')
        await pg.evaluate(MONTA, { 'uid':'ex3', 'email':'ex3@example.com' })
        await pg.evaluate("window.__MOCK_AUTH_DELETE_ERRO = 'auth/network-request-failed'; 1")
        await pg.evaluate("doDeleteAccount(); 1"); await pg.click('#ex-continua'); await pg.click('#ex-pesq-pula'); await pg.fill('#ex-palavra', 'EXCLUIR'); await pg.click('#ex-go')
        await ate(pg, "!!document.getElementById('ex-retenta-login')", 30000)
        t = await pg.evaluate(TELA)
        confere('dados apagados, login não: diz exatamente isso e não mostra a despedida',
                'Seus dados já foram apagados' in t and 'ainda não está excluída' in t and not await pg.evaluate("!!document.getElementById('mt-adeus')") and await pg.evaluate(NUVEM, 'ex3') == [], t[-400:])
        await pg.reload(); await pg.wait_for_timeout(6500)
        t = await pg.evaluate(TELA)
        await pg.wait_for_timeout(2500)
        # o vínculo contas/{email} é recriado pelo login (sem dados); a exclusão concluída o apaga de novo
        confere('reabrindo: oferece concluir ("falta remover o login") e a cópia do aparelho NÃO recria a conta',
                'falta remover o login' in t and [k for k in await pg.evaluate(NUVEM, 'ex3') if not k.startswith('contas/')] == [], [t[:200], await pg.evaluate(NUVEM, 'ex3')])
        await pg.evaluate("window.__MOCK_AUTH_DELETE_ERRO = 'auth/requires-recent-login'; window.__MOCK_AUTH_DELETE_UMA = true; 1")
        await pg.click('#ex-retoma'); await pg.fill('#ex-palavra', 'EXCLUIR'); await pg.click('#ex-go')
        await ate(pg, "!!document.getElementById('ex-reauth')", 30000)
        confere('login recente exigido: pede para confirmar de novo (sem esconder atrás de animação)', 'confirme sua identidade mais uma vez' in await pg.evaluate(TELA) and not await pg.evaluate("!!document.getElementById('mt-adeus')"))
        await pg.click('#ex-reauth')
        chegou = await ate(pg, "!!document.getElementById('mt-adeus')", 30000)
        confere('confirmado: login removido e só então a despedida; nada da conta na nuvem', chegou and await pg.evaluate("window.__mockLog.filter(x=>x && x.op==='auth.delete').length") >= 1 and await pg.evaluate(NUVEM, 'ex3') == [], await pg.evaluate(NUVEM, 'ex3'))
        await pg.close(); await ctx.close()

        print('Identidade não confirmada: nada é apagado')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'ex4')
        m = await pg.evaluate(MONTA, { 'uid':'ex4', 'email':'ex4@example.com' })
        await pg.evaluate("window.__MOCK_REAUTH_ERRO = 'auth/popup-closed-by-user'; doDeleteAccount(); 1")
        await pg.click('#ex-continua'); await pg.click('#ex-pesq-pula'); await pg.fill('#ex-palavra', 'EXCLUIR'); await pg.click('#ex-go'); await pg.wait_for_timeout(800)
        t = await pg.evaluate(TELA)
        confere('Google fechado: "Nada foi apagado", nuvem igual, sincronização normal', 'Nada foi apagado' in t and await pg.evaluate(NUVEM, 'ex4') == m['nuvem'] and not await pg.evaluate("window.__mtExcluindo"), t[-300:])
        await pg.click('#ex-cancela'); await pg.wait_for_timeout(300)
        confere('cancelar fecha a exclusão e o app segue', not await pg.evaluate("!!document.getElementById('mt-ex')"))
        print('Conta excluída em outro aparelho (este aparelho ainda tem a cópia)')
        await pg.evaluate("window.__MOCK_REAUTH_ERRO = null; db.collection('usuarios').doc('ex4').delete(); 1"); await pg.wait_for_timeout(1500)
        t = await pg.evaluate(TELA)
        confere('com o app aberto: avisa que a conta foi excluída e para de gravar', 'Esta conta foi excluída' in t and await pg.evaluate("window.__mtContaApagada === true"), t[:200])
        await pg.evaluate("state.weights = (state.weights||[]).concat([{at:Date.now(), kg:80}]); saveData(); syncToCloud(); 1"); await pg.wait_for_timeout(1200)
        confere('nada é recriado na nuvem depois do aviso', not await pg.evaluate("!!window.__mockFS['usuarios/ex4']"))
        # abrir de novo com cópia local e marca de sincronização antiga (o aparelho "não sabia")
        await pg.evaluate("localStorage.setItem(DATA_PREFIX + 'ex4', JSON.stringify({ user:{ name:'Aluno', email:'ex4@example.com', profile:{} }, modules:{ lift:{ history:[{ at:Date.now()-864e5, name:'velho' }] } }, _savedAt:Date.now() })); localStorage.setItem('mt_nuvem_ok_ex4', String(Date.now())); 1")
        await pg.reload(); await pg.wait_for_timeout(7000)
        t = await pg.evaluate(TELA)
        confere('ao abrir: reconhece a conta excluída e não sobe a cópia local', 'Esta conta foi excluída' in t and not await pg.evaluate("!!window.__mockFS['usuarios/ex4']"), [t[:120], await pg.evaluate(NUVEM, 'ex4')])
        await pg.close(); await ctx.close()

        print('Administrador continua protegido; Começar do zero não é confundido com exclusão')
        ctx = await novo_ctx(b); pg, err = await abre(ctx, 'ex5')
        await pg.evaluate("mtSemente({semanas:2}); state.user.isAdmin = true; doDeleteAccount(); 1"); await pg.wait_for_timeout(300)
        confere('conta de administrador não abre a exclusão', not await pg.evaluate("!!document.getElementById('mt-ex')"))
        await pg.evaluate("state.user.isAdmin = false; saveData(); syncToCloud(); 1"); await pg.wait_for_timeout(1200)
        await pg.evaluate("doRestart(); 1"); await pg.wait_for_timeout(300)
        await pg.click('#appconfirm-ok'); await pg.wait_for_timeout(6000)
        confere('"Começar do zero" mantém o documento e não dispara o aviso de conta excluída', await pg.evaluate("!!window.__mockFS['usuarios/ex5'] && !window.__mtContaApagada && !document.getElementById('mt-ex')"))
        await pg.close(); await ctx.close()
        await b.close()
    print(f'\nRESULTADO: {ok} ok, {fal} falha(s)')
    sys.exit(1 if fal else 0)
asyncio.run(main())
