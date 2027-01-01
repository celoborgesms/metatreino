// =====================================================================
// MetaTreino 2027.3.0 — app-plus.js
// Camada de evolução carregada DEPOIS do app.js. Não recria nada que já funciona:
// estende, corrige e acrescenta. Todas as funções do app.js continuam valendo.
//
// O que fica em cada parte: veja MAPA-DO-CODIGO.md (na raiz do projeto).
// Para montar este arquivo: python3 fonte/montar.py
// =====================================================================
'use strict';

const MTP = { versao: '2027.3.0' };

// ---------- GANCHOS ----------
// Jeito único de acrescentar comportamento às funções de tela do app.js, sem
// empilhar camadas uma dentro da outra:
//   mtGancho('renderHome', { depois(){ ... } })   → roda depois da função
//   mtGancho('renderHome', { antes(){ ... } })    → roda antes
// Ordem igual à das antigas camadas: "antes" do mais novo para o mais antigo,
// "depois" do mais antigo para o mais novo (ordem dos arquivos). Cada gancho roda
// isolado: um erro num gancho é registrado no console e não derruba a tela.
// Funções com ganchos: ver MAPA-DO-CODIGO.md (seção "Ganchos").
const _MT_GANCHOS = {};
function mtGancho(nome, g){
  const atual = window[nome];
  if(typeof atual !== 'function') return;
  let reg = _MT_GANCHOS[nome];
  if(!reg || reg.fn !== atual){
    // primeira vez — ou alguém embrulhou a função por fora depois: abre uma nova camada
    const orig = atual; const R = { antes:[], depois:[] };
    const roda = (lista, ctx, args, onde)=>{ for(const f of lista){ try{ f.apply(ctx, args); }catch(e){ console.log(nome + ' (' + onde + '):', e); } } };
    const assinc = orig.constructor && orig.constructor.name === 'AsyncFunction';
    R.fn = assinc
      ? async function(){ roda(R.antes.slice().reverse(), this, arguments, 'antes'); const r = await orig.apply(this, arguments); roda(R.depois, this, arguments, 'depois'); return r; }
      : function(){ roda(R.antes.slice().reverse(), this, arguments, 'antes'); const r = orig.apply(this, arguments); roda(R.depois, this, arguments, 'depois'); return r; };
    window[nome] = R.fn; _MT_GANCHOS[nome] = reg = R;
  }
  if(g.antes) reg.antes.push(g.antes);
  if(g.depois) reg.depois.push(g.depois);
}
// RC 36.32: ajustes que precisam MEDIR a tela (e obrigam o navegador a recalcular tudo na hora) rodam uma vez só, no fim da
// tarefa e antes de a tela ser pintada — antes rodavam a cada pedaço do Início que era redesenhado.
const _umaVez = new Set();
function mtUmaVez(f){ if(_umaVez.has(f)) return; _umaVez.add(f); Promise.resolve().then(()=>{ _umaVez.delete(f); try{ f(); }catch(e){ console.log('ajuste da tela:', e); } }); }
const DIA_MS = 86400000;
function mtNorm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function mtEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function mtJsStr(s){ return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"); }
function mtDia0(t){ const d = new Date(t==null?Date.now():t); d.setHours(0,0,0,0); return d.getTime(); }
function mtLS(k, v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } }
function mtAllHist(){ return [...((state.modules.lift&&state.modules.lift.history)||[]), ...((state.modules.run&&state.modules.run.history)||[])].filter(x=>x&&x.at).sort((a,b)=>a.at-b.at); }
// histórico unificado com o tipo de cada sessão: musculacao | corrida | caminhada | bike
// RC 36.32: uma abertura do Início pede esta lista dezenas de vezes, e copiar e ordenar anos de treino a cada pedido travava
// a tela por segundos. A lista pronta vale só até o fim da mesma tarefa, e só enquanto os registros forem os mesmos.
let _histC = null; const _HIST_CAMPOS = ['at','distance','duration','activity','adicional','rpe','feel','name','exercisesDone'];
function _histIgual(c, L, R){
  if(c.L !== L || c.R !== R || c.o.length !== L.length + R.length) return false;
  for(let i = 0; i < c.o.length; i++){ const x = i < L.length ? L[i] : R[i - L.length], y = c.c[i]; if(c.o[i] !== x) return false; if(x) for(const k of _HIST_CAMPOS) if(x[k] !== y[k]) return false; }
  return true;
}
function mtHist(){
  const L = (state.modules.lift&&state.modules.lift.history)||[], R = (state.modules.run&&state.modules.run.history)||[];
  if(_histC && _histIgual(_histC, L, R)) return _histC.r.slice();
  const c = [...L.map(x=>Object.assign({}, x, {_t:'musculacao'})), ...R.map(x=>Object.assign({}, x, {_t: (!x.activity||x.activity==='corrida') ? 'corrida' : x.activity}))];
  const r = c.filter(x=>x&&x.at).sort((a,b)=>a.at-b.at);
  if(!_histC) Promise.resolve().then(()=>{ _histC = null; });
  _histC = { L, R, o:[...L, ...R], c, r };
  return r.slice();
}
function mtDiasAtivos(desde, ate){ const s = new Set(); mtAllHist().forEach(x=>{ if(x.at>=desde && x.at<(ate||Infinity)) s.add(mtDia0(x.at)); }); return s; }
/* mtFmtKm: a versão que vale está em 01-94-legado-extraido-rc28.1 */
/* mtFmtData: a versão que vale está em 01-94-legado-extraido-rc28.1 */
function mtSemanaIni(t){ const d = new Date(mtDia0(t)); const wd = d.getDay()===0?7:d.getDay(); d.setDate(d.getDate()-(wd-1)); return d.getTime(); }
// administrador (principal ou secundário autorizado) — o Firestore confere de novo no servidor
function mtAdmin(){ return mtPrincipal() || !!(state.user && state.user.isAdmin); }
function mtPrincipal(){ return String((state.user&&state.user.email)||'').toLowerCase() === String(ADMIN_EMAIL).toLowerCase(); }
function mtPaceStr(minPorKm){ if(!isFinite(minPorKm) || minPorKm<=0) return '—'; const m = Math.floor(minPorKm); let s = Math.round((minPorKm-m)*60); let mm = m; if(s===60){ mm++; s=0; } return mm+':'+String(s).padStart(2,'0')+'/km'; }

