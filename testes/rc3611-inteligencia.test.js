// RC 36.11 — inteligência central (núcleo puro): musculação, corrida, caminhada, ciclismo, sono, semana, histórico da IA.
// Rodar: TZ=America/Manaus node testes/rc3611-inteligencia.test.js
const I = require('../fonte/app-plus/9999999-rc3611-a-inteligencia.js');
let ok = 0, falhas = 0;
function t(nome, c, x){ if(c) ok++; else { falhas++; console.log('FALHOU: ' + nome, x === undefined ? '' : JSON.stringify(x).slice(0, 600)); } }
const D = 86400000;
const agora = new Date('2026-12-21T09:00:00').getTime();
const ck = k => { const d = new Date(agora - k * D); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// ---------- musculação: supino sobe, remada estagna, agachamento cai; volume de peito alto nesta semana ----------
const liftH = [], progress = { supino:[], remada:[], agacha:[] };
for(let s = 7; s >= 0; s--){
  [1, 4].forEach(dd => {
    const at = agora - (s * 7 + dd) * D; if(at > agora) return;
    const extraPeito = s === 0 ? 14 : 0;
    liftH.push({ at, name:'Treino A', rpe: 7, duration: 55, exercisesDone:[
      { id:'supino', name:'Supino Reto com Barra', part:'Peito', sets: 4 + extraPeito },
      { id:'remada', name:'Remada Baixa no Cabo', part:'Costas', sets: 4 },
      { id:'agacha', name:'Agachamento Livre com Barra', part:'Pernas', sets: 4 }] });
    const i = 16 - (s * 2 + (dd === 1 ? 1 : 0));
    progress.supino.push({ date: at, sets:[{ peso: 40 + i, reps: 8 }] });
    progress.remada.push({ date: at, sets:[{ peso: 50, reps: 10 }] });
    progress.agacha.push({ date: at, sets:[{ peso: 80 - i * 1.2, reps: 6 }] });
  });
}
const plan = { workouts:[{ k:'A', exercises:[
  { name:'Supino Reto com Barra', part:'Peito', sub:'Peitoral médio', rest:'90s' },
  { name:'Supino Reto com Halteres', part:'Peito', sub:'Peitoral médio', rest:'90s' },
  { name:'Remada Baixa no Cabo', part:'Costas', sub:'Dorsal', rest:'60-90s' },
  { name:'Elevação Lateral', part:'Ombro', sub:'Deltoide lateral', rest:'45s' }] }] };

// ---------- corrida: ritmo melhorando; semana atual com volume muito acima ----------
const runH = [];
for(let s = 7; s >= 1; s--) [2, 5].forEach(dd => {
  const at = agora - (s * 7 + dd) * D; const km = 5, pace = s >= 4 ? 6.5 : 6.0;
  runH.push({ at, activity:'corrida', distance: km, duration: km * pace, rpe: 6 });
});
runH.push({ at: agora - 1 * D, activity:'corrida', distance: 9, duration: 9 * 5.9, rpe: 7 });
runH.push({ at: agora - 3 * D, activity:'corrida', distance: 8, duration: 8 * 5.95, rpe: 7 });
runH.push({ at: agora - 5 * D, activity:'corrida', distance: 6, duration: 6 * 6, rpe: 6 });
// caminhada: lenta (10 min/km) e regular; ciclismo: velocidade
for(let i = 1; i <= 20; i += 2) runH.push({ at: agora - i * D, activity:'caminhada', distance: 3, duration: 30 });
for(let s = 7; s >= 0; s--) runH.push({ at: agora - (s * 7 + 6) * D, activity:'bike', distance: 20, duration: s >= 4 ? 60 : 50 });

const base = { lift:{ history: liftH, plan }, progress, run:{ history: runH } };
const A = I.analisar(base, agora);
const M = A.musculacao;
t('musculação: tem dados', M.temDados);
t('musculação: supino subindo', M.subindo.some(x => /^Supino/.test(x)), M.subindo);
t('musculação: remada estagnada (3+ semanas sem evoluir)', M.estagnados.includes('Remada Baixa no Cabo'), M.estagnados);
t('musculação: agachamento caindo', M.caindo.some(x => /^Agachamento/.test(x)), M.caindo);
t('musculação: alerta de volume em Peito', M.alertasVolume.some(v => v.grupo === 'Peito'), M.alertasVolume);
t('musculação: séries por grupo e frequência por grupo', M.seriesPorGrupo7dias.Peito > 0 && M.frequenciaPorGrupoSemanal.Costas > 0);
t('musculação: exercícios parecidos no mesmo treino', M.exerciciosParecidos.length === 1 && M.exerciciosParecidos[0].exercicios.length === 2, M.exerciciosParecidos);
t('musculação: descansos do plano', M.descansosNoPlano.some(x => x.descanso === '45s'));
t('musculação: grupo do plano sem estímulo em 14 dias (Ombro)', M.gruposSemEstimulo14dias.includes('Ombro'), M.gruposSemEstimulo14dias);

const C = A.corrida;
t('corrida: ritmo em min/km, critério explícito', /ritmo médio/.test(C.criterio) && /\/km$/.test(C.ultimas4Semanas.media), C);
t('corrida: melhorando (ritmo menor)', C.tendencia === 'melhorando' && C.variacaoPct > 0, [C.tendencia, C.variacaoPct]);
t('corrida: aumento brusco de volume detectado', C.aumentoBrusco && C.aumentoBrusco.pct > 30, C.aumentoBrusco);
t('corrida: recentes com data, km e ritmo', C.recentes.length === 6 && C.recentes[0].ritmo && C.recentes[0].km === 9, C.recentes[0]);
t('corrida: melhor ritmo das 8 semanas', C.melhorRitmo8Semanas && /5:54\/km/.test(C.melhorRitmo8Semanas.ritmo), C.melhorRitmo8Semanas);

const W = A.caminhada;
t('caminhada separada da corrida (ritmo 10:00/km, não mistura)', W.temDados && W.ultimas4Semanas.media === '10:00/km', W.ultimas4Semanas);
t('caminhada: não entra no volume da corrida', C.estaSemana.km === 23, C.estaSemana);

const B = A.ciclismo;
t('ciclismo: velocidade em km/h (não ritmo)', /km\/h$/.test(B.ultimas4Semanas.media) && /velocidade/.test(B.criterio), B.ultimas4Semanas);
t('ciclismo: velocidade melhorando (20 km em menos tempo)', B.tendencia === 'melhorando', [B.tendencia, B.variacaoPct]);

t('sono sem registros: temDados false com motivo (não é ruim)', A.sono.temDados === false && /recuperação usa os treinos/.test(A.sono.motivo));
t('semana: conta atividades por modalidade', A.semana.atividades.corrida === 3 && A.semana.atividades.musculacao >= 1, A.semana.atividades);
t('semana: ponto de atenção do volume de corrida', A.semana.pontosDeAtencao.some(p => /Volume de corrida/.test(p)), A.semana.pontosDeAtencao);
t('semana: recomendação prioriza segurar o volume de corrida', /perto de \d+ km de corrida/.test(A.semana.recomendacao), A.semana.recomendacao);
t('semana: ponto positivo de carga subindo', A.semana.pontosPositivos.some(p => /Força estimada subindo/.test(p)), A.semana.pontosPositivos);

// ---------- sono parcial e completo ----------
const sonoP = {}; [0, 2, 4].forEach(k => { sonoP[ck(k)] = { sono:{ h: 6 } }; });
const SP = I.analisar(Object.assign({}, base, { checkins: sonoP }), agora).sono;
t('sono parcial: 3 registros, cobertura parcial', SP.temDados && SP.registros.ultimos7dias === 3 && SP.cobertura === 'parcial', SP);
t('sono parcial: regularidade não inventada', typeof SP.regularidadeHorarios === 'string');
const semS = I.analisar(Object.assign({}, base, { checkins: sonoP }), agora).semana;
t('semana com 3 noites de 6 h: atenção para o sono', semS.pontosDeAtencao.some(p => /Média de sono de 6 h/.test(p)) || semS.pontosDeAtencao.length === 4, semS.pontosDeAtencao);

// ---------- aluno sem nada ----------
const vazio = I.analisar({}, agora);
t('sem registros: nenhuma modalidade inventada', !vazio.musculacao.temDados && !vazio.corrida.temDados && !vazio.caminhada.temDados && !vazio.ciclismo.temDados && !vazio.sono.temDados);
t('sem registros: semana avisa e recomenda recomeçar', /Nenhuma atividade/.test(vazio.semana.pontosDeAtencao[0]) && /Comece com/.test(vazio.semana.recomendacao), vazio.semana);

// ---------- poucos dados: sem tendência ----------
const pouco = I.analisar({ run:{ history:[{ at: agora - D, activity:'corrida', distance:5, duration:30 }] } }, agora);
t('1 corrida: tendência "poucos-dados", sem comparação inventada', pouco.corrida.tendencia === 'poucos-dados' && pouco.corrida.quatroSemanasAntes === null && pouco.corrida.aumentoBrusco === null, pouco.corrida);

// ---------- metas semanais e histórico da IA ----------
const comMeta = I.analisar(Object.assign({}, base, { metasCardio:{ caminhada:{ min:150, vezes:4 }, corrida:{ min:90, vezes:2 } },
  iaHistorico:[{ em: agora - 10 * D, tipo:'trocar_exercicio', resumo:'Supino Reto com Barra no lugar de X', exercicio:'Supino Reto com Barra' },
               { em: agora - 2 * D, tipo:'ajustar_series', resumo:'Remada 4x10', exercicio:'Remada Baixa no Cabo', desfeitaEm: agora - D }] }), agora);
t('meta só de corrida (36.56: caminhada é registro)', comMeta.metasSemanais.length === 1 && comMeta.metasSemanais[0].modalidade === 'corrida' && comMeta.metasSemanais[0].alvoMinutos === 90 && comMeta.metasSemanais[0].feitoVezes >= 0, comMeta.metasSemanais);
t('histórico da IA: aplicada com resultado depois', /sessão\(ões\) com Supino/.test(comMeta.historicoIA[0].depois), comMeta.historicoIA[0]);
t('histórico da IA: desfeita aparece como desfeita', /desfeita/.test(comMeta.historicoIA[1].situacao), comMeta.historicoIA[1]);

// ---------- e1RM ----------
t('e1RM com carga e com peso do corpo', I.e1rm([{ peso:100, reps:5 }]).txt === '100kg×5' && I.e1rm([{ peso:0, reps:12 }]).txt === '12 reps');

console.log('RC 36.11 inteligência central: ' + ok + ' ok / ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
