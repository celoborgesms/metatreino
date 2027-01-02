// =====================================================================
// RC 35.6 — correções do teste no aparelho (sobre a 35.5, sem remodelação)
// Personalizar discreto; sessão com estados explícitos e Encerrar;
// descanso só com aviso final (sem persistente competindo); organizar
// equipamentos/dupla nunca move treino feito nem inventa falta;
// Acesso rápido sem duplicar na engrenagem; cliques no destino certo;
// configurações sem sair para o Início; menos piscada; diagnóstico de
// vídeos classificado e em largura total. Nada muda plano/carga sozinho:
// organizar mostra prévia e só aplica com aceite.
// =====================================================================
const MT356 = (function(){
  // ---- sessão: parado / rodando / pausado / encerrado ----
  function sessaoEstado(s, encerradaDia, hoje){
    if(s && s.inicio > 0) return s.pausadoDesde ? 'pausado' : 'rodando';
    if(encerradaDia && hoje && encerradaDia === hoje) return 'encerrado';
    return 'parado';
  }
  // Só ação explícita do aluno muda o estado. Render, aba, voltar ao app,
  // abrir exercício e reiniciar nunca ligam/retomam a contagem.
  function sessaoTransicao(estado, acao){
    const fica = motivo => ({ estado, permitido:false, motivo });
    switch(acao){
      case 'comecar-manual':
        return estado === 'rodando' || estado === 'pausado'
          ? fica('ja-existe') : { estado:'rodando', permitido:true, motivo:'manual' };
      case 'registrar-primeiro':
        // salvar a primeira série é ação de treino; mas depois de Encerrar,
        // registrar não religa sozinho (só "Começar agora" religa).
        if(estado === 'encerrado') return fica('encerrado-nao-religa');
        return estado === 'parado'
          ? { estado:'rodando', permitido:true, motivo:'primeiro-registro' } : fica('ja-existe');
      case 'pausar':
        return estado === 'rodando'
          ? { estado:'pausado', permitido:true, motivo:'manual' } : fica('nao-rodando');
      case 'continuar-manual':
        return estado === 'pausado'
          ? { estado:'rodando', permitido:true, motivo:'manual' } : fica('nao-pausado');
      case 'reiniciar':
        // zera o relógio mantendo o estado: pausado continua pausado.
        return (estado === 'rodando' || estado === 'pausado')
          ? { estado, permitido:true, motivo:'zera-sem-ligar' } : fica('sem-sessao');
      case 'encerrar':
        return (estado === 'rodando' || estado === 'pausado')
          ? { estado:'encerrado', permitido:true, motivo:'manual' } : fica('sem-sessao');
      default: // render, trocar-aba, voltar-app, abrir-exercicio, minimizar
        return fica('sem-acao-explicita');
    }
  }
  function sessaoNotifica(estado){ return estado === 'rodando'; }

  // ---- organizar sem mover o passado ----
  const DIA = 86400000;
  function diaIdxDe(ts){ const d = new Date(ts).getDay(); return d === 0 ? 7 : d; }
  function inicioSemana(ts){
    const d = new Date(ts); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (diaIdxDe(ts) - 1)); return d.getTime();
  }
  // Treinos travados: dia que já passou nesta semana, hoje já treinado, ou
  // treino (k) já concluído em qualquer dia desta semana. Histórico manda.
  function diasTravados(workouts, history, agora){
    const ini = inicioSemana(agora), hoje = diaIdxDe(agora);
    const feitosK = new Set(), diasFeitos = new Set();
    (history || []).forEach(h => {
      if(!h || !(+h.at >= ini && +h.at < ini + 7 * DIA)) return;
      if(h.id != null) feitosK.add(String(h.id));
      diasFeitos.add(diaIdxDe(+h.at));
    });
    return (workouts || []).filter(w =>
      w && ((+w.dayIdx >= 1 && +w.dayIdx < hoje) ||
            diasFeitos.has(+w.dayIdx) || feitosK.has(String(w.k))))
      .map(w => String(w.k != null ? w.k : w.dayIdx));
  }
  // Aplica a proposta só no futuro: travado fica no dia (e com os exercícios)
  // de antes; os demais ocupam os dias restantes na ordem da proposta.
  function organizarSeguro(antes, proposta, travados){
    const trav = new Set((travados || []).map(String));
    const chave = w => String(w.k != null ? w.k : w.dayIdx);
    const antesPorK = {}; (antes || []).forEach(w => { antesPorK[chave(w)] = w; });
    const diasLivres = (antes || []).filter(w => !trav.has(chave(w)))
      .map(w => +w.dayIdx).sort((a, b) => a - b);
    const livres = (proposta || []).filter(w => !trav.has(chave(w)))
      .slice().sort((a, b) => (+a.dayIdx) - (+b.dayIdx));
    const diaNovo = {};
    livres.forEach((w, i) => { diaNovo[chave(w)] = diasLivres[i]; });
    const DN = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    return (proposta || []).map(w => {
      const k = chave(w), copia = JSON.parse(JSON.stringify(w));
      if(trav.has(k) && antesPorK[k]){
        copia.dayIdx = antesPorK[k].dayIdx;
        copia.dayName = antesPorK[k].dayName;
        copia.exercises = JSON.parse(JSON.stringify(antesPorK[k].exercises || []));
      } else if(diaNovo[k] != null){
        copia.dayIdx = diaNovo[k]; copia.dayName = DN[diaNovo[k]] || copia.dayName;
      }
      return copia;
    }).sort((a, b) => (+a.dayIdx || 9) - (+b.dayIdx || 9));
  }
  function mudancasOrganizar(antes, depois){
    const chave = w => String(w.k != null ? w.k : w.dayIdx);
    const a = {}; (antes || []).forEach(w => { a[chave(w)] = w; });
    const out = [];
    (depois || []).forEach(w => {
      const o = a[chave(w)]; if(!o) return;
      if(+o.dayIdx !== +w.dayIdx)
        out.push({ k:chave(w), nome:w.name || ('Treino ' + chave(w)),
          de:o.dayName || o.dayIdx, para:w.dayName || w.dayIdx });
      const exA = (o.exercises || []).map(e => e.id).join('|');
      const exD = (w.exercises || []).map(e => e.id).join('|');
      if(exA !== exD) out.push({ k:chave(w), nome:w.name || ('Treino ' + chave(w)),
        trocaExercicio:true, dia:w.dayName || w.dayIdx });
    });
    return out;
  }
  // Falta lê o histórico real: treinou naquele dia (qualquer treino) ou fez
  // aquele treino (k) em outro dia da semana = não faltou. Reconcilia o
  // estado já deslocado por organizar antigo, sem apagar histórico.
  function faltasReais(workouts, history, agora, criadoEm, pulados){
    const ini = inicioSemana(agora), hoje = diaIdxDe(agora);
    const feitosK = new Set(), diasFeitos = new Set();
    (history || []).forEach(h => {
      if(!h || !(+h.at >= ini && +h.at < ini + 7 * DIA)) return;
      if(h.id != null) feitosK.add(String(h.id));
      if(h.dayIdx != null) diasFeitos.add(+h.dayIdx);
      diasFeitos.add(diaIdxDe(+h.at));
    });
    return (workouts || []).filter(w => {
      if(!w || !(+w.dayIdx >= 1 && +w.dayIdx < hoje)) return false;
      const fimDia = ini + (+w.dayIdx) * DIA;
      if(criadoEm && fimDia <= criadoEm) return false;
      if((pulados || []).some(s => s && String(s.k) === String(w.k))) return false;
      if(feitosK.has(String(w.k))) return false;
      if(diasFeitos.has(+w.dayIdx)) return false;
      return true;
    });
  }

  // ---- cliques: cada botão no seu destino (nunca "Avisos" genérico) ----
  function cliqueDestino(key){
    return { cargas:'cargas', recuperacao:'resumo', consistencia:'resumo',
      analise_semana:'resumo', corrida_analise:'corrida', retomada:'retomada' }[key] || 'resumo';
  }
  // ---- A categoria antiga de avisos foi incorporada a Notificações e som ----
  function cfgOcultasNoMenu(){ return ['assistente']; }

  // ---- diagnóstico de vídeos: cota diária ≠ limite temporário ≠ restrição ----
  function videoStatus(o){
    o = o || {};
    const bruto = [o.code, o.reason, o.status, o.message].filter(Boolean).join(' ');
    const t = bruto.toLowerCase();
    const R = (id, titulo, proximo) => ({ id, titulo, proximo });
    if(/sem[-_ ]?chave|no[-_ ]?key|missing.*key/.test(t))
      return R('sem-chave', 'Nenhuma chave salva foi encontrada.',
        'Cole a chave no painel e salve de novo.');
    if(/service_disabled|accessnotconfigured|api.*not.*enabled|has not been used/.test(t))
      return R('api-nao-ativada', 'A YouTube Data API v3 não está ativada no projeto da chave.',
        'Ative a YouTube Data API v3 no mesmo projeto Google da chave.');
    if(/referer|referrer|http_referrer|api_key_http|api_key_service_blocked|blocked|restriction/.test(t))
      return R('restricao', 'O Google recusou pelo endereço do site ou pelo serviço (restrição da chave).',
        'Confira a restrição: sites metatreino.app/* e só a YouTube Data API v3. Isso não é cota.');
    if(/quotaexceeded|dailylimitexceeded|quota.*exceed|daily.*limit/.test(t))
      return R('cota-diaria', 'A cota diária do projeto no YouTube acabou (limite do Google, somando todos os alunos).',
        'Ela renova à meia-noite no horário do Pacífico (EUA) — no Brasil, de madrugada. Vídeos já encontrados continuam funcionando; não precisa mexer na chave.');
    if(/ratelimitexceeded|userratelimit|rate.*limit|429/.test(t))
      return R('limite-temporario', 'O Google limitou por excesso de pedidos em pouco tempo (não é a cota diária).',
        'Espere alguns minutos e teste de novo. Vídeos já encontrados continuam funcionando.');
    if(/keyinvalid|api_key_invalid|invalid.*key/.test(t))
      return R('chave-recusada', 'O Google recusou a chave salva.',
        'Confira se a chave foi copiada inteira e se é do projeto certo.');
    if(/permission-denied|permission_denied|insufficient permissions/.test(t))
      return R('firestore-negado', 'O Firestore negou a leitura/escrita dos vídeos automáticos.',
        'Confira se as regras completas vigentes estão publicadas.');
    if(/sem[-_ ]?video|no[-_ ]?result|nenhum/.test(t))
      return R('sem-video-bom', 'A busca respondeu, mas nenhum vídeo passou no filtro de qualidade/duração.',
        'Cadastre um vídeo manual para esse exercício ou tente outro exercício.');
    if(/limite[-_ ]?aparelho|local[-_ ]?limit/.test(t))
      return R('limite-aparelho', 'Este aparelho atingiu o limite diário de buscas automáticas do app.',
        'Amanhã volta sozinho, ou cadastre o vídeo manualmente.');
    if(/network|failed to fetch|offline|timeout/.test(t))
      return R('rede', 'Sem conexão para falar com o YouTube/Firestore.', 'Tente de novo com internet.');
    if(/^(ok|funcionando|success)\b/.test(t.trim()))
      return R('funcionando', 'Vídeos automáticos funcionando.',
        'Abra um exercício sem vídeo e confira o selo “automático” no painel.');
    return R('desconhecido', 'Não deu para identificar o erro com segurança (pode ser cota, restrição ou chave).',
      'Use “Testar vídeos automáticos”: ele separa chave, API e Firestore sem gastar busca.');
  }
  return { sessaoEstado, sessaoTransicao, sessaoNotifica, diaIdxDe, inicioSemana,
    diasTravados, organizarSeguro, mudancasOrganizar, faltasReais,
    cliqueDestino, cfgOcultasNoMenu, videoStatus };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT356;

(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g,
    c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const ls = (k, v) => { try{
    if(v === undefined) return localStorage.getItem(k);
    if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  }catch(e){ return null; } };

  // ---------- toasts sem repetir em loop ----------
  if(typeof window.toast === 'function'){
    const _toast = window.toast; let ultimo = '', ultimoEm = 0;
    window.toast = function(msg){
      const t = String(msg || '');
      // aviso antigo de "retomado" sem a sessão ter retomado: não mostra
      if(/Tempo do treino retomado/.test(t)){
        try{ const s = typeof mtSessao === 'function' ? mtSessao() : null;
          if(!s || s.pausadoDesde) return; }catch(e){}
      }
      const agora = Date.now();
      if(t && t === ultimo && agora - ultimoEm < 3500) return;
      ultimo = t; ultimoEm = agora;
      return _toast.apply(this, arguments);
    };
    try{ toast = window.toast; }catch(e){}
  }

  // ---------- sessão: estados explícitos + Encerrar ----------
  function hojeChave(){ try{ return chaveDia(new Date()); }
    catch(e){ const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); } }
  function estadoSessao(){
    let s = null; try{ s = typeof mtSessao === 'function' ? mtSessao() : null; }catch(e){}
    return MT356.sessaoEstado(s, state && state.rc356SessaoEncerradaDia, hojeChave());
  }
  window.mt356EstadoSessao = estadoSessao;
  async function fechaNotifSessao(){
    try{
      if(!('serviceWorker' in navigator)) return;
      const reg = await navigator.serviceWorker.getRegistration();
      if(reg && reg.getNotifications)
        (await reg.getNotifications({ tag:'mt-sessao-treino' })).forEach(n => n.close());
    }catch(e){}
  }
  if(typeof window.mtSessaoContinuar === 'function'){
    const _cont = window.mtSessaoContinuar;
    window.mtSessaoContinuar = function(silencioso){
      // chamada automática antiga (abrir exercício) não retoma mais
      if(silencioso === true) return false;
      if(!MT356.sessaoTransicao(estadoSessao(), 'continuar-manual').permitido) return false;
      return _cont.call(this, false);
    };
    try{ mtSessaoContinuar = window.mtSessaoContinuar; }catch(e){}
  }
  if(typeof window.mtSessaoIniciar === 'function'){
    const _ini = window.mtSessaoIniciar;
    window.mtSessaoIniciar = function(wk, inicio, origem){
      const manual = origem === 'manual';
      const tr = MT356.sessaoTransicao(estadoSessao(),
        manual ? 'comecar-manual' : 'registrar-primeiro');
      if(!tr.permitido){
        try{ return typeof mtSessao === 'function' ? mtSessao() : null; }catch(e){ return null; }
      }
      if(manual && state) delete state.rc356SessaoEncerradaDia;
      return _ini.apply(this, arguments);
    };
    try{ mtSessaoIniciar = window.mtSessaoIniciar; }catch(e){}
  }
  if(typeof window.mt354SessaoReiniciar === 'function'){
    const _rein = window.mt354SessaoReiniciar;
    window.mt354SessaoReiniciar = function(btn){
      if(!MT356.sessaoTransicao(estadoSessao(), 'reiniciar').permitido){
        if(typeof toast === 'function')
          toast('Não há tempo de sessão para reiniciar. Toque em “Começar treino” para contar.');
        return;
      }
      const r = _rein.apply(this, arguments);
      // pausado continua pausado e sem notificação competindo
      if(estadoSessao() !== 'rodando') setTimeout(fechaNotifSessao, 150);
      return r;
    };
  }
  window.mt356EncerrarSessao = function(){
    const est = estadoSessao();
    if(!MT356.sessaoTransicao(est, 'encerrar').permitido) return;
    const fazer = () => {
      state.liftSessao = null;
      state.rc356SessaoEncerradaDia = hojeChave();
      try{ saveData(); }catch(e){}
      fechaNotifSessao();
      try{ if(typeof _tsAtualiza === 'function') _tsAtualiza(); }catch(e){}
      try{ if(state.ui && state.ui.tab === 'sessions' && typeof renderSessions === 'function') renderSessions(); }catch(e){}
      mtLogo(garantirSessaoUI, 80);
      if(typeof toast === 'function')
        toast('Sessão encerrada. As séries já registradas continuam salvas.');
    };
    if(typeof appConfirm === 'function')
      appConfirm('Parar totalmente o cronômetro da sessão? As séries já registradas continuam salvas; só o tempo para de contar e a notificação some.',
        fazer, { title:'Encerrar sessão?', okLabel:'Encerrar sessão' });
    else fazer();
  };
  function garantirSessaoUI(){
    const trc = document.getElementById('trc'); if(!trc) return;
    const est = estadoSessao();
    if((est === 'rodando' || est === 'pausado') && !trc.querySelector('.mt356-encerrar')){
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'trc-b mt356-encerrar';
      b.textContent = 'Encerrar sessão';
      b.setAttribute('aria-label', 'Parar totalmente o cronômetro da sessão sem apagar séries');
      b.onclick = function(){ window.mt356EncerrarSessao(); };
      trc.appendChild(b);
    }
    if(est === 'encerrado'){
      const small = trc.querySelector('.trc-t small');
      if(small && !/encerrada/.test(small.textContent))
        small.textContent = 'sessão encerrada · toque em Começar treino para contar de novo';
    }
    if(!MT356.sessaoNotifica(est)) fechaNotifSessao();
    // um único estado fonte: tempo, botão e selo contam a mesma história
    const rotulo = { rodando:'Em andamento', pausado:'Pausado' }[est];
    document.querySelectorAll('#scr-sessions .tr-anda-st, #scr-sessions .badge, #scr-sessions [class*="selo"]')
      .forEach(el => {
        const t = el.textContent.trim();
        if(!/^(pausado|em andamento|não iniciado)$/i.test(t)) return; // Concluído fica
        if(rotulo) el.textContent = rotulo;
        else if(/^pausado$/i.test(t)){
          const linha = el.closest('.tr-anda-l');
          const feitos = linha ? parseInt(linha.textContent, 10) || 0 : 0;
          el.textContent = feitos ? 'Em andamento' : 'Não iniciado';
        }
      });
  }
  // "▶ Ver execução" na folha de registro (mesmo 0 séries), pill no cabeçalho;
  // "Como fazer" sai do fluxo de treino/registro (fica na Biblioteca/ficha).
  function garantirVideoRegistro(){
    try{
      document.querySelectorAll('#scr-sessions button').forEach(b => {
        if(/^(▶\s*)?(Ver )?Como fazer$/.test(b.textContent.trim())) b.remove();
      });
      const mi = document.getElementById('modal-inner');
      const mb = document.getElementById('modal-back');
      if(!mi || !mb || !mb.classList.contains('on')) return;
      const txt = mi.innerText || '';
      const ehRegistro = /Registre a carga/.test(txt) ||
        (/séries/.test(txt) && /Salvar/.test(txt) && /Registrar a/.test(txt));
      if(!ehRegistro) return;
      mi.querySelectorAll('button').forEach(b => {
        if(/^(▶\s*)?(Ver )?Como fazer$/.test(b.textContent.trim())) b.remove();
      });
      if(mi.querySelector('.mt354-video-bt, .mt356-video-bt')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mt354-video-bt mt356-video-bt';
      b.innerHTML = '▶ Ver execução';
      b.setAttribute('aria-label', 'Ver vídeo de execução sem sair do registro');
      b.onclick = function(){ if(typeof window.mt354VideoExecucao === 'function') window.mt354VideoExecucao(); };
      const selo = [...mi.querySelectorAll('*')].find(el =>
        el.children.length === 0 && /^\d+ de \d+ séries$/.test(el.textContent.trim()));
      const h3 = mi.querySelector('h3');
      if(selo && selo.parentNode) selo.parentNode.insertBefore(b, selo.nextSibling);
      else if(h3) h3.after(b);
      else mi.prepend(b);
    }catch(e){}
  }
  window.mt356GarantirVideoRegistro = garantirVideoRegistro;
  // notificação da sessão só rodando: fecha ao pausar/encerrar/voltar
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'visible' && estadoSessao() !== 'rodando')
      setTimeout(fechaNotifSessao, 200);
  });

  // ---------- descanso: sem persistente; um aviso final só ----------
  // Marcelo autorizou tirar o que não ficou bom: a persistente do descanso
  // sai (não compete mais na barra); fica o aviso final pelo sistema.
  if(ls('mt356_descanso_sem_persistente') !== '1'){
    ls('mt_descanso_notif_cronometro', '0');
    ls('mt356_descanso_sem_persistente', '1');
  }
  function ajustarTelaSom(){
    const bloco = document.getElementById('mt351-som-extra'); if(!bloco) return;
    bloco.querySelectorAll('label').forEach(l => {
      if(/Notificação do cronômetro/.test(l.textContent)) l.style.display = 'none';
    });
    const tit = bloco.querySelector('.section-lbl');
    if(tit) tit.textContent = 'Vibração no fim do descanso';
    bloco.querySelectorAll('p').forEach(p => {
      if(/notificação do cronômetro, durante a contagem/.test(p.textContent))
        p.innerHTML = 'Durante a contagem <b>não</b> fica notificação na barra. Só chega <b>um aviso no fim</b>, pelo caminho do sistema, com padrão forte e repetido.';
      if(/silenciosa do/.test(p.textContent) && /Limite real/.test(p.textContent))
        p.innerHTML = 'Limite real: com o app <b>totalmente fechado</b> (removido dos recentes ou celular reiniciado), o navegador pode não entregar o aviso — o MetaTreino não usa servidor de push. Com o app aberto ou minimizado, o fim chega pela notificação do sistema. “Sem vibrar” desliga esse aviso vibrante; som e tela continuam conforme suas opções. O Android pode agrupar ou atrasar notificações: se não vibrar no seu aparelho, o som e o aviso na tela são a reserva.';
    });
    bloco.querySelectorAll('.mt351-diag div').forEach(d => {
      if(/Cronômetro na barra/.test(d.textContent)) d.style.display = 'none';
    });
  }

  // ---------- organizar: prévia + aceite, passado intocável ----------
  let propostaPendente = null;
  if(typeof window.mtDuplaOrganizar === 'function'){
    const _org = window.mtDuplaOrganizar;
    window.mt356OrganizarPrevia = function(){
      const mod = state && state.modules && state.modules.lift;
      if(!mod || !mod.plan) return { ok:false, msg:'Monte o plano de musculação primeiro.' };
      const antes = JSON.parse(JSON.stringify(mod.plan.workouts || []));
      const backupAntes = mod.duplaBackup, ultAntes = mod.duplaUlt;
      const r = _org.call(this, { semSalvar:true });   // RC 36: nada é gravado durante a prévia
      if(!r || !r.ok){
        mod.plan.workouts = antes; mod.duplaBackup = backupAntes; mod.duplaUlt = ultAntes;
        return r || { ok:false, msg:'Nada para organizar.' };
      }
      const propostaBruta = JSON.parse(JSON.stringify(mod.plan.workouts || []));
      // desfaz no estado: nada muda sem aceite (e sem salvar proposta)
      mod.plan.workouts = antes; mod.duplaBackup = backupAntes; mod.duplaUlt = ultAntes;
      try{ saveData(); }catch(e){}
      const travados = MT356.diasTravados(antes, mod.history || [], Date.now());
      const proposta = MT356.organizarSeguro(antes, propostaBruta, travados);
      const mudancas = MT356.mudancasOrganizar(antes, proposta);
      propostaPendente = { antes, proposta, r, mudancas };
      return { ok:true, previa:true, mudancas, antes:r.antes, depois:r.depois };
    };
    window.mt356OrganizarAplicar = function(){
      const mod = state && state.modules && state.modules.lift;
      if(!mod || !propostaPendente) return false;
      mod.duplaBackup = { em:Date.now(), workouts:propostaPendente.antes };
      mod.plan.workouts = propostaPendente.proposta;
      mod.duplaUlt = { em:Date.now(), antes:propostaPendente.r.antes,
        depois:propostaPendente.r.depois,
        trocas:(propostaPendente.r.trocas || []), mantidos:(propostaPendente.r.mantidos || []) };
      propostaPendente = null;
      try{ saveData(); }catch(e){}
      try{ if(typeof _duplaPublicaJa === 'function') _duplaPublicaJa(); }catch(e){}
      if(typeof toast === 'function') toast('Plano organizado só daqui para frente. Treino já feito não mudou de dia.');
      try{ if(typeof openTreinoDupla === 'function') openTreinoDupla(); }catch(e){}
      try{ if(typeof renderSessions === 'function') renderSessions(); }catch(e){}
      return true;
    };
    window.mt356OrganizarCancelar = function(){
      propostaPendente = null;
      try{ if(typeof openTreinoDupla === 'function') openTreinoDupla(); }catch(e){}
    };
    window.duplaOrganizar = function(){
      const r = window.mt356OrganizarPrevia();
      if(!r.ok){ if(typeof toast === 'function') toast(r.msg); return; }
      const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
      if(!mi || !mb){ window.mt356OrganizarAplicar(); return; }
      const lista = r.mudancas.length
        ? r.mudancas.map(m => m.trocaExercicio
            ? `<div class="dp-ult">↔ ${esc(m.dia)}: exercício trocado em <b>${esc(m.nome)}</b> (aparelho)</div>`
            : `<div class="dp-ult">• <b>${esc(m.nome)}</b>: ${esc(m.de)} → ${esc(m.para)}</div>`).join('')
        : '<p class="fam-p">Nenhuma mudança de dia é necessária sem mexer no que já passou. Os treinos já feitos ficam onde estão.</p>';
      mi.innerHTML = `<h3>Organizar o meu plano</h3>
        <p class="fam-p">Prévia do que muda — <b>só daqui para frente</b>. Treino já feito nesta semana não muda de dia e não vira falta. Nada é aplicado sem você confirmar.</p>
        ${lista}
        <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" onclick="mt356OrganizarAplicar()">Aplicar organização</button>
        <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt356OrganizarCancelar()">Cancelar</button>`;
      mb.classList.add('on');
    };
    try{ duplaOrganizar = window.duplaOrganizar; }catch(e){}
  }
  // falta lê histórico real (reconcilia estado já deslocado)
  if(typeof window.missedWorkoutsThisWeek === 'function'){
    window.missedWorkoutsThisWeek = function(mod){
      try{
        if(!mod || !mod.plan) return [];
        if(typeof vacationActive === 'function' && vacationActive()) return [];
        const ini = MT356.inicioSemana(Date.now());
        const modKey = (mod === state.modules.lift) ? 'lift'
          : (mod === state.modules.run) ? 'run' : null;
        const pulados = (state.skips || [])
          .filter(s => s && +s.at >= ini && (!modKey || s.module === modKey))
          .map(s => ({ k:s.k != null ? s.k : s.id }));
        const criado = (typeof planStartTs === 'function' ? planStartTs(mod) : 0) ||
          mod.createdAt || 0;
        return MT356.faltasReais(mod.plan.workouts || [], mod.history || [],
          Date.now(), criado, pulados);
      }catch(e){ return []; }
    };
    try{ missedWorkoutsThisWeek = window.missedWorkoutsThisWeek; }catch(e){}
  }

  // ---------- Acesso rápido × engrenagem sem duplicação ----------
  function deduplicarCfg(){
    const menu = document.getElementById('cfg-menu'); if(!menu) return;
    MT356.cfgOcultasNoMenu().forEach(k => {
      const item = menu.querySelector(`[data-k="${k}"]`);
      if(item) item.hidden = true;
    });
    // Personalizar já está no Acesso rápido: some de dentro de Aparência
    ['inicio-row', 'cfg-progresso-row'].forEach(id => {
      const el = document.getElementById(id); if(el) el.style.display = 'none';
    });
    // grupos que ficaram vazios somem
    menu.querySelectorAll('.cfg-grupo').forEach(g => {
      const visiveis = [...g.querySelectorAll('.cfg-item')].some(i => !i.hidden);
      g.style.display = visiveis ? '' : 'none';
    });
  }

  // ---------- cliques no destino certo ----------
  window.mtPergunta = function(key){
    const destino = MT356.cliqueDestino(key);
    try{
      if(destino === 'cargas'){
        const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
        const analise = typeof analiseCargas === 'function' ? analiseCargas() : '';
        if(mi && mb){
          mi.innerHTML = `<h3>Suas cargas</h3>
            <div class="mt356-cargas">${analise || '<p class="mt-muted">Ainda sem séries suficientes para analisar.</p>'}</div>
            <button type="button" class="btn btn-primary btn-block" style="margin-top:12px" onclick="openProgressaoCargas()">Ver progressão das cargas</button>
            <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button>`;
          mb.classList.add('on'); return;
        }
        if(typeof openProgressaoCargas === 'function') openProgressaoCargas();
        return;
      }
      if(destino === 'corrida' && typeof openRunPainel === 'function'){ openRunPainel(); return; }
      if(destino === 'retomada' && typeof window.mt36PlanoRetomada === 'function'){ window.mt36PlanoRetomada(); return; }
      if(destino === 'ajuste' && typeof mt353VerAjuste === 'function'){ mt353VerAjuste(); return; }
      if(typeof mt353ResumoSemana === 'function'){ mt353ResumoSemana(); return; }
    }catch(e){ console.log('clique destino:', e); }
  };
  try{ mtPergunta = window.mtPergunta; }catch(e){}
  window.mt356Pergunta = window.mtPergunta;

  // ---------- configurações: escolher não sai do contexto ----------
  function cfgAberta(){
    const cv = document.getElementById('cfg-vista');
    return !!(cv && !cv.hidden);
  }
  function cfgSecAtual(){
    const cv = document.getElementById('cfg-vista');
    return (cv && cv.dataset && cv.dataset.sec) || null;
  }
  function restaurarCfg(sec, scrollY){
    try{
      if(typeof pfVista === 'function') pfVista('cfg');
      if(sec && typeof cfgIr === 'function') cfgIr(sec, true);
      deduplicarCfg();
      if(scrollY != null) window.scrollTo(0, scrollY);
    }catch(e){}
  }
  let ficarCfg = null; // {sec, scrollY, ate}
  function armarFicar(){
    if(cfgAberta()) ficarCfg = { sec:cfgSecAtual(), scrollY:window.scrollY, ate:Date.now() + 12000 };
  }
  if(typeof window.switchModule === 'function'){
    const _sw = window.switchModule;
    window.switchModule = function(to){
      if(cfgAberta() && (to === 'lift' || to === 'run')){
        const sec = cfgSecAtual(), y = window.scrollY;
        try{
          state.active = to;
          state.prefs = state.prefs || {};
          state.prefs.modManual = to;
          try{ state.prefs.modManualEm = chaveDia(new Date()); }catch(e){}
          saveData();
          if(typeof renderProfile === 'function') renderProfile();
        }catch(e){}
        restaurarCfg(sec, y);
        if(typeof toast === 'function')
          toast(to === 'run' ? 'Corrida selecionada' : 'Musculação selecionada');
        return;
      }
      return _sw.apply(this, arguments);
    };
    try{ switchModule = window.switchModule; }catch(e){}
  }
  ['quickChangeEquip', 'quickChangeTerrain', 'savePain', 'clearPain',
   'setRotina', 'saveProfileEdit', 'cancelRunPlan'].forEach(nome => {
    if(typeof window[nome] !== 'function') return;
    const orig = window[nome];
    window[nome] = function(){ armarFicar(); return orig.apply(this, arguments); };
  });
  // toque explícito na barra inferior cancela o "ficar"
  document.addEventListener('click', e => {
    if(e.target && e.target.closest && e.target.closest('.tab')) ficarCfg = null;
  }, true);

  // ---------- piscadas: mesma aba/tela sem flash nem salto ----------
  if(typeof window.showScreen === 'function'){
    const _show = window.showScreen;
    window.showScreen = function(id){
      const el = document.getElementById(id);
      if(el && el.classList.contains('active')) return; // já está nela
      return _show.apply(this, arguments);
    };
    try{ showScreen = window.showScreen; }catch(e){}
  }
  if(typeof window.goTab === 'function'){
    const _go = window.goTab;
    window.goTab = function(tab){
      // escolha dentro das configurações não joga para o Início/Treinos
      if(ficarCfg && Date.now() < ficarCfg.ate && cfgAberta() &&
         ['home', 'sessions', 'profile'].includes(tab)){
        const f = ficarCfg; ficarCfg = null;
        try{ if(typeof renderProfile === 'function') renderProfile(); }catch(e){}
        restaurarCfg(f.sec, f.scrollY);
        return;
      }
      const atual = state && state.ui && state.ui.tab;
      if(tab === atual){
        const y = window.scrollY;
        document.documentElement.classList.add('mt356-sem-anim');
        const r = _go.apply(this, arguments);
        requestAnimationFrame(() => {
          window.scrollTo(0, y);
          setTimeout(() => document.documentElement.classList.remove('mt356-sem-anim'), 60);
        });
        return r;
      }
      return _go.apply(this, arguments);
    };
    try{ goTab = window.goTab; }catch(e){}
  }
  // modal: trocar de conteúdo não fecha antes (corrida do history.back)
  function corrigirOnclicks(raiz){
    (raiz || document).querySelectorAll('[onclick]').forEach(el => {
      const oc = el.getAttribute('onclick') || '';
      if(/closeModal\(\);\s*(open|mt355|mt356)/.test(oc) && !/closeModal\(\);\s*if\(/.test(oc))
        el.setAttribute('onclick', oc.replace(/closeModal\(\);\s*/, ''));
      if(/Personalizar/.test(el.textContent || '') && /goTab\(/.test(oc))
        el.setAttribute('onclick', 'closeModal()');
    });
  }

  // ---------- diagnóstico de vídeos: classificação nova ----------
  try{
    if(typeof MT355 !== 'undefined' && MT355.videoStatus){
      MT355.videoStatus = MT356.videoStatus;
    }
  }catch(e){}

  // ---------- manutenção leve (sem interval novo pesado) ----------
  function manutencao(){
    try{ garantirSessaoUI(); }catch(e){}
    try{ deduplicarCfg(); }catch(e){}
    try{ ajustarTelaSom(); }catch(e){}
    try{ corrigirOnclicks(document.getElementById('modal-inner')); }catch(e){}
    try{ garantirVideoRegistro(); }catch(e){}
    try{ // linha "Semana:" sempre com o fechamento real e o link (sem corrida de render)
      const el = document.querySelector('.mt354-semana');
      if(el && !/Fechamento da semana/.test(el.textContent) &&
         typeof window.mt355Fechamento === 'function'){
        const f = window.mt355Fechamento();
        el.innerHTML = '<b>Semana:</b> ' + esc(f.decisao.texto) +
          ' <button type="button" class="mt355-link" onclick="mt353ResumoSemana()">Fechamento da semana</button>';
      }
    }catch(e){}
  }
  if(typeof mtGancho === 'function'){
    ['renderSessions', 'renderHome', 'renderProfile', 'renderPerf', 'goTab', 'cfgIr', 'openSomFim',
     'openSetLog', 'renderSetLogModal', 'selectSession']
      .forEach(n => { try{ mtGancho(n, { depois(){ mtLogo(manutencao, 90); } }); }catch(e){} });
  }
  setTimeout(manutencao, 600);
  try{ // a linha "Semana:" é reescrita por intervalos antigos: mantém a leitura real
    const alvo = document.getElementById('scr-sessions');
    if(alvo && typeof MutationObserver !== 'undefined'){
      let agendado = false;
      new MutationObserver(ms => {
        if(agendado || ms.every(m => { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; return e && e.closest('[class*="tr-anda"]'); })) return;   // RC 36.26: o relógio do treino anda a cada segundo e não pede manutenção
        agendado = true;
        setTimeout(() => { agendado = false; manutencao(); }, 250);
      }).observe(alvo, { childList:true, subtree:true });
    }
  }catch(e){}
  window.MT356 = MT356;
  window.mt356Manutencao = manutencao;
})();
