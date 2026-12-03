// =====================================================================
// 99. RC 18 — Etapa 5: conceito de carga (halteres, barra, máquina, um lado) e conquistas secretas de hábito
// ---------------------------------------------------------------------
// 1) CONCEITO DA CARGA (o que o aluno digita no campo "kg"):
//      dois halteres (supino/rosca/desenvolvimento com halteres): o peso de UM halter — 10 kg em cada mão = 10;
//      um halter só (goblet, serrote, concentrada, kettlebell): o peso desse halter;
//      unilateral em máquina/polia: a carga de um lado;
//      barra (livre ou Smith): o total que você costuma anotar (barra + anilhas), sempre do mesmo jeito;
//      máquina/polia: o número da carga do aparelho;
//      peso do corpo: só repetições; colete/anilha/halter vão em "+ Usei carga extra" (RC 3), à parte.
//    É exatamente como o app já guardava: o motor de volume (parte 80) usa a carga registrada × repetições, SEM
//    dobrar halter. Nada é migrado nem recalculado (o histórico continua idêntico); o que muda é que a tela agora
//    diz qual peso informar (cabeçalho e dica no registro de séries) e o card diz "por halter".
//    mtCargaInfo(exId) → { modo, cab, dica, fator }. "fator" = quantas vezes a carga registrada se repete no
//    movimento (2 para dois halteres). É informativo: nenhum cálculo do app usa o fator, para não dobrar volume.
// 2) CONQUISTAS SECRETAS de hábito (só aparecem depois de ganhas, como as outras secretas):
//      sono: 7 noites seguidas registradas no próprio dia · horário de dormir regular (10 de 14 noites, variação
//      ≤ 30 min) · voltou a registrar o sono depois de 7+ dias e manteve 3 noites;
//      alimentação: refeições marcadas 7 dias seguidos · meta de água em 5 de 7 dias · 5 frutas/verduras/legumes
//      diferentes anotados em 14 dias;
//      integração: semana com o plano em dia e 5+ noites registradas · corrida e musculação do plano completas na
//      mesma semana · semana com plano, sono e alimentação acompanhados.
//    Critérios objetivos, sem premiar dormir pouco, treinar demais ou comer menos (nada conta horas mínimas/máximas
//    de sono, calorias ou volume extra). Contra registro falso: sequência de sono/refeições só conta o que foi anotado
//    no próprio dia ou na manhã seguinte (preencher a semana inteira de uma vez não desbloqueia). Cada uma aparece
//    uma vez, pela fila de conquistas de sempre (sem notificação extra).
// =====================================================================

// ---------- 1. carga ----------
function mtCargaInfo(exId){
  let nome = ''; try{ nome = (typeof nomeDoEx === 'function' ? nomeDoEx(exId) : '') || ''; }catch(e){}
  const n = mtNorm(nome + ' ' + String(exId||'').replace(/-/g, ' '));
  let tipo = 'carga'; try{ if(typeof exTipoRegistro === 'function') tipo = exTipoRegistro(exId); }catch(e){}
  if(tipo !== 'carga') return { modo:'corpo', cab:'CARGA (kg)', dica:'', fator:1 };
  const unil = /unilateral|um braco|uma perna|single|isolad/.test(n);
  if(/halteres/.test(n) && !/um halter|1 halter/.test(n)) return unil
    ? { modo:'um', cab:'KG DO HALTER', dica:'Informe o peso do halter que você usou.', fator:1 }
    : { modo:'par', cab:'KG POR HALTER', dica:'Informe o peso de UM halter. Ex.: 10 kg em cada mão → 10.', fator:2 };
  if(/halter|kettlebell|kettle|concentrad|serrote|goblet/.test(n)) return { modo:'um', cab:'KG DO HALTER', dica:'Informe o peso do halter (ou kettlebell) que você usou.', fator:1 };
  if(unil && /maquina|polia|cabo|crossover|cadeira|mesa|leg press|cross/.test(n)) return { modo:'lado', cab:'KG (UM LADO)', dica:'Informe a carga de um lado.', fator:1 };
  if(/smith|barra/.test(n) && !/barra fixa|na barra fixa|paralela/.test(n)) return { modo:'barra', cab:'KG TOTAL', dica:'Informe o total que você costuma anotar (barra + anilhas), sempre do mesmo jeito.', fator:1 };
  if(/maquina|polia|cabo|crossover|leg press|cadeira|mesa|hack|puxada|pulldown|peck|voador|graviton|pec deck/.test(n)) return { modo:'maquina', cab:'KG DO APARELHO', dica:'', fator:1 };
  return { modo:'livre', cab:'CARGA (kg)', dica:'', fator:1 };
}
mtGancho('renderSetLogModal', { depois(){
  try{
    if(typeof curLog === 'undefined' || !curLog || !curLog.exId) return;
    const I = mtCargaInfo(curLog.exId); if(I.modo === 'corpo') return;
    const mi = $('modal-inner'); if(!mi) return;
    const cab = [...mi.querySelectorAll('.set-row div')].find(d=>/^CARGA \(kg\)$/i.test(d.textContent.trim())); if(cab) cab.textContent = I.cab;
    if(I.dica && !mi.querySelector('#sl-carga-dica')){ const p = mi.querySelector('h3 + p'); if(p) p.insertAdjacentHTML('afterend', `<p id="sl-carga-dica" class="sl-carga-dica">${mtEsc(I.dica)}</p>`); }
  }catch(e){}
}});
// card de musculação: "Maior carga: 10 kg por halter"
if(typeof window.mtsDeHistorico === 'function'){
  const _mtsDeHistE5 = window.mtsDeHistorico;
  window.mtsDeHistorico = function(x){
    const d = _mtsDeHistE5.apply(this, arguments);
    try{
      if(d && d.tipo === 'musculacao' && d._descBase){
        const V = typeof mtVolumeTreino === 'function' ? mtVolumeTreino(x) : null;
        if(V && V.maior && V.maior.ex){ const I = mtCargaInfo(V.maior.ex); const suf = I.modo === 'par' ? ' por halter' : I.modo === 'lado' ? ' (um lado)' : '';
          if(suf){ d._descBase = d._descBase.replace(/(Maior carga: [\d.,]+ kg)/, '$1' + suf); d.desc = d._descBase; } }
      }
    }catch(e){}
    return d;
  };
}

// ---------- 2. conquistas secretas de hábito ----------
const MT_CQ_HABITO = [
  { id:'sec_sono_diario', name:'Diário do Sono', desc:'Registrou o sono por 7 noites seguidas', g:'calendar' },
  { id:'sec_sono_regular', name:'Relógio em Dia', desc:'Foi dormir em horário regular em 10 de 14 noites', g:'hourglass' },
  { id:'sec_sono_volta', name:'De Volta à Rotina', desc:'Voltou a registrar o sono depois de uma pausa e manteve 3 noites', g:'uturn' },
  { id:'sec_prato_7', name:'Prato Acompanhado', desc:'Marcou as refeições por 7 dias seguidos', g:'calcheck' },
  { id:'sec_agua_5', name:'Hidratação em Dia', desc:'Bateu a meta de água em 5 de 7 dias', g:'batt' },
  { id:'sec_colorido', name:'Prato Colorido', desc:'Anotou 5 frutas, verduras ou legumes diferentes em 14 dias', g:'clover' },
  { id:'sec_treino_sono', name:'Treino e Descanso', desc:'Semana com o plano em dia e 5 noites de sono registradas', g:'shieldheart' },
  { id:'sec_duas_frentes', name:'Duas Frentes', desc:'Completou a corrida e a musculação do plano na mesma semana', g:'hybrid' },
  { id:'sec_tres_frentes', name:'Tudo em Sintonia', desc:'Semana com treino, sono e alimentação acompanhados', g:'target' }
];
(function(){
  try{
    MT_CQ_HABITO.forEach(c=>{
      if(!TROPHIES.some(t=>t.id === c.id)) TROPHIES.push({ secret:true, id:c.id, emoji:'✨', name:c.name, desc:c.desc, cat:'geral' });
      if(typeof TROPHY_ICO === 'object' && !TROPHY_ICO[c.id]) TROPHY_ICO[c.id] = [TROPHY_GLYPH[c.g] ? c.g : 'medal'];
    });
  }catch(e){ console.log('conquistas de hábito:', e); }
})();
const _cqDk = i=>chaveDia(new Date(Date.now() - i*86400000));
// anotado "na hora": no próprio dia ou até o meio-dia seguinte (o sono é anotado na manhã em que acordou)
function _cqNaHora(dk, em){ if(!em) return false; const fim = new Date(dk + 'T12:00:00').getTime() + 24*3600e3; return em <= fim; }
function _cqSequenciaSono(n){
  let seq = 0, melhor = 0;
  for(let i=0;i<30;i++){ const dk = _cqDk(i); const x = sonoNoite(dk);
    if(x && _cqNaHora(dk, x.em)){ seq++; melhor = Math.max(melhor, seq); } else if(i > 0 || x) seq = 0; }
  return melhor >= n;
}
function _cqRefeicoesDia(dk){ const d = (state.nutriLog||{})[dk]; if(!d) return 0; return Object.values(d).filter(x=>x === true || (x && x.ok)).length; }
function mtConquistasHabito(){
  const out = [];
  try{
    // sono
    if(typeof sonoNoite === 'function'){
      if(_cqSequenciaSono(7)) out.push('sec_sono_diario');
      const hs = []; for(let i=0;i<14;i++){ const x = sonoNoite(_cqDk(i)); if(x && x.dor){ let m = _sonoMin(x.dor); if(m != null){ if(m < 12*60) m += 1440; hs.push(m); } } }
      if(hs.length >= 10){ const md = hs.reduce((a,b)=>a+b,0)/hs.length; const dp = Math.sqrt(hs.reduce((t,v)=>t + (v-md)**2, 0)/hs.length); if(dp <= 30) out.push('sec_sono_regular'); }
      // voltou: 3 noites seguidas recentes, antes delas 7+ dias sem nenhuma noite, e antes disso já havia registros
      const tem = i=>!!sonoNoite(_cqDk(i));
      for(let a=0;a<10;a++){ if(tem(a) && tem(a+1) && tem(a+2)){ let vazio = 0, j = a+3; while(j < 60 && !tem(j)){ vazio++; j++; } if(vazio >= 7 && j < 60){ out.push('sec_sono_volta'); } break; } }
    }
    // alimentação
    let seqR = 0, melhorR = 0; for(let i=0;i<30;i++){ if(_cqRefeicoesDia(_cqDk(i)) >= 2){ seqR++; melhorR = Math.max(melhorR, seqR); } else if(i > 0) seqR = 0; }
    if(melhorR >= 7) out.push('sec_prato_7');
    try{ const meta = aguaMeta(); let ok = 0; for(let i=0;i<7;i++){ if(((state.agua||{})[_cqDk(i)]||0) >= meta) ok++; } if(ok >= 5) out.push('sec_agua_5'); }catch(e){}
    try{ const vistos = new Set(); for(let i=0;i<14;i++){ const d = (state.nutriLog||{})[_cqDk(i)] || {}; Object.values(d).forEach(m=>(m && Array.isArray(m.add) ? m.add : []).forEach(a=>{ const c = typeof nutriCatDe === 'function' ? String(nutriCatDe(a.id)||'') : ''; if(/fruta|verdura|legume|hortali/i.test(c)) vistos.add(a.id); })); }
      if(vistos.size >= 5) out.push('sec_colorido'); }catch(e){}
    // integração (semana corrente ou a anterior, fechada)
    const semana = desloc=>{
      const ini = mtSemanaIni(Date.now()) - desloc*7*86400000, fim = ini + 7*86400000; const hj = desloc ? 7 : getDayIdx();
      const r = { liftP:0, liftF:0, runP:0, runF:0, sono:0, alim:0 };
      ['lift','run'].forEach(m=>{ const mod = state.modules[m]; if(!mod || !mod.plan) return; const st = (typeof planStartTs === 'function' && planStartTs(mod)) || 0;
        (mod.plan.workouts||[]).forEach(w=>{ if(w.dayIdx > hj) return; const dia = ini + (w.dayIdx-1)*86400000; if(st && dia < mtDia0(st)) return;
          const feito = (mod.history||[]).some(h=>String(h.id) === String(w.k) && h.at >= ini && h.at < fim);
          if(m === 'lift'){ r.liftP++; if(feito) r.liftF++; } else { r.runP++; if(feito) r.runF++; } }); });
      for(let t = ini; t < Math.min(fim, Date.now() + 1); t += 86400000){ const dk = chaveDia(new Date(t)); if(typeof sonoNoite === 'function' && sonoNoite(dk)) r.sono++; if(_cqRefeicoesDia(dk) || (state.agua||{})[dk]) r.alim++; }
      r.completa = desloc > 0; return r;
    };
    [semana(1), semana(0)].forEach(S=>{
      const planoOk = (S.liftP + S.runP) >= 2 && S.liftF >= S.liftP && S.runF >= S.runP;
      if(S.completa && planoOk && S.sono >= 5) out.push('sec_treino_sono');
      if(S.completa && S.liftP >= 2 && S.runP >= 2 && S.liftF >= S.liftP && S.runF >= S.runP) out.push('sec_duas_frentes');
      if(S.completa && planoOk && S.sono >= 5 && S.alim >= 5) out.push('sec_tres_frentes');
    });
  }catch(e){ console.log('conquistas de hábito (cálculo):', e); }
  return [...new Set(out)];
}
mtGancho('checkTrophies', { depois(){ try{ mtConquistasHabito().forEach(id=>{ if(!(state.trophies||[]).includes(id)) unlockTrophy(id); }); }catch(e){} } });
// sono e alimentação não passam pelo registro de treino: confere quando eles são salvos
mtGancho('sonoRegSalva', { depois(){ try{ checkTrophies(); }catch(e){} } });
if(typeof window.sonoRapido === 'function') mtGancho('sonoRapido', { depois(){ try{ checkTrophies(); }catch(e){} } });
if(typeof window.aguaAdd === 'function') mtGancho('aguaAdd', { depois(){ try{ checkTrophies(); }catch(e){} } });
if(typeof window.nutriMarcarHome === 'function') mtGancho('nutriMarcarHome', { depois(){ try{ checkTrophies(); }catch(e){} } });

// ---------- chaves locais pessoais novas da RC 18 (não passam para outra conta no mesmo aparelho) ----------
try{ ['mt_mod_sugerida'].forEach(k=>{ if(!MT_LOCAL_PESSOAL.includes(k)) MT_LOCAL_PESSOAL.push(k); }); ['mt_pers_','mt_aviso_ma_'].forEach(p=>{ if(!MT_LOCAL_PESSOAL_PREFIXOS.includes(p)) MT_LOCAL_PESSOAL_PREFIXOS.push(p); }); }catch(e){}

(function(){ if(document.getElementById('rc18-e5-css')) return; const s = document.createElement('style'); s.id = 'rc18-e5-css';
s.textContent = `.sl-carga-dica{margin:4px 0 8px;padding:8px 10px;border-radius:10px;background:rgba(var(--primary-rgb),.08);font-size:12.5px;line-height:1.4;color:var(--text)}`;
document.head.appendChild(s); })();
Object.assign(window, { mtCargaInfo, mtConquistasHabito, MT_CQ_HABITO });
