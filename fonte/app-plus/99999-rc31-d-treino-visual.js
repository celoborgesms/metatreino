// ============================================================================================
// RC 31 (parte D) — TREINO (progressão visível + semana de corrida) e EVOLUÇÃO VISUAL.
//
// Musculação/corrida já tinham planos, progressão e importação GPX/TCX/FIT sólidos
// (RC18–RC29.1): aqui a lógica pura da parte A ganha superfície na interface — a sugestão
// de progressão com o motivo, dentro da evolução do exercício, e a semana de corrida
// calculada da base real, acessível pelo Meta Assistente e pelo cartão abaixo. Nada muda plano ou
// carga sozinho: é sugestão com justificativa, o aluno decide.
// Visual: camada CSS escopada e discreta (hierarquia, toque, foco, movimento reduzido,
// telas pequenas) sobre os temas existentes — sem reescrever telas nem quebrar
// personalização (usa só variáveis já existentes: --surface, --border, --primary…).
// ============================================================================================
(function(){
  if(typeof MT31 === 'undefined') return;

  // ---------- progressão de carga na evolução do exercício ----------
  if(typeof mtGancho === 'function') mtGancho('openExProgress', { depois(exId){
    try{
      const box = $('modal-inner'); if(!box || box.querySelector('.rc31-prog')) return;
      const sessoes = ((state.progress || {})[exId] || [])
        .filter(p => p && p.sets && p.sets.length)
        .map(p => ({ at:p.date, sets:p.sets, rpe:+p.rpe || 0 }));
      if(!sessoes.length) return;
      const R = MT31.progressao(sessoes, { lo:8, hi:12 });
      if(R.acao === 'sem-dados') return;
      const rotulo = { subir:'Pronto para progredir', manter:'Manter e consolidar',
        reduzir:'Recuperar hoje', 'trocar-estimulo':'Trocar o estímulo' }[R.acao] || 'Progressão';
      const div = document.createElement('div');
      div.className = 'rc31-prog';
      div.innerHTML = `<b>${rotulo}${R.cargaSugerida ? ` · ${String(R.cargaSugerida).replace('.', ',')} kg` : ''}</b>
        <p>${R.motivo}</p><small>Sugestão do Meta Assistente a partir dos seus registros — você confirma na hora de treinar.</small>`;
      const h3 = box.querySelector('h3');
      if(h3 && h3.nextSibling) box.insertBefore(div, h3.nextSibling); else box.prepend(div);
    }catch(e){}
  } });

  // ---------- semana de corrida (modal acessível pelo Meta Assistente/Home) ----------
  function rc31SemanaCorrida(){
    const hist = typeof mtHist === 'function' ? mtHist() : [];
    const P = MT31.planoCorrida(hist);
    const nomeTipo = { 'caminhada-corrida':'Caminhada + corrida', leve:'Rodagem leve',
      intervalado:'Intervalado', longo:'Longo', ritmo:'Ritmo (limiar)' };
    $('modal-inner').innerHTML = `<div class="soc-modal"><h3>Sua semana de corrida</h3>
      <p class="soc-p">Nível pelos seus registros: <b>${P.nivel}</b>${P.tetoSemanaKm ? ` · teto de ${String(P.tetoSemanaKm).replace('.', ',')} km (+10% no máximo)` : ''}.</p>
      ${P.sessoes.map(s=>`<div class="rc31-sessao"><b>${nomeTipo[s.tipo] || s.tipo}</b><span>${s.desc}${s.km ? ` · ~${String(s.km).replace('.', ',')} km` : ''}</span></div>`).join('')}
      <p class="soc-p">${P.nota}</p>
      <p class="soc-p">Importação de relógio (GPX, TCX e FIT) continua em <b>Integrações e atividades</b> — sem GPS em segundo plano e sem custo.</p>
      <button class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`;
    $('modal-back').classList.add('on');
  }

  // ---------- camada visual RC31 (escopada, temas claro/escuro via variáveis) ----------
  const css = document.createElement('style'); css.id = 'rc31-visual-css';
  css.textContent = `
/* hierarquia e respiro */
.card{border-radius:16px}
.btn{min-height:44px}
.btn:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,a:focus-visible{
  outline:2px solid var(--primary);outline-offset:2px}
/* comunidade com cara social: foto grande, cartão limpo */
.soc-post{border-radius:18px;padding:14px}
.soc-foto{display:block;width:100%;padding:0;border:0;background:var(--surface-2);border-radius:14px;overflow:hidden;cursor:pointer;margin-top:10px}
.soc-foto img{display:block;width:100%;max-height:420px;object-fit:cover}
.soc-foto-carr{display:block;padding:36px 0;text-align:center;color:var(--text-dim);font-size:13px}
.soc-leg{font-size:14.5px}
.soc-acao{min-height:44px}
/* progressão e corrida */
.rc31-prog{border:1px solid var(--line-primary,var(--border));background:var(--tint-primary,var(--surface-2));
  border-radius:14px;padding:12px 14px;margin:10px 0}
.rc31-prog b{font-size:14px}.rc31-prog p{margin:5px 0;font-size:13px;line-height:1.5}
.rc31-prog small{color:var(--text-dim);font-size:11.5px}
.rc31-sessao{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid var(--border);
  border-radius:12px;margin:8px 0;background:var(--surface)}
.rc31-sessao span{color:var(--text-dim);font-size:13px}
/* telas pequenas (Android 320–375px): nada cortado, toque confortável */
@media (max-width:380px){
  .soc-post{padding:12px}.soc-tabs button{font-size:12.5px;padding:9px 2px}
  .soc-resp{margin-left:26px}.btn{font-size:14px}
}
/* movimento discreto e respeito a quem prefere menos animação */
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}
}`;
  document.head.appendChild(css);

  Object.assign(window, { rc31SemanaCorrida });
})();
