// =====================================================================
// RC 35.10 — musculação igual à RC29.1 enviada por Marcelo, sobre a 35.9.
//
// O núcleo do cartão/registro/ficha da RC29.1 continuava no app; o que
// mudou a cara foram camadas posteriores (Pular no cartão, Ver execução,
// Como fazer o exercício, botões/campos ampliados da 35.8 e dica de
// progressão removida do registro na 35.9). Esta camada final devolve
// rótulos, ordem e medidas da RC29.1 sem regredir dados, Firebase,
// comunidade, Premium, notificações parcimoniosas nem a barra opaca.
//
// Tempo de treino: mantido. Se a sessão estiver parada/não iniciada, o
// clique no primeiro Registrar começa a contar na hora. Pausado ou
// encerrado de propósito não retoma; registro seguinte não reinicia.
// =====================================================================
const MT3510 = (function(){
  // Decisão pura do início automático (testável em Node).
  function deveIniciarNoRegistro(o){
    o = o || {};
    if(o.estado !== 'parado') return false;       // rodando/pausado/encerrado: não mexe
    if(!o.modalAberto) return false;              // confirmação de treino pulado cancelada
    if(!o.mesmoExercicio) return false;           // gancho de abertura que não abriu
    if(o.jaTinhaSeries) return false;             // "Editar séries" não é primeiro registro
    return true;
  }
  // Rótulo exato da RC29.1 para cada ação conhecida do cartão.
  function rotuloBotao(acao, textoAtual){
    const t = String(textoAtual || '');
    switch(acao){
      case 'registrar': return /Editar/.test(t) ? '✏️ Editar séries' : '📝 Registrar';
      case 'como': return '▶ Como fazer';
      case 'trocar': return '🔄 Trocar';
      case 'remover': return '🗑️ Remover';
      case 'evolucao': return '📈 Evolução';
      case 'voltar-sugestao': return '↩️ Voltar à sugestão';
      default: return t.trim();
    }
  }
  function acaoDoBotao(onclick, texto){
    const oc = String(onclick || ''), t = String(texto || '');
    if(/mt34Pular\(/.test(oc) || /Pular/.test(t)) return 'pular';
    if(/Ver execução/.test(t)) return 'ver-execucao';
    if(/openSetLog\(/.test(oc)) return 'registrar';
    if(/playExercise\(|mt358Execucao\(/.test(oc) || /Como fazer/.test(t)) return 'como';
    if(/openSwapExercise\(/.test(oc)) return 'trocar';
    if(/removeExtra\(/.test(oc)) return 'remover';
    if(/openExProgress\(/.test(oc)) return 'evolucao';
    if(/unpinExercise\(/.test(oc)) return 'voltar-sugestao';
    return 'outro';
  }
  return { deveIniciarNoRegistro, rotuloBotao, acaoDoBotao };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT3510;
if(typeof window !== 'undefined') window.MT3510 = MT3510;

(function(){
  if(typeof document === 'undefined') return;
  const $id = id => document.getElementById(id);
  const js = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  // Camada antiga apaga o emoji inicial da dica; compara sem ele para
  // não inserir a mesma dica de novo a cada mutação do modal.
  const semEmoji = s => String(s || '').trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  let restaurando = false;

  // ---------- cartão de exercício igual ao da RC29.1 ----------
  function restaurarCartao(card){
    if(!card) return;
    card.classList.remove('mt358-ex');
    card.classList.add('mt3510-ex');
    card.querySelectorAll('.mt34-pulado-selo').forEach(el => el.remove());
    const linha = card.querySelector('.row, .ex-acoes');
    if(!linha) return;
    linha.classList.add('ex-acoes');
    linha.classList.remove('mt358-acoes');
    linha.style.marginTop = '8px';
    linha.style.gap = '6px';
    linha.style.flexWrap = 'wrap';
    [...linha.querySelectorAll('button')].forEach(b => {
      const oc = b.getAttribute('onclick') || '';
      const acao = MT3510.acaoDoBotao(oc, b.textContent);
      // Pular e Ver execução não existiam no cartão da RC29.1.
      // A função/dados de falha continuam (salvar sem séries registra
      // pulado/incompleto e propostas seguem); só o botão sai do cartão.
      if(acao === 'pular' || acao === 'ver-execucao'){ b.remove(); return; }
      if(acao === 'como'){
        const m = oc.match(/mt358Execucao\('([^']*)','([^']*)'/);
        if(m) b.setAttribute('onclick', `playExercise('${js(m[2])}','${js(m[1])}')`);
      }
      const rotulo = MT3510.rotuloBotao(acao, b.textContent);
      // Se o texto já é o da RC29.1 (com ícone de linha no lugar do
      // emoji), não reescreve: reescrever trocaria o ícone por emoji.
      if(acao === 'como' && b.textContent !== '▶ Como fazer\u200b')
        b.textContent = '▶ Como fazer\u200b'; // \u200b: a 35.6 apaga "Como fazer" exato em loop
      else if(rotulo && semEmoji(b.textContent) !== semEmoji(rotulo)) b.textContent = rotulo;
      // A 35.8 apagou o emoji antes do estilo sóbrio virar ícone de linha.
      if(acao === 'registrar' && !b.querySelector('.ico')){
        b.textContent = rotulo;
        try{ if(typeof sobrioProcessa === 'function') sobrioProcessa(b); }catch(e){}
      }
      const principal = acao === 'registrar' || acao === 'voltar-sugestao';
      b.classList.toggle('ex-sec', !principal);
      b.classList.remove('mt358-sec', 'mt358-principal', 'mt359-como');
      b.style.padding = acao === 'voltar-sugestao' ? '6px 10px' : '8px 14px';
      b.style.fontSize = acao === 'voltar-sugestao' ? '11.5px' : '13px';
      b.style.minHeight = '';
      b.style.flex = '';
    });
    // A 35.6 apaga o "▶ Como fazer" do cartão na manutenção dela; ele volta
    // aqui, na posição da RC29.1 (depois do Registrar, antes do Trocar).
    const botoes = [...linha.querySelectorAll('button')];
    if(!botoes.some(b => MT3510.acaoDoBotao(b.getAttribute('onclick') || '', b.textContent) === 'como')){
      const reg = botoes.find(b => /openSetLog\(/.test(b.getAttribute('onclick') || ''));
      const ref = reg || botoes.find(b => /openSwapExercise\(|openExProgress\(/.test(b.getAttribute('onclick') || ''));
      const m = ref && (ref.getAttribute('onclick') || '')
        .match(/(?:openSetLog|openSwapExercise|openExProgress)\('([^']*)'(?:,'([^']*)')?\)/);
      if(ref && m){
        const nomeEl = card.querySelector('.ex-name');
        const nome = m[2] || (nomeEl && nomeEl.childNodes[0]
          ? String(nomeEl.childNodes[0].textContent).trim() : '');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-ghost ex-sec';
        b.style.padding = '8px 14px';
        b.style.fontSize = '13px';
        b.setAttribute('onclick', `playExercise('${js(nome)}','${js(m[1])}')`);
        b.textContent = '▶ Como fazer\u200b';
        if(reg) reg.after(b); else ref.before(b);
      }
    }
  }
  function restaurarCartoes(){
    document.querySelectorAll('#scr-sessions .ex').forEach(restaurarCartao);
  }

  // ---------- folha de registro igual à da RC29.1 ----------
  function restaurarRegistro(){
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb || !mb.classList.contains('on')) return;
    if(typeof curLog === 'undefined' || !curLog) return;
    if(mi.classList.contains('modal-ex')) return; // ficha Como fazer, não registro
    if(!mi.querySelector('.set-row')) return;
    mi.classList.remove('mt358-registro', 'mt359-registro');
    mi.classList.add('mt3510-registro');
    // Vídeo só fora do registro (decisão vigente de Marcelo).
    mi.querySelectorAll('.mt354-video-bt, .mt356-video-bt, .mt358-tecnica,' +
      '.mt358-chips, .mt358-registro-acoes, #mt358-sheet, #mt354-video-sheet')
      .forEach(el => el.remove());
    mi.querySelectorAll('button').forEach(b => {
      if(/Ver execução|Como fazer/.test(b.textContent)) b.remove();
    });
    // O bloco vazio da 35.8 fica oculto para não travar o observer dela.
    const info358 = mi.querySelector('#mt358-registro-info');
    if(info358){
      if(info358.childNodes.length) info358.innerHTML = '';
      info358.hidden = true;
      info358.setAttribute('aria-hidden', 'true');
      info358.style.display = 'none';
    }
    const h3 = mi.querySelector('h3');
    // Título sem brigar com a 35.8, que apaga o 📝 do núcleo a cada
    // mutação do modal; nome, instrução, dica e séries são os da RC29.1.
    if(h3 && curLog.exName && h3.textContent !== curLog.exName)
      h3.textContent = curLog.exName;
    // Dica de progressão do núcleo, removida na 35.9, volta ao lugar antigo:
    // logo depois da instrução, antes das séries.
    try{
      if(typeof smartProgressionHint === 'function'){
        const hint = smartProgressionHint(curLog.exId);
        if(hint && hint.txt){
          const dicas = [...mi.querySelectorAll(':scope > .card')]
            .filter(el => semEmoji(el.textContent) === semEmoji(String(hint.txt).replace(/<\/?b>/g, '')));
          dicas.slice(1).forEach(el => el.remove());
          const existente = dicas[0];
          // Na RC29.1 o aviso do halter vinha antes da dica de progressão.
          if(existente){
            const halter = mi.querySelector('#sl-carga-dica');
            if(halter && (existente.compareDocumentPosition(halter) &
                Node.DOCUMENT_POSITION_FOLLOWING)) halter.after(existente);
          }
          if(!existente){
            const div = document.createElement('div');
            div.className = 'card ' + (hint.cls || 'card-info') + ' mt3510-dica';
            div.style.padding = '12px';
            div.style.marginBottom = '12px';
            const sub = document.createElement('div');
            sub.className = 'card-sub';
            sub.textContent = hint.txt; sub.innerHTML = sub.innerHTML.replace(/&lt;(\/?b)&gt;/g, '<$1>');   // RC 36.61: o negrito da retomada aparecia escrito como <b>; o resto continua escapado
            div.appendChild(sub);
            const intro = mi.querySelector('#sl-carga-dica') || mi.querySelector(':scope > p') || h3;
            if(intro) intro.after(div); else mi.prepend(div);
          }
        }
      }
    }catch(e){}
    // Voltar/Salvar na linha antiga, sem a grade ampliada da 35.8.
    mi.querySelectorAll('.mt358-salvar-linha').forEach(el => {
      el.classList.remove('mt358-salvar-linha');
      el.style.display = 'flex';
      el.style.gap = '8px';
      el.style.marginTop = '14px';
    });
  }

  function restaurar(){
    if(restaurando) return;
    restaurando = true;
    try{ restaurarCartoes(); restaurarRegistro(); }
    catch(e){ console.log('musculação RC29.1 (35.10):', e); }
    finally{ restaurando = false; }
  }
  window.mt3510Restaurar = restaurar;

  // ---------- tempo de treino: começa no clique do primeiro registro ----------
  function iniciarSeParado(exId){
    try{
      const estado = typeof mt356EstadoSessao === 'function' ? mt356EstadoSessao() : null;
      const mb = $id('modal-back');
      const ok = MT3510.deveIniciarNoRegistro({
        estado,
        modalAberto: !!(mb && mb.classList.contains('on')),
        mesmoExercicio: typeof curLog !== 'undefined' && !!curLog && curLog.exId === exId,
        jaTinhaSeries: typeof curLog !== 'undefined' && !!curLog &&
          (!!curLog.__jaFeito || ((curLog.entry && curLog.entry.sets) || []).length > 0)
      });
      if(!ok) return false;
      const w = typeof _tgTreinoDoEx === 'function' ? _tgTreinoDoEx(exId) : null;
      const wk = w && typeof _twk === 'function' ? _twk(w) : '';
      // origem 'registro' (nunca 'manual'): a trava da 35.6 só deixa começar
      // de parado; pausado não retoma e encerrado não religa.
      if(typeof mtSessaoIniciar === 'function') mtSessaoIniciar(wk, Date.now(), 'registro');
      porAbertura = state.liftSessao && state.liftSessao.inicio ? { inicio:state.liftSessao.inicio, exId } : null;
      return typeof mt356EstadoSessao === 'function' && mt356EstadoSessao() === 'rodando';
    }catch(e){ console.log('sessão 1º registro (35.10):', e); return false; }
  }
  window.mt3510IniciarSeParado = iniciarSeParado;
  // RC 36.32: o tempo que começou só por ABRIR o registro volta a zero se a pessoa cancela ou não salva nenhuma série.
  // Antes, abrir e voltar deixava o cronômetro rodando e a duração do treino saía errada.
  let porAbertura = null;
  function desfazAbertura(){
    const p = porAbertura; porAbertura = null; if(!p) return;
    try{
      const s = state.liftSessao; if(!s || s.inicio !== p.inicio || s.origem !== 'registro') return;
      const h0 = new Date(); h0.setHours(0, 0, 0, 0);
      const fez = Object.values(state.progress || {}).some(L => (L || []).some(x => x && x.date >= h0.getTime() && (x.sets || []).length));
      if(fez) return;
      state.liftSessao = null; saveData();
      const a = document.querySelector('.screen.active'); if(a && a.id === 'scr-sessions' && typeof renderSessions === 'function') renderSessions();
    }catch(e){ console.log('tempo do registro cancelado:', e); }
  }

  if(typeof mtGancho === 'function'){
    mtGancho('openSetLog', { depois(exId){
      iniciarSeParado(exId);
      mtLogo(restaurar, 0);
    }});
    mtGancho('renderSetLogModal', { depois(){ restaurarRegistro(); } });
    mtGancho('closeSetLog', { depois(){ mtLogo(desfazAbertura, 0); } });
    ['renderSessions', 'selectSession', 'goTab'].forEach(fn => {
      try{ mtGancho(fn, { depois(){ mtLogo(restaurar, 60); } }); }catch(e){}
    });
  }

  // Camadas antigas ainda reaplicam rótulos por intervalo/observer
  // (35.9 relê o cartão a cada 5s). O observer devolve o padrão RC29.1
  // na hora, sem loop: restaurar() só escreve quando algo difere.
  try{
    const alvo = $id('scr-sessions');
    if(alvo && window.MutationObserver){
      let agendado = false, vezes = 0, janela = 0;
      new MutationObserver(() => {
        if(restaurando || agendado) return;
        // RC 36.26: só os botões da linha de ações. A miniatura do exercício também chama playExercise e não tem texto: aqui ela parecia
        // um "Como fazer" sem rótulo, e o cartão era refeito sem parar, em todas as telas, gastando o celular inteiro.
        const precisa = [...alvo.querySelectorAll('.ex .ex-acoes button')].some(b => {
          const acao = MT3510.acaoDoBotao(b.getAttribute('onclick') || '', b.textContent);
          return acao === 'pular' || acao === 'ver-execucao' ||
            (acao !== 'outro' &&
              semEmoji(b.textContent) !== semEmoji(MT3510.rotuloBotao(acao, b.textContent)));
        }) || [...alvo.querySelectorAll('.ex .ex-acoes')].some(linha =>
          ![...linha.querySelectorAll('button')].some(b =>
            MT3510.acaoDoBotao(b.getAttribute('onclick') || '', b.textContent) === 'como'));
        if(!precisa) return;
        const ag = Date.now(); if(ag - janela > 10000){ janela = ag; vezes = 0; } if(++vezes > 15) return;   // trava: nunca vira laço
        agendado = true;
        setTimeout(() => { agendado = false; restaurarCartoes(); }, 0);
      }).observe(alvo, { childList:true, subtree:true, characterData:true });
    }
  }catch(e){}
  // Registro: camadas antigas removem a dica e tentam voltar com vídeo
  // por observer/manutenção. Devolve a folha da RC29.1 sem loop: só age
  // quando a dica sumiu ou um botão de vídeo apareceu.
  try{
    const mi = $id('modal-inner');
    if(mi && window.MutationObserver){
      let agendado = false;
      new MutationObserver(() => {
        if(restaurando || agendado) return;
        const mb = $id('modal-back');
        if(!mb || !mb.classList.contains('on')) return;
        if(typeof curLog === 'undefined' || !curLog) return;
        if(mi.classList.contains('modal-ex') || !mi.querySelector('.set-row')) return;
        let precisa = !!mi.querySelector('.mt354-video-bt, .mt356-video-bt');
        if(!precisa && typeof smartProgressionHint === 'function'){
          try{
            const hint = smartProgressionHint(curLog.exId);
            const cards = [...mi.querySelectorAll(':scope > .card')];
            const dica = hint && hint.txt
              ? cards.find(el => semEmoji(el.textContent) === semEmoji(hint.txt)) : null;
            const halter = mi.querySelector('#sl-carga-dica');
            precisa = !!(hint && hint.txt && (!dica ||
              (halter && (dica.compareDocumentPosition(halter) &
                Node.DOCUMENT_POSITION_FOLLOWING))));
          }catch(e){}
        }
        if(!precisa) return;
        agendado = true;
        setTimeout(() => { agendado = false; restaurarRegistro(); }, 0);
      }).observe(mi, { childList:true, subtree:true });
    }
  }catch(e){}
  [80, 400, 1200].forEach(ms => setTimeout(restaurar, ms));
  restaurar();
})();
