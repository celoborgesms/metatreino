// =====================================================================
// RC 36.23 — Metamorfose: um corpo só, que nunca some
// ---------------------------------------------------------------------
// Na 36.22 o traço fechava e dava lugar a uma imagem do objeto. Ficava bonito parado, mas a transformação se perdia: parecia
// troca de figura. Agora é o MESMO corpo do começo ao fim: um metal com luz e sombra que se estica e se dobra de um objeto para o
// outro, e só depois ganha os detalhes (ranhuras, letras, ponteiros). O movimento de sempre voltou a ser o protagonista.
// O desenho, as formas e os tempos continuam na parte 97; aqui ficam o material e o movimento.
// =====================================================================
(function(){
  if(typeof document === 'undefined' || document.getElementById('rc3623-mf-css')) return;
  const css = document.createElement('style'); css.id = 'rc3623-mf-css';
  css.textContent = `
.mf-forma{fill:url(#mf-metal);stroke:var(--cheio,var(--primary));stroke-width:1.1;filter:drop-shadow(0 5px 7px rgba(0,0,0,.34));transition:none}
.mf-m1{stop-color:color-mix(in srgb,var(--cheio,var(--primary)) 46%,#fff)}.mf-m2{stop-color:var(--cheio,var(--primary))}.mf-m3{stop-color:color-mix(in srgb,var(--cheio,var(--primary)) 52%,#0b1118)}.mf-m4{stop-color:color-mix(in srgb,var(--cheio,var(--primary)) 78%,#fff)}
.mf-luz{fill:none;stroke:url(#mf-brilho);stroke-width:1.5;stroke-linejoin:round;transform:translate(.9px,1.1px) scale(.982)}
.mf-det .d{stroke:#0b1118;stroke-opacity:.72;transition:stroke-dashoffset .5s ease,opacity .2s ease;opacity:0}
.mf-det .d.fino{stroke-opacity:.5}
.mf-det.on .d{opacity:1}
.mf-det .f{fill:#0b1118;transition:opacity .22s ease}.mf-det.on .f{opacity:.1}
.mf-det .f.forte{fill:#0b1118;fill-opacity:1}.mf-det.on .f.forte{opacity:.72}
.mf-det .fu{transition:opacity .22s ease;stroke:color-mix(in srgb,var(--cheio,var(--primary)) 45%,#0b1118);stroke-width:1}
.mf-det .mf-tx{fill:#0b1118;fill-opacity:.8;transition:opacity .2s ease}
.mf-det .mf-pont,.mf-det .mf-centro{transition:opacity .2s ease}
.mf-pronto .mf-forma{fill:url(#mf-metal)}
.mf-corpo{transform-origin:50px 50px}
.mf-vira .mf-corpo{animation:mfVira .98s cubic-bezier(.45,0,.2,1)}
@keyframes mfVira{0%{transform:none}38%{transform:scale(.9,1.05) rotate(-5deg)}72%{transform:scale(1.05,.96) rotate(2.5deg)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.mf-vira .mf-corpo{animation:none}}
`;
  document.head.appendChild(css);
})();
