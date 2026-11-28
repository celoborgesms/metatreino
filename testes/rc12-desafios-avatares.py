# 2027 RC 12 — Etapa 3 (um aparelho): desafio temático apagado pelo administrador some do app do aluno
# (sem apagar conquista legítima) e imagem do perfil (foto / avatar / sem imagem, com pré-visualização).
# Firebase simulado, Chromium sem tela. Uso: python3 testes/rc12-desafios-avatares.py [URL]
# O cenário com dois aparelhos e sair/entrar está em testes/rc12-dois-aparelhos.py.
import asyncio, sys, os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rc4.py'), encoding='utf-8').read()
_ns = {'__name__': 'rc4_aux'}; argv0 = sys.argv[:]; sys.argv = sys.argv[:2]; exec(compile(_src[:_src.index('async def vai(')], 'rc4.py', 'exec'), _ns); sys.argv = argv0
from playwright.async_api import async_playwright
ts, PLANOS, pagina = _ns['ts'], _ns['PLANOS'], _ns['pagina']
ok = fal = 0
def confere(n, c, d=''):
    global ok, fal
    if c: ok += 1; print('  ✅', n)
    else: fal += 1; print('  ❌', n, str(d)[:700])

ISO = "const iso = n=>{ const d = new Date(Date.now() + n*86400000); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };"
def foto(caminho, cor):
    from PIL import Image
    Image.new('RGB', (320, 240), cor).save(caminho)

async def limpa(pg):
    await pg.clock.run_for(6000); await asyncio.sleep(0.3)
    await pg.evaluate("[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Agora não').forEach(x=>x.click()); try{ closeAwards(); }catch(e){}; try{ closeModal(); }catch(e){}")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        print('1. Desafio temático apagado com participação ativa')
        ctx = await b.new_context(viewport={'width':390,'height':844}, locale='pt-BR', timezone_id='America/Manaus')
        pg, err = await pagina(ctx, 'dsf1', tempo=ts(2026,11,27,10))
        await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8)); await limpa(pg)
        cal = await pg.evaluate("""(async ()=>{ """ + ISO + """
          await db.collection('desafiosTematicos').doc('dtest').set({ nome:'Teste Beta', inicio:iso(-3), fim:iso(10), ativo:true, arte:'evolucao', fator:1, alvoFixo:2, missoes:[] });
          await db.collection('desafiosTematicos').doc('dok').set({ nome:'Desafio Concluído', inicio:iso(-20), fim:iso(-5), ativo:true, arte:'evolucao', fator:1, alvoFixo:1, missoes:[] });
          await loadEventosCustom();
          const cal = todosEventos().find(e=>!e.custom && Date.now() < e.fim);
          await db.collection('desafiosTematicos').doc('dper').set({ nome:'Personalizado', inicio:iso(-2), fim:iso(12), ativo:true, arte:'evolucao', fator:1, alvoFixo:3, missoes:[], substitui: cal.key });
          await loadEventosCustom();
          participaEvento('adm-dtest'); participaEvento('adm-dper');
          state.eventos['adm-dok'] = { alvo:1, entrouEm:Date.now()-15*86400000, nome:'Desafio Concluído', arte:'evolucao', ini:Date.now()-20*86400000, fim:Date.now()-4*86400000, concluidoEm:Date.now()-6*86400000 };
          state.medals = state.medals || []; state.medals.push({ id:'ev:adm-dok', month:monthKey(), at:Date.now()-6*86400000 });
          // inscrição antiga já órfã (desafio apagado em versão anterior, sem documento) — como no print "Teste Beta 2026 1/2 dias em andamento"
          state.eventos['adm-velho'] = { alvo:2, entrouEm:Date.now()-2*86400000, nome:'Teste Beta 2026', arte:'evolucao', ini:Date.now()-3*86400000, fim:Date.now()+5*86400000 };
          // desafio automático do calendário em andamento: não pode ser tocado
          const outro = todosEventos().find(e=>!e.custom && e.key !== cal.key && Date.now() >= e.ini - 400*86400000);
          state.eventos[outro.key] = { alvo:4, entrouEm:Date.now(), nome:outro.nome, arte:outro.arte, ini:outro.ini, fim:outro.fim };
          saveData(); checkEventos();
          return { cal: cal.key, outro: outro.key, part: Object.keys(window.__mockFS).filter(k=>k.includes('/participantes/')) };
        })()""")
        confere('aluno participa (documento de participação gravado para o painel)', any('adm-dtest/participantes/' in k for k in cal['part']), cal['part'])
        r = await pg.evaluate("(async ()=>{ openHistoricoEventos(); await new Promise(r=>setTimeout(r,50)); return document.getElementById('modal-inner').textContent; })()")
        await pg.clock.run_for(100)
        confere('antes: Histórico mostra "Teste Beta" em andamento (o problema do print)', 'Teste Beta' in r and 'em andamento' in r, r[:200])
        await pg.evaluate("closeModal()")

        # sem internet: nada é limpo (lista do cache não prova que o desafio foi apagado)
        await pg.evaluate("delete window.__mockFS['desafiosTematicos/dtest']")
        r = await pg.evaluate("""(async ()=>{ Object.defineProperty(navigator, 'onLine', { get:()=>false, configurable:true });
          await loadEventosCustom(); checkEventos(); const tem = !!state.eventos['adm-dtest'];
          delete navigator.onLine; return tem; })()""")
        confere('sem internet: a inscrição NÃO é apagada (só limpa com a lista confirmada pelo servidor)', r is True, r)
        await pg.evaluate("window.__mockFS['desafiosTematicos/dtest'] = { nome:'Teste Beta', inicio:'2026-11-24', fim:'2026-12-07', ativo:true, arte:'evolucao', fator:1, alvoFixo:2, missoes:[] }")

        print('2. Administrador apaga (confere participantes antes)')
        await pg.evaluate("window.mtAdmin = ()=>true; apagarEventoAdmin('dtest', false)"); await pg.clock.run_for(400)
        txt = await pg.evaluate("document.getElementById('modal-inner').textContent")
        confere('confirmação mostra os participantes (1 em andamento) e que quem concluiu mantém a medalha', '1 participante' in txt and '1 em andamento' in txt and 'mantém a medalha' in txt, txt[:300])
        await pg.evaluate("document.getElementById('appconfirm-ok').click()"); await pg.clock.run_for(800)
        r = await pg.evaluate("({ doc: 'desafiosTematicos/dtest' in window.__mockFS, part: Object.keys(window.__mockFS).filter(k=>k.startsWith('desafiosTematicos/adm-dtest/participantes/')) })")
        confere('documento do desafio e participações em andamento apagados no servidor', not r['doc'] and not r['part'], r)

        print('3. App do aluno depois da exclusão')
        r = await pg.evaluate("""(async ()=>{ await loadEventosCustom(); checkMonthly();
          openHistoricoEventos(); await new Promise(r=>setTimeout(r,30)); const hist = document.getElementById('modal-inner').textContent; closeModal();
          goTab('challenges'); const des = document.getElementById('scr-challenges').textContent; goTab('home'); const ini = document.getElementById('scr-home').textContent;
          return { ev: Object.keys(state.eventos).sort(), hist, des: des.includes('Teste Beta'), ini: ini.includes('Teste Beta'),
            principal: (eventoPrincipal()||{}).key || null, medOk: state.medals.some(m=>m.id==='ev:adm-dok'), medTeste: state.medals.some(m=>/dtest|velho/.test(m.id)),
            nomeMed: desafioPorId('ev:adm-dok').nome }; })()""")
        await pg.clock.run_for(200)
        confere('inscrição do desafio apagado e a antiga já órfã removidas', 'adm-dtest' not in r['ev'] and 'adm-velho' not in r['ev'], r['ev'])
        confere('Histórico não mostra mais "Teste Beta" nem "Teste Beta 2026"', 'Teste Beta' not in r['hist'], r['hist'][:300])
        confere('some de Desafios, do Início e não é o desafio principal', not r['des'] and not r['ini'] and r['principal'] != 'adm-dtest', r)
        confere('conquista legítima fica: desafio concluído e a medalha dele continuam no Histórico e nas medalhas', 'adm-dok' in r['ev'] and r['medOk'] and 'Desafio Concluído' in r['hist'] and 'Desafio Concluído' in r['nomeMed'], r)
        confere('nenhuma medalha falsa de desafio apagado', not r['medTeste'])
        confere('desafio automático do calendário em andamento continua', cal['outro'] in r['ev'], r['ev'])

        print('4. Personalização apagada: a inscrição volta para o desafio automático')
        await pg.evaluate("apagarEventoAdmin('dper', true)"); await pg.clock.run_for(400)
        await pg.evaluate("document.getElementById('appconfirm-ok').click()"); await pg.clock.run_for(800)
        r = await pg.evaluate("({ ev: Object.keys(state.eventos), alvo: (state.eventos[%r]||{}).alvo })" % cal['cal'])
        confere('sai "adm-dper" e a inscrição em andamento passa para o desafio automático (mesma meta)', 'adm-dper' not in r['ev'] and cal['cal'] in r['ev'] and r['alvo'] == 3, r)

        print('5. Reabrir o app: nada volta')
        await pg.reload(); await pg.clock.run_for(4000); await limpa(pg); await pg.clock.run_for(2500)
        r = await pg.evaluate("Object.keys(state.eventos||{})")
        confere('depois de recarregar, os desafios apagados não reaparecem', 'adm-dtest' not in r and 'adm-velho' not in r and 'adm-dok' in r, r)
        confere('sem erros de página', not err, err[:2])
        await ctx.close()

        print('6. Imagem do perfil')
        foto('/tmp/rc12-foto-a.png', (40, 120, 200)); foto('/tmp/rc12-foto-b.png', (200, 90, 40))
        for w in (360, 412):
            ctx = await b.new_context(viewport={'width':w,'height':800}, locale='pt-BR', timezone_id='America/Manaus')
            pg, err = await pagina(ctx, 'av%d' % w, tempo=ts(2026,11,27,10))
            await pg.evaluate(PLANOS + "(%d)" % ts(2026,11,2,8)); await limpa(pg)
            await pg.evaluate("goTab('profile')"); await pg.clock.run_for(300)
            r = await pg.evaluate("({ modo: mtImgModo(state.user.profile), txt: document.getElementById('pf-avatar').textContent.trim(), n: AVATARES.length, ok: AVATARES.every(a=>/^<svg/.test(mtAvatarSvg(a.id))) })")
            confere(f'{w}px: conta sem foto continua com a inicial; 18 avatares (12 pessoas variadas + 6 de esporte)', r['modo'] == 'nenhuma' and len(r['txt']) == 1 and r['n'] == 18 and r['ok'], r)
            await pg.evaluate("document.getElementById('pf-avatar').click()"); await pg.clock.run_for(200)
            await pg.evaluate("_ipModo('avatar'); _ipAvatar('p09')"); await pg.clock.run_for(100)
            r = await pg.evaluate("""(()=>{ const g = document.querySelectorAll('.ip-av'); const r0 = g[0].getBoundingClientRect(); const m = document.getElementById('modal-inner').getBoundingClientRect();
              return { prev: !!document.querySelector('#ip-prev svg.mt-av'), sel: document.querySelector('.ip-av.on').dataset.av, n: g.length, tam: Math.round(r0.width),
                cabe: [...g].every(x=>x.getBoundingClientRect().right <= m.right + 1), salvo: state.user.profile.imgModo || null }; })()""")
            confere(f'{w}px: escolher avatar mostra a prévia e NÃO salva antes de confirmar', r['prev'] and r['sel'] == 'p09' and r['salvo'] is None and r['cabe'] and r['tam'] >= 36, r)
            if w == 360: await asyncio.sleep(0.3); await pg.screenshot(path='/tmp/rc12-avatar-escolha.png')
            await pg.evaluate("document.getElementById('ip-salvar').click()"); await pg.clock.run_for(300)
            r = await pg.evaluate("({ m: state.user.profile.imgModo, a: state.user.profile.avatar, pf: !!document.querySelector('#pf-avatar svg.mt-av'), home: (goTab('home'), !!document.querySelector('#home-avatar svg.mt-av')) })")
            confere(f'{w}px: Salvar aplica o avatar no Perfil e no Início', r == {'m':'avatar','a':'p09','pf':True,'home':True}, r)
            # foto própria com pré-visualização
            await pg.evaluate("goTab('profile'); mtImagemPerfil(); _ipModo('foto')"); await pg.clock.run_for(100)
            await pg.set_input_files('#photo-input', '/tmp/rc12-foto-a.png'); await asyncio.sleep(0.4); await pg.clock.run_for(200)
            r = await pg.evaluate("({ t: document.querySelector('#modal-inner h3').textContent, nova: !!document.querySelector('#ip-nova img'), salvo: !!state.user.profile.photo })")
            confere(f'{w}px: foto escolhida aparece em prévia ("Usar esta foto?") e ainda não foi salva', r == {'t':'Usar esta foto?','nova':True,'salvo':False}, r)
            await pg.evaluate("document.getElementById('ip-usar').click()"); await pg.clock.run_for(300)
            r = await pg.evaluate("({ m: state.user.profile.imgModo, foto: (state.user.profile.photo||'').slice(0,15), img: !!document.querySelector('#pf-avatar img'), tam: (state.user.profile.photo||'').length })")
            confere(f'{w}px: confirmar usa a foto (reduzida, 160 px)', r['m'] == 'foto' and r['foto'] == 'data:image/jpeg' and r['img'] and r['tam'] < 30000, r)
            foto1 = await pg.evaluate("state.user.profile.photo")
            # trocar foto existente pede confirmação; cancelar não troca
            await pg.evaluate("mtImagemPerfil()"); await pg.set_input_files('#photo-input', '/tmp/rc12-foto-b.png'); await asyncio.sleep(0.4); await pg.clock.run_for(200)
            t = await pg.evaluate("document.querySelector('#modal-inner h3').textContent")
            await pg.evaluate("[...document.querySelectorAll('#modal-inner button')].find(x=>x.textContent.trim()==='Cancelar').click()"); await pg.clock.run_for(200)
            igual = await pg.evaluate("(f)=>state.user.profile.photo === f", foto1)
            confere(f'{w}px: com foto já salva, a nova pede "Trocar a foto atual?"; Cancelar mantém a atual', t == 'Trocar a foto atual?' and igual, t)
            # avatar e "sem imagem" não apagam a foto guardada
            await pg.evaluate("_ipModo('avatar'); _ipAvatar('s02'); document.getElementById('ip-salvar').click()"); await pg.clock.run_for(200)
            r = await pg.evaluate("(f)=>({ m: state.user.profile.imgModo, guardada: state.user.profile.photo === f, svg: !!document.querySelector('#pf-avatar svg') })", foto1)
            confere(f'{w}px: trocar para avatar não apaga a foto guardada (sem permissão)', r == {'m':'avatar','guardada':True,'svg':True}, r)
            await pg.evaluate("mtImagemPerfil(); _ipModo('nenhuma'); document.getElementById('ip-salvar').click()"); await pg.clock.run_for(200)
            r = await pg.evaluate("(f)=>({ m: state.user.profile.imgModo, guardada: state.user.profile.photo === f, txt: document.getElementById('pf-avatar').textContent.trim(), img: !!document.querySelector('#pf-avatar img,#pf-avatar svg') })", foto1)
            confere(f'{w}px: "Sem imagem" mostra só a inicial e a foto continua guardada', r['m'] == 'nenhuma' and r['guardada'] and len(r['txt']) == 1 and not r['img'], r)
            # ficha do aluno no painel do treinador respeita a escolha
            r = await pg.evaluate("(f)=>({ nenhuma: mtAvatarDoPerfil(state.user.profile, f), avatar: mtAvatarDoPerfil({ imgModo:'avatar', avatar:'p03', photo:f }, f).slice(0,4), foto: mtAvatarDoPerfil({ imgModo:'foto', photo:f }, f), antiga: mtAvatarDoPerfil({ photo:f }, f) })", foto1)
            confere(f'{w}px: painel do treinador mostra o que o aluno escolheu (inicial / avatar), e foto só quando ele usa foto', len(r['nenhuma']) == 1 and r['avatar'] == '<svg' and r['foto'] == '' and r['antiga'] == '', r)
            # apagar foto: com confirmação
            await pg.evaluate("mtImagemPerfil(); _ipModo('foto')"); await pg.evaluate("[...document.querySelectorAll('#modal-inner button')].find(x=>x.textContent.trim()==='Apagar foto').click()"); await pg.clock.run_for(200)
            pede = await pg.evaluate("!!document.getElementById('appconfirm-ok') && document.getElementById('modal-inner').textContent.includes('Apagar a foto?')")
            await pg.evaluate("document.getElementById('appconfirm-ok').click()"); await pg.clock.run_for(400)
            r = await pg.evaluate("({ foto: state.user.profile.photo || null, m: mtImgModo(state.user.profile) })")
            confere(f'{w}px: Apagar foto pede confirmação e remove a foto', pede and r['foto'] is None and r['m'] == 'nenhuma', (pede, r))
            # persiste ao recarregar
            await pg.evaluate("closeModal(); mtImagemPerfil(); _ipModo('avatar'); _ipAvatar('p12'); document.getElementById('ip-salvar').click()"); await pg.clock.run_for(300)
            await pg.reload(); await pg.clock.run_for(4000); await limpa(pg)
            r = await pg.evaluate("goTab('profile'); ({ a: state.user.profile.avatar, m: state.user.profile.imgModo, svg: !!document.querySelector('#pf-avatar svg.mt-av') })")
            confere(f'{w}px: avatar continua depois de reabrir o app', r == {'a':'p12','m':'avatar','svg':True}, r)
            confere(f'{w}px: sem erros de página', not err, err[:2])
            await ctx.close()
        await b.close()
    print(f'\nRC 12 (desafio apagado + imagem do perfil): {ok} ok, {fal} falha(s)')
asyncio.run(main())
