// =====================================================================
// RC 36.23 — tema Automático: Dia, Entardecer e Noite conforme a hora
// ---------------------------------------------------------------------
// A PAISAGEM já segue a hora em todos os temas (parte rc3615-b). Aqui é a cor do app inteiro, só para quem escolher "Automático".
// Vale por aparelho (localStorage mt_tema_auto). Escolher qualquer outro tema desliga. O index.html lê a mesma chave antes do
// primeiro quadro, para o app já abrir na cor certa, sem piscar.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const ligado = () => { try{ return localStorage.getItem('mt_tema_auto') === '1'; }catch(e){ return false; } };
  const daHora = () => { const h = typeof _cenaHora === 'function' ? _cenaHora() : 'dia'; return h === 'noite' ? 'zepp' : h === 'tarde' ? 'ardosia' : 'areia'; };
  // O app novo abre no Automático. Se a pessoa entra numa conta que já tinha um tema escolhido, o tema dela vale.
  function conta(){ try{ if(localStorage.getItem('mt_tema_auto_ini') !== '1') return; localStorage.removeItem('mt_tema_auto_ini'); const e = JSON.parse(localStorage.getItem('mt_tema_escolha') || 'null'), t = state && state.user && state.user.profile && state.user.profile.quiz_done && state.prefs && state.prefs.tema; if(t && THEMES[t] && !(e && e.auto)){ localStorage.removeItem('mt_tema_auto'); setTheme(t); } }catch(e){} }
  let trocando = false;
  function aplica(){
    if(!ligado() || trocando) return; try{ const s = typeof temporadaAtual === 'function' && temporadaAtual(); if(s && currentTheme() === s) return; }catch(e){}   // Natal e Ano Novo: o tema da temporada fica até o fim dela
    const t = daHora(); if(document.documentElement.getAttribute('data-theme') === t && currentTheme() === t) return;
    trocando = true; window.__mtTemaHora = true; try{ setTheme(t); }catch(e){ console.log('tema automático:', e); } finally { trocando = false; window.__mtTemaHora = false; }
  }
  window.mt3623TemaAuto = { ligado, daHora, aplica };
  const escolhe = window.mt354EscolherTema;
  window.mt354EscolherTema = function(k){
    try{ k === 'auto' ? localStorage.setItem('mt_tema_auto', '1') : localStorage.removeItem('mt_tema_auto'); localStorage.removeItem('mt_tema_auto_ini'); }catch(e){}
    const r = escolhe.call(this, k === 'auto' ? daHora() : k); marca(document); return r;
  };
  function marca(raiz){
    raiz.querySelectorAll('.mt354-temas').forEach(g => {
      let b = g.querySelector('[data-k="auto"]');
      if(!b){ b = document.createElement('button'); b.type = 'button'; b.className = 'mt354-tema'; b.dataset.k = 'auto'; b.setAttribute('onclick', "mt354EscolherTema('auto')");
        b.innerHTML = '<span class="mt354-tema-prev"></span><b>Automático</b><small>Dia, Entardecer e Noite, conforme a hora</small>'; g.prepend(b); }
      const a = ligado(), cur = currentTheme();
      g.querySelectorAll('.mt354-tema').forEach(x => { const on = a ? x.dataset.k === 'auto' : x.dataset.k === cur; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on);
        const n = (x.querySelector('b') || {}).textContent || ''; x.setAttribute('aria-label', 'Tema ' + n + (on ? ' (em uso)' : '')); let u = x.querySelector('.mt354-tema-uso'); if(on && !u) x.insertAdjacentHTML('beforeend', '<span class="mt354-tema-uso">Em uso</span>'); else if(!on && u) u.remove(); });
      const nota = g.parentElement && g.parentElement.querySelector('.mt354-temas-nota'); if(nota) nota.textContent = (typeof mtPremium === 'function' && !mtPremium()) ? 'A paisagem muda de dia para noite em todos os temas. No Premium ela também se move e mostra o tempo de verdade; no Natal e no Ano Novo, se move para todos.' : 'Em todos os temas, a paisagem acompanha o dia, a noite e o tempo.';
    });
  }
  ['mtTemaCarrossel', 'mt354GradeTemas'].forEach(f => { const a = window[f]; if(typeof a !== 'function') return; window[f] = function(host){ const r = a.apply(this, arguments); try{ if(host) marca(host); }catch(e){} return r; }; });
  try{ mtTemaCarrossel = window.mtTemaCarrossel; }catch(e){}
  try{ mtGancho('openAparencia', { depois(){ marca(document); setTimeout(() => marca(document), 60); } }); mtGancho('bootAfterAuth', { depois(){ conta(); aplica(); setTimeout(aplica, 1500); } });
    mtGancho('renderProfile', { depois(){ if(ligado()){ const v = document.getElementById('theme-row-val'); if(v) v.textContent = 'Automático ›'; } } }); }catch(e){}
  setInterval(() => { if(document.visibilityState === 'visible') aplica(); }, 60000);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') aplica(); });
  aplica();
  const s = document.createElement('style'); s.textContent = `
.mt354-tema[data-k="auto"]{grid-column:1/-1}
.mt354-tema[data-k="auto"] .mt354-tema-prev::before{background:url('./cena/vale-faixa-dia.webp') 0 55%/auto 170% no-repeat;right:50%}
.mt354-tema[data-k="auto"] .mt354-tema-prev::after{background:linear-gradient(180deg,transparent 50%,rgba(4,14,20,.6)),url('./cena/vale-faixa-noite.webp') 100% 55%/auto 170% no-repeat;-webkit-mask:linear-gradient(90deg,transparent 44%,#000 54%);mask:linear-gradient(90deg,transparent 44%,#000 54%)}
`; document.head.appendChild(s);
})();
