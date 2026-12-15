// =====================================================================
// 998. RC 23 — Ficha assistida (Premium): o app PROPÕE, mostra o antes e o depois, e só aplica com o toque
// ---------------------------------------------------------------------
// Vale para quem usa Minha ficha (plan.ficha). Nada muda sozinho: cada sugestão tem "Aplicar", "Agora não"
// (volta em 7 dias) e "Não sugerir isso". Toda mudança aplicada fica no histórico da ficha (plan.fichaLog, até
// 20) com "Desfazer a última mudança".
// Sugestões (só com dado registrado):
//   • trocar   — exercício da ficha com a mesma melhor série em 4 treinos seguidos (14+ dias; mesma regra de
//                "cargas paradas"): propõe uma variação do mesmo grupo e da mesma região (catálogo), mantendo
//                séries, repetições, descanso e bi-set. Não sugere com recuperação ruim (o problema é descanso).
//   • recuperar— 6+ semanas EFETIVAS de treino (RC 24: semanas paradas não contam; pausa de 10+ dias zera) sem semana de recuperação: propõe 7 dias com 1 série a menos em cada
//                exercício (mínimo 1). Volta sozinha no fim; dá para encerrar antes. Não mexe na ficha salva.
//   • renovar  — ficha igual há 8+ semanas EFETIVAS de treino (RC 24): propõe trocar o ÚLTIMO exercício de cada treino (o acessório) por
//                uma variação. Os principais ficam.
//   • equilibrio— a ficha tem Peito mas não Costas (ou o contrário), ou não tem Pernas: aponta o que falta e
//                abre a ficha (não escolhe por você).
// Onde aparece: Treinos › Meu plano (cartão "Sugestões para a sua ficha") e o Meta Assistente (observação
// "ficha", que respeita a Iniciativa do assistente). No Básico, o cartão mostra QUANTAS sugestões existem e
// o que é o recurso (sem aplicar).
// =====================================================================
MT_RECURSOS.fichaAssistida = { nome:'Ficha assistida (sugestões com antes e depois)', desc:'O app acompanha a sua ficha e propõe trocas, semana de recuperação e renovação — você aprova cada uma.' };
const FA_DIA = 86400000;
function _faP(){ return (state.modules.lift && state.modules.lift.plan) || null; }
function _faCfg(){ const P = _faP(); if(!P) return { adiadas:{}, nunca:{} }; P.fichaAssist = P.fichaAssist || { adiadas:{}, nunca:{} }; P.fichaAssist.adiadas = P.fichaAssist.adiadas || {}; P.fichaAssist.nunca = P.fichaAssist.nunca || {}; return P.fichaAssist; }
function _faBancoAcha(id){ for(const c of EX_BANK){ const x = (c.items||[]).find(i=>slug(i.name) === id); if(x) return { item:x, grupo:c.name }; } return null; }
function _faEquipUser(){ try{ const e = state.modules.lift.setup && state.modules.lift.setup.equip; return Array.isArray(e) ? e : (e ? [e] : []); }catch(e){ return []; } }
// variação: mesmo grupo, mesma região (primeira palavra do "sub"), equipamento compatível, fora do treino
function mtFaVariacao(ex, treino, evitar){
  const grupo = ex.part || (_faBancoAcha(ex.id) || {}).grupo; const c = EX_BANK.find(g=>g.name === grupo); if(!c) return null;
  const usados = new Set([...(treino.exercises||[]).map(e=>e.id), ...(evitar||[])]);
  const reg = String(ex.sub||'').split(/[ (/]/)[0].toLowerCase();
  const eqU = _faEquipUser(); const eqEx = ex.equip || [];
  const iso = ex.unit === 'tempo'; const mov = String(ex.name||'').split(' ')[0].toLowerCase();
  const cands = (c.items||[]).map(i=>({ i, id:slug(i.name) })).filter(o=>!usados.has(o.id) && !!o.i.iso === iso)
    .map(o=>{ let s = 0; const sub = String(o.i.sub||'').toLowerCase();
      if(reg && sub.startsWith(reg)) s += 3; if(mov && o.i.name.split(' ')[0].toLowerCase() === mov) s += 4;   /* mesmo movimento (Rosca → Rosca Martelo) */ if((o.i.equip||[]).some(q=>eqEx.includes(q))) s += 2; if(eqU.length && (o.i.equip||[]).some(q=>eqU.includes(q))) s += 1;
      return Object.assign(o, { s }); })
    .filter(o=>!eqEx.length || (o.i.equip||[]).some(q=>eqEx.includes(q)) || (eqU.length && (o.i.equip||[]).some(q=>eqU.includes(q))))
    .sort((a,b)=>b.s - a.s || a.i.name.localeCompare(b.i.name));
  const o = cands[0]; if(!o) return null;
  return Object.assign({}, ex, { id:o.id, name:o.i.name, sub:o.i.sub || grupo, equip:o.i.equip || eqEx });
}
function _faSemanasDesde(t){ return t ? Math.floor((Date.now() - t) / (7*FA_DIA)) : 0; }
// RC 24: semanas EFETIVAS de treino — semanas (seg–dom) com pelo menos 1 sessão de musculação desde t. Semanas
// paradas não contam. Para a recuperação, uma pausa de 10+ dias sem musculação já funciona como descanso: a
// contagem recomeça depois dela (pausa = recuperação; não se propõe outra logo na volta).
function _faHistLift(){ return (((state.modules.lift||{}).history)||[]).filter(h=>h && +h.at).slice().sort((a,b)=>a.at - b.at); }
function mtFaSemanasEfetivas(t, pausaZera){
  let ini = t || 0; const H = _faHistLift().filter(h=>h.at >= ini);
  if(pausaZera){ let ant = ini; H.forEach(h=>{ if(h.at - ant >= 10*FA_DIA) ini = h.at; ant = h.at; }); if(Date.now() - ant >= 10*FA_DIA) return { n:0, desde:Date.now(), parado:true }; }
  const sem = new Set(H.filter(h=>h.at >= ini).map(h=>mtSemanaIni(h.at)));
  return { n: sem.size, desde: ini, parado:false };
}
function _faUltimo(tipo){ const P = _faP(); const L = (P && P.fichaLog) || []; for(let i = L.length - 1; i >= 0; i--) if(L[i].tipo === tipo) return L[i].em; return 0; }
function _faRecRuim(){ try{ const R = mtProntidao(); return R.tem && R.nivel !== 'boa'; }catch(e){ return false; } }
// ---------- sugestões ----------
function mtFichaSugestoes(){
  const P = _faP(); if(!P || !P.ficha) return [];
  const cfg = _faCfg(); const out = [];
  const W = (P.workouts||[]).filter(w=>!w.cali);
  // trocar (exercício parado)
  if(!_faRecRuim()){
    let paradas = []; try{ paradas = mtMaCargasParadas(); }catch(e){}
    paradas.forEach(x=>{
      const w = W.find(w=>w.exercises.some(e=>e.id === x.id)); if(!w) return;
      const ex = w.exercises.find(e=>e.id === x.id); const novo = mtFaVariacao(ex, w); if(!novo) return;
      out.push({ id:'trocar_' + x.id, tipo:'trocar', w:w.k, exId:x.id, novo,
        titulo:`Trocar ${ex.name}`, porque:`A sua melhor série está em ${x.best} há ${x.n} treinos (desde ${new Date(x.desde).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })}). Uma variação do mesmo movimento costuma destravar a evolução.`,
        antes:[`${w.k}: ${ex.name} — ${ex.sets} × ${ex.reps}`], depois:[`${w.k}: ${novo.name} — ${novo.sets} × ${novo.reps}`] });
    });
  }
  const desde = Math.max(P.fichaEm || 0, _faUltimo('recuperar'));
  const ER = mtFaSemanasEfetivas(desde, true);
  // semana de recuperação: 6 semanas EFETIVAS de treino desde a ficha/última recuperação, sem pausa de 10+ dias no meio
  if(!(P.fichaAjuste && P.fichaAjuste.ate > Date.now()) && ER.n >= 6){
    out.push({ id:'recuperar_' + mtSemanaIni(Date.now()), tipo:'recuperar',
      titulo:'Semana de recuperação', porque:`Foram ${ER.n} semanas com treino desde ${new Date(ER.desde).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })}, sem uma semana mais leve nem pausa. Reduzir o volume por 7 dias ajuda o corpo a absorver o treino e voltar mais forte.`,
      antes:W.slice(0,3).map(w=>`${w.k}: ${w.exercises.reduce((s,e)=>s + (+e.sets||0), 0)} séries`), depois:W.slice(0,3).map(w=>`${w.k}: ${w.exercises.reduce((s,e)=>s + Math.max(1, (+e.sets||0) - 1), 0)} séries (7 dias, depois volta)`) });
  }
  // renovar acessórios
  const desdeR = Math.max(P.fichaEm || 0, _faUltimo('renovar'), _faUltimo('trocar'));
  const EN = mtFaSemanasEfetivas(desdeR, false);   // pausas não zeram, só não contam
  if(EN.n >= 8){
    const trocas = []; const evitar = [];
    W.forEach(w=>{ const L = w.exercises; if(L.length < 3) return; const i = L.length - 1; if(L[i-1] && L[i-1].biset) return;
      const novo = mtFaVariacao(L[i], w, evitar); if(novo){ evitar.push(novo.id); trocas.push({ w:w.k, exId:L[i].id, novo, nomeAntes:L[i].name }); } });
    if(trocas.length) out.push({ id:'renovar_' + mtSemanaIni(Date.now()), tipo:'renovar', trocas,
      titulo:'Renovar os acessórios', porque:`A ficha está igual há ${EN.n} semanas de treino (semanas paradas não contam). Trocar só o último exercício de cada treino traz estímulo novo sem perder os principais.`,
      antes:trocas.map(t=>`${t.w}: ${t.nomeAntes}`), depois:trocas.map(t=>`${t.w}: ${t.novo.name}`) });
  }
  // equilíbrio
  const series = {}; W.forEach(w=>w.exercises.forEach(e=>{ series[e.part] = (series[e.part]||0) + (+e.sets||0); }));
  const falta = [];
  if(series['Peito'] && !series['Costas']) falta.push('Costas');
  if(series['Costas'] && !series['Peito']) falta.push('Peito');
  if(!series['Pernas'] && !series['Glúteos']) falta.push('Pernas');
  if(falta.length) out.push({ id:'equilibrio_' + falta.join('_'), tipo:'equilibrio', falta,
    titulo:`Sua ficha não tem ${falta.join(' nem ')}`, porque: falta.includes('Pernas') ? 'Treinar só a parte de cima deixa o corpo desproporcional e perde o maior ganho de força e gasto calórico, que vem das pernas.' : 'Peito e costas trabalham juntos: treinar um sem o outro puxa os ombros para a frente com o tempo.',
    antes:[], depois:[] });
  const agora = Date.now();
  return out.filter(s=>!cfg.nunca[s.tipo] && !(cfg.adiadas[s.id] > agora));
}
// ---------- aplicar / adiar / desfazer ----------
function _faLog(tipo, desc){ const P = _faP(); P.fichaLog = P.fichaLog || []; P.fichaLog.push({ em:Date.now(), tipo, desc, antes:JSON.parse(JSON.stringify(P.workouts)), ajuste: P.fichaAjuste ? JSON.parse(JSON.stringify(P.fichaAjuste)) : null }); if(P.fichaLog.length > 20) P.fichaLog.splice(0, P.fichaLog.length - 20); }
function _faTroca(w, exId, novo){ const L = w.exercises; const i = L.findIndex(e=>e.id === exId); if(i < 0) return false; const bi = L[i].biset; L[i] = Object.assign({}, novo); if(bi) L[i].biset = true; else delete L[i].biset; return true; }
function mtFichaAplicar(id){
  if(!mtTem('fichaAssistida')) return mtPremiumAviso('fichaAssistida');
  const s = mtFichaSugestoes().find(x=>x.id === id); const P = _faP(); if(!s || !P) return false;
  if(s.tipo === 'equilibrio'){ try{ closeAssistant(); }catch(e){} try{ closeModal(); }catch(e){} mtFichaAbrir(); return true; }
  _faLog(s.tipo, s.titulo);
  if(s.tipo === 'trocar'){ const w = P.workouts.find(w=>w.k === s.w); if(!w || !_faTroca(w, s.exId, s.novo)) return false; }
  else if(s.tipo === 'renovar'){ s.trocas.forEach(t=>{ const w = P.workouts.find(w=>w.k === t.w); if(w) _faTroca(w, t.exId, t.novo); }); }
  else if(s.tipo === 'recuperar'){ P.fichaAjuste = { tipo:'recuperar', de:Date.now(), ate:Date.now() + 7*FA_DIA }; }
  P.workouts.forEach(w=>{ w.parts = [...new Set(w.exercises.map(e=>e.part).filter(Boolean))]; });
  state.fichaSalva = JSON.parse(JSON.stringify(P.workouts));
  saveData();
  toast(s.tipo === 'recuperar' ? '🌿 Semana de recuperação até ' + new Date(P.fichaAjuste.ate).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) + '.' : '✅ Ficha atualizada. Dá para desfazer em Minha ficha.');
  _faRedesenha(); _faTelaMontagem(s); return true;
}
// a mesma tela de montagem do plano (Metamorfose) mostra o que mudou — a mudança já está salva antes dela
function _faTelaMontagem(s){
  try{
    if(typeof runBuildingScreen !== 'function' || window.__faSemTela) return;
    const passo = s.tipo === 'recuperar' ? { emo:'📊', txt:'1 série a menos em cada exercício por 7 dias' }
      : s.tipo === 'renovar' ? { emo:'🏋️', txt:`Trocando ${s.trocas.length} ${s.trocas.length === 1 ? 'acessório' : 'acessórios'}` }
      : { emo:'🏋️', txt:`${s.depois[0] || 'Trocando o exercício'}` };
    runBuildingScreen('lift', [{ emo:'🧩', txt:'Conferindo seus últimos registros' }, passo, { emo:'✅', txt:'Sua ficha está atualizada' }], ()=>{ try{ _faRedesenha(); }catch(e){} });
  }catch(e){ console.log('ficha assistida (tela):', e); }
}
function mtFichaAdiar(id){ _faCfg().adiadas[id] = Date.now() + 7*FA_DIA; saveData(); _faRedesenha(); }
function mtFichaNunca(tipo){ _faCfg().nunca[tipo] = true; saveData(); toast('Combinado: não sugiro mais isso. Dá para reativar em Minha ficha.'); _faRedesenha(); }
function mtFichaDesfazer(){
  const P = _faP(); const L = (P && P.fichaLog) || []; const u = L.pop(); if(!u) return false;
  P.workouts = u.antes; if(u.ajuste) P.fichaAjuste = u.ajuste; else delete P.fichaAjuste;
  state.fichaSalva = JSON.parse(JSON.stringify(P.workouts)); saveData(); toast('↩️ Desfeito: ' + u.desc + '.'); _faRedesenha(); return true;
}
function mtFichaReativa(){ const c = _faCfg(); c.nunca = {}; c.adiadas = {}; saveData(); _faRedesenha(); }
function mtFichaEncerraRecuperacao(){ const P = _faP(); if(P && P.fichaAjuste){ delete P.fichaAjuste; saveData(); toast('Semana de recuperação encerrada.'); _faRedesenha(); } }
function _faRedesenha(){ try{ if(document.getElementById('fa-card')) { document.getElementById('fa-card').remove(); renderPlan(); } }catch(e){} try{ if(document.querySelector('#fc')) _fcTela(); }catch(e){} try{ if(state.ui && state.ui.tab === 'sessions') renderSessions(); }catch(e){} }
// ---------- semana de recuperação: 1 série a menos (só a exibição/plano do dia; a ficha salva não muda) ----------
if(typeof window.seriesPlanejadas === 'function'){
  const _spFA = window.seriesPlanejadas;
  window.seriesPlanejadas = function(exId){
    const n = _spFA.apply(this, arguments);
    try{ const P = _faP(); if(P && P.ficha && P.fichaAjuste && P.fichaAjuste.ate > Date.now() && typeof n === 'number') return Math.max(1, n - 1); }catch(e){}
    return n;
  };
}
if(typeof window.renderExerciseCard === 'function'){
  const _rexFA = window.renderExerciseCard;
  window.renderExerciseCard = function(ex){
    try{ const P = _faP(); if(ex && P && P.ficha && P.fichaAjuste && P.fichaAjuste.ate > Date.now()){ const a = [...arguments]; a[0] = Object.assign({}, ex, { sets: Math.max(1, (+ex.sets||1) - 1) }); return _rexFA.apply(this, a); } }catch(e){}
    return _rexFA.apply(this, arguments);
  };
}
mtGancho('renderSessions', { depois(){
  try{
    const P = _faP(); if(!P || !P.ficha || state.active !== 'lift') return;
    const a = P.fichaAjuste; const host = $('sessions-list') || document.querySelector('#scr-sessions .wrap'); if(!host) return;
    const old = document.getElementById('fa-rec'); if(old) old.remove();
    if(!(a && a.ate > Date.now())){ if(a){ delete P.fichaAjuste; saveData(); } return; }
    const d = document.createElement('div'); d.id = 'fa-rec'; d.className = 'card fa-rec';
    d.innerHTML = `<b>🌿 Semana de recuperação</b><span>1 série a menos em cada exercício até ${new Date(a.ate).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' })}. Depois a ficha volta ao normal sozinha.</span><button type="button" class="btn btn-ghost" onclick="mtFichaEncerraRecuperacao()">Encerrar agora</button>`;
    host.prepend(d);
  }catch(e){ console.log('recuperação (ficha):', e); }
}});
// ---------- cartão em Meu plano ----------
function _faSugHTML(s, premium){
  const lista = (t, L)=>L.length ? `<div class="fa-col"><small>${t}</small>${L.map(x=>`<span>${mtEsc(x)}</span>`).join('')}</div>` : '';
  return `<div class="fa-sug"><b>${mtEsc(s.titulo)}</b><p>${mtEsc(s.porque)}</p>
    ${premium && (s.antes.length || s.depois.length) ? `<div class="fa-ad">${lista('Antes', s.antes)}${lista('Depois', s.depois)}</div>` : ''}
    ${premium ? `<div class="fa-b"><button type="button" class="btn btn-primary" onclick="mtFichaAplicar('${s.id}')">${s.tipo === 'equilibrio' ? 'Abrir Minha ficha' : 'Aplicar'}</button><button type="button" class="btn btn-ghost" onclick="mtFichaAdiar('${s.id}')">Agora não</button><button type="button" class="btn btn-ghost" onclick="mtFichaNunca('${s.tipo}')">Não sugerir isso</button></div>` : ''}</div>`;
}
function mtFichaCartaoHTML(){
  const P = _faP(); if(!P || !P.ficha) return '';
  const S = mtFichaSugestoes(); const prem = mtTem('fichaAssistida');
  const log = (P.fichaLog||[]); const desf = log.length ? `<button type="button" class="btn btn-ghost btn-block" onclick="mtFichaDesfazer()">↩️ Desfazer a última mudança (${mtEsc(log[log.length-1].desc)})</button>` : '';
  if(!S.length) return desf ? `<div id="fa-card" class="card fa-card">${desf}</div>` : '';
  if(!prem) return `<div id="fa-card" class="card fa-card"><b class="fa-t">💡 ${S.length === 1 ? '1 sugestão pronta' : S.length + ' sugestões prontas'} para a sua ficha</b>
    <p class="fa-p">Na <b>Ficha assistida</b> o app acompanha seus registros e propõe trocas, semana de recuperação e renovação — mostrando o antes e o depois. Você aprova cada uma.</p>
    ${S.slice(0,1).map(s=>_faSugHTML(s, false)).join('')}
    <button type="button" class="btn btn-primary btn-block" onclick="mtPremiumAviso('fichaAssistida')">Ver no Premium</button></div>`;
  return `<div id="fa-card" class="card fa-card"><b class="fa-t">💡 Sugestões para a sua ficha</b>${S.map(s=>_faSugHTML(s, true)).join('')}${desf}</div>`;
}
mtGancho('renderPlan', { depois(){
  try{ if(state.active !== 'lift') return; const ent = document.getElementById('fc-entrada'); if(!ent || document.getElementById('fa-card')) return;
    const h = mtFichaCartaoHTML(); if(!h) return; const d = document.createElement('div'); d.innerHTML = h; ent.after(d.firstElementChild); }catch(e){ console.log('ficha assistida (cartão):', e); }
}});
// no editor: desfazer e reativar sugestões
if(typeof window._fcTela === 'function'){
  const _fcTelaFA = window._fcTela;
  window._fcTela = function(){ const r = _fcTelaFA.apply(this, arguments);
    try{ const P = _faP(); const box = document.getElementById('fc'); if(!box || !P || !P.ficha) return r;
      const extra = document.createElement('div'); extra.className = 'fa-ed';
      const log = P.fichaLog || []; const c = _faCfg();
      extra.innerHTML = (log.length ? `<button type="button" class="btn btn-ghost btn-block" onclick="mtFichaDesfazer()">↩️ Desfazer a última mudança (${mtEsc(log[log.length-1].desc)})</button>` : '')
        + (Object.keys(c.nunca).length ? `<button type="button" class="btn btn-ghost btn-block" onclick="mtFichaReativa()">Voltar a receber todas as sugestões</button>` : '');
      if(extra.innerHTML){ const msg = box.querySelector('#fc-msg'); (msg || box.lastElementChild).before(extra); }
    }catch(e){} return r; };
  window.__fcTelaOrig = _fcTelaFA;
}
// ---------- Meta Assistente: observação "ficha" (Premium), respeitando a Iniciativa ----------
try{
  MA_OBS_ORDEM.splice(1, 0, ['ficha', ()=>{ if(!mtTem('fichaAssistida')) return null; const s = mtFichaSugestoes()[0]; return s ? { tipo:'ficha', id:'ficha_' + s.id, s } : null; }]);
  MA_PRO_ITENS.splice(2, 0, ['ficha', 'Sugestões para a Minha ficha', 'Trocas, semana de recuperação e renovação, sempre com o antes e o depois (Premium).']);
  const _obsHtmlFA = window.mtMaObsHTML;
  window.mtMaObsHTML = function(o){ if(o && o.tipo === 'ficha') return _faSugHTML(o.s, true).replace('class="fa-sug"', 'class="fa-sug fa-ma"'); return _obsHtmlFA.apply(this, arguments); };
  const _obsBolhaFA = window.mtMaObsBolha;
  window.mtMaObsBolha = function(o){ if(o && o.tipo === 'ficha') return '💡 Tenho uma sugestão para a sua ficha.'; return _obsBolhaFA.apply(this, arguments); };
}catch(e){ console.log('ficha assistida (assistente):', e); }

(function(){ if(document.getElementById('rc23-fa-css')) return; const s = document.createElement('style'); s.id = 'rc23-fa-css';
s.textContent = `
.fa-card{padding:14px;margin:0 0 12px}
.fa-card .fa-t{display:block;font-size:15px;color:var(--text-strong);margin-bottom:6px}
.fa-card .fa-p{font-size:12.5px;line-height:1.45;color:var(--text-dim);margin:0 0 8px}
.fa-sug{padding:10px 0;border-top:1px solid var(--border)}
.fa-sug:first-of-type{border-top:0}
.fa-sug > b{display:block;font-size:14px;color:var(--text-strong)}
.fa-sug > p{margin:4px 0 8px;font-size:12.5px;line-height:1.45;color:var(--text-dim)}
.fa-ad{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
.fa-col{padding:8px;border-radius:10px;background:var(--surface-2);font-size:12px;line-height:1.4;color:var(--text)}
.fa-col small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin-bottom:3px}
.fa-col span{display:block}
.fa-col:last-child{box-shadow:inset 0 0 0 1px rgba(var(--primary-rgb),.45)}
.fa-b{display:flex;flex-wrap:wrap;gap:6px}
.fa-b .btn{padding:8px 12px;font-size:12.5px}
.fa-ma{border-top:0;padding:0}
.fa-rec{display:flex;flex-direction:column;gap:6px;padding:12px 14px;margin:0 0 12px;font-size:12.5px;line-height:1.45;color:var(--text-dim)}
.fa-rec b{font-size:14px;color:var(--text-strong)}
.fa-rec .btn{align-self:flex-start;padding:7px 12px;font-size:12.5px}
.fa-ed{margin-top:10px}
`; document.head.appendChild(s); })();
Object.assign(window, { mtFaSemanasEfetivas, mtFichaSugestoes, mtFichaAplicar, mtFichaAdiar, mtFichaNunca, mtFichaDesfazer, mtFichaReativa, mtFichaEncerraRecuperacao, mtFichaCartaoHTML, mtFaVariacao });
