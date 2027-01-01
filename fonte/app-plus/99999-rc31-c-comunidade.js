// ============================================================================================
// RC 31 (parte C) — COMUNIDADE: publicação livre, expiração de 48 h da PUBLICAÇÃO inteira,
// respostas, curtida em comentário, notificações internas e moderação.
//
// O que já existia (RC 29.2–30.4) e foi PRESERVADO: seguir/privado/bloqueio, feed paginado,
// curtida na publicação (arrayUnion/arrayRemove = idempotente), comentários simples, foto
// reduzida no aparelho com vida de 48 h e limpeza oportunista das fotos vencidas.
// O furo corrigido: só a FOTO expirava; a publicação ficava no feed por dias. Agora toda
// publicação da comunidade é temporária: criadoEm + expiraEm (= criadoEm + 48 h), o feed
// nunca mostra vencida (inclusive as antigas sem expiraEm) e a limpeza apaga as vencidas
// que as regras permitem apagar (as próprias sempre; as de terceiros após 48 h, com as
// regras RC31 — sem elas, a ocultação no feed continua valendo e nada quebra).
// Dados novos (retrocompatíveis, regras em firestore-regras-completas-rc31.rules):
//   posts/{id}            + expiraEm, tipo 'livre' (foto e/ou texto, sem treino)
//   posts/{id}/comentarios/{cid} + parentId (resposta), curtidas:[uids]
//   perfis/{uid}/notificacoes/{nid} { tipo, de, deNome, deUsuario, post, com, trecho, em, lida }
// ============================================================================================
(function(){
  if(typeof socFeed !== 'function' || typeof MT31 === 'undefined') return;
  const _feed0 = socFeed, _verPerfil0 = socVerPerfil, _postHTML0 = _socPostHTML,
        _compartilhar0 = socCompartilhar, _curtir0 = socCurtir, _comentar0 = socComentar,
        _render0 = socRender, _apagarTudo0 = socApagarTudo;
  MTC_ICO.sino = '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>';
  MTC_ICO.livre = '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4 3.5 3L16 13l4 3.5"/>';

  // ---------- notificações ----------
  const _notifRef = (uid, nid)=>db.collection('perfis').doc(uid).collection('notificacoes').doc(nid);
  async function soc31Notificar(dest, tipo, postId, comId, trecho){
    const uid = socUid();
    if(!MT31.deveNotificar(dest, uid)) return false;
    const nid = MT31.notifId(tipo, postId, uid, comId);
    try{
      await socEnvia(()=>_notifRef(dest, nid).set({ tipo, de:uid,
        deNome: MTC.perfil ? MTC.perfil.nome : _socNomeExib(),
        deUsuario: MTC.perfil ? MTC.perfil.usuario : '',
        post: String(postId || ''), com: String(comId || ''),
        trecho: String(trecho || '').slice(0, 80),
        em: _socFV().serverTimestamp(), lida:false }));
      return true;
    }catch(e){ return false; }   // regras antigas sem notificações: a ação principal já valeu
  }
  async function soc31Desnotificar(dest, tipo, postId, comId){
    const uid = socUid(); if(!dest || dest === uid) return;
    try{ await _notifRef(dest, MT31.notifId(tipo, postId, uid, comId)).delete(); }catch(e){}
  }
  const _emMs = v=> v && v.toMillis ? v.toMillis() : (+v || 0);
  async function soc31Notificacoes(){
    const uid = socUid(); if(!uid) return [];
    // RC 36.32: as 50 MAIS NOVAS. Sem ordem, vinham as 50 primeiras pelo nome do documento e as novas sumiam
    const s = await db.collection('perfis').doc(uid).collection('notificacoes').orderBy('em', 'desc').limit(50).get();
    const B = await socBloqueadosIds();
    return s.docs.map(d=>Object.assign({ id:d.id }, d.data(), { emMs:_emMs(d.data().em) })).filter(n=>!B.has(n.de))
      .sort((a,b)=>b.emMs - a.emMs);
  }
  async function soc31NotifBadge(){
    try{ const L = await window.soc31Notificacoes(); MTC._notifN = MT31.naoLidas(L); soc31LimpaNotif().catch(()=>{}); return MTC._notifN; }
    catch(e){ MTC._notifN = 0; return 0; }
  }

  // publicação some em 48 h, então aviso com mais de 14 dias não leva a lugar nenhum: apaga até 20, uma vez por dia
  async function soc31LimpaNotif(){
    const uid = socUid(), k = 'mt_notif_limpa_' + uid; if(!uid || Date.now() - (+localStorage.getItem(k) || 0) < 86400000) return 0;
    localStorage.setItem(k, String(Date.now()));
    const s = await db.collection('perfis').doc(uid).collection('notificacoes').orderBy('em', 'asc').limit(20).get();
    const V = s.docs.filter(d=>{ const t = _emMs(d.data().em); return t && t < Date.now() - 14 * 86400000; }); if(!V.length) return 0;
    const b = db.batch(); V.forEach(d=>b.delete(d.ref)); await socEnvia(()=>b.commit()); return V.length;
  }

  // ---------- expiração: feed/perfil nunca mostram vencida; limpeza oportunista ----------
  // "leitores" é escrito por quem publica: sem isto, um estranho poderia se colocar no feed de qualquer pessoa.
  // Sem conseguir ler a lista (ou com ela no limite de 500), mostra como veio.
  async function soc31SoDeQuemSigo(posts){
    try{
      const uid = socUid(); if(!MTC.perfil || !posts.some(p=>p.autor !== uid)) return posts;
      let sigo = (await socListas()).seguindo || [];
      if(posts.some(p=>p.autor !== uid && !sigo.some(x=>x.alvo === p.autor))) sigo = (await socListas(true)).seguindo || [];   // segui agora em outro aparelho
      if(sigo.length >= 500) return posts;
      const S = new Set(sigo.map(x=>x.alvo)); return posts.filter(p=>p.autor === uid || S.has(p.autor));
    }catch(e){ return posts; }
  }
  socFeed = async function(cursor){
    const out = await _feed0(cursor);
    const vivos = await soc31SoDeQuemSigo(MT31.filtrarVivos(out));
    vivos.cursor = out.cursor; vivos.ultimo = out.ultimo;
    soc31ColetaPosts(out.filter(p=>MT31.postApagavel(p))).catch(()=>{});
    return vivos;
  };
  socVerPerfil = async function(alvo){
    const R = await _verPerfil0(alvo);
    if(R && R.posts) R.posts = MT31.filtrarVivos(R.posts);
    return R;
  };
  // Apaga publicações vencidas encontradas (foto + comentários + post). Só tenta o que as
  // regras podem permitir: as próprias sempre; as de terceiros só depois de 48 h (RC31).
  // Falha de permissão (regras antigas) é silenciosa: a publicação já está oculta do feed.
  let _coletaRodando = false;
  async function soc31ColetaPosts(vencidas){
    if(_coletaRodando || !vencidas || !vencidas.length) return 0;
    _coletaRodando = true; let n = 0;
    try{
      for(const p of vencidas.slice(0, 10)){
        try{
          if(p.fotoId && typeof socFotoApagar === 'function') await socFotoApagar(p.fotoId);
          try{ await _socApagaComentarios(p.id); }catch(e){}
          await db.collection('posts').doc(p.id).delete(); n++;
        }catch(e){ /* sem permissão nas regras atuais: fica oculta até o autor/admin limpar */ }
      }
    } finally { _coletaRodando = false; }
    return n;
  }
  // Varredura das MINHAS vencidas (sempre permitida) ao abrir a comunidade, 1× por sessão.
  async function soc31LimpaMinhasVencidas(){
    if(MTC._limpouVencidas) return 0; MTC._limpouVencidas = true;
    try{ const docs = await _socMeusPostsRefs(30);
      const vencidas = docs.map(d=>Object.assign({ id:d.id }, d.data())).filter(p=>MT31.postApagavel(p));
      const n = await soc31ColetaPosts(vencidas);
      if(n){ MTC.cacheEm = 0; try{ await _socVitrine(); }catch(e){} }
      return n;
    }catch(e){ return 0; }
  }

  // ---------- publicar: treino (existente, agora com expiraEm) e livre (novo) ----------
  // O socCompartilhar original grava sem expiraEm; interceptamos o batch? Não: envolvemos a
  // criação gravando expiraEm logo depois seria uma 2ª escrita e as regras antigas recusam o
  // campo. Em vez disso, a expiração vale por criadoEm+48h em todo o app (parte A) e os
  // posts novos do fluxo livre já nascem com expiraEm. Com as regras RC31, o campo é aceito
  // também no fluxo de treino via atualização do autor abaixo (best-effort, sem quebrar).
  socCompartilhar = async function(ativ, legenda, op){
    const post = await _compartilhar0(ativ, legenda, op);
    try{ await db.collection('posts').doc(post.id).update({ expiraEm: post.criadoEm + MT31.VIDA_MS }); post.expiraEm = post.criadoEm + MT31.VIDA_MS; }catch(e){}
    return post;
  };
  async function soc31PublicarLivre(texto, foto){
    const uid = socUid(); if(!MTC.perfil) throw Object.assign(new Error('crie seu perfil'), { code:'sem-perfil' });
    socRede();
    texto = String(texto || '').trim().slice(0, 280);
    if(!texto && !foto) throw Object.assign(new Error('escreva algo ou adicione uma foto'), { code:'vazia' });
    const L = await socListas(true);
    const agora = Date.now();
    let fotoN = 0, fotoDia = 0, fid = null;
    if(foto){
      if(!socImgValida(foto, SOC_FOTO_MAX)) throw Object.assign(new Error('foto inválida'), { code:'foto-invalida' });
      fotoDia = Math.floor(agora / 86400000); fid = db.collection('fotos').doc().id;
      let lim = {}; try{ const d = await _socLimRef().get(); lim = d.exists ? d.data() : {}; }catch(e){}
      fotoN = (lim.fotoDia === fotoDia ? (+lim.fotoN || 0) : 0) + 1;
      if(fotoN > SOC_FOTO_DIA_MAX) throw Object.assign(new Error('fotos do dia'), { code:'fotos-dia' });
    }
    const id = String(9999999999999 - agora).padStart(13, '0') + '_' + uid.slice(0, 8) + Math.random().toString(36).slice(2, 6);
    const post = { autor:uid, nome:MTC.perfil.nome, usuario:MTC.perfil.usuario, tipo:'livre',
      titulo:'', resumo:{}, legenda:texto, em:agora, criadoEm:agora, expiraEm:agora + MT31.VIDA_MS,
      leitores:L.seguidores.map(s=>s.fid).slice(0, 500), publico:!MTC.perfil.privado, curtidas:[] };
    if(fid) post.fotoId = fid;
    const b = db.batch();
    b.set(_socLimRef(), fid ? { post:_socFV().serverTimestamp(), fotoDia, fotoN, fotoUlt:fid }
                            : { post:_socFV().serverTimestamp() }, { merge:true });
    b.set(db.collection('posts').doc(id), post);
    if(fid){ b.set(db.collection('fotos').doc(fid), { img:foto, em:_socFV().serverTimestamp(), pid:id, autor:uid });
             b.set(db.collection('fotosVencem').doc(fid), { em:Date.now() }); }
    try{ await socEnvia(()=>b.commit()); }
    catch(e){ if(_socPerm(e) && MTC._ultPost && Date.now() - MTC._ultPost < 60000) throw Object.assign(new Error('espere'), { code:'devagar-post' }); throw e; }
    MTC._ultPost = Date.now(); MTC.cacheEm = 0;
    if(fid) try{ socFotoGuardaLocal(fid, foto); }catch(e){}
    try{ await _socVitrine(); }catch(e){}
    return Object.assign({ id }, post);
  }

  // ---------- curtir publicação (+ notificação) ----------
  socCurtir = async function(pid, on){
    await _curtir0(pid, on);
    try{
      const d = await db.collection('posts').doc(pid).get();
      const autor = d.exists ? (d.data() || {}).autor : null;
      if(on) await soc31Notificar(autor, 'curtida', pid, '', '');
      else await soc31Desnotificar(autor, 'curtida', pid, '');
    }catch(e){}
  };

  // ---------- comentários: respostas, curtida, moderação ----------
  async function soc31Comentar(pid, texto, parentId){
    if(!parentId){
      const c = await _comentar0(pid, texto);
      try{ const d = await db.collection('posts').doc(pid).get();
        await soc31Notificar(d.exists ? d.data().autor : null, 'comentario', pid, c && c.id, texto); }catch(e){}
      return c;
    }
    const uid = socUid(); texto = String(texto || '').trim().slice(0, 300); if(!texto) return null;
    if(Date.now() - MTC.ultComentario < 5000) throw Object.assign(new Error('devagar'), { code:'devagar' });
    const c = { autor:uid, nome:MTC.perfil ? MTC.perfil.nome : _socNomeExib(),
      usuario:MTC.perfil ? MTC.perfil.usuario : '', texto, em:Date.now(), parentId:String(parentId), curtidas:[] };
    const id = Date.now() + '_' + uid.slice(0, 8);
    const b = db.batch();
    b.set(_socLimRef(), { com:_socFV().serverTimestamp() }, { merge:true });
    b.set(db.collection('posts').doc(pid).collection('comentarios').doc(id), c);
    if(MTC.perfil) b.set(db.collection('perfis').doc(uid).collection('meusComentarios').doc(pid + '__' + id), { post:pid, com:id });
    await socEnvia(()=>b.commit());
    MTC.ultComentario = Date.now();
    try{ const pai = await db.collection('posts').doc(pid).collection('comentarios').doc(parentId).get();
      await soc31Notificar(pai.exists ? pai.data().autor : null, 'resposta', pid, id, texto); }catch(e){}
    return Object.assign({ id }, c);
  }
  async function soc31CurtirComentario(pid, cid, on){
    const uid = socUid();
    await socEnvia(()=>db.collection('posts').doc(pid).collection('comentarios').doc(cid)
      .update({ curtidas: on ? _socFV().arrayUnion(uid) : _socFV().arrayRemove(uid) }));
    try{ const d = await db.collection('posts').doc(pid).collection('comentarios').doc(cid).get();
      const autor = d.exists ? d.data().autor : null;
      if(on) await soc31Notificar(autor, 'curtida-comentario', pid, cid, '');
      else await soc31Desnotificar(autor, 'curtida-comentario', pid, cid);
    }catch(e){}
  }

  // ---------- cartão da publicação: livre, tempo restante, moderação ----------
  _socPostHTML = function(p){
    if(MT31.postExpirado(p)) return '';
    const uid = socUid(); const meu = p.autor === uid;
    const admin = typeof mtAdmin === 'function' && mtAdmin();
    if(p.tipo !== 'livre'){
      let html = _postHTML0(p);
      html = html.replace('</footer>', `<span class="soc-expira" title="Publicações da comunidade duram 48 horas">${MT31.tempoRestante(p)}</span></footer>`);
      if(admin && !meu) html = html.replace('</header>',
        `<button type="button" class="soc-ib" aria-label="Moderação: apagar publicação" title="Moderação" onclick="socUiApagarPost('${mtEsc(p.id)}')">${socSvg('lixo')}</button></header>`);
      return html;
    }
    const curti = (p.curtidas || []).includes(uid);
    return `<article class="soc-post soc-livre" data-id="${mtEsc(p.id)}">
      <header class="soc-post-h"><button type="button" class="soc-autor" onclick="socAbrirPerfil('${mtEsc(p.autor)}')">${socAvatar(p.nome, p.autor, 38)}<span><b>${mtEsc(p.nome)}</b><small>@${mtEsc(p.usuario)} · ${socQuando(p.criadoEm)}</small></span></button>
        ${(meu || admin) ? `<button type="button" class="soc-ib" aria-label="Apagar publicação" onclick="socUiApagarPost('${mtEsc(p.id)}')">${socSvg('lixo')}</button>` : ''}</header>
      ${p.legenda ? `<p class="soc-leg soc-leg-livre">${mtEsc(p.legenda)}</p>` : ''}
      ${p.fotoId && typeof socFotoHTML === 'function' ? socFotoHTML(p) : ''}
      <footer class="soc-post-f"><button type="button" class="soc-acao${curti ? ' on' : ''}" aria-pressed="${curti}" aria-label="Curtir" onclick="socUiCurtir('${mtEsc(p.id)}', this)">${socSvg('coracao')}<span>${(p.curtidas || []).length || ''}</span></button>
        <button type="button" class="soc-acao" aria-label="Comentários" onclick="socUiComentarios('${mtEsc(p.id)}')">${socSvg('balao')}<span>Comentar</span></button>
        ${p.publico ? '' : `<span class="soc-priv" title="Só seguidores aprovados veem">${socSvg('cadeado')} seguidores</span>`}
        <span class="soc-expira" title="Publicações da comunidade duram 48 horas">${MT31.tempoRestante(p)}</span></footer></article>`;
  };

  // ---------- interface: publicar livre ----------
  function socUiPublicarLivre(){
    window.__socFoto = null;
    $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Nova publicação</h3>
      <p class="soc-p">Foto, texto ou os dois — sem precisar de treino. Fica visível por <b>48 horas</b> para ${MTC.perfil && MTC.perfil.privado ? 'seus seguidores aprovados' : 'qualquer pessoa do app (perfil público)'}.</p>
      <label class="soc-lbl" for="soc-livre-txt">Texto</label>
      <textarea id="soc-livre-txt" class="soc-in" maxlength="280" rows="3" placeholder="Conte uma conquista, um momento, o que quiser…"></textarea>
      <div class="soc-foto-op" id="soc-foto-op" hidden><div id="soc-foto-prev"></div>
        <button type="button" class="btn btn-ghost btn-block" id="soc-foto-bt" onclick="socUiFotoEscolher()">${socSvg('camera')}<span>Adicionar uma foto</span></button>
        <input type="file" id="soc-foto-in" accept="image/*" hidden onchange="socUiFotoPronta(event)">
        <small>A foto é reduzida no celular e some junto com a publicação em 48 horas.</small></div>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:10px" onclick="socUiPublicarLivreEnviar(this)">Publicar</button>
      <button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Cancelar</button></div>`;
    $('modal-back').classList.add('on');
    try{ socUiFotoOp(); }catch(e){}
  }
  async function socUiPublicarLivreEnviar(bt){
    const texto = ($('soc-livre-txt') || {}).value || '';
    if(!texto.trim() && !window.__socFoto){ toast('Escreva algo ou adicione uma foto.'); return; }
    bt.disabled = true;
    try{
      await soc31PublicarLivre(texto, window.__socFoto || null);
      window.__socFoto = null; closeModal(); toast('Publicado · visível por 48 horas');
      _socAba = 'feed'; socRender(); try{ pfRenderSocial(true); }catch(e){}
    }catch(e){
      bt.disabled = false;
      toast(e.code === 'devagar-post' ? 'Espere um minuto entre uma publicação e outra.'
        : e.code === 'fotos-dia' ? `Você já publicou ${SOC_FOTO_DIA_MAX} fotos hoje. Tire a foto ou publique amanhã.`
        : _socPerm(e) && !socFaltaEmail() ? 'A publicação foi recusada. Confira se a data e a hora do aparelho estão certas e tente de novo.'
        : _socErro(e));
    }
  }

  // ---------- interface: comentários com respostas e curtidas ----------
  let _socComPid = null, _socComPai = null;
  function _socComHTML(pid, c, resposta){
    const uid = socUid(); const curti = (c.curtidas || []).includes(uid);
    const admin = typeof mtAdmin === 'function' && mtAdmin();
    return `<div class="soc-com${resposta ? ' soc-resp' : ''}" id="soc-com-${mtEsc(c.id)}">${socAvatar(c.nome, c.autor, resposta ? 26 : 30)}
      <div><b>${mtEsc(c.nome)}</b> <small>${socQuando(c.em)}</small><p>${mtEsc(c.texto)}</p>
      <div class="soc-com-ac">
        <button type="button" class="soc-com-bt${curti ? ' on' : ''}" aria-pressed="${curti}" onclick="socUiCurtirCom('${mtEsc(pid)}','${mtEsc(c.id)}',this)">${socSvg('coracao')}<span>${(c.curtidas || []).length || ''}</span></button>
        ${resposta ? '' : `<button type="button" class="soc-com-bt" onclick="socUiResponder('${mtEsc(pid)}','${mtEsc(c.id)}','${mtEsc(c.nome)}')">Responder</button>`}
      </div></div>
      ${(c.autor === uid || admin) ? `<button type="button" class="soc-ib" aria-label="Apagar comentário" onclick="socUiApagarCom('${mtEsc(pid)}','${mtEsc(c.id)}')">${socSvg('lixo')}</button>` : ''}</div>`;
  }
  socUiComentarios = async function(pid, destacar){
    _socComPid = pid; _socComPai = null;
    $('modal-inner').innerHTML = '<div class="soc-modal"><div class="soc-carr">Carregando…</div></div>'; $('modal-back').classList.add('on');
    let L = []; try{ L = await socComentarios(pid); }
    catch(e){ $('modal-inner').innerHTML = `<div class="soc-modal"><p>${_socErro(e)}</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`; return; }
    const arv = MT31.arvoreComentarios(L);
    $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Comentários</h3>
      <div class="soc-coms">${arv.length ? arv.map(c=>_socComHTML(pid, c, false) + c.respostas.map(r=>_socComHTML(pid, r, true)).join('')).join('')
        : '<p class="soc-p">Seja o primeiro a comentar.</p>'}</div>
      ${MTC.perfil ? `<p class="soc-resp-para" id="soc-resp-para" hidden></p>
        <div class="soc-novo"><textarea id="soc-c" maxlength="300" rows="2" placeholder="Escreva um comentário"></textarea>
        <button type="button" class="btn btn-primary" onclick="socUiComentar31('${mtEsc(pid)}')">Enviar</button></div>`
        : '<p class="soc-p">Crie seu perfil na comunidade para comentar.</p>'}
      <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="closeModal()">Fechar</button></div>`;
    if(destacar){ const el = document.getElementById('soc-com-' + destacar);
      if(el){ el.classList.add('soc-destaque'); el.scrollIntoView({ block:'center' }); } }
  };
  function socUiResponder(pid, cid, nome){
    _socComPai = cid;
    const p = $('soc-resp-para');
    if(p){ p.hidden = false; p.innerHTML = `Respondendo a <b>${mtEsc(nome)}</b> <button type="button" class="soc-com-bt" onclick="socUiCancelarResp()">cancelar</button>`; }
    const t = $('soc-c'); if(t){ t.placeholder = 'Escreva sua resposta'; t.focus(); }
  }
  function socUiCancelarResp(){ _socComPai = null; const p = $('soc-resp-para'); if(p) p.hidden = true;
    const t = $('soc-c'); if(t) t.placeholder = 'Escreva um comentário'; }
  async function socUiComentar31(pid){
    const t = $('soc-c'); if(!t || !t.value.trim()) return;
    try{ await soc31Comentar(pid, t.value, _socComPai); socUiComentarios(pid); }
    catch(e){ toast(e.code === 'devagar' ? 'Espere uns segundos entre um comentário e outro.' : _socErro(e)); }
  }
  async function socUiCurtirCom(pid, cid, el){
    const on = !el.classList.contains('on');
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
    const n = el.querySelector('span'); const atual = parseInt(n.textContent || '0', 10) || 0;
    n.textContent = (atual + (on ? 1 : -1)) || '';
    try{ await soc31CurtirComentario(pid, cid, on); }
    catch(e){ el.classList.toggle('on', !on); n.textContent = atual || '';
      toast(_socErro(e)); }
  }

  // ---------- interface: notificações (aba + badge) ----------
  async function socUiNotificacoes(){
    $('modal-inner').innerHTML = '<div class="soc-modal"><div class="soc-carr">Carregando…</div></div>'; $('modal-back').classList.add('on');
    let L = []; try{ L = await soc31Notificacoes(); }
    catch(e){ $('modal-inner').innerHTML = `<div class="soc-modal"><p>${_socErro(e)}</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`; return; }
    MTC._notifN = MT31.naoLidas(L);
    $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Notificações</h3>
      ${L.length ? `<div class="soc-notifs">${L.map(n=>`<button type="button" class="soc-notif${n.lida ? '' : ' nova'}" onclick="socUiAbrirNotif('${mtEsc(n.id)}','${mtEsc(n.post)}','${mtEsc(n.com)}')">
        ${socAvatar(n.deNome, n.de, 34)}<span><b>${mtEsc(MT31.notifTexto(n))}</b>
        ${n.trecho ? `<small>“${mtEsc(n.trecho)}”</small>` : ''}<small>${n.emMs ? socQuando(n.emMs) : ''}</small></span>
        ${n.lida ? '' : '<i class="soc-notif-ponto" aria-label="não lida"></i>'}</button>`).join('')}</div>
        <button type="button" class="btn btn-ghost btn-block" onclick="socUiNotifTodasLidas()">Marcar todas como lidas</button>`
      : '<p class="soc-p">Nada por aqui. Curtidas, comentários e respostas nas suas publicações aparecem aqui.</p>'}
      <button class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
  }
  async function socUiAbrirNotif(nid, pid, cid){
    try{ await _notifRef(socUid(), nid).update({ lida:true }); }catch(e){}
    if(MTC._notifN > 0) MTC._notifN--;
    if(!pid){ closeModal(); return; }
    // publicação pode ter expirado (48 h): avisa em vez de abrir vazio
    try{ const d = await db.collection('posts').doc(pid).get();
      if(!d.exists || MT31.postExpirado(d.data())){ toast('Essa publicação já expirou (48 horas).'); closeModal(); return; }
    }catch(e){ if(_socPerm(e)){ toast('Essa publicação já expirou (48 horas) ou não está mais disponível.'); closeModal(); return; } }
    socUiComentarios(pid, cid || null);
  }
  async function socUiNotifTodasLidas(){
    try{ const L = await soc31Notificacoes(); const b = db.batch(); let n = 0;
      L.filter(x=>!x.lida).forEach(x=>{ b.update(_notifRef(socUid(), x.id), { lida:true }); n++; });
      if(n) await socEnvia(()=>b.commit()); MTC._notifN = 0; toast('Tudo lido');
    }catch(e){ toast(_socErro(e)); }
    socUiNotificacoes();
  }

  // ---------- render: botão livre + sino com badge + limpeza das minhas vencidas ----------
  socRender = async function(){
    await _render0();
    try{
      const box = $('com-corpo'); if(!box || !MTC.perfil) return;
      const comp = box.querySelector('.soc-comp');
      if(comp && !box.querySelector('.soc-comp-livre')){
        comp.insertAdjacentHTML('afterend',
          `<button type="button" class="btn btn-ghost btn-block soc-comp-livre" onclick="socUiPublicarLivre()">${socSvg('livre')} Publicação livre (foto e/ou texto) · dura 48 h</button>`);
      }
      const eu = box.querySelector('.soc-eu');
      if(eu && !eu.querySelector('.soc-sino')){
        // sino entra na hora; o badge chega em segundo plano (não segura o feed nem as fotos)
        eu.insertAdjacentHTML('beforeend',
          `<button type="button" class="soc-ib soc-sino" aria-label="Notificações" onclick="socUiNotificacoes()">${socSvg('sino')}</button>`);
        soc31NotifBadge().then(n=>{ const s = box.querySelector('.soc-sino');
          if(s && n){ s.setAttribute('aria-label', `Notificações (${n} não lidas)`);
            s.insertAdjacentHTML('beforeend', `<i class="soc-badge soc-sino-badge">${n > 9 ? '9+' : n}</i>`); } }).catch(()=>{});
      }
      soc31LimpaMinhasVencidas().catch(()=>{});
    }catch(e){}
  };

  // sair da comunidade também apaga minhas notificações
  socApagarTudo = async function(){
    try{ const uid = socUid();
      const s = await db.collection('perfis').doc(uid).collection('notificacoes').limit(500).get();
      for(let i = 0; i < s.docs.length; i += 400){ const b = db.batch(); s.docs.slice(i, i+400).forEach(d=>b.delete(d.ref)); await socEnvia(()=>b.commit()); }
    }catch(e){}
    return _apagarTudo0();
  };

  const css = document.createElement('style'); css.id = 'rc31-soc-css';
  css.textContent = `
.soc-comp-livre{display:flex;align-items:center;justify-content:center;gap:6px;margin:-6px 0 10px;min-height:40px;padding:8px 12px;font-size:13px}
.soc-48h{text-align:center;margin:0 0 12px;font-size:12px}
.soc-expira{margin-left:auto;font-size:12px;color:var(--text-mute);white-space:nowrap}
.soc-priv + .soc-expira{margin-left:8px}
.soc-leg-livre{font-size:16px;margin-top:10px}
.soc-sino{position:relative}
.soc-sino-badge{position:absolute;top:-2px;right:-4px}
.soc-resp{margin-left:40px;border-left:2px solid var(--border);padding-left:10px}
.soc-com-ac{display:flex;gap:4px;margin-top:2px}
.soc-com-bt{display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;color:var(--text-dim);font:inherit;font-size:12px;font-weight:700;padding:6px 8px;border-radius:8px;cursor:pointer;min-height:32px}
.soc-com-bt .soc-ic{width:15px;height:15px}
.soc-com-bt.on{color:#e2557a}.soc-com-bt.on svg{fill:#e2557a;stroke:#e2557a}
.soc-resp-para{font-size:12px;color:var(--text-dim);margin:8px 0 0}
.soc-destaque{background:color-mix(in srgb,var(--primary) 12%,transparent);border-radius:12px}
.soc-notifs{max-height:55vh;overflow-y:auto;display:flex;flex-direction:column}
.soc-notif{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:transparent;border:0;border-bottom:1px solid var(--border);color:inherit;font:inherit;padding:10px 4px;cursor:pointer}
.soc-notif>span:not(.soc-av){flex:1;min-width:0;display:flex;flex-direction:column}
.soc-notif b{font-size:13px;font-weight:600}.soc-notif.nova b{font-weight:800}
.soc-notif small{color:var(--text-dim);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.soc-notif-ponto{width:9px;height:9px;border-radius:50%;background:var(--danger);flex:0 0 auto}`;
  document.head.appendChild(css);

  Object.assign(window, { socFeed, socVerPerfil, socCompartilhar, socCurtir, socRender, socApagarTudo,
    socUiComentarios, soc31PublicarLivre, soc31Comentar, soc31CurtirComentario, soc31Notificar,
    soc31Notificacoes, soc31NotifBadge, soc31ColetaPosts, soc31LimpaMinhasVencidas,
    socUiPublicarLivre, socUiPublicarLivreEnviar, socUiComentar31, socUiResponder, socUiCancelarResp,
    socUiCurtirCom, socUiNotificacoes, socUiAbrirNotif, socUiNotifTodasLidas });
})();
