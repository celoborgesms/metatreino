// =====================================================================
// RC 36.24 — o desenho mostra o movimento
// ---------------------------------------------------------------------
// As duas posições alternam no MESMO quadro, alinhadas pelo corpo e pelo aparelho. São as mesmas imagens de antes (nada a baixar a mais,
// funciona sem internet) e quem anima é só a opacidade, feita pela placa de vídeo do aparelho. Testei gerar quadros intermediários:
// saíam braços fantasmas, então não entraram. Pares em que o ângulo muda continuam lado a lado.
// Botões: Movimento, Início e Final (para olhar uma posição parada). Com "reduzir movimento", abre parado no início.
// =====================================================================
(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  window.mt3624Movimento = function(nome, x, pasta){
    const A = (window.MT_EXA || {})[x.fotos[0]]; if(!A) return '';
    const parado = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, img = (f, k, n) => `<img class="${k}" src="${pasta}${f}.webp" width="400" height="400" decoding="async" alt="${esc(nome)}: ${n}" onerror="mt3628Faltou(this)">`;
    return `<figure class="exi exm" data-m="${parado ? 1 : 0}" style="--dx:${A[0]}%;--dy:${A[1]}%;--es:${A[2]}"><div class="exm-q">${img(x.fotos[0], 'i1', 'posição inicial')}${img(x.fotos[1], 'i2', 'posição final')}<i class="exm-b" aria-hidden="true"></i></div>
<div class="exm-t" role="group" aria-label="Ver o exercício">${['Movimento', 'Início', 'Final'].map((t, k) => `<button type="button" aria-pressed="${k === (parado ? 1 : 0)}" onclick="mt3624Ver(this,${k})">${t}</button>`).join('')}</div>${x.nota ? `<figcaption>${esc(x.nota)}</figcaption>` : ''}</figure>`;
  };
  window.mt3624Ver = (b, k) => { const f = b.closest('.exm'); if(!f) return; f.dataset.m = k; f.querySelectorAll('.exm-t button').forEach((x, i) => x.setAttribute('aria-pressed', i === k)); };
  const s = document.createElement('style'); s.id = 'rc3624-mov-css';
  s.textContent = `
.exm-q{position:relative;background:#d8f0fb;overflow:hidden;aspect-ratio:1;max-height:min(41vh,330px);width:100%;display:grid;place-items:center}
.exm-q img{position:absolute;top:0;left:50%;height:100%;width:auto;aspect-ratio:1;transform:translateX(-50%)}
.exm-q .i2{transform:translateX(-50%) translate(var(--dx),var(--dy)) scale(var(--es));opacity:0}
.exm .i2,.exm .i1{transition:opacity .2s linear}.exm[data-m="0"] .i2{will-change:opacity}.exm.vai[data-m="0"] .i2{opacity:1}
.exm[data-m="2"] .i2{opacity:1}.exm[data-m="2"] .i1{opacity:0}
.exm-b{position:absolute;left:0;bottom:0;height:4px;width:100%;background:#0f2a3d;transform-origin:0 50%;transform:scaleX(0);opacity:.55}
.exm[data-m="0"] .exm-b{transform:scaleX(.06);transition:transform .2s ease-in-out}.exm.vai[data-m="0"] .exm-b{transform:scaleX(1)}
.exm-t{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;padding:8px;background:var(--surface)}
.exm-t button{min-height:42px;border:0;border-radius:11px;background:transparent;color:var(--text-dim);font:inherit;font-size:14px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}
.exm-t button[aria-pressed="true"]{background:var(--cheio,var(--primary));color:var(--on-primary,#111)}
html:not(.tema-claro) .exm-q::after{content:'';position:absolute;inset:0;background:rgba(0,0,0,.07);pointer-events:none}
`;
  document.head.appendChild(s);
  // RC 36.26: um relógio só, a cada 1,3 s; entre uma troca e outra o aparelho não desenha nada
  setInterval(() => { if(document.hidden) return; const mb = document.getElementById('modal-back'); if(mb && mb.classList.contains('jan-indo')) return; document.querySelectorAll('.exm[data-m="0"]').forEach(f => f.classList.toggle('vai')); }, 1300);
})();
