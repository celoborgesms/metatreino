// ============================================================================================
// RC 35.2 — prontidão legível, Meta Assistente contextual e musculação mais honesta.
// Sem IA paga: regras locais + registros do próprio aluno. Nada altera plano/carga sozinho.
// P5 equipamentos reais de casa/halteres; P6 deltoide em 3 partes só como leitura derivada;
// P8 progressão em casa nomeada, sempre como proposta com aceite/recusa/desfazer.
// ============================================================================================

function mt352Norm(s){
  return String(s == null ? '' : s).toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
function mt352Slug(s){ return mt352Norm(s).replace(/\s+/g, '-'); }
function mt352Hash(s){
  let h = 2166136261; const t = String(s || '');
  for(let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function mt352Dia0(t){
  const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); return d.getTime();
}
function mt352ProntidaoId(P, dia, treinoNome){
  P = P || {};
  return 'prontidao-' + mt352Dia0(dia) + '-' + mt352Hash([
    P.nivel || '', P.titulo || '', (P.motivos || []).join('|'), treinoNome || ''
  ].join('::'));
}
function mt352AtalhosProntidao(P){
  const nivel = (P && P.nivel) || 'boa';
  const lista = [
    { id:'porque', rotulo: nivel === 'boa' ? 'Por que está boa?' : 'Por que manter?' },
    { id:'subir', rotulo:'Posso subir a carga?' },
    { id:'adaptar', rotulo:'Como adapto hoje?' },
    { id:'cansado_dor', rotulo:'Estou cansado ou com dor' },
    { id:'carga_semana', rotulo:'Ver carga da semana' }
  ];
  return lista;
}
// Classifica só lacunas reais e continuações ancoradas. O restante volta null e o fluxo
// antigo responde intacto (inclusive sim/não de pendências que esta camada não enxerga).
function mt352Classificar(txt, ctx){
  const t = mt352Norm(txt);
  if(!t) return null;
  if(/^(sim|nao|ok|pode|claro|beleza|isso|quero|manda|confirma|aceito|deixa|cancela|nem)$/.test(t)) return null;
  if(/\b(dor|doendo|doi|machuquei|lesao)\b.*\b(peito|coracao)\b|\b(peito|coracao)\b.*\b(dor|doendo|doi)\b/.test(t)) return null;

  const resolucao =
    /^(nao estou cansado|nao estou cansada|nao to cansado|nao to cansada|sem cansaco hoje|passei do cansaco|cansaco passou)$/.test(t) ? 'cansaco' :
    /^(sem dor hoje|nao estou com dor|nao to com dor|a dor passou|passou a dor|dor passou|hoje passou a dor|melhorei da dor)$/.test(t) ? 'dor' :
    /\bdor\b.*\b(ontem|antes)\b.*\b(hoje passou|passou|melhorou|sumiu)\b/.test(t) ? 'dor' : null;
  if(resolucao) return { tipo:'resolucao', fato:resolucao };

  if(/^(desfaz|desfazer|volta atras|cancela isso|desfaz isso|desfaca|reverte isso)$/.test(t))
    return { tipo:'desfazer' };
  if(/^(explica a decisao|explicar a decisao|por que essa decisao|qual a base disso|base da decisao|explica melhor|por que|porque|nao entendi)$/.test(t))
    return { tipo: ctx && ctx.topico ? 'explicar' : 'explicar_sem_contexto' };
  if(/^(resumo do treinador|resumo acionavel|resumo da semana do treinador|diagnostico da musculacao|diagnostico do treino|como esta meu treino|analisa meu treino|analise meu treino)$/.test(t))
    return { tipo:'resumo_treinador' };
  if(/\b(deltoide|ombro anterior|ombro lateral|ombro posterior|parte de tras do ombro)\b/.test(t) &&
     /\b(como|volume|diagnostico|equilibrio|treinando|falta|zerado|pouco)\b/.test(t))
    return { tipo:'deltoide' };
  if(/\b(equipamentos? (de|em) casa|sem barra fixa|nao tenho barra|nao tenho banco|nao tenho paralelas)\b/.test(t))
    return { tipo:'equipamentos' };
  if(/\b(progressao em casa|variacao mais dificil|exercicio mais dificil em casa|como progredir em casa)\b/.test(t))
    return { tipo:'progressao_casa' };

  if(/^(quero treinar hoje|posso treinar hoje|o que eu faco hoje|o que faco hoje|abre o treino|abrir treino|comecar|comecar treino|treino de hoje)$/.test(t))
    return { tipo:'treino_hoje' };
  if(/^(hoje nao|pula hoje|pular hoje|nao vou treinar hoje)$/.test(t)) return { tipo:'pular_hoje' };
  if(/^(adiar pra amanha|adiar para amanha|joga pra amanha|joga para amanha|remarcar pra amanha|remarcar para amanha)$/.test(t))
    return { tipo:'remarcar_amanha' };

  const regioes = ['joelho','ombro','lombar','coluna','tornozelo','cotovelo','punho','pescoco','quadril','perna','coxa'];
  const regiao = regioes.find(r => new RegExp('\\b' + r + '\\b').test(t));
  if(regiao && /\b(doi|doendo|dor|machuquei|incomodando)\b/.test(t) &&
     !/^(estou|to|tou) com dor\b/.test(t))
    return { tipo:'dor_regiao', regiao };
  if(/^(to|tou|estou) (morto|morta|quebrado|quebrada|exausto|exausta|sem folego)$/.test(t))
    return { tipo:'cansado_slang' };

  const fresco = !!(ctx && ctx.topico && Date.now() - (+ctx.em || 0) < 3 * 3600000);
  if(fresco){
    if(/^(e se eu subir so no ultimo|e se subir so no ultimo|so no ultimo|e no ultimo exercicio|subir so no ultimo)$/.test(t))
      return { tipo:'subir_ultimo' };
    if(/^(e amanha|e o de amanha|amanha|e depois|depois|qual o proximo|quando e o proximo|proximo treino)$/.test(t))
      return { tipo:'amanha' };
    if(/^(troca esse|troca esse ai|troca ele|troca ele por outro|quero outro|outro exercicio|trocar esse)$/.test(t))
      return { tipo:'trocar_contexto' };
    if(/^(posso subir|e a carga|subo a carga|aumento a carga|sobe quanto|quanto subo)$/.test(t))
      return { tipo:'subir_contexto' };
    if(/^(quantas series|e quantas series|quantas repeticoes|e quantas repeticoes|quantas reps|e as reps)$/.test(t))
      return { tipo:'series_reps' };
    if(/^(e peito|e costas|e pernas|e ombro|e bracos)$/.test(t))
      return { tipo:'grupo_contexto', grupo:t.replace(/^e\s+/, '') };
    if(/^(como adapto|como adaptar|adapto como|e se eu adaptar)$/.test(t))
      return { tipo:'adaptar_contexto' };
  }
  return null;
}
function mt352PropostaExpirada(p, agora){
  return !p || !p.id || (+p.expiraEm || 0) <= (agora == null ? Date.now() : agora);
}

// ---------- P5: requisito real escondido atrás da tag genérica "casa" ----------
function mt352RequisitoCasa(ex){
  const n = mt352Norm(ex && (ex.name || ex.nome || ex.id));
  const req = { barra:false, banco:false, paralelas:false, qualquer:[] };
  if(/^(barra fixa|chin up)\b/.test(n)) req.barra = true;
  if(/^mergulho nas paralelas\b/.test(n)) req.paralelas = true;
  if(/^remada invertida\b/.test(n)) req.qualquer = ['banco', 'barra'];
  if(/^(mergulho no banco|step up no banco|agachamento bulgaro|flexao inclinada|flexao pike elevada)\b/.test(n)) req.banco = true;
  if(/^(supino reto com halteres|supino inclinado com halteres|crucifixo com halteres|pullover com halter|rosca spider|elevacao pelvica)\b/.test(n)) req.banco = true;
  return req;
}
function mt352TemRequisito(ex, casaEquip){
  if(casaEquip === undefined || casaEquip === null) return true; // plano antigo: nada muda sozinho
  const req = mt352RequisitoCasa(ex);
  if(req.qualquer.length && !req.qualquer.some(k => !!casaEquip[k])) return false;
  return (!req.barra || !!casaEquip.barra) && (!req.banco || !!casaEquip.banco) &&
    (!req.paralelas || !!casaEquip.paralelas);
}
function mt352PermitidoSetup(ex, setup){
  setup = setup || {};
  const equip = setup.equip || 'academia';
  if(equip === 'academia') return true;
  if(equip === 'custom'){
    const lista = setup.equipList || [];
    const req = mt352RequisitoCasa(ex);
    if(req.barra && !lista.includes('barrafixa')) return false;
    if(req.banco && !lista.includes('banco')) return false;
    if(req.paralelas && !lista.includes('paralelas')) return false;
    if(req.qualquer.length && !lista.includes('banco') && !lista.includes('barrafixa')) return false;
    return true;
  }
  if(setup.casaEquip === undefined || setup.casaEquip === null) return true;
  return mt352TemRequisito(ex, setup.casaEquip);
}
function mt352TagsSetup(setup){
  const equip = (setup && setup.equip) || 'academia';
  return equip === 'basico' ? ['casa','halteres'] : equip === 'academia' ? ['academia','halteres','casa'] :
    equip === 'halteres' ? ['halteres','casa'] : ['casa'];
}
function mt352CandidatoCasa(atual, banco, setup, usadosDia, usadosSemana, op){
  op = op || {};
  const cat = (banco || []).find(c => c.name === atual.part) ||
    (banco || []).find(c => (c.items || []).some(x => mt352Slug(x.name) === atual.id));
  if(!cat) return null;
  const tags = mt352TagsSetup(setup);
  const papelAtual = op.papelDe ? (op.papelDe(atual) || {}).id : null;
  const avancado = /arqueiro|nordic|pike elevada|paralelas|jump/;
  const candidatos = (cat.items || []).filter(x => {
    const id = mt352Slug(x.name);
    if(id === atual.id || usadosDia.has(id)) return false;
    if(!mt352PermitidoSetup(x, setup)) return false;
    if(setup.equip === 'custom'){
      if(op.podeFazerCom && !op.podeFazerCom(x, setup.equipList || [])) return false;
    } else {
      if(!(x.equip || []).some(e => tags.includes(e))) return false;
      if(setup.equip !== 'casa' && x.improv) return false;
    }
    if(setup.level === 'iniciante' && avancado.test(mt352Norm(x.name))) return false;
    if(op.limOk && !op.limOk(x)) return false;
    return true;
  }).map(x => {
    const id = mt352Slug(x.name);
    let pontos = 0;
    if(papelAtual && op.papelDe && (op.papelDe(x) || {}).id === papelAtual) pontos += 8;
    if(!(usadosSemana && usadosSemana.has(id))) pontos += 4;
    if(!!x.iso === (atual.unit === 'tempo')) pontos += 3;
    if(!x.improv) pontos += 1;
    if(mt352Norm(x.sub) === mt352Norm(atual.sub)) pontos += 2;
    return { x, id, pontos };
  }).sort((a, b) => b.pontos - a.pontos);
  return candidatos.length ? candidatos[0].x : null;
}
// Pós-filtro do dia gerado: substitui o proibido preservando séries/reps/descanso.
// Sem alternativa no grupo, remove e soma 1 série a outro exercício do mesmo grupo.
function mt352FiltrarDia(dia, banco, setup, op){
  op = op || {};
  if(!Array.isArray(dia) || !setup) return dia;
  if(setup.equip !== 'custom' && (setup.casaEquip === undefined || setup.casaEquip === null)) return dia;
  const usadosDia = new Set(dia.map(e => e.id));
  const out = [];
  dia.forEach(e => {
    if(mt352PermitidoSetup(e, setup)){ out.push(e); return; }
    usadosDia.delete(e.id);
    const alt = mt352CandidatoCasa(e, banco, setup, usadosDia, op.usadosSemana, op);
    if(alt){
      const novo = Object.assign({}, e, {
        id:mt352Slug(alt.name), name:alt.name, sub:alt.sub, equip:alt.equip,
        unit:alt.iso ? 'tempo' : 'reps',
        reps:alt.iso ? (e.unit === 'tempo' ? e.reps : '20-30s') : (e.unit === 'tempo' ? '10-12' : e.reps),
        rc352EquipSubstituiu:e.name
      });
      delete novo.pinned; delete novo.troca;
      usadosDia.add(novo.id); out.push(novo);
    } else {
      const mesmoGrupo = out.filter(x => x.part === e.part).sort((a, b) => (+a.sets || 0) - (+b.sets || 0))[0];
      if(mesmoGrupo) mesmoGrupo.sets = Math.min(6, (+mesmoGrupo.sets || 0) + 1);
    }
  });
  return out;
}

// ---------- P6: deltoide em três partes, só leitura derivada ----------
function mt352DeltoidePartes(ex){
  const n = mt352Norm(ex && (ex.name || ex.nome || ex.id));
  const r = { anterior:null, lateral:null, posterior:null };
  if(/elevacao frontal|flexao de braco|flexao inclinada|flexao com maos elevadas|flexao arqueiro|supino|mergulho/.test(n)) r.anterior = 'sec';
  if(/desenvolvimento|pike/.test(n)){ r.anterior = 'prim'; r.lateral = 'sec'; }
  if(/desenvolvimento arnold/.test(n)){ r.anterior = 'prim'; r.lateral = 'prim'; }
  if(/elevacao lateral/.test(n)) r.lateral = 'prim';
  if(/elevacao frontal/.test(n)) r.anterior = 'prim';
  if(/elevacao posterior|face pull/.test(n)) r.posterior = 'prim';
  if(/elevacao y/.test(n)) r.posterior = 'sec';
  if(/^remada|barra fixa|chin up|puxada|pulldown/.test(n)) r.posterior = r.posterior || 'sec';
  return r;
}
function mt352DeltoideVolume(workouts){
  const v = { anterior:0, lateral:0, posterior:0 };
  (workouts || []).forEach(w => (w.exercises || []).forEach(e => {
    const p = mt352DeltoidePartes(e), sets = +e.sets || 0;
    Object.keys(v).forEach(k => { if(p[k] === 'prim') v[k] += sets; else if(p[k] === 'sec') v[k] += sets * 0.5; });
  }));
  Object.keys(v).forEach(k => { v[k] = Math.round(v[k] * 10) / 10; });
  return v;
}

// ---------- P8: progressão em casa nomeada (só exercícios que já existem no banco) ----------
const MT352_PROGRESSAO = {
  'flexao-com-maos-elevadas':[{ para:'flexao-de-braco', nome:'Flexão de Braço', reps:'6-12' }],
  'flexao-de-braco':[
    { para:'flexao-inclinada-pes-elevados', nome:'Flexão Inclinada (pés elevados)', reps:'6-12', precisa:'banco' },
    { para:'flexao-diamante', nome:'Flexão Diamante', reps:'6-12' }
  ],
  'flexao-inclinada-pes-elevados':[{ para:'flexao-arqueiro', nome:'Flexão Arqueiro', reps:'3-8' }],
  'pike-push-up':[{ para:'flexao-pike-elevada', nome:'Flexão Pike Elevada', reps:'4-10', precisa:'banco' }],
  'ponte-de-gluteo':[{ para:'ponte-com-uma-perna', nome:'Ponte com uma perna', reps:'8-15' }],
  'agachamento-livre-peso-corporal':[{ para:'afundo-alternado', nome:'Afundo Alternado', reps:'8-15' }],
  'afundo-alternado':[{ para:'agachamento-bulgaro', nome:'Agachamento Búlgaro', reps:'6-12', precisa:'banco' }],
  'remada-com-toalha-na-porta':[{ para:'remada-invertida-mesa-barra-baixa', nome:'Remada Invertida (mesa/barra baixa)', reps:'8-15', precisaQualquer:['banco','barra'] }],
  'remada-invertida-mesa-barra-baixa':[{ para:'barra-fixa', nome:'Barra Fixa', reps:'3-8', precisa:'barra' }],
  'panturrilha-em-pe-peso-corporal':[{ para:'panturrilha-unilateral-em-degrau', nome:'Panturrilha unilateral em degrau', reps:'8-15' }],
  'mergulho-no-banco':[{ para:'mergulho-nas-paralelas', nome:'Mergulho nas Paralelas', reps:'5-12', precisa:'paralelas' }]
};
function mt352ProximaVariacao(exId, setup){
  const opcoes = MT352_PROGRESSAO[exId] || [];
  return opcoes.find(o => {
    if(!setup || setup.equip === 'academia') return true;
    if(setup.equip === 'custom'){
      const lista = setup.equipList || [];
      if(o.precisa === 'barra') return lista.includes('barrafixa');
      if(o.precisa === 'banco') return lista.includes('banco');
      if(o.precisa === 'paralelas') return lista.includes('paralelas');
      if(o.precisaQualquer) return lista.includes('banco') || lista.includes('barrafixa');
      return true;
    }
    if(setup.casaEquip === undefined || setup.casaEquip === null) return !o.precisa && !o.precisaQualquer;
    if(o.precisa) return !!setup.casaEquip[o.precisa];
    if(o.precisaQualquer) return o.precisaQualquer.some(k => !!setup.casaEquip[k]);
    return true;
  }) || null;
}
function mt352Faixa(reps){
  const nums = String(reps || '').match(/\d+/g);
  if(!nums || !nums.length) return null;
  const vals = nums.map(Number);
  return { min:Math.min(...vals), max:Math.max(...vals) };
}
function mt352Dominio(registros, faixaReps, seriesPlanejadas, agora){
  const faixa = mt352Faixa(faixaReps); if(!faixa) return false;
  const limite = (agora == null ? Date.now() : agora) - 28 * 86400000;
  const ult = (registros || []).filter(r => r && +r.date >= limite && Array.isArray(r.sets) && r.sets.length)
    .sort((a, b) => b.date - a.date).slice(0, 2);
  if(ult.length < 2) return false;
  return ult.every(r => {
    if(r.qual === 'ajuste') return false;
    if(seriesPlanejadas && r.sets.length < seriesPlanejadas) return false;
    return r.sets.every(s => s && s.qual !== 'ajuste' && (+s.reps || 0) >= faixa.max);
  });
}
function mt352Regressao(registros, faixaReps, agora){
  const faixa = mt352Faixa(faixaReps); if(!faixa) return false;
  const limite = (agora == null ? Date.now() : agora) - 28 * 86400000;
  const ult = (registros || []).filter(r => r && +r.date >= limite && Array.isArray(r.sets) && r.sets.length)
    .sort((a, b) => b.date - a.date).slice(0, 2);
  if(ult.length < 2) return false;
  return ult.every(r => r.sets.some(s => (+s.reps || 0) < faixa.min));
}
function mt352AnteriorVariacao(exId){
  for(const de of Object.keys(MT352_PROGRESSAO)){
    const achou = MT352_PROGRESSAO[de].find(o => o.para === exId);
    if(achou) return { para:de, reps:'8-15' };
  }
  return null;
}
const MT352 = {
  norm:mt352Norm, slug:mt352Slug, hash:mt352Hash, prontidaoId:mt352ProntidaoId,
  atalhosProntidao:mt352AtalhosProntidao, classificar:mt352Classificar,
  propostaExpirada:mt352PropostaExpirada, requisitoCasa:mt352RequisitoCasa,
  temRequisito:mt352TemRequisito, permitidoSetup:mt352PermitidoSetup,
  filtrarDia:mt352FiltrarDia, deltoidePartes:mt352DeltoidePartes,
  deltoideVolume:mt352DeltoideVolume, progressao:MT352_PROGRESSAO,
  proximaVariacao:mt352ProximaVariacao, dominio:mt352Dominio,
  regressao:mt352Regressao, anteriorVariacao:mt352AnteriorVariacao
};
if(typeof module !== 'undefined' && module.exports) module.exports = MT352;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const js = s => String(s == null ? '' : s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")
    .replace(/</g,'\\x3c').replace(/>/g,'\\x3e').replace(/&/g,'\\x26');
  const liftMod = () => (typeof state !== 'undefined' && state.modules && state.modules.lift) || null;
  const liftSetup = () => { const m = liftMod(); return (m && m.setup) || null; };
  const uid = () => { try{ return (typeof uidDados === 'function' && uidDados()) || ''; }catch(e){ return ''; } };
  const fmt = n => String(Math.round((+n || 0) * 10) / 10).replace('.', ',');
  let ultimaAcao352 = null;
  let pendenteCasaEquip = null;

  function exBanco(id){
    if(typeof EX_BANK === 'undefined') return null;
    for(const c of EX_BANK){ const it = (c.items || []).find(x => mt352Slug(x.name) === id); if(it) return { ex:it, grupo:c.name }; }
    return null;
  }
  function exPlano(id){
    const mod = liftMod(); if(!mod || !mod.plan) return null;
    for(const w of (mod.plan.workouts || [])){
      const ex = (w.exercises || []).find(e => e.id === id);
      if(ex) return { w, ex };
    }
    return null;
  }
  function ctxChave(){ const u = uid(); return u ? 'mt352_ctx_' + u : ''; }
  function ctxLer(){
    try{ const k = ctxChave(); return k ? JSON.parse(localStorage.getItem(k) || 'null') : null; }catch(e){ return null; }
  }
  function ctxGravar(ctx){
    try{
      const k = ctxChave(); if(!k) return;
      localStorage.setItem(k, JSON.stringify(Object.assign({}, ctx, { em:Date.now() })));
    }catch(e){}
  }
  function botoes(lista){
    return `<div class="mt352-acoes">${lista.map(b =>
      `<button type="button" class="btn ${b.primario ? 'btn-primary' : 'btn-ghost'}" onclick="${b.onclick}">${esc(b.rotulo)}</button>`).join('')}</div>`;
  }
  function responder(html, op){
    op = op || {};
    if(op.direto){
      const texto = (typeof mtPersonaRedige === 'function' && !op.semPersona)
        ? mtPersonaRedige(html, { curto:!!op.curto }) : html;
      maThread.push({ who:'bot', txt:texto, ctxId:op.ctxId || undefined });
      if(typeof maRefreshThread === 'function') maRefreshThread(); else if(typeof renderAssistant === 'function') renderAssistant();
      return;
    }
    if(typeof maReply === 'function') maReply(html);
  }
  function perguntaUsuario(txt){
    maThread.push({ who:'user', txt });
    if(typeof maRefreshThread === 'function') maRefreshThread();
  }

  // ---------- 1. Card de prontidão: um rodapé só, sem botão injetado por cima ----------
  if(typeof window.mtProntidaoHTML === 'function'){
    window.mtProntidaoHTML = function(P){
      P = P || { nivel:'boa', titulo:'Boa — siga o plano', txt:'', motivos:[] };
      const cores = { boa:'#3fb27f', manter:'#e0a63a', leve:'#e07a3a' };
      const rotulos = { boa:'Boa', manter:'Manter cargas', leve:'Pegue leve' };
      const cor = cores[P.nivel] || cores.boa;
      const rotulo = rotulos[P.nivel] || '';
      const titulo = String(P.titulo || rotulo);
      const seloRedundante = mt352Norm(titulo).includes(mt352Norm(rotulo));
      const motivos = (P.motivos || []).filter(Boolean);
      const principais = motivos.slice(0, 2);
      const restantes = motivos.slice(2);
      return `<div class="mt352-pront" data-nivel="${esc(P.nivel)}">
        <div class="mt352-pront-cab">
          <span class="mt352-pront-ponto" style="background:${cor}" aria-hidden="true"></span>
          <span class="mt352-pront-titulos"><small>Prontidão de hoje</small><b>${esc(titulo)}</b></span>
          ${seloRedundante ? '' : `<span class="mt352-pront-selo" style="--mt352-cor:${cor}">${esc(rotulo)}</span>`}
        </div>
        <p class="mt352-pront-txt">${esc(P.txt || '')}</p>
        ${principais.length ? `<div class="mt352-pront-porque"><b>Por quê</b><ul>${principais.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
        <details class="mt352-pront-det">
          <summary>${restantes.length ? `Ver todos os motivos (${motivos.length})` : 'Como esta leitura é feita'}</summary>
          ${restantes.length ? `<ul>${restantes.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
          <p>Regra simples com os seus registros: esforço dos últimos treinos, dias seguidos, avisos de recuperação e cansaço que você contou. Não é avaliação médica.</p>
        </details>
        <div class="mt352-pront-rodape">
          <button type="button" class="btn btn-ghost" onclick="mt352CargaSemana()">Carga da semana</button>
          <button type="button" class="btn btn-primary" onclick="mt352ConversarProntidao()">Conversar sobre hoje</button>
        </div>
      </div>`;
    };
  }
  if(typeof mtGancho === 'function'){
    mtGancho('renderHome', { depois(){
      setTimeout(() => {
        document.querySelectorAll('#home-pront .mt33-pront-btn, #home-pront > .cc-link.pt-cc')
          .forEach(el => el.remove());
      }, 90);
    }});
  }
  window.mt352CargaSemana = function(){
    if(typeof ccAnalise === 'function') ccAnalise();
    else if(typeof toast === 'function') toast('A análise da semana ainda não tem registros suficientes.');
  };

  function prontidaoNivel(){
    try{ return (typeof mtProntidao === 'function' && mtProntidao().nivel) || 'boa'; }
    catch(e){ return 'boa'; }
  }
  function dadosHoje(){
    let P = { nivel:'boa', titulo:'Boa — siga o plano', txt:'', motivos:[] };
    try{ if(typeof mtProntidao === 'function') P = mtProntidao(); }catch(e){}
    let th = null; try{ if(typeof _maTreinoHoje === 'function') th = _maTreinoHoje(); }catch(e){}
    let ciclo = null; try{ if(typeof cicloAtual === 'function') ciclo = cicloAtual(); }catch(e){}
    let motor = null; try{ if(typeof mtMotor === 'function') motor = mtMotor(); }catch(e){}
    let propostas = [];
    try{
      if(typeof ccPropostas === 'function') propostas = ccPropostas()
        .map(p => ({ p, estado:typeof ccVisivel === 'function' ? ccVisivel(p) : 'proposta' }))
        .filter(x => x.estado === 'proposta' || x.estado === 'aplicado');
    }catch(e){}
    let prog = null; try{ if(typeof mtProgResumo === 'function') prog = mtProgResumo(); }catch(e){}
    return { P, th, ciclo, motor, propostas, prog };
  }
  function treinoTexto(th){
    if(!th || !th.w) return '';
    const w = th.w;
    const nome = w.name || (w.parts || []).join(' + ') || (th.mod === 'run' ? 'Corrida de hoje' : 'Musculação de hoje');
    const detalhes = [];
    if(th.mod === 'lift' && (w.exercises || []).length) detalhes.push(`${w.exercises.length} exercícios`);
    if(w.duration) detalhes.push(`${w.duration} min`);
    if(w.distance && w.distance !== '—') detalhes.push(`${w.distance} km`);
    return nome + (detalhes.length ? ` (${detalhes.join(' · ')})` : '');
  }
  function cicloSemana(ciclo){
    const sem = Math.max(1, parseInt(ciclo && ciclo.sem, 10) || 1);
    return ((sem - 1) % 4) + 1;
  }
  function cargaTexto(motor){
    const c = motor && motor.carga;
    if(!c || !c.ok || c.razao == null) return '';
    const pct = Math.round(c.razao * 100);
    return `carga dos últimos 7 dias em ${pct}% do seu normal${c.estimada ? ' (parte estimada, por falta de esforço registrado)' : ''}`;
  }
  function htmlContextoProntidao(d){
    const P = d.P, motivos = (P.motivos || []).slice(0, 4);
    const linhas = [];
    if(d.ciclo) linhas.push(`Ciclo: <b>${esc(d.ciclo.nome)}</b>, semana ${cicloSemana(d.ciclo)} de 4.`);
    const treino = treinoTexto(d.th);
    if(treino) linhas.push(`Hoje: <b>${esc(treino)}</b>.`);
    const carga = cargaTexto(d.motor);
    if(carga) linhas.push(`Semana: ${esc(carga)}.`);
    const prop = d.propostas[0];
    let propostaHtml = '';
    if(prop){
      propostaHtml = `<br><br><b>Proposta para hoje:</b> ${esc(prop.p.para)}.` +
        (prop.estado === 'aplicado'
          ? botoes([{ rotulo:'Desfazer ajuste de hoje', onclick:`mt352DecidirCarga('${js(prop.p.id)}','desfazer')` }])
          : botoes([
              { rotulo:'Aplicar ajuste de hoje', primario:true, onclick:`mt352DecidirCarga('${js(prop.p.id)}','aplicar')` },
              { rotulo:'Agora não', onclick:`mt352DecidirCarga('${js(prop.p.id)}','ignorar')` }
            ]));
    }
    return `Sobre hoje: <b>${esc(P.titulo)}</b>. ${esc(P.txt)}` +
      (motivos.length ? `<br><br><b>Base nos seus registros:</b><br>${motivos.map(m => `• ${esc(m)}`).join('<br>')}` : '') +
      (linhas.length ? `<br><br>${linhas.join('<br>')}` : '') +
      propostaHtml +
      `<br><br>Quer que eu explique, adapte ou só confirme a carga?` +
      botoes(mt352AtalhosProntidao(P).map(a => ({ rotulo:a.rotulo, onclick:`mt352Atalho('${a.id}')` })));
  }
  function esperarAssentar(inicio, pronto){
    const modal = document.getElementById('modal-back');
    if(!modal || !modal.classList.contains('on')) return;
    const digitando = (typeof maThread !== 'undefined' && maThread || []).some(m => m.typing || m.working);
    const passou = Date.now() - inicio;
    if((!digitando && passou >= 1650) || passou >= 8000){ pronto(); return; }
    setTimeout(() => esperarAssentar(inicio, pronto), 120);
  }
  window.mt352ConversarProntidao = function(){
    const d = dadosHoje();
    const id = mt352ProntidaoId(d.P, Date.now(), treinoTexto(d.th));
    ctxGravar({ topico:'prontidao', nivel:d.P.nivel, titulo:d.P.titulo, motivos:d.P.motivos || [] });
    let anterior = null;
    try{ if(typeof maLoadThread === 'function') anterior = maLoadThread(); }catch(e){}
    if(typeof openAssistant === 'function') openAssistant();
    esperarAssentar(Date.now(), () => {
      // Aviso proativo pendente faz openAssistant zerar a thread; pelo card, a conversa
      // anterior volta na frente do aviso em vez de sumir.
      if(anterior && anterior.length){
        const chave = m => `${m.who}|${m.txt || ''}|${m.ctxId || ''}`;
        const atuais = new Set((maThread || []).map(chave));
        const faltando = anterior.filter(m => !atuais.has(chave(m)));
        if(faltando.length) maThread = [...faltando, ...(maThread || [])];
      }
      if((maThread || []).some(m => m.ctxId === id)){
        if(typeof maRefreshThread === 'function') maRefreshThread();
        return;
      }
      perguntaUsuario('Quero conversar sobre a prontidão de hoje');
      responder(htmlContextoProntidao(dadosHoje()), { direto:true, ctxId:id });
    });
  };
  window.mt352DecidirCarga = function(id, acao){
    let atual = null;
    try{ atual = (typeof ccPropostas === 'function' ? ccPropostas() : []).find(p => p.id === id); }catch(e){}
    if(!atual){ responder('Essa proposta não vale mais para o treino de hoje, então não alterei nada.'); return; }
    if(typeof ccDecide === 'function') ccDecide(id, acao);
    if(acao === 'aplicar') ultimaAcao352 = { tipo:'carga', id, em:Date.now(), expiraEm:Date.now() + 12 * 3600000 };
    if(acao === 'desfazer') ultimaAcao352 = null;
    responder(acao === 'aplicar'
      ? 'Ajuste aplicado só para hoje. Se mudar de ideia, diga <b>desfazer</b> ou use o botão do cartão.'
      : acao === 'desfazer' ? 'Desfeito: o treino de hoje voltou ao plano original.'
      : 'Combinado: mantive o treino como estava.');
  };

  // ---------- 2/3. Assistente contextual, explicação e resumo acionável ----------
  function progNomes(prog, chave){
    return ((prog && prog.lista) || []).filter(x => x.k === chave).map(x => x.nome || x.name || x.id).filter(Boolean);
  }
  function respostaPorque(d){
    const motivos = (d.P.motivos || []);
    return `<b>${esc(d.P.titulo)}</b> porque ` +
      (motivos.length ? motivos.map(m => esc(m)).join('; ') + '.' : 'nenhum registro recente pede cautela.') +
      (d.ciclo ? `<br><br>O ciclo está em <b>${esc(d.ciclo.nome)}</b> (semana ${cicloSemana(d.ciclo)} de 4).` : '') +
      `<br><br>Isso é leitura dos registros. Se o corpo disser outra coisa hoje, ele manda mais que a regra.`;
  }
  function respostaSubir(d, soUltimo){
    const prontos = progNomes(d.prog, 'subir');
    if(d.P.nivel !== 'boa'){
      return `Hoje eu <b>não subiria</b>${soUltimo ? ', nem só no último exercício' : ''}. A prontidão está em <b>${esc(d.P.titulo)}</b>` +
        ((d.P.motivos || [])[0] ? ` (${esc(d.P.motivos[0])})` : '') +
        `. Mantenha a carga, busque execução limpa e deixe a subida para o próximo treino em que a prontidão estiver boa.`;
    }
    if(prontos.length){
      return `Pode subir nos exercícios que fecharam o critério: <b>${esc(prontos.slice(0, 4).join(', '))}</b>. ` +
        `Suba o menor incremento disponível e mantenha a faixa de repetições; a janela de registro mostra o valor sugerido de cada um.` +
        botoes([{ rotulo:'Ver progressão das cargas', onclick:'mt352AbrirProgressao()' }]);
    }
    return 'A prontidão está boa, mas nenhum exercício fechou ainda o critério de subida nos registros. Faça o treino normal e tente fechar o topo da faixa com boa execução; quando fechar, eu nomeio onde subir.';
  }
  function respostaAdaptar(d){
    const prop = d.propostas[0];
    if(prop && prop.estado === 'proposta'){
      return `Minha proposta para hoje é: <b>${esc(prop.p.para)}</b>.<br><br>Motivo: ${esc(prop.p.titulo || '')}. ` +
        `Nada muda sem você aceitar, e dá para desfazer depois.` +
        botoes([
          { rotulo:'Aplicar ajuste de hoje', primario:true, onclick:`mt352DecidirCarga('${js(prop.p.id)}','aplicar')` },
          { rotulo:'Agora não', onclick:`mt352DecidirCarga('${js(prop.p.id)}','ignorar')` }
        ]);
    }
    if(prop && prop.estado === 'aplicado')
      return `O ajuste de hoje já está aplicado: <b>${esc(prop.p.para)}</b>.` +
        botoes([{ rotulo:'Desfazer ajuste', onclick:`mt352DecidirCarga('${js(prop.p.id)}','desfazer')` }]);
    if(d.P.nivel === 'leve')
      return 'Para hoje: use o esforço mais baixo da faixa, pare 2–3 repetições antes da falha e corte a última série dos acessórios se o corpo pedir. Descansar também é escolha válida. Se for cansaço ou dor novos, registre para o plano se adaptar de verdade.' +
        botoes([
          { rotulo:'Registrar cansaço', onclick:"mt352Registrar('cansado')" },
          { rotulo:'Registrar dor', onclick:"mt352Registrar('dor')" }
        ]);
    if(d.P.nivel === 'manter')
      return 'Adaptação de hoje é simples: mesmo treino, mesmas cargas, sem tentar recorde. Se as primeiras séries pesarem mais que o normal, reduza cerca de 5% e priorize execução. Na semana leve do ciclo, isso é o objetivo — consolidar, não provar força.';
    return 'Hoje não precisa adaptar: siga o plano. Se algum exercício estiver fácil no topo da faixa, a progressão aparece na janela de registro.';
  }
  window.mt352AbrirProgressao = function(){
    if(typeof openProgressaoCargas === 'function') openProgressaoCargas();
  };
  window.mt352Registrar = function(tipo){
    perguntaUsuario(tipo === 'dor' ? 'Estou com dor' : 'Estou cansado');
    let r = null;
    try{ r = (typeof maTryCommand === 'function') ? maTryCommand(tipo === 'dor' ? 'estou com dor' : 'estou cansado') : null; }catch(e){}
    responder((r && r.msg) || 'Registrado. Se persistir, procure um profissional de saúde.');
  };
  window.mt352Atalho = function(id){
    const rotulos = {
      porque:'Por que manter?', subir:'Posso subir a carga?', adaptar:'Como adapto hoje?',
      cansado_dor:'Estou cansado ou com dor', carga_semana:'Ver carga da semana',
      treino_hoje:'O que eu faço hoje?', resumo:'Resumo do treinador', explicar:'Explica a decisão'
    };
    if(id === 'carga_semana'){ window.mt352CargaSemana(); return; }
    perguntaUsuario(rotulos[id] || id);
    const d = dadosHoje();
    ctxGravar({ topico:'prontidao', nivel:d.P.nivel, titulo:d.P.titulo, motivos:d.P.motivos || [] });
    if(id === 'porque') responder(respostaPorque(d));
    else if(id === 'subir') responder(respostaSubir(d, false));
    else if(id === 'adaptar') responder(respostaAdaptar(d));
    else if(id === 'cansado_dor'){
      responder('Sinto muito. Para adaptar do jeito certo, me diga qual dos dois é — dor muda o plano de outro jeito que cansaço, e dor persistente pede profissional de saúde.' +
        botoes([
          { rotulo:'É cansaço', onclick:"mt352Registrar('cansado')" },
          { rotulo:'É dor', onclick:"mt352Registrar('dor')" }
        ]), { direto:true });
    }
    else if(id === 'treino_hoje') responder(respostaTreinoHoje(d));
    else if(id === 'resumo') responder(htmlResumoTreinador(), { direto:true });
    else if(id === 'explicar') responder(htmlExplicarDecisao(d), { direto:true });
  };
  function respostaTreinoHoje(d){
    const treino = treinoTexto(d.th);
    if(!treino) return 'Hoje não há treino no plano — é dia de descanso. Se quiser se mexer, uma caminhada leve conta sem atrapalhar a recuperação.';
    return `Hoje é <b>${esc(treino)}</b>. Prontidão: <b>${esc(d.P.titulo)}</b>. ${esc(d.P.txt)}` +
      botoes([
        { rotulo:'Abrir treino de hoje', primario:true, onclick:"mt352AbrirTreinoHoje()" },
        { rotulo:'Como adapto hoje?', onclick:"mt352Atalho('adaptar')" }
      ]);
  }
  window.mt352AbrirTreinoHoje = function(){
    if(typeof closeAssistant === 'function') closeAssistant();
    if(typeof goTab === 'function') goTab('sessions');
  };
  function diagnosticoMusculacao(){
    const mod = liftMod();
    let diag = null;
    try{ if(typeof mt34DiagnosticoPlano === 'function') diag = mt34DiagnosticoPlano(); }catch(e){}
    const delt = mod && mod.plan ? mt352DeltoideVolume(mod.plan.workouts) : { anterior:0, lateral:0, posterior:0 };
    const falhas = (typeof state !== 'undefined' && state.exFalhas || [])
      .filter(f => +f.at >= Date.now() - 28 * 86400000);
    const porMotivo = {};
    falhas.forEach(f => { const k = f.motivo || 'sem motivo'; porMotivo[k] = (porMotivo[k] || 0) + 1; });
    let prog = null; try{ if(typeof mtProgResumo === 'function') prog = mtProgResumo(); }catch(e){}
    const hist7 = mod ? (mod.history || []).filter(h => +h.at >= Date.now() - 7 * 86400000).length : 0;
    const hist28 = mod ? (mod.history || []).filter(h => +h.at >= Date.now() - 28 * 86400000).length : 0;
    const diasPlano = mod && mod.setup ? (+mod.setup.days || 0) : 0;
    return { mod, diag, delt, falhas, porMotivo, prog, hist7, hist28, diasPlano };
  }
  function candidatoProgressaoCasa(){
    const mod = liftMod(), setup = liftSetup();
    if(!mod || !mod.plan || !setup || setup.equip === 'academia') return null;
    if(prontidaoNivel() !== 'boa') return null;
    for(const w of (mod.plan.workouts || [])){
      for(const ex of (w.exercises || [])){
        const prox = mt352ProximaVariacao(ex.id, setup);
        if(!prox) continue;
        const recusas = (state.rc352ProgRecusas || {})[ex.id + '>' + prox.para] || 0;
        if(Date.now() < recusas) continue;
        const dorRecente = (state.exFalhas || []).some(f => f.exId === ex.id && f.motivo === 'dor' &&
          +f.at >= Date.now() - 14 * 86400000);
        if(dorRecente) continue;
        const registros = (state.progress || {})[ex.id] || [];
        if(mt352Dominio(registros, ex.reps, +ex.sets || 0)) return { ex, prox };
      }
    }
    return null;
  }
  function htmlResumoTreinador(){
    const x = diagnosticoMusculacao(), d = dadosHoje();
    if(!x.mod || !x.mod.plan)
      return 'Ainda não há plano de musculação para resumir. Quando você montar o plano e registrar treinos, eu passo a acompanhar aderência, equilíbrio e progressão daqui.';
    const linhas = [];
    linhas.push(`Aderência: <b>${x.hist7}</b> musculação(ões) nos últimos 7 dias` +
      (x.diasPlano ? ` para um plano de <b>${x.diasPlano}x/semana</b>` : '') +
      ` · <b>${x.hist28}</b> em 28 dias.`);
    if(x.diag){
      if(x.diag.razaoEmpurrarPuxar != null)
        linhas.push(`Equilíbrio do plano: empurrar:puxar em <b>${fmt(x.diag.razaoEmpurrarPuxar)}</b> ` +
          `(${fmt(x.diag.empurrar)} × ${fmt(x.diag.puxar)} séries ponderadas).`);
      if(x.diag.razaoQuadPost != null)
        linhas.push(`Quadríceps:posteriores em <b>${fmt(x.diag.razaoQuadPost)}</b> ` +
          `(${fmt(x.diag.quadriceps)} × ${fmt(x.diag.posteriores)}).`);
      if((x.diag.zerados || []).length)
        linhas.push(`Sem volume direto no plano: <b>${esc(x.diag.zerados.join(', '))}</b>.`);
    }
    linhas.push(`Deltoide no plano (leitura separada, sem mudar a contagem do mapa): anterior <b>${fmt(x.delt.anterior)}</b>, ` +
      `lateral <b>${fmt(x.delt.lateral)}</b>, posterior <b>${fmt(x.delt.posterior)}</b> séries ponderadas.`);
    const subir = progNomes(x.prog, 'subir'), rever = progNomes(x.prog, 'rever'), aliviar = progNomes(x.prog, 'aliviar');
    if(subir.length) linhas.push(`Prontos para subir: <b>${esc(subir.slice(0, 4).join(', '))}</b>.`);
    if(rever.length) linhas.push(`Parados há semanas: <b>${esc(rever.slice(0, 4).join(', '))}</b>.`);
    if(aliviar.length) linhas.push(`Para segurar hoje: <b>${esc(aliviar.slice(0, 4).join(', '))}</b>.`);
    if(x.falhas.length){
      const motivos = Object.entries(x.porMotivo).sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${k}: ${n}`).join(' · ');
      linhas.push(`Falhas/pulados em 28 dias: <b>${x.falhas.length}</b> (${esc(motivos)}).`);
    }
    const carga = cargaTexto(d.motor);
    if(carga) linhas.push(`Semana: ${esc(carga)}.`);
    // Um ajuste principal por vez, na ordem: dor > carga do dia > progressão em casa > equilíbrio > estagnação.
    let ajuste = '', botoesAjuste = [];
    const dorN = x.porMotivo.dor || 0;
    const cand = candidatoProgressaoCasa();
    if(dorN >= 2){
      ajuste = `Próximo ajuste: tratar a dor repetida (${dorN} registros em 28 dias) antes de pensar em carga. ` +
        `A proposta de troca segura aparece no treino; se a dor persistir, procure um profissional de saúde.`;
      botoesAjuste = [{ rotulo:'Abrir treino', onclick:'mt352AbrirTreinoHoje()' }];
    } else if(d.propostas[0] && d.propostas[0].estado === 'proposta'){
      ajuste = `Próximo ajuste: ${esc(d.propostas[0].p.para)}.`;
      botoesAjuste = [
        { rotulo:'Aplicar ajuste de hoje', primario:true, onclick:`mt352DecidirCarga('${js(d.propostas[0].p.id)}','aplicar')` },
        { rotulo:'Agora não', onclick:`mt352DecidirCarga('${js(d.propostas[0].p.id)}','ignorar')` }
      ];
    } else if(cand){
      ajuste = `Próximo ajuste: <b>${esc(cand.ex.name)}</b> fechou o topo da faixa em 2 sessões. ` +
        `Proponho progredir para <b>${esc(cand.prox.nome)}</b> (${esc(cand.prox.reps)} repetições), mantendo séries e descanso.`;
      botoesAjuste = [
        { rotulo:'Aceitar progressão', primario:true, onclick:`mt352ProgAceitar('${js(cand.ex.id)}','${js(cand.prox.para)}')` },
        { rotulo:'Agora não', onclick:`mt352ProgRecusar('${js(cand.ex.id)}','${js(cand.prox.para)}')` }
      ];
    } else if(x.diag && ((x.diag.razaoEmpurrarPuxar || 0) >= 1.4 || (x.diag.razaoQuadPost || 0) >= 1.7)){
      ajuste = 'Próximo ajuste: equilibrar o plano com uma troca concreta. A proposta com aceite/recusa fica no topo da tela de Treinos; nada muda sem você aceitar.';
      botoesAjuste = [{ rotulo:'Ver proposta em Treinos', onclick:'mt352AbrirTreinoHoje()' }];
    } else if(rever.length){
      ajuste = `Próximo ajuste: rever <b>${esc(rever[0])}</b>, parado há semanas — carga, execução ou troca de variação.`;
      botoesAjuste = [{ rotulo:'Ver progressão das cargas', onclick:'mt352AbrirProgressao()' }];
    } else {
      ajuste = 'Próximo ajuste: nenhum agora. Mantenha o plano e registre esforço e séries; é isso que deixa a próxima decisão precisa.';
    }
    ctxGravar({ topico:'semana' });
    return `<b>Resumo do treinador</b><br><br>${linhas.map(l => `• ${l}`).join('<br>')}` +
      `<br><br>${ajuste}` + (botoesAjuste.length ? botoes(botoesAjuste) : '') +
      `<br><br><i>Leitura por regras locais dos seus registros — não é IA generativa nem avaliação médica.</i>`;
  }
  window.mt352ResumoTreinador = function(comPergunta){
    if(comPergunta) perguntaUsuario('Resumo do treinador');
    responder(htmlResumoTreinador(), { direto:true });
  };
  function htmlExplicarDecisao(d){
    const x = diagnosticoMusculacao();
    const dados = [];
    dados.push(`Prontidão: <b>${esc(d.P.titulo)}</b>` +
      ((d.P.motivos || []).length ? ` — ${d.P.motivos.map(m => esc(m)).join('; ')}` : ''));
    if(d.ciclo) dados.push(`Ciclo: ${esc(d.ciclo.nome)}, semana ${cicloSemana(d.ciclo)} de 4.`);
    const carga = cargaTexto(d.motor); if(carga) dados.push(`Semana: ${esc(carga)}.`);
    if(x.diag && x.diag.razaoEmpurrarPuxar != null)
      dados.push(`Plano: empurrar:puxar ${fmt(x.diag.razaoEmpurrarPuxar)}; quadríceps:posteriores ${x.diag.razaoQuadPost == null ? 'sem posterior direto' : fmt(x.diag.razaoQuadPost)}.`);
    if(x.falhas.length) dados.push(`Falhas/pulados em 28 dias: ${x.falhas.length}.`);
    const subir = progNomes(x.prog, 'subir'), rever = progNomes(x.prog, 'rever');
    if(subir.length) dados.push(`Prontos para subir: ${esc(subir.slice(0, 3).join(', '))}.`);
    if(rever.length) dados.push(`Parados: ${esc(rever.slice(0, 3).join(', '))}.`);
    return `<b>Dado real</b><br>${dados.map(l => `• ${l}`).join('<br>')}` +
      `<br><br><b>Recomendação</b><br>${esc(d.P.txt)}` +
      (d.propostas[0] ? `<br>Proposta do dia: ${esc(d.propostas[0].p.para)} (só com seu aceite).` : '') +
      `<br><br>Se um dado estiver faltando ou errado no registro, a decisão muda — me conte o que o app não sabe.`;
  }
  function limparFato(tipo){
    try{
      const u = uid(); if(!u) return;
      const k = 'mt_vetor_mem_' + u;
      const lista = JSON.parse(localStorage.getItem(k) || '[]');
      if(Array.isArray(lista))
        localStorage.setItem(k, JSON.stringify(lista.filter(f => f && f.tipo !== tipo)));
    }catch(e){}
  }
  function respostaAmanha(){
    const di = ((typeof getDayIdx === 'function' ? getDayIdx() : 1) % 7) + 1;
    const achados = [];
    ['lift','run'].forEach(m => {
      const mod = state.modules[m];
      const w = mod && mod.plan && (mod.plan.workouts || []).find(x => x.dayIdx === di);
      if(w) achados.push(treinoTexto({ mod:m, w }));
    });
    return achados.length
      ? `Amanhã no plano: <b>${esc(achados.join(' + '))}</b>. A prontidão de amanhã eu leio com os registros até lá — hoje vale a de hoje.`
      : 'Amanhã é descanso no plano. Se hoje for dia de treino, capriche no registro: é ele que alimenta a leitura de amanhã.';
  }
  function respostaTrocarContexto(ctx){
    const exId = ctx && ctx.exercicioId;
    const achado = exId ? exPlano(exId) : null;
    if(!achado)
      return 'Trocar qual exercício? Me diga o nome (ex.: “trocar o supino”) ou abra o treino e use o botão de troca no cartão — lá eu mostro alternativas do mesmo grupo e equipamento.' +
        botoes([{ rotulo:'Abrir treino de hoje', onclick:'mt352AbrirTreinoHoje()' }]);
    return `Para trocar <b>${esc(achado.ex.name)}</b> sem perder séries e descanso, abra a troca no cartão dele: eu listo alternativas do mesmo grupo, padrão e equipamento que você tem.` +
      botoes([{ rotulo:'Abrir treino', onclick:'mt352AbrirTreinoHoje()' }]);
  }
  function desfazerUltima(){
    if(mt352PropostaExpirada(ultimaAcao352))
      return 'Não tenho uma ação recente minha para desfazer aqui. Ajustes do dia também têm botão Desfazer no cartão da tela inicial.';
    if(ultimaAcao352.tipo === 'carga'){
      const id = ultimaAcao352.id; ultimaAcao352 = null;
      if(typeof ccDecide === 'function') ccDecide(id, 'desfazer');
      return 'Desfeito: o ajuste de hoje saiu e o treino voltou ao plano original.';
    }
    if(ultimaAcao352.tipo === 'progressao'){
      const a = ultimaAcao352; ultimaAcao352 = null;
      if(typeof unpinExercise === 'function') unpinExercise(a.paraId);
      const volta = exPlano(a.deId);
      if(volta && a.repsAntigas) volta.ex.reps = a.repsAntigas;
      if(typeof saveData === 'function') saveData();
      return `Desfeito: voltei para <b>${esc(a.deNome)}</b> na faixa anterior.`;
    }
    return 'Não tenho uma ação recente minha para desfazer aqui.';
  }

  function reconhecidoAntigo(txt){
    try{ if(typeof maInterpret === 'function' && maInterpret(txt)) return true; }catch(e){}
    try{ if(typeof MT31 !== 'undefined' && MT31.intencao(txt)) return true; }catch(e){}
    try{ if(typeof MT32_VETOR !== 'undefined' && MT32_VETOR.followUp(txt, {})) return true; }catch(e){}
    try{ if(typeof MT32_VETOR !== 'undefined' && MT32_VETOR.parseSerie(txt)) return true; }catch(e){}
    try{ if(typeof maSmallTalk === 'function' && maSmallTalk(txt)) return true; }catch(e){}
    const t = mt352Norm(txt);
    // Comandos que o fluxo antigo executa e esta camada não deve roubar.
    if(/\b(kg|km|min|minutos|peso|corri|caminhei|pedalei|natacao|sugestao|equipamento|cronograma|prova|voltar ao normal|como fazer|video|registrar|anota|marquei|fiz)\b/.test(t)) return true;
    if(/\d/.test(t)) return true;
    return false;
  }
  if(typeof maAskText === 'function'){
    const _ask352 = maAskText;
    window.maAskText = maAskText = function(){
      const inp = document.getElementById('ma-input');
      const txt = inp ? inp.value.trim() : '';
      if(!txt) return _ask352.apply(this, arguments);
      let legadoPendente = false;
      try{ legadoPendente = typeof maPending !== 'undefined' && !!maPending; }catch(e){}
      if(legadoPendente) return _ask352.apply(this, arguments);
      const ctx = ctxLer();
      const c = mt352Classificar(txt, ctx);
      const consumir = () => { inp.value = ''; perguntaUsuario(txt); };
      if(c){
        if(c.tipo === 'dor_regiao' || c.tipo === 'cansado_slang'){
          inp.value = c.tipo === 'dor_regiao' ? `estou com dor no ${c.regiao}` : 'estou cansado';
          return _ask352.apply(this, arguments);
        }
        if(c.tipo === 'pular_hoje' || c.tipo === 'remarcar_amanha'){
          inp.value = c.tipo === 'pular_hoje' ? 'pular o treino de hoje' : 'remarcar o treino de hoje para amanhã';
          return _ask352.apply(this, arguments);
        }
        consumir();
        const d = dadosHoje();
        if(c.tipo === 'resolucao'){
          limparFato(c.fato);
          responder(c.fato === 'dor'
            ? 'Que bom que passou. Apaguei o fato de dor da minha memória local para não renovar o alerta. Se voltar, me conte na hora e a gente adapta.'
            : 'Ótimo — apaguei o fato de cansaço da minha memória local. A prontidão passa a ler só os registros recentes.');
        }
        else if(c.tipo === 'desfazer') responder(desfazerUltima(), { direto:true });
        else if(c.tipo === 'explicar') responder(htmlExplicarDecisao(d), { direto:true });
        else if(c.tipo === 'explicar_sem_contexto')
          responder('Explicar o quê, exatamente? Posso abrir a base da prontidão de hoje, do resumo da semana ou de uma carga específica.' +
            botoes([
              { rotulo:'Prontidão de hoje', onclick:"mt352Atalho('explicar')" },
              { rotulo:'Resumo do treinador', onclick:"mt352Atalho('resumo')" },
              { rotulo:'Posso subir a carga?', onclick:"mt352Atalho('subir')" }
            ]), { direto:true });
        else if(c.tipo === 'resumo_treinador') responder(htmlResumoTreinador(), { direto:true });
        else if(c.tipo === 'deltoide'){
          const x = diagnosticoMusculacao();
          ctxGravar({ topico:'deltoide' });
          responder(`No plano da semana, o deltoide fica assim (leitura separada; o mapa continua contando o deltoide inteiro): ` +
            `anterior <b>${fmt(x.delt.anterior)}</b>, lateral <b>${fmt(x.delt.lateral)}</b>, posterior <b>${fmt(x.delt.posterior)}</b> séries ponderadas.` +
            (x.delt.posterior === 0
              ? '<br><br>Posterior está zerado: é a parte que mais costuma faltar. Face pull, elevação posterior ou remada entram como proposta de equilíbrio em Treinos, sem trocar nada sozinho.'
              : '<br><br>As três partes têm algum volume. Desenvolvimento conta anterior como principal e lateral como secundário; elevação Y conta só como apoio do posterior.'));
        }
        else if(c.tipo === 'equipamentos'){
          const setup = liftSetup();
          const ce = setup && setup.casaEquip;
          responder(ce
            ? `Seu cadastro de casa/halteres está assim: barra fixa <b>${ce.barra ? 'sim' : 'não'}</b>, banco/mesa firme <b>${ce.banco ? 'sim' : 'não'}</b>, paralelas <b>${ce.paralelas ? 'sim' : 'não'}</b>. Plano novo, troca e proposta respeitam isso. Para mudar, recrie o plano em Perfil ou aceite o cartão de equipamentos em Treinos.`
            : 'Ainda não tenho seu cadastro de barra fixa, banco/mesa e paralelas. Sem essa resposta, não mudo seu plano atual. Ao recriar o plano em casa/halteres, a pergunta aparece; em Treinos também pode surgir um cartão opcional para informar e remontar com seu aceite.');
        }
        else if(c.tipo === 'progressao_casa'){
          const cand = candidatoProgressaoCasa();
          responder(cand
            ? `<b>${esc(cand.ex.name)}</b> fechou o topo da faixa em 2 sessões. Proponho <b>${esc(cand.prox.nome)}</b> (${esc(cand.prox.reps)} repetições), mantendo séries e descanso.` +
              botoes([
                { rotulo:'Aceitar progressão', primario:true, onclick:`mt352ProgAceitar('${js(cand.ex.id)}','${js(cand.prox.para)}')` },
                { rotulo:'Agora não', onclick:`mt352ProgRecusar('${js(cand.ex.id)}','${js(cand.prox.para)}')` }
              ])
            : 'Progressão em casa aqui é por variação nomeada: quando você fecha o topo da faixa em 2 sessões com boa execução, eu proponho o próximo degrau que seu equipamento permite (ex.: flexão com mãos elevadas → flexão → pés elevados → arqueiro). Hoje nenhum exercício do plano fechou esse critério, ou a prontidão pede segurar.', { direto:!!cand });
        }
        else if(c.tipo === 'treino_hoje'){
          ctxGravar({ topico:'prontidao', nivel:d.P.nivel, titulo:d.P.titulo, motivos:d.P.motivos || [] });
          responder(respostaTreinoHoje(d), { direto:true });
        }
        else if(c.tipo === 'subir_ultimo') responder(respostaSubir(d, true));
        else if(c.tipo === 'subir_contexto') responder(respostaSubir(d, false));
        else if(c.tipo === 'amanha') responder(respostaAmanha());
        else if(c.tipo === 'trocar_contexto') responder(respostaTrocarContexto(ctx), { direto:true });
        else if(c.tipo === 'adaptar_contexto') responder(respostaAdaptar(d), { direto:true });
        else if(c.tipo === 'series_reps'){
          const treino = treinoTexto(d.th);
          responder(treino
            ? `No treino de hoje (${esc(treino)}), séries e repetições estão no cartão de cada exercício. Regra prática: feche a faixa com 1–2 repetições de reserva; se fechar o topo em 2 sessões, é sinal de subir carga ou variação.`
            : 'Hoje é descanso no plano. Nos dias de treino, séries e faixa de repetições ficam no cartão de cada exercício.');
        }
        else if(c.tipo === 'grupo_contexto'){
          const x = diagnosticoMusculacao();
          responder(`Sobre <b>${esc(c.grupo)}</b>: no diagnóstico do plano eu olho volume semanal, equilíbrio empurrar:puxar e quadríceps:posteriores, falhas e estagnação juntos — um grupo isolado engana. Quer o resumo completo?` +
            botoes([{ rotulo:'Resumo do treinador', onclick:"mt352Atalho('resumo')" }]), { direto:true });
        }
        return;
      }
      if(!reconhecidoAntigo(txt) && mt352Norm(txt).split(' ').length >= 3){
        consumir();
        responder('Essa eu ainda não sei responder direito — sou regras e contexto local, não uma IA generativa. Para não te deixar no vazio, um destes caminhos resolve a maioria dos casos:' +
          botoes([
            { rotulo:'Treino de hoje', onclick:"mt352Atalho('treino_hoje')" },
            { rotulo:'Posso subir a carga?', onclick:"mt352Atalho('subir')" },
            { rotulo:'Resumo do treinador', onclick:"mt352Atalho('resumo')" }
          ]), { direto:true });
        return;
      }
      return _ask352.apply(this, arguments);
    };
  }
  function posProcesso352(){
    try{
      const sugs = document.getElementById('ma-sugs'); if(!sugs) return;
      const resumos = [...sugs.querySelectorAll('button')]
        .filter(b => b.textContent.trim() === 'Resumo da semana');
      if(resumos.length > 1){
        const manter = resumos.find(b => /vetor32Acao/.test(b.getAttribute('onclick') || '')) || resumos[resumos.length - 1];
        resumos.forEach(b => { if(b !== manter) b.remove(); });
      }
      const temSimNao = [...sugs.querySelectorAll('button')]
        .some(b => /^(Sim|Não)/.test(b.textContent.trim()));
      if(!temSimNao && !sugs.querySelector('.mt352-chip')){
        sugs.insertAdjacentHTML('afterbegin',
          `<button class="btn btn-ghost mt352-chip" style="padding:7px 12px;font-size:12px;white-space:nowrap;flex-shrink:0;border-color:var(--primary)" onclick="mt352ResumoTreinador(true)">Resumo do treinador</button>`);
      }
    }catch(e){}
  }
  ['renderAssistant','maRefreshThread'].forEach(nome => {
    if(typeof window[nome] === 'function'){
      const _f = window[nome];
      window[nome] = function(){ const r = _f.apply(this, arguments); posProcesso352(); return r; };
      if(nome === 'renderAssistant') renderAssistant = window[nome];
      if(nome === 'maRefreshThread') maRefreshThread = window[nome];
    }
  });

  // ---------- P5: pergunta de equipamentos, filtro e propostas compatíveis ----------
  function equipSelecionadoSetup(){
    return (typeof readOpt === 'function' && readOpt('lift-equip')) || 'academia';
  }
  function injetaCasaEquip(){
    const grid = document.getElementById('lift-equip');
    if(!grid || document.getElementById('mt352-casa-equip')) { sincronizaCasaEquip(); return; }
    const campo = grid.closest('.field'); if(!campo) return;
    campo.insertAdjacentHTML('beforeend', `
      <div id="mt352-casa-equip" class="mt352-casa" data-wz="2">
        <b>Em casa, o que você realmente tem?</b>
        <p>Marque só o que existe. Sem marcar, o plano não pressupõe barra fixa, banco/mesa nem paralelas.</p>
        <label><input type="checkbox" data-casa="barra"> Barra fixa</label>
        <label><input type="checkbox" data-casa="banco"> Banco, mesa ou cadeira firme</label>
        <label><input type="checkbox" data-casa="paralelas"> Paralelas</label>
        <small id="mt352-casa-nota"></small>
      </div>`);
    sincronizaCasaEquip();
  }
  function sincronizaCasaEquip(){
    const box = document.getElementById('mt352-casa-equip'); if(!box) return;
    const equip = equipSelecionadoSetup();
    const modalidade = (typeof readOpt === 'function' && readOpt('lift-modalidade')) || 'musculacao';
    const mostra = (equip === 'casa' || equip === 'halteres' || equip === 'basico') && modalidade !== 'calistenia';
    box.style.display = mostra ? '' : 'none';
    if(!mostra) return;
    if(!box._mt352Preenchido){
      const setup = liftSetup();
      const nota = document.getElementById('mt352-casa-nota');
      if(setup && setup.casaEquip){
        box.querySelectorAll('input[data-casa]').forEach(i => { i.checked = !!setup.casaEquip[i.dataset.casa]; });
      } else if(setup && (setup.equip === 'casa' || setup.equip === 'halteres' || setup.equip === 'basico')){
        box.querySelectorAll('input[data-casa]').forEach(i => { i.checked = true; });
        if(nota) nota.textContent = 'Marcamos como estava no plano antigo. Desmarque o que você não tem antes de recriar.';
      } else if(nota) {
        nota.textContent = 'Sem barra fixa, puxar vertical fica limitado: remada com toalha/mochila e superman seguram as costas, sem inventar equipamento.';
      }
      box._mt352Preenchido = true;
    }
  }
  function lerCasaEquip(){
    const box = document.getElementById('mt352-casa-equip');
    if(!box) return null;
    const out = { barra:false, banco:false, paralelas:false };
    box.querySelectorAll('input[data-casa]').forEach(i => { out[i.dataset.casa] = !!i.checked; });
    return out;
  }
  if(typeof mtGancho === 'function'){
    mtGancho('openSetupScreen', {
      antes(m){ if(m === 'lift') injetaCasaEquip(); },
      depois(m){ if(m === 'lift') setTimeout(() => { injetaCasaEquip(); sincronizaCasaEquip(); }, 80); }
    });
    mtGancho('showScreen', { depois(id){
      if(id === 'scr-setup-lift') setTimeout(() => { injetaCasaEquip(); sincronizaCasaEquip(); }, 40);
    }});
  }
  document.addEventListener('click', ev => {
    if(ev.target.closest && ev.target.closest('#lift-equip, #lift-modalidade'))
      setTimeout(sincronizaCasaEquip, 40);
  }, true);
  try{ injetaCasaEquip(); }catch(e){}

  if(typeof window.generatePlan === 'function'){
    const _gen352 = window.generatePlan;
    window.generatePlan = function(module, setup){
      try{
        if(module === 'lift' && setup && (setup.equip === 'casa' || setup.equip === 'halteres' || setup.equip === 'basico')){
          if(pendenteCasaEquip) setup.casaEquip = pendenteCasaEquip;
          if(setup.casaEquip) setup.rc352Treino = true;
        }
      }catch(e){}
      return _gen352.apply(this, arguments);
    };
  }
  if(typeof window.finishSetup === 'function'){
    const _finish352 = window.finishSetup;
    window.finishSetup = function(m){
      pendenteCasaEquip = null;
      try{
        if(m === 'lift'){
          const equip = equipSelecionadoSetup();
          if(equip === 'casa' || equip === 'halteres' || equip === 'basico')
            pendenteCasaEquip = lerCasaEquip();
        }
      }catch(e){}
      try{ return _finish352.apply(this, arguments); }
      finally{
        try{
          const setup = liftSetup();
          if(m === 'lift' && setup && pendenteCasaEquip){
            setup.casaEquip = pendenteCasaEquip; setup.rc352Treino = true;
            const mod = liftMod(); if(mod) delete mod.antesAdapt;
            if(typeof saveData === 'function') saveData();
          }
        }catch(e){}
        pendenteCasaEquip = null;
      }
    };
  }
  if(typeof window.buildLiftExercises === 'function'){
    const _build352 = window.buildLiftExercises;
    window.buildLiftExercises = function(parts, setup, opts){
      const lista = _build352.apply(this, arguments);
      try{
        return mt352FiltrarDia(lista, EX_BANK, setup, {
          usadosSemana: opts && opts.usadosSemana,
          papelDe: typeof exPapel === 'function' ? (e => exPapel(e, e.part)) : null,
          podeFazerCom: typeof podeFazerCom === 'function' ? podeFazerCom : null
        });
      }catch(e){ return lista; }
    };
  }
  if(typeof window.podeFazerCom === 'function'){
    const _pode352 = window.podeFazerCom;
    window.podeFazerCom = function(ex, lista){
      lista = lista || [];
      const req = mt352RequisitoCasa(ex);
      if(req.barra && !lista.includes('barrafixa')) return false;
      if(req.banco && !lista.includes('banco')) return false;
      if(req.paralelas && !lista.includes('paralelas')) return false;
      if(req.qualquer.length && !lista.includes('banco') && !lista.includes('barrafixa')) return false;
      return _pode352.apply(this, arguments);
    };
    podeFazerCom = window.podeFazerCom;
  }
  if(typeof window.mtSetupTemEquip === 'function'){
    const _tem352 = window.mtSetupTemEquip;
    window.mtSetupTemEquip = function(e){
      const setup = liftSetup();
      if(setup && setup.casaEquip && (setup.equip === 'casa' || setup.equip === 'halteres' || setup.equip === 'basico')){
        if(e === 'barrafixa') return !!setup.casaEquip.barra;
        if(e === 'banco') return !!setup.casaEquip.banco;
        if(e === 'paralelas') return !!setup.casaEquip.paralelas;
        if(e === 'halteres') return setup.equip === 'halteres' || setup.equip === 'basico';
        return false;
      }
      return _tem352.apply(this, arguments);
    };
  }
  if(typeof window.mtCandidatosTroca === 'function'){
    const _cand352 = window.mtCandidatosTroca;
    window.mtCandidatosTroca = function(w, cur, motivo, setup){
      const r = _cand352.apply(this, arguments);
      try{
        const su = setup || liftSetup();
        if(r && su) Object.keys(r).forEach(k => {
          if(Array.isArray(r[k])) r[k] = r[k].filter(item => mt352PermitidoSetup(item.ex || item, su));
        });
      }catch(e){}
      return r;
    };
  }
  if(typeof window.applyPins === 'function'){
    const _pins352 = window.applyPins;
    window.applyPins = function(w, setup){
      setup = setup || liftSetup() || {};
      const originais = (w && w.pins || []).slice();
      const precisa = originais.some(p => p.reps) || setup.equip === 'custom' || !!setup.casaEquip;
      if(!precisa) return _pins352.apply(this, arguments);
      const aplicaveis = originais.filter(p => {
        const achado = exBanco(p.id);
        return achado && mt352PermitidoSetup(achado.ex, setup) &&
          (setup.equip !== 'custom' || (typeof podeFazerCom === 'function' && podeFazerCom(achado.ex, setup.equipList || [])));
      });
      w.pins = aplicaveis;
      const r = _pins352.call(this, w, setup);
      w.pins = originais.filter(p => !!exBanco(p.id)); // incompatível fica guardado, só não aplica
      aplicaveis.forEach(p => {
        const ex = (w.exercises || []).find(e => e.id === p.id);
        if(ex){ ex.pinned = true; if(p.reps) ex.reps = p.reps; }
      });
      (w.exercises || []).forEach(e => {
        if(!aplicaveis.some(p => p.id === e.id) && originais.some(p => p.id === e.id)) e.pinned = false;
      });
      return r;
    };
    applyPins = window.applyPins;
  }
  function propostaProibidaNaTela(){
    const setup = liftSetup();
    if(!setup || (setup.equip !== 'custom' && !setup.casaEquip)) return;
    const proibidos = [];
    if(typeof EX_BANK !== 'undefined') EX_BANK.forEach(c => (c.items || []).forEach(x => {
      if(!mt352PermitidoSetup(x, setup)) proibidos.push(x.name);
    }));
    document.querySelectorAll('#mt34-equilibrio, #mt34-proposta').forEach(card => {
      if(proibidos.some(nome => card.textContent.includes(nome))) card.remove();
    });
  }
  ['mt34AceitarTroca','mt34AceitarEquilibrio'].forEach(nome => {
    if(typeof window[nome] === 'function'){
      const _f = window[nome];
      window[nome] = function(deId, paraId){
        const destinoId = nome === 'mt34AceitarEquilibrio'
          ? (window.__mt34Proposta && window.__mt34Proposta.paraId) : paraId;
        const achado = destinoId ? exBanco(destinoId) : null;
        const setup = liftSetup();
        if(achado && setup && !mt352PermitidoSetup(achado.ex, setup)){
          if(typeof toast === 'function') toast('Essa troca pede equipamento que você disse não ter. Não apliquei.');
          propostaProibidaNaTela();
          return;
        }
        return _f.apply(this, arguments);
      };
    }
  });
  window.mt352AplicarCasaEquip = function(){
    const mod = liftMod(), setup = liftSetup();
    if(!mod || !setup) return;
    const ce = { barra:false, banco:false, paralelas:false };
    document.querySelectorAll('#mt352-migracao input[data-casa]').forEach(i => { ce[i.dataset.casa] = !!i.checked; });
    setup.casaEquip = ce; setup.rc352Treino = true;
    delete mod.antesAdapt;
    if(typeof regenLiftExercises === 'function') regenLiftExercises();
    if(typeof saveData === 'function') saveData();
    if(typeof toast === 'function')
      toast(ce.barra ? 'Equipamentos salvos e plano remontado com o que você tem.'
        : 'Equipamentos salvos. Sem barra fixa, costas usa remada com toalha/mochila e superman.', 4600);
    if(typeof renderSessions === 'function') renderSessions();
  };
  window.mt352RecusarCasaEquip = function(){
    state.rc352CasaMigracaoAte = Date.now() + 30 * 86400000;
    if(typeof saveData === 'function') saveData();
    const el = document.getElementById('mt352-migracao'); if(el) el.remove();
  };
  function cartaoMigracaoCasa(){
    try{
      const mod = liftMod(), setup = liftSetup();
      if(!mod || !setup || state.active !== 'lift') return;
      if(!(setup.equip === 'casa' || setup.equip === 'halteres' || setup.equip === 'basico')) return;
      if(setup.casaEquip !== undefined && setup.casaEquip !== null) return;
      if(Date.now() < (+state.rc352CasaMigracaoAte || 0)) return;
      if(document.getElementById('mt352-migracao')) return;
      if(document.querySelector('#mt34-equilibrio, #mt34-proposta, .rc32-card')) return;
      const slot = document.getElementById('sess-prestart'); if(!slot) return;
      slot.insertAdjacentHTML('afterend', `
        <div class="card mt352-migracao" id="mt352-migracao">
          <b>Seu treino em casa pressupõe algum equipamento?</b>
          <p>Até aqui, casa/halteres podia incluir barra fixa, banco e paralelas sem perguntar. Marque o que você tem; só remontamos se você confirmar. Sem responder, seu plano atual fica como está.</p>
          <label><input type="checkbox" data-casa="barra" checked> Barra fixa</label>
          <label><input type="checkbox" data-casa="banco" checked> Banco, mesa ou cadeira firme</label>
          <label><input type="checkbox" data-casa="paralelas" checked> Paralelas</label>
          <div class="mt352-acoes">
            <button type="button" class="btn btn-primary" onclick="mt352AplicarCasaEquip()">Salvar e remontar</button>
            <button type="button" class="btn btn-ghost" onclick="mt352RecusarCasaEquip()">Agora não</button>
          </div>
        </div>`);
    }catch(e){}
  }
  if(typeof mtGancho === 'function'){
    mtGancho('renderSessions', { depois(){
      setTimeout(() => { propostaProibidaNaTela(); cartaoMigracaoCasa(); }, 90);
    }});
  }

  // ---------- P6: leitura do deltoide sem tocar placas, toque ou contagens antigas ----------
  if(typeof window.mmMusculosDe === 'function'){
    const _mm352 = window.mmMusculosDe;
    window.mmMusculosDe = function(ex){
      const r = _mm352.apply(this, arguments) || { prim:[], sec:[], est:[] };
      try{ r.deltoides = mt352DeltoidePartes(ex); }catch(e){}
      return r;
    };
    mmMusculosDe = window.mmMusculosDe;
  }
  if(typeof mtGancho === 'function'){
    mtGancho('mmFicha', { depois(){
      try{
        const ficha = document.getElementById('mm-ficha');
        if(!ficha || ficha.querySelector('.mt352-delt')) return;
        if(!/deltoide/i.test(ficha.textContent || '')) return;
        const mod = liftMod();
        const v = mod && mod.plan ? mt352DeltoideVolume(mod.plan.workouts) : null;
        ficha.insertAdjacentHTML('beforeend', `
          <div class="mt352-delt">
            <b>Deltoide em três partes</b>
            <p>Anterior empurra, lateral dá largura e posterior segura postura/puxada. Esta leitura é separada: o mapa e as séries semanais continuam contando o deltoide inteiro, sem placa nova.</p>
            ${v ? `<div><span>Anterior <b>${fmt(v.anterior)}</b></span><span>Lateral <b>${fmt(v.lateral)}</b></span><span>Posterior <b>${fmt(v.posterior)}</b></span></div>
            <small>Séries ponderadas do plano: principal ×1, secundário ×0,5.</small>` : ''}
          </div>`);
      }catch(e){}
    }});
  }

  // ---------- P8: proposta nomeada na dica, aceite/recusa/desfazer ----------
  function propostaProgressao(exId){
    const setup = liftSetup(), achado = exPlano(exId);
    if(!setup || !achado || setup.equip === 'academia') return null;
    if(prontidaoNivel() !== 'boa') return null;
    const prox = mt352ProximaVariacao(exId, setup);
    if(!prox) return null;
    if(Date.now() < ((state.rc352ProgRecusas || {})[exId + '>' + prox.para] || 0)) return null;
    const dorRecente = (state.exFalhas || []).some(f => f.exId === exId && f.motivo === 'dor' &&
      +f.at >= Date.now() - 14 * 86400000);
    if(dorRecente) return null;
    const registros = (state.progress || {})[exId] || [];
    if(!mt352Dominio(registros, achado.ex.reps, +achado.ex.sets || 0)) return null;
    return { ex:achado.ex, prox };
  }
  window.mt352ProgAceitar = function(deId, paraId){
    const achado = exPlano(deId), destino = exBanco(paraId), setup = liftSetup();
    if(!achado || !destino || !setup){ if(typeof toast === 'function') toast('O plano mudou; proposta não aplicada.'); return; }
    if(!mt352PermitidoSetup(destino.ex, setup)){
      if(typeof toast === 'function') toast('A variação pede equipamento que você disse não ter. Não apliquei.');
      return;
    }
    const repsAntigas = achado.ex.reps, deNome = achado.ex.name;
    const opcao = (MT352_PROGRESSAO[deId] || []).find(o => o.para === paraId);
    const repsNovas = opcao ? opcao.reps : achado.ex.reps;
    if(typeof doSwapExercise === 'function') doSwapExercise(deId, paraId, destino.ex.name, destino.ex.sub);
    const novo = exPlano(paraId);
    if(novo){
      novo.ex.reps = repsNovas;
      const pin = (novo.w.pins || []).find(p => p.id === paraId);
      if(pin) pin.reps = repsNovas;
    }
    ultimaAcao352 = { id:`prog-${deId}-${paraId}`, tipo:'progressao', deId, paraId, deNome, repsAntigas,
      em:Date.now(), expiraEm:Date.now() + 7 * 86400000 };
    ctxGravar({ topico:'progressao', exercicioId:paraId, exercicio:destino.ex.name });
    if(typeof saveData === 'function') saveData();
    if(typeof toast === 'function') toast(`Progressão aceita: ${destino.ex.name}, ${repsNovas} repetições. Dá para desfazer com o assistente.`, 4600);
    if(state.ui && state.ui.tab === 'sessions' && typeof renderSessions === 'function') renderSessions();
  };
  window.mt352ProgRecusar = function(deId, paraId){
    state.rc352ProgRecusas = state.rc352ProgRecusas || {};
    state.rc352ProgRecusas[deId + '>' + paraId] = Date.now() + 14 * 86400000;
    if(typeof saveData === 'function') saveData();
    if(typeof toast === 'function') toast('Combinado — mantenho a variação atual e não proponho essa de novo por 14 dias.');
    document.querySelectorAll('.mt352-prog').forEach(el => {
      el.innerHTML = '<p>Progressão recusada por agora. O exercício atual fica como está.</p>';
    });
  };
  if(typeof window.smartProgressionHint === 'function'){
    const _hint352 = window.smartProgressionHint;
    window.smartProgressionHint = function(exId){
      const h = _hint352.apply(this, arguments);
      try{
        if(!h || typeof h.txt !== 'string') return h;
        const texto = mt352Norm(h.txt.replace(/<[^>]+>/g, ' '));
        if(!/(subir|dificultar|variacao mais dificil|pronto para subir)/.test(texto)) return h;
        const p = propostaProgressao(exId);
        if(!p) return h;
        return Object.assign({}, h, { txt:h.txt + `
          <div class="mt352-prog">
            <p><b>Próximo degrau em casa:</b> ${esc(p.prox.nome)} (${esc(p.prox.reps)} repetições), mantendo ${esc(p.ex.sets)} séries e o descanso. Você fechou o topo da faixa em 2 sessões; nada muda sem aceitar.</p>
            <div class="mt352-acoes">
              <button type="button" class="btn btn-primary" onclick="mt352ProgAceitar('${js(exId)}','${js(p.prox.para)}')">Aceitar progressão</button>
              <button type="button" class="btn btn-ghost" onclick="mt352ProgRecusar('${js(exId)}','${js(p.prox.para)}')">Agora não</button>
            </div>
          </div>` });
      }catch(e){ return h; }
    };
    smartProgressionHint = window.smartProgressionHint;
  }

  Object.assign(window, {
    MT352, mt352DiagnosticoMusculacao:diagnosticoMusculacao,
    mt352CandidatoProgressaoCasa:candidatoProgressaoCasa,
    mt352ResumoTreinadorHtml:htmlResumoTreinador
  });
})();
