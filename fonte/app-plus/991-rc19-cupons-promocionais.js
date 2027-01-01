// =====================================================================
// 991. RC 19 — Cupons promocionais (código personalizado, várias pessoas)
// ---------------------------------------------------------------------
// Convive com os "Cupons de Premium" da Beta 48 (códigos aleatórios de 8 caracteres, um uso cada), que continuam
// iguais. O cupom promocional é UM código escolhido pelo administrador (ex.: NATAL2026, BEMVINDO2027) que várias
// pessoas usam; cada conta (e-mail) usa o mesmo código uma única vez.
//
// DADOS (Firestore)
//  cuponsPromo/{CODIGO}             { codigo, dias, limite|null, usos, inicio(ms), fim(ms)|null, status, criadoEm,
//                                     atualizadoEm?, arquivadoEm? }   status: 'ativo' | 'cancelado' | 'arquivado'
//  cuponsPromo/{CODIGO}/usos/{email}  { email, uid, codigo, dias, premiumAte(ms), em }   ← registro de cada uso
//  usuariosAutorizados/{email}      recebe { plano:'premium', premiumAte, cupomPromo, cupomPromoEm }
//    (campos próprios: NÃO mexe em cupom/cupomEm, então o intervalo de 30 dias dos cupons da Beta 48 não muda)
//
// SEGURANÇA — quem decide é o servidor (regras em firestore.rules.cupons-rc19, bloco a acrescentar):
//  • o uso é UMA gravação atômica (transação) com três partes: contador do cupom +1, registro usos/{email} e o
//    Premium da própria conta. As regras só aceitam as três juntas, conferem o e-mail VERIFICADO do token
//    (não o que o app manda), status ativo, início/encerramento pela hora do servidor, limite de pessoas,
//    registro inexistente antes (um uso por e-mail) e prazo de Premium no máximo "base + dias do cupom";
//  • duas pessoas ao mesmo tempo: o contador precisa ser exatamente o anterior + 1 — a segunda transação é
//    refeita pelo SDK com o valor novo e, se o limite acabou, é recusada;
//  • registros de uso não podem ser alterados nem apagados por ninguém pelo app; só o administrador lista;
//  • cancelar/arquivar só impede usos NOVOS: ninguém perde o Premium que já ganhou (o prazo fica na conta).
// =====================================================================
const CP_COL = 'cuponsPromo';
const CP_DIA = 86400000;
function _cpNorm(c){ return String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,20); }
const _cpOkCod = c => /^[A-Z0-9]{3,20}$/.test(c);
const _cpDataHora = ms => { const d = new Date(ms); return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }); };
const _cpDiaIni = s => { const d = new Date(s + 'T00:00:00'); return isNaN(d) ? null : d.getTime(); };
const _cpDiaFim = s => { const d = new Date(s + 'T23:59:59.999'); return isNaN(d) ? null : d.getTime(); };
const _cpInputData = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
function _cpMs(v){ return typeof v === 'number' ? v : (typeof msDe === 'function' ? msDe(v) : 0); }
// situação para mostrar (o servidor confere de novo na hora do uso)
function cpSituacao(c, agora){
  agora = agora || Date.now();
  if(!c) return { k:'inexistente', txt:'Não encontrado' };
  if(c.status === 'arquivado') return { k:'arquivado', txt:'Excluído (arquivado)' };
  if(c.status === 'cancelado') return { k:'cancelado', txt:'Cancelado' };
  if(c.status !== 'ativo') return { k:'cancelado', txt:'Indisponível' };
  if(_cpMs(c.inicio) && agora < _cpMs(c.inicio)) return { k:'agendado', txt:'Agendado' };
  if(c.fim != null && agora > _cpMs(c.fim)) return { k:'vencido', txt:'Encerrado' };
  if(c.limite != null && (c.usos||0) >= c.limite) return { k:'esgotado', txt:'Esgotado' };
  return { k:'ativo', txt:'Ativo' };
}
// prazo atual da conta, igual às regras: maior entre agora, Premium com prazo e fim do teste
function cpBase(a, agora){
  agora = agora || Date.now(); a = a || {};
  let b = agora;
  if(a.plano === 'premium' && a.premiumAte != null){ const x = _cpMs(a.premiumAte); if(x > b) b = x; }
  if(a.plano === 'teste'){
    const ini = a.testeInicio != null ? _cpMs(a.testeInicio) : (a.addedAt != null ? _cpMs(a.addedAt) : 0);
    const dias = typeof TESTE_PREMIUM_DIAS !== 'undefined' ? TESTE_PREMIUM_DIAS : 30;
    if(ini && ini + dias*CP_DIA > b) b = ini + dias*CP_DIA;
  }
  return b;
}
class CpErro extends Error { constructor(m){ super(m); this.cp = true; } }

// ---------- aluno: usar um cupom promocional ----------
async function cupomPromoResgatar(cod){
  const msg = t=>{ const e = $('cupom-msg'); if(e) e.textContent = t; };
  const bt = $('cupom-ok');
  const u = (typeof fbUser !== 'undefined' && fbUser) || null;
  const email = String((u && u.email) || '').toLowerCase();
  if(!u || !email) return msg('Entre na sua conta para usar o cupom.');
  if(/@aluno\.metatreino\.app$/.test(email)) return msg('Contas criadas pelo administrador recebem o Premium direto com ele.');
  if(!u.emailVerified) return msg('Confirme seu e-mail antes de usar um cupom.');
  const p0 = planoAtual();
  if(p0.bloqueado) return msg('Sua conta está bloqueada. Fale com o suporte.');
  if(p0.premium && p0.vitalicio) return msg('Você já tem Premium sem prazo.');
  if(window.__cpUsando) return;   // dois toques no botão não fazem duas tentativas
  window.__cpUsando = true;
  if(bt){ bt.disabled = true; bt.textContent = 'Conferindo…'; }
  const volta = ()=>{ window.__cpUsando = false; if(bt){ bt.disabled = false; bt.textContent = 'Usar cupom'; } };
  const cRef = db.collection(CP_COL).doc(cod), uRef = cRef.collection('usos').doc(email), aRef = db.collection('usuariosAutorizados').doc(email);
  let res = null;
  try{
    res = await db.runTransaction(async tx=>{
      const cs = await tx.get(cRef);
      if(!cs.exists) throw new CpErro('Cupom não encontrado. Confira as letras e números.');
      const c = cs.data(), agora = Date.now(), sit = cpSituacao(c, agora);
      if(sit.k === 'agendado') throw new CpErro('Este cupom ainda não começou. Vale a partir de ' + _cupData(_cpMs(c.inicio)) + '.');
      if(sit.k === 'vencido') throw new CpErro('Este cupom encerrou em ' + _cupData(_cpMs(c.fim)) + '.');
      if(sit.k === 'esgotado') throw new CpErro('Este cupom já atingiu o limite de pessoas.');
      if(sit.k !== 'ativo') throw new CpErro('Este cupom não está disponível.');
      const us = await tx.get(uRef);
      if(us.exists) throw new CpErro('Você já usou este cupom.');
      const as = await tx.get(aRef); const a = as.exists ? as.data() : null;
      const p = planoDe(false, a, agora);
      if(p.bloqueado) throw new CpErro('Sua conta está bloqueada. Fale com o suporte.');
      if(p.premium && p.vitalicio) throw new CpErro('Você já tem Premium sem prazo.');
      const dias = c.dias;
      const ate = Math.round(cpBase(a, agora) + dias*CP_DIA);
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      tx.update(cRef, { usos: (c.usos||0) + 1 });
      tx.set(uRef, { email, uid:u.uid, codigo:cod, dias, premiumAte:ate, em:ts });
      const dadosPlano = { plano:'premium', premiumAte:ate, cupomPromo:cod, cupomPromoEm:ts };
      if(as.exists) tx.update(aRef, dadosPlano);
      else tx.set(aRef, Object.assign({ name:String(u.displayName||'').slice(0,60) }, dadosPlano));
      return { dias, ate };
    });
  }catch(e){
    volta();
    if(e && e.cp) return msg(e.message);
    console.log('cupom promocional:', e && (e.code || e.message));
    return msg(e && e.code === 'permission-denied' ? 'Não foi possível usar este cupom agora. Confira se a data e a hora do celular estão certas e tente de novo.' : 'Sem conexão agora. Tente de novo em instantes.');
  }
  window.__cpUsando = false;
  try{ const d = await aRef.get(); if(d.exists) myAccess = d.data(); }catch(e){ myAccess = Object.assign({}, myAccess||{}, { plano:'premium', premiumAte:res.ate, cupomPromo:cod }); }
  try{ localStorage.removeItem('mt_acesso_' + email); }catch(e){}
  try{ mtPlanoVerifica(); }catch(e){}
  $('modal-inner').innerHTML = `<div class="pl-aviso"><div class="pl-selo">${typeof PL_EST !== 'undefined' ? PL_EST : ''}Premium</div><h3>🎉 Cupom aplicado!</h3>
    <p class="pl-txt">Cupom <b>${mtEsc(cod)}</b>: você ganhou <b>${res.dias} ${res.dias===1?'dia':'dias'} de Premium</b>. Seu Premium vai até <b>${_cupData(res.ate)}</b>.</p>
    <button class="btn btn-primary btn-block" onclick="closeModal();goTab(state.ui.tab||'home')">Continuar</button></div>`;
}
// o botão "Usar cupom" procura primeiro um cupom promocional com esse código; se não houver (e o código tiver os
// 8 caracteres dos cupons individuais), segue o fluxo antigo da Beta 48 sem mudança nenhuma
const _cpLegado = window.cupomResgatar;
window.cupomResgatar = async function(){
  const msg = t=>{ const e = $('cupom-msg'); if(e) e.textContent = t; };
  const cod = _cpNorm(($('cupom-cod')||{}).value);
  if(!_cpOkCod(cod)) return msg('Digite o código do cupom (de 3 a 20 letras e números).');
  if(window.__cpUsando) return;
  // mesmas condições dos dois tipos de cupom (as regras conferem de novo no servidor)
  const u = (typeof fbUser !== 'undefined' && fbUser) || null, email = String((u && u.email) || '').toLowerCase();
  if(!u || !email) return msg('Entre na sua conta para usar o cupom.');
  if(/@aluno\.metatreino\.app$/.test(email)) return msg('Contas criadas pelo administrador recebem o Premium direto com ele.');
  if(!u.emailVerified) return msg('Confirme seu e-mail antes de usar um cupom.');
  msg('');
  const bt = $('cupom-ok'); if(bt){ bt.disabled = true; bt.textContent = 'Conferindo…'; }
  const solta = ()=>{ if(bt){ bt.disabled = false; bt.textContent = 'Usar cupom'; } };
  let existe = false, erro = null;
  try{ existe = (await db.collection(CP_COL).doc(cod).get()).exists; }catch(e){ erro = e; }
  solta();
  if(existe) return cupomPromoResgatar(cod);
  if(cod.length === 8 && typeof _cpLegado === 'function') return _cpLegado.apply(this, arguments);
  if(erro) return msg(erro.code === 'permission-denied' ? 'Entre na sua conta para usar o cupom.' : 'Sem conexão agora. Tente de novo em instantes.');
  msg('Cupom não encontrado. Confira as letras e números.');
};
// tela "Tenho um cupom": aceita códigos maiores e não trava o botão pela espera de 30 dias (que é só dos cupons antigos)
mtGancho('openCupom', { depois(){
  try{
    const inp = $('cupom-cod'); if(!inp || inp.dataset.cp) return; inp.dataset.cp = '1';
    inp.maxLength = 24; inp.placeholder = 'Ex.: NATAL2026';
    const p = planoAtual(), bt = $('cupom-ok');
    if(bt && bt.disabled && !(p.premium && p.vitalicio) && !p.bloqueado) bt.disabled = false;
    const txt = $('cupom-tela') && $('cupom-tela').querySelector('.fam-p');
    if(txt) txt.innerHTML = 'Digite o código do cupom. Ele libera dias de Premium na sua conta. <span class="cp-nota">Cupons promocionais (ex.: NATAL2026) valem uma vez por conta; os cupons individuais seguem o limite de um a cada 30 dias.</span>';
  }catch(e){}
}});

// ---------- administrador ----------
function _cpPode(){ return typeof mtAdmin === 'function' && mtAdmin(); }
async function openCuponsPromo(){
  if(!_cpPode()) return;
  $('modal-inner').innerHTML = `<h3>🏷️ Cupons promocionais</h3><div class="mt-muted">Carregando…</div>`; $('modal-back').classList.add('on');
  let L = [];
  try{ const s = await db.collection(CP_COL).get(); s.forEach(d=>L.push(Object.assign({ id:d.id }, d.data()))); }
  catch(e){ $('modal-inner').innerHTML = `<h3>🏷️ Cupons promocionais</h3><p class="fam-p">Não consegui ler os cupons (${mtEsc((e&&e.code)||'erro')}). Confira a internet e as regras em uso no Console do Firebase.</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button>`; return; }
  L.sort((a,b)=>_cpMs(b.criadoEm) - _cpMs(a.criadoEm));
  window.__cpLista = L;
  const vis = L.filter(c=>c.status !== 'arquivado'), arq = L.filter(c=>c.status === 'arquivado');
  const hoje = _cpInputData(Date.now());
  $('modal-inner').innerHTML = `<h3>🏷️ Cupons promocionais</h3>
    <p class="fam-p">Um código para várias pessoas (ex.: NATAL2026). Cada conta usa o mesmo código uma vez. Cancelar ou excluir só impede usos novos: quem já usou continua com o Premium que ganhou.</p>
    <div class="cup-form" id="cp-form">
      <label>Código<input class="input" id="cp-cod" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="Ex.: NATAL2026" style="text-transform:uppercase;font-weight:800;letter-spacing:1px" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z0-9]/g,'')" data-teclado></label>
      <div class="cup-linha"><label>Dias de Premium<input class="input" id="cp-dias" type="number" min="1" max="365" step="1" value="30"></label>
      <label>Limite de pessoas<input class="input" id="cp-lim" type="number" min="1" max="100000" step="1" placeholder="Sem limite"></label></div>
      <div class="cup-linha"><label>Início<input class="input" id="cp-ini" type="date" value="${hoje}"></label>
      <label>Encerramento<input class="input" id="cp-fim" type="date"></label></div>
      <label class="cp-chk"><input type="checkbox" id="cp-sem-fim" onchange="$('cp-fim').disabled=this.checked;if(this.checked)$('cp-fim').value=''"> Sem data de encerramento</label>
      <button class="btn btn-primary btn-block" id="cp-criar" onclick="cupomPromoCriar()">Criar cupom</button>
      <div id="cp-msg" class="fam-mini" aria-live="polite"></div>
    </div>
    <div class="fam-sec">Cupons</div>
    <div id="cp-lista">${vis.map(_cpCartao).join('') || '<div class="mt-muted" style="font-size:13px">Nenhum cupom promocional ainda.</div>'}</div>
    ${arq.length ? `<details class="cp-arq"><summary>Excluídos com histórico (${arq.length})</summary>${arq.map(_cpCartao).join('')}</details>` : ''}
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="closeModal()">Fechar</button>`;
}
function _cpCartao(c){
  const s = cpSituacao(c), i = (window.__cpLista||[]).indexOf(c);
  const ini = _cpMs(c.inicio), fim = c.fim != null ? _cpMs(c.fim) : null;
  const restam = c.limite != null ? Math.max(0, c.limite - (c.usos||0)) : null;
  return `<div class="adm-log cp-item" data-cod="${mtEsc(c.id)}"><div class="cp-topo"><b class="cp-cod">${mtEsc(c.id)}</b><span class="cp-st cp-st-${s.k}">${s.txt}</span></div>
    <small>${c.dias} ${c.dias===1?'dia':'dias'} de Premium · validade: ${ini ? _cupData(ini) : '—'} até ${fim ? _cupData(fim) : 'sem encerramento'}</small><br>
    <small>utilizações: <b>${c.usos||0}</b>${c.limite != null ? ` de ${c.limite} · restam <b>${restam}</b>` : ' · sem limite de pessoas'} · criado em ${c.criadoEm ? _cupData(_cpMs(c.criadoEm)) : '—'}</small>
    <div class="cup-acoes"><button class="btn btn-ghost" onclick="cupomPromoUsos(${i})">👥 Ver quem usou</button>
      ${c.status === 'ativo' ? `<button class="btn btn-ghost" onclick="cupomPromoStatus(${i},'cancelado')">⛔ Cancelar</button>` : ''}
      ${c.status === 'cancelado' ? `<button class="btn btn-ghost" onclick="cupomPromoStatus(${i},'ativo')">✅ Reativar</button>` : ''}
      ${c.status !== 'arquivado' ? `<button class="btn btn-ghost" onclick="cupomPromoEditar(${i})">✏️ Validade e limite</button><button class="btn btn-ghost" onclick="cupomPromoExcluir(${i})">🗑️ Excluir</button>` : ''}</div></div>`;
}
async function cupomPromoCriar(){
  if(!_cpPode()) return;
  const msg = t=>{ const e = $('cp-msg'); if(e) e.textContent = t; };
  const cod = _cpNorm(($('cp-cod')||{}).value);
  const dias = Number(($('cp-dias')||{}).value);
  const limTxt = String(($('cp-lim')||{}).value || '').trim(), lim = limTxt === '' ? null : Number(limTxt);
  const iniTxt = ($('cp-ini')||{}).value, fimTxt = ($('cp-fim')||{}).value, semFim = !!($('cp-sem-fim')||{}).checked;
  if(!_cpOkCod(cod)) return msg('Código: de 3 a 20 letras (A–Z) e números, sem espaço.');
  if(!(Number.isInteger(dias) && dias >= 1 && dias <= 365)) return msg('Dias de Premium: número inteiro de 1 a 365.');
  if(lim !== null && !(Number.isInteger(lim) && lim >= 1 && lim <= 100000)) return msg('Limite de pessoas: número inteiro de 1 a 100.000 (ou deixe vazio para sem limite).');
  const inicio = iniTxt ? _cpDiaIni(iniTxt) : _cpDiaIni(_cpInputData(Date.now()));
  if(inicio == null) return msg('Data de início inválida.');
  let fim = null;
  if(!semFim){
    if(!fimTxt) return msg('Escolha a data de encerramento ou marque "Sem data de encerramento".');
    fim = _cpDiaFim(fimTxt); if(fim == null) return msg('Data de encerramento inválida.');
    if(fim <= inicio) return msg('O encerramento precisa ser depois do início.');
    if(fim < Date.now()) return msg('O encerramento já passou.');
  }
  const bt = $('cp-criar'); if(bt) bt.disabled = true; msg('Criando…');
  try{
    // um código promocional não pode ter o mesmo nome de um cupom individual antigo
    const leg = await db.collection('cupons').doc(cod).get().catch(()=>null);
    if(leg && leg.exists) throw new CpErro('Já existe um cupom individual com esse código. Escolha outro.');
    const ref = db.collection(CP_COL).doc(cod);
    await db.runTransaction(async tx=>{
      const s = await tx.get(ref);
      if(s.exists) throw new CpErro(s.data().status === 'arquivado' ? 'Esse código já foi usado por um cupom excluído (o histórico fica guardado). Escolha outro.' : 'Já existe um cupom com esse código.');
      tx.set(ref, { codigo:cod, dias, limite:lim, usos:0, inicio, fim, status:'ativo', criadoEm:firebase.firestore.FieldValue.serverTimestamp() });
    });
    try{ if(typeof admRegistrar === 'function') admRegistrar('cupons', cod, `cupom promocional criado: ${dias} dias${lim != null ? `, até ${lim} pessoas` : ''}`); }catch(e){}
    toast('🏷️ Cupom ' + cod + ' criado');
    await openCuponsPromo();
  }catch(e){
    if(bt) bt.disabled = false;
    if(e && e.cp) return msg(e.message);
    console.log('cupom promocional (criar):', e); msg('Não consegui criar (' + ((e&&e.code)||'erro') + '). Confira se publicou as regras da RC 19.');
  }
}
function cupomPromoStatus(i, novo){
  const c = (window.__cpLista||[])[i]; if(!c || !_cpPode()) return;
  const faz = async ()=>{
    try{
      await db.collection(CP_COL).doc(c.id).update({ status:novo, atualizadoEm:firebase.firestore.FieldValue.serverTimestamp() });
      try{ if(typeof admRegistrar === 'function') admRegistrar('cupons', c.id, novo === 'cancelado' ? 'cupom promocional cancelado' : 'cupom promocional reativado'); }catch(e){}
      toast(novo === 'cancelado' ? '⛔ Cupom cancelado' : '✅ Cupom reativado');
    }catch(e){ toast('Não consegui mudar agora (' + ((e&&e.code)||'erro') + ').'); }
    openCuponsPromo();
  };
  if(novo === 'cancelado') appConfirm(`Cancelar o cupom ${c.id}? Ninguém mais consegue usar. Quem já usou (${c.usos||0}) continua com o Premium que ganhou, e você pode reativar depois.`, faz, { title:'Cancelar cupom?', emo:'⛔', okLabel:'Cancelar cupom', danger:true });
  else faz();
}
function cupomPromoEditar(i){
  const c = (window.__cpLista||[])[i]; if(!c || !_cpPode()) return;
  const fim = c.fim != null ? _cpInputData(_cpMs(c.fim)) : '';
  $('modal-inner').innerHTML = `<h3>✏️ ${mtEsc(c.id)}</h3>
    <p class="fam-p">Muda só os usos daqui para frente. Quem já usou não é afetado.</p>
    <div class="cup-form">
      <label>Encerramento<input class="input" id="cpe-fim" type="date" value="${fim}" ${c.fim == null ? 'disabled' : ''}></label>
      <label class="cp-chk"><input type="checkbox" id="cpe-sem-fim" ${c.fim == null ? 'checked' : ''} onchange="$('cpe-fim').disabled=this.checked"> Sem data de encerramento</label>
      <label>Limite de pessoas (já usaram: ${c.usos||0})<input class="input" id="cpe-lim" type="number" min="${Math.max(1, c.usos||0)}" max="100000" step="1" value="${c.limite != null ? c.limite : ''}" placeholder="Sem limite"></label>
      <button class="btn btn-primary btn-block" onclick="cupomPromoSalvarEdicao(${i})">Salvar</button>
      <div id="cpe-msg" class="fam-mini" aria-live="polite"></div>
    </div>
    <button class="btn btn-ghost btn-block" style="margin-top:8px" onclick="openCuponsPromo()">Voltar</button>`;
}
async function cupomPromoSalvarEdicao(i){
  const c = (window.__cpLista||[])[i]; if(!c || !_cpPode()) return;
  const msg = t=>{ const e = $('cpe-msg'); if(e) e.textContent = t; };
  const semFim = !!($('cpe-sem-fim')||{}).checked, fimTxt = ($('cpe-fim')||{}).value;
  const limTxt = String(($('cpe-lim')||{}).value || '').trim(), lim = limTxt === '' ? null : Number(limTxt);
  let fim = null;
  if(!semFim){ if(!fimTxt) return msg('Escolha a data ou marque "Sem data de encerramento".'); fim = _cpDiaFim(fimTxt); if(fim == null || fim <= _cpMs(c.inicio)) return msg('O encerramento precisa ser depois do início.'); }
  if(lim !== null && !(Number.isInteger(lim) && lim >= 1 && lim <= 100000)) return msg('Limite: número inteiro de 1 a 100.000 (ou vazio).');
  try{
    await db.runTransaction(async tx=>{
      const ref = db.collection(CP_COL).doc(c.id); const s = await tx.get(ref); const d = s.exists ? s.data() : null;
      if(!d || d.status === 'arquivado') throw new CpErro('Este cupom foi excluído.');
      if(lim !== null && lim < (d.usos||0)) throw new CpErro(`O limite não pode ficar abaixo de quem já usou (${d.usos}).`);
      tx.update(ref, { fim, limite:lim, atualizadoEm:firebase.firestore.FieldValue.serverTimestamp() });
    });
    try{ if(typeof admRegistrar === 'function') admRegistrar('cupons', c.id, `validade/limite: ${fim ? 'até ' + _cupData(fim) : 'sem encerramento'}, ${lim != null ? lim + ' pessoas' : 'sem limite'}`); }catch(e){}
    toast('Cupom atualizado'); openCuponsPromo();
  }catch(e){ if(e && e.cp) return msg(e.message); msg('Não consegui salvar (' + ((e&&e.code)||'erro') + ').'); }
}
function cupomPromoExcluir(i){
  const c = (window.__cpLista||[])[i]; if(!c || !_cpPode()) return;
  const usado = (c.usos||0) > 0;
  appConfirm(usado
    ? `Excluir o cupom ${c.id}? Ele já foi usado por ${c.usos} ${c.usos===1?'pessoa':'pessoas'}, então fica arquivado: ninguém mais consegue usar, mas a lista de quem usou e o Premium de cada um ficam guardados.`
    : `Excluir o cupom ${c.id}? Ninguém usou ainda, então ele é apagado.`, async ()=>{
    try{
      const ref = db.collection(CP_COL).doc(c.id);
      await db.runTransaction(async tx=>{
        const s = await tx.get(ref); if(!s.exists) return; const d = s.data();
        if((d.usos||0) > 0) tx.update(ref, { status:'arquivado', arquivadoEm:firebase.firestore.FieldValue.serverTimestamp(), atualizadoEm:firebase.firestore.FieldValue.serverTimestamp() });
        else tx.delete(ref);
      });
      try{ if(typeof admRegistrar === 'function') admRegistrar('cupons', c.id, usado ? 'cupom promocional excluído (arquivado com histórico)' : 'cupom promocional apagado (sem usos)'); }catch(e){}
      toast(usado ? '🗑️ Cupom arquivado com o histórico' : '🗑️ Cupom apagado');
    }catch(e){ toast('Não consegui excluir agora (' + ((e&&e.code)||'erro') + ').'); }
    openCuponsPromo();
  }, { title:'Excluir cupom?', emo:'🗑️', okLabel:'Excluir', danger:true });
}
async function cupomPromoUsos(i){
  const c = (window.__cpLista||[])[i]; if(!c || !_cpPode()) return;
  $('modal-inner').innerHTML = `<h3>👥 ${mtEsc(c.id)}</h3><div class="mt-muted">Carregando…</div>`;
  let U = [];
  try{ const s = await db.collection(CP_COL).doc(c.id).collection('usos').get(); s.forEach(d=>U.push(Object.assign({ id:d.id }, d.data()))); }
  catch(e){ $('modal-inner').innerHTML = `<h3>👥 ${mtEsc(c.id)}</h3><p class="fam-p">Não consegui ler (${mtEsc((e&&e.code)||'erro')}).</p><button class="btn btn-ghost btn-block" onclick="openCuponsPromo()">Voltar</button>`; return; }
  U.sort((a,b)=>_cpMs(b.em) - _cpMs(a.em));
  $('modal-inner').innerHTML = `<h3>👥 ${mtEsc(c.id)}</h3>
    <p class="fam-p">${U.length} ${U.length===1?'utilização':'utilizações'}${c.limite != null ? ` de ${c.limite}` : ''}. Visível só para administradores.</p>
    <div class="cp-usos">${U.map(x=>`<div class="adm-log"><b>${mtEsc(x.email || x.id)}</b><br><small>usou em ${x.em ? _cpDataHora(_cpMs(x.em)) : '—'} · ${x.dias} dias · Premium até ${x.premiumAte ? _cupData(_cpMs(x.premiumAte)) : '—'}</small></div>`).join('') || '<div class="mt-muted" style="font-size:13px">Ninguém usou ainda.</div>'}</div>
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="openCuponsPromo()">Voltar</button>`;
}
mtGancho('goAdmin', { depois(){
  try{
    if(!_cpPode() || $('adm-cupomp-row')) return;
    const ref = $('adm-cupom-row') || $('adm-diag-row') || $('adm-excl-row') || $('adm-tam-row') || $('adm-log-row'); if(!ref) return;
    const d = document.createElement('div'); d.className = 'list-row'; d.id = 'adm-cupomp-row'; d.onclick = openCuponsPromo;
    d.innerHTML = '🏷️ <span>Cupons promocionais</span><span style="margin-left:auto;font-size:12px;color:var(--text-dim)">NATAL2026…</span>'; ref.after(d);
  }catch(e){}
}});
(function(){ if(document.getElementById('rc19-cp-css')) return; const s = document.createElement('style'); s.id = 'rc19-cp-css';
s.textContent = `
.cp-topo{display:flex;align-items:center;gap:8px;justify-content:space-between}
.cp-cod{font-size:16px;letter-spacing:.06em}
.cp-st{font-size:12px;font-weight:800;padding:3px 8px;border-radius:999px;background:var(--surface-2,rgba(255,255,255,.06));color:var(--text-dim)}
.cp-st-ativo{background:rgba(46,204,113,.16);color:#2ecc71}
.cp-st-agendado{background:rgba(52,152,219,.16);color:#5dade2}
.cp-st-cancelado,.cp-st-arquivado{background:rgba(231,76,60,.14);color:#ec7063}
.cp-st-vencido,.cp-st-esgotado{background:rgba(241,196,15,.14);color:#f4d03f}
.cp-chk{display:flex!important;gap:8px;align-items:center;font-size:13px}
.cp-arq{margin-top:10px}.cp-arq summary{cursor:pointer;font-size:13px;color:var(--text-dim);padding:6px 0}
.cp-nota{display:block;margin-top:4px;font-size:12px;color:var(--text-dim)}
`; document.head.appendChild(s); })();
Object.assign(window, { cpSituacao, cpBase, cupomPromoResgatar, openCuponsPromo, cupomPromoCriar, cupomPromoStatus, cupomPromoEditar, cupomPromoSalvarEdicao, cupomPromoExcluir, cupomPromoUsos, _cpNorm });
