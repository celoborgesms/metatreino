// =====================================================================
// RC 36.14 — PLANEJADOR: a IA (e o próprio app) monta planos completos em todas as modalidades
//  • Musculação e corrida usam os MESMOS geradores do app (generatePlan): a IA diz dias e preferências,
//    o app monta, valida e mostra a prévia. Nada é gravado aqui: quem grava é mt369Aplicar, depois do Confirmar.
//  • Caminhada e ciclismo passam a ter plano próprio, por dia: state.planosCardio
//      { caminhada:{ sessoes:[{dia:1..7,min,km,int}], local, desde, em, origem }, ciclismo:{...} }
//    state.metasCardio continua existindo (total de minutos e vezes), mantido em sincronia com o plano.
//  • Equipamento nunca é presumido: vale o cadastro, o histórico, a memória e o que o aluno ESCREVEU.
//    Sem informação: musculação com peso do corpo, corrida e caminhada ao ar livre, ciclismo fica de fora.
// =====================================================================
const MTPlan = (function(){
  const DIA = 86400000;
  const NOME = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const DIAS = { segunda:1, seg:1, terca:2, ter:2, quarta:3, qua:3, quinta:4, qui:4, sexta:5, sex:5, sabado:6, sab:6, domingo:7, dom:7 };
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const dia = t => (+t >= 1 && +t <= 7) ? Math.round(+t) : DIAS[norm(t).replace(/-feira/, '').split(/[\s,]/)[0]] || 0;
  // lista de dias → números em ordem; null = não veio; false = tem dia que não existe ou repetido
  function dias(l){ if(!Array.isArray(l) || !l.length) return null; const d = l.map(dia); return d.some(x => !x) || new Set(d).size !== d.length ? false : d.sort((a, b) => a - b); }

  // ---------- o que o aluno informou sobre equipamento (frases dele, da mais nova para a mais antiga) ----------
  const BIKE = '(?:bikes?|bicicletas?|ciclismo|spinning|ergom\\w*)';
  const BIKE_NAO = new RegExp('\\b(?:nao|nunca|sem)\\b(?: \\w+){0,4} ' + BIKE + '|\\bnao pedalo\\b|\\bsem ' + BIKE);
  const BIKE_SIM = new RegExp('\\b(?:tenho(?! que| de)|comprei|ganhei|uso|ando de|pratico|faco|peguei|minha|arrumei)\\b(?: \\w+){0,3} ?' + BIKE + '|\\bpedalo\\b|\\bcostumo pedalar\\b');
  function bikeNasFrases(frases){
    for(const f of frases || []){ const t = norm(f); if(BIKE_NAO.test(t)) return 'nao'; if(BIKE_SIM.test(t)) return 'sim'; }
    return '';
  }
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

  // ---------- caminhada e ciclismo: sessões por dia ----------
  const REGRA = { caminhada:{ max:180, kmMax:30, vel:[2, 8.5], padrao:30 }, ciclismo:{ max:300, kmMax:150, vel:[6, 42], padrao:40 } };
  // v = { sessoes:[{dia, minutos, km, intensidade}] } ou { dias, minutos_por_dia } ou { dias, minutos (total da semana) }
  // h = { registros:n nas últimas 8 semanas, minSemana: média de minutos por semana nas últimas 4 }
  function sessoes(mod, v, h, atual){
    const R = REGRA[mod], avisos = [], notas = []; h = h || { registros:0, minSemana:0 };
    let bruto;
    if(Array.isArray(v.sessoes) && v.sessoes.length) bruto = v.sessoes.map(s => ({ dia: dia(s && s.dia), min: s && s.minutos != null ? +s.minutos : null, km: s && s.km != null ? +s.km : null, int: norm(s && s.intensidade) }));
    else {
      const ds = dias(v.dias); if(ds === false) return { erro:'Dias de ' + mod + ' não reconhecidos.' };
      const usa = ds || (atual && atual.sessoes || []).map(s => s.dia); if(!usa.length) return { erro:'Faltaram os dias de ' + mod + '.' };
      const cada = v.minutos_por_dia != null ? +v.minutos_por_dia : v.minutos != null ? Math.round(+v.minutos / usa.length / 5) * 5 : null;
      bruto = usa.map(d => { const a = (atual && atual.sessoes || []).find(s => s.dia === d) || {}; return { dia:d, min: cada != null ? cada : a.min || null, km: null, int: norm(v.intensidade) || a.int || '' }; });
    }
    if(bruto.some(s => !s.dia) || new Set(bruto.map(s => s.dia)).size !== bruto.length) return { erro:'Dias de ' + mod + ' não reconhecidos ou repetidos.' };
    let semMin = false;
    const out = bruto.map(s => {
      let min = s.min != null && isFinite(s.min) ? Math.round(s.min) : null; if(min == null){ min = R.padrao; semMin = true; }
      let km = s.km > 0 ? Math.round(s.km * 10) / 10 : null;
      if(km && (km > R.kmMax || km / (min / 60) < R.vel[0] || km / (min / 60) > R.vel[1])){ km = null; notas.push('A distância sugerida não combinava com o tempo; ficou só o tempo.'); }
      let int = /fort|intens|alta/.test(s.int) ? 'forte' : /moder|medi/.test(s.int) ? 'moderada' : 'leve';
      if(int === 'forte' && h.registros < 6){ int = 'moderada'; notas.push('Sem registros suficientes de ' + mod + ' para sessão forte: ficou moderada.'); }
      return { dia:s.dia, min, km, int };
    }).sort((a, b) => a.dia - b.dia);
    if(out.some(s => s.min < 10 || s.min > R.max)) return { erro:'Duração de ' + mod + ' fora do razoável (10 a ' + R.max + ' minutos por dia).' };
    if(semMin) notas.push('Duração não informada: comecei com ' + R.padrao + ' min por dia.');
    const total = out.reduce((a, s) => a + s.min, 0), nm = mod[0].toUpperCase() + mod.slice(1);
    if(h.minSemana >= 20 && total > Math.max(h.minSemana * 1.5, h.minSemana + 60)) avisos.push(nm + ': ' + total + ' min na semana, contra ' + Math.round(h.minSemana) + ' min de média recente. Se pesar, comece com cerca de ' + Math.round(Math.max(h.minSemana * 1.2, h.minSemana + 20) / 10) * 10 + ' min.');
    else if(h.minSemana < 20 && total > 240) avisos.push(nm + ': ' + total + ' min na semana é bastante para quem quase não tem registros. Uma alternativa é começar com 120 a 150 min.');
    return { sessoes: out, total, avisos, notas: [...new Set(notas)] };
  }

  // ---------- quantidade de dias: o que o app aceita e o que explica ----------
  // o = { n, atual, nivel, freq (dias reais por semana, 4 semanas), temHist, nota (recuperação 0-100 ou null) }
  function conferirDiasForca(o){
    if(o.n < 2) return { erro:'O gerador de musculação monta de 2 a 6 dias por semana. Com 1 dia, a alternativa é um plano de 2 dias de corpo inteiro.' };
    if(o.n > 6) return { erro:'Musculação nos 7 dias não deixa nenhum dia para recuperar. A alternativa é até 6 dias, com 1 dia livre ou de caminhada leve.' };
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
  const ACAO = /\b(mont\w+|organiz\w+|cri(?:a|e|ar)|refa(?:z|ca|zer)|aument\w+|acrescent\w+|adicion\w+|diminu\w+|reduz\w+|mud(?:a|e|ar)|alter(?:a|e|ar)|troc(?:a|ar|que)|ajust\w+|distribu\w+|encaix\w+|planej\w+|inclu\w+|pass(?:a|ar) para|quero treinar)\b/;
  const ALVO = /\b(plano|planos|dias?|semana|rotina|treinos?|ficha|musculacao|corrida|correr|caminhada|caminhar|ciclismo|bike|bicicleta|cardio)\b/;
  const LIBEROU = /\b(pode (?:fazer|montar|mudar|alterar|aplicar|ser|criar|organizar)|manda ver|faz(?: isso| entao)|faca(?: isso| entao)?|monta entao|tem permissao|esta autorizad\w+|todos os dias|qualquer dia|disponivel)\b/;
  const PERGUNTA = /^(como|qual|quais|quanto|quantos|por que|porque|o que|quando|sera que|vale a pena|devo)\b/;
  function pedePlano(texto, anteriores){
    const t = norm(texto);
    if(ACAO.test(t) && ALVO.test(t) && !(PERGUNTA.test(t) && !/\b(monte|monta|organize|crie|refaca)\b/.test(t))) return true;
    if(LIBEROU.test(t)) return (anteriores || []).slice(-3).some(x => ACAO.test(norm(x)) && ALVO.test(norm(x))) || ALVO.test(t);
    return false;
  }
  const liberou = t => LIBEROU.test(norm(t));

  // ---------- proposta montada pelo próprio app (sem IA), quando a IA não devolve um plano ----------
  // e = { texto (pedidos do aluno juntos), lift:{n, dias}|null, run:{n}|null, walk:{sessoes}|null, nivel, bike:'sim'|'nao'|'' }
  const NUM = { um:1, uma:1, dois:2, duas:2, tres:3, quatro:4, cinco:5, seis:6, sete:7 };
  function local(e){
    const t = norm(e.texto), p = { tipo:'plano_semanal' };
    const quer = re => { const m = re.exec(t); return m && !new RegExp('\\b(?:nao|sem|nem)\\b(?: \\w+){0,2} ' + m[0]).test(t); };
    const tudo = /todas as modalidades|tudo/.test(t), lista = [];
    const mus = quer(/musculacao|ficha/) || tudo, cor = quer(/corrida|correr/) || tudo, cam = quer(/caminhada|caminhar/) || tudo;
    const q = re => { const m = re.exec(t); return m ? NUM[m[1]] || +m[1] : 0; };
    if(mus){
      const nv = e.nivel === 'iniciante' ? 4 : 5, at = e.lift ? e.lift.n : 0;
      let n = q(/(?:para|pra|quero|treinar|fazer|em) (\d|dois|duas|tres|quatro|cinco|seis) (?:dias|treinos|x|vezes)/) || q(/musculacao (?:em |de )?(\d|dois|tres|quatro|cinco|seis) (?:dias|x|vezes)/);
      if(!n) n = !at ? 3 : /aument|acrescent|adicion|mais dias|mais treinos/.test(t) ? Math.min(Math.max(at, nv), at + 1) : /diminu|reduz|menos dias/.test(t) ? Math.max(2, at - 1) : at;
      n = Math.max(2, Math.min(6, n));
      p.musculacao = { dias: (n === at && e.lift.dias.length === n ? e.lift.dias : ({ 2:[1,4], 3:[1,3,5], 4:[1,2,4,5], 5:[1,2,3,5,6], 6:[1,2,3,4,5,6] })[n]).map(d => NOME[d].toLowerCase()) }; lista.push('musculação ' + n + 'x');
    }
    const occ = p.musculacao ? p.musculacao.dias.map(dia) : e.lift ? e.lift.dias : [];
    let ocCor = [];
    if(cor){ const n = e.run ? e.run.n : (occ.length >= 5 ? 2 : 3); ocCor = espalhar(Math.min(n, Math.max(2, 6 - Math.min(4, occ.length))), occ); p.corrida = { dias: ocCor.map(d => NOME[d].toLowerCase()) }; lista.push('corrida ' + ocCor.length + 'x'); }
    if(cam){ const ds = espalhar(cor ? 2 : 3, occ.concat(ocCor)); p.caminhada = { sessoes: ds.map(d => ({ dia: NOME[d].toLowerCase(), minutos:30, intensidade:'leve' })) }; lista.push('caminhada ' + ds.length + 'x'); }
    if(!lista.length) return null;
    p.motivo = 'proposta montada pelo próprio MetaTreino com os seus dados (' + lista.join(', ') + ')';
    return p;
  }
  return { DIA, NOME, norm, dia, dias, bikeNasFrases, equipNasFrases, sessoes, conferirDiasForca, espalhar, pedePlano, liberou, local };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MTPlan;

if(typeof window !== 'undefined') (function(){
  window.MTPlan = MTPlan;
  const $id = id => document.getElementById(id);
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const DIA = MTPlan.DIA, NOME = MTPlan.NOME;
  const ATIV = { caminhada:['caminhada'], ciclismo:['bike', 'ciclismo'] };
  const histRun = () => ((state.modules && state.modules.run && state.modules.run.history) || []).filter(h => h && +h.at > 0);

  // ---------- fatos do aluno ----------
  function frases(){
    let f = []; try{ f = (window.mt367FalasAluno ? window.mt367FalasAluno() : []); }catch(e){}
    return f.concat((Array.isArray(state.iaMemoria) ? state.iaMemoria.slice().reverse() : []).map(m => String(m.texto || '')));
  }
  MTPlan.temBike = function(){
    const E = state.equipCardio || {};
    if(E.bike === true) return 'sim'; if(E.bike === false) return 'nao';
    if((state.planosCardio || {}).ciclismo) return 'sim';
    const f = MTPlan.bikeNasFrases(frases()); if(f) return f;
    return histRun().some(h => ATIV.ciclismo.includes(h.activity)) ? 'sim' : '';
  };
  MTPlan.marcaBike = function(tem){ state.equipCardio = Object.assign({}, state.equipCardio || {}, { bike: !!tem }); try{ saveData(); }catch(e){} };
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
  MTPlan.histCardio = function(mod){
    const H = histRun().filter(h => ATIV[mod].includes(h.activity)), ag = Date.now();
    return { registros: H.filter(h => h.at >= ag - 56 * DIA).length, minSemana: H.filter(h => h.at >= ag - 28 * DIA).reduce((s, h) => s + (+h.duration || 0), 0) / 4 };
  };
  MTPlan.freqForca = function(){
    const H = ((state.modules.lift || {}).history || []).filter(h => h && +h.at >= Date.now() - 28 * DIA && h.id !== 'ma');
    return { freq: new Set(H.map(h => new Date(h.at).toDateString())).size / 4, temHist: H.length > 0 };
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
    if(obj) s.goal = obj; else if(!s.goal) s.goal = corr.length >= 4 ? 'condicionamento' : 'comecar';
    if(!s.aval && !cur){
      const max = corr.reduce((m, h) => Math.max(m, +h.duration || 0), 0);
      const dito = +p.corre_sem_parar_min; let cont = 0;
      if(dito > 0 && frases().some(f => new RegExp('\\b' + Math.round(dito) + '\\b').test(f))) cont = dito;   // só vale se o aluno escreveu esse número
      cont = Math.max(cont, corr.length >= 2 ? max : 0);
      const faixa = cont >= 90 ? '90' : cont >= 60 ? '60' : cont >= 30 ? '30' : cont >= 20 ? '20' : cont >= 10 ? '10' : cont >= 5 ? '5' : '0';
      const caminha = histRun().some(h => h.activity === 'caminhada');
      s.aval = { exp: corr.length >= 8 ? 'regular' : corr.length ? 'pouco' : q.level === 'sedentario' && !caminha ? 'nunca' : 'caminho', continuo: faixa, kmSemana:0, tempo:45, tempoLongo:0, parado:0, lim:[], em: Date.now() };
      notas.push(corr.length ? 'Ponto de partida da corrida: os seus registros das últimas 8 semanas.' : cont ? 'Ponto de partida da corrida: o que você contou (corre ' + Math.round(cont) + ' min sem parar).' : 'Sem corridas registradas: o plano começa do zero, alternando caminhada e corrida. Se você já corre, diga quanto tempo aguenta sem parar e eu refaço.');
      const txt = MTPlan.norm(frases().join(' | ') + ' ' + (((state.modules.lift || {}).setup || {}).lim || []).join(' '));
      ['joelho', 'tornozelo', 'canela', 'quadril', 'lombar'].forEach(l => { if((Array.isArray(((state.modules.lift || {}).setup || {}).lim) && state.modules.lift.setup.lim.includes(l)) || (Array.isArray(state.iaMemoria) && state.iaMemoria.some(m => m.categoria === 'restricao' && MTPlan.norm(m.texto).includes(l)))) s.aval.lim.push(l); });
      if(s.aval.lim.length) notas.push('Limitação considerada: ' + s.aval.lim.join(', ') + ' (sem subidas nem tiros fortes).');
    }
    if(+p.tempo >= 15 && s.aval){ const op = [20, 30, 45, 60, 90, 120]; s.aval = Object.assign({}, s.aval, { tempo: op.filter(x => x <= +p.tempo).pop() || 20 }); }
    if(!s.terrain) s.terrain = 'asfalto';
    const te = MTPlan.norm(p.local); if(te === 'esteira' && MTPlan.norm(frases().join(' ')).includes('esteira')) s.terrain = 'esteira'; else if(['trilha', 'pista', 'asfalto'].includes(te)) s.terrain = te;
    s.days = dias.length; s.selectedDays = dias.slice(); if(!s.level) s.level = 'iniciante';
    return { setup:s, notas };
  };
  // liftNovo: módulo de musculação da prévia (o gerador afasta corrida forte dos dias de pernas)
  MTPlan.gerarCorrida = function(setup, liftNovo){
    const L = state.modules.lift, el = $id('run-start-date'), v = el ? el.value : '', a = window.__runAval;
    try{ if(el) el.value = ''; window.__runAval = null; if(liftNovo) state.modules.lift = liftNovo; return generatePlan('run', setup); }
    finally{ if(liftNovo){ if(L) state.modules.lift = L; else delete state.modules.lift; } if(el) el.value = v; window.__runAval = a; }
  };

  MTPlan.propostaLocal = function(falas){
    const L = state.modules.lift, R = state.modules.run, W = m => (m && m.plan && m.plan.workouts) || [];
    return MTPlan.local({ texto: (falas || []).join(' . '), lift: W(L).length ? { n: W(L).length, dias: W(L).map(w => w.dayIdx).sort((a, b) => a - b) } : null, run: W(R).length ? { n: W(R).length } : null,
      nivel: ((L || {}).setup || {}).level || (typeof MT32T !== 'undefined' && (MT32T.explicacaoNivel(((state.user || {}).profile || {}).level) || {}).setup) || 'iniciante' });
  };

  // ---------- caminhada e ciclismo: gravar ----------
  MTPlan.gravaCardio = function(mod, plano){
    const P = Object.assign({}, state.planosCardio || {}), M = Object.assign({}, state.metasCardio || {});
    if(!plano || !plano.sessoes || !plano.sessoes.length){ delete P[mod]; if(M[mod] && M[mod].plano) delete M[mod]; }
    else {
      P[mod] = { sessoes: clone(plano.sessoes), local: plano.local || (P[mod] || {}).local || '', desde: plano.desde || mtDia0(), em: Date.now(), origem: plano.origem || 'aluno' };
      M[mod] = { min: plano.sessoes.reduce((s, x) => s + x.min, 0), vezes: plano.sessoes.length, dias: plano.sessoes.map(x => x.dia), plano:true, em: Date.now(), origem: P[mod].origem };
    }
    if(Object.keys(P).length) state.planosCardio = P; else delete state.planosCardio;
    if(Object.keys(M).length) state.metasCardio = M; else delete state.metasCardio;
  };
  MTPlan.cardio = mod => (state.planosCardio || {})[mod] || null;

  // ---------- telas: plano de caminhada / ciclismo ----------
  const INT = { leve:'leve', moderada:'moderada', forte:'forte' };
  const TIT = { caminhada:'Caminhada', ciclismo:'Ciclismo' }, ICO = { caminhada:'walk', ciclismo:'bike' };
  const ico = m => typeof _icoHtml === 'function' ? _icoHtml(ICO[m]) : '';
  const km = v => v ? String(v).replace('.', ',') + ' km' : '';
  const txtS = s => [s.min + ' min', km(s.km), INT[s.int]].filter(Boolean).join(' · ');
  MTPlan.txtSessao = txtS;
  let ed = null;
  function abre(html, tela){ const mi = $id('modal-inner'), mb = $id('modal-back'); if(!mi || !mb) return; mi.innerHTML = html; mi.dataset.tela = tela; mb.classList.add('on'); }
  window.mt3614CardioAbrir = function(mod){
    const P = MTPlan.cardio(mod); if(!P) return window.mt3614CardioEditar(mod);
    const hoje = new Date().getDay() || 7, tot = P.sessoes.reduce((s, x) => s + x.min, 0);
    abre(`<div class="mt3614"><h3>Plano de ${mod}</h3><p class="mt3614-sub">${P.sessoes.length} ${P.sessoes.length === 1 ? 'dia' : 'dias'} · ${tot} min por semana${P.local ? ' · ' + esc(P.local) : ''}</p>
      ${P.sessoes.map(s => `<div class="mt3614-l${s.dia === hoje ? ' hoje' : ''}"><b>${NOME[s.dia]}${s.dia === hoje ? ' · hoje' : ''}</b><span>${esc(txtS(s))}</span></div>`).join('')}
      <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="mt3614Registrar('${mod}')">Registrar ${mod}</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="mt3614CardioEditar('${mod}')">Ajustar dias e tempo</button>
      <button type="button" class="mt367-link" style="margin-top:8px" onclick="mt3614CardioRemover('${mod}')">Remover este plano</button></div>`, 'mt3614-cardio');
  };
  window.mt3614Registrar = function(mod){
    try{ closeModal(); openActivityLog(); setTimeout(() => { const o = document.querySelector('#rl-type .opt[data-val="' + (mod === 'ciclismo' ? 'bike' : 'caminhada') + '"]'); if(o) o.click(); }, 60); }catch(e){}
  };
  window.mt3614CardioRemover = async function(mod){ if(!await mtPerguntar({ titulo:'Remover o plano de ' + mod + '?', texto:'As atividades registradas continuam salvas.', sim:'Remover', perigo:true })) return; MTPlan.gravaCardio(mod, null); fim('Plano de ' + mod + ' removido.'); };
  window.mt3614CardioEditar = function(mod){
    const P = MTPlan.cardio(mod); ed = { mod, s:{}, local: P ? P.local : mod === 'caminhada' ? 'Ao ar livre' : '' };
    (P ? P.sessoes : []).forEach(x => { ed.s[x.dia] = clone(x); }); desenhaEd();
  };
  function desenhaEd(){
    const m = ed.mod, ds = Object.keys(ed.s).map(Number).sort((a, b) => a - b), tot = ds.reduce((s, d) => s + ed.s[d].min, 0);
    const locais = m === 'caminhada' ? ['Ao ar livre', 'Parque', 'Esteira'] : ['Rua', 'Trilha', 'Bicicleta ergométrica'];
    abre(`<div class="mt3614"><h3>${MTPlan.cardio(m) ? 'Ajustar' : 'Montar'} plano de ${m}</h3><p class="mt3614-sub">${m === 'caminhada' ? 'Não precisa de equipamento.' : 'Para bicicleta na rua ou ergométrica.'} Toque nos dias.</p>
      <div class="mt3614-dias">${[1, 2, 3, 4, 5, 6, 7].map(d => `<button type="button" class="${ed.s[d] ? 'on' : ''}" aria-pressed="${!!ed.s[d]}" aria-label="${NOME[d]}" onclick="mt3614Ed('dia',${d})">${NOME[d].slice(0, 3)}</button>`).join('')}</div>
      ${ds.map(d => `<div class="mt3614-ed"><b>${NOME[d]}</b><div><button type="button" aria-label="Menos tempo na ${NOME[d]}" onclick="mt3614Ed('min',${d},-5)">−</button><output>${ed.s[d].min} min</output><button type="button" aria-label="Mais tempo na ${NOME[d]}" onclick="mt3614Ed('min',${d},5)">+</button></div>
        <select aria-label="Intensidade na ${NOME[d]}" onchange="mt3614Ed('int',${d},this.value)">${Object.keys(INT).map(i => `<option value="${i}" ${ed.s[d].int === i ? 'selected' : ''}>${INT[i]}</option>`).join('')}</select></div>`).join('')}
      <label class="mt3614-local"><span>Onde</span><select onchange="mt3614Ed('local',0,this.value)">${['', ...locais].map(l => `<option ${ed.local === l ? 'selected' : ''} value="${l}">${l || 'Não definido'}</option>`).join('')}</select></label>
      <p class="mt3614-sub">${ds.length ? ds.length + (ds.length === 1 ? ' dia' : ' dias') + ' · ' + tot + ' min por semana' : 'Nenhum dia escolhido.'}</p>
      <button type="button" class="btn btn-primary btn-block" ${ds.length ? '' : 'disabled'} onclick="mt3614Ed('salvar')">Salvar plano</button>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Cancelar</button></div>`, 'mt3614-cardio-ed');
  }
  window.mt3614Ed = function(a, d, v){
    if(!ed) return; const mi = $id('modal-inner'), sc = mi ? mi.scrollTop : 0, R = ed.mod === 'caminhada' ? 180 : 300;
    if(a === 'dia'){ if(ed.s[d]) delete ed.s[d]; else { const u = Object.values(ed.s)[0]; ed.s[d] = { dia:d, min: u ? u.min : 30, km:null, int: u ? u.int : 'leve' }; } }
    else if(a === 'min'){ ed.s[d].min = Math.max(10, Math.min(R, ed.s[d].min + v)); ed.s[d].km = null; }
    else if(a === 'int'){ ed.s[d].int = v; return; }
    else if(a === 'local'){ ed.local = v; return; }
    else if(a === 'salvar'){
      const S = Object.values(ed.s).sort((x, y) => x.dia - y.dia); if(!S.length) return;
      if(ed.mod === 'ciclismo') state.equipCardio = Object.assign({}, state.equipCardio || {}, { bike:true });
      MTPlan.gravaCardio(ed.mod, { sessoes:S, local:ed.local, origem:'aluno' }); return fim('Plano de ' + ed.mod + ' salvo. Ele aparece na Semana do Início.');
    }
    desenhaEd(); if(mi) mi.scrollTop = sc;
  };
  function fim(msg){ ed = null; try{ saveData(); }catch(e){} try{ closeModal(); toast(msg, 3000); }catch(e){} MTPlan.redesenhar(); }
  MTPlan.redesenhar = function(){
    try{ if(typeof mtSemanaCartao === 'function') window.mtSemanaCartao(); }catch(e){}
    try{ const a = document.querySelector('.screen.active'); if(a && a.id === 'scr-home' && typeof goTab === 'function') goTab('home'); else cartoes(); }catch(e){}
  };
  // cartão no módulo de corrida (com ou sem plano de corrida)
  function cartaoHtml(){
    const um = m => { const P = MTPlan.cardio(m); if(!P) return ''; return `<button type="button" class="mt3614-card" onclick="mt3614CardioAbrir('${m}')"><i class="si-m previsto ${ICO[m]}">${ico(m)}</i><span><b>${TIT[m]}</b><small>${P.sessoes.map(s => NOME[s.dia].slice(0, 3) + ' ' + s.min + ' min').join(' · ')}</small></span><em aria-hidden="true">›</em></button>`; };
    const vazio = m => `<button type="button" class="mt3614-card" onclick="mt3614CardioEditar('${m}')"><i class="si-m livre2 ${ICO[m]}">${ico(m)}</i><span><b>Montar plano de ${m}</b><small>${m === 'caminhada' ? 'Dias e tempo definidos, sem equipamento' : 'Dias e tempo definidos'}</small></span><em aria-hidden="true">›</em></button>`;
    return `<div id="mt3614-cartoes" class="mt3614-cartoes">${um('caminhada') || vazio('caminhada')}${um('ciclismo') || (MTPlan.temBike() === 'sim' ? vazio('ciclismo') : '')}</div>`;
  }
  function cartoes(){
    try{
      const velho = $id('mt3614-cartoes'); if(velho) velho.remove();
      if(state.active !== 'run') return;
      const a = document.querySelector('.screen.active'); if(!a) return;
      if(a.id === 'scr-runlog'){ const c = a.querySelector('.card'); if(c) c.insertAdjacentHTML('beforebegin', cartaoHtml()); }
      else if(a.id === 'scr-sessions'){ const s = $id('session-detail-slot'), w = a.querySelector('.wrap'); if(s) s.insertAdjacentHTML('beforebegin', cartaoHtml()); else if(w) w.insertAdjacentHTML('beforeend', cartaoHtml()); }
    }catch(e){ console.log('planos de cardio:', e); }
  }
  if(typeof mtGancho === 'function') ['renderRunLogScreen', 'renderSessions', 'goTab', 'showScreen'].forEach(n => { try{ mtGancho(n, { depois(){ setTimeout(cartoes, 0); } }); }catch(e){} });

  if(!$id('mt3614-css')){
    const s = document.createElement('style'); s.id = 'mt3614-css';
    s.textContent = `:root{--walk:#d98e2b;--bike:#a78bfa}
.mt3614 h3{margin:0 0 4px}.mt3614-sub{font-size:13px;color:var(--text-dim);margin:0 0 12px}
.mt3614-l{display:flex;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid var(--border);font-size:14px}.mt3614-l span{color:var(--text-dim);text-align:right}.mt3614-l.hoje b{color:var(--primary)}
.mt3614-dias{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-bottom:12px}.mt3614-dias button{min-height:44px;border:1px solid var(--border);border-radius:12px;background:transparent;color:var(--text-dim);font:inherit;font-size:12px;padding:0}.mt3614-dias button.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary,#fff);font-weight:700}
.mt3614-ed{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);font-size:14px}.mt3614-ed b{flex:1 0 100%}.mt3614-ed select{margin-left:auto}.mt3614-ed div{display:flex;align-items:center;gap:6px}.mt3614-ed button{width:40px;height:40px;border-radius:50%;border:1px solid var(--border);background:transparent;color:var(--text-strong);font-size:18px}.mt3614-ed output{min-width:56px;text-align:center;font-variant-numeric:tabular-nums}
.mt3614 select{width:auto;max-width:55%;height:40px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text-strong);padding:0 6px;font:inherit;font-size:13px}
.mt3614-local{display:flex;justify-content:space-between;align-items:center;margin:12px 0;font-size:14px}
.mt3614-cartoes{display:flex;flex-direction:column;gap:8px;margin:16px 0}
.mt3614-card{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--border);border-radius:16px;background:var(--surface);color:var(--text);font:inherit;padding:12px 14px;cursor:pointer}.mt3614-card span{flex:1;min-width:0}.mt3614-card b{display:block;font-size:16px;color:var(--text-strong)}.mt3614-card small{display:block;font-size:12px;color:var(--text-dim);line-height:1.4}.mt3614-card em{font-style:normal;color:var(--text-mute)}
.mt3614-card .si-m{flex:0 0 32px;width:32px;height:32px}.mt3614-card .si-m svg,.mt3614-card .si-m .ico{width:18px;height:18px}
.si-m.livre2{border-style:dashed}
.mt367-prop-tot{display:block;font-size:13px!important;color:var(--text-strong)!important;font-weight:600;margin:8px 0 2px}
.mt367-prop-av{margin-top:8px;padding:8px 10px;border-radius:12px;background:color-mix(in srgb,#e5b85c 13%,transparent);border:1px solid color-mix(in srgb,#e5b85c 38%,transparent);font-size:12px;line-height:1.45;color:var(--text)}.mt367-prop-av p{margin:0 0 4px!important}.mt367-prop-av p:last-child{margin:0!important}
.mt367-prop details{margin-top:8px;border-top:1px solid var(--border);padding-top:4px}.mt367-prop summary{min-height:40px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:600;cursor:pointer;list-style:none}.mt367-prop summary::-webkit-details-marker{display:none}.mt367-prop summary::after{content:'Ver';color:var(--primary);font-weight:600}.mt367-prop details[open] summary::after{content:'Fechar'}
.mt367-prop ul.mt3614-sem{margin:8px 0 0;padding:0;list-style:none}.mt3614-sem li{display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px;line-height:1.4}.mt3614-sem li>b{flex:0 0 34px;font-size:13px}.mt3614-sem li>span{flex:1}.mt3614-sem li.muda>b{color:var(--primary)}.mt3614-sem del{display:block;color:var(--text-mute);font-size:12px}`;
    document.head.appendChild(s);
  }
})();
