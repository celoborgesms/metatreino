// =====================================================================
// RC 36.6 — FORMATAÇÃO ÚNICA DE NÚMEROS (MTFmt).
// Motivo (print real da 36.5): o calendário mostrou "6 h 2.2999999999999545 min".
// A soma de durações vinha em minutos com casas decimais (relógio importado) e o
// resto da divisão por 60 ia direto para a tela. Regra daqui em diante: nenhuma
// tela monta tempo, distância, peso ou porcentagem "na mão" — usa estas funções,
// que arredondam ANTES de dividir e escrevem no padrão brasileiro (vírgula).
//   MTFmt.dur(126)      → "2 h 6 min"      MTFmt.dur(45.4) → "45 min"   MTFmt.dur(120) → "2 h"
//   MTFmt.horas(7.5)    → "7 h 30 min"     (sono: nunca segundos)
//   MTFmt.km(5.2499)    → "5,2 km"         MTFmt.kg(62.5) → "62,5 kg"   MTFmt.pct(33.33) → "33%"
//   MTFmt.num(1234.5,1) → "1.234,5"
// Exposto em window.MTFmt e em module.exports (testes Node).
// =====================================================================
const MTFmt = (function(){
  const ok = v => typeof v === 'number' ? isFinite(v) : (v != null && v !== '' && isFinite(+v));
  function num(v, casas){
    if(!ok(v)) return '0';
    casas = casas == null ? 0 : casas;
    const f = Math.pow(10, casas);
    let x = Math.round(+v * f) / f;
    if(Object.is(x, -0)) x = 0;
    const neg = x < 0; x = Math.abs(x);
    const int = Math.floor(x), dec = Math.round((x - int) * f);
    let s = String(int).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if(casas > 0 && dec > 0) s += ',' + String(dec).padStart(casas, '0').replace(/0+$/, '');
    return (neg ? '−' : '') + s;
  }
  // minutos (aceita fração) → "2 h 6 min"; arredonda o TOTAL primeiro
  function dur(min, opc){
    const o = opc || {};
    let t = ok(min) ? Math.round(+min) : 0;
    if(t < 0) t = 0;
    const h = Math.floor(t / 60), m = t % 60;
    if(!h) return m + ' min';
    if(!m) return h + ' h';
    return o.curto ? h + 'h' + String(m).padStart(2, '0') : h + ' h ' + m + ' min';
  }
  // horas decimais (sono) → arredonda para o minuto
  function horas(h){ return ok(h) ? dur(+h * 60) : '—'; }
  // segundos → "1 h 2 min" (ou "45 s" quando < 1 min)
  function seg(s){
    if(!ok(s)) return '0 s';
    const t = Math.round(+s);
    return t < 60 ? Math.max(0, t) + ' s' : dur(t / 60);
  }
  const km = (v, casas) => num(v, casas == null ? 1 : casas) + ' km';
  const kg = (v, casas) => num(v, casas == null ? 1 : casas) + ' kg';
  const pct = (v, casas) => num(v, casas || 0) + '%';
  // procura números "quebrados" (ponto flutuante vazado) em um texto: 2.2999999999999545, 0.30000000000000004
  const VAZADO = /\d[.,]\d{5,}/;
  function vazado(txt){ return VAZADO.test(String(txt || '')); }
  return { num, dur, horas, seg, km, kg, pct, vazado };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MTFmt;
if(typeof window !== 'undefined') window.MTFmt = MTFmt;
