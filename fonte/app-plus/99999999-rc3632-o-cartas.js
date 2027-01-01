// =====================================================================
// RC 36.32 — CARTAS DAS CONQUISTAS. Teste: testes/ia/rc3632_cartas.py
//  • Cada uma das 51 conquistas tem uma carta: ilustração, moldura e verso próprios da raridade, com texto próprio.
//  • Seis raridades no lugar de três: comum, incomum, rara, épica, lendária e secreta. Critérios, ids e datas não mudam.
//  • XP da conquista por raridade: 40, 60, 80, 120, 200 e secreta 120. Quem já valia mais que isso continua valendo o mesmo.
//  • As medalhas continuam (avisos, Início, próximas, compartilhar a coleção), com a borda da raridade: medalhas/r/.
//  • Imagens: cartas/{id}.webp (carta aberta), cartas/m/{id}.webp (coleção), cartas/f-*.svg (molduras) e v-*.svg (versos).
//    Arte original do projeto, feita por fonte/arte/cartas/. Sem pessoas.
//  • A conquista especial (pedido) não é carta e não é tocada aqui.
// Dados: id → [raridade, número, o que é, o que significa, como desbloquear, XP]
// =====================================================================
window.MT_CARTAS = {"first_workout":["comum",1,"A primeira sessão registrada, do aquecimento ao último exercício.","Começar custa mais do que continuar. Você já passou pela parte difícil.","Concluir e registrar 1 treino",40],"week_goal":["comum",2,"Uma semana inteira do jeito que você planejou.","Plano no papel é intenção. Semana cumprida é compromisso.","Cumprir a meta de treinos de uma semana",80],"lift_10":["comum",3,"Dez sessões de musculação completas.","O corpo já reconhece os movimentos e a técnica começa a firmar.","10 treinos de musculação",40],"first_pr":["comum",4,"A primeira vez que você superou a própria marca.","Seu adversário sempre foi a sua versão anterior.","Bater 1 recorde pessoal",40],"run_10":["comum",5,"Dez saídas para correr.","O fôlego que faltava na primeira já não falta mais.","10 corridas concluídas",40],"walk_10":["comum",6,"Dez caminhadas registradas.","O exercício mais antigo do mundo, feito com constância.","10 caminhadas concluídas",40],"bike_10":["comum",7,"Dez pedaladas, na rua ou na ergométrica.","A roda só fica em pé enquanto anda. O hábito também.","10 pedais concluídos",40],"cali_1":["comum",8,"O primeiro treino usando só o seu corpo como carga.","O equipamento mais completo está sempre com você.","1 treino de calistenia registrado",40],"hib_semana":["comum",9,"Força e fôlego na mesma semana.","Você não precisa escolher entre ser forte e ter resistência.","Musculação e corrida ou bike na mesma semana",40],"dupla_1":["comum",10,"O primeiro treino ao lado de alguém do seu grupo.","Companhia não levanta o peso, mas ajuda a chegar.","1 treino junto, com horários que se cruzam",40],"consistent":["incomum",11,"Doze treinos sem deixar uma semana em branco.","É aqui que o treino deixa de depender de motivação.","12 treinos desde a última semana vazia",80],"streak_7":["incomum",12,"Uma semana inteira dentro do plano.","Treinar no dia de treino e descansar no dia de descanso também é disciplina.","7 dias seguidos cumprindo o plano, com pelo menos 3 treinos",60],"run_5k_run":["incomum",13,"Cinco quilômetros sem dividir em partes.","A primeira distância que faz alguém dizer: eu corro.","Correr 5 km em uma sessão",60],"run_pr_pace":["incomum",14,"Seu melhor ritmo, mais rápido do que o de antes.","O relógio só confirma o que o treino construiu.","Bater o seu recorde de ritmo",80],"walk_5k":["incomum",15,"Cinco quilômetros no seu passo.","Ir longe não exige pressa.","Caminhar 5 km em uma sessão",60],"run_pr_distance":["incomum",16,"A corrida mais longa que você já fez.","O limite de ontem virou o caminho de hoje.","Bater o seu recorde de distância",80],"cali_prancha":["incomum",17,"Um minuto inteiro sem ceder.","Parado por fora, tudo trabalhando por dentro.","60 s em uma série de isometria de core",60],"dupla_5":["incomum",18,"Cinco dias diferentes de treino em companhia.","Nos dias fracos de um, o outro puxa.","5 dias treinando juntos",80],"lift_50":["rara",19,"Meia centena de sessões com carga.","A barra que parecia pesada no começo virou aquecimento.","50 treinos de musculação",80],"pr_20":["rara",20,"Vinte marcas pessoais deixadas para trás.","Progresso não é um salto. São vinte degraus.","20 recordes pessoais",80],"run_50":["rara",21,"Cinquenta vezes você amarrou o tênis e foi.","Correr virou parte da semana, com sol ou sem vontade.","50 corridas concluídas",80],"run_km_100":["rara",22,"Cem quilômetros somados, passo a passo.","A distância entre duas cidades, vencida em pedaços.","100 km de corrida no total",80],"run_10k_run":["rara",23,"Dois dígitos no relógio, em uma corrida só.","Nos dez, a cabeça passa a trabalhar tanto quanto as pernas.","Correr 10 km em uma sessão",80],"bike_50k":["rara",24,"Cinquenta quilômetros em um pedal só.","Uma distância para administrar água, ritmo e cabeça.","Pedalar 50 km em uma sessão",80],"cali_barra5":["rara",25,"Cinco subidas limpas na barra fixa.","Puxar o próprio peso cinco vezes é um marco de força relativa.","5 repetições de barra em uma série, nível Intermediário ou acima",80],"hib_4sem":["rara",26,"Quatro semanas seguidas unindo força e cardio.","Conciliar os dois uma vez é vontade. Quatro vezes é método.","4 semanas híbridas seguidas",80],"jun_4sem":["rara",27,"O grupo inteiro bateu a meta quatro semanas seguidas.","Ninguém ficou para trás, e isso vale mais do que qualquer marca individual.","4 semanas em que todos do desafio cumprem a meta",80],"century":["epica",28,"Cem sessões somadas, em qualquer modalidade.","Ninguém chega a cem por acaso. Isso já faz parte de quem você é.","100 treinos registrados",120],"streak_30":["epica",29,"Um mês inteiro dentro do plano, com treino e descanso.","Trinta dias pedem inteligência: o descanso faz parte do resultado.","30 dias seguidos cumprindo o plano, com pelo menos 12 treinos",120],"lift_100":["epica",30,"Cem treinos de força. O nome vem do centurião, o oficial que ia à frente da tropa romana.","Força de verdade é repetir o básico cem vezes.","100 treinos de musculação",120],"run_21k_run":["epica",31,"Vinte e um quilômetros de ritmo e paciência.","Metade da maratona, com o respeito inteiro.","Correr 21 km em uma sessão",120],"hib_12":["epica",32,"Doze semanas equilibrando ferro e estrada.","Um trimestre inteiro treinando como atleta de verdade.","12 semanas híbridas",120],"run_km_500":["epica",33,"Quinhentos quilômetros de corrida acumulados.","Um par de tênis inteiro gasto em troca de fôlego.","500 km de corrida no total",120],"bike_km_500":["epica",34,"Quinhentos quilômetros sobre duas rodas.","Somando os pedais, você já atravessou um estado.","500 km pedalados no total",120],"cali_skill":["epica",35,"O primeiro movimento de habilidade registrado.","Força, equilíbrio e paciência no mesmo gesto.","1 exercício de habilidade, como parada de mão ou lever",120],"dupla_20":["epica",36,"Vinte dias lado a lado.","Parceria assim se forja como o ferro: com repetição.","20 dias treinando juntos",120],"run_42k_run":["lendaria",37,"A distância lendária: de Maratona a Atenas.","Poucas pessoas correm uma maratona na vida. Você é uma delas.","Correr 42 km em uma sessão",200],"cali_mestre":["lendaria",38,"Um exercício do nível mais alto da calistenia.","O corpo virou instrumento, e você aprendeu a tocar.","1 exercício de nível Especialista",200],"comeback":["secreta",39,"A volta de verdade depois de uma pausa longa.","Parar acontece com todo mundo. Voltar é uma escolha.","3 treinos nas 2 semanas depois de uma pausa de 10 dias ou mais",120],"bday_active":["secreta",40,"Treino no dia em que você completou mais um ano.","O melhor presente do dia foi você quem deu.","Treinar no dia do seu aniversário",120],"monday":["secreta",41,"Quatro segundas-feiras seguidas vencidas.","O dia mais adiado da semana não adia mais você.","Treinar em 4 segundas-feiras seguidas",120],"early_bird":["secreta",42,"Cinco treinos prontos antes de o dia nascer.","Enquanto a cidade dormia, a parte difícil já estava feita.","Treinar entre 4h e 6h em 5 dias",120],"night_owl":["secreta",43,"Treino depois que a maioria já encerrou o dia.","Não existe horário perfeito. Existe o horário que você tem.","Treinar depois das 22h",120],"humble":["secreta",44,"Um treino ajustado para respeitar uma dor.","Recuar na hora certa é o que mantém você treinando no ano que vem.","Adaptar o treino por dor em vez de forçar",120],"marathon_time":["secreta",45,"Duas horas ou mais em movimento.","Resistência é continuar presente quando a novidade acaba.","2 horas ou mais de corrida, caminhada ou pedal, com distância registrada",120],"newyear":["secreta",46,"O ano mal começou e o primeiro treino já foi.","Promessa de Ano Novo dura pouco. Treino feito não.","Treinar em 1º de janeiro",120],"double":["secreta",47,"Musculação e corrida no mesmo dia.","Dois esforços diferentes e uma só disposição.","Musculação e corrida no mesmo dia",120],"friday13":["secreta",48,"Treino em plena sexta-feira 13.","Sorte é o nome que dão para quem aparece todo dia.","Treinar em uma sexta-feira 13",120],"christmas":["secreta",49,"Um tempo para o corpo no meio da festa.","A mesa pode esperar uma hora. O cuidado com você, não.","Treinar em 25 de dezembro",120],"versatile":["secreta",50,"Três formas diferentes de se mover.","Quem varia o estímulo não deixa ponto fraco sem visita.","3 registros em cada uma de 3 modalidades",120],"sec_dupla4sem":["secreta",51,"Quatro semanas seguidas sem deixar o parceiro sozinho.","Compromisso com alguém dura mais do que a preguiça.","Treinar juntos em 4 semanas seguidas",120]};
// RC 36.63: as dez novas entram aqui, e o número da carta segue a raridade
if(typeof MT3663_NOVAS !== 'undefined'){ MT3663_NOVAS.forEach(t => { MT_CARTAS[t.id] = [t.r, 0, t.de, t.sg, t.rq, t.xp]; }); const O = ['comum', 'incomum', 'rara', 'epica', 'lendaria', 'secreta']; let n = 0; O.forEach(r => Object.values(MT_CARTAS).forEach(c => { if(c[0] === r) c[1] = ++n; })); }
(function(){
  if(typeof document === 'undefined' || typeof TROPHIES === 'undefined') return;
  const C = window.MT_CARTAS, TOT = Object.keys(C).length;
  const NOME = { comum:'Comum', incomum:'Incomum', rara:'Rara', epica:'Épica', lendaria:'Lendária', secreta:'Secreta' }, PEDRAS = { comum:1, incomum:2, rara:3, epica:4, lendaria:5, secreta:0 }, ORDEM = Object.keys(NOME);
  const esc = s => mtEsc(s == null ? '' : s), achaT = id => TROPHIES.find(t => t.id === id), tem = id => (state.trophies || []).includes(id);
  const CAT = { geral:'Geral', streak:'Constância', lift:'Musculação', run:'Corrida', walk:'Caminhada', bike:'Bike', cali:'Calistenia', hibrido:'Híbrido', dupla:'Em dupla' };

  // ---------- raridade e XP ----------
  const nivel0 = window.medalNivel;
  window.medalNivel = function(t){ return (t && C[t.id] && C[t.id][0]) || nivel0.apply(this, arguments); };
  Object.assign(EVO_XP.trofeu, { comum:40, incomum:60, rara:80, epica:120, lendaria:200, secreta:120 });
  const xp0 = window.cqXpDe; window.cqXpDe = function(t){ return (t && C[t.id] && C[t.id][5]) || xp0.apply(this, arguments); };
  Object.assign(CQ_NV, NOME); Object.assign(_CQ_NV_NOME, NOME);

  // RC 36.61: a regra de quem conquistou antes da mudança continua escrita no verso da carta dela
  const ANTES = {"consistent": "12 treinos sem pular uma semana inteira", "streak_7": "7 dias seguidos com atividade", "streak_30": "30 dias seguidos com atividade", "comeback": "Treinar depois de mais de 10 dias parado", "monday": "Treinar em 4 segundas-feiras", "early_bird": "Treinar antes das 6h", "marathon_time": "1 atividade com mais de 2 horas", "versatile": "Registrar 3 modalidades diferentes"};
  // ---------- a carta ----------
  const tam = n => { const m = Math.max(...n.split(' ').map(x => x.length)); return n.length > 20 || m > 12 ? ' xl' : n.length > 13 || m > 10 ? ' l' : ''; };
  const pedras = r => r === 'secreta' ? '<i></i>' : '<i></i>'.repeat(PEDRAS[r]) + '<i class="o"></i>'.repeat(5 - PEDRAS[r]);
  const dataTx = id => { const q = (state.trophyDates || {})[id]; return q ? new Date(q).toLocaleDateString('pt-BR', { day:'2-digit', month:'short', year:'numeric' }).replace(/\./g, '').replace(/ de /g, ' ') : ''; };
  const moldura = (q, r) => `<img class="ct-fio" src="./cartas/${q}-${r}.svg" alt="" decoding="async">`;
  function frente(t, grande){ const [r, , de] = C[t.id];
    return `<span class="ct ${r}${grande ? ' g' : ''}${tem(t.id) ? '' : ' fora'}"><img class="ct-im" src="./cartas/${grande ? '' : 'm/'}${t.id}.webp" alt="" onerror="this.style.visibility='hidden'" ${grande ? '' : 'loading="lazy" '}decoding="async"${grande ? ` style="background-image:url(./cartas/m/${t.id}.webp)"` : ''}><span class="ct-ve"></span>${moldura('f', r)}${grande ? `<span class="ct-al"><span>${esc(CAT[t.cat] || 'Geral')}</span><span>${cqXpDe(t)} XP</span></span>` : ''}<span class="ct-pe"><span class="ct-ra">${pedras(r)}${grande ? ' ' + NOME[r] : ''}</span><span class="ct-no${tam(t.name)}">${esc(t.name)}</span>${grande ? `<span class="ct-de">${esc(de)}</span>` : ''}</span>${tem(t.id) ? '' : `<span class="ct-cad">${CQ_CADEADO}</span>`}${grande ? '<span class="ct-lu"></span>' : ''}</span>`; }
  function verso(t){ const [r, n, de, sg, rq0] = C[t.id], rq = window.mt3661Antiga && mt3661Antiga(t.id) ? ANTES[t.id] + ' (regra de quando você conquistou)' : rq0, q = dataTx(t.id), exp = (state.trophyExp || {})[t.id];
    return `<span class="ct ct-vs g ${r}">${moldura('v', r)}${moldura('f', r)}<span class="ct-tx${tam(t.name) === ' xl' ? ' ap' : ''}"><span class="ct-no${tam(t.name)}">${esc(t.name)}</span><span><small>O que é</small>${esc(de)}</span><span><small>O que significa</small>${esc(sg)}</span><span><small>Como desbloquear</small>${esc(rq)}</span><span class="ct-rd"><span><small>Raridade</small><b>${NOME[r]}</b></span><span><small>Vale</small><b>${cqXpDe(t)} XP</b></span><span><small>${exp ? 'Experiência anterior' : 'Conquistada em'}</small><b>${tem(t.id) ? q || 'Sem data' : 'Ainda não'}</b></span><span><small>Carta</small><b>${n} de ${TOT}</b></span></span></span></span>`; }
  // carta aberta: vira ao toque; nova = entra pelo verso e se revela
  function aberta(t, nova){
    const animar = mtAnimaCarta69();
    nova = nova && animar;
    const w = document.createElement('div'); w.className = 'ct-cena';
    w.innerHTML = `<button type="button" class="ct-vira${nova ? ' v nova' : ''}" aria-pressed="false" aria-label="Carta ${esc(t.name)}, ${NOME[C[t.id][0]]}. Virar para ver o verso"><span class="ct-gi">${frente(t, true)}${verso(t)}</span></button><p class="ct-dica">Toque na carta para virar</p>`;
    const b = w.firstChild, faces = b.querySelectorAll('.ct');
    b.classList.toggle('ct-parada69', !animar);
    const marca = () => { const v = b.classList.contains('v'); b.setAttribute('aria-label', 'Carta ' + t.name + ', ' + NOME[C[t.id][0]] + (v ? '. Virar para ver a frente' : '. Virar para ver o verso')); b.setAttribute('aria-pressed', v); faces[0].setAttribute('aria-hidden', v); faces[1].setAttribute('aria-hidden', !v); }; marca();
    b.onclick = () => { b.classList.remove('nova'); b.classList.toggle('v'); marca(); };
    if(nova) setTimeout(() => { if(!b.isConnected || !b.classList.contains('nova')) return; b.classList.remove('v'); marca(); setTimeout(() => b.classList.add('brilha'), 650); }, mtMovimentoOk() ? 520 : 0);
    return w;
  }

  // ---------- coleção ----------
  const tile0 = window.cqTile;
  window.cqTile = function(t, i){
    if(!C[t.id] || (t.secret && !tem(t.id))) return tile0.apply(this, arguments);
    const st = cqStatus(t), ok = st === 'ok', rec = _cqRecentes.has(t.id), pr = ok ? null : trophyProgress(t.id); let pe = '';
    if(ok) pe = `<div class="cq-data">${(state.trophyExp || {})[t.id] ? 'Experiência anterior' : dataTx(t.id) || 'Desbloqueada'}</div>`;
    else if(pr && pr[1]){ const p = Math.min(99, Math.round(pr[0] / pr[1] * 100)); pe = `<div class="cq-barra" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div><div class="cq-prog">${Math.floor(pr[0])}/${pr[1]}</div>`; }
    return `<div class="cq-tile cq-carta st-${st} nv-${medalNivel(t)}${rec ? ' cq-recente' : ''}" style="--i:${i}" role="button" tabindex="0" aria-label="${esc(t.name)}, ${NOME[medalNivel(t)]}, ${ok ? 'conquistada' : 'bloqueada'}" onclick="openTrophyDetail('${t.id}')" onkeydown="if(event.key==='Enter')openTrophyDetail('${t.id}')">${rec ? '<span class="cq-novo-tag">Nova</span>' : ''}${frente(t)}${pe}<div class="cq-xp${ok ? ' cq-xp-ok' : ''}">${ok ? '+' : ''}${cqXpDe(t)} XP</div></div>`;
  };
  const novo0 = cqNovoItem;
  window.cqNovoItem = function(p, i){ const t = p.tid && achaT(p.tid); if(!t || !C[t.id]) return novo0.apply(this, arguments);
    return `<div class="cq-novo cq-novo-ct nv-${medalNivel(t)}" style="--i:${i}" data-k="${esc(p.k)}" role="button" tabindex="0" onclick="cqVerNova('${mtJsStr(p.k)}')" onkeydown="if(event.key==='Enter')cqVerNova('${mtJsStr(p.k)}')"><span class="cq-novo-luz" aria-hidden="true"></span>${frente(t)}<div class="cq-novo-txt"><small>Carta ${NOME[medalNivel(t)].toLowerCase()}</small><b>${esc(t.name)}</b><span>${esc(C[t.id][2])}</span></div></div>`; };
  mtGancho('openTrophies', { depois(){ const box = document.querySelector('#modal-inner .cq-conts'); if(!box) return; box.classList.add('ct-conts');
    box.innerHTML = ORDEM.map(r => { const L = TROPHIES.filter(t => C[t.id] && C[t.id][0] === r); return `<div class="cq-cont ct-c ${r}"><b>${L.filter(t => tem(t.id)).length}<small>/${L.length}</small></b><span>${NOME[r]}</span></div>`; }).join(''); } });

  // ---------- carta aberta ----------
  let nova = '';
  const ver0 = window.cqVerNova; window.cqVerNova = function(k){ const p = ((state && state.conqPend) || []).find(x => x.k === k); nova = (p && p.tid) || ''; try{ return ver0.apply(this, arguments); }finally{ nova = ''; } };
  const det0 = window.openTrophyDetail;
  window.openTrophyDetail = function(id){
    const pend = nova === id || ((state && state.conqPend) || []).some(x => x && x.tid === id), r = det0.apply(this, arguments);
    try{
      const t = achaT(id), box = $('modal-inner'); if(!t || !C[id] || !box || (t.secret && !tem(id)) || box.querySelector('.ct-cena')) return r;
      const med = box.querySelector('.tr-medal,.cqd-med'); if(!med) return r;
      const cena = aberta(t, pend && tem(id)), pai = med.parentNode; med.replaceWith(cena);
      // o que a carta já mostra sai da tela, mas o título continua para quem usa leitor
      pai.querySelectorAll('.tr-nivel,.cqd-rar').forEach(e => e.remove());
      const h = pai.querySelector('h3.tr-nome,h3.cqd-nome'); if(h){ h.className = 'ct-oculto'; const d = h.nextElementSibling; if(d && !d.matches('.card,button,.btn')) d.remove(); }
      box.querySelectorAll('.cqd-xp').forEach(e => e.remove());
      const como = [...box.querySelectorAll('.cqd-tab>div')].find(e => /^Como conseguir/.test(e.textContent)); if(como) como.querySelector('b').textContent = C[id][4];
      const m = $('modal-inner'); if(m) m.scrollTop = 0;
    }catch(e){ console.log('carta aberta:', e); }
    return r;
  };

  // ---------- compartilhar: a carta no lugar da medalha ----------
  const deConq = window.mtsDeConquista;
  if(typeof deConq === 'function') window.mtsDeConquista = function(id){ const d = deConq.apply(this, arguments); if(d && C[id]){ d.carta = id; d.desc = C[id][2]; d.nivel = NOME[C[id][0]]; if(d.medalha) d.medalha.svg = `<svg data-carta="${id}"></svg>`; } return d; };
  const img0 = window._mtsMedalhaImg, carrega = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  if(typeof img0 === 'function') window._mtsMedalhaImg = async function(html){
    const m = /data-carta="([\w-]+)"/.exec(String(html)); if(!m) return img0.apply(this, arguments);
    const [im, fio] = await Promise.all([carrega(`./cartas/${m[1]}.webp`).then(i => i || carrega(`./cartas/m/${m[1]}.webp`)), carrega(`./cartas/f-${C[m[1]][0]}.svg`)]);
    if(!im) return img0.call(this, trophyIco(achaT(m[1])).replace(/^.*?(<svg)/, '$1').replace(/<\/span>$/, ''));   // sem internet e sem a carta guardada: a medalha
    const c = document.createElement('canvas'); c.width = 720; c.height = 1008; const x = c.getContext('2d'), q = 36;
    x.beginPath(); x.moveTo(q, 0); x.arcTo(720, 0, 720, 1008, q); x.arcTo(720, 1008, 0, 1008, q); x.arcTo(0, 1008, 0, 0, q); x.arcTo(0, 0, 720, 0, q); x.closePath(); x.clip();
    x.drawImage(im, 0, 0, 720, 1008); if(fio) x.drawImage(fio, 0, 0, 720, 1008); return c; };

  // ---------- "Como ganhar XP" ----------
  document.addEventListener('click', () => setTimeout(() => { const u = document.querySelector('#modal-inner .evo-como-l:not([data-ct])'); if(!u) return; u.dataset.ct = '1'; const s = [...u.querySelectorAll('li')].find(l => /Troféus/.test(l.textContent)); if(s){ s.querySelector('b').textContent = 'Conquistas'; s.querySelector('small').textContent = ORDEM.map(r => { const v = [...new Set(Object.values(C).filter(c => c[0] === r).map(c => c[5]))].sort((a, b) => a - b); return `${NOME[r].toLowerCase()} ${v.length > 1 ? v[0] + ' a ' + v[v.length - 1] : v[0]}`; }).join(' · ') + ' XP'; } }, 30), true);

  const q = n => `calc(${n}*var(--q))`, s = document.createElement('style'); s.id = 'rc3632-cartas';
  s.textContent = `
.ct{--q:1cqw;display:block;position:relative;width:100%;aspect-ratio:5/7;container-type:inline-size;overflow:hidden;border-radius:10px;background:radial-gradient(130% 90% at 50% 22%,color-mix(in srgb,var(--f2,#8b9aa1) 62%,#10161a),var(--v1,#1c262b) 58%,#0a0d10);color:#fff;text-align:left;box-shadow:0 5px 12px #0006;letter-spacing:0;text-transform:none}
.ct.g{border-radius:18px;box-shadow:0 16px 32px #0008}
@supports not (container-type:inline-size){.ct{--q:1px}.ct.g{--q:2.8px}}
.ct.comum{--f:#ccd6da;--f1:#f3f7f8;--f2:#8b9aa1;--v1:#1c262b;--br:#dfe9ee44}.ct.incomum{--f:#f0b48c;--f1:#ffe0c6;--f2:#c3713f;--v1:#3a1f12;--br:#ffc79a50}.ct.rara{--f:#b9d8f5;--f1:#f2f8ff;--f2:#6fa3d4;--v1:#142b45;--br:#a9d2ff55}
.ct.epica{--f:#ecc67c;--f1:#fff0c0;--f2:#c08a35;--v1:#0e3328;--br:#ffe0a055}.ct.lendaria{--f:#ffd67a;--f1:#fff6d2;--f2:#e0a02c;--v1:#46300a;--br:#fff0b070}.ct.secreta{--f:#cdb8ff;--f1:#f4edff;--f2:#8f6fe0;--v1:#261a4a;--br:#d8c4ff5c}
.ct>img{position:absolute;inset:0;width:100%;height:100%;display:block;margin:0;max-width:none;border-radius:0}.ct-im{object-fit:cover;background-size:cover}
.ct-ve{position:absolute;inset:0;background:linear-gradient(#05080b8c,#05080b00 20%,#05080b00 54%,#05080bcc 76%,#05080bf2)}
.ct-al{position:absolute;left:${q(11)};right:${q(11)};top:${q(10.6)};display:flex;justify-content:space-between;font-size:${q(4.3)};font-weight:720;font-stretch:88%;line-height:1.2;text-shadow:0 1px 5px #000}.ct.lendaria .ct-al{top:${q(13)}}
.ct-pe{position:absolute;left:${q(11.2)};right:${q(9)};bottom:${q(11.4)};display:grid;gap:${q(2.4)}}.ct.lendaria .ct-pe{bottom:${q(13.4)}}
.ct-no{display:block;font-size:${q(12.4)};line-height:.97;font-weight:830;font-stretch:72%;letter-spacing:-.01em;text-shadow:0 2px 14px #000a;color:#fff}.ct-no.l{font-size:${q(10.2)}}.ct-no.xl{font-size:${q(8.8)}}
.ct:not(.g) .ct-no,.ct:not(.g) .ct-no.l{font-size:${q(13.4)}}.ct:not(.g) .ct-no.xl{font-size:${q(11.8)}}
.ct-de{font-size:max(12px,${q(4.25)});line-height:1.32;color:#dbe3e6}
.ct-ra{display:flex;align-items:center;gap:${q(2.2)};font-size:max(12px,${q(4.3)});font-weight:760;color:var(--f);line-height:1.2}.ct-ra i{width:${q(2.5)};height:${q(2.5)};transform:rotate(45deg);background:linear-gradient(135deg,var(--f1),var(--f2));flex:none}.ct-ra i.o{background:none;border:1px solid var(--f2);opacity:.55}.ct-ra i:last-of-type{margin-right:${q(1)}}.ct:not(.g) .ct-ra{gap:${q(3.2)}}.ct:not(.g) .ct-ra i{width:${q(4.6)};height:${q(4.6)}}
.ct-lu{position:absolute;inset:-30%;background:linear-gradient(112deg,#0000 44%,var(--br) 50%,#0000 56%);transform:translateX(-62%);pointer-events:none;mix-blend-mode:screen}
.ct.fora .ct-im{filter:grayscale(1) brightness(.62) contrast(.94)}.ct.fora .ct-fio{opacity:.42}.ct.fora .ct-no{color:#d3dade}.ct.fora .ct-ra i{opacity:.55}
.ct-cad{position:absolute;right:${q(9)};top:${q(9)};width:max(20px,${q(9)});height:max(20px,${q(9)});display:grid;place-items:center;color:#e9eef0}.ct-cad .cq-cad{position:static;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.8;background:none;border:0;padding:0;margin:0;transform:none}.ct.g .ct-cad{top:${q(18)}}
.ct-vs{background:radial-gradient(120% 80% at 50% 12%,var(--v1),#0a0d10 72%)}
.ct-tx{position:absolute;inset:${q(15)} ${q(12)} ${q(13.2)};display:flex;flex-direction:column;gap:${q(3.8)};color:#e9eef0;font-size:max(12.5px,${q(4.3)});line-height:1.33;font-weight:450}.ct-tx.ap{gap:${q(2.8)}}.ct-tx .ct-no{font-size:${q(10)}}.ct-tx .ct-no.l{font-size:${q(9)}}.ct-tx .ct-no.xl{font-size:${q(7.4)}}
.ct-tx small{display:block;color:var(--f);font-size:max(12px,${q(3.8)});font-weight:680;line-height:1.25}.ct-rd{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:${q(3)} ${q(4)};border-top:1px solid var(--f2);padding-top:${q(3.4)}}.ct-rd b{font-size:${q(4.8)};font-weight:760}
@container (max-width:275px){.ct-tx,.ct-tx.ap{inset:${q(12.6)} ${q(11)} ${q(11.4)};gap:${q(2.1)};font-size:12px;line-height:1.24}.ct-tx .ct-no{font-size:${q(9)}}.ct-tx small{line-height:1.2}.ct-rd{gap:${q(1.8)} ${q(4)};padding-top:${q(2.4)}}.ct-rd b{line-height:1.2}}
.ct-cena{display:flex;flex-direction:column;align-items:center;margin:2px 0 6px}.ct-vira{display:block;width:min(100%,296px,calc((100dvh - 250px)*5/7));min-width:min(100%,236px);aspect-ratio:5/7;border:0;padding:0;margin:0;background:none!important;box-shadow:none!important;perspective:1400px;cursor:pointer;color:#fff;font:inherit;-webkit-tap-highlight-color:transparent}
.ct-vira:focus-visible{outline:3px solid var(--primary);outline-offset:6px;border-radius:20px}
.ct-gi{display:block;position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .75s cubic-bezier(.3,.7,.2,1)}.ct-vira.v .ct-gi{transform:rotateY(180deg)}.ct-gi>.ct{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}.ct-gi>.ct-vs{transform:rotateY(180deg)}
.ct-vira.brilha .ct-lu{transition:transform 1.3s ease-out;transform:translateX(62%)}.ct-vira.nova{animation:ctChega .5s cubic-bezier(.2,.8,.3,1) both}@keyframes ctChega{from{transform:translateY(26px) scale(.9);opacity:0}}
.ct-dica{margin:12px 0 0;font-size:13px;color:var(--text-dim);text-align:center}
.ct-oculto{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0!important}
.cq-grade:has(.cq-carta){grid-template-columns:repeat(auto-fill,minmax(min(30%,132px),1fr))!important;gap:14px 10px;align-items:start}
@media(max-width:340px){.cq-grade:has(.cq-carta){grid-template-columns:repeat(2,minmax(0,1fr))!important}}
html .cq-tile.cq-carta,html .cq-tile.cq-carta.st-ok,html .cq-tile.cq-carta.st-blq{padding:0!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:10px;gap:0;display:block;opacity:1}
.cq-carta .cq-data{margin-top:7px;padding:0;font-size:12px;min-height:0}.cq-carta .cq-barra{margin-top:8px!important}.cq-carta .cq-prog{font-size:12px;margin-top:3px!important}.cq-tile.cq-carta .cq-xp{margin-top:1px}
.cq-tile.cq-carta:focus-visible{outline:3px solid var(--primary);outline-offset:3px}.cq-carta .cq-novo-tag{z-index:2}
.cq-novo.cq-novo-ct{align-items:center}.cq-novo-ct .ct{flex:0 0 84px;width:84px}
.cq-conts.ct-conts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ct-c{padding:7px 4px;border-color:color-mix(in srgb,var(--rc) 45%,transparent)!important;background:none}.ct-c span{white-space:nowrap}.ct-c.comum{--rc:#9fb0b7}.ct-c.incomum{--rc:#c9794a}.ct-c.rara{--rc:#5b9bd8}.ct-c.epica{--rc:#2f9b78}.ct-c.lendaria{--rc:#dba23a}.ct-c.secreta{--rc:#8f6fe0}
@media(prefers-reduced-motion:reduce){.ct-gi,.ct-lu{transition:none!important}.ct-vira.nova{animation:none}}`;
  document.head.appendChild(s);
  window.mtCartas = { frente, verso, aberta, NOME, TOT };
})();
