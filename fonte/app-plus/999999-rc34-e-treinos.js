// ============================================================================================
// RC 34 · Item 7 — MELHORIA NOS TREINOS (auditoria AUDITORIA-TREINOS-RC34.md, 90 planos simulados)
// Achados: halteres/casa repetem o mesmo exercício na semana em 100% dos planos de
// 2/3/5/6 dias; 34/123 exercícios nunca são gerados (rotação de core/oblíquos,
// flexora, extensora… volume 0); 20 exercícios com sub genérico, 44 sem ênfase e
// 9 sem movimento na ficha; todo plano empurra mais do que puxa (1,17–1,70).
//
// P1 Contexto completo de exibição: ênfase/movimento para todos, sub de exibição
//    enriquecido na Biblioteca, ficha própria da Cadeira Adutora, papel da
//    Cadeira Abdutora corrigido (abdução ≠ adução). Só exibição/classificação.
// P2 Anti-repetição + rodízio (SÓ plano novo/regenerado pelo aluno ou aceite da
//    proposta — flag setup.rc34Treino; plano de quem já treina não muda sozinho):
//    exercício já usado na semana troca por papel vizinho do mesmo grupo e
//    equipamento; em semanas alternadas o 2º core vira rotação (oblíquos entram)
//    e o 3º de pernas vira flexora/extensora. Séries/reps/descanso preservados.
// P3 Diagnóstico de equilíbrio com proposta: empurrar:puxar, quadríceps:posteriores
//    e músculos zerados do plano atual; fora da faixa, propõe UMA troca concreta
//    no cartão do treino — aceitar aplica, recusar silencia por 14 dias.
// Núcleo puro (MT34E) testável em Node: testes/rc34-treinos.test.js.
// ============================================================================================

// ---------- P1: contexto ----------
const MT34_CONTEXTO = [
  [/cadeira adutora/, { enf:'Adutores (parte interna da coxa)', mov:'adução do quadril', sub:'Adutores (isolador)' }],
  [/abdutora|abducao lateral|concha/, { enf:'Glúteo médio (lateral do quadril)', mov:'abdução do quadril' }],
  [/panturrilha sentada/, { enf:'Sóleo (joelho dobrado)', mov:'flexão plantar' }],
  [/panturrilha donkey/, { enf:'Gastrocnêmio alongado (quadril flexionado)', mov:'flexão plantar' }],
  [/panturrilha/, { enf:'Gastrocnêmio (joelho estendido)', mov:'flexão plantar' }],
  [/crucifixo|voador|peck deck|crossover/, { enf:'Isolador de peito: tríceps quase não participa', mov:'adução horizontal do ombro' }],
  [/supino.*inclinad|flexao inclinada/, { enf:'Porção superior (clavicular) do peito e deltoide anterior', mov:'empurrar inclinado' }],
  [/supino pegada fechada/, { enf:'Tríceps como motor, peito ajuda', mov:'empurrar horizontal (pegada fechada)' }],
  [/supino|flexao de braco|flexao arqueiro|flexao com maos elevadas/, { enf:'Peitoral maior, deltoide anterior e tríceps', mov:'empurrar horizontal' }],
  [/flexao diamante|flexao fechada/, { enf:'Mãos próximas: tríceps quase tanto quanto o peito', mov:'empurrar horizontal' }],
  [/pullover/, { enf:'Dorsal e peitoral com braço estendido (sem bíceps)', mov:'extensão do ombro' }],
  [/puxada|pulldown|barra fixa|chin-up/, { enf:'Dorsal (largura das costas) e bíceps', mov:'puxar vertical' }],
  [/remada/, { enf:'Meio das costas (espessura): romboides e trapézio médio', mov:'puxar horizontal' }],
  [/levantamento terra/, { enf:'Cadeia posterior inteira com carga alta', mov:'dobradiça de quadril' }],
  [/superman/, { enf:'Lombar e glúteos (extensores da coluna)', mov:'extensão do tronco' }],
  [/face pull/, { enf:'Deltoide posterior e rotadores externos (postura)', mov:'puxar para o rosto com rotação externa' }],
  [/elevacao y/, { enf:'Trapézio inferior e saúde do ombro', mov:'elevação em Y' }],
  [/elevacao posterior/, { enf:'Deltoide posterior (parte de trás do ombro)', mov:'abdução horizontal do ombro' }],
  [/elevacao lateral/, { enf:'Deltoide lateral (largura dos ombros)', mov:'abdução do ombro' }],
  [/elevacao frontal/, { enf:'Deltoide anterior (frente do ombro)', mov:'flexão do ombro' }],
  [/desenvolvimento arnold/, { enf:'Deltoide completo com rotação', mov:'empurrar vertical com rotação' }],
  [/desenvolvimento|pike/, { enf:'Deltoide anterior/lateral e tríceps', mov:'empurrar vertical' }],
  [/rosca martelo/, { enf:'Braquial e antebraço (pegada neutra)', mov:'flexão do cotovelo' }],
  [/rosca scott|rosca spider|rosca concentrada/, { enf:'Pico do bíceps, sem roubo', mov:'flexão do cotovelo (braço apoiado)' }],
  [/rosca isometrica/, { enf:'Bíceps em isometria (segurar a contração)', mov:'flexão do cotovelo isométrica' }],
  [/rosca/, { enf:'Bíceps braquial', mov:'flexão do cotovelo' }],
  [/triceps corda|triceps na polia/, { enf:'Cabeça lateral do tríceps', mov:'extensão do cotovelo' }],
  [/testa|frances|acima da cabeca/, { enf:'Cabeça longa do tríceps (alongada)', mov:'extensão do cotovelo acima da cabeça' }],
  [/coice com haltere/, { enf:'Tríceps na contração final', mov:'extensão do cotovelo' }],
  [/mergulho/, { enf:'Tríceps com o peso do corpo, peito ajuda', mov:'extensão do cotovelo e do ombro' }],
  [/triceps/, { enf:'Tríceps braquial (três cabeças)', mov:'extensão do cotovelo' }],
  [/extensora/, { enf:'Isolador de quadríceps', mov:'extensão do joelho' }],
  [/flexora|nordic/, { enf:'Isolador de posterior de coxa', mov:'flexão do joelho' }],
  [/stiff/, { enf:'Posterior de coxa alongado; glúteo ajuda', mov:'dobradiça de quadril' }],
  [/sumo/, { enf:'Adutores e glúteos com base larga', mov:'agachar (base larga)' }],
  [/contra parede/, { enf:'Quadríceps em isometria (resistência)', mov:'agachar isométrico' }],
  [/jump/, { enf:'Potência de pernas (explosão)', mov:'agachar com salto' }],
  [/bulgaro|afundo|step-up/, { enf:'Quadríceps e glúteos, uma perna de cada vez', mov:'agachar unilateral' }],
  [/agachamento|leg press|hack/, { enf:'Quadríceps e glúteos', mov:'agachar / empurrar com as pernas' }],
  [/hip thrust|elevacao pelvica|ponte/, { enf:'Glúteo máximo no encurtamento', mov:'extensão do quadril' }],
  [/coice|kickback/, { enf:'Glúteo máximo, uma perna de cada vez', mov:'extensão do quadril' }],
  [/encolhimento/, { enf:'Trapézio superior', mov:'elevação das escápulas' }],
  [/prancha lateral/, { enf:'Oblíquos e quadrado lombar', mov:'estabilidade lateral' }],
  [/prancha|hollow|dead bug|pallof/, { enf:'Estabilidade: o core segura o corpo parado', mov:'anti-movimento' }],
  [/russian|bicicleta|mountain/, { enf:'Oblíquos e reto do abdômen (rotação)', mov:'rotação do tronco' }],
  [/crunch|abdominal|elevacao de pernas/, { enf:'Reto do abdômen', mov:'flexão do tronco / do quadril' }],
  [/farmer/, { enf:'Pegada, trapézio e core segurando a carga', mov:'transporte de carga' }]
];
const MT34_SUB_EXIBICAO = {
  'Supino na Máquina (Hammer)': 'Peito (trajeto guiado)',
  'Supino Reto com Halteres': 'Peito (maior amplitude)',
  'Remada com Toalha na Porta': 'Costas (improvisado em casa)',
  'Desenvolvimento na Máquina': 'Ombro (trajeto guiado)',
  'Desenvolvimento com Halteres': 'Ombro (livre, estabiliza)',
  'Pike Push-up': 'Ombro (peso do corpo)',
  'Rosca Direta com Barra': 'Bíceps (barra, carga alta)',
  'Rosca Alternada com Halteres': 'Bíceps (alternada)',
  'Rosca com Mochila/Bolsa': 'Bíceps (improvisado em casa)',
  'Tríceps na Polia com Barra': 'Tríceps (cabeça lateral)',
  'Tríceps Coice com Haltere': 'Tríceps (contração final)',
  'Mergulho no Banco': 'Tríceps (peso do corpo)',
  'Flexão Fechada (diamante)': 'Tríceps (peso do corpo)',
  'Tríceps Testa com Garrafa': 'Tríceps (improvisado em casa)',
  'Ponte de Glúteo': 'Glúteos (peso do corpo)',
  'Panturrilha no Leg Press': 'Panturrilha (gastrocnêmio)',
  'Panturrilha Donkey': 'Panturrilha (alongada)',
  'Panturrilha em pé (peso corporal)': 'Panturrilha (gastrocnêmio)',
  'Encolhimento com Barra': 'Trapézio (barra)',
  'Encolhimento com Halteres': 'Trapézio (halteres)',
  'Encolhimento com Mochila/Bolsa': 'Trapézio (improvisado em casa)'
};
function mt34NormTreino(s){
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function mt34Contexto(nome, sub, grupo){
  const n = mt34NormTreino(nome);
  const regra = MT34_CONTEXTO.find(([re])=> re.test(n));
  const base = regra ? regra[1] : {};
  return {
    enf: base.enf || ('Ênfase: ' + (sub || grupo || 'grupo principal')),
    mov: base.mov || 'movimento controlado do grupo',
    subExibicao: MT34_SUB_EXIBICAO[nome] || base.sub || sub || grupo || ''
  };
}
const MT34_FICHA_ADUTORA = {
  m: 'Adutores da coxa (parte interna)',
  ex: ['Sente-se com as costas apoiadas e ajuste os apoios na parte interna dos joelhos.',
       'Feche as pernas contra a resistência, contraindo a parte interna da coxa.',
       'Segure um segundo fechado e volte devagar, sem deixar os pesos baterem.'],
  d: ['Amplitude confortável: não force a abertura além do alongamento leve.',
      'Tronco firme no encosto; quem trabalha é a coxa, não o quadril balançando.'],
  e: 'Abrir demais forçando a virilha ou usar impulso para fechar.'
};

// ---------- P2/P3: núcleo puro ----------
function mt34EquipCompativel(ex, equip, podeFazerCom, equipList){
  if(equip === 'custom' && typeof podeFazerCom === 'function') return podeFazerCom(ex, equipList || []);
  const filtro = equip === 'academia' ? ['academia', 'halteres', 'casa']
    : equip === 'halteres' || equip === 'basico' ? ['halteres', 'casa'] : ['casa'];
  return (ex.equip || []).some(e=> filtro.includes(e)) && (equip === 'casa' || !ex.improv);
}
const MT34_AVANCADO = /arqueiro|nordic|jump|hollow|pike elevada|\(avançado\)|levantamento terra|spider|pistol|muscle/i;
const MT34_PESO_CORPO = /flexão|pike|peso corporal|mochila|garrafa|toalha|superman|contra parede/i;
// alternativa do mesmo grupo/equipamento, fora da semana e do dia; papel vizinho primeiro
function mt34Alternativa(exAtual, banco, op){
  op = op || {};
  const cat = (banco || []).find(c=> c.name === exAtual.part);
  if(!cat) return null;
  const papelAtual = typeof op.papelDe === 'function' ? op.papelDe(exAtual).id : null;
  const cands = cat.items.filter(it =>
    it.name !== exAtual.name && !it.iso &&
    mt34EquipCompativel(it, op.equip || 'academia', op.podeFazerCom, op.equipList) &&
    !(op.usadosSemana && op.usadosSemana.has(op.slugDe(it.name))) &&
    !(op.noDia && op.noDia.has(op.slugDe(it.name))) &&
    !(op.level === 'iniciante' && MT34_AVANCADO.test(it.name)) &&
    (!op.papeis || op.papeis.includes(typeof op.papelDe === 'function' ? op.papelDe(it).id : '')));
  if(!cands.length) return null;
  const pontos = it => {
    let p = 0;
    const papel = typeof op.papelDe === 'function' ? op.papelDe(it).id : '';
    if(op.papeis && op.papeis.includes(papel)) p += 10;
    else if(papelAtual && papel !== papelAtual) p += 5;      // estímulo vizinho, não o mesmo
    if((op.equip || 'academia') !== 'casa' && exAtual.part !== 'Core' && !MT34_PESO_CORPO.test(it.name)) p += 3;
    if(it.custom) p += 2;
    return p;
  };
  return cands.slice().sort((a, b)=> pontos(b) - pontos(a))[0];
}
function mt34TrocarPreservando(atual, candidato, slugDe){
  return Object.assign({}, atual, {
    id: slugDe(candidato.name), name: candidato.name, sub: candidato.sub,
    part: candidato.part || atual.part, equip: candidato.equip, unit: 'reps'
  });
}
// P2: anti-repetição + rodízio sobre a lista de um dia (não muda nº de exercícios/séries)
function mt34AjustarDia(lista, banco, op){
  op = op || {};
  const slugDe = op.slugDe;
  let out = (lista || []).map(e=> Object.assign({}, e));
  const noDia = ()=> new Set(out.map(e=> e.id));
  // rodízio em semanas alternadas: estímulos que nunca entravam
  if(op.semanaPar === false){
    const core = out.map((e, i)=> e.part === 'Core' ? i : -1).filter(i=> i >= 0);
    if(core.length >= 2 && !out.some(e=> e.part === 'Core' && op.papelDe(e).id === 'rotacao')){
      const alt = mt34Alternativa(out[core[1]], banco, Object.assign({}, op, { noDia: noDia(), papeis: ['rotacao'] }));
      if(alt) out[core[1]] = mt34TrocarPreservando(out[core[1]], alt, slugDe);
    }
    const pernas = out.map((e, i)=> e.part === 'Pernas' ? i : -1).filter(i=> i >= 0);
    if(pernas.length >= 3){
      const alvo = pernas[2];
      const papelAlvo = op.indice % 2 === 0 ? 'posterior' : 'quadriceps';
      if(op.papelDe(out[alvo]).id !== papelAlvo){
        const alt = mt34Alternativa(out[alvo], banco, Object.assign({}, op, { noDia: noDia(), papeis: [papelAlvo] }));
        if(alt) out[alvo] = mt34TrocarPreservando(out[alvo], alt, slugDe);
      }
    }
  }
  // anti-repetição: já usado na semana (ou duplicado no próprio dia) → papel vizinho
  // do mesmo grupo/equipamento. O conjunto do dia é atualizado a cada troca, senão
  // duas trocas podem cair no mesmo exercício (crucifixo 2× no dia — pego no navegador).
  const jaNoDia = new Set();
  out = out.map(e=>{
    const repetido = jaNoDia.has(e.id) || (op.usadosSemana && op.usadosSemana.has(e.id));
    if(!repetido){ jaNoDia.add(e.id); return e; }
    const alt = mt34Alternativa(e, banco, Object.assign({}, op,
      { noDia: new Set([...noDia(), ...jaNoDia]) }));
    const novo = alt ? mt34TrocarPreservando(e, alt, slugDe) : e;
    jaNoDia.add(novo.id);
    return novo;
  });
  return out;
}
// P3: diagnóstico de equilíbrio do plano (volume = principal ×1 + secundário ×0,5)
function mt34Diagnostico(workouts, musculosDe){
  const volume = {}, repetidos = [], vistos = {};
  (workouts || []).forEach(w=> (w.exercises || []).forEach(e=>{
    const sets = +e.sets || 0;
    const m = musculosDe(e) || { prim: [], sec: [] };
    (m.prim || []).forEach(k=>{ volume[k] = (volume[k] || 0) + sets; });
    (m.sec || []).forEach(k=>{ volume[k] = (volume[k] || 0) + sets * 0.5; });
    if(vistos[e.id]) repetidos.push(e.id); else vistos[e.id] = 1;
  }));
  const empurrar = (volume.peito || 0) + (volume.deltoide || 0) + (volume.triceps || 0);
  const puxar = (volume.dorsal || 0) + (volume.costas || 0) + (volume.biceps || 0);
  const quad = volume.quadriceps || 0, post = volume.posteriores || 0;
  const zerados = ['obliquos', 'serratil', 'lombar', 'adutores'].filter(k=> !volume[k]);
  return { volume, empurrar, puxar, razaoEmpurrarPuxar: puxar ? empurrar / puxar : null,
    quadriceps: quad, posteriores: post, razaoQuadPost: post ? quad / post : null,
    zerados, repetidos: [...new Set(repetidos)] };
}
// proposta concreta (uma troca) ou null; nunca aplica sozinha
function mt34PropostaEquilibrio(workouts, banco, op){
  op = op || {};
  const d = mt34Diagnostico(workouts, op.musculosDe);
  const slugDe = op.slugDe;
  const achaExercicio = (filtro, pularPrimeiro)=>{
    const ocorrencias = [];
    (workouts || []).forEach((w, wi)=> (w.exercises || []).forEach((e, ei)=>{
      if(filtro(e)) ocorrencias.push({ e, wi, ei });
    }));
    return ocorrencias[pularPrimeiro && ocorrencias.length > 1 ? 1 : 0] || null;
  };
  const monta = (oc, alt, motivo)=>{
    if(!oc || !alt) return null;
    return { deId: oc.e.id, deNome: oc.e.name, workoutIdx: oc.wi, exIdx: oc.ei,
      paraId: slugDe(alt.name), paraNome: alt.name, paraSub: alt.sub,
      paraPart: alt.part || oc.e.part, paraEquip: alt.equip, motivo,
      diagnostico: { razaoEmpurrarPuxar: d.razaoEmpurrarPuxar, razaoQuadPost: d.razaoQuadPost, zerados: d.zerados } };
  };
  if(d.razaoQuadPost != null && d.razaoQuadPost >= 1.7){
    const oc = achaExercicio(e=> e.part === 'Pernas' && ['quadriceps', 'unilateral'].includes(op.papelDe(e).id), true);
    if(oc){
      const alt = mt34Alternativa(oc.e, banco, Object.assign({}, op, { papeis: ['posterior', 'dobradica'] }));
      const p = monta(oc, alt, `Quadríceps está com ${Math.round(d.quadriceps)} séries semanais contra ${Math.round(d.posteriores)} de posterior de coxa. Trocar um exercício repetido de quadríceps por posterior equilibra a perna sem aumentar o treino.`);
      if(p) return p;
    }
  }
  if(d.razaoEmpurrarPuxar != null && d.razaoEmpurrarPuxar >= 1.4){
    const oc = achaExercicio(e=> e.part === 'Ombro' && ['desenvolvimento', 'lateral'].includes(op.papelDe(e).id), true)
      || achaExercicio(e=> e.part === 'Tríceps', true);
    if(oc){
      // face pull (ombro posterior) ou remada: puxar no lugar de empurrar repetido
      const catOmbro = (banco || []).find(c=> c.name === 'Ombro');
      const facePull = catOmbro && catOmbro.items.find(it=> /face pull/i.test(it.name) &&
        mt34EquipCompativel(it, op.equip || 'academia', op.podeFazerCom, op.equipList));
      const alt = facePull ? Object.assign({ part: 'Ombro' }, facePull)
        : (()=>{ const cat = (banco || []).find(c=> c.name === 'Costas');
            const it = cat && cat.items.find(x=> /remada/i.test(x.name) &&
              mt34EquipCompativel(x, op.equip || 'academia', op.podeFazerCom, op.equipList));
            return it ? Object.assign({ part: 'Costas' }, it) : null; })();
      const p = monta(oc, alt, `Seu plano empurra mais do que puxa (${d.razaoEmpurrarPuxar.toFixed(2).replace('.', ',')}×). Trocar um exercício repetido de empurrar por um de puxar ajuda postura e ombro, sem mudar séries nem tempo.`);
      if(p) return p;
    }
  }
  if(d.zerados.includes('obliquos')){
    const oc = achaExercicio(e=> e.part === 'Core' && op.papelDe(e).id === 'flexao', true);
    if(oc){
      const alt = mt34Alternativa(oc.e, banco, Object.assign({}, op, { papeis: ['rotacao'] }));
      const p = monta(oc, alt, 'Os oblíquos (lateral do abdômen) não entram no seu plano atual. Trocar o segundo exercício de abdômen por um de rotação cobre esse músculo sem aumentar o treino.');
      if(p) return p;
    }
  }
  return null;
}
const MT34E = { contexto: mt34Contexto, fichaAdutora: MT34_FICHA_ADUTORA,
  alternativa: mt34Alternativa, ajustarDia: mt34AjustarDia,
  diagnostico: mt34Diagnostico, propostaEquilibrio: mt34PropostaEquilibrio,
  equipCompativel: mt34EquipCompativel };
if(typeof module !== 'undefined' && module.exports) module.exports = MT34E;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s));

  // P1a: ênfase/movimento completos via mmMusculosDe (ficha do mapa e do exercício)
  if(typeof window.mmMusculosDe === 'function'){
    const _mm = window.mmMusculosDe;
    window.mmMusculosDe = function(ex){
      const r = _mm.apply(this, arguments) || { prim: [], sec: [], est: [] };
      try{
        const c = mt34Contexto(ex && ex.name, ex && ex.sub, ex && ex.part);
        if(!r.enf) r.enf = c.enf;
        if(!r.mov) r.mov = c.mov;
      }catch(e){}
      return r;
    };
  }
  // P1b: ficha própria da Cadeira Adutora (era a única genérica)
  if(typeof window.fichaExercicio === 'function'){
    const _f = window.fichaExercicio;
    window.fichaExercicio = function(ex, grupo){
      if(/cadeira adutora/i.test((ex && ex.name) || '')) return MT34_FICHA_ADUTORA;
      return _f.apply(this, arguments);
    };
  }
  // P1c: papel da abdutora é abdução (glúteo médio), não adução
  if(typeof window.exPapel === 'function'){
    const _p = window.exPapel;
    window.exPapel = function(ex, grupo){
      if(/abdutora|abdução lateral|concha/i.test((ex && ex.name) || '')) return { id: 'abducao', tier: 'acessorio' };
      return _p.apply(this, arguments);
    };
  }
  // P1d: sub de exibição enriquecido na Biblioteca + contexto na ficha
  if(typeof mtGancho === 'function'){
    mtGancho('renderLibrary', { depois(){
      document.querySelectorAll('.lx-item').forEach(item=>{
        const nomeEl = item.querySelector('.lx-name'), subEl = item.querySelector('.lx-sub');
        if(!nomeEl || !subEl) return;
        const c = mt34Contexto(nomeEl.textContent.trim(), subEl.textContent.trim(), '');
        if(c.subExibicao) subEl.textContent = c.subExibicao;
      });
    }});
    mtGancho('openExerciseSheet', { depois(name){
      try{
        const mi = document.getElementById('modal-inner');
        if(!mi || mi.querySelector('.mt34-contexto')) return;
        const achado = typeof exPorNome === 'function' ? exPorNome(name) : null;
        const ex = achado ? achado.ex : { name };
        const c = mt34Contexto(name, ex.sub, achado && achado.grupo);
        const papel = achado && typeof exPapel === 'function' ? exPapel(ex, achado.grupo).id : '';
        const papelLbl = { press:'empurrar principal', inclinado:'empurrar inclinado', crucifixo:'isolador de peito',
          puxada:'puxada principal', remada:'remada principal', terra:'dobradiça pesada', desenvolvimento:'empurrar acima da cabeça',
          lateral:'isolador lateral', posterior:'posterior (isolador)', agachar:'agachar principal', dobradica:'dobradiça de quadril',
          unilateral:'unilateral de perna', quadriceps:'isolador de quadríceps',
          flexao:'flexão de tronco', rotacao:'rotação de tronco', estabilidade:'estabilidade de core' }[papel] || papel;
        const sec = mi.querySelector('.ex-sec');
        if(sec) sec.insertAdjacentHTML('afterend',
          `<div class="ex-sec mt34-contexto"><h4>Contexto no treino</h4>
             <p><b>Movimento:</b> ${esc(c.mov)} · <b>Ênfase:</b> ${esc(c.enf)}${papelLbl ? ` · <b>Papel no dia:</b> ${esc(papelLbl)}` : ''}</p></div>`);
      }catch(e){}
    }});
  }

  // P2: flag em plano novo/regenerado pelo aluno; ajuste só com a flag
  const opcoes = (setup, opts)=> ({
    equip: (setup && setup.equip) || 'academia', equipList: setup && setup.equipList,
    level: (setup && setup.level) || 'iniciante',
    usadosSemana: opts && opts.usadosSemana, indice: (opts && opts.indice) || 0,
    semanaPar: typeof semanaLocalId === 'function' ? semanaLocalId() % 2 === 0 : true,
    slugDe: n => (typeof slug === 'function' ? slug(n) : String(n).toLowerCase()),
    papelDe: e => (typeof exPapel === 'function' ? exPapel(e, e.part) : { id: 'outro' }),
    podeFazerCom: typeof podeFazerCom === 'function' ? podeFazerCom : null
  });
  if(typeof window.generatePlan === 'function'){
    const _g = window.generatePlan;
    window.generatePlan = function(module, setup){
      if(module === 'lift' && setup) setup.rc34Treino = true;
      return _g.apply(this, arguments);
    };
  }
  if(typeof window.buildLiftExercises === 'function'){
    const _b = window.buildLiftExercises;
    window.buildLiftExercises = function(parts, setup, opts){
      const lista = _b.apply(this, arguments);
      if(!setup || !setup.rc34Treino || typeof EX_BANK === 'undefined') return lista;
      try{ return mt34AjustarDia(lista, EX_BANK, opcoes(setup, opts)); }
      catch(e){ console.log('RC34 treinos (ajuste):', e); return lista; }
    };
  }

  // P3: cartão de proposta de equilíbrio no topo do treino (aceitar/recusar)
  function propostaAtual(){
    try{
      const mod = state.modules && state.modules.lift;
      if(!mod || !mod.plan || !Array.isArray(mod.plan.workouts) || typeof EX_BANK === 'undefined') return null;
      const ate = state.rc34EquilibrioAte || 0;
      if(Date.now() < ate) return null;
      return mt34PropostaEquilibrio(mod.plan.workouts, EX_BANK, Object.assign(
        opcoes(mod.setup, {}), { musculosDe: e => mmMusculosDe(e) }));
    }catch(e){ return null; }
  }
  if(typeof mtGancho === 'function') mtGancho('renderSessions', { depois(){
    try{
      const slot = document.getElementById('session-detail-slot');
      if(!slot || document.getElementById('mt34-equilibrio')) return;
      if(state.active !== 'lift') return;   // RC 36.14: a proposta é da musculação; não aparece na aba de corrida
      const p = propostaAtual();
      if(!p) return;
      window.__mt34Proposta = p;
      slot.insertAdjacentHTML('afterbegin',
        `<div class="mt34-proposta" id="mt34-equilibrio">
           <b>Equilíbrio do plano</b>
           <p>${esc(p.motivo)}</p>
           <p>Troca proposta: <b>${esc(p.deNome)}</b> → <b>${esc(p.paraNome)}</b> (mesmas séries e descanso). Nada muda sem você aceitar.</p>
           <div class="mt34-proposta-acoes">
             <button type="button" class="btn btn-primary" onclick="mt34AceitarEquilibrio()">Aceitar troca</button>
             <button type="button" class="btn btn-ghost" onclick="mt34RecusarEquilibrio()">Agora não</button>
           </div>
         </div>`);
    }catch(e){ console.log('RC34 equilíbrio:', e); }
  }});
  window.mt34AceitarEquilibrio = function(){
    const p = window.__mt34Proposta; if(!p) return;
    try{
      const mod = state.modules.lift;
      const w = mod.plan.workouts[p.workoutIdx];
      const atual = w && w.exercises[p.exIdx];
      if(!atual || atual.id !== p.deId){ if(typeof toast === 'function') toast('O plano mudou; proposta refeita na próxima abertura.'); return; }
      w.exercises[p.exIdx] = Object.assign({}, atual, {
        id: p.paraId, name: p.paraNome, sub: p.paraSub, part: p.paraPart, equip: p.paraEquip, unit: 'reps' });
      if(mod.setup) mod.setup.rc34Treino = true;      // aceite liga o anti-repetição/rodízio
      state.rc34EquilibrioAte = Date.now() + 14 * 86400000;
      if(typeof saveData === 'function') saveData();
      if(typeof toast === 'function') toast('✅ Troca aplicada: ' + p.paraNome + ' no lugar de ' + p.deNome + '.');
      if(typeof renderSessions === 'function') renderSessions();
    }catch(e){ console.log('RC34 equilíbrio (aceite):', e); }
  };
  window.mt34RecusarEquilibrio = function(){
    state.rc34EquilibrioAte = Date.now() + 14 * 86400000;
    if(typeof saveData === 'function') saveData();
    const el = document.getElementById('mt34-equilibrio');
    if(el) el.remove();
    if(typeof toast === 'function') toast('Tudo bem — não proponho de novo por 14 dias.');
  };
  Object.assign(window, { mt34DiagnosticoPlano: ()=>{
    const mod = state.modules && state.modules.lift;
    return mod && mod.plan ? mt34Diagnostico(mod.plan.workouts, e => mmMusculosDe(e)) : null;
  }});
})();
