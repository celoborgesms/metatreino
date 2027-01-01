// =====================================================================
// RC 36 (parte D) — RETOMADA com plano de verdade e regra única de pausa.
// Antes: o Início avisava "5 dias sem treinar — vamos voltar com calma" e mandava
// usar 70% das cargas; a análise dizia "pausa curta, siga normal"; e o botão
// "Plano de retomada" abria o resumo da semana. Agora as três leituras usam
// MT36.pausaInfo (parte A):
//  • curta (acima do intervalo normal da pessoa, até 6 dias): mesmas cargas,
//    aquecimento extra, sem subir carga na próxima sessão;
//  • intermediária (7–20 dias): 1 semana a ~80–90%;
//  • prolongada (21+): 2 semanas (~55–80%, depois +15 pontos);
//  • sem base (sem rotina antes): é começo, não retomada.
// Treino planejado dentro da pausa não vira falta (mt36CorteFaltas, usado pela
// regra de faltas da 35.7-A): o plano recomeça a partir da volta.
// A navegação das Configurações com origem fica na parte rc29.2-b (cfgIr/cfgVoltar).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof MT36 === 'undefined') return;
  const D = MT36.DIA;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));

  function datasDo(mk){
    try{
      const mod = state.modules[mk]; if(!mod) return [];
      return (mod.history || []).filter(h => h && h.at && (mk !== 'run' || !h.activity || ['corrida', 'caminhada', 'bike'].includes(h.activity)))
        .map(h => +h.at);
    }catch(e){ return []; }
  }
  let cache = { k:'', v:{} };
  window.mt36Pausa = function(mk){
    try{
      mk = mk || (state.active === 'run' ? 'run' : 'lift');
      const mod = state.modules[mk]; if(!mod || !mod.plan) return null;
      if(typeof vacationActive === 'function' && vacationActive()) return null;
      const datas = datasDo(mk);
      const nivel = (mod.setup && mod.setup.level) || 'intermediario', diasPlano = (mod.plan.workouts || []).map(w => w.dayIdx);
      // RC 36.43: nível e dias do plano entram na chave. Sem eles, quem mudava o nível via a porcentagem antiga até o dia seguinte
      const chave = MT36.dia0() + '|' + mk + '|' + datas.length + '|' + (datas.length ? Math.max(...datas) : 0) + '|' + nivel + '|' + diasPlano.join();
      if(cache.k.indexOf(MT36.dia0() + '|') !== 0) cache = { k:MT36.dia0() + '|', v:{} };
      if(cache.v[chave]) return cache.v[chave];
      const info = MT36.pausaInfo({ datas, agora:Date.now(),
        diasPlano, nivel });
      cache.v[chave] = info;
      return info;
    }catch(e){ return null; }
  };
  window.mt36CorteFaltas = function(mk){
    const info = window.mt36Pausa(mk);
    return MT36.cortePausa(info, Date.now());
  };
  // RC 36.43: a semana de retomada (uma série a menos de verdade) já foi aplicada na ficha?
  window.mt36RetomadaNaFicha = function(){
    try{ const su = (state.modules.lift || {}).setup, l = typeof MT32T !== 'undefined' && MT32T.modoLeve ? MT32T.modoLeve(su || {}, Date.now()) : null; return !!(l && l.tipo === 'retomada'); }catch(e){ return false; }
  };
  // corrida: quem muda os treinos é o motor do plano de corrida; as telas repetem os números DELE (antes cada uma tinha os seus)
  window.mt36RegraCorrida = function(i){
    i = i || window.mt36Pausa('run'); if(!i || (i.faixa !== 'intermediaria' && i.faixa !== 'prolongada') || i.encerrada) return null;
    let M = null; try{ M = state.modules.run.plan.motor || null; }catch(e){}
    const N = typeof rRetomadaSemanas === 'function' ? rRetomadaSemanas(i.dias) : i.dias >= 14 ? 2 : 1;
    const fat = (typeof RET_FAT !== 'undefined' && RET_FAT[N - 1]) || [0.7];
    // plano montado depois do último treino: a avaliação já partiu de hoje, então o plano não é reduzido outra vez
    const planoNovo = !!(M && i.inicioPausa && (M.criadoEm || M.inicio || 0) > i.inicioPausa);
    return { semanas: N, pct: fat.map(f => Math.round(f * 100)), planoNovo };
  };
  // cartão do Início (o card do núcleo chama quando não há algo mais urgente)
  window.mt36PausaHome = function(){
    const mk = state.active === 'run' ? 'run' : 'lift';
    const i = window.mt36Pausa(mk);
    if(!i || i.encerrada) return null;
    const corr = mk === 'run';
    if(i.faixa === 'curta' && i.emPausa) return { rotulo:'Pausa curta', titulo: i.dias + ' dias sem ' + (corr ? 'correr' : 'treinar') + ': pausa curta',
      texto: corr ? 'Pode voltar no plano normal. Na próxima corrida, ritmo de conversa e sem tiros.' :
        'Não precisa reduzir as cargas. Na próxima sessão, use as mesmas cargas, faça um aquecimento a mais e não suba carga.' };
    if(i.faixa === 'intermediaria' || i.faixa === 'prolongada'){
      const RC = corr ? window.mt36RegraCorrida(i) : null, R = MT36.regraDaPausa(i, window.mt36RetomadaNaFicha());
      const nSem = corr ? RC.semanas : R.semanas, sem = nSem === 1 ? '1 semana' : nSem + ' semanas';
      if(corr && RC.planoNovo) return { rotulo:'Retomada', titulo: i.dias + ' dias sem correr: vamos voltar com calma',
        texto: 'Seu plano foi montado depois dessa pausa e já parte do que você consegue hoje. Siga os treinos como estão, em ritmo de conversa. Não precisa repor os perdidos.' };
      return { rotulo:'Retomada', titulo: i.voltou ? 'Retomada: semana ' + (i.semana || 1) + ' de ' + nSem : i.dias + ' dias sem ' + (corr ? 'correr' : 'treinar') + ': vamos voltar com calma',
        texto: corr ? 'Retomada de ' + sem + ': cerca de ' + RC.pct[0] + '% do volume de antes na primeira, só em ritmo leve. Os treinos perdidos não precisam ser repostos.' :
          'Retomada de ' + sem + ': ' + R.frase + '. Os treinos perdidos não precisam ser repostos.' };
    }
    if(i.faixa === 'sem-base' && i.emPausa) return { titulo: 'Bom momento para começar a rotina',
      texto: 'Ainda não há uma rotina registrada antes desse intervalo, então não há carga para reduzir. Comece leve e com boa técnica.' };
    return null;
  };

  // ---------- tela do plano de retomada ----------
  function ultimoAntes(exId, ate){
    try{
      const L = ((state.progress || {})[exId] || []).filter(p => p && p.date < ate && p.sets && p.sets.length);
      if(!L.length) return null;
      const u = L[L.length - 1];
      const kg = Math.max(0, ...u.sets.map(s => +s.peso || 0));
      return kg ? { kg, series: u.sets.length } : null;
    }catch(e){ return null; }
  }
  function proximosTreinos(mod, ate, n){
    const ws = ((mod.plan && mod.plan.workouts) || []).filter(w => !w.cali || true);
    const hoje = MT36.diaIdx(Date.now());
    const ordem = ws.slice().sort((a, b) => ((a.dayIdx - hoje + 7) % 7) - ((b.dayIdx - hoje + 7) % 7));
    const DN = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
    return ordem.slice(0, n || 3).map(w => ({
      nome: 'Treino ' + (w.k || '') + (w.parts && w.parts.length ? ' — ' + w.parts.slice(0, 3).join(', ') : ''),
      dia: w.dayIdx === hoje ? 'hoje' : DN[w.dayIdx],
      exs: (w.exercises || []).map(e0 => {
        const e = (typeof _exPlano === 'function' ? _exPlano(e0) : e0) || e0;
        let tipo = 'carga';
        try{ const t = typeof exTipoRegistro === 'function' ? exTipoRegistro(e.id) : 'carga'; tipo = t === 'tempo' ? 'tempo' : t === 'carga' ? 'carga' : 'reps'; }catch(err){}
        return { nome: e.name, series: e.sets, reps: e.reps, tipo, ultimo: tipo === 'carga' ? ultimoAntes(e.id, ate) : null };
      })
    }));
  }
  window.mt36TreinosDe = (mod, ate) => proximosTreinos(mod, ate, 7);
  function planoCorrida(i){
    if(i.faixa === 'curta') return [['Próxima corrida', 'Ritmo de conversa, distância normal, sem tiros.'], ['Depois', 'Plano normal.']];
    const RC = window.mt36RegraCorrida(i);
    if(RC && RC.planoNovo) return [['Agora', 'O plano foi montado depois da pausa e já parte do seu ponto de hoje. Siga os treinos como estão, em ritmo de conversa.'], ['Depois', 'O plano avança pelo que você registrar.']];
    if(RC) return RC.pct.map((p, n) => ['Semana ' + (n + 1), 'Cerca de ' + p + '% do volume de antes, só em ritmo leve, sem tiros.']).concat([['Depois', 'Plano normal, a partir do que você fizer nesta retomada.']]);
    return [['Agora', 'Comece leve, com corridas curtas em ritmo de conversa.']];
  }
  window.mt36PlanoRetomada = function(mk){
    mk = mk || (state.active === 'run' ? 'run' : 'lift');
    const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return;
    const mod = state.modules[mk];
    const i = Object.assign({ noPlano: mk === 'lift' && window.mt36RetomadaNaFicha() }, window.mt36Pausa(mk) || { faixa:'sem-historico' });
    let corpo = '';
    if(mk === 'run'){
      const P = MT36.planoRetomada(i, []);
      corpo = `<p class="mt36-r-res">${esc(P.faixa === 'nenhuma' || P.faixa === 'sem-historico' ? P.resumo :
        (i.faixa === 'sem-base' ? 'Antes desse intervalo ainda não havia uma rotina de corridas registrada. Comece leve e aumente aos poucos.' :
        'Volte aos poucos, sem repor as corridas perdidas: o plano recomeça a partir da volta.'))}</p>` +
        (['nenhuma', 'sem-historico'].includes(i.faixa) ? '' :
        `<ol class="mt36-r-etapas">${planoCorrida(i).map(([r, t]) => `<li><b>${esc(r)}</b><span>${esc(t)}</span></li>`).join('')}</ol>`);
      mi.innerHTML = `<div class="mt36-ret"><h3>${esc(i.dias && !['nenhuma','sem-historico'].includes(i.faixa) ? 'Retomada da corrida: ' + i.dias + ' dias' : 'Plano de retomada')}</h3>${corpo}
        <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal();goTab('sessions')">Ver treinos</button>
        <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
      mb.classList.add('on'); return;
    }
    const ate = i.inicioPausa ? i.inicioPausa + D : Date.now();
    const P = MT36.planoRetomada(i, mod ? proximosTreinos(mod, ate) : []);
    const etapas = P.etapas.length ? `<ol class="mt36-r-etapas">${P.etapas.map(e => `<li${e.atual ? ' class="atual"' : ''}><b>${esc(e.rotulo)}</b><span>${esc(e.texto)}${e.atual ? ' <em>você está aqui</em>' : ''}</span></li>`).join('')}</ol>` : '';
    const treinos = ['nenhuma', 'sem-historico'].includes(P.faixa) ? '' : P.treinos.map(t => `
      <div class="mt36-r-treino"><div class="mt36-r-tt"><b>${esc(t.nome)}</b><small>${esc(t.dia || '')}</small></div>
        <table><thead><tr><th>Exercício</th><th>Séries × reps</th><th>Carga</th></tr></thead><tbody>
        ${t.exs.map(e => `<tr><td>${esc(e.nome)}</td><td>${esc(e.series)} × ${esc(e.reps)}</td><td>${esc(e.carga || '—')}${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</td></tr>`).join('')}
        </tbody></table></div>`).join('');
    mi.innerHTML = `<div class="mt36-ret"><h3>${esc(P.titulo)}</h3>
      <p class="mt36-r-res">${esc(P.resumo)}</p>${etapas}
      ${treinos ? '<div class="mt36-r-sec">Próximos treinos</div>' + treinos : ''}
      ${P.regras.length ? `<ul class="mt36-r-regras">${P.regras.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      <p class="mt36-nota">Sugestão calculada pelos seus registros. Você pode mudar qualquer carga no registro de séries.</p>
      <button type="button" class="btn btn-primary btn-block" onclick="closeModal();goTab('sessions')">Ir para o treino</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>`;
    mi.dataset.tela = 'mt36-retomada';
    mb.classList.add('on');
  };
  // a análise antiga (MA_ANSWERS.retomada) passa a dizer o mesmo que o plano
  try{
    if(typeof MA_ANSWERS !== 'undefined'){
      MA_ANSWERS.retomada = function(){
        const mk = state.active === 'run' ? 'run' : 'lift';
        const P = MT36.planoRetomada(window.mt36Pausa(mk) || { faixa:'sem-historico' }, []);
        return '<b>' + esc(P.titulo) + '</b><br>' + esc(P.resumo);
      };
    }
  }catch(e){}

  if(!$id('mt36-ret-css')){
    const s = document.createElement('style'); s.id = 'mt36-ret-css';
    s.textContent = `
.mt36-ret h3{margin:0 0 6px;font-size:18px;color:var(--text-strong)}
.mt36-r-res{font-size:13px;line-height:1.55;color:var(--text-dim);margin:0 0 10px}
.mt36-r-etapas{list-style:none;margin:0 0 6px;padding:0}
.mt36-r-etapas li{display:flex;gap:10px;padding:9px 12px;border-radius:12px;border:1px solid var(--border);margin-bottom:6px;font-size:13px;line-height:1.45}
.mt36-r-etapas li b{flex:0 0 96px;color:var(--text-strong)}
.mt36-r-etapas li span{color:var(--text-dim);min-width:0}
.mt36-r-etapas li.atual{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 8%,transparent)}
.mt36-r-etapas em{display:inline-block;font-style:normal;font-size:12px;font-weight:700;color:var(--primary);margin-left:4px}
.mt36-r-sec{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:14px 0 6px}
.mt36-r-treino{border:1px solid var(--border);border-radius:16px;padding:10px 12px;margin-bottom:8px;background:var(--surface)}
.mt36-r-tt{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px}
.mt36-r-tt b{font-size:14px;color:var(--text-strong);min-width:0}
.mt36-r-tt small{color:var(--text-mute);font-size:12px;flex:0 0 auto}
.mt36-r-treino table{width:100%;border-collapse:collapse;font-size:12px}
.mt36-r-treino th{text-align:left;font-weight:600;color:var(--text-mute);font-size:12px;padding:4px 4px 4px 0;border-bottom:1px solid var(--border)}
.mt36-r-treino td{padding:6px 4px 6px 0;vertical-align:top;color:var(--text);border-bottom:1px solid color-mix(in srgb,var(--border) 60%,transparent)}
.mt36-r-treino td:nth-child(2),.mt36-r-treino td:nth-child(3){white-space:nowrap}
.mt36-r-treino td small{display:block;color:var(--text-mute);font-size:12px;white-space:normal}
.mt36-r-regras{margin:10px 0 0;padding-left:18px;font-size:12px;line-height:1.5;color:var(--text-dim)}
`;
    document.head.appendChild(s);
  }
})();
