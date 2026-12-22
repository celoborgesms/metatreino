// =====================================================================
// RC 36.12 — MEMÓRIA DO META ASSISTENTE e TREINO EM DUPLA COM IA
//
// MEMÓRIA (state.iaMemoria): o que o ALUNO confirmou sobre si — objetivo, preferência, restrição,
// disponibilidade. Entra por dois caminhos: o aluno escreve, ou a IA propõe ("lembrar") e o aluno
// toca em Guardar. Resposta da IA nunca vira memória sozinha. Fica na conta (sincroniza como o resto
// do app), vai junto para a IA em cada pergunta e pode ser corrigida ou apagada a qualquer hora em
// Configurações › Inteligência Artificial › Memória. As sugestões aplicadas (state.iaHistorico) e
// recusadas (state.iaRecusadas) aparecem na mesma tela.
//
// DUPLA COM IA: usa o treino em dupla que já existe (grupo familias/{código}, cada pessoa só escreve
// o PRÓPRIO perfil — regra atual do Firebase, sem mudança). Novidades:
//  • "Permitir que a IA use meu resumo de treino na dupla" (desligado por padrão, cada um decide o seu):
//    publica em perfis.<uid>.tr.ia só objetivo, nível, dias e grupos de cada treino, dias de corrida,
//    metas e frequência das últimas 4 semanas. Nunca: cargas, histórico detalhado, sono, peso, e-mail, chave.
//  • A IA de cada um só vê o resumo do parceiro se o PARCEIRO ligou essa opção.
//  • Plano da dupla: ao confirmar, muda só o MEU plano. A parte do parceiro vai como sugestão
//    (perfis.<uid>.tr.sug); o parceiro vê em "Para você", confere o antes/depois e aplica ou recusa no
//    aparelho dele (com Desfazer). A resposta volta em perfis.<uid>.tr.resp.
//  • Desligar a opção apaga o resumo e a sugestão publicados na próxima sincronização (uma escrita).
//  • Cada um usa a própria chave de IA; nada de chave passa pelo grupo.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])));
  const CAT = { objetivo:'Objetivo', preferencia:'Preferência', restricao:'Restrição', disponibilidade:'Disponibilidade' };
  const salvar = () => { try{ if(typeof saveData === 'function') saveData(); }catch(e){} };
  const data = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };

  // ---------------- memória ----------------
  function lista(){ if(!Array.isArray(state.iaMemoria)) state.iaMemoria = []; return state.iaMemoria; }
  window.mt3612MemoriaParaIA = () => lista().slice(-30).map(m => ({ categoria: CAT[m.categoria] || m.categoria, texto: m.texto, desde: new Date(m.em).toISOString().slice(0, 10) }));
  function guardar(categoria, texto, origem){
    texto = String(texto || '').trim().slice(0, 200); if(!texto || !CAT[categoria]) return null;
    const L = lista(); if(L.some(m => m.texto.toLowerCase() === texto.toLowerCase())) return L.find(m => m.texto.toLowerCase() === texto.toLowerCase()).id;
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    L.push({ id, categoria, texto, origem: origem || 'aluno', em: Date.now() });
    if(L.length > 40) L.splice(0, L.length - 40);
    salvar(); return id;
  }
  window.mt3612MemoriaPropHtml = function(p, i, j){
    const cab = `<b>Guardar na memória? ${esc(CAT[p.categoria] || '')}</b><small>"${esc(p.texto)}"</small>`;
    if(p.guardada) return `<div class="mt367-prop ok">${cab}<small class="mt367-prop-n">Guardado na memória do Meta Assistente.</small><div class="mt367-prop-b"><button type="button" class="btn btn-ghost" onclick="mt3612MemoriaAbrir(true)">Ver memória</button></div></div>`;
    if(p.recusada) return `<div class="mt367-prop">${cab}<small class="mt367-prop-n">Não guardado.</small></div>`;
    return `<div class="mt367-prop">${cab}${p.motivo ? `<small>Por quê: ${esc(p.motivo)}</small>` : ''}<small class="mt367-prop-n">Só guarda se você tocar em Guardar. Dá para corrigir ou apagar depois.</small>
      <div class="mt367-prop-b"><button type="button" class="btn btn-ghost" onclick="mt3612MemoriaProp(${i},${j},true)">Guardar</button><button type="button" class="btn btn-ghost" onclick="mt3612MemoriaProp(${i},${j},false)">Não guardar</button></div></div>`;
  };
  window.mt3612MemoriaProp = function(i, j, ok){
    if(typeof window.mt367MudaProposta !== 'function') return;
    window.mt367MudaProposta(i, j, p => { if(ok){ const id = guardar(p.categoria, p.texto, 'conversa'); if(id) p.guardada = id; } else p.recusada = true; });
  };
  function telaMemoria(daConversa){
    const L = lista();
    const grupos = Object.keys(CAT).map(c => { const it = L.filter(m => m.categoria === c); return it.length ? `<div class="mt3612-sec">${CAT[c]}</div>` + it.map(m => `<div class="mt3612-it"><span>${esc(m.texto)}<small>${m.origem === 'conversa' ? 'guardado de uma conversa' : 'você escreveu'} · ${data(m.em)}</small></span>
      <button type="button" class="mt367-link" onclick="mt3612MemoriaEditar('${m.id}')">Corrigir</button><button type="button" class="mt367-link perigo" onclick="mt3612MemoriaApagar('${m.id}')">Apagar</button></div>`).join('') : ''; }).join('');
    const H = (state.iaHistorico || []).slice(-10).reverse(), Rc = (state.iaRecusadas || []).slice(-10).reverse();
    return `<div class="mt3612-mem"><h3>Memória do Meta Assistente</h3>
      <p class="mt3612-sub">O que você confirmou sobre você. Vai junto para a sua IA em cada pergunta. A IA não guarda nada aqui sem você tocar em Guardar.</p>
      ${grupos || '<p class="mt3612-vazio">Nada guardado ainda.</p>'}
      <div class="mt3612-add"><select id="mt3612-cat" aria-label="Tipo">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <input id="mt3612-txt" maxlength="200" placeholder="Ex.: prefere treinar de manhã" aria-label="O que guardar"><button type="button" class="btn btn-primary" onclick="mt3612MemoriaAdd()">Adicionar</button></div>
      <div class="mt3612-sec">Sugestões da IA aplicadas</div>${H.length ? H.map(h => `<div class="mt3612-it"><span>${esc(h.resumo || h.tipo)}<small>${data(h.em)}${h.desfeitaEm ? ' · desfeita em ' + data(h.desfeitaEm) : ''}</small></span></div>`).join('') : '<p class="mt3612-vazio">Nenhuma.</p>'}
      <div class="mt3612-sec">Sugestões recusadas</div>${Rc.length ? Rc.map(h => `<div class="mt3612-it"><span>${esc(h.resumo || h.tipo)}<small>${data(h.em)}</small></span></div>`).join('') : '<p class="mt3612-vazio">Nenhuma.</p>'}
      ${H.length || Rc.length ? '<button type="button" class="mt367-link perigo" onclick="mt3612MemoriaLimparHist()">Apagar o histórico de sugestões</button>' : ''}
      ${daConversa ? `<button type="button" class="btn btn-primary btn-block" style="margin-top:12px" onclick="mt36Central('ia')">Voltar à conversa</button>` : ''}
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
  }
  let daConversa = false;
  function redesenhar(){ const mi = $id('modal-inner'); if(mi && mi.dataset.tela === 'mt3612-memoria'){ mi.innerHTML = telaMemoria(daConversa); } try{ if(window.mt367IaRecarregar) window.mt367IaRecarregar(); }catch(e){} }
  window.mt3612MemoriaAbrir = function(conversa){
    daConversa = !!conversa;
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    mi.innerHTML = telaMemoria(daConversa); mi.dataset.tela = 'mt3612-memoria'; mb.classList.add('on');
  };
  window.mt3612MemoriaAdd = function(){ const c = $id('mt3612-cat'), t = $id('mt3612-txt'); if(!c || !t || !t.value.trim()) return; guardar(c.value, t.value, 'aluno'); redesenhar(); };
  window.mt3612MemoriaEditar = async function(id){ const m = lista().find(x => x.id === id); if(!m) return; const v = await mtPerguntar({ titulo:'Corrigir o que eu guardei', valor:m.texto, sim:'Salvar' }); if(v == null) return; if(!v.trim()) return window.mt3612MemoriaApagar(id); m.texto = v.trim().slice(0, 200); m.em = Date.now(); salvar(); redesenhar(); };
  window.mt3612MemoriaApagar = function(id){ state.iaMemoria = lista().filter(x => x.id !== id); salvar(); redesenhar(); };
  window.mt3612MemoriaLimparHist = async function(){ if(!await mtPerguntar({ titulo:'Apagar o histórico de sugestões?', texto:'Saem as aplicadas e as recusadas. As mudanças no plano continuam como estão.', sim:'Apagar', perigo:true })) return; state.iaHistorico = []; state.iaRecusadas = []; salvar(); redesenhar(); };

  // ---------------- dupla ----------------
  const chama = (n, a) => { try{ return typeof window[n] === 'function' ? window[n].apply(null, a || []) : (typeof eval(n) === 'function' ? eval(n).apply(null, a || []) : null); }catch(e){ return null; } };
  const cfg = () => chama('_duplaCfg') || null;
  const parceiro = () => chama('_duplaParceiro');
  const eu = () => chama('_famUid');
  const noGrupo = () => !!chama('famAtiva');
  const publicar = () => { try{ chama('_duplaPublicaJa'); }catch(e){} };
  const NOMES_D = ['', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const diasTxt = csv => String(csv || '').split(',').map(Number).filter(d => d >= 1 && d <= 7).map(d => NOMES_D[d]).join(', ');
  const nomeW = w => String(w.nomeBase || w.name || '').replace(/^Treino\s+[A-Z]\s*[—-]\s*/, '').split(' — ')[0].trim();
  // o MEU resumo (só se eu liguei a opção)
  function meuResumo(){
    const L = state.modules.lift || {}, R = state.modules.run || {}, p = (state.user && state.user.profile) || {};
    const I = window.mtIntel && window.mtIntel();
    const o = { v:1, em: Date.now(), objetivo: p.goal || '', nivel: p.level || '' };
    if(L.plan) o.musculacao = { treinos: (L.plan.workouts || []).length, dias: (L.plan.workouts || []).map(w => w.dayIdx).join(','),
      grupos: (L.plan.workouts || []).map(w => w.k + ':' + (nomeW(w) || [...new Set((w.exercises || []).map(e => e.part).filter(Boolean))].join('+'))).join('|'),
      ficha: L.plan.ficha ? 'montada' : 'automática' };
    if(R.plan) o.corrida = { treinos: (R.plan.workouts || []).length, dias: (R.plan.workouts || []).map(w => w.dayIdx).join(','), objetivo: (R.setup || {}).goal || '' };
    const M = state.metasCardio || {}; const metas = {}; ['caminhada', 'ciclismo', 'corrida'].forEach(m => { if(M[m]) metas[m] = (M[m].min ? M[m].min + ' min' : '') + (M[m].vezes ? ' ' + M[m].vezes + 'x' : '') + ' por semana'; });
    if(Object.keys(metas).length) o.metas = metas;
    if(I){ o.frequencia4semanas = { musculacao: I.musculacao.temDados ? I.musculacao.ultimas4Semanas.diasPorSemana : 0 };
      ['corrida', 'caminhada', 'ciclismo'].forEach(m => { o.frequencia4semanas[m] = I[m].temDados ? I[m].ultimas4Semanas.diasPorSemana : 0; }); }
    return o;
  }
  // publica junto com o que a dupla já publica (mesma escrita, mesmo documento do grupo)
  try{
    if(typeof mtDuplaPublica === 'function' && !mtDuplaPublica.__mt3612){
      const orig = mtDuplaPublica;
      const novo = function(){
        const tr = orig.apply(this, arguments);
        try{
          const c = cfg();
          if(tr && c && c.ia){ tr.ia = meuResumo(); if(c.sug && Date.now() - c.sug.em < 21 * 864e5) tr.sug = c.sug; }
          if(tr && state.duplaResp && state.duplaResp.em) tr.resp = state.duplaResp;
        }catch(e){}
        return tr;
      };
      novo.__mt3612 = true;
      mtDuplaPublica = novo; window.mtDuplaPublica = novo;
    }
  }catch(e){}
  window.mt3612DuplaParaIA = function(){
    const c = cfg(); if(!c || !c.on || !noGrupo()) return null;
    const P = parceiro(); if(!P) return null;
    if(!(P.tr && P.tr.on && P.tr.ia)) return { parceiro: 'não autorizou mostrar o resumo de treino para a IA (ou ainda não sincronizou)' };
    const x = P.tr.ia;
    const out = { parceiro: { objetivo: x.objetivo || '', nivel: x.nivel || '' } };
    if(x.musculacao) out.parceiro.musculacao = { treinosPorSemana: x.musculacao.treinos, dias: diasTxt(x.musculacao.dias), treinos: String(x.musculacao.grupos || '').split('|').filter(Boolean), ficha: x.musculacao.ficha };
    if(x.corrida) out.parceiro.corrida = { treinosPorSemana: x.corrida.treinos, dias: diasTxt(x.corrida.dias), objetivo: x.corrida.objetivo };
    if(x.metas) out.parceiro.metas = x.metas;
    if(x.frequencia4semanas) out.parceiro.frequenciaReal4semanas = x.frequencia4semanas;
    out.resumoAtualizadoEm = new Date(x.em || Date.now()).toISOString().slice(0, 10);
    out.euAutorizeiMostrarOMeu = !!c.ia;
    return out;
  };
  window.mt3612DuplaPodeEnviar = () => { const c = cfg(); const P = parceiro(); return !!(c && c.on && c.ia && noGrupo() && P && P.uid); };
  const DIAS = { segunda:1, seg:1, terca:2, ter:2, quarta:3, qua:3, quinta:4, qui:4, sexta:5, sex:5, sabado:6, sab:6, domingo:7, dom:7 };
  const diaN = t => DIAS[String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-feira/, '').trim().split(/[\s,]/)[0]] || 0;
  window.mt3612DuplaEnviar = function(p){
    if(!window.mt3612DuplaPodeEnviar()) return { ok:false, porque:'Para enviar, ligue o treino em dupla e "Permitir que a IA use meu resumo de treino na dupla".' };
    const P = parceiro(), c = cfg(), par = p.parceiro || {};
    const sug = { para: P.uid, de: eu(), em: Date.now(), modo: p.modo === 'mesmo_treino' ? 'mesmo_treino' : 'individual', motivo: String(p.motivo || '').slice(0, 160), dias:{}, minutos:{} };
    ['musculacao', 'corrida', 'caminhada', 'ciclismo'].forEach(m => { if(par[m] && par[m].sessoes && par[m].sessoes.length) par[m] = Object.assign({}, par[m], { dias: par[m].sessoes.map(x => x.dia), minutos: par[m].sessoes.reduce((s, x) => s + (+x.minutos || 0), 0) || undefined });
      if(par[m] && par[m].dias){ sug.dias[m] = par[m].dias.map(diaN).filter(Boolean).join(','); } if(par[m] && par[m].minutos) sug.minutos[m] = Math.round(+par[m].minutos); });
    if(Array.isArray(p.juntos)) sug.juntos = p.juntos.map(diaN).filter(Boolean).join(',');
    if(sug.modo === 'mesmo_treino' && p.ficha && Array.isArray(p.ficha.dias))
      sug.ficha = { nome: String(p.ficha.nome || 'Ficha da dupla').slice(0, 40), dias: p.ficha.dias.slice(0, 6).map(d => ({ dia: d.dia || '', nome: String(d.nome || '').slice(0, 40), ex: (d.exercicios || []).slice(0, 12).map(x => [x.nome, x.series || '', x.repeticoes || ''].join('|')).join(';') })) };
    if(!Object.keys(sug.dias).length && !sug.ficha) return { ok:false, porque:'A sugestão não tem nada para a sua dupla.' };
    c.sug = sug; salvar(); publicar();
    return { ok:true };
  };
  // ---- lado de quem RECEBE: cartão em "Para você", conferir e aplicar/recusar no próprio plano ----
  function sugRecebida(){
    const c = cfg(); if(!c || !c.on || !noGrupo()) return null;
    const P = parceiro(); const s = P && P.tr && P.tr.sug;
    if(!s || s.para !== eu() || Date.now() - s.em > 21 * 864e5) return null;
    if(state.duplaResp && state.duplaResp.em === s.em) return null;
    return { s, nome: P.nome || 'Sua dupla' };
  }
  const NOME_DIA = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  function propostaDe(s){
    const parte = {};
    Object.entries(s.dias || {}).forEach(([m, csv]) => { const ds = String(csv).split(',').map(Number).filter(d => d >= 1 && d <= 7).map(d => NOME_DIA[d]); if(ds.length) parte[m] = { dias: ds }; });
    Object.entries(s.minutos || {}).forEach(([m, v]) => { parte[m] = Object.assign(parte[m] || {}, { minutos: v }); });
    const p = { tipo:'plano_dupla', modo: s.modo, eu: parte, motivo: s.motivo };
    if(s.ficha) p.ficha = { nome: s.ficha.nome, dias: (s.ficha.dias || []).map(d => ({ dia: d.dia, nome: d.nome, exercicios: String(d.ex || '').split(';').filter(Boolean).map(x => { const [nome, series, repeticoes] = x.split('|'); return { nome, series: +series || undefined, repeticoes: repeticoes || undefined }; }) })) };
    return p;
  }
  window.mt3612SugAbrir = function(){
    const r = sugRecebida(); if(!r) return;
    const p = propostaDe(r.s), an = window.mt369Analisar ? window.mt369Analisar(p) : { ok:false, porque:'' };
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    mi.innerHTML = `<div class="mt3612-mem"><h3>Sugestão da sua dupla</h3>
      <p class="mt3612-sub">${esc(r.nome)} organizou os treinos de vocês com a IA. Nada muda no seu plano sem você confirmar, e dá para desfazer.</p>
      ${r.s.motivo ? `<p class="mt3612-sub">Por quê: ${esc(r.s.motivo)}</p>` : ''}${r.s.juntos ? `<p class="mt3612-sub">Juntos: ${esc(diasTxt(r.s.juntos))}</p>` : ''}
      ${an.ok ? `<div class="mt367-prop-ad"><span><small>Antes</small>${esc(an.antes)}</span><span><small>Depois</small>${esc(an.depois)}</span></div>
        ${an.detalhes && an.detalhes.length ? `<ul class="mt367-prop-lista">${an.detalhes.map(d => `<li><b>${esc(d.t)}</b>${d.v ? ': ' + esc(d.v) : ''}</li>`).join('')}</ul>` : ''}
        ${an.nota ? `<small class="mt367-prop-n">${esc(an.nota)}</small>` : ''}
        <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" onclick="mt3612SugResponder(true)">Confirmar no meu plano</button>`
        : `<p class="mt3612-vazio">Não dá para aplicar no seu plano: ${esc(an.porque || '')}</p>`}
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt3612SugResponder(false)">Recusar</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Decidir depois</button></div>`;
    mi.dataset.tela = 'mt3612-sug'; mb.classList.add('on');
  };
  window.mt3612SugResponder = function(aceita){
    const r = sugRecebida(); if(!r) return;
    let aplicadoId = null;
    if(aceita){ const res = window.mt369Aplicar(propostaDe(r.s)); if(!res.ok){ try{ toast(res.porque, 4000); }catch(e){} return; } aplicadoId = res.id; }
    state.duplaResp = { em: r.s.em, aceita: !!aceita, quando: Date.now() };
    if(aplicadoId) state.duplaUltimaAplicada = aplicadoId;
    salvar(); publicar();
    try{ closeModal(); if(aceita && window.mt3622Mostra) window.mt3622Mostra(propostaDe(r.s)); toast(aceita ? 'Aplicado no seu plano. Dá para desfazer em Configurações › Inteligência Artificial › Memória ou pela própria sugestão.' : 'Sugestão recusada. Sua dupla vai ver a resposta.', 3600); }catch(e){}
  };
  window.mt3612SugDesfazer = function(){ const id = state.duplaUltimaAplicada; if(!id) return; const r = window.mt369Desfazer(id); try{ toast(r.ok ? 'Mudança desfeita.' : r.porque, 3200); }catch(e){} if(r.ok){ delete state.duplaUltimaAplicada; salvar(); try{ window.mt367IaRecarregar && window.mt367IaRecarregar(); }catch(e){} } };
  // cartão em "Para você" (uma vez por sugestão; some ao responder)
  if(typeof window.mt36ParaVoceHtml === 'function' && !window.mt36ParaVoceHtml.__mt3612){
    const orig = window.mt36ParaVoceHtml;
    window.mt36ParaVoceHtml = function(){
      let h = orig.apply(this, arguments);
      try{ const r = sugRecebida(); if(r) h = h.replace('<div class="mt36-assist">', `<div class="mt36-assist"><button type="button" class="mt311-sem-atalho" onclick="mt3612SugAbrir()"><b>${esc(r.nome)} sugeriu uma organização para vocês</b><span>Confira o antes e depois e decida se aplica no seu plano.</span></button>`); }catch(e){}
      return h;
    };
    window.mt36ParaVoceHtml.__mt3612 = true;
  }
  // ---- seções na tela de IA: memória e dupla ----
  window.mt3612SecoesIA = function(){
    const n = lista().length;
    let html = `<div class="mt367-bloco"><div class="mt367-tit">Memória do Meta Assistente</div>
      <p class="mt367-nota">${n ? n + ' informação(ões) que você confirmou (objetivos, preferências, restrições, disponibilidade). Vão junto em cada pergunta.' : 'Vazia. Guarde aqui o que a IA deve sempre considerar (ex.: "joelho incomoda em agachamento profundo").'}</p>
      <button type="button" class="btn btn-ghost btn-block" onclick="mt3612MemoriaAbrir()">Ver, corrigir ou apagar</button></div>`;
    const c = cfg();
    if(c && c.on && noGrupo()){
      const P = parceiro(); const autorizou = !!(P && P.tr && P.tr.ia);
      const s = c.sug; const resp = P && P.tr && P.tr.resp && s && P.tr.resp.em === s.em ? P.tr.resp : null;
      html += `<div class="mt367-bloco"><div class="mt367-tit">Treino em dupla e IA</div>
        <label class="mt367-perm"><span><b>Permitir que a IA use meu resumo de treino na dupla</b><small>Vai para o grupo só: objetivo, nível, dias e grupos de cada treino, dias de corrida, metas e frequência das últimas 4 semanas. Nunca cargas, histórico detalhado, sono, peso, e-mail ou chave.</small></span>
        <input type="checkbox" class="mt367-sw" ${c.ia ? 'checked' : ''} onchange="mt3612DuplaIA(this.checked)" aria-label="Permitir que a IA use meu resumo de treino na dupla"></label>
        <p class="mt367-nota">${P ? esc(P.nome || 'Sua dupla') + (autorizou ? ' também permitiu: a IA pode organizar vocês dois.' : ' ainda não permitiu: a IA só vê o seu lado.') : 'Ninguém do grupo ligou o treino em dupla ainda.'}</p>
        ${s ? `<p class="mt367-nota">Última sugestão enviada em ${data(s.em)}: ${resp ? (resp.aceita ? 'aceita' : 'recusada') : 'aguardando resposta'}.</p>` : ''}
        ${state.duplaUltimaAplicada ? '<button type="button" class="btn btn-ghost btn-block" onclick="mt3612SugDesfazer()">Desfazer a sugestão da dupla que apliquei</button>' : ''}</div>`;
    }
    return html;
  };
  window.mt3612DuplaIA = async function(on){
    const c = cfg(); if(!c) return;
    if(on && !await mtPerguntar({ titulo:'Mostrar seu resumo para a dupla?', texto:'O resumo de treino (objetivo, nível, dias, grupos de cada treino, frequência) vai ficar visível para a sua dupla e para a IA dela. Cargas, histórico detalhado, sono e chave nunca vão.', sim:'Ligar' })) { try{ window.mt367IaRecarregar && window.mt367IaRecarregar(); }catch(e){} return; }
    c.ia = !!on; if(!on) delete c.sug;
    salvar(); publicar();
    try{ window.mt367IaRecarregar && window.mt367IaRecarregar(); }catch(e){}
  };
  if(!$id('mt3612-css')){
    const st = document.createElement('style'); st.id = 'mt3612-css';
    st.textContent = `.mt3612-mem h3{margin:0 0 4px}.mt3612-sub{font-size:13px;color:var(--text-dim);margin:0 0 10px}
.mt3612-sec{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);font-weight:800;margin:14px 0 6px}
.mt3612-it{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)}.mt3612-it span{flex:1;min-width:0;font-size:13px;color:var(--text-strong)}
.mt3612-it small{display:block;font-size:12px;color:var(--text-mute)}.mt3612-vazio{font-size:13px;color:var(--text-mute);margin:4px 0}
.mt3612-add{display:flex;gap:6px;margin:12px 0 4px;flex-wrap:wrap}.mt3612-add select,.mt3612-add input{height:42px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text-strong);padding:0 8px;font-size:14px}
.mt3612-add input{flex:1;min-width:150px}.mt367-link.perigo{color:var(--danger,#e5484d)}`;
    document.head.appendChild(st);
  }
})();
