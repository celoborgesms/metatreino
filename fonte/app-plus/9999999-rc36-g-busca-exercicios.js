// =====================================================================
// RC 36.2 (Etapa 4, parte G) — BUSCA DE EXERCÍCIOS tolerante (núcleo puro).
// Antes: trecho exato em nome/descrição/grupo, exigindo todos os termos.
// "supinos", "puxada alta", "lat pulldown", "rdl", "bumbum", "elevacao pelvca"
// não encontravam nada. Agora a busca entende:
//  • nomes populares e em inglês (APELIDOS), siglas (RDL, OHP);
//  • sinônimos de músculos (bumbum → glúteos, posterior → posteriores de coxa,
//    abs → core) e de equipamento (halter, polia, máquina, em casa);
//  • plural, acento, hífen e um erro de digitação por palavra (dois nas longas).
// Usada pela Biblioteca, pela calistenia da Biblioteca e pela Minha ficha.
// Vídeos não entram aqui: a busca nunca associa vídeo a exercício.
// Teste: testes/rc36-busca.test.js.
// =====================================================================
const MT36B = (function(){
  function norm(s){
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[°º]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // singular simples: "halteres" → "halter", "costas" → "costa", "pernas" → "perna"
  function sing(w){
    if(w.length <= 3) return w;
    if(/oes$/.test(w)) return w.slice(0, -3) + 'ao';
    if(/eres$/.test(w)) return w.slice(0, -2);
    if(/(ais|eis)$/.test(w)) return w.slice(0, -2) + 'l';
    if(/s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }
  const PARADAS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'no', 'na', 'nos', 'nas', 'e', 'o', 'a', 'em', 'para', 'the', 'with', 'of']);
  function tokens(s){ return norm(s).split(' ').filter(w => w && !PARADAS.has(w)).map(sing); }

  // apelidos por exercício (chave = nome normalizado)
  const APELIDOS = {
    'supino reto com barra':'bench press barbell bench supino plano supino barra supino reto',
    'supino inclinado com barra':'incline bench press supino inclinado',
    'supino na maquina hammer':'chest press supino maquina supino articulado',
    'crucifixo no voador peck deck':'voador pec deck fly machine crucifixo maquina',
    'crossover no cabo alto':'crossover cross over cable fly polia alta cruzamento',
    'crossover no cabo baixo':'crossover baixo low cable fly polia baixa',
    'supino na maquina inclinado':'incline chest press supino inclinado maquina',
    'supino reto com halteres':'dumbbell bench press supino halter',
    'supino inclinado com halteres':'incline dumbbell press supino inclinado halter',
    'crucifixo com halteres':'dumbbell fly crucifixo reto fly',
    'pullover com halter':'pullover dumbbell pullover',
    'flexao de braco':'push up pushup apoio flexao',
    'flexao inclinada pes elevados':'decline push up flexao declinada',
    'flexao com maos elevadas':'incline push up flexao inclinada',
    'flexao diamante':'diamond push up',
    'flexao arqueiro':'archer push up',
    'puxada frontal no pulley':'lat pulldown puxada alta pulley frente puxada pela frente puxador',
    'puxada com triangulo':'close grip pulldown puxada fechada triangulo',
    'remada baixa no cabo':'seated cable row remada sentada remada baixa',
    'remada cavalinho t bar':'t bar row cavalinho',
    'remada na maquina hammer':'machine row remada articulada',
    'remada articulada sentada':'seated machine row',
    'puxada aberta pulldown':'wide grip pulldown puxada aberta puxada alta aberta',
    'barra fixa pegada neutra':'neutral grip pull up barra neutra',
    'pullover na polia':'straight arm pulldown pullover polia puxada braco estendido',
    'levantamento terra':'deadlift terra levantamento terra convencional',
    'remada curvada com barra':'barbell row bent over row remada curvada',
    'remada unilateral com haltere':'serrote one arm dumbbell row remada unilateral remada halter',
    'barra fixa':'pull up pullup barra',
    'remada invertida mesa barra baixa':'inverted row australian pull up remada australiana',
    'remada com toalha na porta':'door row remada porta',
    'superman':'superman back extension',
    'desenvolvimento com barra':'overhead press military press desenvolvimento militar ohp',
    'desenvolvimento na maquina':'shoulder press machine desenvolvimento maquina',
    'elevacao lateral na polia':'cable lateral raise elevacao lateral cabo',
    'elevacao lateral na maquina':'machine lateral raise',
    'elevacao y halteres leves':'y raise',
    'face pull no cabo':'face pull',
    'desenvolvimento com halteres':'dumbbell shoulder press desenvolvimento halter',
    'desenvolvimento arnold':'arnold press',
    'elevacao lateral com halteres':'lateral raise elevacao lateral',
    'elevacao posterior curvado':'reverse fly rear delt fly crucifixo inverso posterior de ombro',
    'pike push up':'pike flexao pike',
    'elevacao frontal com garrafas':'front raise elevacao frontal',
    'rosca direta com barra':'barbell curl rosca direta',
    'rosca scott no banco':'preacher curl scott',
    'rosca no cabo':'cable curl rosca polia',
    'rosca scott na maquina':'machine preacher curl',
    'rosca spider banco inclinado':'spider curl',
    'rosca alternada com halteres':'alternating dumbbell curl rosca alternada',
    'rosca martelo com halteres':'hammer curl martelo',
    'rosca concentrada':'concentration curl',
    'chin up barra pegada supinada':'chin up chinup barra supinada',
    'triceps na polia com barra':'triceps pushdown triceps pulley triceps puxador pushdown',
    'triceps corda no cabo':'rope pushdown triceps corda',
    'triceps testa barra ez':'skull crusher triceps testa',
    'triceps na maquina mergulho':'machine dip',
    'supino pegada fechada':'close grip bench press',
    'extensao de triceps acima da cabeca polia':'overhead cable extension triceps frances polia',
    'triceps frances com halteres':'overhead dumbbell extension triceps frances',
    'triceps coice com haltere':'kickback triceps coice',
    'mergulho no banco':'bench dip',
    'mergulho nas paralelas':'dips dip paralelas',
    'flexao fechada diamante':'close push up',
    'agachamento livre com barra':'squat back squat agachamento livre',
    'agachamento no smith':'smith squat',
    'leg press 45':'leg press leg 45 legpress',
    'hack machine':'hack squat hack',
    'cadeira extensora':'leg extension extensora',
    'mesa flexora':'lying leg curl flexora deitada',
    'cadeira adutora':'adductor machine adutora',
    'cadeira abdutora':'abductor machine abdutora',
    'cadeira flexora sentada':'seated leg curl flexora sentada',
    'agachamento bulgaro no smith':'smith bulgarian split squat',
    'nordic curl':'nordic flexora nordica',
    'leg press horizontal':'horizontal leg press',
    'agachamento bulgaro':'bulgarian split squat bulgaro split squat',
    'afundo com halteres':'lunge dumbbell lunge avanco',
    'stiff com halteres':'romanian deadlift rdl stiff terra romeno',
    'agachamento goblet':'goblet squat',
    'agachamento livre peso corporal':'air squat bodyweight squat',
    'afundo alternado':'alternating lunge passada',
    'agachamento sumo':'sumo squat',
    'step up no banco':'step up subida no banco',
    'stiff unilateral peso corporal':'single leg rdl single leg deadlift',
    'cadeira contra parede isometrico':'wall sit cadeirinha',
    'agachamento jump':'jump squat agachamento com salto',
    'elevacao pelvica hip thrust':'hip thrust elevacao pelvica',
    'coice na polia gluteo no cabo':'cable kickback coice polia gluteo polia',
    'gluteo na maquina kickback':'glute kickback machine gluteo maquina',
    'cadeira abdutora foco gluteo':'abducao maquina',
    'ponte de gluteo':'glute bridge ponte',
    'ponte com uma perna':'single leg glute bridge',
    'coice de cachorro 4 apoios':'donkey kick quatro apoios coice 4 apoios',
    'concha clam shell':'clamshell',
    'abducao lateral de perna':'side leg raise abducao deitado',
    'panturrilha em pe na maquina':'standing calf raise gemeos panturrilha em pe',
    'panturrilha sentada':'seated calf raise',
    'panturrilha no leg press':'leg press calf raise',
    'panturrilha donkey':'donkey calf raise',
    'encolhimento com barra':'shrug encolhimento',
    'encolhimento com halteres':'dumbbell shrug',
    'prancha plank':'plank prancha',
    'prancha lateral':'side plank',
    'abdominal crunch':'crunch abdominal supra',
    'abdominal bicicleta':'bicycle crunch',
    'elevacao de pernas':'leg raise abdominal infra',
    'russian twist':'russian twist giro russo',
    'dead bug':'dead bug inseto morto',
    'pallof press anti rotacao':'pallof',
    'hollow hold':'hollow body canoa',
    'farmer walk caminhada carregada':'farmer walk caminhada do fazendeiro',
    'mountain climber':'mountain climber escalador'
  };
  // sinônimos de grupo/músculo e de equipamento (acrescentados ao índice do item)
  const GRUPO = {
    'Peito':'peito peitoral chest pec', 'Costas':'costas back dorsal lats latissimo',
    'Ombro':'ombro ombros deltoide shoulder delts', 'Bíceps':'biceps bicep braco',
    'Tríceps':'triceps tricep braco', 'Pernas':'perna pernas coxa legs quadriceps quads',
    'Glúteos':'gluteo gluteos bumbum bunda glute', 'Panturrilha':'panturrilha batata gemeos calf',
    'Trapézio':'trapezio trap', 'Core':'abdomen abdominal abs core barriga'
  };
  const SUB = [[/posterior/, 'posterior posteriores isquiotibiais hamstring'], [/quadr/, 'quadriceps quads'],
    [/adutor/, 'adutor adutores interno coxa'], [/abdutor|gluteo medio/, 'abdutor gluteo medio'],
    [/lombar/, 'lombar lower back'], [/obliquo/, 'obliquo obliquos lateral']];
  const EQUIP = { academia:'academia maquina machine polia cabo pulley barra', halteres:'halter halteres haltere dumbbell',
    casa:'casa peso corporal bodyweight sem equipamento calistenia' };

  function lev(a, b, max){
    if(Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for(let i = 1; i <= a.length; i++){
      const cur = [i]; let menor = i;
      for(let j = 1; j <= b.length; j++){
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if(cur[j] < menor) menor = cur[j];
      }
      if(menor > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  // índice de um item: { frase:{nome, apelido}, t:{token:peso} }
  function indice(item, grupo){
    const nome = norm(item.name);
    const ap = APELIDOS[nome] || '';
    const t = {};
    const put = (s, p) => tokens(s).forEach(w => { if(!t[w] || t[w] < p) t[w] = p; });
    put(item.name, 10); put(ap, 8); put(item.sub || '', 4);
    put(GRUPO[grupo] || grupo || '', 5);
    SUB.forEach(([re, txt]) => { if(re.test(norm((item.sub || '') + ' ' + item.name))) put(txt, 5); });
    (item.equip || []).forEach(e => put(EQUIP[e] || e, 3));
    if(item.extra) put(item.extra, 3);
    return { nome, ap: norm(ap), t };
  }
  // pontua um item para a busca; 0 = não combina. aprox = combinou por erro de digitação
  function pontua(idx, consulta){
    const q = norm(consulta); if(!q) return { s:1, aprox:false };
    let s = 0, aprox = false;
    if(idx.nome.includes(q)) s += 100;
    else if(idx.ap && (' ' + idx.ap + ' ').includes(' ' + q)) s += 90;
    const ts = tokens(consulta); if(!ts.length) return { s, aprox };
    const chaves = Object.keys(idx.t);
    let todos = true;
    ts.forEach(w => {
      let melhor = 0, foiAprox = false;
      chaves.forEach(k => {
        const p = idx.t[k];
        if(k === w) { if(p > melhor){ melhor = p; foiAprox = false; } }
        else if(w.length >= 3 && k.startsWith(w)) { if(p * 0.8 > melhor){ melhor = p * 0.8; foiAprox = false; } }
        else if(w.length >= 5){
          const lim = w.length >= 8 ? 2 : 1;
          if(lev(w, k, lim) <= lim && p * 0.6 > melhor){ melhor = p * 0.6; foiAprox = true; }
        }
      });
      if(!melhor) todos = false;
      s += melhor; if(foiAprox) aprox = true;
    });
    if(!todos && s < 90) return { s:0, aprox:false };
    return { s, aprox };
  }
  // busca num catálogo [{grupo, itens:[{name,sub,equip}]}] → [{grupo, itens:[{item, s}]}] ordenado
  const cache = new WeakMap();
  function idxDe(item, grupo){ let c = cache.get(item); if(!c){ c = indice(item, grupo); cache.set(item, c); } return c; }
  function buscar(catalogo, consulta){
    const out = [];
    (catalogo || []).forEach(c => {
      const itens = (c.itens || []).map(it => ({ item: it, r: pontua(idxDe(it, c.grupo), consulta) }))
        .filter(x => x.r.s > 0).sort((a, b) => b.r.s - a.r.s).map(x => ({ item: x.item, s: x.r.s, aprox: x.r.aprox }));
      if(itens.length) out.push({ grupo: c.grupo, itens, melhor: itens[0].s });
    });
    return norm(consulta) ? out.sort((a, b) => b.melhor - a.melhor) : out;
  }
  function combina(item, grupo, consulta){ return pontua(idxDe(item, grupo), consulta).s > 0; }
  return { norm, sing, tokens, APELIDOS, lev, indice, pontua, buscar, combina };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT36B;
if(typeof window !== 'undefined') window.MT36B = MT36B;
