// =====================================================================
// 999. RC 23 (revisado na RC 24: histórico completo, força estimada mais confiável, equilíbrio por semana treinada) — "Sua evolução" (Premium completo; Básico vê o destaque) e tabela de planos atualizada
// ---------------------------------------------------------------------
// A pergunta que faz alguém continuar treinando: "estou evoluindo?". Esta tela responde com os SEUS números:
//   • Força por exercício: a melhor série da 1ª sessão × a melhor das 2 últimas sessões, convertidas em força
//     estimada (1RM, fórmula de Epley: kg × (1 + reps/30)) para comparar séries com repetições diferentes.
//     Mostra kg×reps reais, o ganho em % e o tempo. Precisa de 2+ sessões em 14+ dias.
//   • Mês: treinos, volume levantado (kg × reps) e recordes, comparados com o mês anterior.
//   • Equilíbrio muscular: séries por grupo por semana (média de 4 semanas) com a faixa de referência de
//     10–20 séries semanais por grupo grande (literatura de hipertrofia; é referência, não regra).
// Entrada: cartão no topo do Progresso (musculação). Básico: vê o exercício que MAIS evoluiu e o resumo
// do mês; o resto é Premium (mtTem('evolucao')). Nada é gravado: tudo é calculado do histórico.
// =====================================================================
MT_RECURSOS.evolucao = { nome:'Sua evolução completa (força por exercício e equilíbrio muscular)', desc:'Quanto cada exercício evoluiu desde o começo, o mês comparado ao anterior e o equilíbrio entre os grupos musculares.' };
const EV_GRANDES = ['Peito','Costas','Pernas','Ombro','Glúteos'];
// ---------- RC 24: força estimada mais confiável e com o histórico completo ----------
// • Fórmula de Epley só para séries de 1 a 12 repetições (acima disso ela superestima); séries com mais
//   repetições entram só como "maior carga registrada", não na força estimada.
// • Começo = a melhor das 2 primeiras sessões (uma sessão ruim no 1º dia não infla o ganho); agora = a melhor
//   das 3 últimas. Precisa de 3+ sessões em 21+ dias para aparecer.
// • Confiança: "boa" com 6+ sessões em 6+ semanas; senão "poucos registros" e o % aparece arredondado (≈, de
//   5 em 5). Pausa de 4+ semanas entre sessões é informada. Ganho grande nas primeiras semanas de musculação
//   recebe a nota de adaptação ao movimento.
// • Fonte: arquivo anual (Firestore, carregado só quando a pessoa pede) + os últimos 90 dias do aparelho, sem
//   duplicar (arqDados). Sem o arquivo carregado, a tela diz que considerou só o período disponível.
function mt1rm(kg, reps){ kg = +kg||0; reps = +reps||0; if(kg <= 0 || reps <= 0 || reps > 12) return 0; return reps === 1 ? kg : kg * (1 + reps/30); }
function _evMelhor(sessao){ let m = null; (sessao.sets||[]).forEach(s=>{ const v = mt1rm(s.peso, s.reps); if(v > 0 && (!m || v > m.v)) m = { v, kg:+s.peso, reps:+s.reps }; }); return m; }
function _evMaiorCarga(S){ let m = null; S.forEach(p=>(p.sets||[]).forEach(s=>{ const kg = +s.peso||0; if(kg > 0 && (!m || kg > m.kg || (kg === m.kg && +s.reps > m.reps))) m = { kg, reps:+s.reps||0, date:p.date }; })); return m; }
function _evNome(id){ try{ const W = (state.modules.lift.plan.workouts||[]); for(const w of W){ const e = w.exercises.find(e=>e.id === id); if(e) return e.name; } }catch(e){}
  for(const c of EX_BANK){ const x = (c.items||[]).find(i=>slug(i.name) === id); if(x) return x.name; } try{ if(typeof nomeDoEx === 'function') return nomeDoEx(id); }catch(e){} return id; }
function _evGrupo(id){ try{ for(const w of state.modules.lift.plan.workouts||[]){ const e = w.exercises.find(e=>e.id === id); if(e && e.part) return e.part; } }catch(e){}
  for(const c of EX_BANK){ if((c.items||[]).some(i=>slug(i.name) === id)) return c.name; } return ''; }
let _evFonteCache = null;
function mtEvFonte(){
  let temArq = false, carregado = false; try{ temArq = arqTemArquivo(); carregado = _arqCarregado(); }catch(e){}
  const chave = [state && state._savedAt, carregado && _arqMem && _arqMem.em, Object.keys(state.progress||{}).length].join('|');
  if(_evFonteCache && _evFonteCache.k === chave) return _evFonteCache.v;
  let prog = state.progress || {};
  if(carregado){ try{ prog = arqDados().prog || prog; }catch(e){} }
  const v = { prog, temArq, carregado, completo: !temArq || carregado };
  _evFonteCache = { k:chave, v }; return v;
}
const EV_DIA = 86400000;
function mtEvolucaoExercicios(){
  const F = mtEvFonte(); const out = [];
  let iniMusc = Infinity; Object.values(F.prog).forEach(L=>(L||[]).forEach(p=>{ if(p && p.sets && p.sets.length && +p.date < iniMusc) iniMusc = +p.date; }));
  Object.entries(F.prog).forEach(([id, L])=>{
    try{ if(typeof exUsaTempo === 'function' && exUsaTempo(id)) return; }catch(e){}
    const S = (L||[]).filter(p=>p && p.sets && p.sets.length).slice().sort((a,b)=>a.date - b.date);
    if(S.length < 3) return;
    const dias = Math.round((S[S.length-1].date - S[0].date) / EV_DIA); if(dias < 21) return;
    const est = S.map(p=>({ p, m:_evMelhor(p) })).filter(x=>x.m);
    if(est.length < 3) return;   // quase tudo com 13+ repetições: sem força estimada confiável
    const ini = est.slice(0, est.length >= 4 ? 2 : 1).map(x=>x.m).sort((a,b)=>b.v - a.v)[0];
    const fim = est.slice(-3).map(x=>x.m).sort((a,b)=>b.v - a.v)[0];
    const bruto = (fim.v / ini.v - 1) * 100;
    const conf = (S.length >= 6 && dias >= 42) ? 'boa' : 'baixa';
    const pct = conf === 'boa' ? Math.round(bruto) : Math.round(bruto / 5) * 5;
    let pausa = 0; for(let i = 1; i < S.length; i++) pausa = Math.max(pausa, S[i].date - S[i-1].date);
    const inicioMusc = S[0].date - iniMusc < 42*EV_DIA && bruto > 30;
    out.push({ id, nome:_evNome(id), grupo:_evGrupo(id), ini, fim, pct, conf, dias, sessoes:S.length, de:S[0].date, ate:S[S.length-1].date,
      pausaSem: pausa >= 28*EV_DIA ? Math.round(pausa / (7*EV_DIA)) : 0, adaptacao: inicioMusc, maior:_evMaiorCarga(S) });
  });
  return out.sort((a,b)=>(b.conf === 'boa') - (a.conf === 'boa') || b.pct - a.pct);
}
function _evMesStats(ano, mes){
  const ini = new Date(ano, mes, 1).getTime(), fim = new Date(ano, mes + 1, 1).getTime();
  const PG = mtEvFonte().prog;
  let vol = 0; Object.values(PG).forEach(L=>(L||[]).forEach(p=>{ if(p && p.date >= ini && p.date < fim) (p.sets||[]).forEach(s=>{ vol += (+s.peso||0) * (+s.reps||0); }); }));
  const H = (state.modules.lift && state.modules.lift.history) || [];
  const treinos = H.filter(h=>h.at >= ini && h.at < fim).length;
  // recordes: sessões do mês cuja melhor série (força estimada) passou de tudo o que veio antes no exercício
  let recs = 0;
  Object.values(PG).forEach(L=>{ let max = 0, teve = false; (L||[]).filter(p=>p && p.sets && p.sets.length).slice().sort((a,b)=>a.date - b.date).forEach(p=>{ const m = _evMelhor(p); if(!m) return; if(teve && m.v > max + 0.01 && p.date >= ini && p.date < fim) recs++; if(m.v > max) max = m.v; teve = true; }); });
  return { vol:Math.round(vol), treinos, recs };
}
function mtEvolucaoMes(){ const d = new Date(); const a = _evMesStats(d.getFullYear(), d.getMonth()); const p = new Date(d.getFullYear(), d.getMonth() - 1, 1); const b = _evMesStats(p.getFullYear(), p.getMonth()); return { atual:a, anterior:b }; }
// RC 24: divide pelo número de SEMANAS COM TREINO de musculação nas últimas 4 (não por 4 fixo): quem começou há
// pouco ou ficou parado não aparece "abaixo da faixa" por causa das semanas sem registro. Com menos de 2 semanas
// com treino, não classifica (devolve .poucas = true).
function mtEquilibrio(){
  const agora = Date.now(), ini = agora - 28*EV_DIA; const g = {}; const sem = new Set();
  Object.entries(state.progress||{}).forEach(([id, L])=>(L||[]).forEach(p=>{ if(p && p.date >= ini && p.sets && p.sets.length){ sem.add(Math.floor((agora - p.date) / (7*EV_DIA))); const k = _evGrupo(id) || 'Outros'; g[k] = (g[k]||0) + p.sets.length; } }));
  const n = sem.size; const L = Object.entries(g).filter(([k])=>k !== 'Outros').map(([grupo, t])=>({ grupo, porSemana: n ? Math.round(t / n * 10) / 10 : 0 })).sort((a,b)=>b.porSemana - a.porSemana);
  L.semanas = n; L.poucas = n < 2; return L;
}
const _evKg = n=>String(Math.round(n * 10) / 10).replace('.', ',');
const _evMil = n=>n >= 1000 ? String(Math.round(n / 100) / 10).replace('.', ',') + ' t' : n + ' kg';
const _evData = t=>new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit' });
function _evPct(x){ const v = x.pct; return (x.conf === 'boa' ? '' : '≈ ') + (v > 0 ? '+' : '') + v + '%'; }
function _evLinha(x){ const pos = x.pct > 0;
  const notas = [x.conf === 'boa' ? '' : 'poucos registros', x.pausaSem ? `pausa de ${x.pausaSem} semanas no meio` : '', x.adaptacao ? 'começo: parte do ganho é aprendizado do movimento' : ''].filter(Boolean);
  return `<div class="ev-ex"><div><b>${mtEsc(x.nome)}</b><small>${_evKg(x.ini.kg)} kg × ${x.ini.reps} → ${_evKg(x.fim.kg)} kg × ${x.fim.reps} · ${x.sessoes} sessões em ${x.dias} dias${x.maior ? ` · maior carga ${_evKg(x.maior.kg)} kg × ${x.maior.reps}` : ''}</small>${notas.length ? `<small class="ev-nota">${notas.join(' · ')}</small>` : ''}</div><span class="ev-pct ${pos ? 'up' : x.pct < 0 ? 'down' : ''}${x.conf === 'boa' ? '' : ' aprox'}">${_evPct(x)}</span></div>`; }
function _evFonteNota(L){
  const F = mtEvFonte(); const de = L.length ? Math.min(...L.map(x=>x.de)) : 0;
  if(F.temArq && !F.carregado) return `<div class="ev-fonte">Considerando os últimos 90 dias${de ? ` (desde ${_evData(de)})` : ''}. O que é mais antigo está no seu arquivo anual. <button type="button" class="btn btn-outline btn-block" onclick="mtEvCarregarArquivo()">Incluir o histórico completo</button></div>`;
  return de ? `<p class="integ-mini">Período considerado: ${_evData(de)} até hoje${F.temArq ? ', com o arquivo anual' : ''}.</p>` : '';
}
function mtEvCarregarArquivo(){
  try{ toast('📚 Buscando seu arquivo…'); arqCarregar().then(()=>{ _evFonteCache = null; mtEvolucaoAbrir(); }).catch(()=>toast('📶 Sem conexão — tente de novo com internet')); }catch(e){}
}
function _evComp(a, b, fmt){ if(!b) return ''; const d = a - b; if(!d) return '<small class="ev-cmp">igual ao mês passado</small>'; return `<small class="ev-cmp ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d))} vs. mês passado</small>`; }
function mtEvolucaoAbrir(){
  const prem = mtTem('evolucao'); const L = mtEvolucaoExercicios(); const M = mtEvolucaoMes(); const E = mtEquilibrio();
  const mes = new Date().toLocaleDateString('pt-BR', { month:'long' });
  const top = L.slice(0, prem ? 30 : 1);
  const maxE = Math.max(20, ...E.map(e=>e.porSemana));
  $('modal-inner').innerHTML = `<div id="ev"><h3>📈 Sua evolução</h3>
    <p class="integ-mini">Calculado só com os seus registros. <b>Força estimada</b> (fórmula de Epley, séries de até 12 repetições) permite comparar 24 kg × 8 com 26 kg × 10 — é uma estimativa, não a carga máxima testada. A carga real mais alta aparece em cada exercício. Começo = melhor das 2 primeiras sessões; agora = melhor das 3 últimas.</p>
    ${_evFonteNota(L)}
    <h4>Força por exercício</h4>
    ${L.length ? top.map(_evLinha).join('') : '<p class="integ-mini">Ainda não há 3 sessões em 3 semanas de um mesmo exercício. Continue registrando as séries: a comparação aparece aqui.</p>'}
    ${!prem && L.length > 1 ? `<div class="ev-lock"><b>+${L.length - 1} exercícios</b> com a evolução de cada um no Premium.</div>` : ''}
    <h4>${mes.charAt(0).toUpperCase() + mes.slice(1)} até agora</h4>
    <div class="ev-mes"><div><b>${M.atual.treinos}</b><span>${M.atual.treinos === 1 ? 'treino' : 'treinos'}</span>${_evComp(M.atual.treinos, M.anterior.treinos, n=>n + (n === 1 ? ' treino' : ' treinos'))}</div>
      <div><b>${_evMil(M.atual.vol)}</b><span>levantados</span>${prem ? _evComp(M.atual.vol, M.anterior.vol, _evMil) : ''}</div>
      <div><b>${M.atual.recs}</b><span>${M.atual.recs === 1 ? 'recorde' : 'recordes'}</span></div></div>
    <h4>Equilíbrio muscular <small>séries por semana treinada (últimas 4 semanas)</small></h4>
    ${prem ? (E.length && E.poucas ? `<p class="integ-mini">Só ${E.semanas === 1 ? '1 semana' : 'semanas'} com treino nas últimas 4: ainda não dá para dizer se algum grupo está abaixo do ideal. A média aparece com 2 semanas treinadas.</p>` : E.length ? E.map(e=>{ const grande = EV_GRANDES.includes(e.grupo); const baixo = grande && e.porSemana < 10; return `<div class="ev-eq"><span>${mtEsc(e.grupo)}</span><i><em style="width:${Math.min(100, e.porSemana / maxE * 100)}%" class="${baixo ? 'baixo' : ''}"></em>${grande ? `<u style="left:${10 / maxE * 100}%;width:${10 / maxE * 100}%"></u>` : ''}</i><b>${_evKg(e.porSemana)}</b></div>`; }).join('')
      + `<p class="integ-mini">Média de ${E.semanas} ${E.semanas === 1 ? 'semana' : 'semanas'} com treino (semanas paradas não entram na conta). A faixa marcada é a referência de 10–20 séries por semana para grupos grandes (hipertrofia). É referência, não regra: iniciante evolui com menos.</p>` : '<p class="integ-mini">Sem séries registradas nas últimas 4 semanas.</p>')
      : `<div class="ev-lock">Veja quantas séries cada grupo muscular recebe por semana e quais estão abaixo do ideal — no Premium.</div>`}
    ${prem ? '' : `<button type="button" class="btn btn-primary btn-block" onclick="mtPremiumAviso('evolucao')">Ver tudo no Premium</button>`}
    <button type="button" class="btn btn-ghost btn-block" onclick="closeModal()">Fechar</button></div>`;
  $('modal-back').classList.add('on');
}
// cartão no topo do Progresso (musculação)
mtGancho('renderPerf', { depois(){
  try{
    const old = document.getElementById('ev-card'); if(old) old.remove();
    if(state.active !== 'lift') return; const wrap = document.querySelector('#scr-perf .wrap'); if(!wrap) return;
    const L = mtEvolucaoExercicios(); const b = L[0];
    const d = document.createElement('button'); d.type = 'button'; d.id = 'ev-card'; d.className = 'card ev-card'; d.onclick = mtEvolucaoAbrir;
    d.innerHTML = b && b.pct > 0 ? `<span class="ev-c-t">📈 Sua evolução</span><span class="ev-c-d"><b>${mtEsc(b.nome)}</b> ${_evPct(b)} de força estimada em ${b.dias} dias${b.conf === 'boa' ? '' : ' (poucos registros)'}</span><span class="ev-c-m">Ver todos os exercícios ›</span>`
      : `<span class="ev-c-t">📈 Sua evolução</span><span class="ev-c-d">Registre as séries por 3 semanas para ver quanto cada exercício evoluiu.</span><span class="ev-c-m">Abrir ›</span>`;
    const ref = wrap.querySelector('.card') || wrap.firstElementChild; if(ref) ref.before(d); else wrap.prepend(d);
  }catch(e){ console.log('sua evolução (cartão):', e); }
}});
// tabela de planos: o que o Premium traz agora
mtGancho('openPlanos', { depois(){
  try{ const mi = $('modal-inner'); if(!mi || mi.querySelector('#pl-rc23')) return;
    const ref = [...mi.querySelectorAll('tr')].find(tr=>/Biblioteca completa/i.test(tr.textContent)); if(!ref) return;
    const linhas = [['Ficha assistida: trocas, semana de recuperação e renovação com antes e depois', '—', '✓'],
      ['Sua evolução: força por exercício, mês a mês e equilíbrio muscular', 'destaque', 'completa']];
    linhas.reverse().forEach(([a, b, c], i)=>{ const tr = document.createElement('tr'); if(!i) tr.id = 'pl-rc23'; tr.innerHTML = `<td>${a}</td><td class="${b === '—' ? 'nao' : ''}">${b}</td><td class="sim">${c}</td>`; ref.before(tr); });
  }catch(e){ console.log('planos (RC 23):', e); }
}});
try{ MA_ANSWERS.evolucao_forca = ()=>{ const L = mtEvolucaoExercicios(); const b = L[0]; return (b ? `O exercício que mais evoluiu foi <b>${mtEsc(b.nome)}</b>: ${_evPct(b)} de força estimada em ${b.dias} dias (${b.sessoes} sessões)${b.conf === 'boa' ? '' : ' — ainda são poucos registros, então é uma estimativa aproximada'}.${mtEvFonte().completo ? '' : ' Considerei os últimos 90 dias; o histórico completo pode ser incluído na tela.'}` : 'Ainda não há 3 sessões em 3 semanas de um mesmo exercício para comparar.') + `<br><br><button class="btn btn-primary" style="padding:9px 16px;font-size:13px" onclick="closeAssistant();mtEvolucaoAbrir()">Ver Sua evolução</button>`; }; }catch(e){}
if(typeof maInterpret === 'function'){ const _maIntEV = maInterpret; maInterpret = function(txt){ const t = mtNorm(txt); if(/(quanto|o quanto) (eu )?evolui|estou evoluindo|to evoluindo|fiquei mais forte/.test(t)) return 'evolucao_forca'; return _maIntEV(txt); }; }

// ---------- Início: o cartão do Peso ocupava a linha inteira com um espaço vazio (RC 22 tirou os vizinhos) ----------
// Agora ele usa a largura: à direita, a curva das últimas pesagens e, se houver, a meta de peso com prazo.
function mtPesoCurvaSVG(){
  const W = (state.weights||[]).filter(w=>+w.weight > 0).slice().sort((a,b)=>a.date - b.date).slice(-10);
  if(W.length < 2) return '';
  const v = W.map(w=>+w.weight), mn = Math.min(...v), mx = Math.max(...v), r = (mx - mn) || 1;
  const X = i=>4 + i * 112 / (W.length - 1), Y = x=>6 + (1 - (x - mn) / r) * 34;
  const d = W.map((w,i)=>`${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(+w.weight).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 120 46" class="mp-curva" aria-hidden="true"><path d="${d} L${X(W.length-1).toFixed(1)},46 L4,46 Z" class="mp-area"/><path d="${d}" class="mp-linha"/><circle cx="${X(W.length-1).toFixed(1)}" cy="${Y(v[v.length-1]).toFixed(1)}" r="3" class="mp-ponto"/></svg>`;
}
function mtPesoCartao(){
  try{
    const m = document.querySelector('#home-metrics .met[onclick*="add-weight"]'); if(!m) return;
    m.querySelectorAll('.mp-dir').forEach(e=>e.remove());
    const curva = mtPesoCurvaSVG(); let meta = '';
    try{ const S = typeof mtMetaPesoStatus === 'function' ? mtMetaPesoStatus() : null; if(S) meta = `<span class="mp-meta">Meta ${String(S.m.kg).replace('.', ',')} kg · ${S.pct >= 100 ? 'atingida' : `faltam ${String(Math.abs(S.falta)).replace('.', ',')} kg`}</span><span class="mp-bar"><i style="width:${S.pct}%"></i></span>`; }catch(e){}
    const n = (state.weights||[]).filter(w=>+w.weight > 0).length;
    const d = document.createElement('div'); d.className = 'mp-dir';
    d.innerHTML = curva ? curva + (meta || `<span class="mp-meta">${Math.min(n, 10)} últimas pesagens</span>`) : `<span class="mp-meta">Registre outra pesagem para ver a curva</span>${meta}`;
    m.classList.add('met-peso2'); m.appendChild(d);
  }catch(e){ console.log('peso (início):', e); }
}
// o cartão é atualizado por caminhos diferentes (Início, troca de aba, nova pesagem): reaplica quando ele muda
mtGancho('renderHome', { depois(){ mtPesoCartao(); } });
mtGancho('goTab', { depois(t){ if(t === 'home') mtLogo(mtPesoCartao, 0); } });
(function(){ let fila = 0; const liga = ()=>{ const hm = document.getElementById('home-metrics'); if(!hm) return setTimeout(liga, 1000);
  new MutationObserver(()=>{ const m = hm.querySelector('.met[onclick*="add-weight"]'); if(m && m.querySelector('.mp-dir')) return; clearTimeout(fila); fila = mtLogo(mtPesoCartao, 30); }).observe(hm, { childList:true, subtree:true, characterData:true }); };
  liga(); })();

(function(){ if(document.getElementById('rc23-ev-css')) return; const s = document.createElement('style'); s.id = 'rc23-ev-css';
s.textContent = `
.ev-card{display:flex;flex-direction:column;gap:3px;width:100%;text-align:left;padding:14px;margin:0 0 12px;border:1px solid var(--border);cursor:pointer;font:inherit;color:var(--text)}
.ev-c-t{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--primary)}
.ev-c-d{font-size:14px;line-height:1.4;color:var(--text)}
.ev-c-d b{color:var(--text-strong)}
.ev-c-m{font-size:12px;font-weight:700;color:var(--text-dim)}
#ev h4{margin:16px 0 6px;font-size:14px;color:var(--text-strong)}
#ev h4 small{font-weight:600;color:var(--text-mute);font-size:12px}
.ev-ex{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--border)}
.ev-ex > div{flex:1;min-width:0}
.ev-ex b{display:block;font-size:13px;color:var(--text-strong)}
.ev-ex small{display:block;font-size:12px;color:var(--text-dim)}
.ev-pct{font:800 15px/1 var(--mono,monospace);color:var(--text-dim)}
.ev-pct.up,.ev-cmp.up{color:var(--success,#3fb37f)}
.ev-pct.down,.ev-cmp.down{color:var(--danger,#e05252)}
.ev-lock{margin:8px 0;padding:10px 12px;border-radius:12px;background:rgba(var(--primary-rgb),.08);font-size:12px;line-height:1.45;color:var(--text)}
.ev-mes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.ev-mes > div{padding:10px;border-radius:12px;background:var(--surface-2);text-align:center}
.ev-mes b{display:block;font:800 18px/1.1 var(--mono,monospace);color:var(--text-strong)}
.ev-mes span{display:block;font-size:12px;color:var(--text-dim)}
.ev-cmp{display:block;font-size:12px;margin-top:3px;color:var(--text-mute)}
.ev-eq{display:grid;grid-template-columns:84px 1fr 34px;align-items:center;gap:8px;margin:5px 0;font-size:12px}
.ev-eq > span{color:var(--text)}
.ev-eq > b{text-align:right;font-family:var(--mono,monospace);color:var(--text-strong)}
.ev-eq i{position:relative;height:10px;border-radius:999px;background:var(--surface-2);overflow:hidden}
.ev-eq em{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:var(--cheio,var(--primary))}
.ev-eq em.baixo{background:var(--warning,#e0a030)}
.ev-eq u{position:absolute;top:0;bottom:0;border-left:1px dashed var(--text-mute);border-right:1px dashed var(--text-mute)}
.ev-ex .ev-nota{display:block;font-size:12px;color:var(--warn,#d9a441);margin-top:2px}
.ev-pct.aprox{opacity:.85}
.ev-fonte{margin:10px 0;padding:10px;border-radius:12px;background:var(--surface-2);font-size:12px;line-height:1.45;color:var(--text-dim)}
.ev-fonte .btn{margin-top:8px}
#home-metrics .met.met-peso2{display:grid;grid-template-columns:minmax(0,1fr) 46%;column-gap:12px;align-items:center}
#home-metrics .met-peso2 > :not(.mp-dir){grid-column:1}
#home-metrics .met-peso2 > .mp-dir{grid-column:2;grid-row:1 / span 3;display:flex;flex-direction:column;gap:4px;min-width:0}
.mp-curva{width:100%;height:52px;display:block}
.mp-area{fill:rgba(var(--primary-rgb),.14)}
.mp-linha{fill:none;stroke:var(--primary);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mp-ponto{fill:var(--primary);stroke:var(--surface);stroke-width:1.5}
.mp-meta{font-size:12px;font-weight:700;color:var(--text-dim);text-align:right}
.mp-bar{display:block;height:5px;border-radius:999px;background:var(--surface-2);overflow:hidden}
.mp-bar i{display:block;height:100%;background:var(--cheio,var(--primary));border-radius:999px}
`; document.head.appendChild(s); })();
Object.assign(window, { mtEvFonte, mtEvCarregarArquivo, mtPesoCartao, mtPesoCurvaSVG, mt1rm, mtEvolucaoExercicios, mtEvolucaoMes, mtEquilibrio, mtEvolucaoAbrir });
