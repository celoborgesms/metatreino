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
//  • ajustar_corrida: muda os DIAS da semana do plano de corrida e/ou o VOLUME (−40% a +10% no tempo).
//    Outra quantidade de dias, ou sem plano: vira plano_semanal (RC 36.14), no gerador do próprio app.
//  • meta_semanal: meta de minutos e/ou vezes por semana para caminhada, ciclismo ou corrida
//    (caminhada e ciclismo não têm plano no app; a meta aparece no resumo da semana).
//  Nunca altera registros já feitos (históricos), só planejamento.
//  RC 36.14:
//  • plano_semanal cria ou refaz planos completos: musculação de 2 a 6 dias e corrida (nos geradores do app),
//    caminhada e ciclismo com sessões por dia (state.planosCardio). Ver 9999999-rc3614-a-planejador.js.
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

  // RC 36.14: exercício que pede aparelho que o aluno não tem → um equivalente que ele consegue fazer
  function comEquip(c, setup, usados){
    const pool = g => { try{ return _treinoPoolDoGrupo(g, setup).filter(x => typeof mt352PermitidoSetup !== 'function' || mt352PermitidoSetup(x, setup)); }catch(e){ return null; } };
    const P = pool(c.grupo); if(!P) return c;
    if(P.some(x => x.name === c.item.name)) return c;
    const papel = x => { try{ return exPapel(x, c.grupo).id; }catch(e){ return ''; } };
    const livres = P.filter(x => !usados.has(x.name)), alvo = papel(c.item);
    const it = livres.find(x => papel(x) === alvo) || livres[0];
    return it ? { item: it, grupo: c.grupo, de: c.item.name } : null;
  }
  // base: módulo a usar no lugar do atual (prévia de quem ainda não tem plano)
  function analisarFicha(p, base){
    const m = base || lift(); if(!m) return { ok:false, porque:'Você ainda não tem um plano de musculação.' };
    const setup = m.setup || {}, trocas = [], semEquip = [];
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
      const ex = [], jaTem = new Set((d.exercicios || []).map(x => { const c = doCatalogo(x.nome); return c ? c.item.name : ''; }));
      d.exercicios.slice(0, 12).forEach(x => {
        const c0 = doCatalogo(x.nome);
        if(!c0){ faltando.push(x.nome); return; }
        const c = comEquip(c0, setup, jaTem);
        if(!c){ semEquip.push(c0.item.name); return; }
        if(c.de){ trocas.push(c.de + ' → ' + c.item.name); jaTem.add(c.item.name); }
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
    if(treinos.some(t => !t.ex.length)) return { ok:false, porque: semEquip.length ? 'A ficha sugerida depende de aparelhos que você não tem (' + semEquip.slice(0, 4).join(', ') + ').' : 'A ficha sugerida tem um dia sem exercícios.' };
    const P = m.plan;
    return { ok:true, titulo:'Nova ficha',
      antes: (P.ficha ? 'Minha ficha atual' : 'Plano automático') + ': ' + P.workouts.length + ' treinos (' + P.workouts.map(w => w.k).join(', ') + ')',
      depois: 'Minha ficha "' + (p.nome || 'sugerida pela IA') + '": ' + treinos.length + ' treinos',
      detalhes: treinos.slice().sort((a, b) => a.dia - b.dia).map(t => ({ t: NOME_DIA[t.dia] + ' · ' + t.nome, v: t.ex.map(e => e.name + ' ' + e.sets + 'x' + e.reps).join(', ') })),
      nota: (trocas.length ? 'Trocado pelo equipamento que você tem: ' + trocas.join('; ') + '. ' : '') + (semEquip.length ? 'Ficou de fora por falta de aparelho: ' + semEquip.join(', ') + '. ' : '') + 'O plano atual fica guardado: dá para desfazer aqui ou voltar ao plano automático em Treinos › Meu plano.',
      treinos, trocas };
  }

  // devolve { ok, titulo, antes, depois, detalhes?, nota? } ou { ok:false, porque }
  window.mt369Analisar = function(p){
    if(!p || !p.tipo) return { ok:false, porque:'Sugestão sem formato reconhecido.' };
    if(p.tipo === 'descanso') return { ok:false, info:true, porque:'Descanso é decisão sua: o app não muda o calendário por sugestão da IA. Se quiser, pule o treino do dia normalmente.' };
    if(p.tipo === 'ajustar_corrida'){
      const R = runMod(), n = Array.isArray(p.dias) && p.dias.length ? p.dias.length : +p.dias_por_semana || 0;
      if(!R || (n && n !== R.plan.workouts.length)) return analisarSemana({ corrida:{ dias: p.dias && p.dias.length ? p.dias : null, vezes: n || null } });
      return analisarCorrida(p);
    }
    if(p.tipo === 'meta_semanal') return analisarMeta(p);
    if(p.tipo === 'plano_semanal') return analisarSemana(p);
    if(p.tipo === 'ficha' && !lift()) return analisarSemana({ musculacao:{ treinos: p.dias, nome: p.nome } });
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
    return { ok:false, porque:'Este tipo de sugestão não pode ser aplicado automaticamente.' };
  };
  function runMod(){ try{ const m = state.modules && state.modules.run; return m && m.plan && Array.isArray(m.plan.workouts) && m.plan.workouts.length ? m : null; }catch(e){ return null; } }
  function analisarCorrida(p){
    const m = runMod(); if(!m) return { ok:false, porque:'Você não tem plano de corrida ativo. Monte um em Treinos › Corrida.' };
    const W = m.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx);
    const n = W.length;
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
  // ---------------- RC 36.12/36.14: plano semanal de todas as modalidades ----------------
  // O app monta a prévia inteira (treinos e exercícios de verdade, no gerador dele) sem gravar nada, confere e
  // mostra. A prévia fica guardada: o que o aluno confirma é exatamente o que ele viu.
  const PERNA = /perna|inferior|quadr|posterior|gl[uú]teo|full|corpo inteiro|completo/i;
  const temPerna = w => PERNA.test(nomeW(w) + ' ' + (w.parts || []).join(' '));
  const MODN = { musculacao:'musculação', corrida:'corrida', caminhada:'caminhada', ciclismo:'ciclismo' };
  const itL = w => ({ mod:'musculacao', rot:'Musculação ' + w.k + (nomeW(w) ? ' (' + nomeW(w) + ')' : ''), perna: temPerna(w) });
  const itR = w => ({ mod:'corrida', rot: String(w.name || 'Corrida').replace(/\s*—.*$/, '') + (w.duration ? ' · ' + w.duration + ' min' : ''), forte: !!(w.motor && /longao|interval|tiro|limiar|tempo|ritmo|subida|fartlek/.test(w.motor.tipo || '')), corr:true });
  const itC = (m, x) => ({ mod:m, rot:(m === 'caminhada' ? 'Caminhada ' : 'Ciclismo ') + MTPlan.txtSessao(x), forteC: x.int === 'forte' });
  function gradeDe(L, R, C){
    const g = {}; for(let d = 1; d <= 7; d++) g[d] = [];
    const poe = (d, x) => { if(g[d]) g[d].push(x); };
    ((L && L.plan && L.plan.workouts) || []).forEach(w => poe(w.dayIdx, itL(w)));
    ((R && R.plan && R.plan.workouts) || []).forEach(w => poe(w.dayIdx, itR(w)));
    ['caminhada', 'ciclismo'].forEach(m => ((C[m] || {}).sessoes || []).forEach(x => poe(x.dia, itC(m, x))));
    return g;
  }
  function nomeW(w){ return String(w.nomeBase || w.name || '').replace(/^Treino\s+[A-Z]\s*[—-]\s*/, '').split(' — ')[0].trim(); }
  function linhaDia(g, d){ return g[d].length ? g[d].map(x => x.rot).join(' + ') : 'livre'; }
  function remapeia(M, ds){ const n = clone({ setup: M.setup || {}, plan: M.plan }); n.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx).forEach((w, i) => { w.dayIdx = ds[i]; w.dayName = NOME_DIA[ds[i]]; }); n.setup.selectedDays = ds.slice(); return n; }
  let previa = { k:'', an:null };
  function analisarSemana(p, quem){
    const k = JSON.stringify([p, quem || '', assinatura('semana'), (state.equipCardio || {}).bike, MTPlan.temBike(), ((state.modules.lift || {}).setup || {}).equip || '', new Date().toDateString()]);
    if(previa.k === k) return previa.an;
    let an; try{ an = montarSemana(p, quem); }catch(e){ console.log('planejador:', e); an = { ok:false, porque:'Não consegui montar este plano agora. Peça de novo ou monte em Treinos.' }; }
    previa = { k, an }; return an;
  }
  function montarSemana(p, quem){
    const L = lift(), R = runMod(), C = state.planosCardio || {};
    const mud = {}, faltas = [], avisos = [], notas = [], secoes = [];
    let nota = null; try{ const r = window.mt36Recuperacao && window.mt36Recuperacao(); if(r && r.temDados && r.confianca !== 'baixa') nota = r.nota; }catch(e){}
    const diasOuQtd = (v, padrao) => { const d = MTPlan.dias(v.dias); return d === null && +v.vezes >= 1 ? padrao(Math.round(+v.vezes)) : d; };
    // ---- musculação ----
    let lNovo = null;
    if(p.musculacao){
      const v = p.musculacao, W0 = L ? L.plan.workouts : [];
      const tr = Array.isArray(v.treinos) && v.treinos.some(t => t && Array.isArray(t.exercicios) && t.exercicios.length) ? v.treinos : null;
      let ds = tr ? MTPlan.dias(tr.map(t => t.dia)) : diasOuQtd(v, n => n > 6 || n < 2 ? Array.from({ length:n }, (_, i) => i + 1).slice(0, 7) : MT32T.diasPadrao(n));
      if(tr && !ds) ds = MT32T.diasPadrao(Math.max(2, Math.min(6, tr.length))).slice(0, tr.length);
      if(ds === null && L) ds = W0.map(w => w.dayIdx).sort((a, b) => a - b);
      if(ds === false) faltas.push('Dias de musculação não reconhecidos.');
      else if(!ds) faltas.push('Faltaram os dias de musculação.');
      else {
        const f = MTPlan.freqForca();
        const S = MTPlan.setupForca(v, ds), cq = MTPlan.conferirDiasForca({ n: ds.length, atual: W0.length, nivel: S.setup.level, freq: f.freq, temHist: f.temHist, nota });
        if(cq.erro) faltas.push(cq.erro);
        else {
          avisos.push(...cq.avisos);
          const cur = L ? L.setup || {} : {};
          const pref = !L || ['goal', 'equip', 'tempo', 'split4', 'split5'].some(x => S.setup[x] !== cur[x] && !(x === 'tempo' && !cur[x] && S.setup[x] === 60)) || (Array.isArray(v.prioridades) && JSON.stringify(S.setup.prioridades || []) !== JSON.stringify(cur.prioridades || []));
          if(!tr && L && ds.length === W0.length && !pref) lNovo = remapeia(L, ds);
          else {
            lNovo = { setup: S.setup, plan: MTPlan.gerarForca(S.setup), novo:true };
            if(tr){
              const fa = analisarFicha({ nome: v.nome, dias: tr }, lNovo);
              if(!fa.ok){ faltas.push(fa.porque + ' Usei os treinos do gerador do MetaTreino nesses dias.'); }
              else { lNovo.plan.auto = { workouts: clone(lNovo.plan.workouts), em: Date.now() }; fa.treinos.forEach((t, i) => { if(ds.length === fa.treinos.length && !fa.treinos.some((o, j) => j !== i && o.dia === t.dia)) return; t.dia = ds[i]; });
                lNovo.plan.workouts = mtFichaMonta(fa.treinos); lNovo.plan.ficha = true; lNovo.plan.fichaEm = Date.now(); lNovo.fichaSalva = true; if(fa.trocas.length) notas.push('Trocado pelo equipamento que você tem: ' + fa.trocas.join('; ') + '.'); }
            }
            notas.push('Musculação montada para ' + (MTPlan.NOME_EQ[S.eq.equip] || S.eq.equip) + (S.eq.fonte === 'padrao' ? ' (você ainda não informou equipamentos; se treina em academia ou tem halteres, diga e eu refaço).' : '.'));
          }
          mud.musculacao = ds;
          if(lNovo.novo) secoes.push({ tit:'Treinos de musculação', itens: lNovo.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx).map(w => ({ t: NOME_DIA[w.dayIdx] + ' · Treino ' + w.k + (nomeW(w) ? ' (' + nomeW(w) + ')' : ''), v: (w.exercises || []).map(e => e.name + ' ' + e.sets + '×' + e.reps + (e.rest ? ' (' + e.rest + ')' : '')).join(', ') })) });
        }
      }
    }
    // ---- corrida ----
    let rNovo = null;
    if(p.corrida){
      const v = p.corrida, W0 = R ? R.plan.workouts : [];
      const occ = (lNovo || L || { plan:{ workouts:[] } }).plan.workouts.map(w => w.dayIdx);
      let ds = diasOuQtd(v, n => MTPlan.espalhar(n, occ));
      if(ds === null) ds = R ? W0.map(w => w.dayIdx).sort((a, b) => a - b) : MTPlan.espalhar(3, occ);
      if(ds === false) faltas.push('Dias de corrida não reconhecidos.');
      else if(ds.length < 2 || ds.length > 6) faltas.push('O gerador de corrida monta de 2 a 6 dias por semana. ' + (ds.length < 2 ? 'Com 1 dia, a alternativa são 2 dias curtos.' : 'Correr os 7 dias não deixa dia para recuperar o impacto.'));
      else {
        const S = MTPlan.setupCorrida(v, ds), cur = R ? R.setup || {} : {};
        const pref = !R || S.setup.goal !== cur.goal || S.setup.terrain !== (cur.terrain || 'asfalto') || ((S.setup.aval || {}).tempo !== (cur.aval || {}).tempo);
        if(R && ds.length === W0.length && !pref) rNovo = remapeia(R, ds);
        else { rNovo = { setup: S.setup, novo:true }; rNovo.plan = MTPlan.gerarCorrida(rNovo.setup, lNovo ? Object.assign({}, state.modules.lift || {}, { plan: lNovo.plan, setup: lNovo.setup }) : null); notas.push(...S.notas); }
        const nv = rNovo.plan.motor ? rNovo.plan.motor.nivel : rNovo.setup.level === 'iniciante' ? 0 : 2;
        if(nv <= 1 && ds.length >= 5) avisos.push(ds.length + ' dias de corrida é muito para quem está começando. A alternativa são 3 dias, com caminhada nos outros.');
        mud.corrida = ds;
        if(rNovo.novo) secoes.push({ tit:'Treinos de corrida desta semana', itens: rNovo.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx).map(w => ({ t: NOME_DIA[w.dayIdx] + ' · ' + String(w.name || 'Corrida').replace(/\s*—\s*treino \d+$/, ''), v: [w.duration ? w.duration + ' min' : '', w.distance || '', w.motor && w.motor.int ? 'intensidade ' + w.motor.int : ''].filter(Boolean).join(' · ') })) });
        if(rNovo.novo) notas.push('A corrida progride aos poucos: o app reavalia a cada semana pelos seus registros.');
      }
    }
    // ---- caminhada e ciclismo ----
    const cNovo = Object.assign({}, C); let pedirBike = false;
    ['caminhada', 'ciclismo'].forEach(m => {
      const v = p[m]; if(!v) return;
      if(v.remover){ if(C[m]){ delete cNovo[m]; mud[m] = { remover:true, dias:[] }; } return; }
      if(m === 'ciclismo' && MTPlan.temBike() !== 'sim'){ pedirBike = true; faltas.push(MTPlan.temBike() === 'nao' ? 'Ciclismo ficou de fora: você disse que não tem bicicleta.' : 'Ciclismo ficou de fora: você ainda não informou que tem bicicleta.'); return; }
      const r = MTPlan.sessoes(m, v, MTPlan.histCardio(m), C[m]);
      if(r.erro){ faltas.push(r.erro); return; }
      const lo = String(v.local || '').slice(0, 40);
      cNovo[m] = { sessoes: r.sessoes, local: lo || (C[m] || {}).local || (m === 'caminhada' ? 'Ao ar livre' : ''), origem:'ia' };
      mud[m] = { dias: r.sessoes.map(x => x.dia), min: r.total, plano: cNovo[m] };
      avisos.push(...r.avisos); notas.push(...r.notas);
    });
    if(!Object.keys(mud).length) return { ok:false, porque: faltas.join(' ') || 'A sugestão não muda nada na sua semana.', pedirBike };
    // ---- a semana inteira, antes e depois, e as conferências de recuperação ----
    const antes = gradeDe(L, R, C), novo = gradeDe(lNovo || L, rNovo || R, cNovo), sem = [];
    for(let d = 1; d <= 7; d++){
      const ontem = novo[d === 1 ? 7 : d - 1], c = novo[d].find(x => x.corr);
      if(c && (ontem.some(x => x.perna) || novo[d].some(x => x.perna))) avisos.push(NOME_DIA[d] + ': corrida no mesmo dia ou no dia seguinte a treino de pernas; faça essa corrida leve.');
      const a = linhaDia(antes, d), b = linhaDia(novo, d); sem.push({ d, t: NOME_DIA[d], antes: a, depois: b });
    }
    if(Object.values(novo).every(l => l.some(x => x.mod === 'musculacao' || x.mod === 'corrida'))) avisos.push('Nenhum dia livre de musculação e corrida na semana. A alternativa é deixar um dia só com caminhada leve ou descanso.');
    const nm = m => mud[m] && !mud[m].remover;
    const LF = (lNovo || L), RF = (rNovo || R), totais = [LF ? LF.plan.workouts.length + ' de musculação' : '', RF ? RF.plan.workouts.length + ' de corrida' : ''].concat(['caminhada', 'ciclismo'].map(m => cNovo[m] ? cNovo[m].sessoes.length + ' de ' + m + ' (' + cNovo[m].sessoes.reduce((s, x) => s + x.min, 0) + ' min)' : '')).filter(Boolean).join(' · ');
    return { ok:true, alvo:'semana', titulo: quem === 'dupla' ? 'Organização da dupla (a sua parte)' : 'Organizar a semana',
      antes: 'Semana atual', depois: 'Semana nova (' + Object.keys(mud).map(m => MODN[m]).join(', ') + ')', totais,
      detalhes: sem.map(x => ({ t: x.t, v: x.antes === x.depois ? x.depois : x.antes + ' → ' + x.depois })), semana: sem, secoes,
      nota: [faltas.length ? 'Não entrou: ' + faltas.join(' ') : '', ...notas, 'Só o planejamento muda; nada do que já foi registrado.'].filter(Boolean).join(' '),
      resumo: 'Semana com ' + totais, mud, avisos: [...new Set(avisos)], pedirBike, novo:{ lift: lNovo, run: rNovo, cardio: cNovo } };
  }
  // dupla: a MINHA parte vira um plano semanal (e a ficha, no modo "mesmo treino"); a parte do parceiro é só sugestão
  function analisarDupla(p){
    const a = analisarSemana(Object.assign({}, p.eu || {}, p.modo === 'mesmo_treino' && p.ficha ? { musculacao: undefined } : {}), 'dupla');
    let f = null;
    if(p.modo === 'mesmo_treino' && p.ficha){ f = analisarFicha(p.ficha); if(!f.ok) return { ok:false, porque:'A ficha em comum não pode ser aplicada: ' + f.porque }; }
    if(!a.ok && !f) return a;
    const det = (f ? [{ t:'Ficha em comum', v: f.depois }].concat(f.detalhes) : []).concat(a.ok ? a.detalhes : []);
    const P = p.parceiro || {};
    const sug = ['musculacao', 'corrida', 'caminhada', 'ciclismo'].filter(m => P[m] && P[m].dias).map(m => m + ': ' + P[m].dias.join(', '));
    return { ok:true, titulo: p.modo === 'mesmo_treino' ? 'Treinar a mesma ficha em dupla' : 'Organizar os treinos da dupla',
      antes: 'Seu plano atual', depois: 'Sua parte' + (p.juntos && p.juntos.length ? ' · juntos: ' + p.juntos.join(', ') : ''), detalhes: det,
      nota: ['Muda só o SEU plano.', sug.length ? 'Sugestão para a sua dupla (ela decide no aparelho dela): ' + sug.join('; ') + '.' : '', a.ok && a.avisos.length ? 'Atenção: ' + a.avisos.join(' ') : '', p.modo === 'mesmo_treino' ? 'Cargas continuam individuais.' : ''].filter(Boolean).join(' '),
      mud: a.ok ? a.mud : {}, novo: a.ok ? a.novo : null, secoes: a.ok ? a.secoes : [], fichaAn: f };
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
    if(mod === 'ciclismo' && MTPlan.temBike() !== 'sim') return { ok:false, porque:'Você ainda não informou que tem bicicleta.', pedirBike:true };
    return { ok:true, titulo:'Meta semanal de ' + mod, antes: (mod[0].toUpperCase() + mod.slice(1)) + ': ' + txt(atual), depois: (mod[0].toUpperCase() + mod.slice(1)) + ': ' + txt({ min, vezes: vz }),
      nota:'É só uma meta de tempo, sem dias marcados. Para ter os dias na Semana do Início, peça um plano de ' + mod + '.', mod, meta:{ min, vezes: vz } };
  }

  function redesenhaTreino(){ try{ if(state.ui && (state.ui.tab === 'sessions' || state.ui.tab === 'plan') && typeof renderSessions === 'function' && (state.modules[state.active] || {}).plan) renderSessions(); }catch(e){} try{ MTPlan.redesenhar(); }catch(e){} }

  window.mt369Aplicar = function(p){
    const an = window.mt369Analisar(p);
    if(!an.ok) return { ok:false, porque: an.porque };
    const id = 'ia' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const alvo = an.alvo || ALVO[p.tipo] || 'lift';
    const fotoAntes = foto(alvo);
    if(alvo === 'run'){
      const r = runMod();
      if(an.novosDias){ const W = r.plan.workouts.slice().sort((a, b) => a.dayIdx - b.dayIdx); W.forEach((w, i) => { w.dayIdx = an.novosDias[i]; w.dayName = NOME_DIA[an.novosDias[i]]; }); r.setup = r.setup || {}; r.setup.selectedDays = an.novosDias.slice(); }
      if(an.pct != null) r.plan.workouts.forEach(w => { const f = 1 + an.pct / 100; if(+w.duration) w.duration = Math.max(10, Math.round(w.duration * f)); if(+w.originalDuration) w.originalDuration = Math.max(10, Math.round(w.originalDuration * f)); if(+w.targetKm) w.targetKm = Math.round(w.targetKm * f * 10) / 10; });
      return fecha(id, p, an, alvo, fotoAntes);
    }
    if(alvo === 'metas'){
      state.metasCardio = Object.assign({}, state.metasCardio || {}); state.metasCardio[an.mod] = Object.assign({}, (state.planosCardio || {})[an.mod] ? state.metasCardio[an.mod] : {}, an.meta, { em: Date.now(), origem:'ia' });
      return fecha(id, p, an, alvo, fotoAntes);
    }
    if(alvo === 'semana'){
      const N = an.novo || {};
      if(an.fichaAn && typeof mtFichaMonta === 'function'){
        let L = lift(); if(!L){ const S = MTPlan.setupForca({}, an.fichaAn.treinos.map(t => t.dia).sort((a, b) => a - b)); poeModulo('lift', { setup: S.setup, plan: MTPlan.gerarForca(S.setup), novo:true }); L = lift(); }
        const P = L.plan; if(!P.ficha) P.auto = { workouts: clone(P.workouts), em: Date.now() };
        P.workouts = mtFichaMonta(an.fichaAn.treinos); P.ficha = true; P.fichaEm = Date.now(); state.fichaSalva = clone(P.workouts); }
      else if(N.lift){ poeModulo('lift', N.lift); if(N.lift.fichaSalva) state.fichaSalva = clone(N.lift.plan.workouts); }
      if(N.run) poeModulo('run', N.run);
      ['caminhada', 'ciclismo'].forEach(m => { const x = (an.mud || {})[m]; if(x) MTPlan.gravaCardio(m, x.remover ? null : x.plano); });
      if(!state.modules[state.active] || !state.modules[state.active].plan) ['lift', 'run'].some(m => state.modules[m] && state.modules[m].plan && (state.active = m));
      limpaSessao();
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
  // grava o plano da prévia no módulo, sem tocar no histórico
  function poeModulo(mk, n){
    const cur = state.modules[mk] || {}, h = Array.isArray(cur.history) ? cur.history : [];
    const M = Object.assign({}, cur, { setup: clone(n.setup), plan: clone(n.plan), history: h });
    if(n.novo){ const d = new Date(); d.setHours(0, 0, 0, 0); M.startAt = d.getTime(); M.week = 1; if(!M.createdAt) M.createdAt = Date.now(); delete M.antesAdapt; delete M.planoEncerrado;
      if(mk === 'lift') try{ state.lastVarWeek = semanaLocalId(); }catch(e){} }
    M.plan.iaId = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    state.modules[mk] = M;
  }
  function limpaSessao(){ try{ const sel = state.ui.selectedSession, P = (state.modules[state.active] || {}).plan; if(sel != null && !(P && P.workouts.some(w => String(w.k) === String(sel)))) delete state.ui.selectedSession; }catch(e){} }
  const semHist = M => { if(!M) return null; const o = Object.assign({}, M); delete o.history; return clone(o); };
  const ALVO = { ajustar_corrida:'run', meta_semanal:'metas', plano_semanal:'semana', plano_dupla:'semana' };
  // cópia do que a mudança pode tocar (nunca o histórico de registros)
  function foto(alvo){
    if(alvo === 'run'){ const r = state.modules.run; return { plan: clone(r.plan), setup: clone(r.setup || {}) }; }
    if(alvo === 'metas') return { metas: state.metasCardio ? clone(state.metasCardio) : null };
    if(alvo === 'semana') return { v:2, lift: semHist(state.modules.lift), run: semHist(state.modules.run), metas: clone(state.metasCardio || null), cardio: clone(state.planosCardio || null), fichaSalva: clone(state.fichaSalva || null), active: state.active, lastVarWeek: state.lastVarWeek === undefined ? null : state.lastVarWeek };
    return { plan: clone(lift().plan), fichaSalva: state.fichaSalva ? clone(state.fichaSalva) : null };
  }
  function assinatura(alvo){
    if(alvo === 'run'){ const r = state.modules.run || {}; return assinaturaPlano({ p: r.plan, s: r.setup }); }
    if(alvo === 'metas') return assinaturaPlano(state.metasCardio || null);
    // semana: dias, tipo e origem de cada plano. A virada de semana (acessórios novos, treinos de corrida da semana) não
    // impede o Desfazer; trocar o plano ou os dias por outro caminho, sim.
    if(alvo === 'semana'){ const q = M => M && M.plan ? [M.plan.iaId || '', !!M.plan.ficha, (M.setup || {}).goal, (M.setup || {}).days, ((M.setup || {}).selectedDays || []).join(), M.startAt || 0, M.plan.ficha || !M.plan.motor ? (M.plan.workouts || []).map(w => w.dayIdx).sort().join() : ''] : null;
      return assinaturaPlano({ l: q(state.modules.lift), r: q(state.modules.run), m: state.metasCardio || null, c: state.planosCardio || null }); }
    return assinaturaPlano((lift() || {}).plan);
  }
  function fecha(id, p, an, alvo, fotoAntes){
    state.iaAplicadas = (Array.isArray(state.iaAplicadas) ? state.iaAplicadas : []).concat([{ id, em: Date.now(), tipo: p.tipo, alvo, para: an.resumo || an.depois, antes: fotoAntes, depois: assinatura(alvo) }]).slice(-3);
    state.iaHistorico = (Array.isArray(state.iaHistorico) ? state.iaHistorico : []).concat([{ id, em: Date.now(), tipo: p.tipo, resumo: an.resumo || an.depois,
      exercicio: p.tipo === 'trocar_exercicio' ? (an.novo && an.novo.name) : (p.exercicio || undefined), motivo: p.motivo ? String(p.motivo).slice(0, 120) : undefined }]).slice(-20);
    try{ saveData(); }catch(e){}
    redesenhaTreino();
    return { ok:true, id, resumo: an.resumo || an.depois };
  }

  window.mt369Desfazer = function(id){
    const lista = Array.isArray(state.iaAplicadas) ? state.iaAplicadas : [];
    const reg = lista.find(r => r.id === id);
    if(!reg || !reg.antes) return { ok:false, porque:'Esta mudança não pode mais ser desfeita aqui (o app guarda só as 3 últimas).' };
    const alvo = reg.alvo || 'lift';
    // registros da RC 36.10 guardavam só o plano de musculação
    const antes = reg.antes && reg.antes.workouts ? { plan: reg.antes, fichaSalva: reg.fichaSalvaAntes || null } : reg.antes;
    if(alvo === 'semana' && reg.antes.v === 2){
      if(assinatura(alvo) !== reg.depois) return { ok:false, porque:'O planejamento mudou depois desta sugestão (plano refeito, dias trocados ou outra mudança). Ajuste direto em Treinos.' };
      ['lift', 'run'].forEach(mk => {
        const h = (state.modules[mk] || {}).history || [], a = reg.antes[mk];
        const dupla = ((state.modules[mk] || {}).setup || {}).dupla;
        if(a){ state.modules[mk] = Object.assign(clone(a), { history: h });        // o histórico é sempre o de agora
          if(dupla) state.modules[mk].setup = Object.assign({}, state.modules[mk].setup || {}, { dupla }); }   // e as escolhas do treino em dupla também
        else if(!h.length) delete state.modules[mk];
        else state.modules[mk] = { setup: mk === 'run' ? { logOnly:true } : (state.modules[mk].setup || {}), plan:null, history:h, createdAt: state.modules[mk].createdAt || Date.now() };
      });
      const volta = (k, v) => { if(v) state[k] = clone(v); else delete state[k]; };
      volta('metasCardio', reg.antes.metas); volta('planosCardio', reg.antes.cardio); volta('fichaSalva', reg.antes.fichaSalva);
      if(reg.antes.lastVarWeek != null) state.lastVarWeek = reg.antes.lastVarWeek;
      if(reg.antes.active) state.active = reg.antes.active;
      limpaSessao();
      state.iaAplicadas = lista.filter(r => r.id !== id);
      (state.iaHistorico || []).forEach(h => { if(h.id === id) h.desfeitaEm = Date.now(); });
      try{ saveData(); }catch(e){}
      redesenhaTreino(); return { ok:true };
    }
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
