// ============================================================================================
// RC 31 (parte B) — META ASSISTENTE: nova identidade do assistente do MetaTreino.
//
// "Meta Assistente" = direção + intensidade: curto, moderno e ligado a desempenho. Substitui o nome antigo do assistente na interface SEM quebrar referências internas (funções ma*, chaves de
// localStorage e configurações continuam as mesmas; só o nome visível muda).
// Inteligência: 100% local e gratuita — regras + histórico do aluno (parte A), sem API
// externa, sem download de modelo, sem custo por mensagem, funciona offline. O Meta Assistente é
// transparente sobre isso e nunca altera plano/carga sem confirmação do aluno.
// O assistente proativo existente (RC20/RC29.1) continua valendo; o Meta Assistente acrescenta
// análise contextual, plano de corrida pela base real, personalização e memória local.
// ============================================================================================
(function(){
  if(typeof MT31 === 'undefined') return;
  const NOME = 'Meta Assistente';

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
  // cargas + ritmo) — o Meta Assistente so assume o resumo de consistencia/frequencia, sem regredir.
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

  // ---------- identidade visual: nome, subtítulo honesto e atalhos do Meta Assistente ----------
  const _render0 = typeof renderAssistant === 'function' ? renderAssistant : null;
  if(_render0){
    renderAssistant = function(){
      const r = _render0.apply(this, arguments);
      try{
        const box = $('modal-inner'); if(!box) return r;
        box.querySelectorAll('div').forEach(d=>{
          if(d.textContent.trim() === 'online · responde na hora'){
            // RC33 acabamento: sem flex:0 0 o flex espremia a bolinha (0,8x7px, um traço);
            // a fonte cai p/ 11px p/ bolinha + texto caberem sem truncar ao lado do seletor.
            d.style.fontSize = '11px';
            d.innerHTML = '<span style="flex:0 0 7px;width:7px;height:7px;border-radius:50%;background:var(--cheio,var(--primary));box-shadow:0 0 0 3px rgba(var(--primary-rgb),.18)"></span><span style="overflow:hidden;text-overflow:ellipsis">no aparelho · sem custo</span>';
          }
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

  // RC33: o cartão de observação na Home saiu (duplicava a prontidão do topo
  // e já estava oculto por CSS desde a RC32). Acesso pelo botão flutuante.
  const css = document.createElement('style'); css.id = 'rc31-vetor-css';
  css.textContent = `
.vetor-card{padding:14px 16px;margin:10px 0}
.vetor-card-h{display:flex;align-items:center;gap:9px}
.vetor-card-h b{flex:1;font-size:14px}
.vetor-avatar{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;
  background:linear-gradient(135deg,var(--cheio,var(--primary)),var(--cheio2,var(--primary-dark,var(--primary))));color:var(--on-primary,#fff)}
.vetor-card p{margin:8px 0 10px;font-size:13px;line-height:1.5;color:var(--text)}
.vetor-x{width:32px;height:32px;color:var(--text-dim)}
.vetor-mais{padding:8px 14px;font-size:12px}`;
  document.head.appendChild(css);

  Object.assign(window, { vetorPergunta, vetorCtx, vetorMemoria, vetorLembrar, VETOR_NOME: NOME });
})();
