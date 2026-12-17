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
    conquistas: bool(b.conquistas, true)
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
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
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
      const reg = await navigator.serviceWorker.ready;
      const nome = (th.w && (th.w.name || th.w.title)) || 'Treino de hoje';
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
  function itensCentral(){
    const itens = [], agora = Date.now(), cfg = config();
    try{
      if(typeof ccPropostas === 'function'){
        const prop = ccPropostas()
          .map(p => ({ p, estado: typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta' }))
          .find(x => x.estado === 'proposta');
        if(prop) itens.push({ chave: mt359ChaveFato('proposta', prop.p.id, agora),
          prioridade:80, em:agora, titulo:'Proposta de ajuste',
          texto: prop.p.para || prop.p.titulo || 'Há uma proposta para hoje.',
          destino:'proposta', rotulo:'Ver proposta' });
      }
    }catch(e){}
    if($id('rc32-remarcado')) itens.push({
      chave: mt359ChaveFato('remarcado', '', agora), prioridade:70, em:agora,
      titulo:'Treino remarcado', texto:'O treino remarcado para hoje continua no plano.',
      destino:'treino', rotulo:'Abrir treino' });
    try{
      const n = (typeof MTC !== 'undefined' && +MTC._notifN) || 0;
      if(cfg.comunidade && n > 0) itens.push({
        chave: mt359ChaveFato('comunidade', n, agora), prioridade:60, em:agora,
        titulo:'Comunidade',
        texto: n === 1 ? '1 novidade na comunidade.' : n + ' novidades na comunidade.',
        destino:'comunidade', rotulo:'Abrir comunidade' });
    }catch(e){}
    try{
      const pend = ((typeof state !== 'undefined' && state.conqPend) || [])
        .concat(((typeof state !== 'undefined' && state.desafiosEncerrados) || [])
          .filter(x => !x.visto).map(x => ({ k:'mes:' + x.key, at:x.encerradoEm })));
      if(cfg.conquistas && pend.length){
        const em = Math.max(...pend.map(p => +p.at || agora));
        itens.push({ chave:'conquistas:' + pend.map(p => p.k).sort().join('|'),
          prioridade:50, em, titulo:'Conquistas',
          texto: pend.length === 1 ? '1 conquista nova para ver.'
            : pend.length + ' conquistas novas para ver.',
          destino:'conquistas', rotulo:'Abrir conquistas' });
      }
    }catch(e){}
    return itens;
  }
  function centralAtual(){
    return mt359SelecionarCentral(itensCentral(), lerJson('mt359_dispensados', {}), Date.now());
  }
  let sinoCacheEm = 0, sinoCacheN = 0;
  function atualizarSino(forcar){
    const sino = $id('mt353-sino'); if(!sino) return;
    sino.onclick = window.mt359Central;
    const agora = Date.now();
    if(forcar || agora - sinoCacheEm > 10000){
      sinoCacheN = centralAtual().total;
      sinoCacheEm = agora;
    }
    const n = sinoCacheN;
    const badge = sino.querySelector('i');
    if(badge){
      const txt = n > 9 ? '9+' : String(n);
      if(badge.textContent !== txt) badge.textContent = txt;
      if(badge.hidden === !!n) badge.hidden = !n;
    }
    sino.setAttribute('aria-label', n ? 'Notificações (' + n + ')' : 'Notificações');
  }
  window.mt359Dispensar = function(chave){
    const disp = lerJson('mt359_dispensados', {});
    disp[chave] = mt359Dia0() + 86400000;
    const corte = Date.now() - 14 * 86400000;
    Object.keys(disp).forEach(k => { if(disp[k] < corte) delete disp[k]; });
    ls('mt359_dispensados', JSON.stringify(disp));
    atualizarSino(true);
    window.mt359Central();
  };
  window.mt359Central = function(){
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb) return;
    const c = centralAtual();
    const itemHtml = a => `<div class="mt359-aviso">
      <b>${esc(a.titulo)}</b><p>${esc(a.texto)}</p>
      <div class="mt359-acoes">
        <button type="button" class="btn btn-primary"
          onclick="mt359AbrirDestino('${js(a.destino)}')">${esc(a.rotulo)}</button>
        <button type="button" class="btn btn-ghost"
          onclick="mt359Dispensar('${js(a.chave)}')">Ocultar aviso</button>
      </div></div>`;
    const grupo = (titulo, lista) => lista.length
      ? `<div class="mt359-grupo">${titulo}</div>` + lista.map(itemHtml).join('') : '';
    mi.innerHTML = `<div class="mt359-folha">
      <div class="mt359-kicker">Notificações</div><h3>Notificações</h3>
      ${c.total ? grupo('Hoje', c.hoje) + grupo('Esta semana', c.semana)
        : '<p class="mt359-vazio">Nenhum aviso novo. Prontidão fica no Início; o resumo fica em Treinos.</p>'}
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:12px"
        onclick="mt359ConfigNotificacoes()">Configurar notificações</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px"
        onclick="closeModal()">Fechar</button></div>`;
    mb.classList.add('on');
    atualizarSino(true);
  };
  // O sino antigo e qualquer botão residual abrem a central limpa.
  window.mt353Avisos = window.mt359Central;

  // ---------- configurações: quatro interruptores, sem promessa falsa ----------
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
      ['conquistas', 'Conquistas', 'Conquista nova agrupada no sino, uma vez. A coleção continua em Desafios.']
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
    document.querySelectorAll('#scr-sessions .ex').forEach(card => {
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
    mtGancho('openSetLog', { depois(){ setTimeout(limparRegistro, 0); } });
    mtGancho('openExerciseSheet', { depois(name){ arrumarFicha(name); } });
    ['renderHome', 'renderSessions', 'renderProfile', 'goTab', 'cfgIr'].forEach(fn => {
      mtGancho(fn, { depois(){ setTimeout(limpar359, 30); } });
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
  setInterval(limpar359, 5000);
  limpar359();
})();
