// =====================================================================
// 99. RC 18 — Etapa 5: conceito de carga (halteres, barra, máquina, um lado)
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
// 2) (RC 22) As conquistas secretas de hábito de sono e alimentação saíram junto com esses módulos.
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


// ---------- chaves locais pessoais novas da RC 18 (não passam para outra conta no mesmo aparelho) ----------
try{ ['mt_mod_sugerida'].forEach(k=>{ if(!MT_LOCAL_PESSOAL.includes(k)) MT_LOCAL_PESSOAL.push(k); }); ['mt_pers_','mt_aviso_ma_'].forEach(p=>{ if(!MT_LOCAL_PESSOAL_PREFIXOS.includes(p)) MT_LOCAL_PESSOAL_PREFIXOS.push(p); }); }catch(e){}

(function(){ if(document.getElementById('rc18-e5-css')) return; const s = document.createElement('style'); s.id = 'rc18-e5-css';
s.textContent = `.sl-carga-dica{margin:4px 0 8px;padding:8px 10px;border-radius:10px;background:rgba(var(--primary-rgb),.08);font-size:12.5px;line-height:1.4;color:var(--text)}`;
document.head.appendChild(s); })();
Object.assign(window, { mtCargaInfo });
