// ============================================================================================
// RC 35.1 — descanso: notificação do sistema como caminho principal de vibração.
//
// Evidência no Moto Edge 60 Fusion do Marcelo: navigator.vibrate é aceito pelo
// navegador, mas ele não sente; já "Enviar notificação de teste" aparece na barra
// e vibra. Na RC35, porém, o fim real com o app visível mandava a notificação
// silenciosa (mt32DecisaoFim: notifVibrar só escondido) e dependia justamente do
// navigator.vibrate. Esta camada substitui EXPLICITAMENTE o fim do descanso
// (window.restTermina) para não deixar RC32/RC33 e RC35.1 competindo: som,
// toast, flash visual e parada do cronômetro são preservados aqui; a decisão
// antiga de notificação não roda mais neste caminho. Comunidade continua na RC32.
//
// Também cria a notificação persistente silenciosa do cronômetro (tag própria,
// horário exato de término, ações Abrir/+30s/Pular quando o aparelho suporta) e,
// só com feature detection real, agenda a final com Notification Triggers ao
// minimizar. Sem servidor de push: app removido dos recentes/reiniciado não tem
// garantia — a tela de som e o relatório dizem isso em linguagem simples.
// Núcleo puro (MT351) testável em Node: testes/rc351-descanso.test.js.
// ============================================================================================
const MT351_PADRAO_VIBRACAO = [450, 150, 450, 150, 650];
const MT351_JANELA_VOLTA_MS = 5 * 60000;      // voltou até 5 min depois: ainda avisa uma vez
const MT351_SOM_RECENTE_MS = 15000;           // som imediato só se não voltou muito depois
const MT351_ATUALIZA_CRONO_MS = 15000;        // persistente: marcos de 15 s, nunca a cada segundo
const MT351_TAG_CRONO = 'mt-descanso-cronometro';

function mt351FmtRestante(seg){
  const s = Math.max(0, Math.ceil(+seg || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function mt351HoraTermino(fimEm){
  const d = new Date(+fimEm || 0);
  const p = n => String(n).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}
function mt351Acoes(maxActions, tipo){
  const todas = tipo === 'cronometro'
    ? [{ action:'abrir', title:'Abrir' }, { action:'mais30', title:'+30s' }, { action:'pular', title:'Pular' }]
    : [{ action:'abrir', title:'Abrir' }];
  const max = Math.max(0, Math.floor(+maxActions || 0));
  return todas.slice(0, max);
}
function mt351TagFinal(fimEm, teste){
  return teste ? 'mt-descanso-teste' : 'mt-descanso-fim-' + String(Math.round(+fimEm || 0));
}
// Payload essencial único do fim real e do teste: é o caminho que vibrou no aparelho.
function mt351PayloadFinal(o){
  o = o || {};
  const nome = String(o.nome || '').trim();
  const serie = +o.proximaSerie > 0 ? Math.floor(+o.proximaSerie) : 0;
  const corpo = o.teste
    ? 'Notificação de teste do MetaTreino — é assim que o fim do descanso chega, com vibração forte.'
    : (nome
        ? 'Hora da próxima série' + (serie ? ' (' + serie + 'ª)' : '') + ' de ' + nome + '.'
        : 'Hora da próxima série.');
  const opcoes = {
    body: corpo,
    tag: mt351TagFinal(o.fimEm, !!o.teste),
    renotify: o.renotify == null ? true : !!o.renotify,
    silent: false,
    vibrate: MT351_PADRAO_VIBRACAO.slice(),
    requireInteraction: true,
    timestamp: +o.fimEm || Date.now(),
    data: { url:'./', tipo: o.teste ? 'descanso-teste' : 'descanso-fim',
            fimEm:+o.fimEm || 0, nome:nome }
  };
  if(o.icone){ opcoes.icon = o.icone; opcoes.badge = String(o.icone).replace('icon-512.png', 'icon-aviso-96.png'); }
  const acoes = mt351Acoes(o.maxActions, 'fim');
  if(acoes.length) opcoes.actions = acoes;
  return { titulo:'Descanso acabou', opcoes };
}
function mt351PayloadCronometro(o){
  o = o || {};
  const nome = String(o.nome || '').trim();
  const restante = mt351FmtRestante(o.restanteSeg);
  const corpo = o.pausado
    ? 'Pausado com ' + restante + ' restantes' + (nome ? ' · ' + nome : '') + '. Toque para abrir o MetaTreino.'
    : 'Faltam ' + restante + ' · termina às ' + mt351HoraTermino(o.fimEm) +
      (nome ? ' · ' + nome : '') + '. Toque para abrir o MetaTreino.';
  const opcoes = {
    body: corpo,
    tag: MT351_TAG_CRONO,
    renotify: false,
    silent: true,
    requireInteraction: true,
    timestamp: +o.agora || Date.now(),
    data: { url:'./', tipo:'descanso-cronometro', fimEm:+o.fimEm || 0, nome:nome,
            pausado:!!o.pausado }
  };
  if(o.icone){ opcoes.icon = o.icone; opcoes.badge = String(o.icone).replace('icon-512.png', 'icon-aviso-96.png'); }
  const acoes = mt351Acoes(o.maxActions, 'cronometro');
  if(acoes.length) opcoes.actions = acoes;
  return { titulo: o.pausado ? 'Descanso pausado' : 'Descanso em andamento', opcoes };
}
// Decisão do fim: com permissão e "Vibrar" ligado, a notificação vibra SEMPRE,
// visível ou escondido. navigator.vibrate vira reserva (sem permissão/falha),
// para não duplicar o buzz onde ele já funciona.
function mt351DecisaoFim(o){
  const nao = { notificar:false, vibrarReserva:false, guardarPendente:false, motivo:'' };
  if(!o || !o.ligado) return Object.assign(nao, { motivo:'vibracao-desligada' });
  const atraso = +o.atrasoMs;
  if(!(atraso >= 0)) return Object.assign(nao, { motivo:'ainda-nao-acabou' });
  if(+o.jaAvisadoFimEm && +o.jaAvisadoFimEm === +o.fimEm)
    return Object.assign(nao, { motivo:'ja-avisado' });
  if(atraso >= MT351_JANELA_VOLTA_MS) return Object.assign(nao, { motivo:'tarde-demais' });
  const perm = o.permissao === 'granted';
  return { notificar:perm, vibrarReserva:!perm,
           guardarPendente:!perm && !o.visivel,
           motivo: perm ? 'notificacao-vibrante' : 'sem-permissao' };
}
function mt351DeveAvisarAoVoltar(fimEm, agora, jaAvisadoFimEm, ligado){
  if(!ligado || !fimEm) return false;
  if(+jaAvisadoFimEm === +fimEm) return false;
  const atraso = (agora == null ? Date.now() : agora) - fimEm;
  return atraso >= 0 && atraso < MT351_JANELA_VOLTA_MS;
}
function mt351DeveAtualizarCronometro(ultimaEm, agora, forcar){
  if(forcar) return true;
  return (agora == null ? Date.now() : agora) - (+ultimaEm || 0) >= MT351_ATUALIZA_CRONO_MS;
}
function mt351CronometroLigado(registro){ return registro !== '0'; }   // padrão: ligado
function mt351SuporteTrigger(env){
  return !!(env && env.timestampTrigger && env.showTrigger);
}
// Intenção vinda da notificação sem página viva: só vale para o descanso exato
// que gerou a notificação e ainda válido (rodando ou pausado).
function mt351IntencaoValida(acao, fimIntencao, guardado, agora){
  if(acao !== 'mais30' && acao !== 'pular') return false;
  if(!guardado || +guardado.fim !== +fimIntencao) return false;
  if(guardado.pausa != null) return +guardado.pausa > 0;
  return +guardado.fim > (agora == null ? Date.now() : agora);
}

const MT351 = { PADRAO_VIBRACAO:MT351_PADRAO_VIBRACAO, JANELA_VOLTA_MS:MT351_JANELA_VOLTA_MS,
  SOM_RECENTE_MS:MT351_SOM_RECENTE_MS, ATUALIZA_CRONO_MS:MT351_ATUALIZA_CRONO_MS,
  TAG_CRONO:MT351_TAG_CRONO, fmtRestante:mt351FmtRestante, horaTermino:mt351HoraTermino,
  acoes:mt351Acoes, tagFinal:mt351TagFinal, payloadFinal:mt351PayloadFinal,
  payloadCronometro:mt351PayloadCronometro, decisaoFim:mt351DecisaoFim,
  deveAvisarAoVoltar:mt351DeveAvisarAoVoltar,
  deveAtualizarCronometro:mt351DeveAtualizarCronometro,
  cronometroLigado:mt351CronometroLigado, suporteTrigger:mt351SuporteTrigger,
  intencaoValida:mt351IntencaoValida };
if(typeof window !== 'undefined') window.MT351 = MT351;
if(typeof module !== 'undefined' && module.exports) module.exports = MT351;

// ============================================================================================
// Ligação com o app (só no navegador). Em Node, nada abaixo roda.
// ============================================================================================
if(typeof window !== 'undefined' && typeof document !== 'undefined') (function(){
  const ls = (k, v)=>{ try{
    if(v === undefined) return localStorage.getItem(k);
    if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  }catch(e){ return null; } };
  const esc = s=> (typeof mtEsc === 'function') ? mtEsc(s) : String(s == null ? '' : s);
  const avisa = t=>{ try{ if(typeof toast === 'function') toast(t); }catch(e){} };
  const el = id=> document.getElementById(id);

  function permissao(){
    if(!('Notification' in window) || !('serviceWorker' in navigator)) return 'sem-suporte';
    return Notification.permission || 'default';
  }
  function vibrarLigado(){
    try{ return typeof restVibrarLigado === 'function' ? !!restVibrarLigado()
      : ls('mt_descanso_vibrar') !== '0'; }catch(e){ return true; }
  }
  function cronoLigado(){ if(window.mtGuarda && mtGuarda.ativo()) return false;   // 2027.5: o controle de mídia já fica na barra
    return mt351CronometroLigado(ls('mt_descanso_notif_cronometro')); }
  function icone(){ try{ return new URL('./icon-512.png', document.baseURI).href; }
    catch(e){ return 'icon-512.png'; } }
  function suporteTrigger(){
    return mt351SuporteTrigger({
      timestampTrigger: typeof window.TimestampTrigger === 'function',
      showTrigger: ('Notification' in window) && !!window.Notification.prototype &&
        ('showTrigger' in window.Notification.prototype)
    });
  }
  function rodando(){ return typeof restTimerInt !== 'undefined' && !!restTimerInt; }
  function pausado(){ return typeof restPausaRestante !== 'undefined' && restPausaRestante != null; }
  function fimAtual(){ return typeof restFimEm !== 'undefined' ? +restFimEm || 0 : 0; }
  function nomeAtual(){ return typeof restNomeEx !== 'undefined' ? String(restNomeEx || '') : ''; }
  function proximaSerie(nome){
    try{
      if(typeof curLog === 'undefined' || !curLog || !curLog.entry) return 0;
      if(nome && curLog.exName && curLog.exName !== nome) return 0;
      const feitas = Array.isArray(curLog.feitas) ? curLog.feitas : [];
      const i = (curLog.entry.sets || []).findIndex((_, k)=> !feitas[k]);
      return i >= 0 ? i + 1 : 0;
    }catch(e){ return 0; }
  }

  // ---------- envio serializado + diagnóstico honesto ----------
  let fila = Promise.resolve();
  function enfileira(fn){
    const p = fila.then(fn, fn);
    fila = p.catch(()=>{});
    return p;
  }
  async function registroSW(){
    return window.mtAvisoReg();   // RC 36.61: um caminho só, na parte rc32
  }
  function registraEnvio(tipo, ok, erro){
    ls('mt351_notif_ultimo', JSON.stringify({ tipo:tipo, ok:!!ok, em:Date.now(),
      erro: erro ? String((erro && erro.message) || erro).slice(0, 120) : '' }));
  }
  async function mostrar(titulo, opcoes, tipo){
    if(permissao() !== 'granted'){ registraEnvio(tipo, false, 'sem permissão'); return false; }
    return enfileira(async ()=>{
      try{
        const reg = await registroSW();
        await reg.showNotification(titulo, opcoes);
        registraEnvio(tipo, true);
        return true;
      }catch(e){ registraEnvio(tipo, false, e); return false; }
    });
  }
  async function fecharTag(tag, tipo, incluirAgendada){
    if(!('serviceWorker' in navigator)) return false;
    return enfileira(async ()=>{
      try{
        // fechar não cria nada: olha só os service workers que já existem (o principal e o de avisos)
        let lista = [];
        for(const reg of await navigator.serviceWorker.getRegistrations()){
          if(typeof reg.getNotifications !== 'function') continue;
          try{ lista = lista.concat(await reg.getNotifications(incluirAgendada ? { tag:tag, includeTriggered:true } : { tag:tag })); }
          catch(e){ try{ lista = lista.concat(await reg.getNotifications({ tag:tag })); }catch(x){} }
        }
        (lista || []).forEach(n=>{ try{ n.close(); }catch(e){} });
        return true;
      }catch(e){ if(tipo) registraEnvio(tipo, false, e); return false; }
    });
  }
  // 2027.2.7: cada fim de descanso tem etiqueta própria, e os antigos ficavam na barra (um treino deixava mais de dez iguais).
  // Agora só existe um: o anterior sai quando chega outro, quando começa novo descanso ou quando o aluno volta ao app.
  async function fechaFinais(){
    if(!('serviceWorker' in navigator)) return false;
    return enfileira(async ()=>{
      try{
        for(const reg of await navigator.serviceWorker.getRegistrations()){
          if(typeof reg.getNotifications !== 'function') continue;
          (await reg.getNotifications()).forEach(n=>{ if(String(n.tag || '').startsWith('mt-descanso-fim-')) try{ n.close(); }catch(e){} });
        }
        return true;
      }catch(e){ return false; }
    });
  }
  async function payloadComAcoes(monta){
    let max = 0;
    try{ const reg = await registroSW(); max = +reg.maxActions || 0; }catch(e){}
    return monta(max);
  }

  // ---------- notificação persistente do cronômetro ----------
  let cronoUltimaEm = 0, cronoUltimoFim = 0, cronoUltimoPausado = null;
  async function sincronizaCronometro(motivo, forcar){
    try{
      if(!rodando() || !cronoLigado()){
        cronoUltimaEm = 0; cronoUltimoFim = 0; cronoUltimoPausado = null;
        if(!cronoLigado() || !rodando()) await fecharTag(MT351_TAG_CRONO);
        return false;
      }
      if(permissao() !== 'granted') return false;
      const fim = fimAtual(), pz = pausado();
      const mudou = fim !== cronoUltimoFim || pz !== cronoUltimoPausado;
      if(!mt351DeveAtualizarCronometro(cronoUltimaEm, Date.now(), !!(forcar || mudou))) return false;
      const p = await payloadComAcoes(max => mt351PayloadCronometro({
        nome:nomeAtual(), fimEm:fim, restanteSeg:restRestante(), pausado:pz,
        maxActions:max, icone:icone(), agora:Date.now() }));
      const ok = await mostrar(p.titulo, p.opcoes, 'cronometro');
      if(ok){ cronoUltimaEm = Date.now(); cronoUltimoFim = fim; cronoUltimoPausado = pz; }
      return ok;
    }catch(e){ registraEnvio('cronometro', false, e); return false; }
  }
  function fechaCronometro(){
    cronoUltimaEm = 0; cronoUltimoFim = 0; cronoUltimoPausado = null;
    return fecharTag(MT351_TAG_CRONO);   // fechar não é envio: não polui o diagnóstico
  }

  // ---------- Notification Triggers (só com suporte real, ao minimizar) ----------
  let triggerFim = 0, triggerPossivelFim = 0;
  async function agendaTrigger(motivo){
    try{
      if(!suporteTrigger() || permissao() !== 'granted' || !vibrarLigado()) return false;
      if(!rodando() || pausado() || document.visibilityState === 'visible') return false;
      const fim = fimAtual();
      if(!fim || fim <= Date.now() + 1000 || triggerFim === fim) return false;
      const p = await payloadComAcoes(max => mt351PayloadFinal({
        nome:nomeAtual(), proximaSerie:proximaSerie(nomeAtual()), fimEm:fim,
        maxActions:max, icone:icone(), renotify:false }));
      p.opcoes.showTrigger = new window.TimestampTrigger(fim);
      const ok = await mostrar(p.titulo, p.opcoes, 'agendamento');
      if(ok){ triggerFim = fim; triggerPossivelFim = fim; }
      return ok;
    }catch(e){ registraEnvio('agendamento', false, e); return false; }
  }
  async function cancelaTrigger(fim){
    const alvo = +fim || triggerFim;
    if(!alvo) return false;
    if(triggerFim === alvo) triggerFim = 0;
    // triggerPossivelFim fica: se o cancelamento não alcançar a agendada, a
    // final da página usa renotify=false e não vibra duas vezes.
    if(alvo <= Date.now()) return false;
    return fecharTag(mt351TagFinal(alvo, false), 'agendamento-cancelar', true);
  }

  // ---------- fim do descanso (substitui RC32/RC33 neste caminho) ----------
  let finalizando = false;
  async function enviaFinal(c, opcoesExtra){
    const p = await payloadComAcoes(max => mt351PayloadFinal(Object.assign({
      nome:c.nome, proximaSerie:c.proximaSerie || 0, fimEm:c.fimEm, teste:!!c.teste,
      maxActions:max, icone:icone() }, opcoesExtra || {})));
    return mostrar(p.titulo, p.opcoes, c.teste ? 'teste' : 'fim');
  }
  function vibraReserva(){
    try{ if(navigator.vibrate) navigator.vibrate([1200, 250, 1200]);   // 2027.5: acima de 1 s o Android não depende do Feedback tátil
     }catch(e){}
  }
  window.restTermina = function(){
    const fimEm = fimAtual(), nome = nomeAtual();
    const atrasoMs = fimEm ? Date.now() - fimEm : -1;
    const ligado = vibrarLigado(), visivel = document.visibilityState === 'visible';
    const serie = proximaSerie(nome);
    const jaAgendado = !!(typeof restSomAgendado !== 'undefined' && restSomAgendado &&
      typeof restAudioCtx !== 'undefined' && restAudioCtx && restAudioCtx.state === 'running' &&
      Math.abs(restSomAgendado.fim - fimEm) < 50);
    try{ restSomAgendado = null; }catch(e){}   // som agendado continua tocando
    finalizando = true;
    try{ stopRestTimer(); } finally { finalizando = false; }
    const recenteSom = atrasoMs >= 0 && atrasoMs < MT351_SOM_RECENTE_MS;
    if(recenteSom && !(typeof restMuted !== 'undefined' && restMuted) && !jaAgendado){
      try{ playRestBeep(true); }catch(e){}
    }
    try{
      const flash = document.createElement('div');
      flash.className = 'mt33-fim-flash'; flash.setAttribute('aria-hidden', 'true');
      document.body.appendChild(flash);
      setTimeout(()=>flash.remove(), 1600);
    }catch(e){}
    avisa(atrasoMs < MT351_JANELA_VOLTA_MS
      ? 'Descanso acabou — próxima série!'
      : 'O descanso já terminou. Vamos para a próxima série!');
    fechaCronometro();
    const d = mt351DecisaoFim({ atrasoMs:atrasoMs, ligado:ligado, permissao:permissao(),
      visivel:visivel, fimEm:fimEm, jaAvisadoFimEm:+ls('mt351_descanso_avisado') || 0 });
    if(d.motivo === 'tarde-demais' || d.motivo === 'vibracao-desligada' || d.motivo === 'ja-avisado'){
      ls('mt351_descanso_pendente', null); ls('mt32_descanso_pendente', null);
      triggerFim = 0; triggerPossivelFim = 0;
      return;
    }
    if(d.guardarPendente)
      ls('mt351_descanso_pendente', JSON.stringify({ fimEm:fimEm, nome:nome, proximaSerie:serie }));
    if(d.vibrarReserva) vibraReserva();
    if(d.notificar){
      const renotify = triggerPossivelFim !== fimEm;
      if(renotify) fechaFinais();
      enviaFinal({ fimEm:fimEm, nome:nome, proximaSerie:serie }, { renotify:renotify }).then(ok=>{
        if(ok){
          ls('mt351_descanso_avisado', String(fimEm));
          ls('mt351_descanso_pendente', null); ls('mt32_descanso_pendente', null);
        }else{
          vibraReserva();   // notificação falhou: reserva imediata
          if(document.visibilityState !== 'visible')
            ls('mt351_descanso_pendente', JSON.stringify({ fimEm:fimEm, nome:nome, proximaSerie:serie }));
        }
      });
    }
    triggerFim = 0; triggerPossivelFim = 0;
  };

  // voltou/reabriu com um fim que ninguém avisou: avisa uma vez, até 5 min depois.
  let avisandoPendente = false;
  async function avisarPendente(){
    if(avisandoPendente) return;
    avisandoPendente = true;
    try{
      let bruto = ls('mt351_descanso_pendente');
      if(!bruto && ls('mt32_descanso_pendente')){
        bruto = ls('mt32_descanso_pendente');       // migra o pendente da RC35
        ls('mt351_descanso_pendente', bruto); ls('mt32_descanso_pendente', null);
      }
      if(!bruto) return;
      const p = JSON.parse(bruto);
      const fimEm = +p.fimEm || 0;
      if(rodando() && fimAtual() === fimEm && fimEm > Date.now()) return;   // ainda não acabou
      if(!mt351DeveAvisarAoVoltar(fimEm, Date.now(), +ls('mt351_descanso_avisado') || 0, vibrarLigado())){
        if(Date.now() - fimEm >= MT351_JANELA_VOLTA_MS || !vibrarLigado()){
          ls('mt351_descanso_pendente', null); fechaCronometro();
        }
        return;
      }
      ls('mt351_descanso_pendente', null);
      fechaCronometro();
      avisa('Descanso acabou — próxima série!');
      let ok = false;
      if(permissao() === 'granted')
        ok = await enviaFinal({ fimEm:fimEm, nome:p.nome || '', proximaSerie:p.proximaSerie || 0 });
      if(ok) ls('mt351_descanso_avisado', String(fimEm));
      else vibraReserva();
    }catch(e){} finally { avisandoPendente = false; }
  }

  // ---------- teste e permissão: mesmo payload essencial do fim real ----------
  window.mt32TestarNotificacao = async function(){
    const ok = await enviaFinal({ fimEm:Date.now(), nome:'', teste:true });
    avisa(ok ? 'Notificação de teste enviada — ela vibra do mesmo jeito que o fim do descanso.'
             : permissao() !== 'granted' ? 'As notificações do MetaTreino não estão permitidas neste aparelho.'
             : 'A permissão está certa, mas o aparelho recusou o aviso. O motivo está logo abaixo do botão.');
    try{ const r = el('mt359-ult'); if(r) r.innerHTML = window.mt351Ultimo(); }catch(e){}
    try{ if(typeof openSomFim === 'function' && el('mt32-som-extra')) openSomFim(); }catch(e){}
    return ok;
  };
  window.mt32PedirPermissao = async function(){
    const p = permissao();
    if(p === 'sem-suporte'){ avisa('Este navegador não oferece notificações do sistema para o MetaTreino.'); return p; }
    if(p === 'denied'){
      avisa('As notificações estão bloqueadas para o MetaTreino. Libere nas configurações do navegador (cadeado ao lado do endereço › Notificações) e volte aqui.');
      return p;
    }
    let r = p;
    try{ r = await Notification.requestPermission(); }catch(e){ r = permissao(); }
    if(r === 'granted'){
      await window.mt32TestarNotificacao();
      if(rodando()) sincronizaCronometro('permissao', true);
      try{ if(typeof window.mt32ComunidadeChecar === 'function') window.mt32ComunidadeChecar('permissao'); }catch(e){}
    }else if(r === 'denied'){
      avisa('Notificações bloqueadas. O fim do descanso continua avisando pelo som, pela vibração do navegador e pela tela.');
    }
    try{ if(typeof mt359ConfigNotificacoes === 'function') mt359ConfigNotificacoes(); }catch(e){}
    return r;
  };
  window.mt351SetCronometroNotif = function(on){
    ls('mt_descanso_notif_cronometro', on ? '1' : '0');
    if(on && rodando()) sincronizaCronometro('interruptor', true);
    if(!on) fechaCronometro();
    try{ if(typeof openSomFim === 'function' && el('mt32-som-extra')) openSomFim(); }catch(e){}
  };

  // ---------- ações da notificação ----------
  function aplicaAcao(acao, fimIntencao){
    try{
      if(acao === 'abrir') return true;
      if(!rodando()) return false;
      const guardado = { fim:fimAtual(), pausa:pausado() ? restPausaRestante : null };
      if(!mt351IntencaoValida(acao, fimIntencao, guardado, Date.now())) return false;
      if(acao === 'mais30'){ restAjusta(30); avisa('Descanso +30s.'); return true; }
      if(acao === 'pular'){ stopRestTimer(); avisa('Descanso encerrado. Bora para a próxima série!'); return true; }
    }catch(e){ console.log('rc35.1 ação:', e); }
    return false;
  }
  window.mt351AplicaAcao = aplicaAcao;
  if('serviceWorker' in navigator && navigator.serviceWorker.addEventListener){
    navigator.serviceWorker.addEventListener('message', e=>{
      const d = e && e.data;
      if(d && d.type === 'mt351-descanso-acao') aplicaAcao(d.action, +d.fimEm || 0);
    });
  }
  // intenção sem página viva: veio na URL, fica guardada na sessão e é consumida
  // uma única vez, só se o descanso exato ainda estiver válido.
  function guardaIntencaoURL(){
    try{
      const u = new URL(location.href);
      const acao = u.searchParams.get('mt351');
      if(acao !== 'mais30' && acao !== 'pular') return;
      sessionStorage.setItem('mt351_intencao', JSON.stringify({
        acao:acao, fimEm:+u.searchParams.get('fim') || 0, em:Date.now() }));
      u.searchParams.delete('mt351'); u.searchParams.delete('fim');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }catch(e){}
  }
  function consomeIntencao(){
    try{
      const bruto = sessionStorage.getItem('mt351_intencao'); if(!bruto) return;
      const i = JSON.parse(bruto);
      if(Date.now() - (+i.em || 0) > 10 * 60000){ sessionStorage.removeItem('mt351_intencao'); return; }
      if(!rodando()){
        let guardado = null;
        try{ guardado = JSON.parse(ls('mt_descanso') || 'null'); }catch(e){}
        if(guardado && mt351IntencaoValida(i.acao, i.fimEm, guardado, Date.now()) &&
           typeof restRetomar === 'function') restRetomar();
      }
      if(rodando() && aplicaAcao(i.acao, i.fimEm)) sessionStorage.removeItem('mt351_intencao');
      else if(!rodando()){
        let guardado = null;
        try{ guardado = JSON.parse(ls('mt_descanso') || 'null'); }catch(e){}
        if(!mt351IntencaoValida(i.acao, i.fimEm, guardado, Date.now()))
          sessionStorage.removeItem('mt351_intencao');
      }
    }catch(e){}
  }

  // ---------- ganchos no cronômetro existente ----------
  if(typeof mtGancho === 'function'){
    mtGancho('startRestTimer', { depois(){
      fechaFinais();
      sincronizaCronometro('inicio', true);
      agendaTrigger('inicio-escondido');
    }});
    mtGancho('stopRestTimer', { depois(){
      if(finalizando) return;   // o fim fecha a persistente e manda a final vibrante
      fechaCronometro();
      cancelaTrigger(triggerFim || fimAtual());
      triggerPossivelFim = 0;
    }});
    let fimAntesAjuste = 0;
    mtGancho('restAjusta', {
      antes(){ fimAntesAjuste = fimAtual(); },
      depois(){
        if(fimAntesAjuste && fimAntesAjuste !== fimAtual()) cancelaTrigger(fimAntesAjuste);
        sincronizaCronometro('ajuste', true);
        agendaTrigger('ajuste-escondido');
      }
    });
    mtGancho('restPausa', { depois(){
      if(pausado()) cancelaTrigger(triggerFim || fimAtual());
      sincronizaCronometro('pausa', true);
      agendaTrigger('retomada-escondida');
    }});
  }
  setInterval(()=>{
    if(rodando()) sincronizaCronometro('marco-15s', false);
  }, 5000);
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState === 'hidden'){
      sincronizaCronometro('minimizou', true);
      agendaTrigger('minimizou');
    }else{
      cancelaTrigger(triggerFim);
      fechaFinais();
      avisarPendente();
      consomeIntencao();
      if(rodando()) sincronizaCronometro('voltou', true);
    }
  });
  window.addEventListener('pagehide', ()=>{
    sincronizaCronometro('pagehide', true);
    agendaTrigger('pagehide');
  });

  // ---------- tela de som/vibração ----------
  function fmtQuando(ts){
    try{ return new Date(ts).toLocaleString('pt-BR',
      { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit' }); }
    catch(e){ return ''; }
  }
  function bloco351HTML(){
    const perm = permissao(), ligado = cronoLigado(), vib = vibrarLigado();
    let ultimo = null;
    try{ ultimo = JSON.parse(ls('mt351_notif_ultimo') || 'null'); }catch(e){}
    const tipos = { fim:'fim do descanso', teste:'teste', cronometro:'cronômetro',
      'cronometro-fechar':'fechar cronômetro', agendamento:'agendamento do fim',
      'agendamento-cancelar':'cancelar agendamento' };
    const ultimoTxt = ultimo
      ? fmtQuando(ultimo.em) + ' — ' + (tipos[ultimo.tipo] || ultimo.tipo) + ': ' +
        (ultimo.ok ? 'envio aceito pelo navegador' : 'falhou' + (ultimo.erro ? ' (' + ultimo.erro + ')' : ''))
      : 'nenhum envio registrado nesta versão';
    const permTxt = { granted:'permitida', denied:'bloqueada',
      default:'ainda não pedida', 'sem-suporte':'sem suporte neste navegador' }[perm] || perm;
    return `<div id="mt351-som-extra" class="mt351-bloco">
      <div class="section-lbl" style="margin:14px 0 6px">Vibração pela notificação (RC 35.1)</div>
      <p class="mt-muted mt351-txt">Em alguns celulares o navegador aceita o pedido de vibração, mas o aparelho não vibra.
      A <b>notificação do sistema</b> é o caminho que vibrou no teste: agora o fim do descanso usa essa mesma
      notificação, com padrão forte e repetido, com o app aberto ou minimizado — desde que as notificações estejam permitidas
      e “Vibrar” esteja ligado.</p>
      <label class="mt351-toggle">
        <input type="checkbox" ${ligado ? 'checked' : ''} onchange="mt351SetCronometroNotif(this.checked)">
        <span><b>Notificação do cronômetro</b><small>Silenciosa durante o descanso, com o horário exato de término e ações Abrir, +30s e Pular quando o aparelho oferece. Ao minimizar, ela continua na barra de notificações.</small></span>
      </label>
      <p class="mt-muted mt351-txt">${vib
        ? 'Com “Vibrar” ligado, o fim manda a notificação vibrante. A notificação do cronômetro, durante a contagem, nunca vibra.'
        : '“Vibrar” está desligado: o fim <b>não</b> manda notificação vibrante. A notificação silenciosa do cronômetro continua só se o interruptor acima estiver ligado.'}</p>
      <div class="mt351-diag">
        <div><span>Permissão de notificação</span><b>${esc(permTxt)}</b></div>
        <div><span>Cronômetro na barra</span><b>${ligado ? 'ligado' : 'desligado'}</b></div>
        <div><span>Agendamento pelo sistema</span><b>${suporteTrigger() ? 'disponível neste navegador' : 'não disponível neste navegador'}</b></div>
        <div><span>Último envio de notificação</span><b>${esc(ultimoTxt)}</b></div>
      </div>
      <p class="mt-muted mt351-txt">O envio aceito <b>não confirma que o motor vibrou</b> — quem confirma é você sentindo o aparelho.
      Limite real: se o app for removido dos recentes ou o celular reiniciar, o navegador pode não entregar o fim;
      o MetaTreino não usa servidor de push. Com o app aberto ou minimizado, o aviso é pelo caminho da notificação de teste.</p>
    </div>`;
  }
  // resultado do último envio, em linguagem simples, embaixo do botão de teste
  window.mt351Ultimo = function(){
    let u = null; try{ u = JSON.parse(ls('mt351_notif_ultimo') || 'null'); }catch(e){} if(!u || !u.em) return '';
    return u.ok ? 'Último aviso enviado em ' + esc(fmtQuando(u.em)) + '.' : 'Último envio falhou em ' + esc(fmtQuando(u.em)) + (u.erro ? '. Motivo: ' + esc(u.erro) : '') + '.';
  };
  function desenhaBloco351(){
    try{
      const extra = el('mt32-som-extra'); if(!extra) return;
      const velho = el('mt351-som-extra');
      if(velho) velho.outerHTML = bloco351HTML();
      else extra.insertAdjacentHTML('beforeend', bloco351HTML());
      // corrige o texto antigo que dizia que "Sem vibrar" desliga toda notificação:
      // desliga a final vibrante; a silenciosa segue o interruptor próprio.
      [...extra.querySelectorAll('p')].forEach(p=>{
        if(p.textContent.includes('Limite real:') && p.textContent.includes('também desliga'))
          p.innerHTML = 'Limite real: com o app <b>totalmente fechado</b> (removido dos recentes ou celular reiniciado), ' +
            'o navegador pode não entregar o aviso — o MetaTreino não usa servidor de push. Com o app aberto ou minimizado, ' +
            'o fim chega pela notificação do sistema. “Sem vibrar” desliga a notificação vibrante do fim; a silenciosa do ' +
            'cronômetro segue o interruptor próprio aqui embaixo.';
      });
    }catch(e){ console.log('rc35.1 som:', e); }
  }
  if(false) mtGancho('openSomFim', { depois(){   // RC 36.61: notificações ficam só em Notificações
    mtLogo(desenhaBloco351, 90);   // depois dos blocos RC32/RC33
  }});

  // ---------- abertura: pendente, intenção, persistente órfã ----------
  guardaIntencaoURL();
  try{
    const guardado = JSON.parse(ls('mt_descanso') || 'null');
    if(guardado && guardado.pausa == null && +guardado.fim > 0 && +guardado.fim <= Date.now()){
      // terminou com o app fechado/minimizado e ninguém avisou: pendente p/ avisar ao abrir
      if(mt351DeveAvisarAoVoltar(+guardado.fim, Date.now(),
           +ls('mt351_descanso_avisado') || 0, vibrarLigado()) && !ls('mt351_descanso_pendente'))
        ls('mt351_descanso_pendente', JSON.stringify(
          { fimEm:+guardado.fim, nome:guardado.nome || '', proximaSerie:0 }));
      ls('mt_descanso', null);
      fechaCronometro();
    }else if(!guardado && !rodando()){
      fechaCronometro();   // persistente órfã de um descanso que já acabou
    }
  }catch(e){}
  setTimeout(()=>{ avisarPendente(); consomeIntencao(); }, 1200);
  setTimeout(consomeIntencao, 3500);
  window.mt351SincronizaCronometro = sincronizaCronometro;
  window.mt351AvisarPendente = avisarPendente;
})();
