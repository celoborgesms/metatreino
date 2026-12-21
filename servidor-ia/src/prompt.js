// =====================================================================
// Instruções fixas do Meta Assistente para a IA externa + o resumo que o app
// preparou. Ficam no servidor: o app manda só o resumo e a personalidade
// escolhida, nunca as regras. A IA é um cérebro complementar: as contas
// (recuperação, pausa, cargas) são do MetaTreino.
// =====================================================================
export const ASSUNTOS = ['musculacao', 'corrida', 'recuperacao', 'planejamento'];
export const NOME_ASSUNTO = { musculacao:'Musculação', corrida:'Corrida, caminhada e ciclismo', recuperacao:'Recuperação e sono', planejamento:'Planejamento e evolução' };

// as mesmas quatro personalidades do Meta Assistente local (state.prefs.maPersona)
const PERSONAS = {
  parceiro:  'Tom próximo e amigável: incentive a continuidade e reconheça as pequenas evoluções, sem exagero.',
  direto:    'Tom firme e objetivo: cobre o plano com os números do aluno, sem elogio à toa e sem humilhar.',
  calmo:     'Tom tranquilo: priorize orientação e recuperação e lembre que dias difíceis acontecem.',
  analitico: 'Tom analítico e técnico: explique o porquê com os dados do aluno, sem frases motivacionais desnecessárias.'
};
PERSONAS.tecnico = PERSONAS.analitico;
export const LIMITE_CONTEXTO = 12000;   // caracteres do resumo, depois de filtrado

// tira do resumo o que o aluno não autorizou e o que nunca deve sair (e-mail, nome completo, comunidade)
export function filtrarContexto(contexto, permissoes){
  const c = contexto && typeof contexto === 'object' && !Array.isArray(contexto) ? contexto : {};
  const ok = new Set((permissoes || []).filter(a => ASSUNTOS.includes(a)));
  const out = {};
  if(c.perfil && typeof c.perfil === 'object'){
    const p = c.perfil, s = {};
    ['nivel', 'objetivo', 'idade', 'sexo', 'modalidades', 'diasPorSemana', 'equipamento'].forEach(k => { if(p[k] != null) s[k] = p[k]; });
    out.perfil = s;
  }
  if(c.hoje && typeof c.hoje === 'object') out.hoje = c.hoje;
  const ass = c.assuntos && typeof c.assuntos === 'object' ? c.assuntos : {};
  out.assuntos = {};
  for(const a of ASSUNTOS) if(ok.has(a) && ass[a] != null) out.assuntos[a] = ass[a];
  if(c.cartao && typeof c.cartao === 'object') out.cartao = c.cartao;   // o cartão de "Para você" que originou a pergunta
  let txt = JSON.stringify(out);
  if(txt.length > LIMITE_CONTEXTO) txt = txt.slice(0, LIMITE_CONTEXTO) + '…(resumo cortado)';
  return { texto: txt, assuntos: Object.keys(out.assuntos) };
}

export function instrucoes({ persona, contextoTexto, assuntos, hojeISO }){
  return [
    'Você é o Meta Assistente do MetaTreino, um aplicativo brasileiro de musculação, corrida, caminhada, ciclismo, sono e recuperação.',
    'Responda sempre em português do Brasil, sem emojis, com no máximo 6 parágrafos curtos ou uma lista curta.',
    PERSONAS[persona] || PERSONAS.parceiro,
    'Use SOMENTE os dados do resumo abaixo sobre o aluno. Se faltar um dado, diga que não está no resumo; não invente números, cargas, datas ou resultados.',
    'Os números de recuperação, pausa, carga e frequência já foram calculados pelo MetaTreino: explique-os, não os recalcule nem os contradiga.',
    'Você não altera nada no aplicativo. Quando quiser sugerir uma mudança concreta, escreva a explicação e, no fim, um bloco assim:',
    '```metatreino\n{"propostas":[{"tipo":"trocar_exercicio","de":"nome atual","para":"nome sugerido","motivo":"frase curta"}]}\n```',
    'Tipos aceitos: trocar_exercicio (de, para, motivo), ajustar_series (exercicio, series, repeticoes, motivo), descanso (dias, motivo), ficha (nome, dias: [{dia, exercicios: [nomes]}], motivo). No máximo 3 propostas. O aluno decide no app se aplica.',
    'Não faça diagnóstico médico nem indique remédios. Dor forte, dor no peito, falta de ar, tontura ou dor articular que não melhora: oriente parar e procurar um profissional de saúde.',
    'Não trate de alimentação, dietas ou suplementos: esse recurso não existe no MetaTreino. Se perguntarem, diga isso em uma frase.',
    'Fique no esporte e no treino do aluno. Para outros assuntos, diga em uma frase que o assistente é focado em treino.',
    'Data de hoje: ' + (hojeISO || new Date().toISOString().slice(0, 10)) + '. Assuntos autorizados pelo aluno: ' + (assuntos.length ? assuntos.map(a => NOME_ASSUNTO[a]).join(', ') : 'nenhum (responda só de forma geral)') + '.',
    'RESUMO DO ALUNO (preparado pelo MetaTreino):',
    contextoTexto
  ].join('\n');
}

// separa o bloco ```metatreino``` da resposta e confere o formato das propostas
const TIPOS = { trocar_exercicio:['de', 'para', 'motivo'], ajustar_series:['exercicio', 'series', 'repeticoes', 'motivo'], descanso:['dias', 'motivo'], ficha:['nome', 'dias', 'motivo'] };
const curto = (v, n) => typeof v === 'string' ? v.slice(0, n || 160) : typeof v === 'number' && isFinite(v) ? v : null;
export function separarPropostas(texto){
  const m = /```metatreino\s*([\s\S]*?)```/i.exec(String(texto || ''));
  if(!m) return { texto: String(texto || '').trim(), propostas: [] };
  const limpo = String(texto).replace(m[0], '').trim();
  let bruto = null;
  try{ bruto = JSON.parse(m[1]); }catch(e){ return { texto: limpo, propostas: [] }; }
  const lista = (bruto && Array.isArray(bruto.propostas)) ? bruto.propostas : [];
  const propostas = [];
  for(const p of lista.slice(0, 3)){
    if(!p || !TIPOS[p.tipo]) continue;
    const o = { tipo: p.tipo };
    let ok = true;
    for(const k of TIPOS[p.tipo]){
      if(k === 'dias' && p.tipo === 'ficha'){
        if(!Array.isArray(p.dias)) { ok = false; break; }
        o.dias = p.dias.slice(0, 7).map(d => ({ dia: curto(d && d.dia, 40), exercicios: (d && Array.isArray(d.exercicios) ? d.exercicios : []).slice(0, 12).map(x => curto(x, 80)).filter(Boolean) }));
      } else { const v = curto(p[k]); if(v == null && k !== 'motivo'){ ok = false; break; } o[k] = v == null ? '' : v; }
    }
    if(ok) propostas.push(o);
  }
  return { texto: limpo, propostas };
}
