// ============================================================================================
// RC 29.1 — EVOLUÇÃO: XP, nível e 4 atributos (Força, Resistência, Ritmo, Disciplina).
// Princípio: tudo é CALCULADO a partir do histórico que já existe (treinos, séries, corridas, conquistas e
// medalhas). Não há saldo de XP gravado em lugar nenhum. Consequências:
//  • editar, salvar de novo ou abrir o app não dá XP (o resultado do cálculo é o mesmo);
//  • um registro duplicado (mesmo dia, mesma modalidade, mesmo conteúdo) conta uma vez só;
//  • não existe perda de XP por ficar parado — o histórico não muda; só apagar um registro tira o XP dele;
//  • quem já usa o app recebe na hora o XP do que já fez;
//  • zero leitura ou gravação extra no Firebase (o "último XP visto", para o aviso de +XP, fica só no aparelho).
// Atributos (cada um com o seu nível):
//  FORÇA       séries de musculação (até 6 por exercício e 40 pontos por dia: volume não vira farra) + recorde
//              pessoal (1RM estimado; em exercício com o peso do corpo, entra o peso do perfil na conta).
//  RESISTÊNCIA corrida, caminhada e bike: minutos e km, com peso diferente por modalidade.
//  RITMO       só melhora do ritmo em relação ao PRÓPRIO histórico, por modalidade e faixa de distância.
//              Correr rápido não dá ponto; correr mais rápido que você mesmo costuma correr, dá.
//  DISCIPLINA  dias ativos na semana (o máximo é com 5 dias: treinar todo dia não vale mais), semana completa
//              com 3+ dias e plano da semana cumprido.
// ============================================================================================
const EVO_DIA = 86400000;
const EVO_ATR = {
  forca:      { nome:'Força',       cor:'#e0703a', div:40, desc:'Séries de musculação e recordes de carga' },
  resistencia:{ nome:'Resistência', cor:'#3a9be0', div:40, desc:'Minutos e km de corrida, caminhada e bike' },
  ritmo:      { nome:'Ritmo',       cor:'#d9a52e', div:15, desc:'Ficar mais rápido que você mesmo' },
  disciplina: { nome:'Disciplina',  cor:'#3fb27f', div:40, desc:'Dias ativos e plano da semana cumprido' }
};
const EVO_ICO = {
  forca:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  resistencia:'<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  ritmo:'<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4M10 2h4"/>',
  disciplina:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 15l2.2 2.2 4.8-4.8"/>',
  xp:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'
};
const _evoSvg = (k, cls)=>`<svg class="${cls||'evo-ic'}" viewBox="0 0 24 24" aria-hidden="true">${EVO_ICO[k]}</svg>`;
// nível geral: do nível n para n+1 são 200 + 50·(n−1) XP
function evoXpAte(n){ n = Math.max(1, n); return 200*(n-1) + 25*(n-1)*(n-2); }
// RC 29.2: sem teto de nível (antes o laço parava no 200). Inversa da fórmula: 25n² + 125n − 150 ≤ xp
function evoNivelDe(xp){ xp = Math.max(0, +xp || 0); let n = Math.max(1, Math.floor((-125 + Math.sqrt(125*125 + 100*(xp + 150))) / 50)); while(evoXpAte(n+1) <= xp) n++; while(n > 1 && evoXpAte(n) > xp) n--; return n; }
const EVO_NOMES = [[100,'Eterno'],[75,'Imortal'],[60,'Titã'],[50,'Mítico'],[40,'Lenda'],[30,'Elite'],[25,'Veterano'],[20,'Atleta'],[15,'Determinado'],[10,'Focado'],[5,'Constante'],[1,'Novato']];
// RC 30.1: nome próprio — evoNomeNivel(m, n) é o nome do nível do PLANO (Meta Assistente); com o mesmo nome, esta
// substituía aquela e a oferta de evolução dizia "nível Novato"
function evoTituloNivel(n){ return (EVO_NOMES.find(([a])=>n >= a) || [0,'Novato'])[1]; }
function evoAtrNivel(k, pts){ const d = EVO_ATR[k].div; const L = 1 + Math.floor(Math.sqrt(Math.max(0, pts) / d)); const ini = d*(L-1)*(L-1), fim = d*L*L; return { nivel:L, pct: Math.round((pts - ini) / (fim - ini) * 100), falta: Math.ceil(fim - pts) }; }
const EVO_XP = { treino:40, treinoMinMax:20, pr:20, prDiaMax:2, prIntervalo:6, semana3:30, trofeu:{ comum:40, rara:80, especial:120 }, mes:{ bronze:40, prata:60, ouro:90 }, selo:150, evento:120,
  // RC 29.2: marcos que repetiam conquistas (10 / 100 treinos; 100 / 500 km) saíram — o XP vem só do troféu
  marcosTreinos:[[25,150],[200,400],[300,500],[500,750],[1000,1000]], marcosKm:[[50,100],[250,250],[1000,600]],
  diaRes:120, diaRitmo:30, liftMinSeries:4, liftMinMin:10, separaMin:90 };
const EVO_CARDIO = {
  corrida:   { min:1.0, km:2.0, faixas:[0,5,8,12,999], pace:[2.5,15] },
  caminhada: { min:0.5, km:1.0, faixas:[0,4,8,999],    pace:[6,20] },
  bike:      { min:0.6, km:0.4, faixas:[0,15,30,999],  pace:[1,6] }
};
const _evoDia = t=>{ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); };
function _evoSemana(t){ const d = new Date(_evoDia(t)); const wd = d.getDay() === 0 ? 7 : d.getDay(); d.setDate(d.getDate() - (wd - 1)); return d.getTime(); }
function _evoPesoEm(t){
  const W = (state.weights||[]).filter(w=>+w.weight > 0).sort((a,b)=>a.date - b.date);
  let p = null; for(const w of W){ if(w.date <= t + EVO_DIA) p = +w.weight; else break; }
  return p || (W[0] && +W[0].weight) || +(((state.user||{}).profile||{}).currentWeight) || 70;
}
function _evoChave(){
  // assinatura barata do conteúdo (não só do tamanho): qualquer registro mudado muda a chave
  let h = 0; const mix = v=>{ h = (h * 31 + (Math.round(+v || 0) % 1000003)) % 2147483647; };
  [((state.modules.lift||{}).history)||[], ((state.modules.run||{}).history)||[]].forEach(L=>{ mix(L.length); L.forEach(x=>{ mix((+x.at||0) / 1000); mix((+x.duration||0) * 10); mix((+x.distance||0) * 100); mix(String(x.activity||x.name||'').length); mix((x.exercisesDone||[]).length); }); });
  Object.keys(state.progress||{}).forEach(k=>{ mix(k.length); (state.progress[k]||[]).forEach(p=>{ mix((+p.date||0) / 1000); (p.sets||[]).forEach(t=>{ mix((+t.peso||0) * 10); mix(+t.reps||0); mix(+t.seg||0); }); }); });
  (state.weights||[]).forEach(w=>{ mix((+w.date||0) / 1000); mix((+w.weight||0) * 10); });
  return [h, (state.trophies||[]).length, (state.medals||[]).length, ((state.monthly||{}).done||[]).length, _evoDia(Date.now())].join('|');
}
let _evoCache = null;
// ---------------- cálculo principal (função pura sobre o estado) ----------------
function mtEvolucao(){
  const k = _evoChave(); if(_evoCache && _evoCache.k === k) return _evoCache.R;
  const agora = Date.now(); const ev = [];   // {at, tipo, txt, xp, a:{forca,...}}
  const add = (at, tipo, txt, xp, a)=>ev.push({ at, tipo, txt, xp: xp||0, a: a||{} });
  // ---- sessões válidas (sem futuro, sem duplicata) ----
  // RC 30: a mesma modalidade no mesmo dia vira UMA sessão para o XP quando os registros estão perto um do
  // outro (menos de 90 min entre o fim de um e o começo do outro): treino interrompido e retomado, treino
  // dividido em pedaços, o mesmo treino registrado à mão e importado do relógio. A duração é a do tempo
  // realmente coberto (união dos intervalos), então registros sobrepostos não somam horas impossíveis.
  // Dois treinos de verdade separados no dia (manhã e noite) contam como dois — o segundo precisa ser
  // completo (musculação 20+ min ou 8+ séries; cardio 15+ min), até 2 por modalidade no dia.
  // Musculação só conta com 10+ min ou 4+ séries; cardio com 5+ min e ritmo possível.
  const hist = mtHist().filter(x=>x.at <= agora + 60000);
  const vistos = new Set(); const porMod = {}; const sessCruas = [];
  hist.forEach(x=>{
    const ehL = x._t === 'musculacao'; const dur = +x.duration || 0;
    if(!ehL){ const c = EVO_CARDIO[x._t]; if(!c || dur <= 0 || dur > 600) return; if(+x.distance > 0){ const p = dur / +x.distance; if(p < c.pace[0] * 0.6 || p > c.pace[1] * 2) return; } }
    if(ehL && dur > 600) return;
    // registro repetido (salvo duas vezes): mesmo conteúdo na mesma meia hora. Dois treinos iguais em horários
    // diferentes do dia NÃO são duplicata (a sobreposição de horários é tratada abaixo, pela união dos intervalos)
    const meia = Math.round(+x.at / 1800000);
    const sig = ehL ? `L|${meia}|${x.name||''}|${(x.exercisesDone||[]).map(e=>e.id).join(',')}` : `C|${meia}|${x._t}|${(+x.distance||0).toFixed(2)}|${Math.round(dur)}`;
    if(vistos.has(sig)) return; vistos.add(sig);
    // RC 30.1: importado → o início vem do arquivo (imp.inicio). Registro manual COMPLEMENTADO pelo arquivo guarda o
    // horário manual (fim do treino) em "at" e ganha "imp": usar "at" como início empurrava o treino para frente
    const ms = Math.max(0, dur) * 60000; const iniImp = x.imp && +x.imp.inicio > 0 ? +x.imp.inicio : (x.imp ? +x.at : null);
    const ini = iniImp != null ? iniImp : +x.at - ms, fim = iniImp != null ? iniImp + ms : +x.at;
    const series = (x.exercisesDone||[]).reduce((s2,e)=>s2 + (Array.isArray(e.sets) ? e.sets.length : (+e.sets || 1)), 0);
    const k = _evoDia(x.at) + '|' + x._t; (porMod[k] = porMod[k] || []).push({ x, ini, fim, series });
    if(!ehL && dur >= 5) sessCruas.push(x);   // ritmo é medido em cada atividade (não na soma)
  });
  const _uniao = L=>{ const v = L.map(r=>[r.ini, r.fim]).sort((a,b)=>a[0] - b[0]); let tot = 0, a = null, b = null; v.forEach(([i,f])=>{ if(a === null){ a = i; b = f; } else if(i <= b){ b = Math.max(b, f); } else { tot += b - a; a = i; b = f; } }); if(a !== null) tot += b - a; return tot / 60000; };
  // distância do bloco: registros que se sobrepõem no tempo são a MESMA atividade (vale a maior distância);
  // os que não se sobrepõem somam
  const _evoDistBloco = L=>{ let tot = 0, fim = -Infinity, cl = 0; L.slice().sort((a,b)=>a.ini - b.ini).forEach(r=>{ const km = Math.max(0, +r.x.distance || 0); if(r.ini < fim){ cl = Math.max(cl, km); fim = Math.max(fim, r.fim); } else { tot += cl; cl = km; fim = r.fim; } }); return tot + cl; };
  const grupos0 = [];
  Object.values(porMod).forEach(L=>{
    L.sort((a,b)=>a.ini - b.ini);
    const blocos = []; let atual = null;
    L.forEach(r=>{ if(atual && r.ini - atual.fim < EVO_XP.separaMin * 60000){ atual.regs.push(r); atual.fim = Math.max(atual.fim, r.fim); } else { atual = { regs:[r], fim:r.fim }; blocos.push(atual); } });
    const ehL = L[0].x._t === 'musculacao'; const out = [];
    blocos.forEach(B=>{
      const g = { at:B.regs[0].x.at, _t:B.regs[0].x._t, duration:_uniao(B.regs), distance:_evoDistBloco(B.regs), series:B.regs.reduce((s2,r)=>s2 + r.series, 0), n:B.regs.length, regs:B.regs.map(r=>r.x), name:B.regs[0].x.name };
      const melhor = ehL ? B.regs.slice().sort((a,b)=>(b.x.exercisesDone||[]).length - (a.x.exercisesDone||[]).length)[0].x : null; if(melhor) g.name = melhor.name;
      const completo = ehL ? (g.duration >= 20 || g.series >= 8) : g.duration >= 15;
      // um segundo bloco curto não vira outro treino: junta ao anterior (o tempo dele soma)
      if(out.length && (!completo || out.length >= 2)){ const p = out[out.length-1]; p.duration += g.duration; p.distance += g.distance; p.series += g.series; p.n += g.n; p.regs = p.regs.concat(g.regs); return; }
      out.push(g);
    });
    out.forEach(g=>grupos0.push(g));
  });
  const porDia = {}; const sess = [];
  grupos0.sort((a,b)=>a.at - b.at).forEach(g=>{
    if(g._t === 'musculacao' ? !(g.duration >= EVO_XP.liftMinMin || g.series >= EVO_XP.liftMinSeries) : g.duration < 5) return;
    const d = _evoDia(g.at); porDia[d] = (porDia[d] || 0) + 1; if(porDia[d] > 5) return;   // teto de segurança por dia
    sess.push(g);
  });
  // ---- XP por treino + resistência ----
  let nTreinos = 0, kmCorrida = 0; const marcosT = EVO_XP.marcosTreinos.slice(), marcosK = EVO_XP.marcosKm.slice();
  sess.forEach(x=>{
    const dur = +x.duration || 0; const xpT = EVO_XP.treino + Math.min(EVO_XP.treinoMinMax, Math.floor(dur / 3));
    const a = {};
    if(x._t !== 'musculacao'){
      const c = EVO_CARDIO[x._t]; const km = Math.max(0, Math.min(+x.distance || 0, x._t === 'bike' ? 250 : 60));
      a.resistencia = Math.min(EVO_XP.diaRes, Math.round(dur * c.min + km * c.km));
      if(x._t === 'corrida') kmCorrida += km;
    }
    const nome = x._t === 'musculacao' ? 'Musculação · ' + String(x.name || 'treino').split(' — ').pop() : x._t === 'corrida' ? `Corrida ${mtFmtKm(x.distance||0)} km` : x._t === 'caminhada' ? `Caminhada ${mtFmtKm(x.distance||0)} km` : `Bike ${mtFmtKm(x.distance||0)} km`;
    add(x.at, 'treino', nome + (x.n > 1 ? ` (${x.n} registros no dia)` : ''), xpT, a);
    nTreinos++;
    while(marcosT.length && nTreinos >= marcosT[0][0]){ const [n, xp] = marcosT.shift(); add(x.at + 1, 'marco', `${n} treinos registrados`, xp); }
    while(marcosK.length && kmCorrida >= marcosK[0][0]){ const [n, xp] = marcosK.shift(); add(x.at + 1, 'marco', `${n} km de corrida no total`, xp); }
  });
  // ---- FORÇA: séries (com teto) e recordes ----
  const diasF = {}; const prDia = {};
  Object.keys(state.progress||{}).forEach(exId=>{
    const L = (state.progress[exId]||[]).filter(p=>p && p.date && p.date <= agora + 60000 && (p.sets||[]).length).sort((a,b)=>a.date - b.date);
    const porD = {}; L.forEach(p=>{ const d = _evoDia(p.date); if(!porD[d] || p.sets.length > porD[d].sets.length) porD[d] = p; });
    const tempo = typeof exExigeTempo === 'function' && exExigeTempo(exId);
    const corpo = typeof exCargaOpcional === 'function' && exCargaOpcional(exId);
    let melhor = 0, nSes = 0, ultPR = -Infinity;
    Object.keys(porD).map(Number).sort((a,b)=>a - b).forEach(d=>{
      const p = porD[d]; const sets = p.sets.filter(s=>(+s.reps||0) > 0 || (+s.seg||0) > 0);
      if(!sets.length) return;
      const f = diasF[d] = diasF[d] || { pts:0, at:p.date };
      f.pts += Math.min(6, sets.length) * 2;
      // valor do dia: 1RM estimado (Epley) — com o peso do corpo nos exercícios de peso corporal; isometria: tempo
      let v = 0;
      sets.forEach(s=>{
        const kg = Math.min(500, +s.peso || 0), reps = Math.min(50, +s.reps || 0);
        const val = tempo ? Math.min(600, +s.seg || +s.reps || 0) : (kg + (corpo || !kg ? _evoPesoEm(p.date) : 0)) * (1 + reps / 30);
        if(val > v) v = val;
      });
      nSes++;
      // recorde: 1RM estimado 2% acima do melhor anterior (isometria: 5% de tempo); no máximo 1 por exercício a
      // cada 6 dias e 2 por dia — quem progride ganha, quem registra cargas "de brincadeira" não acumula
      if(nSes > 1 && v > melhor * (tempo ? 1.05 : 1.02) && v - melhor >= (tempo ? 2 : 0.5) && d - ultPR >= EVO_XP.prIntervalo * EVO_DIA){
        prDia[d] = (prDia[d] || 0) + 1;
        if(prDia[d] <= EVO_XP.prDiaMax){ ultPR = d; add(p.date + 2, 'pr', `Recorde de força: ${typeof nomeDoEx === 'function' ? nomeDoEx(exId) : exId}`, EVO_XP.pr, { forca:15 }); }
      }
      if(v > melhor) melhor = v;
    });
  });
  Object.keys(diasF).forEach(d=>{ const f = diasF[d]; add(f.at, 'forca', 'Séries de musculação', 0, { forca: Math.min(40, f.pts) }); });
  // ---- RITMO: melhora contra o próprio histórico (modalidade + faixa de distância) ----
  const grupos = {};
  sessCruas.filter(x=>+x.distance >= 1 && +x.duration > 0).forEach(x=>{
    const c = EVO_CARDIO[x._t]; const km = +x.distance; const pace = (+x.duration) / km;
    if(pace < c.pace[0] || pace > c.pace[1]) return;
    let fx = 0; while(fx < c.faixas.length - 2 && km >= c.faixas[fx+1]) fx++;
    (grupos[x._t + fx] = grupos[x._t + fx] || []).push({ at:x.at, pace, t:x._t });
  });
  const ritmoDia = {};
  Object.values(grupos).forEach(G=>{
    G.forEach((x, i)=>{
      const ant = G.slice(0, i).filter(y=>y.at >= x.at - 180*EVO_DIA); if(ant.length < 3) return;
      const ref = ant.slice(-5).map(y=>y.pace).sort((a,b)=>a - b); const med = ref[Math.floor(ref.length / 2)];
      const ganho = (med - x.pace) / med; let pts = 0;
      if(ganho >= 0.07) pts = 22; else if(ganho >= 0.04) pts = 15; else if(ganho >= 0.02) pts = 8;
      const best = Math.min(...ant.map(y=>y.pace)); if(x.pace < best) pts += 10;
      const d = _evoDia(x.at); ritmoDia[d] = ritmoDia[d] || 0; const pode = Math.max(0, EVO_XP.diaRitmo - ritmoDia[d]);
      pts = Math.min(30, pts, pode); ritmoDia[d] += pts;
      if(pts) add(x.at + 3, 'ritmo', `Ritmo melhor que o seu habitual (${x.t})`, 0, { ritmo: pts });
    });
  });
  // ---- DISCIPLINA: semana a semana ----
  const sem = {}; sess.forEach(x=>{ const w = _evoSemana(x.at); (sem[w] = sem[w] || new Set()).add(_evoDia(x.at)); });
  let previstos = 0; try{ ['lift','run'].forEach(m=>{ const p = state.modules[m] && state.modules[m].plan; if(p) previstos += (p.workouts||[]).length; }); }catch(e){}
  previstos = Math.min(6, previstos);
  const TAB = [0, 10, 25, 45, 55, 60, 60, 60];
  Object.keys(sem).map(Number).sort((a,b)=>a - b).forEach(w=>{
    const dias = sem[w].size; const fim = Math.min(agora, w + 7*EVO_DIA - 1);
    let pts = TAB[Math.min(7, dias)]; const nS = sess.filter(x=>_evoSemana(x.at) === w).length;
    const prev = (state.evoPlano && state.evoPlano[w] != null) ? +state.evoPlano[w] : previstos;
    if(prev >= 2 && nS >= prev) pts += 15;
    add(Math.max(...[...sem[w]]) + 4, 'disciplina', `${dias} dia${dias > 1 ? 's' : ''} ativo${dias > 1 ? 's' : ''} na semana`, 0, { disciplina: pts });
    if(dias >= 3) add(Math.max(...[...sem[w]]) + 5, 'semana', 'Semana completa (3+ dias ativos)', EVO_XP.semana3);
    void fim;
  });
  // ---- conquistas, níveis do mês, selos e desafios temáticos ----
  const t0 = sess.length ? sess[0].at : agora;
  try{
    const T = (typeof TROPHIES !== 'undefined' ? TROPHIES : []); const datas = state.trophyDates || {};
    (state.trophies||[]).forEach(id=>{ const t = T.find(x=>x.id === id); if(!t) return; let nv = 'comum'; try{ nv = medalNivel(t) || 'comum'; }catch(e){}
      add(Math.min(agora, +datas[id] || t0), 'trofeu', `Troféu: ${t.name}`, typeof cqXpDe === 'function' ? cqXpDe(t) : EVO_XP.trofeu[nv] || 40); });
  }catch(e){}
  try{
    const M = (state.medals||[]).slice(); const mesAt = (state.monthly && state.monthly.key) || '';
    ((state.monthly||{}).done||[]).forEach(id=>{ if(!M.some(m=>m.id === id && m.month === mesAt)) M.push({ id, month:mesAt, at: ((state.monthly||{}).doneAt||{})[id] || null }); });
    const vistosM = new Set();
    M.forEach(m=>{
      const ch = m.id + '@' + (m.month||''); if(vistosM.has(ch)) return; vistosM.add(ch);
      const at = +m.at || (m.month ? new Date(m.month + '-28T12:00:00').getTime() : t0);
      const id = String(m.id);
      if(id.startsWith('selo:')) add(at, 'medalha', `Selo do mês ${id.slice(5)}`, EVO_XP.selo);
      else if(id.startsWith('ev:')) add(at, 'medalha', 'Desafio temático concluído', EVO_XP.evento);
      else { const mm = id.match(/_(bronze|prata|ouro)$/); let nome = id; try{ const d = desafioPorId(id); if(d) nome = d.nome; }catch(e){}
        add(at, 'medalha', `Nível do mês: ${nome}`, mm ? EVO_XP.mes[mm[1]] : 40); }
    });
  }catch(e){}
  // ---- totais e linha do tempo dos níveis ----
  ev.sort((a,b)=>a.at - b.at);
  let xp = 0; const atr = { forca:0, resistencia:0, ritmo:0, disciplina:0 }; const niveisEm = []; let nv = 1;
  ev.forEach(e=>{ xp += e.xp; Object.keys(e.a).forEach(k=>{ atr[k] += e.a[k]; }); const n2 = evoNivelDe(xp); while(nv < n2){ nv++; niveisEm.push({ n:nv, at:e.at }); } });
  const nivel = evoNivelDe(xp); const ini = evoXpAte(nivel), fim = evoXpAte(nivel + 1);
  const R = { xp, nivel, nome: evoTituloNivel(nivel), xpNoNivel: xp - ini, xpDoNivel: fim - ini, falta: fim - xp, pct: Math.round((xp - ini) / (fim - ini) * 100),
    atr: Object.fromEntries(Object.keys(atr).map(k=>[k, Object.assign({ pts: Math.round(atr[k]) }, evoAtrNivel(k, atr[k]))])),
    eventos: ev, niveisEm, treinos: nTreinos };
  _evoCache = { k, R };
  return R;
}
// atributos que fazem sentido para o aluno (quem não tem corrida não vê Ritmo/Resistência zerados como "falha")
function evoAtrDoAluno(){
  const R = mtEvolucao(); const tem = k=>R.atr[k].pts > 0;
  const lift = !!state.modules.lift || tem('forca'); const run = !!state.modules.run || tem('resistencia');
  return Object.keys(EVO_ATR).filter(k=>k === 'disciplina' || (k === 'forca' ? lift : run));
}
// ---------------- interface ----------------
function evoBarra(pct, cor){ return `<span class="evo-bar"><i style="width:${Math.max(0, Math.min(100, pct))}%${cor ? `;background:${cor}` : ''}"></i></span>`; }
function evoCartaoPerfil(){
  const R = mtEvolucao(); const ks = evoAtrDoAluno();
  return `<button type="button" class="card evo-card" onclick="openEvolucao()" aria-label="Abrir Evolução: nível ${R.nivel}">
    <span class="evo-top"><span class="evo-badge">${R.nivel}</span><span class="evo-t"><small>Nível ${R.nivel}</small><b>${R.nome}</b></span><span class="evo-xp">${R.xp.toLocaleString('pt-BR')} XP</span></span>
    ${evoBarra(R.pct)}<span class="evo-falta">Faltam ${R.falta.toLocaleString('pt-BR')} XP para o nível ${R.nivel + 1}</span>
    <span class="evo-mini">${ks.map(k=>`<span style="--c:${EVO_ATR[k].cor}">${_evoSvg(k)}<em>${EVO_ATR[k].nome}</em><b>${R.atr[k].nivel}</b></span>`).join('')}</span></button>`;
}
function _evoQuando(t){ const d = Math.round((_evoDia(Date.now()) - _evoDia(t)) / EVO_DIA); return d <= 0 ? 'Hoje' : d === 1 ? 'Ontem' : d < 7 ? `Há ${d} dias` : new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' }).replace('.', ''); }
function openEvolucao(){
  const R = mtEvolucao(); const ks = evoAtrDoAluno();
  const maxN = Math.max(...ks.map(k=>R.atr[k].nivel));
  const forte = ks.slice().sort((a,b)=>R.atr[b].pts / EVO_ATR[b].div - R.atr[a].pts / EVO_ATR[a].div)[0];
  const fraco = ks.slice().sort((a,b)=>R.atr[a].pts / EVO_ATR[a].div - R.atr[b].pts / EVO_ATR[b].div)[0];
  // histórico: por dia, últimos 30 dias com XP ou pontos
  const porDia = {}; R.eventos.filter(e=>e.xp || Object.keys(e.a).length).forEach(e=>{ const d = _evoDia(e.at); const g = porDia[d] = porDia[d] || { xp:0, a:{}, itens:[] }; g.xp += e.xp; Object.keys(e.a).forEach(k=>{ g.a[k] = (g.a[k]||0) + e.a[k]; }); if(e.tipo !== 'forca' && e.tipo !== 'disciplina' && e.tipo !== 'ritmo') g.itens.push(e); });
  Object.values(porDia).forEach(g=>{ const ord = { treino:0, marco:1, trofeu:2, medalha:3, pr:4, semana:5 }; g.itens = g.itens.sort((a,b)=>(a.tipo in ord ? ord[a.tipo] : 9) - (b.tipo in ord ? ord[b.tipo] : 9)).map(e=>e.txt); });
  const dias = Object.keys(porDia).map(Number).sort((a,b)=>b - a).slice(0, 12);
  const hist = dias.map(d=>{ const g = porDia[d]; const at = Object.keys(g.a).filter(k=>g.a[k] > 0).map(k=>`${EVO_ATR[k].nome} +${Math.round(g.a[k])}`).join(' · ');
    return `<li><span class="evo-hd">${_evoQuando(d)}</span><span class="evo-hi"><b>${g.itens.length ? mtEsc(g.itens[0]) : 'Pontos de atributo'}${g.itens.length > 1 ? ` <em class="evo-mais">+${g.itens.length - 1}</em>` : ''}</b>${at ? `<small>${at}</small>` : ''}</span><span class="evo-hx">${g.xp ? '+' + g.xp + ' XP' : ''}</span></li>`; }).join('');
  const niveis = R.niveisEm.slice(-4).reverse().map(x=>`<li><span class="evo-hd">${_evoQuando(x.at)}</span><span class="evo-hi"><b>Nível ${x.n} — ${evoTituloNivel(x.n)}</b></span></li>`).join('');
  $('modal-inner').innerHTML = `<div class="evo-modal">
    <div class="evo-head"><span class="evo-badge evo-badge-g">${R.nivel}</span><div><small>Nível ${R.nivel}</small><h3>${R.nome}</h3><span class="evo-xp">${R.xp.toLocaleString('pt-BR')} XP no total</span></div></div>
    ${evoBarra(R.pct)}<p class="evo-falta">${R.xpNoNivel.toLocaleString('pt-BR')} / ${R.xpDoNivel.toLocaleString('pt-BR')} XP · faltam ${R.falta.toLocaleString('pt-BR')} para o nível ${R.nivel + 1}${(()=>{ const f = EVO_NOMES.slice().reverse().find(([a])=>a > R.nivel); return f ? `<br>Próximo título: <b>${f[1]}</b> no nível ${f[0]}` : ''; })()}</p>
    <button type="button" class="btn btn-ghost evo-como" onclick="openEvoComo()">${_evoSvg('xp')} Como ganhar XP</button>
    <h4 class="evo-sec">Equilíbrio de atributos</h4>
    <div class="evo-atrs">${ks.map(k=>{ const A = R.atr[k]; return `<div class="evo-atr" style="--c:${EVO_ATR[k].cor}"><span class="evo-atr-ic">${_evoSvg(k)}</span><span class="evo-atr-t"><b>${EVO_ATR[k].nome}</b><small>${EVO_ATR[k].desc}</small>${evoBarra(A.pct, EVO_ATR[k].cor)}<small class="evo-atr-p">${A.pts.toLocaleString('pt-BR')} pts · faltam ${A.falta.toLocaleString('pt-BR')} para o nível ${A.nivel + 1}</small></span><span class="evo-atr-n">${A.nivel}<small>nível</small></span><span class="evo-eq"><i style="width:${Math.round(A.nivel / maxN * 100)}%"></i></span></div>`; }).join('')}</div>
    ${ks.length > 1 && forte !== fraco && R.treinos >= 4 ? `<p class="evo-dica">Seu ponto mais forte hoje é <b>${EVO_ATR[forte].nome}</b>. ${fraco === 'ritmo' ? '<b>Ritmo</b> cresce quando você fica mais rápido que o seu habitual — não precisa forçar: acontece com a constância.' : fraco === 'disciplina' ? '<b>Disciplina</b> cresce com 3 a 5 dias ativos por semana — mais que isso não dá mais pontos.' : `<b>${EVO_ATR[fraco].nome}</b> é o que mais tem espaço para crescer.`}</p>` : ''}
    <p class="evo-nota-cq">O XP das conquistas e medalhas aparece no histórico abaixo. As conquistas em si ficam na aba <button type="button" class="evo-link" onclick="closeModal(); setTimeout(()=>goTab('challenges'), 120)">Desafios › Conquistas</button>.</p>
    <h4 class="evo-sec">Histórico de XP</h4>
    ${hist ? `<ul class="evo-hist">${hist}</ul>` : '<p class="integ-mini">Registre um treino para começar a ganhar XP.</p>'}
    ${niveis ? `<h4 class="evo-sec">Níveis alcançados</h4><ul class="evo-hist">${niveis}</ul>` : ''}
    <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal()">Fechar</button></div>`;
  $('modal-back').classList.add('on');
}
function openEvoComo(){
  const ks = evoAtrDoAluno();
  const L = { forca:'Cada série registrada (até 6 por exercício, até 40 pontos por dia) e cada recorde pessoal de carga.',
    resistencia:'Minutos e km de corrida, caminhada e bike — cada modalidade com o seu peso.',
    ritmo:'Ficar mais rápido que o seu próprio habitual na mesma modalidade e distância. Velocidade alta sozinha não conta.',
    disciplina:'Dias ativos na semana (até 5) e semana com o plano cumprido. Treinar todo dia não vale mais pontos.' };
  $('modal-inner').innerHTML = `<div class="evo-modal"><h3 style="margin-top:0">Como ganhar XP</h3>
    <ul class="evo-como-l">
      <li>${_evoSvg('xp')}<span><b>Treino registrado</b><small>${EVO_XP.treino} XP + até ${EVO_XP.treinoMinMax} pela duração</small></span></li>
      <li>${_evoSvg('forca')}<span><b>Recorde de força</b><small>${EVO_XP.pr} XP quando a carga estimada passa 2% do seu melhor (até ${EVO_XP.prDiaMax} por dia)</small></span></li>
      <li>${_evoSvg('disciplina')}<span><b>Semana com 3+ dias ativos</b><small>${EVO_XP.semana3} XP</small></span></li>
      <li>🏆<span><b>Troféus</b><small>comum ${EVO_XP.trofeu.comum} · rara ${EVO_XP.trofeu.rara} · especial ${EVO_XP.trofeu.especial} XP</small></span></li>
      <li><i class="mt3618-disco ouro" aria-hidden="true"></i><span><b>Níveis do mês</b><small>bronze ${EVO_XP.mes.bronze} · prata ${EVO_XP.mes.prata} · ouro ${EVO_XP.mes.ouro} · selo ${EVO_XP.selo} XP</small></span></li>
      <li>🎯<span><b>Marcos</b><small>25, 200, 300, 500 e 1000 treinos · 50, 250 e 1000 km de corrida (10, 50 e 100 treinos e 100 e 500 km já são conquistas)</small></span></li>
    </ul>
    <h4 class="evo-sec">Atributos</h4>
    <ul class="evo-como-l">${ks.map(k=>`<li style="--c:${EVO_ATR[k].cor}">${_evoSvg(k)}<span><b>${EVO_ATR[k].nome}</b><small>${L[k]}</small></span></li>`).join('')}</ul>
    <p class="integ-mini">O XP é calculado a partir dos seus registros: editar ou salvar de novo não soma, registro duplicado conta uma vez, e ficar parado nunca tira XP e não existe limite de nível. Vários registros da mesma modalidade no mesmo dia contam como um treino só (o tempo é somado). Apagar um treino tira o XP daquele treino.</p>
    <button type="button" class="btn btn-primary btn-block" onclick="openEvolucao()">Voltar</button></div>`;
  $('modal-back').classList.add('on');
}
mtGancho('renderProfile', { depois(){
  try{
    const head = document.getElementById('pf-social') || document.querySelector('#scr-profile .profile-head'); if(!head) return;   // RC 29.2: depois da comunidade
    let el = document.getElementById('evo-perfil'); if(!el){ el = document.createElement('div'); el.id = 'evo-perfil'; }
    el.innerHTML = evoCartaoPerfil(); if(head.nextElementSibling !== el) head.after(el);
  }catch(e){ console.log('evolução (perfil):', e); }
}});
// ---------------- aviso de +XP depois de um treino (só no aparelho; nada vai para o Firebase) ----------------
function _evoChaveLocal(){ return 'mt_evo_visto_' + String((state.user && (state.user.uid || state.user.id)) || 'local'); }
let _evoT = null;
function evoConfereGanho(){
  try{
    if(!state || !state.modules || !(state.user && (state.user.uid || state.user.email || state.user.name))) return null;
    const R = mtEvolucao(); const ch = _evoChaveLocal();
    const n = mtHist().length; let v = null; try{ v = JSON.parse(localStorage.getItem(ch) || 'null'); }catch(e){}
    const agora = { xp:R.xp, nivel:R.nivel, n, a:Object.fromEntries(Object.keys(R.atr).map(k=>[k, R.atr[k].pts])) };
    try{ localStorage.setItem(ch, JSON.stringify(agora)); }catch(e){}
    if(!v || R.xp <= v.xp || n <= v.n) return null;   // 1ª vez no aparelho, sem treino novo, ou só edição: silêncio
    const ult = mtHist().slice(-1)[0]; if(!ult || Date.now() - ult.at > 6*3600000) return null;
    const d = R.xp - v.xp; const at = Object.keys(EVO_ATR).filter(k=>agora.a[k] - (v.a[k]||0) >= 1).map(k=>`${EVO_ATR[k].nome} +${Math.round(agora.a[k] - (v.a[k]||0))}`);
    const msg = R.nivel > v.nivel ? `⭐ Nível ${R.nivel} — ${R.nome}! +${d} XP` : `+${d} XP${at.length ? ' · ' + at.join(' · ') : ''}`;
    try{ toast(msg, R.nivel > v.nivel ? 4500 : 3200); }catch(e){}
    return { d, at, nivel:R.nivel, subiu: R.nivel > v.nivel, msg };
  }catch(e){ return null; }
}
mtGancho('saveData', { antes(){ try{ evoFotoPlano(); }catch(e){} }, depois(){ clearTimeout(_evoT); _evoT = setTimeout(evoConfereGanho, 900); } });
// RC 29.2: foto do tamanho do plano de cada semana (para o bônus "plano cumprido" das semanas que passaram
// não usar o plano de hoje). Só números: { inícioDaSemana: treinosPrevistos }, últimas 60 semanas.
function evoFotoPlano(){
  if(!state || !state.modules) return;
  let n = 0; ['lift','run'].forEach(m=>{ const p = state.modules[m] && state.modules[m].plan; if(p) n += (p.workouts||[]).length; });
  n = Math.min(6, n); const w = _evoSemana(Date.now());
  state.evoPlano = state.evoPlano || {};
  if(state.evoPlano[w] === n) return;
  state.evoPlano[w] = n;
  const ks = Object.keys(state.evoPlano).map(Number).sort((a,b)=>a - b); while(ks.length > 60) delete state.evoPlano[ks.shift()];
}
(function(){ if(document.getElementById('rc291-evo-css')) return; const s = document.createElement('style'); s.id = 'rc291-evo-css';
s.textContent = `
#evo-perfil{margin:0 0 12px}
.evo-card{display:block;width:100%;text-align:left;padding:14px 16px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer;font:inherit}
.evo-top{display:flex;align-items:center;gap:12px}
.evo-badge{flex:0 0 auto;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-weight:800;font-size:18px;color:var(--on-primary);background:linear-gradient(135deg,var(--cheio,var(--primary)),var(--cheio2,var(--primary-2)));font-variant-numeric:tabular-nums}
.evo-badge-g{width:56px;height:56px;font-size:24px;border-radius:16px}
.evo-t{flex:1;min-width:0;display:flex;flex-direction:column}.evo-t small,.evo-head small{color:var(--text-dim);font-size:12px}.evo-t b{font-size:18px}
.evo-xp{font-size:12px;font-weight:700;color:var(--primary);white-space:nowrap}
.evo-bar{display:block;height:8px;border-radius:99px;background:var(--surface-2);overflow:hidden;margin:10px 0 4px}
.evo-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--cheio,var(--primary)),var(--cheio2,var(--primary-2)))}
.evo-falta{display:block;font-size:12px;color:var(--text-dim);margin:0}
.evo-mini{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:6px;margin-top:12px}
.evo-mini>span{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 4px;border-radius:12px;background:var(--surface-2)}
.evo-mini em{font-style:normal;font-size:12px;color:var(--text-dim)}.evo-mini b{font-size:16px}
.evo-ic{flex:0 0 18px;width:18px;height:18px;fill:none;stroke:var(--c,var(--primary));stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.evo-modal h3{margin:0;font-size:20px}.evo-head{display:flex;gap:14px;align-items:center}.evo-head>div{display:flex;flex-direction:column}
.evo-como{margin-top:8px;padding:8px 12px;font-size:13px;display:inline-flex;align-items:center;gap:6px}.evo-como .evo-ic{--c:var(--primary)}
.evo-sec{margin:18px 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-dim)}
.evo-atrs{display:flex;flex-direction:column;gap:8px}
.evo-atr{display:grid;grid-template-columns:34px 1fr auto;gap:4px 10px;align-items:center;padding:10px 12px;border-radius:12px;background:var(--surface-2)}
.evo-atr-ic .evo-ic{width:20px;height:20px;flex-basis:20px}
.evo-atr-ic{width:34px;height:34px;flex:0 0 34px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 16%,transparent)}
.evo-atr-t{display:flex;flex-direction:column;min-width:0}.evo-atr-t small{font-size:12px;color:var(--text-dim)}.evo-atr-t .evo-bar{margin:6px 0 3px;height:6px}
.evo-atr-n{font-size:20px;font-weight:800;text-align:center;line-height:1}.evo-atr-n small{display:block;font-size:12px;font-weight:600;color:var(--text-dim)}
.evo-eq{display:none}
.evo-dica{font-size:13px;color:var(--text-dim);margin:10px 0 0;line-height:1.45}
.evo-nota-cq{font-size:12px;color:var(--text-dim);margin:14px 0 0;line-height:1.5}.evo-link{background:none;border:0;padding:0;color:var(--primary);font:inherit;font-weight:700;cursor:pointer;text-decoration:underline}
.evo-hist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.evo-hist li{display:grid;grid-template-columns:64px 1fr auto;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--border)}
.evo-hist li:last-child{border-bottom:0}
.evo-hd{font-size:12px;color:var(--text-dim)}.evo-hi{display:flex;flex-direction:column;min-width:0}.evo-hi b{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis}.evo-hi small{font-size:12px;color:var(--text-dim)}
.evo-mais{font-style:normal;font-weight:700;color:var(--text-dim);font-size:12px}
.evo-hx{font-size:13px;font-weight:700;color:var(--primary);white-space:nowrap}
.evo-como-l{list-style:none;margin:0;padding:0}.evo-como-l li{display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--border)}
.evo-como-l li>span{display:flex;flex-direction:column}.evo-como-l small{font-size:12px;color:var(--text-dim);line-height:1.4}.evo-como-l .evo-ic{margin-top:2px}`;
document.head.appendChild(s); })();
Object.assign(window, { evoFotoPlano, mtEvolucao, evoNivelDe, evoXpAte, evoTituloNivel, evoAtrNivel, openEvolucao, openEvoComo, evoConfereGanho, evoCartaoPerfil, EVO_XP, EVO_ATR });
