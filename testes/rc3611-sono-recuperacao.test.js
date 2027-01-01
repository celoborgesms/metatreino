// RC 36.11 — sono com horários e recuperação justa com dados incompletos (núcleo puro, sem navegador).
// Rodar: TZ=America/Manaus node testes/rc3611-sono-recuperacao.test.js
const R = require('../fonte/app-plus/9999999-rc36-e-recuperacao-nucleo.js');
let ok = 0, falhas = 0;
function t(nome, c, x){ if(c) ok++; else { falhas++; console.log('FALHOU: ' + nome, x === undefined ? '' : JSON.stringify(x)); } }
const D = 86400000;
const agora = new Date('2026-12-21T09:00:00').getTime();
const ex = n => ({ musc:{ prim:['peito'], sec:['triceps'], est:[] }, series:n });
// rotina: musculação seg/qua/sex por 5 semanas, esforço anotado
function rotina(semRpe){
  const S = [];
  for(let s = 5; s >= 1; s--) [0, 2, 4].forEach(d => S.push({ tipo:'lift', at: agora - (s * 7 - d) * D, rpe: semRpe ? null : 7, exs:[ex(4), { musc:{ prim:['quadriceps'], sec:['gluteos'], est:[] }, series:4 }] }));
  return S;
}
const ck = (dias, sono) => { const o = {}; dias.forEach(i => { o[R.chaveDia(agora - i * D)] = { sono: Object.assign({}, sono) }; }); return o; };

// ---- 5 e 6: horários, atravessando a meia-noite ----
let h = R.sonoDeHorarios('23:00', '06:00', 22);
t('23:00 → 06:00 = 7 h na cama, 22 min acordado → 6 h 38 min dormindo', h.ok && h.cama === 420 && h.dormindo === 398, h);
h = R.sonoDeHorarios('00:30', '07:15', 0);
t('00:30 → 07:15 (depois da meia-noite) = 6 h 45 min', h.ok && h.cama === 405, h);
h = R.sonoDeHorarios('13:00', '14:30', 0);
t('cochilo 13:00 → 14:30 = 1 h 30 min', h.ok && h.cama === 90, h);
t('horários iguais: erro, não inventa', R.sonoDeHorarios('23:00', '23:00').ok === false);
t('mais de 16 h na cama: erro', R.sonoDeHorarios('20:00', '13:00').ok === false);
t('tempo acordado maior que o tempo na cama: erro', R.sonoDeHorarios('23:00', '00:30', 120).ok === false);
t('horário inválido: erro', R.sonoDeHorarios('25:00', '06:00').ok === false);

// ---- 3: nunca registra sono → nota normal, não zerada, não penalizada ----
const base = rotina();
const sem = R.calcular({ agora, sessoes: base });
t('sem sono: tem nota', sem.temDados && sem.nota != null, sem.nota);
t('sem sono: teto 85 e marcado como só músculos (RC 36.32)', sem.nota === 85 && sem.soMusculos, sem.nota);
t('sem sono: confiabilidade separada (parcial, não "ruim")', sem.cobertura.nivel === 'parcial', sem.cobertura);
t('sem sono: explica a base da avaliação', /baseada nos treinos/.test(sem.cobertura.texto), sem.cobertura.texto);
t('sem sono: aponta o que falta', sem.cobertura.falta.includes('sono desta noite'));
{ const q = R.calcular({ agora, sessoes: base, checkins: ck([0], { desp: 0, acordado: 0 }) }).cobertura.falta; t('36.49 teste 2: contou como dormiu sem dizer as horas: pede as horas, não diz que falta o sono', q.includes('quantas horas você dormiu') && !q.includes('sono desta noite'), q); }
t('sem sono: R.sono.hoje é null (não inventa)', sem.sono.hoje === null && sem.sono.noites7 === 0 && sem.sono.media7 === null);

// ---- 1: registra sono todos os dias (bom) ----
const todo = R.calcular({ agora, sessoes: base, checkins: ck([0, 1, 2, 3, 4, 5, 6], { h: 7.8, desp: 0, acordado: 0 }) });
t('sono todo dia: confiabilidade boa', todo.cobertura.nivel === 'boa', todo.cobertura);
t('sono bom todo dia não derruba a nota', todo.nota >= sem.nota - 2, [todo.nota, sem.nota]);

// ---- 2: sono só em 3 dias, nenhum hoje ----
const tres = R.calcular({ agora, sessoes: base, checkins: ck([2, 4, 6], { h: 7.5 }) });
t('sono bom em 3 dias (sem hoje): dias sem registro não viram noite ruim', tres.nota >= sem.nota && tres.ind.sono.origem === 'anteriores', [tres.nota, sem.nota]);
t('sono em 3 dias: cobertura cita os 3 registros', /3 registros de sono/.test(tres.cobertura.texto), tres.cobertura.texto);
t('sono em 3 dias: noites7 = 3', tres.sono.noites7 === 3);

// ---- 4: só a duração (curta) hoje → penaliza por sono curto, de verdade ----
const curto = R.calcular({ agora, sessoes: base, checkins: ck([0], { h: 5 }) });
t('só duração, 5 h hoje: nota menor e motivo citado', curto.nota < sem.nota && curto.fatores.some(f => /^Dormiu 5 h/.test(f.t)), [curto.nota, curto.fatores.map(f => f.t)]);

// ---- 7: despertares e tempo acordado ----
const desp = R.calcular({ agora, sessoes: base, checkins: ck([0], { h: 7.5, desp: 4, acordado: 45 }) });
t('despertares + 45 min acordado: motivo e penalidade', desp.nota < todo.nota - 3 && desp.fatores.some(f => /acordado durante a noite/.test(f.t)), desp.fatores.map(f => f.t));

// ---- 8: sono registrado mas sem fadiga/estresse → não inventa cansaço ----
const semFad = R.calcular({ agora, sessoes: base, checkins: ck([0], { h: 7.5 }) });
t('sem fadiga informada: nenhum fator de cansaço', !semFad.fatores.some(f => /Cansaço|Estresse/.test(f.t)));
t('sem fadiga informada: aponta que falta cansaço', semFad.cobertura.falta.includes('cansaço de hoje'));

// ---- 9: sem atividades recentes → sem nota (ausência de treino não é recuperação perfeita) ----
const nada = R.calcular({ agora, sessoes: [] });
t('sem atividades e sem check-in: sem nota', !nada.temDados && nada.nota === null);
t('sem atividades: cobertura "poucos dados"', nada.cobertura && nada.cobertura.nivel === 'poucos');

// ---- poucos dados (3 treinos, sem esforço, sem sono) → conservadora (≤ 85) ----
const poucos = R.calcular({ agora, sessoes: rotina(true).slice(-3) });
t('poucos dados: nota no máximo 85', poucos.temDados && poucos.nota <= 85 && poucos.cobertura.nivel === 'poucos', [poucos.nota, poucos.cobertura]);

// ---- regularidade com horários ----
const reg = {}; [0, 1, 2, 3, 4].forEach((i, j) => { reg[R.chaveDia(agora - i * D)] = { sono:{ h:7, deitou: ['23:00', '23:15', '22:50', '23:10', '23:05'][j], levantou:'06:30' } }; });
const r1 = R.calcular({ agora, sessoes: base, checkins: reg });
t('horários regulares: variação pequena, não irregular', r1.sono.irregular === false && r1.sono.variacaoMin < 20, r1.sono);
const irr = {}; [0, 1, 2, 3, 4].forEach((i, j) => { irr[R.chaveDia(agora - i * D)] = { sono:{ h:7, deitou: ['21:00', '01:30', '22:00', '02:00', '23:30'][j], levantou:'07:00' } }; });
const r2 = R.calcular({ agora, sessoes: base, checkins: irr });
t('horários irregulares (atravessando a meia-noite): detecta', r2.sono.irregular === true, r2.sono);
t('irregularidade é informativa (não muda a nota sozinha)', r2.nota === R.calcular({ agora, sessoes: base, checkins: Object.fromEntries(Object.entries(irr).map(([k, v]) => [k, { sono:{ h: v.sono.h } }])) }).nota);
const poucasH = R.calcular({ agora, sessoes: base, checkins: ck([0, 1], { h: 7, deitou:'23:00' }) });
t('menos de 4 noites com horário: regularidade desconhecida (null), não inventa', poucasH.sono.irregular === null);

// ---- registros antigos (RC 36.1–36.6) continuam válidos ----
const antigo = R.calcular({ agora, sessoes: base, checkins: ck([0], { h: 6, acordou: 1, q: 2 }) });
t('registro antigo (acordou) ainda conta', antigo.fatores.some(f => /Acordou várias vezes/.test(f.t)));
t('registro antigo: sem horários inventados', antigo.sono.noitesComHorario === 0);

// ---- confiança antiga mapeada ----
t('nome antigo "confianca" continua existindo', ['alta', 'media', 'baixa'].includes(sem.confianca) && todo.confianca === 'alta');

console.log('RC 36.11 sono e recuperação: ' + ok + ' ok / ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
