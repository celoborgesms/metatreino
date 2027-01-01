// =====================================================================
// 2027.2.4 — ASSISTENTE SEM IA: responde o que o próprio app sabe.
// Antes, 45 de 60 pedidos comuns caíam em "é preciso conectar uma IA", até "qual meu treino de hoje?".
// Aqui não há texto inventado: as respostas saem do plano, do histórico e da recuperação já calculada.
// Devolve { q } (proposta, com a mesma prévia e confirmação de sempre), { texto, acoes } ou null (segue para o aviso da IA).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof MTPlan === 'undefined') return;
  const P = MTPlan, N = P.norm, DS = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'], MK = ['lift', 'run'];
  const NUM = { um:1, uma:1, dois:2, duas:2, tres:3, quatro:4, cinco:5, seis:6, sete:7 };
  const mod = k => (state.modules || {})[k] || null, tem = k => !!(mod(k) && mod(k).plan), W = k => tem(k) ? mod(k).plan.workouts : [], dias = k => W(k).map(w => +w.dayIdx).sort((a, b) => a - b), nomes = l => l.map(d => DS[d]);
  const d0 = t => new Date(t == null ? Date.now() : t).setHours(0, 0, 0, 0), di = t => new Date(t).getDay() || 7, pl = (n, a, b) => n + ' ' + (n === 1 ? a : b), br = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || '';
  const A = { treinos:['Abrir Treinos', () => { closeModal(); goTab('sessions'); }], progresso:['Ver progresso', () => { closeModal(); goTab('perf'); }], historico:['Ver histórico', () => { closeModal(); goTab('history'); }], dor:['Registrar a dor', () => openModal('pain')], recuperacao:['Ver recuperação', () => { closeModal(); goTab('home'); setTimeout(() => { const b = [...document.querySelectorAll('#home-pront button')].find(x => /Detalhes/.test(x.textContent)); if(b) b.click(); }, 400); }], ferias:['Abrir Treino e plano', () => { closeModal(); goTab('profile'); cfgIr('treino'); }] };
  window.mtRespAcao = (k, x) => { if(k === 'ficha') return openExerciseSheet(x); if(A[k]) A[k][1](); };
  window.mtRespBotoes = L => `<div class="mt367-prop-b">${L.map(a => { const [k, x] = Array.isArray(a) ? a : [a]; return `<button type="button" class="btn btn-ghost" onclick="mtRespAcao('${k}'${x ? `,'${mtEsc(String(x)).replace(/'/g, '&#39;')}'` : ''})">${mtEsc(k === 'ficha' ? 'Ver como fazer' : A[k][0])}</button>`; }).join('')}</div>`;

  // ---------- o plano ----------
  const nomeT = (k, w) => k === 'lift' ? 'Treino ' + w.k + ' (' + String(w.name).trim() + ')' : String(w.name || 'Corrida').replace(/\s*—\s*treino \d+$/, '');
  function doDia(t){ return MK.flatMap(k => W(k).filter(w => +w.dayIdx === di(t) && d0(planStartTs(mod(k))) <= d0(t)).map(w => nomeT(k, w) + (w.duration ? ', ' + w.duration + ' min' : ''))); }
  const feitos = desde => ({ m: ((mod('lift') || {}).history || []).filter(h => +h.at >= desde).length, c: ((mod('run') || {}).history || []).filter(h => +h.at >= desde && (h.activity || 'corrida') === 'corrida').length, o: ((mod('run') || {}).history || []).filter(h => +h.at >= desde && h.activity && h.activity !== 'corrida').length });
  const segunda = () => { const h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate() - (di(h) - 1)).getTime(); };
  function exercicio(t){   // exercício citado: o nome do plano, depois o do banco
    const limpa = s => N(s).replace(/\(.*?\)/g, '').trim(), L = W('lift').flatMap(w => w.exercises || []).map(e => e.name).concat(EX_BANK.flatMap(c => c.items.map(i => i.name)));
    const inteiro = L.filter(n => t.includes(limpa(n))).sort((a, b) => b.length - a.length)[0]; if(inteiro) return inteiro;
    const marca = n => { const i = slug(n); return (state.prs || {})[i] ? 2 : ((state.progress || {})[i] || []).length ? 1 : 0; }, p = (t.match(/\b(supino|agachamento|stiff|leg press|remada|puxada|rosca|triceps|desenvolvimento|elevacao lateral|afundo|prancha|flexao|panturrilha|hack|barra fixa|ponte|crucifixo|extensora|flexora|terra)\b/) || [])[1]; return p ? L.filter(n => limpa(n).includes(p)).sort((a, b) => marca(b) - marca(a))[0] || '' : '';
  }
  const semanal = (k, o) => ({ tipo:'plano_semanal', [k]: o });

  function pedido(t){
    const nega = /\b(?:nao|sem|nunca)\b/.test(t.replace(/\bsem (?:nenhum )?(?:equipamento|aparelho|nada)s?\b/g, '')), q = (k, o, m) => ({ q: Object.assign(semanal(k, o), { motivo: m || '' }) }), dl = tem('lift') ? dias('lift') : [1, 3, 5];
    // as duas modalidades com quantidade ou dias, sem verbo: "corrida 2x e musculação 3x"
    const ditos = re => { const i = t.search(re); if(i < 0) return null; const resto = t.slice(i), fim = resto.slice(4).search(/\b(?:corrida|correr|musculacao|academia)\b/), s = fim < 0 ? resto : resto.slice(0, fim + 4), antes = t.slice(Math.max(0, i - 22), i), d = [...new Set((s.match(/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g) || []).map(P.dia))].sort((a, b) => a - b), n = (/\b(\d|dois|duas|tres|quatro|cinco|seis) ?(?:x|dias?|vezes)\b/.exec(s) || /\b(\d|dois|duas|tres|quatro|cinco|seis) ?(?:x|dias?|vezes) (?:de |na |para )?$/.exec(antes) || [])[1]; return d.length ? { d } : n ? { n: NUM[n] || +n } : null; };
    if(!nega && !/\?/.test(t) && /\b(?:corrida|correr)\b/.test(t) && /\b(?:musculacao|academia)\b/.test(t)){
      const m = ditos(/\b(?:musculacao|academia)\b/), c = ditos(/\b(?:corrida|correr)\b/);
      if(m && c){ const dm = m.d || MT32T.diasPadrao(Math.max(2, Math.min(6, m.n))), dc = c.d || P.espalhar(c.n, dm); return { q:{ tipo:'plano_semanal', musculacao:{ dias: nomes(dm) }, corrida:{ dias: nomes(dc) }, motivo:'', livre: !m.d && !c.d } }; }
    }
    if(/\bnao (?:quero|vou|posso)(?: mais)? (?:correr|corrida)\b/.test(t) && tem('run')) return q('corrida', { remover:true }, 'você pediu para parar de correr; os registros ficam');
    if(/\bnao (?:quero|vou|posso)(?: mais)? (?:fazer )?(?:musculacao|academia)\b/.test(t) && tem('lift') && tem('run')) return q('musculacao', { remover:true }, 'você pediu para parar a musculação; os registros ficam');
    if(nega || /\?/.test(t)) return null;
    // "quero treinar 5x", "treinar todos os dias", "treinar só segunda, quarta e sexta", "diminui para 2 dias"
    if(!/\b(?:corr\w+|caminha\w*|bike|pedal\w*)\b/.test(t) && /\b(?:trein\w*|musculacao|academia|diminu\w*|aument\w*|reduz\w*|passa)\b/.test(t)){
      const d = [...new Set((t.match(/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)\b/g) || []).map(P.dia))].sort((a, b) => a - b), x = (/\b(\d|um|dois|duas|tres|quatro|cinco|seis|sete) ?(?:x|dias?|vezes)\b/.exec(t) || [])[1], n = /\btodos os dias\b/.test(t) ? 7 : x ? NUM[x] || +x : 0;
      if(d.length >= 2 && d.length <= 6) return q('musculacao', { dias: nomes(d) });
      if(n === 1) return { texto:'O plano de musculação vai de 2 a 6 dias. Com 1 dia só, a saída é um plano de 2 dias de corpo inteiro: peça "musculação 2 dias".' };
      if(n >= 7) return { q: Object.assign(semanal('musculacao', { dias: nomes([1, 2, 3, 4, 5, 6]) }), { motivo:'' }), texto:'Musculação nos 7 dias não deixa o corpo recuperar. Montei com 6, que é o máximo do app. Só muda se você confirmar.' };
      if(n >= 2) return q('musculacao', { dias: nomes(MT32T.diasPadrao(n)) });
    }
    // corrida
    const km = (/\bcorrer (?:os |uma? )?(5|10|21|42) ?k(?:m)?\b/.exec(t) || [])[1], meia = /\bmeia maratona\b/.test(t) ? '21' : /\bmaratona\b/.test(t) ? '42' : '';
    if(km || meia || /\b(?:quero|vou|gostaria de) (?:comecar a )?correr\b|\bcomecar a correr\b/.test(t)){ const o = km || meia ? (km || meia) + 'km' : '', d = tem('run') ? dias('run') : P.espalhar(dl.length >= 5 ? 2 : 3, tem('lift') ? dl : []); return { q: Object.assign(semanal('corrida', Object.assign({ dias: nomes(d) }, o ? { objetivo:o } : tem('run') ? {} : { objetivo:'comecar' })), { motivo: o ? 'meta de ' + o.replace('km', ' km') : '', livre: !tem('run') }) }; }
    // objetivo, foco e lugar
    const ob = /\b(?:emagrec\w*|perder (?:peso|gordura|barriga)|secar)\b/.test(t) ? ['emagrecimento', 'foco em emagrecer'] : /\b(?:ganhar massa|hipertrofia|massa muscular|ficar (?:forte|grande)|crescer)\b/.test(t) ? ['hipertrofia', 'foco em ganhar massa'] : /\bganhar forca\b/.test(t) ? ['forca', 'foco em força'] : null;
    if(ob && /\b(?:quero|objetivo|preciso|foco|meta|treino)\b/.test(t)) return q('musculacao', { dias: nomes(dl), objetivo: ob[0] }, ob[1]);
    const G = [[/\bglute\w*/, 'Glúteos'], [/\bpernas?\b/, 'Pernas'], [/\bpeito\w*/, 'Peito'], [/\bcostas\b/, 'Costas'], [/\bombros?\b/, 'Ombro'], [/\bbiceps\b|\bbracos?\b/, 'Bíceps'], [/\btriceps\b|\bbracos?\b/, 'Tríceps'], [/\babdomen\b|\bbarriga\b|\bcore\b/, 'Core'], [/\bpanturrilhas?\b/, 'Panturrilha']].filter(g => g[0].test(t)).map(g => g[1]);
    if(G.length && /\b(?:foco|focar|priori\w+|enfase|quero (?:mais|crescer|aumentar)|mais treino)\b/.test(t)) return q('musculacao', { dias: nomes(dl), prioridades: G.slice(0, 2) }, 'prioridade em ' + lista(G.slice(0, 2)).toLowerCase());
    if(/\b(?:em casa|sem equipamento|sem aparelho)\b/.test(t) && /\b(?:trein\w*|vou|quero|so)\b/.test(t) && !/halter/.test(t)) return q('musculacao', { dias: nomes(dl), equipamento:'casa' }, 'treino em casa, com o peso do corpo');
    if(/\b(?:voltei|volto|vou voltar|entrei|matricul\w+|comecei)\b.*\b(?:academia|gym)\b/.test(t)) return q('musculacao', { dias: nomes(dl), equipamento:'academia' }, 'montado para a academia');
    return null;
  }

  function resposta(t){
    const R = (texto, acoes) => ({ texto, acoes }), amanha = /\bamanha\b/.test(t), algum = tem('lift') || tem('run');
    if(/\b(?:dor|aperto)\b.{0,12}\bpeito\b|\bfalta de ar\b|\bdesmai\w+/.test(t) && !/supino|flexao|crucifixo/.test(t)) return R('Pare de treinar agora. Dor ou aperto no peito, falta de ar fora do normal ou desmaio precisam de atendimento: ligue 192 (SAMU).');
    if(/\b(?:dor|doi|doendo|doeu|machuquei|lesao|lesionei)\b/.test(t)) return R('Se dói, não force. Registre onde dói: o app troca os exercícios que usam essa região até você avisar que melhorou. Dor forte, com inchaço, ou que não melhora em alguns dias precisa de um profissional de saúde.', ['dor']);
    if(/^(?:oi|ola|bom dia|boa tarde|boa noite|e ai|opa)\b/.test(t) && t.length < 24){ const h = doDia(Date.now()); return R('Oi! ' + (h.length ? 'Hoje tem ' + lista(h) + '. ' : algum ? 'Hoje é dia livre. ' : '') + 'Posso montar e mudar seus treinos, dizer o que tem na semana, seus recordes e sua recuperação.'); }
    if(/^(?:obrigad\w+|valeu|brigad\w+|ok|beleza|show|top)\b/.test(t) && t.length < 24) return R('Por nada. Bom treino!');
    if(/\b(?:dieta|cardapio|suplement\w+|whey|creatina|o que comer)\b/.test(t)) return R('O MetaTreino não tem plano alimentar nem indica suplemento. Para isso, procure um nutricionista.');
    if(/\b(?:bike|bicicleta|pedal\w*|ciclismo)\b/.test(t)) return R('O ciclismo não tem plano no MetaTreino. Registre quando pedalar: conta na recuperação e no histórico.');
    if(/\b(?:como (?:faco|fazer|se faz|executar?)|execucao)\b/.test(t)){ const e = exercicio(t); if(e) return R('A ficha de ' + e + ' tem o movimento, os músculos e os cuidados.', [['ficha', e]]); }
    if(/\b(?:recorde|melhor marca|pr)\b/.test(t)){ const e = exercicio(t), r = e && (state.prs || {})[slug(e)]; if(r) return R('Seu recorde em ' + e + ': ' + (+r.peso > 0 ? br(r.peso) + ' kg × ' : '') + pl(+r.reps, 'repetição', 'repetições') + (r.at ? ', em ' + new Date(r.at).toLocaleDateString('pt-BR') : '') + '.', ['progresso']); return R(e ? 'Ainda não há recorde de ' + e + '. Ele aparece depois do primeiro registro com carga.' : 'Seus recordes ficam em Progresso. Diga o exercício para eu buscar um.', ['progresso']); }
    if(/\b(?:quanto|qual|que)\b.{0,14}\b(?:peso|carga)\b/.test(t)){ const e = exercicio(t), u = e && ((state.progress || {})[slug(e)] || []).slice(-1)[0], s = u && (u.sets || []).filter(x => +x.peso > 0).map(x => br(x.peso) + ' kg × ' + x.reps); return R(s && s.length ? 'Da última vez em ' + e + ' você fez ' + lista(s) + '. Se completou o topo da faixa com folga, suba um pouco; se não, repita.' : 'Use uma carga em que sobrem 2 ou 3 repetições no fim da série. Ao registrar, o app já traz a carga da última vez e sugere quando subir.', ['treinos']); }
    if(/\b(?:quanto tempo|quanto|qual)\b.{0,20}\bdescans\w+/.test(t) && tem('lift')){ const r = [...new Set(W('lift').flatMap(w => w.exercises || []).map(e => e.rest).filter(Boolean))]; return R('No seu plano o descanso entre as séries é de ' + lista(r.slice(0, 3)) + ', conforme o exercício. O cronômetro começa sozinho quando você conclui a série.', ['treinos']); }
    if(/\b(?:correr|corrida|caminha\w*)\b.*\b(?:musculacao|academia)\b.*\bmesmo dia\b|\bmesmo dia\b.*\b(?:corr\w+|musculacao)\b/.test(t) || (/\b(?:manha|tarde|noite)\b/.test(t) && /\bcorr\w+/.test(t) && /\b(?:musculacao|academia)\b/.test(t))) return R('Pode. Faça a musculação primeiro e a corrida leve depois, ou separe por algumas horas. Evite corrida forte no dia de pernas. Com muitos dias de treino, juntar os dois num dia é o que deixa outro dia livre para descansar; com poucos, dias separados costumam ser melhores.');
    if(/\b(?:quantos?|quantas)\b.*\b(?:treinos?|corridas?|vezes)\b/.test(t)){ const mes = /\bmes\b/.test(t), h = new Date(), f = feitos(mes ? new Date(h.getFullYear(), h.getMonth(), 1).getTime() : /\bano\b/.test(t) ? new Date(h.getFullYear(), 0, 1).getTime() : segunda()); return R((mes ? 'Neste mês' : /\bano\b/.test(t) ? 'Neste ano' : 'Nesta semana') + ': ' + pl(f.m, 'treino de musculação', 'treinos de musculação') + ' e ' + pl(f.c, 'corrida', 'corridas') + (f.o ? ', mais ' + pl(f.o, 'outra atividade', 'outras atividades') : '') + '.', ['historico']); }
    if(/\b(?:recuperacao|recuperad\w+|descansad\w+|cansad\w+|dormi|sono|posso treinar)\b/.test(t)){ let r = null; try{ r = mt36Recuperacao(); }catch(e){} const mal = /\b(?:mal|pouco|nao dormi|cansad\w+)\b/.test(t); return R((r && r.temDados && r.nota != null && !r.soMusculos ? 'Sua recuperação está em ' + Math.round(r.nota) + ' de 100 (' + String((r.faixa || {}).rotulo || '').toLowerCase() + '). ' : r && r.temDados && r.nota != null ? 'Pelos treinos registrados, seus músculos estão ' + (r.nota >= 70 ? 'descansados' : r.nota >= 50 ? 'parcialmente recuperados' : 'ainda cansados') + '. Falta o registro de sono para a nota completa. ' : 'Ainda não há registro suficiente para dar uma nota de recuperação. ') + (mal ? 'Se dormiu mal ou está cansado, treine mais leve: mesma ficha, uma série a menos e sem buscar recorde. Fazer o check-in de hoje ajuda o app a ajustar.' : r && r.nota != null && r.nota < 50 ? 'Hoje, prefira um treino leve.' : 'Pode seguir o treino planejado.'), ['recuperacao']); }
    if(/\b(?:descansar|folga|pula\w*|pular|faltar)\b/.test(t) && !/serie/.test(t)){ const d = amanha ? Date.now() + 864e5 : Date.now(), L = doDia(d); return R(L.length ? (amanha ? 'Amanhã' : 'Hoje') + ' tem ' + lista(L) + '. ' + (amanha ? 'No dia, abra o treino e toque em "Não vou treinar hoje (pular)".' : 'Abra o treino e toque em "Não vou treinar hoje (pular)".') + ' Não conta como falta. Se quiser mudar o dia, diga, por exemplo: "passa a musculação de ' + DS[di(d)] + ' para ' + DS[di(d + 864e5)] + '".' : (amanha ? 'Amanhã' : 'Hoje') + ' já é dia livre.', ['treinos']); }
    if(/\b(?:viajar|viagem|ferias)\b/.test(t)) return R('Ligue o Modo Férias em Configurações › Treino e plano: os treinos ficam parados e você não perde o ritmo. Na volta, desligue e o plano continua.', ['ferias']);
    if(/\b(?:parad[oa]|parei|sem treinar|doente|gripe\w*|pausa)\b/.test(t)) return R('Volte aos poucos: retome de onde parou, sem repor os treinos perdidos. Quando os registros mostram a pausa, o app já reduz as cargas e, em pausas de 14 dias ou mais, tira uma série na primeira semana. Se ainda estiver doente ou com febre, espere melhorar.', ['treinos']);
    if(/\b(?:troca\w*|trocar|nao gosto|outro exercicio|substitu\w+)\b/.test(t)){ const e = exercicio(t); return R('Para trocar ' + (e ? e : 'um exercício') + ', abra o treino e toque em Trocar no exercício: aparecem só opções do mesmo grupo que servem para o seu equipamento.', ['treinos']); }
    if(/\b(?:treino diferente|enjoei|mudar os exercicios|variar)\b/.test(t)) return R('Os exercícios acessórios já mudam toda semana. Para trocar um agora, use Trocar dentro do treino; para recomeçar a ficha inteira, diga "remonta minha musculação".', ['treinos']);
    if(/\b(?:facil|leve demais)\b/.test(t)) return R('Registre o esforço real no fim do treino: abaixo de 6 por alguns treinos, o app sugere subir a carga. Você também pode subir agora, se sobram mais de 3 repetições. Para mais volume, diga "aumenta a musculação para 4 dias".', ['treinos']);
    if(/\b(?:dificil|pesado|puxado|nao aguento)\b/.test(t)) return R('Baixe a carga até sobrarem 2 ou 3 repetições por série e registre o esforço: o app segura a progressão. Para hoje, use Ajustar hoje em Treinos. Para diminuir a semana, diga "musculação 2 dias".', ['treinos']);
    if(/\bantecip\w+|\btreino de amanha hoje\b/.test(t)) return R('Dá para antecipar: em Treinos, escolha o dia e toque em Fazer hoje. O treino conta para a semana.', ['treinos']);
    if(/\b(?:hoje|amanha|semana|proximo|proximos)\b/.test(t) && /\b(?:treino\w*|faco|tem|agenda|plano)\b/.test(t) || /^(?:qual|o que) .*\btreino\b/.test(t)){
      if(!algum) return R('Você ainda não tem um plano. Diga, por exemplo: "monta musculação 3 dias".');
      if(/\bsemana\b/.test(t)){ const L = []; for(let d = 1; d <= 7; d++){ const x = MK.flatMap(k => W(k).filter(w => +w.dayIdx === d).map(w => nomeT(k, w))); if(x.length) L.push(DS[d][0].toUpperCase() + DS[d].slice(1) + ': ' + lista(x)); } return R('Sua semana. ' + L.join('. ') + '.', ['treinos']); }
      const x = amanha ? Date.now() + 864e5 : Date.now(), L = doDia(x); return R((amanha ? 'Amanhã' : 'Hoje') + (L.length ? ': ' + lista(L) + '.' : ' é dia livre.'), ['treinos']);
    }
    return null;
  }
  // limpa o texto e decide: pedido de mudança antes, pergunta depois. Pergunta nunca vira proposta.
  window.mtRespostaLocal = function(texto){ const t = N(texto).replace(/[.!,;]+/g, ' ').replace(/\s+/g, ' ').trim(); try{ const dor = /\b(?:dor|doi|doendo|machuq\w+|lesa\w+)\b/.test(t); return (!dor && pedido(t)) || resposta(t); }catch(e){ console.log('resposta local:', e); return null; } };
})();
