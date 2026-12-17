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
    const cfg = $id('cfg-vista');
    return {
      modal: !!((back && back.classList.contains('on')) || $id('mt358-sheet')),
      subvista: !!((perfil && perfil.dataset.vista && perfil.dataset.vista !== 'pf') ||
        (cfg && cfg.dataset.sec)),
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
  function instalarGuarda(){
    if(guardaAtiva || saindo || !elegivel()) return false;
    try{
      history.pushState({ mt3511Raiz:1 }, '');
      guardaAtiva = true;
      return true;
    }catch(e){ return false; }
  }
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
    el.textContent = 'Toque novamente para sair';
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
  const vigia = setInterval(() => {
    if(instalarGuarda()) clearInterval(vigia);
  }, 500);
  setTimeout(() => clearInterval(vigia), 120000);
  document.addEventListener('click', e => {
    if(e.target && e.target.closest && e.target.closest('.tab')) armadoEm = 0;
    instalarGuarda();
  }, true);

  // Mantém a foto do contexto atualizada. No popstate, os ouvintes antigos
  // (modal/perfil) rodam antes e já fecham a camada deles; a foto de antes
  // é o que diz se este voltar era só fechar/voltar um nível. O
  // MutationObserver só chama depois da tarefa do popstate, então a foto
  // não é sobrescrita no meio do evento.
  foto = contexto();
  let fotoTimer = null;
  function agendarFoto(){
    clearTimeout(fotoTimer);
    // 50ms: o MutationObserver chama em microtask entre um ouvinte de
    // popstate e outro; sem o atraso, a foto mudaria no meio do evento.
    fotoTimer = setTimeout(() => { foto = contexto(); }, 50);
  }
  if(window.MutationObserver){
    new MutationObserver(agendarFoto).observe(document.body,
      { attributes:true, attributeFilter:['class', 'data-vista', 'data-sec'],
        subtree:true });
  }
  document.addEventListener('click', agendarFoto, true);

  window.addEventListener('popstate', () => {
    if(!guardaAtiva || saindo) return;
    // Destino é a própria guarda: este voltar só fechou modal/subtela que
    // estava acima dela. Voltar da raiz cai na entrada inicial, sem guarda.
    if(history.state && history.state.mt3511Raiz){ agendarFoto(); return; }
    const ctx = foto || contexto();
    agendarFoto();
    const d = mt3511DecidirVoltar(Object.assign({}, ctx,
      { agora:Date.now(), armadoEm, janelaMs:MT3511.janelaMs }));
    armadoEm = d.armadoEm;
    if(d.acao === 'fechar-modal' || d.acao === 'voltar-subvista'){
      esconderToast();
      return; // quem fecha/volta um nível é o fluxo que já existia
    }
    if(d.acao === 'ir-inicio'){
      esconderToast();
      try{ if(typeof goTab === 'function') goTab('home'); }catch(e){}
      try{ history.pushState({ mt3511Raiz:1 }, ''); }catch(e){}
      return;
    }
    if(d.acao === 'confirmar-sair'){
      mostrarToast();
      try{ history.pushState({ mt3511Raiz:1 }, ''); }catch(e){}
      return;
    }
    if(d.acao === 'sair'){
      saindo = true;
      guardaAtiva = false;
      esconderToast();
      try{ history.back(); }catch(e){}
    }
  });

  window.mt3511EstadoVoltar = function(){
    return { guardaAtiva, saindo, armadoEm, contexto:contexto(), foto };
  };
})();
// =====================================================================
