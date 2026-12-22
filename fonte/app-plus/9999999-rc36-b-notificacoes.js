// =====================================================================
// RC 36 (parte B) — CENTRAL DE NOTIFICAÇÕES de verdade.
// Antes (35.9): a lista era recalculada a cada abertura, só com 4 fontes (proposta,
// remarcado, comunidade, conquistas). Treino perdido, pausa e frequência nunca
// entravam; não havia histórico nem lida/não lida; três camadas escreviam o selo.
// Agora:
//  • fatos reais (MT36.fatosDe): treino planejado não registrado, pausa, semana
//    completa ou abaixo do plano, conquista, comunidade, proposta do assistente;
//  • registro em state.notif (até 60 itens, 45 dias), sincronizado com a conta;
//  • mesma chave = mesmo fato: nunca repete; fato que deixou de valer vira lido;
//  • ÚNICO dono do selo do sino (mt36Sino). As camadas 35.3/35.4/35.9 só pedem
//    redesenho.
// RC 36.6: central ÚNICA (um botão só, o sino), com duas áreas:
//  • "Para você": o Meta Assistente (análises, recomendações e ações — parte C);
//  • "Notificações": o histórico (conquistas, comunidade, treinos, semana…).
// Um mesmo fato não aparece completo nas duas: a notificação de pausa/proposta é
// um aviso curto que leva ao cartão em "Para você"; abrir "Para você" marca esse
// aviso como lido. O número do sino = notificações não lidas + recomendações
// importantes ainda não vistas (sem contar duas vezes o que já tem aviso).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof MT36 === 'undefined') return;
  const D = MT36.DIA;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]));
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const ls = (k, v) => { try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } };

  function cfg(){
    try{
      const bruto = JSON.parse(ls('mt359_notif_cfg') || 'null');
      return typeof mt359NormalizarConfig === 'function' ? mt359NormalizarConfig(bruto, {}) :
        Object.assign({ treinos:true, conquistas:true, comunidade:true, assistente:true }, bruto || {});
    }catch(e){ return { treinos:true, conquistas:true, comunidade:true, assistente:true }; }
  }
  function registro(){
    try{ if(typeof state === 'undefined' || !state) return { v:1, itens:[] }; }catch(e){ return { v:1, itens:[] }; }
    if(!state.notif || !Array.isArray(state.notif.itens)) state.notif = { v:1, itens:[] };
    return state.notif;
  }
  function contaPronta(){
    try{ return typeof state !== 'undefined' && state && state.user && state.user.profile && state.user.profile.quiz_done &&
      (state.modules && (state.modules.lift || state.modules.run)); }catch(e){ return false; }
  }
  function nomeTreino(mk, w){
    if(mk === 'lift') return 'Treino ' + (w.k || '') + (w.parts && w.parts.length ? ' (' + w.parts.slice(0, 3).join(', ') + ')' : '');
    return String(w.name || 'Treino de corrida').split(' — ')[0];
  }
  function ferias(){ try{ return typeof vacationActive === 'function' && vacationActive(); }catch(e){ return false; } }

  // ---------- coleta dos fatos ----------
  function semanasDo(mk, mod, agora){
    const out = [];
    try{
      const ws = (mod.plan && mod.plan.workouts) || []; if(!ws.length) return out;
      const ini = MT36.inicioSemana(agora);
      const inicioPlano = (typeof planStartTs === 'function' ? planStartTs(mod) : 0) || mod.createdAt || 0;
      const conta = (a, b) => {
        const H = (mod.history || []).filter(h => h && +h.at >= a && +h.at < b && h.id !== 'ma');
        const ks = new Set(H.map(h => String(h.id)));
        const dias = new Set(H.map(h => MT36.dia0(h.at)));
        return Math.min(ws.length, Math.max(ws.filter(w => ks.has(String(w.k))).length, dias.size));
      };
      // semana atual completa
      const feitosAgora = conta(ini, ini + 7 * D);
      if(inicioPlano <= ini && feitosAgora >= ws.length) out.push({ mod:mk, ini, feitos:feitosAgora, planejados:ws.length });
      // semana passada (a partir de segunda), só se o plano já existia nela inteira
      const ant = ini - 7 * D;
      if(inicioPlano <= ant){
        out.push({ mod:mk, ini:ant, feitos:conta(ant, ini), planejados:ws.length, passada:true });
      }
    }catch(e){}
    return out;
  }
  function coletar(agora){
    const c = cfg();
    const dados = { agora, faltas:[], pausas:[], semanas:[], conquistas:[], propostas:[] };
    const L = state.modules || {};
    ['lift', 'run'].forEach(mk => {
      const mod = L[mk]; if(!mod || !mod.plan) return;
      let pausa = null;
      try{ if(typeof window.mt36Pausa === 'function') pausa = window.mt36Pausa(mk); }catch(e){}
      if(c.treinos && !ferias()){
        try{
          const ini = MT36.inicioSemana(agora);
          (typeof missedWorkoutsThisWeek === 'function' ? missedWorkoutsThisWeek(mod) : []).forEach(w => {
            dados.faltas.push({ mod:mk, k:w.k, nome:nomeTreino(mk, w), dia: ini + (w.dayIdx - 1) * D });
          });
        }catch(e){}
        if(pausa) dados.pausas.push({ mod:mk, info:pausa });
        // frequência só fora de pausa (a pausa já avisa) e com rotina de verdade
        if(!(pausa && pausa.emPausa)) semanasDo(mk, mod, agora).forEach(s => dados.semanas.push(s));
      }
    });
    if(c.conquistas){
      try{
        ((state.conqPend) || []).forEach(q => dados.conquistas.push({ k:q.k, nome:q.nome || q.desc || 'Conquista nova', em:q.at }));
        ((state.desafiosEncerrados) || []).filter(x => x && !x.visto).forEach(x =>
          dados.conquistas.push({ k:'mes:' + x.key, nome:'Desafio do mês encerrado: veja o resultado', em:x.encerradoEm, mes:true }));
      }catch(e){}
    }
    if(c.comunidade){
      try{
        const total = (typeof MTC !== 'undefined' && +MTC._notifN) || 0;
        let visto = +ls('mt359_com_visto') || 0;
        if(total < visto){ visto = total; ls('mt359_com_visto', String(total)); }
        if(total - visto > 0) dados.comunidade = { novas: total - visto, total };
      }catch(e){}
    }
    if(c.assistente){
      try{
        if(typeof ccPropostas === 'function') ccPropostas().forEach(p => {
          if((typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta') !== 'proposta') return;
          dados.propostas.push({ id:p.id, titulo:'Proposta do Meta Assistente', texto:p.para || p.titulo || '' });
        });
      }catch(e){}
    }
    if(c.treinos) dados.remarcado = !!$id('rc32-remarcado');
    return dados;
  }
  function resolvidos(reg, agora){
    const out = [];
    const pend = new Set(((state.conqPend) || []).map(q => 'cq:' + q.k)
      .concat(((state.desafiosEncerrados) || []).filter(x => x && !x.visto).map(x => 'cq:mes:' + x.key)));
    (reg.itens || []).forEach(x => {
      if(x.lida) return;
      try{
        if(x.c.startsWith('falta:')){
          const mod = state.modules[x.m && x.m.mod];
          if(MT36.faltaResolvida(x, mod && mod.history)) out.push(x.c);
        } else if(x.c.startsWith('cq:')){ if(!pend.has(x.c)) out.push(x.c); }
        else if(x.c.startsWith('prop:')){
          const id = x.c.slice(5);
          const p = typeof ccPropostas === 'function' ? ccPropostas().find(q => q.id === id) : null;
          if(!p || (typeof ccVisivel === 'function' && ccVisivel(p) !== 'proposta')) out.push(x.c);
        } else if(x.c.startsWith('pausa:')){
          const info = typeof window.mt36Pausa === 'function' ? window.mt36Pausa(x.m && x.m.mod) : null;
          if(!info || !info.emPausa) out.push(x.c);
        } else if(x.c.startsWith('com:')){
          const total = (typeof MTC !== 'undefined' && +MTC._notifN) || 0;
          if((+ls('mt359_com_visto') || 0) >= +x.c.slice(4) && total) out.push(x.c);
        } else if(x.c.startsWith('remarcado:')){ if(+x.c.slice(10) < MT36.dia0(agora)) out.push(x.c); }
      }catch(e){}
    });
    return out;
  }

  // ---------- atualização (com trava contra reentrada e gravação só quando muda) ----------
  let dentro = false, timer = null;
  function atualizar(){
    if(dentro || !contaPronta()) { window.mt36Sino(); return; }
    dentro = true;
    try{
      const agora = Date.now();
      const reg = registro();
      const antes = JSON.stringify(reg.itens);
      // RC 36.8: pausa, treino não registrado, frequência e propostas ficam SÓ em "Para você" (sem aviso repetido aqui);
      // notificação apagada pelo aluno (arrastar ou Limpar tudo) não volta
      const ap = apagados(agora);
      reg.itens = (reg.itens || []).filter(x => !PARA_VOCE(x.d));
      const fatos = MT36.fatosDe(coletar(agora)).filter(f => !PARA_VOCE(f.d) && !ap[f.c]);
      const r = MT36.mesclar(reg, fatos, agora, resolvidos(reg, agora));
      if(JSON.stringify(r.reg.itens) !== antes){
        state.notif = r.reg;
        try{ if(typeof saveData === 'function') saveData(); }catch(e){}
      }
    }catch(e){ console.log('notificações RC36:', e); }
    finally{ dentro = false; }
    window.mt36Sino();
  }
  function apagados(agora){
    const ap = state.notifApagados && typeof state.notifApagados === 'object' ? state.notifApagados : (state.notifApagados = {});
    const corte = (agora || Date.now()) - 46 * D;
    Object.keys(ap).forEach(k => { if(!(ap[k] > corte)) delete ap[k]; });
    return ap;
  }
  function agendar(ms){ clearTimeout(timer); timer = setTimeout(atualizar, ms == null ? 400 : ms); }
  window.mt36NotifAtualizar = atualizar;

  // ---------- selo: dono único (sino = central única) ----------
  function cobertas(){ return (registro().itens || []).filter(x => x.m && x.m.card).map(x => x.m.card); }
  function contagem(){
    const nNot = MT36.naoLidas(registro());
    let nVoce = 0; try{ if(typeof window.mt36ParaVoceNovos === 'function') nVoce = window.mt36ParaVoceNovos(cobertas()); }catch(e){}
    return { nNot, nVoce, total: nNot + nVoce };
  }
  window.mt36Contagem = contagem;
  window.mt36Sino = function(){
    const sino = $id('mt353-sino'); if(!sino) return;
    sino.onclick = function(){ window.mt36Central(); };
    // RC 36.10: com IA conectada, o sino vira o ícone de IA (brilho) e abre direto na conversa
    const ia = typeof window.mt367IaPronta === 'function' && window.mt367IaPronta();
    const svg = sino.querySelector('svg');
    if(svg && svg.dataset.ia !== String(ia)){
      svg.dataset.ia = String(ia);
      svg.innerHTML = ia ? '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'
        : '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>';
      sino.classList.toggle('mt3610-ia', ia);
    }
    const { nNot, nVoce, total } = contagem();
    const badge = sino.querySelector('i');
    if(badge){
      const txt = total > 9 ? '9+' : String(total);
      if(badge.textContent !== txt) badge.textContent = txt;
      if(badge.hidden !== !total) badge.hidden = !total;
    }
    const partes = [];
    if(nVoce) partes.push(nVoce + (nVoce === 1 ? ' recomendação nova' : ' recomendações novas'));
    if(nNot) partes.push(nNot + (nNot === 1 ? ' notificação não lida' : ' notificações não lidas'));
    const aria = (ia ? 'Conversar com a IA e central do MetaTreino' : 'Central do MetaTreino') + (partes.length ? ': ' + partes.join(' e ') : '');
    if(sino.getAttribute('aria-label') !== aria){ sino.setAttribute('aria-label', aria); sino.title = ia ? 'Conversar, Para você e notificações' : 'Para você e notificações'; }
  };

  // ---------- tela ----------
  function quando(t){
    const hoje = MT36.dia0(), d = MT36.dia0(t);
    if(d === hoje) return 'hoje';
    if(d === hoje - D) return 'ontem';
    const x = new Date(t);
    return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][x.getDay()] + ', ' +
      String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0');
  }
  const ICO = {
    treino:'<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    conquista:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM12 13v4M8 20h8M16 6h3a2 2 0 0 1-2 4M8 6H5a2 2 0 0 0 2 4"/>',
    comunidade:'<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0M16 11a3 3 0 1 0-1-5.8M21 19a6 6 0 0 0-4-5.6"/>',
    assistente:'<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'
  };
  // avisos antigos (36.0–36.5) que levavam a uma tela própria agora levam ao cartão em "Para você"
  const PARA_VOCE = d => d === 'paravoce' || d === 'assistente' || d === 'proposta' || d === 'retomada';
  function itemHtml(x){
    const ico = ICO[x.tp] || ICO.treino;
    const rot = PARA_VOCE(x.d) ? (x.d === 'paravoce' ? x.rot : 'Ver em Para você') : (x.rot || 'Abrir');
    return `<div class="mt36-n${x.lida ? '' : ' nova'}" data-c="${esc(x.c)}">
      <span class="mt36-n-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ico}</svg></span>
      <div class="mt36-n-txt"><div class="mt36-n-cab"><b>${esc(x.ti)}</b><small>${esc(quando(x.em))}</small></div>
        <p>${esc(x.tx)}</p>
        ${x.d ? `<button type="button" class="mt36-n-acao" onclick="mt36Abrir('${js(x.c)}')">${esc(rot)} ›</button>` : ''}
      </div>${x.lida ? '' : '<i class="mt36-n-ponto" aria-label="não lida"></i>'}
      <button type="button" class="mt36-n-x" aria-label="Limpar esta notificação" onclick="mt36NotifApagar('${js(x.c)}')">×</button></div>`;
  }
  function notificacoesHtml(){
    const g = MT36.agrupar(registro(), Date.now());
    const bloco = (t, l) => l.length ? `<div class="mt36-n-grupo">${t}</div>` + l.map(itemHtml).join('') : '';
    const total = g.naoLidas.length + g.hoje.length + g.semana.length + g.antes.length;
    return `${total ? `<div class="mt36-n-topo">${g.naoLidas.length ? '<button type="button" class="mt36-link" onclick="mt36MarcarTodas()">Marcar todas como lidas</button>' : '<span></span>'}<button type="button" class="mt36-link" onclick="mt36NotifLimparTudo()">Limpar tudo</button></div><p class="mt36-n-dica">Arraste uma notificação para o lado para limpá-la.</p>` : ''}
      ${total ? bloco('Não lidas', g.naoLidas) + bloco('Hoje', g.hoje) + bloco('Últimos 7 dias', g.semana) + bloco('Anteriores', g.antes)
        : `<div class="mt36-vazio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>
          <b>Nenhuma notificação ainda</b>
          <p>Aqui ficam as conquistas, a comunidade e o fechamento da semana. Pausas, treinos que ficaram para trás e recomendações ficam só em "Para você", sem aviso repetido aqui.</p></div>`}
      <p class="mt36-nota">O histórico guarda os últimos 45 dias.</p>
      <button type="button" class="btn btn-ghost btn-block" onclick="mt359ConfigNotificacoes()">Configurar notificações</button>`;
  }
  // quando "Para você" é mostrado, os avisos curtos que apontam para cartões visíveis viram lidos (mesmo fato, um estado só)
  function voceVisto(){
    try{
      const v = typeof window.mt36ParaVoceVisto === 'function' ? window.mt36ParaVoceVisto() : { mudou:false, ids:[] };
      let reg = registro(), mudou = v.mudou;
      (reg.itens || []).forEach(x => {
        if(x.lida || !x.m || !x.m.card) return;
        if(v.ids.some(id => id.indexOf(x.m.card) === 0)){ reg = MT36.marcarLida(reg, x.c); mudou = true; }
      });
      if(mudou){ state.notif = reg; try{ if(typeof saveData === 'function') saveData(); }catch(e){} }
    }catch(e){}
  }
  let abaAtual = 'voce';
  window.mt36Central = function(aba, foco, semAtualizar){
    if(!semAtualizar) atualizar();
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb) return;
    const c0 = contagem();
    // RC 36.7: terceira aba "Conversar", só com uma IA conectada e validada (parte rc367)
    const iaOk = typeof window.mt367IaPronta === 'function' && window.mt367IaPronta();
    if(aba === 'ia' && !iaOk) aba = 'voce';
    if(aba !== 'ia') mb.classList.remove('mt367-tela-chat');
    if(aba !== 'voce' && aba !== 'not' && aba !== 'ia'){
      // abre onde está a novidade: recomendação nova (ou aviso que aponta para ela) → Para você; só notificação comum → Notificações
      const ponteiro = (registro().itens || []).some(x => !x.lida && PARA_VOCE(x.d));
      const comum = (registro().itens || []).some(x => !x.lida && !PARA_VOCE(x.d));
      // RC 36.10: com IA conectada, a conversa é a primeira tela da central
      aba = mi.dataset.tela === 'mt36-central' && (abaAtual !== 'ia' || iaOk) ? abaAtual : iaOk ? 'ia' : (c0.nVoce || ponteiro) ? 'voce' : comum ? 'not' : 'voce';
    }
    abaAtual = aba;
    if(aba === 'ia'){ window.mt367Conversa(foco); window.mt36Sino(); return; }
    const sc = mi.dataset.tela === 'mt36-central' && semAtualizar ? mi.scrollTop : 0;
    const corpo = aba === 'voce' && typeof window.mt36ParaVoceHtml === 'function' ? window.mt36ParaVoceHtml(foco) : notificacoesHtml();
    if(aba === 'voce') voceVisto();
    const c = contagem();
    const n = (v) => v ? `<span class="mt36-aba-n">${v > 9 ? '9+' : v}</span>` : '';
    mi.innerHTML = `<div class="mt36-central">
      <div class="mt36-central-cab"><span class="mt36-a-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO.assistente}</svg></span>
        <div><h3>${aba === 'voce' ? 'Meta Assistente' : 'Notificações'}</h3><small>${aba === 'voce' ? 'No seu aparelho · funciona sem internet' : 'Deste aparelho e da sua conta'}</small></div></div>
      ${abasHtml(aba, c)}
      <div class="mt36-aba-corpo" role="tabpanel">${corpo}</div>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
    mi.dataset.tela = 'mt36-central';
    mb.classList.add('on');
    mi.scrollTop = sc;
    if(aba === 'not') ligaArrastar();
    if(foco) setTimeout(() => { try{ const el = mi.querySelector('.mt36-a-card.destaque'); if(el) el.scrollIntoView({ block:'center', behavior:'smooth' }); }catch(e){} }, 60);
    window.mt36Sino();
  };
  // abas da central (também usadas pela tela da conversa, parte rc367)
  function abasHtml(aba, c){
    const n = (v) => v ? `<span class="mt36-aba-n">${v > 9 ? '9+' : v}</span>` : '';
    const iaOk = typeof window.mt367IaPronta === 'function' && window.mt367IaPronta();
    const bt = (id, rot, extra) => `<button type="button" role="tab" aria-selected="${aba === id}" class="${aba === id ? 'on' : ''}" onclick="mt36Central('${id}',null,true)">${rot}${extra || ''}</button>`;
    return `<div class="mt36-abas${iaOk ? ' tres' : ''}" role="tablist">${iaOk ? bt('ia', 'Conversar') : ''}${bt('voce', 'Para você', n(c.nVoce))}${bt('not', 'Notificações', n(c.nNot))}</div>`;
  }
  window.mt36AbasHtml = function(aba){ return abasHtml(aba, contagem()); };
  function marcaConquistaVista(x){
    try{
      if(!x || !x.c.startsWith('cq:')) return;
      const k = x.c.slice(3);
      if(k.startsWith('mes:')) return;   // resumo do mês: só some quando é aberto (é uma tela de resultado)
      if(typeof cqMarcaVista === 'function') cqMarcaVista(p => p.k === k);
    }catch(e){}
  }
  window.mt36MarcarTodas = function(){
    // ler aqui = ler em todo lugar: as conquistas novas marcadas como lidas também saem das "Novas" de Conquistas
    (registro().itens || []).filter(x => !x.lida).forEach(marcaConquistaVista);
    state.notif = MT36.marcarLida(registro(), null);
    try{ ls('mt359_com_visto', String((typeof MTC !== 'undefined' && +MTC._notifN) || 0)); }catch(e){}
    try{ if(typeof saveData === 'function') saveData(); }catch(e){}
    try{ if(typeof cqIndicadores === 'function') cqIndicadores(); }catch(e){}
    window.mt36Sino(); window.mt36Central('not', null, true);
  };
  window.mt36Abrir = function(chave){
    const x = (registro().itens || []).find(i => i.c === chave);
    state.notif = MT36.marcarLida(registro(), chave);
    if(x && x.c.startsWith('com:')) ls('mt359_com_visto', x.c.slice(4));
    try{ if(typeof saveData === 'function') saveData(); }catch(e){}
    window.mt36Sino();
    const d = x && x.d;
    if(PARA_VOCE(d)){
      const foco = x.m && x.m.card ? x.m.card : x.c.startsWith('prop:') ? x.c : x.c.startsWith('freq:') ? 'freq:' : x.c.startsWith('pausa:') ? x.c.split(':').slice(0, 3).join(':') : null;
      return window.mt36Central('voce', foco, true);
    }
    // conquista: abre ELA (não só a lista)
    if(x && x.c.startsWith('cq:')){
      const k = x.c.slice(3);
      try{
        if(k.startsWith('mes:')){ closeModal(); return setTimeout(() => openTrophies(), 60); }
        const p = ((state.conqPend) || []).find(q => q.k === k);
        if(p && typeof cqVerNova === 'function'){ closeModal(); return setTimeout(() => cqVerNova(k), 60); }
        const tid = /^t_/.test(k) ? k.slice(2) : k;   // chave da fila: 't_' + id da conquista (parte 01, showAwards)
        if(typeof TROPHIES !== 'undefined' && TROPHIES.some(t => t.id === tid) && typeof openTrophyDetail === 'function'){ closeModal(); return setTimeout(() => openTrophyDetail(tid), 60); }
        closeModal(); return setTimeout(() => openTrophies(), 60);
      }catch(e){}
    }
    if(typeof window.mt359AbrirDestino === 'function') window.mt359AbrirDestino(d || 'home');
  };
  // RC 36.8: limpar uma notificação (arrastar para o lado ou ×) e limpar tudo. Limpa de vez: não volta.
  function apagarItens(chaves){
    const set = new Set(chaves);
    const reg = registro(), ap = apagados(Date.now());
    (reg.itens || []).filter(x => set.has(x.c)).forEach(x => { marcaConquistaVista(x); ap[x.c] = Date.now(); });
    reg.itens = (reg.itens || []).filter(x => !set.has(x.c));
    state.notif = reg;
    try{ if(typeof saveData === 'function') saveData(); }catch(e){}
    try{ if(typeof cqIndicadores === 'function') cqIndicadores(); }catch(e){}
    window.mt36Sino();
  }
  window.mt36NotifApagar = function(c){
    const el = document.querySelector('.mt36-n[data-c="' + (window.CSS && CSS.escape ? CSS.escape(c) : c) + '"]');
    apagarItens([c]);
    if(el){ el.classList.add('saindo'); el.style.transform = el.style.transform || 'translateX(-110%)'; setTimeout(() => window.mt36Central('not', null, true), 220); }
    else window.mt36Central('not', null, true);
  };
  window.mt36NotifLimparTudo = async function(){
    if(!await mtPerguntar({ titulo:'Limpar todas as notificações?', texto:'Elas não voltam.', sim:'Limpar', perigo:true })) return;
    apagarItens((registro().itens || []).map(x => x.c));
    window.mt36Central('not', null, true);
  };
  function ligaArrastar(){
    const mi = $id('modal-inner'); if(!mi) return;
    mi.querySelectorAll('.mt36-n[data-c]').forEach(el => {
      let x0 = 0, y0 = 0, dx = 0, ativo = false, decidido = false, id = null;
      el.addEventListener('pointerdown', e => { if(e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; ativo = true; decidido = false; id = e.pointerId; el.style.transition = 'none'; });
      el.addEventListener('pointermove', e => {
        if(!ativo || e.pointerId !== id) return;
        const mx = e.clientX - x0, my = e.clientY - y0;
        if(!decidido){ if(Math.abs(mx) < 8 && Math.abs(my) < 8) return; decidido = true; if(Math.abs(my) > Math.abs(mx)){ ativo = false; return; } try{ el.setPointerCapture(id); }catch(x){} }
        dx = mx; el.style.transform = 'translateX(' + dx + 'px)'; el.style.opacity = String(Math.max(.25, 1 - Math.abs(dx) / el.offsetWidth));
      });
      const fim = () => {
        if(!ativo) return; ativo = false;
        el.style.transition = 'transform .2s ease, opacity .2s ease';
        if(Math.abs(dx) > el.offsetWidth * 0.35){ el.style.transform = 'translateX(' + (dx > 0 ? 110 : -110) + '%)'; el.style.opacity = '0'; const c = el.dataset.c; setTimeout(() => window.mt36NotifApagar(c), 200); }
        else { el.style.transform = ''; el.style.opacity = ''; }
      };
      el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
    });
  }
  window.__mt36LigaArrastar = ligaArrastar;

  // nomes antigos: quem ainda chama a central da 35.3/35.9 cai aqui
  window.mt353Avisos = function(){ window.mt36Central('not'); };
  window.mt359Central = window.mt353Avisos;

  // ---------- quando recalcular ----------
  if(typeof mtGancho === 'function'){
    ['renderHome', 'renderSessions', 'renderProfile', 'renderChallenges'].forEach(fn => {
      try{ mtGancho(fn, { depois(){ agendar(); } }); }catch(e){}
    });
  }
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') agendar(800); });
  setInterval(() => { if(document.visibilityState === 'visible') agendar(0); }, 5 * 60000);
  if(window.__mtOk) agendar(1200);

  // ---------- visual ----------
  if(!$id('mt36-notif-css')){
    const s = document.createElement('style'); s.id = 'mt36-notif-css';
    s.textContent = `
.mt36-central h3{margin:0;font-size:18px;color:var(--text-strong)}
.mt36-central-cab{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.mt36-central-cab small{color:var(--text-mute);font-size:12px}
.mt36-central .mt36-a-ico{flex:0 0 40px;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary)}
.mt36-central .mt36-a-ico svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
.mt36-abas{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:16px;background:var(--surface-2,var(--surface));border:1px solid var(--border);margin-bottom:12px;position:sticky;top:-2px;z-index:2}
.mt36-abas.tres{grid-template-columns:repeat(3,1fr)}
.mt36-abas.tres button{font-size:12px;padding:9px 2px}
.mt36-abas button{display:flex;align-items:center;justify-content:center;gap:6px;border:0;border-radius:12px;padding:9px 6px;background:transparent;color:var(--text-dim);font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
.mt36-abas button.on{background:var(--surface);color:var(--text-strong);box-shadow:0 1px 0 var(--border),0 0 0 1px color-mix(in srgb,var(--primary) 45%,var(--border))}
.mt36-aba-n{min-width:18px;height:18px;padding:0 5px;border-radius:8px;background:var(--danger,#e5484d);color:#fff;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
.mt36-n-topo{display:flex;justify-content:space-between;margin:-4px 0 2px}
.mt36-link{background:none;border:0;color:var(--primary);font:inherit;font-size:13px;font-weight:600;padding:6px 0;cursor:pointer}
.mt36-n-grupo{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:14px 0 6px}
.mt36-n{position:relative;display:flex;gap:12px;padding:12px 30px 12px 12px;border-radius:16px;border:1px solid var(--border);background:var(--surface);margin-bottom:8px;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.mt36-n.saindo{transition:transform .2s ease,opacity .2s ease;opacity:0}
.mt36-n-x{position:absolute;right:4px;bottom:6px;width:28px;height:28px;border:0;background:none;color:var(--text-mute);font-size:18px;line-height:1;cursor:pointer;border-radius:50%}
#modal-inner p.mt36-n-dica{font-size:12px;line-height:1.4;color:var(--text-mute);margin:2px 0 10px}
.mt36-n.nova{border-color:color-mix(in srgb,var(--primary) 45%,var(--border));background:color-mix(in srgb,var(--primary) 7%,var(--surface))}
.mt36-n-ico{flex:0 0 32px;width:32px;height:32px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--surface-2);color:var(--text-dim)}
.mt36-n-ico svg,.mt36-vazio svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mt36-n-txt{flex:1;min-width:0}
.mt36-n-cab{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.mt36-n-cab b{font-size:14px;color:var(--text-strong);min-width:0}
.mt36-n-cab small{flex:0 0 auto;font-size:12px;color:var(--text-mute)}
.mt36-n p{margin:3px 0 0;font-size:13px;line-height:1.45;color:var(--text-dim)}
.mt36-n-acao{margin-top:6px;background:none;border:0;padding:4px 0;color:var(--primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.mt36-n-ponto{position:absolute;top:14px;right:12px;width:8px;height:8px;border-radius:50%;background:var(--primary)}
.mt36-n.nova .mt36-n-cab{padding-right:14px}
.mt36-vazio{text-align:center;padding:22px 8px 8px;color:var(--text-dim)}
.mt36-vazio svg{width:34px;height:34px;color:var(--text-mute)}
.mt36-vazio b{display:block;margin:8px 0 4px;color:var(--text-strong);font-size:16px}
.mt36-vazio p{margin:0;font-size:13px;line-height:1.5}
.mt36-nota{font-size:12px;color:var(--text-mute);margin:12px 0 10px;text-align:center}
`;
    document.head.appendChild(s);
  }
})();
