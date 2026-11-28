// =====================================================================
// 88. RC 12 — Etapa 3: desafio temático apagado some de vez + imagem do perfil (foto / avatar / nenhuma)
// ---------------------------------------------------------------------
// A) DESAFIO APAGADO PELO ADMINISTRADOR
//   Antes: apagar o documento em desafiosTematicos tirava o desafio do calendário, mas a inscrição do aluno
//   (state.eventos['adm-…']) continuava no estado dele e o "Histórico" mostrava "em andamento" para sempre.
//   Agora:
//   • o painel confere os participantes antes (quantos estão em andamento / concluíram) e mostra isso na
//     confirmação; depois de apagar, tenta remover as participações em andamento (as concluídas ficam).
//   • no aparelho do aluno, quando a lista de desafios vem CONFIRMADA DO SERVIDOR (nunca do cache offline), toda
//     inscrição 'adm-…' que não existe mais no servidor e NÃO foi concluída é removida: some do Início, de
//     Desafios, do Histórico e das conquistas, e a participação dele no servidor também é apagada.
//     – Concluída = conquista legítima: a medalha e o registro ficam.
//     – Desafios automáticos do calendário nunca são afetados (só chaves 'adm-').
//     – "Personalização" apagada: a inscrição em andamento passa para o desafio automático que ela substituía.
//   • Vale para inscrições antigas já órfãs e para o estado que chega de outro aparelho: a remoção grava uma marca
//     (state.eventosApagados, sincronizada pela conta) para o outro aparelho — mesmo com a lista antiga em cache —
//     não mostrar nem inscrever de novo o desafio apagado. Marcas com mais de 400 dias são descartadas.
// B) IMAGEM DO PERFIL
//   • Três escolhas: Minha foto, Avatar MetaTreino (coleção própria, em SVG) ou Sem imagem (inicial do nome).
//   • Pré-visualização antes de salvar, inclusive da foto nova ("Usar esta foto?").
//   • Privacidade: foto não é obrigatória; continua visível só para o aluno e para o treinador, como antes;
//     escolher avatar ou "sem imagem" NÃO apaga a foto guardada (apagar é um botão separado, com confirmação);
//     trocar uma foto existente pede confirmação; nenhum avatar é gerado a partir de foto.
//   • Fica em state.user.profile (imgModo, avatar), salvo na conta: volta igual depois de sair e entrar.
// =====================================================================

// ---------------- A) desafio apagado ----------------
let _evServidor = null;   // { ids:Set('adm-…'), antes:[docs do cache anterior] } — só quando a lista veio do servidor
const _ehAdmKey = k=>String(k).startsWith('adm-');
loadEventosCustom = async function(){
  const antes = Array.isArray(evCustom) ? evCustom.slice() : [];
  let snap = null, doServidor = false;
  try{ snap = await db.collection('desafiosTematicos').get({ source:'server' }); doServidor = !(snap && snap.metadata && snap.metadata.fromCache); }
  catch(e){ try{ snap = await db.collection('desafiosTematicos').get(); }catch(e2){ return; } }   // offline: segue com o cache, sem limpar nada
  if(!snap) return;
  const arr = []; snap.forEach(d=>{ const x = d.data(); if(x && x.inicio && x.fim) arr.push(Object.assign({ id:d.id }, x)); });
  evCustom = arr; mtLS('mt_ev_custom', JSON.stringify(arr));
  if(doServidor && navigator.onLine !== false){
    const ids = new Set(); snap.forEach(d=>ids.add('adm-' + d.id));   // inclui os desativados: desativado ≠ apagado
    _evServidor = { ids, antes };
    try{ mtLimpaEventosOrfaos(); }catch(e){ console.log('limpeza de desafios:', e); }
  }
};
function mtLimpaEventosOrfaos(){
  if(!_evServidor || !state || !state.eventos) return [];
  const tirados = [];
  Object.keys(state.eventos).forEach(key=>{
    if(!_ehAdmKey(key) || _evServidor.ids.has(key)) return;
    const reg = state.eventos[key]; if(!reg) return;
    if(reg.concluidoEm) return;                       // conquista legítima: fica
    // personalização apagada: a inscrição continua no desafio automático que ela substituía
    try{
      const velho = (_evServidor.antes || []).find(c=>'adm-' + c.id === key);
      const sub = velho && velho.substitui; const ev = sub && eventoPorKey(sub);
      if(ev && !state.eventos[sub] && Date.now() < ev.fim){
        const novo = Object.assign({}, reg, { nome:ev.nome, arte:ev.arte, ini:ev.ini, fim:ev.fim }); delete novo._sig;
        state.eventos[sub] = novo;
      }
    }catch(e){}
    delete state.eventos[key];
    try{ if(state.eventosRecusados) delete state.eventosRecusados[key]; }catch(e){}
    state.eventosApagados = state.eventosApagados || {}; state.eventosApagados[key] = Date.now();   // marca sincronizada: outro aparelho não readiciona
    try{ if(fbUser) db.collection('desafiosTematicos').doc(key).collection('participantes').doc(uidDados()).delete().catch(()=>{}); }catch(e){}
    tirados.push(key);
  });
  if(tirados.length){
    try{ const lim = Date.now() - 400*86400000; Object.keys(state.eventosApagados).forEach(k=>{ if(state.eventosApagados[k] < lim) delete state.eventosApagados[k]; }); }catch(e){}
    saveData();
    try{ const t = state.ui && state.ui.tab; if(t === 'challenges') renderChallenges(); else if(t === 'home') renderHome(); }catch(e){}
  }
  return tirados;
}
// marcas de "desafio apagado" vindas de outro aparelho: tiram a inscrição em andamento daqui também, e o desafio
// não volta a aparecer nem é inscrito de novo (ex.: aparelho que ainda tem a lista antiga em cache)
function _evApagado(k){ return !!(state && state.eventosApagados && state.eventosApagados[k]); }
function mtAplicaEventosApagados(){
  if(!state || !state.eventos || !state.eventosApagados) return 0; let n = 0;
  Object.keys(state.eventosApagados).forEach(k=>{ const r = state.eventos[k]; if(r && !r.concluidoEm){ delete state.eventos[k]; n++; } });
  if(n){ saveData(); try{ const t = state.ui && state.ui.tab; if(t === 'challenges') renderChallenges(); else if(t === 'home') renderHome(); }catch(e){} }
  return n;
}
const _todosEventosRC12 = todosEventos;
todosEventos = function(){ return _todosEventosRC12.apply(this, arguments).filter(e=>!(e.custom && _evApagado(e.key))); };
// estado que chega de outro aparelho / da nuvem passa pela mesma limpeza na próxima conferência
const _checkEventosRC12 = checkEventos;
checkEventos = function(){ try{ mtAplicaEventosApagados(); mtLimpaEventosOrfaos(); }catch(e){} return _checkEventosRC12.apply(this, arguments); };

// painel: confere os participantes antes de apagar e limpa as participações em andamento depois
apagarEventoAdmin = async function(id, personalizacao){
  if(!mtAdmin()){ toast('🔒 Somente administradores.'); return; }
  const key = 'adm-' + id; let total = 0, andando = 0, concl = 0, leu = false, docs = [];
  try{ const sn = await db.collection('desafiosTematicos').doc(key).collection('participantes').get();
    sn.forEach(d=>{ const x = d.data() || {}; docs.push({ id:d.id, concl:!!x.concluidoEm }); }); leu = true; }catch(e){}
  total = docs.length; concl = docs.filter(d=>d.concl).length; andando = total - concl;
  const resumo = leu ? (total ? `\n${total} participante${total>1?'s':''}: ${andando} em andamento, ${concl} concluíram.` : '\nNinguém entrou neste desafio.') : '';
  appConfirm((personalizacao
      ? 'A personalização sai e o desafio automático do calendário volta, com o texto e as datas originais.\nQuem estava participando continua no desafio automático. Quem já concluiu mantém a medalha.'
      : 'O desafio sai da lista e some do app dos alunos (Início, Desafios e Histórico).\nQuem já concluiu mantém a medalha. Não dá para desfazer.') + resumo,
    async ()=>{
      try{ await db.collection('desafiosTematicos').doc(id).delete(); }
      catch(e){ console.log(e); toast('⚠️ Não foi possível apagar. Confira a conexão e as regras do Firestore (desafiosTematicos).'); openAdminEventos(); return; }
      // participações em andamento: remove o que as regras permitem (o resto cada aluno limpa ao abrir o app)
      await Promise.all(docs.filter(d=>!d.concl).map(d=>db.collection('desafiosTematicos').doc(key).collection('participantes').doc(d.id).delete().catch(()=>{})));
      toast(personalizacao ? 'Personalização apagada' : 'Desafio apagado');
      await loadEventosCustom(); openAdminEventos();
    }, { title: personalizacao ? 'Voltar ao automático?' : 'Apagar este desafio?', okLabel:'Apagar', danger:true, emo:'🗑️' });
};

// ---------------- B) imagem do perfil ----------------
const AV_PELE = ['#f6d7c3','#eec0a0','#d9a07a','#b97b55','#8d5a3b','#5e3b27'];
const AV_CAB = { preto:'#231a14', castanho:'#4a3020', ruivo:'#8a4a26', loiro:'#c9a36a', grisalho:'#a3a3a3' };
// 12 pessoas (tons de pele, cabelos e estilos variados, roupa neutra) + 6 símbolos de esporte
const AVATARES = [
  { id:'p01', p:0, h:'curto',  c:'castanho', r:'#5b7a99', f:'#dfe8f1' },
  { id:'p02', p:3, h:'crespo', c:'preto',    r:'#6f8f6a', f:'#e6efe3' },
  { id:'p03', p:1, h:'longo',  c:'loiro',    r:'#8a6f9e', f:'#ece5f3' },
  { id:'p04', p:5, h:'careca', c:'preto',    r:'#b0745c', f:'#f3e7df', barba:true },
  { id:'p05', p:2, h:'coque',  c:'preto',    r:'#4f6d7a', f:'#e3eef0' },
  { id:'p06', p:4, h:'bone',   c:'preto',    r:'#7d7d8a', f:'#ebeaf0' },
  { id:'p07', p:1, h:'curto',  c:'ruivo',    r:'#6f8f6a', f:'#f3e7df', barba:true },
  { id:'p08', p:4, h:'longo',  c:'preto',    r:'#b0745c', f:'#e6efe3' },
  { id:'p09', p:2, h:'lenco',  c:'#5b7a99',  r:'#5b7a99', f:'#dfe8f1' },
  { id:'p10', p:0, h:'curto',  c:'grisalho', r:'#4f6d7a', f:'#ebeaf0' },
  { id:'p11', p:5, h:'coque',  c:'preto',    r:'#8a6f9e', f:'#ece5f3' },
  { id:'p12', p:3, h:'crespo', c:'castanho', r:'#7d7d8a', f:'#e3eef0' },
  { id:'s01', s:'corrida',  f:'#5f86a8' }, { id:'s02', s:'halter',   f:'#7b9a70' }, { id:'s03', s:'bike',  f:'#9b7aa8' },
  { id:'s04', s:'natacao',  f:'#4f8a95' }, { id:'s05', s:'montanha', f:'#a9806a' }, { id:'s06', s:'pulso', f:'#7f7f95' }
];
const AV_POR_ID = {}; AVATARES.forEach(a=>{ AV_POR_ID[a.id] = a; });
const AV_SIMB = {
  corrida: '<circle cx="38" cy="15" r="4.2" fill="#fff"/><g stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M35 22l-5 11 7 5-3 10"/><path d="M25 27l7-4 6 3 5 6"/><path d="M30 33l-9 5"/></g>',
  halter: '<rect x="20" y="30" width="24" height="4" rx="2" fill="#fff"/><rect x="14" y="23" width="6" height="18" rx="2" fill="#fff"/><rect x="44" y="23" width="6" height="18" rx="2" fill="#fff"/><rect x="9" y="27" width="4" height="10" rx="1.5" fill="#fff"/><rect x="51" y="27" width="4" height="10" rx="1.5" fill="#fff"/>',
  bike: '<g stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"><circle cx="20" cy="38" r="8"/><circle cx="44" cy="38" r="8"/><path d="M20 38l8-12h10l6 12M28 26l6 12h-14M36 22h5"/></g>',
  natacao: '<g stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"><path d="M12 38c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3"/><path d="M12 45c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3" opacity=".6"/><path d="M22 31l9-7 8 5"/></g><circle cx="40" cy="22" r="3.5" fill="#fff"/>',
  montanha: '<path d="M10 46l14-20 8 10 6-7 16 17z" fill="#fff"/><path d="M24 26l4 6-4-1-4 3z" fill="#a9806a" opacity=".5"/><circle cx="45" cy="18" r="3.5" fill="#fff"/>',
  pulso: '<path d="M32 46s-16-9-16-20c0-5 4-9 9-9 3 0 5 2 7 4 2-2 4-4 7-4 5 0 9 4 9 9 0 11-16 20-16 20z" fill="#fff"/><path d="M18 31h8l3-5 4 9 3-4h10" stroke="#7f7f95" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
};
function mtAvatarSvg(id){
  const a = AV_POR_ID[id]; if(!a) return '';
  const abre = `<svg class="mt-av" viewBox="0 0 64 64" role="img" aria-label="Avatar" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="32" fill="${a.f}"/>`;
  if(a.s) return abre + (AV_SIMB[a.s] || '') + '</svg>';
  const pele = AV_PELE[a.p] || AV_PELE[0], cab = AV_CAB[a.c] || a.c;
  let atras = '', frente = '';
  if(a.h === 'longo') { atras = `<path d="M19 29c0-10 6-17 13-17s13 7 13 17v15c-3 2-6 2-8 1V29H27v16c-2 1-5 1-8-1z" fill="${cab}"/>`; frente = `<path d="M20.5 26c1-8 6-12.5 11.5-12.5S42.5 18 43.5 26c-4-3.5-7.5-5-11.5-5s-7.5 1.5-11.5 5z" fill="${cab}"/>`; }
  if(a.h === 'curto') frente = `<path d="M20.5 27c-.5-9 5-14.5 11.5-14.5S44 18 43.5 27c-2-4.5-6-7-11.5-7s-9.5 2.5-11.5 7z" fill="${cab}"/>`;
  if(a.h === 'crespo'){ atras = `<ellipse cx="32" cy="21" rx="16" ry="13" fill="${cab}"/>`; }
  if(a.h === 'coque') { atras = `<circle cx="32" cy="10.5" r="5.5" fill="${cab}"/>`; frente = `<path d="M20.5 26c.5-8 5.5-12.5 11.5-12.5S43 18 43.5 26c-3-3.5-7-5-11.5-5s-8.5 1.5-11.5 5z" fill="${cab}"/>`; }
  if(a.h === 'bone')  { frente = `<path d="M20.5 23c.5-7 5.5-11 11.5-11s11 4 11.5 11z" fill="${a.r}"/><path d="M31 21.5h18c0 2.2-1.4 3.5-3.6 3.5H31z" fill="${a.r}"/><path d="M20.5 23h23" stroke="#000" stroke-opacity=".15"/>`; }
  if(a.h === 'lenco') { atras = `<path d="M18.5 31c0-12 6-19 13.5-19s13.5 7 13.5 19v9c0 4-3 7-7 7.5H25.5c-4-.5-7-3.5-7-7.5z" fill="${cab}"/>`; }
  const rosto = a.h === 'lenco' ? `<ellipse cx="32" cy="29" rx="9.5" ry="11" fill="${pele}"/>` : `<ellipse cx="32" cy="27.5" rx="11" ry="12.5" fill="${pele}"/>`;
  const barba = a.barba ? `<path d="M21.5 29c1 8.5 5 13 10.5 13s9.5-4.5 10.5-13c-2 3-5.5 4.5-10.5 4.5S23.5 32 21.5 29z" fill="${cab}"/>` : '';
  const olhos = `<circle cx="28" cy="28.5" r="1.25" fill="#2b2420" fill-opacity=".8"/><circle cx="36" cy="28.5" r="1.25" fill="#2b2420" fill-opacity=".8"/>`;
  const boca = a.barba ? '' : `<path d="M29 34.2c1.8 1.3 4.2 1.3 6 0" stroke="#2b2420" stroke-opacity=".55" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  return abre + atras + `<path d="M9 64c0-13 10.5-21 23-21s23 8 23 21z" fill="${a.r}"/><rect x="27.5" y="36" width="9" height="9" rx="3" fill="${pele}"/>`
    + rosto + barba + frente + olhos + boca + '</svg>';
}
function mtImgModo(p){
  p = p || {};
  if(p.imgModo === 'foto' || p.imgModo === 'avatar' || p.imgModo === 'nenhuma') return p.imgModo;
  return p.photo ? 'foto' : (p.avatar && AV_POR_ID[p.avatar] ? 'avatar' : 'nenhuma');   // contas antigas: como antes
}
// usado também na ficha do aluno no painel (app.js): devolve '' para manter o comportamento antigo (foto)
function mtAvatarDoPerfil(p, fotoOk){
  const m = mtImgModo(p);
  if(m === 'avatar' && p && AV_POR_ID[p.avatar]) return mtAvatarSvg(p.avatar);
  if(m === 'nenhuma' || (m === 'foto' && !fotoOk)) return mtEsc(String((p && p.nickname) || '?').charAt(0).toUpperCase());
  return '';
}
const _renderAvatarRC12 = renderAvatar;
renderAvatar = function(id){
  const el = $(id); if(!el) return;
  const p = (state.user && state.user.profile) || {}; const m = mtImgModo(p);
  if(m === 'avatar' && AV_POR_ID[p.avatar]){ el.innerHTML = mtAvatarSvg(p.avatar); return; }
  if(m === 'nenhuma' || !p.photo){ el.textContent = (firstName() || 'A').charAt(0).toUpperCase(); return; }
  return _renderAvatarRC12.apply(this, arguments);
};
function _ipRedesenhaTodos(){ ['pf-avatar','home-avatar','desk-avatar'].forEach(i=>{ try{ renderAvatar(i); }catch(e){} }); }

// janela "Imagem do perfil"
let _ip = null;
function mtImagemPerfil(){
  if(!state.user) return;
  const p = state.user.profile || {};
  if(!_ip) _ip = { modo: mtImgModo(p), avatar: AV_POR_ID[p.avatar] ? p.avatar : null };
  const temFoto = !!p.photo;
  const prev = _ip.modo === 'avatar' && _ip.avatar ? mtAvatarSvg(_ip.avatar)
    : (_ip.modo === 'foto' && temFoto ? `<img src="${String(p.photo).replace(/"/g,'%22')}" alt="">` : mtEsc((firstName() || 'A').charAt(0).toUpperCase()));
  const aba = (m, t)=>`<button type="button" class="ip-seg${_ip.modo === m ? ' on' : ''}" onclick="_ipModo('${m}')">${t}</button>`;
  let corpo = '';
  if(_ip.modo === 'foto') corpo = temFoto
    ? `<p class="mt-muted ip-txt">Sua foto aparece no seu perfil e para o seu treinador, como antes. Ela não fica pública.</p>
       <div class="ip-2"><button type="button" class="btn btn-ghost" onclick="_ipEscolheFoto()">Trocar foto</button><button type="button" class="btn btn-ghost ip-del" onclick="_ipApagaFoto()">Apagar foto</button></div>`
    : `<p class="mt-muted ip-txt">Escolha uma foto do celular. Ela não é obrigatória e não fica pública.</p>
       <button type="button" class="btn btn-ghost btn-block" onclick="_ipEscolheFoto()">Escolher foto</button>`;
  if(_ip.modo === 'avatar') corpo = `<div class="ip-grade" role="listbox" aria-label="Avatares">${AVATARES.map(a=>`<button type="button" role="option" aria-selected="${_ip.avatar === a.id}" class="ip-av${_ip.avatar === a.id ? ' on' : ''}" data-av="${a.id}" onclick="_ipAvatar('${a.id}')">${mtAvatarSvg(a.id)}</button>`).join('')}</div>
    ${temFoto ? '<p class="mt-muted ip-txt" style="margin-top:8px">Sua foto continua guardada só na sua conta; dá para voltar a ela depois.</p>' : ''}`;
  if(_ip.modo === 'nenhuma') corpo = `<p class="mt-muted ip-txt">Mostra só a inicial do seu nome.${temFoto ? ' Sua foto continua guardada só na sua conta.' : ''}</p>`;
  $('modal-inner').innerHTML = `<h3>Imagem do perfil</h3>
    <div class="ip-prev profile-avatar" id="ip-prev">${prev}</div>
    <div class="ip-segs">${aba('foto','Minha foto')}${aba('avatar','Avatar')}${aba('nenhuma','Sem imagem')}</div>
    <div class="ip-corpo">${corpo}</div>
    <button type="button" class="btn btn-primary btn-block" id="ip-salvar" onclick="_ipSalva()">Salvar</button>
    <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="_ip=null; closeModal()">Cancelar</button>`;
  $('modal-back').classList.add('on');
}
function _ipModo(m){ _ip.modo = m; if(m === 'avatar' && !_ip.avatar) _ip.avatar = AVATARES[0].id; mtImagemPerfil(); }
function _ipAvatar(id){ _ip.avatar = id; mtImagemPerfil(); }
function _ipSalva(){
  const p = state.user.profile = state.user.profile || {};
  if(_ip.modo === 'foto' && !p.photo){ toast('Escolha uma foto primeiro.'); return; }
  if(_ip.modo === 'avatar' && !AV_POR_ID[_ip.avatar]){ toast('Escolha um avatar.'); return; }
  p.imgModo = _ip.modo; if(_ip.modo === 'avatar') p.avatar = _ip.avatar;
  _ip = null; saveData(); try{ syncToCloud(); }catch(e){}
  closeModal(); _ipRedesenhaTodos(); try{ renderProfile(); }catch(e){}
  toast('✅ Imagem do perfil salva');
}
function _ipEscolheFoto(){ const i = $('photo-input'); if(i){ i.value = ''; i.click(); } }
function _ipApagaFoto(){
  appConfirm('A foto sai da sua conta. Depois dá para escolher outra, usar um avatar ou ficar sem imagem.', ()=>{
    const p = state.user.profile || {}; p.photo = null; delete p.fotoLeve; if(p.imgModo === 'foto') p.imgModo = 'nenhuma';
    _ip = null; saveData(); try{ syncToCloud(); }catch(e){}
    _ipRedesenhaTodos(); try{ renderProfile(); }catch(e){}
    toast('🗑️ Foto apagada'); setTimeout(mtImagemPerfil, 80);
  }, { title:'Apagar a foto?', emo:'🗑️', okLabel:'Apagar foto', danger:true });
}
// foto nova: recorta e reduz como antes (160 px), mas pergunta antes de usar (e avisa se vai trocar a atual)
let _ipNova = null;
onPhotoPicked = function(ev){
  const f = ev && ev.target && ev.target.files && ev.target.files[0]; if(!f) return;
  if(!/^image\//.test(f.type || 'image/')){ toast('Escolha um arquivo de imagem.'); return; }
  const rd = new FileReader();
  rd.onload = e=>{
    const img = new Image();
    img.onload = ()=>{
      const c = document.createElement('canvas'); const sz = 160; c.width = c.height = sz;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s)/2, (img.height - s)/2, s, s, 0, 0, sz, sz);
      _ipNova = c.toDataURL('image/jpeg', 0.82);
      const atual = state.user && state.user.profile && state.user.profile.photo;
      $('modal-inner').innerHTML = `<h3>${atual ? 'Trocar a foto atual?' : 'Usar esta foto?'}</h3>
        <div class="ip-compara">${atual ? `<div><div class="profile-avatar ip-prev ip-peq"><img src="${String(atual).replace(/"/g,'%22')}" alt=""></div><small>Atual</small></div><span aria-hidden="true">→</span>` : ''}
          <div><div class="profile-avatar ip-prev" id="ip-nova"><img src="${_ipNova}" alt=""></div><small>Nova</small></div></div>
        <p class="mt-muted ip-txt" style="text-align:center">Fica no seu perfil e para o seu treinador. Não fica pública.</p>
        <button type="button" class="btn btn-primary btn-block" id="ip-usar" onclick="_ipUsaFoto()">${atual ? 'Trocar foto' : 'Usar esta foto'}</button>
        <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="_ipNova=null; mtImagemPerfil()">Cancelar</button>`;
      $('modal-back').classList.add('on');
    };
    img.onerror = ()=>toast('Não consegui abrir essa imagem.');
    img.src = e.target.result;
  };
  rd.readAsDataURL(f);
};
function _ipUsaFoto(){
  if(!_ipNova) return;
  const p = state.user.profile = state.user.profile || {};
  p.photo = _ipNova; p.fotoLeve = 1; p.imgModo = 'foto'; _ipNova = null; _ip = null;
  saveData(); try{ syncToCloud(); }catch(e){}
  closeModal(); _ipRedesenhaTodos(); try{ renderProfile(); }catch(e){}
  toast('✅ Foto atualizada');
}
pickPhoto = function(){ _ip = null; mtImagemPerfil(); };
mtGancho('renderProfile', { depois(){ try{
  const rp = $('pf-remove-photo'); if(!rp) return;
  rp.textContent = 'Alterar imagem'; rp.style.display = 'block'; rp.style.color = 'var(--primary)'; rp.onclick = ()=>{ _ip = null; mtImagemPerfil(); };
}catch(e){} } });

(function(){ if(document.getElementById('ip-css')) return; const s = document.createElement('style'); s.id = 'ip-css';
  s.textContent = `
.profile-avatar svg.mt-av,#home-avatar svg.mt-av,#desk-avatar svg.mt-av{width:100%;height:100%;display:block}
.ip-prev{width:88px;height:88px;margin:4px auto 12px;overflow:hidden;font-size:34px}
.ip-prev img,.ip-prev svg{width:100%;height:100%;object-fit:cover;display:block}
.ip-peq{width:64px;height:64px;font-size:24px}
.ip-segs{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface-2);border:1px solid var(--border);margin-bottom:12px}
.ip-seg{flex:1;min-width:0;height:38px;border:0;border-radius:10px;background:transparent;color:var(--text-dim);font:inherit;font-size:12.5px;white-space:nowrap;padding:0 4px;font-weight:700;cursor:pointer}
.ip-seg.on{background:var(--primary);color:var(--on-primary)}
.ip-corpo{min-height:64px;margin-bottom:12px}
.ip-txt{font-size:12.5px;margin:0 0 10px;line-height:1.4}
.ip-2{display:flex;gap:8px}.ip-2 .btn{flex:1}.ip-del{color:var(--danger-soft)!important}
.ip-grade{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.ip-av{aspect-ratio:1;padding:0;border-radius:50%;border:2px solid transparent;background:none;cursor:pointer;overflow:hidden;display:block}
.ip-av svg{width:100%;height:100%;display:block}
.ip-av.on{border-color:var(--primary);box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--primary)}
.ip-av:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
.ip-compara{display:flex;align-items:center;justify-content:center;gap:14px;text-align:center;color:var(--text-dim)}
.ip-compara small{display:block;font-size:11.5px;margin-top:-6px}
@media (max-width:350px){.ip-grade{grid-template-columns:repeat(5,1fr)}}
`;
  document.head.appendChild(s); })();
Object.assign(window, { mtLimpaEventosOrfaos, mtAplicaEventosApagados, mtAvatarSvg, mtImgModo, mtAvatarDoPerfil, mtImagemPerfil, _ipModo, _ipAvatar, _ipSalva, _ipEscolheFoto, _ipApagaFoto, _ipUsaFoto, AVATARES });
