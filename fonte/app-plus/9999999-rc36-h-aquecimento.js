// =====================================================================
// RC 36.2 (Etapa 4, parte H) — SÉRIES DE AQUECIMENTO com a carga da pessoa.
// Antes: "faça 1–2 séries leves de aquecimento" (genérico). Agora, no cartão
// "Orientações do treino", o primeiro exercício com carga de cada região do
// treino (pernas, empurrar, puxar; até 2) recebe séries concretas:
//   1 × 10 com ~50% e 1 × 5 com ~70% da última carga de trabalho;
//   carga de trabalho alta (≥ 60 kg): + 1 × 3 com ~85%.
// Sem carga anterior registrada: orientação relativa ("metade do que pretende usar").
// As séries de aquecimento não são registradas nem entram na evolução de carga.
// =====================================================================
const MT36Q = (function(){
  function passo(kg){ return kg < 20 ? 0.5 : kg < 60 ? 1 : 2.5; }
  function arred(v, ref){ const p = passo(ref); return Math.max(p, Math.round(v / p) * p); }
  function fmt(v){ return (v % 1 ? String(v).replace('.', ',') : String(v)) + ' kg'; }
  // séries de aquecimento para uma carga de trabalho (kg)
  function series(kg){
    if(!(+kg > 0)) return [];
    const out = [{ reps:10, kg: arred(kg * 0.5, kg), pct:50 }, { reps:5, kg: arred(kg * 0.7, kg), pct:70 }];
    if(kg >= 60) out.push({ reps:3, kg: arred(kg * 0.85, kg), pct:85 });
    return out.filter((s, i, a) => s.kg < kg && (!i || s.kg > a[i - 1].kg));
  }
  function texto(nome, kg){
    const S = series(kg);
    if(!S.length) return `Em <b>${nome}</b>: 1–2 séries leves com cerca de metade da carga que você pretende usar.`;
    return `Em <b>${nome}</b>: ${S.map(s => `1 × ${s.reps} com ~${fmt(s.kg)}`).join(', ')} (cerca de ${S.map(s => s.pct + '%').join(', ')} da sua última carga, ${fmt(kg)}).`;
  }
  return { series, texto, arred };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT36Q;
if(typeof window !== 'undefined'){
  window.MT36Q = MT36Q;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(String(s)) : String(s));
  function ultimaCarga(id){
    try{
      const L = ((state.progress || {})[id] || []).filter(p => p && p.sets && p.sets.length);
      if(!L.length) return 0;
      return Math.max(0, ...L[L.length - 1].sets.map(s => +s.peso || 0));
    }catch(e){ return 0; }
  }
  function regiao(ex){
    const p = ex.part || '';
    if(/Pernas|Glúteos|Panturrilha/.test(p)) return 'pernas';
    if(/Costas|Bíceps|Trapézio/.test(p)) return 'puxa';
    if(/Peito|Ombro|Tríceps/.test(p)) return 'empurra';
    return '';
  }
  // usado pelo guia do treino (mmGuia): exercícios do treino → texto do aquecimento com carga
  window.mt36AquecTexto = function(exs){
    try{
      const vistos = new Set(), linhas = [];
      (exs || []).forEach(e0 => {
        if(linhas.length >= 2) return;
        const e = (typeof _exPlano === 'function' ? _exPlano(e0) : e0) || e0;
        let classe = ''; try{ classe = typeof mtEquipClasse === 'function' ? mtEquipClasse(e) : ''; }catch(err){}
        if(['corpo', 'improvisado', 'elastico'].includes(classe)) return;
        try{ if(typeof exExigeTempo === 'function' && exExigeTempo(e.id)) return; }catch(err){}
        const r = regiao(e); if(!r || vistos.has(r)) return;
        vistos.add(r);
        linhas.push(MT36Q.texto(esc(e.name), ultimaCarga(e.id)));
      });
      if(!linhas.length) return '';
      return 'Aquecimento antes das séries do treino. ' + linhas.join(' ') + ' Essas séries não são registradas e não entram na evolução de carga.';
    }catch(e){ return ''; }
  };
}
