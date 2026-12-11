#!/usr/bin/env python3
# RC 30.4 — fotos da Comunidade (fotos/{fid} + índice fotosVencem, 48 h, 800 px adaptativo, WebP/JPEG).
# Cobre: publicar e ver em "aparelhos diferentes" (cache local apagado entre contas), ampliar, qualidade, expiração
# (48 h), cache de foto vencida, autora que NUNCA volta (limpeza por outra conta), bloqueios, limite diário, arquivo
# inválido, arquivo grande, conteúdo malicioso (XSS), exclusão, foto do perfil e interruptor global.
# Navegador simulado + Firebase simulado + MODELO das regras (testes/rc18-kit/regras-social.js).
# NÃO é o emulador oficial do Firebase, NÃO é Firebase real e NÃO é Android.
# Uso: python3 testes/rc304-fotos.py [URL]
import asyncio, sys, json, os, tempfile, random
from playwright.async_api import async_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8787/index.html')
ok = 0; falhas = []; medidas = {}
def conf(nome, cond, extra=''):
    global ok
    if cond: ok += 1; print('  ok  ', nome)
    else: falhas.append(nome); print('  FALHA', nome, ('— ' + json.dumps(extra, ensure_ascii=False, default=str)[:450]) if extra != '' else '')
def amostras():
    from PIL import Image, ImageDraw, ImageFilter
    d = tempfile.gettempdir(); out = {}
    p = os.path.join(d, 'rc304-ruido.jpg')                      # pior caso: muito detalhe (ruído) 12 MP
    if not os.path.exists(p):
        random.seed(3); W, H = 4000, 3000; im = Image.effect_noise((W, H), 70).convert('RGB')
        g = Image.linear_gradient('L').resize((W, H)); im = Image.merge('RGB', (Image.blend(im.getchannel(0), g, .5), im.getchannel(1), Image.blend(im.getchannel(2), g.rotate(90).resize((W, H)), .5)))
        im.save(p, quality=92)
    out['ruido'] = p
    p = os.path.join(d, 'rc304-cena.jpg')                       # caso comum: formas, bordas e texto (academia/placas)
    if not os.path.exists(p):
        W, H = 3000, 4000; im = Image.new('RGB', (W, H), (40, 60, 90)); dr = ImageDraw.Draw(im)
        for i in range(60): x = random.randint(0, W); y = random.randint(0, H); r = random.randint(40, 400); dr.ellipse((x, y, x + r, y + r), fill=(random.randint(0,255), random.randint(0,255), random.randint(0,255)))
        for i in range(0, W, 60): dr.line((i, 0, i, H), fill=(230, 230, 230), width=4)
        im = im.filter(ImageFilter.GaussianBlur(1.2)); im.save(p, quality=90)
    out['cena'] = p
    p = os.path.join(d, 'rc304-nao-imagem.jpg'); open(p, 'w').write('isto não é uma imagem'); out['falsa'] = p
    return out
USU = { 'A': "{uid:'aluno1', email:'aluno1@example.com', displayName:'Aluno Teste', emailVerified:true}", 'B': "{uid:'bia', email:'bia@example.com', displayName:'Bia', emailVerified:true}",
        'C': "{uid:'caio', email:'caio@example.com', displayName:'Caio', emailVerified:true}", 'D': "{uid:'duda', email:'duda@example.com', displayName:'Duda', emailVerified:true}" }
async def js(pg, code, espera=300):
    r = await pg.evaluate(code); await pg.clock.run_for(espera); return r
async def aguarda(pg, code, espera=200):
    await pg.evaluate("window.__r = undefined; window.__e = undefined; Promise.resolve().then(()=>(" + code + ")).then(v=>{ window.__r = v === undefined ? null : v; }, e=>{ window.__e = (e && (e.code || e.message)) || String(e); })")
    for _ in range(120):
        await pg.clock.run_for(espera)
        r = await pg.evaluate("({ r: window.__r, e: window.__e })")
        if r['r'] is not None or r['e'] is not None: return r
    return { 'r': None, 'e': 'tempo esgotado' }
async def como(pg, k, aparelho_novo=True):
    # "outro aparelho": apaga o cache local de fotos (IndexedDB) e a memória antes de trocar de conta
    if aparelho_novo: await aguarda(pg, "new Promise(ok=>{ try{ if(_sfDb) _sfDb.then(d=>d.close()).catch(()=>{}); }catch(e){} _sfDb = null; const r = indexedDB.deleteDatabase('mt-soc-fotos'); r.onsuccess = r.onerror = r.onblocked = ()=>ok(1); })")
    await pg.evaluate(f"__mockTrocaUsuario({USU[k]}); MTC.carregado = false; MTC.perfil = null; MTC.ultComentario = 0; MTF.av.clear(); MTF.pend.clear(); MTF._sincUid = null; MTF.cfg = null; 1")
    await aguarda(pg, "socCarregar(true)")
perm = lambda r: 'permission' in str(r.get('e'))
async def escolhe(pg, arq):
    await pg.evaluate("window.__socFoto = null; window.__socFotoInfo = null; 1")
    await pg.set_input_files('#soc-foto-in', arq)
    for _ in range(60):
        await pg.clock.run_for(300)
        if await pg.evaluate("!!window.__socFoto || !document.getElementById('soc-foto-bt').disabled && window.__toastTxt !== undefined"): break
    return await pg.evaluate("({ info: window.__socFotoInfo, n: (window.__socFoto||'').length, valida: socImgValida(window.__socFoto||'', SOC_FOTO_MAX) })")
async def publica(pg):
    await js(pg, "document.querySelector('#modal-inner .btn-primary').click(); 1", 300)
    await aguarda(pg, "new Promise(ok=>setTimeout(()=>ok(1), 1500))")
async def main():
    A = amostras()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':360,'height':800}, locale='pt-BR', timezone_id='America/Cuiaba', service_workers='block', device_scale_factor=2)
        pg = await ctx.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300]))
        await pg.clock.install(time='2026-12-09T09:00:00-04:00'); await pg.goto(URL); await pg.clock.run_for(6000)
        await pg.evaluate("""mtSemente({semanas:6}); ['bia','caio','duda'].forEach(n=>__mockSet('usuariosAutorizados/' + n + '@example.com', { plano:'premium', active:true }));
          window.__toasts = []; const _t = window.toast; window.toast = function(m){ window.__toasts.push(String(m)); window.__toastTxt = String(m); return _t && _t.apply(this, arguments); }; 1"""); await pg.clock.run_for(800)
        for _ in range(2): await pg.evaluate("try{closeAwards()}catch(e){}; try{closeModal()}catch(e){}; 1"); await pg.clock.run_for(300)
        for k, u, priv in (('B','bia_b',True), ('C','caio_c',True), ('D','duda_d',True), ('A','ana_a',False)):
            await como(pg, k); await aguarda(pg, f"socCriarPerfil('{u}', '{k}', {'true' if priv else 'false'})")
        await como(pg, 'B'); await aguarda(pg, "socSeguir('aluno1')")
        await como(pg, 'D'); await aguarda(pg, "socSeguir('aluno1')")
        await como(pg, 'A'); await aguarda(pg, "socBloquear('caio').then(()=>1)")
        print('[Q] qualidade e publicação (aparelho da Ana)')
        await js(pg, "goTab('profile'); socAbrir('feed'); 1", 1500)
        await js(pg, "socUiEscolherAtividade(); 1", 1200)
        S = await js(pg, "({ op: !document.getElementById('soc-foto-op').hidden, txt: document.getElementById('soc-foto-op').innerText })")
        conf('Q1 "Adicionar uma foto" no compartilhar, avisando que some em 48 horas', S['op'] and '48 horas' in S['txt'], S)
        R1 = await escolhe(pg, A['ruido'])
        R2 = await escolhe(pg, A['cena'])
        medidas['ruido'] = R1; medidas['cena'] = R2
        conf(f"Q2 foto de 12 MP com muito detalhe ({os.path.getsize(A['ruido'])//1024} KB): 800 px no lado maior, cabe em 80 mil caracteres, qualidade adaptativa", R1['valida'] and max(R1['info']['w'], R1['info']['h']) <= 800 and R1['n'] <= 80000, R1)
        conf(f"Q3 foto comum ({os.path.getsize(A['cena'])//1024} KB, retrato 3000×4000): 600×800, qualidade alta (≥ 70%) e menos de 80 mil caracteres", R2['valida'] and R2['info']['h'] == 800 and R2['info']['w'] == 600 and R2['info']['q'] >= 70 and R2['n'] <= 80000, R2)
        conf('Q4 formato: WebP quando o aparelho gera (Chrome/Android), senão JPEG', R2['info']['tipo'] in ('image/webp', 'image/jpeg'), R2['info'])
        await publica(pg)
        st = await pg.evaluate("""(()=>{ const ks = Object.keys(__mockFS).filter(k=>/^fotos\\/[^/]+$/.test(k)); const fid = ks[0] && ks[0].split('/')[1]; const F = fid && __mockFS['fotos/' + fid];
          const P = F && __mockFS['posts/' + F.pid]; const L = __mockFS['limites/aluno1'] || {}; const V = fid && __mockFS['fotosVencem/' + fid];
          return { n: ks.length, fid, pid: F && F.pid, autor: F && F.autor, fotoId: P && P.fotoId, idx: !!V, fotoN: L.fotoN, fotoUlt: L.fotoUlt, tam: F && F.img.length, temAutorNoIndice: V && ('autor' in V || 'pid' in V) }; })()""")
        conf('Q5 publicado no mesmo lote: fotos/{fid} (autora, publicação), post.fotoId, índice sem dado pessoal, contador = 1', st['n'] == 1 and st['fotoId'] == st['fid'] and st['autor'] == 'aluno1' and st['idx'] and not st['temAutorNoIndice'] and st['fotoN'] == 1 and st['fotoUlt'] == st['fid'], st)
        fid, pid = st['fid'], st['pid']
        print('[V] ver em outro aparelho')
        await como(pg, 'B'); await js(pg, "goTab('profile'); socAbrir('feed'); 1", 2500); await js(pg, "window.scrollTo(0, 0); 1", 1500)
        S = await js(pg, f"({{ img: !!document.querySelector('.soc-foto[data-foto=\"{fid}\"] img'), viaDom: !document.querySelector('.soc-foto[data-foto=\"{fid}\"]').innerHTML.includes('onerror') }})", 600)
        conf('V1 seguidora (outro aparelho, cache vazio) vê a foto no feed', S['img'] and S['viaDom'], S)
        await pg.screenshot(path=os.path.join(tempfile.gettempdir(), 'rc304-feed.png'))
        guard = await pg.evaluate(f"__mockFS['fotos/{fid}']")
        await pg.evaluate(f"__mockSet('fotos/{fid}', undefined); 1"); await js(pg, "socRender(); 1", 2000); await js(pg, "1", 1500)
        conf('V2 no mesmo aparelho, abrir o feed de novo não baixa outra vez (cache local)', await js(pg, f"!!document.querySelector('.soc-foto[data-foto=\"{fid}\"] img')"))
        await pg.evaluate(f"__mockSet('fotos/{fid}', {json.dumps(guard)}); 1")
        await js(pg, f"socUiFotoAmpliar('{fid}'); 1", 800)
        S = await js(pg, "({ img: !!document.querySelector('.soc-foto-grande-img img'), txt: document.getElementById('modal-inner').innerText })")
        await pg.screenshot(path=os.path.join(tempfile.gettempdir(), 'rc304-ampliada.png'))
        conf('V3 ampliar mostra a foto e "A foto some em 48 horas"', S['img'] and 'some em 48 horas' in S['txt'], S)
        await js(pg, "closeModal(); 1")
        await como(pg, 'D'); await js(pg, "goTab('profile'); socAbrir('feed'); 1", 2500); await js(pg, "1", 1500)
        conf('V4 terceiro aparelho (outra seguidora) também vê', await js(pg, f"!!document.querySelector('.soc-foto[data-foto=\"{fid}\"] img')"))
        print('[B] bloqueio')
        await como(pg, 'C')
        r1 = await aguarda(pg, f"db.collection('fotos').doc('{fid}').get().then(d=>d.exists)")
        r2 = await aguarda(pg, "db.collection('fotos').limit(5).get().then(s=>s.size)")
        r3 = await aguarda(pg, f"socFotoDe('{fid}').then(x=>x === null ? 'nada' : 'viu')")
        conf('B1 bloqueado não abre a foto (direto ou pelo app); ninguém lista fotos', perm(r1) and perm(r2) and r3['r'] == 'nada', (r1, r2, r3))
        print('[L] limite diário, arquivos inválidos e burlas')
        await como(pg, 'A', aparelho_novo=False)
        hoje = await pg.evaluate("Math.floor(Date.now() / 86400000)")
        await pg.evaluate(f"__mockSet('limites/aluno1', Object.assign({{}}, __mockFS['limites/aluno1'], {{ fotoDia:{hoje}, fotoN:5 }})); 1"); await pg.clock.run_for(61000)
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-2)[0], '', { foto: 'data:image/webp;base64,' + 'A'.repeat(2000) }).then(p=>p.id)")
        conf('L1 6ª foto no mesmo dia: o app avisa e não publica', r['e'] == 'fotos-dia', r)
        await js(pg, "socUiEscolherAtividade(); 1", 1000)
        await pg.evaluate("window.__toasts = []; 1")
        await pg.set_input_files('#soc-foto-in', A['falsa']); await pg.clock.run_for(3000)
        S = await pg.evaluate("({ foto: !!window.__socFoto, msg: window.__toasts.join(' | ') })")
        conf('L2 arquivo que não é foto: recusado com aviso, nada é enviado', not S['foto'] and ('imagem' in S['msg'] or 'foto' in S['msg']), S)
        await js(pg, "closeModal(); 1")
        LOTE = """(()=>{ const b = db.batch(); const pid = '0000000000%s_x', fid = 'lote%s'; b.set(db.collection('limites').doc('aluno1'), { post: firebase.firestore.FieldValue.serverTimestamp(), fotoDia:%d, fotoN:%s, fotoUlt:%s }, { merge:true });
          b.set(db.collection('posts').doc(pid), { autor:'aluno1', nome:'Ana', usuario:'ana_a', tipo:'corrida', titulo:'X', resumo:{ km:1, min:5 }, legenda:'', em:Date.now(), criadoEm:Date.now(), leitores:[], publico:true, curtidas:[], fotoId:fid });
          b.set(db.collection('fotos').doc(fid), { img:%s, em: firebase.firestore.FieldValue.serverTimestamp(), pid, autor:'aluno1' });
          b.set(db.collection('fotosVencem').doc(fid), { em: Date.now() }); return b.commit().then(()=>'ok'); })()"""
        r1 = await aguarda(pg, LOTE % ('101', '1', hoje, '6', "fid", "'data:image/webp;base64,AAAA'"))
        await pg.evaluate(f"__mockSet('limites/aluno1', {{ fotoDia:{hoje - 1}, fotoN:5, fotoUlt:'x' }}); 1")
        r2 = await aguarda(pg, LOTE % ('102', '2', hoje, '1', "fid", "'data:image/webp;base64,' + 'A'.repeat(95000)"))
        r3 = await aguarda(pg, LOTE % ('103', '3', hoje, '1', "fid", "'data:text/html;base64,PHNjcmlwdD4='"))
        r4 = await aguarda(pg, LOTE % ('104', '4', hoje, '1', "fid", "'data:image/jpeg;base64,AAAA\" onerror=\"window.__xss=1'"))
        r5 = await aguarda(pg, LOTE % ('105', '5', hoje, '3', "fid", "'data:image/webp;base64,AAAA'"))
        r6 = await aguarda(pg, LOTE % ('106', '6', hoje, '1', "'outra'", "'data:image/webp;base64,AAAA'"))
        r7 = await aguarda(pg, "db.collection('limites').doc('aluno1').delete().then(()=>'ok')")
        r8 = await aguarda(pg, "db.collection('fotos').doc('avulsa').set({ img:'data:image/webp;base64,AAAA', em: firebase.firestore.FieldValue.serverTimestamp(), pid:'%s', autor:'aluno1' }).then(()=>'ok')" % pid)
        conf('L3 pular o app não adianta: 6ª foto, > 90 mil caracteres, não-imagem, código dentro da imagem, contador pulando, contador de outra foto, apagar limites, foto avulsa — tudo recusado',
             all(perm(x) for x in (r1, r2, r3, r4, r5, r6, r7, r8)), (r1, r2, r3, r4, r5, r6, r7, r8))
        r = await aguarda(pg, LOTE % ('107', '7', hoje, '1', "fid", "'data:image/webp;base64,AAAA'"))
        conf('L4 dia novo: o contador volta a 1 e a foto passa', r['r'] == 'ok', r)
        # imagem maliciosa gravada à força (sem regras) não roda no app de quem vê
        await pg.evaluate("""(()=>{ const t = Date.now(); const pid = String(9999999999999 - t).padStart(13,'0') + '_mal'; __mockSet('posts/' + pid, { autor:'aluno1', nome:'Ana', usuario:'ana_a', tipo:'corrida', titulo:'Mal', resumo:{ km:1, min:5 }, legenda:'', em:t, criadoEm:t, leitores:['bia'], publico:true, curtidas:[], fotoId:'mal' });
          __mockSet('fotos/mal', { img:'data:image/jpeg;base64,AAAA" onerror="window.__xss=1', em:{ __ts:true, seconds:Math.floor(t/1000), nanoseconds:0 }, pid, autor:'aluno1' });
          __mockSet('perfis/aluno1/foto/a', { img:'data:image/jpeg;base64,AA"); background:url("x', em:t, h:'z' }); })(); 1""")
        await como(pg, 'B'); await js(pg, "socRender(); 1", 2500); await js(pg, "1", 1500)
        S = await js(pg, "({ xss: window.__xss === 1, el: !!document.querySelector('.soc-foto[data-foto=\"mal\"] img'), av: [...document.querySelectorAll('.soc-av[data-av=\"aluno1\"]')].some(e=>e.classList.contains('soc-av-foto')) })")
        conf('L5 "imagem" com código gravada à força: o app não mostra e nada roda (foto e foto do perfil)', not S['xss'] and not S['el'] and not S['av'], S)
        await pg.evaluate("__mockSet('perfis/aluno1/foto/a', undefined); __mockSet('fotos/mal', undefined); 1")
        print('[F] foto do perfil')
        await como(pg, 'A', aparelho_novo=False)
        await pg.evaluate("""(()=>{ const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0,0,160,160); x.fillStyle = '#fff'; x.fillRect(40,40,80,80);
          state.user.profile = state.user.profile || {}; state.user.profile.photo = c.toDataURL('image/jpeg', 0.82); })(); 1""")
        await js(pg, "goTab('profile'); pfVista('cfg'); cfgIr('privacidade'); 1", 2500)
        S = await js(pg, "({ tem: !!document.getElementById('soc-av-on'), on: (document.getElementById('soc-av-on')||{}).checked, txt: (document.getElementById('cfg-soc-foto')||{}).innerText || '' })")
        conf('F1 opção "Foto do perfil na comunidade" (começa desligada)', S['tem'] and not S['on'] and 'bloqueou' in S['txt'], S)
        await js(pg, "document.getElementById('soc-av-on').click(); 1", 300); await aguarda(pg, "new Promise(ok=>setTimeout(()=>ok(1), 1500))")
        AV = await pg.evaluate("(()=>{ const d = __mockFS['perfis/aluno1/foto/a']; return d ? { n:d.img.length, ok: socImgValida(d.img, 16000) } : null; })()")
        conf('F2 ligada: foto do perfil reduzida (128 px, até 12 mil caracteres, só base64)', AV and AV['ok'] and AV['n'] <= 12000, AV)
        await pg.evaluate("pfVista('pf'); 1")
        await como(pg, 'B'); await js(pg, "goTab('profile'); socAbrir('feed'); 1", 3000); await js(pg, "1", 1200)
        S = await js(pg, "[...document.querySelectorAll('.soc-av[data-av=\"aluno1\"]')].map(e=>e.classList.contains('soc-av-foto'))")
        conf('F3 seguidora vê a foto no lugar das iniciais', S and all(S), S)
        await como(pg, 'C')
        r = await aguarda(pg, "db.collection('perfis').doc('aluno1').collection('foto').doc('a').get().then(d=>d.exists)")
        conf('F4 bloqueado não vê a foto do perfil', perm(r), r)
        await como(pg, 'A', aparelho_novo=False); await pg.evaluate("state.user.profile.photo = null; 1"); await aguarda(pg, "socFotoPerfilSincroniza().then(()=>1)")
        conf('F5 tirou a foto do perfil do app: a da comunidade sai também', await pg.evaluate("__mockFS['perfis/aluno1/foto/a'] === undefined"))
        print('[E] 48 horas, autora que não volta e limpeza por qualquer conta')
        # a Bia (aparelho com a foto no cache) — avança 49 h
        await como(pg, 'B', aparelho_novo=False); await js(pg, "socRender(); 1", 2000)
        tinha = await aguarda(pg, f"_sfLe('f:{fid}').then(c=>!!(c && c.img))")
        t0 = await pg.evaluate("Date.now()")
        await pg.evaluate("localStorage.setItem('mt_sf_coleta', String(Date.now() + 1e12)); 1")   # (teste) a limpeza da Bia fica parada; quem limpa é a Duda
        await pg.clock.set_system_time((await pg.evaluate("Date.now() + 47 * 3600e3")) / 1000)   # Playwright (Python) recebe SEGUNDOS
        r47 = await aguarda(pg, f"db.collection('fotos').doc('{fid}').get().then(d=>d.exists)")
        await js(pg, "socRender(); 1", 2500); await js(pg, "1", 1200)
        v47 = await js(pg, f"!!document.querySelector('.soc-foto[data-foto=\"{fid}\"] img')")
        conf('E-1 com 47 h a foto ainda abre no servidor e aparece no feed', r47['r'] is True and v47, (r47, v47))
        await pg.clock.set_system_time((await pg.evaluate("Date.now() + 2 * 3600e3")) / 1000)
        conf('E0 relógio do teste avançou exatamente 49 h', abs(await pg.evaluate("Date.now()") - t0 - 49 * 3600e3) < 120e3)
        r = await aguarda(pg, f"db.collection('fotos').doc('{fid}').get().then(d=>d.exists)")
        conf('E1 depois de 48 h o servidor não deixa ler a foto', perm(r), r)
        await js(pg, "socRender(); 1", 2500); await js(pg, "1", 1200)
        S = await js(pg, f"!!document.querySelector('.soc-foto[data-foto=\"{fid}\"]')")
        n = await aguarda(pg, "socFotosLimpaCache()")
        depois = await aguarda(pg, f"_sfLe('f:{fid}').then(c=>!!(c && c.img))")
        conf('E2 a foto guardada no aparelho também some: o feed não mostra e o cache apaga a vencida', tinha['r'] is True and not S and n['r'] >= 1 and depois['r'] is False, (tinha, S, n, depois))
        antes = await pg.evaluate(f"({{ foto: __mockFS['fotos/{fid}'] !== undefined, idx: __mockFS['fotosVencem/{fid}'] !== undefined }})")
        await pg.evaluate("localStorage.removeItem('mt_sf_coleta'); 1")
        await como(pg, 'D', aparelho_novo=False)          # Duda: outra conta qualquer; a Ana NÃO abre o app
        await aguarda(pg, "new Promise(ok=>setTimeout(()=>ok(1), 3000))")   # a limpeza roda sozinha ao abrir a comunidade
        S = await pg.evaluate(f"({{ foto: __mockFS['fotos/{fid}'] !== undefined, idx: __mockFS['fotosVencem/{fid}'] !== undefined, post: __mockFS['posts/{pid}'] !== undefined }})")
        conf('E3 autora que nunca volta: ao abrir a comunidade, OUTRA conta apaga sozinha a foto vencida e o índice; a publicação fica', antes['foto'] and antes['idx'] and not S['foto'] and not S['idx'] and S['post'], (antes, S))
        nv2 = await aguarda(pg, "socFotosColeta()")
        conf('E4 a limpeza roda no máximo 1× a cada 6 h por aparelho (não gasta leituras à toa)', nv2['r'] == 0, nv2)
        print('[I] interruptor global e exclusão')
        await como(pg, 'A', aparelho_novo=False); await pg.clock.run_for(61000)
        await pg.evaluate("__mockSet('config/comunidade', { fotos:false }); MTF.cfg = null; 1")
        await js(pg, "socUiEscolherAtividade(); 1", 1200)
        S1 = await js(pg, "document.getElementById('soc-foto-op').hidden"); await js(pg, "closeModal(); 1")
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-1)[0], '', { foto: 'data:image/webp;base64,' + 'A'.repeat(2000) }).then(p=>p.id)")
        await pg.evaluate("""(()=>{ const t = Date.now(); const pid = String(9999999999999 - t).padStart(13,'0') + '_nova'; __mockSet('posts/' + pid, { autor:'aluno1', nome:'Ana', usuario:'ana_a', tipo:'corrida', titulo:'Nova', resumo:{ km:5, min:30 }, legenda:'', em:t, criadoEm:t, leitores:['bia'], publico:true, curtidas:[], fotoId:'nova' });
          __mockSet('fotos/nova', { img:'data:image/webp;base64,AAAA', em:{ __ts:true, seconds:Math.floor(t/1000), nanoseconds:0 }, pid, autor:'aluno1' }); window.__novaPid = pid; })(); 1""")
        await como(pg, 'B'); await js(pg, "socRender(); 1", 2500); await js(pg, "1", 1200)
        S2 = await js(pg, "!!document.querySelector('.soc-foto[data-foto=\"nova\"] img')")
        r2 = await aguarda(pg, "db.collection('fotos').doc('nova').get().then(d=>d.exists)")
        conf('I1 interruptor desligado: some o botão, o app não envia nem baixa, e o servidor recusa envio e leitura', S1 is True and perm(r) and S2 is False and perm(r2), (S1, r, S2, r2))
        await pg.evaluate("__mockSet('config/comunidade', undefined); MTF.cfg = null; 1")
        await como(pg, 'A', aparelho_novo=False)
        nova = await pg.evaluate("window.__novaPid")
        await pg.evaluate("__mockSet('fotosVencem/nova', { em: Date.now() }); 1")
        await aguarda(pg, f"socApagarPost('{nova}').then(()=>1)")
        conf('I2 apagar a publicação apaga a foto e o índice', await pg.evaluate(f"__mockFS['posts/{nova}'] === undefined && __mockFS['fotos/nova'] === undefined && __mockFS['fotosVencem/nova'] === undefined"))
        await pg.evaluate("__mockSet('perfis/aluno1/foto/a', { img:'data:image/webp;base64,AAAA', em:Date.now(), h:'x' }); 1")
        await pg.clock.run_for(61000)
        r = await aguarda(pg, "socCompartilhar(mtHist().slice(-1)[0], '', { foto: 'data:image/webp;base64,' + 'A'.repeat(2000) }).then(p=>p.id)")
        await aguarda(pg, "socApagarTudo().then(()=>1)")
        S = await pg.evaluate("({ av: __mockFS['perfis/aluno1/foto/a'] !== undefined, fotos: Object.keys(__mockFS).filter(k=>/^fotos\\/[^/]+$/.test(k) && __mockFS[k].autor === 'aluno1').length, idx: Object.keys(__mockFS).filter(k=>/^fotosVencem\\//.test(k)).length, lim: __mockFS['limites/aluno1'] !== undefined })")
        conf('I3 sair da comunidade apaga a foto do perfil, as fotos e os índices (o contador de limites fica, sem dado pessoal)', r['r'] and not S['av'] and S['fotos'] == 0 and S['idx'] == 0 and S['lim'], (r, S))
        conf('I4 sem erros de página', not err, err)
        await b.close()
    print('\nmedidas:', json.dumps({k: v['info'] | {'caracteres': v['n']} for k, v in medidas.items() if v.get('info')}, ensure_ascii=False))
    print(f'\nRC 30.4 fotos: {ok} ok / {len(falhas)} falha(s)')
    for f in falhas: print('  -', f)
    sys.exit(1 if falhas else 0)
asyncio.run(main())
