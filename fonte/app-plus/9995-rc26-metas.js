// =====================================================================
// 9995. RC 26 — Metas de desempenho (força e corrida) e "Seu progresso" no Início
// ---------------------------------------------------------------------
// METAS: o aluno escolhe
//   • FORÇA — um exercício e a força estimada que quer alcançar (1RM estimado pela fórmula de Epley, a mesma da
//     "Sua evolução", só com séries de 1 a 12 repetições). Mostra o ponto de partida, o valor de hoje (a melhor
//     das 3 últimas sessões) e a carga de trabalho equivalente (ex.: "≈ 70 kg × 8").
//   • CORRIDA — uma distância (5, 10, 21,1 ou 42,2 km) e o tempo-alvo. O tempo de hoje é o melhor tempo
//     EQUIVALENTE das corridas recentes (fórmula de Riegel, expoente 1,06; só corridas de 40% a 150% da distância
//     e de 3 km ou mais) — assim um treino de 7 km já diz algo sobre os 10 km. O recorde real aparece junto.
//   • PESO — a meta de peso que já existia (RC 21) aparece na mesma lista; continua sendo editada no Perfil.
// PREVISÃO (Premium, recurso "metasPrevisao"): reta pelos pontos (uma medida por semana, a melhor) desde que haja
//   4 pontos ou mais em 3 semanas ou mais. Diz a data provável no ritmo atual, se fica dentro do prazo e a
//   confiança (boa: 6+ pontos e a reta explica bem os pontos; senão, baixa). Sem tendência de melhora, diz isso.
//   No Básico: a meta, o progresso e o gráfico; a previsão aparece bloqueada.
// Dados: state.metasDesempenho = [{ id, tipo:'forca'|'corrida', ex, nome, km, alvo, ini:{v, em}, prazo, criadaEm,
//   concluidaEm }] — poucos itens, no documento principal (sem lista dentro de lista). Até 8 metas ativas.
// INÍCIO: o cartão "Sua evolução e meta" virou "Seu progresso": a meta principal (com barra), o exercício que mais
// evoluiu e o peso (valor + variação). O cartão separado do peso (gráfico solto, que repetia o do Perfil) sai do
// padrão do Início — uma vez, para todos; quem quiser volta com ele em "Personalizar início".
// =====================================================================
MT_RECURSOS.metasPrevisao = { nome:'Previsão das metas (quando você deve chegar lá)', desc:'No ritmo dos seus registros, a data provável de alcançar cada meta de força e de corrida, e se cabe no prazo.' };
const MD_DIA = 86400000, MD_MAX = 8;
const MD_DIST = [{ km:5, nome:'5 km' }, { km:10, nome:'10 km' }, { km:21.0975, nome:'Meia maratona' }, { km:42.195, nome:'Maratona' }];
function mdLista(){ return Array.isArray(state.metasDesempenho) ? state.metasDesempenho : (state.metasDesempenho = []); }
const mdAtivas = ()=>mdLista().filter(m=>!m.concluidaEm);
const _mdKg = n=>String(Math.round(n * 10) / 10).replace('.', ',');
function mdTempo(min){ if(!(min > 0)) return '—'; const s = Math.round(min * 60), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(ss).padStart(2, '0'); }
function mdLeTempo(t){ const p = String(t || '').trim().split(':').map(x=>+x); if(p.some(x=>isNaN(x)) || p.length < 2 || p.length > 3) return 0; const [h, m, s] = p.length === 3 ? p : [0, p[0], p[1]]; if(s >= 60 || (p.length === 3 && m >= 60)) return 0; return h * 60 + m + s / 60; }
const _mdData = t=>new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'short', year:'numeric' }).replace('.', '');
const _mdMes = t=>new Date(t).toLocaleDateString('pt-BR', { month:'long', year:'numeric' });
const _mdDistNome = km=>{ const d = MD_DIST.find(x=>Math.abs(x.km - km) < 0.01); return d ? d.nome : String(km).replace('.', ',') + ' km'; };

// ---------- séries (um ponto por sessão; para a previsão, o melhor de cada semana) ----------
function mdSerieForca(ex){
  try{
    const L = (mtEvFonte().prog[ex] || []).filter(p=>p && p.sets && p.sets.length).slice().sort((a,b)=>a.date - b.date);
    return L.map(p=>{ const m = _evMelhor(p); return m ? { t:+p.date, v:Math.round(m.v * 10) / 10, kg:m.kg, reps:m.reps } : null; }).filter(Boolean);
  }catch(e){ return []; }
}
function mdSerieCorrida(km){
  try{
    const H = (state.modules.run && state.modules.run.history) || [];
    return H.filter(r=>_ehCorrida(r) && +r.distance >= Math.max(3, km * 0.4) && +r.distance <= km * 1.5 && +r.duration > 0 && !(r.imp && r.imp.valido === false))
      .map(r=>({ t:+r.at, v:Math.round(+r.duration * Math.pow(km / +r.distance, 1.06) * 100) / 100, km:+r.distance, min:+r.duration }))
      .sort((a,b)=>a.t - b.t);
  }catch(e){ return []; }
}
function mdSerie(m){ return m.tipo === 'forca' ? mdSerieForca(m.ex) : mdSerieCorrida(m.km); }
const mdMelhor = (m, a, b)=>m.tipo === 'forca' ? Math.max(a, b) : Math.min(a, b);
// valor de hoje: a melhor das 3 últimas medidas (o mesmo critério da "Sua evolução")
function mdAtual(m, S){ S = S || mdSerie(m); if(!S.length) return null; return S.slice(-3).reduce((x, p)=>x == null ? p.v : mdMelhor(m, x, p.v), null); }
function mdProgresso(m, atual){
  if(atual == null || !m.ini || m.ini.v == null) return 0;
  const tot = m.alvo - m.ini.v, feito = atual - m.ini.v;
  if(!tot) return 100;
  return Math.max(0, Math.min(100, Math.round(feito / tot * 100)));
}
const mdAlcancou = (m, atual)=>atual != null && (m.tipo === 'forca' ? atual >= m.alvo : atual <= m.alvo);
// previsão: reta pelos melhores valores de cada semana desde a criação da meta (ou das últimas 8 semanas, se a meta é nova)
function mdPrevisao(m, S){
  S = S || mdSerie(m);
  const desde = Math.min(m.criadaEm || Date.now(), Date.now() - 56*MD_DIA);
  const sem = {}; S.filter(p=>p.t >= desde).forEach(p=>{ const k = Math.floor(p.t / (7*MD_DIA)); if(!sem[k] || mdMelhor(m, p.v, sem[k].v) === p.v && p.v !== sem[k].v) sem[k] = p; });
  const P = Object.values(sem).sort((a,b)=>a.t - b.t);
  if(P.length < 4 || P[P.length-1].t - P[0].t < 21*MD_DIA) return { ok:false, pontos:P.length, motivo:`A previsão precisa de 4 semanas com registro em 3 semanas ou mais (agora: ${P.length}).` };
  const n = P.length, xs = P.map(p=>(p.t - P[0].t) / MD_DIA), ys = P.map(p=>p.v);
  const mx = xs.reduce((a,b)=>a + b, 0) / n, my = ys.reduce((a,b)=>a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i)=>{ sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; });
  const a = sxx ? sxy / sxx : 0, b = my - a * mx, r2 = (sxx && syy) ? (sxy * sxy) / (sxx * syy) : 0;
  const melhora = m.tipo === 'forca' ? a > 0.0005 : a < -0.0005;
  const conf = n >= 6 && r2 >= 0.5 ? 'boa' : 'baixa';
  if(!melhora) return { ok:true, pontos:n, a, b, t0:P[0].t, r2, conf, semTendencia:true };
  const dias = (m.alvo - b) / a; const quando = P[0].t + dias * MD_DIA;
  const longe = quando - Date.now() > 540*MD_DIA;
  return { ok:true, pontos:n, a, b, t0:P[0].t, r2, conf, quando:Math.max(quando, Date.now()), longe, noPrazo: m.prazo ? quando <= m.prazo : null };
}
// texto da previsão
function mdPrevisaoTxt(m, PV){
  if(!PV) return '';
  if(!PV.ok) return PV.motivo;
  if(PV.semTendencia) return 'No ritmo das últimas semanas, ainda não há tendência de melhora. Normal em fases de manutenção ou depois de pausas.';
  if(PV.longe) return 'No ritmo atual, levaria mais de um ano e meio. Vale rever o alvo ou dividir em etapas.';
  let t = `No ritmo atual, por volta de <b>${_mdMes(PV.quando)}</b>`;
  if(PV.noPrazo === true) t += ' — dentro do prazo';
  else if(PV.noPrazo === false) t += ` — depois do prazo (${_mdData(m.prazo)})`;
  return t + `. Confiança ${PV.conf === 'boa' ? 'boa' : 'baixa (poucos registros ou bastante variação)'}.`;
}

// ---------- estado de cada meta (com a meta de peso da RC 21 junto) ----------
function mdItens(){
  const out = mdAtivas().map(m=>{ const S = mdSerie(m), at = mdAtual(m, S); return { m, S, atual:at, pct:mdProgresso(m, at) }; });
  try{ const P = mtMetaPesoStatus(); if(P) out.push({ peso:true, P, pct:P.pct }); }catch(e){}
  return out;
}
// a meta "principal" (Início): a de prazo mais próximo; sem prazo, a mais adiantada
function mdPrincipal(){
  const L = mdItens(); if(!L.length) return null;
  return L.slice().sort((x, y)=>{ const px = x.peso ? x.P.m.ate : x.m.prazo, py = y.peso ? y.P.m.ate : y.m.prazo; if(px && py) return px - py; if(px) return -1; if(py) return 1; return y.pct - x.pct; })[0];
}
// meta alcançada: marca, avisa uma vez e vai para "Concluídas"
function mdConfere(){
  let mudou = false;
  mdAtivas().forEach(m=>{ const at = mdAtual(m); if(mdAlcancou(m, at)){ m.concluidaEm = Date.now(); m.final = at; mudou = true; try{ toast(`🎯 Meta alcançada: ${m.tipo === 'forca' ? `${m.nome} — ${_mdKg(m.alvo)} kg` : `${_mdDistNome(m.km)} em ${mdTempo(m.alvo)}`}`); }catch(e){} } });
  if(mudou){ const L = mdLista(), conc = L.filter(m=>m.concluidaEm); if(conc.length > 20) state.metasDesempenho = L.filter(m=>!m.concluidaEm).concat(conc.slice(-20)); try{ saveData(); }catch(e){} }
  return mudou;
}

// ---------- desenho ----------
function _mdTitulo(m){ return m.tipo === 'forca' ? mtEsc(m.nome || 'Exercício') : _mdDistNome(m.km); }
function _mdValor(m, v){ return v == null ? '—' : m.tipo === 'forca' ? _mdKg(v) + ' kg' : mdTempo(v); }
function _mdLinha(it){
  if(it.peso){ const P = it.P; return `<button type="button" class="md-l" onclick="goTab('profile')"><span class="md-ico peso">${_icoHtml('target')}</span>
    <span class="md-t"><b>Peso</b><small>${_mdKg(P.atual)} → ${_mdKg(P.m.kg)} kg${P.status === 'Meta atingida' ? ' · atingida' : P.m.ate ? ` · até ${_mdData(P.m.ate)}` : ''}</small><span class="md-bar"><i style="width:${P.pct}%"></i></span></span><span class="md-p">${P.pct}%</span></button>`; }
  const m = it.m;
  return `<button type="button" class="md-l" onclick="mdVer('${m.id}')"><span class="md-ico ${m.tipo}">${_icoHtml(m.tipo === 'forca' ? 'dumbbell' : 'run')}</span>
    <span class="md-t"><b>${_mdTitulo(m)}</b><small>${_mdValor(m, it.atual)} → <strong>${_mdValor(m, m.alvo)}</strong>${m.prazo ? ` · até ${_mdData(m.prazo)}` : ''}</small><span class="md-bar"><i style="width:${it.pct}%"></i></span></span><span class="md-p">${it.pct}%</span></button>`;
}
function mdCartaoHTML(){
  const L = mdItens(), conc = mdLista().filter(m=>m.concluidaEm).length;
  return `<div class="md-cab"><h3>Suas metas</h3>${mdAtivas().length < MD_MAX ? `<button type="button" class="md-nova" onclick="mdNova()">+ Nova meta</button>` : ''}</div>
    ${L.length ? L.map(_mdLinha).join('') : `<p class="md-vazio">Escolha um alvo de força (ex.: supino) ou de corrida (ex.: 5 km em 25 min). O app acompanha pelos seus registros${mtTem('metasPrevisao') ? ' e diz quando você deve chegar lá' : ''}.</p>`}
    ${conc ? `<button type="button" class="md-conc" onclick="mdConcluidas()">Concluídas (${conc}) ›</button>` : ''}`;
}
function mdCartao(){
  try{
    const wrap = document.querySelector('#scr-perf .wrap'); if(!wrap) return;
    mdConfere();
    let el = $('mt-metas'); if(!el){ el = document.createElement('section'); el.id = 'mt-metas'; el.className = 'card md-card'; wrap.prepend(el); }
    el.innerHTML = mdCartaoHTML();
  }catch(e){ console.log('metas (cartão):', e); }
}
mtGancho('goTab', { depois(t){ if(t === 'perf') mtLogo(mdCartao, 20); } });
if(typeof window.renderPerf === 'function') mtGancho('renderPerf', { depois(){ mtLogo(mdCartao, 0); } });

// gráfico pequeno: pontos, linha do alvo e (Premium) a reta da tendência
function mdGraficoSVG(m, S, PV){
  const pts = S.filter(p=>p.t >= Date.now() - 120*MD_DIA); if(pts.length < 2) return '';
  const W = 300, H = 120, pad = 10;
  const t0 = pts[0].t, t1 = Math.max(pts[pts.length-1].t, PV && PV.quando && !PV.longe ? Math.min(PV.quando, Date.now() + 120*MD_DIA) : 0, m.prazo || 0) || pts[pts.length-1].t;
  const vs = pts.map(p=>p.v).concat([m.alvo]); let lo = Math.min(...vs), hi = Math.max(...vs); const d = (hi - lo) || 1; lo -= d * 0.12; hi += d * 0.12;
  const X = t=>pad + (t - t0) / Math.max(1, t1 - t0) * (W - 2*pad), Y = v=>m.tipo === 'forca' ? H - pad - (v - lo) / (hi - lo) * (H - 2*pad) : pad + (v - lo) / (hi - lo) * (H - 2*pad);
  const linha = pts.map((p, i)=>`${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('');
  let tend = '';
  if(PV && PV.ok && !PV.semTendencia && mtTem('metasPrevisao')){ const ya = PV.b + PV.a * ((t0 - PV.t0) / MD_DIA), yb = PV.b + PV.a * ((t1 - PV.t0) / MD_DIA); tend = `<path class="md-g-tend" d="M${X(t0).toFixed(1)} ${Y(ya).toFixed(1)}L${X(t1).toFixed(1)} ${Y(yb).toFixed(1)}"/>`; }
  return `<svg class="md-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico da meta: ${pts.length} registros nos últimos 4 meses">
    <path class="md-g-alvo" d="M${pad} ${Y(m.alvo).toFixed(1)}H${W - pad}"/><text class="md-g-tx" x="${W - pad}" y="${(Y(m.alvo) - 4).toFixed(1)}" text-anchor="end">meta ${_mdValor(m, m.alvo)}</text>
    ${tend}<path class="md-g-lin" d="${linha}"/>${pts.map(p=>`<circle class="md-g-pt" cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="2.6"/>`).join('')}
    ${m.prazo && m.prazo <= t1 ? `<path class="md-g-prazo" d="M${X(m.prazo).toFixed(1)} ${pad}V${H - pad}"/>` : ''}</svg>`;
}
function mdVer(id){
  const m = mdLista().find(x=>x.id === id); if(!m) return;
  const S = mdSerie(m), at = mdAtual(m, S), pct = mdProgresso(m, at), PV = mdPrevisao(m, S), prem = mtTem('metasPrevisao');
  const ult = S[S.length-1];
  let hoje = '';
  if(m.tipo === 'forca' && ult) hoje = `Na última sessão, a melhor série: ${_mdKg(ult.kg)} kg × ${ult.reps}. Para ${_mdKg(m.alvo)} kg estimados, por exemplo: ${_mdKg(m.alvo / (1 + 8/30))} kg × 8 ou ${_mdKg(m.alvo / (1 + 5/30))} kg × 5.`;
  if(m.tipo === 'corrida'){ let rec = null; try{ rec = rRecordesDe((state.modules.run.history||[]))[({5:'5', 10:'10', 21.0975:'21', 42.195:'42'})[m.km]]; }catch(e){} hoje = `Tempo equivalente pelas corridas recentes${ult ? ` (a última: ${String(ult.km).replace('.', ',')} km em ${mdTempo(ult.min)})` : ''}.${rec ? ` Recorde real nessa distância: ${mdTempo(rec.min)}.` : ''}`; }
  $('modal-inner').innerHTML = `<div class="md-ver">
    <div class="md-ver-top"><span class="md-ico ${m.tipo}">${_icoHtml(m.tipo === 'forca' ? 'dumbbell' : 'run')}</span><div><small>${m.tipo === 'forca' ? 'Meta de força (estimada)' : 'Meta de corrida'}</small><h3>${_mdTitulo(m)}: ${_mdValor(m, m.alvo)}</h3></div></div>
    <div class="md-ver-nums"><div><small>Início</small><b>${_mdValor(m, m.ini && m.ini.v)}</b></div><div><small>Hoje</small><b>${_mdValor(m, at)}</b></div><div><small>Meta</small><b>${_mdValor(m, m.alvo)}</b></div></div>
    <div class="md-bar grande"><i style="width:${pct}%"></i></div><p class="md-ver-p">${pct}% do caminho${m.prazo ? ` · prazo ${_mdData(m.prazo)}` : ' · sem prazo'}</p>
    ${mdGraficoSVG(m, S, PV)}
    <p class="md-ver-tx">${hoje || 'Ainda sem registros que sirvam para esta meta.'}</p>
    <div class="md-prev ${prem ? '' : 'bloq'}"><b>${_icoHtml('chart')} Previsão</b><p>${prem ? mdPrevisaoTxt(m, PV) : 'No Premium: a data provável de alcançar esta meta no ritmo dos seus registros e se cabe no prazo.'}</p></div>
    <div class="md-ver-bts"><button type="button" class="btn btn-ghost" onclick="mdNova('${m.tipo}','${m.id}')">Editar</button><button type="button" class="btn btn-ghost md-x" onclick="mdExcluir('${m.id}')">Excluir</button></div>
    <button type="button" class="btn btn-primary btn-block" onclick="closeModal()">Fechar</button></div>`;
  $('modal-back').classList.add('on');
}
function mdConcluidas(){
  const L = mdLista().filter(m=>m.concluidaEm).slice().reverse();
  $('modal-inner').innerHTML = `<h3>Metas concluídas</h3>${L.map(m=>`<div class="md-l done"><span class="md-ico ${m.tipo}">${_icoHtml('check')}</span><span class="md-t"><b>${_mdTitulo(m)}: ${_mdValor(m, m.alvo)}</b><small>alcançada em ${_mdData(m.concluidaEm)}${m.ini && m.ini.em ? ` · começou em ${_mdData(m.ini.em)}` : ''}</small></span></div>`).join('') || '<p class="md-vazio">Nenhuma ainda.</p>'}
    <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button>`;
  $('modal-back').classList.add('on');
}
async function mdExcluir(id){
  const m = mdLista().find(x=>x.id === id); if(!m) return;
  if(!await mtPerguntar({ titulo:`Excluir a meta "${m.tipo === 'forca' ? m.nome : _mdDistNome(m.km)}"?`, texto:'Os seus registros de treino não mudam.', sim:'Excluir', perigo:true })) return;
  state.metasDesempenho = mdLista().filter(x=>x.id !== id); saveData(); closeModal(); mdCartao(); try{ mtInicioEvo(); }catch(e){}
}

// ---------- criar / editar ----------
let _md = null;
function _mdExercicios(){
  const prog = (()=>{ try{ return mtEvFonte().prog; }catch(e){ return {}; } })(); const vistos = new Set(); const out = [];
  try{ (state.modules.lift.plan.workouts||[]).forEach(w=>(w.exercises||[]).forEach(e=>{ if(vistos.has(e.id)) return; try{ if(typeof exUsaTempo === 'function' && exUsaTempo(e.id)) return; }catch(_){} vistos.add(e.id); out.push({ id:e.id, nome:e.name }); })); }catch(e){}
  Object.keys(prog).forEach(id=>{ if(vistos.has(id)) return; try{ if(typeof exUsaTempo === 'function' && exUsaTempo(id)) return; }catch(_){} vistos.add(id); out.push({ id, nome:_evNome(id) || id }); });
  return out.map(x=>{ const S = mdSerieForca(x.id); return Object.assign(x, { n:S.length, atual:mdAtual({ tipo:'forca' }, S) }); }).sort((a,b)=>b.n - a.n || a.nome.localeCompare(b.nome));
}
function mdNova(tipo, id){
  const ed = id ? mdLista().find(x=>x.id === id) : null;
  if(!ed && mdAtivas().length >= MD_MAX) return toast(`Até ${MD_MAX} metas ao mesmo tempo. Conclua ou exclua uma antes.`);
  _md = ed ? { id:ed.id, tipo:ed.tipo, ex:ed.ex, km:ed.km, alvo:ed.alvo, prazo:ed.prazo || null } : { tipo:tipo || 'forca', ex:null, km:5, alvo:null, prazo:null };
  _mdTela();
}
function _mdSugestao(){
  if(_md.tipo === 'forca'){ const e = _mdExercicios().find(x=>x.id === _md.ex); return e && e.atual ? Math.round(e.atual * 1.07 / 2.5) * 2.5 : null; }
  const at = mdAtual({ tipo:'corrida' }, mdSerieCorrida(_md.km)); return at ? Math.floor(at * 0.96 * 60 / 15) * 15 / 60 : null;
}
function _mdTela(){
  const t = _md.tipo, novo = !_md.id;
  let corpo = '';
  if(t === 'forca'){
    const L = _mdExercicios(); if(!_md.ex && L.length) _md.ex = L[0].id;
    const e = L.find(x=>x.id === _md.ex);
    corpo = `<label class="md-lb">Exercício</label><select class="input" onchange="_md.ex=this.value;_md.alvo=null;_mdTela()" aria-label="Exercício">${L.map(x=>`<option value="${mtEsc(x.id)}" ${x.id === _md.ex ? 'selected' : ''}>${mtEsc(x.nome)}${x.atual ? ` — hoje ≈ ${_mdKg(x.atual)} kg` : ' — sem registros ainda'}</option>`).join('')}</select>
      <p class="md-dica">${e && e.atual ? `Força estimada hoje: <b>${_mdKg(e.atual)} kg</b> (a melhor das 3 últimas sessões). É o peso que você levantaria 1 vez — não precisa testar: o app calcula pelas suas séries de 1 a 12 repetições.` : 'Sem séries registradas neste exercício: a meta começa a contar a partir do primeiro registro.'}</p>
      <label class="md-lb">Força estimada a alcançar (kg)</label><input class="input" type="number" inputmode="decimal" step="0.5" min="1" id="md-alvo" value="${_md.alvo || _mdSugestao() || ''}" aria-label="Força estimada a alcançar em kg">`;
  } else {
    const at = mdAtual({ tipo:'corrida' }, mdSerieCorrida(_md.km));
    corpo = `<label class="md-lb">Distância</label><div class="md-chips">${MD_DIST.map(d=>`<button type="button" class="filter-chip ${Math.abs(d.km - _md.km) < 0.01 ? 'on' : ''}" onclick="_md.km=${d.km};_md.alvo=null;_mdTela()">${d.nome}</button>`).join('')}</div>
      <p class="md-dica">${at ? `Tempo equivalente hoje: <b>${mdTempo(at)}</b> (pelas suas corridas recentes de distância parecida).` : 'Sem corridas recentes de distância parecida: a meta começa a contar a partir delas.'}</p>
      <label class="md-lb">Tempo-alvo (${_md.km >= 21 ? 'h:mm:ss' : 'mm:ss'})</label><input class="input" type="text" inputmode="numeric" data-teclado="1" id="md-alvo" placeholder="${_md.km >= 21 ? '1:55:00' : '25:00'}" value="${_md.alvo ? mdTempo(_md.alvo) : (_mdSugestao() ? mdTempo(_mdSugestao()) : '')}" aria-label="Tempo-alvo">`;
  }
  $('modal-inner').innerHTML = `<div class="md-form"><h3>${novo ? 'Nova meta' : 'Editar meta'}</h3>
    ${novo ? `<div class="mod-toggle md-tipo" role="group" aria-label="Tipo de meta"><button type="button" class="seg ${t === 'forca' ? 'on' : ''}" onclick="_md.tipo='forca';_md.alvo=null;_mdTela()">${_icoHtml('dumbbell')} Força</button><button type="button" class="seg ${t === 'corrida' ? 'on' : ''}" onclick="_md.tipo='corrida';_md.alvo=null;_mdTela()">${_icoHtml('run')} Corrida</button><button type="button" class="seg" onclick="closeModal();mtMetaPesoEditar()">${_icoHtml('target')} Peso</button></div>` : ''}
    ${corpo}
    <label class="md-lb">Prazo (opcional)</label><input class="input" type="date" id="md-prazo" value="${_md.prazo ? new Date(_md.prazo).toISOString().slice(0,10) : ''}" min="${new Date(Date.now() + MD_DIA).toISOString().slice(0,10)}" aria-label="Prazo">
    <p class="md-erro" id="md-erro" role="alert"></p>
    <button type="button" class="btn btn-primary btn-block" onclick="mdSalvar()">${novo ? 'Criar meta' : 'Salvar'}</button>
    <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button></div>`;
  $('modal-back').classList.add('on');
}
function mdSalvar(){
  const erro = t=>{ const e = $('md-erro'); if(e) e.textContent = t; return false; };
  const v = ($('md-alvo') || {}).value, pz = ($('md-prazo') || {}).value;
  const alvo = _md.tipo === 'forca' ? +String(v).replace(',', '.') : mdLeTempo(v);
  if(!(alvo > 0)) return erro(_md.tipo === 'forca' ? 'Informe a força a alcançar, em kg.' : 'Informe o tempo no formato ' + (_md.km >= 21 ? 'h:mm:ss (ex.: 1:55:00).' : 'mm:ss (ex.: 25:00).'));
  if(_md.tipo === 'forca' && !_md.ex) return erro('Escolha o exercício.');
  const S = _md.tipo === 'forca' ? mdSerieForca(_md.ex) : mdSerieCorrida(_md.km), at = mdAtual({ tipo:_md.tipo }, S);
  if(at != null && (_md.tipo === 'forca' ? alvo <= at : alvo >= at)) return erro(`Você já está em ${_md.tipo === 'forca' ? _mdKg(at) + ' kg' : mdTempo(at)}. Escolha um alvo ${_md.tipo === 'forca' ? 'maior' : 'menor'} que isso.`);
  if(at != null && (_md.tipo === 'forca' ? alvo > at * 1.6 : alvo < at * 0.7)) return erro('Esse alvo é muito distante do seu nível atual. Que tal uma etapa intermediária? (Você pode criar outra meta depois.)');
  const prazo = pz ? new Date(pz + 'T12:00:00').getTime() : null;
  if(prazo && prazo <= Date.now()) return erro('O prazo precisa ser uma data futura.');
  const L = mdLista();
  if(_md.id){ const m = L.find(x=>x.id === _md.id); if(m){ m.alvo = alvo; m.prazo = prazo; if(m.tipo === 'forca') m.ex = _md.ex; else m.km = _md.km; if(m.tipo === 'forca') m.nome = _evNome(m.ex) || m.nome; } }
  else L.push({ id:'md' + Date.now().toString(36), tipo:_md.tipo, ex:_md.tipo === 'forca' ? _md.ex : null, nome:_md.tipo === 'forca' ? (_evNome(_md.ex) || '') : null, km:_md.tipo === 'corrida' ? _md.km : null,
    alvo, ini:{ v:at, em:Date.now() }, prazo, criadaEm:Date.now(), concluidaEm:null });
  // meta criada sem registros: o ponto de partida é o 1º registro que aparecer
  L.forEach(m=>{ if(!m.concluidaEm && m.ini && m.ini.v == null){ const S2 = mdSerie(m); if(S2.length) m.ini = { v:S2[0].v, em:S2[0].t }; } });
  saveData(); closeModal(); toast(_md.id ? 'Meta atualizada.' : 'Meta criada. Ela aparece em Progresso e no Início.'); mdCartao(); try{ mtInicioEvo(); }catch(e){}
}

// ---------- Início: "Seu progresso" (no lugar de "Sua evolução e meta") ----------
function _mdPesoLinha(){
  try{
    const W = (state.weights || []).slice().sort((a,b)=>a.date - b.date); if(!W.length) return '';
    const u = W[W.length-1], p = W[0], d = +(u.weight - p.weight).toFixed(1);
    return `<button type="button" class="sp-l" onclick="goTab('profile')"><span class="sp-ico">${_icoHtml('scale')}</span><span class="sp-t"><small>Peso</small><b>${_mdKg(u.weight)} kg</b></span><span class="sp-v">${W.length > 1 ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${_mdKg(Math.abs(d))} kg desde o início` : 'registre de novo para ver a variação'}</span></button>`;
  }catch(e){ return ''; }
}
window.mtInicioEvoHTML = function(){
  let b = null; try{ b = mtEvolucaoExercicios().find(x=>x.pct > 0); }catch(e){}
  const meta = mdPrincipal(), peso = _mdPesoLinha();
  if(!b && !meta && !peso) return '';
  const pct = x=>(typeof _evPct === 'function' ? _evPct(x) : '+' + x.pct + '%');
  const metaL = meta ? (meta.peso
    ? `<button type="button" class="sp-l" onclick="goTab('profile')"><span class="sp-ico meta">${_icoHtml('target')}</span><span class="sp-t"><small>Meta · ${_mdKg(meta.P.m.kg)} kg</small><b>Peso</b><span class="md-bar"><i style="width:${meta.pct}%"></i></span></span><span class="sp-v">${meta.pct >= 100 || meta.P.falta == null ? meta.pct + '%' : `faltam ${_mdKg(Math.abs(meta.P.falta))} kg`}</span></button>`
    : `<button type="button" class="sp-l" onclick="mdVer('${meta.m.id}')"><span class="sp-ico meta">${_icoHtml('target')}</span><span class="sp-t"><small>Meta · ${_mdValor(meta.m, meta.m.alvo)}${mdItens().length > 1 ? ` · 1 de ${mdItens().length}` : ''}</small><b>${_mdTitulo(meta.m)}</b><span class="md-bar"><i style="width:${meta.pct}%"></i></span></span><span class="sp-v">${meta.pct}%</span></button>`)
    : `<button type="button" class="sp-l sp-cta" onclick="mdNova()"><span class="sp-ico meta">${_icoHtml('target')}</span><span class="sp-t"><small>Meta</small><b>Definir uma meta</b><span class="sp-sub">força, corrida ou peso</span></span><span class="sp-v">›</span></button>`;
  const evoL = b ? `<button type="button" class="sp-l" onclick="mtEvolucaoAbrir()"><span class="sp-ico">${_icoHtml('chart')}</span><span class="sp-t"><small>Mais evoluiu</small><b>${mtEsc(b.nome)}</b></span><span class="sp-v up">${pct(b)}<small>em ${b.dias} dias</small></span></button>` : '';
  return `<div class="sp-cab"><h3>Seu progresso</h3></div>${metaL}${evoL}${peso}`;
};
try{ const ib = INICIO_BLOCOS.find(b=>b.k === 'evolucao'); if(ib){ ib.nome = 'Seu progresso'; ib.desc = 'Meta principal, o exercício que mais evoluiu e o peso'; } }catch(e){}
// o cartão separado do peso sai do padrão do Início uma vez (o peso agora está em "Seu progresso" e o gráfico no Perfil)
function mdInicioPesoUmaVez(){
  try{
    if(!state || !state.user) return; state.prefs = state.prefs || {};
    if(state.prefs.rc26Peso) return; state.prefs.rc26Peso = Date.now();
    if(Array.isArray(state.inicioOcultos) && !state.inicioOcultos.includes('peso')) state.inicioOcultos.push('peso');
    saveData();
  }catch(e){}
}
if(typeof window.mtInicioPadraoOcultos === 'function'){ const _ipoRC26 = window.mtInicioPadraoOcultos; window.mtInicioPadraoOcultos = function(){ const r = (_ipoRC26.apply(this, arguments) || []).slice(); if(!r.includes('peso')) r.push('peso'); return r; }; }
mtGancho('bootAfterAuth', { depois(){ mdInicioPesoUmaVez(); try{ mdConfere(); }catch(e){} } });
try{ if(window.__mtOk && state && state.user) mdInicioPesoUmaVez(); }catch(e){}

// resíduo achado na auditoria da RC 26: o texto das Integrações ainda citava "calorias do dia" (era da alimentação)
mtGancho('openIntegracoes', { depois(){ try{ document.querySelectorAll('#modal-inner .integ-p').forEach(p=>{ if(/calorias do dia/.test(p.innerHTML)) p.innerHTML = p.innerHTML.replace('nos recordes, nas calorias do dia e nas análises', 'nos recordes e nas análises'); }); }catch(e){} } });

(function(){ if(document.getElementById('rc26-css')) return; const s = document.createElement('style'); s.id = 'rc26-css';
s.textContent = `
#scr-perf .wrap > #mt-metas{order:2!important}
.md-card{padding:14px 14px 8px}
.md-cab{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 6px}
.md-cab h3{margin:0;font-size:16px;color:var(--text-strong)}
.md-nova{border:1px solid var(--line-primary,var(--border));background:var(--tint-primary);color:var(--primary);font:700 13px/1 Outfit,system-ui,sans-serif;padding:9px 12px;border-radius:999px;cursor:pointer;min-height:36px}
.md-vazio{margin:4px 2px 8px;font-size:13px;line-height:1.45;color:var(--text-dim)}
.md-l{display:flex;align-items:center;gap:12px;width:100%;padding:10px 4px;border:0;border-top:1px solid var(--border);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.md-cab + .md-l{border-top:0}
.md-ico{flex:0 0 36px;height:36px;border-radius:12px;display:grid;place-items:center;background:var(--tint-primary);color:var(--primary)}
.md-ico.forca{background:color-mix(in srgb,var(--lift) 16%,transparent);color:var(--lift)} .md-ico.corrida{background:color-mix(in srgb,var(--run) 16%,transparent);color:var(--run)}
.md-ico svg{width:19px;height:19px} .md-ico .ico{color:inherit!important}
.md-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.md-t b{font-size:14px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.md-t small{font-size:12px;color:var(--text-dim);font-variant-numeric:tabular-nums} .md-t small strong{color:var(--text-strong);font-weight:800}
.md-bar{display:block;height:6px;border-radius:999px;background:var(--surface-2);overflow:hidden;margin-top:3px}
.md-bar i{display:block;height:100%;border-radius:999px;background:var(--accent)}
.md-bar.grande{height:9px;margin:12px 0 6px}
.md-p{font-weight:800;font-variant-numeric:tabular-nums;color:var(--text-strong);min-width:40px;text-align:right}
.md-conc{display:block;width:100%;margin:2px 0 0;padding:10px 4px;border:0;border-top:1px solid var(--border);background:transparent;color:var(--primary);font:700 13px/1 Outfit,system-ui,sans-serif;text-align:left;cursor:pointer}
.md-l.done{cursor:default} .md-l.done .md-ico{color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}
/* tela da meta */
.md-ver-top{display:flex;align-items:center;gap:12px;margin-bottom:12px} .md-ver-top small{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)} .md-ver-top h3{margin:2px 0 0;font-size:20px}
.md-ver-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.md-ver-nums div{background:var(--surface-2);border-radius:12px;padding:10px;text-align:center} .md-ver-nums small{display:block;font-size:12px;color:var(--text-mute)} .md-ver-nums b{font-size:18px;font-variant-numeric:tabular-nums;color:var(--text-strong)}
.md-ver-p{margin:0 0 8px;font-size:12px;color:var(--text-dim)}
.md-graf{width:100%;height:auto;display:block;margin:6px 0 4px}
.md-g-alvo{stroke:var(--accent);stroke-width:1.2;stroke-dasharray:4 4;fill:none} .md-g-tx{fill:var(--accent);font:700 10px Outfit,system-ui,sans-serif}
.md-g-lin{stroke:var(--primary);stroke-width:2;fill:none;stroke-linejoin:round;stroke-linecap:round} .md-g-pt{fill:var(--primary)}
.md-g-tend{stroke:var(--text-mute);stroke-width:1.2;stroke-dasharray:2 4;fill:none} .md-g-prazo{stroke:var(--border-strong,var(--border));stroke-width:1;stroke-dasharray:3 3}
.md-ver-tx{font-size:13px;line-height:1.5;color:var(--text-dim);margin:8px 0}
.md-prev{border:1px solid var(--border);border-radius:16px;padding:12px;margin:8px 0 12px}
.md-prev b{display:flex;align-items:center;gap:6px;font-size:13.5px} .md-prev b svg{width:16px;height:16px} .md-prev p{margin:6px 0 0;font-size:13.5px;line-height:1.5;color:var(--text)}
.md-prev.bloq p{color:var(--text-dim)} .md-prev.bloq b::after{content:"Premium";margin-left:auto;font-size:12px;font-weight:800;color:var(--primary);background:var(--tint-primary);padding:2px 8px;border-radius:999px}
.md-ver-bts{display:flex;gap:8px;margin-bottom:8px} .md-ver-bts .btn{flex:1}
.md-x{color:var(--danger)!important}
/* formulário */
.md-form .md-lb{display:block;font-size:12px;font-weight:800;color:var(--text-dim);margin:14px 0 6px}
.md-form .md-tipo{margin:4px 0 2px} .md-form .md-tipo .seg{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;padding:9px 4px}
.md-form .md-tipo .seg svg{width:16px;height:16px}
.md-dica{margin:8px 0 0;font-size:12px;line-height:1.5;color:var(--text-dim)}
.md-chips{display:flex;flex-wrap:wrap;gap:6px}
.md-erro{min-height:18px;margin:10px 0 6px;font-size:13px;color:var(--danger)}
/* Início: Seu progresso */
#home-evo.he-card{padding:12px 12px 6px}
#home-evo .sp-cab h3{margin:0 4px 4px;font-size:16px;color:var(--text-strong)}
#home-evo .sp-l{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 4px;border:0;border-top:1px solid var(--border);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
#home-evo .sp-cab + .sp-l{border-top:0}
#home-evo .sp-ico{flex:0 0 34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--tint-primary);color:var(--primary)} #home-evo .sp-ico svg{width:18px;height:18px} #home-evo .sp-ico .ico{color:inherit!important}
#home-evo .sp-ico.meta{background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent)}
#home-evo .sp-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#home-evo .sp-t small{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}
#home-evo .sp-t b{font-size:14px;color:var(--text-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#home-evo .sp-v{flex:0 0 auto;text-align:right;font-weight:800;font-variant-numeric:tabular-nums;color:var(--text-strong);font-size:13px;display:flex;flex-direction:column;align-items:flex-end;max-width:46%}
#home-evo .sp-v small{font-size:12px;font-weight:600;color:var(--text-dim)} #home-evo .sp-v.up{color:var(--accent)}
#home-evo .sp-l .sp-v:not(.up){font-weight:600;font-size:12px;color:var(--text-dim)}
#home-evo .sp-cta b{color:var(--primary)} #home-evo .sp-sub{font-size:12px;color:var(--text-dim)}
`; document.head.appendChild(s); })();
Object.assign(window, { mdLista, mdItens, mdPrincipal, mdSerieForca, mdSerieCorrida, mdAtual, mdProgresso, mdPrevisao, mdPrevisaoTxt, mdConfere, mdCartao, mdVer, mdNova, mdSalvar, mdExcluir, mdConcluidas, mdTempo, mdLeTempo, mdInicioPesoUmaVez });
