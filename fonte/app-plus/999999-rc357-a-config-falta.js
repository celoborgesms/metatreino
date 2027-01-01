// =====================================================================
// RC 35.7 (item 1+2) — linhas de configurações sem quebra palavra a
// palavra e card de falta sem falta falsa.
//
// 1) Causa raiz (captura Treino e plano/Natal): a regra antiga das
//    Configurações tratava `span:first-child` de toda .list-row como
//    ícone de 20x20px. Nas linhas em que o ícone é texto solto
//    (🩹 <span>Estou com dor</span>, 👥/➕ idem), o primeiro span é o
//    RÓTULO: ele ganhava flex 0 0 20px + height 20px, quebrava palavra
//    por palavra e vazava por cima das linhas seguintes. Linhas com
//    ícone dentro de span (<span>🌴</span> Modo Férias) não quebravam.
//    Correção ampla e sem reestruturar o DOM (cliques intactos):
//    classificar cada filho da linha (ícone/rótulo/valor/ação), CSS
//    próprio injetado de forma idempotente, rótulo com largura mínima
//    legível, valor que desce/encurta e altura que cresce.
//
// 2) Falta nunca falsa: reconcilia o histórico real da semana —
//    treinou no dia, fez o treino (k) em outro dia, fez treino
//    equivalente (partes/nome/exercícios, inclusive manual/importado
//    e plano reorganizado/deslocado, com o backup da organização),
//    registrou as séries sem salvar, ou o volume da semana já cobre
//    os dias passados. Falta verdadeira: card compacto, sem culpa,
//    impacto pequeno, texto inteiro (sem "ver mais" truncando),
//    ações Recuperar em outro dia / Deixar para lá (dispensa
//    definitiva daquela semana, sem repetir).
//    Nada muda plano, carga, histórico, Firebase, Premium ou mapa.
// =====================================================================
const MT357A = (function(){
  const DIA = 86400000;
  function diaIdxDe(ts){ const d = new Date(ts).getDay(); return d === 0 ? 7 : d; }
  function inicioSemana(ts){
    const d = new Date(ts); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (diaIdxDe(ts) - 1)); return d.getTime();
  }
  function norm(s){
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  const PARTES = ['pernas', 'gluteos', 'panturrilha', 'peito', 'costas',
    'ombro', 'ombros', 'biceps', 'triceps', 'core', 'abdomen', 'trapezio',
    'antebraco', 'lombar', 'quadriceps', 'posterior'];
  function partesDe(x){
    const out = new Set();
    ((x && x.parts) || []).forEach(p => { const n = norm(p); if(n) out.add(n); });
    if(!out.size && x && x.name){
      const n = ' ' + norm(x.name) + ' ';
      PARTES.forEach(p => { if(n.indexOf(' ' + p + ' ') >= 0) out.add(p); });
    }
    ((x && x.exercisesDone) || []).forEach(e => {
      const n = norm(e && e.part); if(n) out.add(n);
    });
    return out;
  }
  function sobreposicao(a, b){
    if(!a.size || !b.size) return 0;
    let inter = 0; a.forEach(v => { if(b.has(v)) inter++; });
    return inter / Math.min(a.size, b.size); // contenção: feito ⊇ plano conta
  }
  function idsExercicios(x, feito){
    const lista = feito ? ((x && x.exercisesDone) || []) : ((x && x.exercises) || []);
    return new Set(lista.map(e => e && e.id).filter(Boolean).map(String));
  }
  // Equivalência treino planejado × registro real (outro dia, outro k,
  // manual/importado, plano reorganizado): 0 = não é o mesmo treino.
  function equivalencia(w, h){
    if(!w || !h) return 0;
    const generico = id => !id || ['ma', 'imp', 'manual'].includes(String(id));
    if(!generico(h.id) && w.k != null && String(h.id) === String(w.k)) return 100;
    const pw = partesDe(w), ph = partesDe(h);
    const cont = sobreposicao(pw, ph);
    if(pw.size >= 2 && cont >= 0.66) return 80 + Math.round(cont * 10);
    if(pw.size === 1 && ph.size === 1 && cont === 1) return 78;
    const ew = idsExercicios(w, false), eh = idsExercicios(h, true);
    if(ew.size >= 2 && eh.size >= 2){
      let inter = 0; eh.forEach(v => { if(ew.has(v)) inter++; });
      if(inter >= 2 && inter / ew.size >= 0.5) return 70 + Math.round(inter / ew.size * 10);
    }
    // corrida / nome: mesmo tipo ("Corrida Leve") mesmo com S1/S2 trocado
    const base = s => norm(String(s || '').split('—')[0].replace(/^treino \S+/, ''));
    const bw = base(w.name), bh = base(h.name);
    if(bw && bh && bw === bh && bw.split(' ').length >= 2) return 65;
    return 0;
  }
  function puladoDoTreino(s, w){
    if(!s || !w) return false;
    if(s.k != null && w.k != null && String(s.k) === String(w.k)) return true;
    const pd = s.planDay != null ? s.planDay : s.dayIdx;
    return pd != null && +pd === +w.dayIdx && s.k == null;
  }
  // Faltas reais da semana. opts: { criadoEm, pulados, backup, series, modKey }
  // series: [{ exId, at }] séries registradas (mesmo sem "salvar treino").
  function faltas(workouts, history, agora, opts){
    opts = opts || {};
    const ini = inicioSemana(agora), hoje = diaIdxDe(agora), fim = ini + 7 * DIA;
    const passados = (workouts || []).filter(w => {
      if(!w || !(+w.dayIdx >= 1 && +w.dayIdx < hoje)) return false;
      if(opts.criadoEm && ini + (+w.dayIdx) * DIA <= opts.criadoEm) return false;
      if((opts.pulados || []).some(s => puladoDoTreino(s, w))) return false;
      return true;
    });
    if(!passados.length) return [];
    // registros reais da semana (deduplicados por treino/dia)
    const vistos = new Set(), feitos = [];
    (history || []).forEach(h => {
      if(!h || !(+h.at >= ini && +h.at < fim) || +h.at > agora + DIA) return;
      if(opts.modKey && h.module && h.module !== opts.modKey) return;
      const chave = String(h.id || norm(h.name)) + '|' + diaIdxDe(+h.at);
      if(vistos.has(chave)) return; vistos.add(chave); feitos.push(h);
    });
    // séries registradas sem salvar: viram um registro sintético por dia
    const porDia = {};
    (opts.series || []).forEach(s => {
      if(!s || !(+s.at >= ini && +s.at < fim)) return;
      const d = diaIdxDe(+s.at);
      (porDia[d] = porDia[d] || { at:s.at, exercisesDone:[], _ids:new Set() });
      if(s.exId && !porDia[d]._ids.has(String(s.exId))){
        porDia[d]._ids.add(String(s.exId));
        porDia[d].exercisesDone.push({ id:String(s.exId) });
      }
    });
    Object.values(porDia).forEach(r => {
      // série do mesmo dia de um treino já salvo não conta em dobro
      if(r.exercisesDone.length >= 2 &&
         !feitos.some(h => diaIdxDe(+h.at) === diaIdxDe(+r.at))) feitos.push(r);
    });

    // atribuição gulosa por melhor equivalência; cada registro cobre
    // no máximo um treino passado. Treinar no dia planejado também cobre.
    const pares = [];
    passados.forEach((w, wi) => feitos.forEach((h, hi) => {
      let score = equivalencia(w, h);
      if(diaIdxDe(+h.at) === +w.dayIdx) score = Math.max(score, 90);
      // plano reorganizado: o backup guarda o treino como era; se o
      // registro equivale ao backup (mesmo k ou mesmo conteúdo), cobre.
      (opts.backup || []).forEach(b => {
        if(!b) return;
        if(b.k != null && w.k != null && String(b.k) === String(w.k))
          score = Math.max(score, equivalencia(b, h) ? 85 : 0);
        else if(equivalencia(w, b) && equivalencia(b, h)) score = Math.max(score, 82);
      });
      if(score) pares.push({ wi, hi, score });
    }));
    pares.sort((a, b) => b.score - a.score);
    const wCobertos = new Set(), hUsados = new Set();
    pares.forEach(p => {
      if(wCobertos.has(p.wi) || hUsados.has(p.hi)) return;
      wCobertos.add(p.wi); hUsados.add(p.hi);
    });
    let restantes = passados.filter((w, wi) => !wCobertos.has(wi));
    // volume real da semana: registros que sobraram (outro treino, outro
    // dia, adicional) cobrem os dias passados restantes — sem falta falsa.
    const sobra = feitos.length - hUsados.size;
    if(sobra > 0) restantes = restantes.slice(sobra);
    return restantes;
  }
  function dispensada(rec, semana, modKey, antigo){
    if(rec && rec[modKey] === semana) return true;
    // dispensa antiga ("Não quero recuperar") nesta semana também vale
    // como definitiva: o aviso não volta para repetir a mesma cobrança.
    if(antigo && antigo[modKey] && antigo[modKey].wk === semana &&
       (antigo[modKey].count || 0) >= 1) return true;
    return false;
  }
  function nomeCurto(w){
    return String((w && (w.nomeBase || w.name)) || 'Treino')
      .replace(/^Treino \S+ — /, '').split(' — ')[0].trim();
  }
  function textoCard(pend, temHoje){
    const nomes = (pend || []).map(nomeCurto);
    if(!nomes.length) return null;
    if(nomes.length === 1) return {
      titulo:'Um treino ficou para trás esta semana',
      msg:nomes[0] + ' não aconteceu — sem problema, um treino a menos ' +
        'muda pouco na semana e não precisa compensar. ' +
        (temHoje ? 'Siga o treino de hoje no ritmo normal.'
                 : 'Hoje siga o plano normalmente.') };
    return {
      titulo:nomes.length + ' treinos ficaram para trás esta semana',
      msg:nomes.join(' e ') + ' não aconteceram — sem problema, não ' +
        'precisa compensar nem dobrar. Siga o próximo treino do plano; ' +
        'na semana que vem o ciclo recomeça equilibrado.' };
  }
  // Papel de cada filho de uma linha ícone+rótulo+valor/ação.
  // filhos: [{ tag, texto, classes, id, marginAuto, temFilhos }]
  function papeisLinha(filhos){
    let rotulo = false;
    return (filhos || []).map((f, i) => {
      const tag = String(f.tag || '').toUpperCase();
      const cls = ' ' + String(f.classes || '') + ' ';
      const texto = String(f.texto || '').trim();
      if(tag === 'SVG' || / (ico|cfg-ico|row-ico|pf-grp-ic|cfg-bola) /.test(cls))
        return 'ico';
      if(['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA'].includes(tag)) return 'acao';
      if(f.marginAuto || / (cfg-val|pf-grp-st) /.test(cls) ||
         /(^|[-_])(val|badge|count)$/.test(String(f.id || ''))) return 'valor';
      // ícone em span: símbolo curto, sem letras/dígitos (emoji, ›, +…),
      // círculo numerado (lista de pendentes) ou invólucro de svg
      if(!rotulo && i === 0 && ((texto && texto.length <= 4 &&
         !/[\p{L}\p{N}]/u.test(texto) && !f.temFilhos) ||
         (texto.length <= 2 && /border-radius:\s*50%/.test(f.estilo || '')) ||
         (!texto && f.temFilhos))) return 'ico';
      if(!rotulo){ rotulo = true; return 'rotulo'; }
      return 'valor';
    });
  }
  return { diaIdxDe, inicioSemana, norm, partesDe, equivalencia, faltas,
    dispensada, textoCard, nomeCurto, papeisLinha };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT357A;

(function(){
  if(typeof document === 'undefined') return;

  // ---------- 1) linhas: CSS autossuficiente + classificação ----------
  const CSS = `
/* RC35.7: rótulo nunca em coluna de 20px; valor desce/encurta; altura cresce */
.list-row,.pf-toggle-row,.pi-row{flex-wrap:wrap!important;row-gap:4px;height:auto!important}
.list-row>*,.pf-toggle-row>*,.pi-row>*{min-width:0}
#cfg-vista .cfg-lista .list-row>span:first-child:not(:only-child){flex:0 1 auto;width:auto;height:auto}
.list-row>.mt357-ico,.pf-toggle-row>.mt357-ico,.pi-row>.mt357-ico,.cfg-lista>.btn>.mt357-ico{flex:0 0 20px!important;width:20px!important;height:20px!important;display:inline-flex;align-items:center;justify-content:center}
.list-row>.mt357-ico[style*="50%"]{flex-basis:26px!important;width:26px!important;height:26px!important}
.mt357-ico svg{width:20px!important;height:20px!important;max-width:20px;max-height:20px}
.list-row>.mt357-rotulo,.pf-toggle-row>.mt357-rotulo,.pi-row>.mt357-rotulo,.cfg-lista>.btn>.mt357-rotulo{
  flex:1 1 7.5em!important;width:auto!important;height:auto!important;
  min-width:min(7.5em,100%)!important;color:inherit;line-height:1.3;
  overflow-wrap:break-word;word-break:normal;white-space:normal}
.list-row>.mt357-valor,.pf-toggle-row>.mt357-valor,.pi-row>.mt357-valor,.cfg-lista>.btn>.mt357-valor{
  flex:0 1 auto!important;width:auto!important;height:auto!important;
  max-width:100%;margin-left:auto;text-align:right;line-height:1.3;
  overflow-wrap:break-word;word-break:normal;white-space:normal}
.list-row>.mt357-acao,.pf-toggle-row>.mt357-acao,.pi-row>.mt357-acao,.cfg-lista>.btn>.mt357-acao{flex:0 0 auto!important}
.list-row.danger>.mt357-rotulo{flex:0 1 auto!important;text-align:center}
.cfg-item{flex-wrap:wrap;row-gap:4px;height:auto}
.cfg-item .cfg-txt{flex:1 1 10em;min-width:min(10em,100%)}
.cfg-item .cfg-txt b,.cfg-item .cfg-txt small{white-space:normal;overflow-wrap:break-word}
.pf-grp-h{flex-wrap:wrap;row-gap:4px}
.pf-grp-t{flex:1 1 10em!important;min-width:min(10em,100%)}
.pf-grp-t small{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}
.cfg-lista>.btn{flex-wrap:wrap;row-gap:4px;height:auto!important;white-space:normal;line-height:1.3}
.mod-current{flex-wrap:wrap;row-gap:8px;height:auto}
.mod-current>*{min-width:0}
.mod-current .name,.mod-current .goal{overflow-wrap:break-word}
/* card de falta: explicação inteira, ações claras, sem truncar */
#card-missed{cursor:default}
#card-missed .card-sub{display:block!important;-webkit-line-clamp:unset!important;
  overflow:visible!important;line-height:1.45}
#card-missed .link-mais{display:none!important}
#card-missed .mt357-acoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#card-missed .mt357-acoes .btn{flex:1 1 10em;min-height:40px;padding:8px 12px;
  font-size:13px;white-space:normal;line-height:1.25}`;
  function injetarCSS(){
    if(document.getElementById('mt357a-css')) return;
    const s = document.createElement('style');
    s.id = 'mt357a-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  function classificarLinhas(raiz){
    (raiz || document)
      .querySelectorAll('.list-row,.pf-toggle-row,.pi-row,.cfg-lista>.btn')
      .forEach(linha => {
        const filhos = [...linha.children];
        if(!filhos.length) return;
        const papeis = MT357A.papeisLinha(filhos.map(el => ({
          tag:el.tagName, texto:el.textContent, classes:el.className,
          id:el.id, temFilhos:el.children.length > 0,
          marginAuto:/margin-left:\s*auto/.test(el.getAttribute('style') || ''),
          estilo:el.getAttribute('style') || ''
        })));
        filhos.forEach((el, i) => {
          const alvo = 'mt357-' + papeis[i];
          if(!el.classList.contains(alvo)){
            el.classList.remove('mt357-ico', 'mt357-rotulo',
              'mt357-valor', 'mt357-acao');
            el.classList.add(alvo);
          }
        });
      });
  }

  // 36.54: linhas novas ganham o papel (ícone, rótulo, valor, chave) antes do primeiro quadro; antes a linha aparecia quebrada e se ajeitava
  try{
    ['modal-inner', 'scr-profile'].forEach(id => { const r = document.getElementById(id); if(r) new MutationObserver(M => {
      if(M.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.list-row,.pf-toggle-row,.pi-row,.btn') || n.querySelector('.list-row,.pf-toggle-row,.pi-row'))))) classificarLinhas(r);
    }).observe(r, { childList:true, subtree:true }); });
  }catch(e){}

  // ---------- 2) falta reconciliada + card ----------
  function seriesDaSemana(){
    const out = [];
    try{
      Object.keys(state.progress || {}).forEach(exId => {
        (state.progress[exId] || []).forEach(p => {
          if(p && p.date && p.sets && p.sets.length)
            out.push({ exId, at:+p.date });
        });
      });
    }catch(e){}
    return out;
  }
  function faltasDoModulo(mod){
    if(!mod || !mod.plan) return [];
    if(typeof vacationActive === 'function' && vacationActive()) return [];
    const modKey = (typeof state !== 'undefined' && state.modules &&
      mod === state.modules.lift) ? 'lift'
      : (typeof state !== 'undefined' && state.modules &&
         mod === state.modules.run) ? 'run' : null;
    const ini = MT357A.inicioSemana(Date.now());
    const pulados = ((typeof state !== 'undefined' && state.skips) || [])
      .filter(s => s && +s.at >= ini && (!modKey || s.module === modKey));
    const criado = (typeof planStartTs === 'function' ? planStartTs(mod) : 0) ||
      mod.createdAt || 0;
    const lista = MT357A.faltas(mod.plan.workouts || [], mod.history || [],
      Date.now(), { criadoEm:criado, pulados, modKey,
        backup:(mod.duplaBackup && mod.duplaBackup.workouts) || [],
        series:modKey === 'lift' ? seriesDaSemana() : [] });
    // RC 36: treino planejado dentro de uma pausa (ou antes da volta) não vira dívida de treino
    let corte = 0;
    try{ if(typeof window.mt36CorteFaltas === 'function') corte = window.mt36CorteFaltas(modKey) || 0; }catch(e){}
    if(!corte) return lista;
    const ini0 = MT357A.inicioSemana(Date.now());
    return lista.filter(w => ini0 + (w.dayIdx - 1) * 86400000 >= corte);
  }
  // todos os leitores de falta passam pela reconciliação
  if(typeof window.missedWorkoutsThisWeek === 'function'){
    window.missedWorkoutsThisWeek = function(mod){
      try{ return faltasDoModulo(mod); }catch(e){ return []; }
    };
    try{ missedWorkoutsThisWeek = window.missedWorkoutsThisWeek; }catch(e){}
  }
  function semanaAtual(){ return MT357A.inicioSemana(Date.now()); }
  window.mt357DeixarParaLa = function(){
    try{
      state.ui = state.ui || {};
      state.ui.mt357FaltaDispensada = state.ui.mt357FaltaDispensada || {};
      state.ui.mt357FaltaDispensada[state.active] = semanaAtual();
      if(typeof saveData === 'function') saveData();
    }catch(e){}
    const card = document.getElementById('card-missed');
    if(card) card.classList.add('hidden');
    if(typeof toast === 'function')
      toast('Tudo bem. Não vou repetir esse aviso nesta semana.');
  };
  window.mt357Recuperar = function(){
    try{
      const mod = state.modules[state.active];
      const pend = faltasDoModulo(mod);
      if(!pend.length){
        const card = document.getElementById('card-missed');
        if(card) card.classList.add('hidden');
        return;
      }
      // escolher um, sem obrigação e sem dobrar o treino de hoje
      if(typeof listaPendentes === 'function') listaPendentes(pend);
    }catch(e){}
  };
  function corrigirCardFalta(){
    const card = document.getElementById('card-missed');
    if(!card || typeof state === 'undefined' || !state.modules) return;
    const mod = state.modules[state.active];
    if(!mod || !mod.plan){ card.classList.add('hidden'); return; }
    const pend = faltasDoModulo(mod);
    const dispensada = MT357A.dispensada(
      state.ui && state.ui.mt357FaltaDispensada, semanaAtual(),
      state.active, state.ui && state.ui.missedDismiss);
    if(!pend.length || dispensada){ card.classList.add('hidden'); return; }
    const hoje = MT357A.diaIdxDe(Date.now());
    const temHoje = (mod.plan.workouts || []).some(w => +w.dayIdx === hoje);
    const texto = MT357A.textoCard(pend, temHoje);
    const titulo = document.getElementById('missed-title');
    const msg = document.getElementById('missed-msg');
    if(titulo && titulo.textContent !== texto.titulo)
      titulo.textContent = texto.titulo;
    if(msg){
      msg.classList.remove('clamp2');
      delete msg.dataset.clamp;
      if(msg.textContent !== texto.msg) msg.textContent = texto.msg;
    }
    card.querySelectorAll('.link-mais').forEach(b => b.remove());
    card.onclick = null; // só as ações decidem; tocar no card não cobra
    card.style.cursor = 'default';
    let acoes = card.querySelector('.mt357-acoes');
    if(!acoes){
      acoes = document.createElement('div');
      acoes.className = 'mt357-acoes';
      acoes.innerHTML =
        '<button type="button" class="btn btn-ghost" id="mt357-recuperar" ' +
          'onclick="mt357Recuperar()">Recuperar em outro dia</button>' +
        '<button type="button" class="btn btn-ghost" id="mt357-deixar" ' +
          'onclick="mt357DeixarParaLa()">Deixar para lá</button>';
      const caixa = msg ? msg.parentNode : card;
      caixa.appendChild(acoes);
    }
    const antigo = document.getElementById('missed-dismiss');
    if(antigo) antigo.style.display = 'none';
    card.classList.remove('hidden');
  }

  // ---------- manutenção leve e idempotente ----------
  let agendado = false;
  function manutencao(){
    try{ injetarCSS(); }catch(e){}
    try{ classificarLinhas(document); }catch(e){}
    try{ corrigirCardFalta(); }catch(e){}
  }
  function agendar(){
    if(agendado) return; agendado = true;
    setTimeout(() => { agendado = false; manutencao(); }, 60);
  }
  if(typeof mtGancho === 'function'){
    ['renderHome', 'renderProfile', 'renderSessions', 'goTab', 'cfgIr',
     'cfgRender', 'openModal'].forEach(n => {
      try{ mtGancho(n, { depois(){ agendar(); } }); }catch(e){}
    });
  }
  try{
    if(typeof MutationObserver !== 'undefined' && document.body)
      new MutationObserver(agendar)
        .observe(document.body, { childList:true, subtree:true });
  }catch(e){}
  injetarCSS();
  agendar();
  setTimeout(manutencao, 500);
  window.MT357A = MT357A;
  window.mt357Manutencao = manutencao;
  window.mt357FaltasDoModulo = faltasDoModulo;
})();
