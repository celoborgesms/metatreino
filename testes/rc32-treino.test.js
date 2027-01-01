#!/usr/bin/env node
// RC32 (frente C) — treino adaptativo + onboarding: lógica pura + fiação.
// Uso: node testes/rc32-treino.test.js   (saída 0 = tudo passou)
// O núcleo MT32T é extraído do app.js real (entre os marcadores) e rodado em vm —
// o teste prova o código que vai para o aluno, não uma cópia.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const raiz = path.join(__dirname, '..');
const appJs = fs.readFileSync(path.join(raiz, 'app.js'), 'utf8');
const rc32c = fs.readFileSync(path.join(raiz, 'fonte/app-plus/99999-rc32-c-treino.js'), 'utf8');
const ini = appJs.indexOf('// === MT32T-INICIO ===');
const fim = appJs.indexOf('// === MT32T-FIM ===');
assert.ok(ini >= 0 && fim > ini, 'marcadores MT32T no app.js');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(appJs.slice(ini, fim) + '\nthis.MT32T = MT32T;', ctx);
const MT32T = ctx.MT32T;

let ok = 0; const falhas = [];
function conf(nome, fn){ try{ fn(); ok++; console.log('  ok  ', nome); }
  catch(e){ falhas.push(nome); console.log('  FALHA', nome, '—', e.message); } }
const D = 86400000, T0 = 1700000000000;
const igual = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b)); // arrays do vm são de outro realm
const freq = split => { const c = {}; split.forEach(w => w.parts.forEach(p => c[p] = (c[p] || 0) + 1)); return c; };

console.log('Divisões');
conf('2 dias: corpo inteiro A/B, pernas 2x, empurrar e puxar separados', () => {
  const s = MT32T.divisao(2, {}, [1, 4]);
  assert.strictEqual(s.length, 2);
  assert.match(s[0].name, /Corpo inteiro A/); assert.match(s[1].name, /Corpo inteiro B/);
  const f = freq(s);
  assert.strictEqual(f['Pernas'], 2); assert.strictEqual(f['Peito'], 1); assert.strictEqual(f['Costas'], 1);
  assert.ok(s[0].parts.includes('Tríceps') && s[1].parts.includes('Bíceps'));
  igual(MT32T.diasPadrao(2), [1, 4]);
});
conf('4 dias: clássica é o padrão (null); upper/lower só por escolha, grupos 2x', () => {
  assert.strictEqual(MT32T.divisao(4, {}, [1, 2, 4, 5]), null);
  assert.strictEqual(MT32T.divisao(4, { split4:'classico' }, [1, 2, 4, 5]), null);
  const s = MT32T.divisao(4, { split4:'upperlower' }, [1, 2, 4, 5]);
  assert.strictEqual(s.length, 4);
  const f = freq(s);
  ['Peito', 'Costas', 'Pernas', 'Glúteos', 'Ombro'].forEach(g => assert.strictEqual(f[g], 2, g));
});
conf('5 dias: UL+PPL só por escolha; 6 dias e 3 dias seguidos seguem clássicos', () => {
  assert.strictEqual(MT32T.divisao(5, {}, [1, 2, 3, 5, 6]), null);
  const s = MT32T.divisao(5, { split5:'ulppl' }, [1, 2, 3, 5, 6]);
  assert.strictEqual(s.length, 5);
  const f = freq(s);
  assert.strictEqual(f['Peito'], 2); assert.strictEqual(f['Costas'], 2); assert.strictEqual(f['Pernas'], 2);
  assert.strictEqual(MT32T.divisao(6, { split4:'upperlower', split5:'ulppl' }, [1, 2, 3, 4, 5, 6]), null);
  assert.strictEqual(MT32T.divisao(3, {}, [1, 2, 3]), null); // dias seguidos: clássica (recuperação)
  assert.strictEqual(MT32T.divisao(3, {}, [1, 3, 5]).length, 3); // com folga: 2x (Beta 35)
  assert.strictEqual(MT32T.divisao(3, { split3:'classico' }, [1, 3, 5]), null);
});
conf('divisão não depende de sexo (mesma entrada, mesmo plano)', () => {
  const a = MT32T.divisao(4, { split4:'upperlower', sex:'m' }, [1, 2, 4, 5]);
  const b = MT32T.divisao(4, { split4:'upperlower', sex:'f' }, [1, 2, 4, 5]);
  igual(a, b);
});
conf('selectedDays validado: tamanho, distintos e faixa 1..7', () => {
  igual(MT32T.validarDias(2, [4, 1]), [1, 4]);
  assert.strictEqual(MT32T.validarDias(2, [1, 1]), null);
  assert.strictEqual(MT32T.validarDias(2, [1]), null);
  assert.strictEqual(MT32T.validarDias(4, [1, 2, 4, 8]), null);
  assert.strictEqual(MT32T.validarDias(4, null), null);
});

console.log('Ênfase declarada');
conf('ênfase em pernas/glúteos entra na frente das prioridades, sem duplicar', () => {
  igual(MT32T.prioridadesEfetivas({ prioridades:['Peito'] }), ['Peito']);
  igual(MT32T.prioridadesEfetivas({ prioridades:['Peito'], enfaseInferiores:true }),
    ['Pernas', 'Glúteos', 'Peito']);
  igual(MT32T.prioridadesEfetivas({ prioridades:['Glúteos'], enfaseInferiores:true }),
    ['Pernas', 'Glúteos']);
  igual(MT32T.prioridadesEfetivas({}), []);
});

console.log('Volume autorregulado');
const sessao = (diasAtras, rpe, parts, feel) => ({ at: T0 - diasAtras * D, rpe, parts: parts || ['Peito', 'Tríceps'], feel });
conf('cumprimento alto + RPE baixo + carga subindo → propor +1 com motivo', () => {
  const hist = [1, 3, 5, 7, 9, 11, 13].map(d => sessao(d, 7)); // 7 de ~8 em 14 dias (4 dias/sem)
  const p = MT32T.propostaVolume({ history: hist, setup: {}, agora: T0, diasPlano: 4, progressao: { subiram: 2 } });
  assert.strictEqual(p.acao, 'subir'); assert.strictEqual(p.delta, 1);
  assert.ok(p.grupos.includes('Peito')); assert.match(p.motivo, /\+1 série/);
});
conf('RPE médio alto / treinos no limite → propor −1', () => {
  const hist = [1, 3, 5, 7, 9].map(d => sessao(d, 9, ['Pernas', 'Glúteos']));
  const p = MT32T.propostaVolume({ history: hist, setup: {}, agora: T0, diasPlano: 4, progressao: { subiram: 0 } });
  assert.strictEqual(p.acao, 'descer'); assert.strictEqual(p.delta, -1);
  assert.ok(p.grupos.includes('Pernas'));
});
conf('sinais fracos ou poucos dados → manter, sem inventar proposta', () => {
  const poucos = MT32T.propostaVolume({ history: [sessao(1, 6), sessao(3, 6)], setup: {}, agora: T0, diasPlano: 4 });
  assert.strictEqual(poucos.acao, 'manter');
  const meio = [1, 4, 8, 12].map(d => sessao(d, 8)); // cumprimento 50%, RPE 8
  assert.strictEqual(MT32T.propostaVolume({ history: meio, setup: {}, agora: T0, diasPlano: 4, progressao: { subiram: 1 } }).acao, 'manter');
});
conf('round-trip: aceitar grava estado e as séries refletem; recusar silencia 14 dias', () => {
  const hist = [1, 3, 5, 7, 9, 11, 13].map(d => sessao(d, 7));
  const prop = MT32T.propostaVolume({ history: hist, setup: {}, agora: T0, diasPlano: 4, progressao: { subiram: 1 } });
  const setup2 = MT32T.aplicarProposta({}, prop, T0);
  assert.strictEqual(setup2.volumeAjuste['Peito'], 1);
  assert.strictEqual(MT32T.aplicarVolume(3, 'Peito', setup2, T0), 4);   // plano reflete
  assert.strictEqual(MT32T.aplicarVolume(3, 'Costas', setup2, T0), 3);  // grupo fora da proposta não muda
  // decisão recente: nenhuma proposta nova (nem subir de novo)
  const depois = MT32T.propostaVolume({ history: hist, setup: setup2, agora: T0 + 3 * D, diasPlano: 4, progressao: { subiram: 3 } });
  assert.strictEqual(depois.acao, 'manter');
  const recusado = MT32T.recusarProposta({}, T0);
  assert.strictEqual(MT32T.propostaVolume({ history: hist, setup: recusado, agora: T0 + 13 * D, diasPlano: 4, progressao: { subiram: 3 } }).acao, 'manter');
  const hist15 = hist.map(x => ({ ...x, at: x.at + 15 * D })); // relógio anda, treinos também
  assert.strictEqual(MT32T.propostaVolume({ history: hist15, setup: recusado, agora: T0 + 15 * D, diasPlano: 4, progressao: { subiram: 3 } }).acao, 'subir');
  // teto +2 e zerar
  const teto = MT32T.aplicarProposta(setup2, { delta: 1, grupos: ['Peito'] }, T0);
  assert.strictEqual(MT32T.aplicarProposta(teto, { delta: 1, grupos: ['Peito'] }, T0).volumeAjuste['Peito'], 2);
  assert.strictEqual(MT32T.zerarVolume(teto, T0).volumeAjuste, undefined);
  assert.strictEqual(MT32T.aplicarVolume(4, 'Peito', MT32T.zerarVolume(teto, T0), T0), 4);
});

console.log('Deload real + retomada');
conf('deload aceito reduz séries de fato, expira e é reversível', () => {
  const setup = MT32T.ativarLeve({}, 'deload', T0);
  assert.strictEqual(MT32T.modoLeve(setup, T0).tipo, 'deload');
  assert.strictEqual(MT32T.aplicarVolume(4, 'Peito', setup, T0), 3);
  assert.strictEqual(MT32T.aplicarVolume(3, 'Peito', setup, T0), 2);
  assert.strictEqual(MT32T.aplicarVolume(2, 'Core', setup, T0), 2); // mínimo 2
  assert.strictEqual(MT32T.modoLeve(setup, T0 + 8 * D), null);      // expirou
  assert.strictEqual(MT32T.aplicarVolume(4, 'Peito', setup, T0 + 8 * D), 4);
  const encerrado = MT32T.encerrarLeve(setup);
  assert.strictEqual(MT32T.aplicarVolume(4, 'Peito', encerrado, T0), 4);
});
conf('ajuste aceito e semana leve combinam sem passar do mínimo', () => {
  const setup = MT32T.ativarLeve({ volumeAjuste: { Peito: 1 } }, 'deload', T0);
  assert.strictEqual(MT32T.aplicarVolume(3, 'Peito', setup, T0), 3); // 3+1-1
});
conf('retomada: 10+ dias sem musculação propõe; 9 dias ou sem histórico, não', () => {
  const hist = [sessao(30, 7), sessao(20, 7), sessao(12, 7)];
  const r = MT32T.retomada(hist, T0);
  assert.strictEqual(r.propor, true); assert.strictEqual(r.diasSemTreinar, 12);
  assert.strictEqual(MT32T.retomada([sessao(20, 7), sessao(15, 7), sessao(9, 7)], T0).propor, false);
  assert.strictEqual(MT32T.retomada([sessao(30, 7)], T0).propor, false);
  const setup = MT32T.ativarLeve({}, 'retomada', T0);
  assert.strictEqual(MT32T.aplicarVolume(4, 'Costas', setup, T0), 3);
});
conf('fase do ciclo: semana 4 é deload (mesma regra do cicloAtual)', () => {
  assert.strictEqual(MT32T.faseCiclo(T0, T0).nome, 'Adaptação');
  assert.strictEqual(MT32T.faseCiclo(T0, T0 + 21 * D).nome, 'Deload');
  assert.strictEqual(MT32T.faseCiclo(T0, T0 + 28 * D).nome, 'Adaptação');
  assert.strictEqual(MT32T.faseCiclo(null, T0), null);
});

console.log('Incrementos em cargas baixas');
conf('carga baixa: repetições extras antes do degrau de kg', () => {
  const a = MT32T.incrementoCarga(8, { topo: 12, repsFeitas: 12 });
  assert.strictEqual(a.acao, 'reps'); assert.strictEqual(a.repsExtras, 2);
  assert.match(a.motivo, /\+13%/);
  assert.strictEqual(MT32T.incrementoCarga(20, { topo: 12, repsFeitas: 12 }).acao, 'reps'); // +2kg = +10%
  const b = MT32T.incrementoCarga(8, { topo: 12, repsFeitas: 14 }); // fechou topo+2 → sobe
  assert.strictEqual(b.acao, 'carga'); assert.strictEqual(b.novaCarga, 9);
  const c = MT32T.incrementoCarga(40, { topo: 12, repsFeitas: 12 });
  assert.strictEqual(c.acao, 'carga'); assert.strictEqual(c.novaCarga, 42.5);
  assert.strictEqual(MT32T.passoCarga(11), 1); assert.strictEqual(MT32T.passoCarga(12), 2);
  assert.strictEqual(MT32T.passoCarga(100), 5);
});

console.log('Onboarding honesto');
conf('mapeamentos iguais aos de antes, agora explicados', () => {
  assert.strictEqual(MT32T.explicacaoObjetivo('tonificar').setup, 'hipertrofia');
  assert.match(MT32T.explicacaoObjetivo('tonificar').texto, /hipertrofia/i);
  assert.strictEqual(MT32T.explicacaoObjetivo('emagrecer').setup, 'emagrecimento');
  assert.strictEqual(MT32T.explicacaoObjetivo('saude').setup, 'resistencia');
  assert.strictEqual(MT32T.explicacaoNivel('sedentario').setup, 'iniciante');
  assert.strictEqual(MT32T.explicacaoNivel('atleta').setup, 'avancado');
  assert.match(MT32T.PARA_QUE_SERVE.whatsapp, /só contato/i);
  assert.match(MT32T.PARA_QUE_SERVE.sexo, /nunca muda/i);
  assert.match(MT32T.PARA_QUE_SERVE.altura, /IMC/);
});

console.log('Fiação (entrada do aluno → estado → uso)');
conf('app.js: gerador, séries, setup e sugestões usam o núcleo', () => {
  assert.match(appJs, /MT32T\.divisao\(days, setup, wkDays\)/);
  assert.match(appJs, /MT32T\.validarDias\(days, setup\.selectedDays\)/);
  assert.match(appJs, /s = MT32T\.aplicarVolume\(s, p, \{ \.\.\.setup, deloadAte:0, retomadaAte:0 \}\)/ /* RC 36.43: a semana leve é aplicada no plano pronto (rc3632-d); no meio do gerador o teto da sessão a anulava */);
  assert.match(appJs, /split4:.*upperlower/);
  assert.match(appJs, /enfaseInferiores:.*lift-enfase/);
  assert.match(appJs, /MT32T\.prioridadesEfetivas\(setup\)/);
  assert.match(appJs, /MT32T\.incrementoCarga\(lastW/);
  assert.match(appJs, /'volumeAjuste','volumeDecisaoEm','volumeRecusadaEm','deloadAte','retomadaAte'/);
});
conf('rc32-c: opções no setup, notas no questionário, cartão com aceite/recusa', () => {
  assert.match(rc32c, /optHtml\('2', '2 dias'\)/);
  assert.match(rc32c, /id="lift-split"/);
  assert.match(rc32c, /upperlower/); assert.match(rc32c, /ulppl/);
  assert.match(rc32c, /id="lift-enfase"/);
  assert.match(rc32c, /PARA_QUE_SERVE\.whatsapp/);
  assert.match(rc32c, /rc32AceitarVolume/); assert.match(rc32c, /rc32RecusarVolume/);
  assert.match(rc32c, /rc32AtivarLeve\('retomada'\)/);
  assert.match(rc32c, /mtGancho\('renderSessions'/);
  assert.match(rc32c, /mtGancho\('renderPlan'/);
  assert.match(rc32c, /mtGancho\('openSetupScreen'/);
  // nada de .opt injetado (não desloca o retrato do cadastro)
  assert.ok(!/class="opt[ "']/.test(rc32c), 'rc32-c não injeta .opt');
});


console.log('generatePlan real (extraído do app.js, exercícios stubados)');
conf('2 dias, UL 4, UL+PPL 5 e clássica 4 geram o esperado; ênfase abre o treino', () => {
  const iniG = appJs.indexOf('function generatePlan(module, setup){');
  assert.ok(iniG > 0);
  let i = appJs.indexOf('{', iniG), prof = 0, fimG = -1;
  for(let j = i; j < appJs.length; j++){
    if(appJs[j] === '{') prof++;
    else if(appJs[j] === '}' && --prof === 0){ fimG = j + 1; break; }
  }
  assert.ok(fimG > iniG);
  const c2 = { console };
  vm.createContext(c2);
  vm.runInContext(appJs.slice(ini, fim) + '\nthis.MT32T = MT32T;', c2);
  vm.runInContext(`
    const LIFT_GRANDES = ['Peito','Costas','Pernas','Ombro','Glúteos'];
    const state = { modules: { run: null }, user: null };
    function buildLiftExercises(parts){ return parts.map(p => ({ id: p, name: p, part: p, sets: 3 })); }
    function estimateLiftDuration(){ return 60; }
  ` + appJs.slice(iniG, fimG) + '\nthis.generatePlan = generatePlan;', c2);
  const base = { goal:'hipertrofia', level:'intermediario', equip:'academia', tempo:60 };
  const p2 = c2.generatePlan('lift', { ...base, days:2, selectedDays:[2,5] });
  assert.strictEqual(p2.workouts.length, 2);
  assert.strictEqual(p2.workouts[0].dayIdx, 2); assert.strictEqual(p2.workouts[1].dayIdx, 5);
  assert.match(p2.workouts[0].nomeBase, /Corpo inteiro A/);
  const p2d = c2.generatePlan('lift', { ...base, days:2, selectedDays:null });
  igual(p2d.workouts.map(w => w.dayIdx), [1, 4]); // padrão sensato seg/qui
  const p4c = c2.generatePlan('lift', { ...base, days:4, selectedDays:[1,2,4,5] });
  assert.match(p4c.workouts[0].name, /Peito \+ Tríceps/); // clássica intacta
  const p4ul = c2.generatePlan('lift', { ...base, days:4, selectedDays:[1,2,4,5], split4:'upperlower' });
  assert.match(p4ul.workouts[0].nomeBase, /Superior A/);
  assert.match(p4ul.workouts[1].nomeBase, /Inferior A/);
  const p5 = c2.generatePlan('lift', { ...base, days:5, selectedDays:[1,2,3,5,6], split5:'ulppl' });
  igual(p5.workouts.map(w => w.nomeBase), ['Superior', 'Inferior', 'Empurrar', 'Puxar', 'Pernas + Glúteos']);
  // ênfase: pernas/glúteos abrem o treino onde aparecem (clássica 4d, treino C)
  const pE = c2.generatePlan('lift', { ...base, days:4, selectedDays:[1,2,4,5], enfaseInferiores:true });
  assert.strictEqual(pE.workouts[2].parts[0], 'Pernas');
  // plano existente 3 dias com folga continua 2x; dias seguidos, clássico
  assert.match(c2.generatePlan('lift', { ...base, days:3, selectedDays:[1,3,5] }).workouts[0].name, /Superior/);
  assert.match(c2.generatePlan('lift', { ...base, days:3, selectedDays:[1,2,3] }).workouts[0].name, /Peito/);
});

console.log(`\nRC32 treino: ${ok} ok / ${falhas.length} falhas`);
process.exit(falhas.length ? 1 : 0);
