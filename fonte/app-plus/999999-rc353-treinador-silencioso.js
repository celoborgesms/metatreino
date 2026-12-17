// ============================================================================================
// RC 35.3 — treinador silencioso: sem chat, sem escrita para o assistente, sem personagem.
// A inteligência local continua em avisos neutros e botões guiados. Dados antigos de
// conversa/persona não são apagados; apenas deixam de ser exibidos/usados.
// Comunidade: contador denormalizado de comentários, best-effort até a regra nova entrar.
// ============================================================================================

function mt353Dia0(t){
  const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime();
}
function mt353AvisoId(tipo, contexto, agora){
  return String(tipo || 'aviso') + '-' + mt353Dia0(agora) + '-' + String(contexto || '');
}
function mt353SelecionarAvisos(lista, dispensados, agora){
  const dia = mt353Dia0(agora);
  const disp = dispensados || {};
  return (lista || []).filter(a => a && a.id && !(disp[a.id] >= dia))
    .slice().sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0));
}
function mt353PropostaCansaco(nivel, exercicios){
  const exs = exercicios || [];
  if(nivel === 'leve') return { tipo:'cansaco-leve', seriesMenos:0, omitir:[], esforcoMax:7,
    titulo:'Manter o treino, sem forçar', texto:'Mesmas séries, esforço até 7/10 e nada de tentar subir carga hoje.' };
  if(nivel === 'moderado'){
    const afetados = exs.filter(e => (+e.sets || 0) >= 3).map(e => e.id);
    return { tipo:'cansaco-moderado', seriesMenos:1, afetados, omitir:[], esforcoMax:8,
      titulo:'Tirar 1 série dos exercícios maiores',
      texto: afetados.length ? `Hoje, ${afetados.length} exercício(s) de 3+ séries ficam com 1 série a menos. O plano dos outros dias não muda.` : 'Hoje o treino fica com esforço controlado, sem subir carga.' };
  }
  if(nivel === 'muito'){
    const afetados = exs.filter(e => (+e.sets || 0) >= 2).map(e => e.id);
    return { tipo:'cansaco-muito', seriesMenos:1, afetados, omitir:[], esforcoMax:6, descanso:true,
      titulo:'Versão bem leve ou descanso',
      texto:'A proposta é tirar 1 série de cada exercício com 2+ séries e trabalhar até 6/10. Descansar hoje também é uma escolha válida.' };
  }
  return null;
}
function mt353PropostaTempo(minutos, exercicios, duracaoTotal){
  const exs = (exercicios || []).filter(Boolean);
  const alvo = Math.max(10, +minutos || 0);
  const total = Math.max(1, +duracaoTotal || exs.reduce((s, e) => s + (+e.sets || 0) * 4, 0) || alvo);
  if(!exs.length || alvo >= total) return { tipo:'tempo', minutos:alvo, manter:exs.map(e => e.id), omitir:[],
    titulo:'Cabe no tempo', texto:`O treino estimado (${Math.round(total)} min) cabe nos ${alvo} min informados.` };
  const custo = e => total * ((+e.sets || 1) / Math.max(1, exs.reduce((s, x) => s + (+x.sets || 1), 0)));
  const manter = [], omitir = []; let usado = 0;
  exs.forEach((e, i) => {
    const c = custo(e);
    // Os primeiros exercícios do plano são os principais; acessório só entra se couber.
    if(i < 2 || usado + c <= alvo){ manter.push(e.id); usado += c; }
    else omitir.push(e.id);
  });
  return { tipo:'tempo', minutos:alvo, manter, omitir, estimado:Math.round(usado),
    titulo:`Versão de cerca de ${alvo} min`,
    texto:`Manter ${manter.length} exercício(s) principal(is) e deixar ${omitir.length} acessório(s) para outro dia. Nada é cortado sem aceite.` };
}
function mt353DorDecisao(regiao, intensidade){
  if(regiao === 'Peito' || intensidade === 'forte') return { tipo:'seguranca', adaptar:false,
    titulo:'Pare e procure ajuda',
    texto:'Dor no peito ou dor forte não é ajuste de treino. Pare a atividade e procure atendimento médico. Em emergência, ligue 192 (SAMU).' };
  if(!regiao) return { tipo:'escolher-regiao', adaptar:false, titulo:'Onde dói?', texto:'Escolha a região para ver uma proposta segura.' };
  return { tipo:'adaptar', adaptar:true, regiao, intensidade:intensidade || 'leve',
    titulo:`Proteger ${regiao}`,
    texto:'A proposta usa a adaptação existente do plano para evitar o que sobrecarrega essa região. Dá para desfazer. Se persistir, procure um profissional de saúde.' };
}
function mt353ContadorValor(post, cache){
  if(post && Number.isFinite(+post.comentariosTotal) && post.comentariosTotal !== null && post.comentariosTotal !== undefined)
    return { valor:Math.max(0, Math.floor(+post.comentariosTotal)), conhecido:true, fonte:'post' };
  const c = cache && post ? cache[post.id] : null;
  if(c && Number.isFinite(+c.n)) return { valor:Math.max(0, Math.floor(+c.n)), conhecido:true, fonte:'local', teto:!!c.teto };
  return { valor:null, conhecido:false, fonte:'desconhecido' };
}
function mt353ContadorAjuste(atual, delta){
  if(atual === null || atual === undefined || !Number.isFinite(+atual)) return null;
  return Math.max(0, Math.floor(+atual) + (+delta || 0));
}
const MT353 = { dia0:mt353Dia0, avisoId:mt353AvisoId, selecionarAvisos:mt353SelecionarAvisos,
  propostaCansaco:mt353PropostaCansaco, propostaTempo:mt353PropostaTempo,
  dorDecisao:mt353DorDecisao, contadorValor:mt353ContadorValor, contadorAjuste:mt353ContadorAjuste };
if(typeof module !== 'undefined' && module.exports) module.exports = MT353;

(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const js = s => String(s == null ? '' : s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")
    .replace(/</g,'\\x3c').replace(/>/g,'\\x3e').replace(/&/g,'\\x26');
  const uid = () => { try{ return (typeof uidDados === 'function' && uidDados()) || (typeof socUid === 'function' && socUid()) || ''; }catch(e){ return ''; } };
  const hoje = () => mt353Dia0();
  let snapshotDor = null;
  let ultimaProgressao353 = null;

  function lsGet(k, padrao){ try{ const v = localStorage.getItem(k); return v == null ? padrao : JSON.parse(v); }catch(e){ return padrao; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function chaveDisp(){ return 'mt353_avisos_dispensados_' + (uid() || 'local'); }
  function dispensados(){ const d = lsGet(chaveDisp(), {}); return d && typeof d === 'object' ? d : {}; }
  function dispensar(id){ const d = dispensados(); d[id] = Date.now(); lsSet(chaveDisp(), d); atualizarSino(); }
  function botoes(lista){
    return `<div class="mt353-acoes">${(lista || []).map(b =>
      `<button type="button" class="btn ${b.primario ? 'btn-primary' : 'btn-ghost'}" onclick="${b.onclick}">${esc(b.rotulo)}</button>`).join('')}</div>`;
  }
  function folha(titulo, html, kicker){
    const mi = document.getElementById('modal-inner'), mb = document.getElementById('modal-back');
    if(!mi || !mb) return;
    mi.innerHTML = `<div class="mt353-folha" data-mt353-folha>
      <div class="mt353-kicker">${esc(kicker || 'Aviso do treino')}</div>
      <h3>${esc(titulo)}</h3><div class="mt353-corpo">${html}</div>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button></div>`;
    mb.classList.add('on');
    limparInterface();
  }
  function neutro(html){
    return String(html || '')
      .replace(/Resumo do treinador/g, 'Resumo da semana')
      .replace(/eu passo a acompanhar/g, 'o app passa a acompanhar')
      .replace(/Proponho progredir/g, 'Proposta: progredir')
      .replace(/me conte o que o app não sabe/g, 'registre cansaço, dor ou pouco tempo pelos botões do aviso')
      .replace(/diga <b>desfazer<\/b> ou use o botão do cartão/g, 'use o botão Desfazer')
      .replace(/Dá para desfazer com o assistente/g, 'Dá para desfazer no aviso')
      .replace(/Meta Assistente/g, 'avisos do treino')
      .replace(/Conversar sobre hoje/g, 'Ver ajuste')
      .replace(/Conversar com o Meta Assistente/g, 'Ver aviso do treino');
  }

  // ---------- dados de hoje / ajuste só de hoje ----------
  function liftMod(){ return (typeof state !== 'undefined' && state.modules && state.modules.lift) || null; }
  function treinoHoje(){
    try{ if(typeof _maTreinoHoje === 'function'){ const th = _maTreinoHoje(); if(th && th.w) return th; } }catch(e){}
    const mod = liftMod(); if(!mod || !mod.plan) return null;
    const di = typeof getDayIdx === 'function' ? getDayIdx() : null;
    const w = (mod.plan.workouts || []).find(x => x.dayIdx === di);
    return w ? { mod:'lift', w } : null;
  }
  function ajusteHoje(){
    const a = typeof state !== 'undefined' && state.rc353Hoje;
    return a && a.dia === hoje() ? a : null;
  }
  function salvarAjuste(a){
    if(typeof state === 'undefined') return;
    if(a) state.rc353Hoje = Object.assign({ dia:hoje(), em:Date.now() }, a);
    else delete state.rc353Hoje;
    if(typeof saveData === 'function') saveData();
    if(typeof renderHome === 'function') try{ renderHome(); }catch(e){}
    if(typeof renderSessions === 'function') try{ renderSessions(); }catch(e){}
    atualizarSino();
  }
  function registrarCansaco(){
    try{
      state.relatosCansaco = (state.relatosCansaco || []).filter(t => Date.now() - t < 120 * 86400000)
        .concat([Date.now()]).slice(-30);
    }catch(e){}
  }

  // Efeitos do ajuste de hoje: séries e exercícios omitidos só nesta data.
  if(typeof window.seriesPlanejadas === 'function'){
    const _sp353 = window.seriesPlanejadas;
    window.seriesPlanejadas = function(exId){
      const n = _sp353.apply(this, arguments);
      const a = ajusteHoje(); if(!a || typeof n !== 'number') return n;
      if((a.omitir || []).includes(exId)) return 0;
      if(a.seriesMenos && (!a.afetados || a.afetados.includes(exId))) return Math.max(1, n - a.seriesMenos);
      return n;
    };
    seriesPlanejadas = window.seriesPlanejadas;
  }
  if(typeof window.renderExerciseCard === 'function'){
    const _rex353 = window.renderExerciseCard;
    window.renderExerciseCard = function(ex){
      const a = ajusteHoje();
      if(a && ex && (a.omitir || []).includes(ex.id)) return '';
      if(a && ex && a.seriesMenos && (!a.afetados || a.afetados.includes(ex.id)) && (+ex.sets || 0) > 1){
        const args = [...arguments]; args[0] = Object.assign({}, ex, { sets:+ex.sets - a.seriesMenos });
        return _rex353.apply(this, args);
      }
      return _rex353.apply(this, arguments);
    };
    renderExerciseCard = window.renderExerciseCard;
  }
  if(typeof window.smartProgressionHint === 'function'){
    const _hint353 = window.smartProgressionHint;
    window.smartProgressionHint = function(exId){
      const h = _hint353.apply(this, arguments);
      const a = ajusteHoje();
      if(a && h && h.cls === 'card-ok') return { cls:'card-info', ajuste:true,
        txt:`Ajuste de hoje aplicado: mantenha a carga${a.esforcoMax ? ` e trabalhe até ${a.esforcoMax}/10` : ''}. A dica de subir volta no próximo treino.` };
      return h;
    };
    smartProgressionHint = window.smartProgressionHint;
  }

  // ---------- prontidão: aviso neutro, sem conversa ----------
  if(typeof window.mtProntidaoHTML === 'function'){
    window.mtProntidaoHTML = function(P){
      P = P || { nivel:'boa', titulo:'Boa — siga o plano', txt:'', motivos:[] };
      const cores = { boa:'#3fb27f', manter:'#e0a63a', leve:'#e07a3a' };
      const rotulos = { boa:'Boa', manter:'Manter cargas', leve:'Pegue leve' };
      const cor = cores[P.nivel] || cores.boa, rotulo = rotulos[P.nivel] || '';
      const titulo = String(P.titulo || rotulo);
      const seloRedundante = titulo.toLowerCase().includes(rotulo.toLowerCase());
      const motivos = (P.motivos || []).filter(Boolean);
      const a = ajusteHoje();
      return `<div class="mt353-pront" data-nivel="${esc(P.nivel)}">
        <div class="mt352-pront-cab">
          <span class="mt352-pront-ponto" style="background:${cor}" aria-hidden="true"></span>
          <span class="mt352-pront-titulos"><small>Prontidão de hoje</small><b>${esc(titulo)}</b></span>
          ${seloRedundante ? '' : `<span class="mt352-pront-selo" style="--mt352-cor:${cor}">${esc(rotulo)}</span>`}
        </div>
        <p class="mt352-pront-txt">${esc(P.txt || '')}</p>
        ${motivos.length ? `<div class="mt352-pront-porque"><b>Por quê</b><ul>${motivos.slice(0, 2).map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
        <details class="mt352-pront-det"><summary>${motivos.length > 2 ? `Ver todos os motivos (${motivos.length})` : 'Como esta leitura é feita'}</summary>
          ${motivos.length > 2 ? `<ul>${motivos.slice(2).map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
          <p>Regra simples com os registros de esforço, dias seguidos, recuperação e cansaço informado pelos botões. Não é avaliação médica.</p>
        </details>
        ${a ? `<div class="mt353-aplicado"><b>Ajuste de hoje aplicado:</b> ${esc(a.rotulo || a.tipo)}
          <button type="button" class="btn btn-ghost" onclick="mt353DesfazerAjuste()">Desfazer</button></div>` : ''}
        <div class="mt353-acoes mt353-pront-acoes">
          <button type="button" class="btn btn-primary" onclick="mt353VerAjuste()">Ver ajuste</button>
          <button type="button" class="btn btn-ghost" onclick="mt353Entendi()">Entendi</button>
          <button type="button" class="btn btn-ghost" onclick="mt353Porque()">Por quê?</button>
          <button type="button" class="btn btn-ghost" onclick="mt353CargaSemana()">Carga da semana</button>
        </div>
        <div class="mt353-chips" aria-label="Informar como você está hoje">
          <button type="button" onclick="mt353FluxoCansaco()">Estou cansado</button>
          <button type="button" onclick="mt353FluxoTempo()">Pouco tempo</button>
          <button type="button" onclick="mt353FluxoDor()">Estou com dor</button>
          <button type="button" onclick="mt353ResumoSemana()">Resumo da semana</button>
        </div>
      </div>`;
    };
  }
  window.mt353CargaSemana = function(){
    if(typeof ccAnalise === 'function') ccAnalise();
    else if(typeof toast === 'function') toast('A análise da semana ainda não tem registros suficientes.');
  };
  window.mt353Entendi = function(){
    let P = {}; try{ P = mtProntidao(); }catch(e){}
    dispensar(mt353AvisoId('prontidao', (P.nivel || '') + '-' + (P.titulo || '')));
    if(typeof toast === 'function') toast('Aviso marcado como visto por hoje.');
    const card = document.getElementById('home-pront');
    if(card) card.querySelectorAll('.mt353-chips,.mt353-pront-acoes').forEach(el => el.remove());
  };
  function dadosProntidao(){
    let P = { nivel:'boa', titulo:'Boa — siga o plano', txt:'', motivos:[] };
    try{ if(typeof mtProntidao === 'function') P = mtProntidao(); }catch(e){}
    let ciclo = null; try{ if(typeof cicloAtual === 'function') ciclo = cicloAtual(); }catch(e){}
    let propostas = [];
    try{
      if(typeof ccPropostas === 'function') propostas = ccPropostas()
        .map(p => ({ p, estado:typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta' }))
        .filter(x => x.estado === 'proposta' || x.estado === 'aplicado');
    }catch(e){}
    return { P, ciclo, propostas, th:treinoHoje() };
  }
  window.mt353Porque = function(){
    const d = dadosProntidao(), motivos = d.P.motivos || [];
    folha('Por que esta leitura?', `<p><b>${esc(d.P.titulo)}</b></p>` +
      (motivos.length ? `<ul>${motivos.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : '<p>Nenhum registro recente pede cautela.</p>') +
      (d.ciclo ? `<p>Ciclo: <b>${esc(d.ciclo.nome)}</b>, semana ${((Math.max(1, parseInt(d.ciclo.sem, 10) || 1) - 1) % 4) + 1} de 4.</p>` : '') +
      `<p class="mt353-nota">Leitura por regras locais dos registros. Não é avaliação médica. Se o corpo disser outra coisa hoje, use Estou cansado, Pouco tempo ou Estou com dor.</p>` +
      botoes([{ rotulo:'Ver ajuste', primario:true, onclick:'mt353VerAjuste()' },
              { rotulo:'Carga da semana', onclick:'mt353CargaSemana()' }]), 'Prontidão de hoje');
  };
  window.mt353VerAjuste = function(){
    const d = dadosProntidao(), prop = d.propostas[0], a = ajusteHoje();
    if(a){
      folha('Ajuste de hoje', `<p><b>Aplicado:</b> ${esc(a.rotulo || a.tipo)}.</p><p>${esc(a.texto || '')}</p>` +
        botoes([{ rotulo:'Desfazer ajuste', primario:true, onclick:'mt353DesfazerAjuste()' },
                { rotulo:'Abrir treino', onclick:'mt353AbrirTreino()' }]), 'Proposta de ajuste');
      return;
    }
    if(prop){
      folha('Proposta de ajuste', `<p><b>${esc(prop.p.titulo || 'Ajuste sugerido para hoje')}</b></p>
        <p><b>Programado:</b> ${esc(prop.p.de || '')}</p><p><b>Sugestão:</b> ${esc(prop.p.para || '')}</p>
        ${(prop.p.motivos || []).length ? `<ul>${prop.p.motivos.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
        <p class="mt353-nota">Nada muda sem aceite. Depois de aplicar, dá para desfazer.</p>` +
        (prop.estado === 'aplicado'
          ? botoes([{ rotulo:'Desfazer ajuste', primario:true, onclick:`mt353DecidirCarga('${js(prop.p.id)}','desfazer')` }])
          : botoes([{ rotulo:'Aplicar ajuste de hoje', primario:true, onclick:`mt353DecidirCarga('${js(prop.p.id)}','aplicar')` },
                    { rotulo:'Agora não', onclick:`mt353DecidirCarga('${js(prop.p.id)}','ignorar')` }])),
        'Proposta de ajuste');
      return;
    }
    const texto = d.P.nivel === 'leve'
      ? 'Use o esforço mais baixo da faixa, pare 2–3 repetições antes da falha e reduza acessórios se o corpo pedir.'
      : d.P.nivel === 'manter'
        ? 'Mesmo treino e mesmas cargas, sem tentar recorde. Se as primeiras séries pesarem mais que o normal, reduza cerca de 5% e priorize a execução.'
        : 'Nenhum ajuste é necessário: siga o plano. Se um exercício fechar o topo da faixa com boa execução, a progressão aparece no treino.';
    folha('Ajuste de hoje', `<p><b>${esc(d.P.titulo)}</b></p><p>${esc(texto)}</p>` +
      botoes([{ rotulo:'Estou cansado', onclick:'mt353FluxoCansaco()' },
              { rotulo:'Pouco tempo', onclick:'mt353FluxoTempo()' },
              { rotulo:'Estou com dor', onclick:'mt353FluxoDor()' },
              { rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Prontidão de hoje');
  };
  window.mt353DecidirCarga = function(id, acao){
    if(typeof ccDecide === 'function') ccDecide(id, acao);
    folha(acao === 'aplicar' ? 'Ajuste aplicado' : acao === 'desfazer' ? 'Ajuste desfeito' : 'Treino mantido',
      `<p>${acao === 'aplicar' ? 'O ajuste vale só para hoje.' : acao === 'desfazer' ? 'O treino de hoje voltou ao plano original.' : 'Nada foi alterado.'}</p>` +
      botoes(acao === 'aplicar'
        ? [{ rotulo:'Desfazer', onclick:`mt353DecidirCarga('${js(id)}','desfazer')` }, { rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]
        : [{ rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Proposta de ajuste');
    atualizarSino();
  };
  // Compatibilidade: botões antigos do resumo da 35.2 chamam este nome.
  window.mt352DecidirCarga = window.mt353DecidirCarga;
  window.mt353AbrirTreino = function(){
    if(typeof closeModal === 'function') closeModal();
    if(typeof goTab === 'function') goTab('sessions');
  };
  window.mt353DesfazerAjuste = function(){
    salvarAjuste(null);
    folha('Ajuste desfeito', '<p>O treino de hoje voltou ao plano original.</p>' +
      botoes([{ rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Aviso do treino');
  };

  // ---------- fluxos guiados ----------
  window.mt353FluxoCansaco = function(){
    folha('Como está o cansaço?', '<p>Escolha o nível. A proposta aparece antes de qualquer mudança.</p>' +
      botoes([{ rotulo:'Leve', onclick:"mt353CansacoNivel('leve')" },
              { rotulo:'Moderado', onclick:"mt353CansacoNivel('moderado')" },
              { rotulo:'Muito cansado', onclick:"mt353CansacoNivel('muito')" }]), 'Aviso do treino');
  };
  window.mt353CansacoNivel = function(nivel){
    const th = treinoHoje(), exs = th && th.w ? (th.w.exercises || []) : [];
    const p = mt353PropostaCansaco(nivel, exs);
    folha(p.titulo, `<p>${esc(p.texto)}</p><p class="mt353-nota">Vale só para hoje e pode ser desfeito.</p>` +
      botoes([{ rotulo:'Aceitar ajuste', primario:true, onclick:`mt353AceitarCansaco('${nivel}')` },
              { rotulo:'Agora não', onclick:'closeModal()' },
              ...(p.descanso ? [{ rotulo:'Descansar hoje', onclick:'mt353DescansarHoje()' }] : [])]), 'Proposta de ajuste');
  };
  window.mt353AceitarCansaco = function(nivel){
    const th = treinoHoje(), exs = th && th.w ? (th.w.exercises || []) : [];
    const p = mt353PropostaCansaco(nivel, exs);
    registrarCansaco();
    salvarAjuste({ tipo:p.tipo, rotulo:p.titulo, texto:p.texto, seriesMenos:p.seriesMenos,
      afetados:p.afetados || null, omitir:[], esforcoMax:p.esforcoMax });
    folha('Ajuste aplicado', `<p>${esc(p.texto)}</p>` +
      botoes([{ rotulo:'Desfazer', onclick:'mt353DesfazerAjuste()' },
              { rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Aviso do treino');
  };
  window.mt353DescansarHoje = function(){
    registrarCansaco();
    if(typeof skipWorkout === 'function'){
      const th = treinoHoje();
      try{ skipWorkout(th && th.w ? (th.w.k || th.w.dayIdx) : ''); }catch(e){}
    }
    folha('Descanso de hoje', '<p>Descanso registrado sem cobrança. O plano continua amanhã.</p>', 'Aviso do treino');
  };
  window.mt353FluxoTempo = function(){
    folha('Quanto tempo há hoje?', '<p>Escolha o tempo disponível. A versão curta é proposta antes de cortar qualquer exercício.</p>' +
      botoes([20, 30, 45, 60].map(m => ({ rotulo:`${m} min`, onclick:`mt353TempoNivel(${m})` }))), 'Aviso do treino');
  };
  window.mt353TempoNivel = function(minutos){
    const th = treinoHoje(), w = th && th.w;
    const p = mt353PropostaTempo(minutos, w ? (w.exercises || []) : [], w ? w.duration : 0);
    const nomes = id => { const e = ((w && w.exercises) || []).find(x => x.id === id); return e ? e.name : id; };
    folha(p.titulo, `<p>${esc(p.texto)}</p>` +
      (p.omitir.length ? `<p><b>Fica para outro dia:</b> ${esc(p.omitir.map(nomes).join(', '))}.</p>` : '') +
      `<p class="mt353-nota">Vale só para hoje. Exercícios omitidos entram como pulados por falta de tempo e o ajuste pode ser desfeito.</p>` +
      botoes(p.omitir.length
        ? [{ rotulo:'Aceitar versão curta', primario:true, onclick:`mt353AceitarTempo(${minutos})` }, { rotulo:'Agora não', onclick:'closeModal()' }]
        : [{ rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Proposta de ajuste');
  };
  window.mt353AceitarTempo = function(minutos){
    const th = treinoHoje(), w = th && th.w;
    const p = mt353PropostaTempo(minutos, w ? (w.exercises || []) : [], w ? w.duration : 0);
    const falhasAntes = JSON.parse(JSON.stringify((typeof state !== 'undefined' && state.exFalhas) || []));
    try{
      state.exFalhas = state.exFalhas || [];
      p.omitir.forEach(id => {
        const ex = ((w && w.exercises) || []).find(e => e.id === id);
        const ja = state.exFalhas.some(f => f.exId === id && mt353Dia0(f.at) === hoje());
        if(ex && !ja) state.exFalhas.push({ exId:id, nome:ex.name, tipo:'pulado', motivo:'sem-tempo',
          seriesFeitas:0, seriesPlanejadas:+ex.sets || null, at:Date.now(), rc353:true });
      });
      state.exFalhas = state.exFalhas.slice(-200);
    }catch(e){}
    salvarAjuste({ tipo:'tempo', rotulo:p.titulo, texto:p.texto, omitir:p.omitir, falhasAntes });
    folha('Versão curta aplicada', `<p>${esc(p.texto)}</p>` +
      botoes([{ rotulo:'Desfazer', onclick:'mt353DesfazerTempo()' },
              { rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Aviso do treino');
  };
  window.mt353DesfazerTempo = function(){
    const a = ajusteHoje();
    try{ if(a && Array.isArray(a.falhasAntes)) state.exFalhas = a.falhasAntes; }catch(e){}
    salvarAjuste(null);
    folha('Ajuste desfeito', '<p>Todos os exercícios de hoje voltaram.</p>', 'Aviso do treino');
  };
  window.mt353FluxoDor = function(){
    const regioes = ['Ombro','Lombar','Joelho','Punho/Cotovelo','Tornozelo','Pescoço','Peito'];
    folha('Onde dói?', '<p>Escolha a região. Dor forte ou no peito segue orientação de segurança, sem ajuste de treino.</p>' +
      botoes(regioes.map(r => ({ rotulo:r, onclick:`mt353DorRegiao('${js(r)}')` }))), 'Aviso do treino');
  };
  window.mt353DorRegiao = function(regiao){
    if(regiao === 'Peito'){ const d = mt353DorDecisao(regiao, 'forte');
      folha(d.titulo, `<p>${esc(d.texto)}</p>`, 'Segurança'); return; }
    folha(`Dor em ${regiao}`, '<p>Qual é a intensidade agora?</p>' +
      botoes([{ rotulo:'Leve', onclick:`mt353DorNivel('${js(regiao)}','leve')` },
              { rotulo:'Moderada', onclick:`mt353DorNivel('${js(regiao)}','moderada')` },
              { rotulo:'Forte', onclick:`mt353DorNivel('${js(regiao)}','forte')` }]), 'Aviso do treino');
  };
  window.mt353DorNivel = function(regiao, intensidade){
    const d = mt353DorDecisao(regiao, intensidade);
    if(!d.adaptar){ folha(d.titulo, `<p>${esc(d.texto)}</p>`, 'Segurança'); return; }
    folha(d.titulo, `<p>${esc(d.texto)}</p>` +
      botoes([{ rotulo:'Aceitar adaptação', primario:true, onclick:`mt353AceitarDor('${js(regiao)}')` },
              { rotulo:'Agora não', onclick:'closeModal()' },
              { rotulo:'Abrir treino sem adaptar', onclick:'mt353AbrirTreino()' }]), 'Proposta de ajuste');
  };
  window.mt353AceitarDor = function(regiao){
    try{
      snapshotDor = {
        pain:JSON.parse(JSON.stringify((state.user && state.user.pain) || [])),
        lightMode:!!(state.user && state.user.lightMode),
        tpmMode:!!(state.user && state.user.tpmMode),
        crampMode:!!(state.user && state.user.crampMode)
      };
    }catch(e){ snapshotDor = null; }
    let msg = 'Treinos adaptados para proteger ' + regiao + '.';
    try{ if(typeof maApplyPain === 'function'){ const r = maApplyPain(regiao); if(r && r.msg) msg = neutro(r.msg).replace(/Quando melhorar[^<]*/g, 'Quando melhorar, use Desfazer neste aviso ou volte ao normal no Perfil.'); } }catch(e){}
    folha('Adaptação aplicada', `<p>${msg}</p><p class="mt353-nota">Se a dor for forte, piorar ou persistir, procure um profissional de saúde.</p>` +
      botoes([{ rotulo:'Desfazer adaptação', onclick:'mt353DesfazerDor()' },
              { rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Aviso do treino');
    if(typeof renderHome === 'function') try{ renderHome(); }catch(e){}
    if(typeof renderSessions === 'function') try{ renderSessions(); }catch(e){}
  };
  window.mt353DesfazerDor = function(){
    try{
      if(snapshotDor && state.user){
        state.user.pain = snapshotDor.pain;
        state.user.lightMode = snapshotDor.lightMode;
        state.user.tpmMode = snapshotDor.tpmMode;
        state.user.crampMode = snapshotDor.crampMode;
        if(typeof regenAllPlans === 'function') regenAllPlans();
        if(typeof saveData === 'function') saveData();
      } else if(typeof clearPain === 'function') clearPain();
    }catch(e){}
    snapshotDor = null;
    folha('Adaptação desfeita', '<p>O plano voltou ao estado anterior a esta adaptação.</p>', 'Aviso do treino');
    if(typeof renderHome === 'function') try{ renderHome(); }catch(e){}
    if(typeof renderSessions === 'function') try{ renderSessions(); }catch(e){}
  };
  window.mt353ResumoSemana = function(){
    let html = '';
    try{ if(typeof mt352ResumoTreinadorHtml === 'function') html = mt352ResumoTreinadorHtml(); }catch(e){}
    if(!html) html = '<p>Ainda não há registros suficientes para o resumo da semana.</p>';
    folha('Resumo da semana', neutro(html).replace(/<b>Resumo da semana<\/b><br><br>/, ''), 'Resumo da semana');
  };

  // Progressão: aceite continua, desfazer fica em botão neutro.
  if(typeof window.mt352ProgAceitar === 'function'){
    const _progAceitar = window.mt352ProgAceitar;
    window.mt352ProgAceitar = function(deId, paraId){
      const r = _progAceitar.apply(this, arguments);
      ultimaProgressao353 = { deId, paraId };
      folha('Progressão aplicada', '<p>A variação mais difícil entrou no plano com a faixa proposta.</p>' +
        botoes([{ rotulo:'Desfazer progressão', onclick:'mt353DesfazerProgressao()' },
                { rotulo:'Abrir treino', primario:true, onclick:'mt353AbrirTreino()' }]), 'Proposta de ajuste');
      return r;
    };
  }
  window.mt353DesfazerProgressao = function(){
    if(ultimaProgressao353 && typeof unpinExercise === 'function'){
      try{ unpinExercise(ultimaProgressao353.paraId); }catch(e){}
    }
    ultimaProgressao353 = null;
    folha('Progressão desfeita', '<p>O exercício anterior voltou ao plano.</p>', 'Aviso do treino');
  };

  // ---------- central de avisos (sino) ----------
  function avisosAtuais(){
    const lista = [];
    const d = dadosProntidao();
    lista.push({ id:mt353AvisoId('prontidao', (d.P.nivel || '') + '-' + (d.P.titulo || '')),
      prioridade:50, titulo:'Prontidão de hoje', texto:d.P.titulo + (d.P.txt ? ' — ' + d.P.txt : ''),
      acao:'mt353VerAjuste()', rotulo:'Ver ajuste' });
    if(d.propostas[0]) lista.push({ id:mt353AvisoId('carga', d.propostas[0].p.id), prioridade:80,
      titulo:'Proposta de ajuste', texto:d.propostas[0].p.para || d.propostas[0].p.titulo || '',
      acao:'mt353VerAjuste()', rotulo:'Ver proposta' });
    try{
      if(typeof mtMaObservacao === 'function'){
        const o = mtMaObservacao();
        if(o) lista.push({ id:mt353AvisoId('obs', o.tipo || o.id || ''), prioridade:60,
          titulo:'Aviso do treino', texto:String(o.texto || o.msg || o.titulo || 'Há uma observação dos registros para revisar.').replace(/<[^>]+>/g, ''),
          acao:'mt353ResumoSemana()', rotulo:'Ver resumo' });
      }
    }catch(e){}
    if(document.getElementById('rc32-remarcado')) lista.push({ id:mt353AvisoId('remarcado', ''), prioridade:70,
      titulo:'Treino remarcado', texto:'O treino remarcado para hoje continua no plano.', acao:'mt353AbrirTreino()', rotulo:'Abrir treino' });
    if(document.getElementById('rc32-foto-card')) lista.push({ id:mt353AvisoId('foto', ''), prioridade:20,
      titulo:'Foto de evolução', texto:'Uma nova foto no mesmo local e luz ajuda a comparar a evolução.', acao:"openFotos()", rotulo:'Ver fotos' });
    lista.push({ id:mt353AvisoId('resumo', 'semana'), prioridade:10, titulo:'Resumo da semana',
      texto:'Aderência, equilíbrio, estagnação, falhas e próximo ajuste.', acao:'mt353ResumoSemana()', rotulo:'Abrir resumo' });
    return mt353SelecionarAvisos(lista, dispensados());
  }
  function atualizarSino(){
    const sino = document.getElementById('mt353-sino'); if(!sino) return;
    const n = avisosAtuais().filter(a => a.prioridade >= 50).length;
    const badge = sino.querySelector('i');
    if(badge){ badge.textContent = n > 9 ? '9+' : String(n); badge.hidden = !n; }
    sino.setAttribute('aria-label', n ? `Avisos do treino (${n})` : 'Avisos do treino');
  }
  window.mt353Avisos = function(){
    const lista = avisosAtuais();
    folha('Avisos do treino', lista.length ? lista.map(a => `
      <div class="mt353-aviso"><b>${esc(a.titulo)}</b><p>${esc(a.texto)}</p>
      <div class="mt353-acoes"><button type="button" class="btn btn-primary" onclick="${a.acao}">${esc(a.rotulo)}</button>
      <button type="button" class="btn btn-ghost" onclick="mt353Dispensar('${js(a.id)}')">Entendi</button></div></div>`).join('')
      : '<p>Nenhum aviso novo hoje.</p>', 'Avisos do treino');
  };
  window.mt353Dispensar = function(id){ dispensar(id); window.mt353Avisos(); };
  function garantirSino(){
    const brand = document.getElementById('home-brand-row'); if(!brand) return;
    if(!document.getElementById('mt353-sino')){
      const b = document.createElement('button');
      b.type = 'button'; b.id = 'mt353-sino'; b.className = 'mt353-sino';
      b.setAttribute('aria-label', 'Avisos do treino');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg><i hidden></i>';
      b.onclick = window.mt353Avisos;
      brand.appendChild(b);
    }
    atualizarSino();
  }

  // ---------- neutralizar chat/persona/personagem ----------
  function removerChat(){
    ['ma-fab','fab-bubble','ma-thread','ma-input','ma-sugs','ma-clear','ma-pers-bt'].forEach(id => {
      const el = document.getElementById(id); if(el) el.remove();
    });
    document.querySelectorAll('.vetor-avatar,[data-ma-avatar],.ma-avatar-img,.mt322-avatar,.mt322-fab-img')
      .forEach(el => el.remove());
  }
  window.openAssistant = function(){ removerChat(); window.mt353Avisos(); };
  window.renderAssistant = function(){ removerChat(); };
  window.maAsk = function(){ removerChat(); window.mt353Avisos(); };
  window.maAskText = function(){ removerChat(); window.mt353Avisos(); };
  window.vetorPergunta = function(){ removerChat(); window.mt353Avisos(); };
  window.maClearThread = function(){ removerChat(); };
  window.closeAssistant = function(){ if(typeof closeModal === 'function') closeModal(); };
  window.updateFab = function(){ removerChat(); };
  window.updateFabNudge = function(){ removerChat(); atualizarSino(); };
  window.maNudge = function(){ return null; };
  window.mtPersonaTela = function(){ window.mt353ConfigAvisos(); };
  window.mtPersonaEscolher = function(){ window.mt353ConfigAvisos(); };
  window.mtMaAcao = function(acao){
    if(acao === 'cansado') return window.mt353FluxoCansaco();
    if(acao === 'evolucao') return window.mt353ResumoSemana();
    if(acao === 'desliga'){ if(typeof toast === 'function') toast('Aviso dispensado.'); return; }
    return window.mt353AbrirTreino();
  };
  window.mt353ConfigAvisos = function(){
    let cfg = { nada:false, off:{} };
    try{ cfg = (state.prefs && state.prefs.maProativo) || cfg; }catch(e){}
    const itens = [
      ['tudo','Avisos do treino','Mostrar avisos quando os registros pedirem atenção.', !cfg.nada],
      ['falta','Treinos que ficaram para trás','Avisar quando um treino planejado não foi registrado.', !cfg.nada && !(cfg.off || {}).falta],
      ['descanso','Recuperação','Avisar depois de descanso ou relato de cansaço.', !cfg.nada && !(cfg.off || {}).descanso],
      ['parado','Dias sem registro','Avisar depois de alguns dias sem treino registrado.', !cfg.nada && !(cfg.off || {}).parado],
      ['cargas','Cargas paradas','Avisar quando um exercício repetir a melhor série por vários treinos.', !cfg.nada && !(cfg.off || {}).cargas],
      ['semana','Semana completa','Avisar quando os treinos da semana forem concluídos.', !cfg.nada && !(cfg.off || {}).semana]
    ];
    folha('Avisos do treino', '<p>Avisos curtos, por botões, sem conversa escrita. Nenhum ajuste é aplicado sem aceite.</p>' +
      itens.map(([k, t, s, on]) => `<button type="button" class="mt353-switch${on ? ' on' : ''}" role="switch" aria-checked="${!!on}" onclick="mt353AlternarAviso('${k}')">
        <span><b>${esc(t)}</b><small>${esc(s)}</small></span><i aria-hidden="true"></i></button>`).join(''),
      'Configurações');
  };
  window.mt353AlternarAviso = function(k){
    try{
      if(typeof mtMaProDefine === 'function'){
        const cfg = (state.prefs && state.prefs.maProativo) || { nada:false, off:{} };
        const atual = k === 'tudo' ? !cfg.nada : !(cfg.off || {})[k];
        mtMaProDefine(k, !atual);
      }
    }catch(e){}
    window.mt353ConfigAvisos();
  };

  function limparInterface(){
    removerChat();
    // Textos internos que prometiam conversa/personagem.
    document.querySelectorAll('.auth-desk li span').forEach(el => {
      if(/Meta Assistente/i.test(el.textContent)) el.innerHTML = '<b>Desafios e conquistas</b>Metas do mês, medalhas e avisos do treino baseados nos seus registros.';
    });
    document.querySelectorAll('#cfg-menu [data-k="assistente"] .cfg-txt').forEach(el => {
      el.innerHTML = '<b>Notificações</b><small>avisos de treino, comunidade e conquistas</small>';
    });
    document.querySelectorAll('#cfg-s-assistente .cfg-t span').forEach(el => { el.textContent = 'Notificações'; });
    const cfgTitulo = document.getElementById('cfg-titulo');
    if(cfgTitulo && /Meta Assistente|Avisos do treino/i.test(cfgTitulo.textContent)) cfgTitulo.textContent = 'Notificações';
    document.querySelectorAll('#cfg-menu [data-k="assistente"] svg, #cfg-s-assistente .cfg-t svg').forEach(svg => {
      svg.innerHTML = '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>';
    });
    const personaRow = document.getElementById('cfg-persona-row');
    if(personaRow){
      personaRow.setAttribute('onclick', 'mt359ConfigNotificacoes()');
      personaRow.innerHTML = '<span aria-hidden="true">◔</span> <span>Notificações</span><span class="cfg-val">›</span>';
    }
    const iniciativa = document.getElementById('cfg-iniciativa-row');
    if(iniciativa) iniciativa.textContent = 'Avisos curtos aparecem no Início e no sino. A comunicação é por botões: aceitar, recusar, desfazer ou informar cansaço, tempo e dor.';
    // Lembretes antigos: sem avatar/personagem e sem nome de pessoa.
    [['rc32-remarcado','Aviso do treino'], ['rc32-foto-card','Aviso do treino']].forEach(([id, titulo]) => {
      const card = document.getElementById(id); if(!card) return;
      card.querySelectorAll('.vetor-avatar').forEach(el => el.remove());
      const b = card.querySelector('.rc32-vetor-h b'); if(b) b.textContent = titulo;
    });
    // Um aviso principal na Home: a proposta de carga fica dentro de Ver ajuste/sino.
    const cc = document.getElementById('cc-card'); if(cc) cc.remove();
    const foto = document.getElementById('rc32-foto-card'), rem = document.getElementById('rc32-remarcado');
    if(foto && rem) foto.remove();
    // Admin: mensagens continuam existindo, mas não chegam por conversa com assistente.
    document.querySelectorAll('#scr-admin p, #scr-admin .mt-muted, #scr-admin [title]').forEach(el => {
      if(el.title && /Meta Assistente/i.test(el.title)) el.title = 'Sugestões e relatos enviados pelo app';
      if(el.children.length === 0 && /Meta Assistente|assistente não soube/i.test(el.textContent))
        el.textContent = el.textContent
          .replace(/Chegam pelo Meta Assistente: sugestões \(“quero mandar uma sugestão” ou o atalho ✉️\), relatos de problema e perguntas que ele não soube responder\./g,
            'Chegam pelo app: sugestões, relatos de problema e registros de suporte.')
          .replace(/ou o assistente não souber responder algo/g, 'ou houver um registro de suporte');
    });
    garantirSino();
  }
  try{
    if(typeof MT_RECURSOS !== 'undefined' && MT_RECURSOS.assistente){
      MT_RECURSOS.assistente.nome = 'Avisos e análises do treino';
      MT_RECURSOS.assistente.txt = 'Análises da evolução, avisos de recuperação e carga, resumo da semana e propostas de ajuste com aceite.';
    }
  }catch(e){}

  // Barra guiada na tela de Treinos, sem empilhar cartão de personagem.
  function barraTreino(){
    const wrap = document.querySelector('#scr-sessions .wrap'); if(!wrap) return;
    let bar = document.getElementById('mt353-treino-barra');
    if(!bar){
      bar = document.createElement('section');
      bar.id = 'mt353-treino-barra'; bar.className = 'card mt353-treino-barra';
      const ref = document.getElementById('cc-treinos') || document.getElementById('sessions-chips');
      if(ref && ref.parentNode === wrap) ref.after(bar); else wrap.prepend(bar);
    }
    const a = ajusteHoje();
    bar.innerHTML = `<div class="mt353-kicker">Aviso do treino</div>
      <p>${a ? `<b>Ajuste de hoje aplicado:</b> ${esc(a.rotulo || a.tipo)}.` : 'Informe cansaço, pouco tempo ou dor pelos botões. Propostas só entram com aceite.'}</p>
      <div class="mt353-chips">
        <button type="button" onclick="mt353FluxoCansaco()">Estou cansado</button>
        <button type="button" onclick="mt353FluxoTempo()">Pouco tempo</button>
        <button type="button" onclick="mt353FluxoDor()">Estou com dor</button>
        <button type="button" onclick="mt353ResumoSemana()">Resumo da semana</button>
        ${a ? '<button type="button" onclick="mt353DesfazerAjuste()">Desfazer ajuste</button>' : ''}
      </div>`;
  }

  // ---------- Comunidade: contador de comentários ----------
  function cacheContadores(){ const c = lsGet('mt353_comentarios_cache', {}); return c && typeof c === 'object' ? c : {}; }
  function gravarContadorLocal(pid, n, teto){
    const c = cacheContadores();
    c[pid] = { n:Math.max(0, Math.floor(+n || 0)), teto:!!teto, em:Date.now() };
    const ids = Object.keys(c).sort((a, b) => (c[b].em || 0) - (c[a].em || 0));
    ids.slice(300).forEach(id => delete c[id]);
    lsSet('mt353_comentarios_cache', c);
    atualizarCartaoContador(pid, c[pid].n, c[pid].teto);
  }
  function atualizarCartaoContador(pid, n, teto){
    document.querySelectorAll(`.soc-post[data-id="${CSS.escape(String(pid))}"] .mt353-com-count`)
      .forEach(el => { el.textContent = String(n) + (teto ? '+' : ''); el.title = `${n} comentário(s) e resposta(s)`; });
  }
  async function contadorServidor(pid, delta, exato){
    try{
      if(typeof db === 'undefined') return false;
      const ref = db.collection('posts').doc(pid);
      if(exato !== undefined && exato !== null) await ref.update({ comentariosTotal:Math.max(0, Math.floor(+exato || 0)) });
      else await ref.update({ comentariosTotal:_socFV().increment(delta) });
      return true;
    }catch(e){ return false; } // regra atual pode negar: comentar/apagar já valeu
  }
  if(typeof window._socPostHTML === 'function'){
    const _post353 = window._socPostHTML;
    window._socPostHTML = function(p){
      let html = _post353.apply(this, arguments);
      if(!html) return html;
      const likes = (p.curtidas || []).length;
      const cont = mt353ContadorValor(p, cacheContadores());
      const rotuloCom = cont.conhecido ? String(cont.valor) + (cont.teto ? '+' : '') : '—';
      const tituloCom = cont.conhecido ? `${cont.valor} comentário(s) e resposta(s)` : 'Quantidade ainda não sincronizada; toque para ver os comentários';
      html = html
        .replace(/(onclick="socUiCurtir\([^"]*"[^>]*>[\s\S]*?<span>)([^<]*)(<\/span>)/,
          `$1<span class="mt353-like-count" title="${likes} curtida(s)">${likes}</span>$3`)
        .replace(/(onclick="socUiComentarios\([^"]*"[^>]*>[\s\S]*?<span>)(Comentar)(<\/span>)/,
          `$1<span class="mt353-com-count" title="${tituloCom}">${rotuloCom}</span><span class="mt353-com-txt">Comentar</span>$3`);
      return html;
    };
    _socPostHTML = window._socPostHTML;
  }
  if(typeof window.socUiCurtir === 'function'){
    const _curtirUi353 = window.socUiCurtir;
    window.socUiCurtir = async function(pid, el){
      const r = await _curtirUi353.apply(this, arguments);
      const n = el && el.querySelector('.mt353-like-count, span');
      if(n && !n.textContent.trim()) n.textContent = '0';
      return r;
    };
    socUiCurtir = window.socUiCurtir;
  }
  if(typeof window.socUiComentarios === 'function'){
    const _coms353 = window.socUiComentarios;
    window.socUiComentarios = async function(pid, destacar){
      const r = await _coms353.apply(this, arguments);
      try{
        const lista = document.querySelectorAll('#modal-inner .soc-com');
        const n = lista.length;
        gravarContadorLocal(pid, n, n >= 100);
        if(n < 100) contadorServidor(pid, 0, n); // sincroniza antigo; best-effort
      }catch(e){}
      return r;
    };
    socUiComentarios = window.socUiComentarios;
  }
  if(typeof window.socUiComentar31 === 'function'){
    const _comentarUi353 = window.socUiComentar31;
    window.socUiComentar31 = async function(pid){
      const antes = document.querySelectorAll('#modal-inner .soc-com').length;
      const r = await _comentarUi353.apply(this, arguments);
      // A tela reaberta sincroniza o total exato; o incremento cobre o cartão na hora
      // e mantém o contador do servidor andando quando a regra nova estiver ativa.
      contadorServidor(pid, 1);
      const depois = document.querySelectorAll('#modal-inner .soc-com').length;
      if(depois > antes) gravarContadorLocal(pid, depois, depois >= 100);
      return r;
    };
    socUiComentar31 = window.socUiComentar31;
  }
  if(typeof window.socApagarComentario === 'function'){
    const _apagarCom353 = window.socApagarComentario;
    window.socApagarComentario = async function(pid, cid){
      const r = await _apagarCom353.apply(this, arguments);
      const cache = cacheContadores()[pid];
      if(cache) gravarContadorLocal(pid, mt353ContadorAjuste(cache.n, -1), false);
      contadorServidor(pid, -1);
      return r;
    };
    socApagarComentario = window.socApagarComentario;
  }
  ['socCompartilhar','soc31PublicarLivre'].forEach(nome => {
    if(typeof window[nome] !== 'function') return;
    const _f = window[nome];
    window[nome] = async function(){
      const post = await _f.apply(this, arguments);
      if(post && post.id){
        gravarContadorLocal(post.id, 0, false);
        contadorServidor(post.id, 0, 0); // sem regra nova, falha em silêncio e não quebra publicar
      }
      return post;
    };
    if(nome === 'socCompartilhar') socCompartilhar = window[nome];
    if(nome === 'soc31PublicarLivre') soc31PublicarLivre = window[nome];
  });

  if(typeof mtGancho === 'function'){
    mtGancho('renderHome', { depois(){ setTimeout(limparInterface, 0); setTimeout(limparInterface, 160); } });
    mtGancho('renderSessions', { depois(){ setTimeout(() => { barraTreino(); limparInterface(); }, 0); } });
    mtGancho('renderProfile', { depois(){ setTimeout(limparInterface, 0); setTimeout(limparInterface, 160); } });
    mtGancho('goTab', { depois(){ setTimeout(limparInterface, 0); } });
    mtGancho('openModal', { depois(k){
      setTimeout(() => {
        limparInterface();
        if(k === 'faq'){
          const mi = document.getElementById('modal-inner');
          if(mi && !mi.querySelector('.mt353-faq')){
            const p = document.createElement('p');
            p.className = 'mt353-faq';
            p.innerHTML = '<b>Avisos do treino:</b> o app mostra avisos curtos de prontidão, carga e resumo da semana. A comunicação é por botões — aceitar, recusar, desfazer, informar cansaço, pouco tempo ou dor. Não há conversa escrita com assistente.';
            const bt = mi.querySelector('button'); if(bt) bt.before(p); else mi.appendChild(p);
          }
        }
      }, 0);
    }});
  }
  // Camadas antigas podem recriar FAB/balão/persona depois de renders; limpeza leve e idempotente.
  setInterval(limparInterface, 2500);
  limparInterface();

  Object.assign(window, { MT353, mt353Avisos:window.mt353Avisos, mt353LimparInterface:limparInterface,
    mt353ContadorServidor:contadorServidor, mt353GravarContadorLocal:gravarContadorLocal });
})();
