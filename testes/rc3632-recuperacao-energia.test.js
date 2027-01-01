// RC 36.32 — três indicadores, volta de pausa e energia do dia (núcleos puros). Rodar: TZ=America/Manaus node testes/rc3632-recuperacao-energia.test.js
const R = require('../fonte/app-plus/9999999-rc36-e-recuperacao-nucleo.js'), E = require('../fonte/app-plus/9999999-rc3632-b-energia-nucleo.js');
let ok = 0, falhas = 0; const t = (n, c, x) => { if(c) ok++; else { falhas++; console.log('FALHOU: ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const D = 864e5, H = 36e5, ag = new Date(2026, 11, 24, 9, 0).getTime(), K = i => R.chaveDia(ag - i * D);
const sup = { prim:['peito'], sec:['triceps', 'deltoide'] }, per = { prim:['quadriceps', 'gluteos'], sec:['posteriores'] };
const S = [9, 11, 13, 16, 18, 20, 23, 25, 27].map(d => ({ tipo:'lift', at: ag - d * D, rpe:8, exs:[{ series:4, musc:sup }, { series:4, musc:per }] }));
const C = (o) => R.calcular(Object.assign({ agora:ag, sessoes:S, treinoHoje:{ tipo:'lift', musculos:['peito'] } }, o));
const noites = (n, s, ini) => { const c = {}; for(let i = ini == null ? 1 : ini; i <= n; i++) c[K(i)] = { sono: Object.assign({}, s) }; return c; };
const PA = { dias:9, pct:85, nome:'musculação' };
// recuperação
let r = C({}); t('parado e sem registro: não dá 100, e avisa que só sabe dos músculos', r.nota <= 85 && r.soMusculos && r.ind.mus.v === 100 && r.ind.sono.v === null && r.ind.disp.v === null, r.nota);
r = C({ checkins: noites(7, { h:4.5, q:2, acordado:70 }) }); t('noites ruins e sem check-in hoje: nota baixa (antes 100)', r.nota < 60 && r.ind.sono.origem === 'anteriores' && r.ind.mus.v === 100, r.nota);
const real = {}; [6, 5.5, 6.1].forEach((h, k) => real[K(k + 1)] = { sono:{ h } }); real[K(0)] = { sono:{ h:7.2, q:2, desp:5 }, est:3, can:2 };
r = C({ checkins:real, treinoHoje:{ tipo:null }, pausa:PA }); t('caso real dos prints: moderada, não "boa"', r.faixa.k === 'moderada', r.nota);
t('dia de descanso com pausa: orienta a volta e o sono', /9 dias/.test(r.recomendacao.texto) && /85%/.test(r.recomendacao.texto) && /dormir melhor/.test(r.recomendacao.texto) && r.recomendacao.prontidao === 'manter', r.recomendacao);
r = C({ checkins:{ [K(0)]:{ sono:{ h:8, q:4 }, can:1, est:1 } } }); t('dormiu bem e está bem: chega ao topo', r.nota >= 95, r.nota);
t('4 h de sono e cansado: baixa', C({ checkins:{ [K(0)]:{ sono:{ h:4 }, can:4 } } }).nota < 60);
t('volta à corrida depois de pausa', (() => { const x = C({ treinoHoje:{ tipo:'run' }, pausa:{ dias:12, pct:80, nome:'corrida', run:true } }).recomendacao; return x.nivel === 'retomada' && !/carga/.test(x.titulo) && /12 dias/.test(x.texto); })());
t('o pior indicador puxa a nota', [[4, 2, 5], [6, 1, 3], [5, 3, 1], [8, 5, 5]].every(([h, e, c]) => { const x = C({ checkins:{ [K(0)]:{ sono:{ h }, est:e, can:c } } }); return x.nota <= 0.4 * Math.min(x.ind.mus.v, x.ind.sono.v, x.ind.disp.v) + 60.5; }));
t('dormir menos nunca aumenta a nota', [8, 7, 6, 5, 4, 3].map(h => C({ checkins:{ [K(0)]:{ sono:{ h } } } }).nota).every((v, i, a) => !i || v <= a[i - 1]));
t('texto não diz "abaixo do habitual" quando dormiu igual ao habitual', (() => { const c = noites(7, { h:4.5 }, 0); return C({ checkins:c }).fatores.filter(f => /^Dormiu/.test(f.t)).every(f => /recomendado/.test(f.t)); })());
r = C({ sessoes: S.concat([{ tipo:'lift', at: ag - 14 * H, rpe:9, exs:[{ series:8, musc:per }] }]), checkins:{ [K(0)]:{ sono:{ h:8 } } }, treinoHoje:{ tipo:'lift', musculos:['quadriceps'] } });
t('pernas pesadas ontem: não diz "descansados" e segura a carga', r.ind.mus.rot !== 'Descansados' && ['ajustar', 'manter'].includes(r.recomendacao.nivel), [r.ind, r.recomendacao]);
r = C({ pausa:PA }); t('volta de pausa num dia de treino', r.recomendacao.nivel === 'retomada' && /85%/.test(r.recomendacao.titulo), r.recomendacao);
t('volta com recuperação muito baixa: descanso vem primeiro', C({ pausa:PA, checkins:{ [K(0)]:{ sono:{ h:3, q:1 }, can:5, est:5 } } }).recomendacao.nivel === 'descanso');
t('conta nova: sem nota', !R.calcular({ agora:ag, sessoes:[] }).temDados);
t('soma dos motivos bate com o indicador', (() => { const x = C({ checkins:real }); const s = x.fatores.filter(f => f.g === 'sono').reduce((a, f) => a + f.pts, 100); return s === x.ind.sono.v; })());
t('relato de cansaço futuro não entra no passado', R.calcular({ agora: ag - 5 * D, sessoes:S, relatosCansaco:[ag] }).ind.disp.v === null);
// energia
const rot = E.rotina({}, { a:'06:00', d:'22:00' }, ag, R.chaveDia), em = (h, o) => E.dia(Object.assign({ agora: new Date(2026, 11, 24, Math.floor(h), (h % 1) * 60).getTime(), rotina:rot, sono:70, disp:null }, o));
t('sem horários: sem curva (não supõe)', E.rotina({}, null, ag, R.chaveDia) === null && E.dia({ agora:ag, rotina:null }) === null);
t('2 noites com horário não bastam; 3 sim', E.rotina(noites(2, { deitou:'23:00', levantou:'07:00' }), null, ag, R.chaveDia) === null && E.rotina(noites(3, { deitou:'23:00', levantou:'07:00' }), null, ag, R.chaveDia).origem === 'costume');
t('mediana em volta da meia-noite', [0, 1439].includes(Math.round(E.medianaHora([1430, 10, 1435, 5])) % 1440) || E.medianaHora([1430, 10]) < 5, E.medianaHora([1430, 10, 1435, 5]));
const dia = [6, 9, 12, 15, 18, 21.9].map(h => em(h).v); t('cai ao longo do dia, começa alto e termina baixo', dia[0] >= 70 && dia[5] <= 25 && dia[2] > dia[4] && dia.every((v, i) => !i || v <= dia[i - 1] + 5), dia);
t('dormiu mal começa mais baixo', em(8, { sono:20 }).v < em(8, { sono:95 }).v - 15); t('sem registro de sono: marca isso', em(8, { sono:null }).semSono);
t('madrugada: noite, não energia alta', em(3).fase === 'noite' && em(23).fase === 'noite');
const plant = E.rotina({}, { a:'15:00', d:'07:00' }, ag, R.chaveDia), P = h => E.dia({ agora: new Date(2026, 11, 24, h).getTime(), rotina:plant, sono:70 }); t('quem trabalha à noite: 16 h é o começo do dia, 6 h é o fim', P(16).v > 65 && P(6).v < 30 && P(6).fase === 'dia' && P(10).fase === 'noite', [P(16).v, P(6).v]);
const tr = { sessoes:[{ at: new Date(2026, 11, 24, 10).getTime(), min:70, rpe:8 }] }; t('treino derruba e devolve parte', em(10.1, tr).v < em(10.1).v && (em(16).em(em(16).W + 10 * H) - em(16, tr).em(em(16).W + 10 * H)) < (em(10.1).em(em(10.1).W + 4.1 * H) - em(10.1, tr).em(em(10.1).W + 4.1 * H)));
const se = h => ({ sente:{ t:new Date(2026, 11, 24, 9).getTime(), v:h } }); t('"como está agora" corrige na hora', em(9, se(1)).v === 20 && em(9, se(3)).v === 80 && em(9, se(1)).corrigida, [em(9, se(1)).v, em(9, se(3)).v]);
t('correção de ontem não vale hoje', !em(9, { sente:{ t: ag - D, v:1 } }).corrigida);
t('valores sempre entre 0 e 100, de 5 em 5', (() => { for(let h = 0; h < 24; h += 0.5) for(const s of [null, 10, 100]) for(const v of [1, 3]){ const x = em(h, Object.assign({ sono:s }, tr, se(v))); if(!(x.v >= 0 && x.v <= 100 && x.v % 5 === 0) || x.curva.some(c => !(c.v >= 0 && c.v <= 100))) return false; } return true; })());
// RC 36.37
const ho = (h, m) => new Date(2026, 11, 24, h, m || 0).getTime();
t('noite muito ruim começa abaixo de 40', em(6, { sono:10, disp:100 }).ini < 40, em(6, { sono:10, disp:100 }).ini);
// RC 36.37: cochilo
const cc = (h, m) => ({ cochilos:[{ t:ho(h), m }] });
t('cochilo sobe, mais longo sobe mais, e tem teto', (() => { const e = o => em(14.1, o).em(ho(14, 6)), a = e({}), b = e(cc(14, 20)), c = e(cc(14, 75)), d = e(cc(14, 600)); return b > a + 3 && c > b + 3 && d - a <= 12.01; })());
t('o efeito do cochilo passa', em(21, cc(12, 40)).em(ho(21)) - em(21).em(ho(21)) < 2);
t('cochilo de ontem e do futuro não contam', em(9, { cochilos:[{ t:ho(9) - D, m:40 }, { t:ho(12), m:40 }] }).cochilos === 0);
t('sem sono registrado parte do meio, não do alto', (x => x > 60 && x < 80)(em(6, { sono:null }).ini));
// RC 36.38: treinos e aprendizado
const ss = (h, o) => ({ sessoes:[Object.assign({ at:ho(h), min:60, rpe:7 }, o)] });
t('treino sem duração conta pelas séries', em(12, ss(10, { min:0, series:18 })).em(ho(12)) < em(12).em(ho(12)) - 4);
t('treino mais forte pesa mais', em(12, ss(10, { rpe:9 })).em(ho(12)) < em(12, ss(10, { rpe:4 })).em(ho(12)) - 3);
t('músculos cansados dos últimos dias baixam o começo, com teto', (() => { const a = em(6, { mus:100 }).ini, b = em(6, { mus:40 }).ini, c = em(6, { mus:0 }).ini; return a > b && a - c <= 10; })());
// pessoas simuladas: a verdade de cada uma é a conta do app + um jeito próprio; respondem só "com/mais ou menos/sem energia"
const nivel = v => v < 35 ? 1 : v < 63 ? 2 : 3;
function pessoa(n, fn, semente){ let s = semente || 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; for(let i = 0; i < n; i++){ const x = 0.08 + rnd() * 0.85, q = rnd() < .5 ? 0 : 6 + rnd() * 12, p = 80 * (1 - 0.8 * Math.pow(x, 1.15)) - q; L.push({ t: ho(12) - (n - i) * D, v: nivel(Math.max(4, Math.min(98, fn(p, x, q)))), p, x, q }); } return L; }
const acerto = (w, fn, sem) => { const T = pessoa(200, fn, sem); return T.filter(e => nivel(Math.max(4, Math.min(98, e.p + (1 - .8 * e.x) * w[0] + e.x * w[1] - e.q / 10 * w[2]))) === e.v).length / 2; };
const G = { 'começa mais baixo': (p, x) => p - 25 * (1 - .8 * x), 'cai mais rápido': (p, x) => p - 22 * x, 'treino pesa mais': (p, x, q) => p - q, 'rende mais que a média': (p, x) => p + 16 };
for(const k in G){ const r = []; for(let s = 1; s <= 30; s++){ const A = E.aprende(pessoa(7, G[k], s * 97), ho(12)); r.push([acerto([0, 0, 0], G[k], s * 31 + 5), acerto(A.w, G[k], s * 31 + 5)]); } const m = i => r.reduce((a, b) => a + b[i], 0) / r.length; console.log(`     simulação · ${k}: acertava ${m(0).toFixed(0)}%, com 7 respostas ${m(1).toFixed(0)}%`); t(`aprende: ${k}`, m(1) > m(0) + (m(0) > 80 ? 0 : 4), [m(0), m(1)]); }
t('quem já combina com a conta quase não muda', E.aprende(pessoa(7, p => p, 11), ho(12)).w.every(v => Math.abs(v) < 0.01));
t('com 6 respostas ainda não ajusta', (A => !A.pronto && A.n === 6 && A.w.every(v => v === 0))(E.aprende(pessoa(6, G['começa mais baixo'], 3), ho(12))));
t('respostas velhas e desfeitas não contam', E.aprende([{ t:ho(12) - 60 * D, v:1, p:80, x:.2, q:0 }, { t:ho(12) - D, v:0 }], ho(12)).n === 0);
t('ajuste tem limite, mesmo com respostas extremas', (A => A.w[0] >= -30 && A.w[1] >= -25 && Math.abs(A.w[2]) <= 12)(E.aprende(pessoa(28, () => 4, 5), ho(12))));
t('o ajuste entra na curva do dia', em(9, { respostas:pessoa(9, G['começa mais baixo'], 3) }).em(ho(9)) < em(9).em(ho(9)) - 6);
console.log(`RC 36.32 recuperação e energia: ${ok} ok / ${falhas} falhas`); process.exit(falhas ? 1 : 0);
