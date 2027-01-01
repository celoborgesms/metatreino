// =====================================================================
// RC 36.33 — CARTINHAS E ANIMAÇÃO POR RARIDADE. Teste: testes/ia/rc3633_cartinhas.py
//  • Desde a 36.61 a conquista aparece como selo redondo (parte rc3661-a) em Desafios, Início, próximas e aviso. Eventos e metas do mês seguem com medalha.
//  • Carta aberta: quanto mais rara, mais viva. Só luz e movimento (transform e opacity) por cima da imagem que já existe, uma carta por vez,
//    pausada no verso e parada quando a janela fecha. Com "reduzir movimento" ligado no aparelho, nada disso existe.
// =====================================================================
(function(){
  if(typeof document === 'undefined' || !window.mtCartas || !window.MT_CARTAS) return;
  const C = window.MT_CARTAS, tem = id => (state.trophies || []).includes(id);
  const ico0 = window.mtConqIco;
  // dim = ainda não conquistada; pct = quanto da ilustração já ganhou cor
  window.mtConqIco = function(t, dim, pct){
    if(!t || !C[t.id] || (t.secret && !tem(t.id))) return ico0.apply(this, arguments);
    const falta = !tem(t.id) && (dim || pct != null); return window.mtSelo(t, { ok:!falta, pct });   // RC 36.61: o selo redondo, com a arte da carta
  };

  // ---------- carta aberta ----------
  const LUAS = [42.2, 46.1, 50, 53.9, 57.7];
  const pontos = (n, f) => Array.from({ length:n }, (_, i) => `<i style="${f(i)}"></i>`).join('');
  // posições fixas (sem sorteio): a mesma carta tem sempre a mesma cara
  const EXTRA = {
    epica:() => `<span class="cv-fio"><b></b></span><span class="cv-fa">${pontos(6, i => `left:${[14, 29, 46, 62, 78, 88][i]}%;top:${[64, 72, 60, 70, 62, 74][i]}%;--d:${-i * .9}s;--x:${[8, -6, 5, -8, 6, -5][i]}px`)}</span>`,
    lendaria:() => `<span class="cv-sol"></span><span class="cv-fio"><b></b></span><span class="cv-fa">${pontos(12, i => `left:${6 + i * 7.8}%;top:${58 + (i * 37) % 26}%;--d:${-i * .55}s;--x:${(i % 2 ? -1 : 1) * (5 + i % 4 * 3)}px`)}</span>`,
    secreta:() => `<span class="cv-lu">${LUAS.map((y, i) => `<i style="left:3.2%;top:${y}%;--d:${i * .35}s"></i><i style="left:96.8%;top:${y}%;--d:${(4 - i) * .35}s"></i>`).join('')}</span><span class="cv-es">${pontos(9, i => `left:${[12, 24, 37, 48, 58, 69, 81, 90, 30][i]}%;top:${[21, 9, 17, 7, 14, 22, 8, 17, 26][i]}%;--d:${-i * .7}s`)}</span>`
  };
  function anima(id){
    const b = document.querySelector('#modal-inner .ct-vira'); if(!b || b.dataset.cv || !C[id] || !tem(id)) return; b.dataset.cv = '1';
    if(!mtAnimaCarta69()) return;
    const r = C[id][0], frente = b.querySelector('.ct-gi>.ct:not(.ct-vs)'); if(!frente || r === 'comum') return;
    b.classList.add('cv', 'cv-' + r); if(EXTRA[r]) frente.querySelector('.ct-ve').insertAdjacentHTML('afterend', EXTRA[r]());
    if(!b.classList.contains('nova')) setTimeout(() => b.classList.add('brilha'), 380);
    if(r === 'incomum') return;
    // inclina seguindo o dedo; a ilustração anda um pouco para o lado contrário (profundidade)
    let q = 0; const max = r === 'lendaria' ? 9 : 6;
    const move = e => { if(q) return; q = requestAnimationFrame(() => { q = 0; const k = b.getBoundingClientRect(); if(!k.width) return; const x = Math.max(-1, Math.min(1, (e.clientX - k.left) / k.width * 2 - 1)), y = Math.max(-1, Math.min(1, (e.clientY - k.top) / k.height * 2 - 1));
      b.classList.add('toca'); b.style.setProperty('--ry', (x * max).toFixed(1) + 'deg'); b.style.setProperty('--rx', (-y * max).toFixed(1) + 'deg'); b.style.setProperty('--px', (-x * 1.6).toFixed(2) + '%'); b.style.setProperty('--py', (-y * 1.6).toFixed(2) + '%'); }); };
    const solta = () => { cancelAnimationFrame(q); q = 0; b.classList.remove('toca'); ['--rx', '--ry', '--px', '--py'].forEach(v => b.style.removeProperty(v)); };
    b.addEventListener('pointerdown', move); b.addEventListener('pointermove', move); ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => b.addEventListener(v, solta));
  }
  const det0 = window.openTrophyDetail;
  window.openTrophyDetail = function(id){
    const r = det0.apply(this, arguments);
    try{
      const box = document.getElementById('modal-inner'); if(!box || !box.querySelector('.ct-cena')) return r;
      // setas e contador no centro, mesmo na primeira e na última
      const cont = [...box.querySelectorAll('div')].find(e => !e.children.length && /^\d+ de \d+$/.test(e.textContent.trim()));
      if(cont){ const n = cont.parentElement; n.classList.add('ct-nav'); [...n.querySelectorAll('button')].forEach(b => b.setAttribute('aria-label', b.textContent.trim() === '‹' ? 'Carta anterior' : 'Próxima carta')); }
      // a carta já diz que é secreta
      [...box.querySelectorAll('div')].filter(e => !e.children.length || e.querySelector(':scope>svg,:scope>.ico')).forEach(e => { if(/^\W*conquista secreta\W*$/i.test(e.textContent)) e.remove(); });
      box.querySelectorAll('.card b').forEach(b => { const q = /^(dupla|cali|híbrido|hibrido|lift|run|walk|bike) \(/.exec(b.textContent); if(q) b.textContent = b.textContent.replace(q[1], { dupla:'Em dupla', cali:'Calistenia', lift:'Musculação', run:'Corrida', walk:'Caminhada', bike:'Bike' }[q[1]] || 'Híbrido'); });
      anima(id);
    }catch(e){ console.log('carta viva:', e); }
    return r;
  };

  // ---------- compartilhar a coleção: as cartas mais recentes no lugar das medalhas ----------
  const col0 = window.mtsDeColecao;
  if(typeof col0 === 'function') window.mtsDeColecao = function(){
    const d = col0.apply(this, arguments); if(!d) return d; const q = state.trophyDates || {}, L = TROPHIES.filter(t => C[t.id] && tem(t.id)).map((t, i) => [t, q[t.id] || i]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if(L.length){ d.titulo = 'Minha coleção de cartas'; d.medalhas = L.map(([t], i) => Object.assign({}, d.medalhas[i] || { cor:'#f2a22c' }, { svg:`<svg data-carta="${t.id}"></svg>` })); } return d; };

  // ---------- metas do mês: degrau já completo era conferido só ao salvar um treino ----------
  window.mtMesConfere = function(){
    try{ ensureMonthly(); const falta = desafiosDoMes().some(g => g.niveis.some(c => { if(state.monthly.done.includes(c.id)) return false; const [a, al] = c.prog(); return al > 0 && a >= al; }));
      if(falta){ checkMonthly(); saveData(); } return falta; }catch(e){ return false; }
  };
  mtGancho('goTab', { antes(t){ if(t === 'challenges') mtMesConfere(); } });

  const s = document.createElement('style'); s.id = 'rc3633-cartinhas';
  s.textContent = `
.ct-nav{display:grid!important;grid-template-columns:48px minmax(0,auto) 48px;align-items:center;justify-content:center;gap:8px!important}.ct-nav>button{width:48px;min-height:44px;padding:0!important}.ct-nav>button:last-child{grid-column:3}.ct-nav>div:empty{display:none}.ct-nav>div:not(:empty){grid-column:2;grid-row:1;text-align:center;white-space:normal;line-height:1.25}.ct-nav>button{grid-row:1}.ct-nav>button:first-child{grid-column:1}
.ct-vira.cv{touch-action:pan-y}.ct-vira.cv:not(.nova){transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .5s cubic-bezier(.2,.7,.3,1)}.ct-vira.cv.toca:not(.nova){transition-duration:.12s}
.cv .ct:not(.ct-vs)>.ct-im{transform:translate(var(--px,0),var(--py,0)) scale(1.04);transition:transform .5s cubic-bezier(.2,.7,.3,1)}
.cv-fio,.cv-fa,.cv-sol,.cv-lu,.cv-es{position:absolute;inset:0;pointer-events:none;display:block}
.cv-fio{-webkit-mask:url(./cartas/f-epica.svg) center/100% 100% no-repeat;mask:url(./cartas/f-epica.svg) center/100% 100% no-repeat;z-index:1}.lendaria .cv-fio{-webkit-mask-image:url(./cartas/f-lendaria.svg);mask-image:url(./cartas/f-lendaria.svg)}
.cv-fio>b{position:absolute;left:50%;top:50%;width:180%;aspect-ratio:1;margin:-90% 0 0 -90%;background:conic-gradient(#fff0 0 68%,#fff6d8 80%,#fff 84%,#fff0 88%);animation:cvGira 5.5s linear infinite}.lendaria .cv-fio>b{animation-duration:4.2s}@keyframes cvGira{to{transform:rotate(1turn)}}
.cv-fa>i{position:absolute;width:3px;height:3px;border-radius:50%;background:#ffe3a1;box-shadow:0 0 6px 1px #ffb84d;opacity:0;animation:cvSobe 5.4s linear var(--d) infinite}@keyframes cvSobe{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.95}70%{opacity:.6}100%{transform:translate(var(--x),-120px) scale(1);opacity:0}}
.cv-sol{background:radial-gradient(75% 45% at 50% 30%,#ffd98a66,#ffb54a22 50%,#0000 72%);mix-blend-mode:screen;animation:cvPulsa 4.6s ease-in-out infinite alternate}@keyframes cvPulsa{from{opacity:.25}to{opacity:1}}
.cv-lendaria .ct:not(.ct-vs)>.ct-im{animation:cvChega 11s ease-in-out infinite alternate}.cv-lendaria.toca .ct:not(.ct-vs)>.ct-im{animation-play-state:paused}@keyframes cvChega{from{scale:1}to{scale:1.07}}
.cv-lu{z-index:1}.cv-lu>i{position:absolute;width:5.4%;aspect-ratio:1;margin:-2.7% 0 0 -2.7%;border-radius:50%;background:radial-gradient(#fff 0 18%,#cdb8ff 34%,#9a7bff55 60%,#0000 72%);opacity:0;animation:cvLua 4.4s ease-in-out var(--d) infinite}@keyframes cvLua{0%,46%,100%{opacity:0}16%{opacity:1}}
.cv-es>i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 5px 1px #d9caff;animation:cvPisca 3.8s ease-in-out var(--d) infinite}@keyframes cvPisca{0%,100%{opacity:.1;transform:scale(.6)}50%{opacity:.95;transform:scale(1)}}
.ct-vira.v .ct *,#modal-back:not(.on) .ct-vira *{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){.ct-vira *{animation:none!important}.ct-vira.cv{transform:none!important}}
`;
  document.head.appendChild(s);
})();
