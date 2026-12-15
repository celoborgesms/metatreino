// ============================================================================================
// RC 31 (parte B) — VETOR: nova identidade do assistente do MetaTreino.
//
// "Vetor" = direção + intensidade: curto, moderno e ligado a desempenho. Substitui o nome antigo do assistente na interface SEM quebrar referências internas (funções ma*, chaves de
// localStorage e configurações continuam as mesmas; só o nome visível muda).
// Inteligência: 100% local e gratuita — regras + histórico do aluno (parte A), sem API
// externa, sem download de modelo, sem custo por mensagem, funciona offline. O Vetor é
// transparente sobre isso e nunca altera plano/carga sem confirmação do aluno.
// O assistente proativo existente (RC20/RC29.1) continua valendo; o Vetor acrescenta
// análise contextual, plano de corrida pela base real, personalização e memória local.
// ============================================================================================
(function(){
  if(typeof MT31 === 'undefined') return;
  const NOME = 'Vetor';

  // ---------- contexto real do aluno ----------
  function vetorCtx(){
    const p = (state.user && state.user.profile) || {};
    const lift = (state.modules && state.modules.lift) || {};
    const setup = lift.setup || {};
    const hist = typeof mtHist === 'function' ? mtHist() : [];
    return {
      nome: p.nickname || '',
      analise: MT31.analisar(hist),
      planoCorrida: MT31.planoCorrida(hist),
      personalizacao: MT31.personalizacao({
        experiencia: setup.level || p.level || 'iniciante',
        objetivo: setup.goal || p.goal || '',
        idade: +p.age || 0,
        sexo: p.sex === 'f' ? 'feminino' : p.sex === 'm' ? 'masculino' : '',
        diasDisponiveis: +setup.days || 0,
        limitacoes: !!((state.user && state.user.pain && state.user.pain.length)),
        recuperacao: '',
      }),
    };
  }
  // memória contextual local (por conta, só neste aparelho)
  function _memChave(){ try{ const u = typeof uidDados === 'function' && uidDados(); return u ? 'mt_vetor_mem_' + u : ''; }catch(e){ return ''; } }
  function vetorMemoria(){
    try{ const k = _memChave(); return k ? (JSON.parse(localStorage.getItem(k) || '[]')) : []; }catch(e){ return []; }
  }
  function vetorLembrar(fato){
    try{ const k = _memChave(); if(!k) return;
      localStorage.setItem(k, JSON.stringify(MT31.memoriaRegistrar(vetorMemoria(), fato))); }catch(e){}
  }

  // ---------- conversa: novas intenções antes do fluxo existente ----------
  const _ask0 = typeof maAskText === 'function' ? maAskText : null;
  const INTERCEPTA = ['identidade', 'corrida', 'musculacao', 'comunidade'];
  // 'analise' generica ("como estou indo?") ja tem resposta rica (RC29.1: evolucao das
  // cargas + ritmo) — o Vetor so assume o resumo de consistencia/frequencia, sem regredir.
  function _intercepta(texto){
    const i = MT31.intencao(texto);
    if(!i) return false;
    if(i === 'analise') return /resumo da semana|consistencia|frequencia/.test(MT31.norm(texto));
    return INTERCEPTA.includes(i);
  }
  function vetorResponder(texto){
    const intencao = MT31.intencao(texto);
    if(!_intercepta(texto)) return false;
    const resp = MT31.resposta(intencao, vetorCtx());
    if(!resp) return false;
    maThread.push({ who:'user', txt:texto });
    if(typeof renderAssistant === 'function') renderAssistant();
    maReply(resp);
    return true;
  }
  if(_ask0){
    maAskText = function(){
      const inp = $('ma-input');
      const txt = inp ? inp.value.trim() : '';
      if(txt && _intercepta(txt)){
        inp.value = '';
        if(vetorResponder(txt)) return;
      }
      return _ask0.apply(this, arguments);
    };
    window.maAskText = maAskText;
  }
  function vetorPergunta(texto){
    if(typeof openAssistant === 'function' && !$('ma-thread')) openAssistant();
    setTimeout(()=>{ if(!vetorResponder(texto) && _ask0){ const i = $('ma-input'); if(i){ i.value = texto; maAskText(); } } }, 60);
  }

  // ---------- identidade visual: nome, subtítulo honesto e atalhos do Vetor ----------
  const _render0 = typeof renderAssistant === 'function' ? renderAssistant : null;
  if(_render0){
    renderAssistant = function(){
      const r = _render0.apply(this, arguments);
      try{
        const box = $('modal-inner'); if(!box) return r;
        box.querySelectorAll('div').forEach(d=>{
          if(d.textContent.trim() === 'online · responde na hora')
            d.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:var(--primary);box-shadow:0 0 0 3px rgba(var(--primary-rgb),.18)"></span> seu treinador · 100% no aparelho, sem custo';
        });
        const sugs = $('ma-sugs');
        if(sugs && !sugs.querySelector('.vetor-chip')){
          const chips = [['Resumo da semana', 'Resumo da minha semana e consistência'], ['Plano de corrida', 'Monte meu plano de corrida'],
                         ['Divisão e volume', 'Qual divisão e volume para mim?'], ['Quem é você?', 'Quem é você?']];
          sugs.insertAdjacentHTML('afterbegin', chips.map(([lbl, q]) =>
            `<button class="btn btn-ghost vetor-chip" style="padding:7px 12px;font-size:12px;white-space:nowrap;flex-shrink:0;border-color:var(--primary)" onclick="vetorPergunta('${q}')">${lbl}</button>`).join(''));
        }
      }catch(e){}
      return r;
    };
    window.renderAssistant = renderAssistant;
  }
  // RC32: nome corrigido na fonte em todo o app e na página conheca; o MutationObserver
  // de troca em runtime da RC31 foi removido (varredura da árvore a cada render, sem uso).

  // ---------- proatividade na Home: 1 observação real, dispensável, sem insistir ----------
  function vetorCardHome(){
    try{
      if(!state.user || (state.ui && state.ui.tab && state.ui.tab !== 'home')) return;
      if(document.getElementById('vetor-card')) return;
      const A = MT31.analisar(typeof mtHist === 'function' ? mtHist() : []);
      const obs = (A.observacoes || [])[0];
      if(!obs) return;
      const chave = 'mt_vetor_dispensado_' + obs.tipo;
      if(localStorage.getItem(chave) && Date.now() - +localStorage.getItem(chave) < 7 * 86400000) return;
      const ancora = document.querySelector('#scr-home .card, .home-card, #home-content .card');
      if(!ancora) return;
      const card = document.createElement('div');
      card.id = 'vetor-card'; card.className = 'card vetor-card';
      card.innerHTML = `<div class="vetor-card-h"><span class="vetor-avatar" aria-hidden="true">V</span>
          <b>${NOME}</b><button type="button" class="soc-ib vetor-x" aria-label="Dispensar por uma semana">✕</button></div>
        <p>${obs.txt}</p>
        <button type="button" class="btn btn-ghost vetor-mais">Conversar com o ${NOME}</button>`;
      ancora.parentNode.insertBefore(card, ancora.nextSibling);
      card.querySelector('.vetor-x').onclick = ()=>{ try{ localStorage.setItem(chave, String(Date.now())); }catch(e){} card.remove(); };
      card.querySelector('.vetor-mais').onclick = ()=>vetorPergunta('Resumo da minha semana e consistência');
    }catch(e){}
  }
  if(typeof mtGancho === 'function') mtGancho('renderHome', { depois(){ setTimeout(vetorCardHome, 350); } });

  const css = document.createElement('style'); css.id = 'rc31-vetor-css';
  css.textContent = `
.vetor-card{padding:14px 16px;margin:10px 0}
.vetor-card-h{display:flex;align-items:center;gap:9px}
.vetor-card-h b{flex:1;font-size:14px}
.vetor-avatar{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;
  background:linear-gradient(135deg,var(--primary),var(--primary-dark,var(--primary)));color:var(--on-primary,#fff)}
.vetor-card p{margin:8px 0 10px;font-size:13.5px;line-height:1.5;color:var(--text)}
.vetor-x{width:32px;height:32px;color:var(--text-dim)}
.vetor-mais{padding:8px 14px;font-size:12.5px}`;
  document.head.appendChild(css);

  Object.assign(window, { vetorPergunta, vetorCtx, vetorMemoria, vetorLembrar, vetorCardHome, VETOR_NOME: NOME });
})();
