// RC 36.12 — evolução 30/60/90 dias (núcleo puro MTIntel.periodos).
// Rodar: TZ=America/Manaus node testes/rc3612-periodos.test.js
const I = require('../fonte/app-plus/9999999-rc3611-a-inteligencia.js');
let ok = 0, falhas = 0;
function t(nome, c, x){ if(c) ok++; else { falhas++; console.log('FALHOU: ' + nome, x === undefined ? '' : JSON.stringify(x).slice(0, 600)); } }
const D = 86400000;
const agora = new Date('2026-12-21T09:00:00').getTime();

// 120 dias: corrida 3x/semana ficando mais rápida; musculação 3x/semana com supino subindo
const lift = [], run = [], progress = { supino: [] };
for(let d = 118; d >= 1; d--){
  const at = agora - d * D;
  if(d % 7 === 1 || d % 7 === 3 || d % 7 === 5){
    lift.push({ at, name: 'Treino A', exercisesDone: [{ id: 'supino', name: 'Supino', part: 'Peito', sets: 4 }] });
    progress.supino.push({ date: at, sets: [{ peso: 40 + (118 - d) * 0.1, reps: 8 }] });
  }
  if(d % 7 === 2 || d % 7 === 4 || d % 7 === 6) run.push({ at, activity: 'corrida', distance: 5, duration: 5 * (6.5 - (118 - d) * 0.005) });
}
const dados = { lift: { history: lift }, run: { history: run }, progress, checkins: {} };
const P = I.periodos(dados, agora);
t('tem as três janelas', P.ultimos30dias && P.ultimos60dias && P.ultimos90dias, Object.keys(P));
const c30 = P.ultimos30dias.corrida;
t('corrida 30 dias: ~3 por semana', c30.porSemana >= 2.5 && c30.porSemana <= 3.5, c30);
t('corrida 30 dias: melhorou (ritmo mais rápido)', /^melhorou/.test(c30.mudanca), c30.mudanca);
t('musculação 30 dias: carga subindo', P.ultimos30dias.musculacao.cargaEstimada.subindo >= 1, P.ultimos30dias.musculacao);
t('90 dias: sem os 90 anteriores, não compara', /dados insuficientes/.test(P.ultimos90dias.corrida.mudanca), P.ultimos90dias.corrida.mudanca);
t('caminhada/ciclismo sem registros', P.ultimos30dias.caminhada === 'sem registros' && P.ultimos30dias.ciclismo === 'sem registros');
t('sono sem registros', /sem registros/.test(String(P.ultimos30dias.sono)), P.ultimos30dias.sono);

// conta nova: nada para comparar, nada inventado
const V = I.periodos({ lift: { history: [] }, run: { history: [] }, progress: {}, checkins: {} }, agora);
t('conta nova: tudo "sem registros"', V.ultimos30dias.musculacao === 'sem registros' && V.ultimos30dias.corrida === 'sem registros', V.ultimos30dias);

console.log('RC 36.12 evolução 30/60/90: ' + ok + ' ok / ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
