// ============================================================================================
// RC 32 (parte D) — HOME ENXUTA + VISUAL: padrão novo para quem nunca personalizou
// (saudação + treino de hoje + semana + 1 cartão do Vetor; o resto recolhido atrás de
// "ver mais"), botão da semana de corrida na aba Treinos, lembrete espaçado de foto de
// evolução, lembrete do treino remarcado, FAB que não cobre o CTA e encolhe durante o
// treino, e escala tipográfica/raios mais fechada numa camada escopada (temas intactos).
//
// Quem já personalizou (ocultou/mostrou blocos, ordem própria, modo essencial/completo)
// mantém a tela exatamente como salvou — a decisão é pura e testável:
// MT32_VETOR.homeEnxuta(state) em 99999-rc32-b-vetor.js.
// O cartão do Vetor da RC31 (#vetor-card, só aparecia com observação) é substituído por
// este, que inclui a observação quando existe — dois cartões do mesmo treinador, não.
// ============================================================================================
(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function uid(){ try{ return (typeof uidDados === 'function' && uidDados()) || ''; }catch(e){ return ''; } }
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }

  // ---------- cartão do Vetor na Home (1 só, dispensável por 7 dias) ----------
  function vetorCardHome32(){
    try{
      if(!state.user || (state.ui && state.ui.tab && state.ui.tab !== 'home')) return;
      const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
      const dispensado = +lsGet('mt_vetor_card32_' + uid()) || 0;
      let card = document.getElementById('rc32-vetor-card');
      if(dispensado && Date.now() - dispensado < 7 * 86400000){ if(card) card.remove(); return; }
      // texto: prontidão real > observação do histórico > resumo curto. Sem dado inventado.
      let linha = 'Seu treinador no aparelho: pergunte, registre por texto (“supino 40 por 10”) ou peça o resumo da semana.';
      try{
        const P = typeof mtProntidao === 'function' ? mtProntidao() : null;
        const A = (typeof MT31 !== 'undefined' && typeof mtHist === 'function') ? MT31.analisar(mtHist()) : null;
        const obs = A && (A.observacoes || [])[0];
        if(P && P.tem) linha = `Prontidão de hoje: <b>${esc(P.titulo.toLowerCase())}</b>. ${esc(P.txt)}`;
        else if(obs) linha = esc(obs.txt);
        else if(typeof vetor32DadosResumo === 'function'){
          const R = vetor32DadosResumo();
          if(R.total) linha = `Semana: <b>${R.dias7} dia(s) ativo(s)</b>, consistência de ${R.consistencia}% em 28 dias. Toque em “Resumo da semana” para conquista e ajuste.`;
        }
      }catch(e){}
      if(!card){
        card = document.createElement('div');
        card.id = 'rc32-vetor-card'; card.className = 'card rc32-vetor-card';
        wrap.appendChild(card);
      }
      card.innerHTML = `<div class="rc32-vetor-h"><span class="vetor-avatar" aria-hidden="true">V</span>
          <b>Vetor</b><button type="button" class="rc32-x" aria-label="Dispensar por uma semana">✕</button></div>
        <p>${linha}</p>
        <div class="rc32-vetor-btns">
          <button type="button" class="btn btn-ghost" onclick="openAssistant()">Conversar</button>
          <button type="button" class="btn btn-ghost" onclick="vetor32Resumo()">Resumo da semana</button>
          <button type="button" class="btn btn-ghost" onclick="vetor32SemanaCorrida()">Semana de corrida</button>
        </div>`;
      card.querySelector('.rc32-x').onclick = () => { lsSet('mt_vetor_card32_' + uid(), String(Date.now())); card.remove(); };
    }catch(e){}
  }

  // ---------- lembrete do treino remarcado pelo Vetor (fecha o ciclo do "remarcar") ----------
  function remarcarLembreteHome(){
    try{
      const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
      let card = document.getElementById('rc32-remarcado');
      const marca = state.ui && state.ui.vetorRemarcado;
      const hoje = new Date();
      const hojeStr = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2,'0') + '-' + String(hoje.getDate()).padStart(2,'0');
      if(!marca || marca.para !== hojeStr){ if(card) card.remove(); return; }
      if(!card){
        card = document.createElement('div');
        card.id = 'rc32-remarcado'; card.className = 'card rc32-vetor-card';
        wrap.appendChild(card);
      }
      card.innerHTML = `<div class="rc32-vetor-h"><span class="vetor-avatar" aria-hidden="true">V</span><b>Vetor</b></div>
        <p>Você remarcou o treino de ontem para hoje. O treino do plano de hoje continua valendo — quer abrir?</p>
        <div class="rc32-vetor-btns">
          <button type="button" class="btn btn-ghost" onclick="vetor32AbrirTreinoHoje()">Abrir o treino de hoje</button>
          <button type="button" class="btn btn-ghost" id="rc32-remarcado-x">Dispensar</button>
        </div>`;
      card.querySelector('#rc32-remarcado-x').onclick = () => {
        try{ delete state.ui.vetorRemarcado; if(typeof saveData === 'function') saveData(); }catch(e){}
        card.remove();
      };
    }catch(e){}
  }

  // ---------- lembrete espaçado de foto de evolução (60+ dias, dispensável 30 dias) ----------
  let _fotoChecando = false;
  function fotoLembreteHome(){
    try{
      if(_fotoChecando || typeof fotoListar !== 'function') return;
      if(!state.user || (state.ui && state.ui.tab && state.ui.tab !== 'home')) return;
      if(document.getElementById('rc32-foto-card')) return;
      _fotoChecando = true;
      fotoListar().then(lista => {
        _fotoChecando = false;
        const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
        if(document.getElementById('rc32-foto-card')) return;
        const ultima = lista && lista.length ? Math.max(...lista.map(f => +f.data || 0)) : 0;
        let primeiro = 0;
        try{
          const hist = typeof mtHist === 'function' ? mtHist() : [];
          if(hist.length) primeiro = Math.min(...hist.map(x => +x.at || Infinity));
          const criados = ['lift','run'].map(m => (state.modules[m] || {}).createdAt).filter(Boolean);
          if(criados.length) primeiro = primeiro ? Math.min(primeiro, ...criados) : Math.min(...criados);
        }catch(e){}
        const decisao = (typeof MT32_VETOR !== 'undefined')
          ? MT32_VETOR.fotoLembrete(ultima || null, primeiro || null, Date.now(),
              +lsGet('mt_vetor_foto_' + uid()) || null)
          : { mostrar:false };
        if(!decisao.mostrar) return;
        const card = document.createElement('div');
        card.id = 'rc32-foto-card'; card.className = 'card rc32-vetor-card';
        card.innerHTML = `<div class="rc32-vetor-h"><span class="vetor-avatar" aria-hidden="true">V</span>
            <b>Vetor</b><button type="button" class="rc32-x" aria-label="Dispensar por 30 dias">✕</button></div>
          <p>${decisao.motivo === 'foto-antiga'
            ? `Sua última foto de evolução foi há <b>${decisao.dias} dias</b>. Uma nova, no mesmo local e luz, mostra o que a balança não mostra.`
            : 'Você treina há um bom tempo e ainda não tem foto de evolução. A primeira foto é a que mais vale depois.'}
            As fotos ficam só neste aparelho.</p>
          <div class="rc32-vetor-btns">
            <button type="button" class="btn btn-ghost" onclick="openFotos()">Fotos de evolução</button>
          </div>`;
        wrap.appendChild(card);
        card.querySelector('.rc32-x').onclick = () => { lsSet('mt_vetor_foto_' + uid(), String(Date.now())); card.remove(); };
      }).catch(() => { _fotoChecando = false; });
    }catch(e){ _fotoChecando = false; }
  }

  // ---------- Home enxuta para quem nunca personalizou ----------
  function homeEnxutaAplica(){
    try{
      const wrap = document.querySelector('#scr-home .wrap'); if(!wrap) return;
      const enxuta = typeof MT32_VETOR !== 'undefined' && MT32_VETOR.homeEnxuta(state);
      let btn = document.getElementById('rc32-ver-mais');
      if(!enxuta){
        wrap.classList.remove('rc32-enxuto');
        if(btn) btn.remove();
        return;
      }
      const expandido = lsGet('mt_home_expandido_' + uid()) === '1';
      wrap.classList.toggle('rc32-enxuto', !expandido);
      if(!btn){
        btn = document.createElement('button');
        btn.type = 'button'; btn.id = 'rc32-ver-mais'; btn.className = 'btn btn-ghost btn-block rc32-ver-mais';
        wrap.appendChild(btn);
      }
      btn.textContent = expandido ? 'Ver menos' : 'Ver mais da tela inicial';
      btn.onclick = () => {
        lsSet('mt_home_expandido_' + uid(), expandido ? '0' : '1');
        homeEnxutaAplica();
      };
    }catch(e){}
  }

  // saudação sem emoji-ícone estrutural (o texto vem do app.js; aqui só sai o 👋 final)
  function saudacaoSemEmoji(){
    try{
      ['home-hi','hero-hi'].forEach(id => {
        const el = document.getElementById(id);
        if(el && el.textContent.includes('👋')) el.textContent = el.textContent.replace(/\s*👋\s*$/, '');
      });
    }catch(e){}
  }

  // ---------- botão semana de corrida na aba Treinos (sem duplicar a cada render) ----------
  function semanaCorridaBotao(){
    try{
      const box = document.getElementById('sess-qlinks'); if(!box) return;
      if(document.getElementById('rc32-semana-corrida')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.id = 'rc32-semana-corrida'; b.className = 'qlink';
      b.innerHTML = '<span class="ql-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></span>Semana de corrida';
      b.onclick = () => { if(typeof vetor32SemanaCorrida === 'function') vetor32SemanaCorrida();
        else if(typeof rc31SemanaCorrida === 'function') rc31SemanaCorrida(); };
      box.appendChild(b);
    }catch(e){}
  }

  // ---------- FAB: reduzido durante a execução do treino ----------
  function fabEstado(){
    try{
      const fab = document.getElementById('ma-fab'); if(!fab) return;
      let ativo = false;
      try{ ativo = typeof treinoAtivo !== 'undefined' && !!treinoAtivo; }catch(e){}
      fab.classList.toggle('rc32-fab-mini', ativo);
      fab.setAttribute('aria-label', 'Vetor');
      fab.setAttribute('title', 'Vetor');
    }catch(e){}
  }

  if(typeof mtGancho === 'function'){
    mtGancho('renderHome', { depois(){
      saudacaoSemEmoji();
      vetorCardHome32();
      remarcarLembreteHome();
      homeEnxutaAplica();
      fabEstado();
      setTimeout(fotoLembreteHome, 600);
    }});
    mtGancho('renderSessions', { depois(){ semanaCorridaBotao(); fabEstado(); } });
    mtGancho('goTab', { depois(){ fabEstado(); } });
  }
  setInterval(fabEstado, 5000);

  // ---------- camada visual escopada (escala mais fechada, temas via variáveis) ----------
  const css = document.createElement('style'); css.id = 'rc32-visual-css';
  css.textContent = `
/* cartão do Vetor (substitui o da RC31 para não duplicar) */
#vetor-card{display:none!important}
#rc32-vetor-card{order:21}
#rc32-remarcado{order:19}
#rc32-foto-card{order:22}
.rc32-vetor-card{padding:14px 16px;margin:0 0 4px;border-radius:16px}
.rc32-vetor-h{display:flex;align-items:center;gap:9px}
.rc32-vetor-h b{flex:1;font-size:14px}
.rc32-vetor-card p{margin:8px 0 10px;font-size:13.5px;line-height:1.5;color:var(--text)}
.rc32-x{width:32px;height:32px;color:var(--text-dim);background:none;border:none;cursor:pointer}
.rc32-vetor-btns{display:flex;flex-wrap:wrap;gap:6px}
.rc32-vetor-btns .btn{padding:8px 13px;font-size:12.5px;min-height:38px}
/* Home enxuta: resto recolhido atrás de "ver mais" (avisos e treino de hoje nunca somem) */
#scr-home .wrap.rc32-enxuto > #home-quick,
#scr-home .wrap.rc32-enxuto > #home-metrics,
#scr-home .wrap.rc32-enxuto > .quote,
#scr-home .wrap.rc32-enxuto > .plan-card,
#scr-home .wrap.rc32-enxuto > #card-monthly,
#scr-home .wrap.rc32-enxuto > .section-head,
#scr-home .wrap.rc32-enxuto > #your-list,
#scr-home .wrap.rc32-enxuto > #home-trofeus,
#scr-home .wrap.rc32-enxuto > #card-access-info,
#scr-home .wrap.rc32-enxuto > .note,
#scr-home .wrap.rc32-enxuto > #card-weekrecap,
#scr-home .wrap.rc32-enxuto > #card-weight-reminder,
#scr-home .wrap.rc32-enxuto > #card-install,
#scr-home .wrap.rc32-enxuto > #home-smart,
#scr-home .wrap.rc32-enxuto > #cc-card{display:none!important}
.rc32-ver-mais{order:70;margin:6px 0 2px;font-size:13px;min-height:44px}
/* FAB mini durante o treino. RC32.1: removido o respiro de 150px no fim das telas —
   o body já reserva o espaço da barra inferior (96px) e os dois somados criavam um
   vazio enorme no fim da rolagem (relato do Marcelo com captura de tela). */
#ma-fab.rc32-fab-mini{transform:scale(.8);opacity:.75}
#ma-fab svg{display:block}
/* escala tipográfica e raios mais fechados, só onde esta camada toca */
#scr-home .card{border-radius:16px}
#scr-home .card-title{font-size:15px;letter-spacing:-.1px}
#scr-home .card-sub{font-size:13px;line-height:1.45}
#scr-home .greet h1{font-size:25px;letter-spacing:-.4px}
#scr-sessions .qlink{border-radius:14px;font-size:12.5px}
#scr-sessions .qlink .ql-ico svg{width:20px;height:20px;display:block;margin:0 auto}
@media (prefers-reduced-motion:reduce){
  #ma-fab{transition:none}
}`;
  document.head.appendChild(css);

  Object.assign(window, { rc32VetorCardHome: vetorCardHome32, rc32HomeEnxutaAplica: homeEnxutaAplica });
})();
