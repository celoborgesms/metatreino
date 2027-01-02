// =====================================================================
// 2027.2 — INÍCIO: o dia inteiro num cartão só.
// • Sai a troca Musculação/Corrida do Início. Os treinos de hoje aparecem juntos, na ordem recomendada.
// • Um botão principal por vez: começa o 1º treino; feito o 1º, passa a ser o 2º.
// • "Próximo" e "Antecipar" olham as duas modalidades.
// • A troca de modalidade fica em Treinos, só para quem tem os dois planos.
// Nada é gravado além da ordem escolhida pelo aluno (state.prefs.ordemDois).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof mtGancho !== 'function') return;
  const $i = id => document.getElementById(id), DIA = 864e5, MK = ['lift', 'run'];
  const DS = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  const d0 = t => new Date(t == null ? Date.now() : t).setHours(0, 0, 0, 0), di = t => { const d = new Date(t).getDay(); return d === 0 ? 7 : d; };
  const esc = s => mtEsc(String(s == null ? '' : s)), liso = s => String(s || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s{2,}/g, ' ').trim();
  const mod = k => (state.modules || {})[k] || null, temPlano = k => !!(mod(k) && mod(k).plan), q = (n, s, p) => n + ' ' + (n === 1 ? s : p);
  const caminha = () => !!(((mod('run') || {}).setup || {}).caminhar);
  const nomeMod = k => k === 'run' ? (caminha() ? 'Caminhada' : 'Corrida') : ({ calistenia:'Calistenia', hibrido:'Híbrido' })[typeof modalidadeAtual === 'function' ? modalidadeAtual() : ''] || 'Musculação';
  const IC = { lift:'<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>', run:'<path d="M3 16.5h18v-2.3c0-1-.6-1.800-1.600-2.100l-3.900-1.100L10.500 6l-1 1.700c-.9 1.500-3 2-4.500 1L3 7.500z"/><path d="M12.500 9.500l1.500-1.300M15 11.500l1.500-1.300"/>', ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', lua:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>', troca:'<path d="M7 4v15M3.500 15.500 7 19l3.500-3.500M17 20V5M13.500 8.500 17 5l3.500 3.500"/>' };
  const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

  // ---------- os treinos de hoje ----------
  function tituloDe(k, w){
    if(k === 'lift') return 'Treino ' + w.k + ' · ' + liso(w.name);
    return liso(String(w.name || nomeMod('run')).replace(/\s*—\s*treino \d+$/, ''));
  }
  function detalhe(k, w){
    const n = (w.exercises || []).length; return [w.duration ? w.duration + ' min' : '', k === 'lift' && n ? q(n, 'exercício', 'exercícios') : '', k === 'run' && w.distance ? liso(w.distance) : ''].filter(Boolean).join(' · ');
  }
  function feitosHoje(k, w){ const hj = d0(); return (w.exercises || []).filter(e => ((state.progress || {})[e.id] || []).some(p => !p.sid && d0(p.date) === hj && p.sets && p.sets.length)).length; }
  function item(k){
    const M = mod(k), hj = d0(); if(!M) return [];
    const reg = entriesHoje(M), w = M.plan && planStartTs(M) < hj + DIA ? M.plan.workouts.find(x => x.dayIdx === getDayIdx()) : null, out = [];
    let usado = null;
    // registro que cumpriu o treino de OUTRO dia não vale também pelo de hoje (antes o Início dizia "tudo feito" e Treinos dizia que faltava)
    const deOutro = x => { const o = M.plan && M.plan.workouts.find(y => String(y.k) === String(x.id || x.k) && y.dayIdx !== getDayIdx()), e = o && entradaConcluidaSemana(o, k); return e && e.at === x.at ? o.dayIdx : 0; };
    if(w){
      const livres = reg.filter(x => !deOutro(x)); usado = livres.find(x => x.id === w.k || x.k === w.k) || (k === 'lift' ? livres[livres.length - 1] : livres.filter(x => (x.activity || 'corrida') !== 'bike').pop()) || null;
      const antes = !usado && entradaConcluidaSemana(w, k), pulo = !usado && (state.skips || []).some(s => s.at === hj && s.module === k && skipEDoTreino(s, w)), n = k === 'lift' && !usado ? feitosHoje(k, w) : 0;
      out.push({ k, w, st: usado ? 'feito' : antes ? 'antes' : pulo ? 'pulado' : n ? 'andando' : 'fazer', reg: usado || antes || null, n });
    }
    reg.filter(x => x !== usado).forEach(x => out.push({ k, w:null, st:'feito', reg:x, extra:true, de:deOutro(x) }));
    return out;
  }
  // corrida-chave (longão, tiros, ritmo) rende mais com as pernas descansadas; nos outros dias a musculação vem primeiro
  function ordena(L){
    const a = L.find(x => x.k === 'lift' && x.w), b = L.find(x => x.k === 'run' && x.w); if(!a || !b) return { L };
    const t = (b.w.motor || {}).tipo, chave = t === 'longao' || t === 'prova' || !!(typeof RT !== 'undefined' && RT[t] && RT[t].q), perna = (a.w.parts || []).some(p => /Pernas|Glúteos/.test(p)), nr = caminha() ? 'caminhada' : 'corrida';
    const sua = (state.prefs || {}).ordemDois, run1 = sua ? sua === 'run' : chave;
    const por = sua ? 'Na ordem que você escolheu.' + (chave && perna ? ' Pernas e corrida forte no mesmo dia: encurte uma das duas.' : '')
      : chave && perna ? 'A corrida vem primeiro: ela é forte e pede pernas descansadas. Encurte uma das duas se pesar.'
      : chave ? 'A corrida vem primeiro: ela é forte e rende mais com o corpo descansado.'
      : perna ? `Musculação primeiro. Hoje tem pernas: faça a ${nr} leve e, se der, horas depois.` : `Musculação primeiro; a ${nr} leve fecha o dia.`;
    return { L: (run1 ? [b, a] : [a, b]).concat(L.filter(x => x !== a && x !== b)), por, dois:true };
  }
  // próximo treino, nas duas modalidades
  function proximo(){
    const hj = d0(), fim = hj + (8 - di(hj)) * DIA;
    for(let i = 1; i <= 14; i++){
      const t = d0(hj + i * DIA + 36e5 * 3), L = MK.filter(temPlano).map(k => ({ k, w: mod(k).plan.workouts.find(x => x.dayIdx === di(t)) })).filter(x => x.w && d0(planStartTs(mod(x.k))) <= t && !(t < fim && entradaConcluidaSemana(x.w, x.k)));
      if(L.length) return { t, L, quando: i === 1 ? 'amanhã' : i < 7 ? DS[di(t)] : DS[di(t)] + ', ' + new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) };
    }
    return null;
  }
  const proxTxt = P => P ? P.quando[0].toUpperCase() + P.quando.slice(1) + ': ' + P.L.map(x => tituloDe(x.k, x.w)).join(' e ') : '';
  function antecipaveis(){
    const hj = d0(), L = []; for(let t = hj + DIA; di(t) > di(hj) || (di(hj) === 7 && di(t) < 7 && t < hj + 4 * DIA); t += DIA){ MK.filter(temPlano).forEach(k => { const w = mod(k).plan.workouts.find(x => x.dayIdx === di(t)); if(w && !entradaConcluidaSemana(w, k)) L.push({ k, w, t }); }); if(L.length >= 4) break; }
    return L.slice(0, 4);
  }

  // ---------- desenho ----------
  function resumoReg(x){
    const r = x.reg || {}, k = x.k, km = +r.distance > 0 ? String(Math.round(r.distance * 100) / 100).replace('.', ',') + ' km' : '', min = +r.duration > 0 ? fmtDur(r.duration, k === 'lift') : '';
    return [r.parcial ? r.parcial.feitos + ' de ' + r.parcial.total + ' exercícios' : '', km, min, +r.rpe ? 'esforço ' + r.rpe + '/10' : ''].filter(Boolean).join(' · ');
  }
  function linha(x, i, n){
    const feito = x.st === 'feito' || x.st === 'antes', nome = x.w ? tituloDe(x.k, x.w) : liso(x.reg.name) || nomeMod(x.k);
    const sub = x.st === 'feito' ? (x.reg.parcial ? 'Parcial · ' : 'Feito · ') + resumoReg(x) : x.st === 'antes' ? 'Você já fez ' + (di(x.reg.at) > 5 ? 'no ' : 'na ') + DS[di(x.reg.at)] : x.st === 'pulado' ? 'Você pulou hoje' : x.st === 'andando' ? `Em andamento · ${x.n} de ${x.w.exercises.length} exercícios` : detalhe(x.k, x.w);
    const marca = feito ? `<i class="hj-n ok">${ic('ok')}</i>` : n > 1 ? `<i class="hj-n">${i + 1}</i>` : `<i class="hj-n ic">${ic(x.k)}</i>`;
    const corpo = `${marca}<span class="hj-tx"><small>${x.de ? esc(nomeMod(x.k) + (x.de < getDayIdx() ? ' · era o treino de ' : ' · treino adiantado de ') + DS[x.de]) : x.extra ? 'Atividade extra' : esc(nomeMod(x.k))}</small><b>${esc(nome)}</b><span>${esc(sub.replace(/ · $/, ''))}</span></span>`;
    if(x.st === 'pulado') return `<div class="hj-l ${x.k} pulado">${corpo}<button type="button" class="hj-mini" onclick="mtHojeVolta('${x.k}','${x.w.k}')">Voltar atrás</button></div>`;
    return x.w ? `<button type="button" class="hj-l ${x.k} ${x.st}" onclick="mtHojeAbre('${x.k}','${x.w.k || x.w.dayIdx}')" aria-label="${esc(nomeMod(x.k) + ': ' + nome + '. ' + sub)}">${corpo}<i class="hj-vai" aria-hidden="true">›</i></button>` : `<div class="hj-l ${x.k} ${x.st}">${corpo}</div>`;
  }
  function dica(x){
    try{
      if(!x || x.st === 'andando') return ''; state.active = x.k;
      if(x.k === 'run' && !caminha() && typeof volumeAlert === 'function'){ const v = volumeAlert(); if(v && v.nivel === 'alto') return `Você correu ${String(v.atual).replace('.', ',')} km nesta semana, bem acima da sua média (${String(v.media).replace('.', ',')} km). Faça leve hoje.`; }
      const s = x.k === 'lift' ? liftLoadSuggestion() : runSmartSuggestion(x.w); return s ? liso(String(s.txt || '').replace(/<[^>]+>/g, '')) : '';
    }catch(e){ return ''; }
  }
  function html(){
    const X = MK.flatMap(item), O = ordena(X), L = O.L, prog = L.filter(x => x.w), faz = prog.filter(x => x.st === 'fazer' || x.st === 'andando'), P = proximo(), v = faz[0];
    const livre = `<button type="button" class="hj-mini" onclick="mtHojeLivre()">${X.length ? 'Registrar outra atividade' : 'Registrar atividade'}</button>`;
    if(!prog.length){
      const ini = MK.filter(temPlano).map(k => d0(planStartTs(mod(k)))), espera = ini.length && Math.min(...ini) > d0(), A = antecipaveis();
      return `<section class="hj" aria-label="Hoje"><div class="hj-desc"><i class="hj-n ic">${ic('lua')}</i><span class="hj-tx"><b>${L.some(x => x.de) ? 'Treino feito hoje' : L.length ? 'Atividade feita hoje' : espera ? 'Seu plano ainda não começou' : 'Hoje é descanso'}</b><span>${esc(proxTxt(P) || 'Nenhum treino marcado nos próximos dias.')}</span></span></div>
        ${L.map((x, i) => linha(x, i, 1)).join('')}
        ${A.length ? `<details class="hj-ant"><summary>${espera ? 'Começar antes' : 'Antecipar um treino'}</summary>${A.map(x => `<button type="button" class="hj-l ${x.k}" onclick="mtHojeAbre('${x.k}','${x.w.k || x.w.dayIdx}')"><i class="hj-n ic">${ic(x.k)}</i><span class="hj-tx"><small>${esc(DS[di(x.t)])}</small><b>${esc(tituloDe(x.k, x.w))}</b><span>${esc(detalhe(x.k, x.w))}</span></span><i class="hj-vai" aria-hidden="true">›</i></button>`).join('')}</details>` : ''}
        <div class="hj-rod">${livre}</div></section>`;
    }
    const ja = v && v.st === 'fazer' && L.find(x => x.de && x.k === v.k), min = faz.reduce((s, x) => s + (+x.w.duration || 0), 0), dc = ja ? `Você já fez hoje o treino de ${DS[ja.de]}. O de hoje pode ficar para outro dia: não precisa fazer os dois.` : dica(v), feitos = prog.length - faz.length;
    const cab = !faz.length ? (prog.some(x => x.st === 'feito' || x.st === 'antes') ? 'Tudo feito por hoje' : 'Hoje você vai descansar') : feitos && prog.length > 1 ? 'Falta ' + (v.k === 'run' ? (caminha() ? 'a caminhada' : 'a corrida') : 'a ' + nomeMod('lift').toLowerCase()) : prog.length > 1 ? 'Dois treinos hoje' : 'Treino de hoje';
    const nRun = caminha() ? 'caminhada' : 'corrida';
    const bt = !v ? '' : v.k === 'lift' ? `<button type="button" class="btn btn-primary btn-block hj-ir" onclick="mtHojeComeca('lift','${v.w.k}')">${v.st === 'andando' && v.n >= v.w.exercises.length ? 'Concluir treino' : v.st === 'andando' ? 'Continuar treino' : 'Ver ' + (prog.length > 1 ? nomeMod('lift').toLowerCase() : 'treino') + ' de hoje'}</button>`
      : `<button type="button" class="btn btn-primary btn-block hj-ir" onclick="mtHojeComeca('run','${v.w.k || v.w.dayIdx}')">Ver ${nRun} de hoje</button><button type="button" class="btn btn-ghost btn-block hj-reg" onclick="mtHojeRegistra('${v.w.dayIdx}')">Já fiz, registrar</button>`;
    return `<section class="hj" aria-label="Treinos de hoje"><header><h2>${esc(cab)}</h2>${faz.length && min ? `<span>${esc(fmtDur(min, true))}</span>` : ''}</header>
      <div class="hj-ls">${L.map((x, i) => linha(x, i, prog.length)).join('')}</div>
      ${bt}
      ${O.dois && faz.length > 1 ? `<div class="hj-ordem"><p>${esc(O.por)}</p><button type="button" class="hj-mini" onclick="mtHojeOrdem('${L[0].k === 'run' ? 'lift' : 'run'}')">${ic('troca')}Trocar ordem</button></div>` : ''}
      ${dc ? `<p class="hj-dica">${esc(dc)}</p>` : ''}
      ${!faz.length ? `<p class="hj-dica">${esc(P ? 'Próximo treino. ' + proxTxt(P) + '.' : 'Nenhum treino marcado nos próximos dias.')}</p><div class="hj-rod">${livre}</div>` : ''}</section>`;
  }
  // de quem é a vez hoje: a paisagem mostra o lugar do próximo treino
  window.mtHojeVez = () => { try{ const v = ordena(MK.flatMap(item)).L.find(x => x.w && (x.st === 'fazer' || x.st === 'andando')); return v ? v.k : ''; }catch(e){ return ''; } };
  function pinta(){
    const s = $i('today-slot'); let a = state.active; if(!s || (typeof vacationActive === 'function' && vacationActive()) || !MK.some(temPlano)) return;
    try{ s.innerHTML = html(); const v = ordena(MK.flatMap(item)).L.find(x => x.w && (x.st === 'fazer' || x.st === 'andando')); if(v) a = v.k; }catch(e){ console.log('cartão de hoje:', e); } finally{ state.active = a; }   // se algo falhar, o cartão anterior continua na tela
  }

  // ---------- toques ----------
  const poe = k => { if(mod(k)) state.active = k; };
  window.mtHojeAbre = (k, w) => { poe(k); openSession(w); };
  window.mtHojeComeca = (k, w) => { poe(k); openSession(w); };   // 2027.5: só leva para Treinos; quem inicia o tempo é o Começar treino
  window.mtHojeRegistra = d => { poe('run'); openRunLog(String(d)); };
  window.mtHojeLivre = () => { if(mod('run')){ poe('run'); openRunLog('livre'); } else openActivityLog(); };
  window.mtHojeVolta = (k, w) => { poe(k); unskipWorkout(w); renderHome(); };
  window.mtHojeOrdem = k => { state.prefs = state.prefs || {}; state.prefs.ordemDois = k; saveData(); pinta(); };

  // modalidade sem plano nunca vira a tela inicial de quem tem outro plano
  const acerta = () => { if(state && state.modules && !temPlano(state.active)){ const o = MK.find(temPlano); if(o) state.active = o; } };
  mtGancho('renderHome', { antes: acerta, depois: pinta });
  mtGancho('goTab', { antes(t){ if(t === 'home' || t === 'sessions') acerta(); } });

  // ---------- Treinos: troca de modalidade ----------
  function troca(){
    const w = document.querySelector('#scr-sessions > .wrap'); if(!w) return; let b = $i('hj-seg');
    if(!MK.every(temPlano)){ if(b) b.remove(); return; }
    if(!b){ b = document.createElement('div'); b.id = 'hj-seg'; b.className = 'mod-toggle'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Modalidade'); }
    b.innerHTML = MK.map(k => `<button type="button" class="seg ${state.active === k ? 'on' : ''}" aria-pressed="${state.active === k}" onclick="mtHojeModo('${k}')">${esc(nomeMod(k))}</button>`).join('');
    const c = $i('sessions-chips'), alvo = c && c.parentElement === w ? c : w.firstElementChild; if(alvo !== b && b.nextElementSibling !== alvo) w.insertBefore(b, alvo);
  }
  window.mtHojeModo = k => { if(state.active === k) return; poe(k); if(state.ui) delete state.ui.selectedSession; try{ state.prefs = state.prefs || {}; state.prefs.modManual = k; state.prefs.modManualEm = chaveDia(new Date()); saveData(); }catch(e){} goTab('sessions'); };
  mtGancho('renderSessions', { depois: troca });

  // tela de quem ainda não tem plano: o assistente e os avisos também ficam à mão
  function semPlano(){
    const w = document.querySelector('#scr-runlog > .wrap'); if(!w || $i('hj-topo')) return;
    w.insertAdjacentHTML('afterbegin', `<div id="hj-topo"><button type="button" class="btn btn-ghost" onclick="mt36Central('ia')">Meta Assistente</button><button type="button" class="btn btn-ghost" onclick="mt36Central('not')">Notificações</button></div>`);
  }
  mtGancho('renderRunLogScreen', { depois: semPlano });

  const s = document.createElement('style'); s.id = 'rc3700-hoje'; s.textContent = `
#scr-home #mod-toggle,#scr-home #card-combo{display:none!important}
.hj{padding:16px;border:1px solid var(--border);border-radius:22px!important;background:var(--surface);color:var(--text);box-shadow:var(--shadow-sm,none)}
html:not(.mt-desk) #scr-home .v9-junto>#today-slot>.hj:first-child{border-radius:22px!important;border-top-color:var(--border)}
.hj header{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 2px 10px}.hj h2{margin:0;font-size:19px;line-height:1.25;color:var(--text-strong)}.hj header>span{flex:none;font-size:14px;color:var(--text-dim);font-variant-numeric:tabular-nums}
.hj-ls{display:grid;gap:8px}
.hj-l{--c:var(--lift,var(--primary));display:flex;align-items:center;gap:12px;width:100%;min-height:68px;padding:10px 12px;border:1px solid var(--border);border-radius:16px;background:var(--surface-2);color:var(--text);font:inherit;text-align:left}button.hj-l{cursor:pointer}.hj-l.run{--c:var(--run,#62b5ea)}
.hj-n{flex:0 0 36px;width:36px;height:36px;display:grid;place-items:center;border-radius:50%;border:1.5px solid var(--c,var(--border));font-style:normal;font-weight:750;font-size:16px;color:var(--text-strong);box-sizing:border-box}.hj-n svg{width:20px;height:20px;fill:none;stroke:var(--c,var(--text-dim));stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.hj-n.ok{background:var(--success,#2e9e6b);border-color:transparent}.hj-n.ok svg{stroke:#fff;stroke-width:2.6}
.hj-tx{flex:1;min-width:0}.hj-tx>small{display:block;font-size:12.5px;line-height:1.3;color:var(--text-dim)}.hj-tx>small::first-letter{text-transform:uppercase}.hj-tx>b{display:block;font-size:16px;line-height:1.25;font-weight:700;color:var(--text-strong);overflow-wrap:anywhere}.hj-tx>span{display:block;margin-top:2px;font-size:13.5px;line-height:1.35;color:var(--text-dim)}
.hj-vai{flex:none;font-style:normal;font-size:20px;color:var(--text-mute)}
.hj-l.feito,.hj-l.antes,.hj-l.pulado{background:transparent}.hj-l.pulado .hj-tx>b{color:var(--text-dim)}
.hj-mini{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:0;background:none;color:var(--primary);font:inherit;font-size:14px;font-weight:650;cursor:pointer}.hj-mini svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.hj-ordem{display:flex;align-items:center;gap:4px;margin:8px 0 0 2px}.hj-ordem p{flex:1;min-width:0;margin:0;font-size:13.5px;line-height:1.4;color:var(--text-dim)}.hj-ordem .hj-mini{flex:none;padding-right:2px}
.hj-dica{margin:12px 2px 0;font-size:14px;line-height:1.45;color:var(--text-dim)}
.hj .hj-ir{margin-top:14px;min-height:54px;font-size:16.5px}.hj .hj-reg{margin-top:8px}
.hj-desc{display:flex;gap:12px;align-items:center;margin-bottom:10px}.hj-desc .hj-tx>b{font-size:19px}.hj-rod{display:flex;justify-content:center;margin-top:4px}
.hj-ant{border-top:1px solid var(--border)}.hj-ant summary{min-height:48px;display:flex;align-items:center;font-size:15px;font-weight:650;color:var(--primary);cursor:pointer}.hj-ant[open] .hj-l{margin-bottom:8px}
@media(max-width:359px){.hj{padding:12px}.hj-ordem{display:block}.hj-ordem .hj-mini{padding-left:0}}
#scr-home #card-feriado .btn-primary{background:var(--surface-2)!important;color:var(--text)!important;border:1px solid var(--border)!important;box-shadow:none!important}
#hj-seg{margin:0 0 12px}html:not(.mt-desk) #scr-sessions>.wrap>#hj-seg{order:-3}#hj-topo{display:flex;gap:8px;margin-bottom:12px}#hj-topo .btn{flex:1}
/* saudação em uma linha: o cartão diz o que tem hoje; aqui ficam só a data especial e o clima, com fundo próprio */
#scr-home #home-goal{font-size:0!important;line-height:0;display:flex;flex-wrap:wrap;gap:8px 0;align-items:center;margin-top:8px}#scr-home #home-goal>:not(.vl-festa):not(.mt366-clima):not(.mt366-dica){display:none!important}#scr-home #home-goal .mt366-dica{opacity:1!important;font-size:0!important}#scr-home #home-goal .mt366-dica>:not(.mt366-clima){display:none}
html #scr-home#scr-home #home-goal#home-goal .mt366-clima{display:inline-flex;align-items:center;gap:6px;min-height:32px;margin:0;padding:0 12px;border-radius:999px;background:color-mix(in srgb,var(--bg) 84%,transparent)!important;border:1px solid var(--border);color:var(--text)!important;font-size:14px!important;line-height:1;text-shadow:none!important;box-shadow:none}html #scr-home#scr-home #home-goal#home-goal .mt366-clima :is(b,span){color:var(--text)!important;font-size:14px;text-shadow:none!important}html #scr-home#scr-home #home-goal#home-goal .mt366-clima svg{width:18px;height:18px;color:var(--text)!important;stroke:var(--text)!important;filter:none}
#scr-home #home-goal .vl-festa{font-size:16px;line-height:1.35;margin-right:8px}`;
  document.head.appendChild(s);
})();
