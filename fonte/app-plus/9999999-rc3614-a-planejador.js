// =====================================================================
// RC 36.14 — PLANEJADOR: a IA (e o próprio app) monta planos completos em todas as modalidades
//  • Musculação e corrida usam os MESMOS geradores do app (generatePlan): a IA diz dias e preferências,
//    o app monta, valida e mostra a prévia. Nada é gravado aqui: quem grava é mt369Aplicar, depois do Confirmar.
//  • RC 36.56: plano é só de musculação e de corrida. Caminhada e ciclismo são registros (contam na recuperação, no histórico e na Semana do dia em que foram feitos).
//  • Equipamento nunca é presumido: vale o cadastro, o histórico, a memória e o que o aluno ESCREVEU.
//    Sem informação: musculação com peso do corpo, corrida ao ar livre.
// =====================================================================
const MTPlan = (function(){
  const DIA = 86400000;
  const NOME = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const DIAS = { segunda:1, seg:1, terca:2, ter:2, quarta:3, qua:3, quinta:4, qui:4, sexta:5, sex:5, sabado:6, sab:6, domingo:7, dom:7 };
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const dia = t => (Number.isInteger(+t) && +t >= 1 && +t <= 7) ? +t : DIAS[norm(t).replace(/-feira/, '').split(/[\s,]/)[0]] || 0;
  // lista de dias → números em ordem; null = não veio; false = tem dia que não existe ou repetido
  function dias(l){ if(!Array.isArray(l) || !l.length) return null; const d = l.map(dia); return d.some(x => !x) || new Set(d).size !== d.length ? false : d.sort((a, b) => a - b); }

  // ---------- o que o aluno informou sobre equipamento (frases dele, da mais nova para a mais antiga) ----------
  const EQ = { academia: /\bacademia\b|\bgym\b|smart ?fit/, halteres: /\bhalter(?:es)?\b/ };
  const EQ_NAO = { academia: /\b(?:nao|sem|parei|larguei)\b(?: \w+){0,4} (?:academia|gym)/, halteres: /\b(?:nao|sem)\b(?: \w+){0,3} halter/ };
  const CASA = /\b(?:treino|treinar|treinando|exercicios?) em casa\b|peso do corpo|sem equipamento/;
  function equipNasFrases(frases){
    for(const f of frases || []){ const t = norm(f);
      if(EQ_NAO.academia.test(t)) return EQ.halteres.test(t) && !EQ_NAO.halteres.test(t) ? 'halteres' : 'casa';
      if(EQ.academia.test(t)) return 'academia';
      if(EQ.halteres.test(t) && !EQ_NAO.halteres.test(t)) return 'halteres';
      if(CASA.test(t)) return 'casa'; }
    return '';
  }

  // RC 36.53: "aqui só tem halteres e banco", "academia sem polia" → o que dá para usar. Devolve { tem:[], falta:[] } ou null se a frase não limita nada
  const AP = { banco:/\bbancos?\b/, halteres:/\bhalter(?:es)?\b/, barra:/\bbarras?\b(?! (?:fixa|w)\b)|\banilhas?\b/, barraw:/\bbarra w\b/, smith:/\bsmith\b/, polia:/\bpolias?\b|\bcabos?\b|\bcross ?over\b|\bpulley\b|\bpuxador\b/, maquina:/\bmaquinas?\b|\bvoador\b|\bhammer\b/, barrafixa:/\bbarra fixa\b/, paralelas:/\bparalelas?\b/, legpress:/\bleg ?press\b/, hack:/\bhack\b/, extensora:/\bextensora\b/, flexora:/\bflexora\b/, adutora:/\badutora\b|\babdutora\b/, panturrilha:/\bpanturrilha (?:maquina|no aparelho)\b/, gluteo:/\bcaneleiras?\b/, kettlebell:/\bkettle ?bells?\b/, elastico:/\belasticos?\b|\bfaixas? elasticas?\b|\bmini ?bands?\b/ };
  const LIMITA = /\b(?:so|somente|apenas)\b(?: \w+){0,3} (?:tem|tenho|ha|com|uso|usando)\b|\b(?:tem|tenho|ha|com|uso|usando) (?:so|somente|apenas)\b|\b(?:pouco|poucos|menos) (?:equipamentos?|aparelhos?)\b|\bequipamentos?:|\bequipamento (?:limitado|reduzido)\b/;
  function aparelhos(texto){
    const t = norm(texto).replace(/[,;.!?]+/g, ' , '), lim = LIMITA.test(t.replace(/ , /g, ' ')), tem = [], falta = [];
    Object.keys(AP).forEach(k => { const m = AP[k].exec(t); if(!m) return; const antes = t.slice(0, m.index).split(' , ').pop().split(/\b(?:mas|so|com|porem)\b/).pop(); (/\b(?:sem|nao tem|nao tenho|nao ha|falta|nem)\b/.test(antes) ? falta : tem).push(k); });
    if(lim && tem.length) return { tem, falta };
    return falta.length && !tem.length ? { tem:[], falta } : null;
  }

  // ---------- quantidade de dias: o que o app aceita e o que explica ----------
  // o = { n, atual, nivel, freq (dias reais por semana, 4 semanas), temHist, nota (recuperação 0-100 ou null) }
  function conferirDiasForca(o){
    if(o.n < 2) return { erro:'O gerador de musculação monta de 2 a 6 dias por semana. Com 1 dia, a alternativa é um plano de 2 dias de corpo inteiro.' };
    if(o.n > 6) return { erro:'Musculação nos 7 dias não deixa nenhum dia para recuperar. A alternativa é até 6 dias, com 1 dia livre para descansar.' };
    const avisos = [];
    if(o.nivel === 'iniciante' && o.n >= 5) avisos.push(o.n + ' dias de musculação é muito para o nível iniciante. A alternativa mais segura são 3 ou 4 dias.');
    else if(o.atual && o.n > o.atual && o.temHist && o.freq < o.atual * 0.8) avisos.push('Nas últimas 4 semanas você fez em média ' + String(Math.round(o.freq * 10) / 10).replace('.', ',') + ' de ' + o.atual + ' treinos por semana. Se ' + o.n + ' pesar, firme primeiro os ' + o.atual + '.');
    if(o.nota != null && o.nota < 50 && (!o.atual || o.n > o.atual)) avisos.push('Sua recuperação está em ' + o.nota + '/100: comece a semana nova com cargas leves.');
    return { avisos };
  }
  // dias bem espalhados quando a IA só disse a quantidade; evita (se der) os dias já ocupados
  function espalhar(n, evitar){
    const ev = new Set(evitar || []), usados = [];
    const dist = (a, b) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b));
    while(usados.length < n && usados.length < 7){
      let best = 0, bs = -1e9;
      for(let d = 1; d <= 7; d++){ if(usados.includes(d)) continue; const s = (ev.has(d) ? -10 : 0) + (usados.length ? Math.min(...usados.map(u => dist(u, d))) * 2 : 0) - d * 0.01; if(s > bs){ bs = s; best = d; } }
      usados.push(best);
    }
    return usados.sort((a, b) => a - b);
  }

  // ---------- pedido do aluno: é para montar/mudar plano? ----------
  const ACAO = /\b(mont\w+|remont\w+|recome[cç]\w+|encerr\w+|cancel\w+|tir(?:a|e|ar)|remov\w+|organiz\w+|cri(?:a|e|ar)|refa(?:z|ca|zer)|aument\w+|acrescent\w+|adicion\w+|diminu\w+|reduz\w+|mud(?:a|e|ar)|alter(?:a|e|ar)|troc(?:a|ar|que)|ajust\w+|distribu\w+|encaix\w+|planej\w+|inclu\w+|pass(?:a|ar) para|coloc(?:a|ar|que|o)|bot(?:a|ar|e)|quero treinar)\b/;
  const ALVO = /\b(plano|planos|dias?|semana|rotina|treinos?|ficha|musculacao|corrida|correr|caminhada|caminhar|ciclismo|bike|bicicleta|cardio)\b/;
  const LIBEROU = /\b(pode (?:fazer|montar|mudar|alterar|aplicar|ser|criar|organizar)|manda ver|faz(?: isso| entao)|faca(?: isso| entao)?|monta entao|tem permissao|esta autorizad\w+|todos os dias|qualquer dia|disponivel)\b/;
  const PERGUNTA = /^(como|qual|quais|quanto|quantos|por que|porque|o que|quando|sera que|vale a pena|devo)\b/;
  // "monta um plano de ciclismo": não há plano disso. Tirando a caminhada e o pedal da frase, sobra pedido de treino?
  const CARDIO = '(?:caminhadas?|caminhar|ciclismo|bikes?|bicicletas?|pedal(?:ar|adas?)?)';
  const semCardio = t => t.replace(new RegExp('\\b(?:(?:planos?|treinos?|rotina|semana|dias?)(?: \\w+){0,2} (?:de|para|pra) )?' + CARDIO + '(?:(?:,| e| ou)? (?:de |a |o )?' + CARDIO + ')*\\b', 'g'), ' ');
  // só o ciclismo continua sem plano; a caminhada tem
  const soRegistro = texto => { const t = norm(texto); return /\b(?:ciclismo|bikes?|bicicletas?|pedal\w*)\b/.test(t) && !/\bcaminha/.test(t) && !/\b(?:nao|sem)\b(?: \w+){0,2} (?:bike|bicicleta)/.test(t) && ACAO.test(t) && !ALVO.test(semCardio(t)); };
  // pedidos que falam do plano sem um verbo de mudança: tempo por treino, equipamento de casa, volta de pausa
  const TEMPO = /\b(?:so|somente|apenas|no maximo|tenho)\b(?: \w+){0,3} (\d{2,3}) ?min\w*\b|\b(\d{2,3}) ?min\w* (?:por|ao|no) (?:dia|treino)\b/;
  const PAUSA = /\b(?:fiquei|estou|to|tem|faz|parad[oa]|parei|sem treinar)\b.{0,30}\b(?:dias?|semanas?|mes|meses)\b|\b(?:dias?|semanas?|mes|meses)\b.{0,20}\b(?:parad[oa]|sem treinar)\b/;
  const tempoDito = texto => { const m = TEMPO.exec(norm(texto)); const n = m ? +(m[1] || m[2]) : 0; return n >= 15 && n <= 120 ? n : 0; };
  const soCaminhar = texto => { const t = norm(texto); if(!/\bcaminha(?:da|das|r|ndo)\b/.test(t) || tirar(t).includes('caminhada') || /\bja (?:faco|fiz|faz)\b.{0,14}\bcaminha/.test(t)) return false; if(pedidoMisto(t)) return false; return !/\b(?:corrida|correr)\b/.test(t) || /\bcaminha\w*\b.*\b(?:depois|apos|ate)\b.*\b(?:corrida|correr)\b/.test(t); };
  const semanasDitas = texto => { const t = norm(texto); if(!/\b(?:depois|apos|ate)\b.*\b(?:corrida|correr)\b/.test(t)) return 0; const m = /\b(\d+|um|uma|dois|duas|tres|quatro|cinco|seis)\b (semanas?|mes|meses)\b/.exec(t); if(!m) return 4; const n = NUM[m[1]] || +m[1]; return Math.max(1, Math.min(16, /^mes/.test(m[2]) ? n*4 : n)); };
  // "passa a corrida de domingo pra terça e a musculação de sexta pra sábado": mais de uma troca na mesma frase
  function trocas(texto){
    const t = norm(texto).replace(/-feira\b/g,''), re = /\b(segunda|terca|quarta|quinta|sexta|sabado|domingo) (?:pela|pelo|para|por|pra|pro) (?:a |o )?(segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g, M = [...t.matchAll(re)];
    if(M.length < 2) return null; const ds = {}; let k = '', fim = 0;
    
    for(const m of M){ const antes = t.slice(fim, m.index), depois = t.slice(m.index + m[0].length, m.index + m[0].length + 24), de = dia(m[1]), para = dia(m[2]); fim = m.index + m[0].length;
      const c = ['musculacao', 'corrida'].filter(x => new RegExp('\\b' + MODR[x] + '\\b').test(antes)), dono = ['musculacao', 'corrida'].filter(x => atuais(x).includes(de));
      k = c.length === 1 ? c[0] : /^ (?:da|na|de) /.test(depois) && new RegExp('\\b' + MODR.corrida + '\\b').test(depois) ? 'corrida' : k || (dono.length === 1 ? dono[0] : ''); if(!k) return {};
      const L = ds[k] || atuais(k); if(!L.includes(de) || (L.includes(para) && L.length > 1)) return {}; ds[k] = L.map(d => d === de ? para : d).sort((a, b) => a - b); }
    return { ds };
  }
  function pedePlano(texto, anteriores){
    const t = norm(texto); if(soRegistro(t)) return false;
    if(!PERGUNTA.test(t) && !/\?\s*$/.test(t) && (trocas(t) || tempoDito(t) || (PAUSA.test(t) && /\b(?:re)?organiz|\bvolt|\brecome|\bmont/.test(t)) || (soCaminhar(t) && /\bquero|\bplano|\bmont|\bvou|\bcomec/.test(t)) || (equipNasFrases([t]) && /\bquero|\btreino\b|\btenho\b/.test(t)))) return true;
    if(!PERGUNTA.test(t) && (trocaDia(t) || ajuste(t))) return true;
    if(!PERGUNTA.test(t) && /\bquero (?:fazer )?(?:correr|corrida|musculacao|academia|um plano)\b/.test(t) && /\b(?:dias?|vezes|segunda|terca|quarta|quinta|sexta|sabado|domingo|semana|plano)\b|\d+x\b/.test(t)) return true;
    if(ACAO.test(t) && ALVO.test(t) && !(PERGUNTA.test(t) && !/\b(monte|monta|organize|crie|refaca)\b/.test(t))) return true;
    if((anteriores || []).length && /^(?:sim|ok|confirmo|pode|autorizo|isso|manda ver|faca|faz|monte|monta)\b/.test(t)){
      const pedido=pedidoAtual(anteriores.concat(texto));
      if(pedido && pedido!==texto && pedido!==t) return pedePlano(pedido,[]);
    }
    if(LIBEROU.test(t)) return ALVO.test(t);
    return false;
  }
  const liberou = t => LIBEROU.test(norm(t));
  // RC 36.53: o que o aluno mandou TIRAR ("sem plano de corrida", "encerra a corrida"). "Sem corrida na quarta" fala de um dia, não do plano.
  const MODR = { musculacao:'(?:musculacao|academia)', corrida:'(?:corridas?|correr)', caminhada:'(?:caminhadas?|caminhar)', ciclismo:'(?:ciclismo|bike|bicicleta|pedal(?:ar)?)' };
  const SO_DIA = /^\W*(?:que \w+ )?(?:segundas?|tercas?|quartas?|quintas?|sextas?|sabados?|domingos?|na|no|nas|nos|em|hoje|amanha|forte|fortes|intens\w+|long\w+|d[aeo]s? (?:segunda|terca|quarta|quinta|sexta|sabado|domingo|rua))\b/;
  function tirar(texto){
    const t = norm(texto).replace(/[.,;!?]+/g, ' ').replace(/\s+/g, ' ');
    return Object.keys(MODR).filter(m => {
      for(const re of [new RegExp('\\b(?:sem|tir(?:a|e|ar)|remov\\w+|encerr\\w+|cancel\\w+|exclu\\w+|par(?:a|ar|e|ei) (?:com|de)|nao quero(?: mais)?|nada de)(?: (?:o|a|os|as|de|do|da|meu|minha|plano|planos|treino|treinos|parte|com|mais|fazer|por)){0,4} ' + MODR[m] + '\\b', 'g'), new RegExp('\\b' + MODR[m] + ' (?:pode |quero |vou )?(?:encerr\\w+|cancel\\w+|tir(?:a|ar|e)|remov\\w+)\\b', 'g')]){
        let x; while((x = re.exec(t))) if(!SO_DIA.test(t.slice(x.index + x[0].length)) && !/\b(?:nao|nunca|sem)(?: quero| pode| precisa| vai)? $/.test(t.slice(0,x.index))) return true;
      }
      return false;
    });
  }

  // ---------- proposta montada pelo próprio app (sem IA), quando a IA não devolve um plano ----------
  // e = { texto (pedidos do aluno juntos), lift:{n, dias}|null, run:{n}|null, nivel }
  const NUM = { um:1, uma:1, dois:2, duas:2, tres:3, quatro:4, cinco:5, seis:6, sete:7 };
  // RC 36.65. Restrições expressas pelo aluno, separadas por modalidade.
  // Em "corrida começando por caminhada quinta e sábado", os dias são da corrida.
  const inicioCaminhando = /\b(?:comec\w*|inici\w*) (?:por |com |pela |a )?(?:uma )?caminha(?:da|r|ndo)?\b/;
  function pedidoMisto(t){return /\b(?:corrida|correr)\b/.test(t) && inicioCaminhando.test(t)}
  function textoAgenda(t){return pedidoMisto(t)?t.replace(inicioCaminhando,' '):t}
  function agenda(texto){
    const nomes=['','segunda','terca','quarta','quinta','sexta','sabado','domingo'];
    const t = textoAgenda(norm(texto)).replace(/-feiras?\b/g,'')
      .replace(/\b(segundas|tercas|quartas|quintas|sextas|sabados|domingos)\b/g,x=>x.slice(0,-1))
      .replace(/\b(seg|ter|qua|qui|sex|sab|dom)\b\.?(?=\s*[,;/]|\s+e\s+|$)/g,x=>nomes[dia(x.replace('.',''))])
      .replace(/\b(?:fins? de semana|fim de semana)\b/g,'sabado e domingo')
      .replace(/\b(segunda|terca|quarta|quinta|sexta|sabado|domingo)\s+(?:a|ate)\s+(segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g,(_,a,b)=>{
        const dias=[]; for(let i=dia(a);dias.length<7;i=i%7+1){dias.push(nomes[i]); if(i===dia(b)) break;}
        return dias.join(', ');
      }).replace(/\b(segunda|terca|quarta|quinta|sexta|sabado|domingo) (?:de )?(?:folga|livre|descanso)\b/g,'sem $1');
    const regras = {}, geral = {sim:[], nao:[]};
    const intervalo=/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\s+(?:a|ate)\s+(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/.test(norm(texto));
    let r = geral, negar = false, anterior = -1, inicioMod = false;
    const tokens = /\b(musculacao|academia|ficha|corridas?|correr|caminhada|caminhar|bike|ciclismo|segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g;
    let m;
    while((m=tokens.exec(t))){
      const palavra=m[0], d=dia(palavra);
      if(!d){
        const chave=/^corr/.test(palavra)||(/^caminha/.test(palavra)&&soCaminhar(t))?'corrida':/^(musculacao|academia|ficha)$/.test(palavra)?'musculacao':'outro';
        r=regras[chave] ||= {sim:[],nao:[]};
        inicioMod=/\b(?:sem|nao quero|nao posso|evitar|nada de)(?: fazer)? $/.test(t.slice(0,m.index));
        negar=false; anterior=tokens.lastIndex;
        continue;
      }
      const trecho=t.slice(Math.max(0,anterior),m.index);
      const antes=(inicioMod ? 'sem' : '') + trecho; inicioMod=false;
      if(/\b(?:nao (?:posso|consigo) treinar|sem treinar|descanso total|dia livre|folga geral)\b/.test(antes)) r=geral;
      anterior=tokens.lastIndex;
      if(/\b(?:comec\w*|inici\w*|a partir)\b(?: \w+){0,3} $/.test(antes)) continue;
      if(/\b(?:sem|nao|nem|menos|exceto|evitar|fora|folga|descanso|indisponivel)\b(?: \w+){0,5} $/.test(antes)) negar=true;
      else if(!/^[, ]*(?:e |ou )?(?:na |no |aos |as )?$/.test(antes)) negar=false;
      const lista=r[negar?'nao':'sim'];
      if(!lista.includes(d)) lista.push(d);
    }
    const tq=t.replace(/\b(?:um|uma) treinos?\b/g,'treino'); for(const x of tq.matchAll(/\b(\d+|um|uma|duas|dois|tres|quatro|cinco|seis|sete)\s*(?:dias?|vezes|x|treinos?)\b/g)){
      const antes=tq.slice(0,x.index), depois=tq.slice(x.index+x[0].length);
      const mods=antes.match(/\b(musculacao|academia|ficha|corridas?|correr|caminhada|caminhar|bike|ciclismo)\b/g)||[];
      const tipo=(/^\s*(?:de |para )?(musculacao|corrida|caminhada|bike)\b/.exec(depois)||[])[1] || mods.pop();
      const obj=!tipo?geral:/^corr/.test(tipo)||(/^caminha/.test(tipo)&&soCaminhar(t))?regras.corrida:/^(musculacao|academia|ficha)$/.test(tipo)?regras.musculacao:null;
      if(obj){
        const n=NUM[x[1]] || +x[1];
        if(!n || (obj.n && obj.n!==n)) obj.conflito=true;
        obj.n=n;
      }
    }
    if(intervalo) for(const r of Object.values(regras).concat(geral)){
      const havia=r.sim.length;
      r.sim=r.sim.filter(d=>!r.nao.includes(d) && !geral.nao.includes(d));
      if(havia && !r.sim.length) r.conflito=true;
    }
    return {regras,geral};

  }
  function conferirAgenda(p,texto,ajustar){
    if(p?.tipo==='ajustar_corrida' && (p.dias?.length || p.dias_por_semana)) p={tipo:'plano_semanal', corrida:{dias:p.dias,vezes:p.dias_por_semana}};
    if(!p || p.tipo!=='plano_semanal') return true;
    if(p.caminhada && !p.corrida) p=Object.assign({},p,{corrida:p.caminhada});
    const aj=ajuste(texto); if(aj) return ajusteOk(p,aj);
    const varias=trocas(texto);
    if(varias) return !!varias.ds && ['musculacao','corrida'].every(k=>varias.ds[k] ? dias((p[k]||{}).dias)?.toString()===varias.ds[k].toString() : !p[k]);
    const {regras,geral}=agenda(texto), excluir=tirar(texto);
    const troca=trocaDia(texto);
    if(troca){
      const v=p[troca.k];
      if(!troca.ds || !v || v.remover || p[troca.k==='corrida'?'musculacao':'corrida']) return false;
      if(troca.ds.some(d=>regras[troca.k]?.nao.includes(d) || geral.nao.includes(d))) return false;
      if(ajustar) v.dias=troca.ds.map(d=>NOME[d].toLowerCase());
      if(dias(v.dias)?.toString()!==troca.ds.toString()) return false;
      regras[troca.k]={sim:troca.ds,nao:[troca.de]};
      geral.sim=[];
    }
    for(const k of ['musculacao','corrida']) if(p[k] && preservar(texto,k)) return false;
    if(geral.conflito || Object.values(regras).some(r=>r.conflito)) return false;
    if(['musculacao','corrida'].some(k=>p[k]?.remover && !excluir.includes(k))) return false;
    for(const k of ['musculacao','corrida']){
      const r=regras[k];
      if(r && (r.sim.length || r.n) && (!p[k] || p[k].remover)) return false;
    }
    const chaves=['musculacao','corrida'].filter(k=>p[k] && !p[k].remover);
    for(const k of chaves){
      const r=regras[k] || {sim:[],nao:[]}, bloqueio=new Set([...geral.nao,...r.nao]);
      const pedidos=[...new Set([...r.sim,...(chaves.length===1?geral.sim:[])])];
      const n=r.n || (chaves.length===1 && geral.n) || pedidos.length;
      const v=p[k];
      let ds=dias(v.dias);
      if(ds===false) return false;
      if(!ds && k==='musculacao' && v.treinos?.length) ds=dias(v.treinos.map(t=>t.dia));
      if(!ds && !ajustar && v.vezes===n && !pedidos.length && !bloqueio.size) continue;
      if(!n && !bloqueio.size && !(ajustar && k==='corrida' && p.musculacao?.dias)) continue;
      if(!ds || (n && (n<2 || n>6 || pedidos.length>n)) || pedidos.some(d=>bloqueio.has(d))) return false;
      if(ajustar){
        const ocupados=k==='corrida' && p.musculacao?.dias ? p.musculacao.dias.map(dia) : [];
        const ordem=[...new Set([...pedidos,...ds,1,4,6,2,5,3,7])].filter(d=>!bloqueio.has(d));
        const peso=d=>pedidos.includes(d)?0:ocupados.includes(d)?2:1;
        ordem.sort((a,b)=>peso(a)-peso(b));
        const alvo=n||ds.length;
        if(ordem.length<alvo) return false;
        ds=ordem.slice(0,alvo).sort((a,b)=>a-b);
        p[k].dias=ds.map(d=>NOME[d].toLowerCase());
      }
      if((n && ds.length!==n) || ds.some(d=>bloqueio.has(d)) || pedidos.some(d=>!ds.includes(d))) return false;
    }
    return true;
  }
  function preservar(texto,k){
    return new RegExp('\\b(?:nao (?:quero |precisa )?|sem )(?:mexer|alterar|mudar|tirar|remover|excluir|cancelar|trocar|mude|altere|remova|tire)(?: (?:n[ao]|[ao]|meu|minha|plano|de|da|do)){0,5} '+MODR[k]+'\\b').test(norm(texto));
  }
  function trocaDia(texto){
    if(trocas(texto)) return null;   // mais de uma troca na frase: tratada em trocas()
    const t=norm(texto).replace(/-feira\b/g,'');
    const m=/\b(?:troc\w*|troque|mud\w+|pass\w*|mov\w+|transfir\w*|remarc\w*)\b[^.!?]{0,65}?\b(segunda|terca|quarta|quinta|sexta|sabado|domingo) (?:pela|pelo|para|por|pra|pro) (?:a |o )?(segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/.exec(t);
    if(!m) return null;
    const de=dia(m[1]), para=dia(m[2]);
    const candidatos=['musculacao','corrida'].filter(k=>new RegExp('\\b'+MODR[k]+'\\b').test(t));
    if(!candidatos.length) candidatos.push(...['musculacao','corrida'].filter(k=>atuais(k).includes(de)));
    if(candidatos.length!==1 || /\b(?:nao|sem) (?:quero |preciso )?(?:mudar|trocar|passar|mover|mude|troque)\b/.test(t)) return {};
    const k=candidatos[0], antes=atuais(k);
    if(!antes.includes(de) || antes.includes(para)) return {};
    return {k,de,ds:antes.map(d=>d===de?para:d).sort((a,b)=>a-b)};
  }
  // ---------- 2027.2.6: pedido que AJUSTA a semana que já existe ----------
  // "Tira a corrida de quinta e coloca na sexta" muda um dia e mantém os outros. Antes era lido como "quero correr quinta e sexta".
  // Devolve null (não é ajuste), { erro } (é ajuste, mas falta informação) ou { ds:{ corrida:[2,5,7] }, saiu, entrou }.
  // A base é a proposta que ainda espera o Confirmar, se houver; senão, o plano em uso.
  let pendente = null;
  const ROT = { musculacao:'musculação', corrida:'corrida' }, lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || '', nomes = l => lista(l.map(d => NOME[d].toLowerCase()));
  function atuais(k){ const q = pendente && pendente[k]; if(q && !q.remover){ const d = dias(q.dias) || (q.treinos && dias(q.treinos.map(t => t.dia))); if(d) return d; }
    const M = (typeof state === 'undefined' ? {} : state.modules || {})[k === 'corrida' ? 'run' : 'lift']; return [...new Set(((M && M.plan && M.plan.workouts) || []).map(w => +w.dayIdx))].sort((a, b) => a - b); }
  const AJ = new RegExp('\\b(?:(em vez d[aeo]s?|ao inves d[aeo]s?|no lugar d[aeo]s?)|(tir(?:a|e|ar|o|ando)|retir\\w+|remov\\w+|cancel\\w+|exclu\\w+|apag\\w+|cort(?:a|e|ar)|desmarc\\w+)|(nao (?:quero|posso|consigo|vou|da pra|da para)(?: mais)?|sem)|(adicion\\w+|acrescent\\w+|inclu\\w+|inser\\w+|encaix\\w+|mais um|mais uma|tambem)|(coloc\\w+|bot(?:a|e|ar)|poe|ponha|jog(?:a|ue|ar)|deix(?:a|e|ar)|faz|faca|fazer|quero|queria|prefiro|fic(?:a|ar|e|ue))|(mud\\w+|pass(?:a|e|ar)|troc\\w+|troque|mov(?:a|e|er)|transfir\\w*|transfer\\w+|remarc\\w+|invert\\w+|adiant\\w+|adi(?:a|e|ar)|antecip\\w+)|(para|pra|pro|por|pela|pelo|com)|(musculacao|academia|ficha|corridas?|correr|caminhadas?|caminhar)|(segunda|terca|quarta|quinta|sexta|sabado|domingo))\\b', 'g');
  const diasPorExtenso = t => { const N = ['', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo']; return t.replace(/-feiras?\b/g, '').replace(/\b(segunda|terca|quarta|quinta|sexta|sabado|domingo)s\b/g, '$1').replace(/\b(seg|qua|qui|sex|sab|dom)\b\.?/g, x => N[dia(x.replace('.', ''))]).replace(/\bter\b(?=\s*[,;/.]|\s+e\s+|\s+(?:para|pra|pro|por|pela)\b|$)/g, 'terca'); };
  function ajuste(texto){
    const t = diasPorExtenso(norm(texto)); if(!/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/.test(t) || PERGUNTA.test(t) || /\b(?:hoje|amanha|so (?:n?essa|n?esta) semana)\b/.test(t)) return null;
    if(/\b(?:nao|nunca|sem) (?:quero |precisa |pode |e (?:para|pra) )?(?:tir|mud|troc|mex|pass|remov|alter)\w*/.test(t)) return null;
    if(/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo) (?:a|ate) (?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/.test(t)) return null;
    const anda = typeof state !== 'undefined' && !!((((state.modules || {}).run || {}).setup || {}).caminhar), mod = w => /^(?:musc|acad|ficha)/.test(w) ? 'musculacao' : /^corr/.test(w) ? 'corrida' : anda ? 'corrida' : 'outro';
    // troca entre modalidades: "troca a corrida de quinta pela musculação de sexta"
    const MM = '(musculacao|academia|corrida|caminhada)', DD = '(segunda|terca|quarta|quinta|sexta|sabado|domingo)', X = new RegExp('\\b(?:troc\\w+|troque|invert\\w+)\\b(?: a| o)? ' + MM + ' d[aeo] ' + DD + ' (?:com|pela|pelo|por|e) (?:a |o )?' + MM + ' d[aeo] ' + DD + '\\b').exec(t);
    if(X){ const a = mod(X[1]), b = mod(X[3]), da = dia(X[2]), db = dia(X[4]); if(a !== b && a !== 'outro' && b !== 'outro'){ const A = atuais(a), B = atuais(b); if(!A.includes(da)) return { erro: falta(a, da) }; if(!B.includes(db)) return { erro: falta(b, db) };
      return fecha({ [a]: A.filter(d => d !== da).concat(db), [b]: B.filter(d => d !== db).concat(da) }, [[a, da], [b, db]], [[a, db], [b, da]]); } }
    const ops = []; let modo = '', forte = false, fraco = false, soma = false, cur = null, seg = [], segMod = null, ult = null, fim = 0, m, troca = false, incerto = false; const vistos = new Set();
    const fechaSeg = () => { if(modo === 'mov' && seg.length) incerto = true; if(modo === 'add' && segMod && !seg.length && ult) ops.push({ op:'add', d:ult.d, k:segMod }); seg = []; segMod = null; };
    AJ.lastIndex = 0;
    while((m = AJ.exec(t))){
      const antes = t.slice(fim, m.index); fim = AJ.lastIndex;
      if(m[1]){ if(modo !== 'mov') fechaSeg(); modo = 'rem'; forte = troca = true; seg = []; segMod = null; }
      else if(m[2]){ fechaSeg(); modo = 'rem'; forte = true; }
      else if(m[3]){ fechaSeg(); modo = 'rem'; fraco = true; }
      else if(m[4] || m[5]){ if(modo === 'mov' && seg.length){ forte = true; seg = []; segMod = null; } else fechaSeg(); modo = 'add'; if(m[4]) soma = true; }
      else if(m[6]){ fechaSeg(); modo = 'mov'; }
      else if(m[7]){ const par = seg.length && /^ (?:a |o |as |os )?(?:segunda|terca|quarta|quinta|sexta|sabado|domingo|musculacao|academia|corrida)/.test(t.slice(fim)) && /^ ?$/.test(antes);
        if(modo === 'mov' && seg.length){ seg = []; segMod = null; modo = 'add'; forte = true; }
        else if(modo === 'rem' && seg.length && par){ seg = []; segMod = null; modo = 'add'; }
        else if((modo === '' || modo === 'abs') && par){ seg[seg.length - 1].op = 'rem'; ult = seg[seg.length - 1]; seg = []; modo = 'add'; forte = true; } }
      else if(m[8]){ const k = mod(m[8]); if(k === 'outro') return null; vistos.add(k); cur = k; if(!segMod && seg.length && /^ (?:(?:a|o|de|da|na|pra|para) )*$/.test(antes)) seg.forEach(x => x.k = k); segMod = k; }
      else { const d = dia(m[9]);
        if(modo === 'add' && seg.length && /^,? (?:e )?(?:a |o )?d[aeo] $/.test(antes)){ seg = []; segMod = null; modo = 'rem'; }
        else if(modo === 'rem' && seg.length && /^ n[ao] $/.test(antes)){ seg = []; segMod = null; modo = 'add'; }
        const o = { op: modo === 'mov' ? 'rem' : modo || 'abs', d, k: cur }; ops.push(o); seg.push(o); if(o.op === 'rem') ult = o; if(!modo) modo = 'abs'; }
    }
    fechaSeg(); if(incerto) return null;
    if(troca) ops.forEach(o => { if(o.op === 'abs') o.op = 'add'; });
    const rem = ops.filter(o => o.op === 'rem'), add = ops.filter(o => o.op === 'add'); if(ops.some(o => o.op === 'abs')) return null;
    if(!rem.length){ if(!add.length || !(soma || (add.length === 1 && /\b(?:coloc\w+|bot(?:a|e|ar)|poe|ponha)\b/.test(t))) || /\b(?:so|somente|apenas|\d+|dois|duas|tres|quatro|cinco|seis)\b/.test(t)) return null; }
    else if(!forte && (!fraco || !add.length || add.length > rem.length || ops.indexOf(add[0]) < ops.indexOf(rem[0]))) return null;
    const unico = vistos.size === 1 ? [...vistos][0] : null, dono = d => ['musculacao', 'corrida'].filter(k => atuais(k).includes(d));
    for(const o of rem){ if(!o.k) o.k = unico; if(!o.k){ const q = dono(o.d); if(q.length !== 1) return { erro: q.length ? NOME[o.d] + ' tem musculação e corrida. Qual das duas você quer mudar?' : 'Não há treino na ' + NOME[o.d].toLowerCase() + '. ' + semanaTxt() }; o.k = q[0]; } }
    for(const o of add){ if(!o.k) o.k = unico || (rem.length ? rem[rem.length - 1].k : null); if(!o.k){ const q = ['musculacao', 'corrida'].filter(k => atuais(k).length); if(q.length !== 1) return { erro:'Você quer musculação ou corrida na ' + NOME[o.d].toLowerCase() + '?' }; o.k = q[0]; } }
    const ds = {};
    for(const o of rem){ const L = ds[o.k] || (ds[o.k] = atuais(o.k).slice()); if(!L.includes(o.d)) return { erro: falta(o.k, o.d) }; ds[o.k] = L.filter(d => d !== o.d); }
    for(const o of add){ const L = ds[o.k] || (ds[o.k] = atuais(o.k).slice()); if(!L.length && !rem.some(r => r.k === o.k)) return rem.length ? { erro:'Você ainda não tem plano de ' + ROT[o.k] + '. Diga em quais dias quer ' + ROT[o.k] + ' (mínimo de 2) e eu monto.' } : null; if(L.includes(o.d)) return { erro:'A ' + ROT[o.k] + ' já está na ' + NOME[o.d].toLowerCase() + '. ' + semanaTxt() }; L.push(o.d); }
    return fecha(ds, rem.map(o => [o.k, o.d]), add.map(o => [o.k, o.d]));
  }
  const semanaTxt = () => ['musculacao', 'corrida'].filter(k => atuais(k).length).map(k => (k === 'corrida' ? 'Corrida: ' : 'Musculação: ') + nomes(atuais(k)) + '.').join(' ');
  const falta = (k, d) => 'Não há ' + ROT[k] + ' na ' + NOME[d].toLowerCase() + '. ' + semanaTxt();
  function fecha(ds, saiu, entrou){ for(const k in ds){ ds[k].sort((a, b) => a - b); const n = ds[k].length; if(n < 2 || n > 6) return { erro: 'A ' + ROT[k] + ' ficaria com ' + n + (n === 1 ? ' dia' : ' dias') + ' na semana, e o plano vai de 2 a 6. ' + (n < 2 ? 'Diga para qual dia ela vai, ou peça para encerrar a ' + ROT[k] + '.' : 'Diga qual dia sai.') }; } return { ds, saiu, entrou }; }
  // confere o cartão da IA com o ajuste: os dias pedidos mudaram e o resto ficou onde estava
  function ajusteOk(p, a){ if(!a || !a.ds || !p) return false; return ['musculacao', 'corrida'].every(k => { const q = p[k] || (k === 'corrida' && p.caminhada); if(!a.ds[k]) return !q || (!q.remover && String(dias(q.dias) || (q.treinos && dias(q.treinos.map(t => t.dia)))) === String(atuais(k))); return !!q && !q.remover && String(dias(q.dias) || (q.treinos && dias(q.treinos.map(t => t.dia)))) === String(a.ds[k]); }); }
  // cartão do ajuste; o que mais estava na proposta ainda não confirmada continua nela
  function ajusteCartao(a){ const p = { tipo:'plano_semanal' }, z = pendente ? JSON.parse(JSON.stringify(pendente)) : {}; ['musculacao', 'corrida', 'caminhada'].forEach(k => { if(z[k]) p[k] = z[k]; });
    Object.keys(a.ds).forEach(k => { const c = k === 'corrida' && p.caminhada && !p.corrida ? 'caminhada' : k, v = p[c] && !p[c].remover ? p[c] : {}; if(v.treinos){ const at = atuais(k), sobra = a.ds[k].filter(d => !at.includes(d)); if(v.treinos.length === a.ds[k].length) v.treinos.forEach(t => { if(!a.ds[k].includes(dia(t.dia))) t.dia = NOME[sobra.shift()].toLowerCase(); }); else delete v.treinos; } delete v.vezes; v.dias = a.ds[k].map(d => NOME[d].toLowerCase()); p[c] = v; });
    p.motivo = a.saiu.concat(a.entrou).length ? [a.saiu.length ? 'Sai ' + lista(a.saiu.map(([k, d]) => ROT[k] + ' de ' + NOME[d].toLowerCase())) : '', a.entrou.length ? (a.saiu.length ? 'entra ' : 'Entra ') + lista(a.entrou.map(([k, d]) => ROT[k] + ' na ' + NOME[d].toLowerCase()).map(x => x.replace(/na (s[áa]bado|domingo)/, 'no $1'))) : ''].filter(Boolean).join('; ') + '.' : ''; return p; }
  // a IA devolveu só a parte ajustada: o resto da proposta que ainda esperava o Confirmar não pode sumir
  function completa(p, a){ if(!pendente || !a || !a.ds || !p || !['plano_semanal', 'ajustar_corrida'].includes(p.tipo)) return p; if(p.tipo === 'ajustar_corrida') return ajusteCartao(a);
    const q = Object.assign({}, p); ['musculacao', 'corrida', 'caminhada'].forEach(k => { if(!q[k] && pendente[k] && !(k !== 'musculacao' && (q.corrida || q.caminhada))) q[k] = JSON.parse(JSON.stringify(pendente[k])); }); return q; }
  // frase de mudança com dia que o app não soube ler: o cartão da IA fica (com aviso), em vez de o app trocar pelo palpite dele
  const duvida = x => { const t = diasPorExtenso(norm(x)); return !ajuste(x) && !trocas(x) && !trocaDia(x) && /\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/.test(t) && /\b(?:tir(?:a|e|ar|o)|retir\w+|remov\w+|troc\w+|troque|invert\w+|em vez|ao inves|no lugar|adiant\w+|antecip\w+|transfer\w+|transfir\w+)\b/.test(t); };
  // o que o cartão faz, em palavras e com os dias dele
  function resumo(p){ const L = [['musculacao', 'Musculação'], ['corrida', 'Corrida'], ['caminhada', 'Caminhada']].filter(([k]) => p[k] && !p[k].remover && dias(p[k].dias)).map(([k, n]) => n + ': ' + nomes(dias(p[k].dias)) + '.'), igual = ['musculacao', 'corrida'].filter(k => !p[k] && !(k === 'corrida' && p.caminhada) && atuais(k).length).map(k => 'A ' + ROT[k] + ' continua igual.'); return L.concat(igual).join(' ') + ' Só muda quando você confirmar.'; }
  function pedidoAtual(falas){
    const lista=(falas||[]).map(x=>String(x||'').trim()).filter(Boolean);
    const ultima=lista.pop() || '';
    if(!/^(?:sim|ok|confirmo|pode|autorizo|isso|manda ver|faca|faz|monte|monta)(?: (?:sim|isso|mesmo|entao|montar|fazer|aplicar|criar|organizar|o plano|a semana|por favor))*[.! ]*$/i.test(norm(ultima))) return ultima;
    return lista.reverse().find(x=>pedePlano(x,[]) || /\b(?:musculacao|corrida|correr|academia)\b/.test(norm(x))) || '';
  }
  function local(e){
    const t = norm(e.texto), p = { tipo:'plano_semanal' };
    const quer = re => [...t.matchAll(new RegExp(re.source,'g'))].some(m=>!/\b(?:nao|sem|nem)\b(?: \w+){0,2} $/.test(t.slice(0,m.index)));
    const tudo = /todas as modalidades|tudo/.test(t), lista = [];
    if(soRegistro(t)) return null;
    const aj=ajuste(t); if(aj) return aj.ds ? ajusteCartao(aj) : null;
    const troca=trocaDia(t);
    if(troca){
      if(!troca.ds) return null;
      p[troca.k]={dias:troca.ds.map(d=>NOME[d].toLowerCase())};
      p.motivo='Troca de dia mantendo as outras sessões da semana.';
      return conferirAgenda(p,t,false) ? p : null;
    }
    const mult = trocas(t);
    if(mult){ if(!mult.ds) return null; Object.keys(mult.ds).forEach(k => { p[k] = { dias: mult.ds[k].map(d => NOME[d].toLowerCase()) }; }); p.motivo = 'Trocas de dia que você pediu; o resto da semana fica igual.'; return p; }
    const min = tempoDito(t), eq = equipNasFrases([e.texto]), pausa = PAUSA.test(t), nomesD = l => l.map(d => NOME[d].toLowerCase()), cam = soCaminhar(t);
    const mexe = (e.lift && /\b(?:musculacao|ficha)\b/.test(t)) || /\b(?:aument|diminu|reduz|acrescent|adicion)\w*/.test(t);
    if(!cam && !mexe && (min || eq || pausa) && !/\b(?:corrida|correr)\b/.test(t)){
      const A0 = agenda(t), perde = /\b(?:perder peso|emagrec\w*|secar)\b/.test(t), dd = (A0.regras.musculacao || A0.geral).sim, M = dd.length >= 2 && dd.length <= 6 ? dd.slice().sort((a, b) => a - b) : !e.lift ? [1,3,5] : e.lift.dias;
      if(e.lift || eq || !e.run){ p.musculacao = { dias: nomesD(M) }; if(min) p.musculacao.tempo = min; if(eq) p.musculacao.equipamento = eq; if(perde) p.musculacao.objetivo = 'emagrecimento'; }
      if(e.run && e.run.dias && (min || pausa)){ p.corrida = { dias: nomesD(e.run.dias) }; if(min) p.corrida.tempo = min; }
      if(p.musculacao || p.corrida){ p.motivo = [min ? 'treinos de até ' + min + ' min' : '', eq ? 'montado para ' + ({ academia:'academia', halteres:'halteres', casa:'treino em casa' })[eq] : '', pausa ? 'volta depois da pausa' : ''].filter(Boolean).join(', '); return p; }
    }
    if(cam && !/\b(?:musculacao|academia)\b/.test(t)){
      const ja = e.lift ? e.lift.dias : [], A = agenda(t), R = A.regras.corrida || { sim:[], nao:[] }, sim = [...new Set(R.sim.concat(A.geral.sim))].sort((a, b) => a - b), nao = R.nao.concat(A.geral.nao);
      const n = Math.max(2, Math.min(6, sim.length || R.n || A.geral.n || 3)), ds = sim.length >= 2 ? sim : espalhar(n, ja.concat(nao));
      p.caminhada = { dias: nomesD(ds) }; if(min) p.caminhada.tempo = min; const s = semanasDitas(t); if(s) p.caminhada.semanas = s;
      p.motivo = s ? s + ' semanas de caminhada e, depois, os primeiros trotes' : 'caminhada com o tempo subindo aos poucos'; return p;
    }
    const fora = tirar(t), cor = !preservar(t,'corrida') && !fora.includes('corrida') && (quer(/corrida|correr/) || tudo);
    // "remonta o treino", sem dizer a modalidade: é a musculação, se for a que ele tem ou se não sobrou outra
    const mus = !preservar(t,'musculacao') && !fora.includes('musculacao') && (quer(/musculacao|academia|ficha/) || tudo || (!cor && /\b(?:treinos?|plano)\b/.test(t.replace(/(?:plano|treinos?) de (?:corrida|caminhada|ciclismo|bike|pedal)/g, '')) && /\b(?:re)?mont|recomec|refa[cz]/.test(t) && (!!e.lift || !e.run)));
    const ditos = !cor ? [...new Set((t.match(/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g) || []).map(dia))].sort((a, b) => a - b) : [], semDia = /\b(?:menos|sem|nao)\b(?: \w+){0,4} (?:segunda|terca|quarta|quinta|sexta|sabado|domingo)|(?:comec|inici|a partir)\w*(?: \w+){0,3} (?:segunda|terca|quarta|quinta|sexta|sabado|domingo)/.test(t);
    const q = re => { const m = re.exec(t); return m ? NUM[m[1]] || +m[1] : 0; };
    if(mus){
      const nv = e.nivel === 'iniciante' ? 4 : 5, at = e.lift ? e.lift.n : 0;
      let n = q(/(?:para|pra|quero|treinar|fazer|em) (\d|dois|duas|tres|quatro|cinco|seis) (?:dias|treinos|x|vezes)/) || q(/musculacao (?:em |de )?(\d|dois|tres|quatro|cinco|seis) (?:dias|x|vezes)/) || q(/\b(\d|dois|duas|tres|quatro|cinco|seis) ?(?:dias|x|vezes|treinos) (?:de |para |na |pra )?(?:musculacao|academia)/);
      if(!n) n = !at ? 3 : /aument|acrescent|adicion|mais dias|mais treinos/.test(t) ? Math.min(Math.max(at, nv), at + 1) : /diminu|reduz|menos dias/.test(t) ? Math.max(2, at - 1) : at;
      n = Math.max(2, Math.min(6, n));
      if(ditos.length >= 2 && ditos.length <= 6 && !semDia) n = ditos.length;
      p.musculacao = { dias: (ditos.length === n && !semDia ? ditos : n === at && e.lift.dias.length === n ? e.lift.dias : ({ 2:[1,4], 3:[1,3,5], 4:[1,2,4,5], 5:[1,2,3,5,6], 6:[1,2,3,4,5,6] })[n]).map(d => NOME[d].toLowerCase()) }; const ap = aparelhos(e.texto); if(ap) p.musculacao.equipamentos = ap; lista.push('musculação ' + n + 'x');
    }
    const occ = p.musculacao ? p.musculacao.dias.map(dia) : e.lift ? e.lift.dias : [];
    if(cor){ const n = e.run ? e.run.n : (occ.length >= 5 ? 2 : 3); const ocCor = espalhar(Math.min(n, Math.max(2, 6 - Math.min(4, occ.length))), occ); p.corrida = { dias: ocCor.map(d => NOME[d].toLowerCase()) }; lista.push('corrida ' + ocCor.length + 'x'); }
    fora.forEach(m => { if((m === 'corrida' && e.run) || (m === 'musculacao' && e.lift)){ p[m] = { remover:true }; lista.push('sem ' + ({ musculacao:'musculação' }[m] || m)); } });
    // "musculação e caminhada": a caminhada entra junto, nos dias livres
    if(cam && p.musculacao && !p.corrida){ const c = espalhar(Math.min(3, Math.max(2, 6 - occ.length)), occ); p.caminhada = { dias: c.map(d => NOME[d].toLowerCase()) }; if(min) p.caminhada.tempo = min; lista.push('caminhada ' + c.length + 'x'); }
    if(!lista.length) return null;
    if(!conferirAgenda(p,e.texto,true)) return null;
    for(const k of ['musculacao','corrida']) if(p[k] && p[k].dias){
      const nome=k==='musculacao'?'musculação':'corrida';
      const i=lista.findIndex(x=>x.startsWith(nome+' ')); if(i>=0) lista[i]=nome+' '+p[k].dias.length+'x';
    }
    const cr = p.corrida && p.corrida.dias ? p.corrida : p.caminhada, AG = agenda(t), escolheu = [AG.geral].concat(Object.values(AG.regras || {})).some(r => r && ((r.sim || []).length || (r.nao || []).length));
    if(cr && cr.dias && occ.length <= 5 && !escolheu){ const r = cr.dias.map(dia), todos = new Set(r.concat(occ));
      if(todos.size === 7 && cr === p.corrida) p.livre = true;
      else if(todos.size === 7){ const sai = r.includes(7) ? 7 : r[r.length - 1], fica = r.filter(x => x !== sai), dist = (a, b) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b)), v = occ.filter(x => !fica.includes(x)).sort((a, b) => Math.min(...fica.map(x => dist(x, b))) - Math.min(...fica.map(x => dist(x, a))) || a - b)[0];
        if(v){ cr.dias = fica.concat(v).sort((a, b) => a - b).map(d => NOME[d].toLowerCase()); p.motivo = NOME[sai] + ' fica livre para descansar; ' + NOME[v].toLowerCase() + ' tem os dois treinos'; } } }
    if(!p.motivo) p.motivo = '';
    const ini = /(?:comec|inici|a partir)\w*(?: \w+){0,3} (segunda|terca|quarta|quinta|sexta|sabado|domingo)/.exec(textoAgenda(t)); if(ini) p.inicio = ini[1];
    return p;
  }
  // o que sai da proposta por segurança: mexer no que o aluno mandou preservar, ou encerrar um plano sem ele pedir.
  // O resto (dia diferente do que o app entendeu) vira aviso no cartão: quem decide é o aluno, ao confirmar.
  // o aluno escolheu (ou vetou) algum dia? Se não, o app pode mexer no dia da corrida para sobrar um de descanso
  const escolheuDias = falas => (falas || []).some(f => { const g = agenda(f); return [g.geral].concat(Object.values(g.regras || {})).some(r => r && ((r.sim || []).length || (r.nao || []).length)); });
  // a IA escreve uma quantidade e monta o cartão com outra ("3 dias de corrida" e 2 no cartão): vale a do cartão
  const QT = '(\\d|uma?|dois|duas|tr[êe]s|quatro|cinco|seis|sete)', UN = '(?:dias?|sess(?:ão|ões)|treinos?|vezes)', MN = { musculacao:'(?:muscula[çc][ãa]o|for[çc]a)', corrida:'(?:corridas?|correr)' };
  function acertaQtd(texto, n){
    return String(texto || '').split(/(?<=[.!?;\n])/).map(f => {
      if(/\b(?:hoje|atual|atualmente|antes|era|eram|estava|tinha|em vez|últim\w+|ultim\w+|há|faz|atrás|seguidos|de (?:\d|dois|duas|tr[êe]s|quatro|cinco|seis) para|segunda|terça|quarta|quinta|sexta|sábado|domingo)\b/i.test(f)) return f;
      Object.keys(MN).forEach(k => { if(!n[k]) return; const outra = MN[k === 'corrida' ? 'musculacao' : 'corrida'], v = q => (NUM[norm(q)] || +q) === n[k] ? q : String(n[k]);
        f = f.replace(new RegExp('(^|[^\\wà-ú])' + QT + '(\\s+' + UN + '(?:\\s+(?:por|na) semana)?\\s+(?:de |para |com |voltad\\w+ (?:para |à |a )?)?(?:a )?' + MN[k] + ')', 'gi'), (x, a, q, d) => a + v(q) + d);
        f = f.replace(new RegExp('(' + MN[k] + '(?:(?!' + outra + ')[^\\d.,;:!?]){0,60}?\\s)' + QT + '(\\s+' + UN + ')(?!\\s+(?:de |para )?' + outra + ')', 'gi'), (x, a, q, d) => a + v(q) + d); });
      return f; }).join('');
  }
  // lembrança com número que o aluno nunca disse é conclusão da IA, não fala dele
  const numeros = t => (norm(t).match(/\b(?:\d+|dois|duas|tres|quatro|cinco|seis|sete)\b/g) || []).map(x => NUM[x] || +x);
  const lembraDito = (texto, falas) => { const D = new Set(numeros((falas || []).join(' '))); return numeros(texto).every(x => D.has(x)); };
  function protege(p, texto){
    if(!p || p.tipo !== 'plano_semanal') return p; const fora = tirar(texto), q = Object.assign({}, p);
    const anda = typeof state !== 'undefined' && !!((((state.modules || {}).run || {}).setup || {}).caminhar), quer = (k, f) => f(texto, k) || (anda && k !== 'musculacao' && f(texto, k === 'corrida' ? 'caminhada' : 'corrida'));
    ['musculacao', 'corrida', 'caminhada'].forEach(k => { if(q[k] && (quer(k, preservar) || quer(k, mantem) || (q[k].remover && !fora.includes(k)))) delete q[k]; });
    return q.musculacao || q.corrida || q.caminhada ? q : null;
  }
  const mantem = (texto, k) => new RegExp('\\b(?:mant\\w+|preserv\\w+|deix\\w+|continu\\w+)(?: (?:com|a|o|minha|meu|como|esta|igual|plano|de)){0,4} ' + MODR[k] + '\\b').test(norm(texto)) && !new RegExp('\\b' + MODR[k] + '\\b(?: \\w+){0,3} (?:mas|so|porem) ').test(norm(texto));
  const APROVA = /^(?:(?:gostei|perfeito|otimo|ok|sim|isso|legal|show|beleza|ta bom|ficou (?:bom|otimo))[,.! ]*)*(?:pode (?:fazer|aplicar|salvar|confirmar|montar|mudar|trocar|colocar)|pode|confirm(?:o|a|ar|ado)|aplic(?:a|ar|que)|manda ver|salva|fechado)(?:[,.! ]*(?:sim|isso|assim|mesmo|entao|por favor|o plano|a semana|tudo|obrigad[oa]))*[.! ]*$/;
  const aprovou = texto => APROVA.test(norm(texto));
  const espera = p => { pendente = p && p.tipo === 'plano_semanal' ? p : null; };
  return { duvida, ajuste, completa, ajusteOk, resumo, espera, escolheuDias, acertaQtd, lembraDito, trocas, soCaminhar, tempoDito, protege, aprovou, mantem, DIA, NOME, norm, dia, dias, pedidoMisto, soRegistro, equipNasFrases, aparelhos, conferirDiasForca, espalhar, pedePlano, liberou, tirar, local, conferirAgenda, pedidoAtual };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MTPlan;

if(typeof window !== 'undefined') (function(){
  window.MTPlan = MTPlan;
  const $id = id => document.getElementById(id);
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const DIA = MTPlan.DIA;
  const histRun = () => ((state.modules && state.modules.run && state.modules.run.history) || []).filter(h => h && +h.at > 0);

  // ---------- fatos do aluno ----------
  function frases(){
    let f = []; try{ f = (window.mt367FalasAluno ? window.mt367FalasAluno() : []); }catch(e){}
    return f.concat((Array.isArray(state.iaMemoria) ? state.iaMemoria.slice().reverse() : []).map(m => String(m.texto || '')));
  }
  // equipamento de musculação: { equip, fonte } — fonte: 'cadastro' | 'aluno' | 'padrao'
  MTPlan.equipForca = function(pedido){
    const cad = ((state.modules.lift || {}).setup || {}).equip || '';
    const dito = MTPlan.equipNasFrases(frases());
    pedido = MTPlan.norm(pedido).replace(/^peso do corpo$/, 'casa');
    if(pedido === 'casa' && cad !== 'casa') return { equip:'casa', fonte:'aluno' };
    if(['academia', 'halteres'].includes(pedido) && pedido !== cad && dito === pedido) return { equip:pedido, fonte:'aluno' };
    if(cad) return { equip:cad, fonte:'cadastro' };
    if(dito) return { equip:dito, fonte:'aluno' };
    return { equip:'casa', fonte:'padrao' };
  };
  MTPlan.NOME_EQ = { academia:'academia completa', halteres:'halteres', basico:'halteres', casa:'peso do corpo', custom:'os equipamentos que você marcou' };
  MTPlan.freqForca = function(){
    const H = ((state.modules.lift || {}).history || []).filter(h => h && +h.at >= Date.now() - 28 * DIA && h.id !== 'ma');
    return { freq: new Set(H.map(h => new Date(h.at).toDateString())).size / 4, temHist: H.length > 0 && ((state.modules.lift || {}).history || []).some(h => h && +h.at > 0 && +h.at < Date.now() - 21 * DIA) };
  };

  // ---------- geradores (os do app; nada é gravado) ----------
  const GOAL = ['hipertrofia', 'forca', 'resistencia', 'emagrecimento'];
  const GRUPOS = ['Peito', 'Costas', 'Pernas', 'Ombro', 'Glúteos', 'Bíceps', 'Tríceps'];
  MTPlan.setupForca = function(p, dias){
    const cur = (state.modules.lift || {}).setup, q = (state.user && state.user.profile) || {};
    const temCad = !!(cur && cur.goal);
    const s = temCad ? clone(cur) : {};
    if(!temCad){
      const g = typeof MT32T !== 'undefined' && MT32T.explicacaoObjetivo(q.goal), n = typeof MT32T !== 'undefined' && MT32T.explicacaoNivel(q.level);
      s.goal = g ? g.setup : 'resistencia'; s.level = n ? n.setup : 'iniciante'; s.tempo = 60; s.prioridades = [];
    }
    const eq = MTPlan.equipForca(p.equipamento);
    if(s.equip !== eq.equip){ s.equip = eq.equip; delete s.equipList; delete s.casaEquip; }
    // aparelhos que o aluno disse ter (ou não ter) no lugar em que está: a ficha usa só eles. A frase dele manda; a lista da IA sozinha não troca o cadastro
    if(p.equipamentos){
      const todos = EQUIP_LISTA.map(i => i.id), v = p.equipamentos, falas = frases().slice(0, 6).map(f => MTPlan.aparelhos(f)).find(Boolean), q = v.tem ? v : falas;
      if(q){ const base = q.tem.length ? q.tem : cur.equip === 'custom' ? cur.equipList || [] : cur.equip === 'academia' ? todos : cur.equip === 'halteres' || cur.equip === 'basico' ? ['halteres'] : [];
        const L = todos.filter(x => base.includes(x) && !q.falta.includes(x)); s.equip = 'custom'; s.equipList = L; delete s.casaEquip; eq.equip = 'custom'; eq.fonte = 'aluno'; eq.nomes = L.map(x => EQUIP_LISTA.find(i => i.id === x).nome.replace(/ \(.*/, '').toLowerCase()); }
    }
    // sem saber o que há em casa: nada de barra fixa, banco ou paralelas
    if(!temCad || eq.fonte === 'aluno') if(['casa', 'halteres'].includes(s.equip) && !s.casaEquip){ s.casaEquip = { barra:false, banco:false, paralelas:false }; s.rc352Treino = true; }
    const ob = MTPlan.norm(p.objetivo); if(GOAL.includes(ob)) s.goal = ob;
    if(+p.tempo >= 20 && +p.tempo <= 120) s.tempo = +p.tempo <= 37 ? 30 : +p.tempo <= 52 ? 45 : +p.tempo <= 75 ? 60 : 90;
    if(Array.isArray(p.prioridades)){ const pr = GRUPOS.filter(g => p.prioridades.some(x => MTPlan.norm(x) === MTPlan.norm(g))).slice(0, 2); if(pr.length) s.prioridades = pr; }
    s.days = dias.length; s.selectedDays = dias.slice();
    const div = MTPlan.norm(p.divisao);
    const alt = /superior|inferior|upper/.test(div);
    if(s.days !== 4) delete s.split4; else if(alt) s.split4 = 'upperlower';
    if(s.days !== 5) delete s.split5; else if(alt) s.split5 = 'ulppl';
    return { setup:s, eq };
  };
  MTPlan.gerarForca = function(setup){
    const a = window.__caliExtra, b = window.__liftLim; window.__caliExtra = null; window.__liftLim = null;
    try{ return generatePlan('lift', setup); } finally{ window.__caliExtra = a; window.__liftLim = b; }
  };
  MTPlan.setupCorrida = function(p, dias){
    const R = state.modules.run || {}, cur = R.setup && R.plan ? R.setup : null, q = (state.user && state.user.profile) || {}, notas = [];
    const s = cur ? clone(cur) : {}; delete s.logOnly;
    const corr = histRun().filter(h => (!h.activity || h.activity === 'corrida') && h.at >= Date.now() - 56 * DIA);
    const sabe = typeof RGOAL !== 'undefined' ? Object.keys(RGOAL) : ['comecar', 'condicionamento', '5km', '10km', '21km', '42km'];
    const ob = MTPlan.norm(p.objetivo).replace(/\s*km$/, 'km').replace(/\s+/g, '');
    const obj = sabe.includes(ob) ? ob : '';
    if(p.caminhar){ s.caminhar = { semanas: Math.max(0, Math.round(+p.caminhar.semanas || 0)) }; s.goal = 'comecar'; } else delete s.caminhar;
    if(p.caminhar); else if(obj) s.goal = obj; else if(!s.goal) s.goal = corr.length >= 4 ? 'condicionamento' : 'comecar';
    if(!s.aval && !cur){
      const max = corr.reduce((m, h) => Math.max(m, +h.duration || 0), 0);
      const dito = +p.corre_sem_parar_min; let cont = 0;
      if(dito > 0 && frases().some(f => new RegExp('\\b' + Math.round(dito) + '\\b').test(f))) cont = dito;   // só vale se o aluno escreveu esse número
      cont = Math.max(cont, corr.length >= 2 ? max : 0);
      const faixa = cont >= 90 ? '90' : cont >= 60 ? '60' : cont >= 30 ? '30' : cont >= 20 ? '20' : cont >= 10 ? '10' : cont >= 5 ? '5' : '0';
      const caminha = histRun().some(h => h.activity === 'caminhada');
      s.aval = { exp: corr.length >= 8 ? 'regular' : corr.length ? 'pouco' : q.level === 'sedentario' && !caminha ? 'nunca' : 'caminho', continuo: faixa, kmSemana:0, tempo:45, tempoLongo:0, parado:0, lim:[], em: Date.now() };
      if(!p.caminhar) notas.push(corr.length ? 'Ponto de partida da corrida: os seus registros das últimas 8 semanas.' : cont ? 'Ponto de partida da corrida: o que você contou (corre ' + Math.round(cont) + ' min sem parar).' : 'Sem corridas registradas: o plano começa do zero, alternando caminhada e corrida. Se você já corre, diga quanto tempo aguenta sem parar e eu refaço.');
      const txt = MTPlan.norm(frases().join(' | ') + ' ' + (((state.modules.lift || {}).setup || {}).lim || []).join(' '));
      ['joelho', 'tornozelo', 'canela', 'quadril', 'lombar'].forEach(l => { if((Array.isArray(((state.modules.lift || {}).setup || {}).lim) && state.modules.lift.setup.lim.includes(l)) || (Array.isArray(state.iaMemoria) && state.iaMemoria.some(m => m.categoria === 'restricao' && MTPlan.norm(m.texto).includes(l)))) s.aval.lim.push(l); });
      if(s.aval.lim.length) notas.push('Limitação considerada: ' + s.aval.lim.join(', ') + ' (sem subidas nem tiros fortes).');
    }
    if(+p.tempo >= 15 && s.aval){ const op = [20, 30, 45, 60, 90, 120]; s.aval = Object.assign({}, s.aval, { tempo: op.filter(x => x <= +p.tempo).pop() || 20 });
      if(['10km', '21km', '42km'].includes(s.goal)) notas.push('O treino longo da semana pode passar de ' + Math.round(+p.tempo) + ' min: a prova que você escolheu precisa dele.'); else s.aval.tempoLongo = s.aval.tempo; }
    if(!s.terrain) s.terrain = 'asfalto';
    const te = MTPlan.norm(p.local); if(te === 'esteira' && MTPlan.norm(frases().join(' ')).includes('esteira')) s.terrain = 'esteira'; else if(['trilha', 'pista', 'asfalto'].includes(te)) s.terrain = te;
    s.days = dias.length; s.selectedDays = dias.slice(); if(!s.level) s.level = 'iniciante';
    return { setup:s, notas };
  };
  // liftNovo: módulo de musculação da prévia (o gerador afasta corrida forte dos dias de pernas)
  // motor: nível e estágio que a pessoa já tem (mudar dias ou tempo não promove nem rebaixa ninguém)
  MTPlan.gerarCorrida = function(setup, liftNovo, motor){
    const L = state.modules.lift, el = $id('run-start-date'), v = el ? el.value : '', a = window.__runAval;
    try{ if(el) el.value = ''; window.__runAval = null; if(liftNovo) state.modules.lift = liftNovo; window.__runMotor = motor || null; return generatePlan('run', setup); }
    finally{ window.__runMotor = null; if(liftNovo){ if(L) state.modules.lift = L; else delete state.modules.lift; } if(el) el.value = v; window.__runAval = a; }
  };

  // ---------- RC 36.53: volta de pausa montada com os registros do aluno ----------
  // A regra (quanto da carga, quantas semanas, série a menos) é a de sempre: mt36Pausa + MT36.planoRetomada. Aqui ela entra na montagem do plano:
  // exercícios que a pessoa já fazia têm preferência (a carga de antes serve de referência) e a prévia diz com que carga recomeçar.
  const dma = t => new Date(t).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }), v1 = x => String(Math.round(x*10)/10).replace('.', ',');
  MTPlan.retorno = function(mk){
    mk = mk || 'lift'; let i = null; try{ i = window.mt36Pausa && window.mt36Pausa(mk); }catch(e){}
    if(!i || !i.emPausa || !['curta', 'intermediaria', 'prolongada', 'sem-base'].includes(i.faixa)) return null;
    const H = (((state.modules || {})[mk] || {}).history || []).filter(h => h && h.id !== 'ma' && +h.at > 0 && (mk !== 'run' || !h.activity || h.activity === 'corrida')), fim = i.inicioPausa + DIA;
    const dias = new Set(H.filter(h => +h.at < fim && +h.at >= fim - 28*DIA).map(h => new Date(+h.at).toDateString())).size;
    return { info:i, dias:i.dias, ultimo:i.inicioPausa, porSemana:dias/4, regra: window.MT36.regraDaPausa(i, false) };
  };
  // exercícios com registro nos últimos 6 meses: id → { nome, grupo, vezes, em }
  MTPlan.conhecidos = function(){
    const o = {}, P = state.progress || {}, corte = Date.now() - 183*DIA; if(typeof EX_BANK === 'undefined' || typeof slug !== 'function') return o;
    EX_BANK.forEach(g => (g.items || []).forEach(it => { const id = slug(it.name), L = (P[id] || []).filter(p => p && +p.date >= corte && p.sets && p.sets.length); if(L.length) o[id] = { item:it, grupo:g.name, vezes:L.length, em:Math.max(...L.map(p => +p.date)) }; }));
    return o;
  };
  // troca o que a pessoa nunca fez por algo que ela já fazia, do mesmo grupo e com a mesma função no treino. Séries, repetições e ordem não mudam.
  MTPlan.comBase = function(plan, setup){
    const K = MTPlan.conhecidos(), W = plan.workouts || [], usados = new Set(W.flatMap(w => (w.exercises || []).map(e => e.id))); let trocas = 0;
    const papel = (it, g) => { try{ return exPapel(it, g).id; }catch(e){ return ''; } };
    W.forEach(w => (w.exercises || []).forEach((e, n) => {
      if(K[e.id] || e.biset) return; let pool; try{ pool = _treinoPoolDoGrupo(e.part, setup).filter(x => typeof mt352PermitidoSetup !== 'function' || mt352PermitidoSetup(x, setup)); }catch(x){ return; }
      const novo = { name:e.name, sub:e.sub, equip:e.equip }, alvo = papel(novo, e.part), iso = e.unit === 'tempo';
      const c = pool.map(it => ({ it, id:slug(it.name) })).filter(x => K[x.id] && !usados.has(x.id) && !!x.it.iso === iso && papel(x.it, e.part) === alvo).sort((a, b) => K[b.id].vezes - K[a.id].vezes || K[b.id].em - K[a.id].em)[0];
      if(!c) return; usados.delete(e.id); usados.add(c.id); trocas++;
      w.exercises[n] = Object.assign({}, e, { id:c.id, name:c.it.name, sub:c.it.sub || e.sub, equip:c.it.equip || [] });
    }));
    const T = W.flatMap(w => w.exercises || []); return { trocas, feitos:T.filter(e => K[e.id]).length, total:T.length };
  };
  // o que vai na prévia: de onde saiu cada decisão (só números que existem) e a carga de recomeço de cada exercício
  MTPlan.explicaRetorno = function(ret, modulo, base){
    const i = ret.info, R = ret.regra, L = [], S = [];
    L.push(ret.dias + ' dias sem musculação: o último treino foi em ' + dma(ret.ultimo) + '.');
    if(i.faixa === 'sem-base') L.push('Antes disso ainda não havia uma rotina registrada: comece leve, com 2 a 3 repetições de folga.');
    else {
      if(ret.porSemana > 0) L.push('Antes da pausa você treinava em média ' + v1(ret.porSemana) + (ret.porSemana < 1.5 ? ' vez' : ' vezes') + ' por semana.');
      L.push(R.retoma ? 'Volta em ' + (R.semanas === 1 ? '1 semana' : R.semanas + ' semanas') + ': ' + R.frase + '. Depois a carga sobe pelo que você registrar.' : 'Pausa curta: ' + R.frase + ' no primeiro treino.');
    }
    if(base && base.total && base.feitos) L.push(base.feitos + ' dos ' + base.total + ' exercícios você já fazia: a carga de antes serve de referência.');
    try{ const r = window.mt36Recuperacao && window.mt36Recuperacao(); if(r && r.temDados && !r.soMusculos && r.nota < 60){ const s = r.ind && r.ind.sono, ruim = s && /ruim/i.test(s.rot || ''); L.push('Sua recuperação hoje está em ' + r.nota + '/100' + (ruim ? ', e o sono aparece como ' + s.rot.toLowerCase() : '') + ': no primeiro treino, pare com folga.'); } }catch(e){}
    try{ const treinos = window.mt36TreinosDe(modulo, ret.ultimo + DIA);
      treinos.forEach(t => { const p = window.MT36.planoRetomada(Object.assign({ noPlano: !!R.seriesAMenos }, i), [t]).treinos[0]; if(!p) return; const kg = p.exs.filter(e => /^antes/.test(e.nota || '')), n = p.exs.length - kg.length;
        S.push({ t: t.nome.replace(/ — .*/, '') + ' · ' + t.dia, v: kg.map(e => e.nome + ' ' + e.carga + ' (' + e.nota + ')').concat(n ? [kg.length ? (n === 1 ? 'o outro exercício, leve e com folga' : 'os outros ' + n + ', leves e com folga') : 'todos leves, com 2 a 3 repetições de folga'] : []).join(' · ') }); }); }catch(e){ console.log('retorno:', e); }
    return { motivos:L, cargas:S };
  };

  MTPlan.propostaLocal = function(falas){
    const L = state.modules.lift, R = state.modules.run, W = m => (m && m.plan && m.plan.workouts) || [];
    return MTPlan.local({ texto: MTPlan.pedidoAtual(falas), lift: W(L).length ? { n: W(L).length, dias: W(L).map(w => w.dayIdx).sort((a, b) => a - b) } : null, run: W(R).length ? { n: W(R).length, dias: W(R).map(w => w.dayIdx).sort((a, b) => a - b), caminhar: !!(R.setup || {}).caminhar } : null,
      nivel: ((L || {}).setup || {}).level || (typeof MT32T !== 'undefined' && (MT32T.explicacaoNivel(((state.user || {}).profile || {}).level) || {}).setup) || 'iniciante' });
  };

  // ---------- RC 36.56: planos de caminhada e ciclismo saíram ----------
  // Quem tinha um (feito à mão ou pela IA) deixa de vê-lo. O que estava lá fica em state.cardioAntigo, sem uso; os registros não mudam.
  MTPlan.tiraCardio = function(){
    if(typeof state === 'undefined' || !state) return false; const P = state.planosCardio, M = state.metasCardio || {}, m = {};
    ['caminhada', 'ciclismo'].forEach(k => { if(M[k]) m[k] = M[k]; }); if(!P && !Object.keys(m).length) return false;
    if((P && Object.keys(P).length) || Object.keys(m).length) state.cardioAntigo = { planos: Object.assign({}, (state.cardioAntigo || {}).planos, P), metas: Object.assign({}, (state.cardioAntigo || {}).metas, m), em: Date.now() };
    delete state.planosCardio; Object.keys(m).forEach(k => delete M[k]); if(state.metasCardio && !Object.keys(M).length) delete state.metasCardio;
    try{ saveData(); }catch(e){} return true;
  };
  if(typeof mtGancho === 'function') ['renderHome', 'renderSessions', 'renderPerf', 'renderProfile'].forEach(n => { try{ mtGancho(n, { antes(){ try{ MTPlan.tiraCardio(); }catch(e){} } }); }catch(e){} });
  MTPlan.redesenhar = function(){
    try{ if(typeof mtSemanaCartao === 'function') window.mtSemanaCartao(); }catch(e){}
    try{ const a = document.querySelector('.screen.active'); if(a && a.id === 'scr-home' && typeof goTab === 'function') goTab('home'); }catch(e){}
  };

  if(!$id('mt3614-css')){
    const s = document.createElement('style'); s.id = 'mt3614-css';
    s.textContent = `:root{--walk:#d98e2b;--bike:#e8c95a}
.si-m.livre2{border-style:dashed}
.mt367-prop-tot{display:block;font-size:13px!important;color:var(--text-strong)!important;font-weight:600;margin:8px 0 2px}
.mt367-prop-av{margin-top:8px;padding:8px 10px;border-radius:12px;background:color-mix(in srgb,#e5b85c 13%,transparent);border:1px solid color-mix(in srgb,#e5b85c 38%,transparent);font-size:12px;line-height:1.45;color:var(--text)}.mt367-prop-av p{margin:0 0 4px!important}.mt367-prop-av p:last-child{margin:0!important}
.mt367-prop details{margin-top:8px;border-top:1px solid var(--border);padding-top:4px}.mt367-prop summary{min-height:40px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:600;cursor:pointer;list-style:none}.mt367-prop summary::-webkit-details-marker{display:none}.mt367-prop summary::after{content:'Ver';color:var(--primary);font-weight:600}.mt367-prop details[open] summary::after{content:'Fechar'}
.mt367-prop ul.mt3614-sem{margin:8px 0 0;padding:0;list-style:none}.mt3614-sem li{display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px;line-height:1.4}.mt3614-sem li>b{flex:0 0 34px;font-size:13px}.mt3614-sem li>span{flex:1}.mt3614-sem li.muda>b{color:var(--primary)}.mt3614-sem del{display:block;color:var(--text-mute);font-size:12px}`;
    document.head.appendChild(s);
  }
})();
