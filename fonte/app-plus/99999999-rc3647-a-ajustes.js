// =====================================================================
// RC 36.47 — ajustes vistos no aparelho
// • Histórico e detalhes: velocidade com vírgula (registros antigos guardaram "4.2 km/h") e nome sem emoji no campo de editar.
//   Só na tela: o registro guardado não é regravado.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const VEL = /(\d)\.(\d+)(\s*km\/h)/g;
  function virgula(r){ if(!r || !/\d\.\d+\s*km\/h/.test(r.textContent)) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())){ const t = n.data.replace(VEL, '$1,$2$3'); if(t !== n.data) n.data = t; } }
  const lista = () => virgula(document.getElementById('history-list'));
  mtGancho('goTab', { depois(t){ if(t === 'history'){ lista(); mtLogo(lista, 60); } } });
  if(typeof window.renderHistory === 'function') mtGancho('renderHistory', { depois(){ lista(); mtLogo(lista, 0); } });
  if(typeof window.openHistoryEntry === 'function') mtGancho('openHistoryEntry', { depois(){
    virgula(document.getElementById('modal-inner')); const i = document.getElementById('he-name'); if(!i) return;
    const v = i.value.replace(/^(?:\p{Extended_Pictographic}|\u200d|\ufe0f|[\u{1F3FB}-\u{1F3FF}])+\s*/u, ''); if(v && v !== i.value) i.value = v; } });
})();
