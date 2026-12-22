// =====================================================================
// 9991. RC 24 — o esforço informado ao salvar o treino passa a pesar quando se REPETE
// ---------------------------------------------------------------------
// Auditoria (RC 24): o "Qual foi o esforço do treino?" (1 a 10, ao salvar a musculação) é gravado na própria
// sessão (history[].rpe, vai para a nuvem e para o arquivo anual) e já era usado:
//   • na dica de carga de cada exercício (smartProgressionHint): esforço ≤ 7 libera subir; 2 sessões do exercício
//     no limite (9+) COM repetições caindo → −10%;
//   • na prontidão do dia (2 últimas sessões 9+ → manter), no motor de recuperação (esforço seguido) e no
//     assistente (grupo que mais pesa, padrões de recuperação).
// Faltava: o mesmo TREINO no limite várias vezes, com as repetições ainda dentro da faixa. Nesse caso a dica do
// exercício ainda podia dizer "suba a carga". Agora:
//   • treino no limite = das 3 últimas sessões daquele treino (A, B…) com esforço informado, 2+ com 9 ou 10 e a
//     mais recente 8+. Uma resposta isolada NÃO conta.
//   • a dica "suba a carga" dos exercícios desse treino vira "mantenha a carga hoje", com os números;
//   • o Meta Assistente comenta uma vez por semana (observação "limite"; chave própria na Iniciativa).
// Nada muda no plano nem na ficha.
// =====================================================================
function _lmHist(){ return ((((state.modules||{}).lift)||{}).history||[]).filter(h=>h && +h.at).slice().sort((a,b)=>a.at - b.at); }
function mtTreinoNoLimite(k){
  const S = _lmHist().filter(h=>String(h.id) === String(k) && +h.rpe >= 1 && +h.rpe <= 10).slice(-3);
  if(S.length < 2) return null;
  const altos = S.filter(h=>+h.rpe >= 9).length; const ult = +S[S.length-1].rpe;
  if(altos < 2 || ult < 8) return null;
  if(Date.now() - S[S.length-1].at > 21*86400000) return null;   // antigo: já não diz nada sobre hoje
  return { k:String(k), nome:S[S.length-1].name || ('Treino ' + k), rpes:S.map(h=>+h.rpe), ultimo:S[S.length-1].at };
}
// em qual treino o exercício foi feito por último
function _lmTreinoDoEx(exId){ const H = _lmHist(); for(let i = H.length - 1; i >= 0; i--){ if((H[i].exercisesDone||[]).some(e=>e.id === exId)) return H[i].id; } return null; }
function mtTreinosNoLimite(){
  const P = state.modules.lift && state.modules.lift.plan; if(!P) return [];
  return (P.workouts||[]).map(w=>mtTreinoNoLimite(w.k)).filter(Boolean);
}
if(typeof window.smartProgressionHint === 'function'){
  const _hintRC24 = window.smartProgressionHint;
  window.smartProgressionHint = function(exId){
    const h = _hintRC24.apply(this, arguments);
    try{
      if(!h || h.cls !== 'card-ok') return h;
      const k = _lmTreinoDoEx(exId); const L = k != null ? mtTreinoNoLimite(k) : null; if(!L) return h;
      return { cls:'card-info', limite:true, txt:`🧭 Hoje mantenha a carga. As últimas sessões do ${mtEsc(L.nome.split(' — ')[0])} foram no limite (esforço ${L.rpes.join(', ')}/10). Subir agora tende a piorar a execução; quando o esforço do treino voltar a 8 ou menos, o app volta a sugerir aumento.` };
    }catch(e){ return h; }
  };
}
// ---------- Meta Assistente ----------
try{
  if(typeof MA_OBS_ORDEM !== 'undefined' && !MA_OBS_ORDEM.some(x=>x[0] === 'limite')){
    const i = MA_OBS_ORDEM.findIndex(x=>x[0] === 'parado');
    MA_OBS_ORDEM.splice(i >= 0 ? i : MA_OBS_ORDEM.length, 0, ['limite', ()=>{ const L = mtTreinosNoLimite()[0]; if(!L) return null; return { tipo:'limite', id:'limite_' + L.k + '_' + mtSemanaIni(Date.now()), L }; }]);
  }
  if(typeof MA_PRO_ITENS !== 'undefined' && !MA_PRO_ITENS.some(x=>x[0] === 'limite')) MA_PRO_ITENS.splice(3, 0, ['limite', 'Treino pesado demais', 'Quando o mesmo treino fica no limite (esforço 9–10) várias vezes.']);
}catch(e){ console.log('esforço repetido (assistente):', e); }
const LM_VOZ = {
  parceiro: L=>`Reparei que o <b>${L.n}</b> tem ficado no limite: esforço ${L.r} nas últimas vezes. Não é motivo para parar — mas vale <b>segurar a carga</b> por enquanto e caprichar na execução. Quando ele voltar a ficar em 8 ou menos, a gente volta a subir. 💪`,
  direto: L=>`<b>${L.n}</b>: esforço ${L.r} nas últimas sessões. Segure as cargas até o esforço voltar a 8 ou menos.`,
  calmo: L=>`O <b>${L.n}</b> tem pedido muito de você (esforço ${L.r}). Tudo bem: mantenha as cargas por enquanto e deixe o corpo se acostumar.`,
  analitico: L=>`<b>${L.n}</b>: esforço informado ${L.r} nas 3 últimas sessões (2+ em 9–10). Recomendação: manter a carga; a dica de aumento volta quando o esforço da sessão for ≤ 8.`
};
if(typeof window.mtMaObsHTML === 'function'){
  const _obsRC24 = window.mtMaObsHTML;
  window.mtMaObsHTML = function(o){
    if(o && o.tipo === 'limite'){ let p = 'parceiro'; try{ p = mtPersona(); }catch(e){} const f = LM_VOZ[p] || LM_VOZ.parceiro;
      return f({ n:mtEsc(o.L.nome.split(' — ')[0]), r:o.L.rpes.join(', ') }) + '<br><br>' + _maB('Ver o treino', `mtMaAcao('fazer','lift','${mtEsc(o.L.k)}')`, true) + _maB('Não avisar disso', `mtMaAcao('desliga','limite')`); }
    return _obsRC24.apply(this, arguments);
  };
}
if(typeof window.mtMaObsBolha === 'function'){
  const _bolRC24 = window.mtMaObsBolha;
  window.mtMaObsBolha = function(o){ if(o && o.tipo === 'limite') return `${o.L.nome.split(' — ')[0]} no limite nas últimas vezes. Uma dica rápida.`; return _bolRC24.apply(this, arguments); };
}
Object.assign(window, { mtTreinoNoLimite, mtTreinosNoLimite });
