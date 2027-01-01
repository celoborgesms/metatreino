// =====================================================================
// RC 36.31 — CENÁRIO VIVO: o motor. A paisagem em si (o vale brasileiro com espaço de treino, pista e descanso) está na parte rc3630-a.
// Uma camada única (#mt-cena), sempre ATRÁS das telas e sem toque. O que decide a cena, nesta ordem:
//   1. horário (amanhecer, dia, tarde, noite), com _cenaHora();   2. TEMPO REAL, com _cenaClima() (sem dado, nada é inventado);
//   3. temporada e datas (Natal, Ano Novo, aniversário) e épocas (festa junina em junho e julho).
// Aqui ficam: a decisão, o nível de movimento por aparelho, a "corda" das animações, as pausas e a medida do topo do Início.
// Pausa com janela aberta e fora do Início. "Reduzir movimento", plano Básico e tema Foco = a mesma cena, imóvel.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;
  const $id = i => document.getElementById(i);
  const MUNDO = { zepp:'noite', ardosia:'entardecer', areia:'dia', natal:'natal', anonovo:'anonovo' };
  const TELAS_CALMAS = new Set(['scr-plan', 'scr-library', 'scr-auth'])   /* RC 36.32: Treinos, Desafios, Progresso e Perfil têm topo próprio */;

  // ---------- decisões (testadas em Node) ----------
  // RC 36.32: temporadas o ano todo, pelo calendário do Brasil. O Carnaval é móvel (contado a partir do domingo de Páscoa).
  function pascoa(Y){ const a = Y % 19, b = Math.floor(Y/100), c = Y % 100, d = b >> 2, e = b % 4, g = Math.floor((8*b + 13)/25), h = (19*a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2*e + 2*i - h - k) % 7, m = Math.floor((a + 11*h + 19*l)/433), n = Math.floor((h + l - 7*m + 90)/25); return new Date(Y, n - 1, (h + l - 7*m + 33*n + 19) % 32); }
  function epoca(d){ d = d || new Date(); const m = d.getMonth() + 1, q = m*100 + d.getDate(), dif = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - pascoa(d.getFullYear()))/864e5);
    if(dif >= -51 && dif <= -46) return 'carnaval';   // 36.49 teste 3: a Páscoa saiu; a data cai no outono
   
    if(m === 6 || m === 7) return 'junina'; if(q >= 801 && q <= 921) return 'ipe'; if(q >= 922 && q <= 1231) return 'primavera'; if(q >= 321 && q <= 531) return 'outono'; return 'verao'; }
  function decide(o){
    const mundo = MUNDO[o.tema] || 'noite', c = o.clima || null, noite = o.hora === 'noite';
    const agua = c === 'chuva' || c === 'tempestade' || c === 'garoa';
    const ep = mundo === 'natal' || mundo === 'anonovo' ? mundo : (o.epoca || null);
    const r = { mundo, hora:o.hora, clima:c, epoca:ep, data:o.data || null,
      chuva: c === 'tempestade' ? 3 : c === 'chuva' ? 2 : c === 'garoa' ? 1 : 0,
      raio: c === 'tempestade',
      fogos: (mundo === 'anonovo' || o.data === 'anonovo') && noite && !agua,
      niver: !!o.niver,      // 36.49 teste 3: comemoração dentro da paisagem, só no dia
      varal: ep === 'junina' && !o.niver, brasas: ep === 'junina' && !agua,
      confete: o.data === 'aniversario' || ep === 'carnaval' };
    r.k = [r.mundo, r.hora, r.clima, r.epoca, r.data].join('-') + (r.niver ? '-niver' : '');
    return r;
  }
  window.MT3615C = { decide, epoca, pascoa };

  // ---------- estrutura ----------
  const cena = document.createElement('div'); cena.id = 'mt-cena'; cena.setAttribute('aria-hidden', 'true'); cena.hidden = true;
  const deco = $id('app-deco');
  if(deco && deco.parentNode) deco.parentNode.insertBefore(cena, deco); else document.body.prepend(cena);
  const css = document.createElement('style'); css.id = 'rc3615-cena';
  css.textContent = `
#mt-cena{position:absolute;top:0;left:0;right:0;overflow:hidden;z-index:0;pointer-events:none;contain:strict}
#mt-cena[hidden]{display:none}
#mt-cena>*{position:absolute}
#mt-cena.espera *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){#mt-cena *{animation:none!important}}
/* o Início conversa com o cenário */
html.com-cena #scr-home .greet{min-height:var(--vg,330px);align-items:flex-start;margin-bottom:0}
html.com-cena #scr-home .greet>div:not(.avatar){padding-right:0!important}
html.com-cena #scr-home .greet h1{color:#fff;font-size:36px;line-height:1;max-width:92%;text-shadow:0 1px 14px rgba(3,14,26,.55)}
html.com-cena #scr-home .greet-sub{color:#fff;max-width:88%;font-size:15px;text-shadow:0 1px 8px rgba(3,14,26,.8),0 0 2px rgba(3,14,26,.5)}
html.com-cena #scr-home .greet-sub *{color:#fff!important}
html.com-cena #home-brand-row .brand-name{color:#fff!important}
html.com-cena #home-brand-row .brand-logo{color:#fff!important}
html:not(.mt-desk) #scr-home .wrap > #home-quick.si-card.rc29-faixa,#scr-home #home-quick.si-card{background:var(--surface)!important;border:1px solid var(--border)!important;border-radius:var(--radius-card)!important;padding:14px 12px 12px!important}
html.mt-desk #mt-cena{left:228px}
html.mt-desk.com-cena #scr-home .greet h1{font-size:40px}
html.mt-desk.com-cena #scr-home .greet-sub{max-width:420px}
@media (max-width:1279px){html.mt-desk #mt-cena{left:196px}}
`;
  document.head.appendChild(css);

  // ---------- ligar e pausar ----------
  let E = null;
  let mqm = null; try{ mqm = matchMedia('(prefers-reduced-motion: reduce)'); }catch(e){}
  // paisagem em movimento é do Premium; Natal e Ano Novo (tema ou data) se movem para todos. No Básico ela fica parada, mas muda com a hora.
  const animaPlano = () => { try{ if(E && (E.mundo === 'natal' || E.mundo === 'anonovo' || E.data === 'natal' || E.data === 'anonovo')) return true; return typeof mtPremium !== 'function' || (typeof _planoConhecido === 'function' && !_planoConhecido()) || mtPremium(); }catch(e){ return true; } };
  function motivoParada(){
    if(document.documentElement.hasAttribute('data-foco')) return 'No tema Foco, a paisagem fica parada.';
    if(mqm && mqm.matches) return 'A opção de reduzir movimento do aparelho está ativa.';
    if(escolha() === 'parado') return 'A paisagem fica parada e acompanha o horário.';
    if(!animaPlano()) return 'No Básico, a paisagem se move no Natal e no Ano Novo.';
    if(nivel() === 0) return 'O modo automático pausou os efeitos para manter o app fluido.';
    return '';
  }
  const parado = () => !!motivoParada();
  // ---------- Automático, Leve, Parado ----------
  // RC 36.29. Automático: o app lê o nome da placa de vídeo. As modestas (Adreno até 619, Mali-G57/G68 e anteriores, PowerVR) vão para o Leve;
  // nas outras, tudo se move, e uma medição com o Início quieto ainda pode passar para o Leve. Se nem o Leve der conta, a paisagem para sozinha.
  // Motivo: num Redmi Note 10 Pro (Adreno 618) as folhas da largura da tela, a 120 Hz, ocupavam a placa inteira; a tela nova e os toques
  // ficavam na fila e o app parecia congelado, com a paisagem andando.
  const lsg = (k, v) => { try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){} return null; };
  const escolha = () => { const v = lsg('mt_cena_mov'); return v === 'leve' || v === 'parado' || v === 'completo' ? v : 'auto'; };
  const PLACA_MODESTA = /adreno[^0-9]*(?:[2-5]\d\d|6[01]\d|70\d)\b|mali-?\s*(?:t\d+|4\d\d|g3\d|g5[127]|g68|g7[12])\b|powervr|videocore|swiftshader|llvmpipe|sgx/i;
  const nota = () => { try{ const g = JSON.parse(lsg('mt_cena_29') || 'null'); return g && Date.now() - g.em < 30*864e5 ? g : null; }catch(e){ return null; } };
  const anota = (n, porque) => { lsg('mt_cena_29', JSON.stringify({ n, porque, em:Date.now() })); };   // n: 2 completo, 1 leve, 0 parado; indefinido = medir
  let placa = null;
  function nomePlaca(){ if(placa !== null) return placa; placa = ''; try{ const c = document.createElement('canvas'), g = c.getContext('webgl', { failIfMajorPerformanceCaveat:false }); if(g){ const x = g.getExtension('WEBGL_debug_renderer_info'); placa = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); const l = g.getExtension('WEBGL_lose_context'); if(l) l.loseContext(); } }catch(e){} return placa; }
  let _modesta = null; const modesta = () => _modesta !== null ? _modesta : (_modesta = PLACA_MODESTA.test(nomePlaca()));
  const nivel = () => { const e = escolha(); if(e === 'parado') return 0; if(e === 'leve') return 1; if(e === 'completo') return 2; const g = nota(); if(g) return g.n; return modesta() ? 1 : 2; };
  const leve = () => nivel() === 1;
  function rebaixa(porque){ const n = nivel(); if(escolha() !== 'auto' || n < 1) return; anota(n - 1, porque); kVisto = ''; atualiza(); }
  function julga(iv){ const o = iv.slice().sort((a, b) => a - b), r = o[o.length >> 1] > 21 || o[Math.floor(o.length*.9)] > 40; if(r) rebaixa('medida'); else anota(nivel(), 'medida'); return r; }
  // Trava de segurança: nenhuma animação da paisagem é sem fim. Cada uma recebe corda para 9 s e o app dá mais corda a cada 3 s. Se a placa de
  // vídeo ficar tão ocupada que o app não consiga desenhar, a corda acaba, a paisagem para e a tela volta a responder sozinha.
  // RC 36.53: animação que gastou a corda some de getAnimations(). Com o app minimizado isso acontecia com todas, e na volta a paisagem ficava
  // congelada. Agora o motor guarda a lista das que ele mesmo pôs para andar e dá corda de novo a partir do ponto em que pararam.
  const CORDA = 9000; let tCorda = 0, pediu = 0, sufoco = 0, minhas = new Set();
  function daCorda(){ cena.getAnimations({ subtree:true }).forEach(a => minhas.add(a)); minhas.forEach(a => { const f = a.effect, el = f && f.target; if(!el || !el.isConnected || !cena.contains(el) || a.playState === 'idle'){ minhas.delete(a); return; }
    const t = f.getTiming(), d = +t.duration; if(!(d > 0)) return; f.updateTiming({ iterations:Math.ceil((Math.max(0, (+a.currentTime || 0) - t.delay) + CORDA)/d) }); if(a.playState === 'finished') a.play(); }); }
  if(lsg('mt_cena_v53') !== '1'){ lsg('mt_cena_v53', '1'); const g = nota(); if(g && g.porque === 'sufoco') try{ localStorage.removeItem('mt_cena_29'); }catch(e){} }   // rebaixada por engano ao minimizar: mede de novo, uma vez
  function corda(){
    clearTimeout(tCorda); if(!pode()){ pediu = 0; return; }
    if(pediu && performance.now() - pediu > 2400){ if(++sufoco >= 2){ sufoco = 0; pediu = 0; return rebaixa('sufoco'); } }   // pediu um desenho há mais de 2,4 s e ele não veio
    if(!pediu){ pediu = performance.now(); requestAnimationFrame(() => { if(pediu && performance.now() - pediu < 1200) sufoco = 0; pediu = 0; if(!pode()) return;
      try{ daCorda(); }catch(e){} }); }
    tCorda = setTimeout(corda, 3000);
  }
  let medindo = 0;
  function confere(){
    if(medindo || escolha() !== 'auto' || nota() || !pode()) return; medindo = 1;
    setTimeout(() => { if(!pode() || rolando){ medindo = 0; return; } const iv = []; let u = 0; const f = t => { if(!pode() || rolando){ medindo = 0; return; } if(u) iv.push(t - u); u = t; if(iv.length < 90) requestAnimationFrame(f); else { medindo = 0; julga(iv); } }; requestAnimationFrame(f); }, 7000);
  }
  let visivel = true, rolando = 0; window.addEventListener('scroll', () => { clearTimeout(rolando); rolando = setTimeout(() => { rolando = 0; }, 200); }, { passive:true, capture:true });
  function pode(){ const mb = $id('modal-back'); return !cena.hidden && cena.dataset.modo === 'home' && visivel && !document.hidden && performance.now() >= chegou && !parado() && !(mb && mb.classList.contains('on')) && !document.querySelector('.sa-intro,.sa-stage'); }   // RC 36.62: parada também atrás da retrospectiva e da história
  let chegou = 0, tChegou = 0;   // ao entrar no Início, a tela nova é desenhada primeiro; a paisagem começa a andar meio segundo depois
  function pausa(){ const p = !pode(); if(cena.classList.contains('espera') !== p) cena.classList.toggle('espera', p); if(!p){ confere(); corda(); } }

  // quem nasceu em 29 de fevereiro comemora no dia 28 nos anos sem esse dia (antes, só de quatro em quatro anos)
  if(typeof isBirthday === 'function' && !window.__niver29){ window.__niver29 = 1; const antes = isBirthday; window.isBirthday = function(dia){ if(antes.apply(this, arguments)) return true; try{ const b = String((state.user && state.user.profile && state.user.profile.birth) || ''), d = dia ? new Date(dia) : new Date(), y = d.getFullYear(); return /-0?2-29$/.test(b) && d.getMonth() === 1 && d.getDate() === 28 && new Date(y, 1, 29).getMonth() !== 1; }catch(e){ return false; } }; try{ isBirthday = window.isBirthday; }catch(e){} }
  const aniversario = () => { try{ return typeof isBirthday === 'function' && !!isBirthday(); }catch(e){ return false; } };
  let kVisto = '';
  function desenha(modo){
    const h = document.documentElement;
    if(modo === 'home' && cena.dataset.modo !== 'home'){ chegou = performance.now() + 550; clearTimeout(tChegou); tChegou = setTimeout(pausa, 570); }
    if(cena.dataset.modo !== modo) cena.dataset.modo = modo; cena.hidden = modo === 'sem'; h.classList.toggle('com-cena', modo === 'home');
    if(modo === 'sem'){ if(kVisto && window.mtValeCena) window.mtValeCena('sem'); kVisto = ''; pausa(); return; }
    E = decide({ tema:h.getAttribute('data-theme'), hora:_cenaHora(), clima:_cenaClima(), data:_cenaData(), epoca:window.MT3615C.epoca(), niver:aniversario() });
    const pausaAtual = parado(), nAtual = nivel(), k = [modo, E.k, nAtual, pausaAtual].join('|');
    if(window.mtValeCena) window.mtValeCena(modo, E, pausaAtual, nAtual===1);
    if(k !== kVisto){ kVisto = k; cena.dataset.mundo = E.mundo; cena.dataset.hora = E.hora; cena.dataset.epoca = E.epoca || ''; cena.classList.toggle('anda', !pausaAtual); cena.classList.toggle('leve', nAtual===1); }
    pausa();
  }
  function atualiza(){
    try{
      const t = document.querySelector('.screen.active'), id = t && t.id; let liga = true; try{ liga = decoEnabled(); }catch(e){}
      document.body.classList.toggle('no-deco', !liga);
      if(!liga || !id) return desenha('sem');
      if(id === 'scr-home'){ const c = $id('home-hero'); return desenha(c && !c.classList.contains('hidden') ? 'sem' : 'home'); }   // capa do mural: a foto é o topo
      desenha(TELAS_CALMAS.has(id) ? 'calma' : 'sem');
    }catch(e){ console.log('cenário:', e); }
  }
  window.updateDeco = atualiza; try{ updateDeco = atualiza; }catch(e){}
  window.mt3615Cena = { atualiza, motivoParada, estado:() => E, nivel, placa:nomePlaca, modesta:n => PLACA_MODESTA.test(n), rebaixa, corda, anda:() => !cena.classList.contains('espera') && cena.classList.contains('anda'), leve, julga, movimento(v){ if(v === undefined) return escolha(); try{ v === 'auto' ? localStorage.removeItem('mt_cena_mov') : localStorage.setItem('mt_cena_mov', v); ['mt_cena_29', 'mt_cena_27', 'mt_cena_nivel'].forEach(k => localStorage.removeItem(k)); }catch(e){} kVisto = ''; atualiza(); } };
  // o topo mudou de tamanho (frase do dia, clima, letra do aparelho): a paisagem acompanha
  try{ let hAnt = 0; const g = $id('home-greet-row'); if(g && window.ResizeObserver) new ResizeObserver(() => { const h = g.offsetHeight; if(!h || h === hAnt) return; hAnt = h; if(cena.dataset.modo === 'home' && !cena.hidden){ if(window.mtValeCena) window.mtValeCena('mede'); } }).observe(g); }catch(e){}
  try{ const ob = new MutationObserver(atualiza); [...document.querySelectorAll('.screen')].forEach(s => ob.observe(s, { attributes:true, attributeFilter:['class'] })); }catch(e){}
  try{ new MutationObserver(atualiza).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] }); }catch(e){}
  try{ const mb = $id('modal-back'); if(mb) new MutationObserver(pausa).observe(mb, { attributes:true, attributeFilter:['class'] }); }catch(e){}
  try{ const hh = $id('home-hero'); if(hh) new MutationObserver(atualiza).observe(hh, { attributes:true, attributeFilter:['class'] }); }catch(e){}
  try{ new IntersectionObserver(es => { visivel = es[es.length-1].isIntersecting; pausa(); }).observe(cena); }catch(e){}
  // ao minimizar: a pausa é aplicada na hora (o navegador pode congelar antes do próximo desenho) e a medição de sufoco recomeça do zero
  document.addEventListener('visibilitychange', () => { pediu = 0; sufoco = 0; pausa(); if(document.hidden) try{ const x = cena.querySelector('.vl-nu,.vl-nuvem,i'); if(x) getComputedStyle(x).animationPlayState; }catch(e){} });
  window.addEventListener('pageshow', () => { pediu = 0; sufoco = 0; atualiza(); });
  // a hora virou com o app aberto (ou ele voltou do fundo): o céu muda junto
  setInterval(() => { if(document.visibilityState === 'visible') atualiza(); }, 60000);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') atualiza(); });
  let tr = 0; window.addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(atualiza, 160); });
  if(mqm && mqm.addEventListener) mqm.addEventListener('change', () => { kVisto = ''; atualiza(); if(window.mt70AtualizarMov && $id('mt26-mov')) window.mt70AtualizarMov(); });
  ['renderHome', 'toggleDeco', 'saveData'].forEach(f => { try{ if(typeof window[f] === 'function') mtGancho(f, { depois(){ if(f !== 'saveData' || cena.dataset.modo === 'home') setTimeout(atualiza, 0); } }); }catch(e){} });
  atualiza();
})();
