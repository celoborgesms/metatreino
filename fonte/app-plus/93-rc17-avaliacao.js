// =====================================================================
// 93. RC 17 — Avaliação nutricional inicial (Alimentação Premium)
// =====================================================================
// • Gratuito: continua vendo a apresentação do Premium (parte 36), nada muda.
// • Premium SEM avaliação: abre a apresentação "Uma alimentação que acompanha sua rotina." e o botão
//   "Começar avaliação". O cardápio só aparece depois da avaliação. Feita uma vez, não pergunta de novo:
//   dá para atualizar uma parte (Minha avaliação → Editar) sem perder o resto.
// • Reaproveita o perfil (peso e data da última atualização, altura, idade pela data de nascimento, sexo,
//   objetivo, modalidade e frequência de treino): mostra um resumo para confirmar ou corrigir e pergunta só
//   o que falta. Nada é presumido: o que a pessoa não informou fica "não informado".
// • Consentimento: usar os dados do perfil depende de a pessoa autorizar. Sem autorização, ela digita os
//   números só para a alimentação (ficam na avaliação, o perfil não muda).
// • Segurança: condições de saúde (diabetes, doença renal, transtorno alimentar etc.), gestação,
//   amamentação ou alergia alimentar grave → NÃO há cardápio nem meta de calorias automáticos. Fica só a
//   organização (horários, água, anotar o que comeu) e a orientação de procurar nutricionista/médico.
//   Menores de 18 anos: sem plano (como antes).
// • Tudo fica em state.nutriAval (documento da própria pessoa). Nada da avaliação vai para o grupo da casa:
//   o grupo recebe só a lista de alimentos que o prato compartilhado não pode ter (parte 94), sem motivo.

const AVAL_VERSAO = 1;
const AVAL_OBJ = { emagrecer:'🔥 Emagrecer', massa:'💪 Ganhar massa muscular', manter:'⚖️ Manter o peso', recomposicao:'🔁 Perder gordura e ganhar músculo', performance:'🏃 Render mais nos treinos', saude:'💚 Comer melhor / saúde' };
const AVAL_OBJ_PLANO = { emagrecer:'emagrecer', massa:'massa', manter:'manter', recomposicao:'manter', performance:'manter', saude:'manter' };
const AVAL_OBJ2 = { energia:'Mais energia no dia', saciedade:'Sentir menos fome', organizacao:'Organizar as refeições', economia:'Gastar menos com comida', praticidade:'Cozinhar menos', doces:'Comer menos doce', intestino:'Intestino mais regular', sono:'Comer melhor à noite' };
const AVAL_GRUPOS = [
  ['ave','🍗 Frango e aves'], ['bovina','🥩 Carne bovina'], ['suina','🥓 Porco e embutidos'], ['peixe','🐟 Peixes'], ['mar','🦐 Frutos do mar'],
  ['ovos','🥚 Ovos'], ['laticinios','🥛 Leite e derivados'], ['arrozfeijao','🍚 Arroz e feijão'], ['folhas','🥬 Verduras (folhas)'],
  ['legumes','🥕 Legumes'], ['frutas','🍌 Frutas']
];
const AVAL_PREF = { gosto:['✓','Gosto'], naogosto:['✗','Não gosto'], evito:['!','Evito'], nunca:['⊘','Nunca como'] };   // símbolos simples (o app troca emojis por ícones)
const AVAL_ALERGIAS = { leite:'Leite (proteína do leite)', ovo:'Ovo', amendoim:'Amendoim', castanha:'Castanhas e nozes', soja:'Soja', gluten:'Trigo / glúten', peixe:'Peixe', mar:'Frutos do mar', outra:'Outra' };
const AVAL_SAUDE = { diabetes:'Diabetes ou pré-diabetes', renal:'Doença nos rins', hipertensao:'Pressão alta', colesterol:'Colesterol ou triglicerídeos altos', figado:'Doença no fígado', coracao:'Doença do coração', tca:'Transtorno alimentar (atual ou passado)', bariatrica:'Cirurgia bariátrica', cancer:'Câncer em tratamento', gastro:'Doença intestinal ou do estômago (ex.: Crohn, gastrite forte)', outra:'Outra condição acompanhada por médico' };
const AVAL_BEBIDAS = { cafe:'☕ Café', cha:'🍵 Chá', suconat:'🍊 Suco natural', sucocx:'🧃 Suco de caixinha / pó', refri:'🥤 Refrigerante', refrizero:'🥤 Refrigerante zero', leite:'🥛 Leite / achocolatado', alcool:'🍺 Bebida alcoólica', energetico:'⚡ Energético', aguacoco:'🥥 Água de coco' };
const AVAL_FREQ = { nunca:'Nunca', raro:'Às vezes', semana:'Algumas vezes na semana', dia:'Todo dia' };
const AVAL_DIFIC = { tempo:'Falta de tempo', doce:'Vontade de doce', noite:'Fome à noite', fora:'Comer fora', dinheiro:'Dinheiro', organizacao:'Organização', beliscar:'Beliscar entre as refeições', rotina:'Rotina que muda muito', nenhuma:'Nenhuma em especial' };
const AVAL_FRUTAS = ['banana','maca','laranja','tangerina','mamao','abacaxi','manga','goiaba','melancia','melao','morango','uva','pera','kiwi','ameixa','abacate'];
const AVAL_VEG = ['salada','tomate','cenoura','brocolis','abobrinha','abobora','chuchu','beterraba','pepino','berinjela','couve','espinafre','repolho','vagem','legumes'];
const AVAL_SLOTS = { 2:['almoco','jantar'], 3:['cafe','almoco','jantar'], 4:['cafe','almoco','lanche2','jantar'], 5:['cafe','lanche1','almoco','lanche2','jantar'], 6:['cafe','lanche1','almoco','lanche2','jantar','ceia'] };
const AVAL_SLOT_NOME = { cafe:'Café da manhã', lanche1:'Lanche da manhã', almoco:'Almoço', lanche2:'Lanche da tarde', jantar:'Jantar', ceia:'Ceia' };

// ---------- leitura ----------
function avalDe(){ return state && state.nutriAval || null; }
function avalFeita(){ const a = avalDe(); return !!(a && a.feita); }
function avalBloqueio(){ const a = avalDe(); return a && a.feita ? (a.bloqueio || null) : null; }
function _avalNovo(){ return { v:AVAL_VERSAO, feita:null, consent:null, usaPerfil:true, dados:{}, obj:null, obj2:[], restr:{ alergias:[], alergiaGrave:false, alergiaOutra:'', intol:[], dieta:'onivoro', proibidos:[], saude:[], gest:'nao' }, pref:{ grupos:{}, ids:{} }, bebidas:{}, rotina:{}, pratica:{}, orc:null, extras:{ sempreTem:[], incluir:[], reduzir:[], dific:'', obs:'' } }; }
function _avalClone(o){ return JSON.parse(JSON.stringify(o)); }
function _hmMin(h){ const m = /^(\d{1,2}):(\d{2})$/.exec(h||''); return m ? (+m[1])*60 + (+m[2]) : null; }
function _minHm(m){ m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m/60)).padStart(2,'0') + ':' + String(m%60).padStart(2,'0'); }
function _arred15(m){ return Math.round(m/15)*15; }

// preferência efetiva de um alimento (o específico vale mais que o grupo)
function avalGrupoDe(id){
  if(['arroz','arrozint','feijao','feijaopreto'].includes(id) || /^t(1|3|5|561|567|563|565|569|571|573)$/.test(id)) return 'arrozfeijao';
  const c = nutriCatDe(id);
  if(c === 'aves') return 'ave'; if(c === 'bovina') return 'bovina'; if(c === 'suina') return 'suina';
  if(c === 'peixes') return nutriTem(id, 'mar') ? 'mar' : 'peixe';
  if(c === 'ovos') return 'ovos'; if(c === 'laticinios') return 'laticinios'; if(c === 'folhas') return 'folhas';
  if(c === 'legumes') return 'legumes'; if(c === 'frutas') return 'frutas';
  return null;
}
function avalPrefDe(id, a){
  a = a || avalDe(); if(!a || !a.pref) return '';
  const p = a.pref.ids && a.pref.ids[id]; if(p) return p;
  const g = avalGrupoDe(id); return (g && a.pref.grupos && a.pref.grupos[g]) || '';
}
// conjuntos usados pelo gerador: H = nunca pode aparecer; S = não gosta; R = evita; L = gosta / quer incluir
function avalConjuntos(a){
  a = a || avalDe();
  const H = new Set(), S = new Set(), R = new Set(), L = new Set();
  if(!a) return { H, S, R, L, vazio:true };
  const r = a.restr || {};
  const alerg = new Set([...(r.alergias||[]), ...(r.intol||[]).filter(x=>x==='celiaca').map(()=>'gluten')]);
  Object.keys(NUTRI_ALIMENTOS).forEach(id=>{
    const p = avalPrefDe(id, a);
    if(p === 'nunca') H.add(id); else if(p === 'naogosto') S.add(id); else if(p === 'evito') R.add(id); else if(p === 'gosto') L.add(id);
    alerg.forEach(t=>{ if(nutriTem(id, t)) H.add(id); });
    if(r.dieta === 'vegetariano' && nutriAnimal(id)) H.add(id);
    if(r.dieta === 'vegano' && (nutriAnimal(id) || nutriTem(id, 'ovo') || nutriTem(id, 'leite') || nutriTem(id, 'mel'))) H.add(id);
    if((r.intol||[]).includes('lactose') && NUTRI_LACTOSE.includes(id)) H.add(id);
    if((r.intol||[]).includes('gluten') && NUTRI_GLUTEN.includes(id)) H.add(id);
  });
  (r.proibidos||[]).forEach(id=>H.add(id));
  const ex = a.extras || {};
  (ex.incluir||[]).forEach(id=>{ if(!H.has(id)) L.add(id); });
  (ex.reduzir||[]).forEach(id=>{ if(!H.has(id)) R.add(id); });
  H.forEach(id=>{ S.delete(id); R.delete(id); L.delete(id); });
  return { H, S, R, L };
}
// sinal para bloquear o plano automático
function avalPrecisaProfissional(a){
  a = a || avalDe(); if(!a) return null; const r = a.restr || {};
  if((r.saude||[]).length) return 'saude';
  if(r.gest === 'gestante' || r.gest === 'amamentando') return 'gestacao';
  if(r.alergiaGrave) return 'alergia';
  return null;
}

// ---------- dados do perfil (com consentimento) ----------
function _avalUltimoPeso(){
  try{ const w = (state.weights||[]).filter(x=>x && x.weight > 0).sort((a,b)=>a.date-b.date); const u = w[w.length-1]; return u ? { kg:u.weight, em:u.date } : null; }catch(e){ return null; }
}
function _avalIdade(p){ try{ if(p.birth && typeof ageFromBirth === 'function'){ const i = ageFromBirth(p.birth); if(i) return i; } }catch(e){} const i = parseInt(p.age, 10); return isFinite(i) && i > 0 ? i : null; }
function avalPerfil(){
  const p = (state.user && state.user.profile) || {};
  const up = _avalUltimoPeso();
  const peso = parseFloat(p.currentWeight) || null;
  const lift = !!(state.modules && state.modules.lift && state.modules.lift.plan), run = !!(state.modules && state.modules.run && state.modules.run.plan);
  let dias = 0; try{ dias = nutriDiasTreino().size; }catch(e){}
  return { peso, pesoEm: (up && peso && Math.abs(up.kg - peso) < 0.05) ? up.em : null, alt: parseFloat(p.height) || null, idade: _avalIdade(p), nasc: p.birth || null,
    sexo: p.sex === 'f' ? 'f' : p.sex === 'm' ? 'm' : null, goal: p.goal || null, lift, run, dias };
}
const _nutriDadosB93 = window.nutriDados;
window.nutriDados = function(){
  const a = avalDe();
  if(a && a.feita && a.usaPerfil === false && a.dados){
    const d = a.dados;
    return { p:(state.user && state.user.profile) || {}, peso: parseFloat(d.peso), alt: parseFloat(d.alt), idade: parseInt(d.idade, 10), sexo: d.sexo === 'f' ? 'f' : d.sexo === 'm' ? 'm' : null };
  }
  return _nutriDadosB93.apply(this, arguments);
};
// com condição de saúde / gestação / alergia grave: sem meta automática
const _nutriCalcularB93 = window.nutriCalcular;
window.nutriCalcular = function(){
  try{ if(avalBloqueio() === 'clinico') return { erro:'clinico' }; }catch(e){}
  return _nutriCalcularB93.apply(this, arguments);
};

// ---------- etapas ----------
function _avalEtapas(R){
  const L = ['perfil','objetivo','restricoes'];
  if(R && avalPrecisaProfissional(R)) return L.concat(['fim']);
  return L.concat(['preferencias','alimentos','frutasveg','bebidas','rotina','praticidade','orcamento','extras','fim']);
}
const AVAL_TIT = { perfil:'Seus dados', objetivo:'Objetivo', restricoes:'Saúde e restrições', preferencias:'O que você gosta', alimentos:'Alimentos específicos', frutasveg:'Frutas, verduras e legumes', bebidas:'Bebidas', rotina:'Rotina e horários', praticidade:'Praticidade', orcamento:'Orçamento', extras:'Para fechar', fim:'Revisão' };

function avalApresentacao(){
  window.__nutriAberto = true;
  const a = avalDe();
  const continuar = a && a.rasc && !a.feita;
  $('modal-inner').innerHTML = `<div class="av-apr">
    <div class="av-apr-ico">🥗</div>
    <h3 class="av-apr-tit">Uma alimentação que acompanha sua rotina.</h3>
    <p class="av-apr-p">Antes de montar o seu cardápio, uma avaliação rápida: o que você gosta, o que não come, seus horários, quanto tempo tem para cozinhar e quanto quer gastar.</p>
    <ul class="av-apr-l">
      <li><b>Usa o que já está no seu perfil</b> (peso, altura, idade, treinos). Você confirma ou corrige.</li>
      <li><b>Respeita</b> alergias, restrições e o que você nunca come.</li>
      <li><b>Do seu jeito:</b> a mesma marmita na semana, 2 ou 3 opções alternando ou variedade todo dia.</li>
      <li><b>Lista de compras</b> que acompanha as trocas que você fizer.</li>
    </ul>
    <p class="av-apr-mini">Leva uns 4 minutos. Dá para parar e continuar depois. As respostas de saúde ficam só na sua conta.</p>
    <p class="av-apr-mini">O plano é uma orientação geral para pessoas saudáveis e não substitui nutricionista ou médico.</p>
    <button class="btn btn-primary btn-block" style="margin-top:12px" onclick="avalComecar()">${continuar ? 'Continuar avaliação' : 'Começar avaliação'}</button>
    <button class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Agora não</button>
  </div>`;
  $('modal-back').classList.add('on');
}
function avalComecar(){
  const a = state.nutriAval = state.nutriAval || _avalNovo();
  window.__avalR = _avalClone(a.rasc || (a.feita ? _avalCorpo(a) : _avalCorpo(_avalNovo())));
  window.__avalEd = null;
  const et = _avalEtapas(window.__avalR); const i = Math.max(0, et.indexOf(a.rascEtapa || 'perfil'));
  avalIr(i);
}
function _avalCorpo(a){ const o = _avalClone(a); delete o.rasc; delete o.rascEtapa; delete o.feita; delete o.bloqueio; return o; }
function avalEditar(etapa){
  const a = avalDe(); if(!a) return avalComecar();
  window.__avalR = _avalCorpo(a); window.__avalEd = etapa;
  window.__avalR.consentOk = !!a.consent;
  _avalRender(etapa);
}
function avalIr(i){
  const R = window.__avalR; const et = _avalEtapas(R);
  i = Math.max(0, Math.min(et.length - 1, i));
  window.__avalI = i; _avalRender(et[i]);
}
function _avalGuardaRasc(etapa){
  const a = state.nutriAval = state.nutriAval || _avalNovo();
  if(window.__avalEd) return;
  a.rasc = _avalClone(window.__avalR); a.rascEtapa = etapa; saveData();
}
// valida a etapa e avança
function avalAvancar(){
  const R = window.__avalR; const et = _avalEtapas(R); const etapa = window.__avalEd || et[window.__avalI];
  const erro = _avalValida(etapa, R); if(erro){ toast(erro); return; }
  if(etapa === 'perfil') _avalGravaPerfil(R);
  if(window.__avalEd){ _avalSalvaEdicao(); return; }
  const et2 = _avalEtapas(R); const i = et2.indexOf(etapa) + 1;
  _avalGuardaRasc(et2[i] || etapa);
  avalIr(i);
}
function avalVoltar(){
  if(window.__avalEd){ window.__avalEd = null; return openNutri(); }
  if(window.__avalI <= 0){ _avalGuardaRasc('perfil'); return avalApresentacao(); }
  avalIr(window.__avalI - 1);
}
function _avalValida(etapa, R){
  const P = avalPerfil();
  if(etapa === 'perfil'){
    if(!R.consentOk && R.usaPerfil !== false) return 'Para usar os dados do seu perfil, marque a autorização (ou escolha digitar os dados aqui).';
    const d = R.usaPerfil === false ? (R.dados||{}) : Object.assign({}, { peso:P.peso, alt:P.alt, idade:P.idade, sexo:P.sexo }, R.corr||{});
    if(!(+d.peso >= 30 && +d.peso <= 250)) return 'Informe o peso (entre 30 e 250 kg).';
    if(!(+d.alt >= 120 && +d.alt <= 230)) return 'Informe a altura em centímetros (entre 120 e 230).';
    if(!(+d.idade >= 10 && +d.idade <= 100)) return 'Informe a data de nascimento ou a idade.';
    if(!d.sexo) return 'Informe o sexo (usado na conta do gasto de energia).';
    if(+d.idade < 18) return 'Para menores de 18 anos o app não monta plano alimentar: nessa fase a alimentação precisa de acompanhamento de nutricionista ou pediatra.';
  }
  if(etapa === 'objetivo' && !R.obj) return 'Escolha o objetivo principal.';
  if(etapa === 'restricoes' && !R.restr.dieta) return 'Escolha o tipo de alimentação.';
  if(etapa === 'rotina'){
    const r = R.rotina || {};
    if(!r.refeicoes) return 'Quantas refeições você costuma fazer por dia?';
    if(!r.turnos && (_hmMin(r.acorda) == null || _hmMin(r.dorme) == null)) return 'Informe a hora em que acorda e a hora em que dorme (ou marque que trabalha em turnos).';
  }
  if(etapa === 'praticidade' && !(R.pratica||{}).modo) return 'Escolha como prefere o cardápio da semana.';
  if(etapa === 'orcamento' && !R.orc) return 'Escolha o orçamento.';
  return null;
}
// perfil: com consentimento, correções vão para o perfil (peso entra no histórico com a data de hoje)
function _avalGravaPerfil(R){
  R.consent = R.consentOk ? (R.consent || Date.now()) : null;
  if(R.usaPerfil === false) return;
  const c = R.corr || {}; const p = state.user.profile = state.user.profile || {};
  if(c.peso != null && +c.peso !== +p.currentWeight){ const kg = Math.round(+c.peso*10)/10; state.weights = state.weights || []; state.weights.push({ date:Date.now(), weight:kg }); p.currentWeight = kg; }
  if(c.alt != null) p.height = Math.round(+c.alt);
  if(c.nasc){ p.birth = c.nasc; try{ const i = ageFromBirth(c.nasc); if(i) p.age = i; }catch(e){} }
  else if(c.idade != null && !p.birth) p.age = Math.round(+c.idade);
  if(c.sexo) p.sex = c.sexo;
  R.corr = {};
  saveData();
}
function _avalSalvaEdicao(){
  const a = state.nutriAval; const R = window.__avalR;
  const manter = { feita:a.feita, rasc:a.rasc, rascEtapa:a.rascEtapa };
  Object.keys(a).forEach(k=>delete a[k]); Object.assign(a, R, { feita:manter.feita || Date.now(), atualizada:Date.now() });
  if(manter.rasc) { /* rascunho antigo já não vale */ }
  window.__avalEd = null;
  avalAplica(); saveData(); toast('✅ Avaliação atualizada. O cardápio já usa as novas respostas.');
  openNutri();
}
function avalConcluir(){
  const R = window.__avalR; const a = state.nutriAval = state.nutriAval || _avalNovo();
  Object.keys(a).forEach(k=>delete a[k]); Object.assign(a, R, { v:AVAL_VERSAO, feita:Date.now() });
  avalAplica(); saveData();
  window.__avalR = null; window.__avalEd = null;
  toast(a.bloqueio ? 'Avaliação salva.' : '✅ Avaliação concluída. Seu cardápio está pronto.');
  openNutri();
}
// leva as respostas para a configuração que o resto do app já usa
function avalAplica(){
  const a = avalDe(); if(!a) return; const n = nutriConfig();
  a.bloqueio = avalPrecisaProfissional(a) ? 'clinico' : null;
  if(a.obj) n.objetivo = AVAL_OBJ_PLANO[a.obj] || 'manter';
  const r = a.restr || {};
  n.vegetariano = r.dieta === 'vegetariano' || r.dieta === 'vegano';
  n.semLactose = (r.intol||[]).includes('lactose') || (r.alergias||[]).includes('leite') || r.dieta === 'vegano';
  n.semGluten = (r.intol||[]).includes('gluten') || (r.intol||[]).includes('celiaca') || (r.alergias||[]).includes('gluten');
  if(a.orc) n.economico = a.orc === 'economico';
  const q = (a.rotina||{}).refeicoes; if(q) n.refeicoes = q === 'varia' ? 4 : Math.min(6, Math.max(2, +q || 5));
  try{ if(typeof _nutriGerLimpa === 'function') _nutriGerLimpa(); }catch(e){}
}

// ---------- desenho das etapas ----------
function _avalRender(etapa){
  const R = window.__avalR; const et = _avalEtapas(R); const ed = !!window.__avalEd;
  const i = ed ? et.indexOf(etapa) : window.__avalI; const tot = et.length;
  const corpo = (AVAL_CORPO[etapa] || (()=>''))(R);
  const pct = Math.round((i + 1) / tot * 100);
  const fim = etapa === 'fim';
  $('modal-inner').innerHTML = `<div class="av" data-etapa="${etapa}">
    ${ed ? `<div class="av-ed">Editando: ${AVAL_TIT[etapa]}</div>` : `<div class="av-prog"><div class="av-prog-t"><span>Etapa ${i+1} de ${tot}</span><span>${AVAL_TIT[etapa]}</span></div><div class="av-bar"><i style="width:${pct}%"></i></div></div>`}
    <h3 class="av-tit">${AVAL_TIT[etapa]}</h3>
    <div class="av-corpo">${corpo}</div>
    <div class="av-pe">
      <button class="btn btn-ghost" onclick="avalVoltar()">${ed ? 'Cancelar' : '‹ Voltar'}</button>
      ${fim ? `<button class="btn btn-primary" onclick="avalConcluir()">${avalPrecisaProfissional(R) ? 'Salvar' : 'Montar meu cardápio'}</button>` : `<button class="btn btn-primary" onclick="avalAvancar()">${ed ? 'Salvar' : 'Continuar ›'}</button>`}
    </div></div>`;
  $('modal-back').classList.add('on');
  try{ const mi = $('modal-inner'); if(mi) mi.scrollTop = 0; }catch(e){}
}
function _avalRe(){ const R = window.__avalR; const et = _avalEtapas(R); const etapa = window.__avalEd || et[window.__avalI];
  const mi = $('modal-inner'); const y = mi ? mi.scrollTop : 0; _avalRender(etapa); if(mi) mi.scrollTop = y; }
// alterações simples: caminho "a.b.c"
function avalSet(cam, v, sem){
  const R = window.__avalR; const k = cam.split('.'); let o = R;
  for(let j=0; j<k.length-1; j++){ o[k[j]] = o[k[j]] || {}; o = o[k[j]]; }
  o[k[k.length-1]] = v;
  if(!sem) _avalRe();
}
function avalAlterna(cam, v){
  const R = window.__avalR; const k = cam.split('.'); let o = R;
  for(let j=0; j<k.length-1; j++){ o[k[j]] = o[k[j]] || {}; o = o[k[j]]; }
  const l = o[k[k.length-1]] = Array.isArray(o[k[k.length-1]]) ? o[k[k.length-1]] : [];
  const p = l.indexOf(v); if(p >= 0) l.splice(p, 1); else l.push(v);
  _avalRe();
}
const _avBtn = (on, txt, oc, cls)=>`<button type="button" class="av-op ${on ? 'on' : ''} ${cls||''}" onclick="${oc}">${txt}</button>`;
const _avAt = s=>String(s).replace(/'/g, "\\'");

const AVAL_CORPO = {
  perfil(R){
    const P = avalPerfil(); const c = R.corr || {};
    const usa = R.usaPerfil !== false;
    const linha = (rot, val, campo, input)=>{
      const falta = val == null || val === '';
      const abre = falta || c['_' + campo];
      return `<div class="av-lin"><span class="av-lin-r">${rot}</span>${abre ? input : `<span class="av-lin-v">${val}</span><button class="av-mini" onclick="avalSet('corr._${campo}',true)">corrigir</button>`}${falta ? '<span class="av-falta">falta</span>' : ''}</div>`;
    };
    const num = (campo, v, ph, st)=>`<input class="input av-in" type="number" inputmode="decimal" step="${st||1}" placeholder="${ph}" value="${v != null ? v : ''}" onchange="avalSet('corr.${campo}', this.value === '' ? null : +this.value.replace(',','.'), true)">`;
    const sexoSel = cur=>`<span class="av-seg">${_avBtn(cur==='m','Masculino',"avalSet('corr.sexo','m')")}${_avBtn(cur==='f','Feminino',"avalSet('corr.sexo','f')")}</span>`;
    const dtPeso = P.pesoEm ? `atualizado em ${new Date(P.pesoEm).toLocaleDateString('pt-BR')}` : 'sem data registrada';
    const modal = [P.lift ? 'Musculação' : '', P.run ? 'Corrida' : ''].filter(Boolean).join(' + ') || 'nenhum plano de treino';
    const goalTxt = ({ emagrecer:'Emagrecer', massa:'Ganhar massa', forca:'Força', tonificar:'Definir', condicionamento:'Condicionamento', saude:'Saúde' })[P.goal] || null;
    if(!usa){
      const d = R.dados || {};
      const ni = (campo, ph, st)=>`<input class="input av-in" type="number" inputmode="decimal" step="${st||1}" placeholder="${ph}" value="${d[campo] != null ? d[campo] : ''}" onchange="avalSet('dados.${campo}', this.value === '' ? null : +this.value.replace(',','.'), true)">`;
      return `<p class="av-p">Tudo bem. Digite os dados só para a alimentação; seu perfil não muda.</p>
        <div class="av-lin"><span class="av-lin-r">Peso (kg)</span>${ni('peso','ex.: 72,5',0.1)}</div>
        <div class="av-lin"><span class="av-lin-r">Altura (cm)</span>${ni('alt','ex.: 170')}</div>
        <div class="av-lin"><span class="av-lin-r">Idade</span>${ni('idade','anos')}</div>
        <div class="av-lin"><span class="av-lin-r">Sexo</span><span class="av-seg">${_avBtn(d.sexo==='m','Masculino',"avalSet('dados.sexo','m')")}${_avBtn(d.sexo==='f','Feminino',"avalSet('dados.sexo','f')")}</span></div>
        <button class="av-link" onclick="avalSet('usaPerfil',true)">Prefiro usar os dados do perfil</button>`;
    }
    const idadeTxt = P.idade ? `${P.idade} anos${P.nasc ? '' : ' (sem data de nascimento)'}` : null;
    return `<p class="av-p">Isto é o que o seu perfil já tem. Confira e corrija o que estiver diferente.</p>
      ${linha('Peso', P.peso ? `${String(c.peso != null ? c.peso : P.peso).replace('.', ',')} kg <small>${c.peso != null ? 'novo' : dtPeso}</small>` : null, 'peso', num('peso', c.peso != null ? c.peso : P.peso, 'kg', 0.1))}
      ${linha('Altura', P.alt ? `${c.alt || P.alt} cm` : null, 'alt', num('alt', c.alt || P.alt, 'cm'))}
      ${linha('Idade', idadeTxt, 'idade', `<input class="input av-in" type="date" value="${c.nasc || P.nasc || ''}" onchange="avalSet('corr.nasc', this.value || null, true); try{ avalSet('corr.idade', ageFromBirth(this.value), true); }catch(e){}">`)}
      ${linha('Sexo', P.sexo ? (P.sexo === 'f' ? 'Feminino' : 'Masculino') : null, 'sexo', sexoSel(c.sexo || P.sexo))}
      <div class="av-lin"><span class="av-lin-r">Objetivo no perfil</span><span class="av-lin-v">${goalTxt || 'não informado'}</span></div>
      <div class="av-lin"><span class="av-lin-r">Treino</span><span class="av-lin-v">${modal}${P.dias ? ` · ${P.dias} ${P.dias === 1 ? 'dia' : 'dias'}/semana` : ''}</span></div>
      <p class="av-mini">Modalidade e dias vêm do seu plano de treino (mude na aba Treinos).</p>
      <label class="av-check"><input type="checkbox" ${R.consentOk ? 'checked' : ''} onchange="avalSet('consentOk', this.checked, true)"> Autorizo usar estes dados do meu perfil para calcular o plano alimentar. Correções feitas aqui atualizam o perfil.</label>
      <button class="av-link" onclick="avalSet('usaPerfil',false)">Não quero usar o perfil: digitar os dados aqui</button>`;
  },
  objetivo(R){
    return `<p class="av-p">Qual é o objetivo principal agora?</p>
      <div class="av-col">${Object.entries(AVAL_OBJ).map(([k,t])=>_avBtn(R.obj===k, t, `avalSet('obj','${k}')`)).join('')}</div>
      ${R.obj === 'emagrecer' ? '<p class="av-mini">O déficit é moderado (cerca de 20%) e nunca fica abaixo de um mínimo seguro. Sem promessas de quilos por semana.</p>' : ''}
      <p class="av-p" style="margin-top:14px">Algo mais que importa para você? <small>(opcional, pode marcar vários)</small></p>
      <div class="av-chips">${Object.entries(AVAL_OBJ2).map(([k,t])=>_avBtn((R.obj2||[]).includes(k), t, `avalAlterna('obj2','${k}')`, 'chip')).join('')}</div>`;
  },
  restricoes(R){
    const r = R.restr = R.restr || {}; const P = avalPerfil(); const sexo = R.usaPerfil === false ? (R.dados||{}).sexo : ((R.corr||{}).sexo || P.sexo);
    const alerta = avalPrecisaProfissional(R);
    return `<p class="av-p">Tipo de alimentação</p>
      <div class="av-seg3">${_avBtn(r.dieta==='onivoro','Como de tudo',"avalSet('restr.dieta','onivoro')")}${_avBtn(r.dieta==='vegetariano','Vegetariana',"avalSet('restr.dieta','vegetariano')")}${_avBtn(r.dieta==='vegano','Vegana',"avalSet('restr.dieta','vegano')")}</div>
      ${r.dieta==='vegetariano' ? '<p class="av-mini">Vegetariana: sem carnes, aves, peixes e frutos do mar; ovos e laticínios liberados.</p>' : r.dieta==='vegano' ? '<p class="av-mini">Vegana: sem nenhum alimento de origem animal (também ovos, leite e mel). Vale conversar com um profissional sobre vitamina B12.</p>' : ''}
      <p class="av-p">Alergia alimentar <small>(diagnosticada ou que você já percebeu)</small></p>
      <div class="av-chips">${Object.entries(AVAL_ALERGIAS).map(([k,t])=>_avBtn((r.alergias||[]).includes(k), t, `avalAlterna('restr.alergias','${k}')`, 'chip')).join('')}</div>
      ${(r.alergias||[]).includes('outra') ? `<input class="input" style="margin-top:6px" placeholder="Qual? (depois marque os alimentos em 'Nunca como')" value="${escHtml(r.alergiaOutra||'')}" onchange="avalSet('restr.alergiaOutra', this.value, true)">` : ''}
      ${(r.alergias||[]).length ? `<label class="av-check"><input type="checkbox" ${r.alergiaGrave ? 'checked' : ''} onchange="avalSet('restr.alergiaGrave', this.checked)"> Alguma é grave: já tive falta de ar, inchaço no rosto ou na garganta, precisei de pronto-socorro ou tenho caneta de adrenalina.</label>` : ''}
      <p class="av-p">Intolerância</p>
      <div class="av-chips">${_avBtn((r.intol||[]).includes('lactose'),'Lactose',"avalAlterna('restr.intol','lactose')",'chip')}${_avBtn((r.intol||[]).includes('gluten'),'Glúten (sensibilidade)',"avalAlterna('restr.intol','gluten')",'chip')}${_avBtn((r.intol||[]).includes('celiaca'),'Doença celíaca',"avalAlterna('restr.intol','celiaca')",'chip')}</div>
      ${(r.intol||[]).includes('celiaca') ? '<p class="av-mini">O cardápio fica sem trigo, centeio, cevada e aveia comum, mas o app não garante ausência de traços: confira sempre os rótulos e siga o seu médico.</p>' : ''}
      <p class="av-p">Condições de saúde <small>(acompanhadas por médico)</small></p>
      <div class="av-chips">${Object.entries(AVAL_SAUDE).map(([k,t])=>_avBtn((r.saude||[]).includes(k), t, `avalAlterna('restr.saude','${k}')`, 'chip')).join('')}</div>
      ${sexo === 'f' ? `<p class="av-p">Gestação ou amamentação</p><div class="av-seg3">${_avBtn(r.gest==='nao' || !r.gest,'Não',"avalSet('restr.gest','nao')")}${_avBtn(r.gest==='gestante','Estou grávida',"avalSet('restr.gest','gestante')")}${_avBtn(r.gest==='amamentando','Amamentando',"avalSet('restr.gest','amamentando')")}</div>` : ''}
      ${alerta ? `<div class="av-aviso">🩺 ${alerta === 'saude' ? 'Com essa condição de saúde' : alerta === 'gestacao' ? 'Na gestação e na amamentação' : 'Com alergia alimentar grave'}, a alimentação precisa ser montada por um <b>nutricionista</b> junto com o seu médico. O app <b>não</b> vai calcular calorias nem montar cardápio automático. Você continua podendo organizar horários, água e anotar o que comeu.</div>` : ''}`;
  },
  preferencias(R){
    const r = R.restr || {}; const g = (R.pref = R.pref || { grupos:{}, ids:{} }).grupos = R.pref.grupos || {};
    const pula = new Set(r.dieta === 'vegano' ? ['ave','bovina','suina','peixe','mar','ovos','laticinios'] : r.dieta === 'vegetariano' ? ['ave','bovina','suina','peixe','mar'] : []);
    return `<p class="av-p">Para cada grupo, marque como é para você. Sem marcar = tanto faz.</p>
      ${AVAL_GRUPOS.filter(([k])=>!pula.has(k)).map(([k,t])=>`<div class="av-grupo"><span class="av-grupo-t">${t}</span><span class="av-pref">${Object.entries(AVAL_PREF).map(([pk,[ic,tx]])=>`<button type="button" class="av-pb ${g[k]===pk?'on '+pk:''}" title="${tx}" onclick="avalSet('pref.grupos.${k}', '${g[k]===pk?'':pk}')"><small>${tx}</small></button>`).join('')}</span></div>`).join('')}
      <p class="av-mini">"Não gosto": o app tenta trocar por outro do mesmo grupo. "Evito": aparece menos. "Nunca como": não aparece de jeito nenhum.</p>`;
  },
  alimentos(R){
    const ids = (R.pref && R.pref.ids) || {};
    const sel = Object.entries(ids).filter(([,v])=>v);
    return `<p class="av-p">Algum alimento específico? Busque e marque. <small>(opcional)</small></p>
      <input class="input" id="av-busca" placeholder="Buscar: tomate, cebola, fígado, aipim…" autocomplete="off" oninput="avalBusca(this.value)" value="${escHtml(window.__avBusca||'')}">
      <div id="av-res" class="av-res">${_avalResultados(window.__avBusca||'', R)}</div>
      ${sel.length ? `<p class="av-p" style="margin-top:12px">Marcados</p><div class="av-chips">${sel.map(([id,v])=>NUTRI_ALIMENTOS[id] ? `<button type="button" class="av-op chip on ${v}" onclick="avalPrefId('${id}','')">${AVAL_PREF[v][1]}: ${escHtml(NUTRI_ALIMENTOS[id][0])} ✕</button>` : '').join('')}</div>` : ''}`;
  },
  frutasveg(R){
    const ids = (R.pref && R.pref.ids) || {}; const g = (R.pref && R.pref.grupos) || {};
    const ch = id=>{ if(!NUTRI_ALIMENTOS[id]) return ''; const v = ids[id] || ''; return `<button type="button" class="av-op chip ${v ? 'on ' + v : ''}" onclick="avalCicla('${id}')">${v ? AVAL_PREF[v][0] + ' ' : ''}${escHtml(NUTRI_ALIMENTOS[id][0].replace(/\s*\(.*\)$/,''))}</button>`; };
    return `<p class="av-p">Toque uma vez = gosto (✓), duas = não gosto (✗), três = desmarca.</p>
      <p class="av-p">🍌 Frutas</p><div class="av-chips">${AVAL_FRUTAS.map(ch).join('')}</div>
      <label class="av-check"><input type="checkbox" ${g.frutas==='nunca'?'checked':''} onchange="avalSet('pref.grupos.frutas', this.checked ? 'nunca' : '')"> Não como fruta nenhuma</label>
      <p class="av-p" style="margin-top:12px">🥕 Verduras e legumes</p><div class="av-chips">${AVAL_VEG.map(ch).join('')}</div>
      <label class="av-check"><input type="checkbox" ${(g.legumes==='nunca' && g.folhas==='nunca')?'checked':''} onchange="avalSet('pref.grupos.legumes', this.checked ? 'nunca' : '', true); avalSet('pref.grupos.folhas', this.checked ? 'nunca' : '')"> Não como verdura nem legume</label>
      ${(g.frutas==='nunca' || g.legumes==='nunca') ? '<p class="av-mini">Sem frutas ou sem legumes, o cardápio fica sem esses itens e as porções do resto se ajustam. Fibras e vitaminas fazem falta: vale tentar aos poucos ou conversar com um nutricionista.</p>' : ''}`;
  },
  bebidas(R){
    const b = R.bebidas = R.bebidas || {};
    return `<p class="av-p">Com que frequência você toma?</p>
      ${Object.entries(AVAL_BEBIDAS).map(([k,t])=>{ const x = b[k] || {}; return `<div class="av-beb"><span class="av-beb-t">${t}</span>
        <span class="av-chips sm">${Object.entries(AVAL_FREQ).map(([fk,ft])=>_avBtn(x.f===fk, ft, `avalSet('bebidas.${k}.f','${fk}')`, 'chip')).join('')}</span>
        ${x.f && x.f !== 'nunca' ? `<span class="av-beb-q">Quantidade: <input class="input av-in sm" type="number" min="0" step="1" value="${x.q != null ? x.q : ''}" onchange="avalSet('bebidas.${k}.q', this.value === '' ? null : +this.value, true)"> ${k==='alcool' ? 'doses/latas' : 'copos/xícaras'} ${x.f === 'dia' ? 'por dia' : 'por semana'}</span>` : ''}</div>`; }).join('')}
      <p class="av-mini">As bebidas não entram sozinhas nas calorias do cardápio: o app usa isso para dicas e você registra quando tomar.</p>`;
  },
  rotina(R){
    const r = R.rotina = R.rotina || {};
    const tin = (campo, v)=>`<input class="input av-in" type="time" value="${v||''}" onchange="avalSet('rotina.${campo}', this.value || null)">`;
    const qtd = r.refeicoes; const slots = AVAL_SLOTS[qtd === 'varia' ? 4 : qtd] || [];
    const sug = avalHorariosSugeridos(r);
    return `<div class="av-lin"><span class="av-lin-r">Acordo</span>${tin('acorda', r.acorda)}</div>
      <div class="av-lin"><span class="av-lin-r">Durmo</span>${tin('dorme', r.dorme)}</div>
      <label class="av-check"><input type="checkbox" ${r.turnos?'checked':''} onchange="avalSet('rotina.turnos', this.checked)"> Trabalho em turnos / escala (horários mudam)</label>
      <div class="av-lin"><span class="av-lin-r">Trabalho</span><span class="av-par">${tin('trabIni', r.trabIni)}<span class="av-ate">às</span>${tin('trabFim', r.trabFim)}</span></div>
      <div class="av-lin"><span class="av-lin-r">Treino</span>${tin('treino', r.treino)}<button class="av-mini" onclick="avalSet('rotina.treino', null)">não tenho horário fixo</button></div>
      <p class="av-p">Quantas refeições por dia?</p>
      <div class="av-chips">${[2,3,4,5,6,'varia'].map(k=>_avBtn(r.refeicoes===k, k==='varia' ? 'Varia' : k===6 ? '6 ou mais' : String(k), `avalSet('rotina.refeicoes', ${typeof k === 'string' ? "'varia'" : k})`, 'chip')).join('')}</div>
      ${slots.length ? `<p class="av-p">Horários <small>(sugeridos pela sua rotina; mude o que quiser)</small></p>${slots.map(s=>`<div class="av-lin"><span class="av-lin-r">${AVAL_SLOT_NOME[s]}</span>${tin('horas.' + s, (r.horas||{})[s] || sug[s])}</div>`).join('')}` : ''}
      ${r.refeicoes === 'varia' ? '<p class="av-mini">Com refeições que variam, o cardápio usa 4 refeições como base. Junte ou pule o lanche conforme o dia.</p>' : ''}`;
  },
  praticidade(R){
    const p = R.pratica = R.pratica || {};
    const M = { repetir:['🍱 Repetir a semana','a mesma marmita todos os dias; muda de uma semana para outra'], alternar:['🔁 2 ou 3 opções','alternando ao longo da semana'], variar:['🌈 Variedade','um prato diferente a cada dia'], tanto:['🤷 Tanto faz','o app escolhe (alterna 3 opções)'] };
    const sn = (campo, txt)=>`<label class="av-check"><input type="checkbox" ${p[campo]?'checked':''} onchange="avalSet('pratica.${campo}', this.checked)"> ${txt}</label>`;
    return `<p class="av-p">Como prefere o cardápio da semana?</p>
      <div class="av-col">${Object.entries(M).map(([k,[t,s]])=>_avBtn(p.modo===k, `<b>${t}</b><small>${s}</small>`, `avalSet('pratica.modo','${k}')`)).join('')}</div>
      <p class="av-p">Tempo para cozinhar por refeição</p>
      <div class="av-chips">${[['15','até 15 min'],['30','até 30 min'],['60','até 1 h'],['mais','mais de 1 h']].map(([k,t])=>_avBtn(p.tempo===k, t, `avalSet('pratica.tempo','${k}')`, 'chip')).join('')}</div>
      ${sn('cozinhaDia','Cozinho todo dia')}${sn('marmitas','Faço marmitas / cozinho para vários dias')}${sn('levaMarmita','Levo marmita para o trabalho/estudo')}
      ${p.levaMarmita ? `<div class="av-chips">${_avBtn(p.geladeira,'Tem geladeira lá',"avalSet('pratica.geladeira', " + !p.geladeira + ")",'chip')}${_avBtn(p.micro,'Tem micro-ondas lá',"avalSet('pratica.micro', " + !p.micro + ")",'chip')}</div>` : ''}
      <p class="av-p">Come fora (restaurante, marmitex, delivery)?</p>
      <div class="av-seg3">${[['nunca','Quase nunca'],['as_vezes','Às vezes'],['frequente','Com frequência']].map(([k,t])=>_avBtn(p.fora===k, t, `avalSet('pratica.fora','${k}')`)).join('')}</div>`;
  },
  orcamento(R){
    const O = { economico:['💰 Econômico','ingredientes baratos e fáceis de achar: frango, ovo, carne moída, arroz, feijão, fruta da estação'], intermediario:['⚖️ Intermediário','inclui de vez em quando queijos, carne bovina e peixe'], flexivel:['✨ Flexível','sem limite de ingredientes (salmão, castanhas, whey…)'] };
    return `<p class="av-p">Quanto quer gastar com a comida da semana?</p>
      <div class="av-col">${Object.entries(O).map(([k,[t,s]])=>_avBtn(R.orc===k, `<b>${t}</b><small>${s}</small>`, `avalSet('orc','${k}')`)).join('')}</div>
      <p class="av-mini">O preço muda de cidade para cidade: o app não calcula valor em reais, só escolhe ingredientes mais ou menos caros.</p>`;
  },
  extras(R){
    const e = R.extras = R.extras || {};
    const lista = (campo, tit)=>`<p class="av-p">${tit}</p><div class="av-chips">${(e[campo]||[]).map(id=>NUTRI_ALIMENTOS[id] ? `<button type="button" class="av-op chip on" onclick="avalAlterna('extras.${campo}','${id}')">${escHtml(NUTRI_ALIMENTOS[id][0])} ✕</button>` : '').join('')}<button type="button" class="av-op chip mais" onclick="avalExtraBusca('${campo}')">＋ adicionar</button></div>`;
    return `${lista('sempreTem','Alimentos que quase sempre tem em casa')}
      ${lista('incluir','Quer incluir mais')}
      ${lista('reduzir','Quer diminuir')}
      <div id="av-extra-busca"></div>
      <p class="av-p">Maior dificuldade hoje</p>
      <div class="av-chips">${Object.entries(AVAL_DIFIC).map(([k,t])=>_avBtn(e.dific===k, t, `avalSet('extras.dific','${k}')`, 'chip')).join('')}</div>
      <p class="av-p">Observações <small>(opcional)</small></p>
      <textarea class="input" rows="3" maxlength="400" placeholder="Algo que o app precisa saber" onchange="avalSet('extras.obs', this.value, true)">${escHtml(e.obs||'')}</textarea>`;
  },
  fim(R){
    const prof = avalPrecisaProfissional(R);
    if(prof) return `<div class="av-aviso">🩺 Pelas suas respostas, o cardápio e as calorias automáticas ficam <b>desligados</b>. ${prof === 'saude' ? 'Condições de saúde' : prof === 'gestacao' ? 'Gestação e amamentação' : 'Alergia alimentar grave'} pedem um plano feito por <b>nutricionista</b>, junto com o seu médico.</div>
      <p class="av-p">No app você continua tendo: horários das refeições, água do dia e um espaço para anotar o que comeu (útil para levar à consulta).</p>
      <p class="av-mini">Se marcou algo por engano, volte e desmarque. Dá para mudar depois em Minha avaliação.</p>`;
    const C = avalConjuntos(R); const p = R.pratica || {}, r = R.rotina || {};
    const M = { repetir:'mesma marmita na semana', alternar:'2 ou 3 opções alternando', variar:'um prato diferente por dia', tanto:'o app escolhe (3 opções)' };
    return `<p class="av-p">Tudo certo. O cardápio vai usar:</p>
      <ul class="av-res-l">
        <li><b>Objetivo:</b> ${AVAL_OBJ[R.obj] || '—'}</li>
        <li><b>Refeições:</b> ${r.refeicoes === 'varia' ? 'variam (base de 4)' : (r.refeicoes || '—') + ' por dia'}${r.turnos ? ' · horários de turno' : ''}</li>
        <li><b>Semana:</b> ${M[p.modo] || '—'}</li>
        <li><b>Orçamento:</b> ${({economico:'econômico',intermediario:'intermediário',flexivel:'flexível'})[R.orc] || '—'}</li>
        <li><b>Nunca aparece:</b> ${C.H.size ? C.H.size + (C.H.size === 1 ? ' alimento' : ' alimentos') + ' (alergias, restrições e o que você marcou)' : 'nada'}</li>
        <li><b>Não gosta:</b> ${C.S.size ? C.S.size + (C.S.size === 1 ? ' alimento' : ' alimentos') + ' (troco quando der)' : 'nada'}</li>
      </ul>
      <p class="av-mini">As quantidades são estimativas para pessoas saudáveis, com base em tabelas brasileiras (TACO). Não substituem nutricionista. Mudou algo (peso, objetivo, rotina)? Atualize só a parte que mudou em Minha avaliação.</p>`;
  }
};
function avalHorariosSugeridos(r){
  r = r || {}; const ac = _hmMin(r.acorda), dm = _hmMin(r.dorme); const o = {};
  const a = ac != null ? ac : 6*60+30; let d = dm != null ? dm : 22*60+30; if(d <= a) d += 1440;
  o.cafe = _minHm(_arred15(a + 30));
  o.almoco = _minHm(_arred15(Math.max(a + 4*60, Math.min(12*60 + 30, Math.max(11*60 + 30, a + 5*60 + 30)))));
  const alm = _hmMin(o.almoco);
  const jan = Math.max(alm + 5*60, Math.min(d - 2*60 - 30, 20*60 + 30));
  o.jantar = _minHm(_arred15(jan));
  o.lanche1 = _minHm(_arred15((a + 30 + alm) / 2));
  o.lanche2 = _minHm(_arred15((alm + jan) / 2));
  o.ceia = _minHm(_arred15(Math.max(jan + 90, d - 60)));
  return o;
}
function avalHorarios(a){
  a = a || avalDe(); if(!a || !a.rotina) return {};
  return Object.assign({}, avalHorariosSugeridos(a.rotina), a.rotina.horas || {});
}
// busca na etapa "Alimentos específicos"
function avalBusca(q){ window.__avBusca = q; const el = $('av-res'); if(el) el.innerHTML = _avalResultados(q, window.__avalR); }
function _avalResultados(q, R){
  if(!q || q.trim().length < 2) return '<div class="av-mini" style="padding:6px 2px">Digite ao menos 2 letras.</div>';
  const ids = nutriBuscar(q, { max: 12 }); const sel = (R.pref && R.pref.ids) || {};
  if(!ids.length) return '<div class="av-mini" style="padding:6px 2px">Nada encontrado.</div>';
  return ids.map(id=>`<div class="av-ri"><span>${escHtml(NUTRI_ALIMENTOS[id][0])}</span><span class="av-pref sm">${Object.entries(AVAL_PREF).map(([pk,[ic,tx]])=>`<button type="button" class="av-pb ${sel[id]===pk?'on '+pk:''}" title="${tx}" onclick="avalPrefId('${id}','${sel[id]===pk?'':pk}')"><small>${tx.replace(' como','')}</small></button>`).join('')}</span></div>`).join('');
}
function avalPrefId(id, v){ const R = window.__avalR; R.pref = R.pref || { grupos:{}, ids:{} }; R.pref.ids = R.pref.ids || {}; if(v) R.pref.ids[id] = v; else delete R.pref.ids[id]; _avalRe(); }
function avalCicla(id){ const R = window.__avalR; R.pref = R.pref || { grupos:{}, ids:{} }; R.pref.ids = R.pref.ids || {}; const v = R.pref.ids[id]; const nx = !v ? 'gosto' : v === 'gosto' ? 'naogosto' : ''; if(nx) R.pref.ids[id] = nx; else delete R.pref.ids[id]; _avalRe(); }
function avalExtraBusca(campo){
  window.__avExtra = campo; const el = $('av-extra-busca'); if(!el) return;
  el.innerHTML = `<input class="input" id="av-xb" placeholder="Buscar alimento" autocomplete="off" oninput="avalExtraRes(this.value)"><div id="av-xr" class="av-res"></div>`;
  const i = $('av-xb'); if(i) i.focus();
}
function avalExtraRes(q){
  const el = $('av-xr'); if(!el) return; const campo = window.__avExtra;
  const ids = q && q.trim().length >= 2 ? nutriBuscar(q, { max: 10 }) : [];
  el.innerHTML = ids.map(id=>`<div class="av-ri" style="cursor:pointer" onclick="avalAlterna('extras.${campo}','${id}')"><span>${escHtml(NUTRI_ALIMENTOS[id][0])}</span><span>＋</span></div>`).join('');
}

// ---------- portão: Premium sem avaliação vê a apresentação; com bloqueio vê a organização ----------
const _openNutriB93 = window.openNutri;
window.openNutri = function(){
  try{
    if(typeof mtTem === 'function' && mtTem('alimentacao')){
      const d = nutriDados();
      if(d && d.idade > 0 && d.idade < 18) return _openNutriB93.apply(this, arguments);   // menor: a mensagem de sempre
      if(!avalFeita()) return avalApresentacao();
      if(avalBloqueio() === 'clinico') return nutriOrganizacao();
    }
  }catch(e){ console.log('avaliação (portão):', e); }
  const r = _openNutriB93.apply(this, arguments);
  try{ _avalCardNoPlano(); }catch(e){ console.log('avaliação (card):', e); }
  return r;
};
// "Minha avaliação" dentro do plano
function _avalResumoLinhas(a){
  const r = a.restr || {}, p = a.pratica || {}, ro = a.rotina || {}; const C = avalConjuntos(a); const P = avalPerfil();
  const M = { repetir:'mesma marmita na semana', alternar:'2–3 opções alternando', variar:'variedade', tanto:'o app escolhe' };
  return [
    ['perfil', 'Seus dados', a.usaPerfil === false ? 'digitados só para a alimentação' : `${P.peso ? String(P.peso).replace('.', ',') + ' kg' : 'peso?'}${P.pesoEm ? ' (' + new Date(P.pesoEm).toLocaleDateString('pt-BR') + ')' : ''} · ${P.alt || '?'} cm · ${P.idade || '?'} anos`],
    ['objetivo', 'Objetivo', AVAL_OBJ[a.obj] || '—'],
    ['restricoes', 'Saúde e restrições', [r.dieta === 'vegetariano' ? 'vegetariana' : r.dieta === 'vegano' ? 'vegana' : 'come de tudo', (r.alergias||[]).length ? 'alergias marcadas' : '', (r.intol||[]).length ? 'intolerâncias marcadas' : ''].filter(Boolean).join(' · ')],
    ['preferencias', 'Preferências', `${C.H.size} nunca · ${C.S.size} não gosta · ${C.L.size} gosta`],
    ['frutasveg', 'Frutas e legumes', 'gosto / não gosto'],
    ['bebidas', 'Bebidas', Object.keys(a.bebidas||{}).filter(k=>a.bebidas[k] && a.bebidas[k].f && a.bebidas[k].f !== 'nunca').length + ' marcadas'],
    ['rotina', 'Rotina', `${ro.refeicoes === 'varia' ? 'varia' : (ro.refeicoes || '?') + ' refeições'}${ro.acorda ? ' · acorda ' + ro.acorda : ''}${ro.turnos ? ' · turnos' : ''}`],
    ['praticidade', 'Praticidade', M[p.modo] || '—'],
    ['orcamento', 'Orçamento', ({economico:'econômico',intermediario:'intermediário',flexivel:'flexível'})[a.orc] || '—'],
    ['extras', 'Extras', (a.extras && a.extras.dific && AVAL_DIFIC[a.extras.dific]) || '—']
  ];
}
function _avalCardNoPlano(){
  const a = avalDe(); const mi = $('modal-inner'); if(!a || !a.feita || !mi || mi.querySelector('#av-card')) return;
  const lst = mi.querySelector('button[onclick="nutriListaCompras()"]'); if(!lst) return;
  lst.insertAdjacentHTML('afterend', `<details class="mealc" id="av-card"><summary><span class="mi">📋</span><span class="mt"><b>Minha avaliação</b><small>atualize só o que mudou</small></span></summary><div class="mb">
    ${_avalResumoLinhas(a).map(([k,t,v])=>`<div class="mrow"><span class="n">${t}<br><small style="color:var(--text-mute)">${escHtml(v)}</small></span><button class="btn btn-ghost" style="padding:6px 12px;font-size:12px" onclick="avalEditar('${k}')">Editar</button></div>`).join('')}
    <p style="font-size:11px;color:var(--text-mute);line-height:1.5;margin-top:8px">Feita em ${new Date(a.feita).toLocaleDateString('pt-BR')}${a.atualizada ? ' · atualizada em ' + new Date(a.atualizada).toLocaleDateString('pt-BR') : ''}. As respostas de saúde ficam só na sua conta.</p>
  </div></details>`);
}

// ---------- organização (sem plano automático) ----------
function nutriOrganizacao(){
  window.__nutriAberto = true;
  const a = avalDe() || {}; const dk = chaveDia(new Date());
  const qtd = (a.rotina && a.rotina.refeicoes) || 4; const slots = AVAL_SLOTS[qtd === 'varia' ? 4 : qtd] || AVAL_SLOTS[4];
  const H = avalHorarios(a);
  const dia = (state.nutriLog||{})[dk] || {};
  const ref = slots.map(s=>{
    const add = ((dia[s]||{}).add||[]).map((x, i)=>{ const f = x.custom ? null : NUTRI_ALIMENTOS[x.id]; const nome = x.custom ? (x.nome || 'Alimento') : f ? f[0] : ''; return `<div class="mrow"><span class="n">${escHtml(nome)}<br><small style="color:var(--text-mute)">${x.custom ? '' : (typeof nutriTextoQtd === 'function' ? nutriTextoQtd(x.id, x.q) : '')}</small></span><button class="btn btn-ghost" style="padding:4px 10px;font-size:12px" onclick="nutriOrgTira('${s}',${i})">✕</button></div>`; }).join('');
    return `<details class="mealc" ${add ? 'open' : ''}><summary><span class="mi">🕐</span><span class="mt"><b>${AVAL_SLOT_NOME[s]}</b><small>${H[s] || ''}</small></span></summary><div class="mb">${add || '<div style="font-size:12.5px;color:var(--text-dim);padding:4px 0">Nada anotado ainda.</div>'}
      <button class="btn btn-ghost btn-block" style="margin-top:8px;padding:9px;font-size:13px" onclick="nutriAddAbrir('${s}')">✍️ Anotar o que comi</button></div></details>`;
  }).join('');
  $('modal-inner').innerHTML = `<h3>🥗 Alimentação</h3>
    <div class="av-aviso">🩺 Pelas respostas da sua avaliação, o app <b>não</b> monta cardápio nem calcula calorias para você. Procure um <b>nutricionista</b> (e o seu médico) para um plano feito para o seu caso. Aqui você organiza a rotina e anota o que comeu para levar à consulta.</div>
    <div style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-dim);margin:10px 0">💧 Hoje: <b style="color:var(--text-strong)">${(typeof fmtL === 'function' && typeof aguaHoje === 'function') ? fmtL(aguaHoje()) : ''} L</b><button class="aguabtn" style="margin-left:auto" onclick="aguaAdd(250);nutriOrganizacao()">+250 ml</button></div>
    ${ref}
    <button class="btn btn-ghost btn-block" style="margin-top:8px" onclick="avalEditar('restricoes')">Revisar respostas de saúde</button>
    <button class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button>`;
  $('modal-back').classList.add('on');
}
function nutriOrgTira(mid, i){ const m = nutriMealLog(mid, false); if(m && m.add) m.add.splice(i, 1); saveData(); nutriOrganizacao(); }
// no modo organização, "Voltar" das telas de anotar volta para cá (openNutri já faz isso pelo portão)

// cartão do Início: sem avaliação ou sem plano automático, diz isso (e não "complete o perfil")
const _nutriTileB93 = _nutriTile;
_nutriTile = function(){
  const r = _nutriTileB93.apply(this, arguments);
  try{
    const t = document.querySelector('#home-metrics .met[onclick="openNutri()"]'); if(!t || !(typeof mtTem === 'function' && mtTem('alimentacao'))) return r;
    const d = nutriDados(); if(d && d.idade > 0 && d.idade < 18) return r;
    let msg = null, sub = null;
    if(!avalFeita()){ msg = 'Faça a avaliação para montar seu cardápio'; sub = 'Leva uns 4 minutos'; }
    else if(avalBloqueio() === 'clinico'){ msg = 'Horários e registro das refeições'; sub = 'Plano com nutricionista'; }
    if(msg) t.innerHTML = `<div class="met-h"><i>🥗</i>Alimentação</div><div class="met-empty">${msg}</div><div class="met-s">${sub}</div>`;
  }catch(e){}
  return r;
};

(function(){ if(document.getElementById('rc17-aval-css')) return; const s = document.createElement('style'); s.id = 'rc17-aval-css';
  s.textContent = `
.av-apr{text-align:left}.av-apr-ico{font-size:40px;line-height:1;margin:4px 0 8px}
.av-apr-tit{font-size:21px;line-height:1.25;margin:0 0 8px}.av-apr-p{font-size:14px;line-height:1.55;color:var(--text-dim);margin:0 0 10px}
.av-apr-l{margin:0 0 10px;padding-left:18px;font-size:13.5px;line-height:1.55;color:var(--text)}.av-apr-l li{margin:4px 0}
.av-apr-mini,.av-mini{font-size:11.5px;color:var(--text-mute);line-height:1.5;margin:6px 0}
.av-prog{margin:0 0 6px}.av-prog-t{display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-dim);margin-bottom:5px}
.av-bar{height:6px;border-radius:6px;background:var(--surface-2,rgba(255,255,255,.08));overflow:hidden}.av-bar i{display:block;height:100%;background:var(--primary);border-radius:6px;transition:width .25s}
.av-ed{font-size:12px;color:var(--primary-2);font-weight:600;margin-bottom:4px}
.av-tit{margin:6px 0 8px}.av-corpo{max-height:62vh;overflow-y:auto;padding-right:2px}
.av-p{font-size:13.5px;color:var(--text);margin:12px 0 6px;line-height:1.45}.av-p small{color:var(--text-mute);font-weight:400}
.av-pe{display:flex;gap:8px;margin-top:12px}.av-pe .btn{flex:1}
.av-lin{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--border);font-size:13.5px}
.av-lin-r{min-width:92px;color:var(--text-dim)}.av-lin-v{flex:1}.av-lin-v small{color:var(--text-mute);font-size:11.5px}
.av-in{flex:1;min-width:90px;max-width:170px;padding:8px 10px}.av-in[type=time]{max-width:118px;min-width:100px}.av-in.sm{max-width:70px;display:inline-block}
.av-par{display:flex;align-items:center;gap:6px;flex:1;min-width:0}.av-par .av-in{min-width:0;max-width:none;flex:1}
.av-falta{font-size:11px;color:var(--accent-2,#f5b041)}.av-ate{color:var(--text-mute);font-size:12px}
.av-mini{background:none;border:0}.av-lin .av-mini,.av-lin button.av-mini{color:var(--primary-2);font-size:12px;padding:4px 6px;cursor:pointer;margin:0}
.av-link{background:none;border:0;color:var(--primary-2);font-size:12.5px;padding:10px 0 2px;cursor:pointer;text-align:left}
.av-check{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.45;margin:10px 0;color:var(--text)}.av-check input{margin-top:3px;flex:0 0 auto}
.av-col{display:flex;flex-direction:column;gap:8px}.av-seg,.av-seg3{display:flex;gap:6px;flex-wrap:wrap}.av-seg3 .av-op{flex:1}
.av-chips{display:flex;flex-wrap:wrap;gap:6px}.av-chips.sm .av-op{padding:5px 9px;font-size:11.5px}
.av-op{border:1px solid var(--border);background:var(--surface-2,transparent);color:var(--text);border-radius:12px;padding:10px 12px;font:inherit;font-size:13px;text-align:left;cursor:pointer}
.av-op.chip{border-radius:999px;padding:7px 12px;font-size:12.5px}.av-op b{display:block;font-size:13.5px}.av-op small{display:block;color:var(--text-dim);font-size:11.5px;margin-top:2px}
.av-op.on{border-color:var(--primary);background:rgba(var(--primary-rgb),.16)}.av-op.on.naogosto,.av-op.on.nunca{border-color:var(--danger,#e5484d);background:rgba(229,72,77,.12)}.av-op.on.evito{border-color:var(--accent-2,#f5b041);background:rgba(245,176,65,.12)}
.av-op.mais{border-style:dashed;color:var(--text-dim)}
.av-grupo{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 0;border-bottom:1px solid var(--border)}.av-grupo-t{font-size:13px;flex:1;min-width:0}
.av-pref{display:flex;gap:4px}.av-pb{display:flex;flex-direction:column;align-items:center;gap:1px;border:1px solid var(--border);background:transparent;color:var(--text);border-radius:10px;padding:5px 6px;min-width:46px;font:inherit;cursor:pointer}
.av-pb span{font-size:15px;line-height:1}.av-pb small{font-size:9.5px;color:var(--text-dim)}.av-pref.sm .av-pb{min-width:0;padding:5px 6px}.av-pref.sm .av-pb small{font-size:9.5px}.av-pb small{line-height:1.15;text-align:center}
.av-pb.on{border-color:var(--primary);background:rgba(var(--primary-rgb),.18)}.av-pb.on.naogosto,.av-pb.on.nunca{border-color:var(--danger,#e5484d);background:rgba(229,72,77,.14)}.av-pb.on.evito{border-color:var(--accent-2,#f5b041);background:rgba(245,176,65,.14)}
.av-res{margin-top:6px}.av-ri{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 2px;border-bottom:1px solid var(--border);font-size:13px}
.av-beb{padding:8px 0;border-bottom:1px solid var(--border)}.av-beb-t{display:block;font-size:13px;margin-bottom:5px}.av-beb-q{display:block;font-size:12px;color:var(--text-dim);margin-top:6px}
.av-aviso{border:1px solid var(--accent-2,#f5b041);background:rgba(245,176,65,.10);border-radius:12px;padding:12px;font-size:13px;line-height:1.55;margin:12px 0}
.av-res-l{margin:6px 0;padding-left:18px;font-size:13px;line-height:1.6}
`;
  document.head.appendChild(s); })();
Object.assign(window, { avalApresentacao, avalComecar, avalEditar, avalIr, avalAvancar, avalVoltar, avalSet, avalAlterna, avalConcluir, avalBusca, avalPrefId, avalCicla, avalExtraBusca, avalExtraRes, nutriOrganizacao, nutriOrgTira, avalConjuntos, avalDe, avalFeita, avalBloqueio, avalHorarios, avalPrefDe, avalPrecisaProfissional });
