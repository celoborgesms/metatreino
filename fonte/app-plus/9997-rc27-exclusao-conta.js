// ============================================================================================
// RC 27 (complemento) — Exclusão de conta DE VERDADE
// --------------------------------------------------------------------------------------------
// Causa da falha encontrada na auditoria (doDeleteAccount, versões anteriores):
//  1. As exclusões eram DISPARADAS sem esperar a resposta e, na mesma hora, o app saía da conta
//     (signOut) e mostrava a Metamorfose. Com a persistência do Firestore ligada, uma gravação
//     que ainda não chegou ao servidor fica na fila LOCAL do usuário que saiu — e não é enviada.
//  2. O vínculo contas/{email} era lido DEPOIS do signOut (leitura recusada): os documentos dos
//     outros logins da mesma pessoa e o próprio vínculo ficavam na nuvem.
//  3. A exclusão do login (Auth) corria em paralelo com as exclusões dos dados e podia derrubar
//     a sessão antes delas. Quando o Firebase pedia "login recente", o pedido de senha abria por
//     baixo da animação e a pessoa voltava ao login sem perceber que nada tinha sido concluído.
//  4. No novo login, resolveContaUnica procura TODOS os documentos com o mesmo e-mail e junta
//     tudo de volta; e loadData usa a cópia do aparelho quando a nuvem está vazia (e regrava).
// Agora: confirmação → pesquisa opcional e anônima → confirmação definitiva (identidade confirmada
// ANTES de apagar) → pausa a sincronização → apaga e ESPERA cada exclusão → confere no servidor →
// só então remove o login → limpa o aparelho → despedida → login. Qualquer falha para o fluxo e
// diz exatamente o que aconteceu: nada de "conta excluída" sem a conta estar excluída.
// Interrompido no meio (app fechado, sem internet): a marca local mt_exclusao_pendente faz o app
// oferecer a conclusão no próximo acesso e impede que a cópia do aparelho devolva os dados.
// ============================================================================================
const MT_EX_MOTIVOS = [
  ['parou', 'Não estou mais treinando'],
  ['outro-app', 'Encontrei outro aplicativo'],
  ['experiencia', 'Não gostei da experiência'],
  ['funcionalidades', 'Faltam funcionalidades'],
  ['dificuldade', 'Estou com dificuldades para utilizar'],
  ['nao-quero', 'Não quero mais utilizar o aplicativo'],
  ['outro', 'Outro motivo']
];
const MT_EX_PEND = 'mt_exclusao_pendente';
// caches do aparelho que não são de nenhuma conta (vídeos, mural, desafios, exercícios do app...)
const MT_EX_GLOBAIS = new Set(['metatreino_contato','metatreino_videos','metatreino_video_credits','metatreino_video_creditos',
  'mt_cali_ex','mt_cali_modelos','mt_ev_custom','metatreino_special','metatreino_ex_custom','metatreino_mural']);
let _mtEx = { motivo:'', comentario:'', rodando:false };
window.__mtExcluindo = false;

function _exPrazo(p, ms, nome){
  let t; return Promise.race([Promise.resolve(p).finally(()=>clearTimeout(t)),
    new Promise((_, rej)=>{ t = setTimeout(()=>rej(Object.assign(new Error('sem resposta' + (nome ? ' (' + nome + ')' : '')), { code:'deadline-exceeded' })), ms); })]);
}
function _exPend(){ try{ return JSON.parse(localStorage.getItem(MT_EX_PEND) || 'null'); }catch(e){ return null; } }
function _exPendGrava(o){ try{ localStorage.setItem(MT_EX_PEND, JSON.stringify(Object.assign({}, _exPend() || {}, o, { em:Date.now() }))); }catch(e){} }
function _exPendLimpa(){ try{ localStorage.removeItem(MT_EX_PEND); }catch(e){} }
function _exProvedor(u){
  const ps = ((u && u.providerData) || []).map(p=>p && p.providerId);
  if(ps.includes('google.com')) return 'google';
  if(ps.includes('password')) return 'senha';
  return 'outro';
}
function _exMsgAuth(e){
  const c = (e && e.code) || '';
  if(c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return 'a janela do Google foi fechada antes de confirmar';
  if(c === 'auth/popup-blocked') return 'o navegador bloqueou a janela do Google (permita pop-ups e tente de novo)';
  if(c === 'auth/user-mismatch') return 'a conta Google escolhida não é a desta conta';
  if(c === 'auth/network-request-failed' || c === 'deadline-exceeded') return 'sem conexão com a internet';
  try{ if(typeof authMsgErro === 'function'){ const m = authMsgErro(c); if(m) return String(m).replace(/<[^>]+>/g,''); } }catch(x){}
  return c || (e && e.message) || 'erro desconhecido';
}

// ---------- tela própria (não usa a janela do app nem a Metamorfose) ----------
function _exTela(html){
  let ov = $('mt-ex');
  if(!ov){ ov = document.createElement('div'); ov.id = 'mt-ex'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); document.body.appendChild(ov); }
  ov.innerHTML = `<div class="ex-box">${html}</div>`; ov.scrollTop = 0; ov.classList.add('on');
  try{ const mb = $('modal-back'); if(mb && mb.classList.contains('on')) closeModal(); }catch(e){}
  return ov;
}
function mtExFecha(){ const ov = $('mt-ex'); if(ov) ov.remove(); }
function mtExCancela(){
  if(_mtEx.rodando) return;
  mtExFecha(); _mtEx = { motivo:'', comentario:'', rodando:false };
  toast('💚 Que bom que você vai ficar!');
}

// ---------- 1. confirmação clara ----------
window.doDeleteAccount = function(){
  const u = (typeof fbAuth !== 'undefined' && fbAuth.currentUser) || fbUser;
  if(!u) return;
  const email = String(u.email || '').toLowerCase();
  // qualquer conta com acesso de administrador é protegida (como antes)
  if((typeof ADMIN_EMAIL !== 'undefined' && email === String(ADMIN_EMAIL).toLowerCase()) || (state && state.user && state.user.isAdmin)){
    toast('🛡️ Contas de administrador não podem ser excluídas por aqui.');
    try{ closeModal(); }catch(e){} return;
  }
  if(_mtEx.rodando) return;
  _mtEx = { motivo:'', comentario:'', rodando:false };
  // veio da janela "Vai nos deixar?" (que já mostra tudo o que será apagado): segue para a pesquisa
  if(document.querySelector('#modal-back.on #ex-o-que-sai')) mtExPesquisa();
  else mtExPasso1();
};
const MT_EX_O_QUE_SAI = `<ul class="ex-lista-m" id="ex-o-que-sai">
  <li>seu plano de treino e as respostas do cadastro</li>
  <li>todo o histórico de treinos, corridas e atividades</li>
  <li>metas, conquistas e recordes</li>
  <li>o arquivo anual e os registros de backup na nuvem</li>
  <li>preferências, tema e a organização do Início</li>
  <li>sua participação nos desafios e, se você usa, o perfil, as publicações e os comentários na Comunidade</li>
  <li>fotos de progresso, percursos e a chave da sua IA guardados neste aparelho</li>
  <li>seu login no MetaTreino</li></ul>`;
// 1ª confirmação = a janela "Vai nos deixar?" que já existia, agora dizendo exatamente o que será apagado
mtGancho('openModal', { depois(k){
  try{
    if(k !== 'delete-account') return;
    const n = document.querySelector('#modal-inner .note.note-danger'); if(!n || n.querySelector('#ex-o-que-sai')) return;
    n.innerHTML = `⚠️ <b>Isso não pode ser desfeito.</b> Serão apagados para sempre:${MT_EX_O_QUE_SAI}
      Fica só o registro do termo de ciência (e-mail, data, hora e texto aceito), para comprovar o aceite.<br><br>
      Se quiser guardar seus registros, <b>faça um backup agora</b> (para trazê-lo a uma conta nova, será preciso pedir a liberação ao suporte).
      <br><br>Depois, dá para criar uma conta nova com o mesmo e-mail — mas do zero, sem nada do histórico.`;
    const b = [...document.querySelectorAll('#modal-inner button')].find(x=>/Excluir minha conta definitivamente/.test(x.textContent));
    if(b){ b.textContent = 'Continuar com a exclusão'; b.id = 'ex-abre'; }
  }catch(e){ console.log('exclusão (janela):', e); }
}});
function mtExPasso1(){
  _exTela(`<div class="ex-ico">🗑️</div>
    <h2>Excluir sua conta</h2>
    <p class="ex-sub">Ao excluir, apagamos <b>para sempre</b>:</p>
    ${MT_EX_O_QUE_SAI.replace('ex-lista-m','ex-lista').replace('id="ex-o-que-sai"','')}
    <p class="ex-sub">Fica só o registro do termo de ciência (e-mail, data, hora e texto aceito), para comprovar o aceite.</p>
    <p class="ex-alerta">⚠️ Isso não pode ser desfeito. Se quiser guardar seus registros, baixe uma cópia antes. Para trazer essa cópia para uma conta nova, será preciso pedir a liberação ao suporte.</p>
    <button class="btn btn-ghost btn-block" onclick="mtExBackup()">💾 Baixar uma cópia dos meus dados</button>
    <button class="btn btn-perigo btn-block" id="ex-continua" onclick="mtExPesquisa()">Continuar</button>
    <button class="btn btn-ghost btn-block" onclick="mtExCancela()">Cancelar, quero ficar</button>`);
}
function mtExBackup(){ try{ if(typeof exportMyData === 'function') exportMyData(); }catch(e){ toast('Não consegui gerar a cópia agora.'); } }

// ---------- 2. pesquisa opcional (anônima; nunca segura a exclusão) ----------
function mtExPesquisa(){
  _exTela(`<div class="ex-ico">💬</div>
    <h2>Podemos saber por que você está saindo?</h2>
    <p class="ex-sub">É opcional e anônimo: a resposta é guardada sem seu nome, e-mail ou qualquer identificação.</p>
    <div class="ex-motivos" role="radiogroup">${MT_EX_MOTIVOS.map(([k,t])=>`<label class="ex-mot"><input type="radio" name="ex-mot" value="${k}"><span>${t}</span></label>`).join('')}</div>
    <textarea class="input ex-coment" id="ex-coment" maxlength="300" rows="3" placeholder="Quer contar mais? (opcional — não escreva dados pessoais)"></textarea>
    <button class="btn btn-primary btn-block" id="ex-pesq-ok" onclick="mtExPesquisaSegue(true)">Continuar</button>
    <button class="btn btn-ghost btn-block" id="ex-pesq-pula" onclick="mtExPesquisaSegue(false)">Pular</button>`);
}
// tira do comentário o que poderia identificar a pessoa (e-mail, telefone, números longos, @usuário)
function _exLimpaComentario(t){
  return String(t || '').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[removido]').replace(/@\w+/g, '[removido]')
    .replace(/(\+?\d[\d\s().-]{6,}\d)/g, '[removido]').replace(/\s+/g, ' ').trim().slice(0, 300);
}
function mtExPesquisaSegue(enviar){
  _mtEx.motivo = ''; _mtEx.comentario = '';
  if(enviar){
    const r = document.querySelector('#mt-ex input[name="ex-mot"]:checked');
    _mtEx.motivo = r ? r.value : '';
    _mtEx.comentario = _exLimpaComentario(($('ex-coment') || {}).value);
  }
  mtExConfirma();
}
// grava a resposta em feedbackSaida (coleção nova — veja firestore.rules.exclusao-rc27). Sem uid, sem e-mail,
// sem nome; só o mês (não o horário exato) e a versão. Se as regras ainda não foram publicadas, a gravação
// é recusada e a exclusão segue normalmente.
function _exPesquisaEnvia(){
  if(!_mtEx.motivo && !_mtEx.comentario) return Promise.resolve('pulada');
  const d = new Date();
  const doc = { motivo: _mtEx.motivo || 'nao-informado', comentario: _mtEx.comentario || '',
    mes: d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0'), versao: String(typeof APP_VERSION !== 'undefined' ? APP_VERSION : '') };
  try{ return _exPrazo(db.collection('feedbackSaida').add(doc), 6000, 'pesquisa').then(()=>'enviada', e=>{ console.log('pesquisa de saída não registrada:', e && (e.code || e.message)); return 'recusada'; }); }
  catch(e){ return Promise.resolve('recusada'); }
}

// ---------- 3. confirmação definitiva ----------
function mtExConfirma(){
  const u = (typeof fbAuth !== 'undefined' && fbAuth.currentUser) || fbUser;
  if(!u){ _exTela(`<h2>Sessão encerrada</h2><p class="ex-sub">Entre na sua conta de novo para excluí-la.</p><button class="btn btn-primary btn-block" onclick="location.reload()">Ir para o login</button>`); return; }
  const prov = _exProvedor(u);
  _exTela(`<div class="ex-ico">⚠️</div>
    <h2>Última confirmação</h2>
    <p class="ex-sub">A conta <b>${mtEsc(u.email || '')}</b> e os dados dela serão apagados agora. Só o registro do termo de ciência é mantido. Depois não há como recuperar.</p>
    ${prov === 'senha' ? `<div class="field"><label>Digite sua senha para confirmar que é você</label><input class="input" type="password" id="ex-senha" autocomplete="current-password"></div>`
      : prov === 'google' ? `<p class="ex-sub">Por segurança, o Google vai pedir para você confirmar que é você.</p>` : ''}
    <div class="field"><label>Para confirmar, digite <b>EXCLUIR</b></label><input class="input" id="ex-palavra" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
    <div id="ex-erro" class="ex-erro" role="alert"></div>
    <button class="btn btn-perigo btn-block" id="ex-go" onclick="mtExExecuta()">Excluir minha conta para sempre</button>
    <button class="btn btn-ghost btn-block" id="ex-cancela" onclick="mtExCancela()">Cancelar</button>`);
}
// a confirmação de identidade abre DENTRO do toque (o Google exige um gesto para abrir a janela)
function mtExExecuta(){
  if(_mtEx.rodando) return;
  const u = (typeof fbAuth !== 'undefined' && fbAuth.currentUser) || fbUser;
  const erro = t=>{ const e = $('ex-erro'); if(e) e.innerHTML = t; };
  if(!u){ erro('Sua sessão terminou. Entre de novo para excluir a conta.'); return; }
  if(String(($('ex-palavra') || {}).value || '').trim().toUpperCase() !== 'EXCLUIR'){ erro('Digite <b>EXCLUIR</b> para confirmar.'); return; }
  const prov = _exProvedor(u);
  let reauth;
  try{
    if(prov === 'google' && u.reauthenticateWithPopup) reauth = u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
    else if(prov === 'senha' && u.reauthenticateWithCredential){
      const s = ($('ex-senha') || {}).value || '';
      if(!s){ erro('Digite sua senha.'); return; }
      reauth = u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, s));
    } else reauth = Promise.resolve();
  }catch(e){ reauth = Promise.reject(e); }
  _mtEx.rodando = true;
  const bt = $('ex-go'); if(bt){ bt.disabled = true; bt.textContent = '⏳ Confirmando sua identidade...'; }
  const cc = $('ex-cancela'); if(cc) cc.disabled = true;
  reauth.then(()=>_exRoda(u), e=>{
    _mtEx.rodando = false;
    if(bt){ bt.disabled = false; bt.textContent = 'Excluir minha conta para sempre'; } if(cc) cc.disabled = false;
    erro('Não foi possível confirmar sua identidade: ' + mtEsc(_exMsgAuth(e)) + '. <b>Nada foi apagado.</b>');
  });
}

// ---------- 4. exclusão (com progresso real, etapa por etapa) ----------
const MT_EX_PASSOS = [
  ['id', 'Identidade confirmada'],
  ['pausa', 'Pausando a sincronização'],
  ['dados', 'Apagando plano, treinos e histórico'],
  ['extras', 'Apagando arquivo anual, backups e desafios'],
  ['confere', 'Conferindo no servidor se tudo saiu'],
  ['login', 'Removendo seu login'],
  ['aparelho', 'Limpando este aparelho']
];
function _exProgresso(){
  _exTela(`<div class="ex-ico">🗑️</div><h2>Excluindo sua conta</h2>
    <p class="ex-sub">Não feche o app. Cada etapa só aparece como concluída depois de confirmada.</p>
    <ol class="ex-passos">${MT_EX_PASSOS.map(([k,t])=>`<li id="exp-${k}" data-st="espera"><i></i><span>${t}</span></li>`).join('')}</ol>
    <div id="ex-rodape"></div>`);
}
function _exMarca(k, st){ const li = $('exp-' + k); if(li) li.dataset.st = st; }
function _exParaSync(){
  window.__mtExcluindo = true;
  try{ paraDeOuvirNuvem(); }catch(e){}
  try{ _exParaOuvinte(); }catch(e){}
  try{ clearTimeout(cloudSyncTimer); }catch(e){}
}
async function _exRoda(u){
  const email = String(u.email || '').toLowerCase();
  _exProgresso(); _exMarca('id', 'ok');
  _mtEx.estadoTxt = (()=>{ try{ return JSON.stringify(state || {}); }catch(e){ return ''; } })();
  // 1) nada mais é gravado na nuvem por este aparelho; o último envio pendente termina antes de apagar
  _exMarca('pausa', 'rodando');
  _exParaSync();
  try{ if(window.__mtUltimoEnvio) await _exPrazo(Promise.resolve(window.__mtUltimoEnvio).catch(()=>{}), 8000); }catch(e){}
  _exMarca('pausa', 'ok');
  const pesquisa = _exPesquisaEnvia();   // em paralelo: não atrasa nada
  // 2) todos os documentos desta pessoa (um por forma de login), lidos do SERVIDOR
  const uids = new Set([(typeof uidDados === 'function' ? uidDados() : null), u.uid].filter(Boolean));
  try{
    const c = await _exPrazo(db.collection('contas').doc(email).get({ source:'server' }), 15000, 'vínculo');
    if(c.exists){ const d = c.data() || {}; [d.uid].concat(Array.isArray(d.uids) ? d.uids : []).filter(Boolean).forEach(x=>uids.add(x)); }
  }catch(e){ console.log('exclusão: vínculo', e); }
  for(const v of new Set([u.email, email].filter(Boolean))){
    try{ const q = await _exPrazo(db.collection('usuarios').where('email', '==', v).get({ source:'server' }), 15000, 'busca'); q.forEach(d=>uids.add(d.id)); }
    catch(e){ console.log('exclusão: busca por e-mail', e && (e.code || e.message)); }
  }
  _exPendGrava({ uids:[...uids], email, etapa:'dados' });
  const eventos = new Set(Object.keys((state && state.eventos) || {}));
  try{ const ds = await _exPrazo(db.collection('desafiosTematicos').get(), 15000, 'desafios'); ds.forEach(d=>eventos.add(d.id)); }catch(e){}
  _mtEx.ctx = { u, email, uids, eventos, pesquisa };
  return _exApaga();
}
async function _exApaga(){
  const { u, email, uids, eventos } = _mtEx.ctx;
  const criticas = [], secundarias = [];
  const tenta = async (lista, nome, f)=>{ try{ await _exPrazo(f(), 25000, nome); }catch(e){ lista.push(nome + ' (' + ((e && e.code) || 'erro') + ')'); console.log('exclusão:', nome, e); } };
  const listaIds = async ref=>{ const s = await ref.get({ source:'server' }); const ids = []; s.forEach(d=>ids.push(d.id)); return ids; };
  for(const uid of [...uids]){
    // só apaga documento que é MESMO desta conta (o e-mail gravado no documento confere)
    try{
      const d = await _exPrazo(db.collection('usuarios').doc(uid).get({ source:'server' }), 15000);
      const em = d.exists ? String((d.data() || {}).email || '').toLowerCase() : '';
      if(em && em !== email){ uids.delete(uid); continue; }
    }catch(e){}
    const ref = db.collection('usuarios').doc(uid);
    _exMarca('extras', 'rodando');
    await tenta(criticas, 'arquivo anual', async ()=>{ for(const id of await listaIds(ref.collection('arquivo'))) await ref.collection('arquivo').doc(id).delete(); });
    await tenta(secundarias, 'registros de backup', async ()=>{ for(const id of await listaIds(ref.collection('backups'))) await ref.collection('backups').doc(id).delete(); });
    await tenta(secundarias, 'participação nos desafios', async ()=>{
      for(const k of eventos){ const r = db.collection('desafiosTematicos').doc(k).collection('participantes').doc(uid); const x = await r.get(); if(x.exists) await r.delete(); }
    });
    _exMarca('dados', 'rodando');
    await tenta(criticas, 'plano, treinos e histórico', ()=>ref.delete());
  }
  // grupo da casa (recurso antigo): sai do grupo se ainda estiver em um
  await tenta(secundarias, 'grupo compartilhado', async ()=>{
    const id = (typeof famId === 'function') ? famId() : null; if(!id) return;
    const meu = (typeof _famUid === 'function') ? _famUid() : u.uid;
    const c = (typeof famCache === 'function' && famCache()) || {};
    const outros = (c.membros || []).filter(x=>x !== meu);
    if(!outros.length) await db.collection('familias').doc(id).delete();
    else {
      const campos = { membros: firebase.firestore.FieldValue.arrayRemove(meu), ['nomes.' + meu]: firebase.firestore.FieldValue.delete(), ['perfis.' + meu]: firebase.firestore.FieldValue.delete() };
      if(c.dono === meu) campos.dono = outros[0];
      await db.collection('familias').doc(id).update(campos);
    }
  });
  await tenta(criticas, 'vínculo da conta', ()=>db.collection('contas').doc(email).delete());
  _exMarca('extras', criticas.length || secundarias.length ? 'erro' : 'ok');
  _exMarca('dados', criticas.length ? 'erro' : 'ok');
  if(criticas.length) return _exFalhaDados(criticas.concat(secundarias));
  // 3) confere no servidor
  _exMarca('confere', 'rodando');
  const sobras = await _exConfere();
  if(sobras.criticas.length){ _exMarca('confere', 'erro'); return _exFalhaDados(sobras.criticas.concat(sobras.secundarias), true); }
  const pend = [...new Set(secundarias.concat(sobras.secundarias))];
  if(pend.length){ _exMarca('confere', 'erro'); return _exParcial(pend); }
  _exMarca('confere', 'ok');
  return _exLogin();
}
// leitura direta do servidor: só passa se nada desta conta continuar lá
async function _exConfere(){
  const { u, email, uids, eventos } = _mtEx.ctx;
  const criticas = [], secundarias = [];
  const vazio = async (ref, nome, lista)=>{ try{ const s = await _exPrazo(ref.get({ source:'server' }), 15000, nome); let n = 0; s.forEach(()=>n++); if(n) lista.push(nome + ' (' + n + ' restante' + (n > 1 ? 's' : '') + ')'); }catch(e){ lista.push(nome + ' (não deu para conferir: ' + ((e && e.code) || 'erro') + ')'); } };
  for(const uid of uids){
    const ref = db.collection('usuarios').doc(uid);
    try{ const d = await _exPrazo(ref.get({ source:'server' }), 15000); if(d.exists) criticas.push('plano, treinos e histórico (ainda na nuvem)'); }
    catch(e){ criticas.push('plano, treinos e histórico (não deu para conferir: ' + ((e && e.code) || 'erro') + ')'); }
    await vazio(ref.collection('arquivo'), 'arquivo anual', criticas);
    await vazio(ref.collection('backups'), 'registros de backup', secundarias);
    for(const k of eventos){
      try{ const x = await _exPrazo(db.collection('desafiosTematicos').doc(k).collection('participantes').doc(uid).get({ source:'server' }), 15000); if(x.exists){ secundarias.push('participação nos desafios'); break; } }catch(e){}
    }
  }
  try{ const c = await _exPrazo(db.collection('contas').doc(email).get({ source:'server' }), 15000); if(c.exists) criticas.push('vínculo da conta (ainda na nuvem)'); }
  catch(e){ criticas.push('vínculo da conta (não deu para conferir: ' + ((e && e.code) || 'erro') + ')'); }
  // nenhum documento com este e-mail pode sobrar (é o que o próximo login procuraria)
  for(const v of new Set([u.email, email].filter(Boolean))){
    try{ const q = await _exPrazo(db.collection('usuarios').where('email', '==', v).get({ source:'server' }), 15000); let n = 0; q.forEach(d=>{ n++; uids.add(d.id); }); if(n) criticas.push('documento com este e-mail (' + n + ')'); }
    catch(e){ /* busca recusada pelas regras: os documentos conhecidos já foram conferidos um a um acima */ }
  }
  return { criticas:[...new Set(criticas)], secundarias:[...new Set(secundarias)] };
}
function _exRodape(html){ const r = $('ex-rodape'); if(r) r.innerHTML = html; }
function _exFalhaDados(lista, conferencia){
  _mtEx.rodando = false;
  _exRodape(`<div class="ex-falha" role="alert"><b>${conferencia ? 'A conferência encontrou dados que não saíram.' : 'Não consegui apagar tudo.'}</b>
    <ul>${lista.map(x=>`<li>${mtEsc(x)}</li>`).join('')}</ul>
    <p><b>Seu login NÃO foi removido</b> e a conta não foi dada como excluída. Confira a internet e tente de novo.</p></div>
    <button class="btn btn-perigo btn-block" id="ex-retenta" onclick="mtExTentaDeNovo()">Tentar de novo</button>
    <button class="btn btn-ghost btn-block" onclick="location.reload()">Fechar e terminar depois</button>`);
}
// o que é secundário (participação em desafios, registros de backup) pode depender das regras do Firestore:
// a pessoa decide, sabendo exatamente o que fica
function _exParcial(lista){
  _mtEx.rodando = false;
  _exRodape(`<div class="ex-falha" role="alert"><b>Seus dados principais já foram apagados</b> (plano, treinos, histórico, arquivo anual e vínculo), mas estes itens não saíram:
    <ul>${lista.map(x=>`<li>${mtEsc(x)}</li>`).join('')}</ul>
    <p>Eles não trazem seus treinos de volta. Você pode tentar de novo ou concluir a exclusão mesmo assim — nesse caso, esses itens ficam até o suporte removê-los.</p></div>
    <button class="btn btn-primary btn-block" id="ex-retenta" onclick="mtExTentaDeNovo()">Tentar de novo</button>
    <button class="btn btn-perigo btn-block" id="ex-conclui" onclick="mtExConcluiAssim()">Concluir a exclusão mesmo assim</button>`);
}
function mtExTentaDeNovo(){
  if(_mtEx.rodando || !_mtEx.ctx) return;
  _mtEx.rodando = true; _exRodape('');
  ['dados','extras','confere'].forEach(k=>_exMarca(k, 'espera'));
  _exApaga().catch(e=>_exFalhaDados(['erro inesperado: ' + ((e && e.message) || e)]));
}
function mtExConcluiAssim(){
  if(_mtEx.rodando) return;
  _mtEx.rodando = true; _exRodape(''); _exMarca('confere', 'ok');
  _exLogin();
}
// ---------- 5. só agora o login é removido ----------
async function _exLogin(){
  const { u } = _mtEx.ctx;
  _exPendGrava({ etapa:'login' });
  _exMarca('login', 'rodando');
  try{ await _exPrazo(_mtEx.ctx.pesquisa, 5000); }catch(e){}   // a pesquisa precisa do login; espera no máximo 5 s
  try{
    await _exPrazo(u.delete(), 20000, 'login');
  }catch(e){
    _mtEx.rodando = false; _exMarca('login', 'erro');
    if(e && e.code === 'auth/requires-recent-login'){
      _exRodape(`<div class="ex-falha" role="alert"><b>Seus dados já foram apagados.</b> Falta só remover o login, e o Firebase pede que você confirme sua identidade mais uma vez.</div>
        ${_exProvedor(u) === 'senha' ? `<div class="field"><label>Sua senha</label><input class="input" type="password" id="ex-senha2" autocomplete="current-password"></div>` : ''}
        <div id="ex-erro" class="ex-erro"></div>
        <button class="btn btn-perigo btn-block" id="ex-reauth" onclick="mtExReautentica()">Confirmar e remover o login</button>`);
    } else {
      _exRodape(`<div class="ex-falha" role="alert"><b>Seus dados já foram apagados</b>, mas não consegui remover o login agora (${mtEsc(_exMsgAuth(e))}). A conta ainda não está excluída por completo.</div>
        <button class="btn btn-perigo btn-block" id="ex-retenta-login" onclick="mtExTentaLogin()">Tentar de novo</button>
        <button class="btn btn-ghost btn-block" onclick="location.reload()">Fechar e terminar depois</button>`);
    }
    return;
  }
  _exMarca('login', 'ok');
  _exPendGrava({ etapa:'limpeza' });
  await _exAparelho();
  _exPendLimpa();
  _mtEx.rodando = false;
  mtExDespedida();
}
function mtExTentaLogin(){ if(_mtEx.rodando) return; _mtEx.rodando = true; _exRodape(''); _exLogin(); }
function mtExReautentica(){
  if(_mtEx.rodando) return;
  const { u } = _mtEx.ctx; const erro = t=>{ const e = $('ex-erro'); if(e) e.innerHTML = t; };
  let p;
  try{
    if(_exProvedor(u) === 'google') p = u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
    else if(_exProvedor(u) === 'senha'){ const s = ($('ex-senha2') || {}).value || ''; if(!s){ erro('Digite sua senha.'); return; } p = u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, s)); }
    else p = Promise.resolve();
  }catch(e){ p = Promise.reject(e); }
  _mtEx.rodando = true;
  p.then(()=>{ _exRodape(''); _exLogin(); }, e=>{ _mtEx.rodando = false; erro('Não foi possível confirmar: ' + mtEsc(_exMsgAuth(e)) + '.'); });
}
// ---------- 6. limpa o aparelho (só o que é desta conta) ----------
function _exLimpaLocal(uids, email, soIds){
  const ids = [...(uids || []), email].filter(Boolean).map(x=>String(x).toLowerCase());
  const prefixosId = [(typeof DATA_PREFIX === 'string' ? DATA_PREFIX : 'metatreino_cache_'), 'mt_conta_', 'metatreino_access_', 'mt_nuvem_ok_'];
  let n = 0;
  try{
    Object.keys(localStorage).forEach(k=>{
      if(k === MT_EX_PEND || !/^(mt_|mt-|mt\d+[a-z]?_|metatreino)/i.test(k)) return;      // chaves de fora do app (e do simulador de testes)
      const kl = k.toLowerCase();
      if(ids.some(id=>kl.includes(id))){ localStorage.removeItem(k); n++; return; }
      if(/^mt\d/i.test(k)) return;                                              // RC 36.32: mt3621_, mt353_…: só as que têm o id da conta
      if(soIds) return;                                                         // outra conta está logada: só o que tem o id da excluída
      if(prefixosId.some(p=>k.startsWith(p))) return;                         // de outra conta usada neste aparelho
      if(/@/.test(k) || /[A-Za-z0-9]{20,}/.test(k)) return;                   // idem (e-mail ou uid no nome)
      if(MT_EX_GLOBAIS.has(k)) return;                                          // conteúdo do app, não da conta
      localStorage.removeItem(k); n++;                                          // preferências e sessão desta conta
    });
  }catch(e){}
  try{ sessionStorage.clear(); }catch(e){}
  return n;
}
async function _exAparelho(){
  const { uids, email } = _mtEx.ctx;
  _exMarca('aparelho', 'rodando');
  _exLimpaLocal([...uids], email);
  try{ if(typeof fotoApagarTodas === 'function') await _exPrazo(fotoApagarTodas([...uids]), 4000); }catch(e){}
  try{ if(typeof mt32ApagaChaveIA === 'function') await _exPrazo(mt32ApagaChaveIA([...uids]), 3000); }catch(e){}   // RC 36.32
  // percursos/arquivos de atividades: só os que pertencem a esta conta (citados no estado dela)
  try{
    const txt = _mtEx.estadoTxt || '';
    if(txt && typeof _atvDB === 'function'){
      const bd = await _exPrazo(_atvDB(), 3000);
      await _exPrazo(new Promise(ok=>{ const tx = bd.transaction('itens', 'readwrite'); const st = tx.objectStore('itens'); const q = st.getAllKeys();
        q.onsuccess = ()=>{ (q.result || []).forEach(id=>{ if(txt.includes(JSON.stringify(String(id)))) st.delete(id); }); }; tx.oncomplete = ok; tx.onerror = ok; }), 3000);
    }
  }catch(e){}
  try{ await _exPrazo(fbAuth.signOut(), 3000); }catch(e){}
  try{ fbUser = null; }catch(e){}
  try{ state = { user:null, active:'lift', modules:{lift:null,run:null}, progress:{}, prs:{}, weights:[], trophies:[], stats:{liftTotal:0,runTotal:0,runKmTotal:0,walkTotal:0,walkKmTotal:0,bikeTotal:0,bikeKmTotal:0}, ui:{tab:'home',selectedSession:null} }; }catch(e){}
  _exMarca('aparelho', 'ok');
}

// ---------- 7. despedida (independente do app: nunca carrega o plano) ----------
// Mesma identidade da Metamorfose (traço contínuo que vira um objeto), sem usar nem alterar a dela:
// o halter se desfaz e vira uma montanha com o sol nascendo — a próxima jornada.
const MT_EX_HALTER = 'M14 40 L24 40 L24 46 L76 46 L76 40 L86 40 L86 60 L76 60 L76 54 L24 54 L24 60 L14 60 Z';
const MT_EX_MONTANHA = 'M12 72 L26 56 L34 46 L40 52 L48 41 L56 30 L62 38 L66 43 L72 38 L80 55 L88 72 L50 72 Z';
let _exVoltando = false;
function mtExDespedida(){
  mtExFecha();
  const velha = $('mt-adeus'); if(velha) velha.remove();
  const ov = document.createElement('div'); ov.id = 'mt-adeus'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-live','polite');
  ov.innerHTML = `<div class="ad-box">
      <div class="ad-marca">METATREINO</div>
      <div class="ad-palco" aria-hidden="true"><div class="ad-halo"></div>
        <svg class="ad-svg" viewBox="0 0 100 100">
          <circle class="ad-orbita" cx="50" cy="50" r="46"/>
          <path class="ad-forma" pathLength="1" d="${MT_EX_HALTER}"><animate attributeName="d" begin="1.9s" dur="1.3s" fill="freeze" calcMode="spline" keySplines=".45 0 .25 1" values="${MT_EX_HALTER};${MT_EX_MONTANHA}"/></path>
          <circle class="ad-sol" cx="74" cy="25" r="6"/>
        </svg></div>
      <h2 class="ad-t1">Vamos sentir sua falta.</h2>
      <p class="ad-t2">Obrigado por fazer parte da nossa jornada. Cada treino, cada conquista e cada evolução fizeram parte dessa história.</p>
      <p class="ad-t3">Que sua próxima jornada seja incrível!</p>
      <button class="btn btn-ghost ad-bt" id="ad-volta" onclick="mtExVoltaLogin()">Voltar para o login</button>
    </div>`;
  document.body.appendChild(ov);
  try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches){ const f = ov.querySelector('.ad-forma'); f.querySelector('animate').remove(); f.setAttribute('d', MT_EX_MONTANHA); } }catch(e){}
  requestAnimationFrame(()=>ov.classList.add('on'));
  setTimeout(()=>mtExVoltaLogin(), 15000);
}
// recarrega a página: nada da conta fica na memória, e o cache do Firestore deste aparelho é apagado
async function mtExVoltaLogin(){
  if(_exVoltando) return; _exVoltando = true;
  const ov = $('mt-adeus'); if(ov) ov.classList.add('sai');
  try{ await _exPrazo(db.terminate(), 2500); await _exPrazo(db.clearPersistence(), 2500); }catch(e){ console.log('cache do Firestore:', e && (e.code || e.message)); }
  setTimeout(()=>{ try{ location.replace(location.pathname); }catch(e){ location.reload(); } }, 450);
}

// ---------- proteções: nada volta para a nuvem durante/depois da exclusão ----------
const _syncToCloudEx = window.syncToCloud;
window.syncToCloud = function(){
  if(window.__mtExcluindo || window.__mtExRetomar || window.__mtContaApagada) return;
  return _syncToCloudEx.apply(this, arguments);
};
const _saveDataEx = window.saveData;
window.saveData = function(){
  if(window.__mtExcluindo || window.__mtContaApagada) return;
  return _saveDataEx.apply(this, arguments);
};
// próximo acesso depois de uma exclusão interrompida, ou de uma conta apagada em outro aparelho
function _exLimpaCache(uids){
  (uids || []).forEach(uid=>{ try{ localStorage.removeItem(localCacheKey(uid)); localStorage.removeItem('mt_nuvem_ok_' + uid); }catch(e){} });
}
const _loadDataEx = window.loadData;
window.loadData = async function(){
  try{
    const p = _exPend();
    if(p && fbUser){
      if((p.uids || []).includes(fbUser.uid) && p.etapa !== 'limpeza'){
        // a exclusão desta conta não terminou: a cópia do aparelho não pode devolver nada
        _exLimpaCache(p.uids); window.__mtExRetomar = p;
        setTimeout(mtExRetomaTela, 900);
      } else {
        // marca antiga (login já removido, ou outra conta): termina a limpeza e esquece a marca
        _exLimpaLocal((p.uids || []).filter(x=>x !== fbUser.uid), p.email === String(fbUser.email || '').toLowerCase() ? null : p.email, true);
        _exPendLimpa();
      }
    }
    if(fbUser && !window.__mtExRetomar) await _exConfereApagadaFora();
  }catch(e){ console.log('exclusão (conferência no carregamento):', e); }
  return _loadDataEx.apply(this, arguments);
};
// este aparelho já gravou esta conta na nuvem (mt_nuvem_ok_) e tem cópia local, mas o servidor diz que o
// documento não existe mais → a conta foi excluída em outro aparelho (ou pelo suporte). A cópia local não
// pode recriar a conta.
async function _exConfereApagadaFora(){
  const uid = uidDados(); if(!uid) return;
  let ack = null, local = null;
  try{ ack = localStorage.getItem('mt_nuvem_ok_' + uid); local = localStorage.getItem(localCacheKey(uid)); }catch(e){}
  if(!ack || !local) return;
  let existe = true;
  try{ const d = await _exPrazo(db.collection('usuarios').doc(uid).get({ source:'server' }), 6000); existe = d.exists; }catch(e){ return; }   // sem resposta: não conclui nada
  if(!existe) _exApagadaFora(uid);
}
function _exApagadaFora(uid){
  if(window.__mtContaApagada || window.__mtExcluindo) return;
  window.__mtContaApagada = true;
  try{ paraDeOuvirNuvem(); }catch(e){} try{ _exParaOuvinte(); }catch(e){}
  _exLimpaCache([uid]);
  _exTela(`<div class="ex-ico">🗂️</div><h2>Esta conta foi excluída</h2>
    <p class="ex-sub">Os dados desta conta foram apagados (em outro aparelho ou pelo suporte). Por segurança, você vai sair dela neste aparelho.</p>
    <button class="btn btn-primary btn-block" id="ex-fora-ok" onclick="mtExSaiApagada()">Ok</button>`);
}
async function mtExSaiApagada(){
  try{ _exLimpaLocal([uidDados(), fbUser && fbUser.uid].filter(Boolean), fbUser && fbUser.email); }catch(e){}
  try{ await _exPrazo(fbAuth.signOut(), 3000); }catch(e){}
  location.replace(location.pathname);
}
// com o app aberto em dois aparelhos: se o documento some do servidor depois de ter existido, este
// aparelho para de gravar (senão recriaria a conta com a cópia local)
let _exOuvinte = null, _exViu = false;
function _exParaOuvinte(){ try{ if(_exOuvinte) _exOuvinte(); }catch(e){} _exOuvinte = null; _exViu = false; }
function _exOuve(){
  try{
    if(_exOuvinte || !fbUser || window.__mtExcluindo) return;
    const uid = uidDados(); if(!uid) return;
    _exViu = false;
    _exOuvinte = db.collection('usuarios').doc(uid).onSnapshot(doc=>{
      try{
        if(!doc || (doc.metadata && (doc.metadata.fromCache || doc.metadata.hasPendingWrites))) return;
        if(doc.exists){ _exViu = true; return; }
        if(_exViu && uid === uidDados()) _exApagadaFora(uid);
      }catch(e){}
    }, ()=>{ _exOuvinte = null; });
  }catch(e){ _exOuvinte = null; }
}
mtGancho('ouveNuvem', { depois(){ _exOuve(); } });
// RC 36.32: no carregamento normal o ouvinte da nuvem liga sem passar pelo gancho acima, e este detector nunca começava:
// com a conta excluída em outro aparelho, este seguia gravando e recriava a conta. Agora o Início também o liga (uma vez só).
mtGancho('renderHome', { depois(){ _exOuve(); } });
mtGancho('paraDeOuvirNuvem', { depois(){ _exParaOuvinte(); } });
// a tela de retomada
function mtExRetomaTela(){
  const p = window.__mtExRetomar; if(!p) return;
  const soLogin = p.etapa === 'login';
  _exTela(`<div class="ex-ico">⏸️</div><h2>A exclusão da sua conta não terminou</h2>
    <p class="ex-sub">${soLogin ? 'Seus dados já foram apagados; falta remover o login.' : 'Ela foi interrompida no meio: parte dos dados pode já ter sido apagada.'}
    Nenhum dado deste aparelho foi devolvido para a nuvem.</p>
    <button class="btn btn-perigo btn-block" id="ex-retoma" onclick="mtExRetoma()">Concluir a exclusão</button>
    <button class="btn btn-ghost btn-block" id="ex-mantem" onclick="mtExMantem()">Manter minha conta</button>`);
}
function mtExRetoma(){ _mtEx = { motivo:'', comentario:'', rodando:false }; mtExConfirma(); }
function mtExMantem(){
  _exPendLimpa(); window.__mtExRetomar = null; mtExFecha();
  location.reload();
}

// ---------- estilos ----------
(function(){
  if(document.getElementById('rc27-exclusao-css')) return;
  const st = document.createElement('style'); st.id = 'rc27-exclusao-css';
  st.textContent = `
#mt-ex{position:fixed;inset:0;z-index:9700;overflow:auto;background:var(--bg,#0b0e12);display:flex;justify-content:center;
  padding:calc(22px + env(safe-area-inset-top,0px)) 18px calc(24px + env(safe-area-inset-bottom,0px))}
#mt-ex .ex-box{width:min(100%,440px);margin:auto 0;display:flex;flex-direction:column;gap:10px}
#mt-ex h2{margin:0;font:800 21px/1.25 Outfit,system-ui,sans-serif;color:var(--text-strong,var(--text));text-align:center}
#mt-ex .ex-ico{font-size:34px;text-align:center;line-height:1}
#mt-ex .ex-sub{margin:0;color:var(--text-dim);font-size:13px;line-height:1.55;text-align:center}
#mt-ex .ex-lista{margin:2px 0;padding:12px 14px 12px 30px;border-radius:16px;background:var(--surface,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08));
  color:var(--text);font-size:13px;line-height:1.7}
#modal-inner .ex-lista-m{margin:8px 0;padding-left:18px;line-height:1.65}
#mt-ex .ex-alerta{margin:0;padding:10px 12px;border-radius:12px;font-size:12px;line-height:1.5;color:var(--text);
  background:color-mix(in srgb,var(--danger,#e5484d) 10%,transparent);border:1px solid color-mix(in srgb,var(--danger,#e5484d) 35%,transparent)}
#mt-ex .btn{margin:0}
#mt-ex .ex-motivos{display:flex;flex-direction:column;gap:7px}
#mt-ex .ex-mot{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.1));
  background:var(--surface,rgba(255,255,255,.03));font-size:14px;color:var(--text);cursor:pointer}
#mt-ex .ex-mot input{accent-color:var(--primary);width:18px;height:18px;margin:0;flex:none}
#mt-ex .ex-mot:has(input:checked){border-color:var(--primary);background:color-mix(in srgb,var(--primary) 10%,transparent)}
#mt-ex .ex-coment{width:100%;resize:vertical;min-height:70px;font-size:14px}
#mt-ex .field{margin:0}
#mt-ex .ex-erro{min-height:4px;font-size:13px;line-height:1.45;color:var(--danger-soft,#ff8a8a);text-align:center}
#mt-ex .ex-passos{list-style:none;margin:4px 0;padding:0;display:flex;flex-direction:column;gap:9px}
#mt-ex .ex-passos li{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--text-mute);transition:color .3s}
#mt-ex .ex-passos i{width:20px;height:20px;border-radius:50%;flex:none;border:2px solid var(--line-strong,rgba(255,255,255,.2));display:grid;place-items:center;font-style:normal;font-size:12px}
#mt-ex .ex-passos li[data-st="rodando"]{color:var(--text)}
#mt-ex .ex-passos li[data-st="rodando"] i{border-color:var(--primary);border-top-color:transparent;animation:exGira .8s linear infinite}
#mt-ex .ex-passos li[data-st="ok"]{color:var(--text)}
#mt-ex .ex-passos li[data-st="ok"] i{background:var(--cheio,var(--primary));border-color:var(--primary)}
#mt-ex .ex-passos li[data-st="ok"] i::after{content:"✓";color:var(--on-primary,#fff);font-weight:800}
#mt-ex .ex-passos li[data-st="erro"]{color:var(--danger-soft,#ff8a8a)}
#mt-ex .ex-passos li[data-st="erro"] i{border-color:var(--danger,#e5484d)}
#mt-ex .ex-passos li[data-st="erro"] i::after{content:"!";color:var(--danger-soft,#ff8a8a);font-weight:800}
#mt-ex #ex-rodape{display:flex;flex-direction:column;gap:9px}
#mt-ex .ex-falha{padding:11px 13px;border-radius:12px;font-size:13px;line-height:1.5;color:var(--text);
  background:color-mix(in srgb,var(--danger,#e5484d) 10%,transparent);border:1px solid color-mix(in srgb,var(--danger,#e5484d) 35%,transparent)}
#mt-ex .ex-falha ul{margin:6px 0;padding-left:18px}#mt-ex .ex-falha p{margin:6px 0 0}
@keyframes exGira{to{transform:rotate(360deg)}}
/* despedida — identidade da Metamorfose (traço contínuo, halo, órbita), em tela própria */
#mt-adeus{position:fixed;inset:0;z-index:9800;display:grid;place-items:center;padding:24px 22px calc(24px + env(safe-area-inset-bottom,0px));
  background-color:var(--bg,#0b0e12);background-image:radial-gradient(90% 55% at 50% 34%,rgba(var(--primary-rgb,255,106,43),.10),transparent 70%);
  opacity:0;transition:opacity .5s ease}
#mt-adeus.on{opacity:1}#mt-adeus.sai{opacity:0;transition:opacity .45s ease}
#mt-adeus .ad-box{width:min(92vw,380px);display:grid;justify-items:center;text-align:center;gap:14px}
#mt-adeus .ad-marca{font:800 11.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.38em;padding-left:.38em;color:var(--text-strong,var(--text))}
#mt-adeus .ad-palco{position:relative;width:min(52vw,200px);aspect-ratio:1;display:grid;place-items:center}
#mt-adeus .ad-halo{position:absolute;inset:12%;border-radius:50%;background:radial-gradient(circle,rgba(var(--primary-rgb,255,106,43),.18),transparent 68%);animation:adRespira 3.4s ease-in-out infinite}
#mt-adeus .ad-svg{position:relative;width:100%;height:100%;overflow:visible}
#mt-adeus .ad-orbita{fill:none;stroke:color-mix(in srgb,var(--text,#fff) 12%,transparent);stroke-width:.6;stroke-dasharray:1.2 5.2;transform-origin:50px 50px;animation:adGira 24s linear infinite}
#mt-adeus .ad-forma{fill:rgba(var(--primary-rgb,255,106,43),0);stroke:var(--primary,#ff6a2b);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;
  stroke-dasharray:1;stroke-dashoffset:1;filter:drop-shadow(0 0 6px rgba(var(--primary-rgb,255,106,43),.35));
  animation:adTraca 1.5s ease forwards .25s, adPreenche .9s ease forwards 3.2s}
#mt-adeus .ad-sol{fill:var(--primary-2,var(--primary,#ff6a2b));opacity:0;transform-box:fill-box;transform-origin:50% 50%;animation:adSol 1s ease forwards 3.1s}
#mt-adeus .ad-t1{margin:6px 0 0;font:800 23px/1.2 Outfit,system-ui,sans-serif;color:var(--text-strong,var(--text));opacity:0;animation:adSobe .7s ease forwards .7s}
#mt-adeus .ad-t2{margin:0;font-size:14px;line-height:1.6;color:var(--text-dim);opacity:0;animation:adSobe .7s ease forwards 2.3s}
#mt-adeus .ad-t3{margin:0;font:700 15.5px/1.4 Outfit,system-ui,sans-serif;color:var(--primary-2,var(--primary));opacity:0;animation:adSobe .7s ease forwards 3.9s}
#mt-adeus .ad-bt{margin-top:6px;opacity:0;animation:adSobe .6s ease forwards 5s}
@keyframes adTraca{to{stroke-dashoffset:0}}
@keyframes adPreenche{to{fill:rgba(var(--primary-rgb,255,106,43),.16)}}
@keyframes adSol{from{opacity:0;transform:translateY(6px) scale(.6)}to{opacity:1;transform:none}}
@keyframes adSobe{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes adRespira{0%,100%{transform:scale(.94);opacity:.8}50%{transform:scale(1.04);opacity:1}}
@keyframes adGira{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){
  #mt-adeus .ad-forma{animation:none;stroke-dashoffset:0;fill:rgba(var(--primary-rgb,255,106,43),.16)}
  #mt-adeus .ad-sol,#mt-adeus .ad-t1,#mt-adeus .ad-t2,#mt-adeus .ad-t3,#mt-adeus .ad-bt{animation:none;opacity:1}
  #mt-adeus .ad-halo,#mt-adeus .ad-orbita{animation:none}
}`;
  document.head.appendChild(st);
})();
