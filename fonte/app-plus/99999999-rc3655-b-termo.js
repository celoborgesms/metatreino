// =====================================================================
// RC 36.55 — TERMO DE CIÊNCIA (aceite eletrônico)
// Fica em aceites/{uid}_{versão}_{momento}: conta, e-mail, versão, texto aceito e horário do SERVIDOR. Pelas regras, ninguém altera
// um registro; mudar a autorização cria outro. Enquanto a nuvem não confirma, fica pendente no aparelho e é enviado de novo.
// A autorização para guardar o resultado das perguntas de saúde é separada e opcional.
// Mudou o texto? Suba V: todos veem o termo de novo, e os aceites antigos continuam guardados com o texto antigo.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const V = 1, $i = id => document.getElementById(id);
  const ITENS = [
    'O MetaTreino é uma ferramenta de apoio. Os treinos são montados por regras do app e ainda não foram revisados por um profissional de educação física.',
    'O app não substitui médico nem profissional de educação física, não vê a minha execução e não avalia a minha saúde.',
    'Vou informar meus dados com sinceridade e procurar um médico antes de começar se eu tiver doença, lesão ou dor, ou se estiver grávida.',
    'Vou parar e procurar atendimento se sentir dor forte, dor no peito, tontura ou falta de ar fora do normal.',
    'Tenho 18 anos ou mais, ou um responsável leu este termo comigo e concorda.',
    'O MetaTreino guarda este aceite com meu e-mail, a data e a hora. Ele pode ser mantido depois que eu excluir a conta, para comprovar que fui avisado.',
    'Este termo não retira nenhum direito que a lei me garante.'
  ];
  const SAUDE = 'Autorizo o MetaTreino a guardar o resultado das perguntas de saúde, só para ajustar meu treino. Posso retirar essa autorização quando quiser.';
  const TEXTO = 'TERMO DE CIÊNCIA - METATREINO (versão ' + V + ')\n' + ITENS.map((t, i) => (i + 1) + '. ' + t).join('\n') + '\n\nAutorização separada e opcional: ' + SAUDE;
  const dado = () => { try{ return (state.ui && state.ui.mtTermo) || null; }catch(e){ return null; } };
  const aceito = () => { const d = dado(); return !!d && d.v >= V; };
  window.mtTermoAceito = aceito;
  window.mtTermoSaude = () => { const d = dado(); return d ? d.saude === true : null; };   // null = ainda não respondeu ao termo
  const dh = t => new Date(t).toLocaleString('pt-BR', { dateStyle:'short', timeStyle:'short' });

  // ---------- formulário ----------
  const lista = () => `<ol class="tc-itens">${ITENS.map(t => `<li>${t}</li>`).join('')}</ol>`;
  const html = () => `${lista()}<div class="sd-lista"><label class="sd-op"><input type="checkbox" value="ciente"><span><b>Li e estou ciente.</b></span></label>
    <label class="sd-op"><input type="checkbox" value="saude"><span>${SAUDE} <small>(opcional)</small></span></label></div>
    <p class="sd-priv">Sem a segunda autorização, você usa o app normalmente. Ele só volta a fazer as perguntas de saúde quando for montar outro plano.</p>`;
  const marcou = (r, v) => { const e = r && r.querySelector(`input[value="${v}"]`); return !!(e && e.checked); };
  const cad = $i('q-termo'); if(cad){ cad.classList.add('sd-form'); cad.innerHTML = html(); }
  window.mtTermoErroCadastro = () => aceito() || marcou(cad, 'ciente') ? '' : 'Para continuar, leia o termo e marque "Li e estou ciente"';
  window.mtTermoGuardaCadastro = () => { if(cad && marcou(cad, 'ciente')) grava('aceite', marcou(cad, 'saude')); };

  // RC 36.61: o aviso "leia e marque" continuava na tela depois de a pessoa marcar
  document.addEventListener('change', e => { const t = e.target; if(!t || !t.checked || t.value !== 'ciente' || !t.closest('#q-termo,#tc-jan')) return;
    document.querySelectorAll('#modal-inner .sd-erro,.wz-err,.wz-erro,#wz-err,#wz-erro').forEach(x => { if(/estou ciente/i.test(x.textContent)){ x.textContent = ''; x.classList.remove('on'); } }); });

  // ---------- gravação ----------
  function grava(tipo, saude){
    state.ui = state.ui || {}; state.ui.mtTermo = { v:V, em: Date.now(), saude: !!saude, tipo, nuvem:false };
    if(!saude) delete state.ui.mtSaude;
    try{ saveData(); }catch(e){} envia();
  }
  let indo = false, tentou = 0;
  async function envia(){
    const d = dado(); if(!d || d.nuvem || indo || typeof db === 'undefined' || typeof fbUser === 'undefined' || !fbUser || !fbUser.email || navigator.onLine === false) return;
    indo = true; tentou = Date.now();
    try{
      const ref = db.collection('aceites').doc(fbUser.uid + '_' + d.v + '_' + d.em);
      try{ await ref.set({ uid: fbUser.uid, email: String(fbUser.email).toLowerCase(), termo: d.v, texto: TEXTO, tipo: d.tipo, saude: d.saude, em: firebase.firestore.FieldValue.serverTimestamp(), app: typeof APP_VERSION === 'string' ? APP_VERSION : '' }); }
      catch(e){ const x = await ref.get(); if(!x.exists) throw e; }   // já tinha chegado e só a resposta se perdeu
      const n = dado(); if(n && n.em === d.em){ n.nuvem = true; try{ saveData(); }catch(e){} }
    }catch(e){ console.log('termo: fica pendente —', (e && e.code) || e); }
    indo = false; const n = dado(); if(n && n.em !== d.em) envia();
  }
  window.mtTermoEnvia = envia;
  addEventListener('online', () => setTimeout(envia, 1500));
  if(typeof mtGancho === 'function') try{ mtGancho('renderHome', { depois(){ if(Date.now() - tentou > 60000) setTimeout(envia, 1200); } }); }catch(e){}

  // ---------- janela: aceitar ou consultar ----------
  window.mtTermoAbrir = function(){
    const d = dado(), ok = aceito();
    $i('modal-inner').innerHTML = `<h3>Termo de ciência</h3>${ok ? `<div class="tc-ok"><b>Aceito em ${dh(d.tipo === 'aceite' ? d.em : (d.aceiteEm || d.em))}</b><span>${d.nuvem ? 'Guardado na sua conta.' : 'Guardado neste aparelho. Vai para a sua conta quando houver conexão.'}</span></div>${lista()}
        <label class="sd-op"><input type="checkbox" id="tc-saude" ${d.saude ? 'checked' : ''} onchange="mtTermoMudaSaude(this.checked)"><span>${SAUDE}</span></label>
        <button type="button" class="btn btn-ghost btn-block" style="margin-top:14px" onclick="mtTermoPdf()">Baixar em PDF</button><button type="button" class="btn btn-primary btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button>`
      : `<div class="sd-form" id="tc-jan">${html()}</div><div class="sd-erro" role="alert"></div><button type="button" class="btn btn-primary btn-block" onclick="mtTermoConfirma()">Confirmar</button>`}`;
    $i('modal-back').classList.add('on');
  };
  window.mtTermoConfirma = function(){
    const r = $i('tc-jan'); if(!r) return; if(!marcou(r, 'ciente')){ document.querySelector('#modal-inner .sd-erro').textContent = 'Leia o termo e marque "Li e estou ciente"'; return; }
    const s = marcou(r, 'saude'); grava('aceite', s); try{ renderHome(); }catch(e){}
    if(s && !(state.ui && state.ui.mtSaude)) mtSaudeAbrir(); else { closeModal(); try{ toast('Termo aceito. Você pode ver e baixar em Configurações › Ajuda e sobre.'); }catch(e){} }
  };
  window.mtTermoMudaSaude = function(v){
    const d = dado(); if(!d) return; const ac = d.tipo === 'aceite' ? d.em : d.aceiteEm; grava(v ? 'autorizou' : 'retirou', v); state.ui.mtTermo.aceiteEm = ac; try{ saveData(); }catch(e){}
    try{ toast(v ? 'Autorização registrada.' : 'Autorização retirada. O resultado guardado foi apagado.'); renderHome(); }catch(e){}
  };

  // ---------- PDF (do aluno e do painel) ----------
  const TIPO = { aceite:'Termo aceito', autorizou:'Autorizou guardar o resultado de saúde', retirou:'Retirou a autorização de saúde' };
  async function pdf(R, quem){
    try{ toast('Montando o PDF...'); }catch(e){}
    try{
      const [J, arte] = await Promise.all([_carregaJsPDF(), pdfPrepArte('treino')]);
      const S = pdfDoc(J, arte, { titulo:'Termo de ciência', sub: quem, sub2: 'MetaTreino' });
      R.forEach(x => { S.secao(TIPO[x.tipo] || x.tipo, dh(x.em), arte.C.p);
        S.nota('E-mail da conta: ' + x.email + '\nVersão do termo: ' + x.termo + (x.app ? ' · app ' + x.app : '') + '\nHorário: ' + (x.servidor ? 'do servidor' : 'do aparelho, ainda não confirmado na nuvem') + '\nAutorização para guardar o resultado de saúde: ' + (x.saude ? 'sim' : 'não') + (x.id ? '\nRegistro: ' + x.id : ''), { t:9 });
        String(x.texto || '').split('\n').forEach(l => { if(l.trim()) S.nota(l, { t:9.5, cor: arte.C.ink }); }); });
      const r = S.fim('metatreino-termo-de-ciencia.pdf', quem); _pdfMostrarB40(r.doc.output('blob'), r.nome, 'Termo');
    }catch(e){ console.log('termo pdf:', e); try{ toast('Não foi possível gerar o PDF.'); }catch(x){} }
  }
  const linhas = q => { const L = []; q.forEach(s => { const x = s.data(); L.push(Object.assign({}, x, { id: s.id, em: x.em && x.em.toMillis ? x.em.toMillis() : +x.em || 0, servidor:true })); }); return L.sort((a, b) => b.em - a.em); };
  const busca = async email => linhas(await db.collection('aceites').where('email', '==', String(email).toLowerCase()).get());
  window.mtTermoPdf = async function(){
    let L = []; try{ L = await busca(fbUser.email); }catch(e){}
    const d = dado(); if(d && !d.nuvem) L.unshift({ tipo: d.tipo, em: d.em, email: String((fbUser && fbUser.email) || ''), termo: d.v, saude: d.saude, texto: TEXTO });
    if(!L.length){ try{ toast('Sem conexão para buscar o termo. Tente de novo com internet.'); }catch(e){} return; }
    return pdf(L, _pdfAluno());
  };
  let adm = [];
  window.mtTermoAdm = async function(email){
    $i('modal-inner').innerHTML = '<h3>Termo de ciência</h3><p class="sd-intro">Buscando…</p>'; $i('modal-back').classList.add('on');
    let h = ''; const e0 = typeof mtEsc === 'function' ? mtEsc(email) : '';
    try{ adm = await busca(email);
      h = adm.length ? adm.map(x => `<div class="tc-ok"><b>${TIPO[x.tipo] || ''}</b><span>${dh(x.em)} · versão ${+x.termo || ''} · dados de saúde: ${x.saude ? 'autorizou' : 'não autorizou'}</span></div>`).join('') + `<button type="button" class="btn btn-primary btn-block" style="margin-top:12px" onclick="mtTermoAdmPdf()">Baixar em PDF</button>` : '<p class="sd-intro">Esta pessoa ainda não aceitou o termo.</p>';
    }catch(e){ adm = []; h = `<p class="sd-intro">${e && e.code === 'permission-denied' ? 'As regras novas do Firebase ainda não foram publicadas.' : 'Não foi possível buscar agora. Tente de novo.'}</p>`; }
    $i('modal-inner').innerHTML = `<h3>Termo de ciência</h3><p class="sd-intro">${e0}</p>${h}`;
  };
  window.mtTermoAdmPdf = () => { if(adm.length) pdf(adm, adm[0].email); };
  if(typeof mtGancho === 'function') try{ mtGancho('openStudent', { depois(email){ try{ const b = $i('stud-content'); if(!b || !mtPrincipal() || $i('adm-termo')) return;
    const x = document.createElement('button'); x.type = 'button'; x.id = 'adm-termo'; x.className = 'btn btn-ghost btn-block'; x.style.marginTop = '10px'; x.textContent = 'Termo de ciência'; x.onclick = () => mtTermoAdm(email); b.appendChild(x); }catch(e){} } }); }catch(e){}

  // ---------- Configurações › Ajuda e sobre ----------
  function linha(){ const S = $i('cfg-s-ajuda'); if(!S || $i('cfg-termo-row')) return; (S.querySelector('.cfg-lista') || S).insertAdjacentHTML('beforeend', '<div class="list-row" id="cfg-termo-row" onclick="mtTermoAbrir()"><span>📄</span> <span>Termo de ciência</span><span class="cfg-val">›</span></div>'); }
  if(typeof mtGancho === 'function') ['cfgIr', 'renderProfile'].forEach(f => { try{ mtGancho(f, { depois(){ try{ linha(); }catch(e){} } }); }catch(e){} });

  const st = document.createElement('style'); st.id = 'rc3655b'; st.textContent = `.tc-itens{margin:0 0 14px;padding-left:22px}.tc-itens li{margin:7px 0;font-size:14.5px;line-height:1.5;color:var(--text)}
.tc-ok{padding:12px 14px;margin:0 0 12px;border:1px solid var(--border);border-radius:14px;background:var(--surface);font-size:14px;line-height:1.45}.tc-ok b,.tc-ok span{display:block}.tc-ok span{color:var(--text-dim)}.sd-op small{color:var(--text-dim)}`;
  document.head.appendChild(st);
})();
