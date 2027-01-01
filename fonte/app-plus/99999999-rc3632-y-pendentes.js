// =====================================================================
// RC 36.36 — pendências de outras versões
//  • "Última:" vazio: o registro mais recente às vezes não tem série nenhuma. Agora vale o último que TEM séries.
//  • O mesmo movimento com dois códigos (musculação e calistenia): quem só registrou por um nome vê a
//    última vez também no outro. É só leitura: nada é juntado, movido ou apagado no histórico.
//  • PDF do treino com o corpo novo (o desenho antigo fica de reserva se a imagem não carregar).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const PARES = [
    ['flexao-de-braco','flexao-tradicional'], ['flexao-inclinada-pes-elevados','flexao-declinada'], ['flexao-com-maos-elevadas','flexao-inclinada'],
    ['flexao-fechada-diamante','flexao-diamante'], ['flexao-pike-elevada','pike-push-up-com-pes-elevados'], ['barra-fixa','barra-fixa-pronada'],
    ['chin-up-barra-pegada-supinada','chin-up-pegada-supinada'], ['remada-invertida-mesa-barra-baixa','australian-pull-up-remada-invertida'],
    ['mergulho-nas-paralelas','dips-nas-paralelas'], ['agachamento-livre-peso-corporal','agachamento-livre'], ['agachamento-jump','agachamento-com-salto'],
    ['afundo-alternado','avanco-alternado'], ['ponte-de-gluteo','ponte-de-gluteos'], ['ponte-com-uma-perna','elevacao-pelvica-unilateral'],
    ['panturrilha-em-pe-peso-corporal','elevacao-de-panturrilha'], ['elevacao-de-pernas','elevacao-de-pernas-deitado'],
    ['prancha-plank','prancha'], ['hollow-hold','hollow-body-hold']   // RC 36.37
  ];
  // RC 36.37: exercício de segurar da calistenia (prancha, L-sit, front lever...) é medido em segundos também fora do plano; antes aparecia "30 reps"
  const iso0 = window.exBankIsIso;
  if(typeof iso0 === 'function') window.exBankIsIso = function(id){ return iso0.apply(this, arguments) || !!(typeof CALI_EX !== 'undefined' && CALI_EX[id] && CALI_EX[id].unit === 't'); };
  const PAR = {}; PARES.forEach(([a, b]) => { PAR[a] = b; PAR[b] = a; }); window.MT_EX_PARES = PAR;
  const vale = s => s && ((+s.reps || 0) > 0 || (+s.peso || 0) > 0);
  const ultimo = id => { const L = (state.progress || {})[id] || []; for(let i = L.length - 1; i >= 0; i--) if(L[i] && (L[i].sets || []).some(vale)) return L[i]; return null; };
  const antes = window.getLastLog;
  if(typeof antes === 'function') window.getLastLog = function(id){
    const r = antes.apply(this, arguments);
    try{
      if(r && (r.sets || []).some(vale)) return r;
      const u = ultimo(id); if(u) return u;
      const g = PAR[id] && ultimo(PAR[id]); if(g) return JSON.parse(JSON.stringify(g));   // cópia: ninguém altera o registro do outro nome por engano
      return null;
    }catch(e){ return r; }
  };

  const guarda = {};
  const dado = n => guarda[n] || (guarda[n] = fetch(`./cena/${n}.webp`).then(r => { if(!r.ok) throw new Error(n); return r.blob(); }).then(b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); })).catch(e => { delete guarda[n]; throw e; }));
  window.mtPdfCorpo = async function(papeis, C){
    try{
      const sx = _mmSexo() === 'f' ? 'f' : 'm', P = _pdfHexDe(C.p), S2 = _pdfHexDe(_pdfMistura(C.p, 0.55)); let o = '', x = -4;
      for(const v of ['frente', 'costas']){
        const [c, t] = await Promise.all([dado(`corpo-${sx}-${v}`), dado(`tinta-${sx}-${v}`)]);
        const d = document.createElement('div'); d.innerHTML = mmCorpoSVG(v, sx);
        const m = [...d.querySelectorAll('.mm-m[data-m]')].filter(e => papeis[e.dataset.m]).map(e => `<path d="${e.getAttribute('d')}" fill="${papeis[e.dataset.m] === 'prim' ? P : S2}"/>`).join('');
        o += `<g transform="translate(${x},2) scale(.3539)"><image href="${c}" width="576" height="1232"/><mask id="t${v}" maskUnits="userSpaceOnUse" x="0" y="0" width="576" height="1232"><image href="${t}" width="576" height="1232"/></mask><g mask="url(#t${v})" style="mix-blend-mode:hard-light">${m}</g></g>`; x += 196;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 392 440">${o}</svg>`;
    }catch(e){ console.log('corpo do PDF:', e); return null; }
  };
})();
