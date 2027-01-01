// RC34 item 2 — falhas, padrão, candidatos de substituição e adaptação.
// Uso: node testes/rc34-falhas.test.js
'use strict';
const B = require('../fonte/app-plus/999999-rc34-b-falhas.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}
const DIA = 86400000, agora = Date.now();
const F = (exId, nome, part, motivo, diasAtras, tipo) => ({ exId, nome, part, sub: part, motivo,
  tipo: tipo || 'pulado', at: agora - diasAtras * DIA });

console.log('[Registro]');
let lista = B.registrarFalha([], F('supino-reto', 'Supino Reto', 'Peito', 'dor', 0));
lista = B.registrarFalha(lista, F('supino-reto', 'Supino Reto', 'Peito', 'tempo', 0));
conf('mesmo dia/exercício atualiza, não duplica', lista.length === 1 && lista[0].motivo === 'tempo', lista);
lista = B.registrarFalha(lista, F('supino-reto', 'Supino Reto', 'Peito', 'dor', 7));
conf('outro dia entra como novo registro', lista.length === 2);
conf('lista limitada', B.registrarFalha(Array.from({length: 250}, (_, i) => F('e' + i, 'E', 'Peito', 'outro', i)), F('novo', 'N', 'Peito', 'outro', 0)).length === 200);

console.log('[Padrão 2+]');
conf('1 falha não é padrão', B.padroes([F('a', 'A', 'Peito', 'dor', 1)], agora).length === 0);
const p1 = B.padroes([F('a', 'Supino', 'Peito', 'dor', 10), F('a', 'Supino', 'Peito', 'dor', 2)], agora);
conf('2x mesmo exercício vira padrão', p1.length === 1 && p1[0].tipoPadrao === 'exercicio' && p1[0].vezes === 2, p1);
const p2 = B.padroes([F('a', 'Supino', 'Peito', 'equipamento', 9), F('b', 'Remada', 'Costas', 'equipamento', 1)], agora);
conf('2x mesmo motivo vira padrão', p2.length === 1 && p2[0].tipoPadrao === 'motivo' && p2[0].exId === 'b', p2);
conf('falha velha (>60d) não conta', B.padroes([F('a', 'A', 'Peito', 'dor', 90), F('a', 'A', 'Peito', 'dor', 80)], agora).length === 0);
conf('incompleto conta como falha', B.padroes([F('a', 'A', 'Peito', null, 5, 'incompleto'), F('a', 'A', 'Peito', null, 1, 'incompleto')], agora).length === 1);

console.log('[Candidatos: mesmo músculo + equipamento]');
const banco = [
  { name: 'Peito', items: [
    { name: 'Supino Reto com Barra', sub: 'Peito (força)', equip: ['academia'] },
    { name: 'Supino na Máquina (Hammer)', sub: 'Peito', equip: ['academia'] },
    { name: 'Crucifixo no Voador (Peck Deck)', sub: 'Peito (isolador)', equip: ['academia'] },
    { name: 'Flexão de Braço', sub: 'Peito / Tríceps', equip: ['academia', 'halteres', 'casa'] },
    { name: 'Supino Reto com Halteres', sub: 'Peito', equip: ['academia', 'halteres'] }
  ]},
  { name: 'Costas', items: [{ name: 'Remada Baixa no Cabo', sub: 'Costas Média', equip: ['academia'] }] }
];
const ex = { id: 'supino-reto-com-barra', name: 'Supino Reto com Barra', part: 'Peito', sub: 'Peito (força)' };
const musc = e => ({ prim: e.part === 'Peito' ? ['peito'] : ['dorsal'] });
const cDor = B.candidatos(ex, banco, { equipOk: ['academia', 'halteres', 'casa'], motivo: 'dor', musculosDe: musc });
conf('candidatos só do mesmo grupo', cDor.every(c => c.part === 'Peito') && cDor.length === 4, cDor);
conf('não sugere o próprio exercício', !cDor.some(c => c.id === ex.id));
conf('dor: máquina guiada vem primeiro', /Máquina|Voador/.test(cDor[0].nome), cDor[0]);
const cCasa = B.candidatos(ex, banco, { equipOk: ['casa'], motivo: 'equipamento', musculosDe: musc });
conf('equipamento casa: só o que dá em casa', cCasa.length === 1 && cCasa[0].nome === 'Flexão de Braço', cCasa);
const cExcl = B.candidatos(ex, banco, { equipOk: ['academia'], excluir: ['supino-na-maquina-hammer', 'crucifixo-no-voador-peck-deck', 'flexao-de-braco', 'supino-reto-com-halteres'] });
conf('excluídos (usados/recusados) fora', cExcl.length === 0, cExcl);

console.log('[Adaptação pós-troca]');
const troca = { deId: 'a', paraId: 'b', at: agora - 7 * DIA };
conf('sem registro ainda: acompanhando', B.adaptacao(troca, [], {}) === 'acompanhando');
conf('completou o novo: adaptou', B.adaptacao(troca, [], { b: [{ date: agora - DIA, sets: [1, 2, 3] }] }) === 'adaptou');
conf('falhou no novo: falhou-de-novo', B.adaptacao(troca, [F('b', 'B', 'Peito', 'dor', 1)], { b: [{ date: agora - 2 * DIA, sets: [1] }] }) === 'falhou-de-novo');
conf('falha antiga (antes da troca) não conta', B.adaptacao(troca, [F('b', 'B', 'Peito', 'dor', 20)], {}) === 'acompanhando');

console.log('[Recusa silencia o par]');
conf('recusa recente bloqueia', B.recusadaRecente([{ exId: 'a', paraId: 'b', at: agora - DIA }], 'a', 'b', agora) === true);
conf('recusa velha libera', B.recusadaRecente([{ exId: 'a', paraId: 'b', at: agora - 40 * DIA }], 'a', 'b', agora) === false);
conf('outro par não é afetado', B.recusadaRecente([{ exId: 'a', paraId: 'b', at: agora }], 'a', 'c', agora) === false);

console.log(`\nRC34 falhas (lógica): ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
