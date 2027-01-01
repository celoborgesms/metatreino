// RC 36.1 — recuperação inteligente: núcleo puro.
const R = require('../fonte/app-plus/9999999-rc36-e-recuperacao-nucleo.js');
let ok = 0, falhas = 0;
function t(nome, cond, extra){ if(cond) ok++; else { falhas++; console.log('FALHOU:', nome, extra === undefined ? '' : JSON.stringify(extra).slice(0, 400)); } }
const H = 3600e3, D = 24 * H;
const agora = new Date(2026, 11, 20, 8, 0).getTime();   // domingo 8h
const PEITO = { prim:['peito'], sec:['deltoide', 'triceps'], est:[] };
const COSTAS = { prim:['dorsal'], sec:['costas', 'biceps'], est:[] };
const PERNAS = { prim:['quadriceps', 'gluteos'], sec:['adutores'], est:['abdomen', 'lombar'] };
const POST = { prim:['posteriores'], sec:['gluteos'], est:['lombar'] };
const lift = (diasAtras, exs, rpe, h) => ({ tipo:'lift', at: agora - diasAtras * D + (h || 0) * H, rpe, exs });
const superior = d => lift(d, [{ musc:PEITO, series:4 }, { musc:PEITO, series:3 }, { musc:COSTAS, series:4 }, { musc:COSTAS, series:3 }], 7);
const inferior = (d, rpe, mult) => lift(d, [{ musc:PERNAS, series:4 * (mult || 1) }, { musc:PERNAS, series:3 * (mult || 1) }, { musc:POST, series:3 * (mult || 1) }], rpe || 7);
// rotina de 4 semanas: seg superior, qua inferior, sex superior
function rotina(){ const s = []; for(let w = 1; w <= 4; w++){ s.push(superior(w * 7 - 1 + 0)); s.push(inferior(w * 7 - 3)); s.push(superior(w * 7 - 5)); } return s; }

// ---- sem dados ----
const vazio = R.calcular({ agora, sessoes:[] });
t('conta nova sem nada: sem nota', !vazio.temDados && vazio.nota === null && vazio.semDados === 'sem-treinos', vazio);
t('conta nova: recomendação não inventa', vazio.recomendacao.nivel === 'sem-dados');
const dois = R.calcular({ agora, sessoes:[superior(2), inferior(4)] });
t('2 treinos em 28 dias: ainda sem nota', !dois.temDados && dois.semDados === 'poucos-treinos');
const soCheck = R.calcular({ agora, sessoes:[], checkins:{ [R.chaveDia(agora)]:{ sono:{ h:5, q:2 }, can:4 } } });
t('só check-in: nota com confiança baixa? (média: tem check-in)', soCheck.temDados && soCheck.confianca === 'media' && soCheck.nota < 75, soCheck);

// ---- RC 36.11: sem registro de sono a nota NÃO é penalizada (antes travava em 90) ----
const base = rotina();
const semCheck = R.calcular({ agora: agora + 3 * D, sessoes: base });
// RC 36.32: só com treinos o app não sabe do sono nem da disposição: teto 85 e sem nota geral na tela
t('descansado sem check-in: teto 85, marcado como só músculos', semCheck.nota === 85 && semCheck.soMusculos, semCheck.nota);
t('fator explica que a nota usa os treinos e que falta de sono não conta como ruim', semCheck.fatores.some(f => /Sem registro de sono/.test(f.t) && /não conta como sono ruim nem como bom/.test(f.t)));
t('rotina com 12 sessões: confiança média', semCheck.confianca === 'media');

// ---- recuperação muscular: pernas pesadas ontem ----
const ontemPernas = base.concat([inferior(1, 9, 1.5)]);
const r1 = R.calcular({ agora, sessoes: ontemPernas, treinoHoje:{ tipo:'lift', musculos:['quadriceps', 'gluteos'] } });
t('quadríceps baixo 1 dia depois de perna pesada', r1.musculos.quadriceps.rec < 60, r1.musculos.quadriceps);
t('peito recuperado no mesmo dia', r1.musculos.peito.rec >= 85, r1.musculos.peito);
t('quadríceps marcado com carga nas últimas 48 h', r1.musculos.quadriceps.carga48);
t('treino de pernas hoje com pernas cansadas: ajustar (ou mais leve)', ['ajustar', 'leve'].includes(r1.recomendacao.nivel), r1.recomendacao);
const r1b = R.calcular({ agora, sessoes: ontemPernas, treinoHoje:{ tipo:'lift', musculos:['peito', 'dorsal'] } });
t('mesmo dia, treino de superiores: não pede ajuste de músculo', !['ajustar'].includes(r1b.recomendacao.nivel) && r1b.recomendacao.baixos.length === 0, r1b.recomendacao);
t('nota geral considera a carga das pernas (abaixo de 90)', r1.nota < 90, r1.nota);

// recupera com o tempo: grande ~72 h
const r3 = R.calcular({ agora: agora + 2 * D, sessoes: ontemPernas });
t('3 dias depois: quadríceps recuperado (≥ 85)', r3.musculos.quadriceps.rec >= 85, r3.musculos.quadriceps);
const pequeno = R.calcular({ agora: agora + D, sessoes: base.concat([lift(1, [{ musc:{ prim:['biceps'], sec:[], est:[] }, series:6 }], 8)]) });
t('bíceps (pequeno) recupera mais rápido que quadríceps', pequeno.musculos.biceps.rec >= R.calcular({ agora: agora + D, sessoes: ontemPernas }).musculos.quadriceps.rec);

// ---- modalidades ----
const corridaLonga = { tipo:'corrida', at: agora - 20 * H, min: 100, km: 16, rpe: 7 };
const rc = R.calcular({ agora, sessoes: base.concat([corridaLonga]), treinoHoje:{ tipo:'lift', musculos:['quadriceps', 'gluteos'] } });
t('corrida longa ontem: panturrilha e quadríceps cansados', rc.musculos.panturrilha.rec < 75 && rc.musculos.quadriceps.rec < 85, [rc.musculos.panturrilha, rc.musculos.quadriceps]);
t('corrida longa não mexe no peito', rc.musculos.peito.rec >= 85);
const caminhada = { tipo:'caminhada', at: agora - 20 * H, min: 30, km: 2.5 };
const rw = R.calcular({ agora, sessoes: base.concat([caminhada]) });
t('caminhada leve de 30 min: pernas continuam recuperadas', rw.musculos.quadriceps.rec >= 85 && rw.musculos.panturrilha.rec >= 80, [rw.musculos.quadriceps.rec, rw.musculos.panturrilha.rec]);
const dCam = R.doseSessao(caminhada).d.panturrilha, dRun = R.doseSessao({ tipo:'corrida', min:30, rpe:8 }).d.panturrilha;
t('caminhada leve pesa bem menos que corrida intensa do mesmo tempo', dCam * 3 < dRun, [dCam, dRun]);
const bike = R.doseSessao({ tipo:'bike', min: 90, rpe: 6 }).d;
t('pedal longo carrega quadríceps e glúteos, não costas', bike.quadriceps > 5 && bike.gluteos > 3 && !bike.dorsal, bike);
const corrida = { tipo:'corrida', at: agora - 20 * H, min: 40, rpe: 6 };
t('mesma corrida importada e manual conta uma vez', R.semDuplicatas([corrida, Object.assign({}, corrida, { at: corrida.at + 10 * 60000, imp:true, min: 42 })]).length === 1);
t('duas corridas no mesmo dia em horários diferentes contam duas', R.semDuplicatas([corrida, Object.assign({}, corrida, { at: corrida.at + 6 * H })]).length === 2);
t('corrida para treino de corrida com pernas cansadas: ajustar', R.calcular({ agora, sessoes: base.concat([corridaLonga, inferior(1, 8)]), treinoHoje:{ tipo:'run' } }).recomendacao.nivel !== 'boa');

// ---- check-in ----
const kH = R.chaveDia(agora);
const bomCheck = R.calcular({ agora: agora + 3 * D, sessoes: base, checkins:{ [R.chaveDia(agora + 3 * D)]:{ sono:{ h:8, q:4 }, est:2, can:2 } } });
t('com check-in bom pode passar de 90', bomCheck.nota > 90 && !bomCheck.limitada, bomCheck.nota);
const ruim = R.calcular({ agora: agora + 3 * D, sessoes: base, checkins:{ [R.chaveDia(agora + 3 * D)]:{ sono:{ h:4.5, q:2, acordou:true }, est:4, can:4 } } });
t('sono curto + estresse + cansaço: nota baixa', ruim.nota < 60, ruim.nota);
t('fator do sono mostra horas e diferença', ruim.fatores.some(f => /Dormiu 4 h 30 min, 3 h abaixo do recomendado/.test(f.t)), ruim.fatores);
// habitual da pessoa: quem dorme 6 h sempre não é punido como quem dorme 8
const ck6 = {}; for(let i = 1; i <= 8; i++) ck6[R.chaveDia(agora - i * D)] = { sono:{ h:6 } };
ck6[kH] = { sono:{ h:6 } };
const hab = R.calcular({ agora, sessoes: base, checkins: ck6 });
t('sono habitual de 6 h: alvo mínimo 7 h ainda conta, sem dívida dobrada', hab.fatores.some(f => /abaixo do seu habitual|abaixo do recomendado/.test(f.t)));
const dorPernas = R.calcular({ agora, sessoes: base, checkins:{ [kH]:{ dor:{ n:3, reg:['pernas'] } } } });
t('dor forte nas pernas limita os músculos das pernas', dorPernas.musculos.quadriceps.rec <= 45 && dorPernas.musculos.quadriceps.dor && dorPernas.musculos.peito.rec > 45, dorPernas.musculos.quadriceps);
const relato = R.calcular({ agora: agora + 3 * D, sessoes: base, relatosCansaco:[agora + 2.5 * D] });
t('relato de cansaço sem check-in reduz a nota', relato.nota < semCheck.nota, [relato.nota, semCheck.nota]);

// ---- carga da semana e dias seguidos ----
const pico = base.concat([inferior(1, 8), superior(2), inferior(3, 8), superior(4), inferior(5, 8), superior(6)]);
const rp = R.calcular({ agora, sessoes: pico });
t('semana muito acima da média aparece nos fatores', rp.fatores.some(f => /acima da sua média/.test(f.t)), rp.fatores);
t('6 dias seguidos aparece nos fatores', rp.fatores.some(f => /dias seguidos/.test(f.t)));
const esf = R.calcular({ agora, sessoes: base.concat([lift(1, [{ musc:COSTAS, series:3 }], 9), lift(2, [{ musc:PEITO, series:3 }], 10)]) });
t('esforço 9–10 nas 2 últimas sessões aparece', esf.fatores.some(f => /Esforço 9–10/.test(f.t)));

// ---- recomendação ----
t('dia sem treino no plano', R.calcular({ agora: agora + 3 * D, sessoes: base, treinoHoje:{ tipo:null } }).recomendacao.nivel === 'descanso-plano');
t('treino feito', R.calcular({ agora, sessoes: base, treinoHoje:{ tipo:'lift', musculos:['peito'], feito:true } }).recomendacao.nivel === 'feito');
t('nota baixa: versão leve ou descanso', ['leve', 'descanso'].includes(ruim.recomendacao.nivel) || R.calcular({ agora: agora + 3 * D, sessoes: base, treinoHoje:{ tipo:'lift', musculos:['peito'] }, checkins:{ [R.chaveDia(agora + 3 * D)]:{ sono:{ h:4.5, q:2, acordou:true }, est:4, can:4 } } }).recomendacao.nivel === 'leve');
const boa = R.calcular({ agora: agora + 3 * D, sessoes: base, treinoHoje:{ tipo:'lift', musculos:['peito', 'dorsal'] }, checkins:{ [R.chaveDia(agora + 3 * D)]:{ sono:{ h:8, q:4 }, est:1, can:2 } } });
t('tudo bem: pode seguir', boa.recomendacao.nivel === 'boa' && boa.recomendacao.prontidao === 'boa', boa.recomendacao);
t('faixas: 82 é boa, 90 muito boa, 59 baixa', R.faixaDe(82).k === 'boa' && R.faixaDe(90).k === 'muito-boa' && R.faixaDe(59).k === 'baixa');
t('percentuais dos músculos de 5 em 5', Object.values(r1.musculos).every(m => m.rec % 5 === 0));
const hist = R.historico({ agora, sessoes: base }, 14);
t('histórico de 14 dias', hist.length === 14 && hist.some(h => h.nota !== null));
t('dicas para quem dormiu mal', R.dicas(ruim).some(d => /Dormir/.test(d)));


// ---- referência individual não é diluída por corridas (bug achado no navegador) ----
const misto = []; for(let w = 1; w <= 5; w++){ misto.push(inferior(w * 7 - 1)); for(let k = 0; k < 2; k++) misto.push({ tipo:'corrida', at: agora - (w * 7 - 2 - k * 2) * D, min:30, rpe:6 }); }
const rMisto = R.calcular({ agora: agora + 15 * H - 24 * H + 24 * H, sessoes: misto.concat([inferior(0, 7, 1)]).map(x => x) });
const ref = R.referencia(misto, agora);
t('referência de glúteos = treino de pernas, não a média com corridas', ref.gluteos.tipica >= 7, ref.gluteos);
const umaNoite = R.calcular({ agora: agora + 15 * H, sessoes: misto.concat([Object.assign(inferior(0), { at: agora })]) });
t('treino de pernas normal: na manhã seguinte glúteos entre 55% e 85%', umaNoite.musculos.gluteos.rec >= 55 && umaNoite.musculos.gluteos.rec <= 85, umaNoite.musculos.gluteos);


// ---------- RC 36.6: sono com minutos, despertares, tempo acordado e qualidade estimada ----------
t('horas com minutos', R.fmtH(7 + 20 / 60) === '7 h 20 min' && R.fmtH(7) === '7 h' && R.fmtH(0.75) === '45 min');
t('sem ponto flutuante', !/\d\.\d/.test(R.fmtH(6 + 2.2999999999999545 / 60)));
t('despertares: 3 vezes penaliza', R.interrupcoes({ desp:3 }).pts === 10 && R.interrupcoes({ desp:5 }).pts === 16);
t('tempo acordado 45 min penaliza mais', R.interrupcoes({ desp:1, acordado:45 }).pts === 14 && /45 min acordado/.test(R.interrupcoes({ acordado:45 }).t));
t('1 despertar curto não penaliza', R.interrupcoes({ desp:1, acordado:5 }).pts === 0);
t('registro antigo "acordou" continua valendo', R.interrupcoes({ acordou:1 }).pts === 10);
t('estimativa: 8 h sem despertar = ótima', R.qualidadeEstimada({ h:8, desp:0, acordado:0 }, 7.5) === 5);
t('estimativa: 7 h 30 com 1 h acordado = regular ou pior', R.qualidadeEstimada({ h:7.5, desp:2, acordado:60 }, 7.5) <= 3);
t('estimativa: 4 h 30 = muito ruim', R.qualidadeEstimada({ h:4.5 }, 7.5) === 1);
t('estimativa: nada informado = sem estimativa', R.qualidadeEstimada({}, 7.5) === null);
{
  const dia = R.chaveDia(agora + 3 * D);
  const auto = R.calcular({ agora: agora + 3 * D, sessoes: base, checkins:{ [dia]:{ sono:{ h:7.5, q:3, qAuto:1 } } } });
  const manual = R.calcular({ agora: agora + 3 * D, sessoes: base, checkins:{ [dia]:{ sono:{ h:7.5, q:3 } } } });
  t('qualidade estimada não é cobrada duas vezes', !auto.fatores.some(f => /Qualidade do sono/.test(f.t)) && manual.fatores.some(f => /Qualidade do sono/.test(f.t)));
  const acc = R.calcular({ agora: agora + 3 * D, sessoes: base, checkins:{ [dia]:{ sono:{ h:7.5, desp:2, acordado:70 } } } });
  t('tempo acordado aparece como motivo', acc.fatores.some(f => /acordado durante a noite/.test(f.t)));
  // editar o check-in de um dia anterior muda a nota daquele dia no histórico
  const ontem = R.chaveDia(agora + 2 * D);
  const sem = R.historico({ agora: agora + 3 * D, sessoes: base, checkins:{} }, 3);
  const com = R.historico({ agora: agora + 3 * D, sessoes: base, checkins:{ [ontem]:{ sono:{ h:4 }, est:5, can:5 } } }, 3);
  // RC 36.32: a noite ruim de ontem também pesa hoje (antes, sem check-in hoje, era esquecida)
  t('histórico recalculado depois de editar dia anterior', com[1].nota != null && sem[1].nota != null && com[1].nota < sem[1].nota && com[2].nota < sem[2].nota && com[0].nota === sem[0].nota, [sem, com]);
}
console.log(`RC36.1 recuperação: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
