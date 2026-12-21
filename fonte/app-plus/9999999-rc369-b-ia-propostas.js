// =====================================================================
// RC 36.9/36.10 — ETAPA D: sugestões da IA com Aplicar e Desfazer
// A IA nunca muda nada sozinha. Uma sugestão só vira mudança quando o aluno
// toca em Aplicar E confirma vendo o "antes → depois". Antes de mudar, o plano
// de musculação inteiro é copiado; Desfazer devolve essa cópia (se o plano não
// tiver sido mexido depois por outro caminho).
//
// O que pode ser aplicado (sempre no plano de musculação):
//  • trocar_exercicio: só se o exercício novo estiver entre as alternativas
//    COMPATÍVEIS que o próprio MetaTreino calcula (mesma lógica do botão Trocar).
//  • ajustar_series: 1 a 10 séries; repetições 8, 8-12 ou 20-30s.
//  • ficha (RC 36.10): vira a "Minha ficha" do app (mesmo formato do editor). Todos os
//    exercícios precisam existir no catálogo do app; o plano automático de antes fica
//    guardado (Treinos › Meu plano › Voltar ao plano automático) e o Desfazer devolve tudo.
//  • descanso: só informativo (o app não mexe no calendário por sugestão da IA).
//  RC 36.11:
//  • ajustar_descanso: descanso entre séries de um exercício (20s a 5 min).
//  • ajustar_corrida: muda os DIAS da semana do plano de corrida (mesma quantidade de treinos) e/ou o
//    VOLUME dos treinos (−40% a +10% no tempo). Para mudar a quantidade de dias ou o nível, o próprio
//    app refaz o plano em Treinos › Corrida (a IA não gera plano de corrida por fora do motor do app).
//  • meta_semanal: meta de minutos e/ou vezes por semana para caminhada, ciclismo ou corrida
//    (caminhada e ciclismo não têm plano no app; a meta aparece no resumo da semana).
//  Nunca altera registros já feitos (históricos), só planejamento.
// Histórico: state.iaAplicadas (as 3 últimas, com a cópia para desfazer) e state.iaHistorico (as 20
// últimas, só o resumo: tipo, data, exercício, se foi desfeita) para a IA avaliar se deu resultado.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const semParenteses = s => norm(s).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const clone = o => JSON.parse(JSON.stringify(o));
  function hash(txt){ let h = 5381; for(let i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + txt.length; }
  const assinaturaPlano = P => hash(JSON.stringify(P || null));
  function lift(){ try{ const m = state.modules && state.modules.lift; return m && m.plan && Array.isArray(m.plan.workouts) ? m : null; }catch(e){ return null; } }
  function acharNoPlano(nome){
    const m = lift(); if(!m) return null;
    const alvo = norm(nome); if(!alvo) return null;
    const achados = [];
    m.plan.workouts.forEach((w, wi) => (w.exercises || []).forEach((ex, idx) => { if(ex && norm(ex.name) === alvo) achados.push({ w, wi, idx, ex }); }));
    if(!achados.length){
      const alvo2 = semParenteses(nome);
      m.plan.workouts.forEach((w, wi) => (w.exercises || []).forEach((ex, idx) => { if(ex && semParenteses(ex.name) === alvo2) achados.push({ w, wi, idx, ex }); }));
    }
    return achados.length ? achados : null;
  }
  function candidatoPorNome(w, ex, nome){
    if(typeof mtCandidatosTroca !== 'function') return null;
    const alvo = norm(nome), alvo2 = semParenteses(nome);
    for(const motivo of ['preferencia', 'ocupado', 'grupo']){
      let r = null; try{ r = mtCandidatosTroca(w, ex, motivo); }catch(e){ r = null; }
      if(!r) continue;
      const todos = [].concat(r.favs || [], r.mais || [], r.compat || [], r.mesmoEq || [], r.secund || []);
      const it = todos.find(x => x && x.ex && norm(x.ex.name) === alvo) || todos.find(x => x && x.ex && semParenteses(x.ex.name) === alvo2);
      if(it) return it;
    }
    return null;
  }
  // catálogo do app: nome → { item, grupo }
  function doCatalogo(nome){
    if(typeof EX_BANK === 'undefined') return null;
    const alvo = norm(nome), alvo2 = semParenteses(nome);
    let achado = null, parecidos = [];
    EX_BANK.forEach(c => (c.items || []).forEach(it => {
      if(achado) return;
      if(norm(it.name) === alvo) achado = { item: it, grupo: c.name };
      else if(semParenteses(it.name) === alvo2) parecidos.push({ item: it, grupo: c.name });
    }));
    return achado || (parecidos.length === 1 ? parecidos[0] : null);
  }
  const REPS = /^\d{1,2}(\s*-\s*\d{1,2})?\s*s?$/i;
  const DESC = /^(\d{2,3})\s*(?:-\s*(\d{2,3}))?\s*s$|^(\d)(?:[.,](\d))?\s*(?:-\s*(\d))?\s*min$/i;
  function descansoValido(txt){
    const t = String(txt || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const m = DESC.exec(t); if(!m) return null;
    const seg = m[1] ? [+m[1], m[2] ? +m[2] : +m[1]] : [(+m[3] + (m[4] ? +m[4] / 10 : 0)) * 60, (m[5] ? +m[5] : +m[3]) * 60];
    if(seg[0] < 20 || seg[1] > 300 || seg[1] < seg[0]) return null;
    return t.replace(/\s*-\s*/g, '-').replace(/\s+min$/, ' min');
  }
  const MODS = { caminhada:'caminhada', ciclismo:'ciclismo', bike:'ciclismo', corrida:'corrida' };
  const DIAS = { segunda:1, seg:1, terca:2, ter:2, quarta:3, qua:3, quinta:4, qui:4, sexta:5, sex:5, sabado:6, sab:6, domingo:7, dom:7 };
  const NOME_DIA = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  function diaDe(txt){ const t = norm(txt).replace(/-feira/, '').split(/[\s,]/)[0]; return DIAS[t] || 0; }

  function analisarFicha(p){
    const m = lift(); if(!m) return { ok:false, porque:'Você ainda não tem um plano de musculação.' };
    const dias = (p.dias || []).filter(d => d && Array.isArray(d.exercicios) && d.exercicios.length);
    if(dias.length < 1 || dias.length > 7) return { ok:false, porque:'A ficha sugerida não tem dias válidos.' };
    // dias da semana: os que a IA disse; se faltar ou repetir, os dias de treino do aluno; senão, dias alternados
    let usados = dias.map(d => diaDe(d.dia));
    if(usados.some(x => !x) || new Set(usados).size !== usados.length){
      const sel = (((m.setup || {}).selectedDays) || []).map(Number).filter(x => x >= 1 && x <= 7).sort((a, b) => a - b);
      usados = sel.length >= dias.length ? sel.slice(0, dias.length) : [1, 3, 5, 2, 4, 6, 7].slice(0, dias.length).sort((a, b) => a - b);
    }
    const faltando = [];
    const treinos = dias.map((d, i) => {
      const ex = [];
      d.exercicios.slice(0, 12).forEach(x => {
        const c = doCatalogo(x.nome);
        if(!c){ faltando.push(x.nome); return; }
        if(ex.some(e => e.name === c.item.name)) return;
        const iso = !!c.item.iso || (typeof exBankIsIso === 'function' && exBankIsIso(typeof slug === 'function' ? slug(c.item.name) : ''));
        const pequeno = ['Core', 'Panturrilha', 'Trapézio'].includes(c.grupo);
        let series = Math.round(+x.series); if(!(series >= 1 && series <= 10)) series = 3;
        let reps = String(x.repeticoes == null ? '' : x.repeticoes).replace(/\s+/g, '');
        if(!REPS.test(reps)) reps = iso ? '30-45s' : (pequeno ? '12-15' : '8-12');
        ex.push({ id: typeof slug === 'function' ? slug(c.item.name) : c.item.name, name: c.item.name, sub: c.item.sub || c.grupo, part: c.grupo, equip: c.item.equip || [],
          sets: series, reps, rest: pequeno || iso ? '45s' : '60-90s', unit: iso || /s$/i.test(reps) ? 'tempo' : 'reps', biset: false });
      });
      return { nome: String(d.nome || '').trim().slice(0, 40) || ('Treino ' + String.fromCharCode(65 + i)), dia: usados[i], ex };
    });
    if(faltando.length) return { ok:false, porque:'A ficha usa exercícios que não estão no catálogo do MetaTreino (' + faltando.slice(0, 4).join(', ') + (faltando.length > 4 ? '…' : '') + '). Peça de novo ou monte em Treinos › Meu plano › Minha ficha.' };
    if(treinos.some(t => !t.ex.length)) return { ok:false, porque:'A ficha sugerida tem um dia sem exercícios.' };
    const P = m.plan;
    return { ok:true, titulo:'Nova ficha',
      antes: (P.ficha ? 'Minha ficha atual' : 'Plano automático') + ': ' + P.workouts.length + ' treinos (' + P.workouts.map(w => w.k).join(', ') + ')',
      depois: 'Minha ficha "' + (p.nome || 'sugerida pela IA') + '": ' + treinos.length + ' treinos',
      detalhes: treinos.slice().sort((a, b) => a.dia - b.dia).map(t => ({ t: NOME_DIA[t.dia] + ' · ' + t.nome, v: t.ex.map(e => e.name + ' ' + e.sets + 'x' + e.reps).join(', ') })),
      nota: 'O plano atual fica guardado: dá para desfazer aqui ou voltar ao plano automático em Treinos › Meu plano.',
      treinos };
  }

  // devolve { ok, titulo, antes, depois, detalhes?, nota? } ou { ok:false, porque }
  window.mt369Analisar = function(p){
    if(!p || !p.tipo) return { ok:false, porque:'Sugestão sem formato reconhecido.' };
    if(p.tipo === 'descanso') return { ok:false, info:true, porque:'Descanso é decisão sua: o app não muda o calendário por sugestão da IA. Se quiser, pule o treino do dia normalmente.' };
    if(p.tipo === 'ajustar_corrida') return analisarCorrida(p);
    if(p.tipo === 'meta_semanal') return analisarMeta(p);
    if(p.tipo === 'plano_semanal') return analisarSemana(p);
    if(p.tipo === 'plano_dupla') return analisarDupla(p);
    if(!lift()) return { ok:false, porque:'Você ainda não tem um plano de musculação para aplicar esta sugestão.' };
    if(p.tipo === 'ficha') return analisarFicha(p);
    if(p.tipo === 'trocar_exercicio'){
      const a = acharNoPlano(p.de);
      if(!a) return { ok:false, porque:'Não encontrei "' + p.de + '" no seu plano. Para trocar, use o botão Trocar no treino.' };
      const alvo = a[0];
      const it = candidatoPorNome(alvo.w, alvo.ex, p.para);
      if(!it) return { ok:false, porque:'"' + p.para + '" não está entre as alternativas compatíveis que o MetaTreino calcula para ' + alvo.ex.name + '. Use o botão Trocar no treino para ver as opções.' };
      const onde = a.map(x => 'Treino ' + (x.w.k || (x.wi + 1))).join(', ');
      return { ok:true, titulo:'Trocar exercício', antes: alvo.ex.name + ' (' + onde + ')', depois: it.ex.name + ' · mesmas séries, repetições e descanso', alvos: a, novoId: it.id, novo: it.ex };
    }
    if(p.tipo === 'ajustar_series'){
      const a = acharNoPlano(p.exercicio);
      if(!a) return { ok:false, porque:'Não encontrei "' + p.exercicio + '" no seu plano.' };
      const series = Math.round(+p.series);
      const reps = String(p.repeticoes == null ? '' : p.repeticoes).trim().replace(/\s+/g, '');
      if(!(series >= 1 && series <= 10)) return { ok:false, porque:'Número de séries fora do razoável (1 a 10).' };
      if(!REPS.test(reps)) return { ok:false, porque:'Repetições num formato que o app não entende (use 8, 8-12 ou 20-30s).' };
      const ex = a[0].ex;
      return { ok:true, titulo:'Ajustar séries', antes: ex.name + ': ' + ex.sets + ' × ' + ex.reps, depois: ex.name + ': ' + series + ' × ' + reps, alvos: a, series, reps };
    }
    if(p.tipo === 'ajustar_descanso'){
      const a = acharNoPlano(p.exercicio);
      if(!a) return { ok:false, porque:'Não encontrei "' + p.exercicio + '" no seu plano.' };
      const d = descansoValido(p.descanso);
      if(!d) return { ok:false, porque:'Descanso num formato que o app não entende ou fora do razoável (use de 20s a 5 min, como 60s, 60-90s ou 2 min).' };
      return { ok:true, titulo:'Ajustar descanso', antes: a[0].ex.name + ': descanso ' + (a[0].ex.rest || 'padrão'), depois: a[0].ex.name + ': descanso ' + d, alvos: a, descanso: d };
    }
    if(p.tipo === 'ajustar_corrida') return analisarCorrida(p);
    if(p.tipo === 'meta_semanal') return analisarMeta(p);
    return { ok:false, porque:'Este tipo de sugestão não pode ser aplicado automaticamente.' };
  };
  function runMod(){ try{ const m = state.modules && state.modules.run; return m && m.plan && Array.isArray(m.plan.workouts) && m.plan.workouts.length ? m : null; }catch(e){ return null; } }
  function analisarCorrida(p){
    const m = runMod(); if(!m) return { ok:false, porque:'Você não tem plano de corrida ativo. Monte um em Treinos › Corrida.' };
    const W = m.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx);
    const n = W.length;
    if(p.dias_por_semana && +p.dias_por_semana !== n) return { ok:false, porque:'Mudar a quantidade de dias de corrida refaz o plano inteiro: faça em Treinos › Corrida › ajustar plano. Aqui a IA só muda os dias da semana e o volume.' };
    if(p.nivel) return { ok:false, porque:'O nível do plano de corrida muda em Treinos › Corrida (o próprio app refaz o plano).' };
    let novosDias = null;
    if(Array.isArray(p.dias) && p.dias.length){
      const ds = p.dias.map(diaDe);
      if(ds.some(x => !x) || new Set(ds).size !== ds.length) return { ok:false, porque:'Dias da semana sugeridos não reconhecidos.' };
      if(ds.length !== n) return { ok:false, porque:'A sugestão tem ' + ds.length + (ds.length === 1 ? ' dia' : ' dias') + ', mas o seu plano tem ' + n + (n === 1 ? ' treino' : ' treinos') + ' de corrida. Para mudar a quantidade, ajuste o plano em Treinos › Corrida.' };
      novosDias = ds.slice().sort((a, b) => a - b);
      if(novosDias.every((d, i) => d === W[i].dayIdx)) novosDias = null;
    }
    let pct = p.volume_pct != null && p.volume_pct !== '' ? Math.round(+p.volume_pct) : null;
    if(pct != null && !(pct >= -40 && pct <= 10)) return { ok:false, porque:'Mudança de volume fora do limite seguro (de −40% a +10%).' };
    if(pct === 0) pct = null;
    if(!novosDias && pct == null) return { ok:false, porque:'A sugestão não muda nada no plano de corrida.' };
    const det = W.map((w, i) => ({ t: (novosDias ? NOME_DIA[w.dayIdx] + ' → ' + NOME_DIA[novosDias[i]] : NOME_DIA[w.dayIdx]) + ' · ' + String(w.name || 'Corrida').replace(/\s*—.*$/, ''),
      v: w.duration ? (pct != null ? w.duration + ' → ' + Math.max(10, Math.round(w.duration * (1 + pct / 100))) + ' min' : w.duration + ' min') : '' }));
    return { ok:true, titulo:'Ajustar plano de corrida',
      antes: 'Dias: ' + W.map(w => NOME_DIA[w.dayIdx]).join(', ') + (pct != null ? ' · volume atual' : ''),
      depois: (novosDias ? 'Dias: ' + novosDias.map(d => NOME_DIA[d]).join(', ') : 'Mesmos dias') + (pct != null ? ' · volume ' + (pct > 0 ? '+' : '') + pct + '% no tempo' : ''),
      detalhes: det, nota: 'Só o planejamento muda; as corridas já registradas ficam como estão.', novosDias, pct };
  }
  // ---------------- RC 36.12: plano semanal de várias modalidades ----------------
  // Muda só os DIAS (mesma quantidade de treinos de musculação e de corrida) e as metas de caminhada e
  // ciclismo (minutos e dias preferidos). O app confere a recuperação e mostra avisos (não bloqueia):
  // corrida no dia seguinte (ou no mesmo dia) de treino de pernas, semana sem nenhum dia livre.
  const PERNA = /perna|inferior|quadr|posterior|gl[uú]teo|full|corpo inteiro|completo/i;
  function diasDe(lista){ if(!Array.isArray(lista)) return null; const ds = lista.map(diaDe); if(ds.some(x => !x) || new Set(ds).size !== ds.length) return false; return ds.sort((a, b) => a - b); }
  function semanaAtual(){
    const L = lift(), R = runMod(), M = state.metasCardio || {};
    const g = {}; for(let d = 1; d <= 7; d++) g[d] = [];
    if(L) L.plan.workouts.forEach(w => g[w.dayIdx] && g[w.dayIdx].push({ mod:'musculacao', rot:'Musculação ' + w.k + (nomeW(w) ? ' (' + nomeW(w) + ')' : ''), perna: PERNA.test(nomeW(w) + ' ' + (w.parts || []).join(' ')) }));
    if(R) R.plan.workouts.forEach(w => g[w.dayIdx] && g[w.dayIdx].push({ mod:'corrida', rot:'Corrida' + (w.duration ? ' ' + w.duration + ' min' : '') }));
    ['caminhada', 'ciclismo'].forEach(m => ((M[m] || {}).dias || []).forEach(d => g[d] && g[d].push({ mod:m, rot:(m === 'caminhada' ? 'Caminhada' : 'Ciclismo') + (M[m].min ? ' (meta ' + M[m].min + ' min/sem)' : '') })));
    return g;
  }
  function nomeW(w){ return String(w.nomeBase || w.name || '').replace(/^Treino\s+[A-Z]\s*[—-]\s*/, '').split(' — ')[0].trim(); }
  function linhaDia(g, d){ return g[d].length ? g[d].map(x => x.rot).join(' + ') : 'livre'; }
  function analisarSemana(p, quem){
    const L = lift(), R = runMod();
    const mud = {}, faltas = [];
    if(p.musculacao && p.musculacao.dias){
      if(!L) faltas.push('Você não tem plano de musculação.');
      else { const ds = diasDe(p.musculacao.dias); const n = L.plan.workouts.length;
        if(ds === false) faltas.push('Dias de musculação não reconhecidos.');
        else if(ds.length !== n) faltas.push('A sugestão tem ' + ds.length + (ds.length === 1 ? ' dia' : ' dias') + ' de musculação, mas o seu plano tem ' + n + (n === 1 ? ' treino.' : ' treinos.') + ' Para mudar a quantidade, ajuste em Treinos (ou peça uma ficha nova).');
        else mud.musculacao = ds; }
    }
    if(p.corrida && p.corrida.dias){
      if(!R) faltas.push('Você não tem plano de corrida; monte um em Treinos › Corrida.');
      else { const ds = diasDe(p.corrida.dias); const n = R.plan.workouts.length;
        if(ds === false) faltas.push('Dias de corrida não reconhecidos.');
        else if(ds.length !== n) faltas.push('A sugestão tem ' + ds.length + (ds.length === 1 ? ' dia' : ' dias') + ' de corrida, mas o seu plano tem ' + n + (n === 1 ? ' treino.' : ' treinos.') + ' Para mudar a quantidade, ajuste em Treinos › Corrida.');
        else mud.corrida = ds; }
    }
    ['caminhada', 'ciclismo'].forEach(m => {
      const x = p[m]; if(!x) return;
      const ds = x.dias ? diasDe(x.dias) : null;
      if(ds === false){ faltas.push('Dias de ' + m + ' não reconhecidos.'); return; }
      const min = x.minutos != null ? Math.round(+x.minutos) : null;
      if(min != null && !(min >= 10 && min <= 900)){ faltas.push('Minutos de ' + m + ' fora do razoável.'); return; }
      mud[m] = { dias: ds || ((state.metasCardio || {})[m] || {}).dias || [], min };
    });
    if(faltas.length && !Object.keys(mud).length) return { ok:false, porque: faltas.join(' ') };
    if(!Object.keys(mud).length) return { ok:false, porque:'A sugestão não muda nada na sua semana.' };
    // simula a semana nova
    const antes = semanaAtual();
    const novo = {}; for(let d = 1; d <= 7; d++) novo[d] = antes[d].filter(x => !(x.mod in mud));
    if(mud.musculacao){ const W = L.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx); W.forEach((w, i) => novo[mud.musculacao[i]].push({ mod:'musculacao', rot:'Musculação ' + w.k + (nomeW(w) ? ' (' + nomeW(w) + ')' : ''), perna: PERNA.test(nomeW(w) + ' ' + (w.parts || []).join(' ')) })); }
    else if(L) for(let d = 1; d <= 7; d++) antes[d].filter(x => x.mod === 'musculacao').forEach(x => { if(!novo[d].includes(x)) novo[d].push(x); });
    if(mud.corrida){ const W = R.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx); W.forEach((w, i) => novo[mud.corrida[i]].push({ mod:'corrida', rot:'Corrida' + (w.duration ? ' ' + w.duration + ' min' : '') })); }
    ['caminhada', 'ciclismo'].forEach(m => { if(mud[m]) mud[m].dias.forEach(d => novo[d].push({ mod:m, rot:(m === 'caminhada' ? 'Caminhada' : 'Ciclismo') + (mud[m].min ? ' (meta ' + mud[m].min + ' min/sem)' : '') })); });
    // checagens de recuperação feitas pelo app
    const avisos = [];
    for(let d = 1; d <= 7; d++){
      const ontem = novo[d === 1 ? 7 : d - 1];
      if(novo[d].some(x => x.mod === 'corrida') && (ontem.some(x => x.perna) || novo[d].some(x => x.perna))) avisos.push(NOME_DIA[d] + ': corrida no mesmo dia ou no dia seguinte a treino de pernas; faça essa corrida leve.');
    }
    if(Object.values(novo).every(l => l.some(x => x.mod === 'musculacao' || x.mod === 'corrida'))) avisos.push('Nenhum dia livre de musculação e corrida na semana; deixe ao menos um.');
    const det = []; for(let d = 1; d <= 7; d++){ const a = linhaDia(antes, d), b = linhaDia(novo, d); det.push({ t: NOME_DIA[d], v: a === b ? b : a + ' → ' + b }); }
    return { ok:true, titulo: quem === 'dupla' ? 'Organização da dupla (a sua parte)' : 'Organizar a semana',
      antes: 'Semana atual', depois: 'Semana nova (' + Object.keys(mud).map(m => ({ musculacao:'musculação', corrida:'corrida', caminhada:'caminhada', ciclismo:'ciclismo' })[m]).join(', ') + ')',
      detalhes: det, nota: [faltas.length ? 'Não entrou: ' + faltas.join(' ') : '', avisos.length ? 'Atenção: ' + avisos.join(' ') : '', 'Só o planejamento muda; nada do que já foi registrado.'].filter(Boolean).join(' '),
      mud, avisos };
  }
  // dupla: a MINHA parte vira um plano semanal (e a ficha, no modo "mesmo treino"); a parte do parceiro é só sugestão
  function analisarDupla(p){
    const a = analisarSemana(Object.assign({}, p.eu || {}), 'dupla');
    let f = null;
    if(p.modo === 'mesmo_treino' && p.ficha){ f = analisarFicha(p.ficha); if(!f.ok) return { ok:false, porque:'A ficha em comum não pode ser aplicada: ' + f.porque }; }
    if(!a.ok && !f) return a;
    const det = (f ? [{ t:'Ficha em comum', v: f.depois }].concat(f.detalhes) : []).concat(a.ok ? a.detalhes : []);
    const P = p.parceiro || {};
    const sug = ['musculacao', 'corrida', 'caminhada', 'ciclismo'].filter(m => P[m] && P[m].dias).map(m => m + ': ' + P[m].dias.join(', '));
    return { ok:true, titulo: p.modo === 'mesmo_treino' ? 'Treinar a mesma ficha em dupla' : 'Organizar os treinos da dupla',
      antes: 'Seu plano atual', depois: 'Sua parte' + (p.juntos && p.juntos.length ? ' · juntos: ' + p.juntos.join(', ') : ''), detalhes: det,
      nota: ['Muda só o SEU plano.', sug.length ? 'Sugestão para a sua dupla (ela decide no aparelho dela): ' + sug.join('; ') + '.' : '', a.ok && a.avisos.length ? 'Atenção: ' + a.avisos.join(' ') : '', p.modo === 'mesmo_treino' ? 'Cargas continuam individuais.' : ''].filter(Boolean).join(' '),
      mud: a.ok ? a.mud : {}, fichaAn: f };
  }
  function analisarMeta(p){
    const mod = MODS[norm(p.modalidade)];
    if(!mod) return { ok:false, porque:'Modalidade da meta não reconhecida (use caminhada, ciclismo ou corrida).' };
    const min = p.minutos != null && p.minutos !== '' ? Math.round(+p.minutos) : null, vz = p.vezes != null && p.vezes !== '' ? Math.round(+p.vezes) : null;
    if(min == null && vz == null) return { ok:false, porque:'A meta precisa de minutos ou vezes por semana.' };
    if(min != null && !(min >= 10 && min <= 900)) return { ok:false, porque:'Minutos por semana fora do razoável (10 a 900).' };
    if(vz != null && !(vz >= 1 && vz <= 7)) return { ok:false, porque:'Vezes por semana fora do razoável (1 a 7).' };
    const atual = (state.metasCardio || {})[mod];
    const txt = m => !m ? 'sem meta' : [m.min ? m.min + ' min' : '', m.vezes ? m.vezes + 'x' : ''].filter(Boolean).join(' · ') + ' por semana';
    return { ok:true, titulo:'Meta semanal de ' + mod, antes: (mod[0].toUpperCase() + mod.slice(1)) + ': ' + txt(atual), depois: (mod[0].toUpperCase() + mod.slice(1)) + ': ' + txt({ min, vezes: vz }),
      nota:'A meta aparece no resumo da semana do Meta Assistente. Dá para desfazer aqui.', mod, meta:{ min, vezes: vz } };
  }

  function redesenhaTreino(){ try{ if(state.ui && (state.ui.tab === 'sessions' || state.ui.tab === 'plan') && typeof renderSessions === 'function') renderSessions(); }catch(e){} }

  window.mt369Aplicar = function(p){
    const an = window.mt369Analisar(p);
    if(!an.ok) return { ok:false, porque: an.porque };
    const id = 'ia' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const alvo = ALVO[p.tipo] || 'lift';
    const fotoAntes = foto(alvo);
    if(alvo === 'run'){
      const r = runMod();
      if(an.novosDias){ const W = r.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx); W.forEach((w, i) => { w.dayIdx = an.novosDias[i]; w.dayName = NOME_DIA[an.novosDias[i]]; }); r.setup = r.setup || {}; r.setup.selectedDays = an.novosDias.slice(); }
      if(an.pct != null) r.plan.workouts.forEach(w => { const f = 1 + an.pct / 100; if(+w.duration) w.duration = Math.max(10, Math.round(w.duration * f)); if(+w.originalDuration) w.originalDuration = Math.max(10, Math.round(w.originalDuration * f)); if(+w.targetKm) w.targetKm = Math.round(w.targetKm * f * 10) / 10; });
      return fecha(id, p, an, alvo, fotoAntes);
    }
    if(alvo === 'metas'){
      state.metasCardio = Object.assign({}, state.metasCardio || {}); state.metasCardio[an.mod] = Object.assign({}, an.meta, { em: Date.now(), origem:'ia' });
      return fecha(id, p, an, alvo, fotoAntes);
    }
    if(alvo === 'semana'){
      const mud = an.mud || {};
      if(an.fichaAn && typeof mtFichaMonta === 'function'){ const P = lift().plan; if(!P.ficha) P.auto = { workouts: clone(P.workouts), em: Date.now() };
        P.workouts = mtFichaMonta(an.fichaAn.treinos); P.ficha = true; P.fichaEm = Date.now(); state.fichaSalva = clone(P.workouts); }
      if(mud.musculacao && !an.fichaAn){ const L = lift(); const W = L.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx); W.forEach((w, i) => { w.dayIdx = mud.musculacao[i]; w.dayName = NOME_DIA[mud.musculacao[i]]; }); L.setup = L.setup || {}; L.setup.selectedDays = mud.musculacao.slice(); }
      if(mud.corrida){ const R = runMod(); const W = R.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx); W.forEach((w, i) => { w.dayIdx = mud.corrida[i]; w.dayName = NOME_DIA[mud.corrida[i]]; }); R.setup = R.setup || {}; R.setup.selectedDays = mud.corrida.slice(); }
      ['caminhada', 'ciclismo'].forEach(m => { if(mud[m]){ state.metasCardio = Object.assign({}, state.metasCardio || {}); const atual = state.metasCardio[m] || {};
        state.metasCardio[m] = Object.assign({}, atual, { dias: mud[m].dias, min: mud[m].min != null ? mud[m].min : (atual.min || null), vezes: mud[m].dias.length || atual.vezes || null, em: Date.now(), origem:'ia' }); } });
      return fecha(id, p, an, alvo, fotoAntes);
    }
    const m = lift();
    const P = m.plan;
    if(p.tipo === 'trocar_exercicio'){
      an.alvos.forEach(x => {
        const cur = x.ex, nx = an.novo;
        const isoNovo = !!nx.iso, isoVelho = cur.unit === 'tempo';
        const reps = isoNovo && !isoVelho ? '20-30s' : (!isoNovo && isoVelho ? '10-12' : cur.reps);
        const novo = { id: an.novoId, name: nx.name, sub: nx.sub, sets: cur.sets, reps, rest: cur.rest, part: cur.part, equip: nx.equip, unit: isoNovo ? 'tempo' : 'reps', pinned: true };
        const pin = (x.w.pins || []).find(q => q.id === cur.id);
        const origId = pin ? pin.origId : ((cur.troca && cur.troca.orig && cur.troca.orig.id) || cur.id);
        x.w.exercises[x.idx] = novo;
        x.w.pins = (x.w.pins || []).filter(q => q.id !== cur.id).concat([{ part: cur.part, id: an.novoId, origId }]);
      });
    } else if(p.tipo === 'ajustar_series'){
      an.alvos.forEach(x => { x.ex.sets = an.series; x.ex.reps = an.reps; });
    } else if(p.tipo === 'ajustar_descanso'){
      an.alvos.forEach(x => { x.ex.rest = an.descanso; });
    } else if(p.tipo === 'ficha'){
      if(typeof mtFichaMonta !== 'function') return { ok:false, porque:'Não foi possível montar a ficha nesta versão.' };
      if(!P.ficha) P.auto = { workouts: clone(P.workouts), em: Date.now() };
      P.workouts = mtFichaMonta(an.treinos); P.ficha = true; P.fichaEm = Date.now();
      state.fichaSalva = clone(P.workouts);
      try{ const sel = state.ui.selectedSession; if(sel != null && !P.workouts.some(w => String(w.k) === String(sel))) delete state.ui.selectedSession; }catch(e){}
    }
    return fecha(id, p, an, alvo, fotoAntes);
  };
  const ALVO = { ajustar_corrida:'run', meta_semanal:'metas', plano_semanal:'semana', plano_dupla:'semana' };
  // cópia do que a mudança pode tocar (nunca o histórico de registros)
  function foto(alvo){
    if(alvo === 'run'){ const r = state.modules.run; return { plan: clone(r.plan), setup: clone(r.setup || {}) }; }
    if(alvo === 'metas') return { metas: state.metasCardio ? clone(state.metasCardio) : null };
    if(alvo === 'semana'){ const L = lift(), R = state.modules.run; return { lift: L ? { plan: clone(L.plan), dias: clone((L.setup || {}).selectedDays || null) } : null,
      run: R && R.plan ? { plan: clone(R.plan), setup: clone(R.setup || {}) } : null, metas: state.metasCardio ? clone(state.metasCardio) : null, fichaSalva: state.fichaSalva ? clone(state.fichaSalva) : null }; }
    return { plan: clone(lift().plan), fichaSalva: state.fichaSalva ? clone(state.fichaSalva) : null };
  }
  function assinatura(alvo){
    if(alvo === 'run'){ const r = state.modules.run || {}; return assinaturaPlano({ p: r.plan, s: r.setup }); }
    if(alvo === 'metas') return assinaturaPlano(state.metasCardio || null);
    if(alvo === 'semana'){ const L = lift(), R = state.modules.run || {}; return assinaturaPlano({ l: L && L.plan, ld: L && (L.setup || {}).selectedDays, r: R.plan, rs: R.setup, m: state.metasCardio || null }); }
    return assinaturaPlano((lift() || {}).plan);
  }
  function fecha(id, p, an, alvo, fotoAntes){
    state.iaAplicadas = (Array.isArray(state.iaAplicadas) ? state.iaAplicadas : []).concat([{ id, em: Date.now(), tipo: p.tipo, alvo, para: an.depois, antes: fotoAntes, depois: assinatura(alvo) }]).slice(-3);
    state.iaHistorico = (Array.isArray(state.iaHistorico) ? state.iaHistorico : []).concat([{ id, em: Date.now(), tipo: p.tipo, resumo: an.depois,
      exercicio: p.tipo === 'trocar_exercicio' ? (an.novo && an.novo.name) : (p.exercicio || undefined), motivo: p.motivo ? String(p.motivo).slice(0, 120) : undefined }]).slice(-20);
    try{ saveData(); }catch(e){}
    redesenhaTreino();
    return { ok:true, id, resumo: an.depois };
  }

  window.mt369Desfazer = function(id){
    const lista = Array.isArray(state.iaAplicadas) ? state.iaAplicadas : [];
    const reg = lista.find(r => r.id === id);
    if(!reg || !reg.antes) return { ok:false, porque:'Esta mudança não pode mais ser desfeita aqui (o app guarda só as 3 últimas).' };
    const alvo = reg.alvo || 'lift';
    // registros da RC 36.10 guardavam só o plano de musculação
    const antes = reg.antes && reg.antes.workouts ? { plan: reg.antes, fichaSalva: reg.fichaSalvaAntes || null } : reg.antes;
    if(alvo === 'lift' && !lift()) return { ok:false, porque:'O plano de musculação não existe mais.' };
    if(alvo === 'run' && !(state.modules && state.modules.run)) return { ok:false, porque:'O plano de corrida não existe mais.' };
    if(assinatura(alvo) !== reg.depois) return { ok:false, porque:'O planejamento mudou depois desta sugestão (troca manual, plano refeito ou outra mudança). Ajuste direto em Treinos.' };
    if(alvo === 'run'){ state.modules.run.plan = clone(antes.plan); state.modules.run.setup = clone(antes.setup); }
    else if(alvo === 'metas'){ if(antes.metas) state.metasCardio = clone(antes.metas); else delete state.metasCardio; }
    else if(alvo === 'semana'){
      if(antes.lift && lift()){ lift().plan = clone(antes.lift.plan); lift().setup = lift().setup || {}; if(antes.lift.dias) lift().setup.selectedDays = clone(antes.lift.dias); else delete lift().setup.selectedDays; }
      if(antes.run && state.modules.run){ state.modules.run.plan = clone(antes.run.plan); state.modules.run.setup = clone(antes.run.setup); }
      if(antes.metas) state.metasCardio = clone(antes.metas); else delete state.metasCardio;
      if(antes.fichaSalva) state.fichaSalva = antes.fichaSalva; else if(reg.tipo === 'plano_dupla') delete state.fichaSalva;
    }
    else {
      lift().plan = clone(antes.plan);
      if(reg.tipo === 'ficha'){ if(antes.fichaSalva) state.fichaSalva = antes.fichaSalva; else delete state.fichaSalva; }
      try{ const sel = state.ui.selectedSession; if(sel != null && !lift().plan.workouts.some(w => String(w.k) === String(sel))) delete state.ui.selectedSession; }catch(e){}
    }
    state.iaAplicadas = lista.filter(r => r.id !== id);
    (state.iaHistorico || []).forEach(h => { if(h.id === id) h.desfeitaEm = Date.now(); });
    try{ saveData(); }catch(e){}
    redesenhaTreino();
    return { ok:true };
  };
  window.mt369Aplicada = id => (Array.isArray(state.iaAplicadas) ? state.iaAplicadas : []).some(r => r.id === id);
})();
