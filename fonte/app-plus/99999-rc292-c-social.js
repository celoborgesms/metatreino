// ============================================================================================
// RC 29.2 — COMUNIDADE (primeira versão): seguir, perfil público/privado, aprovar seguidores, compartilhar
// atividades por escolha, feed, curtidas, comentários, remover seguidor e bloquear.
//
// Arquitetura (só Firestore, sem servidor, sem serviço novo). Coleções NOVAS, separadas do documento
// privado do aluno (usuarios/{uid} continua só do dono — nada dele é lido por outra pessoa):
//   perfis/{uid}                    { nome, usuario, usuarioMin, privado, nivel, titulo, criadoEm, atualizadoEm }
//   perfis/{uid}/seguidores/{fid}   { fid, status:'pendente'|'aceito', em, nome, usuario }   (fid = quem segue)
//   perfis/{uid}/seguindo/{alvo}    { alvo, em, nome, usuario }                              (lista do próprio)
//   perfis/{uid}/bloqueados/{bid}   { em }                                                   (só o dono vê)
//   nomesUsuario/{usuario}          { uid }                       (garante @usuario único)
//   posts/{id}                      { autor, nome, usuario, tipo, titulo, resumo, legenda, em, criadoEm,
//                                     leitores:[uids], publico, curtidas:[uids] }
//   posts/{id}/comentarios/{cid}    { autor, nome, usuario, texto, em }
// Quem pode ler cada post: o autor, quem está em "leitores" (seguidores aceitos) e — só se o perfil for
// público — qualquer pessoa autorizada no app. As regras estão em firestore.rules.social-rc30.
// Privacidade: nenhum peso, medida, foto, carga, meta, esforço ou dado pessoal sai do aparelho. Um post só
// existe quando o aluno escolhe a atividade e toca em Compartilhar; o perfil nasce PRIVADO.
// Custos: abrir o feed = 1 consulta (até 20 leituras); curtir = 1 gravação; nada roda em segundo plano.
// ============================================================================================
const MTC = { perfil:null, carregado:false, desativado:false, seguidores:null, seguindo:null, pend:null, meus:null, cacheEm:0, ultComentario:0 };
const _socFV = ()=>firebase.firestore.FieldValue;
function socUid(){ try{ const u = firebase.auth().currentUser; return u ? u.uid : null; }catch(e){ return null; } }
// RC 36.32: sem internet, a gravação do Firestore fica esperando para sempre e o botão ficava preso, sem aviso.
// Agora responde na hora quando não há conexão e desiste de esperar depois de 20 s (o envio ainda pode sair).
function socRede(){ if(navigator.onLine === false) throw Object.assign(new Error('sem internet'), { code:'unavailable' }); }
async function socEnvia(f){
  socRede(); let t;
  try{ return await Promise.race([f(), new Promise((_, erro)=>{ t = setTimeout(()=>erro(Object.assign(new Error('demorou'), { code:'demorou' })), 20000); })]); }
  finally{ clearTimeout(t); }
}
// e-mail sem confirmar: as regras recusam tudo na comunidade. Dizer isso, e não "não foi ativada"
function socFaltaEmail(){ try{ const u = firebase.auth().currentUser; return !!(u && !u.emailVerified && !/@aluno[.]metatreino[.]app$/i.test(u.email || '')); }catch(e){ return false; } }
function socSemAcessoHTML(){
  return socFaltaEmail() ? `<div class="card soc-vazio"><b>Confirme seu e-mail para entrar na Comunidade</b><p>Enviamos um link para <b>${mtEsc(firebase.auth().currentUser.email)}</b>. Abra o link e volte aqui. Seus treinos funcionam normalmente sem isso.</p>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" onclick="socUiConfirmei(this)">Já confirmei</button><button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="socUiReenviaEmail(this)">Enviar o link de novo</button></div>`
    : `<div class="card soc-vazio"><b>A Comunidade não abriu para esta conta</b><p>Pode ser algo passageiro. Tente de novo em instantes; se continuar, fale com o suporte. Nada seu foi compartilhado.</p><button type="button" class="btn btn-ghost btn-block" style="margin-top:12px" onclick="socRender()">Tentar de novo</button></div>`;
}
async function socUiConfirmei(bt){
  bt.disabled = true;
  try{ socRede(); const u = firebase.auth().currentUser; await u.reload(); const v = firebase.auth().currentUser; if(v && v.emailVerified && v.getIdToken) await v.getIdToken(true); if(socFaltaEmail()) toast('O e-mail ainda não aparece como confirmado. Abra o link que enviamos e tente de novo.'); }
  catch(e){ toast(_socErro(e)); }
  bt.disabled = false; if(!socFaltaEmail()) socRender();
}
async function socUiReenviaEmail(bt){
  bt.disabled = true;
  try{ socRede(); await firebase.auth().currentUser.sendEmailVerification(); toast('Link enviado. Veja também a caixa de spam.'); }
  catch(e){ toast(/too-many/.test((e && e.code) || '') ? 'Já enviamos há pouco. Espere alguns minutos.' : _socErro(e)); bt.disabled = false; }
}
function _socErro(e){
  const c = (e && e.code) || '';
  if(c === 'demorou') return 'A internet demorou a responder. Confira se já apareceu antes de tentar de novo.';
  if(/permission/.test(c)) return socFaltaEmail() ? 'Confirme seu e-mail para usar a Comunidade.' : 'Isso não está disponível para você agora. Se for uma publicação, ela pode ter expirado ou sido apagada.';
  if(/unavailable|network/.test(c)) return 'Sem conexão agora. Tente de novo quando a internet voltar.';
  return 'Não deu certo agora. Tente de novo em instantes.';
}
function _socPerm(e){ return /permission/.test((e && e.code) || ''); }
const SOC_USUARIO_RE = /^[a-z0-9_.]{3,20}$/;
function socNormUsuario(v){ return String(v||'').trim().toLowerCase().replace(/^@/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_.]/g, ''); }
function _socCor(uid){ let h = 0; String(uid||'').split('').forEach(c=>{ h = (h * 31 + c.charCodeAt(0)) % 360; }); return `hsl(${h} 45% 42%)`; }
function socAvatar(nome, uid, tam){ const ini = String(nome||'?').trim().split(/\s+/).slice(0, 2).map(p=>p[0]||'').join('').toUpperCase() || '?'; return `<span class="soc-av" data-av="${mtEsc(uid||'')}" style="--av:${_socCor(uid)};${tam ? `width:${tam}px;height:${tam}px;font-size:${Math.round(tam*0.38)}px` : ''}" aria-hidden="true">${mtEsc(ini)}</span>`; }
function socQuando(t){
  const s = Math.max(0, (Date.now() - t) / 1000);
  if(s < 60) return 'agora'; if(s < 3600) return `há ${Math.floor(s/60)} min`; if(s < 86400) return `há ${Math.floor(s/3600)} h`;
  if(s < 2*86400) return 'ontem'; if(s < 7*86400) return `há ${Math.floor(s/86400)} dias`;
  return new Date(t).toLocaleDateString('pt-BR', { day:'numeric', month:'short' }).replace('.', '');
}
const MTC_ICO = {
  gente:'<path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19"/><circle cx="10" cy="8" r="3.5"/><path d="M20 19v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  coracao:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  balao:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 1 1 21 11.5z"/>',
  voltar:'<path d="M15 18l-6-6 6-6"/>', busca:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  cadeado:'<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  mais:'<path d="M12 5v14M5 12h14"/>', lixo:'<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  peso:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>', corre:'<path d="M7.6 16.6V9.4c1.5.8 3.1.4 3.8-1l.5-1 5.1 4.9 3.2.8c1.1.3 1.8 1.2 1.8 2.3v1.2z"/><path d="M7.6 19.6H22M13 11.1l1.7-1.5M15.1 13.1l1.7-1.5"/><path d="M2 9.6h2.8M3.2 13.1h1.6M2 16.6h2.8"/>'
};
const socSvg = (k, c)=>`<svg class="${c||'soc-ic'}" viewBox="0 0 24 24" aria-hidden="true">${MTC_ICO[k]}</svg>`;

// ---------------- dados ----------------
// RC 30 (auditoria de segurança):
//  • BLOQUEIO VALE NA NUVEM: publicações públicas não podem mais ser LISTADAS por quem não é leitor; só abertas
//    uma a uma, e a regra de abrir confere o bloqueio. O perfil público expõe a lista do que é público numa
//    "vitrine" (perfis/{uid}/vitrine/ids), que também confere o bloqueio. A busca é pelo @ exato (a coleção
//    perfis não é mais listável) — quem te bloqueou não aparece.
//  • LIMITES NO SERVIDOR: 1 publicação por minuto e 1 comentário a cada 5 s por conta, conferidos pelas regras
//    com o horário do servidor (documento limites/{uid}). As consultas têm limite de tamanho nas regras.
//  • @ reservados e mal formados recusados também pelas regras.
//  • Ao excluir a conta / sair da comunidade: apaga também os comentários feitos em publicações dos outros
//    (índice perfis/{uid}/meusComentarios) e tira as suas curtidas.
//  • Listas guardadas por conta (antes, trocar de conta em menos de 2 min mostrava as listas da anterior).
const SOC_RESERVADOS = /^(admin|administrador|adm|metatreino|meta_treino|suporte|oficial|moderador|moderacao|root|sistema|staff|equipe|treinador_oficial)/;
// RC 36.19: @metatreino e @metatreinooficial podem ser usados só pelo dono do app. As regras do Firebase também conferem
// (FIREBASE/LIBERAR-NOME-METATREINO.md): sem a mudança lá, o servidor continua recusando.
const SOC_DO_APP = ['metatreino', 'metatreinooficial'];
function socReservado(u){ return SOC_RESERVADOS.test(u) && !(SOC_DO_APP.includes(u) && typeof ehDonoDoApp === 'function' && ehDonoDoApp()); }
function socUsuarioValido(u){ return SOC_USUARIO_RE.test(u) && !/^[.]|[.]$|[.][.]/.test(u) && !socReservado(u); }
async function socCarregar(forcar){
  const uid = socUid(); if(!uid) return null;
  if(MTC.carregado && !forcar && MTC._uid === uid) return MTC.perfil;
  if(MTC._uid !== uid){ MTC._listas = null; MTC.cacheEm = 0; MTC._listasUid = null; }
  try{
    const d = await db.collection('perfis').doc(uid).get();
    MTC.perfil = d.exists ? d.data() : null; MTC.carregado = true; MTC.desativado = false; MTC._uid = uid;
  }catch(e){ MTC.carregado = true; MTC._uid = uid; MTC.perfil = null; MTC.desativado = _socPerm(e); }
  return MTC.perfil;
}
function _socNivel(){ try{ const R = mtEvolucao(); return { nivel:R.nivel, titulo:R.nome }; }catch(e){ return { nivel:1, titulo:'Novato' }; } }
function _socNomeExib(){ try{ const p = (state.user||{}).profile || {}; return String(p.nickname || state.user.name || 'Atleta').slice(0, 40); }catch(e){ return 'Atleta'; } }
async function socCriarPerfil(usuarioBruto, nome, privado){
  const uid = socUid(); if(!uid) throw Object.assign(new Error('sem login'), { code:'unauthenticated' });
  const usuario = socNormUsuario(usuarioBruto);
  if(!SOC_USUARIO_RE.test(usuario) || /^[.]|[.]$|[.][.]/.test(usuario)) throw Object.assign(new Error('Use de 3 a 20 letras minúsculas, números, ponto ou _ (sem ponto no começo, no fim ou dois seguidos)'), { code:'usuario-invalido' });
  if(socReservado(usuario)) throw Object.assign(new Error('Esse @ é reservado. Escolha outro.'), { code:'usuario-invalido' });
  nome = String(nome || _socNomeExib()).trim().slice(0, 40) || 'Atleta';
  const antigo = MTC.perfil && MTC.perfil.usuario;
  const N = _socNivel(); const agora = Date.now();
  try{ await db.runTransaction(async tx=>{
    const ref = db.collection('nomesUsuario').doc(usuario);
    const s = await tx.get(ref);
    if(s.exists && (s.data()||{}).uid !== uid) throw Object.assign(new Error('Esse @ já está em uso'), { code:'usuario-em-uso' });
    if(!s.exists) tx.set(ref, { uid });
    const dados = { nome, usuario, usuarioMin:usuario, privado: privado !== false, nivel:N.nivel, titulo:N.titulo, criadoEm: (MTC.perfil && MTC.perfil.criadoEm) || agora, atualizadoEm: agora };
    tx.set(db.collection('perfis').doc(uid), dados);
    if(antigo && antigo !== usuario) tx.delete(db.collection('nomesUsuario').doc(antigo));
  }); }catch(e){
    if(SOC_DO_APP.includes(usuario) && _socPerm(e)) throw Object.assign(new Error('O app já liberou este @ para você, mas as regras do Firebase ainda não. Publique a mudança das regras e tente de novo.'), { code:'usuario-invalido' });
    throw e; }
  MTC.perfil = (await db.collection('perfis').doc(uid).get()).data();
  if(antigo && antigo !== usuario) await _socAtualizaMeusPosts({ usuario, nome });
  await _socVitrine();
  return MTC.perfil;
}
async function _socMeusPostsRefs(lim){ const uid = socUid(); const s = await db.collection('posts').where('autor', '==', uid).limit(Math.min(30, lim || 30)).get(); return s.docs; }
async function _socTodosMeusPosts(){   // em páginas de 30 (limite das regras)
  const uid = socUid(); let ult = null; const out = [];
  for(let i = 0; i < 20; i++){
    let q = db.collection('posts').where('autor', '==', uid).limit(30); if(ult) q = q.startAfter(ult);
    const s = await q.get(); out.push(...s.docs); if(s.docs.length < 30) break; ult = s.docs[s.docs.length-1];
  }
  return out;
}
async function _socAtualizaMeusPosts(campos){
  const docs = await _socTodosMeusPosts();
  for(let i = 0; i < docs.length; i += 400){ const b = db.batch(); docs.slice(i, i + 400).forEach(d=>b.update(d.ref, campos)); await socEnvia(()=>b.commit()); }
}
// vitrine: os ids das publicações PÚBLICAS mais recentes (só existe com perfil público)
async function _socVitrine(){
  const uid = socUid(); if(!uid || !MTC.perfil) return;
  const ref = db.collection('perfis').doc(uid).collection('vitrine').doc('ids');
  const ids = MTC.perfil.privado ? [] : (await _socMeusPostsRefs(30)).filter(d=>d.data().publico).map(d=>d.id).slice(0, 30);
  await ref.set({ ids, em: Date.now() });
}
async function socDefinirPrivado(privado){
  const uid = socUid(); if(!MTC.perfil) return;
  await socEnvia(()=>db.collection('perfis').doc(uid).update({ privado: !!privado, atualizadoEm: Date.now() }));
  MTC.perfil.privado = !!privado;
  await _socAtualizaMeusPosts({ publico: !privado });
  await _socVitrine();
}
async function socAtualizarNivel(){
  try{
    const uid = socUid(); if(!uid || !MTC.perfil) return;
    const N = _socNivel(); if(MTC.perfil.nivel === N.nivel && MTC.perfil.titulo === N.titulo) return;
    await db.collection('perfis').doc(uid).update({ nivel:N.nivel, titulo:N.titulo, atualizadoEm: Date.now() });
    MTC.perfil.nivel = N.nivel; MTC.perfil.titulo = N.titulo;
  }catch(e){}
}
// busca pelo @ EXATO (a coleção de perfis não é listável: ninguém varre a lista de pessoas)
async function socBuscar(termo){
  const t = socNormUsuario(termo); if(t.length < 3) return [];
  const uid = socUid();
  const n = await db.collection('nomesUsuario').doc(t).get(); if(!n.exists) return [];
  const alvo = (n.data()||{}).uid; if(!alvo || alvo === uid) return [];
  try{ const d = await db.collection('perfis').doc(alvo).get(); return d.exists ? [Object.assign({ uid:alvo }, d.data())] : []; }
  catch(e){ if(_socPerm(e)) return []; throw e; }   // quem te bloqueou não aparece
}
async function _socPostsPorIds(ids){
  const R = await Promise.all((ids||[]).slice(0, 30).map(id=>db.collection('posts').doc(id).get().then(d=>d.exists ? Object.assign({ id:d.id }, d.data()) : null).catch(()=>null)));
  return R.filter(Boolean);
}
async function socVerPerfil(alvo){
  const uid = socUid();
  let p; try{ const d = await db.collection('perfis').doc(alvo).get(); if(!d.exists) return { indisponivel:true }; p = Object.assign({ uid:alvo }, d.data()); }
  catch(e){ if(_socPerm(e)) return { indisponivel:true }; throw e; }
  let rel = null; try{ const r = await db.collection('perfis').doc(alvo).collection('seguidores').doc(uid).get(); rel = r.exists ? r.data().status : null; }catch(e){}
  let posts = [];
  try{
    if(rel === 'aceito'){ const s = await db.collection('posts').where('autor', '==', alvo).where('leitores', 'array-contains', uid).limit(20).get(); posts = s.docs.map(d=>Object.assign({ id:d.id }, d.data())); }
    if(!p.privado && posts.length < 20){ const v = await db.collection('perfis').doc(alvo).collection('vitrine').doc('ids').get(); const ids = v.exists ? (v.data().ids||[]) : []; const ja = new Set(posts.map(x=>x.id)); posts = posts.concat(await _socPostsPorIds(ids.filter(i=>!ja.has(i)))); }
  }catch(e){}
  posts.sort((a,b)=>b.criadoEm - a.criadoEm);
  return { perfil:p, rel, posts:posts.slice(0, 20) };
}
async function socSeguir(alvo){
  const uid = socUid(); if(!MTC.perfil) throw Object.assign(new Error('crie seu perfil'), { code:'sem-perfil' });
  const d = await db.collection('perfis').doc(alvo).get(); if(!d.exists) throw Object.assign(new Error('perfil não encontrado'), { code:'not-found' });
  const P = d.data(); const status = P.privado ? 'pendente' : 'aceito'; const agora = Date.now();
  const b = db.batch();
  b.set(db.collection('perfis').doc(alvo).collection('seguidores').doc(uid), { fid:uid, status, em:agora, nome:MTC.perfil.nome, usuario:MTC.perfil.usuario });
  b.set(db.collection('perfis').doc(uid).collection('seguindo').doc(alvo), { alvo, em:agora, nome:P.nome, usuario:P.usuario });
  await socEnvia(()=>b.commit());
  if(status === 'aceito'){   // perfil público: entra como leitor das publicações recentes (o feed é "onde eu sou leitor")
    try{
      const v = await db.collection('perfis').doc(alvo).collection('vitrine').doc('ids').get();
      const posts = await _socPostsPorIds(v.exists ? v.data().ids : []);
      const bb = db.batch(); let n = 0; posts.forEach(x=>{ if(!(x.leitores||[]).includes(uid)){ bb.update(db.collection('posts').doc(x.id), { leitores:_socFV().arrayUnion(uid) }); n++; } }); if(n) await socEnvia(()=>bb.commit());
    }catch(e){ console.log('comunidade (publicações recentes):', e); }
  }
  MTC.cacheEm = 0; return status;
}
async function socDeixarDeSeguir(alvo){
  const uid = socUid();
  try{   // em páginas de 30 (limite das regras): sai de TODAS as publicações dessa pessoa
    for(let i = 0; i < 20; i++){ const q = await db.collection('posts').where('autor', '==', alvo).where('leitores', 'array-contains', uid).limit(30).get(); if(!q.docs.length) break;
      const b = db.batch(); q.docs.forEach(x=>b.update(x.ref, { leitores:_socFV().arrayRemove(uid) })); await socEnvia(()=>b.commit()); if(q.docs.length < 30) break; }
  }catch(e){ console.log('comunidade (sair das publicações):', e); }
  const b = db.batch();
  b.delete(db.collection('perfis').doc(alvo).collection('seguidores').doc(uid));
  b.delete(db.collection('perfis').doc(uid).collection('seguindo').doc(alvo));
  await socEnvia(()=>b.commit()); MTC.cacheEm = 0;
}
async function _socPostsComLeitor(fid){
  const uid = socUid(); let ult = null; const out = [];
  for(let i = 0; i < 20; i++){ let q = db.collection('posts').where('autor', '==', uid).where('leitores', 'array-contains', fid).limit(30); if(ult) q = q.startAfter(ult); const s = await q.get(); out.push(...s.docs); if(s.docs.length < 30) break; ult = s.docs[s.docs.length-1]; }
  return out;
}
async function mtcTiraLeitor(fid){
  const docs = await _socPostsComLeitor(fid);
  for(let i = 0; i < docs.length; i += 400){ const b = db.batch(); docs.slice(i, i+400).forEach(x=>b.update(x.ref, { leitores:_socFV().arrayRemove(fid) })); await socEnvia(()=>b.commit()); }
}
async function socAceitar(fid){
  const uid = socUid();
  await socEnvia(()=>db.collection('perfis').doc(uid).collection('seguidores').doc(fid).update({ status:'aceito' }));
  try{ const docs = await _socMeusPostsRefs(30); const b = db.batch(); docs.forEach(d=>b.update(d.ref, { leitores:_socFV().arrayUnion(fid) })); if(docs.length) await socEnvia(()=>b.commit()); }catch(e){}
  MTC.cacheEm = 0;
}
async function socRemoverSeguidor(fid){   // recusar pedido e remover seguidor são a mesma coisa
  const uid = socUid();
  socRede();
  try{ await mtcTiraLeitor(fid); }catch(e){ console.log('comunidade (tirar leitor):', e); }
  await db.collection('perfis').doc(uid).collection('seguidores').doc(fid).delete();
  MTC.cacheEm = 0;
}
// bloquear é ATÔMICO: o registro do bloqueio, a saída da lista de leitores e o fim do "seguir" (nos dois
// sentidos) vão no mesmo lote — não existe um momento em que a pessoa está bloqueada mas ainda é leitora
async function socBloquear(bid){
  const uid = socUid();
  const posts = await _socPostsComLeitor(bid);
  const b = db.batch();
  b.set(db.collection('perfis').doc(uid).collection('bloqueados').doc(bid), { em:Date.now() });
  posts.slice(0, 450).forEach(x=>b.update(x.ref, { leitores:_socFV().arrayRemove(bid) }));
  b.delete(db.collection('perfis').doc(uid).collection('seguidores').doc(bid));
  b.delete(db.collection('perfis').doc(bid).collection('seguidores').doc(uid));
  b.delete(db.collection('perfis').doc(uid).collection('seguindo').doc(bid));
  await socEnvia(()=>b.commit());
  if(posts.length > 450){ try{ await mtcTiraLeitor(bid); }catch(e){} }
  try{ const s = await db.collection('posts').where('autor', '==', bid).where('leitores', 'array-contains', uid).limit(30).get(); if(s.docs.length){ const bb = db.batch(); s.docs.forEach(x=>bb.update(x.ref, { leitores:_socFV().arrayRemove(uid) })); await socEnvia(()=>bb.commit()); } }catch(e){}
  MTC.cacheEm = 0;
}
async function socDesbloquear(bid){ await db.collection('perfis').doc(socUid()).collection('bloqueados').doc(bid).delete(); }
async function socListas(forcar){
  const uid = socUid(); if(!uid || !MTC.perfil) return { seguidores:[], seguindo:[], pend:[], meus:0, bloqueados:[] };
  if(!forcar && MTC.cacheEm && MTC._listasUid === uid && Date.now() - MTC.cacheEm < 120000) return MTC._listas;
  const base = db.collection('perfis').doc(uid);
  const [sg, sq, bl, mp] = await Promise.all([
    base.collection('seguidores').limit(500).get(), base.collection('seguindo').limit(500).get(), base.collection('bloqueados').limit(200).get(),
    db.collection('posts').where('autor', '==', uid).limit(30).get() ]);
  const todos = sg.docs.map(d=>Object.assign({ fid:d.id }, d.data()));
  MTC._listas = { seguidores: todos.filter(x=>x.status === 'aceito'), pend: todos.filter(x=>x.status === 'pendente'),
    seguindo: sq.docs.map(d=>Object.assign({ alvo:d.id }, d.data())), bloqueados: bl.docs.map(d=>({ bid:d.id, em:d.data().em })), meus: mp.docs.length, meusMais: mp.docs.length >= 30 };
  MTC.cacheEm = Date.now(); MTC._listasUid = uid;
  return MTC._listas;
}
// "seguindo" que aponta para um perfil que não existe mais (a pessoa saiu da comunidade): limpa a própria lista
async function socLimpaSeguindo(L){
  const uid = socUid(); let n = 0;
  for(const x of (L||[])){ try{ const d = await db.collection('perfis').doc(x.alvo).get(); if(!d.exists){ await db.collection('perfis').doc(uid).collection('seguindo').doc(x.alvo).delete(); n++; } }catch(e){} }
  if(n) MTC.cacheEm = 0; return n;
}
// percurso para a comunidade: só o DESENHO (0–1000, sem latitude/longitude), com início e fim cortados
function socRotaForma(track, corteM){
  try{
    const T = (track||[]).filter(p=>p && isFinite(p[0]) && isFinite(p[1])); if(T.length < 2) return null;
    const dist = (a, b)=>{ const R = 6371000, r = Math.PI/180; const dl = (b[0]-a[0])*r, dg = (b[1]-a[1])*r; const h = Math.sin(dl/2)**2 + Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dg/2)**2; return 2*R*Math.asin(Math.sqrt(h)); };
    const corte = Math.max(0, +corteM || 0);
    let i0 = 0, acc = 0; while(i0 < T.length - 1 && acc < corte){ acc += dist(T[i0], T[i0+1]); i0++; }
    let i1 = T.length - 1; acc = 0; while(i1 > i0 && acc < corte){ acc += dist(T[i1-1], T[i1]); i1--; }
    const P = T.slice(i0, i1 + 1); if(P.length < 2) return null;
    const la = P.map(p=>p[0]), lo = P.map(p=>p[1]); const la0 = Math.min(...la), la1 = Math.max(...la), lo0 = Math.min(...lo), lo1 = Math.max(...lo);
    const k = Math.cos((la0 + la1) / 2 * Math.PI / 180); const w = Math.max(1e-9, (lo1 - lo0) * k), h = Math.max(1e-9, la1 - la0); const esc = 1000 / Math.max(w, h);
    const passo = Math.max(1, Math.ceil(P.length / 150)); const out = [];
    P.forEach((p, i)=>{ if(i % passo && i !== P.length - 1) return; out.push(Math.round((p[1] - lo0) * k * esc), Math.round((la1 - p[0]) * esc)); });
    return out.length >= 4 ? out : null;
  }catch(e){ return null; }
}
async function socTrackDe(ativ){
  try{
    if(ativ && ativ.imp && ativ.imp.id && typeof atvLocalLe === 'function'){ const r = await atvLocalLe(ativ.imp.id); if(r && r.track && r.track.length > 1) return r.track; }
    if(ativ && ativ.imp && ativ.imp.rota && typeof mtPolyDec === 'function'){ const t = mtPolyDec(ativ.imp.rota); if(t.length > 1) return t; }
  }catch(e){}
  return null;
}
// atividade → o que vai para o post (somente resumo; nada de carga, peso, esforço ou observações)
function socResumoAtividade(x){
  if(!x) return null;
  if(x._t === 'musculacao'){
    const ex = (x.exercisesDone||[]); const series = ex.reduce((s,e)=>s + (Array.isArray(e.sets) ? e.sets.length : (+e.sets || 0)), 0);
    return { tipo:'musculacao', titulo:String(x.name || 'Treino de musculação').slice(0, 80), resumo:{ min:Math.round(+x.duration||0), series, exercicios:ex.length, nomes:ex.slice(0, 6).map(e=>String(e.name||'').slice(0, 40)) } };
  }
  const km = Math.round((+x.distance||0) * 100) / 100, min = Math.round(+x.duration||0);
  const nome = { corrida:'Corrida', caminhada:'Caminhada', bike:'Bike' }[x._t] || 'Atividade';
  return { tipo:x._t, titulo:nome, resumo:{ km, min, ritmo: km > 0 && x._t !== 'bike' ? fmtPaceMin(min / km).replace('/km', '') : '', vel: km > 0 && x._t === 'bike' ? Math.round(km / (min/60) * 10) / 10 : 0 } };
}
const _socLimRef = ()=>db.collection('limites').doc(socUid());
async function socCompartilhar(ativ, legenda, op){
  socRede();
  const uid = socUid(); if(!MTC.perfil) throw Object.assign(new Error('crie seu perfil'), { code:'sem-perfil' });
  const R = socResumoAtividade(ativ); if(!R) throw new Error('atividade inválida');
  if(op && op.rota && R.tipo !== 'musculacao'){ const f = socRotaForma(await socTrackDe(ativ), op.corte == null ? 300 : op.corte); if(f) R.resumo.rota = f; }
  const L = await socListas(true);
  const agora = Date.now();
  // RC 30.4: foto (miniatura no Firestore, até ~60 KB) em fotos/{fid}. No MESMO lote: publicação com fotoId, contador do
  // dia com fotoUlt = fid (o servidor confere: máx. 5) e o índice fotosVencem/{fid} para a limpeza depois de 48 h
  let fotoN = 0, fotoDia = 0, fid = null;
  if(op && op.foto){ if(!socImgValida(op.foto, SOC_FOTO_MAX)) throw Object.assign(new Error('foto inválida'), { code:'foto-invalida' });
    fotoDia = Math.floor(agora / 86400000); fid = db.collection('fotos').doc().id;
    let lim = {}; try{ const d = await _socLimRef().get(); lim = d.exists ? d.data() : {}; }catch(e){}
    fotoN = (lim.fotoDia === fotoDia ? (+lim.fotoN || 0) : 0) + 1;
    if(fotoN > SOC_FOTO_DIA_MAX) throw Object.assign(new Error('fotos do dia'), { code:'fotos-dia' }); }
  const id = String(9999999999999 - agora).padStart(13, '0') + '_' + uid.slice(0, 8) + Math.random().toString(36).slice(2, 6);
  const post = { autor:uid, nome:MTC.perfil.nome, usuario:MTC.perfil.usuario, tipo:R.tipo, titulo:R.titulo, resumo:R.resumo,
    legenda:String(legenda||'').trim().slice(0, 280), em:+ativ.at || agora, criadoEm:agora,
    leitores:L.seguidores.map(s=>s.fid).slice(0, 500), publico: !MTC.perfil.privado, curtidas:[] };
  if(fid) post.fotoId = fid;
  const b = db.batch();
  b.set(_socLimRef(), fid ? { post: _socFV().serverTimestamp(), fotoDia, fotoN, fotoUlt: fid } : { post: _socFV().serverTimestamp() }, { merge:true });   // limite no servidor: 1 por minuto (e fotos do dia)
  b.set(db.collection('posts').doc(id), post);
  if(fid){ b.set(db.collection('fotos').doc(fid), { img: op.foto, em: _socFV().serverTimestamp(), pid: id, autor: uid });
    b.set(db.collection('fotosVencem').doc(fid), { em: Date.now() }); }
  try{ await socEnvia(()=>b.commit()); }catch(e){ if(_socPerm(e) && MTC._ultPost && Date.now() - MTC._ultPost < 60000) throw Object.assign(new Error('espere'), { code:'devagar-post' }); throw e; }
  MTC._ultPost = Date.now(); MTC.cacheEm = 0;
  if(fid) try{ socFotoGuardaLocal(fid, op.foto); }catch(e){}
  try{ await _socVitrine(); }catch(e){}
  return Object.assign({ id }, post);
}
// feed em páginas: 15 por vez ("Carregar mais"); as próprias publicações recentes entram na 1ª página
async function socFeed(cursor){
  const uid = socUid();
  let q = db.collection('posts').where('leitores', 'array-contains', uid).limit(15); if(cursor) q = q.startAfter(cursor);
  const proms = [q.get()]; if(!cursor) proms.push(db.collection('posts').where('autor', '==', uid).limit(10).get());
  const [a, b] = await Promise.all(proms);
  const vistos = new Set(); const out = [];
  a.docs.concat(b ? b.docs : []).forEach(d=>{ if(vistos.has(d.id)) return; vistos.add(d.id); out.push(Object.assign({ id:d.id }, d.data())); });
  out.sort((x,y)=>y.criadoEm - x.criadoEm);
  const fimDaPagina = a.docs.length ? a.docs[a.docs.length - 1] : null;
  out.cursor = a.docs.length === 15 ? fimDaPagina : null; out.ultimo = fimDaPagina ? fimDaPagina.data().criadoEm : 0;
  return out;
}
async function socCurtir(pid, on){
  const uid = socUid();
  await socEnvia(()=>db.collection('posts').doc(pid).update({ curtidas: on ? _socFV().arrayUnion(uid) : _socFV().arrayRemove(uid) }));
}
async function socBloqueadosIds(){ try{ return new Set(((await socListas()).bloqueados || []).map(b=>b.bid)); }catch(e){ return new Set(); } }
async function socComentarios(pid){
  const s = await db.collection('posts').doc(pid).collection('comentarios').limit(100).get();
  const B = await socBloqueadosIds(), L = s.docs.map(d=>Object.assign({ id:d.id }, d.data())).sort((a,b)=>a.em - b.em), fora = new Set(L.filter(c=>B.has(c.autor)).map(c=>c.id));
  return fora.size ? L.filter(c=>!fora.has(c.id) && !fora.has(c.parentId)) : L;   // RC 36.32: quem eu bloqueei não aparece para mim
}
async function socComentar(pid, texto){
  const uid = socUid(); texto = String(texto||'').trim().slice(0, 300); if(!texto) return null;
  if(Date.now() - MTC.ultComentario < 5000) throw Object.assign(new Error('devagar'), { code:'devagar' });
  const c = { autor:uid, nome:MTC.perfil ? MTC.perfil.nome : _socNomeExib(), usuario:MTC.perfil ? MTC.perfil.usuario : '', texto, em:Date.now() };
  const id = Date.now() + '_' + uid.slice(0, 8);
  const b = db.batch();
  b.set(_socLimRef(), { com: _socFV().serverTimestamp() }, { merge:true });   // limite no servidor: 1 a cada 5 s
  b.set(db.collection('posts').doc(pid).collection('comentarios').doc(id), c);
  if(MTC.perfil) b.set(db.collection('perfis').doc(uid).collection('meusComentarios').doc(pid + '__' + id), { post:pid, com:id });
  await socEnvia(()=>b.commit());
  MTC.ultComentario = Date.now();
  return Object.assign({ id }, c);
}
async function socApagarComentario(pid, cid){
  const uid = socUid(); const b = db.batch();
  b.delete(db.collection('posts').doc(pid).collection('comentarios').doc(cid));
  if(String(cid).endsWith('_' + uid.slice(0, 8)) && MTC.perfil) b.delete(db.collection('perfis').doc(uid).collection('meusComentarios').doc(pid + '__' + cid));
  await socEnvia(()=>b.commit());
}
// RC 36.32: em páginas (antes só os 100 primeiros; o resto ficava guardado sem a publicação)
async function _socApagaComentarios(pid){
  for(let i = 0; i < 20; i++){ const s = await db.collection('posts').doc(pid).collection('comentarios').limit(100).get(); if(!s.docs.length) return;
    const b = db.batch(); s.docs.forEach(d=>b.delete(d.ref)); await socEnvia(()=>b.commit()); if(s.docs.length < 100) return; }
}
async function socApagarPost(pid){
  socRede();
  try{ const d = await db.collection('posts').doc(pid).get(); const fid = d.exists && (d.data() || {}).fotoId; if(fid) await socFotoApagar(fid); }catch(e){}   // RC 30.4: foto + índice
  try{ await _socApagaComentarios(pid); }catch(e){}
  await socEnvia(()=>db.collection('posts').doc(pid).delete());
  MTC.cacheEm = 0;
  try{ await _socVitrine(); }catch(e){}
}
// sair da comunidade (e ao excluir a conta): publicações, comentários (os meus em publicações dos outros
// também), curtidas, perfil, @, vitrine, limites e as relações que são minhas — sem deixar referência quebrada
async function socApagarTudo(){
  const uid = socUid(); if(!uid) return;
  await socCarregar(true); if(!MTC.perfil) return;
  for(const d of await _socTodosMeusPosts()){ try{ await socApagarPost(d.id); }catch(e){} }
  const base = db.collection('perfis').doc(uid);
  try{ const s = await base.collection('meusComentarios').limit(500).get(); for(const d of s.docs){ const x = d.data(); try{ await db.collection('posts').doc(x.post).collection('comentarios').doc(x.com).delete(); }catch(e){} try{ await d.ref.delete(); }catch(e){} } }catch(e){}
  // RC 30.1: em páginas (antes só as 30 publicações mais recentes; curtidas em publicações antigas ficavam)
  try{ let ult = null; for(let i = 0; i < 20; i++){ let q = db.collection('posts').where('leitores', 'array-contains', uid).limit(30); if(ult) q = q.startAfter(ult);
    const s = await q.get(); const b = db.batch(); let n = 0; s.docs.forEach(x=>{ if((x.data().curtidas||[]).includes(uid)){ b.update(x.ref, { curtidas:_socFV().arrayRemove(uid) }); n++; } }); if(n) await socEnvia(()=>b.commit());
    if(s.docs.length < 30) break; ult = s.docs[s.docs.length - 1]; } }catch(e){}
  try{ const sq = await base.collection('seguindo').limit(500).get(); for(const d of sq.docs){ try{ await socDeixarDeSeguir(d.id); }catch(e){} } }catch(e){}
  try{ await base.collection('vitrine').doc('ids').delete(); }catch(e){}
  for(const sub of ['seguidores','bloqueados']){ try{ const s = await base.collection(sub).limit(500).get(); for(let i = 0; i < s.docs.length; i += 400){ const b = db.batch(); s.docs.slice(i,i+400).forEach(d=>b.delete(d.ref)); await socEnvia(()=>b.commit()); } }catch(e){} }
  try{ await db.collection('nomesUsuario').doc(MTC.perfil.usuario).delete(); }catch(e){}
  try{ await base.collection('foto').doc('a').delete(); }catch(e){}   // RC 30.3: foto do perfil
  // limites/{uid} fica: só horários e contadores, sem dado pessoal. Apagar zeraria os limites (a regra não deixa)
  await base.delete();
  MTC.perfil = null; MTC.cacheEm = 0; MTC._listas = null;
}
(function(){ const _ap = window._exApaga; if(typeof _ap !== 'function') return;
  window._exApaga = async function(){ try{ await Promise.race([socApagarTudo(), new Promise(r=>setTimeout(r, 20000))]); }catch(e){ console.log('exclusão (comunidade):', e); } return _ap.apply(this, arguments); };
})();

// ---------------- interface ----------------
let _socAba = 'feed';
function _socPostHTML(p){
  const uid = socUid(); const meu = p.autor === uid; const curti = (p.curtidas||[]).includes(uid); const r = p.resumo || {};
  const stats = p.tipo === 'musculacao'
    ? [r.min ? `${r.min} min` : '', r.series ? `${r.series} séries` : '', r.exercicios ? `${r.exercicios} exercício${r.exercicios > 1 ? 's' : ''}` : ''].filter(Boolean)
    : [r.km ? `${mtFmtKm(r.km)} km` : '', r.ritmo ? `${r.ritmo}/km` : (r.vel ? `${mtFmtKm(r.vel)} km/h` : ''), r.min ? `${r.min} min` : ''].filter(Boolean);
  return `<article class="soc-post" data-id="${mtEsc(p.id)}">
    <header class="soc-post-h"><button type="button" class="soc-autor" onclick="socAbrirPerfil('${mtEsc(p.autor)}')">${socAvatar(p.nome, p.autor, 38)}<span><b>${mtEsc(p.nome)}</b><small>@${mtEsc(p.usuario)} · ${socQuando(p.criadoEm)}</small></span></button>
      ${meu ? `<button type="button" class="soc-ib" aria-label="Apagar publicação" onclick="socUiApagarPost('${mtEsc(p.id)}')">${socSvg('lixo')}</button>` : ''}</header>
    <div class="soc-post-c"><span class="soc-tipo">${socSvg(p.tipo === 'musculacao' ? 'peso' : 'corre')}</span><div><b>${mtEsc(p.titulo)}</b><small>${stats.map(mtEsc).join(' · ')}</small>
      ${(r.nomes||[]).length ? `<small class="soc-nomes">${r.nomes.map(mtEsc).join(', ')}${r.exercicios > r.nomes.length ? '…' : ''}</small>` : ''}</div></div>
    ${p.fotoId && typeof socFotoHTML === 'function' ? socFotoHTML(p) : ''}
    ${_socRotaSVG(r.rota)}
    ${p.legenda ? `<p class="soc-leg">${mtEsc(p.legenda)}</p>` : ''}
    <footer class="soc-post-f"><button type="button" class="soc-acao${curti ? ' on' : ''}" aria-pressed="${curti}" aria-label="Curtir" onclick="socUiCurtir('${mtEsc(p.id)}', this)">${socSvg('coracao')}<span>${(p.curtidas||[]).length || ''}</span></button>
      <button type="button" class="soc-acao" aria-label="Comentários" onclick="socUiComentarios('${mtEsc(p.id)}')">${socSvg('balao')}<span>Comentar</span></button>
      ${p.publico ? '' : `<span class="soc-priv" title="Só seguidores aprovados veem">${socSvg('cadeado')} seguidores</span>`}</footer></article>`;
}
// percurso compartilhado: só o desenho (coordenadas 0–1000, sem mapa e sem posição real)
function _socRotaSVG(f){
  if(!Array.isArray(f) || f.length < 4) return '';
  let mx = 0, my = 0; for(let i = 0; i < f.length; i += 2){ mx = Math.max(mx, f[i]); my = Math.max(my, f[i+1]); }
  const pad = 40, w = mx + pad*2, h = Math.max(my + pad*2, w * 0.45);
  const pts = []; for(let i = 0; i < f.length; i += 2) pts.push(`${f[i] + pad},${f[i+1] + pad + (h - my - pad*2)/2}`);
  return `<figure class="soc-rota" aria-label="Desenho do percurso (início e fim cortados)"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet"><polyline points="${pts.join(' ')}" vector-effect="non-scaling-stroke"/></svg><figcaption>Traçado sem mapa · início e fim cortados</figcaption></figure>`;
}
function _socLinhaPessoa(x, acoes){ return `<div class="soc-pessoa"><button type="button" class="soc-autor" onclick="socAbrirPerfil('${mtEsc(x.uid)}')">${socAvatar(x.nome, x.uid, 36)}<span><b>${mtEsc(x.nome||'')}</b><small>@${mtEsc(x.usuario||'')}</small></span></button><span class="soc-pessoa-ac">${acoes||''}</span></div>`; }
function _socCadastroHTML(){
  const sug = socNormUsuario(_socNomeExib().split(' ')[0]) + String(Math.floor(Math.random()*90 + 10));
  return `<div class="card soc-cad"><h3>Seu perfil na comunidade</h3>
    <p>Siga a família e os amigos e veja o que eles escolherem compartilhar. Nada é publicado sozinho: <b>você escolhe cada atividade</b>.</p>
    <label class="soc-lbl" for="soc-u">Seu @ (único)</label><div class="soc-u"><span>@</span><input id="soc-u" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" value="${mtEsc(MTC.perfil ? MTC.perfil.usuario : sug)}"></div>
    <label class="soc-lbl" for="soc-n">Nome que aparece</label><input id="soc-n" class="soc-in" maxlength="40" value="${mtEsc(MTC.perfil ? MTC.perfil.nome : _socNomeExib())}">
    <label class="soc-sw"><input type="checkbox" id="soc-p" ${!MTC.perfil || MTC.perfil.privado ? 'checked' : ''}><span><b>Perfil privado</b><small>Só quem você aprovar vê suas publicações (recomendado).</small></span></label>
    <ul class="soc-ok"><li>Vai: nome, @, nível e o resumo das atividades que você escolher (tempo, séries, km, ritmo).</li><li>Não vai: peso, medidas, fotos, cargas, metas, esforço, e-mail ou qualquer outro dado.</li></ul>
    <p class="soc-erro" id="soc-erro" role="alert"></p>
    <button type="button" class="btn btn-primary btn-block" onclick="socUiSalvarPerfil(this)">${MTC.perfil ? 'Salvar' : 'Criar meu perfil'}</button></div>`;
}
async function socUiSalvarPerfil(bt){
  const e = $('soc-erro'); if(e) e.textContent = '';
  if(bt) bt.disabled = true;
  try{
    await socCriarPerfil($('soc-u').value, $('soc-n').value, $('soc-p').checked);
    if(MTC.perfil && MTC.perfil.privado !== $('soc-p').checked) await socDefinirPrivado($('soc-p').checked);
    toast('Perfil da comunidade salvo'); if($('modal-back').classList.contains('on')) closeModal(); socRender(); try{ pfRenderSocial(); }catch(x){}
  }catch(er){ if(e) e.textContent = er.code === 'usuario-invalido' || er.code === 'usuario-em-uso' ? er.message : _socErro(er); }
  finally{ if(bt) bt.disabled = false; }
}
function socEditarPerfil(){ $('modal-inner').innerHTML = `<div class="soc-modal">${_socCadastroHTML()}<button class="btn btn-ghost btn-block" onclick="closeModal()">Cancelar</button></div>`; $('modal-back').classList.add('on'); }
// tela Comunidade (uma vista dentro do Perfil, como as Configurações)
async function socAbrir(aba){
  if(aba) _socAba = aba;
  pfVista('com');
  await socRender();
}
async function socRender(){
  const box = $('com-corpo'); if(!box) return;
  box.innerHTML = '<div class="soc-carr">Carregando…</div>';
  await socCarregar(true);
  if(MTC.desativado){ box.innerHTML = socSemAcessoHTML(); return; }
  if(!MTC.perfil){ box.innerHTML = _socCadastroHTML(); return; }
  let L; try{ L = await socListas(true); }catch(e){ box.innerHTML = `<div class="card soc-vazio">${_socErro(e)}</div>`; return; }
  const tabs = [['feed','Feed'],['pessoas','Pessoas'],['pedidos','Solicitações' + (L.pend.length ? ` <i class="soc-badge">${L.pend.length}</i>` : '')]];
  let corpo = '';
  if(_socAba === 'feed'){
    let feed = []; try{ feed = await socFeed(); MTC._feedCursor = feed.cursor; }catch(e){ corpo = `<div class="card soc-vazio">${_socErro(e)}</div>`; }
    corpo = corpo || `<button type="button" class="btn btn-primary btn-block soc-comp" onclick="socUiEscolherAtividade()">${socSvg('mais')} Compartilhar uma atividade</button>
      ${feed.length ? `<div id="soc-feed">${feed.map(_socPostHTML).join('')}</div>${feed.cursor ? '<button type="button" class="btn btn-ghost btn-block" id="soc-mais" onclick="socUiMais(this)">Carregar mais</button>' : ''}`
        : `<div class="card soc-vazio"><b>Nada por aqui ainda</b><p>Siga alguém em <b>Pessoas</b> (pelo @ exato) e as atividades que a pessoa compartilhar aparecem aqui. Para mostrar um treino seu, toque em <b>Compartilhar uma atividade</b> — você escolhe qual, e só o resumo vai.</p></div>`}`;
  } else if(_socAba === 'pessoas'){
    corpo = `<div class="soc-busca">${socSvg('busca')}<input id="soc-q" placeholder="Digite o @ exato (ex.: bia.souza)" autocapitalize="none" spellcheck="false" oninput="socUiBuscar(this.value)" type="search"></div><div id="soc-res"></div>
      <h4 class="soc-sec">Seguindo · ${L.seguindo.length}</h4>${L.seguindo.length ? L.seguindo.map(x=>_socLinhaPessoa({ uid:x.alvo, nome:x.nome, usuario:x.usuario }, `<button type="button" class="btn btn-ghost soc-pq" onclick="socUiDeixar('${mtEsc(x.alvo)}')">Deixar de seguir</button>`)).join('') : '<p class="soc-p">Você ainda não segue ninguém.</p>'}
      <h4 class="soc-sec">Seguidores · ${L.seguidores.length}</h4>${L.seguidores.length ? L.seguidores.map(x=>_socLinhaPessoa({ uid:x.fid, nome:x.nome, usuario:x.usuario }, `<button type="button" class="btn btn-ghost soc-pq" onclick="socUiRemover('${mtEsc(x.fid)}')">Remover</button>`)).join('') : '<p class="soc-p">Ninguém ainda.</p>'}`;
  } else {
    corpo = L.pend.length ? L.pend.map(x=>_socLinhaPessoa({ uid:x.fid, nome:x.nome, usuario:x.usuario }, `<button type="button" class="btn btn-primary soc-pq" onclick="socUiAceitar('${mtEsc(x.fid)}')">Aceitar</button><button type="button" class="btn btn-ghost soc-pq" onclick="socUiRemover('${mtEsc(x.fid)}', true)">Recusar</button>`)).join('')
      : `<div class="card soc-vazio"><b>Nenhuma solicitação</b><p>${MTC.perfil.privado ? 'Seu perfil é privado: quem quiser te seguir aparece aqui para você aprovar.' : 'Seu perfil é público: quem te segue entra direto. Você pode deixá-lo privado em Configurações › Privacidade e comunidade.'}</p></div>`;
  }
  if(_socAba === 'pessoas' && L.seguindo.length && !MTC._limpouSeguindo){ MTC._limpouSeguindo = true; socLimpaSeguindo(L.seguindo).then(n=>{ if(n) socRender(); }).catch(()=>{}); }
  box.innerHTML = `<div class="soc-eu">${socAvatar(MTC.perfil.nome, socUid(), 44)}<span><b>${mtEsc(MTC.perfil.nome)}</b><small>@${mtEsc(MTC.perfil.usuario)} · ${MTC.perfil.privado ? 'perfil privado' : 'perfil público'}</small></span><button type="button" class="btn btn-ghost soc-pq" onclick="socEditarPerfil()">Editar</button></div>
    <div class="soc-tabs" role="tablist">${tabs.map(([k,l])=>`<button type="button" role="tab" aria-selected="${_socAba===k}" class="${_socAba===k ? 'on' : ''}" onclick="_socAba='${k}';socRender()">${l}</button>`).join('')}</div>
    <div class="soc-corpo">${corpo}</div>`;
}
async function socUiMais(bt){
  if(!MTC._feedCursor){ bt.remove(); return; } bt.disabled = true; bt.textContent = 'Carregando…';
  try{ const mais = await socFeed(MTC._feedCursor); MTC._feedCursor = mais.cursor; const box = $('soc-feed'); const ja = new Set([...box.querySelectorAll('.soc-post')].map(e=>e.dataset.id));
    box.insertAdjacentHTML('beforeend', mais.filter(p=>!ja.has(p.id)).map(_socPostHTML).join('')); if(mais.cursor){ bt.disabled = false; bt.textContent = 'Carregar mais'; } else bt.remove(); }
  catch(e){ bt.disabled = false; bt.textContent = 'Carregar mais'; toast(_socErro(e)); }
}
let _socBuscaT = null;
function socUiBuscar(v){
  clearTimeout(_socBuscaT);
  _socBuscaT = setTimeout(async ()=>{
    const res = $('soc-res'); if(!res) return;
    if(socNormUsuario(v).length < 3){ res.innerHTML = '<p class="soc-p">A busca é pelo @ exato, para ninguém varrer a lista de pessoas.</p>'; return; }
    try{ const L = await socBuscar(v); res.innerHTML = L.length ? L.map(x=>_socLinhaPessoa(x, `<button type="button" class="btn btn-outline soc-pq" onclick="socAbrirPerfil('${mtEsc(x.uid)}')">Ver</button>`)).join('') : '<p class="soc-p">Ninguém com esse @.</p>'; }
    catch(e){ res.innerHTML = `<p class="soc-p">${_socErro(e)}</p>`; }
  }, 350);
}
async function socAbrirPerfil(alvo){
  if(alvo === socUid()){ socAbrir('feed'); return; }
  $('modal-inner').innerHTML = '<div class="soc-modal"><div class="soc-carr">Carregando…</div></div>'; $('modal-back').classList.add('on');
  let R; try{ R = await socVerPerfil(alvo); }catch(e){ $('modal-inner').innerHTML = `<div class="soc-modal"><p>${_socErro(e)}</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`; return; }
  if(R.indisponivel){ $('modal-inner').innerHTML = `<div class="soc-modal"><p class="soc-p">Este perfil não está disponível.</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`; return; }
  const P = R.perfil; const bt = !MTC.perfil ? `<button class="btn btn-primary btn-block" onclick="closeModal();socAbrir()">Crie seu perfil para seguir</button>`
    : R.rel === 'aceito' ? `<button class="btn btn-outline btn-block" onclick="socUiDeixar('${mtEsc(alvo)}', true)">Seguindo · deixar de seguir</button>`
    : R.rel === 'pendente' ? `<button class="btn btn-outline btn-block" onclick="socUiDeixar('${mtEsc(alvo)}', true)">Solicitado · cancelar</button>`
    : `<button class="btn btn-primary btn-block" onclick="socUiSeguir('${mtEsc(alvo)}')">${P.privado ? 'Pedir para seguir' : 'Seguir'}</button>`;
  const podeVer = !P.privado || R.rel === 'aceito';
  $('modal-inner').innerHTML = `<div class="soc-modal">
    <div class="soc-pf">${socAvatar(P.nome, alvo, 64)}<div><h3>${mtEsc(P.nome)}</h3><small>@${mtEsc(P.usuario)}${P.nivel ? ` · Nível ${+P.nivel} ${mtEsc(P.titulo||'')}` : ''}</small>${P.privado ? `<small class="soc-priv">${socSvg('cadeado')} perfil privado</small>` : ''}</div></div>
    ${bt}
    <h4 class="soc-sec">Atividades compartilhadas</h4>
    ${podeVer ? (R.posts.length ? R.posts.map(_socPostHTML).join('') : '<p class="soc-p">Nada compartilhado ainda.</p>') : '<p class="soc-p">As atividades aparecem quando o pedido for aceito.</p>'}
    <div class="soc-rodape"><button class="btn btn-ghost" onclick="socUiBloquear('${mtEsc(alvo)}')">Bloquear</button><button class="btn btn-ghost" onclick="closeModal()">Fechar</button></div></div>`;
}
async function _socAcao(f, ok, depois){ try{ await f(); if(ok) toast(ok); }catch(e){ toast(_socErro(e)); } try{ (depois || socRender)(); }catch(e){} try{ pfRenderSocial(true); }catch(e){} }
function socUiSeguir(alvo){ return _socAcao(async ()=>{ const st = await socSeguir(alvo); toast(st === 'pendente' ? 'Pedido enviado' : 'Seguindo'); }, null, ()=>socAbrirPerfil(alvo)); }
function socUiDeixar(alvo, doPerfil){ appConfirm('Deixar de seguir? As publicações dessa pessoa saem do seu feed.', ()=>_socAcao(()=>socDeixarDeSeguir(alvo), 'Você deixou de seguir', doPerfil ? ()=>socAbrirPerfil(alvo) : null), { title:'Deixar de seguir', okLabel:'Deixar' }); }
function socUiAceitar(fid){ return _socAcao(()=>socAceitar(fid), 'Pedido aceito'); }
function socUiRemover(fid, recusa){ appConfirm(recusa ? 'Recusar este pedido?' : 'Remover este seguidor? Ele deixa de ver suas publicações (não é avisado).', ()=>_socAcao(()=>socRemoverSeguidor(fid), recusa ? 'Pedido recusado' : 'Seguidor removido'), { title: recusa ? 'Recusar' : 'Remover seguidor', okLabel: recusa ? 'Recusar' : 'Remover' }); }
function socUiBloquear(bid){ appConfirm('Bloquear? A pessoa deixa de te seguir, não vê mais suas publicações para seguidores e não consegue pedir para seguir de novo. Você pode desbloquear em Configurações › Privacidade e comunidade.', ()=>_socAcao(()=>socBloquear(bid), 'Pessoa bloqueada', ()=>{ try{ closeModal(); }catch(e){} socRender(); }), { title:'Bloquear', okLabel:'Bloquear' }); }
async function socUiCurtir(pid, el){
  const on = !el.classList.contains('on'); el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
  const n = el.querySelector('span'); const atual = parseInt(n.textContent || '0', 10) || 0; n.textContent = (atual + (on ? 1 : -1)) || '';
  try{ await socCurtir(pid, on); }catch(e){ el.classList.toggle('on', !on); n.textContent = atual || ''; toast(_socErro(e)); }
}
function socUiApagarPost(pid){ appConfirm('Apagar esta publicação? O treino continua no seu histórico; só a publicação sai da comunidade.', ()=>_socAcao(()=>socApagarPost(pid), 'Publicação apagada'), { title:'Apagar publicação', okLabel:'Apagar' }); }
async function socUiComentarios(pid){
  $('modal-inner').innerHTML = '<div class="soc-modal"><div class="soc-carr">Carregando…</div></div>'; $('modal-back').classList.add('on');
  let L = []; try{ L = await socComentarios(pid); }catch(e){ $('modal-inner').innerHTML = `<div class="soc-modal"><p>${_socErro(e)}</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`; return; }
  const uid = socUid();
  $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Comentários</h3>
    <div class="soc-coms">${L.length ? L.map(c=>`<div class="soc-com">${socAvatar(c.nome, c.autor, 30)}<div><b>${mtEsc(c.nome)}</b> <small>${socQuando(c.em)}</small><p>${mtEsc(c.texto)}</p></div>${c.autor === uid ? `<button type="button" class="soc-ib" aria-label="Apagar comentário" onclick="socUiApagarCom('${mtEsc(pid)}','${mtEsc(c.id)}')">${socSvg('lixo')}</button>` : ''}</div>`).join('') : '<p class="soc-p">Seja o primeiro a comentar.</p>'}</div>
    ${MTC.perfil ? `<div class="soc-novo"><textarea id="soc-c" maxlength="300" rows="2" placeholder="Escreva um comentário"></textarea><button type="button" class="btn btn-primary" onclick="socUiComentar('${mtEsc(pid)}')">Enviar</button></div>` : '<p class="soc-p">Crie seu perfil na comunidade para comentar.</p>'}
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="closeModal()">Fechar</button></div>`;
}
async function socUiComentar(pid){ const t = $('soc-c'); if(!t || !t.value.trim()) return; try{ await socComentar(pid, t.value); socUiComentarios(pid); }catch(e){ toast(e.code === 'devagar' ? 'Espere uns segundos entre um comentário e outro.' : _socErro(e)); } }
function socUiApagarCom(pid, cid){ appConfirm('Apagar este comentário?', async ()=>{ try{ await socApagarComentario(pid, cid); }catch(e){ toast(_socErro(e)); } socUiComentarios(pid); }, { title:'Apagar comentário', okLabel:'Apagar' }); }
function socUiEscolherAtividade(){
  const L = mtHist().slice().sort((a,b)=>b.at - a.at).slice(0, 15);
  if(!L.length){ toast('Registre uma atividade primeiro.'); return; }
  window.__socLista = L;
  const lbl = x=>{ const R = socResumoAtividade(x); const r = R.resumo; return `<b>${mtEsc(R.titulo)}</b><small>${new Date(x.at).toLocaleDateString('pt-BR', { weekday:'short', day:'numeric', month:'short' }).replace(/\./g,'')} · ${R.tipo === 'musculacao' ? `${r.min} min · ${r.series} séries` : `${mtFmtKm(r.km)} km · ${r.min} min`}</small>`; };
  $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Compartilhar uma atividade</h3>
    <p class="soc-p">${MTC.perfil && MTC.perfil.privado ? 'Vai para os seus seguidores aprovados.' : 'Seu perfil é público: qualquer pessoa do app pode ver.'} Vai só o resumo (tempo, séries, exercícios, km e ritmo) — nada de carga, peso ou esforço.</p>
    <div class="soc-escolha">${L.map((x,i)=>`<label class="soc-op"><input type="radio" name="soc-at" value="${i}" ${i === 0 ? 'checked' : ''} onchange="socUiRotaOp()"><span>${lbl(x)}</span></label>`).join('')}</div>
    <div class="soc-rota-op" id="soc-rota-op" hidden><label class="soc-sw" style="margin:0"><input type="checkbox" id="soc-rota"><span><b>Incluir o desenho do percurso</b><small>Só o traçado, sem mapa e sem coordenadas. O início e o fim são cortados para não mostrar onde você mora.</small></span></label>
      <select id="soc-corte" aria-label="Quanto cortar do início e do fim"><option value="300" selected>Cortar 300 m do início e do fim</option><option value="600">Cortar 600 m</option><option value="1000">Cortar 1 km</option></select></div>
    <div class="soc-foto-op" id="soc-foto-op" hidden><div id="soc-foto-prev"></div>
      <button type="button" class="btn btn-ghost btn-block" id="soc-foto-bt" onclick="socUiFotoEscolher()">${socSvg('camera')}<span>Adicionar uma foto</span></button>
      <input type="file" id="soc-foto-in" accept="image/*" hidden onchange="socUiFotoPronta(event)">
      <small>A foto fica visível por 48 horas e depois some. O celular reduz a foto antes de enviar.</small></div>
    <label class="soc-lbl" for="soc-leg">Legenda (opcional)</label><textarea id="soc-leg" class="soc-in" maxlength="280" rows="2"></textarea>
    <button type="button" class="btn btn-primary btn-block" style="margin-top:10px" onclick="socUiPublicar(this)">Compartilhar</button>
    <button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Cancelar</button></div>`;
  $('modal-back').classList.add('on');
  socUiRotaOp();
  window.__socFoto = null; try{ socUiFotoOp(); }catch(e){}
}
function socUiRotaOp(){
  const i = +((document.querySelector('input[name=soc-at]:checked')||{}).value || 0); const x = (window.__socLista||[])[i];
  const tem = !!(x && x._t !== 'musculacao' && x.imp && (x.imp.rota || x.imp.temGps));
  const box = $('soc-rota-op'); if(box){ box.hidden = !tem; if(!tem){ const c = $('soc-rota'); if(c) c.checked = false; } }
}
async function socUiPublicar(bt){
  const i = +((document.querySelector('input[name=soc-at]:checked')||{}).value || 0); const x = (window.__socLista||[])[i]; if(!x) return;
  bt.disabled = true;
  try{ await socCompartilhar(x, ($('soc-leg')||{}).value || '', { rota: !!($('soc-rota')||{}).checked, corte: +(($('soc-corte')||{}).value || 300), foto: window.__socFoto || null }); window.__socFoto = null; closeModal(); toast('Compartilhado'); _socAba = 'feed'; socRender(); try{ pfRenderSocial(true); }catch(e){} }
  catch(e){ bt.disabled = false; toast(e.code === 'devagar-post' ? 'Espere um minuto entre uma publicação e outra.' : e.code === 'fotos-dia' ? `Você já publicou ${SOC_FOTO_DIA_MAX} fotos hoje. Tire a foto para publicar, ou publique amanhã.` : _socErro(e)); }
}
// bloqueados (Configurações › Privacidade)
async function socUiBloqueados(){
  $('modal-inner').innerHTML = '<div class="soc-modal"><div class="soc-carr">Carregando…</div></div>'; $('modal-back').classList.add('on');
  let L; try{ L = await socListas(true); }catch(e){ $('modal-inner').innerHTML = `<div class="soc-modal"><p>${_socErro(e)}</p><button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`; return; }
  // RC 36.32: diz quem é (antes só a data, e não dava para saber quem desbloquear)
  await Promise.all(L.bloqueados.slice(0, 60).map(async b=>{ if(b.nome) return; try{ const d = await db.collection('perfis').doc(b.bid).get(); if(d.exists){ b.nome = d.data().nome; b.usuario = d.data().usuario; } }catch(e){} }));
  $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Pessoas bloqueadas</h3>${L.bloqueados.length ? L.bloqueados.map(b=>`<div class="soc-pessoa"><span class="soc-autor">${socAvatar(b.nome || '?', b.bid, 32)}<span><b>${mtEsc(b.nome || 'Perfil indisponível')}</b><small>${b.usuario ? '@' + mtEsc(b.usuario) + ' · ' : ''}desde ${new Date(b.em).toLocaleDateString('pt-BR')}</small></span></span><button class="btn btn-ghost soc-pq" onclick="socDesbloquear('${mtEsc(b.bid)}').then(socUiBloqueados).catch(e=>toast(_socErro(e)))">Desbloquear</button></div>`).join('') : '<p class="soc-p">Ninguém bloqueado.</p>'}<button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`;
}
function socUiSairDaComunidade(){
  appConfirm('Apagar seu perfil da comunidade? Suas publicações, comentários nelas, seguidores e quem você segue saem da comunidade. Seus treinos continuam no app.', async ()=>{ try{ await socApagarTudo(); toast('Perfil da comunidade apagado'); }catch(e){ toast(_socErro(e)); } try{ pfRenderSocial(true); cfgRender(); }catch(e){} }, { title:'Sair da comunidade', okLabel:'Apagar' });
}
async function socUiPrivado(el){ const v = el.checked; try{ await socDefinirPrivado(v); toast(v ? 'Perfil privado' : 'Perfil público'); }catch(e){ el.checked = !v; toast(_socErro(e)); } try{ cfgRender(); }catch(e){} }
mtGancho('saveData', { depois(){ clearTimeout(MTC._nivT); MTC._nivT = setTimeout(socAtualizarNivel, 5000); } });
(function(){ if(document.getElementById('rc292-soc-css')) return; const s = document.createElement('style'); s.id = 'rc292-soc-css';
s.textContent = `
.soc-ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.soc-av{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--av);color:#fff;font-weight:800;font-size:16px;flex:0 0 auto;letter-spacing:.02em}
.soc-carr{padding:28px 0;text-align:center;color:var(--text-dim);font-size:13px}
.soc-vazio{text-align:center;padding:18px}.soc-vazio p{color:var(--text-dim);font-size:13px;line-height:1.5;margin:6px 0 0}
.soc-eu{display:flex;align-items:center;gap:12px;margin:4px 0 12px}.soc-eu>span:not(.soc-av){flex:1;min-width:0;display:flex;flex-direction:column}.soc-eu small{color:var(--text-dim);font-size:12px}
.soc-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:16px;background:var(--surface-2);margin-bottom:12px}
.soc-tabs button{border:0;background:transparent;color:var(--text-dim);font:inherit;font-weight:700;font-size:13px;padding:9px 4px;border-radius:12px;cursor:pointer}
.soc-tabs button.on{background:var(--surface);color:var(--text);box-shadow:0 1px 3px rgba(0,0,0,.25)}
.soc-badge{font-style:normal;display:inline-block;min-width:18px;padding:0 5px;border-radius:99px;background:var(--danger);color:#fff;font-size:12px;line-height:18px}
.soc-comp{display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:12px}
.soc-post{border:1px solid var(--border);background:var(--surface);border-radius:16px;padding:12px 14px;margin-bottom:10px}
.soc-post-h{display:flex;align-items:center;gap:8px}.soc-autor{display:flex;align-items:center;gap:10px;flex:1;min-width:0;background:none;border:0;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
.soc-autor>span:not(.soc-av){display:flex;flex-direction:column;min-width:0}.soc-autor b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.soc-autor small{font-size:12px;color:var(--text-dim)}
.soc-ib{width:36px;height:36px;border-radius:50%;border:0;background:transparent;color:var(--text-dim);display:grid;place-items:center;cursor:pointer}
.soc-post-c{display:flex;gap:12px;align-items:flex-start;margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--surface-2)}
.soc-post-c>div:not(.soc-av){display:flex;flex-direction:column;min-width:0}.soc-post-c b{font-size:16px}.soc-post-c small{font-size:12px;color:var(--text-dim);margin-top:2px}
.soc-tipo{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 16%,transparent);color:var(--primary);flex:0 0 auto}
.soc-leg{margin:10px 2px 0;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
.soc-post-f{display:flex;align-items:center;gap:6px;margin-top:8px}
.soc-acao{display:inline-flex;align-items:center;gap:6px;border:0;background:transparent;color:var(--text-dim);font:inherit;font-size:13px;font-weight:700;padding:8px 10px;border-radius:12px;cursor:pointer;min-height:40px}
.soc-acao.on{color:#e2557a}.soc-acao.on svg{fill:#e2557a;stroke:#e2557a}
.soc-priv{display:inline-flex;align-items:center;gap:4px;margin-left:auto;font-size:12px;color:var(--text-mute)}.soc-priv .soc-ic{width:14px;height:14px}
.soc-busca{display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text-dim)}
.soc-busca input{flex:1;border:0;background:transparent;color:var(--text);font:inherit;padding:12px 0;outline:none;min-width:0}
.soc-sec{margin:16px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-dim)}
.soc-pessoa{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)}.soc-pessoa-ac{display:flex;gap:6px;flex:0 0 auto}
.soc-pq{padding:8px 12px;font-size:12px;min-height:36px;width:auto}
.soc-p{color:var(--text-dim);font-size:13px;line-height:1.5}
.soc-cad h3{margin:0 0 6px}.soc-cad>p{color:var(--text-dim);font-size:13px;line-height:1.5;margin:0 0 10px}
.soc-lbl{display:block;font-size:12px;font-weight:700;color:var(--text-dim);margin:10px 0 4px}
.soc-u{display:flex;align-items:center;border:1px solid var(--border);border-radius:12px;background:var(--surface-2);padding:0 12px}.soc-u span{color:var(--text-dim);font-weight:700}
.soc-u input,.soc-in{width:100%;box-sizing:border-box;border:0;background:transparent;color:var(--text);font:inherit;padding:11px 4px;outline:none}
.soc-in{border:1px solid var(--border);border-radius:12px;background:var(--surface-2);padding:11px 12px;resize:vertical}
.soc-sw{display:flex;gap:10px;align-items:flex-start;margin:14px 0 4px;cursor:pointer}.soc-sw input{margin-top:3px;width:18px;height:18px;flex:0 0 auto}.soc-sw span{display:flex;flex-direction:column}.soc-sw small{color:var(--text-dim);font-size:12px}
.soc-ok{margin:8px 0 10px;padding-left:18px;color:var(--text-dim);font-size:12px;line-height:1.5}
.soc-erro{color:var(--danger-soft,#f87171);font-size:13px;min-height:1em;margin:6px 0}
.soc-modal h3{margin-top:0}
.soc-pf{display:flex;align-items:center;gap:14px;margin-bottom:12px}.soc-pf h3{margin:0}.soc-pf small{display:block;color:var(--text-dim);font-size:12px;margin-top:2px}.soc-pf .soc-priv{margin:4px 0 0}
.soc-rodape{display:flex;justify-content:space-between;margin-top:12px}
.soc-coms{max-height:50vh;overflow-y:auto}.soc-com{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--border)}.soc-com>div{flex:1;min-width:0}.soc-com small{color:var(--text-mute);font-size:12px}.soc-com p{margin:2px 0 0;font-size:13px;line-height:1.45;word-break:break-word}
.soc-novo{display:flex;gap:8px;align-items:flex-end;margin-top:10px}.soc-novo textarea{flex:1;border:1px solid var(--border);border-radius:12px;background:var(--surface-2);color:var(--text);font:inherit;padding:10px;resize:none}.soc-novo .btn{width:auto}
.soc-escolha{max-height:40vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin:8px 0}
.soc-op{display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--border);border-radius:12px;cursor:pointer}.soc-op span{display:flex;flex-direction:column}.soc-op small{color:var(--text-dim);font-size:12px}
.soc-op:has(input:checked){border-color:var(--primary)}
.soc-rota{margin:10px 0 0;padding:10px;border-radius:12px;background:var(--surface-2)}
.soc-rota svg{display:block;width:100%;height:150px}
.soc-rota polyline{fill:none;stroke:var(--primary);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
.soc-rota figcaption{font-size:12px;color:var(--text-mute);margin-top:4px;text-align:center}
.soc-rota-op{margin:8px 0 2px;padding:10px 12px;border:1px solid var(--border);border-radius:12px}
.soc-rota-op select{margin-top:6px;width:100%;padding:8px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2);color:var(--text);font:inherit}
.soc-modal input[type=checkbox],.soc-modal input[type=radio],#cfg-vista input[type=checkbox]{accent-color:var(--primary)}`;
document.head.appendChild(s); })();
Object.assign(window, { socUiMais, socUiRotaOp, socRotaForma, socTrackDe, socLimpaSeguindo, socUsuarioValido, MTC, socUid, socCarregar, socCriarPerfil, socDefinirPrivado, socBuscar, socVerPerfil, socSeguir, socDeixarDeSeguir, socAceitar, socRemoverSeguidor,
  socBloquear, socDesbloquear, socListas, socResumoAtividade, socCompartilhar, socFeed, socCurtir, socComentarios, socComentar, socApagarComentario, socApagarPost, socApagarTudo,
  socAbrir, socRender, socAbrirPerfil, socEditarPerfil, socUiSalvarPerfil, socUiBuscar, socUiSeguir, socUiDeixar, socUiAceitar, socUiRemover, socUiBloquear, socUiCurtir, socUiApagarPost,
  socUiComentarios, socUiComentar, socUiApagarCom, socUiEscolherAtividade, socUiPublicar, socUiBloqueados, socUiSairDaComunidade, socUiPrivado, socNormUsuario, socAtualizarNivel });
