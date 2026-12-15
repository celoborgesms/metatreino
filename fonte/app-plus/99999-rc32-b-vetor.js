// ============================================================================================
// RC 32 (parte B) — VETOR LIGADO DE VERDADE: memória que grava E é usada, compreensão
// tolerante (sinônimos PT-BR + erro de digitação), contexto de 2–3 turnos, ações novas com
// confirmação (iniciar / registrar série por texto / pular / remarcar), prontidão real no
// contexto, resumo semanal e botão "ouvir" (speechSynthesis, quando o aparelho oferece).
//
// O que estava morto na RC31 e aqui ganha chamador real:
//  • vetorLembrar()/vetorMemoria() existiam e ninguém chamava → agora cada mensagem do chat
//    passa por um observador que grava os fatos (dor/região, cansaço, equipamento, prova,
//    preferência de horário) na MESMA chave local da RC31 (mt_vetor_mem_<uid>) e as respostas
//    seguintes usam esses fatos (notaMemoria + vetorCtx com memória e prontidão reais).
//  • recuperacao:'' fixo no vetorCtx → embrulho que lê mtProntidao() de verdade.
//  • rc31SemanaCorrida() sem botão → chip no chat aqui; botão na aba Treinos e cartão na
//    Home na parte D (99999-rc32-d-visual-home.js).
//
// Regras que não mudam: 100% local/offline, sem API paga, nada altera plano/carga/treino sem
// confirmação sim/não do aluno, e os comandos que já funcionavam (peso, corrida, dor,
// cansaço, TPM, equipamento, dias, prova, vídeo) continuam indo pelo caminho antigo — esta
// camada só assume o que o fluxo existente NÃO reconhece, ou o que é novo.
// Núcleo puro (MT32_VETOR) testável em Node: testes/rc32-vetor.test.js.
// ============================================================================================

// ---------- núcleo puro (sem DOM, sem rede) ----------
function mt32vNorm(s){ return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

// distância de edição (Levenshtein) com teto: acima de 2 devolve 3 (só interessa ≤2)
function mt32vDistancia(a, b){
  a = String(a || ''); b = String(b || '');
  if(Math.abs(a.length - b.length) > 2) return 3;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for(let i = 1; i <= a.length; i++){
    const cur = [i]; let menor = i;
    for(let j = 1; j <= b.length; j++){
      cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if(cur[j] < menor) menor = cur[j];
    }
    if(menor > 2) return 3;
    ant = cur;
  }
  return ant[b.length];
}

// sinônimos de academia (PT-BR) → termo canônico, só para INTERPRETAR (nunca reescreve o
// que o aluno disse na tela; a reescrita para o fluxo antigo é outra função, conservadora)
const MT32V_SINONIMOS = [
  [/\bmalhacao\b/g, 'musculacao'], [/\bmalhar\b/g, 'treinar'], [/\bmalhei\b/g, 'treinei'],
  [/\bpegar peso\b/g, 'treinar musculacao'], [/\blevantar peso\b/g, 'treinar musculacao'],
  [/\bpuxar ferro\b/g, 'treinar musculacao'], [/\btreino de forca\b/g, 'treino de musculacao'],
  [/\bcardio\b/g, 'corrida'], [/\baerobico\b/g, 'corrida'], [/\bcorridinha\b/g, 'corrida'],
  [/\bpernas?\b/g, 'inferiores'], [/\bmembros inferiores\b/g, 'inferiores'],
  [/\bpeitoral\b/g, 'peito'], [/\bdorsais?\b/g, 'costas'], [/\bgluteo\b/g, 'gluteos'],
  [/\babdomen\b/g, 'core'], [/\babdominal\b/g, 'core'],
  [/\bsubir o peso\b/g, 'aumentar a carga'], [/\bsubir peso\b/g, 'aumentar a carga'],
  [/\baumentar o peso\b/g, 'aumentar a carga'], [/\bprogredir carga\b/g, 'aumentar a carga'],
];
function mt32vCanon(texto){
  let t = ' ' + mt32vNorm(texto).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  for(const [re, sub] of MT32V_SINONIMOS) t = t.replace(re, sub);
  return t.trim();
}

// intenções que esta camada sabe reconhecer. `pergunta` é a frase canônica que o fluxo
// EXISTENTE já responde (legado ou RC31) — os botões de desambiguação executam ela de
// verdade via vetorPergunta. `acao` = ação nova desta parte (com confirmação quando muda algo).
const MT32V_INTENCOES = [
  { id:'iniciar',        rotulo:'Iniciar o treino de hoje',   acao:'iniciar',
    chaves:['iniciar treino','comecar treino','comecar o treino','iniciar o treino','bora treinar','vamos treinar','abrir treino de hoje','quero treinar agora','treinar agora'] },
  { id:'pular',          rotulo:'Pular o treino de hoje',     acao:'pular',
    chaves:['pular treino','pular o treino','nao vou treinar hoje','nao quero treinar hoje','descansar hoje','folga hoje','pular hoje'] },
  { id:'remarcar',       rotulo:'Remarcar para amanhã',       acao:'remarcar',
    chaves:['remarcar','adiar treino','adiar o treino','deixar para amanha','treino para amanha','mover treino','passar treino para amanha'] },
  { id:'semana_corrida', rotulo:'Ver minha semana de corrida', acao:'semana_corrida',
    chaves:['semana de corrida','semana da corrida','corrida da semana','treinos de corrida da semana'] },
  { id:'resumo',         rotulo:'Resumo da semana',           acao:'resumo',
    chaves:['resumo da minha semana','resumo da semana','resumo semanal','como foi minha semana','consistencia','frequencia da semana','resumo'] },
  { id:'treino_hoje',    rotulo:'Meu treino de hoje',         pergunta:'Como foi meu treino hoje?',
    chaves:['treino de hoje','o que treino hoje','qual treino hoje','treino hoje'] },
  { id:'proximo',        rotulo:'Meu próximo treino',         pergunta:'Quando é meu próximo treino?',
    chaves:['proximo treino','quando treino de novo','treino de amanha'] },
  { id:'corrida_plano',  rotulo:'Plano de corrida',           pergunta:'Monte meu plano de corrida',
    chaves:['plano de corrida','treino de corrida','comecar a correr','corrida','correr','rodagem','intervalado'] },
  { id:'divisao',        rotulo:'Divisão e volume',           pergunta:'Qual divisão e volume para mim?',
    chaves:['divisao','volume de treino','quantas series','quantos dias de musculacao','musculacao'] },
  { id:'dor',            rotulo:'Estou com dor',              pergunta:'Estou com dor',
    chaves:['estou com dor','to com dor','sinto dor','machuquei','dor no','dor na'] },
  { id:'cansaco',        rotulo:'Estou cansado',              pergunta:'Estou cansado',
    chaves:['estou cansado','estou cansada','muito cansado','sem energia','exausto','exausta'] },
  { id:'equip_casa',     rotulo:'Treinar em casa',            pergunta:'Quero treinar em casa',
    chaves:['treinar em casa','sem equipamento','peso do corpo','em casa'] },
  { id:'equip_academia', rotulo:'Voltei para a academia',     pergunta:'Voltei para academia',
    chaves:['voltei para academia','voltei pra academia','treinar na academia','na academia'] },
  { id:'equip_halteres', rotulo:'Só tenho halteres',          pergunta:'Só tenho halteres',
    chaves:['so halteres','apenas halteres','com halteres','tenho halteres'] },
  { id:'prova',          rotulo:'Minha prova',                pergunta:'Quando é minha prova?',
    chaves:['minha prova','data da prova','quando e a prova','prova'] },
  { id:'trocar_ex',      rotulo:'Trocar um exercício',        pergunta:'Posso trocar um exercício?',
    chaves:['trocar exercicio','trocar um exercicio','substituir exercicio','trocar esse exercicio'] },
  { id:'aumentar_carga', rotulo:'Aumentar a carga',           pergunta:'Quando aumentar a carga?',
    chaves:['aumentar a carga','subir a carga','progressao de carga','quando aumentar'] },
  { id:'evolucao',       rotulo:'Minha evolução',             pergunta:'Minha evolução',
    chaves:['minha evolucao','como estou indo','meu progresso','estou evoluindo'] },
  { id:'conquistas',     rotulo:'Próxima conquista',          pergunta:'Próxima conquista',
    chaves:['proxima conquista','conquistas','trofeus','medalhas'] },
  { id:'agua',           rotulo:'Quanta água beber',          pergunta:'Quanta água beber?',
    chaves:['quanta agua','agua por dia','hidratacao'] },
  { id:'proteina',       rotulo:'Proteína por dia',           pergunta:'Quanta proteína por dia?',
    chaves:['proteina'] },
  { id:'sono',           rotulo:'Sono e treino',              pergunta:'Quantas horas dormir?',
    chaves:['quantas horas dormir','sono','dormir bem'] },
  { id:'motivacao',      rotulo:'Me motive',                  pergunta:'Me motive',
    chaves:['me motive','motivacao','desanimado','desanimada','sem vontade'] },
];

// interpretação tolerante: frase exata vale mais; palavra-chave vale; palavra longa com
// erro de digitação (distância ≤2, ou ≤1 em palavra de 5 letras) vale menos e empurra
// para desambiguação em vez de executar no escuro.
function mt32vInterpretar(texto){
  const canon = mt32vCanon(texto);
  const palavras = canon.split(' ').filter(Boolean);
  const pontuados = MT32V_INTENCOES.map(it => {
    let score = 0, bonusTypo = false;
    for(const chave of it.chaves){
      if(canon.includes(chave)){ score += chave.includes(' ') ? 3 : 2; continue; }
      // erro de digitação numa palavra longa da chave ("corida" ~ "corrida"): bônus único
      // por intenção e nunca para palavra exata (essa já pontua pela chave própria)
      if(bonusTypo) continue;
      for(const parte of chave.split(' ')){
        if(parte.length < 5) continue;
        const teto = parte.length >= 7 ? 2 : 1;
        if(palavras.some(p => p.length >= 4 && p !== parte &&
            mt32vDistancia(p, parte) >= 1 && mt32vDistancia(p, parte) <= teto)){ bonusTypo = true; break; }
      }
    }
    if(bonusTypo) score += 1.5;
    return { id: it.id, rotulo: it.rotulo, pergunta: it.pergunta || null, acao: it.acao || null, score };
  }).filter(x => x.score > 0)
    // empate: pergunta antes de ação (ação muda estado; na dúvida, desambigua)
    .sort((a, b) => (b.score - a.score) || ((a.acao ? 1 : 0) - (b.acao ? 1 : 0)));
  const top = pontuados[0] || null;
  const segundo = pontuados[1] ? pontuados[1].score : 0;
  let confianca = 'baixa';
  if(top && top.score >= 3 && top.score - segundo >= 1.5) confianca = 'alta';
  else if(top && top.score >= 1.5) confianca = 'media';
  const padrao = ['treino_hoje', 'resumo', 'corrida_plano']
    .map(id => { const it = MT32V_INTENCOES.find(x => x.id === id);
      return { id, rotulo: it.rotulo, pergunta: it.pergunta || null, acao: it.acao || null, score: 0 }; });
  const candidatos = (pontuados.length ? pontuados.slice(0, 3) : padrao);
  // completa até 3 botões úteis quando só 1–2 candidatos pontuaram
  for(const p of padrao){ if(candidatos.length >= 3) break; if(!candidatos.some(c => c.id === p.id)) candidatos.push(p); }
  return { intencao: top ? top.id : null, confianca, candidatos, canon };
}

// o fluxo antigo já entende isto? (espelho dos gatilhos de maTryCommand — se casa aqui,
// a mensagem vai intacta para o caminho de sempre, sem esta camada meter a mão)
const MT32V_LEGADO = [
  /(como (fazer|faco|se faz|executa)|me mostra|video d[eo])\s/,
  /(treinar em casa|estou em casa|sem academia|sem equipamento|academia fechada|nao vou (na|pra) academia|voltei (pra|para) academia|estou na academia|to na academia|treinar na academia|so (tenho|com) halteres|apenas halteres|com halteres em casa)/,
  /(segunda|terca|quarta|quinta|sexta|sabado|domingo)/,
  /(minha prova|prova e dia|corrida e dia|nao tenho (mais )?prova|remover prova)/,
  /(sugestao|sugerir)/,
  /^(sim|s|isso|pode|manda|claro|quero|beleza|ok|confirma|aceito|yes|nao|n|deixa|cancela|nem)$/,
  /(pesando|peso (e|atual|de)|pesei|emagreci|perdi|baixei|engordei|ganhei|subi)\s*\d/,
  /(corri|caminhei|pedalei|andei de bike|andei de bicicleta)\D*\d/,
  /dor (no|na|nos|nas|em|de)\s|estou com dor|to com dor|sinto dor|machuquei/,
  /(estou|to|me sinto|sinto)\s*(muito\s*)?(cansad|exaust|sem energia|acabad|esgotad|triste|pra baixo|desanimad|sem animo|deprim)/,
  /colica|tpm|menstruad|naqueles dias/,
  /(voltar ao normal|to bem agora|estou bem agora|sem dor agora|passou a dor|normalizar)/,
  /(quero|posso|gostaria de|da pra)\s*(treinar|fazer|malhar)\s*(peito|costas|ombros?|biceps|triceps|pernas?|gluteos?|panturrilha|core|abdomen|trapezio)/,
  /(fiz|treinei|malhei)\s*(treino de\s*)?(peito|costas|ombro|biceps|triceps|perna|pernas|gluteo|panturrilha|core|abdomen|trapezio|musculacao)/,
];
function mt32vLegadoReconhece(texto){
  const t = mt32vNorm(texto).trim();
  return MT32V_LEGADO.some(re => re.test(t));
}

// correção conservadora para o fluxo antigo: só troca sinônimo óbvio e palavra longa com
// erro de digitação perto de um termo conhecido. Quem chama só usa se o original NÃO era
// reconhecido e o corrigido É — nunca piora uma frase que já funcionava.
const MT32V_TERMOS = ['joelho','tornozelo','cotovelo','quadril','ombro','lombar','coluna','costas',
  'canela','punho','pescoco','cervical','corrida','musculacao','academia','halteres','proteina',
  'evolucao','consistencia','frequencia','conquista','exercicio','descanso','recuperacao','supino',
  'agachamento','levantamento','panturrilha','abdomen','trapezio','biceps','triceps','gluteos'];
function mt32vCorrigir(texto){
  let t = mt32vNorm(texto);
  t = t.replace(/\bmalhar\b/g, 'treinar').replace(/\bmalhacao\b/g, 'musculacao')
       .replace(/\bcardio\b/g, 'corrida').replace(/\bpegar peso\b/g, 'treinar musculacao');
  t = t.split(/(\s+)/).map(p => {
    if(!/^[a-z]{5,}$/.test(p) || MT32V_TERMOS.includes(p)) return p;
    const teto = p.length >= 7 ? 2 : 1;
    const perto = MT32V_TERMOS.find(termo => mt32vDistancia(p, termo) <= teto);
    return perto || p;
  }).join('');
  return t;
}

// ---------- memória: extrair fatos da conversa, registrar, usar ----------
const MT32V_REGIOES = ['pescoco','cervical','nuca','tornozelo','cotovelo','joelho','quadril','ombro',
  'lombar','coluna','costas','canela','punho','coxa','perna','braco','pe'];
function mt32vRegiaoDor(texto){
  const t = mt32vNorm(texto);
  if(!/dor|doendo|machuquei|lesao|incomod/.test(t)) return null;
  for(const r of MT32V_REGIOES){ if(new RegExp('\\b' + r + 's?\\b').test(t)) return r; }
  // região com erro de digitação ("joelhu")
  for(const p of t.split(/[^a-z]+/)){
    if(p.length < 5) continue;
    const perto = MT32V_REGIOES.find(r => r.length >= 5 && mt32vDistancia(p, r) <= (p.length >= 7 ? 2 : 1));
    if(perto) return perto;
  }
  return null;
}
function mt32vExtrairFatos(texto){
  const t = mt32vNorm(texto);
  const fatos = [];
  const regiao = mt32vRegiaoDor(texto);
  if(regiao) fatos.push({ tipo:'dor', valor:regiao, fato:'Dor no(a) ' + regiao + ' relatada pelo aluno' });
  if(/(estou|to|me sinto|sinto)\s*(muito\s*)?(cansad|exaust|sem energia|esgotad)/.test(t))
    fatos.push({ tipo:'cansaco', valor:'recente', fato:'Cansaço relatado pelo aluno' });
  if(/(treinar em casa|malhar em casa|estou em casa|sem equipamento|sem academia)/.test(t))
    fatos.push({ tipo:'equipamento', valor:'casa', fato:'Treina em casa, sem equipamento' });
  else if(/(so (tenho|com) halteres|apenas halteres|halteres em casa)/.test(t))
    fatos.push({ tipo:'equipamento', valor:'halteres', fato:'Só tem halteres' });
  else if(/(voltei (pra|para) academia|treinar na academia|estou na academia)/.test(t))
    fatos.push({ tipo:'equipamento', valor:'academia', fato:'Treina na academia' });
  const prova = t.match(/prova[^0-9]{0,24}(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if(prova) fatos.push({ tipo:'prova', valor:prova[1] + '/' + prova[2] + (prova[3] ? '/' + prova[3] : ''),
    fato:'Prova marcada para ' + prova[1] + '/' + prova[2] + (prova[3] ? '/' + prova[3] : '') });
  if(/(prefiro|gosto de|so consigo|consigo so)\s*(treinar\s*)?(de manha|cedo|pela manha)/.test(t))
    fatos.push({ tipo:'preferencia', valor:'manha', fato:'Prefere treinar de manhã' });
  else if(/(prefiro|gosto de|so consigo|consigo so)\s*(treinar\s*)?(a noite|de noite|no fim do dia)/.test(t))
    fatos.push({ tipo:'preferencia', valor:'noite', fato:'Prefere treinar à noite' });
  return fatos;
}
// registra/atualiza por tipo+valor (o fato repetido renova a data em vez de duplicar —
// é o que faz "dor no joelho" de hoje pesar mais que a de um mês atrás). Compatível com
// o formato da RC31: lista de {fato, em} (tipo/valor são campos aditivos).
function mt32vRegistrarMemoria(mem, fatoObj, agora){
  const lista = Array.isArray(mem) ? mem.slice() : [];
  if(!fatoObj || !fatoObj.fato) return lista;
  const em = agora == null ? Date.now() : agora;
  const i = lista.findIndex(m => m && fatoObj.tipo && m.tipo === fatoObj.tipo && m.valor === fatoObj.valor);
  const rec = { fato: String(fatoObj.fato).slice(0, 160), em, tipo: fatoObj.tipo || '', valor: fatoObj.valor || '' };
  if(i >= 0) lista[i] = rec; else lista.push(rec);
  return lista.slice(-30);
}
const MT32V_DIA = 86400000;
// usa a memória numa resposta: devolve a nota relevante para ESTA pergunta, ou null.
// Dor velha (>21 dias) e cansaço velho (>2 dias) não viram sermão eterno.
function mt32vNotaMemoria(mem, texto, agora){
  const t = mt32vCanon(texto);
  const em = agora == null ? Date.now() : agora;
  const lista = Array.isArray(mem) ? mem : [];
  const acha = tipo => lista.filter(m => m && m.tipo === tipo).sort((a, b) => (b.em || 0) - (a.em || 0))[0];
  const falaTreino = /(trein|corr|inferiores|carga|exercicio|musculacao|impacto|agach)/.test(t);
  const dor = acha('dor');
  if(dor && falaTreino && em - (dor.em || 0) <= 21 * MT32V_DIA){
    const inferior = ['joelho','tornozelo','canela','quadril','coxa','perna','pe','lombar','coluna'].includes(dor.valor);
    return inferior
      ? `Lembrando do que você me contou: <b>dor no(a) ${dor.valor}</b>. Para hoje, prefira opção <b>sem impacto</b> (bike, caminhada em ritmo confortável, fortalecimento guiado sem dor) e pare se a dor aumentar. Se persistir, procure um profissional de saúde.`
      : `Lembrando do que você me contou: <b>dor no(a) ${dor.valor}</b>. Evite sobrecarregar essa região hoje e pare se a dor aumentar; se persistir, procure um profissional de saúde.`;
  }
  const cansaco = acha('cansaco');
  if(cansaco && falaTreino && em - (cansaco.em || 0) <= 2 * MT32V_DIA)
    return 'Você me contou que estava <b>cansado</b> — hoje eu manteria a carga ou faria a versão leve, sem testar recorde.';
  const equip = acha('equipamento');
  if(equip && /(trein|exercicio|musculacao|alternativa|substitu)/.test(t)){
    if(equip.valor === 'casa') return 'Como você treina <b>em casa, sem equipamento</b>, pense em variações com peso do corpo (flexão, agachamento, ponte de glúteos) em vez de máquinas.';
    if(equip.valor === 'halteres') return 'Como você só tem <b>halteres</b>, prefira variações com halteres ou peso do corpo — sem depender de máquina ou cabo.';
  }
  const prova = acha('prova');
  if(prova && /(corr|trein|prova)/.test(t))
    return `Sua prova está marcada para <b>${prova.valor}</b> — vale chegar nela descansado: nada de inventar volume novo na reta final.`;
  return null;
}

// ---------- contexto de 2–3 turnos ----------
const MT32V_GRUPOS = ['peito','costas','ombro','biceps','triceps','inferiores','gluteos','panturrilha','core','trapezio'];
function mt32vExtrairContexto(texto, exerciciosConhecidos){
  const t = mt32vCanon(texto);
  const ctx = {};
  if(/\bcorrida\b|\bcorrer\b/.test(t)) ctx.modalidade = 'corrida';
  else if(/\bmusculacao\b|\btreinar\b/.test(t)) ctx.modalidade = 'musculacao';
  for(const g of MT32V_GRUPOS){ if(new RegExp('\\b' + g + '\\b').test(t)){ ctx.grupo = g; break; } }
  if(/\bamanha\b/.test(t)) ctx.dia = 'amanha';
  else if(/\bhoje\b/.test(t)) ctx.dia = 'hoje';
  const nomes = (exerciciosConhecidos || []).filter(Boolean)
    .sort((a, b) => String(b).length - String(a).length);
  for(const nome of nomes){
    const n = mt32vNorm(nome);
    if(n.length >= 4 && mt32vNorm(texto).includes(n)){ ctx.exercicio = nome; break; }
  }
  if(!ctx.exercicio){
    // nome curto citado ("supino", "agachamento") casa com o exercício conhecido mais curto
    const palavras = mt32vNorm(texto).split(/[^a-z]+/).filter(p => p.length >= 5);
    for(const p of palavras){
      const cand = nomes.filter(n => mt32vNorm(n).split(/[^a-z]+/).includes(p))
        .sort((a, b) => String(a).length - String(b).length)[0];
      if(cand){ ctx.exercicio = cand; break; }
    }
  }
  return ctx;
}
// pergunta de continuação ("e amanhã?", "troca esse", "sobe quanto?") → o que ela pede
function mt32vFollowUp(texto, ctx){
  const t = mt32vCanon(texto).replace(/\?+$/, '').trim();
  ctx = ctx || {};
  if(/^(e )?(amanha|depois de amanha)$/.test(t) || /^e (o )?treino de amanha$/.test(t))
    return { tipo:'amanha', semContexto: !ctx.modalidade && !ctx.exercicio && !ctx.grupo };
  if(/^(troca|trocar|substitui|substituir|muda|mudar)( esse| essa| ele| ela| o exercicio)?$/.test(t) ||
     /^(nao quero|nao gosto d)( esse| essa| ele| ela)$/.test(t))
    return { tipo:'troca', semContexto: !ctx.exercicio };
  if(/^(sobe|subir|aumenta|aumentar)( quanto| a carga| o peso)?$/.test(t) || /^quanto (eu )?(subo|sobe|aumento)$/.test(t))
    return { tipo:'carga', semContexto: !ctx.exercicio };
  if(/^quantas series( desse| desse exercicio| dele)?$/.test(t))
    return { tipo:'series', semContexto: !ctx.exercicio };
  return null;
}

// ---------- registrar série por texto: "supino 40 por 10" ----------
function mt32vParseSerie(texto){
  const t = mt32vNorm(texto).replace(/\s+/g, ' ').trim();
  const m = t.match(/^(?:registra|anota|fiz|feito)?\s*(?:\d+\s*series?\s+de\s+)?(.+?)\s+(?:com\s+)?(\d+(?:[.,]\d+)?)\s*(?:kg|quilos?)?\s*(?:por|x|×)\s*(\d{1,3})\s*(?:reps?|repeticoes)?[.!]?$/);
  if(!m) return null;
  const exercicioTexto = m[1].replace(/\b(com|de|no|na)\s*$/, '').trim();
  const peso = parseFloat(m[2].replace(',', '.'));
  const reps = parseInt(m[3], 10);
  if(exercicioTexto.length < 3 || /^\d+$/.test(exercicioTexto)) return null;
  if(!(peso > 0 && peso <= 400) || !(reps >= 1 && reps <= 100)) return null;
  if(/corrida|caminhada|bike|km|minuto/.test(exercicioTexto)) return null;
  return { exercicioTexto, peso, reps };
}

// ---------- resumo semanal (consistência + 1 conquista + 1 ajuste + ação) ----------
function mt32vResumoSemanal(hist, agora){
  const em = agora == null ? Date.now() : agora;
  const H = (hist || []).filter(x => x && +x.at > 0 && +x.at <= em + MT32V_DIA).slice().sort((a, b) => a.at - b.at);
  const desde = d => H.filter(x => x.at >= em - d * MT32V_DIA);
  const diasDe = lista => new Set(lista.map(x => { const d = new Date(x.at); d.setHours(0, 0, 0, 0); return d.getTime(); })).size;
  const kmDe = lista => Math.round(lista.filter(x => x._t === 'corrida' || x._t === 'caminhada')
    .reduce((s, x) => s + (+x.distance || 0), 0) * 10) / 10;
  const h7 = desde(7), h28 = desde(28), hAnt = H.filter(x => x.at >= em - 14 * MT32V_DIA && x.at < em - 7 * MT32V_DIA);
  const dias7 = diasDe(h7), km7 = kmDe(h7), kmAnt = kmDe(hAnt);
  const musc7 = h7.filter(x => x._t === 'musculacao').length;
  const corrida7 = h7.filter(x => x._t === 'corrida').length;
  const rpes = h7.map(x => +x.rpe).filter(v => v >= 1 && v <= 10);
  const rpeMedio = rpes.length ? Math.round(rpes.reduce((a, b) => a + b, 0) / rpes.length * 10) / 10 : 0;
  const ultimo = H.length ? H[H.length - 1] : null;
  const diasSem = ultimo ? Math.floor((em - ultimo.at) / MT32V_DIA) : null;
  const consistencia = Math.round(diasDe(h28) / 28 * 100);
  let conquista, ajuste, acao;
  if(!H.length){
    conquista = 'Sua primeira conquista está a um treino de distância.';
    ajuste = 'Comece leve: uma sessão curta já coloca o plano para andar.';
    acao = 'iniciar';
  } else if(dias7 >= 4){
    conquista = `<b>${dias7} dias ativos</b> na semana — consistência de quem está construindo resultado.`;
    ajuste = dias7 >= 6 ? 'Com tantos dias ativos, um dia leve ou de descanso protege a próxima semana.'
      : 'Mantenha o ritmo e suba carga só onde fechar o topo da faixa com margem.';
    acao = 'iniciar';
  } else if(km7 > 0 && kmAnt > 0 && km7 >= kmAnt){
    conquista = `Corrida em evolução: <b>${String(km7).replace('.', ',')} km</b> na semana, sem cair em relação à anterior.`;
    ajuste = km7 > kmAnt * 1.3 ? 'O volume subiu rápido — estabilize uma semana antes de aumentar de novo.'
      : 'Segure o volume e deixe a velocidade vir do ritmo confortável.';
    acao = 'semana_corrida';
  } else if(h7.length){
    conquista = `Você apareceu <b>${h7.length} vez(es)</b> na semana (${dias7} dia(s) ativo(s)) — presença conta.`;
    ajuste = rpeMedio >= 8.5 ? `Esforço médio alto (${String(rpeMedio).replace('.', ',')}/10): hoje eu seguraria a progressão e cuidaria do sono.`
      : 'Um dia a mais na semana, mesmo curto, muda a consistência do mês.';
    acao = 'iniciar';
  } else {
    conquista = 'Semana sem registros — acontece, e não apaga o que você já construiu.';
    ajuste = 'Retome gradual: primeira sessão mais leve, sem tentar compensar tudo de uma vez.';
    acao = 'iniciar';
  }
  if(rpeMedio >= 8.5 && dias7 >= 4) ajuste = `Esforço médio alto (${String(rpeMedio).replace('.', ',')}/10): segure a progressão e priorize sono nesta semana.`;
  const texto = !H.length
    ? `Ainda não tenho registros para resumir.<br><br><b>Conquista:</b> ${conquista}<br><b>Ajuste:</b> ${ajuste}`
    : `Últimos 7 dias: <b>${dias7} dia(s) ativo(s)</b> — ${musc7} musculação, ${corrida7} corrida${km7 ? `, ${String(km7).replace('.', ',')} km` : ''}. Consistência de 28 dias: <b>${consistencia}%</b>.` +
      `<br><br><b>Conquista:</b> ${conquista}<br><b>Ajuste:</b> ${ajuste}`;
  return { texto, conquista, ajuste, acao, dias7, musc7, corrida7, km7, consistencia, rpeMedio, diasSem, total: H.length };
}

// ---------- lembrete espaçado de foto de evolução ----------
function mt32vFotoLembrete(ultimaFotoEm, primeiroRegistroEm, agora, dispensadoEm){
  const em = agora == null ? Date.now() : agora;
  if(dispensadoEm && em - dispensadoEm < 30 * MT32V_DIA) return { mostrar:false, motivo:'dispensado', dias:null };
  if(ultimaFotoEm){
    const dias = Math.floor((em - ultimaFotoEm) / MT32V_DIA);
    return { mostrar: dias >= 60, motivo: dias >= 60 ? 'foto-antiga' : 'foto-recente', dias };
  }
  if(primeiroRegistroEm){
    const dias = Math.floor((em - primeiroRegistroEm) / MT32V_DIA);
    return { mostrar: dias >= 60, motivo: dias >= 60 ? 'sem-foto' : 'conta-nova', dias };
  }
  return { mostrar:false, motivo:'sem-base', dias:null };
}

// ---------- Home enxuta: quem nunca personalizou ----------
// Personalização salva de verdade = qualquer escolha fora do padrão de fábrica. O padrão
// da conta nova (ocultos agua/frase/plano + modo "padrao") NÃO é escolha do aluno.
function mt32vHomeEnxuta(st){
  if(!st) return false;
  if(st.inicioEnxuto || st.inicioOrdem || st.inicioOrdemInd) return false;
  if(st.inicioBasico && st.inicioBasico !== 'padrao') return false;
  if(!Array.isArray(st.inicioOcultos)) return true;
  const padrao = ['agua', 'frase', 'plano'];
  return st.inicioOcultos.length === padrao.length && padrao.every(k => st.inicioOcultos.includes(k));
}

// prontidão real → campo recuperacao da personalização (RC31 só tratava 'baixa')
function mt32vRecuperacao(prontidao){
  if(!prontidao || !prontidao.tem) return '';
  return prontidao.nivel === 'leve' ? 'baixa' : prontidao.nivel === 'manter' ? 'media' : 'boa';
}

const MT32_VETOR = { norm: mt32vNorm, distancia: mt32vDistancia, canon: mt32vCanon,
  interpretar: mt32vInterpretar, legadoReconhece: mt32vLegadoReconhece, corrigir: mt32vCorrigir,
  extrairFatos: mt32vExtrairFatos, registrarMemoria: mt32vRegistrarMemoria, notaMemoria: mt32vNotaMemoria,
  extrairContexto: mt32vExtrairContexto, followUp: mt32vFollowUp, parseSerie: mt32vParseSerie,
  resumoSemanal: mt32vResumoSemanal, fotoLembrete: mt32vFotoLembrete, homeEnxuta: mt32vHomeEnxuta,
  recuperacao: mt32vRecuperacao, INTENCOES: MT32V_INTENCOES };
if(typeof window !== 'undefined') window.MT32_VETOR = MT32_VETOR;
if(typeof module !== 'undefined' && module.exports) module.exports = MT32_VETOR;

// ---------- parte de interface (só no navegador; em Node o arquivo para no núcleo puro) ----------
if(typeof document !== 'undefined' && typeof window !== 'undefined') (function(){
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const jsStr = s => String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  const norm = mt32vNorm;
  let pendente32 = null;              // ação nova aguardando sim/não (equivalente ao maPending, sem tocar nele)
  let ultimaPergunta32 = '';
  let ultimaNotaEm = 0;

  // ----- memória: mesma chave da RC31, agora com quem grava e quem lê -----
  function memChave(){ try{ const u = typeof uidDados === 'function' && uidDados(); return u ? 'mt_vetor_mem_' + u : ''; }catch(e){ return ''; } }
  function vetor32Memoria(){
    try{ const k = memChave(); return k ? (JSON.parse(localStorage.getItem(k) || '[]')) : []; }catch(e){ return []; }
  }
  function vetor32Lembrar(fatos){
    try{
      const k = memChave(); if(!k || !fatos || !fatos.length) return;
      let mem = vetor32Memoria();
      for(const f of fatos) mem = mt32vRegistrarMemoria(mem, f);
      localStorage.setItem(k, JSON.stringify(mem));
    }catch(e){}
  }
  // observador: roda em TODA mensagem do aluno, antes de qualquer fluxo responder.
  // É isto que liga a memória que a RC31 definiu e ninguém chamava.
  function observar(texto){
    try{ vetor32Lembrar(mt32vExtrairFatos(texto)); }catch(e){}
    try{
      const nomes = [];
      try{ EX_BANK.forEach(c => c.items.forEach(ex => nomes.push(ex.name))); }catch(e){}
      const novo = mt32vExtrairContexto(texto, nomes);
      if(Object.keys(novo).length){
        const ctx = Object.assign(ctxConversa(), novo, { em: Date.now() });
        const k = ctxChave(); if(k) localStorage.setItem(k, JSON.stringify(ctx));
      }
    }catch(e){}
  }
  function ctxChave(){ try{ const u = typeof uidDados === 'function' && uidDados(); return u ? 'mt_vetor_ctx_' + u : ''; }catch(e){ return ''; } }
  function ctxConversa(){
    try{
      const k = ctxChave(); if(!k) return {};
      const ctx = JSON.parse(localStorage.getItem(k) || '{}');
      if(!ctx.em || Date.now() - ctx.em > 3 * 3600000) return {};   // contexto de conversa, não eterno
      return ctx;
    }catch(e){ return {}; }
  }
  function ctxDefinir(parcial){
    try{
      const ctx = Object.assign(ctxConversa(), parcial, { em: Date.now() });
      const k = ctxChave(); if(k) localStorage.setItem(k, JSON.stringify(ctx));
      return ctx;
    }catch(e){ return parcial; }
  }

  // ----- respostas com botões que executam de verdade -----
  function botoesHtml(botoes){
    if(!botoes || !botoes.length) return '';
    return `<div class="v32-btns">${botoes.map(b =>
      `<button type="button" class="btn btn-ghost v32-btn" onclick="${b.onclick}">${esc(b.rotulo)}</button>`).join('')}</div>`;
  }
  function responderDireto(html){
    try{ maThread.push({ who:'bot', txt: html }); }catch(e){}
    if(typeof renderAssistant === 'function') renderAssistant();
  }
  function perguntaUsuario(texto){
    try{ maThread.push({ who:'user', txt: texto }); }catch(e){}
    if(typeof renderAssistant === 'function') renderAssistant();
  }
  const btnPergunta = c => ({ rotulo: c.rotulo,
    onclick: c.acao ? `vetor32Acao('${c.acao}')` : `vetorPergunta('${jsStr(c.pergunta)}')` });
  const btnsSimNao = () => [
    { rotulo:'Sim, pode fazer', onclick:'vetor32Sim()' },
    { rotulo:'Não, deixa assim', onclick:'vetor32Nao()' }];

  // ----- treino de hoje / amanhã (plano real, os dois módulos) -----
  function treinoDoDia(dayIdx){
    const ordem = [state.active, state.active === 'lift' ? 'run' : 'lift'];
    for(const modKey of ordem){
      const mod = state.modules && state.modules[modKey];
      if(!mod || !mod.plan || !Array.isArray(mod.plan.workouts)) continue;
      const w = mod.plan.workouts.find(x => x.dayIdx === dayIdx);
      if(w) return { modKey, mod, w };
    }
    return null;
  }
  function nomeTreino(info){
    if(!info) return 'treino';
    if(info.modKey === 'lift') return 'Treino ' + (info.w.k || '') +
      ((info.w.parts && info.w.parts.length) ? ' (' + info.w.parts.join(' + ') + ')' : '');
    return String(info.w.name || 'Corrida').split('(')[0].trim();
  }
  function jaFezHoje(info){
    try{ return typeof entriesHoje === 'function' && entriesHoje(info.mod).length > 0; }catch(e){ return false; }
  }
  function jaPuladoHoje(info){
    try{
      const d = new Date(); d.setHours(0,0,0,0);
      return (state.skips || []).some(s => s.at === d.getTime() && s.module === info.modKey &&
        (typeof skipEDoTreino !== 'function' || skipEDoTreino(s, info.w)));
    }catch(e){ return false; }
  }
  function vetor32AbrirTreinoHoje(){
    const info = treinoDoDia(typeof getDayIdx === 'function' ? getDayIdx() : 1);
    if(!info){ if(typeof toast === 'function') toast('Hoje não há treino no plano.'); return false; }
    try{ if(typeof closeModal === 'function') closeModal(); }catch(e){}
    if(state.active !== info.modKey){ state.active = info.modKey; if(typeof saveData === 'function') saveData(); }
    if(typeof openSession === 'function') openSession(info.w.k != null ? info.w.k : info.w.dayIdx);
    else if(typeof goTab === 'function') goTab('sessions');
    return true;
  }

  // ----- ações novas com confirmação (nunca executam sem o sim) -----
  function pedirConfirmacao(tipo, dados, pergunta){
    pendente32 = { tipo, dados };
    responderDireto(pergunta + botoesHtml(btnsSimNao()));
  }
  function acaoIniciar(){
    const info = treinoDoDia(getDayIdx());
    if(!info) return responderDireto('Hoje é dia de descanso no seu plano — não há treino para iniciar.' +
      botoesHtml([{ rotulo:'Meu próximo treino', onclick:"vetorPergunta('Quando é meu próximo treino?')" },
                  { rotulo:'Semana de corrida', onclick:'vetor32SemanaCorrida()' }]));
    if(jaPuladoHoje(info)) return responderDireto(`Você marcou o <b>${esc(nomeTreino(info))}</b> de hoje como pulado. Quer reativar e abrir mesmo assim?` +
      botoesHtml([{ rotulo:'Reativar e abrir', onclick:'vetor32ReativarEAbrir()' },
                  { rotulo:'Não, deixa assim', onclick:'vetor32Nao()' }]));
    const feito = jaFezHoje(info);
    pedirConfirmacao('iniciar', {}, (feito
      ? `Você já registrou treino hoje. Quer abrir o <b>${esc(nomeTreino(info))}</b> mesmo assim?`
      : `Abrir seu treino de hoje, <b>${esc(nomeTreino(info))}</b>?`));
  }
  function acaoPular(remarcar){
    const info = treinoDoDia(getDayIdx());
    if(!info) return responderDireto('Hoje já é dia de descanso no plano — nada para ' + (remarcar ? 'remarcar' : 'pular') + '.');
    if(jaFezHoje(info)) return responderDireto('Você já treinou hoje — esse já está no histórico, não precisa pular.');
    if(jaPuladoHoje(info)) return responderDireto(`O <b>${esc(nomeTreino(info))}</b> de hoje já está marcado como pulado.` +
      botoesHtml([{ rotulo:'Desfazer (quero treinar)', onclick:`vetor32DesfazerPular('${info.modKey}','${jsStr(info.w.k != null ? info.w.k : info.w.dayIdx)}')` }]));
    pedirConfirmacao(remarcar ? 'remarcar' : 'pular', { modKey: info.modKey, k: info.w.k, dayIdx: info.w.dayIdx },
      remarcar
        ? `Remarcar o <b>${esc(nomeTreino(info))}</b> de hoje para amanhã? Seu plano semanal não muda: hoje vira descanso e amanhã eu te lembro aqui na tela inicial.`
        : `Pular o <b>${esc(nomeTreino(info))}</b> de hoje? Não conta como falta e dá para desfazer.`);
  }
  // mesma escrita de estado do skipWorkout() do app.js (state.skips), sem fechar o chat
  function executarPular(dados, remarcar){
    const mod = state.modules[dados.modKey];
    const w = mod && mod.plan && (mod.plan.workouts || []).find(x => String(x.k) === String(dados.k) || x.dayIdx === dados.dayIdx);
    const d = new Date(); d.setHours(0,0,0,0);
    state.skips = state.skips || [];
    const kk = w ? w.k : dados.k, di = w ? w.dayIdx : dados.dayIdx;
    if(!state.skips.some(s => s.at === d.getTime() && s.module === dados.modKey &&
        (typeof skipEDoTreino !== 'function' || skipEDoTreino(s, w || { k:kk, dayIdx:di }))))
      state.skips.push({ at: d.getTime(), module: dados.modKey, k: kk, dayIdx: getDayIdx(), planDay: di });
    if(state.skips.length > 120) state.skips = state.skips.slice(-120);
    if(remarcar){
      const amanha = new Date(d.getTime() + 86400000);
      state.ui = state.ui || {};
      state.ui.vetorRemarcado = { modKey: dados.modKey, k: kk, de: d.getTime(),
        para: amanha.getFullYear() + '-' + String(amanha.getMonth() + 1).padStart(2,'0') + '-' + String(amanha.getDate()).padStart(2,'0') };
    }
    if(typeof saveData === 'function') saveData();
    responderDireto((remarcar
      ? 'Remarcado. Hoje é descanso sem cobrança; amanhã o lembrete aparece na tela inicial e o treino do plano continua o dele.'
      : 'Treino de hoje pulado, sem cobrança. Descansar quando o corpo pede também é treino.') +
      botoesHtml([{ rotulo:'Desfazer', onclick:`vetor32DesfazerPular('${dados.modKey}','${jsStr(kk != null ? kk : di)}')` }]));
  }
  function vetor32DesfazerPular(modKey, k){
    try{
      const mod = state.modules[modKey];
      const w = mod && mod.plan && (mod.plan.workouts || []).find(x => String(x.k) === String(k) || String(x.dayIdx) === String(k));
      const d = new Date(); d.setHours(0,0,0,0);
      state.skips = (state.skips || []).filter(s => !(s.at === d.getTime() && s.module === modKey &&
        (typeof skipEDoTreino !== 'function' || skipEDoTreino(s, w || { k, dayIdx: getDayIdx() }))));
      if(state.ui && state.ui.vetorRemarcado && state.ui.vetorRemarcado.modKey === modKey) delete state.ui.vetorRemarcado;
      if(typeof saveData === 'function') saveData();
      responderDireto('Desfeito — treino de hoje reativado.' +
        botoesHtml([{ rotulo:'Iniciar o treino de hoje', onclick:"vetor32Acao('iniciar')" }]));
    }catch(e){}
  }
  function vetor32ReativarEAbrir(){
    const info = treinoDoDia(getDayIdx());
    if(info){
      const d = new Date(); d.setHours(0,0,0,0);
      state.skips = (state.skips || []).filter(s => !(s.at === d.getTime() && s.module === info.modKey &&
        (typeof skipEDoTreino !== 'function' || skipEDoTreino(s, info.w))));
      if(typeof saveData === 'function') saveData();
    }
    vetor32AbrirTreinoHoje();
  }

  // ----- registrar série por texto (mesma entrada aberta de hoje do openSetLog) -----
  function candidatosSerie(textoEx){
    const alvo = norm(textoEx);
    const palavras = alvo.split(/\s+/).filter(p => p.length >= 3);
    const pontua = nome => {
      const n = norm(nome);
      if(n.includes(alvo)) return 3;
      if(palavras.length && palavras.every(p => n.includes(p))) return 2;
      return 0;
    };
    const hoje = [];
    try{
      const info = treinoDoDia(getDayIdx());
      const exs = (info && info.modKey === 'lift' && info.w.exercises) || [];
      exs.forEach(ex => { if(ex && ex.name && pontua(ex.name) > 0) hoje.push(ex.name); });
    }catch(e){}
    if(hoje.length === 1) return hoje;
    const todos = [];
    try{ EX_BANK.forEach(c => c.items.forEach(ex => { if(pontua(ex.name) > 0 && !todos.includes(ex.name)) todos.push(ex.name); })); }catch(e){}
    const unicos = [...new Set([...hoje, ...todos])];
    return unicos.slice(0, 4);
  }
  function acaoSerie(parse){
    const cands = candidatosSerie(parse.exercicioTexto);
    if(!cands.length) return responderDireto(
      `Não achei “${esc(parse.exercicioTexto)}” na biblioteca de exercícios. Confira o nome como aparece no treino, ex.: “supino reto com barra ${String(parse.peso).replace('.', ',')} por ${parse.reps}”.` +
      botoesHtml([{ rotulo:'Abrir o treino de hoje', onclick:"vetor32Acao('iniciar')" }]));
    if(cands.length > 1) return responderDireto(
      `Qual exercício é? (${String(parse.peso).replace('.', ',')} kg × ${parse.reps} reps)` +
      botoesHtml(cands.map(nome => ({ rotulo: nome,
        onclick: `vetor32SerieEscolher('${jsStr(nome)}',${parse.peso},${parse.reps})` }))));
    vetor32SerieEscolher(cands[0], parse.peso, parse.reps);
  }
  function vetor32SerieEscolher(nome, peso, reps){
    pedirConfirmacao('serie', { nome, peso, reps },
      `Registrar 1 série de <b>${esc(nome)}</b>: <b>${String(peso).replace('.', ',')} kg × ${reps} reps</b>? Entra nas séries de hoje, igual a registrar na tela do treino.`);
  }
  function executarSerie(dados){
    try{
      const exId = typeof slug === 'function' ? slug(dados.nome) : norm(dados.nome).replace(/[^a-z0-9]+/g, '-');
      state.progress = state.progress || {};
      const logs = state.progress[exId] || [];
      const hoje = new Date(); hoje.setHours(0,0,0,0);
      let entry = logs.find(p => { const d = new Date(p.date); d.setHours(0,0,0,0);
        return p && !p.sid && d.getTime() === hoje.getTime(); });
      if(!entry){ entry = { date: Date.now(), sets: [] }; logs.push(entry); state.progress[exId] = logs; }
      entry.sets = entry.sets || [];
      entry.sets.push({ peso: dados.peso, reps: dados.reps });
      if(typeof saveData === 'function') saveData();
      ctxDefinir({ exercicio: dados.nome, modalidade: 'musculacao' });
      responderDireto(`Série registrada: <b>${esc(dados.nome)}</b> — ${String(dados.peso).replace('.', ',')} kg × ${dados.reps} reps (${entry.sets.length} série(s) hoje neste exercício). Ao salvar o treino, ela entra no histórico junto.` +
        botoesHtml([{ rotulo:'Desfazer esta série', onclick:`vetor32DesfazerSerie('${jsStr(exId)}',${dados.peso},${dados.reps})` },
                    { rotulo:'Abrir o treino de hoje', onclick:"vetor32Acao('iniciar')" }]));
    }catch(e){ responderDireto('Não consegui registrar agora. Tente pela tela do treino, tocando no exercício.'); }
  }
  function vetor32DesfazerSerie(exId, peso, reps){
    try{
      const hoje = new Date(); hoje.setHours(0,0,0,0);
      const entry = (state.progress[exId] || []).find(p => { const d = new Date(p.date); d.setHours(0,0,0,0);
        return p && !p.sid && d.getTime() === hoje.getTime(); });
      if(entry && entry.sets){
        for(let i = entry.sets.length - 1; i >= 0; i--){
          if(+entry.sets[i].peso === +peso && +entry.sets[i].reps === +reps){ entry.sets.splice(i, 1); break; }
        }
        if(typeof saveData === 'function') saveData();
      }
      responderDireto('Série removida das séries de hoje.');
    }catch(e){}
  }

  // ----- contexto: "e amanhã?", "troca esse", "sobe quanto?" -----
  function exerciciosRecentes(){
    try{
      return Object.entries(state.progress || {})
        .map(([id, arr]) => ({ id, ult: Math.max(0, ...(arr || []).map(p => +p.date || 0)) }))
        .filter(x => x.ult > 0).sort((a, b) => b.ult - a.ult).slice(0, 3)
        .map(x => { let nome = x.id;
          try{ EX_BANK.forEach(c => c.items.forEach(ex => { if(slug(ex.name) === x.id) nome = ex.name; })); }catch(e){}
          return nome; });
    }catch(e){ return []; }
  }
  function pedirExercicioContexto(tipo){
    const recentes = exerciciosRecentes();
    if(!recentes.length) return responderDireto('De qual exercício você está falando? Me diga o nome, ex.: “supino reto com barra”, que eu sigo daí.');
    responderDireto('De qual exercício?' + botoesHtml(recentes.map(nome =>
      ({ rotulo: nome, onclick: `vetor32CtxExercicio('${jsStr(nome)}','${tipo}')` }))));
  }
  function vetor32CtxExercicio(nome, tipo){
    ctxDefinir({ exercicio: nome, modalidade: 'musculacao' });
    perguntaUsuario(nome);
    responderFollowUp(tipo, ctxConversa());
  }
  function alternativasDe(nome){
    try{
      let grupo = null, atual = null;
      EX_BANK.forEach(c => c.items.forEach(ex => { if(ex.name === nome){ grupo = c; atual = ex; } }));
      if(!grupo) return [];
      const equip = ((state.modules.lift || {}).setup || {}).equip;
      return grupo.items.filter(ex => ex.name !== nome && (!equip || !ex.equip || ex.equip.includes(equip)))
        .slice(0, 3).map(ex => ex.name);
    }catch(e){ return []; }
  }
  function responderFollowUp(tipo, ctx){
    if(tipo === 'amanha'){
      const amanhaIdx = (getDayIdx() % 7) + 1;
      const info = treinoDoDia(amanhaIdx);
      if(!info) return responderDireto('Amanhã é dia de descanso no seu plano. Aproveite para recuperar — sono e proteína fazem metade do trabalho.' +
        botoesHtml([{ rotulo:'Semana de corrida', onclick:'vetor32SemanaCorrida()' },
                    { rotulo:'Resumo da semana', onclick:"vetor32Acao('resumo')" }]));
      const nota = mt32vNotaMemoria(vetor32Memoria(), 'treino de amanha ' + (info.modKey === 'run' ? 'corrida' : 'musculacao'));
      return responderDireto(`Amanhã: <b>${esc(nomeTreino(info))}</b> (${info.modKey === 'run' ? 'corrida' : 'musculação'}).` +
        (nota ? '<br><br>' + nota : '') +
        botoesHtml(info.modKey === 'run'
          ? [{ rotulo:'Ver semana de corrida', onclick:'vetor32SemanaCorrida()' }]
          : [{ rotulo:'Meu próximo treino', onclick:"vetorPergunta('Quando é meu próximo treino?')" }]));
    }
    if(tipo === 'troca'){
      if(!ctx.exercicio) return pedirExercicioContexto('troca');
      const alts = alternativasDe(ctx.exercicio);
      return responderDireto(`Trocar <b>${esc(ctx.exercicio)}</b>: alternativas do mesmo grupo, para o seu equipamento:` +
        (alts.length ? '<br>' + alts.map(a => '• ' + esc(a)).join('<br>') : '<br>Não achei alternativa direta na biblioteca.') +
        '<br><br>Eu não troco sozinho no seu plano — a troca de verdade é na tela do treino, no exercício. Quer ver como faz alguma?' +
        botoesHtml([...alts.slice(0, 2).map(a => ({ rotulo: 'Como fazer: ' + a, onclick: `vetorPergunta('Como fazer ${jsStr(a)}')` })),
                    { rotulo:'Abrir o treino de hoje', onclick:"vetor32Acao('iniciar')" }]));
    }
    if(tipo === 'carga' || tipo === 'series'){
      if(!ctx.exercicio) return pedirExercicioContexto(tipo);
      let sessoes = [];
      try{
        const exId = slug(ctx.exercicio);
        sessoes = (state.progress[exId] || []).filter(p => p && p.sets && p.sets.length)
          .map(p => ({ at: p.date, sets: p.sets, rpe: +p.rpe || 0 })).sort((a, b) => a.at - b.at);
      }catch(e){}
      if(!sessoes.length) return responderDireto(
        `Ainda não tenho séries registradas de <b>${esc(ctx.exercicio)}</b> para sugerir carga sem inventar. Registre uma série (pode ser por aqui: “${esc(norm(ctx.exercicio).split(' ').slice(0, 2).join(' '))} 40 por 10”) que eu passo a acompanhar.`);
      const ult = sessoes[sessoes.length - 1];
      const top = ult.sets.reduce((b, s) => ((+s.peso || 0) > (+b.peso || 0) ? s : b), ult.sets[0]);
      let sugestao = '';
      try{
        if(typeof MT31 !== 'undefined' && MT31.progressao){
          const R = MT31.progressao(sessoes, { lo: 8, hi: 12 });
          if(R && R.acao !== 'sem-dados') sugestao = `<br><br>${esc(R.motivo)}${R.cargaSugerida ? ` Sugestão: <b>${String(R.cargaSugerida).replace('.', ',')} kg</b> — quem confirma é você, na hora de treinar.` : ''}`;
        }
      }catch(e){}
      const nota = mt32vNotaMemoria(vetor32Memoria(), 'aumentar carga treino');
      return responderDireto(`<b>${esc(ctx.exercicio)}</b>: última sessão com ${ult.sets.length} série(s), topo de <b>${String(top.peso).replace('.', ',')} kg × ${top.reps}</b>.` +
        sugestao + (nota ? '<br><br>' + nota : ''));
    }
  }

  // ----- resumo semanal + semana de corrida -----
  function vetor32DadosResumo(){
    const hist = typeof mtHist === 'function' ? mtHist() : [];
    return mt32vResumoSemanal(hist);
  }
  function vetor32Resumo(){
    const R = vetor32DadosResumo();
    const acaoBtn = R.acao === 'semana_corrida'
      ? { rotulo:'Ver semana de corrida', onclick:'vetor32SemanaCorrida()' }
      : { rotulo:'Iniciar o treino de hoje', onclick:"vetor32Acao('iniciar')" };
    const entregar = () => { perguntaUsuario('Resumo da semana');
      responderDireto(R.texto + botoesHtml([acaoBtn,
        { rotulo:'Conversar sobre isso', onclick:"vetorPergunta('Como estou indo?')" }])); };
    const modal = $('modal-back');
    if(modal && modal.classList.contains('on') && $('ma-thread')) entregar();
    else { if(typeof openAssistant === 'function') openAssistant(); setTimeout(entregar, 900); }
  }
  function vetor32SemanaCorrida(){
    if(typeof rc31SemanaCorrida === 'function') rc31SemanaCorrida();
    else if(typeof vetorPergunta === 'function') vetorPergunta('Monte meu plano de corrida');
  }
  function vetor32Acao(acao){
    if(acao === 'iniciar') acaoIniciar();
    else if(acao === 'pular') acaoPular(false);
    else if(acao === 'remarcar') acaoPular(true);
    else if(acao === 'resumo') vetor32Resumo();
    else if(acao === 'semana_corrida') vetor32SemanaCorrida();
  }
  function vetor32Sim(){
    if(!pendente32) return;
    perguntaUsuario('Sim, pode fazer');
    const p = pendente32; pendente32 = null;
    if(p.tipo === 'iniciar'){ responderDireto('Abrindo seu treino de hoje. Bom treino — execução primeiro, carga depois.');
      setTimeout(vetor32AbrirTreinoHoje, 700); }
    else if(p.tipo === 'pular') executarPular(p.dados, false);
    else if(p.tipo === 'remarcar') executarPular(p.dados, true);
    else if(p.tipo === 'serie') executarSerie(p.dados);
  }
  function vetor32Nao(){
    if(pendente32){ pendente32 = null; perguntaUsuario('Não, deixa assim');
      responderDireto('Tudo bem, deixei como estava. Se mudar de ideia, é só falar.'); }
  }

  // ----- ouvir a resposta (TTS do aparelho, sem promessa: só se existir) -----
  // RC32.1: a voz padrão do aparelho costuma ser a mais robótica. Escolhe a melhor
  // voz pt-BR disponível (Google/Microsoft natural primeiro), limpa marcações do
  // texto e lê frase a frase, com pausa natural entre elas.
  function vetor32MelhorVoz(){
    // RC32.2: voz masculina por padrão (combina com o personagem), feminina opcional
    // nas configurações de som — seleção em 99999-rc322-personagem.js (MT322).
    try{
      if(typeof window.vetor322EscolherVoz === 'function')
        return window.vetor322EscolherVoz().voz;
      const pt = (window.speechSynthesis.getVoices() || [])
        .filter(v => /^pt[-_]BR/i.test(v.lang || ''));
      return pt[0] || null;
    }catch(e){ return null; }
  }
  function vetor32Ouvir(btn){
    try{
      if(!('speechSynthesis' in window)) return;
      if(window.speechSynthesis.speaking){ window.speechSynthesis.cancel(); return; }
      const bolha = btn && btn.closest('div');
      const texto = (bolha ? bolha.textContent : '').replace(/Ouvir|Parar/g, '')
        .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '')
        .replace(/\*\*|__|`/g, '').replace(/https?:\/\/\S+/g, '')
        .replace(/\s+/g, ' ').trim();
      if(!texto) return;
      const falar = () => {
        const voz = vetor32MelhorVoz();
        const frases = texto.slice(0, 900).match(/[^.!?…]+[.!?…]*/g) || [texto];
        frases.map(f => f.trim()).filter(Boolean).forEach(f => {
          const u = new SpeechSynthesisUtterance(f);
          u.lang = 'pt-BR'; u.rate = 0.98; u.pitch = 1;
          if(voz) u.voice = voz;
          window.speechSynthesis.speak(u);
        });
      };
      // em alguns aparelhos a lista de vozes só chega depois do primeiro pedido
      if(!(window.speechSynthesis.getVoices() || []).length){
        let feito = false;
        const aoChegar = () => { if(!feito){ feito = true; falar(); } };
        window.speechSynthesis.addEventListener('voiceschanged', aoChegar, { once: true });
        setTimeout(aoChegar, 400);
      } else falar();
    }catch(e){}
  }
  // STT (falar com o Vetor) NÃO foi implementado: SpeechRecognition no Android/PWA é
  // inconsistente e pede permissão de microfone sem fallback confiável. Fica documentado
  // como não feito em vez de prometer o que a plataforma não entrega.

  // ----- prontidão real + memória no vetorCtx (sem editar a parte B da RC31) -----
  if(typeof vetorCtx === 'function'){
    const _ctx0 = vetorCtx;
    vetorCtx = function(){
      const ctx = _ctx0.apply(this, arguments) || {};
      try{
        const P = typeof mtProntidao === 'function' ? mtProntidao() : null;
        ctx.prontidao = P;
        ctx.memoria = vetor32Memoria();
        if(typeof MT31 !== 'undefined' && MT31.personalizacao){
          const p = (state.user && state.user.profile) || {};
          const setup = ((state.modules && state.modules.lift) || {}).setup || {};
          const dorRecente = ctx.memoria.some(m => m.tipo === 'dor' && Date.now() - (m.em || 0) <= 21 * 86400000);
          ctx.personalizacao = MT31.personalizacao({
            experiencia: setup.level || p.level || 'iniciante',
            objetivo: setup.goal || p.goal || '',
            idade: +p.age || 0,
            sexo: p.sex === 'f' ? 'feminino' : p.sex === 'm' ? 'masculino' : '',
            diasDisponiveis: +setup.days || 0,
            limitacoes: !!((state.user && state.user.pain && state.user.pain.length) || dorRecente),
            recuperacao: mt32vRecuperacao(P),
          });
        }
      }catch(e){}
      return ctx;
    };
    window.vetorCtx = vetorCtx;
  }

  // ----- nota de memória nas respostas do fluxo existente -----
  if(typeof maReply === 'function'){
    const _reply0 = maReply;
    maReply = function(txt, work){
      try{
        if(typeof txt === 'string' && ultimaPergunta32 && Date.now() - ultimaNotaEm > 10 * 60000){
          const nota = mt32vNotaMemoria(vetor32Memoria(), ultimaPergunta32);
          if(nota && !txt.includes(nota.slice(0, 40))){ txt = txt + '<br><br>' + nota; ultimaNotaEm = Date.now(); }
        }
      }catch(e){}
      return _reply0.call(this, txt, work);
    };
    window.maReply = maReply;
  }

  // ----- o embrulho principal da conversa -----
  if(typeof maAskText === 'function'){
    const _ask0 = maAskText;   // já inclui o embrulho da RC31 (identidade/corrida/divisão)
    maAskText = function(){
      const inp = $('ma-input');
      const txt = inp ? inp.value.trim() : '';
      if(!txt) return _ask0.apply(this, arguments);
      ultimaPergunta32 = txt;
      observar(txt);   // memória + contexto gravam mesmo quando quem responde é o fluxo antigo
      const tNorm = norm(txt).replace(/[!?.]+$/, '').trim();
      // sim/não da ação nova pendente
      if(pendente32 && /^(sim|s|isso|pode|manda|claro|quero|beleza|ok|confirma|aceito)$/.test(tNorm)){
        inp.value = ''; vetor32Sim(); return;
      }
      if(pendente32 && /^(nao|n|deixa|cancela|melhor nao|nem)$/.test(tNorm)){
        inp.value = ''; vetor32Nao(); return;
      }
      // pergunta pendente do fluxo antigo (dor onde? sugestão? confirmação?) manda no turno
      let legadoPendente = false;
      try{ legadoPendente = typeof maPending !== 'undefined' && !!maPending; }catch(e){}
      if(legadoPendente) return _ask0.apply(this, arguments);
      const consumir = () => { inp.value = ''; perguntaUsuario(txt); };
      // 1) continuação de conversa (2–3 turnos)
      const fu = mt32vFollowUp(txt, ctxConversa());
      if(fu){ consumir(); responderFollowUp(fu.tipo, ctxConversa()); return; }
      // 2) registrar série por texto
      const serie = mt32vParseSerie(txt);
      if(serie){ consumir(); acaoSerie(serie); return; }
      // 3) ações novas e resumo/semana com confiança alta
      const interp = mt32vInterpretar(txt);
      if(interp.confianca === 'alta' && interp.candidatos[0] && interp.candidatos[0].acao){
        consumir(); vetor32Acao(interp.candidatos[0].acao); return;
      }
      // 4) o fluxo existente reconhece → vai intacto (comandos de sempre sem regressão)
      let reconhecido = mt32vLegadoReconhece(txt);
      try{ if(!reconhecido && typeof maInterpret === 'function' && maInterpret(txt)) reconhecido = true; }catch(e){}
      try{ if(!reconhecido && typeof MT31 !== 'undefined' && MT31.intencao(txt)) reconhecido = true; }catch(e){}
      try{ if(!reconhecido && typeof maSmallTalk === 'function' && maSmallTalk(txt)) reconhecido = true; }catch(e){}
      if(reconhecido) return _ask0.apply(this, arguments);
      // 5) sinônimo/erro de digitação que o fluxo antigo passa a reconhecer
      const corrigido = mt32vCorrigir(txt);
      if(corrigido !== norm(txt)){
        let ok = mt32vLegadoReconhece(corrigido);
        try{ if(!ok && typeof maInterpret === 'function' && maInterpret(corrigido)) ok = true; }catch(e){}
        try{ if(!ok && typeof MT31 !== 'undefined' && MT31.intencao(corrigido)) ok = true; }catch(e){}
        if(ok){ inp.value = corrigido; return _ask0.apply(this, arguments); }
      }
      // 6) intenção conhecida com confiança alta → frase canônica pelo fluxo existente
      if(interp.confianca === 'alta' && interp.candidatos[0] && interp.candidatos[0].pergunta){
        inp.value = interp.candidatos[0].pergunta;
        return _ask0.apply(this, arguments);
      }
      // 7) confiança média → desambiguação com botões; baixa → 3 comandos próximos
      consumir();
      if(interp.confianca === 'media'){
        responderDireto('Quero acertar: você quis dizer qual destes?' +
          botoesHtml(interp.candidatos.map(btnPergunta)));
      } else {
        try{ if(typeof logUnknownQuestion === 'function') logUnknownQuestion(txt); }catch(e){}
        responderDireto('Essa eu ainda não sei responder — guardei sua pergunta para virar melhoria. Enquanto isso, um destes ajuda?' +
          botoesHtml(interp.candidatos.map(btnPergunta)));
      }
    };
    window.maAskText = maAskText;
  }

  // ----- acabamento do chat: avatar V, chips sem emoji-ícone, chips novos, botão ouvir -----
  function posProcessoChat(){
    try{
      const box = $('modal-inner'); if(!box) return;
      box.querySelectorAll('div').forEach(d => {
        if(d.children.length === 0 && d.textContent.trim() === 'M' && d.style.borderRadius === '50%') d.textContent = 'V';
      });
      const sugs = $('ma-sugs');
      if(sugs){
        sugs.querySelectorAll('button').forEach(b => {
          const limpo = b.textContent.replace(/^[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\s]+/u, '').trim();
          if(limpo && limpo !== b.textContent) b.textContent = limpo;
        });
        if(pendente32 && !sugs.querySelector('.v32-chip-sim')){
          sugs.insertAdjacentHTML('afterbegin',
            `<button class="btn btn-ghost v32-chip-sim" style="padding:7px 12px;font-size:12px;white-space:nowrap;flex-shrink:0;border-color:var(--primary)" onclick="vetor32Sim()">Sim, pode fazer</button>` +
            `<button class="btn btn-ghost v32-chip-sim" style="padding:7px 12px;font-size:12px;white-space:nowrap;flex-shrink:0" onclick="vetor32Nao()">Não, deixa assim</button>`);
        }
        if(!sugs.querySelector('.v32-chip')){
          sugs.insertAdjacentHTML('afterbegin',
            `<button class="btn btn-ghost v32-chip" style="padding:7px 12px;font-size:12px;white-space:nowrap;flex-shrink:0;border-color:var(--primary)" onclick="vetor32Acao('resumo')">Resumo da semana</button>` +
            `<button class="btn btn-ghost v32-chip" style="padding:7px 12px;font-size:12px;white-space:nowrap;flex-shrink:0;border-color:var(--primary)" onclick="vetor32SemanaCorrida()">Semana de corrida</button>`);
        }
      }
      if('speechSynthesis' in window){
        const th = $('ma-thread');
        if(th) th.querySelectorAll('div[style*="tint-primary"]').forEach(bolha => {
          if(bolha.querySelector('.v32-ouvir') || bolha.textContent.trim().length < 25) return;
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'v32-ouvir'; b.textContent = 'Ouvir';
          b.setAttribute('aria-label', 'Ouvir esta resposta');
          b.onclick = () => vetor32Ouvir(b);
          bolha.appendChild(b);
        });
      }
    }catch(e){}
  }
  if(typeof renderAssistant === 'function'){
    const _render0 = renderAssistant;
    renderAssistant = function(){ const r = _render0.apply(this, arguments); posProcessoChat(); return r; };
    window.renderAssistant = renderAssistant;
  }
  if(typeof maRefreshThread === 'function'){
    const _refresh0 = maRefreshThread;
    maRefreshThread = function(){ const r = _refresh0.apply(this, arguments); posProcessoChat(); return r; };
    window.maRefreshThread = maRefreshThread;
  }

  const css = document.createElement('style'); css.id = 'rc32-vetor-css';
  css.textContent = `
.v32-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.v32-btn{padding:8px 13px;font-size:12.5px;min-height:38px;border-color:var(--primary)}
.v32-ouvir{display:block;margin-top:8px;padding:4px 10px;font-size:11.5px;font-weight:700;color:var(--primary-2,var(--primary));
  border:1px solid var(--line-primary,var(--border));border-radius:999px;background:transparent;cursor:pointer;min-height:28px}`;
  document.head.appendChild(css);

  Object.assign(window, { vetor32Resumo, vetor32DadosResumo, vetor32Acao, vetor32Sim, vetor32Nao,
    vetor32SerieEscolher, vetor32DesfazerSerie, vetor32DesfazerPular, vetor32ReativarEAbrir,
    vetor32Ouvir, vetor32AbrirTreinoHoje, vetor32SemanaCorrida, vetor32CtxExercicio,
    vetor32Memoria, vetor32Lembrar });
})();
