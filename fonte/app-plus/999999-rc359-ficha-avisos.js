// =====================================================================
// RC 35.9 — volta da ficha antiga + notificações com parcimônia.
// Marcelo rejeitou o vídeo dentro do registro (35.4–35.8) e a repetição
// de avisos. Esta camada, sem apagar dados nem recursos:
//  1. Vídeo/Como fazer só FORA do registro: o cartão abre a ficha antiga
//     (vídeo grande no topo, músculos com desenho do corpo, execução,
//     dicas e erro comum). Registrar é só registrar séries.
//  2. Um fato, um aviso: prontidão fica no card da Home; resumo/foto/
//     observação genérica saem do sino; sessão e cronômetro de descanso
//     não ficam na barra; descanso só avisa no fim; comunidade agrupa;
//     conquista aparece uma vez, agrupada. Botão só com destino exato.
// Núcleo puro MT359 testável em Node: testes/rc359-ficha-avisos.test.js.
// =====================================================================

function mt359Dia0(t){
  const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime();
}
function mt359NormalizarConfig(bruto, legado){
  const b = (bruto && typeof bruto === 'object') ? bruto : {};
  const l = legado || {};
  const bool = (v, padrao) => typeof v === 'boolean' ? v : padrao;
  return {
    descanso: bool(b.descanso, l.descanso !== false),
    treinoDia: bool(b.treinoDia, true),
    comunidade: bool(b.comunidade, true),
    conquistas: bool(b.conquistas, true),
    treinos: bool(b.treinos, true),        // RC 36: treino não registrado, pausa e semana
    assistente: bool(b.assistente, true)   // RC 36: propostas do Meta Assistente
  };
}
function mt359ChaveFato(tipo, contexto, agora){
  return String(tipo || 'aviso') + ':' + mt359Dia0(agora) + ':' + String(contexto || '');
}
// Classificação do que pode virar notificação do SISTEMA. Lista permitida:
// o resto (sessão, cronômetro, prontidão, resumo, Premium, tema, vídeo,
// dupla, fechamento) já tem lugar dentro do app e não vai para a barra.
function mt359ClassificarSistema(titulo, opcoes){
  const o = opcoes || {};
  const tag = String(o.tag || '');
  const tipo = String((o.data && o.data.tipo) || '');
  const t = String(titulo || '');
  if(tipo === 'descanso-fim' || /^mt-descanso-fim-/.test(tag) || tag === 'mt-descanso')
    return { categoria:'descanso', destino:'treino', rotulo:'Abrir treino',
      chave:'descanso:' + String((o.data && o.data.fimEm) || tag) };
  if(tipo === 'descanso-teste' || tag === 'mt-descanso-teste' || tag === 'mt-teste')
    return { categoria:'teste', destino:'treino', rotulo:'Abrir treino', chave:'' };
  if(/^mt-comunidade-/.test(tag) || tipo === 'comunidade')
    return { categoria:'comunidade', destino:'comunidade', rotulo:'Abrir comunidade',
      chave:'comunidade:' + tag.replace(/^mt-comunidade-/, '') };
  if(/^mt359-treino-dia-/.test(tag) || tipo === 'treino-dia')
    return { categoria:'treinoDia', destino:'treino', rotulo:'Abrir treino',
      chave:'treino-dia:' + tag.replace(/^mt359-treino-dia-/, '') };
  if(/^mt-conquista-/.test(tag) || tipo === 'conquista')
    return { categoria:'conquistas', destino:'conquistas', rotulo:'Abrir conquistas',
      chave:'conquista:' + tag.replace(/^mt-conquista-/, '') };
  if(tipo === 'descanso-cronometro' || tag === 'mt-descanso-cronometro')
    return { categoria:'cronometro', destino:'', rotulo:'', chave:'', motivo:'descanso-so-avisa-no-fim' };
  if(tipo === 'sessao-treino' || tag === 'mt-sessao-treino' || /^(Treino pausado|Treino em andamento)$/.test(t))
    return { categoria:'sessao', destino:'', rotulo:'', chave:'', motivo:'sessao-nao-notifica' };
  return { categoria:'interno', destino:'', rotulo:'', chave:'', motivo:'fica-dentro-do-app' };
}
function mt359DecidirSistema(entrada){
  const e = entrada || {};
  const cfg = mt359NormalizarConfig(e.config, e.legado);
  const c = mt359ClassificarSistema(e.titulo, e.opcoes);
  const vistas = e.vistas || {};
  if(!c.destino) return { enviar:false, motivo:c.motivo || 'sem-destino', categoria:c.categoria,
    destino:'', chave:c.chave, opcoes:null };
  if(c.categoria !== 'teste' && cfg[c.categoria] === false)
    return { enviar:false, motivo:'desligado-nas-configuracoes', categoria:c.categoria,
      destino:c.destino, chave:c.chave, opcoes:null };
  if(c.chave && vistas[c.chave])
    return { enviar:false, motivo:'mesmo-fato-ja-avisado', categoria:c.categoria,
      destino:c.destino, chave:c.chave, opcoes:null };
  const opcoes = Object.assign({}, e.opcoes || {});
  opcoes.data = Object.assign({}, opcoes.data || {},
    { tipo:(opcoes.data && opcoes.data.tipo) || c.categoria, destino:c.destino,
      url:'./?mt359=' + c.destino });
  // Ação só se o aparelho oferece e sempre com o destino no rótulo.
  const max = Math.max(0, Math.floor(+e.maxActions || 0));
  if(max > 0) opcoes.actions = [{ action:'abrir', title:c.rotulo }];
  else delete opcoes.actions;
  if(c.categoria === 'comunidade' || c.categoria === 'treinoDia' || c.categoria === 'conquistas'){
    opcoes.renotify = false;
    if(opcoes.silent == null) opcoes.silent = false;
  }
  return { enviar:true, motivo:'ok', categoria:c.categoria, destino:c.destino,
    chave:c.chave, rotulo:c.rotulo, opcoes };
}
// Central do sino: só item acionável e não resolvido, sem duplicar fato.
// Agrupa em Hoje / Esta semana e limita a lista (sino não é arquivo).
function mt359SelecionarCentral(itens, dispensados, agora){
  const t = agora == null ? Date.now() : agora;
  const hoje = mt359Dia0(t), semanaIni = hoje - 6 * 86400000;
  const disp = dispensados || {};
  const vistos = new Set(), limpos = [];
  (itens || []).forEach(a => {
    if(!a || !a.chave || !a.destino || !a.rotulo) return;
    if(a.resolvido) return;
    if(vistos.has(a.chave)) return;
    if(disp[a.chave] && disp[a.chave] > t) return;
    vistos.add(a.chave);
    limpos.push(Object.assign({}, a, { em:+a.em || t }));
  });
  limpos.sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0) || b.em - a.em);
  const cortados = limpos.slice(0, 8);
  return {
    total: cortados.length,
    hoje: cortados.filter(a => a.em >= hoje),
    semana: cortados.filter(a => a.em < hoje && a.em >= semanaIni),
    itens: cortados
  };
}
// Treino do dia: um aviso por dia, só com o app vivo ao minimizar, treino
// pendente e fora de sessão/descanso. Sem servidor, não promete push.
function mt359TreinoDiaDecisao(o){
  o = o || {};
  const cfg = mt359NormalizarConfig(o.config, o.legado);
  if(!cfg.treinoDia) return { enviar:false, motivo:'desligado' };
  if(o.permissao !== 'granted') return { enviar:false, motivo:'sem-permissao' };
  if(!o.temTreino) return { enviar:false, motivo:'sem-treino-hoje' };
  if(o.feito) return { enviar:false, motivo:'ja-treinou' };
  if(o.pulado) return { enviar:false, motivo:'pulado-hoje' };
  if(o.ferias) return { enviar:false, motivo:'ferias' };
  if(o.sessaoRodando || o.descansoRodando) return { enviar:false, motivo:'treinando-agora' };
  const hora = +o.hora;
  if(!(hora >= 6 && hora <= 22)) return { enviar:false, motivo:'fora-de-hora' };
  if(o.jaAvisadoDia && o.jaAvisadoDia === o.hoje) return { enviar:false, motivo:'ja-avisado-hoje' };
  return { enviar:true, motivo:'ok' };
}
// Toast: confirmação pode; repetição não. O fim do descanso já vai pelo
// sistema quando há permissão — toast igual por cima é duplicação.
function mt359ToastDecisao(o){
  o = o || {};
  const texto = String(o.texto || '').trim();
  if(!texto) return { mostrar:false, motivo:'vazio' };
  if(/^(Aviso marcado como visto|Aviso dispensado)\.?$/.test(texto))
    return { mostrar:false, motivo:'confirmacao-desnecessaria' };
  const agora = o.agora == null ? Date.now() : o.agora;
  if(texto === o.ultimoTexto && agora - (+o.ultimoEm || 0) < 8000)
    return { mostrar:false, motivo:'repetido' };
  if(/^Descanso acabou/.test(texto) && o.permissao === 'granted' &&
     mt359NormalizarConfig(o.config, o.legado).descanso)
    return { mostrar:false, motivo:'ja-foi-pela-notificacao' };
  return { mostrar:true, motivo:'ok' };
}
// Cartão do exercício: sai "Ver execução"; fica um único "Como fazer"
// abrindo a ficha antiga, fora do registro.
function mt359ArrumarCartaoHtml(html, nome, id){
  let h = String(html || '');
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const botaoCom = txt => new RegExp(
    '<button[^>]*>(?:(?!<\\/button>)[\\s\\S])*?' + txt +
    '(?:(?!<\\/button>)[\\s\\S])*?<\\/button>', 'g');
  h = h.replace(botaoCom('Ver execução'), '');
  const como = `<button type="button" class="btn btn-ghost ex-sec mt358-sec mt359-como"` +
    ` onclick="playExercise('${js(nome)}','${js(id)}')">▶ Como fazer o exercício</button>`;
  if(/Como fazer/.test(h))
    h = h.replace(botaoCom('Como fazer'), como);
  else if(/playExercise\(/.test(h))
    h = h.replace(/<button[^>]*onclick="playExercise\([^"]*"[^>]*>(?:(?!<\/button>)[\s\S])*?<\/button>/, como);
  return h;
}
function mt359VistaMusculos(prim, info){
  let frente = 0, costas = 0;
  (prim || []).forEach(k => {
    const v = info && info[k] && info[k].vista;
    if(v === 'costas') costas++; else if(v === 'frente') frente++;
  });
  return costas > frente ? 'costas' : 'frente';
}

const MT359 = { dia0:mt359Dia0, normalizarConfig:mt359NormalizarConfig,
  chaveFato:mt359ChaveFato, classificarSistema:mt359ClassificarSistema,
  decidirSistema:mt359DecidirSistema, selecionarCentral:mt359SelecionarCentral,
  treinoDiaDecisao:mt359TreinoDiaDecisao, toastDecisao:mt359ToastDecisao,
  arrumarCartaoHtml:mt359ArrumarCartaoHtml, vistaMusculos:mt359VistaMusculos };
if(typeof window !== 'undefined') window.MT359 = MT359;
if(typeof module !== 'undefined' && module.exports) module.exports = MT359;

// =====================================================================
// Ligação com o app (só no navegador).
// =====================================================================
if(typeof window !== 'undefined' && typeof document !== 'undefined') (function(){
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function') ? mtEsc(s)
    : String(s == null ? '' : s).replace(/[&<>"']/g,
      c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const ls = (k, v) => { try{
    if(v === undefined) return localStorage.getItem(k);
    if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  }catch(e){ return null; } };
  const lerJson = (k, padrao) => { try{
    const v = JSON.parse(ls(k) || 'null'); return v == null ? padrao : v;
  }catch(e){ return padrao; } };

  // ---------- configurações simples ----------
  function config(){
    return mt359NormalizarConfig(lerJson('mt359_notif_cfg', null),
      { descanso: ls('mt_descanso_vibrar') !== '0' });
  }
  function salvarConfig(cfg){
    const c = mt359NormalizarConfig(cfg, { descanso: ls('mt_descanso_vibrar') !== '0' });
    ls('mt359_notif_cfg', JSON.stringify(c));
    return c;
  }
  function permissao(){
    if(!('Notification' in window) || !('serviceWorker' in navigator)) return 'sem-suporte';
    return Notification.permission || 'default';
  }
  function vistas(){ return lerJson('mt359_notif_vistas', {}); }
  function marcarVista(chave){
    if(!chave) return;
    const v = vistas(); v[chave] = Date.now();
    const corte = Date.now() - 14 * 86400000;
    Object.keys(v).forEach(k => { if(v[k] < corte) delete v[k]; });
    const ks = Object.keys(v).sort((a, b) => v[b] - v[a]).slice(0, 200);
    const out = {}; ks.forEach(k => { out[k] = v[k]; });
    ls('mt359_notif_vistas', JSON.stringify(out));
  }
  function desmarcarVista(chave){
    if(!chave) return;
    const v = vistas(); delete v[chave];
    ls('mt359_notif_vistas', JSON.stringify(v));
  }

  // ---------- destino exato ----------
  window.mt359AbrirDestino = function(destino){
    try{ if(typeof closeModal === 'function') closeModal(); }catch(e){}
    if(destino === 'treino'){
      if(typeof goTab === 'function') goTab('sessions');
    }else if(destino === 'comunidade'){
      if(typeof goTab === 'function') goTab('profile');
      setTimeout(() => { try{ if(typeof socAbrir === 'function') socAbrir('feed'); }catch(e){} }, 120);
    }else if(destino === 'conquistas'){
      if(typeof goTab === 'function') goTab('challenges');
      setTimeout(() => { try{ if(typeof openTrophies === 'function') openTrophies(); }catch(e){} }, 120);
    }else if(destino === 'proposta'){
      if(typeof window.mt353VerAjuste === 'function') window.mt353VerAjuste();
    }else if(destino === 'retomada'){
      if(typeof window.mt36PlanoRetomada === 'function') setTimeout(() => window.mt36PlanoRetomada(), 60);
    }else if(destino === 'assistente'){
      if(typeof window.mt36Central === 'function') setTimeout(() => window.mt36Central('voce'), 60);
    }else if(destino === 'progresso'){
      if(typeof goTab === 'function') goTab('perf');
    }else if(typeof goTab === 'function') goTab('home');
  };
  function consumirDestinoURL(){
    try{
      const u = new URL(location.href);
      const d = u.searchParams.get('mt359');
      if(!d) return;
      u.searchParams.delete('mt359');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
      setTimeout(() => window.mt359AbrirDestino(d), 700);
    }catch(e){}
  }
  if('serviceWorker' in navigator && navigator.serviceWorker.addEventListener){
    navigator.serviceWorker.addEventListener('message', e => {
      const d = e && e.data;
      if(d && d.type === 'mt359-abrir' && d.destino) window.mt359AbrirDestino(d.destino);
    });
  }

  // ---------- sistema: lista permitida, dedupe e comunidade agrupada ----------
  const filaComunidade = [];
  let timerComunidade = null;
  function descarregarComunidade(){
    timerComunidade = null;
    const lote = filaComunidade.splice(0);
    if(!lote.length) return;
    const reg = lote[0].reg, orig = lote[0].orig;
    let titulo, opcoes;
    if(lote.length === 1){ titulo = lote[0].titulo; opcoes = lote[0].opcoes; }
    else{
      titulo = 'Comunidade MetaTreino';
      opcoes = Object.assign({}, lote[lote.length - 1].opcoes, {
        body: lote.length + ' novidades na comunidade. Toque para abrir.',
        tag: 'mt-comunidade-resumo', renotify: false });
    }
    try{
      Promise.resolve(orig.call(reg, titulo, opcoes)).catch(() => {
        lote.forEach(x => desmarcarVista(x.chave));
      });
    }catch(e){ lote.forEach(x => desmarcarVista(x.chave)); }
  }
  try{
    const proto = window.ServiceWorkerRegistration &&
      window.ServiceWorkerRegistration.prototype;
    if(proto && typeof proto.showNotification === 'function' && !proto.__mt359){
      const orig = proto.showNotification;
      proto.showNotification = function(titulo, opcoes){
        const d = mt359DecidirSistema({ titulo, opcoes, config: config(),
          vistas: vistas(),
          maxActions: ('Notification' in window && +Notification.maxActions) || 0 });
        if(!d.enviar) return Promise.resolve(false);
        marcarVista(d.chave);
        if(d.categoria === 'comunidade'){
          filaComunidade.push({ reg:this, orig, titulo, opcoes:d.opcoes, chave:d.chave });
          if(!timerComunidade) timerComunidade = setTimeout(descarregarComunidade, 350);
          return Promise.resolve(true);
        }
        try{
          return Promise.resolve(orig.call(this, titulo, d.opcoes))
            .then(() => true)
            .catch(e => { desmarcarVista(d.chave); throw e; });
        }catch(e){ desmarcarVista(d.chave); return Promise.reject(e); }
      };
      proto.__mt359 = true;
    }
  }catch(e){ console.log('avisos 35.9 (sistema):', e); }
  // Limpa repetitivas que versões anteriores deixaram na barra.
  function fecharRepetitivas(){
    try{
      if(!('serviceWorker' in navigator)) return;
      navigator.serviceWorker.getRegistration().then(reg => {
        if(!reg || !reg.getNotifications) return;
        return reg.getNotifications().then(lista => {
          (lista || []).forEach(n => {
            const tag = String(n.tag || '');
            if(tag === 'mt-sessao-treino' || tag === 'mt-descanso-cronometro' ||
               /^mt-(prontidao|resumo|premium|tema|video|dupla|fechamento)/.test(tag)){
              try{ n.close(); }catch(e){}
            }
          });
        });
      }).catch(() => {});
    }catch(e){}
  }

  // ---------- treino do dia: uma vez, ao minimizar com treino pendente ----------
  function treinoDeHoje(){
    try{
      if(typeof _maTreinoHoje === 'function'){ const th = _maTreinoHoje(); if(th && th.w) return th; }
    }catch(e){}
    try{
      const di = typeof getDayIdx === 'function' ? getDayIdx() : null;
      for(const mk of ['lift', 'run']){
        const mod = state && state.modules && state.modules[mk];
        const w = mod && mod.plan && (mod.plan.workouts || []).find(x => x.dayIdx === di);
        if(w) return { mod:mk, w };
      }
    }catch(e){}
    return null;
  }
  async function avisarTreinoDia(){
    try{
      const th = treinoDeHoje();
      const mod = th && state && state.modules && state.modules[th.mod];
      const hoje = mt359Dia0();
      const d = mt359TreinoDiaDecisao({
        config: config(), permissao: permissao(), temTreino: !!th,
        feito: !!(mod && typeof treinouHoje === 'function' && treinouHoje(mod)),
        pulado: !!((typeof state !== 'undefined' && state.skips) || [])
          .some(s => mt359Dia0(s.at) === hoje && (!s.module || s.module === th.mod)),
        ferias: !!(typeof vacationActive === 'function' && vacationActive()),
        sessaoRodando: (() => { try{
          const s = typeof mtSessao === 'function' ? mtSessao() : null;
          return !!(s && !s.pausadoDesde);
        }catch(e){ return false; } })(),
        descansoRodando: typeof restTimerInt !== 'undefined' && !!restTimerInt,
        hora: new Date().getHours(),
        jaAvisadoDia: +ls('mt359_treino_dia_em') || 0, hoje });
      if(!d.enviar) return false;
      const reg = await window.mtAvisoReg();
      // RC 36.11: mesmo nome do app ("Treino A · Superior"), para o aviso e a central falarem do mesmo treino
      const base = String((th.w && (th.w.nomeBase || th.w.name || th.w.title)) || '').replace(/^Treino\s+[A-Z]\s*[—-]\s*/, '').split(' — ')[0];
      const nome = th.mod === 'lift' && th.w && th.w.k ? 'Treino ' + th.w.k + (base ? ' · ' + base : '') : (base || 'Treino de hoje');
      const ok = await reg.showNotification('Treino de hoje', {
        body: nome + ' ainda está pendente. Toque para abrir o treino.',
        tag: 'mt359-treino-dia-' + hoje, renotify: false,
        data: { tipo:'treino-dia', destino:'treino' } });
      if(ok) ls('mt359_treino_dia_em', String(hoje));
      return !!ok;
    }catch(e){ return false; }
  }
  window.mt359AvisarTreinoDia = avisarTreinoDia;
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'hidden') avisarTreinoDia();
    else { fecharRepetitivas(); atualizarSino(); }
  });
  window.addEventListener('pagehide', () => { avisarTreinoDia(); });

  // ---------- central do sino ----------
  // RC 36: a central virou registro de acontecimentos (parte rc36-b). Esta camada
  // só pede para o selo ser redesenhado; quem decide o número é a RC 36.
  function atualizarSino(){
    try{ if(typeof window.mt36Sino === 'function') window.mt36Sino(); }catch(e){}
  }

  // ---------- configurações: interruptores, sem promessa falsa ----------
  window.mt359AlternarNotif = function(k){
    const cfg = config();
    cfg[k] = !cfg[k];
    salvarConfig(cfg);
    if(k === 'descanso'){
      ls('mt_descanso_vibrar', cfg.descanso ? '1' : '0');
      const row = $id('cfg-vibrar-row');
      const input = row && row.querySelector('input');
      if(input) input.checked = cfg.descanso;
      try{ if(typeof restDesenha === 'function' && typeof restTimerInt !== 'undefined' && restTimerInt) restDesenha(); }catch(e){}
    }
    if(!cfg.comunidade || !cfg.treinoDia) fecharRepetitivas();
    atualizarSino(true);
    window.mt359ConfigNotificacoes();
  };
  window.mt359ConfigNotificacoes = function(){
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb) return;
    const cfg = config(), perm = permissao();
    const itens = [
      ['descanso', 'Fim do descanso', 'Um aviso só quando o descanso acaba. Durante a contagem, nada fica na barra.'],
      ['treinoDia', 'Treino do dia', 'Uma vez por dia, ao sair do app com o treino de hoje pendente.'],
      ['comunidade', 'Comunidade', 'Curtidas, comentários e respostas agrupados, sem repetir o mesmo fato.'],
      ['conquistas', 'Conquistas', 'Conquista nova agrupada no sino, uma vez. A coleção continua em Desafios.'],
      ['treinos', 'Treinos e frequência', 'Treino planejado que não foi registrado, pausa longa e semana completa ou abaixo do plano.'],
      ['assistente', 'Propostas do Meta Assistente', 'Quando houver uma proposta de ajuste para você aceitar ou recusar.']
    ];
    const permTxt = {
      granted:'Notificações permitidas neste aparelho.',
      denied:'Notificações bloqueadas para o MetaTreino. Libere nas configurações do navegador.',
      default:'Permita as notificações para o fim do descanso chegar na barra do celular.',
      'sem-suporte':'Este navegador não oferece notificações do sistema para o MetaTreino.'
    }[perm] || perm;
    const permBotao = perm === 'default'
      ? '<button type="button" class="btn btn-ghost btn-block" onclick="mt32PedirPermissao()">Permitir notificações e testar</button>'
      : perm === 'granted'
        ? '<button type="button" class="btn btn-ghost btn-block" onclick="mt32TestarNotificacao()">Enviar notificação de teste</button>'
        : '';
    mi.innerHTML = `<div class="mt359-folha">
      <div class="mt359-kicker">Configurações</div><h3>Notificações</h3>
      <p class="mt359-nota">${esc(permTxt)}</p>
      ${itens.map(([k, t, s]) => `<button type="button" class="mt359-switch${cfg[k] ? ' on' : ''}"
        role="switch" aria-checked="${!!cfg[k]}" onclick="mt359AlternarNotif('${k}')">
        <span><b>${esc(t)}</b><small>${esc(s)}</small></span><i aria-hidden="true"></i></button>`).join('')}
      <p class="mt359-nota">Sem servidor de push: com o app totalmente fechado, o navegador pode não entregar o aviso.
      Aberto ou minimizado, vale o que está ligado aqui. Prontidão e resumo não viram notificação repetida.</p>
      ${permBotao}
      <p class="mt359-nota" id="mt359-ult" role="status">${typeof window.mt351Ultimo === 'function' ? window.mt351Ultimo() : ''}</p>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px"
        onclick="closeModal()">Fechar</button></div>`;
    mb.classList.add('on');
  };
  window.mt353ConfigAvisos = window.mt359ConfigNotificacoes;

  // ---------- toast sem repetição ----------
  let ultimoToast = '', ultimoToastEm = 0;
  if(typeof window.toast === 'function'){
    const toastAntes = window.toast;
    window.toast = function(msg, ms){
      const texto = String(msg || '');
      const d = mt359ToastDecisao({ texto, ultimoTexto:ultimoToast,
        ultimoEm:ultimoToastEm, agora:Date.now(), permissao:permissao(), config:config() });
      if(!d.mostrar) return;
      ultimoToast = texto; ultimoToastEm = Date.now();
      return toastAntes.apply(this, arguments);
    };
    try{ toast = window.toast; }catch(e){}
  }

  // ---------- ficha antiga fora do registro; registro só com séries ----------
  if(typeof window.renderExerciseCard === 'function'){
    const rexAntes = window.renderExerciseCard;
    window.renderExerciseCard = function(ex){
      const html = rexAntes.apply(this, arguments);
      return ex ? mt359ArrumarCartaoHtml(html, ex.name, ex.id) : html;
    };
    try{ renderExerciseCard = window.renderExerciseCard; }catch(e){}
  }
  // Botões residuais das camadas 35.4–35.8 não abrem sheet nenhuma.
  window.mt358Execucao = function(exId, nome, origem){
    if(origem === 'registro'){ limparRegistro(); return false; }
    if(typeof playExercise === 'function') playExercise(nome, exId);
    return true;
  };
  window.mt354VideoExecucao = function(){ limparRegistro(); return false; };
  if(typeof window.mt358FecharExecucao === 'function')
    window.mt358FecharExecucao = function(){ removerSheets(); return true; };

  function removerSheets(){
    document.querySelectorAll('#mt358-sheet, #mt354-video-sheet').forEach(el => el.remove());
    document.documentElement.classList.remove('mt358-sheet-aberta');
  }
  function limparRegistro(){
    removerSheets();
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb || !mb.classList.contains('on')) return;
    if(typeof curLog === 'undefined' || !curLog) return;
    if(!mi.querySelector('.set-row')) return;
    // O bloco da 35.8 fica vazio e oculto, não removido: o observer dela
    // reinsere o bloco se ele some, e remover/reinserir em microtask trava
    // a página. Vazio, ela entende que já arrumou e não volta.
    const info358 = mi.querySelector('#mt358-registro-info');
    if(info358 && info358.childNodes.length){
      info358.innerHTML = '';
      info358.hidden = true;
      info358.setAttribute('aria-hidden', 'true');
      info358.style.display = 'none';
    }
    mi.querySelectorAll('.mt354-video-bt, .mt356-video-bt,' +
      '.mt358-tecnica, .mt358-chips, .mt358-registro-acoes').forEach(el => el.remove());
    mi.querySelectorAll('button').forEach(b => {
      if(/Ver execução|Como fazer/.test(b.textContent)) b.remove();
    });
    // Dica de progressão continua no cartão/resumo; no registro, só séries.
    mi.querySelectorAll(':scope > .card.card-info, :scope > .card.card-ok,' +
      ':scope > .card.card-warn').forEach(el => el.remove());
    const h3 = mi.querySelector('h3');
    if(h3 && curLog.exName && h3.textContent !== curLog.exName)
      h3.textContent = curLog.exName;
    mi.classList.add('mt359-registro');
  }
  function limparCartao(){
    removerSheets();
    document.querySelectorAll('#scr-sessions .ex:not(.mt3510-ex)').forEach(card => {
      card.querySelectorAll('button').forEach(b => {
        const t = b.textContent.trim();
        if(/Ver execução/.test(t)){ b.remove(); return; }
        if(/Como fazer/.test(t)){
          const oc = b.getAttribute('onclick') || '';
          const m = oc.match(/mt358Execucao\('([^']*)','([^']*)'/);
          if(m) b.setAttribute('onclick', `playExercise('${m[2]}','${m[1]}')`);
          b.textContent = '▶ Como fazer o exercício';
        }
      });
      // A 35.6 apagava o Como fazer do cartão; se já sumiu, ele volta aqui.
      if(![...card.querySelectorAll('button')].some(b => /Como fazer/.test(b.textContent))){
        const reg = [...card.querySelectorAll('button')]
          .find(b => /openSetLog\(/.test(b.getAttribute('onclick') || ''));
        const m = reg && (reg.getAttribute('onclick') || '')
          .match(/openSetLog\('([^']*)','([^']*)'\)/);
        if(reg && m){
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn btn-ghost ex-sec mt358-sec mt359-como';
          b.setAttribute('onclick', `playExercise('${m[2]}','${m[1]}')`);
          b.textContent = '▶ Como fazer o exercício';
          reg.after(b);
        }
      }
    });
  }
  // Ficha antiga: vídeo no topo (núcleo), sem contexto técnico empilhado,
  // músculos com desenho do corpo Frente/Costas e papéis de sempre.
  function arrumarFicha(nome){
    const mi = $id('modal-inner');
    if(!mi || !mi.classList.contains('modal-ex')) return;
    mi.querySelectorAll('.mt34-contexto, .mt358-chips, .mt358-tecnica, .mm-fx-info')
      .forEach(el => el.remove());
    const sec = [...mi.querySelectorAll('.ex-sec')]
      .find(s => /Músculos trabalhados/.test((s.querySelector('h4') || {}).textContent || ''));
    if(!sec || sec.querySelector('.mt359-corpo')) return;
    try{
      if(typeof exPorNome !== 'function' || typeof mmMusculosDe !== 'function' ||
         typeof mmCorpoSVG !== 'function') return;
      const achado = exPorNome(nome);
      const ex = achado ? Object.assign({ part:achado.grupo }, achado.ex) : { name:nome };
      const m = mmMusculosDe(ex);
      if(!m.prim.length) return;
      const vista = mt359VistaMusculos(m.prim,
        typeof MM_INFO !== 'undefined' ? MM_INFO : {});
      const sexo = typeof _mmSexo === 'function' ? _mmSexo() : null;
      let svg = mmCorpoSVG(vista, sexo);
      const cid = 'mt359c' + Math.random().toString(36).slice(2, 8);
      svg = svg.replace(/id="mmc[^"]*"/, 'id="' + cid + '"')
               .replace(/url\(#mmc[^)]*\)/, 'url(#' + cid + ')');
      const box = document.createElement('div');
      box.className = 'mt359-corpo';
      box.setAttribute('aria-label', 'Desenho do corpo (' + vista +
        ') com os músculos trabalhados destacados');
      box.innerHTML = svg + `<small>${vista === 'costas' ? 'Costas' : 'Frente'} · ` +
        'destacado: músculo principal</small>';
      const fx = sec.querySelector('.mm-fx-box');
      if(fx) fx.before(box); else sec.appendChild(box);
      box.querySelectorAll('.mm-m[data-m]').forEach(p => {
        const k = p.getAttribute('data-m');
        const cor = (typeof MM_INFO !== 'undefined' && MM_INFO[k] && MM_INFO[k].cor) || '';
        if(m.prim.includes(k)){ p.style.fill = cor; p.style.fillOpacity = '1'; }
        else if(m.sec.includes(k)){ p.style.fill = cor; p.style.fillOpacity = '.45'; }
        else if(m.est.includes(k)){ p.style.fill = cor; p.style.fillOpacity = '.25'; }
      });
    }catch(e){ console.log('ficha 35.9:', e); }
  }
  function arrumarConfig(){
    // Categoria antiga "Avisos do treino" vira Notificações, sem duplicar
    // com Acesso rápido › Notificações e som (que leva a Sons e vibração).
    document.querySelectorAll('#cfg-menu [data-k="assistente"] .cfg-txt').forEach(el => {
      if(!/^Notificações/.test(el.textContent.trim()))
        el.innerHTML = '<b>Notificações</b><small>descanso, treino do dia, comunidade e conquistas</small>';
    });
    document.querySelectorAll('#cfg-s-assistente .cfg-t span').forEach(el => {
      if(el.textContent !== 'Notificações') el.textContent = 'Notificações';
    });
    const titulo = $id('cfg-titulo');
    const vista = $id('cfg-vista');
    if(titulo && vista && vista.dataset.sec === 'assistente') titulo.textContent = 'Notificações';
    const persona = $id('cfg-persona-row');
    if(persona && persona.getAttribute('onclick') !== 'mt359ConfigNotificacoes()'){
      persona.setAttribute('onclick', 'mt359ConfigNotificacoes()');
      persona.innerHTML = '<span aria-hidden="true">◔</span> <span>Notificações</span>' +
        '<span class="cfg-val">descanso, treino, comunidade, conquistas ›</span>';
    }
    const iniciativa = $id('cfg-iniciativa-row');
    const iniciativaTxt =
      'Poucos avisos, sem repetir o mesmo fato. Prontidão fica no Início e o resumo fica em Treinos.';
    if(iniciativa && iniciativa.textContent !== iniciativaTxt)
      iniciativa.textContent = iniciativaTxt;
    const sons = $id('cfg-l-sons');
    if(sons && !$id('mt359-cfg-notif-row')){
      const row = document.createElement('div');
      row.className = 'list-row'; row.id = 'mt359-cfg-notif-row';
      row.setAttribute('onclick', 'mt359ConfigNotificacoes()');
      row.innerHTML = '<span aria-hidden="true">◔</span> <span>Notificações</span>' +
        '<span class="cfg-val">descanso, treino, comunidade, conquistas ›</span>';
      sons.prepend(row);
    }
  }
  function limpar359(){
    try{
      limparCartao(); limparRegistro(); arrumarConfig(); atualizarSino();
    }catch(e){ console.log('limpeza 35.9:', e); }
  }
  window.mt359Limpar = limpar359;
  if(typeof mtGancho === 'function'){
    mtGancho('renderSetLogModal', { depois(){ limparRegistro(); } });
    mtGancho('openSetLog', { depois(){ mtLogo(limparRegistro, 0); } });
    mtGancho('openExerciseSheet', { depois(name){ arrumarFicha(name); } });
    ['renderHome', 'renderSessions', 'renderProfile', 'goTab', 'cfgIr'].forEach(fn => {
      mtGancho(fn, { depois(){ mtLogo(limpar359, 30); } });
    });
  }
  // Camadas antigas reinserem botão por intervalo: o registro se limpa sozinho.
  try{
    const mi = $id('modal-inner');
    if(mi && window.MutationObserver){
      let limpando = false;
      new MutationObserver(() => {
        if(limpando) return;
        const info = mi.querySelector('#mt358-registro-info');
        if((info && info.childNodes.length) ||
           mi.querySelector('.mt354-video-bt, .mt356-video-bt')){
          limpando = true;
          try{ limparRegistro(); }finally{ limpando = false; }
        }
      }).observe(mi, { childList:true, subtree:true });
    }
  }catch(e){}
  consumirDestinoURL();
  fecharRepetitivas();
  [300, 900, 1800].forEach(ms => setTimeout(limpar359, ms));
  setInterval(() => { if(!document.hidden) limpar359(); }, 15000);
  limpar359();
})();
// =====================================================================
// RC 36.61 — OITO REGRAS DE CONQUISTA (aprovadas em 29/12/2026). Testes: testes/rc3661-regras.test.js e testes/ia/rc3661_regras.py
//  monday        4 segundas-feiras seguidas com treino; perdeu uma, volta a zero
//  streak_7/30   7 (30) dias seguidos dentro do plano, treino no dia de treino e descanso no de descanso, com 3 (12) dias de treino ou mais
//  consistent    12 treinos desde a última semana vazia
//  comeback      3 dias de treino nas 2 semanas seguintes a uma pausa de 10 dias ou mais, na mesma modalidade
//  early_bird    5 dias com treino entre 4h e 6h
//  versatile     3 registros em cada uma de 3 modalidades
//  marathon_time 2 h ou mais de corrida, caminhada ou pedal com distância
//  • Férias e semana com dor moderada ou forte ficam de fora: não contam e não zeram.
//  • Quem já tinha continua com a conquista, a data e o XP, mesmo se um recálculo rodar. Sequência terminada antes de 29/12/2026 não desbloqueia.
//  • Dia pelo fuso do aparelho, semana de segunda a domingo. Treino do plano feito em outro dia da mesma semana vale como cumprido.
//  • Sem plano de treino, a sequência aceita até 2 dias de descanso seguidos.
// =====================================================================
const MT3661R_IDS = ['monday', 'streak_7', 'streak_30', 'consistent', 'comeback', 'early_bird', 'versatile', 'marathon_time'];
const MT3661R_DESDE = new Date(2026, 11, 29).getTime();
// o = { agora, desde, sess:[sessões válidas em ordem, com _t], plano:[{ mod, k, dia:1..7, desde }], ferias:dia=>bool, dor:semana=>bool }
// devolve { id: { ok: instante em que cumpriu (ou 0), n: progresso, alvo } }
function mt3661Regras(o){
  const D0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }, mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.getTime(); };
  const wd = d => new Date(d).getDay() || 7, seg = d => mais(D0(d), 1 - wd(d)), hoje = D0(o.agora), desde = o.desde == null ? MT3661R_DESDE : o.desde;
  const S = (o.sess || []).filter(x => x && x.at && x.at <= o.agora).slice().sort((a, b) => a.at - b.at), fer = o.ferias || (() => false), dor = o.dor || (() => false);
  const neutro = d => !!(fer(d) || dor(seg(d))), porDia = new Map(); S.forEach(x => { const d = D0(x.at); porDia.has(d) ? porDia.get(d).push(x) : porDia.set(d, [x]); });
  const V = S.filter(x => !neutro(D0(x.at))), R = {}, por = (id, n, alvo, ok) => { const v = ok && ok >= desde; R[id] = { ok:v ? ok : 0, n:v ? alvo : Math.max(0, Math.min(n, ok ? alvo - 1 : alvo)), alvo }; };
  const fimDe = d => porDia.get(d)[porDia.get(d).length - 1].at, ini = S.length ? D0(S[0].at) : hoje;

  // segundas seguidas
  { let c = 0, ok = 0; for(let d = seg(ini) < ini ? mais(seg(ini), 7) : ini; d <= hoje; d = mais(d, 7)){ if(neutro(d)) continue; if(porDia.has(d)){ if(++c >= 4) ok = fimDe(d); } else if(d < hoje) c = 0; } por('monday', c, 4, ok); }

  // dentro do plano
  { const P = o.plano || [], feitoNaSemana = (p, d) => { const a = seg(d), b = mais(a, 7); return S.some(x => x.at >= a && x.at < b && (x._t === 'musculacao' ? 'lift' : 'run') === p.mod && (x.id === p.k || +x.dayIdx === p.dia)); };
    let dias = 0, tr = 0, folga = 0, ok7 = 0, ok30 = 0, cauda = [];
    for(let d = ini; d <= hoje; d = mais(d, 1)){
      if(neutro(d)) continue;
      const treinou = porDia.has(d), temPlano = P.some(p => d >= D0(p.desde || 0)), prev = P.filter(p => p.dia === wd(d) && d >= D0(p.desde || 0));
      if(!treinou && d === hoje) break;   // hoje ainda não acabou
      const cumpriu = treinou || (temPlano ? prev.every(p => feitoNaSemana(p, d)) : folga < 2);
      folga = treinou ? 0 : folga + 1;
      if(!cumpriu){ cauda = []; continue; }
      cauda.push(treinou ? 1 : 0); const t = n => cauda.slice(-n).reduce((a, b) => a + b, 0), q = treinou ? fimDe(d) : mais(d, 1) - 1;
      if(cauda.length >= 7 && t(7) >= 3) ok7 = q; if(cauda.length >= 30 && t(30) >= 12) ok30 = q;
    }
    // progresso: dias seguidos; se faltam treinos na janela, a barra não chega ao fim
    const prog = (n, min) => { const L = cauda.slice(-n), f = min - L.reduce((a, b) => a + b, 0); return Math.min(L.length, n - Math.max(0, f)); };
    por('streak_7', prog(7, 3), 7, ok7); por('streak_30', prog(30, 12), 30, ok30); }

  // 12 treinos sem semana vazia
  { let n = 0, ok = 0; for(let w = seg(ini); w <= hoje; w = mais(w, 7)){ const f = mais(w, 7), L = V.filter(x => x.at >= w && x.at < f), algum = S.some(x => x.at >= w && x.at < f); let livre = false; for(let i = 0; i < 7; i++) if(neutro(mais(w, i))) livre = true;
      if(!algum && !livre && f <= hoje){ n = 0; continue; } L.forEach(x => { if(++n >= 12) ok = x.at; }); } por('consistent', n, 12, ok); }

  // a volta por cima
  { let melhor = 0, ok = 0; [['musculacao'], ['corrida', 'caminhada', 'bike']].forEach(T => { const dd = [...porDia.keys()].filter(d => porDia.get(d).some(x => T.includes(x._t))).sort((a, b) => a - b);
      dd.forEach((d, i) => { if(!i || Math.round((d - dd[i - 1])/864e5) < 10) return; const u = dd[i - 1], base = dd.filter(x => x <= u && x > mais(u, -42)).length; if(base < 2) return;   // só vale para quem treinava antes da pausa
        const V2 = dd.filter(x => x >= d && x < mais(d, 14)); if(d > mais(hoje, -14)) melhor = Math.max(melhor, V2.length); if(V2.length >= 3) ok = Math.max(ok, fimDe(V2[2])); }); }); por('comeback', melhor, 3, ok); }

  // cinco manhãs, três modalidades, duas horas
  { const m = new Map(); S.forEach(x => { const h = new Date(x.at).getHours(); if(h >= 4 && h < 6 && !m.has(D0(x.at))) m.set(D0(x.at), x.at); }); const L = [...m.values()]; por('early_bird', L.length, 5, L.length >= 5 ? L[L.length - 1] : 0); }
  { const c = { musculacao:0, corrida:0, caminhada:0, bike:0 }; let ok = 0; const cheias = () => Object.values(c).filter(v => v >= 3).length; S.forEach(x => { if(!(x._t in c)) return; c[x._t]++; if(cheias() >= 3) ok = x.at; }); por('versatile', cheias(), 3, ok); }
  { const L = S.filter(x => ['corrida', 'caminhada', 'bike'].includes(x._t) && +x.distance > 0 && +x.duration >= 120); por('marathon_time', L.length ? 1 : 0, 1, L.length ? L[L.length - 1].at : 0); }
  return R;
}
if(typeof module !== 'undefined' && module.exports) module.exports = { mt3661Regras, MT3661R_IDS, MT3661R_DESDE };

if(typeof window !== 'undefined' && typeof document !== 'undefined') (function(){
  const E = window.MT357E, NOVAS = new Set(MT3661R_IDS);
  function calcula(){
    const H = E.sessoesValidas(mtHist()), plano = [];
    ['lift', 'run'].forEach(m => { const mod = state.modules && state.modules[m]; if(!mod || !mod.plan) return; const de = planStartTs(mod) || 0; (mod.plan.workouts || []).forEach(w => { if(+w.dayIdx) plano.push({ mod:m, k:w.k, dia:+w.dayIdx, desde:de }); }); });
    // semana com dor: check-in com dor moderada ou forte, ou treino adaptado por dor
    const D = new Set(), sem = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1 - (d.getDay() || 7)); return d.getTime(); };
    try{ Object.entries((state.recup && state.recup.c) || {}).forEach(([k, v]) => { if(v && v.dor && +v.dor.n >= 2) D.add(sem(new Date(k + 'T12:00:00'))); }); }catch(e){}
    H.forEach(x => { if(x.adaptedWith && /dor/i.test(x.adaptedWith)) D.add(sem(x.at)); });
    return mt3661Regras({ agora:Date.now(), sess:H, plano, dor:w => D.has(w), ferias:d => { try{ return isVacationDay(new Date(d + 12*3600000)); }catch(e){ return false; } } });
  }
  const ver = id => { try{ return calcula()[id]; }catch(e){ console.log('regras:', e); return null; } };
  window.mt3661Regra = { tem:id => NOVAS.has(id), ver, todas:calcula, ok:id => { const r = ver(id); return !!(r && r.ok); } };

  const abre0 = window.unlockTrophy;
  window.unlockTrophy = function(id){ if(NOVAS.has(id) && !(state.trophies || []).includes(id) && !window.mt3661Regra.ok(id)) return false; return abre0.apply(this, arguments); };
  try{ unlockTrophy = window.unlockTrophy; }catch(e){}
  const prog0 = window.trophyProgress;
  window.trophyProgress = function(id){ if(NOVAS.has(id)){ const r = ver(id); if(r) return [r.n, r.alvo]; } return prog0.apply(this, arguments); };
  try{ trophyProgress = window.trophyProgress; }catch(e){}

  // quem já tinha pela regra antiga: anotado uma vez, e protegido do recálculo
  function anota(){ if(!state || !state.user || state.regras3661 || !(state.trophies || []).length) return; state.regras3661 = { em:Date.now(), antes:state.trophies.filter(id => NOVAS.has(id)) }; }
  window.mt3661Antiga = id => !!(state && state.regras3661 && (state.regras3661.antes || []).includes(id) && (state.trophies || []).includes(id));
  if(typeof mtGancho === 'function') mtGancho('checkTrophies', { antes:anota, depois(){ let R; try{ R = calcula(); }catch(e){ console.log('regras:', e); return; } MT3661R_IDS.forEach(id => { if(R[id].ok && !(state.trophies || []).includes(id)) window.unlockTrophy(id); }); } });
  const rec0 = window.recomputeAchievements;
  if(typeof rec0 === 'function'){ window.recomputeAchievements = function(){ anota(); const dt = Object.assign({}, state.trophyDates || {}), fica = (state.trophies || []).filter(window.mt3661Antiga), r = rec0.apply(this, arguments); fica.forEach(id => { if(!state.trophies.includes(id)) state.trophies.push(id); if(dt[id]) state.trophyDates[id] = dt[id]; }); return r; }; try{ recomputeAchievements = window.recomputeAchievements; }catch(e){} }

  const T = { monday:'Treinou em 4 segundas-feiras seguidas', early_bird:'Treinou entre 4h e 6h da manhã em 5 dias', marathon_time:'Duas horas ou mais de corrida, caminhada ou pedal, com distância', versatile:'Três registros em cada uma de 3 modalidades', comeback:'Treinou 3 vezes nas duas semanas depois de uma pausa de 10 dias ou mais', consistent:'12 treinos sem deixar uma semana vazia', streak_7:'Uma semana inteira dentro do plano', streak_30:'Um mês inteiro dentro do plano' };
  TROPHIES.forEach(t => { if(T[t.id]) t.desc = T[t.id]; });
})();
// =====================================================================
// RC 36.63 — DEZ CONQUISTAS NOVAS (51 → 61), aprovadas em 30/12/2026. Testes: testes/rc3663-regras.test.js e testes/ia/rc3663_novas.py
//  ano_12meses   12 meses seguidos, cada um com 3 semanas no ritmo ou mais (a semana no ritmo é a da parte rc3632-p)
//  lift_mil_ton  1.000.000 kg somados na musculação (carga × repetições)
//  hib_100       100 treinos de musculação e 100 corridas
//  walk_km_200   200 km de caminhada somados
//  meio_ano      24 semanas no ritmo em 26
//  corpo_inteiro 4 semanas seguidas com peito, costas, ombros, braços e pernas
//  bike_20k      20 km num pedal
//  sec_1ano      treinar no dia em que faz 1 ano (ou mais) do primeiro treino
//  sec_namosca   corrida importada do relógio com 5,00 ou 10,00 km exatos. Digitada não vale: quem digita quase sempre escreve número redondo
//  sec_chuva     corrida ou caminhada na rua, com chuva na cidade e sem tempestade. Só daqui para a frente: o app não guardava o tempo do dia
//  • Férias não contam e não zeram. Mês inteiro de férias é pulado.
//  • O aparelho guarda 90 dias de treino. O que depende de mais tempo fica anotado na conta (state.marcos63): quilos, treinos, corridas e km de caminhada por mês, primeiro treino e o que já foi cumprido.
//    Na primeira vez, os treinos antigos são lidos do arquivo anual da própria pessoa, uma vez só. Nenhuma regra do Firebase muda.
//  • Recomeço (marco zero): vale só o que veio depois dele.
//  • Os totais do app (state.stats: treinos, corridas, km…) caíam quando os treinos passavam de 90 dias. Agora têm um piso: o que está anotado por mês.
//    Só devolve o que foi treinado de verdade. Apagar um treino recente continua diminuindo; com recomeço, o piso é o que já havia mais o que veio depois.
//  • Nenhuma pede treinar todo dia nem bater carga máxima.
// =====================================================================
const MT3663_NOVAS = [
  { id:'bike_20k', emoji:'🚴', name:'Pedal 20K', desc:'20 km em um pedal', cat:'bike', nv:'rara', r:'incomum', xp:60, de:'Vinte quilômetros sem descer da bicicleta.', sg:'A perna aprende primeiro. A cabeça vem logo atrás.', rq:'Pedalar 20 km em uma sessão' },
  { id:'corpo_inteiro', emoji:'⚙️', name:'Corpo Inteiro', desc:'4 semanas seguidas treinando peito, costas, ombros, braços e pernas', cat:'lift', nv:'rara', r:'rara', xp:80, de:'Quatro semanas seguidas sem esquecer nenhum grupo muscular.', sg:'Uma engrenagem parada segura todas as outras.', rq:'Peito, costas, ombros, braços e pernas em 4 semanas seguidas' },
  { id:'walk_km_200', emoji:'🥾', name:'200 km a Pé', desc:'Distância total caminhando: 200 km', cat:'walk', nv:'especial', r:'epica', xp:120, de:'Duzentos quilômetros de caminhada somados.', sg:'Cada passo parece pouco. Juntos, viraram uma viagem.', rq:'200 km de caminhada no total' },
  { id:'meio_ano', emoji:'⚓', name:'Meio Ano Firme', desc:'24 semanas no ritmo em 26', cat:'streak', nv:'especial', r:'epica', xp:120, de:'Seis meses com quase todas as semanas no ritmo do plano.', sg:'O mar mexe. A âncora fica.', rq:'24 semanas no ritmo dentro de 26 semanas' },
  { id:'ano_12meses', emoji:'🌅', name:'Doze Meses', desc:'12 meses seguidos no ritmo', cat:'streak', nv:'especial', r:'lendaria', xp:200, de:'Um ano inteiro de treino, mês após mês.', sg:'Doze pedras, uma por mês. Nenhuma ficou faltando.', rq:'12 meses seguidos com 3 semanas ou mais no ritmo em cada um' },
  { id:'lift_mil_ton', emoji:'🏋️', name:'Mil Toneladas', desc:'1.000.000 kg somados na musculação', cat:'lift', nv:'especial', r:'lendaria', xp:200, de:'Um milhão de quilos levantados, série por série.', sg:'Ninguém ergue isso de uma vez. Você ergueu aos poucos.', rq:'1.000.000 kg somados, contando carga × repetições' },
  { id:'hib_100', emoji:'🛣️', name:'Ferro e Estrada', desc:'100 treinos de musculação e 100 corridas', cat:'hibrido', nv:'especial', r:'lendaria', xp:200, de:'Cem treinos de força e cem corridas na mesma história.', sg:'Dois caminhos que quase ninguém percorre juntos.', rq:'100 treinos de musculação e 100 corridas' },
  { secret:true, id:'sec_1ano', emoji:'🪐', name:'Um Ano Depois', desc:'Treinou no dia em que fez 1 ano do primeiro treino', cat:'geral', r:'secreta', xp:120, de:'Treino no aniversário do seu primeiro treino.', sg:'A Terra deu uma volta inteira no Sol. Você continua aqui.', rq:'Treinar no dia em que faz 1 ano ou mais do primeiro treino' },
  { secret:true, id:'sec_namosca', emoji:'🎯', name:'Na Mosca', desc:'Terminou uma corrida em 5,00 ou 10,00 km exatos', cat:'geral', r:'secreta', xp:120, de:'O relógio parou no número redondo.', sg:'Nem um passo a menos, nem um passo a mais.', rq:'Importar do relógio uma corrida de 5,00 ou 10,00 km exatos' },
  { secret:true, id:'sec_chuva', emoji:'☔', name:"Debaixo d'Água", desc:'Correu ou caminhou com chuva na cidade', cat:'geral', r:'secreta', xp:120, de:'Um treino na rua, com chuva.', sg:'O tempo fechou. O seu plano continuou aberto.', rq:'Correr ou caminhar na rua com chuva na cidade, sem tempestade' }
];
const MT3663_IDS = MT3663_NOVAS.map(t => t.id), MT3663_GRUPOS = ['Peito', 'Costas', 'Ombros', 'Braços', 'Pernas'];
// o = { agora, sess:[sessões válidas, com _t], ritmo:{'AAAA-MM-DD' da segunda: 's'|'f'|'n'}, atual:'s'|'', kg, lift, run, kmWalk, ini:1º treino, grupo:exercício feito=>grupo, chuva, guardado:{id:instante} }
// devolve { id: { ok, n, alvo } }
function mt3663Regras(o){
  const D0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }, mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.getTime(); }, seg = t => { const d = D0(t); return mais(d, 1 - (new Date(d).getDay() || 7)); };
  const chave = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const S = (o.sess || []).filter(x => x && x.at && x.at <= o.agora).slice().sort((a, b) => a.at - b.at), G = o.guardado || {}, R = {}, esta = seg(o.agora);
  const por = (id, n, alvo, ok) => { const v = ok || G[id] || 0; R[id] = { ok:v, n:v ? alvo : Math.max(0, Math.min(n, alvo)), alvo }; };
  const W = Object.assign({}, o.ritmo || {}); if(o.atual === 's') W[chave(esta)] = 's'; const ks = Object.keys(W).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort();

  // 12 meses seguidos: a semana pertence ao mês da segunda-feira dela
  { const M = {}; ks.forEach(k => { const m = k.slice(0, 7); M[m] = M[m] || { s:0, f:0, n:0 }; M[m][W[k]] = (M[m][W[k]] || 0) + 1; });
    const agora = chave(o.agora).slice(0, 7), prox = m => { const [a, b] = m.split('-').map(Number); return b === 12 ? (a + 1) + '-01' : a + '-' + String(b + 1).padStart(2, '0'); }; let c = 0, ok = 0;
    if(ks.length) for(let m = ks[0].slice(0, 7), i = 0; m <= agora && i < 60; m = prox(m), i++){ const q = M[m] || { s:0, f:0, n:0 }, tot = segundas(m) - q.f; if(tot <= 0) continue; if(q.s >= Math.min(3, tot)){ if(++c >= 12) ok = ok || o.agora; } else if(m !== agora) c = 0; }
    por('ano_12meses', c, 12, ok); }
  function segundas(m){ const [a, b] = m.split('-').map(Number); let n = 0; for(let d = new Date(a, b - 1, 1, 12); d.getMonth() === b - 1; d.setDate(d.getDate() + 1)) if(d.getDay() === 1) n++; return n; }

  // 24 em 26: férias saem da conta; semana sem anotação quebra
  { let L = [], ant = null, ok = 0; const s26 = () => L.slice(-26).reduce((a, b) => a + b, 0); ks.forEach(k => { const t = new Date(k + 'T12:00:00').getTime(); if(ant != null && Math.round((t - ant)/864e5) > 8) L = []; ant = t; if(W[k] === 'f') return; L.push(W[k] === 's' ? 1 : 0); if(s26() >= 24) ok = o.agora; });
    if(ant != null && (esta - ant)/864e5 > 15) L = []; por('meio_ano', s26(), 24, ok); }

  por('lift_mil_ton', Math.floor((+o.kg || 0)/1000), 1000, +o.kg >= 1e6 ? o.agora : 0);
  { const a = Math.min(100, +o.lift || 0), b = Math.min(100, +o.run || 0); por('hib_100', a + b, 200, a >= 100 && b >= 100 ? o.agora : 0); }
  por('walk_km_200', +o.kmWalk || 0, 200, +o.kmWalk >= 200 ? o.agora : 0);
  { let m = 0, ok = 0; S.forEach(x => { if(x._t !== 'bike') return; const k = +x.distance || 0; m = Math.max(m, k); if(k >= 20) ok = ok || x.at; }); por('bike_20k', m, 20, ok); }

  // todos os grandes grupos em 4 semanas seguidas
  { const g = o.grupo || (e => e && e.part), Q = {}; S.forEach(x => { if(x._t !== 'musculacao') return; const w = seg(x.at), q = Q[w] = Q[w] || { g:new Set(), em:0 }; (x.exercisesDone || []).forEach(e => { const p = g(e); if(MT3663_GRUPOS.includes(p) && !q.g.has(p)){ q.g.add(p); q.em = x.at; } }); });
    let c = 0, ok = 0; const w0 = S.length ? seg(S[0].at) : esta; for(let w = w0; w <= esta; w = mais(w, 7)){ if(Q[w] && Q[w].g.size === MT3663_GRUPOS.length){ if(++c >= 4) ok = ok || Q[w].em; } else if(w !== esta) c = 0; } por('corpo_inteiro', c, 4, ok); }

  // secretas
  { let ok = 0; if(o.ini){ const a = new Date(o.ini), am = a.getMonth(), ad = a.getDate(), bis = am === 1 && ad === 29; S.forEach(x => { const d = new Date(x.at), b = d.getFullYear() % 4 === 0; if(d.getFullYear() > a.getFullYear() && ((d.getMonth() === am && d.getDate() === ad) || (bis && !b && d.getMonth() === 1 && d.getDate() === 28))) ok = ok || x.at; }); } por('sec_1ano', 0, 1, ok); }
  { const x = S.find(x => x._t === 'corrida' && x.imp && [500, 1000].includes(Math.round((+x.distance || 0)*100))); por('sec_namosca', 0, 1, x ? x.at : 0); }
  por('sec_chuva', 0, 1, +o.chuva || 0);
  return R;
}
// chuva durante o treino: horas = [[instante, código do tempo]] (uma por hora). Garoa não conta; tempestade em qualquer hora do treino anula.
function mt3663Chuva(x, horas){
  if(!x || !['corrida', 'caminhada'].includes(x._t) || !(+x.duration >= 10) || !horas || !horas.length) return false; const b = +x.at, a = b - x.duration*6e4, H = horas.filter(h => h[0] < b && h[0] + 36e5 > a);
  return H.length > 0 && !H.some(h => h[1] >= 95) && H.some(h => (h[1] >= 61 && h[1] <= 67) || (h[1] >= 80 && h[1] <= 82));
}
// quilos por mês: carga × repetições das séries completas; sem elas, o resumo da sessão
function mt3663Quilos(prog, resumo, desde, fora){
  const M = {}, mes = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }, soma = (t, v) => { if(t >= (desde || 0) && v > 0) M[mes(t)] = (M[mes(t)] || 0) + v; };
  new Set([...Object.keys(prog || {}), ...Object.keys(resumo || {})]).forEach(ex => { if(fora && fora(ex)) return; const vis = new Set();
    ((prog || {})[ex] || []).forEach(p => { if(!p || !+p.date || !p.sets || !p.sets.length) return; vis.add(+p.date); soma(+p.date, p.sets.reduce((s, q) => s + Math.min(1000, Math.max(0, +q.peso || 0))*Math.min(200, Math.max(0, +q.reps || 0)), 0)); });
    ((resumo || {})[ex] || []).forEach(r => { if(Array.isArray(r)) r = { d:r[0], v:r[2] }; if(r && +r.d && !vis.has(+r.d)) soma(+r.d, +r.v || 0); }); });
  Object.keys(M).forEach(k => { M[k] = Math.round(M[k]); }); return M;
}
if(typeof module !== 'undefined' && module.exports) module.exports = { mt3663Regras, mt3663Chuva, mt3663Quilos, MT3663_IDS, MT3663_NOVAS };

if(typeof window !== 'undefined' && typeof document !== 'undefined' && typeof TROPHIES !== 'undefined') (function(){
  const E = window.MT357E || MT357E, NOVAS = new Set(MT3663_IDS), GUARDA = ['corpo_inteiro', 'bike_20k', 'sec_1ano', 'sec_namosca', 'ano_12meses', 'meio_ano'];
  // ---------- catálogo ----------
  MT3663_NOVAS.forEach(t => { if(!TROPHIES.some(x => x.id === t.id)){ const { r, xp, de, sg, rq, ...c } = t; TROPHIES.push(c); } });
  try{ MT3663_IDS.forEach(id => { if(!MT_CONQ_FICAM.includes(id)) MT_CONQ_FICAM.push(id); }); for(let i = MT_CONQ_SAIRAM.length - 1; i >= 0; i--) if(NOVAS.has(MT_CONQ_SAIRAM[i])) MT_CONQ_SAIRAM.splice(i, 1); }catch(e){ console.log('conquistas novas (catálogo):', e); }
  try{ Object.assign(TROPHY_ICO, { bike_20k:['bike', '20'], corpo_inteiro:['calcheck', '4'], walk_km_200:['shoe', '200'], meio_ano:['calcheck', '24'], ano_12meses:['calcheck', '12'], lift_mil_ton:['dumbbell', '1000'], hib_100:['hybrid', '100'] }); }catch(e){}

  // ---------- o que fica anotado na conta ----------
  function anotado(){ const z = window.mtMarcoZero ? mtMarcoZero() : 0; let M = state.marcos63; if(!M || typeof M !== 'object' || (M.z || 0) !== z) M = state.marcos63 = { v:1, z, kg:{}, q:{}, t:{}, ini:0, ok:{} }; M.kg = M.kg || {}; M.q = M.q || {}; M.t = M.t || {}; M.ok = M.ok || {}; return M; }
  const fora = ex => { try{ return typeof exTipoRegistro === 'function' && exTipoRegistro(ex) === 'tempo'; }catch(e){ return false; } };
  const mesK = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  // treinos de musculação, corridas e km de caminhada por mês. Não uso state.stats: ele cai quando os treinos passam de 90 dias e vão para o arquivo
  function porMes(L){ const o = {}; L.forEach(x => { const q = o[mesK(x.at)] = o[mesK(x.at)] || [0, 0, 0]; if(x._t === 'musculacao') q[0]++; else if(x._t === 'corrida') q[1]++; else if(x._t === 'caminhada') q[2] = Math.round((q[2] + Math.min(60, Math.max(0, +x.distance || 0)))*100)/100; }); return o; }
  // os mesmos números de state.stats, por mês, na ordem de NOS_TOTAIS
  const NOS_TOTAIS = ['liftTotal', 'runTotal', 'runKmTotal', 'walkTotal', 'walkKmTotal', 'bikeTotal', 'bikeKmTotal'], POS = { corrida:1, caminhada:3, bike:5 };
  function porMesTotais(L){ const o = {}; L.forEach(x => { const q = o[mesK(x.at)] = o[mesK(x.at)] || [0, 0, 0, 0, 0, 0, 0], i = POS[x._t]; if(x._t === 'musculacao') q[0]++; else if(i){ q[i]++; q[i + 1] += +x.distance || 0; } }); Object.values(o).forEach(q => [2, 4, 6].forEach(i => { q[i] = Math.round(q[i]*1e4)/1e4; })); return o; }
  function piso(){ if(!state || !state.user || !state.modules || !state.stats) return; const M = anotado(), S = state.stats, vista = Object.prototype.hasOwnProperty.call(S, 'toJSON'), base = (!vista && M.z && state.marcoZero && state.marcoZero.stats) || {};
    junta(M.t, porMesTotais(mtHist().filter(x => x.at >= M.z)), mesK(Date.now() - 85*864e5));
    NOS_TOTAIS.forEach((k, i) => { const v = (+base[k] || 0) + Object.values(M.t).reduce((s, q) => s + (+q[i] || 0), 0); if(v > (+S[k] || 0) + .01) S[k] = Math.round(v*1000)/1000; }); }
  function junta(A, Q, corte){ Object.keys(A).forEach(k => { if(corte && k > corte && !Q[k]) delete A[k]; }); Object.keys(Q).forEach(k => { const v = A[k]; A[k] = !v || (corte && k > corte) ? Q[k] : Q[k].map((n, i) => Math.max(n, +v[i] || 0)); }); }
  const total = (M, i) => Object.values(M.q).reduce((s, v) => s + (+v[i] || 0), 0);
  function atualiza(M){
    const K = mt3663Quilos(state.progress, state.progResumo, M.z, fora), corte = mesK(Date.now() - 85*864e5);
    // mês inteiro ainda no aparelho: vale a conta de agora (corrigir um peso digitado errado corrige aqui). Mês que já começou a ser arquivado: fica o maior
    Object.keys(M.kg).forEach(k => { if(k > corte && !K[k]) delete M.kg[k]; }); Object.keys(K).forEach(k => { M.kg[k] = k > corte ? K[k] : Math.max(+M.kg[k] || 0, K[k]); });
    const H = E.sessoesValidas(mtHist()).filter(x => x.at >= M.z); junta(M.q, porMes(H), corte); if(H.length && (!M.ini || H[0].at < M.ini)) M.ini = H[0].at; return H;
  }
  const grupo = e => { if(!e) return ''; let p = e.part; if(!p) try{ const x = mtExPorId(e.id); p = x && x.grupo; }catch(x){} p = String(p || ''); return /^ombro/i.test(p) ? 'Ombros' : /^(bra[çc]o|b[ií]ceps|tr[ií]ceps)/i.test(p) ? 'Braços' : /^(perna|gl[úu]teo|quadr|posterior)/i.test(p) ? 'Pernas' : p; };
  let memo = null;
  function calcula(sess){
    const h = mtHist(), k = [h.length, (h[h.length - 1] || {}).at, Math.floor(Date.now()/1000)].join(); if(!sess && memo && memo.k === k && memo.s === state) return memo.r;
    const M = anotado(), H = atualiza(M); let rit = {}, at = ''; try{ at = (window.mtRitmo ? mtRitmo() : {}).agora || ''; rit = (state.ritmo && state.ritmo.s) || {}; }catch(e){}
    if(M.z){ const z = new Date(M.z); z.setHours(0, 0, 0, 0); const c = z.getFullYear() + '-' + String(z.getMonth() + 1).padStart(2, '0') + '-' + String(z.getDate()).padStart(2, '0'); rit = Object.fromEntries(Object.entries(rit).filter(([q]) => q >= c)); }
    const r = mt3663Regras({ agora:Date.now(), sess:sess || H, ritmo:rit, atual:at, kg:Object.values(M.kg).reduce((a, b) => a + (+b || 0), 0), lift:total(M, 0), run:total(M, 1), kmWalk:total(M, 2), ini:M.ini, grupo, chuva:M.chuva, guardado:M.ok });
    GUARDA.forEach(id => { if(r[id].ok && !M.ok[id]) M.ok[id] = r[id].ok; }); if(!sess) memo = { k, s:state, r }; return r;
  }
  const ver = id => { try{ return calcula()[id]; }catch(e){ console.log('conquistas novas:', e); return null; } };
  window.mt3663Regra = { tem:id => NOVAS.has(id), ver, todas:() => calcula(), limpa:() => { memo = null; } };

  // ---------- tempo na hora do treino ----------
  function choveu(){
    const M = anotado(); if(M.chuva || !state.modules) return; const w = typeof weatherData !== 'undefined' ? weatherData : null; if(!w || !w.at || Date.now() - w.at > 3*36e5 || !w.horas || !w.hcode) return;
    if(((state.modules.run || {}).setup || {}).terrain === 'esteira') return; const H = w.horas.map((h, i) => [new Date(h).getTime(), +w.hcode[i]]).filter(h => h[0] > 0);
    const x = E.sessoesValidas(mtHist()).find(x => x.at >= M.z && Date.now() - x.at < 3*36e5 && x.at <= Date.now() && mt3663Chuva(x, H)); if(x) M.chuva = x.at;
  }

  if(typeof mtGancho === 'function') mtGancho('ensureStats', { depois(){ try{ piso(); }catch(e){ console.log('totais:', e); } } });

  // ---------- desbloqueio e progresso ----------
  const abre0 = window.unlockTrophy;
  window.unlockTrophy = function(id){ if(NOVAS.has(id) && !(state.trophies || []).includes(id)){ const r = ver(id); if(!r || !r.ok) return false; } return abre0.apply(this, arguments); };
  try{ unlockTrophy = window.unlockTrophy; }catch(e){}
  const prog0 = window.trophyProgress;
  window.trophyProgress = function(id){ if(NOVAS.has(id)){ const r = ver(id); if(r) return [r.n, r.alvo]; } return prog0.apply(this, arguments); };
  try{ trophyProgress = window.trophyProgress; }catch(e){}
  if(typeof mtGancho === 'function') mtGancho('checkTrophies', { depois(){ if(!state || !state.user || !state.modules) return; let R; try{ memo = null; choveu(); R = calcula(); }catch(e){ console.log('conquistas novas:', e); return; }
    MT3663_IDS.forEach(id => { if(R[id].ok && !(state.trophies || []).includes(id)) window.unlockTrophy(id); }); } });
  // recálculo: o que já foi ganho por algo que saiu do aparelho não se perde
  const rec0 = window.recomputeAchievements;
  if(typeof rec0 === 'function'){ window.recomputeAchievements = function(){ const dt = Object.assign({}, state.trophyDates || {}), fica = (state.trophies || []).filter(id => NOVAS.has(id)), r = rec0.apply(this, arguments); fica.forEach(id => { if((state.conqRevogadas || {})[id]) return; const v = ver(id); if(!v || !v.ok) return; if(!state.trophies.includes(id)) state.trophies.push(id); if(dt[id]) state.trophyDates[id] = dt[id]; }); return r; }; try{ recomputeAchievements = window.recomputeAchievements; }catch(e){} }

  // ---------- uma vez só: os treinos antigos, do arquivo da própria pessoa ----------
  let lendo = false;
  async function antigos(){
    if(lendo || !state || !state.user || !state.modules || typeof arqCarregar !== 'function') return false; const M = anotado(); if(M.arq) return true; if(!arqTemArquivo()){ M.arq = 1; return true; } if(!navigator.onLine) return false; lendo = true; const S = state;
    try{ await arqCarregar(); if(state !== S) return false; const D = arqDados(), K = mt3663Quilos(D.prog, D.resumo, M.z, fora); Object.keys(K).forEach(k => { M.kg[k] = Math.max(+M.kg[k] || 0, K[k]); });
      const T = [...D.lift.map(x => Object.assign({}, x, { _t:'musculacao' })), ...D.run.map(x => Object.assign({}, x, { _t:!x.activity || x.activity === 'corrida' ? 'corrida' : x.activity }))], H = E.sessoesValidas(T).filter(x => x.at >= M.z); if(H.length && (!M.ini || H[0].at < M.ini)) M.ini = H[0].at;
      junta(M.q, porMes(H), ''); junta(M.t, porMesTotais(T.filter(x => x.at >= M.z)), ''); calcula(H); M.arq = 1; memo = null; ensureStats(); checkTrophies(); saveData(); return true;
    }catch(e){ console.log('conquistas novas (arquivo):', e); return false; }finally{ lendo = false; } }
  window.mt3663Regra.antigos = antigos;
  let vez = 0; mtGancho('renderHome', { depois(){ if(vez || !state || !state.user) return; vez = 1; setTimeout(() => { antigos().then(ok => { if(!ok) setTimeout(() => { vez = 0; }, 6e4); }); }, 9000); } });
})();
