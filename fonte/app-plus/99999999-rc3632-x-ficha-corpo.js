// =====================================================================
// RC 36.34 — FICHA DO EXERCÍCIO: frente e costas lado a lado, principal em vermelho e quem ajuda em laranja (igual na legenda).
//  • Sem ilustração do movimento: aparece a imagem da região trabalhada (./regioes), masculina ou feminina, uma por vez e só quando precisa.
//  • Registro de corrida feito num dia de caminhada: o nome salvo segue o que a pessoa marcou (só registros novos).
// Os músculos continuam vindo de mmMusculosDe; nada muda em dados.
// =====================================================================
(function(){
  'use strict';
  const PRI = '#e2322e', AJ = '#fa9a1a', REG = { peito:'peitoral', costas:'costas', dorsal:'costas', deltoide:'ombros', biceps:'biceps', triceps:'triceps', antebraco:'antebracos', abdomen:'abdomen', serratil:'obliquos', obliquos:'obliquos', lombar:'lombar', trapezio:'trapezio', quadriceps:'quadriceps', adutores:'quadriceps', posteriores:'posterior-de-coxa', gluteos:'gluteos', panturrilha:'panturrilhas', tibial:'panturrilhas' };
  function musculos(nome){ const a = typeof exPorNome === 'function' && exPorNome(nome); let ex = a ? Object.assign({ part:a.grupo }, a.ex) : null;
    if(!ex){ try{ const c = Object.values(CALI_EX).find(e => e.nome === nome); if(c) ex = { name:c.nome, part:c.grupo, sub:c.mus }; }catch(e){} } return ex ? mmMusculosDe(ex) : null; }
  function arruma(nome){
    const mi = document.getElementById('modal-inner'), cx = mi && mi.querySelector('.mt359-corpo'); if(!mi) return; const m = musculos(nome); if(!m || !m.prim.length) return; const sx = typeof _mmSexo === 'function' ? _mmSexo() : null;
    if(cx && !cx.dataset.a34){ cx.dataset.a34 = '1'; cx.classList.add('fc-dois'); cx.setAttribute('aria-label', 'Corpo de frente e de costas com os músculos trabalhados destacados');
      cx.innerHTML = ['frente', 'costas'].map(v => `<figure>${mmCorpoSVG(v, sx)}<figcaption>${v === 'frente' ? 'Frente' : 'Costas'}</figcaption></figure>`).join('');
      cx.querySelectorAll('.mm-m').forEach(p => { const k = p.dataset.m; p.style.fill = m.prim.includes(k) ? PRI : m.sec.includes(k) ? AJ : ''; p.style.cursor = 'default'; });
      const s = cx.closest('.ex-sec') || mi; s.querySelectorAll('.mm-fx').forEach(l => { const e = l.classList.contains('est'), q = l.classList.contains('sec'); l.querySelectorAll('b i').forEach(i => { if(!e){ i.style.setProperty('--c', q ? AJ : PRI); i.style.opacity = 1; } else i.style.setProperty('--c', 'var(--text-dim)'); }); }); }
    if(!mi.querySelector('.fc-reg') && !mi.querySelector('img[src*="exercicios/"],video,.mt-exi')){
      const r = REG[m.prim[0]], onde = [...mi.querySelectorAll('button,.card,.ex-sec')].find(e => /Ver a execução em vídeo/.test(e.textContent)) || mi.querySelector('.ex-sec'); if(!r || !onde) return;
      onde.insertAdjacentHTML('beforebegin', `<figure class="fc-reg"><img src="./regioes/${sx === 'f' ? 'feminino' : 'masculino'}-${r}.webp" width="480" height="480" alt="Região trabalhada em destaque" loading="lazy" decoding="async" onerror="this.parentElement.remove()"><figcaption>Região trabalhada. O desenho do movimento ainda não existe para este exercício.</figcaption></figure>`); }
  }
  const abr0 = window.openExerciseSheet;
  if(typeof abr0 === 'function') window.openExerciseSheet = function(nome){ const r = abr0.apply(this, arguments); const v = () => { try{ arruma(nome); }catch(e){ console.log('ficha (corpo):', e); } }; v(); mtLogo(v, 60); setTimeout(v, 400); return r; };

  mtGancho('openRunLog', { depois(){ try{ const i = document.querySelector('#rl-type [data-val="caminhada"] [data-i="run"]'); if(i){ i.dataset.i = 'walk'; const v = i.querySelector('svg'); if(v) v.innerHTML = ICO_SVG.walk; } }catch(e){} } });
  mtGancho('saveRunLog', { depois(){ try{ const h = state.modules.run.history || [], e = h[h.length - 1]; if(e && Date.now() - e.at < 60000 && e.activity === 'corrida' && /^Caminhada(?!\s*\+)/i.test(e.name || '')){ e.name = 'Corrida'; saveData(); if(document.querySelector('#scr-home.active')) renderHome(); } }catch(e){} } });

  const s = document.createElement('style'); s.id = 'rc3634-ficha';
  s.textContent = `
.mt359-corpo.fc-dois{display:grid!important;grid-template-columns:1fr 1fr;gap:0;max-width:340px;margin:8px auto}.fc-dois figure{margin:0;text-align:center}.fc-dois .mm-svg{height:auto!important;width:100%!important;max-height:none!important}.fc-dois figcaption,.fc-reg figcaption{font-size:12.5px;color:var(--text-dim);line-height:1.35}
.fc-reg{margin:0 0 14px;text-align:center}.fc-reg img{width:100%;max-width:340px;height:auto;aspect-ratio:1;border-radius:16px;display:block;margin:0 auto 6px;background:#eef1f8}`;
  document.head.appendChild(s);
})();
