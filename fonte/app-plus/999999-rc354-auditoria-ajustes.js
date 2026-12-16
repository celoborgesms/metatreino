// =====================================================================
// RC 35.4 — auditoria e ajustes (sobre a 35.3, sem remodelação)
// Cabeçalho/sino, Treinos sem card genérico, prontidão sem duplicar,
// Personalizar visível, Premium sem assistente fantasma, temas em grade
// (sem "roleta" que aplica ao deslizar), semana da musculação explicada,
// descanso com horário exato + Reiniciar. Nada muda plano/carga sozinho.
// =====================================================================
const MT354 = (function(){
  // ---- prontidão: card da Home é a fonte; sino guarda; sistema só em mudança relevante/opt-in
  function prontidaoDecisao(o){
    o = o || {};
    const nivel = String(o.nivel || ''), titulo = String(o.titulo || '');
    const motivos = (o.motivos || []).join('|');
    const chave = [nivel, titulo, motivos].join('::');
    const relevante = /leve|alerta|deload|dor|fadiga/i.test(nivel + ' ' + titulo + ' ' + motivos);
    const mudou = !o.anterior || o.anterior !== chave;
    const dispensado = !!o.dispensado;
    return {
      chave, relevante, mudou,
      badge: !dispensado && (relevante || !!o.proposta),
      guardarNoSino: !dispensado,
      notificarSistema: !dispensado && mudou && (relevante || !!o.lembrete),
      motivo: dispensado ? 'dispensado' : !mudou ? 'mesma-prontidao' :
        relevante ? 'mudanca-relevante' : o.lembrete ? 'lembrete-ativado' : 'rotina-sem-notificacao'
    };
  }
  // ---- fechamento da semana da musculação (leitura; decisão aponta p/ propostas existentes)
  function semanaMusculacao(o){
    o = o || {};
    const planejados = Math.max(0, +o.planejados || 0);
    const feitos = Math.max(0, +o.feitos || 0);
    const extras = Math.max(0, +o.extras || 0);
    if(!planejados) return { decisao:'sem-dados', cumprimento:null,
      texto:'Ainda não há semana planejada para fechar. Nada foi inventado.' };
    const cumprimento = Math.min(1, feitos / planejados);
    const rpe = +o.rpeMedio || 0, exaustos = +o.exaustos || 0;
    let decisao, texto;
    if(o.dorRepetida){ decisao = 'cuidar-dor';
      texto = 'Dor repetida nos registros: cuidar disso vem antes de subir qualquer carga.'; }
    else if(o.deload){ decisao = 'manter-deload';
      texto = 'Semana de recuperação em curso: manter leve, sem propor avanço.'; }
    else if(rpe >= 8.5 || exaustos >= 2){ decisao = 'recuar';
      texto = 'Esforço alto demais na semana (RPE médio ' + (rpe ? rpe.toFixed(1).replace('.', ',') : '—') +
        (exaustos ? ', ' + exaustos + ' treino(s) exausto(s)' : '') + '): a proposta é aliviar, não avançar.'; }
    else if(cumprimento < 0.5 && (+o.semanasBaixas || 0) >= 1){ decisao = 'recuar';
      texto = 'Segunda semana abaixo da metade do planejado: vale deixar o plano mais leve para caber na rotina.'; }
    else if(cumprimento < 0.5){ decisao = 'manter-sem-compensar';
      texto = 'Semana abaixo do planejado. O que faltou não se empilha na semana que vem: repetir o plano como está.'; }
    else if(cumprimento >= 0.75 && (!rpe || rpe <= 7.5)){ decisao = 'avancar-apontando';
      texto = 'Semana cumprida com esforço controlado: há espaço para a proposta de avanço que já existe (volume, variação ou equilíbrio) — só entra com o seu aceite.'; }
    else { decisao = 'manter';
      texto = 'Semana dentro do esperado: manter o plano e seguir registrando.'; }
    return { decisao, cumprimento, feitos, planejados, extras, texto,
      extrasTexto: extras ? extras + ' treino(s) extra(s) contados à parte, sem inflar o cumprimento.' : '' };
  }
  // ---- porquê da sessão (exibição; RIR por fase do ciclo existente)
  function porqueDia(o){
    o = o || {};
    const fase = String(o.fase || '').toLowerCase();
    const rir = /deload|recupera/.test(fase) ? 'bem longe da falha (sobrar umas 4 repetições)'
      : /sobrecarga/.test(fase) ? 'perto da falha nos principais (sobrar 1–2 repetições), técnica firme'
      : /adapta/.test(fase) ? 'confortável (sobrar umas 3 repetições), foco em técnica'
      : 'moderado (sobrar 2–3 repetições)';
    const nome = o.nomeDia ? 'Hoje é ' + o.nomeDia + '. ' : '';
    const princ = (o.principais || []).filter(Boolean).slice(0, 3);
    return nome + (o.fase ? 'Fase do ciclo: ' + o.fase + '. ' : '') +
      'Esforço alvo: ' + rir + '.' +
      (princ.length ? ' Principais do dia: ' + princ.join(', ') + '.' : '');
  }
  // ---- descanso: horário exato manda; restante é "cerca de" (não finge ao vivo)
  function descansoTexto(o){
    o = o || {};
    const seg = Math.max(0, Math.ceil(+o.restanteSeg || 0));
    const hora = o.horaTermino || '';
    const cerca = seg >= 90 ? 'cerca de ' + Math.round(seg / 60) + ' min'
      : seg >= 45 ? 'cerca de 1 min' : 'menos de 1 min';
    if(o.pausado) return { titulo:'Descanso pausado',
      corpo:'Pausado com ' + cerca + ' restantes' + (o.nome ? ' · ' + o.nome : '') + '. Toque para abrir o MetaTreino.' };
    return { titulo: hora ? 'Descanso até ' + hora.slice(0, 5) : 'Descanso em andamento',
      corpo:'Faltam ' + cerca + (hora ? ' · termina às ' + hora : '') +
        (o.nome ? ' · ' + o.nome : '') + '. Toque para abrir o MetaTreino.' };
  }
  function temasResumo(themes, gratis){
    const ks = Object.keys(themes || {});
    const saz = ks.filter(k => themes[k] && themes[k].sazonal);
    const perm = ks.filter(k => !(themes[k] && themes[k].sazonal));
    const g = (gratis || []).filter(k => themes[k]);
    return { total: ks.length, permanentes: perm.length, sazonais: saz.length,
      gratisPermanentes: g.filter(k => perm.includes(k)).length,
      gratisSazonais: g.filter(k => saz.includes(k)).length,
      premiumPermanentes: perm.filter(k => !g.includes(k)).length };
  }
  function planosLinhas(){
    return [
      ['Musculação, corrida e modalidades (planos, execução e registro)', true, true],
      ['Prontidão do dia, avisos guiados e resumo da semana', true, true],
      ['Vídeos dos exercícios durante o treino', true, true],
      ['Troca de exercícios, favoritos e equipamentos reais de casa', true, true],
      ['Histórico de treinos e evolução', true, true],
      ['Desafios, conquistas, metas e provas', true, true],
      ['Ficha assistida (propostas de troca e recuperação com aceite)', false, true],
      ['Sua evolução completa (força por exercício e equilíbrio muscular)', false, true],
      ['Previsão das metas (quando você deve chegar lá)', false, true],
      ['Biblioteca completa de exercícios', false, true],
      ['PDF dos treinos e relatório detalhado de evolução', false, true],
      ['Temas', '4 + temporada', '9 + temporada'],
      ['Personalização do Início e do Progresso', 'básica', 'completa'],
      ['Cenário do Início pelo clima', false, true]
    ];
  }
  return { prontidaoDecisao, semanaMusculacao, porqueDia, descansoTexto, temasResumo, planosLinhas };
})();

(function(){
  if(typeof document === 'undefined') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  // ---------- Premium sem recurso fantasma ----------
  try{
    if(typeof MT_RECURSOS !== 'undefined'){
      delete MT_RECURSOS.assistente; // avisos/prontidão/resumo são do treino, não paywall
      if(MT_RECURSOS.temas){
        MT_RECURSOS.temas.nome = 'Todos os temas';
        MT_RECURSOS.temas.txt = 'Os 9 temas permanentes, mais Natal e Ano Novo na temporada. No Básico ficam Brasa, Areia, Ametista, Ardósia e o tema da temporada.';
      }
    }
  }catch(e){}
  if(typeof window.openPlanos === 'function' || true){
    window.openPlanos = function(){
      let status = '';
      try{ status = mtPlanoStatusTxt(); }catch(e){}
      let premium = false, admin = false;
      try{ const p = planoAtual(); premium = !!p.premium; admin = !!p.admin; }catch(e){}
      const L = (t, g, pr) => `<tr><td>${esc(t)}</td><td class="${g === true ? 'sim' : g === false ? 'nao' : ''}">${g === true ? '✓' : g === false ? '—' : esc(g)}</td><td class="sim">${pr === true ? '✓' : esc(pr)}</td></tr>`;
      const mi = document.getElementById('modal-inner'); if(!mi) return;
      mi.innerHTML = `<h3>Planos do MetaTreino</h3>
        <div class="pl-status" style="margin:4px 0 10px">${esc(status)}</div>
        <p class="mt354-planos-intro">O Básico treina completo: plano, registro, prontidão, avisos guiados e resumo da semana. O Premium é análise e acabamento: ficha assistida, evolução completa, previsão de metas, biblioteca, PDFs, todos os temas e personalização completa.</p>
        <div class="pl-tabela-wrap"><table class="pl-tabela"><thead><tr><th></th><th>Básico</th><th>Premium</th></tr></thead><tbody>
        ${MT354.planosLinhas().map(l => L(l[0], l[1], l[2])).join('')}
        </tbody></table></div>
        ${(!premium && !admin && typeof mtContatoPremiumHtml === 'function') ? mtContatoPremiumHtml() : ''}
        <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="closeModal()">Fechar</button>`;
      const mb = document.getElementById('modal-back'); if(mb) mb.classList.add('on');
      try{ if(typeof _cupomBotao === 'function') _cupomBotao(); }catch(e){}
    };
    try{ openPlanos = window.openPlanos; }catch(e){}
  }

  // ---------- temas: grade explícita no lugar da "roleta" ----------
  window.mt354EscolherTema = function(k){
    try{
      if(typeof temaLiberado === 'function' && !temaLiberado(k)){ mtPremiumAviso('temas'); return; }
      setTheme(k);
      document.querySelectorAll('.mt354-tema').forEach(b => {
        const on = b.dataset.k === k;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const rv = document.getElementById('theme-row-val');
      if(rv && typeof THEMES !== 'undefined' && THEMES[k])
        rv.textContent = ((typeof temaClaro === 'function' && temaClaro(k)) ? 'Tema Claro' : 'Tema Noturno') + ' · ' + THEMES[k].nome + ' ›';
    }catch(e){ console.log('tema (grade):', e); }
  };
  function gradeTemas(host, ctx){
    if(!host || typeof THEMES === 'undefined') return;
    let ordem = Object.keys(THEMES);
    try{
      if(typeof TEMA_ORDEM_CAD !== 'undefined'){
        const base = TEMA_ORDEM_CAD.filter(k => THEMES[k]);
        ordem.forEach(k => { if(!base.includes(k)) base.push(k); });
        ordem = base;
      }
      if(typeof temaVisivel === 'function') ordem = ordem.filter(k => temaVisivel(k));
    }catch(e){}
    const cur = (typeof currentTheme === 'function') ? currentTheme() : '';
    host.innerHTML = `<div class="mt354-temas" role="group" aria-label="Temas do app">
      ${ordem.map(k => {
        const t = THEMES[k], p = t.prev || {};
        const livre = (typeof temaLiberado !== 'function') || temaLiberado(k);
        const prem = (typeof temaPremium === 'function') ? temaPremium(k) : !!t.premium;
        return `<button type="button" class="mt354-tema${k === cur ? ' on' : ''}${livre ? '' : ' trava'}"
          data-k="${esc(k)}" aria-pressed="${k === cur}" onclick="mt354EscolherTema('${esc(k)}')"
          aria-label="Tema ${esc(t.nome)}${prem ? ' (Premium)' : ''}${k === cur ? ' (em uso)' : ''}">
          <span class="mt354-tema-prev" style="background:${esc(p.bg || '#111')}">
            <i style="background:${esc(p.a || '#888')}"></i><i style="background:${esc(p.b || '#555')}"></i><i style="background:${esc(p.c || '#333')}"></i>
          </span>
          <b>${esc(t.nome)}</b><small>${esc(t.sub || '')}</small>
          ${prem ? '<span class="mt354-tema-prem">Premium</span>' : ''}
          ${k === cur ? '<span class="mt354-tema-uso">Em uso</span>' : ''}
        </button>`;
      }).join('')}
    </div>
    <p class="mt354-temas-nota">Toque num tema para usar. Deslizar não troca mais sozinho.</p>`;
  }
  try{ mtTemaCarrossel = gradeTemas; }catch(e){}
  window.mtTemaCarrossel = gradeTemas;
  window.mt354GradeTemas = gradeTemas;

  // ---------- descanso: texto honesto, atualização curta, Reiniciar ----------
  try{
    if(typeof mt351Acoes === 'function'){
      const _acoesOrig = mt351Acoes;
      mt351Acoes = function(maxActions, tipo){
        let max = Math.max(0, Math.floor(+maxActions || 0));
        if(!max && typeof Notification !== 'undefined' && Notification.maxActions)
          max = Notification.maxActions;
        const todas = tipo === 'cronometro'
          ? [{ action:'mais30', title:'+30s' }, { action:'pular', title:'Pular' }, { action:'abrir', title:'Abrir' }]
          : [{ action:'abrir', title:'Abrir' }];
        return todas.slice(0, max);
      };
      window.mt351Acoes = mt351Acoes;
    }
    if(typeof mt351PayloadCronometro === 'function'){
      const _origPayload = mt351PayloadCronometro;
      mt351PayloadCronometro = function(o){
        const p = _origPayload(o);
        const hora = (typeof mt351HoraTermino === 'function') ? mt351HoraTermino(o && o.fimEm) : '';
        const t = MT354.descansoTexto({ restanteSeg:o && o.restanteSeg, horaTermino:hora,
          pausado:o && o.pausado, nome:o && o.nome });
        p.titulo = t.titulo;
        p.opcoes.body = t.corpo;
        if(o && o.fimEm && !(o && o.pausado)){ p.opcoes.timestamp = +o.fimEm; p.opcoes.showWhen = true; }
        return p;
      };
      window.mt351PayloadCronometro = mt351PayloadCronometro;
    }
    if(typeof mt351DeveAtualizarCronometro === 'function'){
      mt351DeveAtualizarCronometro = function(ultimaEm, agora, forcar){
        if(forcar) return true;
        return (agora == null ? Date.now() : agora) - (+ultimaEm || 0) >= 5000;
      };
      window.mt351DeveAtualizarCronometro = mt351DeveAtualizarCronometro;
    }
  }catch(e){ console.log('descanso 35.4:', e); }

  let totalProgramado = 0, reiniciarArmadoEm = 0;
  if(typeof window.startRestTimer === 'function'){
    const _start = window.startRestTimer;
    window.startRestTimer = function(seconds, exName){
      totalProgramado = Math.max(5, Math.min(900, Math.round(+seconds || 60)));
      reiniciarArmadoEm = 0;
      return _start.apply(this, arguments);
    };
    try{ startRestTimer = window.startRestTimer; }catch(e){}
  }
  window.restReiniciar = function(btn){
    try{
      if(typeof restTimerInt === 'undefined' || !restTimerInt) return;
      const total = totalProgramado || (typeof restTotalSeg !== 'undefined' ? restTotalSeg : 0);
      if(!total) return;
      const agora = Date.now();
      if(!reiniciarArmadoEm || agora - reiniciarArmadoEm > 3500){
        reiniciarArmadoEm = agora;
        if(btn){ btn.textContent = 'Confirmar reinício?'; btn.classList.add('armado');
          setTimeout(() => { reiniciarArmadoEm = 0;
            if(btn.isConnected){ btn.textContent = 'Reiniciar'; btn.classList.remove('armado'); } }, 3500); }
        return;
      }
      reiniciarArmadoEm = 0;
      const pausado = (typeof restPausaRestante !== 'undefined') && restPausaRestante != null;
      if(pausado){ restPausaRestante = total; }
      else {
        restFimEm = agora + total * 1000;
        if(typeof restAgendaSom === 'function') restAgendaSom();
      }
      if(typeof restTotalSeg !== 'undefined') restTotalSeg = total;
      if(typeof restDesenha === 'function') restDesenha();
      if(typeof restGuarda === 'function') restGuarda();
      if(btn){ btn.textContent = 'Reiniciar'; btn.classList.remove('armado'); }
      if(typeof toast === 'function') toast('Descanso reiniciado: ' + total + 's' + (pausado ? ' (continua pausado)' : '') + '.');
      // notificação persistente: mesmo tag, sem duplicar; força sincronizar via evento de visibilidade interno
      try{ document.dispatchEvent(new Event('mt354:descanso-reiniciado')); }catch(e){}
    }catch(e){ console.log('reiniciar descanso:', e); }
  };
  function garantirReiniciar(){
    const banner = document.getElementById('rest-timer-banner'); if(!banner) return;
    if(banner.querySelector('.mt354-reiniciar')) return;
    const linha = banner.querySelector('.rt2-linha') || banner.querySelector('.rt-botoes');
    if(!linha) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mt354-reiniciar';
    b.textContent = 'Reiniciar';
    b.setAttribute('aria-label', 'Reiniciar o descanso do tempo programado');
    b.onclick = function(){ window.restReiniciar(b); };
    linha.appendChild(b);
  }

  // ---------- Treinos: sem card genérico; ação compacta + porquê do dia ----------
  function semanaDados(){
    try{
      const lift = state && state.modules && state.modules.lift;
      const dias = (lift && lift.setup && +lift.setup.days) || 0;
      const hist = (lift && lift.history) || (state && state.history) || [];
      const agora = new Date(); const dow = (agora.getDay() + 6) % 7;
      const seg = new Date(agora); seg.setHours(0, 0, 0, 0); seg.setDate(seg.getDate() - dow);
      const segAnt = new Date(seg); segAnt.setDate(segAnt.getDate() - 7);
      const naSemana = (h, ini, fim) => { const t = +new Date(h.date || h.dia || h.em || 0); return t >= ini && t < fim; };
      const ehLift = h => !h.tipo || /lift|muscul/i.test(String(h.tipo));
      const feitosSet = new Set(), extras = { n:0 };
      hist.filter(h => ehLift(h) && naSemana(h, +seg, +seg + 7 * 864e5)).forEach(h => {
        if(h.adicional) extras.n++; else feitosSet.add(String(h.date || h.dia || '').slice(0, 10));
      });
      const antSet = new Set(hist.filter(h => ehLift(h) && !h.adicional && naSemana(h, +segAnt, +seg))
        .map(h => String(h.date || h.dia || '').slice(0, 10)));
      const recentes = hist.filter(h => ehLift(h) && naSemana(h, +seg, +seg + 7 * 864e5));
      const rpes = recentes.map(h => +h.rpe || +h.feelRpe || 0).filter(v => v > 0);
      return MT354.semanaMusculacao({
        planejados: dias, feitos: feitosSet.size, extras: extras.n,
        rpeMedio: rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 0,
        exaustos: recentes.filter(h => /exausto/i.test(String(h.feel || ''))).length,
        semanasBaixas: (dias && antSet.size / dias < 0.5) ? 1 : 0,
        deload: !!(lift && lift.setup && lift.setup.deloadAte && +lift.setup.deloadAte > Date.now())
      });
    }catch(e){ return MT354.semanaMusculacao({}); }
  }
  window.mt354Semana = semanaDados;
  function porqueDoDia(){
    try{
      let fase = '', nomeDia = '', principais = [];
      if(typeof cicloAtual === 'function'){ const c = cicloAtual(); fase = (c && (c.nome || c.fase)) || ''; }
      const lift = state && state.modules && state.modules.lift;
      const ws = lift && lift.plan && lift.plan.workouts; const hoje = ws && ws.find(w => w && w.dayIdx === ((new Date().getDay() + 6) % 7));
      if(hoje){ nomeDia = hoje.nome || hoje.title || '';
        principais = (hoje.exercises || hoje.exercicios || []).slice(0, 3)
          .map(e => e && (e.nome || e.name)).filter(Boolean); }
      return MT354.porqueDia({ fase, nomeDia, principais });
    }catch(e){ return MT354.porqueDia({}); }
  }
  function ajustarTreinos(){
    const bar = document.getElementById('mt353-treino-barra');
    if(bar) bar.remove();
    const wrap = document.querySelector('#scr-sessions .wrap'); if(!wrap) return;
    let row = document.getElementById('mt354-ajustar-hoje');
    if(!row){
      row = document.createElement('div');
      row.id = 'mt354-ajustar-hoje'; row.className = 'mt354-ajustar';
      const ref = document.getElementById('cc-treinos') || document.getElementById('sessions-chips');
      if(ref && ref.parentNode === wrap) ref.after(row); else wrap.prepend(row);
    }
    const sem = semanaDados();
    row.innerHTML = `
      <p class="mt354-porque">${esc(porqueDoDia())}</p>
      <div class="mt354-ajustar-bts">
        <span class="mt354-ajustar-rot">Ajustar hoje</span>
        <button type="button" onclick="mt353FluxoCansaco()">Cansaço</button>
        <button type="button" onclick="mt353FluxoTempo()">Pouco tempo</button>
        <button type="button" onclick="mt353FluxoDor()">Dor</button>
        <button type="button" onclick="mt353ResumoSemana()">Resumo da semana</button>
      </div>
      <p class="mt354-semana"><b>Semana:</b> ${esc(sem.texto)}${sem.extrasTexto ? ' ' + esc(sem.extrasTexto) : ''}</p>`;
  }

  // ---------- Personalizar visível no fim de Home e Progresso ----------
  function personalizarVisivel(){
    [['home-personalizar', 'openPersonalizarInicio', '#scr-home .wrap'],
     ['perf-personalizar', 'openPersonalizarProgresso', '#scr-perf .wrap']].forEach(([id, fn, sel]) => {
      const wrap = document.querySelector(sel); if(!wrap) return;
      let el = document.getElementById(id);
      if(!el){ el = document.createElement('div'); el.id = id; }
      el.classList.add('mt354-personalizar');
      el.style.display = '';
      if(!el.querySelector('a,button')){
        el.innerHTML = `<button type="button" class="mt354-personalizar-bt" onclick="${fn}()">Personalizar tela</button>`;
      }
      if(el.parentNode !== wrap || wrap.lastElementChild !== el) wrap.appendChild(el);
    });
  }

  // ---------- sino: badge só quando há algo que pede atenção ----------
  function sinoBadge(){
    const sino = document.getElementById('mt353-sino'); if(!sino) return;
    sino.classList.add('mt354-sino');
    const badge = sino.querySelector('i');
    // A central continua guardando tudo; o número só aparece com proposta/alerta.
    // Sem acesso ao interior da 35.3, usamos o título do aviso principal já calculado:
    // se só há prontidão de rotina/resumo, o badge some.
    try{
      const n = badge && !badge.hidden ? parseInt(badge.textContent, 10) || 0 : 0;
      if(n <= 1 && typeof mtProntidao === 'function'){
        const P = mtProntidao() || {};
        const d = MT354.prontidaoDecisao({ nivel:P.nivel, titulo:P.titulo,
          motivos:P.motivos || [], proposta:false });
        if(!d.badge && badge) badge.hidden = true;
      }
    }catch(e){}
  }

  function limpar354(){
    try{ ajustarTreinos(); }catch(e){}
    try{ personalizarVisivel(); }catch(e){}
    try{ sinoBadge(); }catch(e){}
    try{ garantirReiniciar(); }catch(e){}
    // textos obsoletos visíveis que ainda vendam conversa/personagem
    document.querySelectorAll('#modal-inner .pl-tabela td, #modal-inner .pl-tabela th').forEach(td => {
      if(/Meta Assistente/i.test(td.textContent) && typeof window.openPlanos === 'function'){
        // tabela antiga aberta antes da camada: reabre com a nova
        if(!td.closest('[data-mt354]')){ td.closest('table').dataset.mt354 = '1'; window.openPlanos(); }
      }
    });
  }
  if(typeof mtGancho === 'function'){
    mtGancho('renderSessions', { depois(){ setTimeout(limpar354, 30); } });
    mtGancho('renderHome', { depois(){ setTimeout(limpar354, 30); } });
    mtGancho('renderProfile', { depois(){ setTimeout(limpar354, 30); } });
    mtGancho('renderPerf', { depois(){ setTimeout(limpar354, 30); } });
    mtGancho('goTab', { depois(){ setTimeout(limpar354, 30); } });
    mtGancho('restDesenha', { depois(){ garantirReiniciar(); } });
  }
  setInterval(limpar354, 2500);
  [300,900,1800].forEach(ms => setTimeout(limpar354, ms));
  limpar354();
  Object.assign(window, { MT354, mt354Limpar:limpar354 });
})();

// ---------- cronômetro da SESSÃO (não confundir com descanso) ----------
(function(){
  if(typeof document === 'undefined') return;
  let armadoEm = 0, ultimoBucket = '';
  window.mt354SessaoReiniciar = function(btn){
    try{
      const s = (typeof mtSessao === 'function') ? mtSessao() : null;
      if(!s) return;
      const agora = Date.now();
      if(!armadoEm || agora - armadoEm > 4000){
        armadoEm = agora;
        if(btn){ btn.textContent = 'Confirmar? Só zera o tempo'; btn.classList.add('armado');
          setTimeout(() => { armadoEm = 0; if(btn.isConnected){ btn.textContent = 'Reiniciar tempo'; btn.classList.remove('armado'); } }, 4000); }
        return;
      }
      armadoEm = 0;
      const estavaPausado = !!s.pausadoDesde;
      s.inicio = agora; s.pausas = []; s.pausadoDesde = estavaPausado ? agora : null;
      if(typeof saveData === 'function') saveData();
      ultimoBucket = '';
      if(typeof _tsAtualiza === 'function') _tsAtualiza();
      if(typeof toast === 'function') toast('Tempo da sessão reiniciado. Séries e exercícios registrados continuam.');
      sincronizaNotificacao(true);
    }catch(e){ console.log('reiniciar sessão:', e); }
  };
  function garantirBotao(){
    const trc = document.getElementById('trc'); if(!trc) return;
    const s = (typeof mtSessao === 'function') ? mtSessao() : null;
    if(s && !trc.querySelector('.mt354-sessao-reiniciar')){
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'trc-b mt354-sessao-reiniciar';
      b.textContent = 'Reiniciar tempo';
      b.setAttribute('aria-label', 'Reiniciar o tempo da sessão sem apagar séries registradas');
      b.onclick = function(){ window.mt354SessaoReiniciar(b); };
      trc.appendChild(b);
    }
    // selo coerente: sessão iniciada (mesmo pausada, 0 exercícios) não é "Não iniciado"
    if(s) document.querySelectorAll('#scr-sessions .badge, #scr-sessions [class*="selo"], #scr-sessions [class*="estado"]')
      .forEach(el => { if(/não iniciado/i.test(el.textContent)) el.textContent = s.pausadoDesde ? 'Pausado' : 'Em andamento'; });
    document.querySelectorAll('#scr-sessions *').forEach(el => {
      if(el.children.length === 0 && /^Não iniciado$/i.test(el.textContent.trim()) && s)
        el.textContent = s.pausadoDesde ? 'Pausado' : 'Em andamento';
    });
    // "5 para aliviar" -> linguagem clara
    const pg = document.querySelector('#pg-entrada small');
    if(pg && /para (aliviar|subir|rever)/.test(pg.textContent) && !pg.dataset.mt354){
      pg.dataset.mt354 = '1';
      pg.textContent = pg.textContent
        .replace(/(\d+) para aliviar/g, '$1 exercício(s) para aliviar a carga')
        .replace(/(\d+) para subir/g, '$1 para subir a carga')
        .replace(/(\d+) para rever/g, '$1 para rever a execução');
    }
  }
  async function sincronizaNotificacao(forcar){
    try{
      if(!('Notification' in window) || Notification.permission !== 'granted') return;
      if(!('serviceWorker' in navigator)) return;
      const s = (typeof mtSessao === 'function') ? mtSessao() : null;
      const reg = await navigator.serviceWorker.getRegistration();
      if(!reg || !reg.showNotification) return;
      if(!s){
        const ns = await reg.getNotifications({ tag:'mt-sessao-treino' });
        ns.forEach(n => n.close()); ultimoBucket = ''; return;
      }
      // descanso manda: não competir com a notificação do cronômetro de descanso
      if(typeof restTimerInt !== 'undefined' && restTimerInt) return;
      const tempos = (typeof mtSessaoTempos === 'function') ? mtSessaoTempos(s) : { efetivo:0 };
      const min = Math.floor(tempos.efetivo / 60000);
      const bucket = (s.pausadoDesde ? 'p' : 'r') + Math.floor(min / 5);
      if(!forcar && bucket === ultimoBucket) return;
      ultimoBucket = bucket;
      const desde = new Date(s.inicio);
      const hh = String(desde.getHours()).padStart(2, '0') + ':' + String(desde.getMinutes()).padStart(2, '0');
      await reg.showNotification(s.pausadoDesde ? 'Treino pausado' : 'Treino em andamento', {
        body: 'Desde ' + hh + ' · cerca de ' + min + ' min de treino' +
          (s.pausadoDesde ? ' (pausado)' : '') + '. Toque para voltar ao MetaTreino.',
        tag: 'mt-sessao-treino', renotify: false, silent: true,
        timestamp: s.inicio, showWhen: true,
        data: { url:'./', tipo:'sessao-treino' }
      });
    }catch(e){}
  }
  window.mt354SessaoNotificacao = sincronizaNotificacao;
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'hidden') sincronizaNotificacao(true);
  });
  setInterval(() => { garantirBotao(); sincronizaNotificacao(false); }, 30000);
  if(typeof mtGancho === 'function'){
    mtGancho('renderSessions', { depois(){ setTimeout(garantirBotao, 60); } });
    mtGancho('mtSessaoComecar', { depois(){ setTimeout(() => { garantirBotao(); sincronizaNotificacao(true); }, 60); } });
    mtGancho('mtSessaoPausar', { depois(){ setTimeout(() => sincronizaNotificacao(true), 60); } });
    mtGancho('mtSessaoContinuar', { depois(){ setTimeout(() => sincronizaNotificacao(true), 60); } });
  }
  garantirBotao();
})();

// ---------- vídeo dentro do registro de séries (sem sair da execução) ----------
(function(){
  if(typeof document === 'undefined') return;
  function garantirBotaoVideo(){
    const mi = document.getElementById('modal-inner');
    if(!mi || typeof curLog === 'undefined' || !curLog) return;
    const h3 = mi.querySelector('h3');
    if(!h3 || mi.querySelector('.mt354-video-bt')) return;
    if(!/📝/.test(h3.textContent)) return; // só no registro de séries
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mt354-video-bt';
    b.innerHTML = '▶ Ver execução';
    b.setAttribute('aria-label', 'Ver vídeo de execução sem sair do registro');
    b.onclick = function(){ window.mt354VideoExecucao(); };
    h3.after(b);
  }
  window.mt354VideoExecucao = function(){
    try{
      if(typeof curLog === 'undefined' || !curLog) return;
      const nome = curLog.exName || '', id = curLog.exId || '';
      // preserva o que foi digitado (onchange pode não ter disparado)
      document.querySelectorAll('#modal-inner .set-row input').forEach(inp => {
        try{ inp.dispatchEvent(new Event('change', { bubbles:true })); }catch(e){}
      });
      let v = { id:null, url:null };
      try{ if(typeof _videoDoExercicio === 'function') v = _videoDoExercicio(nome, id); }catch(e){}
      const abrir = (videoId) => {
        fechar();
        const ov = document.createElement('div');
        ov.id = 'mt354-video-sheet'; ov.className = 'mt354-video-sheet';
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Vídeo de execução de ' + nome);
        const sets = (curLog.entry && curLog.entry.sets) || [];
        const feitas = curLog.feitas || [];
        const idxAtual = Math.max(0, sets.findIndex((_, i) => !feitas[i]));
        const atual = sets[idxAtual] || sets[sets.length - 1] || {};
        const resumo = sets.length
          ? 'Série ' + (idxAtual + 1) + ' de ' + sets.length +
            (atual.peso ? ' · ' + atual.peso + ' kg' : '') +
            (atual.reps ? ' · ' + atual.reps + ' reps' : '')
          : 'Nenhuma série registrada ainda';
        const economia = !!(navigator.connection && navigator.connection.saveData);
        ov.innerHTML = `<div class="mt354-video-caixa">
          <div class="mt354-video-topo"><b>${nome.replace(/</g, '&lt;')}</b>
          <button type="button" class="mt354-video-x" aria-label="Fechar vídeo e voltar às séries">✕ Voltar às séries</button></div>
          ${videoId
            ? `<div class="mt354-video-palco">
                 <button type="button" class="mt354-video-play" aria-label="Reproduzir vídeo de execução">
                   <img src="https://i.ytimg.com/vi/${videoId}/hqdefault.jpg" alt="" loading="lazy">
                   <span class="mt354-video-play-ico">▶</span>
                   <span class="mt354-video-play-txt">Toque para assistir${economia ? ' · economia de dados ativa' : ''}</span>
                 </button>
               </div>`
            : `<p class="mt354-video-sem">Ainda não há vídeo cadastrado para este exercício. As orientações de execução ficam na ficha do exercício.</p>`}
          <div class="mt354-video-serie"><span>${resumo}</span>
            <button type="button" class="mt354-video-marcar">Voltar para marcar</button></div>
        </div>`;
        ov.addEventListener('click', e => { if(e.target === ov) fechar(); });
        ov.querySelector('.mt354-video-x').onclick = fechar;
        ov.querySelector('.mt354-video-marcar').onclick = fechar;
        const play = ov.querySelector('.mt354-video-play');
        if(play) play.onclick = () => {
          // player só nasce após toque explícito: nada de autoplay nem pré-carga
          const palco = ov.querySelector('.mt354-video-palco');
          palco.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1&autoplay=1" title="Vídeo de execução" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
        };
        document.body.appendChild(ov);
      };
      const fechar = () => { const ov = document.getElementById('mt354-video-sheet'); if(ov) ov.remove(); };
      window.mt354VideoFechar = fechar;
      if(v.id){ abrir(v.id); return; }
      // sem vídeo: tenta o automático existente (admin sempre vence; nunca redireciona sozinho)
      if(typeof window.mt34BuscarVideoAuto === 'function'){
        abrir(null);
        window.mt34BuscarVideoAuto(nome, id).then(reg => {
          if(reg && reg.videoId && document.getElementById('mt354-video-sheet')) abrir(reg.videoId);
        }).catch(() => {});
      } else abrir(null);
    }catch(e){ console.log('vídeo na execução:', e); }
  };
  if(typeof mtGancho === 'function'){
    mtGancho('renderSetLogModal', { depois(){ setTimeout(garantirBotaoVideo, 0); } });
    mtGancho('openSetLog', { depois(){ setTimeout(garantirBotaoVideo, 30); } });
  }
  setInterval(garantirBotaoVideo, 1500);
})();
