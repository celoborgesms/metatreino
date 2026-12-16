// ============================================================================================
// RC 34 · Item 2 — FALHAS E SUBSTITUIÇÃO
// Na RC33 NÃO havia registro de exercício pulado/incompleto (state.skips é o treino inteiro).
//  a) Botão "Pular" no cartão do exercício → motivo com um toque (dor, sem equipamento,
//     difícil demais, sem tempo, não gosto, outro) salvo em state.exFalhas (histórico da
//     conta, sincroniza com o resto do estado). Ao salvar o treino, exercício com séries a
//     menos vira "incompleto" e com zero série vira "pulado" (sem duplicar o já registrado).
//  b) Padrão: 2+ falhas no mesmo exercício OU 2+ com o mesmo motivo (60 dias) → proposta de
//     troca por exercício do MESMO grupo/músculo e equipamento compatível, da biblioteca.
//     O aluno aceita ou recusa; nunca troca sozinho. Recusa silencia aquele par por 30 dias.
//  c) Depois da troca (state.exTrocas): completou o novo → "adaptou"; falhou de novo →
//     propõe outra opção (excluindo a que falhou). Motivo dor → alternativa mais segura
//     (máquina/cabo/guiado primeiro), nunca "tente de novo".
// Núcleo puro (MT34B) testável em Node: testes/rc34-falhas.test.js.
// ============================================================================================

const MT34_MOTIVOS = [
  { id:'dor',         rotulo:'Dor ou desconforto' },
  { id:'equipamento', rotulo:'Sem equipamento' },
  { id:'dificil',     rotulo:'Difícil demais' },
  { id:'tempo',       rotulo:'Sem tempo' },
  { id:'gosto',       rotulo:'Não gosto' },
  { id:'outro',       rotulo:'Outro' }
];
const MT34_DIA = 86400000;
function mt34Dia0Puro(t){ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); }

// registra (ou atualiza, no mesmo dia) uma falha; lista limitada a 200
function mt34RegistrarFalha(lista, rec){
  const out = Array.isArray(lista) ? lista.slice() : [];
  if(!rec || !rec.exId) return out;
  const dia = mt34Dia0Puro(rec.at || Date.now());
  const i = out.findIndex(f=> f.exId === rec.exId && mt34Dia0Puro(f.at) === dia && f.tipo === rec.tipo);
  const novo = Object.assign({}, i >= 0 ? out[i] : {}, rec, { at: rec.at || Date.now() });
  if(i >= 0) out[i] = novo; else out.push(novo);
  return out.slice(-200);
}
// padrão: 2+ no mesmo exercício ou 2+ com o mesmo motivo, nos últimos 60 dias
function mt34Padroes(falhas, agora){
  agora = agora || Date.now();
  const recentes = (falhas || []).filter(f=> f && f.at >= agora - 60 * MT34_DIA);
  const porEx = {}, porMotivo = {};
  recentes.forEach(f=>{
    (porEx[f.exId] = porEx[f.exId] || []).push(f);
    if(f.motivo) (porMotivo[f.motivo] = porMotivo[f.motivo] || []).push(f);
  });
  const out = [];
  Object.entries(porEx).forEach(([exId, fs])=>{
    if(fs.length < 2) return;
    const ult = fs[fs.length - 1];
    out.push({ exId, nome: ult.nome, part: ult.part, sub: ult.sub, motivo: ult.motivo || null,
      vezes: fs.length, tipoPadrao:'exercicio', ultimoEm: ult.at });
  });
  Object.entries(porMotivo).forEach(([motivo, fs])=>{
    if(fs.length < 2) return;
    const ult = fs[fs.length - 1];
    if(out.some(p=> p.exId === ult.exId)) return; // já coberto pelo padrão do exercício
    out.push({ exId: ult.exId, nome: ult.nome, part: ult.part, sub: ult.sub, motivo,
      vezes: fs.length, tipoPadrao:'motivo', ultimoEm: ult.at });
  });
  return out.sort((a, b)=> b.ultimoEm - a.ultimoEm);
}
const MT34_SEGURO = /m[áa]quina|cabo|polia|guiado|smith|voador|peck|cadeira|mesa flexora|leg press/i;
const MT34_RISCO = /terra|jump|salto|arqueiro|nordic|pistol|muscle|livre com barra|avan[çc]ado/i;
function mt34NormPuro(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
// candidatos da biblioteca: mesmo grupo, equipamento compatível, fora os usados/excluídos.
// Pontua: mesma ênfase, músculos principais em comum e o motivo (dor → mais seguro primeiro).
function mt34Candidatos(ex, banco, opts){
  opts = opts || {};
  const equipOk = opts.equipOk || null;               // lista de equipamentos do aluno
  const excluir = new Set(opts.excluir || []);
  const muscDe = opts.musculosDe || null;
  const primEx = muscDe ? (muscDe(ex).prim || []) : [];
  const cat = (banco || []).find(c=> c.name === ex.part) ||
              (banco || []).find(c=> (c.items || []).some(it=> mt34SlugPuro(it.name) === ex.id));
  if(!cat) return [];
  return (cat.items || [])
    .filter(it=>{
      const id = mt34SlugPuro(it.name);
      if(id === ex.id || excluir.has(id)) return false;
      if(equipOk && !(it.equip || []).some(e=> equipOk.includes(e))) return false;
      if(opts.semImprovisado && it.improv) return false;
      return true;
    })
    .map(it=>{
      let pontos = 0; const razoes = [];
      if(mt34NormPuro(it.sub) === mt34NormPuro(ex.sub)){ pontos += 3; razoes.push('mesma ênfase (' + it.sub + ')'); }
      if(muscDe && primEx.length){
        const prim = muscDe(Object.assign({ part: cat.name }, it)).prim || [];
        const comum = prim.filter(k=> primEx.includes(k));
        if(comum.length){ pontos += comum.length * 2; razoes.push('mesmo músculo principal'); }
      }
      if(opts.motivo === 'dor'){
        if(MT34_SEGURO.test(it.name)){ pontos += 4; razoes.push('movimento guiado, mais seguro para dor'); }
        if(MT34_RISCO.test(it.name)) pontos -= 6;
      }
      if(opts.motivo === 'dificil'){
        if(MT34_SEGURO.test(it.name) || /iniciante|assistid|elevad/i.test(it.name + ' ' + it.sub)){ pontos += 3; razoes.push('versão mais acessível'); }
        if(MT34_RISCO.test(it.name)) pontos -= 4;
      }
      if(opts.motivo === 'equipamento' && (it.equip || []).includes('casa')){ pontos += 3; razoes.push('dá para fazer sem equipamento'); }
      if(opts.motivo === 'tempo' && !/isolador/i.test(it.sub || '')){ pontos += 2; razoes.push('trabalha mais músculo por série'); }
      if(opts.motivo === 'gosto' && mt34NormPuro(it.name).split(' ')[0] !== mt34NormPuro(ex.nome || ex.name).split(' ')[0]){
        pontos += 1; razoes.push('estímulo diferente do que você não gosta');
      }
      return { id: mt34SlugPuro(it.name), nome: it.name, sub: it.sub, part: cat.name,
        equip: it.equip || [], pontos, razoes };
    })
    .sort((a, b)=> b.pontos - a.pontos || a.nome.localeCompare(b.nome, 'pt-BR'));
}
function mt34SlugPuro(s){
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
// adaptação depois da troca: completou o novo exercício ou falhou de novo nele?
function mt34Adaptacao(troca, falhas, progresso){
  if(!troca || !troca.paraId) return 'acompanhando';
  const falhou = (falhas || []).some(f=> f.exId === troca.paraId && f.at > troca.at);
  if(falhou) return 'falhou-de-novo';
  const fez = ((progresso || {})[troca.paraId] || []).some(p=> p.date > troca.at && (p.sets || []).length);
  return fez ? 'adaptou' : 'acompanhando';
}
// proposta recusada silencia o par (exercício → substituto) por 30 dias
function mt34RecusadaRecente(recusadas, exId, paraId, agora){
  return (recusadas || []).some(r=> r.exId === exId && r.paraId === paraId &&
    (agora || Date.now()) - r.at < 30 * MT34_DIA);
}
const MT34B = { MOTIVOS: MT34_MOTIVOS, registrarFalha: mt34RegistrarFalha, padroes: mt34Padroes,
  candidatos: mt34Candidatos, adaptacao: mt34Adaptacao, recusadaRecente: mt34RecusadaRecente,
  slug: mt34SlugPuro };
if(typeof module !== 'undefined' && module.exports) module.exports = MT34B;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s));
  const js = s => (typeof mtJsStr === 'function' ? mtJsStr(s) : String(s).replace(/'/g, "\\'"));

  function acharEx(exId){
    try{
      const mod = state.modules.lift;
      for(const w of (mod.plan.workouts || [])){
        const ex = (w.exercises || []).find(e=> e.id === exId);
        if(ex) return { ex, treino: w };
      }
      const extra = (typeof extrasDeHoje === 'function' ? extrasDeHoje() : []).find(e=> e.id === exId);
      if(extra) return { ex: extra, treino: null };
    }catch(e){}
    return null;
  }
  function equipDoAluno(){
    try{
      const setup = state.modules.lift.setup || {};
      const equip = setup.equip || 'academia';
      if(equip === 'custom') return ['academia', 'halteres', 'casa'];
      return equip === 'basico' ? ['casa', 'halteres']
        : equip === 'academia' ? ['academia', 'halteres', 'casa']
        : equip === 'halteres' ? ['halteres', 'casa'] : ['casa'];
    }catch(e){ return ['academia', 'halteres', 'casa']; }
  }
  function musculosPrim(ex){
    try{ return (typeof mmMusculosDe === 'function') ? mmMusculosDe(ex).prim : []; }catch(e){ return []; }
  }
  function gravar(rec){
    state.exFalhas = mt34RegistrarFalha(state.exFalhas || [], rec);
    try{ saveData(); }catch(e){}
  }
  function registroDe(ex, tipo, motivo, feitas, planejadas){
    return { exId: ex.id, nome: ex.name, part: ex.part, sub: ex.sub, tipo,
      motivo: motivo || null, seriesFeitas: feitas == null ? 0 : feitas,
      seriesPlanejadas: planejadas == null ? (parseInt(ex.sets, 10) || null) : planejadas,
      musculos: musculosPrim(ex), at: Date.now() };
  }

  // proposta atual (padrão + candidato válido + exercício ainda no plano)
  function propostaAtual(){
    try{
      const padroes = mt34Padroes(state.exFalhas || []);
      for(const p of padroes){
        const achado = acharEx(p.exId);
        if(!achado) continue;
        const usados = (achado.treino ? achado.treino.exercises : []).map(e=> e.id);
        const jaTrocados = (state.exTrocas || []).filter(t=> t.deId === p.exId).map(t=> t.paraId);
        const cands = mt34Candidatos(achado.ex, EX_BANK, {
          equipOk: equipDoAluno(), motivo: p.motivo, excluir: [...usados, ...jaTrocados],
          musculosDe: (typeof mmMusculosDe === 'function') ? mmMusculosDe : null,
          semImprovisado: equipDoAluno().includes('academia') && !equipDoAluno().includes('casa') ? false : false
        }).filter(c=> !mt34RecusadaRecente(state.exPropostasRecusadas || [], p.exId, c.id));
        if(cands.length) return { padrao: p, ex: achado.ex, candidato: cands[0], alternativas: cands.slice(1, 4) };
      }
    }catch(e){ console.log('falhas rc34 (proposta):', e); }
    return null;
  }
  function textoProposta(prop){
    const p = prop.padrao, c = prop.candidato;
    const base = p.tipoPadrao === 'exercicio'
      ? `Você deixou <b>${esc(p.nome)}</b> de fora ${p.vezes} vezes nos últimos 60 dias.`
      : `O motivo “${esc((MT34_MOTIVOS.find(m=> m.id === p.motivo) || {}).rotulo || p.motivo)}” já tirou ${p.vezes} exercícios do seu treino.`;
    const dor = p.motivo === 'dor'
      ? ' Como o motivo é dor, a sugestão é uma alternativa mais segura — não é para insistir no mesmo movimento. Se a dor persistir, procure um profissional de saúde.'
      : '';
    return `${base} Que tal trocar por <b>${esc(c.nome)}</b> (${esc(c.sub)})? Mesmo grupo (${esc(c.part)})` +
      (c.razoes.length ? ', ' + esc(c.razoes.join(', ')) : '') + '.' + dor +
      ' Nada muda sem você aceitar.';
  }
  function abrirProposta(prop){
    const mi = document.getElementById('modal-inner'); if(!mi) return;
    mi.innerHTML = `<h3>Trocar exercício?</h3>
      <p style="color:var(--text-dim);font-size:13.5px;line-height:1.55">${textoProposta(prop)}</p>
      <div class="mt34-motivos">
        <button type="button" class="btn btn-primary" onclick="mt34AceitarTroca('${js(prop.ex.id)}','${js(prop.candidato.id)}')">Aceitar: ${esc(prop.candidato.nome)}</button>
        ${prop.alternativas.map(c=>`<button type="button" class="btn btn-ghost" onclick="mt34AceitarTroca('${js(prop.ex.id)}','${js(c.id)}')">Prefiro: ${esc(c.nome)}</button>`).join('')}
        <button type="button" class="btn btn-ghost" onclick="mt34RecusarTroca('${js(prop.ex.id)}','${js(prop.candidato.id)}')">Não, manter ${esc(prop.ex.name)}</button>
      </div>`;
    document.getElementById('modal-back').classList.add('on');
  }
  window.mt34AceitarTroca = function(deId, paraId){
    const achado = acharEx(deId); if(!achado) return;
    let novo = null;
    EX_BANK.forEach(c=> (c.items || []).forEach(it=>{ if(mt34SlugPuro(it.name) === paraId) novo = { nome: it.name, sub: it.sub }; }));
    if(!novo) return;
    const padrao = mt34Padroes(state.exFalhas || []).find(p=> p.exId === deId);
    state.exTrocas = [...(state.exTrocas || []), { deId, deNome: achado.ex.name, paraId,
      paraNome: novo.nome, motivo: padrao ? padrao.motivo : null, at: Date.now(), estado:'acompanhando' }].slice(-60);
    try{ saveData(); }catch(e){}
    if(typeof doSwapExercise === 'function') doSwapExercise(deId, paraId, novo.nome, novo.sub);
    else { try{ closeModal(); }catch(e){} }
  };
  window.mt34RecusarTroca = function(deId, paraId){
    state.exPropostasRecusadas = [...(state.exPropostasRecusadas || []),
      { exId: deId, paraId, at: Date.now() }].slice(-60);
    try{ saveData(); }catch(e){}
    try{ closeModal(); }catch(e){}
    if(typeof toast === 'function') toast('Tudo bem — mantive o exercício e não insisto nesta troca por um tempo.');
  };

  // pular com motivo em um toque
  window.mt34Pular = function(exId){
    const achado = acharEx(exId); if(!achado) return;
    const mi = document.getElementById('modal-inner'); if(!mi) return;
    mi.innerHTML = `<h3>Pular ${esc(achado.ex.name)} hoje?</h3>
      <p style="color:var(--text-dim);font-size:13.5px;line-height:1.55">Toque no motivo. Fica no seu histórico e ajuda o app a propor uma troca melhor se isso se repetir — sem cobrança.</p>
      <div class="mt34-motivos">
        ${MT34_MOTIVOS.map(m=>`<button type="button" class="btn btn-ghost" onclick="mt34PularMotivo('${js(exId)}','${m.id}')">${m.rotulo}</button>`).join('')}
        <button type="button" class="btn btn-ghost" onclick="closeModal()">Voltar, vou fazer</button>
      </div>`;
    document.getElementById('modal-back').classList.add('on');
  };
  window.mt34PularMotivo = function(exId, motivo){
    const achado = acharEx(exId); if(!achado) return;
    gravar(registroDe(achado.ex, 'pulado', motivo, 0));
    try{ closeModal(); }catch(e){}
    if(typeof toast === 'function')
      toast(motivo === 'dor' ? 'Registrado. Dor é sinal para respeitar — se persistir, procure um profissional.'
                             : 'Registrado, sem cobrança. O resto do treino continua valendo.');
    try{ if(state.ui && state.ui.tab === 'sessions' && typeof renderSessions === 'function') renderSessions(); }catch(e){}
    const prop = propostaAtual();
    if(prop && prop.ex.id === exId) setTimeout(()=> abrirProposta(prop), 350);
  };

  // botão Pular + selo "pulado hoje" nos cartões; cartão de proposta no topo da sessão
  function enfeitarSessao(){
    try{
      document.querySelectorAll('button[onclick^="openSwapExercise("]').forEach(btn=>{
        const m = /openSwapExercise\('([^']+)'\)/.exec(btn.getAttribute('onclick') || '');
        if(!m) return;
        const exId = m[1];
        const linha = btn.parentElement;
        if(linha && !linha.querySelector('[data-mt34-pular]')){
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'btn btn-ghost'; b.dataset.mt34Pular = exId;
          b.style.cssText = 'padding:8px 14px;font-size:13px';
          b.textContent = '⏭ Pular';
          b.setAttribute('onclick', `mt34Pular('${js(exId)}')`);
          btn.after(b);
        }
        const pulouHoje = (state.exFalhas || []).some(f=> f.exId === exId && f.tipo === 'pulado' &&
          mt34Dia0Puro(f.at) === mt34Dia0Puro(Date.now()));
        const cartao = btn.closest('.ex');
        if(cartao && pulouHoje && !cartao.querySelector('.mt34-pulado-selo')){
          const nome = cartao.querySelector('.ex-name');
          if(nome) nome.insertAdjacentHTML('beforeend',
            ' <span class="pr-badge mt34-pulado-selo" style="background:rgba(245,166,35,.16);color:#f5a623">pulado hoje</span>');
        }
      });
      // adaptação das trocas já feitas
      let mudou = false;
      (state.exTrocas || []).forEach(t=>{
        if(t.estado !== 'acompanhando') return;
        const est = mt34Adaptacao(t, state.exFalhas || [], state.progress || {});
        if(est !== 'acompanhando'){ t.estado = est; t.estadoEm = Date.now(); mudou = true;
          if(est === 'adaptou' && typeof toast === 'function')
            setTimeout(()=> toast(`✅ Você se adaptou a ${t.paraNome}. Boa troca!`), 400);
        }
      });
      if(mudou) try{ saveData(); }catch(e){}
      // proposta pendente como cartão (não modal: não interrompe o treino)
      const slot = document.getElementById('session-detail-slot');
      const velho = document.getElementById('mt34-proposta');
      const prop = propostaAtual();
      if(slot && prop){
        const html = `<div class="card mt34-proposta" id="mt34-proposta">
          <div class="card-title">💡 Sugestão de troca</div>
          <p style="color:var(--text-dim);font-size:13.5px;line-height:1.55;margin:6px 0 10px">${textoProposta(prop)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" onclick="mt34AceitarTroca('${js(prop.ex.id)}','${js(prop.candidato.id)}')">Aceitar troca</button>
            <button type="button" class="btn btn-ghost" onclick="mt34RecusarTroca('${js(prop.ex.id)}','${js(prop.candidato.id)}')">Manter o atual</button>
          </div></div>`;
        if(velho) velho.outerHTML = html; else slot.insertAdjacentHTML('afterbegin', html);
      } else if(velho) velho.remove();
    }catch(e){ console.log('falhas rc34 (sessão):', e); }
  }
  if(typeof mtGancho === 'function') mtGancho('renderSessions', { depois: enfeitarSessao });

  // ao salvar o treino: incompleto (séries a menos) e pulado (zero série) entram no histórico
  let pendentes = null;
  if(typeof mtGancho === 'function'){
    mtGancho('confirmLiftWorkout', {
      antes(k){
        try{
          const mod = state.modules.lift;
          const w = (mod.plan.workouts || []).find(x=> x.k === k);
          if(!w){ pendentes = null; return; }
          const hoje = mt34Dia0Puro(Date.now());
          pendentes = (w.exercises || []).map(ex=>{
            const entry = (state.progress[ex.id] || []).find(p=> mt34Dia0Puro(p.date) === hoje && (p.sets || []).length);
            const feitas = entry ? entry.sets.length : 0;
            const planejadas = parseInt(ex.sets, 10) || 0;
            if(feitas >= planejadas && planejadas) return null;
            return registroDe(ex, feitas ? 'incompleto' : 'pulado', null, feitas, planejadas || null);
          }).filter(Boolean);
        }catch(e){ pendentes = null; }
      },
      depois(){
        try{
          if(!pendentes || !pendentes.length) return;
          const hoje = mt34Dia0Puro(Date.now());
          pendentes.forEach(rec=>{
            const jaTem = (state.exFalhas || []).some(f=> f.exId === rec.exId && mt34Dia0Puro(f.at) === hoje);
            if(!jaTem) state.exFalhas = mt34RegistrarFalha(state.exFalhas || [], rec);
          });
          pendentes = null;
          try{ saveData(); }catch(e){}
          const prop = propostaAtual();
          if(prop) setTimeout(()=> abrirProposta(prop), 1600); // depois do convite de compartilhar
        }catch(e){ console.log('falhas rc34 (salvar):', e); }
      }
    });
  }
  Object.assign(window, { mt34PropostaAtual: propostaAtual });
})();
