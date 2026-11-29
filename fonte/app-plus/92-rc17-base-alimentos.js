// =====================================================================
// 92. RC 17 — Base de alimentos: valores da TACO, 20 categorias, sinônimos e busca rápida
// =====================================================================
// • Os alimentos que os cardápios já usavam passam a ter os números da TACO 4ª ed. (parte 91). Quando o
//   alimento não existe na TACO (whey, cottage, granola, peito de peru fatiado, goma de tapioca, soja
//   texturizada, atum em água...), o valor continua sendo o de rótulo típico e a fonte diz isso.
// • Os 597 alimentos da TACO entram na busca de "Adicionar alimento" (menos os que já têm um nome do app).
//   Cru e cozido são itens separados, cada um com o próprio valor.
// • Cada alimento tem fonte, fibra, estado (cru, cozido, grelhado...) e medida caseira própria (aproximada).
// • NUTRI_CATEG vira uma PARTIÇÃO em 20 categorias (cada alimento em uma só): a lista de compras e o PDF
//   agrupam por ela e nada aparece duas vezes.
// • Busca sem acento, sem vírgula/hífen e com sinônimos (batata-doce = batata doce; mandioca = aipim = macaxeira...).
// • NUTRI_TAGS: marcas por alimento (carne, ave, bovina, suína, peixe, frutos do mar, ovo, leite/lactose, glúten,
//   amendoim, castanhas, soja, mel, origem animal). A avaliação (parte 93) e o gerador (parte 94) usam isso
//   para alergias, vegetariano/vegano e "nunca como".

const NUTRI_INFO = {};      // id → { fonte, fib, estado, taco }
const NUTRI_TAGS = {};      // id → Set de marcas
const _nbN = t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[-,;:()/.]/g,' ').replace(/\s+/g,' ').trim();

(function(){ try{
  // 1) alimentos do app → números da TACO
  Object.entries(NUTRI_TACO_MAPA).forEach(([id, m])=>{
    const a = NUTRI_ALIMENTOS[id]; if(!a) return;
    a[1] = m.v[0]; a[2] = m.v[1]; a[3] = m.v[2]; a[4] = m.v[3];
    if(m.n) a[0] = m.n;
    NUTRI_INFO[id] = { fonte: m.f, fib: m.v[4], estado: m.e || '', taco: m.t || null };
  });
  Object.keys(NUTRI_ALIMENTOS).forEach(id=>{ if(!NUTRI_INFO[id]) NUTRI_INFO[id] = { fonte: 'Valor típico de rótulo/receita (não existe igual na TACO): confira a embalagem', fib: null, estado:'', taco:null }; });
  // 2) os demais alimentos da TACO entram com id "t" + número
  const usados = new Set(NUTRI_TACO_USADOS);
  NUTRI_TACO_LINHAS.forEach(([tid, nome, kcal, p, c, g, fib, cat, est, mg, mn])=>{
    if(usados.has(tid)) return;
    const id = 't' + tid;
    NUTRI_ALIMENTOS[id] = [nome, kcal, p, c, g, null, mg ? { g: mg, nome: mn } : null, false];
    NUTRI_INFO[id] = { fonte: 'TACO: ' + nome, fib, estado: est, taco: tid, cat };
  });
}catch(e){ console.log('base TACO:', e); } })();

// 3) 20 categorias, cada alimento em uma só
const NUTRI_CAT_APP = {
  cereais:'arroz arrozint aveia granola milho cuscuz polenta quinoa',
  paes:'pao paoint paoforma paodq macarrao paofermnat',
  tuberculos:'batata batataing mandioca mandioquinha tapioca farinha farofa pure mandiocafrita batataair batatadoceair mandiocaair',
  leguminosas:'feijao feijaopreto lentilha grao soja tofu',
  bovina:'patinho acem figado bifeacebolado carnepanela picanha costela carneseca hamburgcasa almondega',
  aves:'frango sobrecoxa peru frangofrito frangoempan frangomolho frangoair frangoassado',
  suina:'presunto lombo linguica calabresa bacon salsicha mortadela',
  peixes:'peixe atum sardinha peixefrito salmao camarao',
  ovos:'ovo ovocozido ovofrito ovomexido omelete clara codorna ovopoche',
  laticinios:'leite leiteint iogurte minas cottage ricota mucarela requeijao queijoprato queijocoalho iogurtegrego kefir leitesemi leitezero bebidalactea leitefermentado',
  folhas:'salada espinafre couve repolho',
  legumes:'tomate legumes brocolis cenoura abobora vinagrete legumesair abobrinha berinjela beterraba pepino chuchu vagem',
  frutas:'banana maca laranja tangerina goiaba manga mamao abacaxi morango melancia uva pera abacate kiwi ameixa melao',
  oleaginosas:'amendoim castanha chia linhaca',
  gorduras:'manteiga azeite oleo',
  bebidas:'sucolaranja sucouva sucoverde refrizero refri suco aguacoco caldocana cafe cafeacucar cafeleite achocolatado cha isotonico energetico energzero cervejazero cerveja chopp vinho vinhobranco caipirinha destilado vitamina bebamendoa bebaveia achoccaixa',
  doces:'mel docedeleite goiabada acucar chocolate brigadeiro sorvete bolo biscoito picoleleite picolefruta bala pirulito chiclete pacoca achocpo leitecondensado',
  pratos:'feijoada strogonoff macarraomolho maionese lasanha crepioca',
  fora:'pizza hamburguer cachorro batatafrita coxinha pastel salgadinho acai miojo nuggets hambcongelado empada esfiha pipocamicro batatapalha',
  outros:'whey'
};
const NUTRI_CAT_ANTIGA = { proteinas:'outros', graos:'cereais', carbo:'paes', frutas:'frutas', verduras:'legumes', lat:'laticinios', outros:'outros', fora:'fora', pratos:'pratos', bebidas:'bebidas' };
function nutriCatDe(id){ return (NUTRI_INFO[id] && NUTRI_INFO[id].c20) || 'outros'; }
(function(){ try{
  const antiga = {}; Object.entries(NUTRI_CATEG).forEach(([k, v])=>{ (v[1]||[]).forEach(id=>{ if(!antiga[id]) antiga[id] = k; }); });
  const exp = {}; Object.entries(NUTRI_CAT_APP).forEach(([k, s])=>s.split(' ').forEach(id=>{ exp[id] = k; }));
  const novo = {}; NUTRI_CATS20.forEach(([k, t])=>{ novo[k] = [t, []]; });
  Object.keys(NUTRI_ALIMENTOS).forEach(id=>{
    const inf = NUTRI_INFO[id] || (NUTRI_INFO[id] = {});
    let k = exp[id] || inf.cat || NUTRI_CAT_ANTIGA[antiga[id]] || 'outros';
    if(window.NUTRI_FORA_IDS && window.NUTRI_FORA_IDS.has(id)) k = 'fora';      // "fora da rotina" fica junto (parte 67)
    if(id === 't141') k = 'paes';
    if(!novo[k]) k = 'outros';
    inf.c20 = k; novo[k][1].push(id);
  });
  // ordem dentro da categoria: primeiro os do app (cardápios), depois TACO em ordem alfabética
  Object.values(novo).forEach(v=>v[1].sort((a,b)=>((a[0]==='t' && /^t\d+$/.test(a)) - (b[0]==='t' && /^t\d+$/.test(b))) || (/^t\d+$/.test(a) ? NUTRI_ALIMENTOS[a][0].localeCompare(NUTRI_ALIMENTOS[b][0], 'pt') : 0)));
  Object.keys(NUTRI_CATEG).forEach(k=>delete NUTRI_CATEG[k]);
  Object.assign(NUTRI_CATEG, novo);
}catch(e){ console.log('categorias 20:', e); } })();

// 4) marcas (alergias, vegetariano/vegano, "nunca como")
const NUTRI_TAG_APP = {
  ave:'frango sobrecoxa peru frangofrito frangoempan frangomolho frangoair frangoassado nuggets coxinha empada strogonoff',
  bovina:'patinho acem figado bifeacebolado carnepanela picanha costela carneseca hamburgcasa almondega hamburguer hambcongelado lasanha esfiha pastel feijoada',
  suina:'presunto lombo linguica calabresa bacon salsicha mortadela cachorro feijoada',
  peixe:'peixe atum sardinha peixefrito salmao',
  mar:'camarao',
  ovo:'ovo ovocozido ovofrito ovomexido omelete clara codorna ovopoche crepioca maionese bolo frangoempan nuggets empada pastel',
  leite:'leite leiteint iogurte minas cottage ricota mucarela requeijao queijoprato queijocoalho iogurtegrego kefir leitesemi bebidalactea leitefermentado leitecondensado whey manteiga paodq docedeleite cafeleite achocolatado vitamina strogonoff pure chocolate brigadeiro sorvete picoleleite achoccaixa lasanha pizza acai bolo',
  gluten:'pao paoint paoforma paofermnat macarrao macarraomolho aveia granola lasanha pizza hamburguer cachorro coxinha pastel biscoito bolo esfiha empada frangoempan nuggets miojo cerveja chopp almondega hamburgcasa',
  amendoim:'amendoim pacoca',
  castanha:'castanha',
  soja:'soja tofu',
  mel:'mel',
  outro_animal:'whey'
};
(function(){ try{
  const add = (id, t)=>{ (NUTRI_TAGS[id] = NUTRI_TAGS[id] || new Set()).add(t); };
  Object.entries(NUTRI_TAG_APP).forEach(([t, s])=>s.split(' ').forEach(id=>{ if(NUTRI_ALIMENTOS[id]) add(id, t); }));
  // leite sem lactose continua sendo leite de vaca (alergia à proteína do leite): marca "leite", não "lactose"
  if(NUTRI_ALIMENTOS.leitezero) add('leitezero', 'leite');
  Object.keys(NUTRI_ALIMENTOS).forEach(id=>{
    if(!/^t\d+$/.test(id)) return;
    const n = _nbN(NUTRI_ALIMENTOS[id][0]), k = nutriCatDe(id);
    if(k === 'aves' || /\bfrango\b|\bperu\b|galinha/.test(n)) add(id, 'ave');
    if(k === 'bovina' || /\bcarne\b|bovin|charque|dobradinha|barreado|sarapatel|vaca atolada|bife/.test(n)) add(id, 'bovina');
    if(k === 'suina' || /porco|presunto|apresuntado|mortadela|salame|toucinho|linguica|feijoada|tropeiro/.test(n)) add(id, 'suina');
    if(k === 'peixes'){ add(id, /camarao|caranguejo|siri|marisco/.test(n) ? 'mar' : 'peixe'); }
    if(/camarao|vatapa|acaraje|caruru|tacaca/.test(n)) add(id, 'mar');
    if(k === 'ovos' || /\bovo|omelete|quindim|maionese|bolo|pao de queijo|empada|quibe|nhoque/.test(n)) add(id, 'ovo');
    if((k === 'laticinios' && !/soja/.test(n)) || /leite(?! de coco)|queijo|manteiga|iogurte|creme de leite|requeijao|chantilly|doce de leite|chocolate ao leite|estrogonofe|capuccino|canjica com leite|curau|mingau|farinha lactea|pao de queijo/.test(n)) add(id, 'leite');
    if(/trigo|\bpao\b(?! de queijo)|macarrao|biscoito|bolo|lasanha|pastel|coxinha|empada|quibe|croquete|farinha de rosca|centeio|cevada|aveia|cerveja|torrada|yakisoba|nhoque|tabule|cuscuz paulista|bife a cavalo|milanesa|farinha lactea|gluten|esfiha|pizza/.test(n)) add(id, 'gluten');
    if(/amendoim|pacoca|pe de moleque/.test(n)) add(id, 'amendoim');
    if(/castanha|amendoa|\bnoz\b|pinhao|macauba/.test(n)) add(id, 'castanha');
    if(/\bsoja\b|tofu|shoyu/.test(n)) add(id, 'soja');
    if(/\bmel\b|melado/.test(n) && !/melancia|melao/.test(n)) add(id, 'mel');
    if(/mocoto|gelatina/.test(n)) add(id, 'outro_animal');
  });
  // as listas antigas de lactose/glúten passam a valer para tudo que tem a marca
  Object.keys(NUTRI_TAGS).forEach(id=>{
    const t = NUTRI_TAGS[id];
    if(t.has('leite') && id !== 'leitezero' && !NUTRI_LACTOSE.includes(id)) NUTRI_LACTOSE.push(id);
    if(t.has('gluten') && !NUTRI_GLUTEN.includes(id)) NUTRI_GLUTEN.push(id);
  });
}catch(e){ console.log('marcas:', e); } })();
function nutriTem(id, tag){ const t = NUTRI_TAGS[id]; return !!(t && t.has(tag)); }
function nutriAnimal(id){ const t = NUTRI_TAGS[id]; return !!(t && ['ave','bovina','suina','peixe','mar','outro_animal'].some(x=>t.has(x))); }

// 5) sinônimos para a busca
const NUTRI_SINONIMOS = [
  ['batata doce','batata-doce'], ['mandioca','aipim','macaxeira'], ['mandioquinha','batata baroa','batata salsa','batata-baroa'],
  ['abobora','jerimum'], ['tangerina','mexerica','bergamota','ponca'], ['pao frances','pao de sal','cacetinho','pao careca'],
  ['refrigerante','refri'], ['aipo','salsao'], ['mozarela','mucarela','mussarela','muzzarela'], ['biscoito','bolacha'],
  ['linguica','linguicinha'], ['castanha do brasil','castanha do para'], ['carne moida','acem moido','moida'],
  ['frango','galinha'], ['feijao carioca','feijao marrom'], ['abobrinha','abobrinha italiana'], ['cuscuz','cuscuz de milho','cuscuz nordestino'],
  ['vagem','feijao vagem'], ['ervilha'], ['tapioca','goma'], ['fecula de mandioca','polvilho','goma'], ['cheiro verde','salsa','cebolinha'],
  ['file mignon','mignon'], ['alcatra','miolo de alcatra'], ['estrogonofe','strogonoff','estrogonoff'], ['pipoca'],
  ['milho verde','espiga'], ['maracuja'], ['beterraba'], ['agua de coco','coco verde'], ['cafe','cafezinho'],
  ['iogurte','yogurt'], ['requeijao','catupiry'], ['peito de frango','file de frango'], ['ovo','ovos'], ['acucar','acucar refinado'],
  ['manga'], ['ameixa'], ['pera'], ['carne seca','charque','jaba'], ['bife','carne'], ['peixe','pescado'], ['soja','tofu'],
];
const _nbSin = (function(){ const m = new Map(); NUTRI_SINONIMOS.forEach(g=>{ const gg = g.map(_nbN); gg.forEach(x=>m.set(x, gg)); }); return m; })();
// índice de busca: nome normalizado + apelidos antigos + sinônimos de qualquer pedaço do nome
let _nbIndice = null;
function nutriIndiceBusca(){
  if(_nbIndice && _nbIndice.n === Object.keys(NUTRI_ALIMENTOS).length) return _nbIndice.l;
  const apel = (typeof NUTRI_APELIDOS === 'object' && NUTRI_APELIDOS) || {};
  const l = Object.keys(NUTRI_ALIMENTOS).map(id=>{
    const nome = _nbN(NUTRI_ALIMENTOS[id][0]);
    let txt = nome + ' ' + _nbN(apel[id] || '');
    _nbSin.forEach((g, k)=>{ if((' ' + nome + ' ').includes(' ' + k + ' ')) txt += ' ' + g.join(' '); });
    return [id, nome, txt];
  });
  _nbIndice = { n: Object.keys(NUTRI_ALIMENTOS).length, l };
  return l;
}
// busca: todos os termos precisam aparecer; o termo composto que é sinônimo vale como um só
function nutriBuscar(q, opt){
  opt = opt || {};
  let qn = _nbN(q); if(!qn) return [];
  _nbSin.forEach((g, k)=>{ if(k.includes(' ') && qn.includes(k)) qn = qn.replace(k, k.replace(/ /g, '_')); });
  const termos = qn.split(' ').filter(Boolean).map(t=>t.replace(/_/g, ' '));
  const fora = window.NUTRI_FORA_IDS || new Set();
  const out = [];
  nutriIndiceBusca().forEach(([id, nome, txt])=>{
    if(opt.filtro && !opt.filtro(id)) return;
    const pad = ' ' + txt + ' ';
    if(!termos.every(t=>{ const alt = _nbSin.get(t) || [t]; return alt.some(a=>pad.includes(' ' + a) || txt.includes(a)); })) return;
    const alt0 = _nbSin.get(termos[0]) || [termos[0]];
    let p = alt0.some(a=>nome.startsWith(a)) ? 3 : alt0.some(a=>(' ' + nome).includes(' ' + a)) ? 2 : 1;
    if(!/^t\d+$/.test(id)) p += 0.5;         // alimentos dos cardápios primeiro
    if(fora.has(id)) p -= 0.2;
    out.push([id, p]);
  });
  out.sort((a,b)=>b[1]-a[1] || NUTRI_ALIMENTOS[a[0]][0].length - NUTRI_ALIMENTOS[b[0]][0].length || NUTRI_ALIMENTOS[a[0]][0].localeCompare(NUTRI_ALIMENTOS[b[0]][0], 'pt'));
  return out.slice(0, opt.max || 80).map(x=>x[0]);
}
function nutriFonteTxt(id){
  const i = NUTRI_INFO[id] || {}; const p = [];
  if(i.estado) p.push(i.estado);
  if(i.fib != null) p.push(`fibra ${String(i.fib).replace('.', ',')} g`);
  return p.join(' · ');
}

// 6) tela "Adicionar alimento": 20 categorias, busca com sinônimos e a fonte de cada número
window.nutriAddRender = function(){
  const cats = [['todos','Todos'], ...Object.entries(NUTRI_CATEG).map(([k,v])=>[k, v[0]])];
  $('modal-inner').innerHTML = `<h3>➕ Adicionar alimento</h3>
    <p style="color:var(--text-dim);font-size:13px;line-height:1.5;margin:4px 0 8px">As calorias do dia sobem de acordo com o que você acrescentar. Valores por 100 g da TACO (UNICAMP); cru e cozido são diferentes.</p>
    <input class="input" id="nadd-busca" placeholder="Buscar: arroz, aipim, batata doce…" autocomplete="off" value="${escHtml(window.__nutriAddBusca||'')}" oninput="window.__nutriAddBusca=this.value;nutriAddFiltra()">
    <div class="nxchips nb-cats" style="margin-top:10px">${cats.map(([k,n])=>`<button type="button" class="nxchip ${k===(window.__nutriAddCat||'todos')?'on':''}" onclick="window.__nutriAddCat='${k}';nutriAddRender()">${n}</button>`).join('')}</div>
    <button class="btn btn-ghost btn-block" style="margin-top:10px;padding:10px" onclick="nutriAddCustom('${window.__nutriAddMid}')">✍️ Outro alimento (digitar calorias)</button>
    <div id="nadd-lista" style="max-height:38vh;overflow-y:auto;margin-top:8px"></div>
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="openNutri()">Voltar</button>`;
  $('modal-back').classList.add('on'); nutriAddFiltra();
};
window.nutriAddFiltra = function(){
  const q = (window.__nutriAddBusca||'').trim();
  const cat = window.__nutriAddCat || 'todos';
  const naCat = id=>cat === 'todos' || nutriCatDe(id) === cat;
  const ids = q ? nutriBuscar(q, { filtro: naCat, max: 120 }) : (cat === 'todos' ? Object.values(NUTRI_CATEG).flatMap(v=>v[1].filter(id=>!/^t\d+$/.test(id))) : NUTRI_CATEG[cat][1]).slice(0, 150);
  const el = $('nadd-lista'); if(!el) return;
  el.innerHTML = ids.length ? ids.map(id=>{ const f = NUTRI_ALIMENTOS[id]; const ref = f[5] ? `${Math.round(f[1]*f[5]/100)} kcal por unid.` : `${f[1]} kcal por 100 g`; const x = nutriFonteTxt(id);
    return `<div class="mrow" style="cursor:pointer" onclick="nutriAddEscolher('${window.__nutriAddMid}','${id}')"><span class="n">${escHtml(f[0])}<br><small style="color:var(--text-mute)">${ref}${x ? ' · ' + x : ''}</small></span><span class="q" style="color:var(--primary-2)">+</span></div>`; }).join('')
    : `<div style="padding:14px 4px;color:var(--text-dim);font-size:13px">Nada encontrado. Use "Outro alimento" para digitar as calorias.</div>`;
};
// no editor de quantidade: de onde vem o número
mtGancho('nutriEdRender', { depois(){
  try{ const e = window.__ned; const mi = $('modal-inner'); if(!e || !mi || mi.querySelector('#nb-fonte')) return;
    const i = NUTRI_INFO[e.fid]; if(!i || !i.fonte) return;
    const x = nutriFonteTxt(e.fid);
    mi.insertAdjacentHTML('beforeend', `<p id="nb-fonte" style="font-size:11px;color:var(--text-mute);line-height:1.45;margin-top:10px">Fonte: ${escHtml(i.fonte)}${x ? ' · ' + x + ' por 100 g' : ''}</p>`);
  }catch(err){} } });

(function(){ if(document.getElementById('rc17-base-css')) return; const s = document.createElement('style'); s.id = 'rc17-base-css';
  s.textContent = `.nb-cats{flex-wrap:nowrap!important;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.nb-cats::-webkit-scrollbar{display:none}.nb-cats .nxchip{flex:0 0 auto;white-space:nowrap}`;
  document.head.appendChild(s); })();
Object.assign(window, { nutriBuscar, nutriCatDe, nutriTem, nutriAnimal, nutriFonteTxt });
