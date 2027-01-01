// RC34 item 7 — contexto, anti-repetição/rodízio e diagnóstico de equilíbrio.
// Uso: node testes/rc34-treinos.test.js
'use strict';
const E = require('../fonte/app-plus/999999-rc34-e-treinos.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}
const slugDe = n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');

console.log('[P1 contexto: ninguém sem ênfase/movimento]');
const nomes = ['Flexão de Braço', 'Flexão Arqueiro', 'Superman', 'Elevação Y (halteres leves)', 'Face Pull no Cabo',
  'Elevação Posterior Curvado', 'Supino Pegada Fechada', 'Mergulho nas Paralelas', 'Cadeira contra parede (isométrico)',
  'Cadeira Adutora', 'Cadeira Abdutora', 'Encolhimento com Barra', 'Mergulho no Banco', 'Russian Twist', 'Farmer Walk (caminhada carregada)'];
nomes.forEach(n => {
  const c = E.contexto(n, '', '');
  conf(n + ' tem ênfase e movimento', !!c.enf && !!c.mov && c.enf.length > 8, c);
});
conf('sub genérico enriquecido', E.contexto('Mergulho no Banco', 'Tríceps', 'Tríceps').subExibicao.includes('peso do corpo'));
conf('ficha da adutora não é genérica', E.fichaAdutora.m.includes('Adutores') && E.fichaAdutora.ex.length >= 3);

console.log('[P2 anti-repetição e rodízio]');
const banco = [
  { name: 'Peito', items: [
    { name: 'Supino Reto com Halteres', sub: 'Peito', equip: ['academia', 'halteres'] },
    { name: 'Crucifixo com Halteres', sub: 'Peito (isolador)', equip: ['academia', 'halteres'] },
    { name: 'Flexão Diamante', sub: 'Peito / Tríceps', equip: ['academia', 'halteres', 'casa'] }
  ]},
  { name: 'Core', items: [
    { name: 'Prancha (Plank)', sub: 'Core', equip: ['casa', 'halteres', 'academia'], iso: true },
    { name: 'Abdominal Crunch', sub: 'Reto', equip: ['casa', 'halteres', 'academia'] },
    { name: 'Russian Twist', sub: 'Oblíquos', equip: ['casa', 'halteres', 'academia'] }
  ]},
  { name: 'Pernas', items: [
    { name: 'Agachamento Goblet', sub: 'Quadríceps', equip: ['halteres', 'academia'] },
    { name: 'Stiff com Halteres', sub: 'Posterior', equip: ['halteres', 'academia'] },
    { name: 'Afundo com Halteres', sub: 'Quadríceps', equip: ['halteres', 'academia'] },
    { name: 'Mesa Flexora', sub: 'Posterior', equip: ['academia'] },
    { name: 'Cadeira Extensora', sub: 'Quadríceps', equip: ['academia'] }
  ]}
];
const papelDe = e => {
  const n = e.name.toLowerCase();
  if (/supino reto/.test(n)) return { id: 'press' };
  if (/crucifixo/.test(n)) return { id: 'crucifixo' };
  if (/diamante/.test(n)) return { id: 'fechado' };
  if (/prancha/.test(n)) return { id: 'estabilidade' };
  if (/crunch/.test(n)) return { id: 'flexao' };
  if (/twist/.test(n)) return { id: 'rotacao' };
  if (/goblet/.test(n)) return { id: 'agachar' };
  if (/stiff/.test(n)) return { id: 'dobradica' };
  if (/afundo/.test(n)) return { id: 'unilateral' };
  if (/flexora/.test(n)) return { id: 'posterior' };
  if (/extensora/.test(n)) return { id: 'quadriceps' };
  return { id: 'outro' };
};
const dia = [
  { id: 'supino-reto-com-halteres', name: 'Supino Reto com Halteres', part: 'Peito', sets: 4, reps: '8-12', rest: '90s' },
  { id: 'prancha-plank', name: 'Prancha (Plank)', part: 'Core', sets: 3, reps: '30-45s', rest: '45s', unit: 'tempo' },
  { id: 'abdominal-crunch', name: 'Abdominal Crunch', part: 'Core', sets: 3, reps: '12-15', rest: '45s' },
  { id: 'agachamento-goblet', name: 'Agachamento Goblet', part: 'Pernas', sets: 4, reps: '8-12', rest: '90s' },
  { id: 'stiff-com-halteres', name: 'Stiff com Halteres', part: 'Pernas', sets: 4, reps: '8-12', rest: '90s' },
  { id: 'afundo-com-halteres', name: 'Afundo com Halteres', part: 'Pernas', sets: 3, reps: '8-12', rest: '75s' }
];
const opBase = { equip: 'academia', level: 'intermediario', slugDe, papelDe, indice: 0 };
const impar = E.ajustarDia(dia, banco, { ...opBase, semanaPar: false, usadosSemana: new Set(['supino-reto-com-halteres']) });
conf('repetido na semana troca por papel vizinho', impar[0].name !== 'Supino Reto com Halteres' && impar[0].part === 'Peito', impar[0]);
conf('séries/reps/descanso preservados na troca', impar[0].sets === 4 && impar[0].reps === '8-12' && impar[0].rest === '90s');
conf('semana ímpar: 2º core vira rotação (oblíquos)', impar.some(e => e.name === 'Russian Twist'), impar.map(e => e.name));
conf('semana ímpar: 3º de pernas vira flexora', impar.some(e => e.name === 'Mesa Flexora'), impar.map(e => e.name));
conf('nº de exercícios e séries do dia inalterados',
  impar.length === dia.length && impar.reduce((a, e) => a + e.sets, 0) === dia.reduce((a, e) => a + e.sets, 0));
const par = E.ajustarDia(dia, banco, { ...opBase, semanaPar: true, usadosSemana: new Set() });
conf('semana par sem repetição: dia intacto', JSON.stringify(par.map(e => e.id)) === JSON.stringify(dia.map(e => e.id)));
const semAlt = E.ajustarDia([dia[0]], [{ name: 'Peito', items: [banco[0].items[0]] }],
  { ...opBase, semanaPar: true, usadosSemana: new Set(['supino-reto-com-halteres']) });
conf('sem alternativa, mantém (não inventa)', semAlt[0].name === 'Supino Reto com Halteres');
const dupDia = E.ajustarDia([
  { id: 'supino-reto-com-halteres', name: 'Supino Reto com Halteres', part: 'Peito', sets: 4, reps: '8-12', rest: '90s' },
  { id: 'crucifixo-com-halteres', name: 'Crucifixo com Halteres', part: 'Peito', sets: 3, reps: '12-15', rest: '60s' }
], banco, { ...opBase, semanaPar: true, usadosSemana: new Set(['supino-reto-com-halteres']) });
conf('troca não duplica exercício já presente no dia',
  dupDia[0].id !== dupDia[1].id, dupDia.map(e => e.name));

console.log('[P3 diagnóstico e proposta]');
const musculosDe = e => ({
  'Peito': { prim: ['peito'], sec: ['triceps', 'deltoide'] },
  'Ombro': { prim: ['deltoide'], sec: ['triceps'] },
  'Tríceps': { prim: ['triceps'], sec: [] },
  'Costas': { prim: ['dorsal', 'costas'], sec: ['biceps'] },
  'Pernas': { prim: ['quadriceps'], sec: [] },
  'Core': { prim: ['abdomen'], sec: [] }
}[e.part] || { prim: [], sec: [] });
const torto = [
  { exercises: [
    { id: 'supino', name: 'Supino Reto com Barra', part: 'Peito', sets: 4 },
    { id: 'desenv1', name: 'Desenvolvimento com Barra', part: 'Ombro', sets: 4 },
    { id: 'desenv2', name: 'Desenvolvimento com Halteres', part: 'Ombro', sets: 4 },
    { id: 'triceps1', name: 'Tríceps na Polia com Barra', part: 'Tríceps', sets: 4 },
    { id: 'core1', name: 'Abdominal Crunch', part: 'Core', sets: 3 },
    { id: 'core2', name: 'Elevação de Pernas', part: 'Core', sets: 3 }
  ]}
];
const bancoP3 = [
  { name: 'Ombro', items: [{ name: 'Face Pull no Cabo', sub: 'Ombro Posterior', equip: ['academia'] }] },
  { name: 'Core', items: [{ name: 'Russian Twist', sub: 'Oblíquos', equip: ['academia', 'casa'] }] },
  { name: 'Costas', items: [{ name: 'Remada Baixa no Cabo', sub: 'Costas', equip: ['academia'] }] }
];
const papelP3 = e => ({ id: /desenvolvimento/i.test(e.name) ? 'desenvolvimento' : /twist/i.test(e.name) ? 'rotacao' : /crunch|elevação de pernas/i.test(e.name) ? 'flexao' : 'outro' });
const d = E.diagnostico(torto, musculosDe);
conf('diagnóstico mede empurrar>puxar', d.razaoEmpurrarPuxar === null || d.razaoEmpurrarPuxar > 1.4, d);
conf('oblíquos zerados detectados', d.zerados.includes('obliquos'));
const prop = E.propostaEquilibrio(torto, bancoP3, { equip: 'academia', slugDe, papelDe: papelP3, musculosDe });
conf('plano torto gera proposta concreta', !!prop && !!prop.deNome && !!prop.paraNome, prop);
const equilibrado = [{ exercises: [
  { id: 'supino', name: 'Supino', part: 'Peito', sets: 3 },
  { id: 'remada', name: 'Remada Baixa no Cabo', part: 'Costas', sets: 3 },
  { id: 'twist', name: 'Russian Twist', part: 'Core', sets: 3 }
]}];
const muscEq = e => e.name.includes('Twist') ? { prim: ['obliquos'], sec: [] } : musculosDe(e);
conf('plano equilibrado não gera proposta',
  E.propostaEquilibrio(equilibrado, bancoP3, { equip: 'academia', slugDe, papelDe: papelP3, musculosDe: muscEq }) === null);

console.log(`\nRC34 treinos (lógica): ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
