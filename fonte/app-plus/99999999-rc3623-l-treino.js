// =====================================================================
// RC 36.23 — cronômetro, tempo do treino, sons e fim do treino
// ---------------------------------------------------------------------
// Só aparência e som: a contagem, a pausa, o ±15 s, a notificação, a vibração e o que é salvo continuam os mesmos.
//  • Sons novos feitos no próprio aparelho (nada é baixado): instrumento com corpo, eco de sala e volume controlado. As notas entram no
//    mesmo coletor de sempre (window.__somColetor), por isso pausar, pular e desligar o som continuam cancelando tudo.
//  • Fim do treino: música curta e original (3 s), com a tela de conclusão nova. Dá para desligar em Notificações e som.
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const $id = i => document.getElementById(i), ls = (k, v) => { try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  // ---------- instrumentos ----------
  let mesa = null;
  function saida(c){
    if(mesa && mesa.c === c) return mesa;
    const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 4; cp.attack.value = .004; cp.release.value = .22; cp.connect(c.destination);
    const n = Math.round(c.sampleRate*1.5), b = c.createBuffer(2, n, c.sampleRate);
    for(let k = 0; k < 2; k++){ const d = b.getChannelData(k); let y = 0; for(let i = 0; i < n; i++){ y += ((Math.random()*2 - 1) - y)*.45; d[i] = y*Math.pow(1 - i/n, 3.2); } }
    const ec = c.createConvolver(); ec.buffer = b; const g = c.createGain(); g.gain.value = .34; ec.connect(g); g.connect(cp);
    return mesa = { c, cp, ec };
  }
  function som(c, f, t, dur, vol, harm, atk, lado){
    const M = saida(c), g = c.createGain(), v = Math.min(.9, vol*(window.__somVol || 1)); let alvo = g;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    if(c.createStereoPanner){ const p = c.createStereoPanner(); p.pan.value = lado || 0; g.connect(p); alvo = p; } alvo.connect(M.cp); alvo.connect(M.ec);
    harm.forEach(([m, a, q]) => { const o = c.createOscillator(), h = c.createGain(); o.type = 'sine'; o.frequency.value = f*m; h.gain.setValueAtTime(a, t); h.gain.exponentialRampToValueAtTime(.0001, t + dur*q); o.connect(h); h.connect(g); o.start(t); o.stop(t + dur + .05); if(window.__somColetor) window.__somColetor.push(o); });
  }
  const MARIMBA = [[1, 1, 1], [3.93, .28, .28], [9.2, .08, .12]], CRISTAL = [[1, .8, 1], [2.76, .34, .6], [5.4, .16, .34], [8.93, .06, .2]], CORDA = [[1, .6, 1], [1.004, .5, 1], [2, .22, .9], [3, .1, .7]], GRAVE = [[1, 1, 1], [2, .22, .5]];
  const NOVOS = {
    subida:{ nome:'Subida (novo)', emo:'🔔', toca(c, t, D){ const v = Math.max(1, Math.round(D)); for(let r = 0; r < v; r++) [392, 493.9, 587.3, 784].forEach((f, i) => som(c, f, t + r*1.5 + i*.13, i === 3 ? 1.3 : .8, i === 3 ? .62 : .5, MARIMBA, .004, -.3 + i*.2)); } },
    cristal:{ nome:'Cristal (novo)', emo:'🔔', toca(c, t, D){ const v = Math.max(1, Math.round(D)); for(let r = 0; r < v; r++){ som(c, 1046.5, t + r*1.7, 1.9, .34, CRISTAL, .004, -.25); som(c, 1568, t + r*1.7 + .2, 2.1, .3, CRISTAL, .004, .25); } } }
  };
  try{ const velhos = Object.assign({}, SONS_FIM); Object.keys(SONS_FIM).forEach(k => delete SONS_FIM[k]); Object.assign(SONS_FIM, { subida:{ nome:NOVOS.subida.nome, emo:'🔔' }, cristal:{ nome:NOVOS.cristal.nome, emo:'🔔' } }, velhos); }catch(e){}
  if(typeof window.tocaSomFim === 'function'){
    const antes = window.tocaSomFim;
    window.tocaSomFim = function(id, atraso){
      const N = NOVOS[id]; if(!N) return antes.apply(this, arguments);
      try{ if(!restAudioCtx) return; if(restAudioCtx.state === 'suspended') restAudioCtx.resume(); const g = somCfg(); window.__somVol = g.vol; N.toca(restAudioCtx, restAudioCtx.currentTime + .02 + Math.max(0, +atraso || 0), g.dur); }catch(e){ console.log('som:', e); }
    };
    try{ tocaSomFim = window.tocaSomFim; }catch(e){}
  }
  // quem nunca escolheu um som passa a ouvir o novo; quem escolheu continua com o seu
  if(typeof window.getSomFim === 'function'){ window.getSomFim = function(){ const s = ls('metatreino_som'); return s && SONS_FIM[s] ? s : 'subida'; }; try{ getSomFim = window.getSomFim; }catch(e){} }

  // ---------- música do fim do treino ----------
  const musicaLigada = () => ls('mt_som_treino') !== '0';
  window.mt3623Musica = function(teste){
    try{
      if(!teste && (!musicaLigada() || (typeof restMuted !== 'undefined' && restMuted))) return false;
      unlockRestAudio(); const c = restAudioCtx; if(!c) return false; if(c.state === 'suspended') c.resume(); window.__somVol = somCfg().vol;
      const t = c.currentTime + .08, p = .17;
      [[293.7, 0], [370, 1], [440, 2], [587.3, 3], [440, 4], [587.3, 5], [740, 6], [880, 8]].forEach(([f, i], n) => som(c, f, t + i*p, n === 7 ? 1.9 : .75, n === 7 ? .5 : .4, MARIMBA, .004, -.4 + n*.11));
      [[146.8, 0, 4], [110, 4, 4], [146.8, 8, 9]].forEach(([f, i, d]) => som(c, f, t + i*p, d*p + .5, .42, GRAVE, .012, 0));
      [[293.7, 0], [370, 0], [440, 0]].forEach(([f, i], n) => som(c, f, t + i*p, 1.6, .1, CORDA, .12, -.5 + n*.5));
      [[293.7], [440], [587.3], [740]].forEach(([f], n) => som(c, f, t + 8*p, 2.4, .13, CORDA, .05, -.6 + n*.4));
      [1174.7, 1480, 1760].forEach((f, n) => som(c, f, t + (8.7 + n*.55)*p, 1.8, .15, CRISTAL, .004, .5 - n*.5));
      return true;
    }catch(e){ console.log('música do fim:', e); return false; }
  };
  window.mt3623MusicaLigar = on => { ls('mt_som_treino', on ? '1' : '0'); if(on) window.mt3623Musica(true); };
  try{ mtGancho('openSomFim', { depois(){ const mi = $id('modal-inner'); if(!mi || mi.querySelector('#mt3623-som')) return; const ref = mi.querySelector('#rc29-som'); if(!ref) return;
    ref.insertAdjacentHTML('beforebegin', `<div id="mt3623-som"><div class="section-lbl">Fim do treino</div><label class="pf-toggle-row"><span><b>Música ao salvar o treino</b><small>Três segundos, feita para o MetaTreino. "Sem som" também desliga.</small></span><input type="checkbox" ${musicaLigada() ? 'checked' : ''} onchange="mt3623MusicaLigar(this.checked)"></label></div>`); } }); }catch(e){}

  // ---------- tela de treino concluído ----------
  const MARCA = 'M15 76 36 41 50 60 65 24 87 76';
  function numeros(e){
    if(!e) return []; const N = [], min = Math.round(+e.duration || 0); if(min) N.push([min >= 60 ? `${Math.floor(min/60)}h${String(min % 60).padStart(2, '0')}` : min, min >= 60 ? 'de treino' : 'min']);
    const km = +(e.km || e.dist || e.distance || 0); if(km > 0) N.push([km.toLocaleString('pt-BR', { maximumFractionDigits:2 }), 'km']);
    const X = e.exercisesDone || [], s = X.reduce((t, x) => t + (+x.sets || 0), 0);
    if(X.length) N.push([X.length, X.length === 1 ? 'exercício' : 'exercícios']); if(s) N.push([s, s === 1 ? 'série' : 'séries']);
    return N.slice(0, 3);
  }
  function conclusao(mod){
    const mi = $id('modal-inner'), ck = mi && mi.querySelector('.anim-check'); if(!ck || mi.querySelector('.fz')) return false;
    const cx = ck.parentElement, tit = (cx.querySelector('h3') || {}).textContent || 'Treino concluído!', p = cx.querySelector('p');
    let e = null; try{ const h = ((state.modules[mod] || {}).history) || []; e = h.reduce((a, x) => !a || x.at >= a.at ? x : a, null); if(e && Date.now() - e.at > 6e5) e = null; }catch(x){}
    const N = numeros(e); if(!N.length) return false; const nome = (e && e.name) || (p ? p.innerHTML.split(/<br/i)[0].replace(/<[^>]+>/g, '') : '');
    cx.classList.add('fz'); cx.removeAttribute('style');
    cx.innerHTML = `<svg class="fz-m" viewBox="0 0 100 100" aria-hidden="true"><circle class="fz-t" cx="50" cy="50" r="45"/><circle class="fz-a" cx="50" cy="50" r="45" pathLength="1"/><path class="fz-p" pathLength="1" d="${MARCA}"/></svg>
      <h3>${esc(tit)}</h3><p class="fz-n">${esc(nome)}</p><div class="fz-g">${N.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
    window.mt3623Musica(); return true;   // conquistas: só no sino e em Desafios. Aqui a conta saía errada, porque parte delas chega depois da janela
  }
  [['confirmLiftWorkout', 'lift'], ['saveRunLog', 'run'], ['saveActivityLog', null]].forEach(([f, m]) => { try{ if(typeof window[f] === 'function') mtGancho(f, { depois(){ let n = 0; const go = () => { if(!conclusao(m || state.active) && ++n < 30) setTimeout(go, 60); }; go(); } }); }catch(e){} });
  window.mt3623Conclusao = conclusao;

  const css = document.createElement('style'); css.id = 'rc3623-treino-css';
  css.textContent = `
/* descanso: o tempo manda; os botões cabem inteiros */
.rt2:not(.min){padding:14px 16px 16px;border-radius:var(--radius-card,20px);background:radial-gradient(120% 130% at 12% 60%,color-mix(in srgb,var(--rt-cor) 15%,transparent),transparent 58%),var(--bg-2)}
.rt2 .rt2-anel,.rt2.doca .rt2-anel{width:136px!important;height:136px!important}
.rt2-svg .rt2-arco{filter:drop-shadow(0 0 5px color-mix(in srgb,var(--rt-cor) 55%,transparent))}
.rt2 .rt-tempo,.rt2.doca .rt-tempo{font-size:38px;letter-spacing:-1px}
.rt2 .rt2-corpo,.rt2.doca .rt2-corpo{flex-direction:row;gap:14px}
.rt2 .rt2-lado,.rt2.doca .rt2-lado{width:auto;flex:1 1 0}
.rt2 .rt2-botoes,.rt2.doca .rt2-botoes{grid-template-columns:1fr 1fr;gap:8px}
.rt2 .rt2-b{min-height:46px;font-size:14px}
.rt2 .rt2-prox,.rt2.doca .rt2-prox{text-align:left;font-size:13px;font-weight:700;color:var(--text)}
.rt2 .rt2-linha{flex-wrap:wrap;gap:8px}.rt2.doca .rt2-linha{justify-content:flex-start}
.rt2 .rt2-linha>*{min-width:0}.rt2 .rt2-ic{width:44px!important;height:44px!important}
.rt2 .rt2-linha>button:not(.rt2-ic):not(.rt2-voltar){flex:1 1 84px;min-height:44px}
.rt2 .rt2-voltar{order:9;flex:1 0 100%;min-height:46px;font-size:14px;white-space:nowrap}
.rt2.f-fim .rt2-anel{animation:rt3Bate 1s ease-in-out infinite}.rt2.f-fim .rt-tempo{animation:none}
@keyframes rt3Bate{50%{transform:scale(1.045)}}
.rt2.min .rt2-mini{height:50px;font-size:19px;padding:0 18px 0 9px;gap:10px}.rt2.min .rt2-msvg{width:34px;height:34px}
@media (max-width:365px){.rt2 .rt2-anel,.rt2.doca .rt2-anel{width:112px!important;height:112px!important}.rt2 .rt-tempo,.rt2.doca .rt-tempo{font-size:31px}.rt2 .rt2-b{font-size:13px}}
#rt-dock .rt2.doca .rt2-anel{width:112px!important;height:112px!important}#rt-dock .rt2.doca .rt-tempo{font-size:30px!important}
/* tempo do treino: relógio grande, uma ação principal e as outras numa linha só */
.trc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;padding:12px 14px}
.trc .trc-t{grid-column:span 4}.trc .trc-t+.trc-b{grid-column:span 2;min-height:46px;font-size:14px;padding:6px 8px;background:var(--surface-2)}
.trc .trc-t+.trc-b.trc-prim{background:var(--cheio,var(--primary))}
.trc .trc-t b{font-size:15px}.trc .trc-on b,.trc .trc-pausa b{font-size:27px;font-weight:850;line-height:1.05;letter-spacing:-.5px}
.trc .trc-org,.trc .mt354-sessao-reiniciar,.trc .mt356-encerrar{grid-column:span 2;margin:0;min-height:42px;padding:6px 4px!important;font-size:12.5px;line-height:1.15;border-radius:12px;border:1px solid var(--border);background:transparent;text-decoration:none!important;white-space:normal}
.trc .trc-org:last-child{grid-column:1/-1}.trc .trc-t:not(.trc-on):not(.trc-pausa){grid-column:span 3}.trc .trc-t:not(.trc-on):not(.trc-pausa)+.trc-b{grid-column:span 3}
.trc .mt356-encerrar{color:var(--danger-soft,#ff9d95)}
.trc .trc-on .trc-ico{animation:rt3Sopro 2.4s ease-in-out infinite}@keyframes rt3Sopro{50%{opacity:.45}}
/* fim do treino */
.fz{text-align:center;padding:2px 0 4px}
.fz-m{width:118px;height:118px;display:block;margin:0 auto 6px;overflow:visible}
.fz-m *{fill:none;stroke-linecap:round;stroke-linejoin:round}.fz-t{stroke:var(--surface-2);stroke-width:5}
.fz-a{stroke:var(--primary);stroke-width:5;stroke-dasharray:1;stroke-dashoffset:1;transform:rotate(-90deg);transform-origin:50px 50px;animation:fzD 1.2s cubic-bezier(.4,0,.2,1) .05s forwards}
.fz-p{stroke:var(--primary-2,var(--primary));stroke-width:9;stroke-dasharray:1;stroke-dashoffset:1;transform:translate(9px,9px) scale(.82);animation:fzD .9s cubic-bezier(.5,0,.2,1) .45s forwards}
@keyframes fzD{to{stroke-dashoffset:0}}
.fz h3{margin:4px 0 2px!important;font-size:24px}.fz-n{margin:0 0 14px;color:var(--text-dim);font-size:14px}
.fz-g{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}
.fz-g>div{padding:12px 4px;border-radius:16px;background:var(--surface);border:1px solid var(--border);animation:fzS .5s ease both .9s}.fz-g>div:nth-child(2){animation-delay:1.02s}.fz-g>div:nth-child(3){animation-delay:1.14s}
.fz-g b{display:block;font-size:26px;line-height:1.05;font-weight:850;color:var(--text-strong,var(--text))}.fz-g span{font-size:12.5px;color:var(--text-dim)}
@keyframes fzS{from{opacity:0;transform:translateY(10px)}}
.fz-q{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;padding:11px 14px;border-radius:16px;border:1px solid color-mix(in srgb,var(--primary) 45%,transparent);background:color-mix(in srgb,var(--primary) 12%,var(--surface));color:var(--text);font:inherit;text-align:left;cursor:pointer;animation:fzS .4s ease both}
.fz-q span{flex:1;min-width:0}.fz-q b{display:block;font-size:14.5px}.fz-q small{font-size:12.5px;color:var(--text-dim)}.fz-q i{font-style:normal;font-size:22px}
@media (prefers-reduced-motion:reduce){.fz-a,.fz-p{animation:none;stroke-dashoffset:0}.fz-g>div,.fz-q,.rt2.f-fim .rt2-anel,.trc .trc-on .trc-ico{animation:none}}
`;
  document.head.appendChild(css);
})();
