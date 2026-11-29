// =====================================================================
// 94. RC 17 — Gerador do cardápio pela avaliação + casa compartilhada
// =====================================================================
// Onde entra: o prato de cada refeição era escolhido por rodízio (posição do dia + sementes), sem olhar o que a
// pessoa gosta. Agora famPrato (parte 49) — que monta o prato em TODOS os caminhos (sozinho e no grupo) — é
// substituído por uma versão que escolhe pelo gerador abaixo. Para quem está sozinho, o construtor do grupo
// roda com um grupo "vazio" (nenhuma refeição compartilhada), então energia do dia (56), lanches (47),
// trocas (59), compras e PDF continuam funcionando sem mudar nada neles.
//
// Gerador (pessoal):
//  1. Junta os pratos da refeição (opções + vegetarianas, sem repetir nome).
//  2. Adapta cada prato: alimento que NUNCA pode (alergia, intolerância, vegetariano/vegano, "nunca como",
//     proibido) é trocado por outro do mesmo grupo que combine com a refeição, na quantidade que rende o mesmo
//     nutriente principal; sem troca possível, sai do prato se for acompanhamento (fruta, verdura, gordura,
//     laticínio) — senão o prato inteiro sai da lista. "Não gosto" tenta a mesma troca (se não der, fica e
//     pesa contra). O nome do prato mostra a troca.
//  3. Nota cada prato: gosta (+), não gosta/evita (−), orçamento (caros), tempo para cozinhar, marmita sem
//     micro-ondas, objetivo (proteína no emagrecer, carboidrato no ganho de massa) e trocas feitas (−).
//  4. Escolhe pelo modo da avaliação:
//     • Repetir (marmita): almoço e jantar iguais a semana inteira; mudam de uma semana para outra.
//       Café e lanches alternam 2 opções.
//     • 2–3 opções: 3 pratos alternando (2 se a pessoa faz marmitas); o trio muda a cada semana.
//     • Variedade: um prato diferente por dia (sem repetir na semana quando há pratos suficientes).
//     • Tanto faz: como 2–3 opções.
//     O mês é a sequência das semanas (cada semana desloca a escolha); "Cardápio do mês" mostra as 4–5 semanas.
//  5. Horários vêm da avaliação; o pré-treino é o lanche antes do horário de treino informado.
// Quantidades: continuam sendo calculadas pela meta de cada pessoa (porções arredondadas por medida, sem
// casas decimais falsas). Nada de metas agressivas: o cálculo de calorias não mudou.
//
// Ações novas no cardápio: "Outro prato" agora troca só aquele dia (no modo marmita, a semana); "Repetir em
// outros dias" e "Trocar de dia" (n.fixa); "Tirar algo só para mim" nas refeições do grupo.
//
// Casa: o prato compartilhado é escolhido com as regras de TODOS — alimentos que alguém nunca come (lista sx,
// sem motivo) ficam fora; o que alguém não gosta (sn) pesa contra. Cada aparelho calcula o mesmo prato porque
// usa só dados do grupo (sementes, trocas, sx/sn de cada um, orçamento e modo definidos pelo administrador).
// "Tirar só para mim": o item sai do MEU prato e as minhas porções do resto sobem para manter as minhas
// calorias; ninguém mais é afetado. Nada da avaliação (saúde, alergias, peso) vai para o grupo.

NUTRI_SHARE[2] = NUTRI_SHARE[2] || { almoco:.55, jantar:.45 };
NUTRI_SHARE[3] = NUTRI_SHARE[3] || { cafe:.30, almoco:.40, jantar:.30 };
const GER_CARO_EXTRA = ['salmao','picanha','camarao','iogurtegrego','chia','quinoa','kiwi','castanha'];
const GER_COZINHA = { arroz:25, arrozint:40, feijao:40, feijaopreto:40, lentilha:25, grao:40, macarrao:15, frango:15, sobrecoxa:35, patinho:15, acem:20, lombo:40, peixe:20, figado:15,
  batata:25, batataing:25, mandioca:35, mandioquinha:25, abobora:20, legumes:15, brocolis:10, cenoura:15, cuscuz:10, ovo:5, tapioca:5, polenta:20, carnepanela:60, feijoada:90, strogonoff:30 };

// grupos de troca (só alimentos dos cardápios)
const GER_GRUPOS = {
  proteina: { leve:['ovo','presunto','peru','atum','frango','tofu','minas','ricota','cottage','queijoprato','mucarela'], prato:['frango','sobrecoxa','patinho','acem','lombo','figado','peixe','atum','sardinha','ovo','tofu','soja','carnepanela','frangoassado','salmao'], ci:2 },
  carbo: { leve:['pao','paoint','paoforma','paodq','tapioca','cuscuz','aveia','granola','batata','mandioca','mandioquinha','milho'], prato:['arroz','arrozint','macarrao','batata','batataing','mandioca','mandioquinha','cuscuz','polenta'], ci:3 },
  leguminosa: { leve:[], prato:['feijao','feijaopreto','lentilha','grao'], ci:3 },
  fruta: { leve:['banana','maca','laranja','tangerina','mamao','abacaxi','manga','goiaba','melancia','melao','morango','uva','pera','kiwi','ameixa'], prato:['laranja','tangerina','abacaxi','melancia','mamao'], ci:3 },
  vegetal: { leve:['tomate','pepino','cenoura'], prato:['salada','tomate','legumes','brocolis','cenoura','abobrinha','abobora','chuchu','beterraba','pepino','couve','repolho','vagem','berinjela','espinafre'], ci:0 },
  laticinio: { leve:['leite','leiteint','iogurte','leitezero','bebaveia','bebamendoa','iogurtegrego','kefir','leitesemi'], prato:['iogurte','leitezero'], ci:1 },
  gordura: { leve:['azeite','manteiga','amendoim','castanha','abacate','requeijao'], prato:['azeite','oleo'], ci:4 }
};
const GER_REMOVIVEL = new Set(['fruta','vegetal','gordura','laticinio','doce']);
function _gerGrupoDe(id){
  for(const [g, v] of Object.entries(GER_GRUPOS)) if(v.prato.includes(id) || v.leve.includes(id)) return g;
  const c = nutriCatDe(id);
  return ({ aves:'proteina', bovina:'proteina', suina:'proteina', peixes:'proteina', ovos:'proteina', cereais:'carbo', paes:'carbo', tuberculos:'carbo', leguminosas:'leguminosa', frutas:'fruta', folhas:'vegetal', legumes:'vegetal', laticinios:'laticinio', gorduras:'gordura', oleaginosas:'gordura', doces:'doce' })[c] || 'outro';
}
const _gerLeve = mid=>!/almoco|jantar/.test(mid);
function _gerG(id){ const a = NUTRI_ALIMENTOS[id]; return a ? a : null; }
function _gerGramas(id, q){ const a = _gerG(id); return a ? (a[5] ? q*a[5] : q) : 0; }
function _gerKcal(itens){ return itens.reduce((s,[id,q])=>{ const a = _gerG(id); return s + (a ? a[1]*_gerGramas(id,q)/100 : 0); }, 0); }
function _gerHash(s){ let h = 2166136261; for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function _gerCurto(id){
  const C = { frango:'frango', sobrecoxa:'frango', patinho:'carne', acem:'carne moída', lombo:'lombo', figado:'fígado', peixe:'peixe', atum:'atum', sardinha:'sardinha', ovo:'ovo', tofu:'tofu', soja:'soja',
    arroz:'arroz', arrozint:'arroz integral', feijao:'feijão', feijaopreto:'feijão preto', lentilha:'lentilha', grao:'grão-de-bico', macarrao:'macarrão', batata:'batata-doce', batataing:'batata', mandioca:'mandioca',
    mandioquinha:'mandioquinha', pao:'pão', paoint:'pão integral', paoforma:'pão de forma', tapioca:'tapioca', cuscuz:'cuscuz', aveia:'aveia', granola:'granola', leite:'leite', iogurte:'iogurte', minas:'queijo',
    mucarela:'queijo', queijoprato:'queijo', ricota:'ricota', cottage:'cottage', presunto:'presunto', peru:'peito de peru', banana:'banana', maca:'maçã', mamao:'mamão', tomate:'tomate', salada:'salada', legumes:'legumes',
    bebamendoa:'bebida de amêndoas', bebaveia:'bebida de aveia', leitezero:'leite sem lactose', leiteint:'leite', leitesemi:'leite', whey:'whey', iogurtegrego:'iogurte grego', ovocozido:'ovo', oleo:'óleo', azeite:'azeite', requeijao:'requeijão', amendoim:'pasta de amendoim', paodq:'pão de queijo', goiaba:'goiaba', manga:'manga', uva:'uva', laranja:'laranja', tangerina:'tangerina' };
  if(C[id]) return C[id];
  const a = _gerG(id); return a ? a[0].split(/[,(]/)[0].trim().toLowerCase() : id;
}

// ---------- contexto pessoal (com cache) ----------
let _gerCacheK = '', _gerCacheV = null;
function _nutriGerLimpa(){ _gerCacheK = ''; _gerCacheV = null; _gerRank = {}; }
function _gerCtxPessoal(){
  const a = avalDe(); const n = nutriConfig();
  const k = JSON.stringify([a && a.restr, a && a.pref, a && a.extras, a && a.pratica, a && a.orc, a && a.obj, n.vegetariano, n.semLactose, n.semGluten, n.economico, n.casaSem || [], Object.keys(NUTRI_ALIMENTOS).length]);
  if(k === _gerCacheK && _gerCacheV) return _gerCacheV;
  const C = avalConjuntos(a);
  if(n.semLactose) NUTRI_LACTOSE.forEach(id=>{ if(id !== 'leitezero') C.H.add(id); });
  if(n.semGluten) NUTRI_GLUTEN.forEach(id=>C.H.add(id));
  if(n.vegetariano) Object.keys(NUTRI_ALIMENTOS).forEach(id=>{ if(nutriAnimal(id)) C.H.add(id); });
  const p = (a && a.pratica) || {};
  const orc = (a && a.orc) || (n.economico ? 'economico' : 'intermediario');
  const sempre = new Set(((a && a.extras && a.extras.sempreTem) || []));
  _gerCacheK = k;
  _gerCacheV = { H:C.H, S:C.S, R:C.R, L:C.L, sempre, orc, modo: (a && a.feita) ? (p.modo || 'tanto') : 'variar',     // sem avaliação: gira por todas as opções, como antes tempo: p.tempo || null, marmitas: !!p.marmitas, levaMarmita: !!p.levaMarmita, micro: !!p.micro,
    obj: (a && a.obj) || n.objetivo, pessoal:true, chave:'p:' + _gerHash(k) };
  return _gerCacheV;
}
// contexto do prato compartilhado: só dados do grupo (o mesmo em todos os aparelhos)
function _gerCtxCasa(P){
  const c = (typeof famCache === 'function' && famCache()) || {}; const cf = c.config || {};
  const H = new Set(), S = new Set();
  Object.values(c.perfis || {}).forEach(pf=>{ if(!pf) return; (pf.sx||[]).forEach(id=>H.add(id)); (pf.sn||[]).forEach(id=>S.add(id));
    if(pf.vg) Object.keys(NUTRI_ALIMENTOS).forEach(id=>{ if(nutriAnimal(id) || nutriTem(id,'ovo') || nutriTem(id,'leite') || nutriTem(id,'mel')) H.add(id); }); });
  try{ _gerCtxPessoal().H.forEach(id=>H.add(id)); }catch(e){}     // as minhas regras valem já, antes de chegarem à nuvem
  if(P.veg) Object.keys(NUTRI_ALIMENTOS).forEach(id=>{ if(nutriAnimal(id)) H.add(id); });
  if(P.lac) NUTRI_LACTOSE.forEach(id=>{ if(id !== 'leitezero') H.add(id); });
  if(P.glu) NUTRI_GLUTEN.forEach(id=>H.add(id));
  H.forEach(id=>S.delete(id));
  const orc = cf.orc || (P.economico ? 'economico' : 'intermediario');
  return { H, S, R:new Set(), L:new Set(), sempre:new Set(), orc, modo: cf.modo || 'tanto', tempo:null, marmitas:false, levaMarmita:false, micro:true, obj:null, pessoal:false,
    chave:'c:' + _gerHash(JSON.stringify([[...H].sort(), [...S].sort(), orc, cf.modo || ''])) };
}

// ---------- adaptação de um prato ----------
function _gerSubstituto(id, q, mid, X, noPrato){
  const g = _gerGrupoDe(id); const G = GER_GRUPOS[g]; if(!G) return null;
  const lista = (_gerLeve(mid) ? G.leve : G.prato).concat(_gerLeve(mid) ? [] : G.leve).filter((x,i,arr)=>arr.indexOf(x) === i);
  const a = _gerG(id); const gr = _gerGramas(id, q);
  const cand = lista.filter(x=>x !== id && _gerG(x) && !X.H.has(x) && !X.S.has(x) && !noPrato.has(x) && !(window.NUTRI_FORA_IDS && window.NUTRI_FORA_IDS.has(x)));
  if(!cand.length) return null;
  cand.sort((x,y)=>((X.L.has(y)?2:0) + (X.sempre.has(y)?1:0) - (X.R.has(y)?1:0)) - ((X.L.has(x)?2:0) + (X.sempre.has(x)?1:0) - (X.R.has(x)?1:0)) || _gerHash(id + x) - _gerHash(id + y));
  const nid = cand[0]; const b = _gerG(nid);
  let g2 = gr;
  if(G.ci && a[G.ci] > 0 && b[G.ci] > 0) g2 = gr * a[G.ci] / b[G.ci];
  g2 = Math.max(gr*0.4, Math.min(gr*2.5, g2));
  const q2 = b[5] ? Math.max(1, Math.round(g2 / b[5])) : Math.max(5, Math.round(g2/5)*5);
  return [nid, q2];
}
// nome do prato: em que palavras o alimento aparece
function _gerToks(id){
  const t = [_gerCurto(id)]; const a = _gerG(id);
  if(a){ const w = a[0].split(/[\s,(]/)[0].toLowerCase(); if(w.length >= 3 && !['peito','filé','carne','queijo','bebida','suco','leite','pão'].includes(w)) t.push(w); }
  return [...new Set(t)].sort((x,y)=>y.length - x.length);
}
const _gerEsc = s=>s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const _gerRe = (tok, antes)=>new RegExp((antes || '(^|[^\\p{L}])') + '(' + _gerEsc(tok) + ')(s|es)?(?=$|[^\\p{L}])', 'iu');
function _gerAchaTok(nome, id){ for(const t of _gerToks(id)){ if(_gerRe(t).test(nome)) return t; } return null; }
// o alimento é o "nome" do prato (primeira palavra ou "… de X")? então não dá para simplesmente tirar
function _gerNucleo(nome, id){ const t = _gerAchaTok(nome, id); if(!t) return false; return new RegExp('^\\s*' + _gerEsc(t), 'iu').test(nome) || _gerRe(t, '(\\sde\\s)').test(nome); }
function _gerNomeTroca(nome, de, para){
  const t = _gerAchaTok(nome, de); const cp = _gerCurto(para);
  if(t) return nome.replace(_gerRe(t), (m0, p1)=>p1 + cp);
  return nome + ` (${cp} no lugar de ${_gerCurto(de)})`;
}
function _gerNomeTira(nome, de){
  const t = _gerAchaTok(nome, de); if(!t) return nome + ` (sem ${_gerCurto(de)})`;
  const T = _gerEsc(t) + '(?:s|es)?', B = '(?=$|[^\\p{L}])';
  const tenta = [[new RegExp('\\s+com\\s+' + T + '\\s+e\\s+', 'iu'), ' com '], [new RegExp('\\s+e\\s+' + T + B, 'iu'), ''], [new RegExp(',\\s*' + T + B, 'iu'), ''],
    [new RegExp('\\s+com\\s+' + T + B, 'iu'), ''], [new RegExp(T + '\\s*,\\s*', 'iu'), ''], [new RegExp(T + '\\s+e\\s+', 'iu'), '']];
  for(const [re, sub] of tenta){ if(re.test(nome)){ const n2 = nome.replace(re, sub).replace(/\s{2,}/g, ' ').trim(); if(n2.length >= 4) return n2; } }
  return nome + ` (sem ${_gerCurto(de)})`;
}
function _gerAdapta(op, mid, X){
  let itens = op.i.map(([id,q])=>[id,q]); const trocas = []; let pena = 0; let nome = op.n;
  const ids = ()=>new Set(itens.map(([id])=>id));
  for(let j=0; j<itens.length; j++){
    const [id, q] = itens[j]; const duro = X.H.has(id), mole = X.S.has(id);
    if(!duro && !mole) continue;
    const sub = _gerSubstituto(id, q, mid, X, ids());
    if(sub){ itens[j] = sub; trocas.push([id, sub[0]]); nome = _gerNomeTroca(nome, id, sub[0]); pena += duro ? 1 : 1.5; continue; }
    const g = _gerGrupoDe(id);
    if((GER_REMOVIVEL.has(g) || itens.length >= 3) && !_gerNucleo(nome, id)){ itens.splice(j, 1); j--; trocas.push([id, null]); nome = _gerNomeTira(nome, id); pena += 1; continue; }
    if(duro) return null;
    pena += 3;    // não gosta, mas não há troca: fica e pesa contra
  }
  if(!itens.length || itens.some(([id])=>X.H.has(id))) return null;
  // junta itens repetidos (troca que caiu num alimento que já estava no prato)
  const m = new Map(); itens.forEach(([id,q])=>m.set(id, (m.get(id)||0) + q)); itens = [...m.entries()];
  nome = nome.charAt(0).toUpperCase() + nome.slice(1);
  return { n: nome, i: itens, base: op.n, trocas, pena };
}
function _gerNota(d, mid, X){
  let s = -d.pena * 2;
  const ids = d.i.map(([id])=>id);
  ids.forEach(id=>{ if(X.L.has(id)) s += 2; if(X.sempre.has(id)) s += 1; if(X.S.has(id)) s -= 3; if(X.R.has(id)) s -= 1.5; });
  const caros = ids.filter(id=>NUTRI_CARO.includes(id) || GER_CARO_EXTRA.includes(id)).length;
  if(X.orc === 'economico') s -= 4*caros; else if(X.orc === 'intermediario') s -= 1.5*Math.max(0, caros - 1);
  const cozinha = Math.max(0, ...ids.map(id=>GER_COZINHA[id] || 0));
  if(X.tempo === '15'){ if(_gerLeve(mid) && cozinha > 10) s -= 2; if(!_gerLeve(mid) && !X.marmitas && cozinha > 30) s -= 2; }
  else if(X.tempo === '30'){ if(!_gerLeve(mid) && !X.marmitas && cozinha > 45) s -= 1.5; }
  if(mid === 'almoco' && X.levaMarmita && !X.micro && ids.some(id=>['arroz','feijao','feijaopreto','macarrao','lentilha'].includes(id))) s -= 1;
  const kc = _gerKcal(d.i) || 1; const prot = d.i.reduce((t,[id,q])=>t + (_gerG(id)[2]||0)*_gerGramas(id,q)/100, 0);
  if(X.obj === 'emagrecer') s += Math.min(2, prot*4/kc*4);
  if(X.obj === 'massa'){ const carb = d.i.reduce((t,[id,q])=>t + (_gerG(id)[3]||0)*_gerGramas(id,q)/100, 0); s += Math.min(1.5, carb*4/kc*2); }
  return s;
}
// pratos da refeição em ordem de preferência
let _gerRank = {};
function _gerRanking(r, X, seed){
  const ck = r.id + '|' + X.chave + '|' + (seed||0) + '|' + (r.opcoes||[]).length + '|' + (r.veg||[]).length;
  if(_gerRank[ck]) return _gerRank[ck];
  const vistos = new Set(); const todos = [];
  [...(r.opcoes||[]), ...(r.veg||[])].forEach(op=>{ if(!op || !op.n || vistos.has(op.n)) return; if(!op.i.every(([id])=>NUTRI_ALIMENTOS[id])) return; vistos.add(op.n); todos.push(op); });
  const out = [];
  todos.forEach(op=>{ const d = _gerAdapta(op, r.id, X); if(!d) return; d.nota = _gerNota(d, r.id, X); d.h = _gerHash(op.n + '|' + (seed||0)); out.push(d); });
  out.sort((a,b)=>b.nota - a.nota || a.h - b.h);
  if(Object.keys(_gerRank).length > 400) _gerRank = {};
  return (_gerRank[ck] = out);
}
// semana absoluta (segunda-feira) de um dia
function _gerSemana(dk){ const d = new Date(dk + 'T12:00:00'); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return { idx: Math.floor(d.getTime() / (7*86400000)), seg: chaveDia(d) }; }
function _gerIndice(L, mid, diaIdx, sem, modo, off, marmitas){
  if(!(L > 0)) return -1;
  const leve = _gerLeve(mid);
  if(modo === 'repetir' && !leve){ const pool = Math.min(L, 5); return (sem + off) % pool; }
  if(modo === 'variar'){ const pool = Math.min(L, 14); return (((sem*7 + (diaIdx - 1) + off) % pool) + pool) % pool; }
  // alternar / tanto faz / repetir nos lanches
  const k = Math.min(L, (modo === 'repetir' || (marmitas && !leve)) ? 2 : 3);
  const pool = Math.max(k, Math.min(L, 12));
  const ini = (sem * k) % pool;
  return (ini + ((diaIdx - 1) % k) + off) % pool;
}
function nutriGerEscolhe(r, diaIdx, dk, X, opt){
  opt = opt || {};
  const rk = _gerRanking(r, X, opt.seed);
  if(!rk.length) return null;
  const n = nutriConfig();
  const fix = opt.fixa !== false && X.pessoal ? (n.fixa || {})[dk + '|' + r.id] : null;
  if(fix){ const j = rk.findIndex(d=>d.base === fix); if(j >= 0) return { d: rk[j], v: j, total: rk.length, fixa:true }; }
  const sem = _gerSemana(dk).idx;
  const v = _gerIndice(rk.length, r.id, diaIdx, sem, X.modo, opt.off || 0, X.marmitas);
  return { d: rk[v], v, total: rk.length };
}
function _gerOffPessoal(mid, dk, chave, fora){
  const n = nutriConfig(); const X = _gerCtxPessoal();
  const sem = _gerSemana(dk).seg;
  return ((n.trocasDia || {})[dk + '|' + mid] || 0) + ((X.modo === 'repetir' && !_gerLeve(mid)) ? ((n.trocasSem || {})[sem + '|' + mid] || 0) : 0) + (fora || 0) + ((n.trocas || {})[chave] || 0);
}

// ---------- famPrato novo: monta o prato em todos os caminhos ----------
const GER_P_SOZINHO = { refeicoes:[], seed:0, trocas:{}, dias:{}, horas:{}, cardapio:{}, veg:false, lac:false, glu:false, economico:true, compensa:false, casa:false, __sozinho:true };
famPrato = function(r, diaIdx, P, n, idxSlot, dk){
  dk = dk || nutriKeyDia(diaIdx);
  const comp = !P.__sozinho && famDaCasaNoDia(P, r.id, diaIdx, dk);
  const chave = r.id + ((comp ? P.veg : n.vegetariano) ? 'v' : '');
  const fora = (!comp && P && P.casa && P.refeicoes.includes(r.id)) ? famFora(dk, r.id) : 0;
  let esc = null, X;
  if(comp){
    X = _gerCtxCasa(P);
    esc = nutriGerEscolhe(r, diaIdx, dk, X, { seed: P.seed, off: (P.trocas||{})[chave] || 0, fixa:false });
  } else {
    X = _gerCtxPessoal();
    esc = nutriGerEscolhe(r, diaIdx, dk, X, { seed: n.seed, off: _gerOffPessoal(r.id, dk, chave, fora) });
  }
  if(!esc){   // nenhum prato possível com as restrições: usa o primeiro da lista sem o que é proibido (aviso no plano)
    const op = (r.opcoes||[])[0]; const itens0 = op.i.filter(([id])=>!X.H.has(id)).map(([id,q])=>[id,q]);
    esc = { d:{ n: op.n + ' (adaptado)', i: itens0.length ? itens0 : [['legumes', 100]], base: op.n, trocas:[], pena:9 }, v:0, total:1, semOpcao:true };
  }
  const op = { n: esc.d.n, i: esc.d.i };
  const eco = comp ? P.economico : n.economico;
  const trocaId = id=>(eco && id==='azeite' && !X.H.has('oleo')) ? 'oleo' : id;
  let itens = op.i.map(([id,q])=>[trocaId(id), q]);
  let orig = itens.map(([id,q])=>[id,q]);
  const cp = (comp && P.casa) ? _famComposicao(P, dk, r.id) : { x:[], add:[] };
  if(cp.x.length) itens = itens.filter(([id])=>!cp.x.includes(id));
  cp.add.forEach(a=>{ if(!a || !NUTRI_ALIMENTOS[a.id] || !(+a.q > 0)) return; const ex = itens.find(([id])=>id===a.id); if(ex) ex[1] += +a.q; else itens.push([a.id, +a.q]); });
  if(!itens.length) itens = op.i.map(([id,q])=>[trocaId(id), q]);
  // só para mim: o que eu nunca posso comer e o que tirei do prato do grupo
  let soEu = [];
  if(comp){
    const meuH = _gerCtxPessoal().H; const tira = new Set([...(n.casaSem||[]), ...(((n.casaTira||{})[dk + '|' + r.id]) || [])]);
    const antes = itens.length;
    soEu = itens.filter(([id])=>meuH.has(id) || tira.has(id)).map(([id])=>id);
    if(soEu.length && soEu.length < antes){ itens = itens.filter(([id])=>!soEu.includes(id)); orig = orig.filter(([id])=>!soEu.includes(id)); if(!orig.length) orig = itens.map(x=>x.slice()); }
    else soEu = [];
  }
  const kc = l=>_gerKcal(l) || 1;
  const k0 = kc(itens), k0orig = kc(orig);
  const acrescentados = cp.add.filter(a=>a && NUTRI_ALIMENTOS[a.id] && +a.q > 0).map(a=>a.id);
  const mudou = !!(comp && P.casa && (cp.x.some(id=>orig.some(([o])=>o===id)) || acrescentados.length));
  const ger = { trocas: esc.d.trocas || [], base: esc.d.base, fixa: !!esc.fixa, semOpcao: !!esc.semOpcao, soEu };
  window.__gerUlt = window.__gerUlt || {}; window.__gerUlt[dk + '|' + r.id] = ger;     // detalhes para a tela
  return { comp, op, v: esc.v, total: esc.total, chave, eco, k0, k0orig, orig, itens, tirados: cp.x.slice(), acrescentados, mudou, fora, ger };
};

// ---------- o construtor: sozinho = grupo vazio; depois horários, pré-treino e dicas ----------
const _nutriMontarPlanoB94 = window.nutriMontarPlano;
window.nutriMontarPlano = function(diaIdx, dkData){
  let pl;
  const P0 = famParams();
  if(!P0){
    const fp = famParams; famParams = ()=>GER_P_SOZINHO;
    try{ pl = _nutriMontarPlanoB94.apply(this, arguments); } finally { famParams = fp; }
  } else pl = _nutriMontarPlanoB94.apply(this, arguments);
  try{ if(pl && !pl.erro) _gerPosPlano(pl, diaIdx || nutriDiaSel(), dkData || nutriKeyDia(diaIdx || nutriDiaSel()), P0); }catch(e){ console.log('gerador (pós):', e); }
  return pl;
};
function _gerPosPlano(pl, diaIdx, dk, P){
  const a = avalDe(); const H = a ? avalHorarios(a) : {};
  const ro = (a && a.rotina) || {};
  pl.refeicoes.forEach(m=>{
    const adm = m.compartilhada && P && (P.horas||{})[m.id] && /^\d{2}:\d{2}$/.test(P.horas[m.id]);
    if(!adm && H[m.id] && !ro.turnos) m.hora = H[m.id];
    if(ro.turnos && !adm) m.hora = 'conforme o turno';
  });
  // pré-treino: o lanche antes do horário de treino informado
  const tr = _hmMin(ro.treino);
  if(pl.treino && tr != null && !ro.turnos){
    let alvo = null;
    pl.refeicoes.forEach(m=>{ const h = _hmMin(m.hora); if(h == null) return; if(h <= tr - 30 && h >= tr - 180 && (!alvo || h > _hmMin(alvo.hora))) alvo = m; });
    if(alvo && /lanche|ceia|cafe/.test(alvo.id)){
      pl.refeicoes.forEach(m=>{ if(m.preTreino && m !== alvo){ m.preTreino = false; const r = NUTRI_REFEICOES.find(x=>x.id === m.id); if(r){ m.nome = r.nome; m.icone = r.icone; } } });
      alvo.preTreino = true; alvo.nome = 'Pré-treino'; alvo.icone = '⚡';
    }
  }
  // dicas da avaliação
  if(a && a.feita){
    const d = pl.dicas || (pl.dicas = []); const add = t=>{ if(!d.includes(t)) d.splice(Math.max(0, d.length - 1), 0, t); };
    const b = a.bebidas || {};
    if(b.refri && b.refri.f === 'dia') add('Você toma refrigerante todo dia: ele não entra no cardápio. Trocar por água com gás e limão ou refrigerante zero em parte dos dias já ajuda.');
    if(b.alcool && (b.alcool.f === 'dia' || b.alcool.f === 'semana')) add('Bebida alcoólica tem calorias e atrapalha a recuperação do treino. Quando beber, registre e capriche na água.');
    if(b.sucocx && b.sucocx.f === 'dia') add('Suco de caixinha/pó todo dia soma açúcar. A fruta inteira sacia mais.');
    const g = (a.pref && a.pref.grupos) || {};
    if(g.frutas === 'nunca') add('Sem frutas no cardápio: as fibras e vitaminas vêm dos legumes, verduras e feijão. Se quiser tentar alguma fruta, marque em Minha avaliação.');
    const df = a.extras && a.extras.dific;
    if(df === 'tempo') add('Pouco tempo: cozinhe arroz, feijão e proteína 2 vezes na semana e guarde em potes. O cardápio já prioriza pratos rápidos.');
    if(df === 'noite') add('Fome à noite: não pule o lanche da tarde e deixe o jantar com proteína e legumes.');
    if(df === 'doce') add('Vontade de doce: uma fruta depois do almoço ou do jantar costuma ajudar.');
    if(df === 'fora') add('Comendo fora: monte o prato com metade de salada/legumes, uma porção de proteína do tamanho da palma da mão e o resto de arroz/feijão.');
    if((a.pratica||{}).levaMarmita && !(a.pratica||{}).micro) add('Marmita sem micro-ondas: leve em pote térmico ou prefira pratos que ficam bons frios (salada com frango, wrap, cuscuz).');
  }
  const U = window.__gerUlt || {};
  if(pl.refeicoes.some(m=>(U[dk + '|' + m.id] || {}).semOpcao)) (pl.dicas || []).unshift('Com todas as suas restrições, uma refeição ficou sem prato completo: confira e ajuste em Minha avaliação, ou procure um nutricionista.');
}

// ---------- "Outro prato" só no dia (pessoal) ----------
const _nutriTrocarB94 = window.nutriTrocar;
window.nutriTrocar = function(chave){
  if(typeof mtTem === 'function' && !mtTem('alimentacao')) return mtPremiumAviso('alimentacao');
  try{
    const mid = String(chave).replace(/v$/,''); const d = nutriDiaSel(), dk = nutriKeyDia(d); const P = famParams();
    const doGrupo = P && (famDaCasaNoDia(P, mid, d, dk) || (P.casa && famFora(dk, mid)));
    if(!doGrupo){
      const n = nutriConfig(); const X = _gerCtxPessoal();
      if(X.modo === 'repetir' && !_gerLeve(mid)){ const s = _gerSemana(dk).seg; n.trocasSem = n.trocasSem || {}; n.trocasSem[s + '|' + mid] = (n.trocasSem[s + '|' + mid] || 0) + 1; }
      else { n.trocasDia = n.trocasDia || {}; n.trocasDia[dk + '|' + mid] = (n.trocasDia[dk + '|' + mid] || 0) + 1; }
      if(n.fixa) delete n.fixa[dk + '|' + mid];
      try{ const dia = (state.nutriLog||{})[dk]; if(dia) delete dia[mid]; }catch(e){}
      _gerPoda(n);
      window.__nutriAbertos = window.__nutriAbertos || {}; window.__nutriAbertos[chave] = true;
      saveData(); toast(X.modo === 'repetir' && !_gerLeve(mid) ? '🍱 Marmita da semana trocada.' : '🔄 Prato trocado só neste dia.');
      return openNutri();
    }
  }catch(e){ console.log('trocar (gerador):', e); }
  return _nutriTrocarB94.apply(this, arguments);
};
function _gerPoda(n){
  const lim = chaveDia(new Date(Date.now() - 21*86400000));
  ['trocasDia','fixa','casaTira'].forEach(k=>{ const o = n[k]; if(!o) return; Object.keys(o).forEach(x=>{ if(x.split('|')[0] < lim) delete o[x]; }); });
  if(n.trocasSem) Object.keys(n.trocasSem).forEach(x=>{ if(x.split('|')[0] < chaveDia(new Date(Date.now() - 35*86400000))) delete n.trocasSem[x]; });
}

// ---------- repetir em outros dias / trocar de dia ----------
function nutriDiasAbrir(mid){
  const d0 = nutriDiaSel(); const hoje = (typeof getDayIdx === 'function') ? getDayIdx() : 1;
  const pratos = []; for(let d=1; d<=7; d++){ const pl = nutriMontarPlano(d); const m = pl && !pl.erro ? pl.refeicoes.find(x=>x.id === mid) : null; pratos.push(m ? { d, prato:m.prato, comp:m.compartilhada, base:(window.__gerUlt||{})[nutriKeyDia(d) + '|' + mid] } : null); }
  const meu = pratos[d0-1]; if(!meu) return;
  window.__gerDias = { mid, d0, base: meu.base && meu.base.base };
  const n = nutriConfig(); const temFix = Object.keys(n.fixa || {}).some(k=>k.endsWith('|' + mid));
  $('modal-inner').innerHTML = `<h3>📅 ${escHtml(AVAL_SLOT_NOME[mid] || mid)}: outros dias</h3>
    <p class="sub-p">Prato de ${NUTRI_DIAS[d0-1]}: <b>${escHtml(meu.prato)}</b></p>
    <p class="sub-p">Toque em um dia para <b>repetir</b> este prato lá, ou use ⇄ para <b>trocar</b> os pratos dos dois dias.</p>
    ${pratos.map(x=>{ if(!x || x.d === d0) return ''; const passado = x.d < hoje; const bloq = passado || x.comp;
      return `<div class="mrow" style="${bloq ? 'opacity:.5' : ''}"><span class="n"><b>${NUTRI_DIAS[x.d-1]}</b><br><small style="color:var(--text-mute)">${escHtml(x.prato)}${x.comp ? ' · prato do grupo' : ''}${passado ? ' · já passou' : ''}</small></span>
        ${bloq ? '' : `<span style="display:flex;gap:6px"><button class="btn btn-ghost" style="padding:6px 10px;font-size:12px" onclick="nutriDiasRepetir(${x.d})">Repetir</button><button class="btn btn-ghost" style="padding:6px 10px;font-size:12px" onclick="nutriDiasTrocar(${x.d})">⇄</button></span>`}</div>`; }).join('')}
    ${temFix ? `<button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="nutriDiasLimpa()">↩️ Voltar ao automático (esta refeição, todos os dias)</button>` : ''}
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="openNutri()">‹ Voltar</button>`;
  $('modal-back').classList.add('on');
}
function nutriDiasRepetir(d){
  const G = window.__gerDias; if(!G || !G.base) return; const n = nutriConfig(); n.fixa = n.fixa || {};
  n.fixa[nutriKeyDia(d) + '|' + G.mid] = G.base; n.fixa[nutriKeyDia(G.d0) + '|' + G.mid] = G.base;
  try{ const dia = (state.nutriLog||{})[nutriKeyDia(d)]; if(dia) delete dia[G.mid]; }catch(e){}
  saveData(); toast(`📅 Repetido em ${NUTRI_DIAS[d-1]}.`); nutriDiasAbrir(G.mid);
}
function nutriDiasTrocar(d){
  const G = window.__gerDias; if(!G || !G.base) return; const n = nutriConfig(); n.fixa = n.fixa || {};
  nutriMontarPlano(d); const outro = ((window.__gerUlt||{})[nutriKeyDia(d) + '|' + G.mid] || {}).base; if(!outro) return;
  n.fixa[nutriKeyDia(d) + '|' + G.mid] = G.base; n.fixa[nutriKeyDia(G.d0) + '|' + G.mid] = outro;
  [d, G.d0].forEach(x=>{ try{ const dia = (state.nutriLog||{})[nutriKeyDia(x)]; if(dia) delete dia[G.mid]; }catch(e){} });
  saveData(); toast(`⇄ ${NUTRI_DIAS[G.d0-1]} e ${NUTRI_DIAS[d-1]} trocados.`); nutriDiasAbrir(G.mid);
}
function nutriDiasLimpa(){ const G = window.__gerDias; if(!G) return; const n = nutriConfig(); Object.keys(n.fixa || {}).forEach(k=>{ if(k.endsWith('|' + G.mid)) delete n.fixa[k]; }); saveData(); nutriDiasAbrir(G.mid); }

// ---------- tirar algo só para mim (refeição do grupo) ----------
function nutriSoEuAbrir(mid){
  const d = nutriDiaSel(), dk = nutriKeyDia(d); const n = nutriConfig();
  // composição do prato do grupo SEM as minhas retiradas, para poder marcar/desmarcar
  const sem = n.casaSem, tira = n.casaTira; n.casaSem = []; n.casaTira = {};
  let m; try{ const pl = nutriMontarPlano(d); m = pl && !pl.erro ? pl.refeicoes.find(x=>x.id === mid) : null; } finally { n.casaSem = sem; n.casaTira = tira; }
  if(!m) return;
  const hoje = new Set(((n.casaTira||{})[dk + '|' + mid]) || []), sempre = new Set(n.casaSem || []);
  const meuH = _gerCtxPessoal().H;
  $('modal-inner').innerHTML = `<h3>🙅 Tirar só para mim</h3>
    <p class="sub-p">${escHtml(m.prato)}: o item sai só do <b>seu</b> prato. As suas porções do resto sobem para manter as suas calorias. O prato dos outros não muda.</p>
    ${m.itens.map(i=>{ const h = hoje.has(i.id), s = sempre.has(i.id), x = meuH.has(i.id);
      return `<div class="mrow"><span class="n">${escHtml(i.nome)}${x ? '<br><small style="color:var(--text-mute)">fica fora para você pela sua avaliação</small>' : ''}</span>${x ? '' : `<span style="display:flex;gap:6px">
        <button class="btn ${h ? 'btn-primary' : 'btn-ghost'}" style="padding:6px 10px;font-size:12px" onclick="nutriSoEu('${mid}','${i.id}','dia')">${h ? '✓ ' : ''}Hoje</button>
        <button class="btn ${s ? 'btn-primary' : 'btn-ghost'}" style="padding:6px 10px;font-size:12px" onclick="nutriSoEu('${mid}','${i.id}','sempre')">${s ? '✓ ' : ''}Sempre</button></span>`}</div>`; }).join('')}
    <p class="sub-mini">"Sempre": vale para qualquer refeição do grupo em que esse alimento aparecer.</p>
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="openNutri()">‹ Voltar</button>`;
  $('modal-back').classList.add('on');
}
function nutriSoEu(mid, fid, modo){
  const n = nutriConfig(); const dk = nutriKeyDia(nutriDiaSel());
  if(modo === 'sempre'){ n.casaSem = n.casaSem || []; const i = n.casaSem.indexOf(fid); if(i >= 0) n.casaSem.splice(i, 1); else n.casaSem.push(fid); }
  else { n.casaTira = n.casaTira || {}; const k = dk + '|' + mid; const l = n.casaTira[k] = n.casaTira[k] || []; const i = l.indexOf(fid); if(i >= 0) l.splice(i, 1); else l.push(fid); if(!l.length) delete n.casaTira[k]; }
  _nutriGerLimpa(); _gerPoda(n); saveData();
  try{ if(typeof famAgendaEnvio === 'function' && famAtiva()) famAgendaEnvio(); }catch(e){}
  nutriSoEuAbrir(mid);
}

// ---------- cardápio do mês (sequência de semanas) ----------
function nutriMesAbrir(){
  const hoje = new Date(); hoje.setHours(12,0,0,0);
  const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1, 12); const fim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0, 12);
  // semanas do mês = as que têm a quinta-feira dentro do mês (sempre 4 ou 5, sem semana pela metade repetida)
  const segs = []; const s0 = new Date(ini); s0.setDate(s0.getDate() - ((s0.getDay() + 6) % 7));
  for(let s = new Date(s0); s <= fim; s.setDate(s.getDate() + 7)){ const qui = new Date(s); qui.setDate(qui.getDate() + 3); if(qui.getMonth() === hoje.getMonth()) segs.push(new Date(s)); }
  const n = nutriConfig(); const X = _gerCtxPessoal(); const P = famParams();
  const slots = NUTRI_REFEICOES.filter(r=>(NUTRI_SHARE[n.refeicoes] || NUTRI_SHARE[5])[r.id] && !_gerLeve(r.id));
  const M = { repetir:'mesma marmita na semana', alternar:'2–3 opções alternando', variar:'um prato por dia', tanto:'3 opções alternando' };
  const semanas = segs.map((seg, w)=>{
    const lin = slots.map(r=>{
      const vistos = []; for(let k=0; k<7; k++){ const d = new Date(seg); d.setDate(d.getDate() + k); const dk = chaveDia(d);
        let nome = null;
        try{ const comp = P && famDaCasaNoDia(P, r.id, k+1, dk); const X2 = comp ? _gerCtxCasa(P) : X;
          const e = nutriGerEscolhe(r, k+1, dk, X2, comp ? { seed:P.seed, off:(P.trocas||{})[r.id + (P.veg?'v':'')] || 0, fixa:false } : { seed:n.seed, off:_gerOffPessoal(r.id, dk, r.id + (n.vegetariano?'v':''), 0) });
          nome = e ? e.d.n : null; }catch(err){}
        if(nome && !vistos.includes(nome)) vistos.push(nome); }
      return `<div style="font-size:12.5px;margin:4px 0"><b>${r.nome}:</b> <span style="color:var(--text-dim)">${vistos.map(escHtml).join(' · ') || '—'}</span></div>`;
    }).join('');
    const f = d=>d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }); const fimS = new Date(seg); fimS.setDate(fimS.getDate() + 6);
    return `<div class="card" style="padding:12px 14px;margin:8px 0"><div style="font-size:12px;color:var(--text-mute);margin-bottom:4px">Semana ${w+1} · ${f(seg)} a ${f(fimS)}</div>${lin}</div>`;
  }).join('');
  $('modal-inner').innerHTML = `<h3>📅 Cardápio do mês</h3>
    <p class="sub-p">${hoje.toLocaleDateString('pt-BR', { month:'long', year:'numeric' })} · ${M[X.modo] || ''}. Cada semana muda a escolha; a quantidade de cada dia aparece no cardápio do dia.</p>
    <div style="max-height:60vh;overflow-y:auto">${semanas}</div>
    <button class="btn btn-ghost btn-block" style="margin-top:10px" onclick="openNutri()">‹ Voltar</button>`;
  $('modal-back').classList.add('on');
}

// ---------- botões novos no cardápio ----------
mtGancho('openNutri', { depois(){
  try{
    const mi = $('modal-inner'); if(!mi || mi.querySelector('.av') || mi.querySelector('.av-apr') || !mi.querySelector('details.mealc')) return;
    const d = nutriDiaSel(), hoje = (typeof getDayIdx === 'function') ? getDayIdx() : 1; if(d < hoje) return;
    const pl = nutriMontarPlano(d); if(!pl || pl.erro) return;
    pl.refeicoes.forEach(m=>{
      const det = [...mi.querySelectorAll('details.mealc')].find(x=>(x.getAttribute('ontoggle')||'').includes("'" + m.chave + "'")); if(!det) return;
      const mb = det.querySelector('.mb'); if(!mb || mb.querySelector('.ger-acoes')) return;
      const g = (window.__gerUlt||{})[nutriKeyDia(d) + '|' + m.id] || {};
      let h = '<div class="ger-acoes">';
      if(g.trocas && g.trocas.length){ h += `<div class="ger-nota">🔁 Adaptado para você: ${g.trocas.map(([de, para])=>para ? `${escHtml(_gerCurto(para))} no lugar de ${escHtml(_gerCurto(de))}` : `sem ${escHtml(_gerCurto(de))}`).join(' · ')}</div>`; }
      if(g.soEu && g.soEu.length) h += `<div class="ger-nota">🙅 Só no seu prato: sem ${g.soEu.map(id=>escHtml(_gerCurto(id))).join(', ')}</div>`;
      if(g.fixa) h += `<div class="ger-nota">📅 Prato escolhido por você para este dia</div>`;
      if(m.compartilhada) h += `<button class="btn btn-ghost btn-block" style="margin-top:8px;padding:9px;font-size:13px" onclick="nutriSoEuAbrir('${m.id}')">🙅 Tirar algo só para mim</button>`;
      else h += `<button class="btn btn-ghost btn-block" style="margin-top:8px;padding:9px;font-size:13px" onclick="nutriDiasAbrir('${m.id}')">📅 Repetir em outros dias / trocar de dia</button>`;
      h += '</div>';
      const foot = mb.querySelector('.mfoot'); if(foot) foot.insertAdjacentHTML('afterend', h); else mb.insertAdjacentHTML('beforeend', h);
    });
    const lst = mi.querySelector('button[onclick="nutriListaCompras()"]');
    if(lst && !mi.querySelector('#ger-mes')) lst.insertAdjacentHTML('afterend', `<button class="btn btn-ghost btn-block" id="ger-mes" style="margin:0 0 8px" onclick="nutriMesAbrir()">📅 Cardápio do mês</button>`);
  }catch(e){ console.log('gerador (tela):', e); }
}});

// ---------- painel antigo "Ajustar plano" ↔ avaliação ----------
mtGancho('nutriSet', { antes(k, v){
  try{ const a = avalDe(); if(!a || !a.feita) return; const val = (v === true || v === 'true');
    if(k === 'objetivo' && AVAL_OBJ_PLANO[a.obj] !== v) a.obj = v;
    if(k === 'refeicoes'){ a.rotina = a.rotina || {}; a.rotina.refeicoes = parseInt(v, 10); }
    if(k === 'vegetariano'){ a.restr = a.restr || {}; if(val && a.restr.dieta === 'onivoro') a.restr.dieta = 'vegetariano'; if(!val) a.restr.dieta = 'onivoro'; }
    if(k === 'semLactose'){ a.restr = a.restr || {}; const l = a.restr.intol = a.restr.intol || []; const i = l.indexOf('lactose'); if(val && i < 0) l.push('lactose'); if(!val && i >= 0) l.splice(i, 1); }
    if(k === 'semGluten'){ a.restr = a.restr || {}; const l = a.restr.intol = a.restr.intol || []; const i = l.indexOf('gluten'); if(val && i < 0) l.push('gluten'); if(!val && i >= 0) l.splice(i, 1); }
    if(k === 'economico') a.orc = val ? 'economico' : (a.orc === 'economico' ? 'intermediario' : a.orc);
    a.atualizada = Date.now(); _nutriGerLimpa();
  }catch(e){} } });

// ---------- casa: publica só a lista do que o prato compartilhado não pode ter ----------
function _gerPublicavel(){
  const a = avalDe(); if(!a || !a.feita || a.bloqueio) return { sx:[], sn:[], vg:false };
  const C = _gerCtxPessoal();
  // só alimentos que aparecem em algum prato (lista curta; não revela o motivo)
  const usados = new Set(); NUTRI_REFEICOES.forEach(r=>[...(r.opcoes||[]), ...(r.veg||[])].forEach(op=>op.i.forEach(([id])=>usados.add(id))));
  const sx = [...C.H].filter(id=>usados.has(id)).sort(), sn = [...C.S].filter(id=>usados.has(id)).sort();
  return { sx, sn, vg: (a.restr||{}).dieta === 'vegano' };
}
(function(){
  const _mp = window._famMeuPerfil; if(typeof _mp !== 'function') return;
  window._famMeuPerfil = function(){ const o = _mp.apply(this, arguments); try{ const p = _gerPublicavel(); o.sx = p.sx; o.sn = p.sn; if(p.vg) o.vg = true; }catch(e){} return o; };
  try{ _famMeuPerfil = window._famMeuPerfil; }catch(e){}
})();
// famEnviar compara só alguns campos: se sx/sn mudaram, força o envio
const _famEnviarB94 = window.famEnviar;
famEnviar = window.famEnviar = function(){
  try{
    if(famAtiva()){
      const c = famCache(), uid = _famUid(); const ant = (c.perfis||{})[uid];
      const p = _gerPublicavel(); const J = x=>JSON.stringify(x || []);
      if(ant && (J(ant.sx) !== J(p.sx) || J(ant.sn) !== J(p.sn) || !!ant.vg !== !!p.vg)){ delete c.perfis[uid]; }
      // administrador: orçamento e modo do prato do grupo seguem a avaliação dele
      if(famSouAdm()){ const a = avalDe(); const cf = c.config || {}; const campos = {};
        const modo = a && a.feita && a.pratica && a.pratica.modo; const orc = a && a.feita && a.orc;
        if(modo && cf.modo !== modo){ campos['config.modo'] = modo; cf.modo = modo; }
        if(orc && cf.orc !== orc){ campos['config.orc'] = orc; cf.orc = orc; }
        if(Object.keys(campos).length){ c.config = cf; _famGuardaCache(c); _famAtualiza(campos); } }
    }
  }catch(e){ console.log('casa (sx):', e); }
  return _famEnviarB94.apply(this, arguments);
};
// mudança de sx/sn/vg de alguém muda o prato compartilhado: redesenha
const _famRestrB94 = _famRestricoesMudaram;
_famRestricoesMudaram = function(doc, ant){
  if(_famRestrB94(doc, ant)) return true;
  const r = d=>Object.keys((d && d.perfis) || {}).sort().map(u=>{ const p = d.perfis[u] || {}; return u + ':' + JSON.stringify([p.sx||[], p.sn||[], !!p.vg]); }).join('|');
  const mudou = r(doc) !== r(ant); if(mudou) _nutriGerLimpa(); return mudou;
};
mtGancho('saveData', { depois(){ try{ _gerCacheK = ''; }catch(e){} } });

// ---------- troca de alimento (parte 59): grupos novos, respeita a avaliação; a lista de compras acompanha ----------
const GER_SUB_CAT = { proteina:'proteinas', carbo:'carbo', leguminosa:'graos', fruta:'frutas', vegetal:'verduras', laticinio:'lat', gordura:'outros' };
subCandidatos = window.subCandidatos = function(mid, fid, q0){
  const g = _gerGrupoDe(fid); const G = GER_GRUPOS[g]; if(!G) return { cat:null, lista:[] };
  const X = _gerCtxPessoal(); const fora = window.NUTRI_FORA_IDS || new Set();
  const o = _subMacros(fid, q0); const ci = G.ci || 1;
  const alvoNut = ci === 1 ? o.kcal : [0, 0, o.p, o.c, o.g][ci];
  const lista = [...new Set([...(_gerLeve(mid) ? G.leve : G.prato), ...(_gerLeve(mid) ? [] : G.leve)])];
  const out = [];
  lista.forEach(id=>{
    if(id === fid || X.H.has(id) || fora.has(id) || !NUTRI_ALIMENTOS[id]) return;
    const f = NUTRI_ALIMENTOS[id]; const por = ci === 0 ? f[1] : f[ci]; if(!por || por <= 0) return;
    const gramas = ci === 0 ? o.gramas : alvoNut / por * 100; const qB = f[5] ? gramas / f[5] : gramas;
    if(!isFinite(qB) || qB <= 0) return;
    const q = _subArredonda(id, qB); const s = _subMacros(id, q);
    if(!f[5] && s.gramas > Math.max(400, o.gramas*3)) return;
    if(f[5] && q > 4) return;
    const dk = s.kcal - o.kcal, tolK = Math.max(25, o.kcal*0.2);
    if(ci !== 0 && Math.abs(dk) > tolK) return;
    if(g === 'proteina' && Math.abs(s.g - o.g) > Math.max(6, o.g*0.8)) return;
    if((g === 'fruta' || g === 'carbo') && Math.abs(s.p - o.p) > Math.max(6, o.p)) return;
    let pena = Math.abs(dk)/Math.max(1, o.kcal) + Math.abs(s.p - o.p)/40 + Math.abs(s.g - o.g)/25 + Math.abs(s.c - o.c)/80;
    if(X.S.has(id)) pena += 2; if(X.R.has(id)) pena += 0.6; if(X.L.has(id)) pena -= 0.4;
    out.push({ id, q, s, dk, pena });
  });
  out.sort((a,b)=>a.pena - b.pena);
  return { cat: GER_SUB_CAT[g] || null, lista: out.slice(0, 5), o };
};
mtGancho('subAbrir', { depois(){ try{ const mi = $('modal-inner'); if(!mi) return; mi.querySelectorAll('.sub-mini').forEach(p=>{ p.innerHTML = p.innerHTML.replace('O cardápio e a lista de compras continuam iguais.', 'O cardápio dos outros dias continua igual; a lista de compras já conta a troca.'); }); }catch(e){} } });

(function(){ if(document.getElementById('rc17-ger-css')) return; const s = document.createElement('style'); s.id = 'rc17-ger-css';
  s.textContent = `.ger-acoes{margin-top:6px}.ger-nota{font-size:11.5px;color:var(--text-dim);line-height:1.45;margin-top:6px}`;
  document.head.appendChild(s); })();
Object.assign(window, { nutriGerEscolhe, nutriDiasAbrir, nutriDiasRepetir, nutriDiasTrocar, nutriDiasLimpa, nutriSoEuAbrir, nutriSoEu, nutriMesAbrir, _nutriGerLimpa });

// "Trocas equivalentes" do plano: sem o que a pessoa nunca pode comer
const _nutriEquivB94 = window.nutriEquivalencias;
nutriEquivalencias = window.nutriEquivalencias = function(){
  const L = _nutriEquivB94.apply(this, arguments);
  try{ const H = _gerCtxPessoal().H; const nomes = [...H].map(id=>NUTRI_ALIMENTOS[id] && NUTRI_ALIMENTOS[id][0] + ':').filter(Boolean);
    L.forEach(g=>{ g.l = g.l.filter(x=>!nomes.some(n=>x.startsWith(n))); }); }catch(e){}
  return L;
};
