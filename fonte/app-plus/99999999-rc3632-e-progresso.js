// =====================================================================
// RC 36.32 — PROGRESSO, HISTÓRICO E METAS. Testes: testes/rc3632-progresso.test.js e testes/ia/rc3632_progresso.py
//  1. "Semana e mês do plano" (antes "Metas") usa a semana de segunda a domingo e o mês do calendário, com a mesma conta
//     do Início. Antes usava os últimos 7 e 30 dias, e os números não batiam com os da semana;
//  2. a sequência saiu desse cartão porque já aparece no resumo, logo acima;
//  3. gráfico do ano e do trimestre: os treinos que já foram para o arquivo voltam a contar;
//  4. gráfico de frequência: diz de qual modalidade é e compara com os dias planejados dessa modalidade;
//  5. a mesma corrida importada e registrada à mão: o app pergunta antes de gravar e oferece juntar as que já existem;
//  6. na corrida, tocar em "Distância" ou "Km de corrida" abre as corridas (abria os exercícios de musculação);
//  7. meta de desempenho excluída não volta por outro aparelho;
//  8. números no formato brasileiro (5,2 km; 12.120 kg).
// =====================================================================
const MT32G = (function(){
  const DIA = 86400000, d0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const tipo = x => x && x.activity || 'corrida', perto = (a, b, p) => Math.abs(a - b) <= Math.max(a, b) * p;
  // mesma modalidade, mesmo dia, distância e tempo quase iguais (sem distância nos dois: só o tempo)
  function parecida(a, b){
    if(!a || !b || a === b || tipo(a) !== tipo(b) || d0(a.at) !== d0(b.at)) return false;
    const ka = +a.distance || 0, kb = +b.distance || 0, ta = +a.duration || 0, tb = +b.duration || 0;
    if(!ta || !tb || !ka !== !kb) return false;
    return (ka ? perto(ka, kb, .05) : true) && perto(ta, tb, .1);
  }
  // pares para revisar: uma importada e outra à mão, ou duas gravadas com menos de 10 minutos de diferença
  function repetidas(H){
    const out = [], usado = new Set();
    (H || []).forEach((a, i) => { if(!a || a.naoRep || usado.has(i)) return;
      for(let j = i + 1; j < H.length; j++){ const b = H[j]; if(!b || b.naoRep || usado.has(j) || !parecida(a, b)) continue;
        if(!!a.imp !== !!b.imp || (!a.imp && Math.abs(a.at - b.at) < 600000)){ usado.add(i); usado.add(j); out.push(a.imp ? [b, a] : [a, b]); break; } } });
    return out;
  }
  // quantas sessões o plano prevê entre dois dias; dias = [1..7] (segunda a domingo), um por sessão
  function previstas(dias, a, b, inicio, ferias){
    const por = {}; (dias || []).forEach(d => { por[d] = (por[d] || 0) + 1; }); let n = 0;
    for(let t = Math.max(d0(a), inicio ? d0(inicio) : d0(a)); t < b; t = d0(t + DIA + 3 * 3600000)) if(!(ferias && ferias(t))) n += por[new Date(t).getDay() || 7] || 0;
    return n;
  }
  return { parecida, repetidas, previstas };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT32G;

(function(){
  if(typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const num = (v, c) => (+v || 0).toLocaleString('pt-BR', { maximumFractionDigits:c || 0 }), km = v => num(v, Math.abs(+v || 0) < 10 && Math.round(v * 100) % 10 ? 2 : 1), eCardio = () => state.active === 'run';
  const hist = m => (((state.modules || {})[m] || {}).history || []).filter(x => x && x.at), tenta = (n, f) => { try{ return f(); }catch(e){ console.log(n + ' (36.32):', e); } };

  // número guardado como texto (cópia antiga restaurada) interrompia o desenho do Progresso inteiro
  const numeros = () => ['lift', 'run'].forEach(m => hist(m).forEach(x => ['duration', 'distance'].forEach(k => { if(typeof x[k] === 'string'){ const v = parseFloat(x[k].replace(',', '.')); x[k] = v > 0 ? v : 0; } })));
  ['renderHome', 'renderPerf', 'renderHistory'].forEach(f => { if(typeof window[f] === 'function') mtGancho(f, { antes(){ tenta('números', numeros); } }); });

  // ---------- 1 e 2: semana e mês ----------
  function placar(m){
    const mod = state.modules[m] || {}, W = mtSemanaIntegrada().tot, chaves = m === 'run' ? ['run', 'walk', 'bike'] : ['lift'];
    const sem = chaves.reduce((s, k) => { const T = W[k] || { p:0, f:0 }; s.p += T.p; s.f += T.cumpridos || 0; s.x += T.p ? T.extras : T.f; return s; }, { p:0, f:0, x:0 });
    const h = new Date(), a = new Date(h.getFullYear(), h.getMonth(), 1).getTime(), b = new Date(h.getFullYear(), h.getMonth() + 1, 1).getTime();
    const fer = t => typeof isVacationDay === 'function' && isVacationDay(new Date(t + 12 * 3600000)), ini = tenta('início do plano', () => planStartTs(mod)) || 0;
    const p = MT32G.previstas(((mod.plan || {}).workouts || []).map(w => +w.dayIdx).filter(Boolean), a, b, ini, fer);
    const f = hist(m).filter(x => x.at >= a && x.at < b).length;
    return { sem, mes:{ p, f:Math.min(f, p), x:Math.max(0, f - p) }, nome:h.toLocaleDateString('pt-BR', { month:'long' }) };
  }
  function anel(o, t, cor){
    const q = o.p ? Math.min(1, o.f / o.p) : 0, n = o.p ? `${o.f}<small>/${o.p}</small>` : String(o.x), c = 213.6;
    const sub = !o.p ? 'sem plano' : o.x ? `+${o.x} ${o.x === 1 ? 'extra' : 'extras'}` : `${Math.round(q * 100)}%`;
    return `<div class="g32-a" role="img" aria-label="${t}: ${o.p ? `${o.f} de ${o.p} previstos${o.x ? ` e mais ${o.x}` : ''}` : `${o.x} feitos`}"><svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="34"/><circle cx="44" cy="44" r="34" style="stroke:var(--${cor})" stroke-dasharray="${c}" stroke-dashoffset="${(c * (1 - q)).toFixed(1)}"/></svg><b>${n}</b><span>${t}</span><small>${sub}</small></div>`;
  }
  function cartaoPlano(){
    const box = $('goals-box'); if(!box) return; const P = placar(eCardio() ? 'run' : 'lift');
    box.innerHTML = `<div class="g32">${anel(P.sem, 'Esta semana', 'primary')}${anel(P.mes, P.nome.charAt(0).toUpperCase() + P.nome.slice(1), 'info')}</div><p class="g32-p">Semana de segunda a domingo e mês inteiro, contando o que ainda está previsto.</p>`;
    const c = box.parentElement, t = c && c.querySelector('.chart-title,.section-lbl,h3,h4'); if(c) c.dataset.pb = 'metas';
    if(t){ const x = [...t.childNodes].reverse().find(n => n.nodeType === 3 && n.nodeValue.trim()); if(x) x.nodeValue = ' Semana e mês do plano'; }
  }
  tenta('blocos', () => { const b = PERF_BLOCOS.find(x => x.k === 'metas'); if(b){ b.nome = 'Semana e mês do plano'; b.desc = 'feitos e previstos'; } });

  // ---------- resumo: contagem dos 7 dias sem meta (a meta é da semana, no cartão acima) ----------
  function resumo(){
    const m = eCardio() ? 'run' : 'lift', H = hist(m), g = Date.now(), n = (a, b) => H.filter(x => x.at >= g - a * DIA_MS && x.at < g - b * DIA_MS + (b ? 0 : 1)), at = n(7, 0), an = n(14, 7);
    const v = $('s1-val'), nt = $('s1-note'); if(v) v.textContent = at.length; if(nt) nt.textContent = `${an.length} nos 7 dias anteriores`;
    const vs = $('s2-note'); if(vs) vs.textContent = vs.textContent.replace('vs semana passada', 'vs. 7 dias anteriores');
    const s = $('s2-val'); if(!s) return;
    if(m === 'run') s.innerHTML = `${km(at.reduce((t, x) => t + (+x.distance || 0), 0))}<small>km</small>`;
    else { const x = s.firstChild, k = x && x.nodeType === 3 ? +x.nodeValue : NaN; if(Number.isInteger(k) && k > 999) x.nodeValue = num(k); }
  }
  // "Distribuição": caminhada e bike não são corrida
  function distribuicao(){
    const c = document.querySelector('#scr-perf [data-pb="distribuicao"]'), g = Date.now() - 7 * DIA_MS; if(!c || !hist('run').some(x => x.at >= g && x.activity && x.activity !== 'corrida')) return;
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())) if(n.nodeValue.trim() === 'Corrida') n.nodeValue = n.nodeValue.replace('Corrida', 'Corrida e cardio');
  }
  function recordes(){ document.querySelectorAll('#card-records .rec-val').forEach(e => { if(/^\d+\.\d{1,2} km$/.test(e.textContent.trim())) e.textContent = e.textContent.replace('.', ','); }); }
  mtGancho('renderPerf', { depois(){ [cartaoPlano, resumo, distribuicao, recordes].forEach(f => tenta('progresso', f)); } });
  if(typeof window.renderRecords === 'function') mtGancho('renderRecords', { depois(){ tenta('recordes', recordes); } });

  // ---------- 4: frequência da modalidade ----------
  const _M = window.mtMetricas;
  window.mtMetricas = function(){
    const L = _M.apply(this, arguments);
    return tenta('frequência', () => { const m = eCardio() ? 'run' : 'lift', dias = new Set((((state.modules[m] || {}).plan || {}).workouts || []).map(w => +w.dayIdx).filter(Boolean));
      const un = m === 'run' ? 'dias com corrida ou cardio' : 'dias com musculação';
      return L.map(x => x.k === 'freq' ? Object.assign({}, x, { un, meta:() => dias.size || null }) : x); }) || L;
  };
  try{ mtMetricas = window.mtMetricas; }catch(e){}

  // ---------- 3: ano e trimestre com o que está no arquivo ----------
  let busca = '';   // '' | 'indo' | 'falhou'
  const _R = window.renderEvolucao;
  window.renderEvolucao = function(){
    const tem = tenta('arquivo', () => arqTemArquivo()), cheio = tem && _arqCarregado(), H = {}; let r;
    try{
      if(cheio){ const D = arqDados(); ['lift', 'run'].forEach(m => { const M = state.modules[m]; if(M){ H[m] = M.history; M.history = D[m]; } }); }
      r = _R.apply(this, arguments);
    }finally{ Object.keys(H).forEach(m => { state.modules[m].history = H[m]; }); }
    if(!tem || cheio) return r;
    tenta('aviso do arquivo', () => {
      const el = $('perf-evo'); if(!el) return; const on = [...el.querySelectorAll('.seg-sm button')].findIndex(b => b.classList.contains('on')), per = Object.keys(MT_PER)[on], M = mtMetricas();
      const k = (M.find(m => m.k === mtLS('mt_evo_k')) || M[0]).k; if(!['tri', 'ano'].includes(per) || ['peso', 'volume', 'cali_reps', 'cali_iso'].includes(k)) return;
      if(per === 'tri' && _buckets('tri')[0].a >= Date.now() - 89 * DIA_MS) return;
      const p = document.createElement('div'); p.className = 'g32-arq'; p.setAttribute('role', 'status');
      p.innerHTML = busca === 'falhou' ? 'Faltam os treinos com mais de 90 dias, que estão no seu arquivo. <button type="button">Tentar de novo</button>' : 'Buscando os treinos com mais de 90 dias no seu arquivo…';
      el.appendChild(p); const b = p.querySelector('button'); if(b) b.onclick = () => { busca = ''; window.renderEvolucao(); };
      if(busca) return; busca = 'indo';
      arqCarregar().then(() => { busca = ''; window.renderEvolucao(); }).catch(() => { busca = 'falhou'; window.renderEvolucao(); });
    });
    return r;
  };
  try{ renderEvolucao = window.renderEvolucao; }catch(e){}

  // ---------- 6: detalhe da corrida ----------
  const _D = window.openPerfDetail;
  if(typeof _D === 'function') window.openPerfDetail = function(q){
    if(eCardio() && q === 'prs' && typeof openRunPainel === 'function') return openRunPainel();
    if(eCardio() && q === 'volume') return tenta('distância', () => {
      const L = hist('run').filter(x => x.at >= Date.now() - 7 * DIA_MS && +x.distance > 0).sort((a, b) => b.at - a.at), N = { corrida:'Corrida', caminhada:'Caminhada', bike:'Bike' };
      $('modal-inner').innerHTML = `<h3>Distância dos últimos 7 dias</h3>${L.length ? L.map(x => `<button type="button" class="g32-l" data-at="${+x.at}"><span><b>${N[x.activity || 'corrida'] || 'Atividade'}</b><small>${new Date(x.at).toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'2-digit' })} · ${fmtDur(Math.round(+x.duration || 0), true)}</small></span><b>${km(x.distance)} km</b></button>`).join('') : '<p class="mt-muted">Nenhuma distância registrada nestes 7 dias.</p>'}<button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button>`;
      $('modal-inner').querySelectorAll('.g32-l').forEach(b => b.onclick = () => { const i = state.modules.run.history.findIndex(x => +x.at === +b.dataset.at); if(i >= 0) openHistoryEntry(i); });
      $('modal-back').classList.add('on');
    });
    const r = _D.apply(this, arguments);
    if(q === 'total') tenta('tempo', () => { const w = document.createTreeWalker($('modal-inner'), NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(/^(\s*\d+)\.(\d) h/, '$1,$2 h'); });
    return r;
  };
  if(typeof window.openWeekSummary === 'function') mtGancho('openWeekSummary', { depois(){ tenta('semana', () => { const w = document.createTreeWalker($('modal-inner'), NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(/(\d)\.(\d{1,2}) ?km/g, '$1,$2 km'); }); } });

  // ---------- 5: a mesma atividade duas vezes ----------
  // junta: fica o registro à mão (nome, esforço e sessão do plano), com tempo, distância e dados do relógio
  function junta(mao, outra){
    const H = state.modules.run.history, i = H.indexOf(outra); if(i < 0 || !H.includes(mao)) return false;
    try{ marcaExcluido('run', outra); }catch(e){}
    H.splice(i, 1); try{ subtractFromStats(outra); }catch(e){}
    if(outra.imp){ mao.duration = outra.duration; if(outra.distance) mao.distance = outra.distance; if(outra.pace) mao.pace = outra.pace; mao.imp = outra.imp; }
    try{ ensureStats(); }catch(e){} try{ runAtualizaStats(); }catch(e){} try{ mtRevisaConquistas(); }catch(e){}
    saveData(); return true;
  }
  const quando = x => new Date(x.at).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
  window.mt32Repetida = async function(){
    const par = MT32G.repetidas(state.modules.run.history)[0]; if(!par) return; const [a, b] = par, d = x => `${x.imp ? 'importada' : 'à mão'}, ${quando(x)}, ${x.distance ? km(x.distance) + ' km em ' : ''}${fmtDur(Math.round(+x.duration || 0), true)}`;
    const r = await mtPerguntar({ titulo:'É a mesma atividade?', texto:`1) ${d(a)}. 2) ${d(b)}. Se for a mesma, fica um registro só${b.imp ? ', com os números do relógio e o seu esforço' : ''}.`, sim:'É a mesma, juntar', nao:'São duas' });
    if(r){ if(junta(a, b)) toast('Registros juntados.'); } else if(r === false && !a.naoRep){ a.naoRep = b.naoRep = 1; saveData(); }
    goTab('history');
  };
  function historico(){
    const lista = $('history-list'), v = $('g32-rep'); if(v) v.remove(); if(!lista) return;
    if(eCardio()){
      const H = state.modules.run.history || [];
      lista.querySelectorAll('.hist-card[onclick^="openHistoryEntry"]').forEach(c => { const x = H[+(c.getAttribute('onclick').match(/\d+/) || [])[0]]; if(!x || !x.distance) return;
        c.querySelectorAll('.hist-meta b').forEach(b => { if(/^[\d.,]+ ?km$/.test(b.textContent.trim())) b.textContent = km(x.distance) + ' km'; });
        c.querySelectorAll('.hist-meta span').forEach(s => { if(!s.querySelector('b')) s.childNodes.forEach(n => { if(n.nodeType === 3 && /^\s*[\d.,]+ ?km\s*$/.test(n.nodeValue)) n.nodeValue = ' ' + km(x.distance) + ' km'; }); }); });
      const n = MT32G.repetidas(H).length;
      if(n) lista.insertAdjacentHTML('beforebegin', `<button type="button" id="g32-rep" class="card g32-rep" onclick="mt32Repetida()"><span><b>${n === 1 ? 'Uma atividade parece repetida' : n + ' atividades parecem repetidas'}</b><small>Contam em dobro na distância e no tempo.</small></span><b>Revisar</b></button>`);
    }
  }
  mtGancho('renderHistory', { depois(){ tenta('histórico', historico); } });
  const _S = window.saveRunLog; let livre = false;
  if(typeof _S === 'function') window.saveRunLog = function(dia){
    const eu = this, args = arguments; if(livre || !$('rl-h')) return _S.apply(eu, args);
    const seg = _rlSeg(), ty = readOpt('rl-type') || 'corrida', novo = { at:Date.now(), activity:ty, distance:$('rl-semkm') && $('rl-semkm').checked ? 0 : _rlKm(), duration:seg / 60 };
    const x = seg > 0 && hist('run').find(h => MT32G.parecida(h, novo)); if(!x) return _S.apply(eu, args);
    const w = String(dia) === 'livre' ? null : _rlTipoPlan(dia), rpe = +((document.querySelector('#modal-inner .rpe .on,#modal-inner [class*="rpe"] .on') || {}).textContent) || 0, conc = $('rl-conc') ? readOpt('rl-conc') || 'sim' : null, cont = readOpt('rl-cont');
    mtPerguntar({ titulo:'Esta atividade já está registrada?', texto:`Há uma parecida hoje, ${x.imp ? 'importada' : 'registrada'} às ${new Date(x.at).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}${x.distance ? `, com ${km(x.distance)} km` : ''}. Gravar de novo conta em dobro.`, sim:'É a mesma', nao:'É outra, gravar' }).then(r => {
      if(!r){ livre = true; try{ _S.apply(eu, args); const H = state.modules.run.history, u = H[H.length - 1]; if(u && u !== x && MT32G.parecida(u, x)){ u.naoRep = x.naoRep = 1; saveData(); } }finally{ livre = false; } return; }
      if(w && w.k){ x.id = w.k; if(w.name) x.name = w.name; if(w.motor){ x.tipoSessao = w.motor.tipo; if(w.motor.estagio != null) x.estagio = w.motor.estagio; } if(conc) x.concluiu = conc; }
      if(ty === 'corrida' && cont != null) x.continuo = cont === '1'; if(rpe && !x.rpe) x.rpe = rpe;
      saveData(); closeModal(); toast(w ? 'Registro mantido e ligado ao treino do plano.' : 'Registro mantido, sem repetir.'); goTab('home');
    });
  };
  try{ saveRunLog = window.saveRunLog; }catch(e){}

  // ---------- 7: meta excluída não volta ----------
  // o id fica anotado por 180 dias; qualquer aparelho que receber a meta de novo a descarta
  const _X = window.mdExcluir;
  if(typeof _X === 'function') window.mdExcluir = async function(id){
    const havia = mdLista().some(m => m.id === id), r = await _X.apply(this, arguments);
    if(havia && !mdLista().some(m => m.id === id)){ const E = state.metasExcluidas = Object.assign({}, state.metasExcluidas), lim = Date.now() - 180 * DIA_MS; Object.keys(E).forEach(k => { if(!(E[k] > lim)) delete E[k]; }); E[id] = Date.now(); saveData(); }
    return r;
  };
  const _L = window.mdLista;
  if(typeof _L === 'function') window.mdLista = function(){ const L = _L.apply(this, arguments), E = state.metasExcluidas; if(E && L.some(m => m && E[m.id])) state.metasDesempenho = L.filter(m => m && !E[m.id]); return state.metasDesempenho || L; };
  try{ mdLista = window.mdLista; mdExcluir = window.mdExcluir; }catch(e){}

  const s = document.createElement('style'); s.id = 'rc3632-progresso';
  s.textContent = `
.g32{display:flex;justify-content:space-evenly;gap:12px}
.g32-a{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.g32-a svg{width:92px;height:92px;transform:rotate(-90deg)}.g32-a circle{fill:none;stroke:rgba(148,163,184,.18);stroke-width:8;stroke-linecap:round}
.g32-a>b{position:absolute;top:0;left:0;right:0;height:92px;display:flex;align-items:center;justify-content:center;font-size:22px;color:var(--text-strong,var(--text));font-variant-numeric:tabular-nums}
.g32-a>b small{font-size:14px;font-weight:700;color:var(--text-dim)}.g32-a>span{font-size:14px;font-weight:700}.g32-a>small{font-size:13px;color:var(--text-dim)}
.g32-p,.g32-arq{margin:12px 0 0;font-size:13px;line-height:1.45;color:var(--text-dim)}.g32-p{text-align:center}
.g32-arq button{min-height:44px;border:0;background:none;color:var(--primary);font:inherit;font-weight:700;cursor:pointer}
.g32-l,.g32-rep{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:56px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.g32-l{padding:10px 2px;border:0;border-bottom:1px solid var(--border);background:none}.g32-l small,.g32-rep small{display:block;font-size:13px;color:var(--text-dim)}
.g32-rep{margin:0 0 12px;padding:12px 16px}.g32-rep>b{color:var(--primary)}`;
  document.head.appendChild(s);
})();
