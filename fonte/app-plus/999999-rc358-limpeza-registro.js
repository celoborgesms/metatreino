// =====================================================================
// RC 35.8 — correção de rumo: menos card permanente, uma ação principal
// por tela, nada sobreposto e função útil fácil de achar.
// Camada nova sobre a 35.7. Não apaga função, dado, plano, Premium,
// cupom, comunidade nem histórico. Sem leitura/escrita nova no Firestore.
// =====================================================================
const MT358 = (function(){
  const num = v => { const n = +v; return isFinite(n) ? n : 0; };
  function classificarSemana(o){
    o = o || {};
    const workouts = o.workouts || [];
    const feitosIds = new Set((o.feitosIds || []).map(String));
    const jan = o.janela || {};
    const agora = o.agora == null ? Date.now() : +o.agora;
    const passada = jan.fim != null && agora >= +jan.fim;
    const futura = jan.ini != null && agora < +jan.ini;
    const hojeIdx = Math.min(7, Math.max(1, Math.floor(num(o.hojeIdx) || 1)));
    const feitos = [], faltaram = [], aindaPorVir = [], hoje = [];
    workouts.forEach(w => {
      if(!w) return;
      const nome = w.name || w.nome || w.k || 'Treino';
      if(feitosIds.has(String(w.k))){ feitos.push(nome); return; }
      const dia = Math.min(7, Math.max(1, Math.floor(num(w.dayIdx) || 7)));
      if(passada || (!futura && dia < hojeIdx)) faltaram.push(nome);
      else if(futura || dia > hojeIdx) aindaPorVir.push(nome);
      else hoje.push(nome);
    });
    const devidos = passada ? workouts.length
      : futura ? 0
      : workouts.filter(w => Math.floor(num(w && w.dayIdx) || 7) <= hojeIdx).length;
    const feitosDevidos = passada ? feitos.length
      : workouts.filter(w => feitosIds.has(String(w && w.k)) &&
          Math.floor(num(w && w.dayIdx) || 7) <= hojeIdx).length;
    return { feitos, faltaram, aindaPorVir, hoje, devidos,
      cumprimento: devidos ? Math.min(1, feitosDevidos / devidos) : null,
      semanaPassada: passada, semanaFutura: futura };
  }
  function progressoMeta(valor, alvo){
    const v = Math.max(0, num(valor)), a = Math.max(0, num(alvo));
    const exibido = a ? Math.min(v, a) : v;
    const excedente = a ? Math.max(0, v - a) : 0;
    const cumprida = !!a && v >= a;
    return { valor:v, alvo:a, exibido, excedente, cumprida,
      pct: a ? Math.min(1, v / a) : 0,
      texto: a ? `${exibido}/${a}` + (cumprida
        ? ' · meta cumprida' + (excedente ? ` (+${excedente} além da meta)` : '')
        : '') : String(v) };
  }
  function formatoVideo(verticalDaUrl, salvo){
    if(salvo === 'v' || salvo === 'h') return salvo;
    return verticalDaUrl ? 'v' : 'h';
  }
  function alternarFormato(atual){ return atual === 'v' ? 'h' : 'v'; }
  function decisaoVoltar(o){
    o = o || {};
    if(o.sheetAberta) return 'fechar-sheet';
    if(o.modalAberto) return 'fechar-modal';
    if(o.abaDestino && o.abaAtual && o.abaDestino === o.abaAtual) return 'mesma-aba';
    return 'navegar';
  }
  function ondeFicaFuncao(nome){
    const mapa = {
      'ajustar-hoje':'menu-compacto',
      'programacao-semanal':'resumo-semana',
      'progressao-cargas':'resumo-semana',
      'fechamento-semana':'resumo-semana',
      'premium':'perfil-meu-plano-e-fechamento-com-decisao',
      'carga-semana':'menu-ajustar-hoje',
      'cansaco':'menu-ajustar-hoje',
      'pouco-tempo':'menu-ajustar-hoje',
      'dor':'menu-ajustar-hoje'
    };
    return mapa[nome] || 'contexto';
  }
  function acoesProntidao(){ return ['ajustar-hoje', 'entendi']; }
  function resumoSerie(sets, feitas){
    const lista = sets || [], ok = feitas || [];
    if(!lista.length) return { indice:0, total:0, texto:'Nenhuma série registrada ainda' };
    let i = lista.findIndex((_, k) => !ok[k]);
    if(i < 0) i = lista.length - 1;
    const s = lista[i] || {};
    return { indice:i, total:lista.length,
      texto:'Série ' + (i + 1) + ' de ' + lista.length +
        (num(s.peso) ? ' · ' + String(s.peso).replace('.', ',') + ' kg' : '') +
        (num(s.reps) ? ' · ' + s.reps + ' reps' : '') };
  }
  return { classificarSemana, progressoMeta, formatoVideo, alternarFormato,
    decisaoVoltar, ondeFicaFuncao, acoesProntidao, resumoSerie };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT358;

(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;'));
  const js = s => String(s == null ? '' : s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")
    .replace(/</g,'\\x3c').replace(/>/g,'\\x3e').replace(/&/g,'\\x26');
  const $id = id => document.getElementById(id);
  let sheet = null, sheetToken = 0, focoAnterior = null, fechandoPorVoltar = false;
  let toastFila = [], toastInlineTimer = null;
  let navegando = false, abaPendente = null, adiandoTela = false, telaPendente = null;
  let ultimaNavegacao = { aba:'', em:0 };

  function modalAberto(){
    const mb = $id('modal-back');
    return !!(mb && mb.classList.contains('on'));
  }
  function folha(titulo, html, kicker){
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb) return;
    mi.classList.remove('modal-ex','modal-video','short');
    mb.classList.remove('ex-open','video-open');
    mi.innerHTML = `<div class="mt358-folha">
      <div class="mt358-kicker">${esc(kicker || 'MetaTreino')}</div>
      <h3>${esc(titulo)}</h3><div class="mt358-corpo">${html}</div>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button></div>`;
    mb.classList.add('on');
  }
  function botoesMenu(lista){
    return `<div class="mt358-menu">${lista.map(b =>
      `<button type="button" class="mt358-menu-bt ${b.primario ? 'primario' : ''}" onclick="${b.onclick}">
        <b>${esc(b.rotulo)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</button>`).join('')}</div>`;
  }

  // ---------- Ajustar hoje: menu compacto, sem pilha permanente ----------
  window.mt358AjustarHoje = function(origem){
    const lista = [
      { rotulo:'Ver ajuste de hoje', sub:'O que a prontidão recomenda, com aceite', primario:true,
        onclick:'mt353VerAjuste()' },
      { rotulo:'Estou cansado', sub:'Proposta leve só para hoje', onclick:'mt353FluxoCansaco()' },
      { rotulo:'Pouco tempo', sub:'Versão curta sem cortar o principal', onclick:'mt353FluxoTempo()' },
      { rotulo:'Estou com dor', sub:'Adaptar com segurança ou parar', onclick:'mt353FluxoDor()' }
    ];
    if(typeof window.mt357dPlanoBTela === 'function')
      lista.push({ rotulo:'Plano B de hoje', sub:'Academia fechada, viagem ou imprevisto',
        onclick:'mt357dPlanoBTela()' });
    lista.push(
      { rotulo:'Por que esta leitura?', sub:'Motivos da prontidão, sem ocupar a Home',
        onclick:'mt353Porque()' },
      { rotulo:'Carga da semana', sub:'Análise dos registros da semana',
        onclick:'mt353CargaSemana()' },
      { rotulo:'Resumo da semana', sub:'Fechamento, programação e progressão',
        onclick:'mt353ResumoSemana()' }
    );
    if(origem === 'treinos'){
      lista.push(
        { rotulo:'Biblioteca de exercícios', sub:'Ficha e vídeo de todos os exercícios',
          onclick:"closeModal();goTab('library')" },
        { rotulo:'Meu plano', sub:'Dias, objetivo e ajustes do plano',
          onclick:"closeModal();goTab('plan')" }
      );
    }
    folha('Ajustar hoje', botoesMenu(lista), 'Só quando precisar');
  };

  // ---------- Home: prontidão compacta ----------
  if(typeof window.mtProntidaoHTML === 'function'){
    window.mtProntidaoHTML = function(P){
      P = P || { nivel:'boa', titulo:'Boa — siga o plano', txt:'', motivos:[] };
      const cores = { boa:'#3fb27f', manter:'#e0a63a', leve:'#e07a3a' };
      const cor = cores[P.nivel] || cores.boa;
      const motivos = (P.motivos || []).filter(Boolean);
      let aplicado = '';
      try{
        const a = typeof state !== 'undefined' && state.rc353Hoje;
        const hoje0 = new Date(); hoje0.setHours(0,0,0,0);
        if(a && a.dia === hoje0.getTime())
          aplicado = `<p class="mt358-aplicado"><b>Ajuste de hoje aplicado:</b> ${esc(a.rotulo || a.tipo || '')}</p>`;
      }catch(e){}
      return `<div class="mt358-pront" data-nivel="${esc(P.nivel || 'boa')}">
        <div class="mt358-pront-cab">
          <span class="mt358-pront-ponto" style="background:${cor}" aria-hidden="true"></span>
          <span class="mt358-pront-tit"><small>Prontidão de hoje</small><b>${esc(P.titulo || 'Siga o plano')}</b></span>
        </div>
        ${P.txt ? `<p class="mt358-pront-txt">${esc(P.txt)}</p>` : ''}
        ${motivos.length ? `<p class="mt358-pront-motivo">${esc(motivos[0])}</p>` : ''}
        ${aplicado}
        <div class="mt358-pront-acoes">
          <button type="button" class="btn btn-primary" onclick="mt358AjustarHoje('home')">Ajustar hoje</button>
          <button type="button" class="mt358-entendi" onclick="mt353Entendi()">Entendi</button>
        </div>
      </div>`;
    };
  }
  if(typeof window.mt353Entendi === 'function'){
    const _entendi = window.mt353Entendi;
    window.mt353Entendi = function(){
      const r = _entendi.apply(this, arguments);
      const card = $id('home-pront');
      if(card) card.querySelectorAll('.mt358-pront-acoes,.mt353-chips,.mt353-pront-acoes')
        .forEach(el => el.remove());
      return r;
    };
  }

  // ---------- Fechamento: futuro não é falta ----------
  try{
    if(typeof MT355 !== 'undefined' && MT355 && typeof MT355.fecharModalidade === 'function'){
      const _fechar = MT355.fecharModalidade;
      MT355.fecharModalidade = function(o){
        const r = _fechar.apply(this, arguments);
        if(!r) return r;
        o = o || {};
        const jan = o.janela || (typeof MT355.janelaSemana === 'function'
          ? MT355.janelaSemana(Date.now(), 0) : {});
        const ks = new Set((o.workouts || []).map(w => String(w && w.k)));
        const feitosIds = [];
        (o.history || []).forEach(h => {
          if(!h || !(+h.at >= jan.ini && +h.at < jan.fim)) return;
          const act = String(h.activity || '');
          if(o.tipo === 'run' && act && act !== 'corrida') return;
          if(!h.adicional && ks.has(String(h.id)) && !feitosIds.includes(String(h.id)))
            feitosIds.push(String(h.id));
        });
        const hojeIdx = typeof getDayIdx === 'function' ? getDayIdx()
          : ((new Date().getDay() + 6) % 7) + 1;
        const c = MT358.classificarSemana({ workouts:o.workouts || [], feitosIds,
          hojeIdx, janela:jan, agora:o.agora == null ? Date.now() : o.agora });
        r.faltaram = c.faltaram;
        r.aindaPorVir = c.aindaPorVir;
        r.hojePendente = c.hoje;
        r.devidos = c.devidos;
        r.cumprimentoSemana = r.cumprimento;
        r.cumprimento = c.cumprimento;
        return r;
      };
    }
  }catch(e){ console.log('fechamento 35.8:', e); }

  function programacaoHtml(){
    const linhas = [];
    [['lift','Musculação'], ['run','Corrida']].forEach(([k, rotulo]) => {
      const mod = typeof state !== 'undefined' && state.modules && state.modules[k];
      const ws = mod && mod.plan && mod.plan.workouts;
      if(!ws || !ws.length) return;
      linhas.push(`<p><b>${rotulo}:</b> ${ws.map(w =>
        `${esc(w.dayName || '')} — ${esc(w.name || ('Treino ' + (w.k || '')))}`).join(' · ')}</p>`);
    });
    const info = $id('weekly-info');
    return `<div class="mt358-resumo-sec" id="mt358-programacao">
      <b>Programação semanal</b>
      ${info && info.textContent.trim() ? `<p>${esc(info.textContent.trim())}</p>` : ''}
      ${linhas.join('') || '<p>Sem plano ativo para mostrar.</p>'}
    </div>`;
  }
  function injetarResumo(){
    const mi = $id('modal-inner');
    if(!mi || !/Fechamento da semana/.test(mi.textContent || '')) return;
    if(mi.querySelector('#mt358-resumo-extra')) return;
    let f = null;
    try{ if(typeof window.mt355Fechamento === 'function') f = window.mt355Fechamento(); }catch(e){}
    // corrige a frase antiga quando ainda há treino por vir/hoje
    [['Musculação', f && f.lift], ['Corrida', f && f.run]].forEach(([rotulo, m]) => {
      if(!m || (!(m.aindaPorVir || []).length && !(m.hojePendente || []).length)) return;
      mi.querySelectorAll('.mt355-sem-bloco').forEach(bloco => {
        if(!bloco.textContent.includes(rotulo + ':')) return;
        bloco.innerHTML = bloco.innerHTML.replace('Plano da semana cumprido. ', '');
        if(!bloco.querySelector('.mt358-semana-status')){
          const p = document.createElement('span');
          p.className = 'mt358-semana-status';
          const partes = [];
          if((m.hojePendente || []).length) partes.push('Hoje: ' + m.hojePendente.join(', ') + '.');
          if((m.aindaPorVir || []).length) partes.push('Ainda por vir: ' + m.aindaPorVir.join(', ') + '.');
          if((m.faltaram || []).length) partes.push('Faltas reais: ' + m.faltaram.join(', ') + '.');
          else partes.push('Sem falta real até agora.');
          p.textContent = partes.join(' ');
          bloco.appendChild(p);
        }
      });
    });
    const temDecisao = !!(f && f.decisao && f.decisao.proposta);
    const extra = document.createElement('div');
    extra.id = 'mt358-resumo-extra';
    extra.innerHTML = programacaoHtml() +
      `<div class="mt358-resumo-sec"><b>Progressão das cargas</b>
        <p>Subir, manter ou aliviar exercício por exercício, a partir dos seus registros.</p>
        <button type="button" class="btn btn-ghost" onclick="openProgressaoCargas()">Ver progressão das cargas</button>
      </div>` +
      (temDecisao ? `<div class="mt358-resumo-sec mt358-premium-decision">
        <b>Plano que se ajusta</b>
        <p>Há uma decisão para esta semana. O ajuste combinado, o Plano B e o diagnóstico ficam aqui e em Perfil › Meu plano — sem card permanente em Treinos.</p>
        <button type="button" class="btn btn-primary" onclick="mt357dHub()">Abrir Plano que se ajusta</button>
      </div>` : '');
    const fechar = [...mi.querySelectorAll('button')].find(b => b.textContent.trim() === 'Fechar');
    if(fechar) fechar.before(extra); else mi.appendChild(extra);
  }
  if(typeof window.mt353ResumoSemana === 'function'){
    const _resumo = window.mt353ResumoSemana;
    window.mt353ResumoSemana = function(){
      const r = _resumo.apply(this, arguments);
      try{ injetarResumo(); }catch(e){ console.log('resumo 35.8:', e); }
      return r;
    };
    try{ mt353ResumoSemana = window.mt353ResumoSemana; }catch(e){}
  }

  // ---------- Exercício: dados, ficha escrita e vídeo ----------
  function dadosEx(exId, nome){
    let plano = null, grupo = '';
    try{
      const lift = state && state.modules && state.modules.lift;
      let atual = null;
      try{ if(lift && typeof currentSelectedWorkout === 'function') atual = currentSelectedWorkout(lift); }catch(e){}
      const listas = [];
      if(atual) listas.push(atual);
      if(lift && lift.plan) listas.push(...(lift.plan.workouts || []));
      for(const w of listas){
        const achado = (w.exercises || []).find(e => e && String(e.id) === String(exId));
        if(achado){ plano = achado; grupo = achado.part || ''; break; }
      }
      if(!plano && typeof extrasDeHoje === 'function')
        plano = extrasDeHoje().find(e => e && String(e.id) === String(exId)) || null;
    }catch(e){}
    let banco = null;
    try{
      if(typeof exPorNome === 'function'){
        const a = exPorNome(nome || (plano && plano.name) || '');
        if(a){ banco = a.ex; grupo = grupo || a.grupo; }
      }
    }catch(e){}
    const cali = (typeof CALI_EX !== 'undefined' && CALI_EX[exId]) || null;
    const base = plano || banco || { id:exId, name:nome || exId, sub:'' };
    return { id:exId, nome:nome || base.name || exId, plano, banco, cali, grupo,
      sub:base.sub || (banco && banco.sub) || '',
      part:base.part || grupo || '',
      equip:base.equip || (banco && banco.equip) || [],
      unit:base.unit || (cali && cali.unit === 't' ? 'tempo' : undefined) };
  }
  function fichaDe(d){
    let ficha = { m:d.sub || d.grupo || 'Músculos do exercício',
      ex:['Ajuste o equipamento ao seu corpo antes de começar.',
          'Faça o movimento completo e controlado, sem impulso.',
          'Solte o ar no esforço e mantenha a técnica até o fim.'],
      d:['Comece com uma carga que permita fechar as repetições com boa técnica.'],
      e:'Trocar técnica por carga.' };
    try{
      if(typeof fichaExercicio === 'function')
        ficha = fichaExercicio(d.banco || d.plano || { name:d.nome, sub:d.sub }, d.grupo);
    }catch(e){}
    if(d.cali){
      ficha = { m:d.cali.mus || ficha.m,
        ex:d.cali.exec ? [d.cali.exec] : ficha.ex,
        d:ficha.d, e:d.cali.erro || ficha.e };
    }
    let contexto = null;
    try{
      if(typeof mt34Contexto === 'function') contexto = mt34Contexto(d.nome, d.sub, d.grupo);
    }catch(e){}
    return { ficha, contexto };
  }
  function ultimaTxt(exId, unit){
    try{
      const u = typeof getLastLog === 'function' ? getLastLog(exId) : null;
      if(!u || !(u.sets || []).length) return 'Primeira vez neste exercício';
      return 'Última vez: ' + u.sets.map(s => unit === 'tempo' || (typeof exUsaTempo === 'function' && exUsaTempo(exId))
        ? ((+s.peso > 0 ? String(s.peso).replace('.', ',') + ' kg · ' : '') +
           (typeof fmtTempo === 'function' ? fmtTempo(s.reps) : s.reps + 's'))
        : ((+s.peso > 0 ? String(s.peso).replace('.', ',') + ' kg × ' : '') + s.reps + ' reps')
      ).join(', ');
    }catch(e){ return 'Sem registro anterior'; }
  }
  function alvoTxt(d){
    const plano = d.plano || {};
    let series = plano.sets;
    try{ if(typeof seriesPlanejadas === 'function') series = seriesPlanejadas(d.id) || series; }catch(e){}
    const reps = plano.reps || '';
    let descanso = plano.rest || '';
    try{
      if(typeof descansoDoExercicio === 'function' && typeof fmtTempo === 'function')
        descanso = fmtTempo(descansoDoExercicio(d.id));
    }catch(e){}
    return [series && reps ? `Alvo ${series} × ${reps}` : '',
            descanso ? `Descanso ${descanso}` : ''].filter(Boolean).join(' · ');
  }
  function fichaHtml(d, aberta){
    const { ficha, contexto } = fichaDe(d);
    const enfase = contexto && contexto.enf ? contexto.enf : d.sub;
    const movimento = contexto && contexto.mov ? contexto.mov : '';
    return `<details class="mt358-tecnica" ${aberta ? 'open' : ''}>
      <summary>☰ Como fazer</summary>
      <div class="mt358-tecnica-corpo">
        <div class="ex-sec"><h4>Músculos e ênfase</h4>
          <p>${esc(ficha.m)}${enfase ? ` · ênfase: ${esc(enfase)}` : ''}${movimento ? `<br>Movimento: ${esc(movimento)}` : ''}</p></div>
        <div class="ex-sec"><h4>Como executar</h4>
          <ol>${(ficha.ex || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
        ${(ficha.d || []).length ? `<div class="ex-sec"><h4>Dicas técnicas</h4>
          <ul>${ficha.d.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        ${ficha.e ? `<div class="ex-sec"><h4>Erro comum</h4><p>${esc(ficha.e)}</p></div>` : ''}
      </div>
    </details>`;
  }
  function formatosSalvos(){
    try{ return JSON.parse(localStorage.getItem('mt358_video_formato') || '{}') || {}; }
    catch(e){ return {}; }
  }
  function salvarFormato(videoId, formato){
    try{
      const m = formatosSalvos(); m[videoId] = formato;
      const chaves = Object.keys(m);
      while(chaves.length > 80) delete m[chaves.shift()];
      localStorage.setItem('mt358_video_formato', JSON.stringify(m));
    }catch(e){}
  }
  function palcoHtml(videoId, formato, nome){
    if(!videoId)
      return `<div class="mt358-sem-video"><b>Ainda não há vídeo para este exercício.</b>
        <span>A técnica escrita abaixo é o guia de hoje. Quando houver vídeo cadastrado ou automático, ele abre aqui dentro do app.</span></div>`;
    const economia = !!(navigator.connection && navigator.connection.saveData);
    return `<div class="mt358-palco ${formato}" data-video-id="${esc(videoId)}">
      <button type="button" class="mt358-play" aria-label="Reproduzir vídeo de execução de ${esc(nome)}">
        <img src="https://i.ytimg.com/vi/${esc(videoId)}/hqdefault.jpg" alt="" loading="lazy">
        <span class="mt358-play-ico" aria-hidden="true">▶</span>
        <span class="mt358-play-txt">Toque para assistir${economia ? ' · economia de dados ativa' : ''}</span>
      </button>
    </div>
    <div class="mt358-video-acoes">
      <button type="button" class="mt358-video-bt" data-acao="formato">Ajustar formato</button>
      <button type="button" class="mt358-video-bt" data-acao="cheia">Tela cheia</button>
    </div>`;
  }
  function ligarPalco(raiz, videoId, formato){
    if(!raiz || !videoId) return;
    const palco = raiz.querySelector('.mt358-palco');
    const play = raiz.querySelector('.mt358-play');
    if(play) play.onclick = () => {
      palco.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&playsinline=1&autoplay=1"
        title="Vídeo de execução" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    };
    raiz.querySelectorAll('[data-acao]').forEach(b => {
      b.onclick = () => {
        if(b.dataset.acao === 'formato'){
          formato = MT358.alternarFormato(formato);
          palco.classList.remove('h','v'); palco.classList.add(formato);
          salvarFormato(videoId, formato);
          b.textContent = formato === 'v' ? 'Formato vertical · tocar para horizontal'
                                           : 'Formato horizontal · tocar para vertical';
        } else if(palco.requestFullscreen){
          try{ const r = palco.requestFullscreen(); if(r && r.catch) r.catch(() => {}); }catch(e){}
        }
      };
    });
  }
  function fecharSheet(voltarHistorico){
    if(!sheet) return false;
    const el = sheet; sheet = null; sheetToken++;
    el.remove();
    document.documentElement.classList.remove('mt358-sheet-aberta');
    if(focoAnterior && focoAnterior.isConnected){
      try{ focoAnterior.focus({ preventScroll:true }); }catch(e){}
    }
    focoAnterior = null;
    if(voltarHistorico !== false && history.state && history.state.mt358Sheet){
      fechandoPorVoltar = true;
      try{ history.back(); }catch(e){ fechandoPorVoltar = false; }
    }
    if(toastFila.length && !modalAberto()){
      const msgs = toastFila.splice(0);
      setTimeout(() => msgs.forEach(m => { try{ toastOriginal(m); }catch(e){} }), 180);
    }
    return true;
  }
  window.mt358FecharExecucao = function(){ return fecharSheet(true); };
  window.mt358Execucao = function(exId, nome, origem, foco){
    try{
      document.querySelectorAll('#modal-inner .set-row input').forEach(inp => {
        try{ inp.dispatchEvent(new Event('change', { bubbles:true })); }catch(e){}
      });
      if(sheet) fecharSheet(false);
      focoAnterior = document.activeElement;
      const d = dadosEx(exId, nome);
      const token = ++sheetToken;
      let v = { id:null, url:null, vertical:false, k:exId };
      try{ if(typeof _videoDoExercicio === 'function') v = _videoDoExercicio(d.nome, exId); }catch(e){}
      const formato = MT358.formatoVideo(!!v.vertical, v.id ? formatosSalvos()[v.id] : null);
      const serie = origem === 'registro' && typeof curLog !== 'undefined' && curLog &&
        String(curLog.exId) === String(exId)
        ? MT358.resumoSerie(curLog.entry && curLog.entry.sets, curLog.feitas) : null;
      const ov = document.createElement('div');
      ov.id = 'mt358-sheet'; ov.className = 'mt358-sheet';
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-label', 'Execução e técnica de ' + d.nome);
      ov.innerHTML = `<div class="mt358-caixa">
        <div class="mt358-topo"><div><small>Execução</small><b>${esc(d.nome)}</b></div>
          <button type="button" class="mt358-x" aria-label="Fechar e voltar">✕ Voltar</button></div>
        <div class="mt358-chips">
          ${alvoTxt(d) ? `<span>${esc(alvoTxt(d))}</span>` : ''}
          <span>${esc(ultimaTxt(exId, d.unit))}</span>
          ${d.sub ? `<span>${esc(d.sub)}</span>` : ''}
        </div>
        <div class="mt358-palco-slot">${palcoHtml(v.id, formato, d.nome)}</div>
        ${serie ? `<div class="mt358-serie"><span>${esc(serie.texto)}</span>
          <button type="button" class="mt358-marcar">Voltar para marcar</button></div>` : ''}
        <div class="mt358-ficha-slot">${fichaHtml(d, true)}</div>
        ${v.id && typeof creditosHtml === 'function' ? creditosHtml(v.k || exId, 'ficha') : ''}
      </div>`;
      ov.addEventListener('click', e => { if(e.target === ov) fecharSheet(true); });
      ov.querySelector('.mt358-x').onclick = () => fecharSheet(true);
      const marcar = ov.querySelector('.mt358-marcar');
      if(marcar) marcar.onclick = () => fecharSheet(true);
      document.body.appendChild(ov);
      sheet = ov;
      document.documentElement.classList.add('mt358-sheet-aberta');
      try{ history.pushState({ mt358Sheet:1 }, ''); }catch(e){}
      ligarPalco(ov, v.id, formato);
      try{ ov.querySelector('.mt358-x').focus({ preventScroll:true }); }catch(e){}
      if(foco === 'texto'){
        requestAnimationFrame(() => {
          const alvo = ov.querySelector('.mt358-tecnica');
          if(alvo) alvo.scrollIntoView({ block:'start', behavior:'auto' });
        });
      }
      if(!v.id && typeof window.mt34BuscarVideoAuto === 'function'){
        window.mt34BuscarVideoAuto(d.nome, exId).then(reg => {
          if(!reg || !reg.videoId || token !== sheetToken || !sheet) return;
          const slot = sheet.querySelector('.mt358-palco-slot');
          if(!slot) return;
          const f2 = MT358.formatoVideo(false, formatosSalvos()[reg.videoId]);
          slot.innerHTML = palcoHtml(reg.videoId, f2, d.nome);
          ligarPalco(sheet, reg.videoId, f2);
        }).catch(() => {});
      }
      return true;
    }catch(e){
      console.log('execução 35.8:', e);
      if(origem === 'registro' && typeof window.mt354VideoExecucaoOriginal === 'function')
        return window.mt354VideoExecucaoOriginal();
      return false;
    }
  };
  if(typeof window.mt354VideoExecucao === 'function'){
    window.mt354VideoExecucaoOriginal = window.mt354VideoExecucao;
    window.mt354VideoExecucao = function(){
      if(typeof curLog !== 'undefined' && curLog)
        return window.mt358Execucao(curLog.exId, curLog.exName, 'registro', 'video');
      return window.mt354VideoExecucaoOriginal.apply(this, arguments);
    };
  }
  window.addEventListener('popstate', e => {
    if(sheet){
      e.stopImmediatePropagation(); e.preventDefault();
      fecharSheet(false);
      return;
    }
    if(fechandoPorVoltar){
      fechandoPorVoltar = false;
      e.stopImmediatePropagation(); e.preventDefault();
    }
  }, true);
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && sheet) fecharSheet(true);
  });
  // O ouvinte antigo do Voltar chama closeModal() antes do nosso popstate.
  // Com a sheet aberta, esse primeiro fechamento é só da sheet (topo da pilha);
  // o modal/registro embaixo continua aberto com os valores.
  if(typeof window.closeModal === 'function'){
    const _closeModal358 = window.closeModal;
    window.closeModal = function(){
      if(sheet){
        const aindaNaEntradaDaSheet = !!(history.state && history.state.mt358Sheet);
        fecharSheet(false);
        if(aindaNaEntradaDaSheet){
          fechandoPorVoltar = true;
          try{ history.back(); }catch(e){ fechandoPorVoltar = false; }
        }
        return;
      }
      return _closeModal358.apply(this, arguments);
    };
    try{ closeModal = window.closeModal; }catch(e){}
  }

  // Cartão: Registrar principal; vídeo e texto coexistem, sem duplicar.
  if(typeof window.renderExerciseCard === 'function'){
    const _rex = window.renderExerciseCard;
    window.renderExerciseCard = function(ex){
      let html = _rex.apply(this, arguments);
      if(!html || !ex) return html;
      html = String(html).replace('class="ex"', 'class="ex mt358-ex"');
      html = html.replace(/📝\s*Registrar/g, 'Registrar')
                 .replace(/✏️\s*Editar séries/g, 'Editar séries');
      const botoes = `<button type="button" class="btn btn-ghost ex-sec mt358-sec"
          onclick="mt358Execucao('${js(ex.id)}','${js(ex.name)}','cartao','video')">▶ Ver execução</button>
        <button type="button" class="btn btn-ghost ex-sec mt358-sec"
          onclick="mt358Execucao('${js(ex.id)}','${js(ex.name)}','cartao','texto')">☰ Como fazer</button>`;
      if(/playExercise\(/.test(html))
        html = html.replace(/<button[^>]*onclick="playExercise\([^"]*"[^>]*>[\s\S]*?<\/button>/, botoes);
      else if(!html.includes('mt358-sec'))
        html = html.replace(/(<div class="row"[^>]*>)/, '$1' + botoes);
      return html;
    };
    try{ renderExerciseCard = window.renderExerciseCard; }catch(e){}
  }
  function arrumarExercicios(){
    document.querySelectorAll('#scr-sessions .ex').forEach(card => {
      card.classList.add('mt358-ex');
      const linha = card.querySelector('.row, .ex-acoes');
      if(!linha) return;
      linha.classList.add('ex-acoes','mt358-acoes');
      linha.querySelectorAll('button').forEach(b => {
        const t = b.textContent.trim();
        if(/^(🔄\s*)?Trocar$/.test(t)) b.textContent = 'Trocar';
        if(/^(⏭\s*)?Pular$/.test(t)) b.textContent = 'Pular';
        if(/^(📈\s*)?Evolução$/.test(t)) b.textContent = 'Evolução';
        if(/^(🗑️\s*)?Remover$/.test(t)) b.textContent = 'Remover';
        const principal = b.classList.contains('btn-primary') ||
          /^(Registrar|Editar séries|Voltar à sugestão)$/.test(b.textContent.trim());
        b.classList.toggle('ex-sec', !principal);
        b.classList.toggle('mt358-principal', principal);
      });
    });
  }

  // Folha de registro: alvo, última vez, vídeo, técnica e campos legíveis.
  function arrumarRegistro(){
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb || !mb.classList.contains('on')) return;
    if(typeof curLog === 'undefined' || !curLog) return;
    const h3 = mi.querySelector('h3');
    if(!h3 || !mi.querySelector('.set-row')) return;
    mi.classList.add('mt358-registro');
    h3.textContent = curLog.exName || h3.textContent.replace(/^📝\s*/, '');
    if(mi.querySelector('#mt358-registro-info')) return;
    const d = dadosEx(curLog.exId, curLog.exName);
    const info = document.createElement('div');
    info.id = 'mt358-registro-info';
    info.innerHTML = `<div class="mt358-chips">
        ${alvoTxt(d) ? `<span>${esc(alvoTxt(d))}</span>` : ''}
        <span>${esc(ultimaTxt(curLog.exId, d.unit))}</span>
        ${d.sub ? `<span>${esc(d.sub)}</span>` : ''}
      </div>
      <div class="mt358-registro-acoes">
        <button type="button" class="mt354-video-bt mt356-video-bt mt358-video-registro"
          onclick="mt358Execucao('${js(curLog.exId)}','${js(curLog.exName)}','registro','video')">▶ Ver execução</button>
        <button type="button" class="mt358-como-registro"
          onclick="mt358Execucao('${js(curLog.exId)}','${js(curLog.exName)}','registro','texto')">☰ Como fazer</button>
      </div>
      ${fichaHtml(d, false)}`;
    h3.after(info);
    mi.querySelectorAll('.mt354-video-bt:not(.mt358-video-registro)').forEach(b => b.remove());
    const salvar = [...mi.querySelectorAll('button')]
      .find(b => /closeSetLog\(true\)/.test(b.getAttribute('onclick') || ''));
    if(salvar && salvar.parentElement) salvar.parentElement.classList.add('mt358-salvar-linha');
  }
  if(typeof mtGancho === 'function'){
    mtGancho('renderSetLogModal', { depois(){ try{ arrumarRegistro(); }catch(e){} } });
    mtGancho('openSetLog', { depois(){ setTimeout(arrumarRegistro, 0); } });
  }

  // ---------- Toast: nunca sobre modal/sheet ----------
  const toastOriginal = typeof window.toast === 'function' ? window.toast : function(){};
  if(typeof window.toast === 'function'){
    window.toast = function(msg, ms){
      if(sheet){
        toastFila.push(String(msg || ''));
        if(toastFila.length > 3) toastFila.shift();
        return;
      }
      if(modalAberto()){
        const mi = $id('modal-inner');
        if(mi){
          let aviso = mi.querySelector(':scope > .mt358-toast-inline');
          if(!aviso){
            aviso = document.createElement('div');
            aviso.className = 'mt358-toast-inline';
            aviso.setAttribute('role', 'status');
            mi.prepend(aviso);
          }
          aviso.textContent = String(msg || '');
          clearTimeout(toastInlineTimer);
          toastInlineTimer = setTimeout(() => { if(aviso.isConnected) aviso.remove(); },
            Math.max(2600, Math.min(6000, ms || 3600)));
          return;
        }
      }
      return toastOriginal.apply(this, arguments);
    };
    try{ toast = window.toast; }catch(e){}
  }

  // ---------- Desafio mensal: 7/6 vira meta cumprida, sem parecer erro ----------
  function arrumarDesafios(raiz){
    const escopos = raiz ? [raiz] : [document];
    escopos.forEach(escopo => {
      if(!escopo || !escopo.querySelectorAll) return;
      escopo.querySelectorAll('#scr-challenges, #card-monthly, #modal-inner').forEach(area => {
        const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
        const textos = [];
        while(walker.nextNode()) textos.push(walker.currentNode);
        textos.forEach(no => {
          const antes = no.nodeValue || '';
          const depois = antes.replace(/\b(\d+)\s*\/\s*(\d+)(\s+(?:dias|metas|níveis)\b)/g, (m, a, b, suf) => {
            const p = MT358.progressoMeta(+a, +b);
            return p.excedente ? p.texto + suf : m;
          }).replace(/\b(\d+) de (\d+) dias ativos\b/g, (m, a, b) => {
            const p = MT358.progressoMeta(+a, +b);
            return p.excedente ? `${p.exibido} de ${p.alvo} dias ativos · meta cumprida (+${p.excedente} além da meta)` : m;
          });
          if(depois !== antes) no.nodeValue = depois;
        });
      });
    });
  }
  if(typeof window.progressoEvento === 'function'){
    const _progEvento = window.progressoEvento;
    window.progressoEvento = function(){
      const p = _progEvento.apply(this, arguments);
      if(p && p.alvo){
        const m = MT358.progressoMeta(p.dias, p.alvo);
        p.diasReais = m.valor; p.excedente = m.excedente; p.metaCumprida = m.cumprida;
        p.dias = m.exibido; p.pct = m.pct;
      }
      return p;
    };
    try{ progressoEvento = window.progressoEvento; }catch(e){}
  }

  // ---------- Limpeza das telas principais ----------
  function garantirAcoesTreinos(){
    const wrap = document.querySelector('#scr-sessions .wrap');
    if(!wrap || $id('mt358-treinos-acoes')) return;
    const acoes = document.createElement('div');
    acoes.id = 'mt358-treinos-acoes';
    acoes.innerHTML = `<button type="button" onclick="mt358AjustarHoje('treinos')">Ajustar hoje</button>
      <button type="button" onclick="mt353ResumoSemana()">Resumo da semana</button>`;
    const chips = $id('sessions-chips');
    if(chips && chips.parentNode === wrap) chips.after(acoes);
    else wrap.prepend(acoes);
  }
  function limpar358(){
    try{
      document.querySelectorAll('#mt354-ajustar-hoje, #pg-entrada,' +
        '#scr-sessions .mt357d-card, #scr-perf .mt357d-card').forEach(el => {
        if(!el.classList.contains('mt358-oculto')){
          el.classList.add('mt358-oculto');
          el.setAttribute('aria-hidden', 'true');
        }
      });
      const semanal = $id('weekly-info');
      const cardSemanal = semanal && semanal.closest('.card');
      if(cardSemanal && !cardSemanal.classList.contains('mt358-oculto')){
        cardSemanal.classList.add('mt358-oculto');
        cardSemanal.setAttribute('aria-hidden', 'true');
      }
      garantirAcoesTreinos();
      arrumarExercicios();
      arrumarRegistro();
      arrumarDesafios(document);
    }catch(e){ console.log('limpeza 35.8:', e); }
  }
  window.mt358Limpar = limpar358;

  // ---------- Navegação: renderiza antes de mostrar, uma vez por toque ----------
  if(typeof window.showScreen === 'function'){
    const _show = window.showScreen;
    window.showScreen = function(id){
      if(adiandoTela){ telaPendente = id; return; }
      return _show.apply(this, arguments);
    };
    try{ showScreen = window.showScreen; }catch(e){}
    window.mt358MostrarTela = function(id){ return _show.call(window, id); };
  }
  if(typeof window.goTab === 'function'){
    const _go = window.goTab;
    window.goTab = function(tab){
      const atual = typeof state !== 'undefined' && state.ui && state.ui.tab;
      const decisao = MT358.decisaoVoltar({ sheetAberta:!!sheet,
        modalAberto:modalAberto(), abaAtual:atual, abaDestino:tab });
      if(decisao === 'fechar-sheet') fecharSheet(true);
      else if(decisao === 'fechar-modal' && typeof closeModal === 'function'){
        try{ closeModal(); }catch(e){}
      }
      if(navegando){
        if(tab !== atual) abaPendente = tab;
        return;
      }
      const agora = Date.now();
      if(tab === atual && ultimaNavegacao.aba === tab && agora - ultimaNavegacao.em < 160)
        return;
      const y = window.scrollY;
      navegando = true; adiandoTela = true; telaPendente = null;
      let resultado;
      try{
        resultado = _go.apply(this, arguments);
      } finally {
        adiandoTela = false;
        if(telaPendente && typeof window.mt358MostrarTela === 'function')
          window.mt358MostrarTela(telaPendente);
        telaPendente = null;
        navegando = false;
      }
      ultimaNavegacao = { aba:tab, em:Date.now() };
      limpar358();
      if(tab === atual && Math.abs(window.scrollY - y) > 1)
        window.scrollTo({ top:y, behavior:'instant' });
      if(abaPendente){
        const proxima = abaPendente; abaPendente = null;
        if(proxima !== tab) window.goTab(proxima);
      }
      return resultado;
    };
    try{ goTab = window.goTab; }catch(e){}
  }
  // Perfil/configurações: mesma vista/seção não redesenha nem pisca.
  if(typeof window.pfVista === 'function'){
    const _pfVista = window.pfVista;
    let vistaAtual = null;
    window.pfVista = function(v){
      const scr = $id('scr-profile');
      const atual = scr && scr.dataset ? scr.dataset.vista : vistaAtual;
      if(v === atual && typeof state !== 'undefined' && state.ui && state.ui.tab === 'profile')
        return;
      vistaAtual = v;
      const r = _pfVista.apply(this, arguments);
      limpar358();
      return r;
    };
    try{ pfVista = window.pfVista; }catch(e){}
  }
  if(typeof window.cfgIr === 'function'){
    const _cfgIr = window.cfgIr;
    window.cfgIr = function(k){
      const cv = $id('cfg-vista');
      if(cv && cv.dataset.sec === k && !cv.hidden) return;
      const r = _cfgIr.apply(this, arguments);
      limpar358();
      return r;
    };
    try{ cfgIr = window.cfgIr; }catch(e){}
  }

  if(typeof mtGancho === 'function'){
    ['renderHome','renderSessions','renderPerf','renderProfile','renderChallenges',
     'selectSession','openMonthly','renderMonthlyCard'].forEach(nome => {
      try{ mtGancho(nome, { depois(){ limpar358(); } }); }catch(e){}
    });
    try{ mtGancho('closeModal', { depois(){
      if(toastFila.length && !sheet){
        const msgs = toastFila.splice(0);
        setTimeout(() => msgs.forEach(m => { try{ toastOriginal(m); }catch(e){} }), 180);
      }
      limpar358();
    } }); }catch(e){}
  }
  // Modal trocando de conteúdo: arruma sem intervalo e sem reabrir nada.
  try{
    const mi = $id('modal-inner');
    if(mi && typeof MutationObserver !== 'undefined'){
      let agendado = false;
      new MutationObserver(() => {
        if(agendado) return; agendado = true;
        queueMicrotask(() => {
          agendado = false;
          try{ arrumarRegistro(); arrumarDesafios(document); }catch(e){}
        });
      }).observe(mi, { childList:true });
    }
  }catch(e){}
  limpar358();
  window.MT358 = MT358;
})();
