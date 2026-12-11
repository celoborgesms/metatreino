// ============================================================================================
// RC 30.3 → RC 30.4 — FOTOS NA COMUNIDADE SEM PAGAR NADA (sem Storage, sem plano Blaze)
// A foto é reduzida NO APARELHO e guardada no próprio Firestore:
//   fotos/{fid}          { img: data URL WebP (ou JPEG), em: horário do servidor, pid, autor }   (publicação: fotoId = fid)
//   fotosVencem/{fid}    { em: milissegundos }   ← índice sem dado pessoal, só para a limpeza
//   perfis/{uid}/foto/a  { img: data URL ~128 px, em, h }                                        (foto do perfil, opcional)
// Qualidade (RC 30.4): lado maior 800 px; qualidade escolhida por busca binária (0,42–0,86) para caber em 80 mil
// caracteres (~60 KB); WebP quando o aparelho gera (Android), senão JPEG; redução em etapas (mais nítida).
// Prazo (RC 30.4): 48 HORAS em tudo — regras, feed, ampliação, cache e limpeza (SOC_FOTO_HORAS).
// Limpeza confiável sem TTL (TTL do Firestore é pago): QUALQUER aparelho com a comunidade aberta, no máximo 1× a cada
// 6 h, lista até 20 fotos vencidas no índice e apaga foto + índice. Não depende de a autora voltar ao app.
// Segurança (RC 30.4): toda imagem (do servidor ou do cache) passa por socImgValida (só base64 de WebP/JPEG) e entra
// na tela por DOM (img.src), nunca por texto HTML — uma "imagem" com código dentro não roda.
// Interruptor: config/comunidade { fotos:false } (o administrador cria no Console) — o app para de enviar e de baixar,
// e as regras também recusam envio e leitura.
// ============================================================================================
const SOC_FOTO_HORAS = 48, SOC_FOTO_VIDA = SOC_FOTO_HORAS * 3600e3;
const SOC_FOTO_LADO = 800, SOC_FOTO_MAX = 80000, SOC_FOTO_DIA_MAX = 5;     // regra no servidor: até 90 mil caracteres
const SOC_AV_LADO = 128, SOC_AV_MAX = 12000;                               // regra no servidor: até 16 mil caracteres
const MTF = { cfg:null, av:new Map(), pend:new Map(), io:null };
if(typeof MTC_ICO === 'object') MTC_ICO.camera = '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
const _SF_RE = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
function socImgValida(v, max){ return typeof v === 'string' && v.length <= (max || 90000) && _SF_RE.test(v); }

// ---------- interruptor (config/comunidade.fotos) ----------
async function socFotosLigadas(){
  if(MTF.cfg) return MTF.cfg.fotos !== false;
  try{ const d = await db.collection('config').doc('comunidade').get(); MTF.cfg = d.exists ? (d.data() || {}) : {}; }catch(e){ MTF.cfg = {}; }
  return MTF.cfg.fotos !== false;
}

// ---------- reduzir a imagem no aparelho ----------
let _sfWebp = null;
function _sfWebpOk(){ if(_sfWebp === null){ try{ const c = document.createElement('canvas'); c.width = c.height = 2; _sfWebp = c.toDataURL('image/webp', 0.8).indexOf('data:image/webp') === 0; }catch(e){ _sfWebp = false; } } return _sfWebp; }
function _sfImg(src){ return new Promise((ok, erro)=>{ const i = new Image(); i.onload = ()=>ok(i); i.onerror = ()=>erro(Object.assign(new Error('imagem'), { code:'foto-invalida' })); i.src = src; }); }
function _sfTela(w, h){ const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return c; }
// reduz pela metade enquanto der (fica mais nítido que reduzir 4–5× de uma vez) e termina no tamanho exato
function _sfDesenha(img, sx, sy, sw, sh, w, h){
  let src = img, x = sx, y = sy, cw = sw, ch = sh;
  while(cw / 2 >= w && ch / 2 >= h){ const c = _sfTela(cw / 2, ch / 2); c.getContext('2d').drawImage(src, x, y, cw, ch, 0, 0, c.width, c.height); src = c; x = 0; y = 0; cw = c.width; ch = c.height; }
  const f = _sfTela(w, h); const g = f.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, f.width, f.height); g.drawImage(src, x, y, cw, ch, 0, 0, f.width, f.height);
  return f;
}
// devolve { img, q, w, h, tipo }: a MAIOR qualidade que cabe no limite (busca binária), WebP se o aparelho gera
async function socReduzFoto(src, lado, alvo, quadrada){
  const img = await _sfImg(src);
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  if(!W || !H) throw Object.assign(new Error('imagem'), { code:'foto-invalida' });
  const tipo = _sfWebpOk() ? 'image/webp' : 'image/jpeg';
  let L = lado;
  for(let t = 0; t < 5; t++){
    let sx = 0, sy = 0, sw = W, sh = H, w, h;
    if(quadrada){ const q = Math.min(W, H); sx = (W - q) / 2; sy = (H - q) / 2; sw = sh = q; w = h = Math.min(L, q); }
    else { const k = Math.min(1, L / Math.max(W, H)); w = Math.max(1, Math.round(W * k)); h = Math.max(1, Math.round(H * k)); }
    const c = _sfDesenha(img, sx, sy, sw, sh, w, h);
    let d = c.toDataURL(tipo, 0.86);
    if(d.length <= alvo) return { img:d, q:0.86, w, h, tipo };
    let lo = 0.42, hi = 0.86, melhor = null;
    for(let i = 0; i < 6; i++){ const m = (lo + hi) / 2; d = c.toDataURL(tipo, m); if(d.length <= alvo){ melhor = { img:d, q:m }; lo = m; } else hi = m; }
    if(!melhor){ d = c.toDataURL(tipo, 0.42); if(d.length <= alvo) melhor = { img:d, q:0.42 }; }
    if(melhor && socImgValida(melhor.img, alvo)) return Object.assign(melhor, { w, h, tipo });
    L = Math.round(L * 0.82);
  }
  throw Object.assign(new Error('foto grande demais'), { code:'foto-grande' });
}
function _socHash(s){ let h = 0; s = String(s || ''); for(let i = 0; i < s.length; i += 5) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length.toString(36); }

// ---------- cache local (IndexedDB): foto da publicação até vencer; foto do perfil 1 dia (6 h se não tem) ----------
let _sfDb = null;
function _sfDB(){ if(_sfDb) return _sfDb; _sfDb = new Promise((ok, erro)=>{ try{ const r = indexedDB.open('mt-soc-fotos', 1); r.onupgradeneeded = ()=>r.result.createObjectStore('f'); r.onsuccess = ()=>ok(r.result); r.onerror = ()=>erro(r.error); }catch(e){ erro(e); } }); _sfDb.catch(()=>{ _sfDb = null; }); return _sfDb; }
async function _sfLe(k){ try{ const d = await _sfDB(); return await new Promise(ok=>{ const q = d.transaction('f').objectStore('f').get(k); q.onsuccess = ()=>ok(q.result || null); q.onerror = ()=>ok(null); }); }catch(e){ return null; } }
async function _sfGrava(k, v){ try{ const d = await _sfDB(); await new Promise(ok=>{ const tx = d.transaction('f', 'readwrite'); tx.objectStore('f').put(v, k); tx.oncomplete = ok; tx.onerror = ok; }); }catch(e){} }
async function _sfApaga(k){ try{ const d = await _sfDB(); await new Promise(ok=>{ const tx = d.transaction('f', 'readwrite'); tx.objectStore('f').delete(k); tx.oncomplete = ok; tx.onerror = ok; }); }catch(e){} }
// tira do aparelho as fotos vencidas (e qualquer coisa estranha); devolve quantas saíram
async function socFotosLimpaCache(){
  let n = 0;
  try{ const d = await _sfDB(); const agora = Date.now();
    await new Promise(ok=>{ const tx = d.transaction('f', 'readwrite'); const cur = tx.objectStore('f').openCursor();
      cur.onsuccess = ()=>{ const c = cur.result; if(!c) return; const v = c.value || {}; const k = String(c.key);
        const velha = k.startsWith('f:') ? (agora - (+v.criado || 0) > SOC_FOTO_VIDA || (v.img && !socImgValida(v.img))) : (agora - (+v.t || 0) > 2 * 864e5);
        if(velha){ c.delete(); n++; } c.continue(); };
      tx.oncomplete = ok; tx.onerror = ok; }); }catch(e){}
  return n;
}
function socFotoGuardaLocal(fid, img){ return _sfGrava('f:' + fid, { img, criado:Date.now() }); }

// ---------- foto da publicação ----------
const _socFotoViva = criado=>Date.now() - (+criado || 0) < SOC_FOTO_VIDA;
function socFotoHTML(p){
  if(!p.fotoId || !_socFotoViva(p.criadoEm)) return '';
  return `<button type="button" class="soc-foto" data-foto="${mtEsc(p.fotoId)}" data-criado="${+p.criadoEm || 0}" aria-label="Ver a foto" onclick="socUiFotoAmpliar(this.dataset.foto)"><span class="soc-foto-carr">Carregando a foto…</span></button>`;
}
async function socFotoDe(fid, criado){
  if(!fid) return null;
  const c = await _sfLe('f:' + fid);
  if(c && c.img){ if(socImgValida(c.img) && _socFotoViva(c.criado || criado)) return c.img; await _sfApaga('f:' + fid); return null; }
  if(criado && !_socFotoViva(criado)) return null;
  if(!(await socFotosLigadas())) return null;
  if(MTF.pend.has('f:' + fid)) return MTF.pend.get('f:' + fid);
  const pr = db.collection('fotos').doc(fid).get()
    .then(d=>{ const img = d.exists ? (d.data() || {}).img : null; if(!socImgValida(img)) return null;
      _sfGrava('f:' + fid, { img, criado: +criado || Date.now() }); return img; })
    .catch(()=>null).finally(()=>MTF.pend.delete('f:' + fid));
  MTF.pend.set('f:' + fid, pr); return pr;
}
async function _socFotoMostra(el){
  if(el.dataset.ok) return; el.dataset.ok = '1';
  const img = await socFotoDe(el.dataset.foto, +el.dataset.criado);
  if(!img){ el.remove(); return; }
  const im = document.createElement('img'); im.alt = 'Foto da atividade'; im.decoding = 'async'; im.src = img;
  el.replaceChildren(im);
}
function _sfFaltaTxt(criado){
  if(!criado) return '';
  const h = Math.ceil((+criado + SOC_FOTO_VIDA - Date.now()) / 3600e3);
  return h <= 1 ? 'A foto some em menos de 1 hora.' : `A foto some em ${h} horas.`;
}
async function socUiFotoAmpliar(fid){
  const el = document.querySelector(`.soc-foto[data-foto="${CSS.escape(String(fid || ''))}"]`); const criado = el ? +el.dataset.criado : 0;
  const img = await socFotoDe(fid, criado); if(!img) return;
  $('modal-inner').innerHTML = `<div class="soc-modal soc-foto-grande"><div class="soc-foto-grande-img"></div><p class="soc-p">${_sfFaltaTxt(criado)}</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`;
  const im = document.createElement('img'); im.alt = 'Foto da atividade'; im.src = img; $('modal-inner').querySelector('.soc-foto-grande-img').appendChild(im);
  $('modal-back').classList.add('on');
}
// apaga a foto de uma publicação e o índice (autora); se a foto já não existe, apaga só o índice
async function socFotoApagar(fid){
  if(!fid) return;
  try{ const b = db.batch(); b.delete(db.collection('fotosVencem').doc(fid)); b.delete(db.collection('fotos').doc(fid)); await b.commit(); }
  catch(e){ try{ await db.collection('fotosVencem').doc(fid).delete(); }catch(_){} }
  await _sfApaga('f:' + fid);
}

// ---------- limpeza das fotos vencidas de TODO MUNDO (qualquer aparelho, no máx. 1× a cada 6 h, até 20 por vez) ----------
async function socFotosColeta(forcar){
  const uid = socUid(); if(!uid || !MTC.perfil) return 0;
  const k = 'mt_sf_coleta';
  if(!forcar && Date.now() - +(localStorage.getItem(k) || 0) < 6 * 3600e3) return 0;
  try{ localStorage.setItem(k, String(Date.now())); }catch(e){}
  let s; try{ s = await db.collection('fotosVencem').where('em', '<', Date.now() - SOC_FOTO_VIDA - 600000).limit(20).get(); }catch(e){ return 0; }
  let n = 0;
  for(const d of s.docs){
    try{ const b = db.batch(); b.delete(db.collection('fotos').doc(d.id)); b.delete(d.ref); await b.commit(); n++; }
    catch(e){ try{ await d.ref.delete(); n++; }catch(_){} }       // a foto já tinha saído: tira só o índice
  }
  return n;
}

// ---------- foto do perfil ----------
async function socAvatarFoto(uid){
  if(!uid) return null;
  if(MTF.av.has(uid)) return MTF.av.get(uid);
  const c = await _sfLe('a:' + uid);
  if(c && Date.now() - (+c.t || 0) < (c.img ? 864e5 : 6 * 3600e3) && (!c.img || socImgValida(c.img, 16000))){ MTF.av.set(uid, c.img || null); return c.img || null; }
  if(MTF.pend.has('a:' + uid)) return MTF.pend.get('a:' + uid);
  const pr = db.collection('perfis').doc(uid).collection('foto').doc('a').get()
    .then(d=>{ let img = d.exists ? (d.data() || {}).img || null : null; if(img && !socImgValida(img, 16000)) img = null;
      MTF.av.set(uid, img); _sfGrava('a:' + uid, { img, t:Date.now() }); return img; })
    .catch(()=>{ MTF.av.set(uid, null); return null; }).finally(()=>MTF.pend.delete('a:' + uid));
  MTF.pend.set('a:' + uid, pr); return pr;
}
async function _socAvMostra(el){
  if(el.dataset.ok) return; el.dataset.ok = '1';
  const img = await socAvatarFoto(el.dataset.av); if(!img || !socImgValida(img, 16000)) return;
  el.style.backgroundImage = 'url("' + img + '")'; el.classList.add('soc-av-foto');
}
function _socFotoLocal(){ try{ return ((state.user || {}).profile || {}).photo || null; }catch(e){ return null; } }
async function socFotoPerfilLigar(on){
  const uid = socUid(); if(!uid || !MTC.perfil) throw Object.assign(new Error('sem perfil'), { code:'sem-perfil' });
  const ref = db.collection('perfis').doc(uid).collection('foto').doc('a');
  if(!on){ await ref.delete(); MTF.av.set(uid, null); await _sfGrava('a:' + uid, { img:null, t:Date.now() }); return null; }
  const ph = _socFotoLocal(); if(!ph) throw Object.assign(new Error('sem foto'), { code:'sem-foto' });
  const R = await socReduzFoto(ph, SOC_AV_LADO, SOC_AV_MAX, true);
  await ref.set({ img:R.img, em:Date.now(), h:_socHash(ph) });
  MTF.av.set(uid, R.img); await _sfGrava('a:' + uid, { img:R.img, t:Date.now() });
  return R.img;
}
// se a pessoa trocou (ou tirou) a foto do perfil do app, a da comunidade acompanha (1× por sessão)
async function socFotoPerfilSincroniza(){
  const uid = socUid(); if(!uid || !MTC.perfil || MTF._sincUid === uid) return; MTF._sincUid = uid;
  try{ const d = await db.collection('perfis').doc(uid).collection('foto').doc('a').get(); if(!d.exists) return;
    const ph = _socFotoLocal(); if(!ph){ await socFotoPerfilLigar(false); return; }
    if((d.data() || {}).h !== _socHash(ph)) await socFotoPerfilLigar(true); else MTF.av.set(uid, (d.data() || {}).img || null);
  }catch(e){}
}

// ---------- carregar só o que aparece na tela ----------
function _socFotosVarre(){
  const fotos = document.querySelectorAll('.soc-foto[data-foto]:not([data-ok]):not([data-obs])');
  if(fotos.length){
    if(!MTF.io && 'IntersectionObserver' in window) MTF.io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ MTF.io.unobserve(e.target); _socFotoMostra(e.target); } }), { rootMargin:'300px 0px' });
    fotos.forEach(el=>{ el.dataset.obs = '1'; if(MTF.io) MTF.io.observe(el); else _socFotoMostra(el); });
  }
  document.querySelectorAll('.soc-av[data-av]:not([data-ok])').forEach(el=>{ if(el.dataset.av) _socAvMostra(el); else el.dataset.ok = '1'; });
}
(function(){
  let t = null;
  const mo = new MutationObserver(()=>{ if(t) return; t = setTimeout(()=>{ t = null; try{ _socFotosVarre(); }catch(e){} }, 120); });
  const liga = ()=>{ try{ mo.observe(document.body, { childList:true, subtree:true }); }catch(e){} };
  if(document.body) liga(); else document.addEventListener('DOMContentLoaded', liga);
})();
// ao carregar a comunidade: foto do perfil acompanha a do app, limpeza das vencidas (de todos) e do cache
mtGancho('socCarregar', { depois(){ setTimeout(()=>{ if(!MTC.perfil) return; socFotoPerfilSincroniza(); socFotosColeta().catch(()=>{}); if(!MTF._cacheLimpo){ MTF._cacheLimpo = true; socFotosLimpaCache(); } }, 1500); } });

// ---------- interface: escolher a foto ao compartilhar ----------
async function socUiFotoOp(){ const box = $('soc-foto-op'); if(!box) return; box.hidden = !(await socFotosLigadas()); _socUiFotoPrev(); }
function socUiFotoEscolher(){ const i = $('soc-foto-in'); if(i){ i.value = ''; i.click(); } }
async function socUiFotoPronta(ev){
  const f = ev && ev.target && ev.target.files && ev.target.files[0]; if(!f) return;
  if(f.type && !/^image\//.test(f.type)){ toast('Escolha uma foto (imagem).'); return; }
  if(f.size > 40 * 1048576){ toast('Essa imagem é grande demais (mais de 40 MB).'); return; }
  const bt = $('soc-foto-bt'); if(bt) bt.disabled = true;
  let url = null;
  try{ url = URL.createObjectURL(f); const R = await socReduzFoto(url, SOC_FOTO_LADO, SOC_FOTO_MAX, false); window.__socFoto = R.img; window.__socFotoInfo = { w:R.w, h:R.h, q:Math.round(R.q * 100), tipo:R.tipo, n:R.img.length }; }
  catch(e){ window.__socFoto = null; toast(e.code === 'foto-grande' ? 'Não consegui reduzir essa foto. Tente outra.' : 'Não consegui abrir essa imagem. Escolha uma foto (JPG, PNG, WebP…).'); }
  finally{ if(url) URL.revokeObjectURL(url); if(bt) bt.disabled = false; }
  _socUiFotoPrev();
}
function socUiFotoTirar(){ window.__socFoto = null; _socUiFotoPrev(); }
function _socUiFotoPrev(){
  const p = $('soc-foto-prev'), bt = $('soc-foto-bt'); if(!p) return;
  const f = window.__socFoto;
  if(f && socImgValida(f, SOC_FOTO_MAX)){
    p.innerHTML = `<div class="soc-foto-prev"><button type="button" class="soc-ib" aria-label="Tirar a foto" onclick="socUiFotoTirar()">${socSvg('lixo')}</button></div>`;
    const im = document.createElement('img'); im.alt = 'Foto escolhida'; im.src = f; p.firstChild.prepend(im);
  } else p.innerHTML = '';
  if(bt) bt.hidden = !!f;
}

// ---------- interface: foto do perfil (Configurações › Privacidade e comunidade) ----------
async function socUiFotoPerfilLinha(){
  const box = $('cfg-soc-foto'); if(!box || !MTC.perfil) return;
  const uid = socUid(); const temLocal = !!_socFotoLocal();
  let on = false; try{ on = !!(await socAvatarFoto(uid)); }catch(e){}
  box.innerHTML = `<label class="pf-toggle-row"><span><b>Foto do perfil na comunidade</b><small>${temLocal
      ? 'Mostra a foto do seu perfil (bem pequena) ao lado do seu nome. Qualquer pessoa da comunidade vê; quem você bloqueou, não.'
      : 'Coloque uma foto em Conta › Editar dados pessoais para poder usar aqui.'}</small></span><input type="checkbox" id="soc-av-on" ${on ? 'checked' : ''} ${temLocal || on ? '' : 'disabled'} onchange="socUiFotoPerfil(this)"></label>`;
}
async function socUiFotoPerfil(el){
  const v = el.checked; el.disabled = true;
  try{ await socFotoPerfilLigar(v); toast(v ? 'Foto do perfil na comunidade' : 'Foto do perfil tirada da comunidade'); }
  catch(e){ el.checked = !v; toast(e.code === 'sem-foto' ? 'Coloque uma foto no seu perfil primeiro.' : _socErro(e)); }
  el.disabled = false; document.querySelectorAll(`.soc-av[data-av="${CSS.escape(socUid() || '')}"]`).forEach(a=>{ delete a.dataset.ok; a.classList.remove('soc-av-foto'); a.style.backgroundImage = ''; });
  _socFotosVarre();
}
mtGancho('cfgSocial', { depois(){ Promise.resolve().then(()=>{ const b = $('cfg-social'); if(!b || !MTC.perfil) return;
  if(!$('cfg-soc-foto')){ const priv = b.querySelector('.pf-toggle-row'); const d = document.createElement('div'); d.id = 'cfg-soc-foto'; if(priv) priv.after(d); else b.prepend(d); }
  socUiFotoPerfilLinha(); }); } });

(function(){ if(document.getElementById('rc303-fotos-css')) return; const s = document.createElement('style'); s.id = 'rc303-fotos-css';
s.textContent = `
.soc-av.soc-av-foto{background-size:cover;background-position:center;color:transparent}
.soc-foto{display:block;width:100%;margin:8px 0 2px;padding:0;border:0;border-radius:14px;overflow:hidden;background:var(--surface-2);cursor:zoom-in;min-height:120px}
.soc-foto img{display:block;width:100%;height:auto;max-height:440px;object-fit:cover}
.soc-foto-carr{display:grid;place-items:center;min-height:120px;font-size:12.5px;color:var(--text-dim)}
.soc-foto-op{margin:10px 0 2px}.soc-foto-op small{display:block;margin-top:6px;font-size:12px;color:var(--text-dim)}
.soc-foto-op .btn{display:flex;align-items:center;justify-content:center;gap:8px}.soc-foto-op .btn[hidden]{display:none}.soc-foto-op .btn .soc-ic{width:18px;height:18px}
.soc-foto-prev{position:relative;border-radius:14px;overflow:hidden}.soc-foto-prev img{display:block;width:100%;max-height:260px;object-fit:cover}
.soc-foto-prev .soc-ib{position:absolute;top:8px;right:8px;background:rgba(0,0,0,.55);color:#fff;border-radius:50%}
.soc-foto-grande-img img{display:block;width:100%;border-radius:14px;margin-bottom:8px}`;
document.head.appendChild(s); })();
Object.assign(window, { socImgValida, socFotosLigadas, socReduzFoto, socFotoHTML, socFotoDe, socUiFotoAmpliar, socFotoApagar, socFotosColeta, socFotosLimpaCache,
  socAvatarFoto, socFotoPerfilLigar, socFotoPerfilSincroniza, socUiFotoOp, socUiFotoEscolher, socUiFotoPronta, socUiFotoTirar, socUiFotoPerfil, socUiFotoPerfilLinha, socFotoGuardaLocal });
