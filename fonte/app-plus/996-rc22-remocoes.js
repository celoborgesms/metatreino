// =====================================================================
// 996. RC 22 — sai sono e alimentação; conquistas enxutas
// ---------------------------------------------------------------------
// Decisão do dono (04/12/2026, só família testando, sem aluno pagante): o app fica focado em TREINO.
// 1) ALIMENTAÇÃO (plano alimentar/cardápio, avaliação nutricional, água, lista de compras, PDF do plano
//    alimentar) e SONO (registro, gráfico, análise, cochilos, pergunta da manhã) saem do app:
//    • as partes 91–94 (tabela TACO, base de alimentos, avaliação e gerador de cardápio) saíram da montagem;
//    • o que ainda existe nas partes antigas (fora de fonte/) fica desligado aqui: blocos fora de Início e
//      Progresso, entradas viram aviso, atalhos e comandos do assistente sobre água/sono/comida saem, recursos
//      Premium "Plano alimentar" e "PDF do plano alimentar" saem da lista;
//    • os dados antigos desses módulos (state.sono, agua, nutriLog, nutriAval e o cardápio em state.nutri) são
//      apagados da conta na próxima gravação (pedido do dono). Fica só state.nutri.familia: é o GRUPO, que o
//      treino em dupla e o desafio juntos usam. Prontidão e motor já funcionam sem esses dados.
//    • Perguntas de conhecimento ("quantas horas dormir?", "quanta proteína?") continuam respondidas quando
//      digitadas: são orientação de treino, não registro.
// 2) CONQUISTAS: de 101 para 30 que valem alguma coisa (marcos de constância, recordes, distâncias, primeiras
//    vezes de cada modalidade, treino em dupla). Saem as de curiosidade (hora capicua, sexta 13, Halloween…),
//    as repetidas (5 PRs, 25 treinos…) e as de sono/alimentação. A CONQUISTA ESPECIAL do Painel (pedido de
//    casamento: config/specialAward) e as medalhas de desafio/temporada NÃO são mexidas.
//    Conquista removida some da lista de quem tinha; as que ficam continuam com a data original.
// =====================================================================
const MT_RC22_DADOS_FORA = ['sono', 'agua', 'nutriLog', 'nutriAval'];
// state.nutri guardava também o GRUPO (state.nutri.familia), que o treino em dupla e o desafio juntos usam:
// do state.nutri fica só a referência do grupo; o resto (cardápio, objetivo, trocas…) sai.
function mtRc22LimpaDados(){
  let mudou = false;
  try{
    MT_RC22_DADOS_FORA.forEach(k=>{ if(state && k in state){ delete state[k]; mudou = true; } });
    const n = state && state.nutri;
    if(n && typeof n === 'object'){ Object.keys(n).forEach(k=>{ if(k !== 'familia'){ delete n[k]; mudou = true; } }); if(!Object.keys(n).length){ delete state.nutri; mudou = true; } }
  }catch(e){}
  return mudou;
}
mtGancho('saveData', { antes(){ mtRc22LimpaDados(); } });

// ---------- 1. blocos e entradas ----------
try{
  ['sono','alimentacao'].forEach(k=>{ const i = INICIO_BLOCOS.findIndex(b=>b.k === k); if(i >= 0) INICIO_BLOCOS.splice(i, 1); });
  const ip = PERF_BLOCOS.findIndex(b=>b.k === 'sono'); if(ip >= 0) PERF_BLOCOS.splice(ip, 1);
  const pp = PERF_PADRAO.indexOf('sono'); if(pp >= 0) PERF_PADRAO.splice(pp, 1);
  delete MT_RECURSOS.alimentacao; delete MT_RECURSOS.pdfAlimentacao;
}catch(e){ console.log('RC 22 (blocos):', e); }
const MT_RC22_SAIU = 'Sono e alimentação saíram do MetaTreino: o app agora é focado no treino.';
['openNutri','openAgua','openSono','sonoRegistrar','sonoRapido','aguaAdd','nutriMarcarHome','pdfAlimentacao','pdfListaCompras','nutriListaCompras','nutriPdfCompras']
  .forEach(n=>{ if(typeof window[n] === 'function') window[n] = function(){ try{ toast(MT_RC22_SAIU); }catch(e){} return null; }; });
// o Início chama a pergunta da manhã sobre o sono e o tile de alimentação: viram nada
// funções que só desenham: viram nada (sem aviso)
['_sonoHomeDesenha','_sonoTile','_nutriTile','_aguaNutriHTML','sonoGrafico','_sonoMini','sonoEntrada'].forEach(n=>{ if(typeof window[n] === 'function') window[n] = function(){ return ''; }; });
if(typeof window.sonoLigado === 'function') window.sonoLigado = ()=>false;
(function(){ if(document.getElementById('rc22-fora-css')) return; const s = document.createElement('style'); s.id = 'rc22-fora-css';
s.textContent = `#home-metrics .met-sono,#sono-manha,#home-metrics .met-nutri,#home-metrics .met[onclick*="openNutri"],#sono-entrada,
[onclick*="openNutri"],[onclick*="openAgua"],[onclick*="openSono"],[onclick*="aguaAdd"],[onclick*="sonoRegistrar"],[onclick*="sonoRapido"],[onclick*="pdfAlimentacao"]{display:none!important}`;
document.head.appendChild(s); })();

// ---------- grupo: fica só o que é de treino ----------
// O "Meu grupo" nasceu para dividir cardápio e ganhou o treino em dupla e o desafio juntos. Ele continua (é de
// treino), sem as partes de comida: texto de apresentação novo e controles de refeição/compras/PDF escondidos.
const MT_FAM_COMIDA_ON = /famAlternaRefeicao|famAlternaDia|famAlternaEconomico|famAlternaTrocaPropria|famHora|nutriListaCompras|pdfAlimentacaoCasa|openNutri|famAlternaCompensa/;
const MT_FAM_COMIDA_TXT = /card[áa]pio|refei[çc]|comida|prato|compras|plano alimentar|restri[çc][õo]es alimentares|alimenta[çc][ãa]o|calorias/i;
function mtFamSemComida(){
  try{
    const mi = $('modal-inner'); if(!mi || !/Meu grupo/.test(mi.textContent)) return;
    mi.querySelectorAll('[onclick]').forEach(b=>{ if(MT_FAM_COMIDA_ON.test(b.getAttribute('onclick')||'')){ b.style.display = 'none'; const pai = b.parentElement;
      if(pai && pai !== mi && [...pai.children].every(c=>c.style.display === 'none' || MT_FAM_COMIDA_ON.test(c.getAttribute('onclick')||''))) pai.style.display = 'none'; } });
    mi.querySelectorAll('details').forEach(d=>{ const sm = d.querySelector('summary'); if(sm && MT_FAM_COMIDA_TXT.test(sm.textContent)) d.style.display = 'none'; });
    mi.querySelectorAll('ul').forEach(u=>{ const li = [...u.children]; if(li.length && li.every(x=>MT_FAM_COMIDA_TXT.test(x.textContent))) u.style.display = 'none'; else li.forEach(x=>{ if(MT_FAM_COMIDA_TXT.test(x.textContent)) x.style.display = 'none'; }); });
    mi.querySelectorAll('p,h4,h5,label,small,.fam-sec-t,div').forEach(el=>{
      if(el.style.display === 'none' || el.querySelector('button,input,[onclick]')) return;
      const t = el.textContent || ''; if(t.length > 400) return;
      if(MT_FAM_COMIDA_TXT.test(t)) el.style.display = 'none';
    });
    mi.querySelectorAll('button,[onclick]').forEach(b=>{ if(/Sair do grupo/.test(b.textContent)) b.textContent = 'Sair do grupo'; });
    if(!mi.querySelector('#fam-rc22')){ const h = mi.querySelector('h3,h2'); const p = document.createElement('p'); p.id = 'fam-rc22'; p.className = 'integ-mini';
      p.textContent = 'Para quem treina junto: treino em dupla (organiza os aparelhos para ninguém disputar), desafio juntos e conquistas de dupla. Até 6 pessoas.';
      if(h) h.after(p); }
  }catch(e){ console.log('grupo sem comida:', e); }
}
mtGancho('openFamilia', { depois(){ mtFamSemComida(); setTimeout(mtFamSemComida, 60); } });
if(typeof window.famCriar === 'function'){ const _famCriarRC22 = window.famCriar; window.famCriar = async function(){ return _famCriarRC22.apply(this, arguments); }; }
if(typeof window.mtPerfilCasaVal === 'function'){ const _pcv = window.mtPerfilCasaVal; window.mtPerfilCasaVal = function(){ const r = _pcv.apply(this, arguments); return typeof r === 'string' ? r.replace(/card[áa]pio e /i, '') : r; }; }
function _mtCasaVal(){ try{ const v = $('pf-casa-val'); if(v && /card[áa]pio/i.test(v.textContent)) v.textContent = v.textContent.replace(/card[áa]pio e /i, ''); }catch(e){} }
mtGancho('renderProfile', { depois(){ _mtCasaVal(); setTimeout(_mtCasaVal, 0); setTimeout(_mtCasaVal, 400); } });
if(typeof window.mtPerfilCasa === 'function') mtGancho('mtPerfilCasa', { depois(){ _mtCasaVal(); } });

// ---------- restos de texto (RC 22.1) ----------
// Frases de telas antigas (partes 01–90 e app.js) que ainda citavam alimentação, água ou sono como recurso do app.
// Troca só o texto, no lugar onde ele aparece (janelas, telas e confirmações); conselhos de recuperação
// ("durma bem", "hidrate-se") continuam, porque são orientação de treino e não um recurso.
const MT_RC22_TEXTOS = [
  [' e o seu grupo da Alimentação da casa', ' e o seu grupo'],
  ['plano alimentar, personalização do Início', 'personalização do Início'],
  ['peso, alimentação, água e conquistas', 'peso e conquistas'],
  ['Corrida e cardápio não mudam.', 'A corrida não muda.'],
  ['Nada de cargas, distâncias, peso ou alimentação.', 'Nada de cargas, distâncias ou peso.'],
  ['sem sinais de excesso de esforço, de sono curto ou de aumento brusco de volume', 'sem sinais de excesso de esforço ou de aumento brusco de volume'],
  ['preferências, metas, conquistas, água, notas', 'preferências, metas, conquistas, notas']
];
function mtRc22Texto(t){ let r = String(t); MT_RC22_TEXTOS.forEach(([a, b])=>{ if(r.includes(a)) r = r.split(a).join(b); }); return r; }
function _mtRc22Varre(raiz){
  try{ const w = document.createTreeWalker(raiz || document.body, NodeFilter.SHOW_TEXT); let n;
    while((n = w.nextNode())){ const v = n.nodeValue; if(v && /alimenta|card[áa]pio|[áa]gua|sono curto/i.test(v)){ const x = mtRc22Texto(v); if(x !== v) n.nodeValue = x; } } }catch(e){}
}
try{ new MutationObserver(ms=>{ for(const m of ms){ if(m.type === 'characterData') _mtRc22Varre(m.target.parentNode || document.body); else m.addedNodes.forEach(nd=>{ if(nd.nodeType === 1) _mtRc22Varre(nd); else if(nd.nodeType === 3 && nd.parentNode) _mtRc22Varre(nd.parentNode); }); } })
  .observe(document.documentElement, { childList:true, subtree:true, characterData:true }); }catch(e){}
['appConfirm','confirm','alert'].forEach(n=>{ const f = window[n]; if(typeof f !== 'function') return; window[n] = function(t){ const a = [...arguments]; if(typeof a[0] === 'string') a[0] = mtRc22Texto(a[0]); return f.apply(this, a); }; });
// tabela de planos: sai a linha do plano alimentar, entra a Minha ficha
mtGancho('openPlanos', { depois(){
  try{ const mi = $('modal-inner'); if(!mi) return;
    mi.querySelectorAll('tr').forEach(tr=>{ if(/aliment|card[áa]pio/i.test(tr.textContent)) tr.remove(); });
    if(!mi.querySelector('#pl-ficha')){ const ref = [...mi.querySelectorAll('tr')].find(tr=>/Troca inteligente/i.test(tr.textContent));
      if(ref){ const tr = document.createElement('tr'); tr.id = 'pl-ficha'; tr.innerHTML = '<td>Minha ficha (monte o seu treino) e bi-set</td><td class="sim">✓</td><td class="sim">✓</td>'; ref.after(tr); } }
  }catch(e){ console.log('planos (RC 22):', e); }
}});
['openReceitas','openReceita','rcRegistrar','rcFav'].forEach(n=>{ if(typeof window[n] === 'function') window[n] = function(){ try{ toast(MT_RC22_SAIU); }catch(e){} return null; }; });
// exemplos do "O que mais posso perguntar?": saem os de comida
['_comandos'].forEach(k=>{ ['MA_SOCIAL','MA_ANSWERS'].forEach(o=>{ try{ const O = window[o] || (o === 'MA_SOCIAL' ? MA_SOCIAL : MA_ANSWERS); const f = O && O[k]; if(typeof f !== 'function') return;
  O[k] = function(){ const r = f.apply(this, arguments); return typeof r === 'string' ? r.replace(/<br>• "não almocei ainda"/, '').replace(/ • "não almocei ainda"/, '').replace(/ • "o que comer antes do treino\?"/, '').replace(/• "o que comer antes do treino\?"/, '') : r; }; }catch(e){} }); });

// ---------- assistente ----------
try{
  const FORA = ['agua','plano_alimentar','comer_treino','sono'];
  for(let i = MA_SUGGESTIONS.length - 1; i >= 0; i--) if(FORA.includes(MA_SUGGESTIONS[i].key)) MA_SUGGESTIONS.splice(i, 1);
  if(MA_ANSWERS.plano_alimentar) MA_ANSWERS.plano_alimentar = ()=>MT_RC22_SAIU + ' Para alimentação, o ideal é um nutricionista.';
}catch(e){}
if(typeof maTryCommand === 'function'){
  const _maCmdRC22 = maTryCommand;
  maTryCommand = function(txt){
    const t = (typeof mtNorm === 'function' ? mtNorm(txt) : String(txt).toLowerCase());
    if(/\b(bebi|tomei)\b.*\b(agua|ml|litro|copo)/.test(t) || /\b(registr|anot)\w*\b.*\b(agua|sono|refeic|comida|cafe da manha|almoco|janta)/.test(t) || /\b(dormi|fui dormir)\b.*\b(\d|hora|as )/.test(t))
      return { done:true, msg: MT_RC22_SAIU + ' Seus treinos, cargas e corridas continuam aqui. 💪' };
    return _maCmdRC22.apply(this, arguments);
  };
}

// ---------- 2. conquistas ----------
const MT_CONQ_FICAM = ['first_workout','week_goal','comeback','consistent','century','bday_active',
  'streak_7','streak_30',
  'lift_10','lift_50','lift_100','first_pr','pr_20',
  'run_10','run_50','run_km_100','run_5k_run','run_10k_run','run_21k_run','run_42k_run','run_pr_pace',
  'walk_10','walk_5k','bike_10','bike_50k',
  'cali_1','cali_barra5','hib_semana','hib_12','dupla_1'];
let MT_CONQ_SAIRAM = [];
try{
  if(Array.isArray(TROPHIES)){
    MT_CONQ_SAIRAM = TROPHIES.filter(t=>!MT_CONQ_FICAM.includes(t.id)).map(t=>t.id)
      // as secretas de hábito de sono/alimentação eram acrescentadas pela parte 99 (código removido na RC 22)
      .concat(['sec_sono_diario','sec_sono_regular','sec_sono_volta','sec_prato_7','sec_agua_5','sec_colorido','sec_treino_sono','sec_duas_frentes','sec_tres_frentes']);
    for(let i = TROPHIES.length - 1; i >= 0; i--) if(!MT_CONQ_FICAM.includes(TROPHIES[i].id)) TROPHIES.splice(i, 1);
  }
}catch(e){ console.log('RC 22 (conquistas):', e); }
function mtRc22LimpaConquistas(){
  try{
    if(!Array.isArray(state.trophies)) return false;
    const antes = state.trophies.length;
    state.trophies = state.trophies.filter(id=>!MT_CONQ_SAIRAM.includes(id));
    if(state.trophyDates) MT_CONQ_SAIRAM.forEach(id=>{ delete state.trophyDates[id]; });
    return state.trophies.length !== antes;
  }catch(e){ return false; }
}
mtGancho('saveData', { antes(){ mtRc22LimpaConquistas(); } });
if(typeof window.unlockTrophy === 'function'){
  const _unlockRC22 = window.unlockTrophy;
  window.unlockTrophy = function(id){ if(MT_CONQ_SAIRAM.includes(id)) return false; return _unlockRC22.apply(this, arguments); };
}
// na abertura: limpa o que já está na conta (uma vez por sessão)
mtGancho('renderHome', { depois(){ try{ if(window.__rc22Limpo) return; window.__rc22Limpo = true; const a = mtRc22LimpaDados(), b = mtRc22LimpaConquistas(); if(a || b) saveData(); }catch(e){} } });

Object.assign(window, { MT_CONQ_FICAM, mtRc22LimpaDados, mtRc22LimpaConquistas, mtRc22Texto });
