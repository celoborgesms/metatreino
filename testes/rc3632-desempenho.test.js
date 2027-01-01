// RC 36.32 (Teste 8): as contas ficaram mais rápidas SEM mudar o resultado.
// sessoesValidas: comparada com a regra anterior (cópia fiel abaixo) em milhares de históricos sorteados.
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../fonte/app-plus/999999-rc357-e-conquistas.js'), 'utf8');
const base = fs.readFileSync(path.join(__dirname, '../fonte/app-plus/00-base-utilitarios-ganchos.js'), 'utf8');
const E = new Function('module', 'exports', src + ';return typeof MT357E!=="undefined"?MT357E:module.exports;')({ exports:{} }, {});
let s = 7; const rnd = () => (s = (s*16807) % 2147483647)/2147483647, um = a => a[Math.floor(rnd()*a.length)];
const num = v => { const n = +v; return isFinite(n) ? n : 0; };
function antiga(hist, now){   // a regra da RC 36.31, comparando cada treino com todos os outros
  const sd = E.seriesDe, vistas = [];
  hist.filter(x => E.sessaoValida(x, now)).slice().sort((a, b) => num(a.at) - num(b.at)).forEach(x => {
    const t = E.tipoDe(x), sig = t === 'musculacao' ? ['L', String(x.name || ''), (x.exercisesDone || []).map(e => e && e.id).join(','), sd(x)].join('|') : ['C', t, num(x.distance).toFixed(2), Math.round(num(x.duration))].join('|');
    const dup = vistas.find(v => v._sig === sig && Math.abs(num(v.at) - num(x.at)) <= 30*60000);
    if(dup){ if(sd(x) > sd(dup) || num(x.duration) > num(dup.duration)) vistas[vistas.indexOf(dup)] = Object.assign({}, x, { _sig:sig }); return; }
    vistas.push(Object.assign({}, x, { _sig:sig })); });
  const q = {}, out = []; vistas.forEach(x => { const d = new Date(x.at); d.setHours(0,0,0,0); const k = d.getTime() + '|' + E.tipoDe(x); q[k] = (q[k] || 0) + 1; if(q[k] <= 2) out.push(x); }); return out; }
let n = 0, comDup = 0; const agora = Date.UTC(2026, 9, 20, 15);
for(let c = 0; c < 3000; c++){
  const h = Array.from({ length:Math.floor(rnd()*30) }, () => { const at = agora - Math.floor(rnd()*4*48)*600000 - Math.floor(rnd()*3)*60000;
    return rnd() < .5 ? { at, _t:'musculacao', name:um(['A', 'B']), duration:um([30, 45, 60]), exercisesDone:[{ id:um(['sup', 'rem']), sets:um([3, 4]), series:[{ reps:10, peso:20 }] }] } : { at, _t:um(['corrida', 'caminhada', 'bike']), activity:'corrida', distance:um([5, 5.004, 8]), duration:um([30, 40, 50]) }; });
  const a = antiga(h, agora), b = E.sessoesValidas(h, agora); if(a.length < h.length) comDup++; assert.deepStrictEqual(b, a, 'histórico ' + c); n++; }
console.log(`OK    sessões válidas: ${n} históricos sorteados, resultado idêntico ao da 36.31 (${comDup} com repetidos)`);

// mtHist: a lista pronta nunca pode esconder uma mudança
(async () => {
  const cria = new Function('state', 'Promise', base.slice(base.indexOf('let _histC'), base.indexOf('function mtDiasAtivos')) + ';return mtHist;');
  const st = { modules:{ lift:{ history:[] }, run:{ history:[] } } }, mtHist = cria(st, Promise); let id = 1, ver = 0;
  const novo = () => [...st.modules.lift.history.map(x => Object.assign({}, x, { _t:'musculacao' })), ...st.modules.run.history.map(x => Object.assign({}, x, { _t:(!x.activity || x.activity === 'corrida') ? 'corrida' : x.activity }))].filter(x => x && x.at).sort((a, b) => a.at - b.at);
  for(let c = 0; c < 20000; c++){
    const m = um(['lift', 'run']), H = st.modules[m].history, r = rnd();
    if(r < .3) H.push({ id:id++, at:Math.floor(rnd()*1e6) + 1, distance:um([3, 5]), activity:um([undefined, 'corrida', 'bike']), exercisesDone:[] });
    else if(r < .4 && H.length) H.splice(Math.floor(rnd()*H.length), 1); else if(r < .6 && H.length) um(H)[um(['distance', 'duration', 'at', 'rpe', 'name'])] = Math.floor(rnd()*99) + 1;
    else if(r < .7 && H.length) um(H).exercisesDone.push({ id:'x' }); else if(r < .75) st.modules[m].history = H.filter(() => rnd() < .8); else if(r < .8 && H.length > 1) H.reverse();
    const v = mtHist(); assert.deepStrictEqual(v, novo()); ver++; if(rnd() < .3) v.pop(); if(rnd() < .2) v.reverse(); if(rnd() < .2) await null; }
  console.log(`OK    histórico pronto: ${ver} leituras com registros criados, editados, apagados e reordenados no meio, sempre igual ao recalculado`);
})().catch(e => { console.log('FALHA', e.message.slice(0, 400)); process.exit(1); });
