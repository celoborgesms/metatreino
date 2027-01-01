// ============================================================================================
// RC 31 (parte A) — NÚCLEO DE LÓGICA PURA: expiração 48 h, notificações, comentários,
// progressão de carga, corrida, personalização e o motor local do assistente "Meta Assistente".
//
// Tudo aqui é função pura (sem DOM, sem Firebase, sem rede): recebe dados, devolve decisão.
// É o que permite testar de verdade em testes/rc31-nucleo.test.js (Node, sem navegador).
// As partes B/C/D ligam estas funções à interface e ao Firestore existentes.
// Nenhuma decisão aqui altera plano, carga ou treino sozinha: só sugere, com o motivo.
// ============================================================================================
const MT31_VIDA_MS = 48 * 3600e3;            // publicação temporária: exatamente 48 horas
const MT31_DIA = 86400000;

// ---------- expiração das publicações (48 h) ----------
// Campos novos: criadoEm (ms, cliente) + expiraEm (ms = criadoEm + 48 h). Publicações antigas
// (RC ≤ 30.5, sem expiraEm) expiram por criadoEm + 48 h — era esse o furo: a foto sumia em
// 48 h, mas a publicação ficava para sempre e continuava no feed dias depois.
// Sem criadoEm válido não dá para provar a idade: trata como expirada (não exibe), mas quem
// limpa NÃO apaga sem data (pode ser dado antigo legítimo; ver parte C).
function mt31PostExpiraEm(p){
  if(!p) return 0;
  if(+p.expiraEm > 0) return +p.expiraEm;
  if(+p.criadoEm > 0) return +p.criadoEm + MT31_VIDA_MS;
  return 0;
}
function mt31PostExpirado(p, agora){
  const ex = mt31PostExpiraEm(p);
  if(!ex) return true;                       // sem data: não exibe
  return (agora == null ? Date.now() : agora) >= ex;
}
function mt31PostApagavel(p, agora){         // só apaga o que tem data e venceu de verdade
  const ex = mt31PostExpiraEm(p);
  return !!ex && (agora == null ? Date.now() : agora) >= ex;
}
function mt31FiltrarVivos(posts, agora){
  return (posts || []).filter(p => p && !mt31PostExpirado(p, agora));
}
function mt31TempoRestante(p, agora){
  const ms = mt31PostExpiraEm(p) - (agora == null ? Date.now() : agora);
  if(ms <= 0) return 'expirada';
  const h = Math.floor(ms / 3600e3), m = Math.floor((ms % 3600e3) / 60000);
  return h >= 1 ? `some em ${h}h${m ? ' ' + m + 'min' : ''}` : `some em ${Math.max(1, m)} min`;
}

// ---------- curtidas idempotentes ----------
function mt31ToggleCurtida(lista, uid){
  const s = new Set(Array.isArray(lista) ? lista : []);
  const on = !s.has(uid);
  if(on) s.add(uid); else s.delete(uid);
  return { curtidas: [...s], curtiu: on, total: s.size };
}

// ---------- comentários: árvore (principal → respostas), sem duplicar ----------
function mt31ArvoreComentarios(lista){
  const vistos = new Set(), itens = [];
  for(const c of (lista || [])){
    if(!c || !c.id || vistos.has(c.id)) continue;   // duplicado por falha de conexão: 1 só
    vistos.add(c.id); itens.push(Object.assign({}, c, { respostas: [] }));
  }
  itens.sort((a, b) => (+a.em || 0) - (+b.em || 0));
  const porId = new Map(itens.map(c => [c.id, c]));
  const raizes = [];
  for(const c of itens){
    const pai = c.parentId && porId.get(c.parentId);
    if(pai && pai !== c && !pai.parentId) pai.respostas.push(c);   // 1 nível: resposta de resposta vira irmã
    else if(pai && pai.parentId && porId.get(pai.parentId)) porId.get(pai.parentId).respostas.push(c);
    else raizes.push(c);                                            // órfão (pai apagado): não some
  }
  return raizes;
}

// ---------- notificações internas ----------
// Id determinístico = anti-duplicação: curtir/descurtir/curtir de novo gera o MESMO documento.
// Comentário/resposta usam o id do comentário (único por construção).
function mt31NotifId(tipo, postId, ator, extra){
  const limpo = s => String(s || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
  if(tipo === 'curtida') return `cur_${limpo(postId)}_${limpo(ator)}`;
  if(tipo === 'curtida-comentario') return `curc_${limpo(extra)}_${limpo(ator)}`;
  if(tipo === 'comentario') return `com_${limpo(extra)}`;
  if(tipo === 'resposta') return `res_${limpo(extra)}`;
  return `${limpo(tipo)}_${limpo(postId)}_${limpo(ator)}`;
}
function mt31DeveNotificar(destinatario, ator){
  return !!destinatario && !!ator && destinatario !== ator;   // nunca avisar a si mesmo
}
function mt31NotifTexto(n){
  const quem = (n && n.deNome) ? String(n.deNome) : 'Alguém';
  switch(n && n.tipo){
    case 'curtida': return `${quem} curtiu sua publicação`;
    case 'comentario': return `${quem} comentou sua publicação`;
    case 'resposta': return `${quem} respondeu seu comentário`;
    case 'curtida-comentario': return `${quem} curtiu seu comentário`;
    default: return `${quem} interagiu com você`;
  }
}
function mt31NaoLidas(lista){ return (lista || []).filter(n => n && !n.lida).length; }

// ---------- análise do histórico (motor do Meta Assistente) ----------
// hist: itens de mtHist() — {at, _t:'musculacao'|'corrida'|..., duration, distance, rpe, feel}
function mt31Analisar(hist, agora){
  const t = agora == null ? Date.now() : agora;
  const H = (hist || []).filter(x => x && +x.at > 0 && +x.at <= t + MT31_DIA).slice().sort((a, b) => a.at - b.at);
  const desde = d => H.filter(x => x.at >= t - d * MT31_DIA);
  const dias = lista => new Set(lista.map(x => { const d = new Date(x.at); d.setHours(0,0,0,0); return d.getTime(); })).size;
  const km = lista => Math.round(lista.filter(x => x._t === 'corrida' || x._t === 'caminhada')
    .reduce((s, x) => s + (+x.distance || 0), 0) * 10) / 10;
  const h7 = desde(7), h28 = desde(28), h14a7 = H.filter(x => x.at >= t - 14 * MT31_DIA && x.at < t - 7 * MT31_DIA);
  const rpes = h7.map(x => +x.rpe).filter(v => v >= 1 && v <= 10);
  const ultimo = H.length ? H[H.length - 1] : null;
  const obs = [];
  const dias7 = dias(h7), dias28 = dias(h28);
  if(H.length && dias28 >= 8 && dias7 >= 3) obs.push({ tipo:'ritmo-bom', txt:'Você está mantendo uma boa frequência. Vamos aproveitar esse ritmo, sem forçar a barra.' });
  if(ultimo && t - ultimo.at > 7 * MT31_DIA) obs.push({ tipo:'pausa', txt:'Você teve alguns dias mais difíceis ou corridos — acontece. Não precisa compensar tudo de uma vez: retomamos gradualmente, com cargas um pouco menores na primeira sessão.' });
  const rpeMedio = rpes.length ? Math.round(rpes.reduce((a,b)=>a+b,0) / rpes.length * 10) / 10 : 0;
  if(rpes.length >= 3 && rpeMedio >= 8.5) obs.push({ tipo:'fadiga', txt:`Suas últimas sessões foram pesadas (esforço médio ${String(rpeMedio).replace('.', ',')}/10). Hoje eu seguraria a progressão e cuidaria do sono — é na recuperação que o treino vira resultado.` });
  const km7 = km(h7), kmAnt = km(h14a7);
  if(km7 > 0 && kmAnt > 0 && km7 > kmAnt * 1.3) obs.push({ tipo:'corrida-salto', txt:`Seu volume de corrida subiu rápido (${String(kmAnt).replace('.', ',')} → ${String(km7).replace('.', ',')} km na semana). Saltos acima de ~10% por semana aumentam o risco de lesão; vale estabilizar uma semana.` });
  else if(km7 > 0 && kmAnt > 0 && km7 >= kmAnt) obs.push({ tipo:'corrida-bom', txt:'Seu desempenho na corrida está evoluindo com consistência. A evolução está aparecendo.' });
  return {
    total: H.length, dias7, dias28,
    musc7: h7.filter(x => x._t === 'musculacao').length,
    corrida7: h7.filter(x => x._t === 'corrida').length,
    km7, km28: km(h28), rpeMedio,
    diasSemTreino: ultimo ? Math.floor((t - ultimo.at) / MT31_DIA) : null,
    consistencia: dias28 ? Math.round(dias28 / 28 * 100) : 0,
    observacoes: obs,
  };
}

// ---------- progressão de carga (sugestão, nunca automática) ----------
// sessoes: [{at, rpe?, sets:[{peso,reps}]}] da mais antiga para a mais nova.
// faixa: {lo, hi} repetições alvo. Regras: topo da faixa + esforço ≤7 em 2 sessões → subir
// ~2,5% (arredondado a 0,5 kg); esforço ≥9 repetido ou reps caindo → manter/reduzir;
// 3+ sessões iguais sem fechar a faixa → trocar estímulo (reps/variação), não só carga.
function mtSessoes72(id){
  const hist = state.modules.lift?.history || [];
  const porId = new Map(hist.filter(h=>h && h.sid).map(h=>[h.sid,h]));
  return ((state.progress || {})[id] || []).filter(p=>p && p.sets && p.sets.length).map(p=>{
    const s = p.sid ? porId.get(p.sid) : (!p.rpe && mtSessaoEx72(id,p));
    return {at:p.date,sets:p.sets,rpe:+s?.rpe || +p.rpe || 0};
  }).sort((a,b)=>a.at-b.at);
}
function mtFaixa72(id){
  return { ...repRangeFor(id), tempo:exUsaTempo(id) };
}
function mt31Progressao(sessoes, faixa){
  const S = (sessoes || []).filter(s => s && Array.isArray(s.sets) && s.sets.length).sort((a,b)=>a.at-b.at);
  if(!S.length) return { acao:'sem-dados', motivo:'Ainda não há registros deste exercício para sugerir carga.' };
  const lo = (faixa && +faixa.lo) || 8, hi = (faixa && +faixa.hi) || 12;
  const ult = S[S.length - 1];
  const carga = Math.max(...ult.sets.map(s => +s.peso || 0));
  const repsMin = Math.min(...ult.sets.map(s => +s.reps || 0));
  const fechou = repsMin >= hi;
  const rpe = +ult.rpe || 0;
  const pen = S.length > 1 ? S[S.length - 2] : null;
  const penFechou = pen ? Math.min(...pen.sets.map(s => +s.reps || 0)) >= hi : false;
  if(faixa && faixa.tempo) return {acao:'manter', cargaSugerida:0,
    motivo:'Meta de ' + (lo===hi ? hi : lo + '–' + hi) + ' s por série. Na última sessão, a série mais curta durou ' + repsMin + ' s.'};
  const penRpe = pen ? (+pen.rpe || 0) : 0;
  const arred = v => Math.round(v * 2) / 2;
  if(rpe >= 9 && penRpe >= 9) return { acao:'reduzir', cargaSugerida: carga ? arred(carga * 0.9) : 0,
    motivo:'Duas sessões seguidas no limite (esforço 9–10). Reduzir ~10% hoje protege a técnica e faz a carga voltar a subir depois.' };
  if(fechou && penFechou && Math.max(...pen.sets.map(s=>+s.peso||0)) === carga && (!rpe || rpe <= 7) && (!penRpe || penRpe <= 7)){
    if(!carga) return { acao:'subir', cargaSugerida:0, motivo:'Você fechou o topo da faixa duas vezes com margem. Hora de uma variação mais difícil ou +2 repetições por série.' };
    const passo = MT32T.incrementoCarga(carga, {topo:hi, repsFeitas:repsMin});
    if(passo.acao === 'reps') return {acao:'manter', cargaSugerida:carga, motivo:'Mantenha a carga. ' + passo.motivo + '.'};
    const nova = passo.novaCarga;
    return { acao:'subir', cargaSugerida: nova, motivo:`Você fechou ${hi}+ repetições em todas as séries nas últimas duas sessões${rpe ? ` com esforço ${rpe}/10` : ''}. Sugiro ${String(nova).replace('.', ',')} kg — você confirma na hora de registrar.` };
  }
  if(fechou && rpe >= 9) return { acao:'manter', cargaSugerida: carga,
    motivo:'Você fechou a faixa, mas no limite do esforço. Repita a carga mais uma sessão; fechando com margem, ela sobe.' };
  if(fechou) return { acao:'manter', cargaSugerida: carga,
    motivo:'Topo da faixa alcançado. Mais uma sessão assim, com margem, e a carga sobe.' };
  const iguais = S.slice(-3).filter(s => Math.max(...s.sets.map(x => +x.peso || 0)) === carga).length;
  if(S.length >= 3 && iguais === 3 && repsMin < lo) return { acao:'trocar-estimulo', cargaSugerida: carga,
    motivo:'A carga está igual há algumas sessões e as repetições não fecham a faixa. Em vez de insistir: reduza ~10%, feche a faixa com técnica e suba de novo — ou troque a variação do exercício.' };
  return { acao:'manter', cargaSugerida: carga,
    motivo:`Mantenha a carga e busque ${hi} repetições em todas as séries (hoje a menor série foi ${repsMin}).` };
}

// ---------- personalização da musculação (individual, sem estereótipo) ----------
// O sexo biológico informado entra como UM fator pequeno e opcional (tolerância média a
// volume), nunca como regra de exercício: experiência, objetivo, idade, limitações,
// equipamentos, frequência possível e histórico pesam mais e sempre vencem o fator sexo.
function mt31Personalizacao(p){
  p = p || {};
  const exp = { iniciante:0, intermediario:1, avancado:2 }[p.experiencia] ?? 0;
  let seriesGrupoSemana = [8, 12, 16][exp];            // base por grupo muscular/semana
  let freq = [3, 4, 5][exp];
  const notas = [];
  if(p.objetivo === 'forca'){ seriesGrupoSemana = Math.max(6, seriesGrupoSemana - 2); notas.push('Objetivo força: menos séries, mais carga e descanso maior entre séries.'); }
  if(p.objetivo === 'hipertrofia'){ seriesGrupoSemana += 2; notas.push('Objetivo hipertrofia: um pouco mais de volume, perto da falha com técnica.'); }
  if(p.objetivo === 'emagrecimento'){ notas.push('Objetivo emagrecimento: musculação preserva massa; o déficit vem da alimentação e do cardio.'); }
  if(+p.idade >= 50){ seriesGrupoSemana = Math.max(6, seriesGrupoSemana - 2); notas.push('Recuperação tende a pedir mais espaço com a idade: volume um pouco menor e progressão mais lenta.'); }
  if(p.limitacoes){ seriesGrupoSemana = Math.max(6, seriesGrupoSemana - 2); notas.push('Limitações informadas: priorize variações sem dor e amplitude confortável.'); }
  if(p.sexo === 'feminino' && exp > 0){ seriesGrupoSemana += 1; notas.push('Ajuste fino de volume pela tolerância média — seu histórico manda mais que isso.'); }
  if(+p.diasDisponiveis > 0) freq = Math.min(freq, +p.diasDisponiveis);
  if(p.recuperacao === 'baixa'){ seriesGrupoSemana = Math.max(6, Math.round(seriesGrupoSemana * 0.8)); notas.push('Recuperação baixa no momento: volume reduzido até o sono/rotina normalizar.'); }
  const divisao = freq <= 3 ? 'ABC ou corpo inteiro 3x' : freq === 4 ? 'ABCD (superior/inferior 2x)' : 'ABCDE';
  return { seriesGrupoSemana, frequencia: freq, divisao, notas,
    descansoSeg: p.objetivo === 'forca' ? 150 : 75, deloadSemanas: exp === 0 ? 8 : 5 };
}

// ---------- corrida: semana sugerida a partir do nível real ----------
// Nunca inventa desempenho: sem histórico, começa do zero (caminhada/corrida).
function mt31PlanoCorrida(hist, agora){
  const t = agora == null ? Date.now() : agora;
  const R = (hist || []).filter(x => x && x._t === 'corrida' && +x.distance > 0).sort((a,b)=>a.at-b.at);
  const km28 = R.filter(x => x.at >= t - 28 * MT31_DIA).reduce((s,x)=>s + (+x.distance||0), 0);
  const maior = R.length ? Math.max(...R.map(x => +x.distance || 0)) : 0;
  const nivel = (!R.length || maior < 3) ? 'iniciante' : (maior < 10 || km28 < 60) ? 'intermediario' : 'avancado';
  const arred = v => Math.round(v * 10) / 10;
  if(nivel === 'iniciante'){
    return { nivel, sessoes: [
      { tipo:'caminhada-corrida', desc:'8× (1 min correndo leve + 2 min caminhando)', km: 2.4 },
      { tipo:'caminhada-corrida', desc:'8× (1 min correndo leve + 2 min caminhando)', km: 2.4 },
      { tipo:'caminhada-corrida', desc:'10× (1 min correndo leve + 90 s caminhando)', km: 3 },
    ], nota:'Ritmo de conversa: se não dá para falar frases curtas, diminua. Aumente o tempo correndo só quando a semana ficar fácil.' };
  }
  const base = Math.max(km28 / 4, maior);                  // média semanal real (nunca acima do já feito)
  const teto = arred(base * 1.1);                          // progressão segura: +10% no máximo
  if(nivel === 'intermediario'){
    const longo = arred(Math.min(maior * 1.1, teto * 0.45));
    return { nivel, tetoSemanaKm: teto, sessoes: [
      { tipo:'leve', desc:'Rodagem leve, ritmo de conversa', km: arred(teto * 0.3) },
      { tipo:'intervalado', desc:'6× 2 min forte (não máximo) + 2 min leve', km: arred(teto * 0.25) },
      { tipo:'longo', desc:'Longo tranquilo, sem forçar o ritmo', km: longo },
    ], nota:`Baseada nos seus registros: teto de ${String(teto).replace('.', ',')} km nesta semana (+10% no máximo). Semana pesada pede semana leve depois.` };
  }
  const longo = arred(Math.min(maior * 1.1, teto * 0.4));
  return { nivel, tetoSemanaKm: teto, sessoes: [
    { tipo:'leve', desc:'Rodagem leve regenerativa', km: arred(teto * 0.22) },
    { tipo:'intervalado', desc:'8× 3 min em ritmo de 5 km + 2 min leve', km: arred(teto * 0.22) },
    { tipo:'ritmo', desc:'Treino de ritmo (limiar), confortavelmente forte', km: arred(teto * 0.2) },
    { tipo:'longo', desc:'Longo com últimos 15 min um pouco mais firmes', km: longo },
  ], nota:`Teto de ${String(teto).replace('.', ',')} km (+10%). A cada 3–4 semanas, uma semana leve com ~70% do volume.` };
}

// ---------- Meta Assistente: intenções e respostas (regras locais, sem IA externa) ----------
function mt31Norm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function mt31Intencao(texto){
  const t = mt31Norm(texto);
  if(/\b(quem e voce|seu nome|vetor|como voce funciona|voce e uma ia|inteligencia artificial)\b/.test(t)) return 'identidade';
  if(/(analis|como estou|meu progresso|evolucao|consistencia|frequencia|resumo da semana|como foi minha semana)/.test(t)) return 'analise';
  if(/(aumentar (a )?carga|subir (a )?carga|progressao|posso aumentar|trocar de peso)/.test(t)) return 'progressao';
  if(/(plano de corrida|treino de corrida|comecar a correr|correr 5|correr 10|intervalado|rodagem)/.test(t)) return 'corrida';
  if(/(cansad|exausto|fadiga|sem energia|recuperacao|descansar|deload|semana leve)/.test(t)) return 'recuperacao';
  if(/(divisao|abc|abcd|abcde|quantas series|volume de treino|quantos dias.*muscula)/.test(t)) return 'musculacao';
  if(/(comunidade|publicar|postar|foto sem treino|notificac)/.test(t)) return 'comunidade';
  return null;
}
function mt31Resposta(intencao, ctx){
  ctx = ctx || {};
  const A = ctx.analise || {};
  const nome = ctx.nome ? `, ${ctx.nome}` : '';
  switch(intencao){
    case 'identidade':
      return `Sou o <b>Meta Assistente</b>${nome} — seu treinador dentro do MetaTreino. Trabalho 100% no seu aparelho, com regras e o seu histórico: sem internet, sem custo por mensagem e sem enviar suas conversas para fora. Não sou uma IA generativa; sou um treinador de regras que conhece os seus registros. E nunca mudo plano ou carga sem você confirmar.`;
    case 'analise': {
      if(!A.total) return 'Ainda não tenho registros seus para analisar. Registre o primeiro treino e eu passo a acompanhar frequência, cargas e corrida de verdade.';
      const partes = [`Nos últimos 7 dias: <b>${A.dias7} dia(s) ativo(s)</b> (${A.musc7} musculação, ${A.corrida7} corrida${A.km7 ? `, ${String(A.km7).replace('.', ',')} km` : ''}). Consistência de 28 dias: <b>${A.consistencia}%</b> dos dias.`];
      (A.observacoes || []).forEach(o => partes.push(o.txt));
      if(A.diasSemTreino != null && A.diasSemTreino >= 3 && !(A.observacoes||[]).some(o=>o.tipo==='pausa'))
        partes.push(`Faz ${A.diasSemTreino} dias do último registro. Se foi descanso planejado, ótimo; se a rotina apertou, uma sessão curta já recoloca o ritmo.`);
      return partes.join('<br><br>');
    }
    case 'progressao':
      return 'A regra que eu uso: fechou o <b>topo da faixa de repetições</b> em todas as séries, duas sessões seguidas e com esforço até 7/10 → sugiro +2,5% de carga. Esforço 9–10 repetido → seguro ou reduzo. A sugestão aparece no exercício e <b>quem confirma é você</b>. Quer que eu analise um exercício específico? Abra o treino e toque nele.';
    case 'corrida': {
      const P = ctx.planoCorrida;
      if(!P) return 'Posso montar sua semana de corrida a partir dos seus registros — do caminhada/corrida ao intervalado.';
      const lista = P.sessoes.map(s => `• <b>${s.tipo}</b> — ${s.desc}${s.km ? ` (~${String(s.km).replace('.', ',')} km)` : ''}`).join('<br>');
      return `Seu nível pelos registros: <b>${P.nivel}</b>. Semana sugerida:<br>${lista}<br><br>${P.nota}`;
    }
    case 'recuperacao':
      return 'Cansaço acumulado não se resolve compensando depois. Hoje eu faria: sono e proteína em dia, sessão leve ou descanso, e nada de testar carga. Se o esforço vem 9–10 há várias sessões, uma <b>semana leve (deload)</b> com ~60% do volume costuma devolver o desempenho. Quer que eu olhe seus últimos registros? Pergunte "como estou indo?".';
    case 'musculacao': {
      const P = ctx.personalizacao;
      if(!P) return 'Divisão e volume dependem da sua experiência, dias disponíveis e recuperação — não de regra fixa.';
      return `Para o seu perfil, eu trabalharia com <b>${P.divisao}</b>, cerca de <b>${P.seriesGrupoSemana} séries por grupo muscular/semana</b>, descanso de ~${P.descansoSeg}s entre séries e semana leve a cada ${P.deloadSemanas} semanas.${P.notas && P.notas.length ? '<br><br>' + P.notas.join('<br>') : ''}<br><br>É uma referência inicial: seu histórico e sua recuperação ajustam isso ao longo das semanas.`;
    }
    case 'comunidade':
      return 'Na Comunidade você pode publicar um treino <b>ou</b> uma publicação livre: só foto, só texto, ou foto com texto — sem precisar de treino. Toda publicação fica visível por <b>48 horas</b> e depois some (com curtidas e comentários). Curtidas e comentários geram notificação no sino da Comunidade.';
    default: return null;
  }
}
// memória contextual local (fatos curtos, sem duplicar, teto de 30)
function mt31MemoriaRegistrar(mem, fato, agora){
  const lista = Array.isArray(mem) ? mem.slice() : [];
  const chave = mt31Norm(fato).slice(0, 80);
  if(!chave || lista.some(m => mt31Norm(m && m.fato).slice(0, 80) === chave)) return lista;
  lista.push({ fato: String(fato).slice(0, 160), em: agora == null ? Date.now() : agora });
  return lista.slice(-30);
}

const MT31 = { VIDA_MS: MT31_VIDA_MS, postExpiraEm: mt31PostExpiraEm, postExpirado: mt31PostExpirado,
  postApagavel: mt31PostApagavel, filtrarVivos: mt31FiltrarVivos, tempoRestante: mt31TempoRestante,
  toggleCurtida: mt31ToggleCurtida, arvoreComentarios: mt31ArvoreComentarios, notifId: mt31NotifId,
  deveNotificar: mt31DeveNotificar, notifTexto: mt31NotifTexto, naoLidas: mt31NaoLidas,
  analisar: mt31Analisar, progressao: mt31Progressao, personalizacao: mt31Personalizacao,
  planoCorrida: mt31PlanoCorrida, intencao: mt31Intencao, resposta: mt31Resposta,
  memoriaRegistrar: mt31MemoriaRegistrar, norm: mt31Norm };
if(typeof window !== 'undefined') Object.assign(window, { MT31 });
if(typeof module !== 'undefined' && module.exports) module.exports = MT31;
