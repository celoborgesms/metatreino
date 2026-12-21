// =====================================================================
// RC 36.12 — EVOLUÇÃO DO ALUNO EM 30, 60 E 90 DIAS
// Entra na tela "Sua evolução" que já existe (mtEvolucaoAbrir), no fim, sem mexer no que já estava.
// Os números vêm de MTIntel.periodos (núcleo puro): cada janela comparada com a janela anterior de
// mesmo tamanho, por semana, e só quando as duas têm registros suficientes (senão diz isso).
// Musculação (sessões/semana, carga estimada), corrida e caminhada (ritmo), ciclismo (velocidade), sono
// (registros e cobertura). Com IA conectada: "Perguntar à IA o que mudou" (só envia quando o aluno toca).
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])));
  const br = v => String(v).replace('.', ',');
  let janela = 30;
  function linhas(o){
    const L = [];
    const m = o.musculacao;
    if(typeof m === 'string') L.push(['Musculação', m]);
    else { let t = br(m.porSemana) + ' treinos por semana' + (m.porSemanaAntes != null ? ' (antes: ' + br(m.porSemanaAntes) + ')' : '');
      t += typeof m.cargaEstimada === 'string' ? ' · carga: ' + m.cargaEstimada : ' · carga estimada em ' + m.cargaEstimada.exerciciosComparados + (m.cargaEstimada.exerciciosComparados === 1 ? ' exercício' : ' exercícios') + ': ' + m.cargaEstimada.subindo + ' subindo, ' + m.cargaEstimada.estaveis + ' estáveis, ' + m.cargaEstimada.caindo + ' caindo (média ' + (m.cargaEstimada.mediaPct > 0 ? '+' : '') + br(m.cargaEstimada.mediaPct) + '%)';
      L.push(['Musculação', t]); }
    [['corrida', 'Corrida'], ['caminhada', 'Caminhada'], ['ciclismo', 'Ciclismo']].forEach(([k, nome]) => {
      const x = o[k]; if(typeof x === 'string'){ L.push([nome, x]); return; }
      L.push([nome, br(x.porSemana) + ' atividades por semana · ' + br(x.kmPorSemana) + ' km/semana' + (x.ritmoMedio ? ' · ritmo ' + x.ritmoMedio : x.velocidadeMedia ? ' · ' + br(x.velocidadeMedia) : '') + ' · ' + x.mudanca]);
    });
    const s = o.sono; L.push(['Sono', typeof s === 'string' ? s + ' (a recuperação usa os treinos)' : s.registros + ' registro(s) em ' + s.deNoites + ' noites · média ' + s.media + ' · cobertura ' + s.cobertura]);
    return L;
  }
  function bloco(){
    const P = window.mtIntelPeriodos && window.mtIntelPeriodos(); if(!P) return '';
    const o = P['ultimos' + janela + 'dias'];
    const ia = typeof window.mt367IaPronta === 'function' && window.mt367IaPronta();
    return `<div id="mt3612-per"><h4>Evolução em ${janela} dias <small>comparado com os ${janela} dias anteriores</small></h4>
      <div class="mt3612-seg" role="tablist">${[30, 60, 90].map(n => `<button type="button" role="tab" aria-selected="${n === janela}" class="${n === janela ? 'on' : ''}" onclick="mt3612Periodo(${n})">${n} dias</button>`).join('')}</div>
      <p class="integ-mini">${esc(o.dadosDe)}. Números por semana; a comparação só aparece quando os dois períodos têm registros suficientes.</p>
      ${linhas(o).map(([t, v]) => `<div class="mt3612-pl"><b>${esc(t)}</b><span>${esc(v)}</span></div>`).join('')}
      ${ia ? `<button type="button" class="btn btn-ghost btn-block" style="margin-top:10px" onclick="mt3612PerguntarPeriodo()">Perguntar à IA o que mudou</button>` : ''}</div>`;
  }
  window.mt3612Periodo = function(n){ janela = n; const b = document.getElementById('mt3612-per'); if(b) b.outerHTML = bloco(); };
  window.mt3612PerguntarPeriodo = function(){
    try{ closeModal(); }catch(e){}
    if(window.mt3611PerguntarIA) window.mt3611PerguntarIA('O que mudou na minha evolução nos últimos ' + janela + ' dias em comparação com os ' + janela + ' anteriores? Considere todas as modalidades e diga onde os dados não bastam para comparar.');
  };
  window.mt3612EvolucaoBloco = bloco;
  if(typeof window.mtEvolucaoAbrir === 'function' && !window.mtEvolucaoAbrir.__mt3612){
    const _abrir = window.mtEvolucaoAbrir;
    window.mtEvolucaoAbrir = function(){
      const r = _abrir.apply(this, arguments);
      try{
        const ev = document.getElementById('ev');
        if(ev && !document.getElementById('mt3612-per')){
          const h = bloco(); if(h){ const fechar = [...ev.querySelectorAll('button')].pop(); const div = document.createElement('div'); div.innerHTML = h; ev.insertBefore(div.firstElementChild, fechar || null); }
        }
      }catch(e){}
      return r;
    };
    window.mtEvolucaoAbrir.__mt3612 = true;
    try{ mtEvolucaoAbrir = window.mtEvolucaoAbrir; }catch(e){}
  }
  if(!document.getElementById('mt3612b-css')){
    const st = document.createElement('style'); st.id = 'mt3612b-css';
    st.textContent = `.mt3612-seg{display:flex;gap:6px;margin:6px 0 8px;background:var(--surface-2);border-radius:12px;padding:4px}
.mt3612-seg button{flex:1;border:0;background:none;padding:8px 6px;border-radius:9px;font-weight:700;font-size:13px;color:var(--text-dim);cursor:pointer}
.mt3612-seg button.on{background:var(--surface);color:var(--text-strong);box-shadow:0 0 0 1px var(--border)}
.mt3612-pl{display:flex;flex-direction:column;padding:7px 0;border-bottom:1px solid var(--border)}.mt3612-pl b{font-size:13.5px;color:var(--text-strong)}.mt3612-pl span{font-size:12.5px;color:var(--text-dim)}`;
    document.head.appendChild(st);
  }
})();
