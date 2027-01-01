// =====================================================================
// RC 36.32 — CONTA E PRIVACIDADE NO APARELHO. Teste: testes/ia/rc3632_conta.py
//  1. Fotos de evolução por conta. Elas ficam só no aparelho, mas numa gaveta única: quem entrasse com outra conta no mesmo
//     celular via (e, ao excluir a própria conta, apagava) as fotos da primeira pessoa. Agora cada foto guarda de quem é.
//     Foto antiga, sem dono: se só uma conta usou o aparelho, é dela; se houve mais de uma, o app pergunta, sem mostrar a foto.
//  2. Excluir a conta apaga também a chave da IA guardada neste aparelho.
//  3. Editar perfil: valores vazios ou impossíveis avisam em vez de serem ignorados em silêncio.
//  4. DENÚNCIA na Comunidade: pronta, mas DESLIGADA. Só aparece com config/comunidade { denuncias:true }, depois de publicar
//     as regras novas (firestore-regras-RC36.32-proposta.txt, coleção denuncias).
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const eu = () => { try{ return (firebase.auth().currentUser || {}).uid || ''; }catch(e){ return ''; } };

  // ---------- 1. fotos ----------
  const listaTudo = window.fotoListar, salva0 = window.fotoSalvarRec, PRE = 'metatreino_cache_';
  const outras = () => Object.keys(localStorage).filter(k => k.startsWith(PRE) && k !== PRE + eu()).length;
  const semDono = L => L.filter(f => f && !f.uid), chave = () => 'mt_fotos_antigas_' + eu();
  async function marca(L){ const u = eu(); if(!u) return; for(const f of L) await salva0(Object.assign({}, f, { uid:u })); }
  if(typeof listaTudo === 'function' && typeof salva0 === 'function'){
    window.fotoSalvarRec = function(r){ return salva0.call(this, r && !r.uid && eu() ? Object.assign({}, r, { uid:eu() }) : r); };
    window.fotoListar = async function(){
      const u = eu(), L = await listaTudo.apply(this, arguments); if(!u) return [];
      const V = semDono(L); if(V.length && !outras()){ try{ await marca(V); return (await listaTudo()).filter(f => f.uid === u); }catch(e){ return L.filter(f => !f.uid || f.uid === u); } }
      return L.filter(f => f && f.uid === u);
    };
    // só as da conta (ou das contas informadas pela exclusão)
    window.fotoApagarTodas = async function(uids){
      const D = new Set((uids && uids.length ? uids : [eu()]).filter(Boolean)), so = !outras();
      for(const f of await listaTudo()) if(f && (D.has(f.uid) || (!f.uid && so))) await fotoApagarRec(f.id);
    };
    const abre = window.openFotos;
    if(typeof abre === 'function') window.openFotos = async function(){
      const r = await abre.apply(this, arguments);
      try{
        if(localStorage.getItem(chave())) return r; const n = semDono(await listaTudo()).length; if(!n || !outras()) return r;
        const s = n === 1, p = document.createElement('div'); p.className = 'card'; p.style.cssText = 'margin:0 0 12px;padding:14px 16px';
        p.innerHTML = `<b>${s ? 'Há 1 foto antiga' : `Há ${n} fotos antigas`} neste aparelho</b><p style="margin:6px 0 12px;font-size:13px;line-height:1.45;color:var(--text-dim)">Mais de uma conta já usou este aparelho e o app não sabe de quem ${s ? 'ela é' : 'elas são'}. Só confirme se ${s ? 'for sua' : 'forem suas'}.</p><div style="display:flex;gap:8px"><button type="button" class="btn btn-ghost" style="flex:1">${s ? 'Não é minha' : 'Não são minhas'}</button><button type="button" class="btn btn-primary" style="flex:1">${s ? 'É minha' : 'São minhas'}</button></div>`;
        const [nao, sim] = p.querySelectorAll('button');
        nao.onclick = () => { localStorage.setItem(chave(), '1'); p.remove(); }; sim.onclick = async () => { sim.disabled = true; try{ await marca(semDono(await listaTudo())); }catch(e){ toast('Não deu certo agora. Tente de novo.'); } openFotos(); };
        const alvo = $('modal-inner').querySelector('.fg-month,.nxchips') || $('modal-inner').lastElementChild; if(alvo) alvo.before(p);
      }catch(e){ console.log('fotos antigas:', e); }
      return r;
    };
    try{ fotoSalvarRec = window.fotoSalvarRec; fotoListar = window.fotoListar; fotoApagarTodas = window.fotoApagarTodas; openFotos = window.openFotos; }catch(e){}
  }

  // ---------- editar perfil: dizia "Perfil atualizado" mesmo quando ignorava o campo, e tirar a data de nascimento não tirava ----------
  const _p = window.saveProfileEdit;
  if(typeof _p === 'function') window.saveProfileEdit = function(){
    const v = id => { const e = $(id); return e ? String(e.value).trim() : null; }, para = (id, t) => { toast(t); const e = $(id); if(e) try{ e.focus(); }catch(x){} };
    const nome = v('ep-nick'), nasc = v('ep-birth'), idade = v('ep-age'), alt = v('ep-height'), zap = v('ep-whats');
    if(nome === '') return para('ep-nick', 'Escreva como quer ser chamado.'); if(nome && nome.length > 40) return para('ep-nick', 'Use até 40 letras no nome.');
    if(nasc === '' && idade !== null && !(+idade >= 10 && +idade <= 100)) return para('ep-age', 'Informe a data de nascimento ou uma idade entre 10 e 100 anos.');
    if(alt !== null && !(+alt.replace(',', '.') > 0)) return para('ep-height', 'Informe a altura em centímetros, como 175.');
    if(zap){ const n = zap.replace(/\D/g, '').length; if(n < 10 || n > 15) return para('ep-whats', 'Confira o WhatsApp: use o DDD e o número.'); }
    const r = _p.apply(this, arguments);
    if(nasc === '' && !(document.querySelector('#modal-back.on') && $('ep-nick'))) try{ const P = state.user.profile; if(P.birth){ delete P.birth; P.age = +idade; saveData(); } }catch(e){}
    return r;
  };
  try{ saveProfileEdit = window.saveProfileEdit; }catch(e){}

  // o leitor de tela lia "campo de texto" sem dizer qual: liga cada rótulo ao campo dele
  if(typeof mtGancho === 'function') mtGancho('openModal', { depois(){ try{ document.querySelectorAll('#modal-inner .field').forEach(f => { const l = f.querySelector('label'), c = f.querySelectorAll('input:not([type=hidden]),select,textarea'); if(l && c.length === 1 && !c[0].getAttribute('aria-label') && !(c[0].labels || []).length) c[0].setAttribute('aria-label', l.textContent.trim()); }); }catch(e){} } });

  // ---------- 2. chave da IA ----------
  window.mt32ApagaChaveIA = function(uids){
    return new Promise(ok => { try{
      const r = indexedDB.open('mt-ia-cofre', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = r.onblocked = () => ok(0);
      r.onsuccess = () => { const d = r.result, tx = d.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), q = st.getAllKeys(); let n = 0;
        q.onsuccess = () => (q.result || []).forEach(k => { if((uids || []).some(u => u && String(k).endsWith(':' + u))){ st.delete(k); n++; } });
        const g = st.get('auto-dono'); g.onsuccess = () => { if((uids || []).includes(g.result)) st.delete('auto-dono'); };
        tx.oncomplete = tx.onerror = tx.onabort = () => { try{ d.close(); }catch(e){} ok(n); }; };
    }catch(e){ ok(0); } });
  };

  // ---------- 4. denúncia (desligada até config/comunidade.denuncias = true) ----------
  const MOTIVOS = [['ofensa', 'Ofensa, ameaça ou assédio'], ['sexual', 'Conteúdo sexual'], ['odio', 'Discriminação ou ódio'], ['perigo', 'Incentivo a algo perigoso para a saúde'], ['falso', 'Perfil falso ou golpe'], ['spam', 'Propaganda ou spam'], ['outro', 'Outro motivo']];
  window.soc32Denuncias = () => { try{ return !!(MTF.cfg && MTF.cfg.denuncias === true); }catch(e){ return false; } };
  window.soc32Denunciar = function(a){   // a = { autor, nome, post, com, copia }
    if(!soc32Denuncias()) return;
    $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Denunciar</h3><p class="soc-p">${a.com ? 'Comentário' : 'Publicação'} de <b>${mtEsc(a.nome || 'uma pessoa')}</b>. Só a moderação vê a denúncia; a pessoa não é avisada.</p>
      <div class="soc-escolha" role="radiogroup" aria-label="Motivo" style="max-height:none">${MOTIVOS.map(([k, t], i) => `<label class="soc-op"><input type="radio" name="soc-den" value="${k}" ${i ? '' : 'checked'}><span><b>${t}</b></span></label>`).join('')}</div>
      <label class="soc-lbl" for="soc-den-tx">Quer explicar? (opcional)</label><textarea id="soc-den-tx" class="soc-in" maxlength="200" rows="2"></textarea>
      <button type="button" class="btn btn-primary btn-block" id="soc-den-ok" style="margin-top:12px">Enviar denúncia</button><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button></div>`;
    $('modal-back').classList.add('on');
    $('soc-den-ok').onclick = async function(){
      this.disabled = true; const uid = eu(), id = [uid, a.post, a.com || 'p'].join('__');
      try{
        await socEnvia(() => db.collection('denuncias').doc(id).set({ de:uid, alvo:a.autor, alvoNome:String(a.nome || '').slice(0, 40), post:a.post, com:a.com || '', motivo:document.querySelector('input[name=soc-den]:checked').value,
          texto:$('soc-den-tx').value.trim().slice(0, 200), copia:String(a.copia || '').slice(0, 300), em:_socFV().serverTimestamp() }));
        closeModal(); toast('Denúncia enviada. Obrigado por avisar. Se quiser, você também pode bloquear a pessoa.');
      }catch(e){ this.disabled = false; toast(_socPerm(e) ? 'Você já denunciou isto, ou a publicação não existe mais.' : _socErro(e)); }
    };
  };
  window.soc32Fila = async function(){
    $('modal-inner').innerHTML = '<div class="soc-modal"><div class="soc-carr">Carregando…</div></div>'; $('modal-back').classList.add('on');
    let L; try{ L = (await db.collection('denuncias').orderBy('em', 'desc').limit(50).get()).docs.map(d => Object.assign({ id:d.id }, d.data())); }catch(e){ $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Denúncias</h3><p class="soc-p">${_socErro(e)}</p></div>`; return; }
    const G = {}; L.forEach(d => { const k = d.post + '|' + d.com; (G[k] = G[k] || []).push(d); }); const V = Object.values(G).sort((a, b) => b.length - a.length); window.__soc32 = V;
    $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Denúncias${L.length ? ' · ' + L.length : ''}</h3>${V.length ? V.map((g, i) => `<div class="card" style="padding:14px 16px;margin:0 0 12px"><b>${mtEsc(g[0].alvoNome || 'Pessoa')}</b> <small style="color:var(--text-dim)">${g[0].com ? 'comentário' : 'publicação'} · ${g.length} ${g.length === 1 ? 'denúncia' : 'denúncias'}</small>
        ${g[0].copia ? `<p class="soc-leg">${mtEsc(g[0].copia)}</p>` : '<p class="soc-p">Sem texto (foto ou resumo de treino).</p>'}<p class="soc-p">${[...new Set(g.map(d => (MOTIVOS.find(m => m[0] === d.motivo) || ['', 'Outro motivo'])[1]))].map(mtEsc).join(' · ')}</p>${g.filter(d => d.texto).map(d => `<p class="soc-p">“${mtEsc(d.texto)}”</p>`).join('')}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn btn-ghost" style="flex:1" onclick="soc32Resolve(${i},0)">Manter no ar</button><button type="button" class="btn btn-primary" style="flex:1" onclick="soc32Resolve(${i},1)">Apagar conteúdo</button></div></div>`).join('') : '<p class="soc-p">Nenhuma denúncia para revisar.</p>'}</div>`;
  };
  window.soc32Resolve = async function(i, apaga){
    const g = (window.__soc32 || [])[i]; if(!g) return;
    if(apaga && !await mtPerguntar({ titulo:'Apagar este conteúdo?', texto:'Ele sai da Comunidade para todo mundo. Não dá para desfazer.', sim:'Apagar', perigo:true })) return;
    try{ if(apaga) await (g[0].com ? socApagarComentario(g[0].post, g[0].com) : socApagarPost(g[0].post)); const b = db.batch(); g.forEach(d => b.delete(db.collection('denuncias').doc(d.id))); await socEnvia(() => b.commit()); toast(apaga ? 'Conteúdo apagado.' : 'Denúncia encerrada.'); }catch(e){ toast(_socErro(e)); }
    soc32Fila();
  };
  const _r = window.socRender;
  if(typeof _r === 'function'){ window.socRender = async function(){
    const r = await _r.apply(this, arguments);
    try{ if(typeof socFotosLigadas === 'function') await socFotosLigadas(); const c = $('com-corpo'), e = c && c.querySelector('.soc-eu'); if(e && soc32Denuncias() && typeof mtAdmin === 'function' && mtAdmin() && !$('soc32-fila')) e.insertAdjacentHTML('afterend', '<button type="button" class="btn btn-ghost btn-block" id="soc32-fila" style="margin:0 0 12px" onclick="soc32Fila()">Revisar denúncias</button>'); }catch(e){}
    return r; }; try{ socRender = window.socRender; }catch(e){} }
})();
