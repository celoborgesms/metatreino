// =====================================================================
// 997. RC 22 — Minha ficha (treino montado por você) e bi-set
// ---------------------------------------------------------------------
// 1) MINHA FICHA: a pessoa monta a própria musculação — treinos (A, B, C…), dia da semana de cada um, exercícios
//    do catálogo (EX_BANK), séries, repetições (ou tempo) e descanso. Começa do plano atual ou do zero.
//    Guardado no próprio plano: state.modules.lift.plan.workouts (mesmo formato de sempre) + plan.ficha = true.
//    Assim TUDO o que já funciona com o plano (registro, recordes, tempo, histórico, PDF, assistente, ordem pessoal,
//    próximo grupo) funciona igual com a ficha.
//    Com a ficha ativa, NADA troca os exercícios sozinho: a variação semanal de acessórios, a rotação de bloco,
//    a correção automática de fichas antigas e o fim da transição de nível ficam parados; dor, modo leve, troca
//    de equipamento e mudança de dias pelo assistente avisam que a ficha não foi mudada (o resto do plano, como a
//    corrida, segue normal). Trocar um exercício na tela do treino continua valendo (é escolha sua).
//    "Voltar ao plano automático" devolve o plano gerado que estava antes (plan.auto). Recriar o plano pelo
//    "Ajustar plano" também sai da ficha; a última ficha salva fica em state.fichaSalva para usar de novo.
// 2) BI-SET: marque "bi-set com o próximo" num exercício. No treino, os dois mostram o selo 🔗. No registro do
//    primeiro, concluir a série NÃO inicia o descanso e aparece "Ir para <segundo> →"; no segundo, o descanso
//    normal começa e aparece "← Voltar para <primeiro>" enquanto faltarem séries nele. Séries continuam salvas
//    por exercício, como sempre (recordes e histórico iguais).
// =====================================================================
const FC_DIAS = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
const FC_DESCANSOS = ['30s','45s','60s','60-90s','90-120s','2-3min'];
function mtFichaAtiva(){ try{ const p = state.modules.lift && state.modules.lift.plan; return !!(p && p.ficha); }catch(e){ return false; } }

// ---------- 1. nada muda a ficha sozinho ----------
['variarLiftExercises','regenLiftExercises','b33CorrigeFichas','evoTransicaoFim','rotacionarBlocoLift'].forEach(n=>{
  const f = window[n]; if(typeof f !== 'function') return;
  window[n] = function(){ if(mtFichaAtiva()) return n === 'rotacionarBlocoLift' ? false : undefined; return f.apply(this, arguments); };
});
const FC_NOTA = '<br><br>📋 Sua musculação está em <b>Minha ficha</b>: os exercícios dela não mudam sozinhos. Se precisar, ajuste em Treinos › Meu plano › Minha ficha.';
['maApplyPain','maApplyLight','maApplyTPM','maApplyCramp','maApplyEquip','maBackToNormal'].forEach(n=>{
  const f = window[n]; if(typeof f !== 'function') return;
  window[n] = function(){ const r = f.apply(this, arguments); try{ if(mtFichaAtiva() && r && r.msg) r.msg += FC_NOTA; }catch(e){} return r; };
});
if(typeof window.maApplySchedule === 'function'){
  const _maSchedFC = window.maApplySchedule;
  window.maApplySchedule = function(modName){
    if(modName === 'lift' && mtFichaAtiva()) return { done:true, msg:'Na <b>Minha ficha</b> quem escolhe o dia de cada treino é você.<br><br><button class="btn btn-primary" style="padding:9px 16px;font-size:13px" onclick="closeAssistant();mtFichaAbrir()">Abrir Minha ficha</button>' };
    return _maSchedFC.apply(this, arguments);
  };
}
if(typeof window.evoLiftAplicar === 'function'){
  const _evoFC = window.evoLiftAplicar;
  window.evoLiftAplicar = function(para){
    if(!mtFichaAtiva()) return _evoFC.apply(this, arguments);
    const mod = state.modules.lift; mod.setup = Object.assign({}, mod.setup, { level:para, levelDesde:Date.now() }); saveData();
    return `Nível atualizado para <b>${(typeof EVO_NOME_LIFT === 'object' && EVO_NOME_LIFT[para]) || para}</b>. Sua <b>Minha ficha</b> continua igual — ajuste séries e exercícios nela quando quiser.`;
  };
}
// o aviso "Semana nova: troquei os acessórios…" não vale para a ficha
if(typeof window.toast === 'function'){
  const _toastFC = window.toast;
  window.toast = function(msg){ try{ if(mtFichaAtiva() && /troquei os acess/i.test(String(msg))) return; }catch(e){} return _toastFC.apply(this, arguments); };
}

// ---------- 2. editor ----------
let _fc = null;   // rascunho: { treinos:[{ nome, dia, ex:[{id,name,sub,part,equip,sets,reps,rest,unit,biset}] }], de }
const _fcClone = o=>JSON.parse(JSON.stringify(o));
function _fcDeWorkouts(ws){
  return (ws||[]).filter(w=>!w.cali).slice().sort((a,b)=>a.dayIdx - b.dayIdx).map(w=>({ nome: String(w.name||'').replace(/^Treino [A-Z] — /, '') || 'Treino', dia: w.dayIdx,
    ex: (w.exercises||[]).map(e=>({ id:e.id, name:e.name, sub:e.sub||'', part:e.part||'', equip:e.equip||[], sets:+e.sets||3, reps:String(e.reps||'8-12'), rest:String(e.rest||'60-90s'), unit:e.unit||'reps', biset:!!e.biset })) }));
}
// RC 36.2: antes de editar, explica o que será criado, como funciona e o que dá para mudar.
function mtFichaIntro(){
  const mod = state.modules.lift; const n = ((mod.plan && mod.plan.workouts) || []).length;
  $('modal-inner').innerHTML = `<div id="fc"><h3>Montar minha ficha</h3>
    <p class="integ-mini">Aqui você monta o seu próprio treino de musculação, como uma ficha de academia. É útil se você já tem uma ficha de um professor ou quer decidir cada exercício.</p>
    <div class="fc-intro">
      <div><b>O que será criado</b><p>Uma ficha com treinos A, B, C… (até 7), cada um num dia da semana, com exercícios, séries, repetições e descanso.</p></div>
      <div><b>Como funciona</b><p>A ficha aparece em Treinos como o seu plano. Registro de séries, recordes, recuperação e histórico funcionam igual. Enquanto ela estiver ativa, o app não troca exercícios sozinho: as sugestões viram propostas para você aceitar ou não.</p></div>
      <div><b>O que você pode mudar</b><p>Nome e dia de cada treino; incluir, remover e reordenar exercícios; séries, repetições e descanso; bi-set e tri-set. A qualquer momento dá para voltar ao plano automático, que fica guardado.</p></div>
    </div>
    <button type="button" class="btn btn-primary btn-block" onclick="mtFichaComecar('plano')">Começar com o meu plano atual${n ? ' (' + n + ' treino' + (n > 1 ? 's' : '') + ')' : ''}</button>
    <button type="button" class="btn btn-outline btn-block" style="margin-top:8px" onclick="mtFichaComecar('zero')">Começar do zero, só com os dias</button>
    <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button></div>`;
  $('modal-back').classList.add('on');
}
function mtFichaComecar(modo){
  const mod = state.modules.lift;
  _fc = { treinos: _fcDeWorkouts(mod.plan.workouts), de:'plano' };
  if(modo === 'zero') _fc.treinos.forEach(t=>{ t.ex = []; });
  _fcTela();
}
function mtFichaAbrir(){
  const mod = state.modules.lift;
  if(!mod || !mod.plan){ toast('Crie um plano de musculação primeiro (ou escolha a musculação no Perfil).'); return; }
  if(!_fc && !mtFichaAtiva()) return mtFichaIntro();
  if(!_fc){
    const base = mod.plan.ficha ? mod.plan.workouts : mod.plan.workouts;
    _fc = { treinos: _fcDeWorkouts(base), de: mod.plan.ficha ? 'ficha' : 'plano' };
  }
  _fcTela();
}
function _fcExLinha(t, e, i, n){
  const pre = e.unit === 'tempo' ? e.reps : e.reps + ' reps';
  return `<div class="fc-ex${e.biset ? ' bi' : ''}">
    <div class="fc-ex-t"><b>${mtEsc(e.name)}</b><small>${e.sets} × ${mtEsc(pre)} · descanso ${mtEsc(e.rest)}${e.biset && i < n-1 ? ' · 🔗 em sequência com o próximo' : ''}</small></div>
    <div class="fc-ex-b">
      <button type="button" aria-label="Subir" onclick="mtFichaMove(${t},${i},-1)" ${i ? '' : 'disabled'}>↑</button>
      <button type="button" aria-label="Descer" onclick="mtFichaMove(${t},${i},1)" ${i < n-1 ? '' : 'disabled'}>↓</button>
      <button type="button" aria-label="Editar" onclick="mtFichaEditaEx(${t},${i})">✎</button>
      <button type="button" aria-label="Remover" onclick="mtFichaRemoveEx(${t},${i})">✕</button>
    </div></div>`;
}
function _fcTela(){
  const mi = $('modal-inner'); const ativa = mtFichaAtiva();
  mi.innerHTML = `<div id="fc"><h3>✍️ Minha ficha</h3>
    <p class="integ-mini">Monte a sua musculação: treinos, dias, exercícios, séries, repetições e descanso. Com a ficha ativa, o app não troca exercícios sozinho. Registro, recordes, tempo e histórico funcionam igual.</p>
    ${!ativa && state.fichaSalva ? `<button type="button" class="btn btn-ghost btn-block" onclick="mtFichaUsarSalva()">↺ Usar a última ficha que salvei</button>` : ''}
    ${_fc.treinos.map((t, ti)=>`<div class="fc-tr">
      <div class="fc-tr-h"><span class="fc-k">${String.fromCharCode(65 + ti)}</span>
        <input class="input" aria-label="Nome do treino" maxlength="40" value="${mtEsc(t.nome)}" onchange="mtFichaNome(${ti}, this.value)">
        <select class="input" aria-label="Dia do treino" onchange="mtFichaDia(${ti}, this.value)">${FC_DIAS.map((d, i)=>`<option value="${i+1}"${t.dia === i+1 ? ' selected' : ''}>${d}</option>`).join('')}</select></div>
      ${t.ex.length ? t.ex.map((e, i)=>_fcExLinha(ti, e, i, t.ex.length)).join('') : '<p class="integ-mini">Nenhum exercício ainda.</p>'}
      <div class="fc-tr-b"><button type="button" class="btn btn-outline" onclick="mtFichaEscolher(${ti})">+ Exercício</button>
        <button type="button" class="btn btn-ghost" onclick="mtFichaRemoveTreino(${ti})">Remover treino</button></div></div>`).join('')}
    ${_fc.treinos.length < 7 ? `<button type="button" class="btn btn-outline btn-block" onclick="mtFichaNovoTreino()">+ Novo treino</button>` : ''}
    <p id="fc-msg" class="fc-msg" role="alert"></p>
    <button type="button" class="btn btn-primary btn-block" onclick="mtFichaSalvar()">${ativa ? 'Salvar ficha' : 'Salvar e usar minha ficha'}</button>
    ${ativa && state.modules.lift.plan.auto ? `<button type="button" class="btn btn-ghost btn-block" onclick="mtFichaSair()">Voltar ao plano automático</button>` : ''}
    <button type="button" class="btn btn-ghost btn-block" onclick="mtFichaFechar()">Cancelar</button></div>`;
  $('modal-back').classList.add('on');
}
function mtFichaFechar(){ _fc = null; closeModal(); }
function mtFichaNome(t, v){ if(_fc && _fc.treinos[t]) _fc.treinos[t].nome = String(v||'').trim().slice(0,40) || 'Treino'; }
function mtFichaDia(t, v){ if(_fc && _fc.treinos[t]) _fc.treinos[t].dia = Math.max(1, Math.min(7, +v||1)); }
function mtFichaNovoTreino(){ const usados = new Set(_fc.treinos.map(t=>t.dia)); let d = 1; while(usados.has(d) && d < 7) d++; _fc.treinos.push({ nome:'Treino', dia:d, ex:[] }); _fcTela(); }
function mtFichaRemoveTreino(t){ _fc.treinos.splice(t, 1); _fcTela(); }
function mtFichaMove(t, i, d){ const L = _fc.treinos[t].ex; const j = i + d; if(j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; _fcTela(); }
function mtFichaRemoveEx(t, i){ _fc.treinos[t].ex.splice(i, 1); _fcTela(); }
function mtFichaEditaEx(t, i){
  const e = _fc.treinos[t].ex[i]; const ult = i === _fc.treinos[t].ex.length - 1;
  $('modal-inner').innerHTML = `<div id="fc-ed"><h3>${mtEsc(e.name)}</h3>
    <label class="fc-lab">Séries<input id="fc-sets" class="input mono" type="number" inputmode="numeric" min="1" max="10" value="${e.sets}"></label>
    <label class="fc-lab">${e.unit === 'tempo' ? 'Tempo por série (ex.: 30-45s)' : 'Repetições (ex.: 8-12 ou 10)'}<input id="fc-reps" class="input mono" value="${mtEsc(e.reps)}"></label>
    <label class="fc-lab">Descanso<select id="fc-rest" class="input">${FC_DESCANSOS.map(r=>`<option${r === e.rest ? ' selected' : ''}>${r}</option>`).join('')}${FC_DESCANSOS.includes(e.rest) ? '' : `<option selected>${mtEsc(e.rest)}</option>`}</select></label>
    ${ult ? '<p class="integ-mini">Para fazer bi-set ou tri-set, coloque o outro exercício logo abaixo deste.</p>' : `<label class="fc-bi"><input id="fc-bi" type="checkbox"${e.biset ? ' checked' : ''}> 🔗 Em sequência com o próximo (${mtEsc(_fc.treinos[t].ex[i+1].name)})</label><p class="integ-mini">Dois exercícios em sequência = bi-set. Marque também no próximo para formar um tri-set (até 3). O descanso vem depois do último.</p>`}
    <p id="fc-msg" class="fc-msg" role="alert"></p>
    <button type="button" class="btn btn-primary btn-block" onclick="mtFichaEditaOk(${t},${i})">OK</button>
    <button type="button" class="btn btn-ghost btn-block" onclick="_fcTela()">Voltar</button></div>`;
}
function mtFichaEditaOk(t, i){
  const e = _fc.treinos[t].ex[i];
  const sets = Number(($('fc-sets')||{}).value); const reps = String(($('fc-reps')||{}).value||'').trim().replace(/\s/g, '');
  const ok = e.unit === 'tempo' ? /^\d{1,3}(-\d{1,3})?s$/.test(reps) : /^\d{1,3}(-\d{1,3})?$/.test(reps);
  if(!Number.isInteger(sets) || !(sets >= 1 && sets <= 10)){ $('fc-msg').textContent = 'Séries: de 1 a 10.'; return; }
  if(!ok){ $('fc-msg').textContent = e.unit === 'tempo' ? 'Tempo como 30s ou 30-45s.' : 'Repetições como 10 ou 8-12.'; return; }
  const [a, b] = reps.replace('s','').split('-').map(Number); if(!a){ $('fc-msg').textContent='Use um valor maior que zero.'; return; } if(b != null && b < a){ $('fc-msg').textContent = 'O primeiro número da faixa precisa ser o menor.'; return; }
  e.sets = sets; e.reps = reps; e.rest = ($('fc-rest')||{}).value || e.rest; const bi = $('fc-bi'); e.biset = !!(bi && bi.checked);
  _fcTela();
}
// escolher exercício do catálogo
function mtFichaEscolher(t, busca){
  busca = busca || '';
  const q = (typeof mtNorm === 'function' ? mtNorm(busca) : busca.toLowerCase()).trim();
  const ja = new Set(_fc.treinos[t].ex.map(e=>e.id));
  // RC 36.2: busca tolerante (apelidos, inglês, sinônimos, erro de digitação), em ordem de relevância
  const grupos = (q && typeof MT36B !== 'undefined')
    ? MT36B.buscar(EX_BANK.map(c=>({ grupo:c.name, itens:c.items||[] })), busca).map(g=>({ g:g.grupo, itens:g.itens.map(x=>x.item) }))
    : EX_BANK.map(c=>({ g:c.name, itens:(c.items||[]).filter(x=>!q || (typeof mtNorm === 'function' ? mtNorm(x.name + ' ' + (x.sub||'')) : (x.name + ' ' + (x.sub||'')).toLowerCase()).includes(q)) })).filter(c=>c.itens.length);
  $('modal-inner').innerHTML = `<div id="fc-esc"><h3>Adicionar exercício</h3>
    <input id="fc-busca" class="input" placeholder="Buscar (ex.: supino, puxada alta, rdl, glúteo)" value="${mtEsc(busca)}" oninput="clearTimeout(window.__fcT);window.__fcT=setTimeout(()=>{ mtFichaEscolher(${t}, this.value); const i=document.getElementById('fc-busca'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } },250)">
    <div class="fc-lista">${grupos.map(c=>`<div class="fc-g"><b>${mtEsc(c.g)}</b>${c.itens.slice(0, q ? 40 : 12).map(x=>{ const id = slug(x.name);
      return `<button type="button" class="fc-it"${ja.has(id) ? ' disabled' : ''} onclick="mtFichaAdd(${t}, '${mtEsc(id)}')"><span>${mtEsc(x.name)}</span><small>${mtEsc(x.sub||'')}${ja.has(id) ? ' · já está no treino' : ''}</small></button>`; }).join('')}${!q && c.itens.length > 12 ? `<small class="fc-mais">+${c.itens.length - 12} — use a busca</small>` : ''}</div>`).join('') || '<p class="integ-mini">Nada encontrado.</p>'}</div>
    <button type="button" class="btn btn-ghost btn-block" onclick="_fcTela()">Voltar</button></div>`;
}
function mtFichaAdd(t, id){
  let item = null, grupo = '';
  for(const c of EX_BANK){ const x = (c.items||[]).find(i=>slug(i.name) === id); if(x){ item = x; grupo = c.name; break; } }
  if(!item) return;
  const iso = !!item.iso || (typeof exBankIsIso === 'function' && exBankIsIso(id));
  const pequeno = ['Core','Panturrilha','Trapézio'].includes(grupo);
  _fc.treinos[t].ex.push({ id, name:item.name, sub:item.sub||grupo, part:grupo, equip:item.equip||[], sets:3, reps: iso ? '30-45s' : (pequeno ? '12-15' : '8-12'), rest: pequeno || iso ? '45s' : '60-90s', unit: iso ? 'tempo' : 'reps', biset:false });
  _fcTela();
}
function mtFichaUsarSalva(){ if(!state.fichaSalva) return; _fc = { treinos:_fcDeWorkouts(state.fichaSalva), de:'salva' }; _fcTela(); }
function _fcValida(){
  if(!_fc.treinos.length) return 'Crie pelo menos um treino.';
  const vazio = _fc.treinos.findIndex(t=>!t.ex.length); if(vazio >= 0) return `O treino ${String.fromCharCode(65 + vazio)} está sem exercícios.`;
  const dias = _fc.treinos.map(t=>t.dia); const dup = dias.find((d, i)=>dias.indexOf(d) !== i);
  if(dup) return `Dois treinos na ${FC_DIAS[dup-1].toLowerCase()}: cada dia tem um treino só.`;
  return '';
}
function mtFichaMonta(treinos){
  return treinos.slice().sort((a,b)=>a.dia - b.dia).map((t, i)=>{
    const k = String.fromCharCode(65 + i); const parts = [...new Set(t.ex.map(e=>e.part).filter(Boolean))];
    const series = t.ex.reduce((s,e)=>s + (+e.sets||0), 0);
    let elo = 0;   // RC 36.2: no máximo 3 em sequência (tri-set)
    const exs = t.ex.map((e, j)=>{ const o = { id:e.id, name:e.name, sub:e.sub, sets:+e.sets, reps:e.reps, rest:e.rest, part:e.part, equip:e.equip, unit:e.unit };
      if(e.biset && j < t.ex.length - 1 && elo < 2){ o.biset = true; elo++; } else elo = 0; return o; });
    return { k, name: t.nome || ('Treino ' + k), parts, originalParts: parts.slice(), dayIdx: t.dia, dayName: FC_DIAS[t.dia-1], duration: Math.max(20, Math.round(series * 2.6 + 8)), exercises: exs, ficha:true };
  });
}
function mtFichaSalvar(){
  const err = _fcValida(); if(err){ const m = $('fc-msg'); if(m) m.textContent = err; return false; }
  const mod = state.modules.lift; const P = mod.plan;
  if(!P.ficha) P.auto = { workouts: _fcClone(P.workouts), em: Date.now() };   // o plano gerado de antes, para "Voltar ao plano automático"
  P.workouts = mtFichaMonta(_fc.treinos); P.ficha = true; P.fichaEm = Date.now();
  state.fichaSalva = _fcClone(P.workouts);
  try{ const sel = state.ui.selectedSession; if(sel != null && !P.workouts.some(w=>String(w.k) === String(sel))) delete state.ui.selectedSession; }catch(e){}
  saveData(); _fc = null; closeModal();
  toast('📋 Minha ficha salva. É ela que aparece em Treinos.');
  try{ if(state.active !== 'lift'){ state.active = 'lift'; saveData(); } goTab('sessions'); }catch(e){}
  return true;
}
function mtFichaSair(){
  const P = state.modules.lift && state.modules.lift.plan; if(!P || !P.ficha) return;
  if(P.auto && Array.isArray(P.auto.workouts)) P.workouts = P.auto.workouts;
  delete P.ficha; delete P.auto; delete P.fichaEm;
  saveData(); _fc = null; closeModal(); toast('Plano automático de volta. Sua ficha fica guardada para usar de novo.'); goTab('sessions');
}
// entradas: tela "Meu plano" e assistente
mtGancho('renderPlan', { depois(){
  try{
    if(state.active !== 'lift') return; const det = $('plan-details'); if(!det || document.getElementById('fc-entrada')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'fc-entrada'; b.className = 'btn btn-outline btn-block fc-entrada';
    b.innerHTML = mtFichaAtiva() ? '📋 Minha ficha <small>ativa · editar</small>' : '✍️ Montar minha ficha <small>o seu treino, do seu jeito</small>';
    b.onclick = mtFichaAbrir; det.before(b);
  }catch(e){ console.log('minha ficha (entrada):', e); }
}});
try{
  MA_ANSWERS.minha_ficha = ()=>`${mtFichaAtiva() ? 'Sua musculação está na <b>Minha ficha</b>: eu não troco exercícios nela.' : 'Dá para montar a sua própria ficha: treinos, dias, exercícios, séries, repetições, descanso e bi-set. Com ela ativa, eu não troco exercícios sozinho.'}<br><br><button class="btn btn-primary" style="padding:9px 16px;font-size:13px" onclick="closeAssistant();mtFichaAbrir()">${mtFichaAtiva() ? 'Editar Minha ficha' : 'Montar minha ficha'}</button>`;
}catch(e){}
if(typeof maInterpret === 'function'){
  const _maInterpretFC = maInterpret;
  maInterpret = function(txt){ const t = mtNorm(txt); if(/minha ficha|montar (meu|a minha) treino|montar meu proprio treino|ficha do (meu )?professor|bi-?set/.test(t)) return 'minha_ficha'; return _maInterpretFC(txt); };
}

// ---------- 3. bi-set ----------
function _biTreino(){ try{ return currentSelectedWorkout(state.modules.lift); }catch(e){ return null; } }
// RC 36.2: grupo encadeado de até 3 exercícios ("biset" = em sequência com o próximo).
// 2 = bi-set, 3 = tri-set. Os do meio vão para o próximo sem descanso; o último descansa
// e volta ao primeiro do grupo. Encadeamento maior que 3 é dividido em grupos de 3.
function mtBiGrupo(L, i){
  if(!L || !L[i]) return null;
  let a = i; while(a > 0 && L[a-1].biset) a--;
  let fim = a; while(L[fim] && L[fim].biset && L[fim+1]) fim++;
  const ini = a + Math.floor((i - a) / 3) * 3, ult = Math.min(ini + 2, fim);
  if(ult <= ini || i > ult) return null;
  const total = ult - ini + 1, pos = i - ini, tipo = total === 3 ? 'Tri-set' : 'Bi-set';
  return i < ult ? { papel:'primeiro', outro:L[i+1], tipo, pos, total, primeiro:L[ini] }
                 : { papel:'segundo', outro:L[ini], tipo, pos, total, primeiro:L[ini] };
}
function mtBiPar(exId){
  const w = _biTreino(); const L = (w && w.exercises) || []; const i = L.findIndex(e=>e.id === exId); if(i < 0) return null;
  return mtBiGrupo(L, i);
}
if(typeof window.renderExerciseCard === 'function'){
  const _rexFC = window.renderExerciseCard;
  window.renderExerciseCard = function(ex){
    const h = _rexFC.apply(this, arguments);
    try{ const p = ex && mtBiPar(ex.id); if(!p) return h;
      return h.replace('<div class="ex-name">', `<div class="ex-name"><span class="bi-badge" title="${p.tipo}: faça uma série de cada, em sequência, e descanse depois do último">🔗 ${p.tipo} ${p.pos + 1}/${p.total}${p.papel === 'primeiro' ? ' · depois: ' + mtEsc(p.outro.name) : ' · descanse depois deste'}</span> `); }catch(e){ return h; }
  };
}
// no primeiro do par, concluir a série não inicia o descanso
if(typeof window.startRestTimer === 'function'){
  const _restFC = window.startRestTimer;
  window.startRestTimer = function(){ if(window.__biSemDescanso) return; return _restFC.apply(this, arguments); };
}
if(typeof window.concluirSerie === 'function'){
  const _concFC = window.concluirSerie;
  window.concluirSerie = function(){
    let p = null; try{ p = curLog && mtBiPar(curLog.exId); }catch(e){}
    window.__biSemDescanso = !!(p && p.papel === 'primeiro');
    try{ return _concFC.apply(this, arguments); } finally { window.__biSemDescanso = false; }
  };
}
function mtBiIr(exId){
  try{ const w = _biTreino(); const ex = w && w.exercises.find(e=>e.id === exId); if(!ex) return;
    closeSetLog(true); setTimeout(()=>{ try{ openSetLog(ex.id, ex.name); }catch(e){} }, 80); }catch(e){ console.log('bi-set:', e); }
}
mtGancho('renderSetLogModal', { depois(){
  try{
    if(!curLog) return; const p = mtBiPar(curLog.exId); if(!p) return;
    const mi = $('modal-inner'); if(!mi || mi.querySelector('#bi-ir')) return;
    const feitasAqui = (curLog.entry.sets||[]).filter((_, i)=>(curLog.feitas||[])[i]).length;
    let mostra = false, txt = '';
    if(p.papel === 'primeiro'){ mostra = feitasAqui > 0; txt = `Ir para ${p.outro.name} →`; }
    else {
      const h0 = mtDia0(); const ent = (state.progress[p.outro.id]||[]).find(x=>!x.sid && mtDia0(x.date) === h0);
      const feitasOutro = ent ? ent.sets.length : 0; const plan = +p.outro.sets || 0;
      mostra = feitasAqui > 0 && feitasOutro < plan; txt = `← Voltar para ${p.outro.name} (série ${feitasOutro + 1})`;
    }
    const nota = document.createElement('div'); nota.id = 'bi-ir'; nota.className = 'bi-nota';
    nota.innerHTML = `<span>🔗 ${p.tipo} ${p.pos + 1}/${p.total}${p.papel === 'primeiro' ? ` — sem descanso, siga para <b>${mtEsc(p.outro.name)}</b>` : ` — descanse depois deste e volte a <b>${mtEsc(p.outro.name)}</b>`}</span>${mostra ? `<button type="button" class="btn btn-primary btn-block" onclick="mtBiIr('${mtEsc(p.outro.id)}')">${mtEsc(txt)}</button>` : ''}`;
    const ref = mi.querySelector('.set-row') || mi.querySelector('.card'); if(ref) ref.before(nota); else mi.appendChild(nota);
    // no 1º do par o descanso vem depois do 2º: o botão de iniciar descanso some aqui
    if(p.papel === 'primeiro') mi.querySelectorAll('button[onclick*="startRestFor"]').forEach(x=>{ x.style.display = 'none'; });
  }catch(e){ console.log('bi-set (registro):', e); }
}});

(function(){ if(document.getElementById('rc22-ficha-css')) return; const s = document.createElement('style'); s.id = 'rc22-ficha-css';
s.textContent = `
.fc-entrada{display:flex;flex-direction:column;align-items:center;gap:2px;margin-bottom:12px;min-height:52px}
.fc-entrada small{font-size:12px;font-weight:600;color:var(--text-dim)}
#fc .fc-tr{margin-top:12px;padding:12px;border-radius:16px;border:1px solid var(--border);background:var(--surface)}
#fc .fc-tr-h{display:flex;gap:8px;align-items:center;margin-bottom:8px}
#fc .fc-tr-h .input{min-width:0;padding:9px 10px;font-size:14px}
#fc .fc-tr-h input{flex:1}
#fc .fc-tr-h select{flex:0 0 112px}
#fc .fc-k{flex:0 0 30px;height:30px;border-radius:8px;display:grid;place-items:center;background:var(--cheio,var(--primary));color:var(--on-primary);font-weight:800}
#fc .fc-ex{display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--border)}
#fc .fc-ex.bi{box-shadow:inset 3px 0 0 var(--primary);padding-left:8px}
#fc .fc-ex-t{flex:1;min-width:0}
#fc .fc-ex-t b{display:block;font-size:13px;color:var(--text-strong)}
#fc .fc-ex-t small{display:block;font-size:12px;color:var(--text-dim);margin-top:2px}
#fc .fc-ex-b{display:flex;gap:4px}
#fc .fc-ex-b button{width:34px;height:34px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2);color:var(--text);font:700 14px/1 inherit;cursor:pointer}
#fc .fc-ex-b button[disabled]{opacity:.35;cursor:default}
#fc .fc-tr-b{display:flex;gap:8px;margin-top:8px}
#fc .fc-tr-b .btn{flex:1;padding:9px 10px;font-size:13px}
#fc > .btn{margin-top:10px}
.fc-msg{min-height:18px;margin:10px 0 0;font-size:13px;font-weight:700;color:var(--danger,#e05252)}
.fc-lab{display:block;margin-top:10px;font-size:12px;color:var(--text-dim)}
.fc-lab .input{width:100%;margin-top:4px}
.fc-bi{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px;color:var(--text)}
.fc-intro{display:grid;gap:10px;margin:12px 0 14px}
.fc-intro>div{border:1px solid var(--border);border-radius:16px;padding:10px 12px;background:var(--surface)}
.fc-intro b{display:block;font-size:13px;color:var(--text-strong)}
.fc-intro p{margin:4px 0 0;font-size:12px;line-height:1.5;color:var(--text-dim)}
#fc-esc .fc-lista{max-height:56vh;overflow:auto;margin:10px 0}
#fc-esc .fc-g{margin-bottom:10px}
#fc-esc .fc-g > b{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute);margin:6px 0}
#fc-esc .fc-it{display:block;width:100%;text-align:left;padding:9px 10px;margin:4px 0;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;cursor:pointer}
#fc-esc .fc-it[disabled]{opacity:.5;cursor:default}
#fc-esc .fc-it span{display:block;font-size:13px;font-weight:700}
#fc-esc .fc-it small,#fc-esc .fc-mais{display:block;font-size:12px;color:var(--text-dim)}
.bi-badge{display:inline-block;margin:0 0 3px;padding:2px 8px;border-radius:999px;background:rgba(var(--primary-rgb),.14);color:var(--primary);font-size:12px;font-weight:800;vertical-align:middle}
.bi-nota{margin:0 0 10px;padding:10px;border-radius:12px;background:rgba(var(--primary-rgb),.08);font-size:12px;line-height:1.45;color:var(--text)}
.bi-nota .btn{margin-top:8px}
`; document.head.appendChild(s); })();
Object.assign(window, { mtFichaAtiva, mtFichaAbrir, mtFichaFechar, mtFichaNome, mtFichaDia, mtFichaNovoTreino, mtFichaRemoveTreino, mtFichaMove, mtFichaRemoveEx,
  mtFichaEditaEx, mtFichaEditaOk, mtFichaEscolher, mtFichaIntro, mtFichaComecar, mtBiGrupo, mtFichaAdd, mtFichaUsarSalva, mtFichaMonta, mtFichaSalvar, mtFichaSair, mtBiPar, mtBiIr, _fcTela });
