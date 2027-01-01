// =====================================================================
// 992. RC 20 — Musculação: próximo grupo sozinho, ordem pessoal do treino e tempo de treino com pausa
// ---------------------------------------------------------------------
// 1) PRÓXIMO GRUPO SOZINHO: ao SALVAR o registro que completa um grupo (todos os exercícios do grupo registrados
//    hoje), o grupo fecha e o próximo grupo pendente (na ordem da tela) abre, com rolagem suave até ele. Só no
//    salvar de verdade (closeSetLog(true) com séries) — abrir/olhar/cancelar não conta. Nada é bloqueado: a pessoa
//    abre e fecha qualquer grupo (toggleBloco, igual), volta a um concluído e treina na ordem que quiser.
//    Desligável em "Ordem do treino" (state.prefs.treinoAvanco; ligado por padrão).
// 2) ORDEM PESSOAL: "↕ Organizar" na tela do treino abre a lista de grupos e, dentro de cada grupo, os
//    exercícios, com a alça ⠿ (o mesmo arrasto do "Personalizar início"). Salvo em state.treinoOrdem[treino] =
//    { g:[grupos], ex:{ grupo:[ids] } }. É só a ORDEM DE APRESENTAÇÃO: o plano (w.exercises), séries, cargas,
//    histórico, substituições e ids não mudam. Exercício novo/substituído fica no lugar original dele.
//    "Voltar à ordem original" apaga só a ordem salva.
// 3) TEMPO DE TREINO (state.liftSessao, salvo na conta e no aparelho):
//    • começa no momento em que a pessoa abriu o registro do PRIMEIRO exercício salvo do dia (o mesmo instante
//      que a versão anterior usava), ou antes, se ela tocar "Começar agora" (ex.: para contar o aquecimento);
//    • conta direto durante séries, descansos e trocas de exercício (não pausa sozinho por inatividade);
//    • "Pausar"/"Continuar" opcionais; o tempo pausado é descontado. Registrar um exercício com o tempo pausado
//      retoma a contagem (e avisa);
//    • sair da tela, trocar de aba, bloquear o celular ou fechar o app não perde nada: são horários salvos;
//    • no "Salvar treino": duração = tempo contado sem as pausas (history.duration), mais durationTotal e
//      pausaMin. Se passou de 3 h (treino esquecido aberto), o app PERGUNTA qual tempo usar — não decide sozinho;
//    • sessão de outro dia é descartada (o treino não salvo continua como antes).
// =====================================================================
const _tgChave = g => String(g).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/s$/,'');
// grupos do treino na ordem original, com a mesma regra de agrupamento da tela (renderLiftBlocksBase, Beta 37)
function mtTreinoGrupos(w){
  const groups = {}, rotulo = {}, ordem = [];
  ((w && w.exercises) || []).forEach(ex=>{
    const g0 = grupoFicha(ex), k = _tgChave(g0);   // RC 36.43: a mesma função da tela (app.js)
    if(!rotulo[k] || (g0.length > rotulo[k].length && /s$/.test(g0))) rotulo[k] = g0;
    if(!groups[k]){ groups[k] = []; ordem.push(k); } groups[k].push(ex);
  });
  return ordem.map(k=>({ g:rotulo[k], exs:groups[k] }));
}
const _twk = w => String(w.k || w.dayIdx);
function _toOrdem(wk){ return ((state.treinoOrdem || {})[wk]) || null; }
// aplica a ordem salva só aos itens conhecidos; desconhecidos (novos/substituídos) ficam no lugar deles
function _toAplica(lista, salvo, id){
  if(!Array.isArray(salvo) || !salvo.length) return lista;
  const conhecidos = lista.filter(x=>salvo.includes(id(x))).sort((a,b)=>salvo.indexOf(id(a)) - salvo.indexOf(id(b)));
  let k = 0; return lista.map(x=>salvo.includes(id(x)) ? conhecidos[k++] : x);
}
function mtTreinoOrdenado(w){
  const G = mtTreinoGrupos(w), o = _toOrdem(_twk(w)); if(!o) return G;
  // RC 36.43: ordem salva com os nomes antigos dos grupos ("Dorsais", "Reto") continua valendo no grupo atual. O salvo não é apagado.
  const og = Array.isArray(o.g) ? o.g.map(grupoAtual) : o.g, ox = o.ex || {};
  const exs = g => ox[g] || Object.keys(ox).filter(k=>grupoAtual(k) === g).reduce((a,k)=>a.concat(ox[k]), []);
  return _toAplica(G, og, x=>x.g).map(x=>({ g:x.g, exs:_toAplica(x.exs, exs(x.g), e=>e.id) }));
}
function _tgHoje(){ const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); }
function _tgExFeito(ex){
  const h = _tgHoje();
  if((state.progress[ex.id] || []).some(p=>{ const d = new Date(p.date); d.setHours(0,0,0,0); return !p.sid && d.getTime() === h && p.sets && p.sets.length > 0; })) return true;
  try{ return !!(typeof curSessionDoneEntry !== 'undefined' && curSessionDoneEntry && (curSessionDoneEntry.exercisesDone || []).some(e=>e.id === ex.id)); }catch(e){ return false; }
}
const _tgGrupoFeito = grp => grp.exs.length > 0 && grp.exs.every(_tgExFeito);
function _tgTreinoDoEx(exId){
  const L = state.modules.lift; if(!L || !L.plan) return null;
  let w = null; try{ w = currentSelectedWorkout(L); }catch(e){}
  if(w && (w.exercises || []).some(e=>e.id === exId)) return w;
  return (L.plan.workouts || []).find(x=>(x.exercises || []).some(e=>e.id === exId)) || null;
}

// ---------- tempo de treino ----------
function _tsDia(){ try{ return chaveDia(new Date()); }catch(e){ const d = new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; } }
function mtSessao(){
  const s = state.liftSessao; if(!s) return null;
  if(s.dia !== _tsDia() || !(s.inicio > 0)){ state.liftSessao = null; return null; }
  if(!Array.isArray(s.pausas)) s.pausas = [];
  return s;
}
function mtSessaoIniciar(wk, inicio, origem){
  const s = mtSessao(); if(s) return s;
  const agora = Date.now(), t = (inicio > 0 && inicio <= agora && _tsDiaDe(inicio) === _tsDia()) ? inicio : agora;
  state.liftSessao = { dia:_tsDia(), wk:String(wk || ''), inicio:t, pausas:[], pausadoDesde:null, origem:origem || 'registro' };
  saveData(); _tsAtualiza(); return state.liftSessao;
}
function _tsDiaDe(ms){ try{ return chaveDia(new Date(ms)); }catch(e){ return ''; } }
function mtSessaoTempos(s, agora){
  agora = agora || Date.now();
  const total = Math.max(0, agora - s.inicio);
  const pausa = (s.pausas || []).reduce((t,p)=>t + Math.max(0, (p.ate||0) - (p.de||0)), 0) + (s.pausadoDesde ? Math.max(0, agora - s.pausadoDesde) : 0);
  return { total, pausa, efetivo:Math.max(0, total - pausa) };
}
function mtSessaoPausar(){ const s = mtSessao(); if(!s || s.pausadoDesde) return; s.pausadoDesde = Date.now(); saveData(); _tsAtualiza(); toast('⏸ Tempo do treino pausado'); }
function mtSessaoContinuar(silencioso){ const s = mtSessao(); if(!s || !s.pausadoDesde) return; s.pausas.push({ de:s.pausadoDesde, ate:Date.now() }); s.pausadoDesde = null; saveData(); _tsAtualiza(); if(!silencioso) toast('▶ Tempo do treino retomado'); }
function mtSessaoComecar(wk){ mtSessaoIniciar(wk, Date.now(), 'manual'); toast('⏱ Tempo do treino começou'); }
function _tsFmt(ms){ const m = Math.floor(ms/60000), h = Math.floor(m/60), mm = m % 60, ss = Math.floor(ms/1000) % 60; return h ? `${h}h ${String(mm).padStart(2,'0')}m` : `${mm}m ${String(ss).padStart(2,'0')}s`; }   // "14m 02s" (não parece hora do dia)
const _tsMin = ms => { const m = Math.round(ms/60000); return m >= 60 ? `${Math.floor(m/60)}h${String(m%60).padStart(2,'0')}` : `${m} min`; };
function _mtTreinoBarra(w){
  const wk = _twk(w), s = mtSessao();
  let tempo;
  if(!s) tempo = `<span class="trc-t"><span class="trc-ico">⏱</span><span><b>Tempo de treino</b><small>começa ao registrar o primeiro exercício</small></span></span>
      <button type="button" class="trc-b" onclick="mtSessaoComecar('${wk}')">Começar agora</button>`;
  else if(s.pausadoDesde) tempo = `<span class="trc-t trc-pausa"><span class="trc-ico">⏸</span><span><b id="trc-v">${_tsFmt(mtSessaoTempos(s).efetivo)}</b><small>pausado</small></span></span>
      <button type="button" class="trc-b trc-prim" onclick="mtSessaoContinuar()">Continuar</button>`;
  else tempo = `<span class="trc-t trc-on"><span class="trc-ico">⏱</span><span><b id="trc-v">${_tsFmt(mtSessaoTempos(s).efetivo)}</b><small>em treino</small></span></span>
      <button type="button" class="trc-b" onclick="mtSessaoPausar()">Pausar</button>`;
  return `<div class="trc" id="trc">${tempo}<button type="button" class="trc-b trc-org" onclick="mtTreinoOrganizar('${wk}')" aria-label="Organizar a ordem do treino">↕ Organizar</button></div>`;
}
function _tsAtualiza(){
  const el = document.getElementById('trc'); if(!el) return;
  try{ const L = state.modules.lift; const w = currentSelectedWorkout(L); if(w) el.outerHTML = _mtTreinoBarra(w); }catch(e){}
}
if(!window.__tsInt) window.__tsInt = setInterval(()=>{
  try{ if(document.hidden) return; const v = document.getElementById('trc-v'); const s = state && mtSessao(); if(v && s && !s.pausadoDesde) v.textContent = _tsFmt(mtSessaoTempos(s).efetivo); }catch(e){}
}, 1000);

// ---------- a tela do treino: ordem pessoal + barra de tempo ----------
if(typeof window.renderLiftBlocksBase === 'function'){
  const _rlbRC20 = window.renderLiftBlocksBase;
  window.renderLiftBlocksBase = function(w){
    try{
      if(w && Array.isArray(w.exercises) && w.exercises.length){
        const G = mtTreinoOrdenado(w);
        const w2 = Object.assign({}, w, { exercises:G.reduce((a,x)=>a.concat(x.exs), []) });   // cópia: o plano não muda
        return _mtTreinoBarra(w) + _rlbRC20.call(this, w2);
      }
    }catch(e){ console.log('treino (ordem):', e); }
    return _rlbRC20.apply(this, arguments);
  };
}

// ---------- registrar: começa o tempo e abre o próximo grupo ----------
mtGancho('openSetLog', { depois(){ try{ if(typeof curLog !== 'undefined' && curLog && curLog.entry) curLog.__jaFeito = (curLog.entry.sets || []).length > 0; }catch(e){} try{ const s = mtSessao(); if(s && s.pausadoDesde){ mtSessaoContinuar(true); toast('▶ Tempo do treino retomado'); } }catch(e){} } });
mtGancho('closeSetLog', {
  antes(save){
    window.__tgCSL = null;
    try{
      if(!save || typeof curLog === 'undefined' || !curLog) return;
      const w = _tgTreinoDoEx(curLog.exId);
      const c = { exId:curLog.exId, entry:curLog.entry, abriuEm:curLog.entry && curLog.entry.date, w };
      // o grupo já estava completo ANTES deste registro? (o exercício aberto conta como feito só se já tinha
      // séries salvas quando o registro foi aberto — as séries digitadas agora ainda não foram salvas)
      if(w){ const G = mtTreinoOrdenado(w), gi = G.findIndex(x=>x.exs.some(e=>e.id === curLog.exId)); if(gi >= 0){ c.g = G[gi].g; c.antes = G[gi].exs.every(e=>e.id === curLog.exId ? !!curLog.__jaFeito : _tgExFeito(e)); } }
      window.__tgCSL = c;
    }catch(e){}
  },
  depois(save){
    const c = window.__tgCSL; window.__tgCSL = null;
    if(!save || curLog || !c || !c.entry || !(c.entry.sets || []).length) return;   // só registro salvo de verdade
    try{ mtSessaoIniciar(c.w ? _twk(c.w) : '', c.abriuEm, 'registro'); }catch(e){}
    try{
      if(!c.w || c.g == null || c.antes || (state.prefs && state.prefs.treinoAvanco === false)) return;
      const G = mtTreinoOrdenado(c.w), gi = G.findIndex(x=>x.g === c.g);
      if(gi < 0 || !_tgGrupoFeito(G[gi])) return;
      let prox = -1;
      for(let i = 1; i < G.length; i++){ const j = (gi + i) % G.length; if(!_tgGrupoFeito(G[j])){ prox = j; break; } }
      const wk = _twk(c.w); window.__blocosAbertos = window.__blocosAbertos || {};
      G.forEach(x=>{ if(window.__blocosAbertos[wk+'|'+x.g] === undefined) window.__blocosAbertos[wk+'|'+x.g] = false; });   // o que a pessoa abriu continua aberto
      window.__blocosAbertos[wk+'|'+c.g] = false;
      if(prox >= 0) window.__blocosAbertos[wk+'|'+G[prox].g] = true;
      if(state.ui && state.ui.tab === 'sessions') renderSessions();
      if(prox >= 0){
        toast(`✅ ${c.g} concluído · seguindo para ${G[prox].g}`);
        const nome = G[prox].g;
        requestAnimationFrame(()=>{ try{
          const bl = [...document.querySelectorAll('#session-detail-slot .block')].find(b=>{ const n = b.querySelector('.block-name'); return n && n.childNodes[0] && String(n.childNodes[0].textContent).trim() === nome; });
          if(!bl) return; const reduz = !(typeof mtMovimentoOk === 'function' ? mtMovimentoOk() : true);
          bl.scrollIntoView({ behavior:reduz ? 'auto' : 'smooth', block:'start' });
          bl.classList.add('tg-prox'); setTimeout(()=>bl.classList.remove('tg-prox'), 1600);
        }catch(e){} });
      }
    }catch(e){ console.log('treino (próximo grupo):', e); }
  }
});

// ---------- salvar treino: duração pelo tempo contado (e pergunta se ficou aberto demais) ----------
const MT_TS_LONGO = 3*3600000;
mtGancho('finishLiftWorkout', { depois(){
  try{
    window.__mtDurEscolha = null;
    const s = mtSessao(), mi = document.getElementById('modal-inner'); if(!s || !mi || !document.querySelector('#modal-back.on')) return;
    const bt = [...mi.querySelectorAll('.btn-primary')].pop(); if(!bt || mi.querySelector('.ts-res')) return;
    const T = mtSessaoTempos(s);
    let html = `<div class="ts-res"><div class="ts-l"><span>Tempo de treino</span><b>${_tsMin(T.efetivo)}</b></div>`;
    if(T.pausa >= 60000) html += `<div class="ts-l ts-sub"><span>Sessão completa</span><span>${_tsMin(T.total)} · ${_tsMin(T.pausa)} em pausa</span></div>`;
    if(T.efetivo > MT_TS_LONGO){
      let plano = 0; try{ const w = (state.modules.lift.plan.workouts || []).find(x=>_twk(x) === s.wk) || currentSelectedWorkout(state.modules.lift); plano = (w && w.duration) || 0; }catch(e){}
      window.__mtDurEscolha = null;
      html += `<div class="ts-longo"><b>O treino ficou aberto por ${_tsMin(T.efetivo)}.</b> Qual tempo salvar?
        <div class="ts-op" role="radiogroup">
          <button type="button" class="ts-c on" data-v="medido" onclick="mtTsEscolhe(this)">${_tsMin(T.efetivo)} (contado)</button>
          ${plano ? `<button type="button" class="ts-c" data-v="plano" onclick="mtTsEscolhe(this)">${plano} min (previsto)</button>` : ''}
          <label class="ts-c ts-outro">Outro: <input type="number" min="1" max="600" inputmode="numeric" id="ts-min" placeholder="min" oninput="mtTsEscolhe(this)"></label>
        </div></div>`;
    }
    html += `</div>`;
    bt.insertAdjacentHTML('beforebegin', html);
  }catch(e){ console.log('treino (tempo):', e); }
}});
function mtTsEscolhe(el){
  document.querySelectorAll('.ts-op .ts-c').forEach(b=>b.classList.remove('on'));
  if(el.tagName === 'INPUT'){ const v = Math.round(+el.value); el.closest('.ts-c').classList.add('on'); window.__mtDurEscolha = v > 0 ? Math.min(600, v) : null; return; }
  el.classList.add('on'); window.__mtDurEscolha = el.dataset.v === 'plano' ? 'plano' : null;
}
if(typeof window.confirmLiftWorkout === 'function'){
  const _clwRC20 = window.confirmLiftWorkout;
  window.confirmLiftWorkout = function(k){
    const mod = state.modules.lift, n0 = ((mod && mod.history) || []).length;
    const s = mtSessao(), T = s ? mtSessaoTempos(s) : null, escolha = window.__mtDurEscolha; window.__mtDurEscolha = null;
    const r = _clwRC20.apply(this, arguments);
    try{
      const h = (mod && mod.history) || [];
      if(h.length > n0 && T){
        const e = h[h.length - 1];
        let min = Math.max(1, Math.round(T.efetivo / 60000));
        if(escolha === 'plano') min = e.plannedDuration || e.duration;
        else if(typeof escolha === 'number' && escolha > 0) min = escolha;
        e.duration = min; e.durationTotal = Math.max(min, Math.round(T.total / 60000));
        if(T.pausa >= 60000) e.pausaMin = Math.round(T.pausa / 60000);
        e.tempoFonte = (escolha != null) ? 'aluno' : 'cronometro';
        state.liftSessao = null; saveData();
      }
    }catch(e){ console.log('treino (salvar tempo):', e); }
    return r;
  };
}

// ---------- janela "Ordem do treino" ----------
function mtTreinoOrganizar(wk){
  const L = state.modules.lift; const w = ((L && L.plan && L.plan.workouts) || []).find(x=>_twk(x) === String(wk)); if(!w) return;
  const G = mtTreinoOrdenado(w), alca = typeof PI_ALCA === 'string' ? PI_ALCA : '';
  const linha = (id, nome, sub)=>`<div class="pi-row" data-ordem="${mtEsc(id)}">${alca}<span class="pi-txt"><b>${mtEsc(nome)}</b>${sub ? `<small>${mtEsc(sub)}</small>` : ''}</span></div>`;
  $('modal-inner').classList.remove('modal-video');
  $('modal-inner').innerHTML = `<h3>↕ Ordem do treino ${mtEsc(w.k || '')}</h3>
    <p class="mt-muted" style="margin:0 0 10px;font-size:12px;line-height:1.5">Arraste pela alça <b>⠿</b>. Vale só para você e só muda a ordem na tela: o plano, as séries, as cargas e o histórico continuam iguais.</p>
    <div class="arq-sub">Grupos</div>
    <div class="card pi-lista" data-grupo="treino" data-tipo="g" data-wk="${mtEsc(wk)}">${G.map(x=>linha(x.g, x.g, `${x.exs.length} ${x.exs.length === 1 ? 'exercício' : 'exercícios'}`)).join('')}</div>
    ${G.filter(x=>x.exs.length > 1).map(x=>`<div class="arq-sub">${mtEsc(x.g)}</div><div class="card pi-lista" data-grupo="treino" data-tipo="ex" data-g="${mtEsc(x.g)}" data-wk="${mtEsc(wk)}">${x.exs.map(e=>linha(e.id, e.name || e.id, e.sets ? `${e.sets} séries` : '')).join('')}</div>`).join('')}
    <div class="card pi-lista" style="margin-top:12px"><label class="pi-row"><span class="pi-txt"><b>Abrir o próximo grupo sozinho</b><small>Quando você salva o último exercício de um grupo. Você continua abrindo qualquer grupo quando quiser.</small></span>
      <input type="checkbox" class="pi-sw" ${(state.prefs && state.prefs.treinoAvanco === false) ? '' : 'checked'} onchange="mtTreinoAvancoPref(this.checked)"></label></div>
    <button type="button" class="btn btn-ghost btn-block" style="margin-top:12px" onclick="mtTreinoOrdemPadrao('${mtEsc(wk)}')">Voltar à ordem original</button>
    <button type="button" class="btn btn-primary btn-block" style="margin-top:8px" onclick="closeModal();if(state.ui.tab==='sessions')renderSessions()">Pronto</button>`;
  $('modal-back').classList.add('on');
  if(typeof _piArrasto === 'function') document.querySelectorAll('#modal-inner .pi-lista[data-grupo="treino"]').forEach(l=>_piArrasto(l));
}
if(typeof window._piSalvaOrdem === 'function'){
  const _piSalvaRC20 = window._piSalvaOrdem;
  window._piSalvaOrdem = function(lista){
    if(!lista || lista.dataset.grupo !== 'treino') return _piSalvaRC20.apply(this, arguments);
    const wk = lista.dataset.wk, ks = [...lista.querySelectorAll('[data-ordem]')].map(r=>r.dataset.ordem);
    state.treinoOrdem = state.treinoOrdem || {}; const o = state.treinoOrdem[wk] = state.treinoOrdem[wk] || {};
    if(lista.dataset.tipo === 'g') o.g = ks; else { o.ex = o.ex || {}; o.ex[lista.dataset.g] = ks; }
    saveData(); if(state.ui && state.ui.tab === 'sessions') renderSessions();
  };
}
function mtTreinoOrdemPadrao(wk){
  if(state.treinoOrdem){ delete state.treinoOrdem[wk]; saveData(); }
  toast('Ordem original do treino'); mtTreinoOrganizar(wk); if(state.ui && state.ui.tab === 'sessions') renderSessions();
}
function mtTreinoAvancoPref(v){ state.prefs = state.prefs || {}; state.prefs.treinoAvanco = !!v; saveData(); }

(function(){ if(document.getElementById('rc20-treino-css')) return; const s = document.createElement('style'); s.id = 'rc20-treino-css';
s.textContent = `
.trc{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:2px 0 12px;padding:10px 12px;border-radius:16px;background:var(--surface,rgba(255,255,255,.04));border:1px solid var(--border,rgba(255,255,255,.08))}
.trc-t{display:flex;align-items:center;gap:10px;flex:1 1 150px;min-width:0}
.trc-t>span:last-child{display:grid;line-height:1.2;min-width:0}
.trc-t b{font-size:16px;font-variant-numeric:tabular-nums}
.trc-t small{font-size:12px;color:var(--text-dim)}
.trc-ico{font-size:18px;width:24px;text-align:center}
.trc-on b{color:var(--primary-2,var(--primary))}
.trc-pausa b{color:var(--text-dim)}
.trc-b{min-height:38px;padding:7px 12px;border-radius:999px;border:1px solid var(--border,rgba(255,255,255,.14));background:transparent;color:var(--text);font:700 12.5px/1 Outfit,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.trc-prim{background:var(--cheio,var(--primary));border-color:var(--primary);color:var(--on-primary,#fff)}
.trc-org{margin-left:auto}
.block.tg-prox>.block-head{box-shadow:0 0 0 2px color-mix(in srgb,var(--primary) 60%,transparent) inset;transition:box-shadow .3s}
.ts-res{margin:12px 0 4px;padding:10px 12px;border-radius:12px;background:var(--surface,rgba(255,255,255,.04));display:grid;gap:4px}
.ts-l{display:flex;justify-content:space-between;gap:8px;font-size:13px}
.ts-l b{font-size:16px}
.ts-sub{font-size:12px;color:var(--text-dim)}
.ts-longo{margin-top:8px;font-size:13px;line-height:1.45}
.ts-op{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.ts-c{min-height:36px;padding:6px 10px;border-radius:12px;border:1px solid var(--border,rgba(255,255,255,.14));background:transparent;color:var(--text);font:600 12.5px/1.2 Outfit,system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.ts-c.on{border-color:var(--primary);box-shadow:0 0 0 1px var(--primary) inset}
.ts-outro input{width:64px;min-height:28px;border-radius:8px;border:1px solid var(--border,rgba(255,255,255,.2));background:transparent;color:var(--text);padding:2px 6px}
`; document.head.appendChild(s); })();
Object.assign(window, { mtTreinoGrupos, mtTreinoOrdenado, mtSessao, mtSessaoIniciar, mtSessaoTempos, mtSessaoPausar, mtSessaoContinuar, mtSessaoComecar, mtTreinoOrganizar, mtTreinoOrdemPadrao, mtTreinoAvancoPref, mtTsEscolhe });
