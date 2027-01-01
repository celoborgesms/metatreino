// =====================================================================
// RC 35.11 — boneco legível + voltar sem sair por acidente.
// O desenho do corpo usa cinza/grafite legível (CSS no fim do index.html),
// sem 360/lateral. O voltar fecha modal/subtela primeiro, depois volta ao
// Início e só no Início pede o segundo toque para sair.
// Núcleo puro MT3511 testável em Node: testes/rc3511-boneco-voltar.test.js.
// =====================================================================

function mt3511DecidirVoltar(entrada){
  const e = entrada || {};
  const agora = e.agora == null ? Date.now() : +e.agora;
  const armadoEm = +e.armadoEm || 0;
  const janela = Math.max(0, +e.janelaMs || 2000);
  if(e.modal) return { acao:'fechar-modal', armadoEm:0 };
  if(e.subvista) return { acao:'voltar-subvista', armadoEm:0 };
  if(e.aba && e.aba !== 'home') return { acao:'ir-inicio', armadoEm:0 };
  if(armadoEm && agora - armadoEm >= 0 && agora - armadoEm <= janela)
    return { acao:'sair', armadoEm:0 };
  return { acao:'confirmar-sair', armadoEm:agora, janelaMs:janela };
}

const MT3511 = { decidirVoltar:mt3511DecidirVoltar, janelaMs:2000 };
if(typeof window !== 'undefined') window.MT3511 = MT3511;
if(typeof module !== 'undefined' && module.exports) module.exports = MT3511;

if(typeof window !== 'undefined' && typeof document !== 'undefined') (function(){
  let guardaAtiva = false;
  let saindo = false;
  let armadoEm = 0;
  let foto = null;
  let toastTimer = null;

  const $id = id => document.getElementById(id);
  function abaAtual(){
    try{
      if(typeof state !== 'undefined' && state && state.ui && state.ui.tab)
        return state.ui.tab;
    }catch(e){}
    const ativa = document.querySelector('.screen.active');
    const mapa = { 'scr-home':'home', 'scr-sessions':'sessions',
      'scr-library':'library', 'scr-challenges':'challenges',
      'scr-perf':'perf', 'scr-history':'history', 'scr-plan':'plan',
      'scr-profile':'profile' };
    return ativa ? (mapa[ativa.id] || '') : '';
  }
  function contexto(){
    const back = $id('modal-back');
    const perfil = $id('scr-profile');
    const cfg = $id('cfg-vista'), pg = $id('scr-perf');   // 2027.3: assunto aberto em Progresso
    return {
      modal: !!((back && back.classList.contains('on')) || $id('mt358-sheet') || $id('mt-perg')),
      subvista: !!((perfil && perfil.dataset.vista && perfil.dataset.vista !== 'pf') ||
        (cfg && cfg.dataset.sec) || (pg && pg.classList.contains('active') && pg.dataset.vista && pg.dataset.vista !== 'ini')),
      aba: abaAtual()
    };
  }
  function elegivel(){
    const ativa = document.querySelector('.screen.active');
    if(!ativa || ativa.id === 'scr-auth') return false;
    try{
      if(typeof state !== 'undefined' && state && !state.user) return false;
    }catch(e){}
    return true;
  }
  // RC 36.24: o Chrome do Android PULA, no botão Voltar, todo registro criado sem um toque da pessoa. A guarda antiga nascia de um
  // timer e era recriada dentro do próprio Voltar, então o app fechava sem aviso. Agora várias guardas numeradas são criadas DURANTE
  // um toque, e o Voltar só consome as que existem (nunca cria).
  const GUARDAS = 6;
  const nivel = () => { const s = history.state; return s && s.mt3511Raiz ? (+s.n || 1) : 0; };
  const alheio = () => { const s = history.state; return !!(s && !s.mt3511Raiz && Object.keys(s).length); };
  function instalarGuarda(comToque){
    if(saindo || !comToque || !elegivel() || alheio() || contexto().modal) return false;
    const base = nivel(); if(base >= GUARDAS - 1) return false;
    try{ for(let n = base + 1; n <= GUARDAS; n++) history.pushState({ mt3511Raiz:1, n }, ''); guardaAtiva = true; espera(false); return true; }catch(e){ return false; }
  }
  // no aviso, vai para a base da pilha: o próximo Voltar é o do próprio Android e fecha o app. Sem segundo toque, volta para cima.
  let saltoT = 0, saltando = 0;
  function espera(liga){ clearTimeout(saltoT); saltoT = 0; if(liga) saltoT = setTimeout(() => { saltoT = 0; if(!nivel() && !alheio() && saltando){ const n = saltando; saltando = 0; ignora = true; history.go(n); } }, MT3511.janelaMs + 150); }
  let ignora = false;
  document.addEventListener('visibilitychange', () => { if(document.hidden){ clearTimeout(saltoT); saltoT = 0; saltando = 0; armadoEm = 0; esconderToast(); } });   // RC 36.26
  function mostrarToast(){
    let el = $id('mt3511-toast');
    if(!el){
      el = document.createElement('div');
      el.id = 'mt3511-toast';
      el.className = 'mt3511-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = 'Toque em voltar de novo para sair do app';
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), MT3511.janelaMs);
  }
  function esconderToast(){
    const el = $id('mt3511-toast');
    if(el) el.classList.remove('on');
    clearTimeout(toastTimer);
  }

  // A guarda entra uma vez, depois do login. Modal e subtela continuam
  // empilhando os próprios registros acima dela, como já faziam.
  // 'click' e 'pointerup' carregam a ativação do toque; capture para vir antes de quem abre janela
  ['pointerup', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, e => {
    if(!e.isTrusted || (ev === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; if(e.target && e.target.closest && e.target.closest('.tab')) armadoEm = 0;
    instalarGuarda(true);
  }, true));

  // Mantém a foto do contexto atualizada. No popstate, os ouvintes antigos
  // (modal/perfil) rodam antes e já fecham a camada deles; a foto de antes
  // é o que diz se este voltar era só fechar/voltar um nível. O
  // MutationObserver só chama depois da tarefa do popstate, então a foto
  // não é sobrescrita no meio do evento.
  foto = contexto();
  let fotoTimer = null;
  function agendarFoto(){
    if(fotoTimer) return;   // RC 36.24: telas com animação mudam classe sem parar; reiniciar o relógio a cada mudança deixava a foto velha
    // 50ms: o MutationObserver chama em microtask entre um ouvinte de
    // popstate e outro; sem o atraso, a foto mudaria no meio do evento.
    fotoTimer = setTimeout(() => { fotoTimer = null; foto = contexto(); }, 50);
  }
  if(window.MutationObserver){
    new MutationObserver(agendarFoto).observe(document.body,
      { attributes:true, attributeFilter:['class', 'data-vista', 'data-sec'],
        subtree:true });
  }
  document.addEventListener('click', agendarFoto, true);

  // quantos registros deste mesmo app ficam abaixo do atual (a base é o primeiro deles)
  function ateBase(){
    try{ const E = navigation.entries(), i = navigation.currentEntry.index; let k = i; while(k > 0 && E[k - 1].sameDocument) k--; return i - k; }catch(e){ return nivel(); }
  }
  function sair(){ saindo = true; esconderToast(); const k = ateBase(); try{ history.go(-(k + 1)); }catch(e){} setTimeout(() => { saindo = false; armadoEm = 0; }, 1200); }
  let ultimo = nivel();
  window.addEventListener('popstate', () => {
    if(saindo) return; const n = nivel(), veio = ultimo; ultimo = n;
    if(ignora){ ignora = false; armadoEm = 0; agendarFoto(); return; }
    if(!guardaAtiva && !n && !veio) return;
    const ctx = Object.assign({}, foto || contexto(), { aba:abaAtual() }); agendarFoto();
    if(armadoEm && !n && Date.now() - armadoEm <= MT3511.janelaMs + 100){ sair(); return; }   // segundo toque caiu em outro registro do próprio app
    if(alheio()) return;
    // voltou de uma janela/subtela (que empilha o próprio registro) para a guarda: quem fecha é o fluxo de sempre
    if(ctx.modal || ctx.subvista){ esconderToast(); return; }
    const d = mt3511DecidirVoltar(Object.assign({}, ctx, { agora:Date.now(), armadoEm:0, janelaMs:MT3511.janelaMs }));
    if(d.acao === 'ir-inicio'){ esconderToast(); try{ if(typeof goTab === 'function') goTab('home'); }catch(e){} return; }
    armadoEm = d.armadoEm; mostrarToast();
    const pulo = ateBase(); if(pulo > 0){ saltando = pulo; ignora = true; history.go(-pulo); } else saltando = 0;
    espera(true);
  });

  window.mt3511EstadoVoltar = function(){
    return { guardaAtiva, nivel:nivel(), saindo, armadoEm, contexto:contexto(), foto };
  };
})();
// =====================================================================
// RC 35.12 — recuperação ao desbloquear + varredura de travamentos.
//
// Causa exata no aparelho não foi reproduzida no headless. A auditoria
// encontrou mecanismos reais capazes de produzir o sintoma (tela visível,
// sem clique e sem rolagem):
//  • overlays de tela cheia com opacity:0, sem pointer-events:none, cuja
//    remoção dependia só de timer/rAF congelados com a tela bloqueada;
//  • classe órfã nr-aberta mantendo body{overflow:hidden} sem folha aberta;
//  • arrasto do Personalizar interrompido pelo bloqueio, com touchmove
//    preventDefault permanente;
//  • atualização automática ao ocultar recarregando com modal/folha aberta.
// Esta camada só reconcilia órfãos no retorno. Modal/ficha/registro com
// conteúdo, folha numérica visível e valores digitados são preservados;
// nenhum render completo é forçado e nada é lido/gravado no Firestore.
// Núcleo puro MT3512 testável em Node.
// =====================================================================

function mt3512DecidirRecuperacao(entrada){
  const e = entrada || {};
  const acoes = [];
  const modalLegitimo = !!(e.modalAberto && !e.modalVazio);
  const folhaLegitima = !!e.nrFolhaAberta;
  const sheetLegitima = !!e.sheetExiste;

  if(e.modalAberto && e.modalVazio) acoes.push('fechar-modal-orfao');
  if(e.nrClasse && !folhaLegitima) acoes.push('remover-nr-aberta');
  if(e.sheetClasse && !sheetLegitima) acoes.push('remover-sheet-classe');

  (Array.isArray(e.overlays) ? e.overlays : []).forEach(o => {
    if(!o || !o.id || o.display === 'none') return;
    const invisivel = (+o.opacidade || 0) <= 0.01;
    const introVencida = (o.id === 'mt-abertura' || o.id === 'mt-saz-ov') &&
      e.appPronto && (+e.ocultoMs || 0) >= 3000;
    const diagVencido = o.id === 'mt-diag' && e.appPronto;
    if(invisivel || o.saida || introVencida || diagVencido)
      acoes.push('remover-overlay:' + o.id);
  });

  if(e.arrastoEditando) acoes.push('cancelar-arrasto');
  if(e.toqueLongo) acoes.push('cancelar-toque-longo');

  const camadaLegitima = modalLegitimo || folhaLegitima || sheetLegitima;
  if(!camadaLegitima && (e.bodyOverflowInline === 'hidden' ||
      e.htmlOverflowInline === 'hidden' || e.bodyPointerInline === 'none' ||
      e.htmlPointerInline === 'none' || e.bodyTouchInline === 'none' ||
      e.htmlTouchInline === 'none' || e.bodyPositionInline === 'fixed'))
    acoes.push('limpar-travas-inline');

  if(e.logado && e.telasAtivas !== 1) acoes.push('restaurar-tela');
  if(e.logado && e.telaPrincipal && e.barraOculta && !e.editando)
    acoes.push('mostrar-barra');

  return { acoes, modalLegitimo, folhaLegitima, sheetLegitima };
}

const MT3512 = { decidirRecuperacao: mt3512DecidirRecuperacao };
if(typeof window !== 'undefined') window.MT3512 = MT3512;
if(typeof module !== 'undefined' && module.exports) module.exports = MT3512;

if(typeof window !== 'undefined' && typeof document !== 'undefined') (function(){
  const $id = id => document.getElementById(id);
  let ocultoEm = 0;
  let agendado = null;
  let ultimaRecuperacao = 0;
  let ultimasAcoes = [];

  function modalVazio(){
    const mi = $id('modal-inner');
    if(!mi) return true;
    if((mi.textContent || '').trim()) return false;
    return !mi.querySelector('iframe,input,textarea,select,button,img,svg,canvas,video');
  }
  function folhaAberta(){
    return !!document.querySelector('#nr-fundo.on, #mc-fundo.on');
  }
  function camadaAberta(){
    const mb = $id('modal-back');
    return !!((mb && mb.classList.contains('on') && !modalVazio()) ||
      folhaAberta() || $id('mt358-sheet') || $id('mt354-video-sheet') ||
      document.querySelector('.fv-full, .sa-stage.on, .sa-intro.on') ||
      document.documentElement.classList.contains('mt-editando') ||
      document.fullscreenElement);
  }
  function foto(ocultoMs){
    const mb = $id('modal-back');
    const ativas = [...document.querySelectorAll('.screen.active')];
    const ativa = ativas[0];
    const principais = ['scr-home','scr-sessions','scr-challenges','scr-perf',
      'scr-profile','scr-library','scr-plan','scr-history'];
    const seletores = ['#building-ov','#mt-monta-ov','#mt-etapas-ov',
      '.sa-stage','.sa-intro','#special-reveal','.cq-aviso',
      '#mt-abertura','#mt-saz-ov','#mt-diag','.fv-full'];
    const overlays = [];
    seletores.forEach(sel => document.querySelectorAll(sel).forEach((el, i) => {
      const s = getComputedStyle(el);
      overlays.push({
        id: el.id || (sel.replace(/^[#.]/,'') + '-' + i),
        display: s.display,
        opacidade: parseFloat(s.opacity),
        saida: el.classList.contains('ab-sai') || el.classList.contains('mf-sai') ||
          el.classList.contains('saindo')
      });
    }));
    let arrasto = false, toqueLongo = false;
    try{ arrasto = !!(typeof ED !== 'undefined' && ED && ED.arrasto); }catch(e){}
    try{ toqueLongo = typeof _edLp !== 'undefined' && !!_edLp; }catch(e){}
    return {
      modalAberto: !!(mb && mb.classList.contains('on')),
      modalVazio: modalVazio(),
      nrFolhaAberta: folhaAberta(),
      nrClasse: document.documentElement.classList.contains('nr-aberta'),
      sheetExiste: !!($id('mt358-sheet') || $id('mt354-video-sheet')),
      sheetClasse: document.documentElement.classList.contains('mt358-sheet-aberta'),
      overlays,
      appPronto: !!window.__mtOk,
      ocultoMs: ocultoMs || 0,
      arrastoEditando: arrasto,
      toqueLongo,
      bodyOverflowInline: document.body.style.overflowY || document.body.style.overflow,
      htmlOverflowInline: document.documentElement.style.overflowY ||
        document.documentElement.style.overflow,
      bodyPointerInline: document.body.style.pointerEvents,
      htmlPointerInline: document.documentElement.style.pointerEvents,
      bodyTouchInline: document.body.style.touchAction,
      htmlTouchInline: document.documentElement.style.touchAction,
      bodyPositionInline: document.body.style.position,
      logado: (() => { try{ return !!(typeof state !== 'undefined' && state && state.user); }catch(e){ return false; } })(),
      telasAtivas: ativas.length,
      telaPrincipal: !!(ativa && principais.includes(ativa.id)),
      barraOculta: !!($id('tabbar') && $id('tabbar').classList.contains('hidden')),
      editando: document.documentElement.classList.contains('mt-editando')
    };
  }
  function restaurarTela(){
    const mapa = { home:'scr-home', sessions:'scr-sessions', library:'scr-library',
      challenges:'scr-challenges', perf:'scr-perf', history:'scr-history',
      plan:'scr-plan', profile:'scr-profile' };
    let alvo = null;
    try{
      const tab = typeof state !== 'undefined' && state && state.ui && state.ui.tab;
      alvo = $id(mapa[tab] || 'scr-home');
    }catch(e){}
    if(!alvo) alvo = $id('scr-home') || document.querySelector('.screen');
    if(!alvo) return;
    document.querySelectorAll('.screen.active').forEach(s => {
      if(s !== alvo) s.classList.remove('active');
    });
    alvo.classList.add('active');
  }
  function recuperar(motivo, ocultoMs){
    if(document.visibilityState === 'hidden') return [];
    const f = foto(ocultoMs);
    const d = mt3512DecidirRecuperacao(f);
    ultimasAcoes = d.acoes.slice();
    d.acoes.forEach(acao => {
      try{
        if(acao === 'fechar-modal-orfao'){
          const mb = $id('modal-back');
          if(mb) mb.classList.remove('on','video-open','ex-open','award-dark');
        } else if(acao === 'remover-nr-aberta'){
          document.documentElement.classList.remove('nr-aberta');
        } else if(acao === 'remover-sheet-classe'){
          document.documentElement.classList.remove('mt358-sheet-aberta');
        } else if(acao.indexOf('remover-overlay:') === 0){
          const id = acao.slice('remover-overlay:'.length);
          document.querySelectorAll('#building-ov,#mt-monta-ov,#mt-etapas-ov,' +
            '.sa-stage,.sa-intro,#special-reveal,.cq-aviso,#mt-abertura,#mt-saz-ov,#mt-diag,.fv-full')
            .forEach((el, i) => {
              const chave = el.id || (el.className.split(/\s+/)[0] + '-' + i);
              if(chave === id || el.id === id){
                try{ el.__parar && el.__parar(); }catch(e){}
                el.remove();
              }
            });
          const direto = $id(id);
          if(direto) direto.remove();
        } else if(acao === 'cancelar-arrasto'){
          if(typeof _edArrastoFim === 'function') _edArrastoFim(null, true);
        } else if(acao === 'cancelar-toque-longo'){
          try{
            if(typeof _edLp !== 'undefined' && _edLp){
              clearTimeout(_edLp.t); _edLp = null;
            }
          }catch(e){}
          document.documentElement.classList.remove('mt-lp');
        } else if(acao === 'limpar-travas-inline'){
          [document.documentElement, document.body].forEach(el => {
            if(el.style.overflow === 'hidden') el.style.removeProperty('overflow');
            if(el.style.overflowY === 'hidden') el.style.removeProperty('overflow-y');
            if(el.style.pointerEvents === 'none') el.style.removeProperty('pointer-events');
            if(el.style.touchAction === 'none') el.style.removeProperty('touch-action');
          });
          if(document.body.style.position === 'fixed'){
            document.body.style.removeProperty('position');
            document.body.style.removeProperty('top');
            document.body.style.removeProperty('left');
            document.body.style.removeProperty('right');
            document.body.style.removeProperty('width');
          }
        } else if(acao === 'restaurar-tela'){
          restaurarTela();
        } else if(acao === 'mostrar-barra'){
          const tb = $id('tabbar');
          if(tb) tb.classList.remove('hidden');
        }
      }catch(e){}
    });
    ultimaRecuperacao = Date.now();
    return ultimasAcoes;
  }
  // RC 36.26: depois de um tempo fora, pede ao navegador um quadro novo da tela inteira (a imagem antiga pode ter sido descartada)
  function redesenha(){ const h = document.documentElement; h.style.opacity = '.999'; setTimeout(() => { h.style.removeProperty('opacity'); }, 60); }
  function agendar(motivo){
    if(agendado) return;
    const ocultoMs = ocultoEm ? Date.now() - ocultoEm : 0;
    agendado = setTimeout(() => {
      agendado = null;
      recuperar(motivo, ocultoMs);
      if(ocultoMs >= 5000) redesenha();
      // Segunda conferência curta: timers vencidos durante o bloqueio podem
      // recriar/remover camadas logo após o primeiro retorno.
      if(ocultoMs >= 3000) setTimeout(() => recuperar(motivo + '-2', ocultoMs), 700);
      ocultoEm = 0;
    }, 80);
  }
  function aoOcultar(){
    ocultoEm = Date.now();
    // Arrasto/toque longo não sobrevivem ao bloqueio: cancelar já ao ocultar,
    // sem sair do modo de edição e sem salvar ordem parcial silenciosamente.
    try{ if(typeof _edArrastoFim === 'function') _edArrastoFim(null, true); }catch(e){}
    try{
      if(typeof _edLp !== 'undefined' && _edLp){ clearTimeout(_edLp.t); _edLp = null; }
    }catch(e){}
    document.documentElement.classList.remove('mt-lp');
  }

  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'hidden') aoOcultar();
    else agendar('visibilitychange');
  });
  window.addEventListener('pagehide', aoOcultar);
  window.addEventListener('pageshow', () => agendar('pageshow'));
  window.addEventListener('focus', () => agendar('focus'));
  document.addEventListener('resume', () => agendar('resume'));
  window.addEventListener('online', () => agendar('online'));

  // Voltar com folha numérica/tempo aberta fecha a folha, em vez de agir
  // por baixo dela na guarda da 35.11. Capture + stopImmediatePropagation
  // só neste caso comprovado; modal legítimo continua no fluxo antigo.
  window.addEventListener('popstate', e => {
    const nr = document.querySelector('#nr-fundo.on');
    const mc = document.querySelector('#mc-fundo.on');
    if(!nr && !mc) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    try{
      if(mc && typeof mcFechar === 'function') mcFechar();
      else if(nr && typeof nrFechar === 'function') nrFechar();
    }catch(err){}
    document.documentElement.classList.remove('nr-aberta');
    // A entrada consumida era a guarda da raiz: repor para o próximo Voltar
    // continuar pedindo confirmação em vez de sair sem aviso.
    try{ history.pushState({ mt3511Raiz:1 }, ''); }catch(err){}
  }, true);

  // nrFechar antigo retornava antes de remover nr-aberta se a folha sumisse.
  if(typeof window.nrFechar === 'function'){
    const nrFecharAntes = window.nrFechar;
    window.nrFechar = function(){
      const r = nrFecharAntes.apply(this, arguments);
      if(!folhaAberta()) document.documentElement.classList.remove('nr-aberta');
      return r;
    };
    try{ nrFechar = window.nrFechar; }catch(e){}
  }
  if(typeof window.mcFechar === 'function'){
    const mcFecharAntes = window.mcFechar;
    window.mcFechar = function(){
      const r = mcFecharAntes.apply(this, arguments);
      if(!folhaAberta()) document.documentElement.classList.remove('nr-aberta');
      return r;
    };
    try{ mcFechar = window.mcFechar; }catch(e){}
  }

  // Bloquear a tela com algo aberto nunca pode disparar a atualização
  // automática que recarrega a página. Sem camada aberta, regra antiga vale.
  if(typeof window._podeAtualizarAgora === 'function' ||
      typeof _podeAtualizarAgora === 'function'){
    const podeAntes = _podeAtualizarAgora;
    const podeNovo = function(){
      if(document.visibilityState === 'hidden' && camadaAberta()) return false;
      return podeAntes.apply(this, arguments);
    };
    window._podeAtualizarAgora = podeNovo;
    try{ _podeAtualizarAgora = podeNovo; }catch(e){}
  }

  // ---- rajada de desbloqueio: cortar trabalho repetido sem mudar tela ----
  // Tema já aplicado não reconstrói a grade nem acorda observers a cada
  // desbloqueio (mtPlanoVerifica -> mtTemaConfere -> applyTheme).
  if(typeof applyTheme === 'function'){
    const applyAntes = applyTheme;
    const applyNovo = function(t, naoGuardar){
      try{
        const alvo = typeof normalizaTema === 'function' ? normalizaTema(t) : t;
        const atual = document.documentElement.getAttribute('data-theme');
        const grade = $id('theme-grid');
        if(alvo && alvo === atual && grade && grade.children.length &&
            (naoGuardar || (() => { try{
              return localStorage.getItem(THEME_KEY) === alvo;
            }catch(e){ return false; } })()))
          return;
      }catch(e){}
      return applyAntes.apply(this, arguments);
    };
    window.applyTheme = applyNovo;
    try{ applyTheme = applyNovo; }catch(e){}
  }
  // Conferência de plano no retorno no máximo a cada 5 min (a de hora em
  // hora e a da entrada continuam; virada de dia sempre confere).
  if(typeof mtPlanoVerifica === 'function'){
    const verificaAntes = mtPlanoVerifica;
    let ultimaVerificacao = 0, ultimoDia = '';
    const verificaNovo = function(){
      const agora = Date.now();
      const dia = new Date(agora).toDateString();
      if(ultimaVerificacao && dia === ultimoDia &&
          agora - ultimaVerificacao < 5 * 60 * 1000) return;
      ultimaVerificacao = agora; ultimoDia = dia;
      return verificaAntes.apply(this, arguments);
    };
    window.mtPlanoVerifica = verificaNovo;
    try{ mtPlanoVerifica = verificaNovo; }catch(e){}
  }
  // RC 36.73: syncToCloud deduplica por conteúdo, inclusive quando a aba está oculta.
  // Ciclo inserir/remover da dica de progressão: a 35.9 removia
  // .card-info do registro a cada 5 s e a 35.10 reinseria por observer.
  // Renomear a classe da dica (mesmo visual via CSS) encerra o ciclo;
  // a 35.10 continua encontrando a dica pelo texto entre os .card.
  try{
    const mi = $id('modal-inner');
    if(mi && window.MutationObserver){
      const renomear = () => mi.querySelectorAll(
        ':scope > .card.mt3510-dica.card-info,' +
        ':scope > .card.mt3510-dica.card-ok,' +
        ':scope > .card.mt3510-dica.card-warn').forEach(el => {
          el.classList.remove('card-info','card-ok','card-warn');
          el.classList.add('mt3512-dica');
        });
      new MutationObserver(renomear).observe(mi, { childList:true });
      renomear();
    }
  }catch(e){}

  window.mt3512Recuperar = recuperar;
  window.mt3512Estado = function(){
    return { ultimasAcoes: ultimasAcoes.slice(), ultimaRecuperacao,
      foto: foto(0) };
  };
})();
