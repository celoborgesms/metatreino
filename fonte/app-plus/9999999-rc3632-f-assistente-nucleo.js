// =====================================================================
// RC 36.32 — META ASSISTENTE: contas puras usadas pelos cartões, pelo resumo da semana e pela IA.
// Teste: testes/rc3632-assistente.test.js
//  alvoVolume: depois de uma semana muito acima do normal, voltar à média antiga pode ser irreal (de 20 km para 2,5 km).
//     A referência é a maior entre metade desta semana e 10% acima da média, sem passar do que foi feito.
//  filtraPlanejamento: o assunto "Planejamento" levava à IA frases e médias de sono, cargas e corrida mesmo com esses
//     assuntos desligados. Agora cada parte só vai se o assunto dela estiver ligado.
//  aumentaEsforco: uma sugestão aumenta séries, repetições, dias ou volume?
// =====================================================================
const MT32A = (function(){
  const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  function alvoVolume(semana, media, un){
    semana = +semana || 0; media = +media || 0; if(!(semana > 0)) return null;
    let v = Math.min(semana, Math.max(semana / 2, media * 1.1)); const passo = un === 'min' ? 5 : v >= 10 ? 1 : .5;
    v = Math.max(passo, Math.round(v / passo) * passo); return Math.min(v, semana);
  }
  const alvoTxt = (mod, b) => { const v = alvoVolume(b.semana, b.mediaAnterior, b.unidade); return v ? 'Na próxima semana, fique perto de ' + n1(v) + ' ' + b.unidade + ' de ' + mod + ', com a maior parte leve, e volte a subir aos poucos.' : ''; };
  // P = assuntos.planejamento; ok = Set dos assuntos autorizados. Devolve uma cópia.
  function filtraPlanejamento(P, ok){
    if(!P || typeof P !== 'object') return P; const o = JSON.parse(JSON.stringify(P)), tem = k => ok.has(k);
    if(o.resumoDaSemana && !(tem('musculacao') && tem('corrida') && tem('recuperacao'))) ['pontosPositivos', 'pontosDeAtencao', 'recomendacao'].forEach(k => delete o.resumoDaSemana[k]);
    Object.values(o.evolucao30_60_90 || {}).forEach(j => { if(!j || typeof j !== 'object') return;
      if(!tem('musculacao')) delete j.musculacao; if(!tem('corrida')) ['corrida', 'caminhada', 'ciclismo'].forEach(k => delete j[k]); if(!tem('recuperacao')) delete j.sono; });
    return o;
  }
  const maior = s => Math.max(0, ...(String(s == null ? '' : s).match(/\d+/g) || []).map(Number));
  // ex = exercício como está hoje (só para ajustar_series)
  function aumentaEsforco(p, ex){
    if(!p) return false;
    if(p.tipo === 'ajustar_series') return !!ex && (+p.series > +ex.sets || maior(p.repeticoes) > maior(ex.reps));
    if(p.tipo === 'ajustar_corrida') return +p.volume_pct > 0;
    return ['ficha', 'plano_semanal', 'plano_dupla', 'meta_semanal'].includes(p.tipo);
  }
  return { alvoVolume, alvoTxt, filtraPlanejamento, aumentaEsforco, n1 };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT32A;
